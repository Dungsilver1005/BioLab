# Codex Task Harness — BioLab

Harness tuần tự cho `docs/tasks/3d-phase2`, chạy qua PowerShell 5.1+ trên Windows.
Không thay đổi sản phẩm. Không tự khởi chạy task khi cài/đọc tài liệu hoặc chạy test.
Không tham số hoặc `-DryRun` chỉ in kế hoạch; **chỉ `-Run` mới gọi model**.

## Thành phần

| File | Vai trò |
|---|---|
| `Invoke-TaskRunner.ps1` | Điểm vào PowerShell, chọn Python của `.venv`, truyền đối số |
| `runner.py` | Engine Python stdlib: discovery, dependency, process, state, gate, workflow |
| `phase2.json` | Danh sách 9 task, dependency, evidence P01–P03, regression commands |
| `task-result.schema.json` | JSON Schema draft 2020-12 cho báo cáo agent |
| `gate-result.schema.json` | Schema cho reviewer độc lập |
| `../../tests/harness/test_runner.py` | Test offline với repo tạm và process giả |

Không thêm package. Bộ validator nội bộ kiểm tra nghiêm ngặt vocabulary được dùng
trong hai schema, từ chối keyword chưa hỗ trợ; không phải thư viện JSON Schema tổng quát.

Chỉ file khớp `3D-D2-PNN_*.md`, có task ID ở tiêu đề, subtask và mục AC mới được
nhận. Manifest phải khớp toàn bộ các task đã khám phá. Contract/evidence không được
thực thi. Dependency được topo-sort; ID trùng, thiếu dependency hoặc cycle bị chặn.
Đơn vị session là **mỗi file P01…P09**; các T01… trong file là checkpoint của session đó.

## Chuẩn bị

- Dùng branch hiện có `feature/3d-lab`. Runner kiểm tra và dừng nếu sai, không chuyển branch.
- Python 3.12+ và môi trường `.venv` hiện có; Node/npm và dependency của repo đã cài.
- Codex CLI đã đăng nhập. Đã kiểm tra cú pháp bằng `codex-cli 0.173.0-alpha.4.1` tại máy này.
  CLI cần hỗ trợ `exec`, `--ignore-user-config`, `--sandbox`, `--json`,
  `--output-schema`, `--output-last-message` và policy `-a never`.
- Khởi động app local theo [README dự án](../../README.md). Gate không tự seed,
  migrate, khởi động app hay cài Playwright/Chrome. Có thể dùng server test hiện có.
- Cấp `BIOLAB_BASE_URL` rõ ràng, ví dụ `http://127.0.0.1:5059`. Chỉ HTTP loopback.
  Browser scripts dùng `BIOLAB_PLAYWRIGHT_MODULE` / `BIOLAB_BROWSER_PATH` nếu cần;
  xem [evidence P03](../../docs/tasks/3d-phase2/P03_EVIDENCE.md).
- Task có yêu cầu persistence phải có DB dev/test được phép và opt-in theo guards
  hiện có. Không đưa credential trên command line, JSON config hoặc log.

Các link từ README này dùng đường dẫn tương đối từ `scripts/task-harness/`.

## Vận hành từ thư mục gốc repo

Máy hiện tại chặn script theo Execution Policy mặc định. Các ví dụ dùng
`-ExecutionPolicy RemoteSigned` **chỉ cho process PowerShell đang mở**; không sửa
policy máy/người dùng, không tắt sandbox Codex. Nếu policy tổ chức không cho phép,
dùng lệnh Python tương đương bên dưới, không thay policy tổ chức.

```powershell
# Kế hoạch, không model / test / state write
powershell -NoProfile -ExecutionPolicy RemoteSigned -File scripts/task-harness/Invoke-TaskRunner.ps1 -DryRun

# Xác minh P01–P03 đã DONE; không triển khai lại, không chạy P04
powershell -NoProfile -ExecutionPolicy RemoteSigned -File scripts/task-harness/Invoke-TaskRunner.ps1 -Run -VerifyExisting

# Thực thi phần còn lại theo dependency; dừng ngay khi FAILED/BLOCKED
powershell -NoProfile -ExecutionPolicy RemoteSigned -File scripts/task-harness/Invoke-TaskRunner.ps1 -Run

# Một task, không tự chạy dependency hay task tiếp theo
powershell -NoProfile -ExecutionPolicy RemoteSigned -File scripts/task-harness/Invoke-TaskRunner.ps1 -Run -TaskId 3D-D2-P04

# Sau khi xem lỗi, sửa blocker/môi trường: tiếp tục từ task chưa hoàn thành
powershell -NoProfile -ExecutionPolicy RemoteSigned -File scripts/task-harness/Invoke-TaskRunner.ps1 -Run -Resume

# Có thể kết hợp -Resume với -TaskId hoặc -VerifyExisting
# -Python / -Codex nhận đường dẫn executable nếu không có trong PATH
```

Python tương đương (cùng engine/state/lock):

```powershell
./.venv/Scripts/python.exe scripts/task-harness/runner.py --dry-run
./.venv/Scripts/python.exe scripts/task-harness/runner.py --run --resume
./.venv/Scripts/python.exe scripts/task-harness/runner.py --run --task 3D-D2-P04
```

`-Resume` là tiếp tục **pipeline**, không dùng `codex exec resume`. Mỗi lần thực thi
task chưa xong luôn có session mới, đọc worktree và attempt trước. DONE luôn được bỏ qua.
`-VerifyExisting` chỉ nhập/xác minh task mà STATUS ghi DONE tại lần tạo state đầu.
P01–P03 sẽ không có agent triển khai, kể cả khi gate nhập thất bại. Muốn tiếp tục
xác minh thì sửa điều kiện kiểm thử và dùng `-Run -Resume -VerifyExisting`.

## Gate trước khi DONE

1. Agent triển khai trong một `codex -a never exec --sandbox workspace-write`
   mới, nhận prompt qua stdin và schema bằng `--output-schema`. Không resume,
   không approval tương tác, không bypass, không nạp user config/profile có thể
   thay quyền. Giữ instructions dự án và môi trường đăng nhập CLI.
2. Runner kiểm tra schema, đúng task/hash, đủ AC/subtask, evidence tồn tại, test
   PASS và không blocker. AC được gán `AC-01…` theo thứ tự checkbox mục nghiệm thu;
   không sửa file định nghĩa. DONE của agent chỉ là đề nghị nghiệm thu.
3. Runner tự chạy regression đã khai báo cùng tất cả test mà agent báo cáo, trong
   process riêng, thu exit code và hash log mới. Command nhận dưới dạng mảng argv,
   không eval shell. Npm trên Windows đi qua `cmd /d /c` với đối số cố định.
4. Một **session Codex reviewer mới, read-only**, đối chiếu mã/diff, contract,
   từng AC/subtask và log gate độc lập. Reviewer phải chặn thiếu browser/DB thật,
   test bị nới/xóa, hoặc scenario mới chưa được runner replay. Gate này cũng dùng
   hạn mức model. Review là kiểm tra ngữ nghĩa bằng model, không bảo đảm hình thức;
   kết hợp test thật và review của người dùng trước merge.
5. Chỉ khi mọi gate PASS mới ghi journal VERIFIED, STATUS/HANDOFF rồi state DONE.
   Sau ngắt lúc sync workflow, resume chạy lại gate, không triển khai lại task VERIFIED.

Các lệnh replay được phép: `npm test`, `npm run build:vendor`,
`node --test tests/js/*.test.js`, `node tests/e2e/<script>.mjs`,
`python -m pytest tests/python [file.py ...] -q [--atlas-integration]`.
Glob JS được runner mở rộng, tương thích Windows. Command khác => BLOCKED để
review phạm vi trước khi mở rộng allowlist; agent không tự thay config/gate.

Gate mặc định chạy build, toàn bộ JS, Python offline, interaction-engine,
selection, drag, lab-modes và all-labs-3d. Python offline có Atlas SKIP; kết quả
này **không** chứng minh persistence PASS. P06–P09 phải bổ sung test bắt buộc theo
task vào báo cáo argv để runner replay, gồm integration/browser phù hợp.
Không bỏ bớt gate để chạy qua khi chưa có môi trường. Sandbox có thể chặn network;
agent phải báo BLOCKED khi chưa chạy được kiểm thử bắt buộc, không tự nâng quyền.

Runner kiểm tra branch và hash config/harness/instructions/task/workflow trước,
sau agent và từng gate. Vi phạm giữ nguyên thay đổi trên đĩa, ghi FAILED, dừng;
không tự rollback. Đây là phát hiện sai phạm, không phải ranh giới bảo mật chống
agent cố ý sửa runner: workspace-write vẫn cho phép ghi repo.

## State, log và khôi phục

```text
.cache/task-harness/                # đã được .gitignore hiện có loại trừ
  runner.lock                      # OS lock toàn repo, tự nhả khi process chết
  state.json                       # atomic replace + fsync, hash từng đặc tả
  runs/<task>-<utc>-<unique>/
    baseline-git.txt, baseline-diff.patch, previous-handoff.md
    protected-files.json, agent-prompt.txt, reviewer-prompt.txt
    agent.jsonl, reviewer.jsonl     # stdout/stderr gộp, UTF-8, che secret đã biết
    agent-result.json, reviewer-result.json
    test-NN.log, gate-tests.json, gate-result.json
    events.jsonl                   # started / test_finished / done / stopped
    failure.json, handoff.md        # khi không hoàn thành
```

State: `PENDING → RUNNING → DONE / FAILED / BLOCKED`. Thiếu dependency, timeout,
hết usage hoặc thiếu môi trường => BLOCKED; lỗi process/test/schema => FAILED.
Failure dừng pipeline; không retry tự động. Exit: `0` thành công/dry-run,
`1` FAILED, `2` BLOCKED/config lỗi. RUNNING còn lại sau crash yêu cầu `-Resume` rõ ràng.

State ghi xuống đĩa trước khi gọi CLI. Windows Job Object đóng cây process khi
runner chết; lock toàn repo ngăn hai runner đồng thời, kể cả chọn config/task khác.
Không chạy Codex thủ công song song trong cùng worktree khi harness đang chạy.
Trên Linux process group được dọn khi timeout/ngắt có xử lý; việc kill cứng parent
trên Linux cần supervisor của môi trường bảo đảm không còn process mồ côi trước resume.

Đặc tả thay đổi sau khi đã ghi state, gate/log DONE bị mất/đổi, state hỏng hoặc
manifest đổi => dừng để đối soát. Không tự reset state hoặc chạy lại DONE. Giữ
`.cache/task-harness` qua restart; không xóa cache như cách chữa lỗi.
Nếu cần chủ động thay task đã DONE, người dùng phải review thay đổi, lưu trữ state cũ
và quyết định baseline mới riêng; không có cờ bỏ qua drift.

Trong lúc lỗi, state/failure/handoff của attempt là nguồn khôi phục; STATUS chỉ
được đồng bộ DONE sau gate. P01–P03 vẫn giữ DONE trong STATUS khi đang chờ gate nhập,
nhưng không được tính là dependency DONE trong state đến khi gate đạt.
Không ghi nguyên giá trị biến môi trường; redaction chỉ là phòng vệ bổ sung,
không bảo đảm lọc mọi dạng secret. CLI còn có session storage riêng theo cấu hình của CLI.

## Kiểm thử harness

```powershell
./.venv/Scripts/python.exe -m unittest discover -s tests/harness -v
powershell -NoProfile -ExecutionPolicy RemoteSigned -File scripts/task-harness/Invoke-TaskRunner.ps1 -DryRun -TaskId 3D-D2-P04
```

Test dùng repo tạm, fake Codex và fake replay process. Kiểm tra dependency, fresh
session/sandbox, DONE skip, gate thất bại, review/AC/evidence thiếu, spec drift,
state hỏng, quota/timeout, resume, crash lúc sync workflow, khóa và cây process Windows.
Không gọi model, DB, browser hoặc triển khai task sản phẩm. Dry-run không chứng minh
môi trường browser/Atlas sẵn sàng và cũng không dùng hạn mức Codex.
