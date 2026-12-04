"""Sequential Codex harness. Python stdlib only; launched from PowerShell.

The runner owns workflow status. Agent output is a proposal, never a DONE gate.
"""
from __future__ import annotations

import argparse
import contextlib
import datetime as dt
import glob
import hashlib
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import threading
import uuid
from urllib.parse import urlparse


class StopPipeline(Exception):
    def __init__(self, message, status="BLOCKED"):
        super().__init__(message)
        self.status = status


def utc():
    return dt.datetime.now(dt.timezone.utc).isoformat()


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_json(path):
    def unique(pairs):
        obj = {}
        for key, value in pairs:
            if key in obj:
                raise ValueError(f"Duplicate JSON key: {key}")
            obj[key] = value
        return obj
    return json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique)


def atomic_text(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_name(path.name + "." + uuid.uuid4().hex + ".tmp")
    try:
        with temp.open("w", encoding="utf-8", newline="\n") as stream:
            stream.write(value)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temp, path)
    finally:
        temp.unlink(missing_ok=True)


def write_json(path, value):
    atomic_text(path, json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def validate(value, schema, label="result"):
    """Validate the exact JSON Schema vocabulary used by the bundled schemas.

    Fail closed on unsupported keywords, avoiding an unpinned schema dependency.
    """
    supported = {"$schema", "title", "description", "type", "properties", "required",
                 "additionalProperties", "items", "enum", "minItems", "minLength"}
    if set(schema) - supported:
        raise ValueError("Unsupported schema keyword")
    kinds = {"object": dict, "array": list, "string": str, "integer": int, "boolean": bool}
    if type(value) is not kinds[schema["type"]]:
        raise ValueError(f"{label}: expected {schema['type']}")
    if "enum" in schema and value not in schema["enum"]:
        raise ValueError(f"{label}: invalid enum")
    if isinstance(value, dict):
        props = schema["properties"]
        if set(schema["required"]) - value.keys():
            raise ValueError(f"{label}: missing fields")
        if schema.get("additionalProperties") is False and value.keys() - props.keys():
            raise ValueError(f"{label}: unknown fields")
        for key, child in value.items():
            if key in props:
                validate(child, props[key], f"{label}.{key}")
    if isinstance(value, list):
        if len(value) < schema.get("minItems", 0):
            raise ValueError(f"{label}: empty array")
        for child in value:
            validate(child, schema["items"], label + "[]")
    if isinstance(value, str) and len(value.strip()) < schema.get("minLength", 0):
        raise ValueError(f"{label}: empty string")


def inside(root, relative):
    if not isinstance(relative, str) or Path(relative).is_absolute():
        raise StopPipeline("Expected repository-relative path")
    path = (root / relative).resolve()
    if not path.is_relative_to(root) or ".git" in path.relative_to(root).parts:
        raise StopPipeline(f"Path outside permitted repository: {relative}")
    return path


def redact(text):
    # Defence in depth; logs must not be used to print environment/credentials.
    for key, value in os.environ.items():
        if re.search(r"SECRET|TOKEN|PASSWORD|MONGODB.*URI|API_KEY", key, re.I) and len(value) >= 4:
            text = text.replace(value, "[REDACTED]")
    text = re.sub(r"(?i)(?:mongodb(?:\+srv)?|https?)://[^\s\"<>]*@[^\s\"<>]*", "[REDACTED_URI]", text)
    return text


@contextlib.contextmanager
def repository_lock(path):
    """OS lock releases on process death. Never delete an active lock file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a+b") as stream:
        if os.fstat(stream.fileno()).st_size == 0:
            stream.write(b"0")
            stream.flush()
        stream.seek(0)
        try:
            if os.name == "nt":
                import msvcrt
                msvcrt.locking(stream.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(stream, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            raise StopPipeline("Another task runner holds the repository lock") from None
        try:
            yield
        finally:
            stream.seek(0)
            if os.name == "nt":
                msvcrt.locking(stream.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                fcntl.flock(stream, fcntl.LOCK_UN)


def kill_tree(process):
    if process.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(["taskkill", "/PID", str(process.pid), "/T", "/F"],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
    else:
        os.killpg(process.pid, signal.SIGKILL)
    process.wait()


class WindowsJob:
    """Kill the CLI and descendants if the Windows runner itself is terminated."""
    def __init__(self, process):
        self.handle = None
        if os.name != "nt":
            return
        import ctypes
        from ctypes import wintypes as w
        size = ctypes.c_size_t
        class Basic(ctypes.Structure):
            _fields_ = [("process_time", ctypes.c_int64), ("job_time", ctypes.c_int64),
                        ("flags", w.DWORD), ("min_working_set", size), ("max_working_set", size),
                        ("active_process_limit", w.DWORD), ("affinity", size),
                        ("priority", w.DWORD), ("scheduling", w.DWORD)]
        class IO(ctypes.Structure):
            _fields_ = [(name, ctypes.c_uint64) for name in
                        ("read_ops", "write_ops", "other_ops", "read_bytes", "write_bytes", "other_bytes")]
        class Extended(ctypes.Structure):
            _fields_ = [("basic", Basic), ("io", IO), ("process_memory", size),
                        ("job_memory", size), ("peak_process_memory", size), ("peak_job_memory", size)]
        self.api = ctypes.WinDLL("kernel32", use_last_error=True)
        self.api.CreateJobObjectW.argtypes = [ctypes.c_void_p, w.LPCWSTR]
        self.api.CreateJobObjectW.restype = w.HANDLE
        self.api.SetInformationJobObject.argtypes = [w.HANDLE, ctypes.c_int, ctypes.c_void_p, w.DWORD]
        self.api.AssignProcessToJobObject.argtypes = [w.HANDLE, w.HANDLE]
        self.api.CloseHandle.argtypes = [w.HANDLE]
        self.handle = self.api.CreateJobObjectW(None, None)
        info = Extended()
        info.basic.flags = 0x2000  # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
        if not self.handle or not self.api.SetInformationJobObject(self.handle, 9, ctypes.byref(info), ctypes.sizeof(info)):
            self.close()
            raise StopPipeline("Cannot establish Windows process job; no uncontained execution")
        if not self.api.AssignProcessToJobObject(self.handle, int(process._handle)):
            self.close()
            raise StopPipeline("Cannot contain child process in Windows job; inspect host job restrictions")

    def close(self):
        if self.handle:
            self.api.CloseHandle(self.handle)
            self.handle = None


def run_process(argv, cwd, log, timeout, prompt=None):
    """No shell interpolation. Stream output to disk, bounded memory, kill on timeout."""
    log.parent.mkdir(parents=True, exist_ok=True)
    process = None
    job = None
    exhausted = threading.Event()
    failed_stream = []
    try:
        process = subprocess.Popen(argv, cwd=cwd, stdin=subprocess.PIPE if prompt is not None else subprocess.DEVNULL,
                                   stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                   creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if os.name == "nt" else 0,
                                   start_new_session=os.name != "nt")
        job = WindowsJob(process)
        def drain():
            try:
                with log.open("w", encoding="utf-8") as stream:
                    for raw in iter(process.stdout.readline, b""):
                        line = redact(raw.decode("utf-8", errors="replace"))
                        stream.write(line)
                        stream.flush()
                        if re.search(r'usage_limit_reached|quota_exceeded|"code"\s*:\s*"insufficient_quota"|'
                                     r"you(?:'|’)ve hit your usage limit|usage limit (?:has been )?reached", line, re.I):
                            exhausted.set()
            except BaseException as exc:
                failed_stream.append(type(exc).__name__)
        reader = threading.Thread(target=drain, daemon=True)
        reader.start()
        writer = None
        if prompt is not None:
            def feed():
                try:
                    process.stdin.write(prompt.encode("utf-8"))
                except (BrokenPipeError, OSError):
                    pass  # exit code/result validation decides the outcome
                finally:
                    process.stdin.close()
            writer = threading.Thread(target=feed, daemon=True)
            writer.start()
        try:
            code = process.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            raise StopPipeline(f"Process timed out; inspect {log.name}") from None
        finally:
            kill_tree(process)
            if job is not None:
                job.close()
            reader.join(timeout=10)
            if writer is not None:
                writer.join(timeout=10)
        if failed_stream or reader.is_alive():
            raise StopPipeline("Could not persist process log", "FAILED")
        if exhausted.is_set():
            raise StopPipeline("Codex usage limit; state saved, no automatic retry")
        return code
    except OSError:
        raise StopPipeline(f"Cannot launch {Path(argv[0]).name}; check installation", "BLOCKED") from None
    finally:
        if process is not None:
            kill_tree(process)
        if job is not None:
            job.close()
        if process is not None:
            if process.stdout:
                process.stdout.close()
            if process.stdin and not process.stdin.closed:
                process.stdin.close()


def workflow_rows(path):
    rows = {}
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        fields = [x.strip() for x in line.split("|")]
        if len(fields) >= 6 and re.fullmatch(r"[A-Z0-9]+(?:-[A-Z0-9]+)+", fields[1]):
            if fields[1] in rows:
                raise StopPipeline("Duplicate workflow task ID")
            rows[fields[1]] = fields[2]
    return rows


def parse_task(path):
    text = path.read_text(encoding="utf-8-sig")
    match = re.match(r"# BioLab \| (3D-D2-P\d{2})\b", text)
    sections = re.split(r"(?m)^## ", text)
    criteria = [s for s in sections if s.startswith("Tiêu chí nghiệm thu")]
    if not match or len(criteria) != 1:
        raise StopPipeline(f"Not a supported task definition: {path.name}")
    ac = re.findall(r"(?m)^- \[[ xX]\] (.+)$", criteria[0])
    subtasks = re.findall(r"(?m)^### (D2-P\d{2}-T\d{2})\b", text)
    if not ac or not subtasks or len(subtasks) != len(set(subtasks)):
        raise StopPipeline(f"Task has missing/duplicate acceptance criteria or subtasks: {path.name}")
    return match[1], dict(zip((f"AC-{i:02d}" for i in range(1, len(ac) + 1)), ac)), subtasks


class Runner:
    def __init__(self, root, config, codex="codex"):
        self.root = root.resolve()
        self.config_path = inside(self.root, config)
        self.config = read_json(self.config_path)
        self.codex = codex
        self.status_path = inside(self.root, "docs/workflow/STATUS.md")
        self.handoff_path = inside(self.root, "docs/workflow/HANDOFF.md")
        self.directory = inside(self.root, self.config["task_directory"])
        self.store = inside(self.root, ".cache/task-harness")
        self.state_path = self.store / "state.json"
        self.tasks = {}
        discovered = {}
        for path in self.directory.glob("3D-D2-P[0-9][0-9]_*.md"):
            task_id, ac, subtasks = parse_task(path)
            if task_id in discovered:
                raise StopPipeline("Duplicate task specification ID")
            discovered[task_id] = (path, ac, subtasks)
        for definition in self.config["tasks"]:
            task = dict(definition)
            task_id = task["id"]
            if task_id in self.tasks or task_id not in discovered:
                raise StopPipeline("Duplicate or missing configured task")
            path, ac, subtasks = discovered[task_id]
            if task["file"] != path.relative_to(self.root).as_posix():
                raise StopPipeline(f"Task file mismatch: {task_id}")
            task.update(path=path, ac=ac, subtasks=subtasks, sha256=digest(path))
            self.tasks[task_id] = task
        if set(discovered) != set(self.tasks):
            raise StopPipeline("Manifest must enumerate every task, and no evidence Markdown")
        self.order = []
        visiting = set()
        def visit(task_id):
            if task_id in visiting:
                raise StopPipeline("Dependency cycle")
            if task_id not in self.tasks:
                raise StopPipeline(f"Unknown dependency: {task_id}")
            if task_id in self.order:
                return
            visiting.add(task_id)
            for dependency in self.tasks[task_id]["dependencies"]:
                visit(dependency)
            visiting.remove(task_id)
            self.order.append(task_id)
        for task_id in self.tasks:
            visit(task_id)
        self.schema_path = Path(__file__).with_name("task-result.schema.json")
        self.review_schema_path = Path(__file__).with_name("gate-result.schema.json")
        self.schema = read_json(self.schema_path)
        self.review_schema = read_json(self.review_schema_path)
        self.state = None

    def git(self, *argv):
        result = subprocess.run(["git", *argv], cwd=self.root, capture_output=True, check=False)
        if result.returncode:
            raise StopPipeline("Git inspection failed")
        return result.stdout.decode("utf-8", errors="replace").strip()

    def branch_gate(self):
        if self.git("branch", "--show-current") != self.config["branch"]:
            raise StopPipeline(f"Expected existing branch {self.config['branch']}; no branch change performed")

    def load_state(self):
        if self.state_path.exists():
            self.state = read_json(self.state_path)
            if self.state["version"] != 1 or self.state["root"] != str(self.root):
                raise StopPipeline("State version/root mismatch")
            if set(self.state["tasks"]) != set(self.tasks):
                raise StopPipeline("Task manifest changed; review saved state manually")
            for task_id, entry in self.state["tasks"].items():
                if entry["status"] not in {"PENDING", "RUNNING", "DONE", "FAILED", "BLOCKED"}:
                    raise StopPipeline("Invalid persisted task status")
                if entry["spec_sha256"] != self.tasks[task_id]["sha256"]:
                    raise StopPipeline(f"Specification changed: {task_id} ({entry['status']}); manual reconciliation required")
                if entry["status"] == "DONE":
                    if not entry["attempts"] or not entry.get("gate_sha256"):
                        raise StopPipeline(f"DONE has no independent gate evidence: {task_id}")
                    gate_path = inside(self.root, entry["attempts"][-1]) / "gate-result.json"
                    if not gate_path.is_file() or digest(gate_path) != entry["gate_sha256"]:
                        raise StopPipeline(f"DONE gate evidence missing/changed: {task_id}; no automatic rerun")
                    gate = read_json(gate_path)
                    if gate["status"] != "PASS" or gate["spec_sha256"] != entry["spec_sha256"] or gate["task_id"] != task_id:
                        raise StopPipeline(f"Invalid independent gate evidence: {task_id}")
                    for record in gate["tests"]:
                        log = inside(self.root, record["log"])
                        if record["exit_code"] != 0 or not log.is_file() or digest(log) != record["sha256"]:
                            raise StopPipeline(f"DONE test evidence missing/changed: {task_id}")
        else:
            rows = workflow_rows(self.status_path)
            self.state = {"version": 1, "root": str(self.root), "tasks": {}}
            for task_id, task in self.tasks.items():
                workflow = rows.get(task_id, "TODO")
                if workflow == "OPTIONAL":
                    raise StopPipeline(f"Optional task not authorized: {task_id}")
                completed = workflow == "DONE"
                if completed and not task.get("existing_evidence"):
                    raise StopPipeline(f"Existing DONE lacks configured evidence: {task_id}")
                self.state["tasks"][task_id] = {
                    "status": "PENDING", "spec_sha256": task["sha256"],
                    "mode": "verify_existing" if completed else "implement", "attempts": [],
                    "reason": "Existing workflow DONE requires independent gate" if completed else "",
                }

    def save(self):
        self.state["updated_at"] = utc()
        write_json(self.state_path, self.state)

    def event(self, run, kind, **data):
        with (run / "events.jsonl").open("a", encoding="utf-8") as stream:
            stream.write(redact(json.dumps({"time": utc(), "event": kind, **data}, ensure_ascii=False)) + "\n")
            stream.flush()
            os.fsync(stream.fileno())

    def snapshot(self):
        paths = [self.config_path, self.root / "AGENTS.md", self.status_path, self.handoff_path]
        paths += [t["path"] for t in self.tasks.values()]
        harness = self.root / "scripts/task-harness"
        paths += list(harness.glob("*.py")) + list(harness.glob("*.json"))
        paths += list(harness.glob("*.ps1"))
        # Existing nested instructions are also immutable during an execution.
        known = self.git("ls-files", "--cached", "--others", "--exclude-standard", "--", "*AGENTS.md")
        paths += [inside(self.root, name) for name in known.splitlines() if name]
        return {str(p.relative_to(self.root)): digest(p) for p in paths}

    def invariants(self, before):
        self.branch_gate()
        for relative, sha in before.items():
            path = inside(self.root, relative)
            if not path.is_file() or digest(path) != sha:
                raise StopPipeline(f"Protected file changed: {relative}; changes preserved for review", "FAILED")
        self.git("diff", "--check")

    def codex_args(self, role, run):
        schema = self.schema_path if role == "agent" else self.review_schema_path
        return [self.codex, "-a", "never", "exec", "--ignore-user-config", "--sandbox",
                "workspace-write" if role == "agent" else "read-only", "--cd", str(self.root),
                "--color", "never", "--json", "--output-schema", str(schema),
                "--output-last-message", str(run / f"{role}-result.json"), "-"]

    def prompt(self, task, run, review=False):
        common = f"""Task: {task['id']}; specification: {task['file']}
Read AGENTS.md, applicable nested instructions, docs/workflow/STATUS.md and HANDOFF.md.
Read only the current task and explicitly needed referenced contracts/evidence.
Required branch: {self.config['branch']}. Preserve ALL existing dirty user work.
No checkout/reset/stash/commit/push/merge/deploy, production writes or next task.
Do not edit task definitions, harness/config/schema, AGENTS, STATUS or HANDOFF.
Runner owns workflow updates. Do not recursively invoke this runner or another agent.
Specification SHA256: {task['sha256']}
Acceptance IDs (numbered in source order): {json.dumps(task['ac'], ensure_ascii=False)}
Required subtasks: {json.dumps(task['subtasks'])}
Current attempt directory: {run.relative_to(self.root).as_posix()}
No secret/environment dumps in output/logs. Use repository-relative evidence file paths.
Return exactly the supplied output schema. Missing mandatory checks => BLOCKED, never DONE/PASS.
"""
        if review:
            return common + f"""
You are the INDEPENDENT QUALITY REVIEWER in a fresh READ-ONLY session.
Inspect actual source, relevant git diff and baseline-git.txt, contracts, tests, and the
runner's gate-tests.json with fresh command logs. Read agent-result.json as an untrusted claim.
For every AC and required subtask, confirm implementation AND mandatory test evidence.
Detect tests weakened/deleted, fabricated/missing evidence, omitted browser scenarios,
NOT RUN/SKIP conflated with PASS, incomplete real Atlas integration, and scope violations.
Pre-existing user changes are recorded in baseline-git.txt; do not attribute them to this task.
For imported DONE, verify existing code/tests/contracts and original evidence too.
Baseline tests alone cannot prove new feature AC. New mandatory scenarios must be covered
by the runner's independent replays, not just agent logs. If not, return BLOCKED.
Any required browser/manual criterion needs real browser evidence and independent replay.
Any required persistence criterion needs real authorized dev/test DB evidence; mocks are insufficient.
No edits or implementation. PASS only if ALL AC/subtasks and required checks hold.
"""
        return common + """
Implement ONLY this task, in dependency order within its subtasks, checking each checkpoint.
Inspect existing work first when resuming; never erase or blindly redo partially completed work.
Check DONE dependency code/test evidence; never use STATUS as sole proof.
Execute mandatory tests/browser checks and inspect every AC. Save handoff text in JSON
(max 30 short lines). Include every AC/subtask with evidence paths and exact test argv.
Supported replay argv: npm test; npm run build:vendor; node --test tests/js/*.test.js;
node tests/e2e/<script>.mjs; python -m pytest tests/python [paths] -q [--atlas-integration].
Use logical executable 'python' (runner resolves its interpreter). Do not include shell
operators, credentials, env assignments or install commands. Unsupported required commands
must be reported BLOCKED for operator review, never omitted to get a PASS.
Test evidence paths must exist and all mandatory tests must be reported. Store artifacts
under test-results/ or this attempt directory; do not edit shared workflow files.
"""

    def check_result(self, task, result):
        validate(result, self.schema)
        if result["task_id"] != task["id"] or result["spec_sha256"] != task["sha256"]:
            raise StopPipeline("Agent task/hash mismatch", "FAILED")
        for field, ids in (("acceptance", list(task["ac"])), ("subtasks", task["subtasks"])):
            checks = result[field]
            if len(checks) != len(ids) or {c["id"] for c in checks} != set(ids):
                raise StopPipeline(f"Missing/duplicate {field} in result", "FAILED")
            for check in checks:
                for relative in check["evidence"]:
                    if not inside(self.root, relative).is_file():
                        raise StopPipeline(f"Missing evidence: {relative}", "FAILED")
        if result["status"] != "DONE":
            raise StopPipeline("Agent reported " + result["status"], result["status"])
        if result["blockers"] or any(c["status"] != "PASS" for c in result["acceptance"] + result["subtasks"]):
            raise StopPipeline("Unmet AC/subtask in agent result")
        if not result["tests"] or any(t["status"] != "PASS" for t in result["tests"]):
            raise StopPipeline("Required tests missing or not PASS")
        for test in result["tests"]:
            if not inside(self.root, test["evidence"]).is_file():
                raise StopPipeline("Missing test evidence", "FAILED")
        if len(result["handoff"].splitlines()) > 30:
            raise StopPipeline("Handoff exceeds 30 lines", "FAILED")

    def replay_argv(self, argv):
        """Only repository test/build entry points; never evaluate agent shell text."""
        if not argv or not all(isinstance(x, str) and x for x in argv):
            raise StopPipeline("Invalid test argv", "FAILED")
        if argv in (["npm", "test"], ["npm", "run", "build:vendor"]):
            # npm.cmd requires cmd.exe on Windows; pass fixed constants, no agent text.
            if os.name == "nt":
                return [os.environ.get("COMSPEC", "cmd.exe"), "/d", "/c", "npm.cmd", *argv[1:]]
            return argv
        if argv[:2] == ["node", "--test"] and len(argv) >= 3:
            expanded = []
            for pattern in argv[2:]:
                if not re.fullmatch(r"tests/js/[A-Za-z0-9_.*-]+\.test\.js", pattern):
                    raise StopPipeline("Unsupported JS test path")
                matches = sorted(glob.glob(str(inside(self.root, pattern))))
                if not matches:
                    raise StopPipeline("JS test glob matched no files")
                expanded += matches
            return ["node", "--test", *expanded]
        if len(argv) == 2 and argv[0] == "node" and re.fullmatch(r"tests/e2e/[A-Za-z0-9_-]+\.mjs", argv[1]):
            if not inside(self.root, argv[1]).is_file():
                raise StopPipeline("Browser script does not exist")
            return argv
        if argv[:3] == ["python", "-m", "pytest"] and len(argv) > 3:
            paths = 0
            for arg in argv[3:]:
                if arg in {"-q", "--atlas-integration"}:
                    continue
                if not re.fullmatch(r"tests/python(?:/[A-Za-z0-9_/-]+\.py)?", arg) or not inside(self.root, arg).exists():
                    raise StopPipeline("Unsupported pytest argument")
                paths += 1
            if not paths:
                raise StopPipeline("pytest must target tests/python")
            return [sys.executable, *argv[1:]]
        raise StopPipeline("Required test command is outside replay allowlist; operator review needed")

    def baseline_result(self, task):
        evidence = task["existing_evidence"] + task["existing_artifacts"]
        for path in evidence:
            if not inside(self.root, path).is_file():
                raise StopPipeline(f"Existing DONE missing artifact/evidence: {path}")
        return {"task_id": task["id"], "spec_sha256": task["sha256"], "status": "DONE",
                "summary": "Import existing workflow DONE; pending independent verification",
                "acceptance": [{"id": key, "status": "PASS", "evidence": evidence} for key in task["ac"]],
                "subtasks": [{"id": key, "status": "PASS", "evidence": evidence} for key in task["subtasks"]],
                "tests": [{"argv": c, "status": "PASS", "evidence": evidence[0]} for c in self.config["gate_commands"]],
                "handoff": f"{task['id']}: imported existing implementation; independently verified by harness.",
                "blockers": []}

    def quality_gate(self, task, run, result, before):
        commands = []
        for command in self.config["gate_commands"] + [t["argv"] for t in result["tests"]]:
            if command not in commands:
                commands.append(command)
        records = []
        # Validate all commands before starting any replay.
        executable_commands = [(c, self.replay_argv(c)) for c in commands]
        for index, (command, executable) in enumerate(executable_commands, 1):
            print(f"GATE {task['id']} {index}/{len(commands)}: {' '.join(command)}", flush=True)
            log = run / f"test-{index:02d}.log"
            code = run_process(executable, self.root, log, self.config["test_timeout_seconds"])
            records.append({"argv": command, "exit_code": code, "log": log.relative_to(self.root).as_posix(),
                            "sha256": digest(log)})
            write_json(run / "gate-tests.json", records)
            self.event(run, "test_finished", argv=command, exit_code=code)
            self.invariants(before)
            if code:
                raise StopPipeline(f"Independent test failed: {log.name}", "FAILED")
        atomic_text(run / "reviewer-prompt.txt", self.prompt(task, run, review=True))
        (run / "reviewer-result.json").unlink(missing_ok=True)
        code = run_process(self.codex_args("reviewer", run), self.root, run / "reviewer.jsonl",
                           self.config["codex_timeout_seconds"], (run / "reviewer-prompt.txt").read_text(encoding="utf-8"))
        self.invariants(before)
        if code:
            raise StopPipeline("Independent review process failed; inspect reviewer.jsonl", "FAILED")
        review = read_json(run / "reviewer-result.json")
        validate(review, self.review_schema)
        if review["task_id"] != task["id"]:
            raise StopPipeline("Reviewer task mismatch", "FAILED")
        for field, ids in (("acceptance", list(task["ac"])), ("subtasks", task["subtasks"])):
            if len(review[field]) != len(ids) or {c["id"] for c in review[field]} != set(ids):
                raise StopPipeline("Reviewer omitted or duplicated an AC/subtask", "FAILED")
        if review["status"] != "PASS" or review["blockers"] or any(c["status"] != "PASS" for c in review["acceptance"] + review["subtasks"]):
            raise StopPipeline("Independent AC review did not pass", "FAILED" if review["status"] == "FAIL" else "BLOCKED")
        write_json(run / "gate-result.json", {"task_id": task["id"], "status": "PASS", "time": utc(),
                   "spec_sha256": task["sha256"], "tests": records, "review": review})

    def sync_workflow(self, task, result, run):
        rows = workflow_rows(self.status_path)
        updates = {task["id"]: "DONE", **{key: "DONE" for key in task["subtasks"]}}
        for other_id, other in self.tasks.items():
            if other_id == task["id"] or not other["dependencies"]:
                continue
            done = all(d == task["id"] or self.state["tasks"][d]["status"] == "DONE" for d in other["dependencies"])
            if done and rows.get(other_id, "TODO") in {"TODO", "PENDING", "READY"}:
                updates[other_id] = "READY"
        text = self.status_path.read_text(encoding="utf-8-sig")
        for task_id, status in updates.items():
            pattern = re.compile(r"(?m)^\| " + re.escape(task_id) + r" \|[^\n]*$")
            if pattern.search(text):
                def replace(match):
                    fields = match[0].split("|")
                    fields[2] = f" {status} "
                    if task_id == task["id"]:
                        fields[4] = f" Harness independent gate PASS; evidence `{run.relative_to(self.root).as_posix()}/gate-result.json` "
                    return "|".join(fields)
                text = pattern.sub(replace, text)
            else:
                dependencies = ", ".join(self.tasks[task_id]["dependencies"]) if task_id in self.tasks else task["id"]
                line = f"| {task_id} | {status} | {dependencies or '—'} | Harness verified checkpoint |\n"
                # Insert into the existing status table, not after unrelated prose.
                table_end = text.rfind("\n| ")
                table_end = text.find("\n", table_end + 1)
                if table_end == -1:
                    text += "\n" + line
                else:
                    text = text[:table_end + 1] + line + text[table_end + 1:]
        atomic_text(self.status_path, text)
        handoff = (f"# HANDOFF — {task['id']} DONE\n\n" + result["handoff"].strip() + "\n\n"
                   + f"- Independent gate: `{run.relative_to(self.root).as_posix()}/gate-result.json`\n"
                   + "- No commit/push/merge/deploy; preserve existing user changes.\n")
        atomic_text(self.handoff_path, handoff)

    def execute(self, selected=None, resume=False, verify_existing=False):
        self.branch_gate()
        self.load_state()
        if selected and selected not in self.tasks:
            raise StopPipeline("Unknown task ID")
        candidates = [selected] if selected else self.order
        self.save()
        # Preflight before spending any Codex usage. Browser checks run locally only.
        for command in self.config["gate_commands"]:
            self.replay_argv(command)
        if any(c[:1] == ["node"] and len(c) == 2 for c in self.config["gate_commands"]):
            url = urlparse(os.environ.get("BIOLAB_BASE_URL", ""))
            if url.scheme != "http" or url.hostname not in {"localhost", "127.0.0.1", "::1"} or url.username or url.password:
                raise StopPipeline("Set BIOLAB_BASE_URL to an authorized local HTTP test server before --run")
        for task_id in candidates:
            task = self.tasks[task_id]
            entry = self.state["tasks"][task_id]
            if entry["status"] == "DONE":
                print(f"SKIP {task_id}: independently verified DONE", flush=True)
                continue
            if verify_existing and entry["mode"] != "verify_existing":
                continue
            if entry["status"] in {"FAILED", "BLOCKED", "RUNNING"} and not resume:
                raise StopPipeline(f"{task_id}: {entry['status']}; inspect evidence and explicitly use --resume")
            missing = [d for d in task["dependencies"] if self.state["tasks"][d]["status"] != "DONE"]
            if missing:
                entry.update(status="BLOCKED", reason="Unverified dependencies: " + ", ".join(missing))
                self.save()
                raise StopPipeline(entry["reason"])
            # A workflow DONE is never reimplemented, even after a crash before state finalization.
            if workflow_rows(self.status_path).get(task_id) == "DONE" and entry["mode"] == "implement":
                if entry.get("stage") != "VERIFIED":
                    raise StopPipeline("Workflow changed to DONE outside runner; reconcile manually")
            run = self.store / "runs" / f"{task_id}-{dt.datetime.now(dt.timezone.utc):%Y%m%dT%H%M%S}-{uuid.uuid4().hex[:8]}"
            run.mkdir(parents=True)
            previous = entry["attempts"][-1] if entry["attempts"] else None
            stage = entry.get("stage")
            entry.update(status="RUNNING", reason="", started_at=utc(), stage="STARTING")
            entry["attempts"].append(run.relative_to(self.root).as_posix())
            self.save()
            before = self.snapshot()
            write_json(run / "protected-files.json", before)
            atomic_text(run / "baseline-git.txt", self.git("status", "--short", "--branch") + "\n")
            atomic_text(run / "baseline-diff.patch", redact(self.git("diff", "--no-ext-diff", "--", ".", ":(exclude)*.lock")) + "\n")
            atomic_text(run / "previous-handoff.md", self.handoff_path.read_text(encoding="utf-8-sig"))
            self.event(run, "started", task_id=task_id, mode=entry["mode"])
            print(f"RUNNING {task_id} ({entry['mode']}) -> {run.relative_to(self.root)}", flush=True)
            try:
                if stage == "VERIFIED" and previous:
                    result = read_json(inside(self.root, previous) / "agent-result.json")
                elif entry["mode"] == "verify_existing":
                    result = self.baseline_result(task)
                else:
                    prompt = self.prompt(task, run)
                    if previous:
                        prompt += f"\nPrevious interrupted/failed attempt: {previous}. Inspect its logs and partial work first.\n"
                    atomic_text(run / "agent-prompt.txt", prompt)
                    entry["stage"] = "AGENT"
                    self.save()
                    code = run_process(self.codex_args("agent", run), self.root, run / "agent.jsonl",
                                       self.config["codex_timeout_seconds"], prompt)
                    self.invariants(before)
                    if code:
                        raise StopPipeline("Agent process failed; inspect agent.jsonl", "FAILED")
                    result = read_json(run / "agent-result.json")
                self.check_result(task, result)
                write_json(run / "agent-result.json", result)
                entry["stage"] = "GATE"
                self.save()
                self.quality_gate(task, run, result, before)
                self.invariants(before)
                entry["stage"] = "VERIFIED"
                entry["gate_sha256"] = digest(run / "gate-result.json")
                self.save()
                # Journal is durable before synchronizing the two workflow documents.
                self.sync_workflow(task, result, run)
                entry.update(status="DONE", stage="COMPLETE", finished_at=utc(), reason="Independent quality gate PASS")
                self.save()
                self.event(run, "done", task_id=task_id)
                print(f"DONE {task_id}: independent gate PASS", flush=True)
            except BaseException as exc:
                status = exc.status if isinstance(exc, StopPipeline) else "BLOCKED" if isinstance(exc, KeyboardInterrupt) else "FAILED"
                reason = str(exc) if isinstance(exc, StopPipeline) else "Interrupted" if isinstance(exc, KeyboardInterrupt) else type(exc).__name__ + ": inspect attempt artifacts"
                # Preserve VERIFIED stage so a workflow-sync interruption cannot re-run implementation.
                entry.update(status=status, reason=redact(reason), finished_at=utc())
                self.save()
                write_json(run / "failure.json", {"task_id": task_id, "status": status, "reason": redact(reason), "time": utc()})
                atomic_text(run / "handoff.md", f"# {task_id} {status}\n\n{redact(reason)}\n\nChanges preserved. Inspect logs/worktree before --resume.\n")
                self.event(run, "stopped", status=status, reason=redact(reason))
                raise StopPipeline(redact(reason), status) from None

    def plan(self, selected=None, verify_existing=False):
        self.branch_gate()
        self.load_state()
        if selected and selected not in self.tasks:
            raise StopPipeline("Unknown task ID")
        return {"dry_run": True, "root": str(self.root), "branch": self.config["branch"],
                "tasks": [{"id": task_id, "file": self.tasks[task_id]["file"],
                           "dependencies": self.tasks[task_id]["dependencies"],
                           "status": self.state["tasks"][task_id]["status"],
                           "action": "SKIP" if self.state["tasks"][task_id]["status"] == "DONE" else self.state["tasks"][task_id]["mode"],
                           "spec_sha256": self.tasks[task_id]["sha256"],
                           "acceptance_count": len(self.tasks[task_id]["ac"])}
                          for task_id in ([selected] if selected else self.order)
                          if not verify_existing or self.state["tasks"][task_id]["mode"] == "verify_existing"]}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--config", default="scripts/task-harness/phase2.json")
    parser.add_argument("--codex", default="codex")
    parser.add_argument("--task")
    parser.add_argument("--resume", action="store_true")
    parser.add_argument("--verify-existing", action="store_true")
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--dry-run", action="store_true")
    modes.add_argument("--run", action="store_true")
    args = parser.parse_args(argv)
    try:
        runner = Runner(args.root, args.config, args.codex)
        if not args.run:
            print(json.dumps(runner.plan(args.task, args.verify_existing), ensure_ascii=False, indent=2))
        else:
            # One fixed repository lock across ALL configurations/task selections.
            with repository_lock(runner.store / "runner.lock"):
                runner.execute(args.task, args.resume, args.verify_existing)
        return 0
    except StopPipeline as exc:
        print(f"{exc.status}: {redact(str(exc))}", file=sys.stderr)
        return 2 if exc.status == "BLOCKED" else 1
    except (ValueError, KeyError, OSError, TypeError) as exc:
        print(f"BLOCKED: invalid configuration/state ({type(exc).__name__}); inspect files, no reset performed", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
