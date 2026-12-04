# 3D-D2-P06 — Existing pipeline integration evidence

Ngày 2026-12-04 (Asia/Bangkok),branch `feature/3d-lab`;chỉ P06 được giao.
Giữ dirty work P01–P05/README/harness/task plans;không commit/push/deploy/DB thật.

## Task results / AC

| Task | Kết quả | Bằng chứng |
|---|---|---|
| D2-P06-T01 | DONE | Audit2D→controller→guestJS hoặc studentHTTP→Flask/Python→transaction/CAS/log/score;29snap+effects dependency tests chạy lại PASS;mapping/error/guest-student contract |
| D2-P06-T02 | DONE | Exact intent allowlist→existing controller.dispatch;genuine pending snap/token;control mapping;defer/reservation/no extra transport/endpoint/retry |
| D2-P06-T03 | DONE | Authoritative TRS commit/rejection rollback/P05 sync;business vs network errors;409 reconciliation/exact explicit retry/stale+fault handling |
| D2-P06-T04 | DONE | Session dùng cùng controller/attempt;2D results sync3D;mode pending/resume/reset/contextloss;controller destroy dọn session+canvas lock |
| D2-P06-T05 | DONE |12targeted/175JS/194Pythonoffline/build/8browser suites/QA3ảnh/diffUTF8 PASS;persistence thật NOT RUN vì thiếu test env,theo task |

| Acceptance criterion | Kết quả |
|---|---|
| Action3D đi qua pipeline hiện có,không reducer/scoring song song | PASS — native guest snaps→same2D controller/local reducer;HTTP transport/API helper thật với protocol mock;backend source/validation/parity regression |
| Accepted/rejected đúng visual/snapshot/step/score,không double dispatch | PASS — same confirmed result,TRS snapshot shared helper,P04 commit/rollback/P05;double/inflight/retry/stale tests |
| Parity cùng mapped sequence,mode giữ attempt | PASS —22actions/10rejections/completed50 đối chiếu2D/3D;HTTP mock request/response-record parity;browser custom sequence completed95;single attempt qua pending/reload |
| Tests bắt buộc PASS,không suy persistence từ mock | PASS —commands dưới đây;real Atlas/transaction NOT RUN ghi rõ,40integration skips theo guard mặc định |

Mapping/action/error/API/ownership cho P07:
[P06_BRIDGE_CONTRACT.md](P06_BRIDGE_CONTRACT.md).
P06 không mở public practice UI hoặc9lab khác;browser harness test-only.

## Files changed

Riêng P06 **8file mới +4file cập nhật**:

- Mới `public/js/simulation3d/core/experiment-bridge.js`: shared controller
  dispatch/subscribe,allowlist/defer/inflight/stale/snap settlement/visual fault.
- Mới `public/js/simulation3d/experiments/onion-action-adapter.js`:5snap mappings
  và objective/focus/observe exact control schemas,không nhận client action/score/state.
- Mới `public/js/simulation3d/experiments/onion-practice-session.js`: compose
  P01–P05,lease handoff/input gate/ownership/lifecycle;read-only picker/state seams.
- Mới `tests/js/experiment-bridge.test.js`:12integration groups,local/protocol
  parity,network/retry/409/auth/stale/context/fault +real session teardown.
- Mới `tests/e2e/bridge-fixture.mjs`, `bridge.mjs`: observer của controller2D
  thật,real scene/native input/student HTTP protocol mock/network/lifecycle/QA.
- Mới `docs/tasks/3d-phase2/P06_BRIDGE_CONTRACT.md`, `P06_EVIDENCE.md`.
- Cập nhật `public/js/lab.js`: immutable getState/subscribe,snapshot/action
  correlation,preserve2D callbacks,stale return guard,observer isolation.
- Cập nhật `public/js/simulation3d/experiments/onion-effects.js`: extract shared
  pure projectOnionState/getOnionVisualLayout cho renderer và authoritative snap TRS;
  giữ visual behavior/API P05.P05regression15tests+browser PASS.
- Cập nhật `docs/workflow/STATUS.md`, thay `HANDOFF.md` theo quy ước.

Không sửa backend/routes/services/repositories/reducer/transport/API/auth/CSRF/
score/schema/transactions,Scene Engine/assets/anchors/vendor dependencies,
public preview/route/static whitelist hoặc P01–P05 contracts.Task plans/harness
giữ nguyên.Vendor build không content diff.Handoff trước P05 được copy tại
`test-results/d2-p06-previous-handoff.md`.

## Lệnh / kết quả thực tế

| Lệnh | Kết quả |
|---|---|
| `node --test tests/js/snap.test.js tests/js/effects.test.js` |29PASS/0FAIL/0SKIP trước triển khai |
| `node --test tests/js/test_engine.test.js tests/js/http-transport.test.js tests/js/effects.test.js` |25PASS sau controller/layout additions |
| `node --test tests/js/experiment-bridge.test.js` |12PASS/0FAIL/0SKIP,501.4933ms final targeted |
| `npm.cmd run build:vendor` |PASS exit0,Chart.js+Three.js ESM |
| `npm.cmd test` |**175PASS/0FAIL/0SKIP**,1361.8347ms final;163baseline+12P06 |
| `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider` |**194PASS/40intentional Atlas SKIP**,4.87s |
| `node tests/e2e/bridge.mjs` |PASS exit0,4groups/228requests/0unexpected errors;desktop animation on/mobile reduced-motion |
| `node tests/e2e/effects.mjs` |PASS exit0,4groups/105GET/0errors |
| `node tests/e2e/snap.mjs` |PASS exit0,5groups/101GET/0errors |
| `node tests/e2e/interaction-engine.mjs` |PASS exit0,4groups |
| `node tests/e2e/selection.mjs` |PASS exit0,7groups |
| `node tests/e2e/drag.mjs` |PASS exit0,7groups |
| `node tests/e2e/lab-modes.mjs` |First run FAIL timeout ở ready/fallback setup;full standalone rerun PASS exit0,9PASS lines;không đổi assertion/timeout |
| `node tests/e2e/all-labs-3d.mjs` |PASS exit0,10/10labs;1067same-origin requests/0guest attempts/0page-console errors |
| `git diff --check` +strictUTF8/no BOM/trailing whitespace/final-newline scan12P06files |PASS |
| Atlas/persistence/transaction/hosted,physical touch/Safari |NOT RUN;không suy từ protocol mock ra PASS |

Test DB env BIOLAB_TEST_MONGODB_URI và BIOLAB_TEST_DB_NAME không được cấu hình;
chỉ kiểm tra presence,không in secret values.Python/server child processes scrub
credential/hosted env,persistence=false.Không dùng production hoặc mở rộng D23/
D25 exception sang phase3D;không seed/migrate/LLM/.env edits.40Atlas skips giữ
guard mặc định;không bỏ/skip test để đạt PASS.Task cho phép NOT RUN khi thiếu env.

Các phát hiện đã sửa/xác minh lại:

- Unit parity helper nhận nhầm control-intent thay cho business action ở assertion
  completed;gọi đúng bridge API.Không sửa reducer/fixture hoặc bỏ assertion.
- Browser reset locator khớp cả retry button ẩn;chọn nút “Tạo lượt thực hành mới”
  bằng accessible name rõ ràng.
- Instrumentation route teardown báo20listener records khi owner đã restore
  prototype tracker trước session cleanup;harness owner wrapper dọn session trước
  engine.dispose.Final listener arrays0/GPU0;không nới assertion.
- Click retry2D tự scroll xuống dưới canvas;native drag kế tiếp vào ngoài viewport.
  Harness scrollIntoView canvas trước tính pointer ray.Mock hold/release xử lý cả
  release đến sớm;pending-mode assertion vẫn giữ,final real input PASS.
- Review bổ sung controller.destroy tự kết thúc practice session vàvisual
  prepare fault fail-closed;12th test kiểm tra18listeners→0/canvas lock released/
  borrowed GPU không dispose.Phần2D tiếp tục hoạt động sau lỗivisual.
- lab-modes first run timeout30s tại ready trước một fallback probe,chưa chốt
  nguyên nhân.Toàn suite chạy lại riêng PASS;log lỗi giữ tại
  `test-results/d2-p06-lab-modes-first-failure.log`.

## Browser / manual / parity / cleanup

- Chrome158.0.8127.89/WebGL2 thật;desktop1280×1100 với animation bình thường,
  mobile390×1000 native touch CDP+reduced-motion.Scene/7assets/P01–P05 thật.
- Guest:click chọn microscope không action.Kéo dropper→slide sai thứ tự consume
  seq1/rejection1,sau đó5native snap pairs,focus/observe:completed seq8,score95.
  2D slide-stage/scope caption/progress6 và3D cùng snapshot;0request trong interaction.
- Unit mapped fixture sequence qua completion22actions/10rejections/score50:
  2Ddispatch và3Dbridge trả cùng state/step/score/rejected_count/seq/feedback.
  HTTP protocol mock cũng so sánh exact bodies và response records,không metadata/
  timestamp identity;đây không phải persisted MongoDB action_logs.
- Student browser:realHTTPtransport/API helper,server protocol mock,CSRF header
  được assert.Simulate committed result nhưng503response:rollback preview,shared
  retry button gửi exact seq/action,không auto retry.3HTTP writes→2unique mock
  records;1attempt qua đổi mode trong request vàreload GET resume step2.
  Expected503 console được lọc riêng;0unexpected page/console errors.
- Mode dispose không resetcontroller/attempt;old response không sửa scene cũ,
  scene mới sync ngay không replay.Guest reset hiện có dựng step0/ẩn mẫu đúng.
  Actual WebGL context loss dispose3D vàgiữ shared2D seq1.
- Guest cleanup final:27effect geometry+27materials dispose đúng27;selection/
  snap helpers18geometry+18materials;scene owner72model geometries/30materials,
  renderer1/controls1.Owned listener arrays0/canvas0/RAF0,renderer memory
  geometries0/textures0.Borrowed materials/color/opacity giữ nguyên.
- Đã xem [guest desktop](../../../test-results/bridge-guest-desktop.png),
  [student protocol mock](../../../test-results/bridge-student-mock.png),
  [mobile](../../../test-results/bridge-mobile.png):same state/assembly/caption,
  harness labels phân biệt pipeline khách vàHTTPmock;buttons wrap390px.
  Mô hình/sơ đồ minh họa,không ảnh/số đo thực nghiệm hoặc fake grading UI.

Artifacts ignored: `test-results/bridge-results.json`,3PNG ở trên,
`test-results/d2-p06-{build,js,python,bridge,effects,snap,interaction-engine,selection,drag,lab-modes,all-labs-3d}.log`
và JSON regression;không public route expose artifacts.

## Local reproduce / readiness

Server offline riêng `http://127.0.0.1:5064/#/experiments`,session19511.
Khởi động/env scrub theo Local reproduce [P03_EVIDENCE.md](P03_EVIDENCE.md),đổi
port5059→5064;persistence=false,BIOLAB_ENV=development,không.env/DB thật.

```powershell
$env:BIOLAB_BASE_URL='http://127.0.0.1:5064'
$env:BIOLAB_PLAYWRIGHT_MODULE='C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs'
node tests/e2e/bridge.mjs
```

**P06/T01–T05 DONE,4AC PASS;P07 READY** theo tiền điều kiện P01–P06DONE và
bridge/session có thật.Chỉ đọc dòng tiền điều kiện P07,chưa triển khai UI/end-to-end
pilot của P07 hoặc9lab khác.Persistence thật NOT RUN do thiếu test env theo task,
không được coi là nghiệm thu Atlas/production.D1-P06 chưa làm;hosted P01-04 giữ
BLOCKED riêng.Dừng sau P06,chờ giao nhiệm vụ tiếp theo.
