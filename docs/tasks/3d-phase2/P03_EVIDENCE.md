# 3D-D2-P03 — Drag/drop evidence

Ngày 2026-12-04 (Asia/Bangkok), branch `feature/3d-lab`. Chỉ P03 được giao.
Giữ dirty work P01/P02 và task docs người dùng; không commit/push/deploy/DB thật.

## D2-P03-T01 — Policy và tọa độ đã xác minh

- Dependency thật: `core/interaction-engine.js`, `selection-controller.js`,
  `object-picker.js`, contract P01/P02 và evidence P02. Chạy lại32tests nền tảng
  P01/P02 PASS. Không dựng thêm core trên cùng canvas, không đổi schema intent P01.
- `assets/asset-manifest.js` / `lab-tools.js` có7IDs/purpose/pivot Y-up/anchors,
  **chưa có cờ movable/fixed**. Adapter phải khai báo allowlist, đồng thời record
  P01 có capabilities.drag=true. Không suy quyền di chuyển từ mesh name/pickable.
- Scene mẫu `experiments/onion-workbench.js::WORKBENCH_LAYOUT`: width6.8,
  depth4.6, surfaceY0, bàn và model dưới content.root riêng.
- Policy harness `onion-bench-horizontal-v1`: glass-slide,cover-slip,tweezers,
  dropper,onion-sample movable; microscope/onion-bulb fixed nhưng selectable.
  Bàn/background không registry. Đây là presentation policy khai báo của harness,
  không thay inventory/domain action hay xác nhận bước thực hành.
- Frame là content.root; giới hạn local X[-3.4,3.4],Z[-2.3,2.3], floorY0.
  Drag plane song song XZ của frame, đi qua world hit điểm cầm; giữ offset điểm
  cầm để không nhảy pivot. Clamp toàn footprint geometry trong frame, không chỉ
  clamp pivot; giữ độ cao ban đầu, từ chối model khởi tạo xuyên floor/ngoài bounds.
- Chuyển world→frame để tính delta/clamp rồi frame→world→parent-local để cập nhật
  position. Giữ rotation/scale. Parent/group rotated/scaled hợp lệ được hỗ trợ;
  transform parent/frame đổi giữa gesture, singular matrix hoặc manual model
  matrixAutoUpdate=false bị từ chối/cancel thay vì tạo tọa độ không hữu hạn.
- Snapshot accepted transform ở lúc arm, chỉ mượn model; transform tạm trong drag
  không phải domain state. Drop candidate copy trước rollback, P03 luôn rollback
  về local transform gốc; không snap resolver/accept/score/attempt/API.

## Task results / files

| Task | Kết quả | Bằng chứng |
|---|---|---|
| D2-P03-T01 | DONE | Policy/ID/bench/world-local audit ở trên;32baseline P01/P02 tests chạy lại PASS |
| D2-P03-T02 | DONE | `drag-motion.js` + `drag-controller.js`, opt-in tại selection controller;5motion +8controller groups PASS |
| D2-P03-T03 | DONE | Frozen candidate/snapshot/rollback/single drop/controls;3targeted groups PASS;11cancel paths × armed/dragging kiểm tra rollback ngay trước late up |
| D2-P03-T04 | DONE | Existing scene harness opt-in5movable/2fixed; Chrome WebGL2 native mouse/touch7groups PASS |
| D2-P03-T05 | DONE | Build/JS134/Python194offline/P02selection/lab-modes/10lab regression/QA2ảnh/diffUTF8; contract và bàn giao |

Contract/API/ownership/schema: [P03_DRAG_CONTRACT.md](P03_DRAG_CONTRACT.md).

Riêng P03 có **7file mới +4file cập nhật**:

- Mới `public/js/simulation3d/core/drag-motion.js`: world/frame/parent math,
  offset/footprint clamp/transform snapshots và rollback.
- Mới `public/js/simulation3d/core/drag-controller.js`: pending/active pointer
  session, capture/controls ownership, P01 drag/drop/cancel, candidate copy.
- Mới `tests/js/drag-motion.test.js`, `tests/js/drag-controller.test.js`:13tests.
- Mới `tests/e2e/drag.mjs`: browser movable/fixed/cancel/outside/resize/touch/cleanup.
- Mới `docs/tasks/3d-phase2/P03_DRAG_CONTRACT.md`, `P03_EVIDENCE.md`.
- Sửa `public/js/simulation3d/core/selection-controller.js`: optional drag factory
  và lifecycle hooks; core P01 giữ nguyên, drag=null giữ đúng default P02.
- Sửa `tests/e2e/selection-fixture.mjs`: thêm `{drag:true}` opt-in; default fixture
  vẫn4modules/capabilities.drag=false; P03 lazy6modules và policy/candidate capture.
- Cập nhật `docs/workflow/STATUS.md`, `HANDOFF.md`.

Giữ nguyên dirty work P01/P02/task docs có sẵn. Không sửa backend/Flask whitelist,
domain reducer/controller/transport/API/auth/CSRF/attempt/2D/production preview,
Scene Engine, factories/manifests hoặc dependencies. Vendor build không content diff.
Không Snap resolver,accept/score/persist/LLM/seed/migrate/commit/push/deploy.

## Test commands / kết quả thật

| Lệnh | Kết quả |
|---|---|
| `node --test tests/js/interaction-engine.test.js tests/js/object-picker.test.js tests/js/selection-controller.test.js` | 32PASS/0FAIL/0SKIP trước triển khai, dependency verified |
| `node --test tests/js/drag-motion.test.js` | 5PASS/0FAIL/0SKIP |
| `node --test tests/js/drag-controller.test.js` | 8PASS/0FAIL/0SKIP; final assertions được xác minh lại trong npm test |
| `node --test --test-name-pattern='drop candidate\|drag cancellation' tests/js/drag-controller.test.js` | 3PASS/0FAIL/0SKIP |
| `npm.cmd run build:vendor` | PASS exit0,Chart.js +Three.js ESM |
| `npm.cmd test` | **134PASS/0FAIL/0SKIP**,1424.94ms; baseline121 +13P03 tests |
| `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider` | **194PASS/40intentional Atlas SKIP**,5.84s; backend baseline không đổi |
| `node tests/e2e/drag.mjs` | PASS exit0,7groups; chạy lại sau final primary-button guard vẫn PASS |
| `node tests/e2e/selection.mjs` | PASS exit0,7groups default P02 không drag; log `d2-p03-selection.log` |
| `node tests/e2e/lab-modes.mjs` | Lần1 FAIL timeout final2D screenshot load; rerun toàn suite riêng **PASS exit0**,8groups |
| `node tests/e2e/all-labs-3d.mjs` | **PASS exit0,10/10lab**,1067same-origin requests/guest0attempt/console0 |
| `git diff --check` và strict UTF8/trailing-whitespace/final-newline scan11file P03 | PASS |
| Atlas persistence/transaction,hosted/Vercel,thiết bị vật lý/Safari | NOT RUN; không bắt buộc cho presentation drag P03 |

Python và server là child processes scrub credential/hosted env,persistence=false;
không `--atlas-integration`,không DB thật/LLM/secret writes hoặc sửa.env.
Giữ40Atlas skips theo guard mặc định, không bỏ test để đạt PASS.

Những phát hiện trong xác minh:

- Test parallel-ray bắt gặp trường hợp ray coplanar trả camera origin; đã thêm
  near-parallel guard trước intersectPlane để tránh model nhảy khi góc suy biến.
  Test clamp ban đầu chiếu điểm phía sau camera; đã sửa fixture thành điểm thực
  sự nằm trước camera, không sửa bounds policy để làm test qua.
- Final review thêm ignore secondary up / cancel mouse mất primary button, và
  kiểm tra rollback **ngay sau cancel**, không chờ pointerup mới đánh giá.
- lab-modes lần1 timeout30s ở `ready` sau mở trang2D để chụp ảnh cuối, sau khi
  guest/fallback/touch/student mock đều PASS. Lần chạy lại toàn bộ riêng PASS;
  không thay assertion/timeout hoặc bỏ test. Log lần lỗi được giữ tại
  `test-results/d2-p03-lab-modes-first-failure.log`; chưa chốt nguyên nhân timeout.

## Browser / manual / lifecycle

- Chrome **158.0.8127.89**,WebGL2 thật. Desktop1280×950 →1000×850; mobile390×844
  native touch qua Chrome emulation/CDP. Model/renderer/controls thật, không mock ray.
- Fixed microscope: click vẫn select; di chuyển pointer orbit camera, model không
  di chuyển/candidate0. Movable glass-slide: down và move3px chưa đổi model, >6px
  bắt đầu P01 dragging, model đi theo plane/offset, camera không đổi trong drag.
- Native pointer capture kéo ra ngoài canvas; full footprint giữ trong X±3.4/Z±2.3,
  không dưới floor0. Candidate insideCanvas=false/clamped=true, model rollback.
- Chọn/kéo từ2góc camera mới sau orbit; native resize giữa drag vẫn finite/bounded,
  drop rollback. Không snap/nhận hoàn thành chỉ vì drop.
- Escape/blur/pointercancel/native capture loss đều cancel,candidate không tăng;
  controls enabled khôi phục. Đổi mode unmount khi đang drag: rollback,listener0;
  remount +3cycles bổ sung: **16listeners** ổn định (15P02 +1drag capture down).
- Rời lab khi đang drag và late pointerup: không drop. Cleanup canvas0/RAF0/
  listeners0,controls=true.10helpers của5mounts dispose10geometry/10materials;
  owner dispose72model geometries/30materials/renderer1/controls1, đúng một lần;
  renderer memory geometries0/textures0, borrowed model material/color/opacity giữ nguyên.
- Mất WebGL context thật khi đang drag: wrapper terminal dispose,transform gốc
  được khôi phục,listener0; late up không candidate. Không tái dùng renderer mất context.
- Native touch kéo lam →drop1candidate/rollback; thêm ngón thứ2 trong drag hủy
  gesture,không candidate bổ sung,controls khôi phục. Mobile là emulation,chưa vật lý.
- Trong đoạn interaction/fixed orbit/drag/cancel/resize/remount: **0request mới**,
  text/state2D nguyên vẹn. Toàn drag suite95GET cùng origin,0attempt/mutation,
 0page/console errors. Student behavior chỉ kiểm tra mock trong regression lab-modes.
- Đã xem [ảnh desktop](../../../test-results/drag-desktop.png) và
  [ảnh mobile](../../../test-results/drag-mobile.png): model/khung selection theo
  vị trí kéo,nhãn `Đang kéo: Lam kính`. Đây là cảnh kiểm thử mô phỏng, không practice
  công khai và không trình bày dữ liệu thực nghiệm.
- Regression default P02 selection PASS (không drag); production2D/preview10lab
  mouse/keyboard/touch/lazy/contextloss/state/cleanup PASS. Không suy ra Atlas thật
  từ student mock hoặc benchmark/heap dài hạn từ những lần cleanup này.

Artifacts ignored: `test-results/drag-results.json`, `drag-{desktop,mobile}.png`,
`d2-p03-{drag,selection,js,python,lab-modes,all-labs-3d}.log`,log failure ở trên và
JSON của các suite baseline. Không expose artifact bằng Flask/CDN route mới.

## Local reproduce

Server riêng offline `http://127.0.0.1:5059/#/experiments`,session99052.
UI công khai vẫn2D/preview; harness chỉ bật bằng test. Không dừng server khác.
PowerShell trong repo,env chỉ trong process:

```powershell
$taskOfflineKeys=@('MONGODB_URI','MONGODB_DB_NAME','PRODUCTION_MONGODB_URI','SECRET_KEY','BIOLAB_TEST_MONGODB_URI','BIOLAB_TEST_DB_NAME','BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION','VERCEL','VERCEL_ENV','LLM_API_KEY')
foreach ($taskKey in $taskOfflineKeys) { Remove-Item -LiteralPath "Env:$taskKey" -ErrorAction SilentlyContinue }
$env:BIOLAB_PERSISTENCE_ENABLED='false'
$env:BIOLAB_ENV='development'
.venv/Scripts/python.exe -c "from app import app; app.run(host='127.0.0.1',port=5059,use_reloader=False)"
```

Terminal khác:

```powershell
$env:BIOLAB_BASE_URL='http://127.0.0.1:5059'
$env:BIOLAB_PLAYWRIGHT_MODULE='C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs'
node tests/e2e/drag.mjs
node tests/e2e/selection.mjs
node tests/e2e/lab-modes.mjs
node tests/e2e/all-labs-3d.mjs
```

## Acceptance criteria / readiness

| AC | Kết quả |
|---|---|
| Movable theo pointer ổn định/không nhảy/không vượt policy | PASS — offset +transformed parent math tests,footprint clamp/floor,actual mouse/touch/bounds/resize/camera |
| Drop/cancel một lần,transform/controls khôi phục,không domain action | PASS — frozen candidate/rollback/immediate cancel/late up/initial controls false+true;browser mode/route/contextloss/zero IO |
| Candidate API/test;2D/preview hoạt động | PASS — contract v1 +13tests/default P02/production regression10lab |
| Tests bắt buộc PASS,manual không blocker | PASS — finalJS134/Python194offline/build/4browser suites/QA2ảnh/diffUTF8;lab-modes full rerun PASS như đã ghi |

**3D-D2-P03 DONE; D2-P03-T01–T05 DONE.** D2-P04 READY về dependency P03,
manifest/anchors Day1 và drop candidate (chỉ đọc riêng dòng tiền điều kiện P04).
Chưa đọc/triển khai phần còn lại hoặc snap resolver; chờ user nghiệm thu/giao tiếp.
D1-P06 chưa thực hiện; hosted P01-04 vẫn BLOCKED riêng. Giới hạn: horizontal XZ
plane/rectangular footprint policy,không collision giữa dụng cụ,luôn rollback,
Chrome touch emulation,không persistence thật. Không commit/push/deploy.
