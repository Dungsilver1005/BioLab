"""Offline harness tests: temporary repos, fake Codex processes, fake test replays.

No product task, model, network, real DB or product test suite is invoked.
Run: python -m unittest discover -s tests/harness -v
"""
import contextlib
import importlib.util
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch


SOURCE = Path(__file__).resolve().parents[2] / "scripts/task-harness"
spec = importlib.util.spec_from_file_location("harness_runner", SOURCE / "runner.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

MOCK_CODEX = r'''
import json, os, pathlib, re, sys, time
args = sys.argv[1:]
prompt = sys.stdin.read()
role = 'agent' if args[args.index('--sandbox')+1] == 'workspace-write' else 'reviewer'
task = re.search(r'Task: ([^;]+);', prompt)[1]
with open('calls.jsonl','a',encoding='utf-8') as f:
    f.write(json.dumps({'role':role,'task':task,'argv':args,'prompt':prompt})+'\n')
mode = os.environ.get('HARNESS_MOCK_MODE','')
if mode == 'quota' and role == 'agent':
    print('{"type":"error","code":"usage_limit_reached"}')
    sys.exit(1)
if mode == 'timeout' and role == 'agent':
    time.sleep(30)
if mode == 'nonzero' and role == 'agent':
    print('fake agent error')
    sys.exit(7)
out = pathlib.Path(args[args.index('--output-last-message')+1])
if mode == 'invalid_json' and role == 'agent':
    out.write_text('{broken',encoding='utf-8')
    sys.exit(0)
ac = json.loads(re.search(r'Acceptance IDs \(numbered in source order\): (.+)',prompt)[1])
sub = json.loads(re.search(r'Required subtasks: (.+)',prompt)[1])
if role == 'agent':
    evidence = out.parent/'evidence.txt'
    evidence.write_text('mock real file\n',encoding='utf-8')
    result = dict(task_id=task,spec_sha256=re.search(r'Specification SHA256: (\w+)',prompt)[1],
        status='DONE',summary='mock implementation',
        acceptance=[dict(id=k,status='PASS',evidence=[evidence.as_posix()]) for k in ac],
        subtasks=[dict(id=k,status='PASS',evidence=[evidence.as_posix()]) for k in sub],
        tests=[dict(argv=['npm','test'],status='PASS',evidence=evidence.as_posix())],
        handoff='Mock handoff',blockers=[])
    # Normalize evidence against cwd like the real output contract.
    result['tests'][0]['evidence'] = str(evidence.relative_to(pathlib.Path.cwd())).replace('\\','/')
    for check in result['acceptance']+result['subtasks']:
        check['evidence']=[result['tests'][0]['evidence']]
    if mode == 'blocked': result.update(status='BLOCKED',blockers=['mock missing browser'])
    if mode == 'missing_ac': result['acceptance'].pop()
    if mode == 'duplicate_ac': result['acceptance'].append(result['acceptance'][0])
    if mode == 'missing_evidence': result['acceptance'][0]['evidence']=['does-not-exist.txt']
    if mode == 'wrong_hash': result['spec_sha256']='wrong'
    if mode == 'wrong_task': result['task_id']='3D-D2-P99'
    if mode == 'test_not_run': result['tests'][0]['status']='NOT_RUN'
    if mode == 'unknown_field': result['untrusted_field']=True
    if mode == 'modify_spec':
        p=pathlib.Path(re.search(r'specification: (.+)',prompt)[1]); p.write_text(p.read_text()+'changed\n')
    if mode == 'modify_workflow':
        p=pathlib.Path('docs/workflow/STATUS.md'); p.write_text(p.read_text()+'changed\n')
else:
    result=dict(task_id=task,status='PASS',summary='mock independent review',blockers=[],
        acceptance=[dict(id=k,status='PASS',reason='independent evidence inspected') for k in ac],
        subtasks=[dict(id=k,status='PASS',reason='independent evidence inspected') for k in sub])
    if mode == 'review_fail': result.update(status='FAIL',blockers=['mock AC failure'])
    if mode == 'review_blocked': result.update(status='BLOCKED',blockers=['real DB missing'])
    if mode == 'review_missing_subtask': result['subtasks'].pop()
out.write_text(json.dumps(result),encoding='utf-8')
print('{"type":"thread.started","thread_id":"fresh-'+str(time.time_ns())+'"}')
'''

MOCK_TEST = r'''
import json, os, sys
with open('replays.jsonl','a',encoding='utf-8') as f: f.write(json.dumps(sys.argv[1:])+'\n')
print('fake independent test evidence: PASS')
sys.exit(1 if os.environ.get('HARNESS_MOCK_MODE') == 'gate_fail' else 0)
'''


class FakeRunner(module.Runner):
    def codex_args(self, role, run):
        return [sys.executable, str(self.root / "mock_codex.py"), *super().codex_args(role, run)[1:]]

    def replay_argv(self, argv):
        # Production command validation is retained; only execution is mocked.
        super().replay_argv(argv)
        return [sys.executable, str(self.root / "mock_test.py"), *argv]


class HarnessTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="harness space ")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        shutil.copytree(SOURCE, self.root / "scripts/task-harness", ignore=shutil.ignore_patterns("__pycache__"))
        self.taskdir = self.root / "docs/tasks/3d-phase2"
        self.taskdir.mkdir(parents=True)
        (self.root / "docs/workflow").mkdir()
        (self.root / "AGENTS.md").write_text("# Test instructions\n", encoding="utf-8")
        (self.root / "docs/workflow/HANDOFF.md").write_text("# Previous handoff\n", encoding="utf-8")
        (self.root / "mock_codex.py").write_text(MOCK_CODEX, encoding="utf-8")
        (self.root / "mock_test.py").write_text(MOCK_TEST, encoding="utf-8")
        self.tasks = []
        for i in range(1, 4):
            task_id = f"3D-D2-P{i:02d}"
            relative = f"docs/tasks/3d-phase2/{task_id}_Test.md"
            (self.root / relative).write_text(
                f"# BioLab | {task_id} — Test\n\n### D2-P{i:02d}-T01 — First subtask\n"
                "- [ ] Work\n\n## Tiêu chí nghiệm thu\n- [ ] First AC\n- [ ] Second AC\n\n## Report\n",
                encoding="utf-8")
            self.tasks.append(dict(id=task_id, file=relative, dependencies=[f"3D-D2-P{i-1:02d}"] if i > 1 else []))
        self.config = dict(version=1, task_directory="docs/tasks/3d-phase2", branch="feature/3d-lab",
                           codex_timeout_seconds=15, test_timeout_seconds=15,
                           gate_commands=[["npm", "test"]], tasks=self.tasks)
        self.save_config()
        self.status = self.root / "docs/workflow/STATUS.md"
        self.status.write_text("# STATUS\n\n| ID | State | Dependencies | Notes |\n|---|---|---|---|\n"
                               + "".join(f"| {t['id']} | {'READY' if i == 0 else 'TODO'} | — | old |\n" for i, t in enumerate(self.tasks))
                               + "\nOther prose\n", encoding="utf-8")
        self.git("init", "-b", "feature/3d-lab")
        self.git("-c", "user.email=test@example.invalid", "-c", "user.name=Test", "add", ".")
        self.git("-c", "user.email=test@example.invalid", "-c", "user.name=Test", "commit", "-m", "fixture")
        self.environment = patch.dict(os.environ, {"HARNESS_MOCK_MODE": ""})
        self.environment.start()
        self.addCleanup(self.environment.stop)
        self.silence = contextlib.redirect_stdout(io.StringIO())
        self.silence.__enter__()
        self.addCleanup(self.silence.__exit__, None, None, None)

    def save_config(self):
        module.write_json(self.root / "scripts/task-harness/phase2.json", self.config)

    def git(self, *args):
        return subprocess.run(["git", *args], cwd=self.root, capture_output=True, check=True).stdout

    def runner(self):
        return FakeRunner(self.root, "scripts/task-harness/phase2.json")

    def calls(self):
        path = self.root / "calls.jsonl"
        return [json.loads(line) for line in path.read_text().splitlines()] if path.exists() else []

    def state(self):
        return module.read_json(self.root / ".cache/task-harness/state.json")["tasks"]

    def fail_mode(self, mode, expected="FAILED"):
        os.environ["HARNESS_MOCK_MODE"] = mode
        with self.assertRaises(module.StopPipeline):
            self.runner().execute()
        self.assertEqual(self.state()["3D-D2-P01"]["status"], expected)
        self.assertEqual(self.state()["3D-D2-P02"]["status"], "PENDING")
        self.assertNotIn("| 3D-D2-P01 | DONE |", self.status.read_text())
        return self.state()["3D-D2-P01"]

    def test_dry_run_has_no_process_or_state_writes_and_excludes_evidence(self):
        (self.taskdir / "EVIDENCE.md").write_text("not a task")
        plan = self.runner().plan()
        self.assertEqual([t["id"] for t in plan["tasks"]], [t["id"] for t in self.tasks])
        self.assertFalse((self.root / ".cache").exists())
        self.assertEqual(self.calls(), [])

    def test_sequential_fresh_sessions_and_independent_replays(self):
        self.runner().execute()
        self.assertEqual([c["role"] for c in self.calls()], ["agent", "reviewer"] * 3)
        for call in self.calls():
            args = call["argv"]
            self.assertEqual(args[:3], ["-a", "never", "exec"])
            self.assertNotIn("resume", args)
            self.assertNotIn("danger-full-access", args)
            self.assertEqual(args[args.index("--sandbox") + 1], "workspace-write" if call["role"] == "agent" else "read-only")
        self.assertEqual({e["status"] for e in self.state().values()}, {"DONE"})
        self.assertEqual(len((self.root / "replays.jsonl").read_text().splitlines()), 3)
        self.assertIn("Other prose", self.status.read_text())
        self.assertLessEqual(len((self.root / "docs/workflow/HANDOFF.md").read_text().splitlines()), 40)

    def test_done_is_never_reexecuted(self):
        self.runner().execute()
        count = len(self.calls())
        self.runner().execute(resume=True)
        self.assertEqual(len(self.calls()), count)

    def test_single_task_stops_at_its_boundary_and_readies_dependency(self):
        self.runner().execute(selected="3D-D2-P01")
        self.assertEqual(len(self.calls()), 2)
        self.assertEqual(self.state()["3D-D2-P02"]["status"], "PENDING")
        self.assertIn("| 3D-D2-P02 | READY |", self.status.read_text())

    def test_dependency_must_be_independently_done(self):
        with self.assertRaises(module.StopPipeline): self.runner().execute(selected="3D-D2-P02")
        self.assertEqual(self.calls(), [])
        self.assertEqual(self.state()["3D-D2-P02"]["status"], "BLOCKED")

    def test_failure_stops_pipeline(self):
        self.fail_mode("nonzero")

    def test_agent_done_cannot_override_independent_test_failure(self):
        self.fail_mode("gate_fail")
        self.assertEqual([c["role"] for c in self.calls()], ["agent"])

    def test_reviewer_failure_stops_done(self): self.fail_mode("review_fail")
    def test_reviewer_blocked_stops_done(self): self.fail_mode("review_blocked", "BLOCKED")
    def test_reviewer_checks_subtasks(self): self.fail_mode("review_missing_subtask")
    def test_blocked_agent_stops_pipeline(self): self.fail_mode("blocked", "BLOCKED")
    def test_usage_limit_saves_state(self): self.fail_mode("quota", "BLOCKED")
    def test_invalid_json_fails_closed(self): self.fail_mode("invalid_json")
    def test_unknown_json_field_fails_closed(self): self.fail_mode("unknown_field")
    def test_missing_ac_fails_closed(self): self.fail_mode("missing_ac")
    def test_duplicate_ac_fails_closed(self): self.fail_mode("duplicate_ac")
    def test_missing_evidence_fails_closed(self): self.fail_mode("missing_evidence")
    def test_wrong_task_fails_closed(self): self.fail_mode("wrong_task")
    def test_wrong_hash_fails_closed(self): self.fail_mode("wrong_hash")
    def test_not_run_is_not_pass(self): self.fail_mode("test_not_run", "BLOCKED")

    def test_timeout_kills_process_and_saves_state(self):
        self.config["codex_timeout_seconds"] = 0.1
        self.save_config()
        self.fail_mode("timeout", "BLOCKED")

    def test_protected_spec_is_not_rolled_back_after_agent_modifies_it(self):
        self.fail_mode("modify_spec")
        self.assertTrue((self.root / self.tasks[0]["file"]).read_text().endswith("changed\n"))

    def test_protected_workflow_change_is_preserved_and_rejected(self):
        self.fail_mode("modify_workflow")
        self.assertTrue(self.status.read_text().endswith("changed\n"))

    def test_spec_drift_after_done_blocks_without_rerun(self):
        self.runner().execute(selected="3D-D2-P01")
        with (self.root / self.tasks[0]["file"]).open("a") as stream: stream.write("changed\n")
        with self.assertRaisesRegex(module.StopPipeline, "Specification changed"):
            self.runner().execute(resume=True)
        self.assertEqual(len(self.calls()), 2)

    def test_explicit_resume_required_and_preserves_partial_work(self):
        self.fail_mode("nonzero")
        (self.root / "user-work.txt").write_text("keep me")
        os.environ["HARNESS_MOCK_MODE"] = ""
        with self.assertRaises(module.StopPipeline): self.runner().execute()
        self.runner().execute(resume=True)
        self.assertEqual((self.root / "user-work.txt").read_text(), "keep me")
        self.assertEqual({e["status"] for e in self.state().values()}, {"DONE"})
        self.assertIn("Previous interrupted/failed attempt", self.calls()[1]["prompt"])

    def test_interrupted_running_state_can_resume_in_a_new_runner(self):
        runner = self.runner()
        runner.load_state()
        runner.state["tasks"]["3D-D2-P01"]["status"] = "RUNNING"
        runner.save()
        with self.assertRaises(module.StopPipeline): self.runner().execute()
        self.runner().execute(resume=True)
        self.assertEqual(self.state()["3D-D2-P01"]["status"], "DONE")

    def test_workflow_sync_interruption_never_reimplements_verified_task(self):
        runner = self.runner()
        with patch.object(runner, "sync_workflow", side_effect=OSError("simulated disk interruption")):
            with self.assertRaises(module.StopPipeline): runner.execute(selected="3D-D2-P01")
        self.assertEqual(self.state()["3D-D2-P01"]["stage"], "VERIFIED")
        self.runner().execute(selected="3D-D2-P01", resume=True)
        self.assertEqual([c["role"] for c in self.calls()], ["agent", "reviewer", "reviewer"])
        self.assertEqual(self.state()["3D-D2-P01"]["status"], "DONE")

    def test_existing_done_is_verified_without_implementation(self):
        self.status.write_text(self.status.read_text().replace("| 3D-D2-P01 | READY |", "| 3D-D2-P01 | DONE |"))
        for filename in ["old-evidence.md", "old-code.js"]:
            (self.root / filename).write_text("baseline")
        self.tasks[0].update(existing_evidence=["old-evidence.md"], existing_artifacts=["old-code.js"])
        self.save_config()
        self.runner().execute(verify_existing=True)
        self.assertEqual([c["role"] for c in self.calls()], ["reviewer"])
        self.assertEqual(self.state()["3D-D2-P01"]["status"], "DONE")
        self.assertEqual(self.state()["3D-D2-P02"]["status"], "PENDING")

    def test_missing_baseline_artifact_blocks(self):
        self.status.write_text(self.status.read_text().replace("| 3D-D2-P01 | READY |", "| 3D-D2-P01 | DONE |"))
        self.tasks[0].update(existing_evidence=["missing.md"], existing_artifacts=[])
        self.save_config()
        with self.assertRaises(module.StopPipeline): self.runner().execute()
        self.assertEqual(self.state()["3D-D2-P01"]["status"], "BLOCKED")
        self.assertEqual(self.calls(), [])

    def test_branch_mismatch_does_not_change_branch_or_files(self):
        self.config["branch"] = "another-branch"
        self.save_config()
        with self.assertRaises(module.StopPipeline): self.runner().execute()
        self.assertEqual(self.git("branch", "--show-current").decode().strip(), "feature/3d-lab")
        self.assertFalse((self.root / ".cache").exists())

    def test_cycle_and_unknown_dependency_are_rejected(self):
        for dependency in ["3D-D2-P03", "3D-D2-P99"]:
            self.tasks[0]["dependencies"] = [dependency]
            self.save_config()
            with self.assertRaises(module.StopPipeline): self.runner()

    def test_unlisted_task_markdown_fails_manifest_check(self):
        shutil.copy(self.root / self.tasks[0]["file"], self.taskdir / "3D-D2-P01_Duplicate.md")
        with self.assertRaises(module.StopPipeline): self.runner()

    def test_lock_excludes_second_runner_and_releases_after_exception(self):
        lock = self.root / ".cache/task-harness/runner.lock"
        with module.repository_lock(lock):
            with self.assertRaises(module.StopPipeline):
                with module.repository_lock(lock): pass
        with module.repository_lock(lock): pass

    def test_command_allowlist_rejects_shell_or_arbitrary_code(self):
        runner = module.Runner(self.root, "scripts/task-harness/phase2.json")
        for argv in [["powershell", "Remove-Item"], ["node", "-e", "danger()"], ["npm", "test", ";echo"],
                     ["python", "-m", "pytest", "tests/python", "--override-ini=addopts=bad"],
                     ["node", "--test", "../evil.test.js"]]:
            with self.subTest(argv=argv), self.assertRaises(module.StopPipeline): runner.replay_argv(argv)

    def test_path_escape_is_rejected(self):
        for relative in ["../escape", str(self.root), ".git/config"]:
            with self.subTest(path=relative), self.assertRaises(module.StopPipeline): module.inside(self.root, relative)

    def test_schema_validation_is_strict(self):
        schema = {"type": "integer"}
        with self.assertRaises(ValueError): module.validate(True, schema)
        with self.assertRaises(ValueError): module.validate(1, {"type": "integer", "unexpected": 1})
        path = self.root / "duplicate.json"
        path.write_text('{"status":"DONE","status":"FAILED"}')
        with self.assertRaises(ValueError): module.read_json(path)

    def test_redaction_does_not_expose_env_secret_or_credentials(self):
        with patch.dict(os.environ, {"MY_SECRET": "private-secret-123"}):
            value = module.redact("private-secret-123 mongodb+srv://user:pass@cluster/db https://user:pass@example.com")
        self.assertNotIn("private-secret", value)
        self.assertNotIn("user:pass", value)

    def test_damaged_state_is_not_silently_reset(self):
        path = self.root / ".cache/task-harness/state.json"
        path.parent.mkdir(parents=True)
        path.write_text('{"broken"')
        with self.assertRaises(ValueError): self.runner().load_state()
        self.assertEqual(path.read_text(), '{"broken"')

    def test_done_without_gate_evidence_is_rejected(self):
        runner = self.runner()
        runner.load_state()
        runner.state["tasks"]["3D-D2-P01"]["status"] = "DONE"
        runner.save()
        with self.assertRaisesRegex(module.StopPipeline, "no independent gate"):
            self.runner().load_state()

    def test_changed_done_gate_artifact_blocks_without_reexecution(self):
        self.runner().execute(selected="3D-D2-P01")
        run = self.root / self.state()["3D-D2-P01"]["attempts"][-1]
        (run / "gate-result.json").write_text('{}')
        with self.assertRaisesRegex(module.StopPipeline, "gate evidence missing/changed"):
            self.runner().execute(resume=True)
        self.assertEqual(len(self.calls()), 2)

    def test_missing_done_test_log_blocks_without_reexecution(self):
        self.runner().execute(selected="3D-D2-P01")
        run = self.root / self.state()["3D-D2-P01"]["attempts"][-1]
        (run / "test-01.log").unlink()
        with self.assertRaisesRegex(module.StopPipeline, "test evidence missing/changed"):
            self.runner().execute(resume=True)
        self.assertEqual(len(self.calls()), 2)

    def test_corrupt_reviewer_json_cannot_pass_schema(self):
        schema = module.read_json(SOURCE / 'gate-result.schema.json')
        with self.assertRaises(ValueError): module.validate({'status':'PASS'}, schema)

    def test_browser_gate_requires_explicit_local_server_before_model(self):
        browser = self.root / 'tests/e2e/browser.mjs'
        browser.parent.mkdir(parents=True)
        browser.write_text('// mock')
        self.config['gate_commands'].append(['node','tests/e2e/browser.mjs'])
        self.save_config()
        with patch.dict(os.environ, {'BIOLAB_BASE_URL':'https://production.example.com'}):
            with self.assertRaises(module.StopPipeline): self.runner().execute()
        self.assertEqual(self.calls(), [])

    def test_timeout_also_covers_a_process_that_never_reads_stdin(self):
        with self.assertRaisesRegex(module.StopPipeline, 'timed out'):
            module.run_process([sys.executable, '-c', 'import time; time.sleep(30)'], self.root,
                               self.root/'blocked-stdin.log', 0.15, 'x'*1000000)

    @unittest.skipUnless(os.name == 'nt', 'Windows PowerShell entry point')
    def test_powershell_default_is_dry_run_and_task_filter_is_forwarded(self):
        command = ['powershell', '-NoProfile', '-ExecutionPolicy', 'RemoteSigned', '-File',
                   str(self.root/'scripts/task-harness/Invoke-TaskRunner.ps1'), '-Python',sys.executable]
        for tail, count in [([],3), (['-DryRun','-TaskId','3D-D2-P02'],1)]:
            with self.subTest(tail=tail):
                process = subprocess.run(command+tail,cwd=self.root,capture_output=True,timeout=15)
                self.assertEqual(process.returncode,0,process.stderr.decode(errors='replace'))
                plan = json.loads(process.stdout)
                self.assertTrue(plan['dry_run'])
                self.assertEqual(len(plan['tasks']),count)
                self.assertFalse((self.root/'.cache').exists())
        rejected = subprocess.run(command+['-DryRun','-Run'],cwd=self.root,capture_output=True,timeout=15)
        self.assertNotEqual(rejected.returncode,0)
        self.assertEqual(self.calls(),[])

    @unittest.skipUnless(os.name == 'nt', 'Windows process job lifecycle')
    def test_windows_parent_termination_kills_active_child(self):
        import ctypes
        from ctypes import wintypes as w
        (self.root/'child.py').write_text("import os,time\nfrom pathlib import Path\nPath('child.pid').write_text(str(os.getpid()))\ntime.sleep(30)\n")
        (self.root/'parent.py').write_text(
            "import sys\nfrom pathlib import Path\nsys.path.insert(0,'scripts/task-harness')\n"
            "import runner\nrunner.run_process([sys.executable,'child.py'],Path.cwd(),Path('child.log'),60)\n")
        parent = subprocess.Popen([sys.executable, 'parent.py'], cwd=self.root,
                                  stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        api = ctypes.WinDLL('kernel32', use_last_error=True)
        api.OpenProcess.argtypes = [w.DWORD,w.BOOL,w.DWORD]
        api.OpenProcess.restype = w.HANDLE
        api.WaitForSingleObject.argtypes = [w.HANDLE,w.DWORD]
        api.CloseHandle.argtypes = [w.HANDLE]
        child_handle = None
        try:
            deadline = time.monotonic()+5
            while not (self.root/'child.pid').exists() and time.monotonic()<deadline:
                time.sleep(0.03)
            self.assertTrue((self.root/'child.pid').exists(), 'child did not start in Windows job')
            child_handle = api.OpenProcess(0x100000, False, int((self.root/'child.pid').read_text()))
            self.assertTrue(child_handle)
            parent.kill()
            parent.wait(timeout=5)
            self.assertEqual(api.WaitForSingleObject(child_handle,5000),0,'orphan child remained alive')
        finally:
            if parent.poll() is None:
                parent.kill()
                parent.wait(timeout=5)
            if child_handle:
                api.CloseHandle(child_handle)


if __name__ == "__main__":
    unittest.main()
