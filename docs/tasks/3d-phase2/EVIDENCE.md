# 3D-D2-P01 — Interaction Engine evidence

Ngày 2026-12-04 (Asia/Bangkok). Người dùng giao riêng P01; không D1-P06/D2-P02.
Branch `feature/3d-lab`. Baseline chỉ `?? docs/tasks/3d-phase2/`: giữ task docs người dùng.

## D2-P01-T01 — Audit đã xác minh

- `public/js/lab.js::mountLab` → `views/lab-mode-view.js::mountLab3dView` /
  `createPreviewController`: 2D mặc định, lazy preview, generation token chống mount
  muộn, `select2d`/`dispose` giải phóng engine khi đổi mode/lab.
- `simulation3d/views/lab3d-view.js` export `createSceneEngine` từ
  `core/scene-engine.js`; API thật: `scene`, `camera`, `mountContent`,
  `configureCamera`, `resetCamera`, `resize`, `dispose`. Canvas/controls chưa
  export; platform seam `createRenderer(canvas)` / `createControls(camera, canvas)`
  cho harness giữ reference, không cần mở API production.
- WebGL2 renderer, PerspectiveCamera Y-up, OrbitControls. Scene Engine sở hữu RAF,
  resize/visibility/contextlost listeners, controls, renderer, owned-root GPU.
  Interaction chỉ mượn reference, phải unmount trước khi dispose Scene Engine.
- `experiments/experiment-registry.js::loadExperiment3d`: 10 exact slug, lazy một
  scene; factory trả `{root, registry, camera?}`. `scene-builder.js::put` giữ ID
  instance, metadata; onion dùng `createOnionWorkbench`.
- `assets/lab-tools.js` / `asset-manifest.js`: 7 factories; `biology-models.js` /
  `biology-manifest.js`: 20 factories. Anchors là local coordinates, Object3D
  `anchor:<name>`; không phải drop target/domain action.
- Domain: `lab.js::createLabController` giữ view/transport và dispatch serial;
  `simulation/engine.js::{initialState,reduce}` thuần; `local-transport.js` chạy
  reducer guest; `http-transport.js` giữ attempt/snapshot/seq/retry student.
  Core không import/gọi các module này, không nhận score/attempt/snapshot.

### Inventory thực tế — 10/10 lab version 1

Đối chiếu `data/experiments.json`, `lab.js::simulatorRegistry`, `engine.js`;
chạy từng `loadExperiment3d(slug)()` và `initialState(slug)` thành công.
Mọi 2D state khởi tạo `active`, mọi preview có model/registry, không thiếu lab.
Module ở `public/js/simulation3d/experiments/`. Sau `:` là asset ID từ manifest.
Đây là presentation IDs, không tự chuyển thành action nghiệp vụ.

| ID = slug | Preview module | Registry ID : asset ID |
|---|---|---|
| onion-epidermis | onion-workbench.js | microscope, glass-slide, cover-slip, tweezers, dropper, onion-sample, onion-bulb (ID = asset ID) |
| photosynthesis-light | photosynthesis-scene.js | water-vessel:beaker; aquatic-plant:aquatic-plant; light-source:lamp; co2-control:conditions-panel; trial-record:record-board |
| seed-germination | germination-scene.js | control-tray/test-tray:seed-tray; water-dropper:dropper; conditions:conditions-panel; day-record:record-board |
| protist-observation | protist-scene.js | microscope:microscope; slide:glass-slide; coverslip:cover-slip; water:dropper; euglena-sample:euglena; paramecium-sample:paramecium |
| cell-comparison | cell-comparison-scene.js | microscope:microscope; slide:glass-slide; coverslip:cover-slip; water:dropper; leaf-sample:leaf-cell; animal-sample:animal-cell |
| stem-water-transport | water-transport-scene.js | control-cup/test-cup:beaker; control-celery/test-celery:celery; control-section/test-section:stem-section; dye-red/dye-blue:dropper; scissors:scissors |
| starch-digestion | digestion-scene.js | incubator:water-bath; control-tube/test-tube:test-tube; starch/amylase/water/iodine:reagent-bottle |
| lung-ventilation | ventilation-scene.js | bottle-lung-model:ventilation-model |
| mitosis-model | mitosis-scene.js | metaphase-cell:mitosis-cell; left-daughter/right-daughter:daughter-cell |
| dna-complement | dna-scene.js | dna-six-pairs:dna-helix |

Anchors: microscope `surface/stage/eyepiece/grip`; glass-slide/cover-slip/onion-bulb
`surface/sample/grip`; tweezers/dropper `surface/grip/tip`; onion-sample
`surface/grip`; mọi biology asset `surface/grip/observation`. Không tự đăng ký mesh.

### Test runner

`npm.cmd test` → `node --test tests/js/*.test.js`; `npm.cmd run build:vendor`;
`.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider`.
Browser: Playwright runtime sẵn có/Chrome/offline Flask; scene-engine,
onion-workbench, lab-modes, all-labs-3d suites. Atlas cần opt-in riêng;
P01 không cần persistence, không dùng credential/DB thật.

## Kết quả triển khai / kiểm thử

| Task | Kết quả | Bằng chứng |
|---|---|---|
| D2-P01-T01 | DONE | Audit/mapping10lab ở trên; xác minh API thật và factories/reducer khởi tạo |
| D2-P01-T02 | DONE | `core/interaction-engine.js`; [contract v1](INTERACTION_CONTRACT.md); 4 targeted contract/registry tests PASS |
| D2-P01-T03 | DONE | 15 unit tests PASS: transitions, reset, unmount/remount40cycles, duplicate canvas lock, partial-mount rollback, controls restore, terminal dispose |
| D2-P01-T04 | DONE | Test-only harness nối Scene Engine/7assets hành/OrbitControls/WebGL2 thật;20cycles, reset/lookup/route teardown PASS |
| D2-P01-T05 | DONE | Build, JS104, Python194 offline, harness và2 browser regression suites PASS; diff/UTF-8 kiểm tra cuối |

### File thay đổi trong P01

- Mới `public/js/simulation3d/core/interaction-engine.js`: registry explicit,
  snapshot/notification frozen, state machine và lifecycle; không dependency mới.
- Mới `tests/js/interaction-engine.test.js`: 15 tests liên quan contract/lifecycle.
- Mới `tests/e2e/interaction-engine-fixture.mjs`, `interaction-engine.mjs`: harness
  sample riêng, capture canvas/controls qua platform seam. `page.route` cấp đúng
  source module từ repo cho browser test; **không** nới whitelist Flask, không
  public harness route, không import core vào adapter/UI production.
- Mới `INTERACTION_CONTRACT.md`, `EVIDENCE.md` trong thư mục tài liệu phase này.
- Sửa `docs/workflow/STATUS.md`, `HANDOFF.md`.
- Giữ nguyên9 task docs người dùng có sẵn ở `docs/tasks/3d-phase2/`; không sửa
  backend, controller, reducer, transport, 2D/preview, assets hoặc dependencies.
  Build vendor chạy thành công, không có content diff vendor sau build.

### Lệnh và kết quả thực tế

| Lệnh | Kết quả |
|---|---|
| `node --test --test-name-pattern='interaction contract\|interaction registry' tests/js/interaction-engine.test.js` | 4 PASS/0FAIL/0SKIP |
| `node --test tests/js/interaction-engine.test.js` | 15 PASS/0FAIL/0SKIP |
| `npm.cmd run build:vendor` | PASS exit0, Chart.js + Three.js ESM |
| `npm.cmd test` | 104 PASS/0FAIL/0SKIP (baseline89 +15 core tests) |
| `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider` | 194 PASS/40 intentional Atlas SKIP,4.26s; baseline không đổi |
| `node tests/e2e/interaction-engine.mjs` | PASS exit0,4 nhóm kiểm tra tích hợp |
| `node tests/e2e/lab-modes.mjs` | PASS exit0,8 nhóm regression; log `test-results/d2-p01-lab-modes.log` |
| `node tests/e2e/all-labs-3d.mjs` | PASS exit0,10/10lab; log `test-results/d2-p01-all-labs-3d.log` |
| `git diff --check` + strict UTF-8/trailing-whitespace scan của8file P01 | PASS |
| Atlas persistence/transaction, hosted/Vercel, thiết bị vật lý/Safari | NOT RUN, không cần cho core P01; không suy ra persistence PASS từ mock |

Python/server chạy child process scrub credential/hosted env, persistence=false;
không `--atlas-integration`, không đọc `.env` để lấy secret/DB thật.
Không bỏ/sửa test cũ để đạt PASS. Lần đầu harness observer đếm1 thay vì4 listeners:
Scene Engine giữ own `canvas.addEventListener` sau khởi tạo renderer. Đã sửa
observer test để theo dõi đúng canvas, chạy lại harness PASS; không đổi production.

### Browser và lifecycle quan sát được

- Chrome **158.0.8127.89**, WebGL2 thật. Harness1280×900; production regression
  desktop1440×1050, mobile390×844,320/tablet768; touch là Chrome emulation.
- Harness đăng ký/query đúng7 model Day1.20 chu kỳ mount/select/drag/Escape/
  select/drag/drop/reset/select/drag/unmount;4 core listeners khi mounted,0 sau
  unmount; registry clear, controls khôi phục. Core không thay model/camera/state2D.
- Trong đoạn intent/lifecycle harness: **0 request mới**. Tổng43 GET gồm tải trang,
  modules và route library; **0 attempt/mutation**, console/page errors **0**.
- Core unmount vẫn giữ Scene Engine render/camera hoạt động. Rời lab khi đang drag:
  core cancel/dispose trước owner; canvas0/corelisteners0, controls enabled trở lại.
  Scene owner dispose renderer1/controls1/72geometries/30materials, đúng số kỳ vọng;
  không tài nguyên nào bị core dispose sớm. Dispose/cleanup lặp an toàn.
- `lab-modes`: cùng mounted2D/progress/tool/complete100,3cycles+rapid toggles,
  mouse/wheel/keyboard/touch/reset; pending import/route cancel và fallback
  import/noWebGL2/renderer/content/native contextlost PASS. Student **mock** giữ
  attempt/canonical state/sequence/pending/retry/logout; toggle không tạo request.
- `all-labs-3d`:10lab desktop/mobile, first valid2D action → preview → same2D,
  camera/touch, lazy đúng1scene, contextlost thực từng lab,4desktop cycles/lab và
  rapid clicks; cleanup canvas/RAF/listeners/GPU PASS.1.067requests same-origin,
  guest0attempt,0page/console errors. Không tuyên bố benchmark/heap dài hạn.
- Artifacts local ignored: `test-results/interaction-engine-results.json`,
  `all-labs-3d-results.json`, `lab-modes-results.json` và2logs nêu trên.
  Không phát sinh thay đổi UI cần nghiệm thu hình ảnh mới trong P01.

### Chạy lại local

PowerShell ở repo, env chỉ trong process; không sửa `.env`:

```powershell
$taskOfflineKeys=@('MONGODB_URI','MONGODB_DB_NAME','PRODUCTION_MONGODB_URI','SECRET_KEY','BIOLAB_TEST_MONGODB_URI','BIOLAB_TEST_DB_NAME','BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION','VERCEL','VERCEL_ENV','LLM_API_KEY')
foreach ($taskKey in $taskOfflineKeys) { Remove-Item -LiteralPath "Env:$taskKey" -ErrorAction SilentlyContinue }
$env:BIOLAB_PERSISTENCE_ENABLED='false'
$env:BIOLAB_ENV='development'
.venv/Scripts/python.exe -c "from app import app; app.run(host='127.0.0.1',port=5057,use_reloader=False)"
```

Terminal khác:

```powershell
$env:BIOLAB_BASE_URL='http://127.0.0.1:5057'
$env:BIOLAB_PLAYWRIGHT_MODULE='C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs'
node tests/e2e/interaction-engine.mjs
node tests/e2e/lab-modes.mjs
node tests/e2e/all-labs-3d.mjs
```

Server riêng đang chạy `http://127.0.0.1:5057/#/experiments` (session41735).
UI công khai vẫn chỉ2D/preview; harness chỉ chạy qua test. Không dừng server khác.

### Acceptance criteria và readiness

| AC | Kết quả |
|---|---|
| Core dùng chung, API/state contract rõ, không phụ thuộc lab | PASS — module không import domain/scene cụ thể, contract v1 và15tests |
| Mount/unmount/reset không lỗi/leak listener quan sát được | PASS — unit40remount, browser20cycles + route cleanup, controls/owner sống đúng vòng đời |
| Inventory/mapping được xác minh từ repo | PASS —10catalog/registry/factories/2D initial states/anchors ở audit |
| 2D/preview giữ hành vi, test bắt buộc PASS | PASS —JS104/Python194offline, lab-modes/all-labs10, no new domain/network integration |

**3D-D2-P01 DONE; D2-P01-T01–T05 DONE.** D2-P02 READY về dependency P01;
chờ người dùng nghiệm thu/giao tiếp, không thực hiện P02. Đã kiểm tra riêng dòng
tiền điều kiện của file P02 (P01 DONE/contract/lifecycle); không đọc/triển khai phần
còn lại. D1-P06 chưa được giao, giữ READY như cũ. Hosted gate P01-04 vẫn BLOCKED
riêng. Không commit/push/merge/deploy/seed/migrate/DB thật/LLM.
