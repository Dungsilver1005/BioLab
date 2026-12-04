# 3D-D2-P07 — Pilot evidence, gate persistence BLOCKED

**Scope update 2026-12-05:** user explicitly authorizes P08 offline development.
`P07_OFFLINE_ACCEPTANCE` rerun PASS; `P07_ATLAS_PERSISTENCE` DEFERRED/NOT RUN.
P07/T04 overall remain BLOCKED. The former P08 gate below is superseded **only
for the authorized offline scope**; see [P08 evidence](P08_EVIDENCE.md#gate-decision).
The original P07 test/persistence evidence below is retained unchanged.

2026-12-04 (Asia/Bangkok), branch `feature/3d-lab`; chỉ P07 được giao.
Người dùng chọn **giữ offline, ghi BLOCKED persistence**. Không có cấu hình
`BIOLAB_TEST_MONGODB_URI` / `BIOLAB_TEST_DB_NAME` cho gate này. Không đọc/in
URI, sửa .env, seed, migrate hoặc dùng production. Mock không chứng nhận Atlas.

## Task results / acceptance

| Task | Trạng thái | Bằng chứng |
|---|---|---|
| D2-P07-T01 | DONE | Catalog thật, positions1–6/step0–5, 5 tool pairs + objective/focus/observe; bảng mapping trong contract |
| D2-P07-T02 | DONE | Model/anchor/core P01–P06 thật; native mouse/touch 5 pairs, snap/effects/confirmed state; controls gọi reducer, không Next giả |
| D2-P07-T03 | DONE | Public pilot-only lazy practice, cùng controller2D/attempt; feedback/scope/camera/reset, safe fallback, responsive UI |
| D2-P07-T04 | BLOCKED | Offline guest/parity/browser + student protocol mock PASS; real auth/Atlas persistence/result/history/resume NOT RUN theo lựa chọn người dùng |
| D2-P07-T05 | DONE | Core không chứa ID pilot, registry opt-in, tài liệu adapter/mapping/ownership/checklist và gate P08 |

| AC | Kết quả |
|---|---|
| Public practice hoàn thành toàn bộ bước hiện có | PASS — wrong+valid95, happy100, cả 4→10→40 và mobile touch |
| Đúng/sai/điểm khớp2D, không bypass validation | PASS — so sánh toàn bộ confirmed snapshot cùng sequence, sai geometry không action, sai thứ tự rejected |
| Guest/student/retry/resume, persistence môi trường test/dev | **BLOCKED** — protocol mock PASS nhưng chưa có xác minh DB thật |
| Browser/tests bắt buộc PASS, adapter và mapping đầy đủ | Offline tests PASS; nghiệm thu đầy đủ còn phụ thuộc gate persistence |

P07 tổng thể **BLOCKED**. P08 **TODO / NOT READY** vì yêu cầu P07 DONE.
Không mở rộng9lab, không commit/push/merge/deploy. Giữ thay đổi cũ P01–P06,
README/harness/task plans; handoff cũ lưu `test-results/d2-p07-previous-handoff.md`.

## Files changed trong P07

Riêng P07:10file mới và12file cập nhật (không tính artifacts ignored).

- Mới: `public/js/views/{lab-practice-catalog,practice-controller,onion-presentation}.js`:
  opt-in lazy registry, lifecycle độc lập pilot, shared scope/messages/hints2D.
- Mới: `public/js/simulation3d/views/onion-practice-view.js`: UI thực hành thật,
  same controller/session, native drag và điều khiển kính, feedback/camera/cleanup.
- Cập nhật `public/js/{lab.js,views/lab-mode-view.js,views/microscope-view.js}`,
  `public/css/styles.css`: thêm mode pilot, giữ preview/2D, dùng chung scope.
- Cập nhật `simulation3d/core/scene-engine.js`: borrowed interaction context,
  callback trong RAF và cleanup trước owned resources; unit kiểm tra failure/order.
- Cập nhật `simulation3d/experiments/{onion-practice-session,onion-workbench}.js`:
  UI callbacks, completed read-only camera, preparation-zone hết z-fighting.
- Cập nhật `backend/app.py`: đúng18 public modules khi local; hosted vẫn404/CDN.
- Mới `tests/js/practice-view.test.js`, cập nhật `scene-engine.test.js` và
  `experiment-bridge.test.js`: registry/lifecycle/scope/hooks/completed camera.
- Mới `tests/python/test_practice_static.py`:36 kiểm tra local200/hosted404.
- Mới `tests/e2e/onion-practice{,-fixture}.mjs`: quan sát public UI/controller/engine
  thật, native input, explicit student mock; không mount UI thay thế.
- Mới contract/evidence P07; cập nhật STATUS và thay HANDOFF.

Không sửa reducer, backend nghiệp vụ, API/auth/CSRF/scoring/transaction, schema,
dependency, manifest/tool anchors hoặc configs đã duyệt của P01–P06.

## Tests thực tế

| Lệnh | Kết quả |
|---|---|
| `node --test tests/js/experiment-bridge.test.js tests/js/lab-mode-view.test.js` |18PASS trước triển khai, kiểm chứng dependency |
| `node --test tests/js/practice-view.test.js tests/js/scene-engine.test.js` |14PASS,5practice+9scene groups |
| `node --test tests/js/experiment-bridge.test.js tests/js/practice-view.test.js` |17PASS sau completed camera fix |
| `.venv/Scripts/python.exe -m pytest tests/python/test_practice_static.py -q -p no:cacheprovider` |36PASS,1.43s |
| `npm.cmd test` |182PASS/0FAIL/0SKIP,2609.7416ms final |
| `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider` |230PASS/40intentional AtlasSKIP,8.27s final |
| `npm.cmd run build:vendor` |PASS exit0; vendor không content diff |
| `node tests/e2e/onion-practice.mjs` |5groups PASS,399requests/0unexpected errors; persistence NOT RUN |
| `node tests/e2e/onion.mjs` |PASS native2D wrong/full/focus/zoom/reset/keyboard390/320/route/console |
| `node tests/e2e/lab-modes.mjs` |9PASS lines, full suite sau fix trùng selector, không đổi test |
| `node tests/e2e/all-labs-3d.mjs` |10/10labs PASS,1136same-origin requests/0guest attempts/0page-console errors |
| `node tests/e2e/bridge.mjs` |4groups PASS,240requests/0unexpected errors; animation bình thường + mobile reduced-motion |
| `node tests/e2e/effects.mjs` |4groups PASS,111GET/0errors; RAF/effects/assembly/teardown/live reduced-motion |
| `git diff --check` + strict UTF-8/no BOM/trailing whitespace/final newline22P07files |PASS; HANDOFF38lines, vendor không content diff |
| Real student auth/Atlas transaction/CAS/action_logs/resume/history |**NOT RUN** — giữ offline theo người dùng; không tính mock thành PASS |

40Atlas skips là guard mặc định, không thêm skip/bỏ test. Browser chạy tuần tự
trên server offline riêng5065, persistence=false. Logs `test-results/d2-p07-*.log`.

Các phát hiện và sửa:

- Feedback pending từng ghi đè lỗi nghiệp vụ sau settlement; giữ settled feedback
  và phục hồi khi bridge idle, native wrong-order assertion PASS.
- Completed canvas từng inert nên không dùng keyboard camera; cho camera đọc
  khi completed, business vẫn khóa; real session unit + browser PASS.
- Regression preview phát hiện selector `data-return-2d` trùng với pane practice;
  practice dùng selector riêng, giữ selector preview và toàn bộ regression cũ.
  Log lỗi: `d2-p07-lab-modes-first-failure.log`; full rerun PASS.
- Một lần chạy lại P07 dừng ở student enter do Chrome `net::ERR_NO_BUFFER_SPACE`
  và timeout30s. Chưa chốt nguyên nhân hệ thống; giữ log
  `d2-p07-practice-first-rerun-failure.log`, chạy riêng lại PASS toàn bộ,
  không tăng timeout hoặc thay assertion.
- QA thấy preparation-zone đồng phẳng mặt bàn bị z-fighting; nâng đúng .001.
  Mobile screenshot toàn element dài từng chứa skip-link do cuộn ảnh; thay bằng
  viewport workbench và observation riêng, đã xem lại4ảnh cuối.

## Browser / parity / lifecycle

Chrome158.0.8127.108, WebGL2; desktop1440×1100, mobile390×1000/CDP touch,
resize320×900. Public P07 suite dùng reduced-motion; bridge regression kiểm tra
animation bình thường. Không xác minh thiết bị cảm ứng vật lý/Safari/hosted.

- Guest native camera/selection không dispatch. Sai geometry seq0; dropper
  sai thứ tự seq1/rejected1, tiếp5pairs+focus/observe → completed seq8/score95.
  Cùng sequence qua native2D có **toàn bộ snapshot bằng nhau**. Interaction0IO.
- Reset tạo local lượt mới đúng flow; happy gồm4→10→40/fine/observe → seq11,
  score100. Observation có pixel và caption đúng kính/focus; shared2D drawing.
- Student **protocol mock** dùng HTTP transport/API helper thật và LocalTransport
  in-memory: assert CSRF, commit rồi503, explicit retry exact body; pending đổi
  mode cùng attempt, reload GET resume step2, hoàn thành100/7unique mock logs,
  history/result, tạo lượt mới giữ lượt cũ, logout cleanup. Không phải MongoDB logs.
- Native touch5pairs hoàn thành100;320px không tràn ngang. Context loss trả2D
  giữ completed score100. Import/WebGL/factory lỗi có thông báo an toàn tiếng Việt,
  không lộ PRIVATE_FAILURE;2D tiếp tục action tiếp theo đúng step.
- Đổi2D/practice/preview nhiều lần, camera keyboard/reset/resize, đổi lab/route:
  cùng snapshot, không tạo attempt/action. Dọn session trước scene owner;
  model geometry/material dispose đúng một lần; listener/RAF/canvas/GPU0.
- Đã xem [desktop guest](../../../test-results/practice-guest-desktop.png),
  [student mock](../../../test-results/practice-student-mock.png),
  [mobile workbench](../../../test-results/practice-mobile.png),
  [mobile observation](../../../test-results/practice-mobile-observation.png).
  Feedback dễ thấy, chữ/nút wrap; sơ đồ minh họa không khẳng định thấy nhân.

Raw evidence ignored: `test-results/onion-practice-results.json`,4PNG ở trên,
regression JSON/screenshots/logs. Không expose test fixture hoặc evidence qua
public production route. Mapping/template: [P07_PILOT_CONTRACT.md](P07_PILOT_CONTRACT.md).

## Reproduce / điều kiện gỡ blocker

Server offline `http://127.0.0.1:5065`, session9679. Khởi động/env scrub theo
Local reproduce [P03_EVIDENCE.md](P03_EVIDENCE.md), đổi port5059→5065;
`BIOLAB_ENV=development`, persistence=false, không.env/credential thật.

```powershell
$env:BIOLAB_BASE_URL='http://127.0.0.1:5065'
$env:BIOLAB_PLAYWRIGHT_MODULE='C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs'
node tests/e2e/onion-practice.mjs
```

Để gỡ blocker khi được giao tiếp: cấu hình DB test/dev được phép bằng biến môi
trường (không gửi secrets qua chat), chạy integration guard sẵn có và student
browser với auth/API thật; xác minh snapshot+action_logs transaction/CAS,
retry không double log, pending mode, reload/resume, completion/result/history,
new attempt/logout. Chỉ cập nhật T04/P07 DONE và P08 READY khi gate này PASS.
Hiện dừng P07 BLOCKED theo lựa chọn offline; không mở rộng phạm vi D23/D25.
