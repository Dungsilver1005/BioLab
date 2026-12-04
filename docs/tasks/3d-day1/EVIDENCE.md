# BioLab 3D — Evidence 3D-D1-P01

Ngày kiểm tra: **2026-12-03 (Asia/Bangkok)**. Phạm vi: chỉ audit, nhánh Git, baseline và workflow P01. Kết quả dưới đây lấy từ lần chạy phiên này, không chép kết quả lịch sử.

## Nguồn đặc tả và baseline Git

- Đã đọc AGENTS.md, STATUS/HANDOFF trước phiên, README.md, package.json, scripts/build-vendor.mjs, vercel.json, .gitignore, requirements*.txt và mục A của docs/specs/07-EXTENSIONS.md; đọc README/P01 trong bản tổng hợp người dùng chỉ định.
- Đặc tả thực tế: [BioLab_3D_Day1_Plan.md](../BioLab_3D_Day1_Plan.md), mục `3D-D1-P01 — Audit repository, nhánh Git và baseline`. Bộ ZIP/từng file phase chưa có. Theo yêu cầu mới rõ ràng, dùng bản tổng hợp này; không tự tạo lại các phase chưa được giao. STATUS liên kết vào đúng heading trong bản tổng hợp.
- Repository: `E:/SmartBio`; origin đã xác minh là `https://github.com/Dungsilver1005/BioLab.git`, không sửa remote.
- Ban đầu ở `main`; `git diff --stat` và `git diff --cached --stat` rỗng. `git status --short` chỉ có `?? docs/tasks/BioLab_3D_Day1_Plan.md` — chính tài liệu người dùng giao. Không merge/rebase/cherry-pick đang dở. Không stash/reset/khôi phục file cũ.
- Ngoại lệ đầu vào: P01-T01 mô tả docs mới trong `docs/tasks/3d-day1/`; yêu cầu mới chỉ định file tổng hợp ở đường dẫn khác. Chấp nhận duy nhất tài liệu đó, bảo toàn nội dung, không coi là sửa đổi nghiệp vụ cần loại bỏ.
- SHA256 tài liệu trước/sau: `0CE883DFA4AC92D956D18007507690FC6BD0862A1FCF28A4355D9819114FC5A4`.
- `git fetch origin`: lần đầu sandbox không ghi được `.git/FETCH_HEAD`; chạy lại qua quyền mở rộng được duyệt, exit 0.
- Sau fetch, `git rev-list --left-right --count main...origin/main` → `0 0`.
- Base SHA: **`c39b0dfffbb09595a71d76fa5e65e94ad12cd165`** = main = origin/main = HEAD của feature sau tạo.
- Không có feature branch local/remote trước phiên. `git switch -c feature/3d-lab origin/main` → thành công; current branch **feature/3d-lab**, upstream tạm `origin/main` do lệnh tạo nhánh. Chưa tạo remote feature, không push/pull/merge.

## Mapping kiến trúc thực tế (path + symbol)

| Thành phần | Đường dẫn và symbol | Điểm tích hợp / giới hạn |
|---|---|---|
| HTML/entry | `public/index.html`: module `/js/app.js`; `public/js/app.js`: `startApp` | App ES modules thuần, không bundler cho mã ứng dụng |
| Router | `public/js/router.js`: `parseRoute`, `attemptPath` | `/#/lab/onion-epidermis`; student resume `/#/lab/onion-epidermis/attempt/<24hex>` |
| Navigation lifecycle | `public/js/app.js`: `navigate`, `cleanupLab`, `generation`, AbortController; cleanup trả từ `startApp` | Route mới gọi cleanup trước mount; logout đổi hash sau signOut. 3D phải gắn cleanup vào view đang có, không refactor router |
| UI registry | `public/js/lab.js`: `simulatorRegistry`, `renderLab`, `mountLab` | `onion-epidermis@1` → `mountMicroscope`; đủ 10 entries. Container `.simulation-placeholder` |
| Controller | `public/js/lab.js`: `createLabController`, `perform`, `dispatch`, `reset`, `destroy` | Mount trả `{render(snapshot), destroy()}`; reset hủy view/transport rồi tạo mới. Mode toggle tuyệt đối không gọi reset/mountLab/navigate |
| Onion view | `public/js/views/microscope-view.js`: `mountMicroscope`, `tools`, `messages`, `hints`, `draw`, `render`, `destroy` | Selection là state trình bày; snapshot từ controller. Canvas2D + ResizeObserver + AbortController; destroy abort listeners/disconnect observer |
| CSS | `public/css/styles.css`: `.sim-workbench`, `.sim-tools`, `.sim-targets`, `.microscope-observation`, `.sim-controls`, `.sim-feedback`, media max-width400 | Giữ 2D; CSS 3D sau này phải có scope riêng và responsive |
| Domain registry | `public/js/simulation/engine.js`: `registerExperiment`, `initialState`, `reduce`, `registry`; `common.js`: `actionShape`, `result`, `clone` | Reducer wrapper clone input/output, validate trước completed guard; không DOM/HTTP/clock/score |
| Onion reducer | `public/js/simulation/microscope.js`: `microscope.initial/validate/reduce`, `pairs`, `objectives` | data `{step:0, objective:null, focused:false}`; state `{experiment_id,version,status,data}`; không sửa |
| Guest | `public/js/simulation/local-transport.js`: `createLocalTransport`, `getSnapshot`, `dispatch`, `dispose` | Snapshot in-memory, điểm minh họa; không attempt API |
| Student create | `public/js/app.js`: nhánh lab trong `navigate`; `public/js/api.js`: `startAttempt` | Student vào lab chưa attemptId → POST `/api/attempts` → `attemptPath`. Đổi mode giữ hash/attemptId để không kích hoạt tạo lượt |
| Student dispatch | `public/js/simulation/http-transport.js`: `createHttpTransport`, `getSnapshot`, `dispatch`, `send`, `retry`, `dispose` | GET snapshot server; POST `/api/attempts/<id>/actions` với `{seq,action}`; retry giữ envelope,409 đồng bộ; mode không gọi dispatch/retry/fetch |
| HTTP/auth | `public/js/api.js`: `requestJson`, `postJson`, `fetchSession`; `public/js/auth.js`: `accountState`, `loadSession`, `signOut` | Same-origin/CSRF; giữ backend là nguồn điểm và ownership |
| Flask entry/static | root `app.py`: `app = create_app()`; `backend/app.py`: `create_app`, `PUBLIC_FILES`, `ASSET_SUFFIXES`, `public_file` | Flask static_folder=None; local/testing whitelist explicit cho JS/CSS/vendor. File JS3D mới sẽ cần whitelist, chỉ khi phase sau giao |
| Backend domain | `backend/routes/experiment.py`: `create`, `detail`, `action`; `backend/services/attempts.py`: `create_attempt`, `get_attempt`, `dispatch` | Routes → services → repositories. Python mirror `backend/simulation/engine.py`: `REGISTRY`, `initial_state`, `reduce`; `backend/simulation/microscope.py` |
| Điểm/atomicity | `backend/services/grading.py`: `procedure_score`; `backend/services/attempts.py`: `dispatch.callback`; `backend/repositories/attempts.py`: `cas_update`; `backend/repositories/action_logs.py`: `insert`, `replay` | Server reducer → score; snapshot/log cùng session.with_transaction + CAS/seq. Không thay backend/MongoDB/chấm điểm |
| DB client | `backend/database.py`: `get_client`, `get_database`, `validate_app_config` | Client reuse/bounded; không kết nối Atlas thật trong ngày1 |
| Catalog/fixtures | `data/experiments.json`, `data/experiment_content.json`; `tests/fixtures/` | Inventory catalog tách khỏi tool IDs của reducer. Giữ seed, version1, fixtures; JS/Python parity có baseline |

### Inventory và action IDs lab hành

- Nguồn UI `microscope-view.js:tools`: `forceps` (kẹp), `onion_sample` (mẫu), `dropper`, `coverslip`, `prepared_slide`; target buttons: `onion`, `slide`, `microscope`.
- Thứ tự reducer `microscope.js:pairs`: `forceps→onion`, `onion_sample→slide`, `dropper→slide`, `coverslip→slide`, `prepared_slide→microscope`.
- Action shape `{type,params}`: `use_tool {tool,target}`, `set_objective {x}` với x=4/10/40, `focus {mode}` với coarse/fine, `observe {}`. IDs này là contract sẵn có, không phải API 3D mới.
- Đặt lên kính ở step5 khởi objective4; tăng lần lượt sau lấy nét; coarse chỉ ở4; observe khi focused mới completed. Backend chấm `max(0,100−5×rejected_count)` khi completed; không tin điểm client.

## Phương án module ngày1 đã chốt trong phạm vi audit

```text
app.startApp / navigate → lab.mountLab → createLabController (giữ nguyên lifetime)
                                         └─ onion view adapter [P05, chưa tạo]
                                             ├─ 2D mountMicroscope mặc định
                                             └─ lazy lab3d-view [P05]
                                                 └─ core/scene-engine [P03]
                                                     └─ onion-workbench + lab-tools/manifest [P04]
scripts/build-vendor.mjs [P02] → public/vendor/three.js (ESM same-origin)
```

- Vị trí dự kiến: `public/js/simulation3d/core/scene-engine.js`, `assets/lab-tools.js`, `assets/asset-manifest.js`, `experiments/onion-workbench.js`, `views/lab3d-view.js`. Đây là thiết kế cho phase sau, chưa tạo module/code 3D.
- Scene Engine định hướng `createSceneEngine(container,options)` → scene/camera/mountContent/resize/resetCamera/dispose; workbench factory trả root + registry dụng cụ stable IDs. Adapter sở hữu engine và token pending-import, engine sở hữu renderer/RAF/controls/resize và dispose tài nguyên theo ownership.
- Chỉ bật capability cho `onion-epidermis@1`; giữ mount 2D cùng controller/transport sống khi toggle; ẩn/hiện vùng trình bày, bảo toàn snapshot/selection. Tạo engine trong vùng riêng, không thay innerHTML của toàn container 2D. `render(snapshot)` tiếp tục cập nhật 2D; 3D ngày1 chỉ preview, không phát action hoặc lấy thêm snapshot HTTP.
- Toggle không đổi route, không gọi `startAttempt`, controller.reset, transport.dispatch hay API; camera state chỉ là presentation. Cleanup trên destroy/reset/route/logout theo flow cũ; lỗi WebGL/import quay lại 2D giữ state. Việc kiểm thử adapter/lifecycle này thuộc P03–P05, chưa được nhận PASS tại P01.
- Router hiện tại hỗ trợ phương án view-only này; không thấy mâu thuẫn contract. Viewer `#/models/plant-cell` trong P05-01 cũ là scope khác, giữ nguyên trạng thái.

## Dependency, vendor, static và harness

- Node **24.19.0** (`E:/nodejs/node.exe`), npm **11.17.0**, `.venv/Scripts/python.exe` **3.12.13**; phù hợp README Node22–24/Python3.12. `pip check`: No broken requirements found.
- npm devDependencies hiện tại: Chart.js4.6.2, esbuild0.28.2, Vercel68.0.0; requirements Flask3.1.3/PyMongo4.20.2/dnspython2.8.0/pytest9.2.0. Có lockfile; chưa có `three`, không thêm dependency ở P01.
- `package.json:scripts`: `node --test tests/js/*.test.js`; `node scripts/build-vendor.mjs`. Script build chỉ Chart.js ESM/es2022/minified, external legal comments và copy license Chart/@kurkle/color. P02 phải giữ output/API này và pin exact Three.js vào lockfile; P01 chưa chọn version Three.js.
- `.gitignore`: node_modules/, public/vendor/, .venv/, .cache/, test-results/, .env*. Tuy vậy `git ls-files public/vendor` xác nhận4 snapshot đã tracked từ trước: chart.js, chart.js.LEGAL.txt, chart.LICENSE.md, color.LICENSE. Không tự bỏ tracking; P02 cần review cả diff generated snapshots và license theo convention thực tế. Build P01 chạy lại vendor hiện có; Git diff nghiệp vụ/vendor/dependency rỗng.
- Local: `/js/*`, `/css/styles.css`, `/vendor/chart.js` qua `backend/app.py:PUBLIC_FILES`; `/assets/*` có suffix whitelist. Vercel: framework flask native, root app.py, public/ qua CDN, exclude docs/tests/.env; CSP self-only. Chưa kiểm chứng Vercel/build hosted. URL module mới dự kiến `/js/simulation3d/...`, bundle `/vendor/three.js`; không URL `/public`/`/static`, không CDN ngoài.
- JS unit có controller/transport, schema/determinism/parity fixture, shell/auth/catalog. Python `tests/python/conftest.py`: fixture `isolated_runtime_environment`; Atlas chỉ qua `atlas_config` khi có `--atlas-integration` (mặc định skip).
- Browser: `tests/e2e/practice-helpers.mjs:openPractice`; `tests/e2e/run-phase02.mjs` gọi phase01/onion/photosynthesis/phase02; phase04.mjs/library04.mjs cho7 lab mới/thư viện. auth/phase03/persistence04 yêu cầu DB thật, không chạy ngày1. P01 chỉ cần smoke, chưa chạy full regression P06.
- Playwright-core **1.60.0** có sẵn ở `C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs`; Chrome **158.0.8127.89**, headless channel chrome. Không cài browser/dependency global.

### Cách chạy offline đã dùng

PowerShell child riêng từ root, xóa chỉ env trong child: MONGODB_URI/MONGODB_DB_NAME/PRODUCTION_MONGODB_URI/SECRET_KEY/BIOLAB_TEST_MONGODB_URI/BIOLAB_TEST_DB_NAME/BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION/VERCEL/VERCEL_ENV/LLM_API_KEY; không sửa user/machine env hoặc `.env`. Đặt `BIOLAB_PERSISTENCE_ENABLED=false`; pytest dùng BIOLAB_ENV=testing; Flask dùng development. `tests/python/conftest.py` còn cô lập từng unit test; các URI fixture là giả/mocked.

```powershell
$env:BIOLAB_PERSISTENCE_ENABLED='false'
$env:BIOLAB_ENV='development'
# Trong child đã loại các env credential/hosted nêu trên:
.\.venv\Scripts\python.exe -m flask --app app run --host 127.0.0.1 --port 5051 --no-reload
# Trong child browser riêng:
$env:BIOLAB_BASE_URL='http://127.0.0.1:5051'
$env:BIOLAB_PLAYWRIGHT_MODULE='C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs'
node tests/e2e/onion.mjs
node tests/e2e/phase01.mjs
```

Port5051 đã kiểm tra trống bằng socket.bind trước start. Dừng bằng Ctrl+C vào đúng exec session server riêng; không dừng server người dùng. URL đã test `http://127.0.0.1:5051/#/lab/onion-epidermis`; server đã dừng cuối audit, muốn mở lại cần startup offline như trên.

## Kết quả thực tế P01-T01–T04

| Lệnh / case | Kết quả | Evidence |
|---|---|---|
| git fetch / compare / switch | PASS | Exit0 sau cấp quyền;0/0; branch/base ở trên |
| .venv/Scripts/python.exe -m pip check | PASS | No broken requirements found |
| npm.cmd ci | FAIL lần đầu | EPERM đọc cache global; không sửa máy hay lockfile |
| npm.cmd ci --cache .cache/npm --no-audit --no-fund | PASS | Exit0, added6 packages/3s; warning allow-scripts esbuild, build thực tế vẫn PASS |
| npm.cmd run build:vendor | PASS | Exit0; Built public/vendor/chart.js |
| npm.cmd test | PASS | **61 passed /0 failed /0 skipped**,651.2336ms |
| .venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider | PASS offline | **169 passed /40 skipped**,4.11s; không --atlas-integration |
| node tests/e2e/onion.mjs | PASS | Exit0; native drag/drop sai/đúng, focus ordering, completed80/100 minh họa; keyboard/reset390 và320 completed100/100; reopen/console |
| node tests/e2e/phase01.mjs | PASS | Exit0; library10/search/filter/empty/reset,3 mounted labs, desktop/mobile, keyboard/focus, unknown route, network/retry, loading/navigation race |
| Inline Playwright network/static smoke (node --input-type=module) | PASS | Chrome158.0.8127.89; library10 → onion action tiến độ1; attemptRequests=0; X-BioLab-Auth=disabled; JS/CSS/vendor200; backend/.env/docs404 |
| git diff --check / workflow consistency | PASS | Kiểm tra cuối:6 hàng3D, task cũ nguyên vẹn, source/dependency diff rỗng, hash plan nguyên vẹn |
| Atlas / Vercel / WebGL / Three.js | NOT RUN | Ngoài scopeP01;40 Atlas SKIP chủ đích, không phải persistence PASS; WebGL gate từP03 |

Screenshot có sẵn trong `test-results/` (ignored): onion-desktop.png (1440×1050 viewport), onion-390.png, onion-320.png (390/320×844 viewport), home-desktop.png, library-desktop.png, home/library/lab mobile theo harness. Đã mở và kiểm tra trực quan **onion-desktop.png** và **onion-320.png**: feedback/hoàn thành rõ, không overflow. Dữ liệu là mô phỏng, không tài khoản/thông tin cá nhân. Không báo FPS/WebGL từ smoke2D.

## AC và workflow

| Tiêu chí | Kết quả | Bằng chứng |
|---|---|---|
| AC-01 | PASS | feature/3d-lab từ origin/main đã fetch, base SHA rõ, plan hash nguyên, không sửa remote/mất dữ liệu |
| AC-02 | PASS | Mapping path+symbol, action/tool IDs, lifecycle, guest/student, static/vendor/harness và sơ đồ tích hợp ở trên |
| AC-03 | PASS | Build/JS61/Python169PASS40SKIP; smoke Chrome thật PASS; npm ci cache workspace khắc phục lỗi quyền |
| AC-04 | PASS | STATUS đúng6 hàng; HANDOFF/EVIDENCE cập nhật; không sửa code nghiệp vụ/backend/DB/scoring; chưa commit/push/merge/deploy |

P01-T01/T02/T03/T04 **DONE**. 3D-D1-P01 **DONE**; P02 **READY**, P03–P06 **TODO**, tất cả chưa được giao/chưa thực hiện.

P04-08 vẫn DONE theo hồ sơ trước và có code10lab/fixtures/harness thực tế; baseline offline phiên này PASS nhưng không tái xác nhận Atlas209 lịch sử. P01-04 vẫn BLOCKED Vercel, không dùng lời báo deploy để đóng gate. Phạm vi local3D người dùng duyệt không cần gate hosted và không mở quyền DB ngày1. Không có blocker P01/P02; cần kiểm chứng WebGL thật trước P03 và browser lifecycle/fallback ởP05/P06. Bản task cũ P05-01 không được khôi phục/thực hiện.

File do phiên này thay đổi: docs/workflow/STATUS.md, docs/workflow/HANDOFF.md; thêm docs/tasks/3d-day1/EVIDENCE.md. File plan untracked đầu vào được giữ nguyên. node_modules/cache/screenshot là output local ignored; vendor generated có4 snapshot tracked nhưng build không tạo diff; package.json/package-lock/requirements/public source/backend/data/tests không sửa.

**Dừng tại P01, chờ người dùng nghiệm thu/giao P02.** Chưa triển khai Three.js hoặc phase sau; không commit/push/merge/deploy.

---

## 3D-D1-P02 — Tích hợp Three.js và pipeline vendor

Ngày thực hiện: **2026-12-03 (Asia/Bangkok)**. Chỉ P02 đã được người dùng giao; P01 ở trên là hồ sơ lịch sử được giữ nguyên. **P02-T01/T02/T03 DONE, phase DONE, AC-01–04 PASS**. P03 chỉ READY theo dependency, chưa triển khai.

### Đầu vào và kiểm tra dependency

- Đã đọc AGENTS.md, STATUS.md, HANDOFF.md, toàn bộ evidence P01 và phần P02 trong BioLab_3D_Day1_Plan.md; đối chiếu code/build/static/harness thực tế. P01 DONE đã được người dùng nghiệm thu, có baseline JS61/Python169+40SKIP/build/smoke và mã/tests tương ứng.
- Git đầu phiên: **feature/3d-lab**, HEAD/base `c39b0dfffbb09595a71d76fa5e65e94ad12cd165`. Đã có STATUS/HANDOFF modified, docs/tasks/3d-day1/ và file plan untracked từ P01; bảo toàn, không reset/stash/checkout/commit/push/merge/deploy.
- Plan không sửa; SHA256 vẫn `0CE883DFA4AC92D956D18007507690FC6BD0862A1FCF28A4355D9819114FC5A4`. EVIDENCE chỉ append phần P02, không sửa nội dung P01; HANDOFF được thay bằng bàn giao hiện tại theo AGENTS.
- Node **24.19.0**, npm **11.17.0**, esbuild **0.28.2**, Chart.js **4.6.2**, Vercel CLI **68.0.0**; Node nằm trong engines `>=22 <25`. Package/lock chưa có three trước P02.

### P02-T01 — dependency DONE

- Chọn **three 0.187.0 / revision187**, stable `dist-tags.latest` từ truy vấn trực tiếp registry `npm.cmd view three version dist-tags license engines --json --cache .cache/npm --fetch-retries=0 --fetch-timeout=15000`. Output version/latest0.187.0, licenseMIT, không khai báo engines hạn chế khác.
- Lý do: stable hiện tại, core ESM + addon chính thức cùng package, tương thích bundler ESM hiện có/targetes2022; không cần dependency runtime bổ sung. Node24/esbuild0.28.2 đã được chứng minh bằng build/import thật, không chỉ dựa metadata.
- Nguồn chính thức đã đối chiếu: [npm package](https://www.npmjs.com/package/three), [installation/addons](https://threejs.org/manual/pages/installation.html), [OrbitControls](https://threejs.org/docs/pages/OrbitControls). Dùng npm/build tool và import addon đúng package; không thêm Vite/framework/import map/CDN.
- Lệnh thực tế: `npm.cmd install --save-dev --save-exact three@0.187.0 --cache .cache/npm --no-audit --no-fund --fetch-retries=0 --fetch-timeout=15000` → **exit0, added1**. Chỉ thêm exact devDependency và một entry lock `node_modules/three` (resolved registry + SHA512 integrity + MIT); các package cũ so sánh metadata với Git HEAD đều bằng nhau.
- npm view trong sandbox ban đầu EACCES network; view/install chạy lại qua quyền network mở rộng được duyệt, PASS. Cache workspace `.cache/npm` theo P01; không đổi cache global/machine config/audit fix.
- Cảnh báo npm allow-scripts cho esbuild0.28.2 vẫn có, không thay policy/install script; build thực tế PASS.
- License đọc từ `node_modules/three/LICENSE`: MIT, Copyright ©2010–2026 three.js authors; copy byte-identical vào output. Không sử dụng tài nguyên/model bên ngoài.

### P02-T02 — pipeline DONE

- Giữ nguyên đoạn build Chart.js + license Chart/@kurkle/color; cùng `npm run build:vendor` chạy tiếp entry Three.js:

```js
export * as THREE from 'three';
export { OrbitControls } from 'three/addons/controls/OrbitControls.js';
```

- Esbuild `bundle:true`, `format:esm`, `target:es2022`, `minify:true`; Three dùng `legalComments:'linked'` để giữ legal comments trong file riêng và liên kết từ JS. Chart giữ nguyên `external` như baseline.
- Một module `public/vendor/three.js` chỉ export **THREE, OrbitControls**. Esbuild metafile kiểm chứng đúng4 input: build/three.core.js, build/three.module.js, examples/jsm/controls/OrbitControls.js, virtual entry. Chỉ một core, không toàn bộ examples, không unresolved/external import/chunk.
- Node và Chrome kiểm chứng `typeof THREE.Scene === 'function'`, `typeof OrbitControls === 'function'`, `OrbitControls.prototype instanceof THREE.Controls`; Chrome import lặp cùng URL trả cùng module namespace. Không tạo scene/renderer/camera/lighting trong test hoặc feature.
- Cách dùng cho module3D tương lai (chỉ tài liệu, chưa nối vào app2D):

```js
const { THREE, OrbitControls } = await import('/vendor/three.js');
// Từ public/js/simulation3d/core/scene-engine.js, đường dẫn tương đối tương đương:
// import { THREE, OrbitControls } from '../../../vendor/three.js';
```

- Mọi module3D phải dùng cùng vendor URL; không import raw npm/addon riêng trong browser. App2D hiện không import/preload bundle; browser xác minh không có request Three khi mở lab hành và không có globalThis.THREE sau explicit import.

| Output | Raw bytes | Gzip bytes đo local | License/legal |
|---|---:|---:|---|
| public/vendor/three.js | 769439 | 196117 | ESM; linked legal comment |
| public/vendor/three.js.LEGAL.txt | 188 | — | Copyright/SPDX MIT từ cả2 core files |
| public/vendor/three.LICENSE | 1081 | — | MIT đầy đủ, byte-identical source |
| public/vendor/chart.js | 208469 | 71900 | Giữ nguyên bundle/API/license P01 |

- SHA256 Three bundle `c8c0c650c48446d1ba5d325f98353752468e34828c7a7c4cd12c4643ec085357`; legal `cc7cc7e2f53d5db0235ab2226e85fc6e91655161573b39813b41bb00e5919674`; MIT `8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc`.
- Lock SHA256 sau install/ci/build `5bc0d09d8073a1fd15aa12d9dc543bbe7850a08b132761553d20179c7b617f11`. Hash snapshot local ở `.cache/p02-build-hashes.json` (ignored).
- Đã xóa **chỉ3 output Three mới ignored** rồi build lại từ lock/node_modules; cả3 tái sinh cùng hash. Build lặp giữ nguyên lock và mọi hash Chart/Three/license. Bốn snapshot Chart tracked không có Git diff; không đổi .gitignore/tracking hay tự commit generated vendor.
- `backend/app.py` chỉ thêm chính xác3 path Three bundle/legal/license vào PUBLIC_FILES của adapter local. Không nới directory/suffix, không đổi nghiệp vụ Flask/MongoDB/reducer/chấm điểm. Test public200/MIMEJS + private/traversal404; adapter production tắt vẫn404 cho vendor.
- Đối chiếu [Vercel Flask static/build docs](https://vercel.com/docs/frameworks/backend/flask): public/** được phục vụ qua platform CDN; root app.py/factory, self-only CSP, vercel.json và production config giữ nguyên. Bundle tự chứa, không import node_modules ở runtime và không có CDN ngoài.
- **Giới hạn hosted:** chưa có `.vercel` project/link hoặc buildCommand trong repo, chưa chạy Vercel hosted build/deploy. Three outputs đang ignored nên pipeline hosted tương lai phải chạy `npm ci` + `npm run build:vendor` trước khi thu public/. Đã kiểm tra clean vendor build local/đường dẫn tương thích; không khẳng định automatic hosted build được cấu hình hoặc P01-04 PASS. Không sửa production config để đóng gate ngoài scope.

### P02-T03 — kết quả kiểm thử thực tế DONE

| Lệnh/case | Kết quả P02 | So với P01 |
|---|---|---|
| npm.cmd ci --cache .cache/npm --no-audit --no-fund --offline | PASS, exit0, added7 | Cache workspace dùng lại, lock hợp lệ; không network cần thiết sau install |
| npm.cmd run build:vendor | PASS, exit0; Chart+Three | Thêm bundle Three, Chart giữ nguyên |
| Clean Three regenerate + repeat build/hash | PASS | Không thay lock/Chart,3 output Three tái lập |
| npm.cmd test | **62 PASS/0FAIL/0SKIP**,987.7547ms | Baseline61 +1 test import/shared-core/Chart; không bỏ/sửa test JS cũ |
| .venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider | **174 PASS/40 Atlas SKIP**,5.10s | Baseline169 +3 public mapping/+2 private paths; production guard assert thêm; skip Atlas giữ nguyên |
| Node import + esbuild metafile | PASS | THREE.Scene/OrbitControls/shared base/Chart scatter; không bare import/core trùng |
| node tests/e2e/vendor3d.mjs | PASS, exit0 | Chrome same-origin/cache/shared-core/lazy/no global/no CDN; bundleJS+legal200/private404 |
| node tests/e2e/photosynthesis.mjs | PASS, exit0 | Chart thực render scatter0/70/100,CO2,cap10,reset,390/320,keyboard,destroy/reopen |
| node tests/e2e/onion.mjs | PASS, exit0 | Baseline smoke2D giữ nguyên: drag đúng/sai,focus/zoom,complete,reset,390/320,keyboard,reopen |
| node tests/e2e/phase01.mjs | PASS, exit0 | Library/search/grade/empty/reset/keyboard/mobile/network/retry/race giữ nguyên |
| git diff --check + scope review | PASS | Không diff app2D/reducer/services/repos/data/Chart/production; plan hash giữ nguyên |

- Python/server trong child shell loại env credential/hosted như P01, BIOLAB_PERSISTENCE_ENABLED=false; Python testing, server development. Không --atlas-integration/DB thật/seed/LLM.40 skips có chủ đích, không coi là Atlas nghiệm thu lại.
- Browser dùng Playwright-core1.60.0/Chrome có sẵn như P01; BIOLAB_BASE_URL=http://127.0.0.1:5052 và BIOLAB_PLAYWRIGHT_MODULE cùng path hướng dẫn P01. Port5052 kiểm tra trống trước start; server riêng đã dừng bằng Ctrl+C và xác minh port đóng. Không dừng server/preview khác của người dùng.
- Đã xem `test-results/photosynthesis-320.png` và `onion-desktop.png`: chart/feedback rõ, mobile không overflow; harness vẫn sinh các ảnh390/320 khác. Ảnh/cache/build outputs local ignored; không dữ liệu nhận dạng/tài khoản thật.

### AC, rà scope và bàn giao

| AC | Kết quả | Bằng chứng |
|---|---|---|
| AC-01 | PASS | three0.187.0 exact+lock/MIT thật; dependency cũ không đổi; không framework ngoài scope |
| AC-02 | PASS | npm ci+clean/repeated build; ESM local Node/Chrome, shared core, Chart actual rendering PASS |
| AC-03 | PASS | JS62/Python174+40SKIP,static/private/production guard; không scene/UI feature hoặc đổi mô phỏng2D |
| AC-04 | PASS | Version/path/size/import/license/commands/diff trong phần này, STATUS và HANDOFF cập nhật |

- File P02 sửa: `package.json`, `package-lock.json`, `scripts/build-vendor.mjs`, `backend/app.py` (chỉ whitelist), `tests/python/test_app.py`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md`; append `docs/tasks/3d-day1/EVIDENCE.md` đã có từ P01.
- File P02 mới: `tests/js/vendor.test.js`, `tests/e2e/vendor3d.mjs`. Output generated mới ignored: `public/vendor/three.js`, `public/vendor/three.js.LEGAL.txt`, `public/vendor/three.LICENSE`. File plan untracked đầu vào giữ nguyên; không tính là thay đổi P02.
- Diff reviewed: lock chỉ8 dòng thêm, package1, vendor script15, backend1 dòng whitelist, Python3 dòng bổ sung; test mới chỉ kiểm chứng vendor/static/lazy. Không đổi HTML/CSS/app2D/reducer/transport/API/business backend/MongoDB/production config/requirements/Chart.
- Không blocker P02. Namespace bundle ~751KiB raw/~192KiB gzip local; giữ một bundle theo export contract, chỉ load khi người dùng yêu cầu3D ở phase sau. Không suy luận FPS/WebGL/encoding trên CDN từ số đo gzip.
- P03 **READY theo dependency**, chờ người dùng nghiệm thu/giao. WebGL thật/renderer/camera/lighting thuộc P03; lifecycle/fallback thuộc P05/P06, chưa kiểm chứng ở P02. P01-04 hosted gate vẫn BLOCKED; không tự đóng hoặc deploy.

**Dừng sau P02. Không thực hiện P03–P06 hoặc task OPTIONAL; không commit/push/merge/deploy.**

---

## 3D-D1-P03 — Xây dựng 3D Scene Engine

Ngày thực hiện: **2026-12-03 (Asia/Bangkok)**. Người dùng đã nghiệm thu P01/P02 và giao duy nhất P03. **P03-T01/T02/T03 DONE; phase DONE; AC-01–04 PASS**. P04 READY theo dependency, chưa triển khai.

### Đầu vào và phạm vi

- Đã đọc AGENTS.md, STATUS.md, HANDOFF.md, đặc tả chung/P03 trong BioLab_3D_Day1_Plan.md và evidence/bàn giao P02; đối chiếu code build/static/vendor/test thực tế. Đặc tả có P03-T03 ngoài T01/T02 trong prompt; đã thực hiện đủ.
- Branch đầu/cuối **feature/3d-lab**, HEAD `c39b0dfffbb09595a71d76fa5e65e94ad12cd165`; P02 DONE có three0.187.0, vendor THREE+OrbitControls cùng core, baseline62/174+40SKIP và mã/test tương ứng.
- Worktree đầu phiên đã modified backend/app.py, STATUS/HANDOFF, package/lock, build-vendor, tests/python/test_app.py; untracked plan/evidence/vendor3d.mjs/vendor.test.js từ P01/P02. Bảo toàn toàn bộ, không reset/stash/checkout/commit/push/merge/deploy.
- SHA256 plan vẫn `0CE883DFA4AC92D956D18007507690FC6BD0862A1FCF28A4355D9819114FC5A4`; Three bundle vẫn `c8c0c650c48446d1ba5d325f98353752468e34828c7a7c4cd12c4643ec085357`; lock vẫn `5bc0d09d8073a1fd15aa12d9dc543bbe7850a08b132761553d20179c7b617f11` (như P02). Không đổi version/dependency/build; Chart tracked outputs không diff.

### P03-T01 — Core và API: DONE

- Module `public/js/simulation3d/core/scene-engine.js` import `../../../vendor/three.js`. Import không tạo canvas/renderer hoặc truy cập browser globals. Scene/camera/renderer/controls riêng từng instance; độc lập lab/router/reducer/HTTP/auth/DB.
- Nền0xf1f5f9, Y-up, đơn vị world minh họa; Perspective45°, near0.1/far100, position(7,6,9), target(0,0.5,0). HemisphereLight2 và DirectionalLight3 tại(4,8,5), không shadow/postprocessing.
- OrbitControls distance4–22, polarπ/12 đếnπ/2−0.08 (~15°–85.42°), azimuth±π; pan/damping tắt. Chuột trái/một ngón xoay, wheel/hai ngón zoom; reset position và target đã save.
- ResizeObserver theo clientWidth/clientHeight (fallback window.resize), CSS canvas100%, setSize(...,false), cập nhật aspect/projection; DPR cap2, options.maxPixelRatio có thể hạ1–2. Container0x0 không đổi projection, pause loop; tab hidden pause/resume.

```js
// Trong browser; container cần width/height CSS dương.
const { createSceneEngine, SceneEngineError } = await import('/js/simulation3d/core/scene-engine.js');
const { THREE } = await import('/vendor/three.js');
let engine;
try {
  engine = createSceneEngine(container, {
    maxPixelRatio: 2,
    onError(error) { /* runtime: engine đã cleanup; caller có thể hiện fallback */ },
  });
  const root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: 0x2563eb })));
  engine.mountContent(root); // chuyển exclusive ownership; root chưa có parent
  engine.resetCamera();
  engine.resize();
} catch (error) {
  if (!(error instanceof SceneEngineError)) throw error;
  // Init thất bại đã cleanup; caller tự quyết định UI fallback.
}
engine?.dispose(); // khi view unmount; gọi lặp an toàn
```

API trả `scene`, `camera`, `mountContent(root, {owned:true})`, `resetCamera()`, `resize()`, `dispose()`. Scene/camera dùng quan sát; thêm/thay nội dung qua mountContent để ownership nhất quán. Root thay thế được detach/dispose trước khi gắn root mới. Argument thứ3 là platform seam cho unit/harness (renderer/controls/RAF/ResizeObserver), không cần trong ứng dụng.

### P03-T02 — Lifecycle, GPU và lỗi: DONE

- Một RAF pending mỗi instance; resize/reset không mở loop khác, không tạo GPU objects theo frame. Dispose cancelRAF, disconnect observer/listeners, controls.dispose, remove renderer canvas listeners (kể cả partial init), detach root, dispose GPU, clear scene, renderer.dispose, release context riêng, remove canvas. Dispose lặp/resize/reset sau dispose là no-op; mount sau dispose báo ENGINE_DISPOSED.
- Root owned chuyển **toàn bộ** geometry/material/texture descendants cho engine, không được share ra consumer khác. Set dedupe geometry/material arrays/texture maps/nested shader uniforms. Object3D detach/clear references, không có dispose chung; không đóng ImageBitmap/image của texture.
- Shared resource dùng `{owned:false}`: chỉ detach root, caller dispose sau consumer cuối; không tự ref-count. Root đã có parent bị từ chối. Unit xác minh geometry share không bị dispose khi A kết thúc, B vẫn render; browser kiểm chứng hai renderer thật độc lập.
- Canvas/context luôn do instance tự tạo; không nhận context bên ngoài. ForceContextLoss chỉ trên context riêng sau gỡ handlers; init dở release context qua WEBGL_lose_context nếu đã tạo. Không force loss context view khác.
- Probe WebGL2 trước default renderer constructor (Three0.187.0 cần WebGL2). Init throw SceneEngineError với WEBGL_UNAVAILABLE/INITIALIZATION_FAILED và cleanup tài nguyên dở dang. OrbitControls tạo chưa connect để engine có thể dispose nếu connect/config lỗi.
- Runtime context loss/render/resize lỗi → dispose terminal rồi onError với WEBGL_CONTEXT_LOST/RENDER_FAILED/RESIZE_FAILED, không retry/auto restore; callback lỗi được cô lập. INVALID_CONTAINER/INVALID_CONTENT/ENGINE_DISPOSED là lỗi dùng API. UI fallback tích hợp thuộc phase sau.

### P03-T03 — Kiểm thử độc lập: DONE

Harness `tests/e2e/scene-engine.mjs` dùng `scene-engine-fixture.mjs`, inject section test trên same-origin Flask offline, không sửa DOM2D hoặc thêm route demo public. Cảnh tự tạo: plane9×7, hộp xanh1.5, cầu cam0.9, hộp xanh lá0.8; một DataTexture trắng1×1 tự tạo để kiểm chứng upload/dispose texture. Fixture/nút reset/gỡ/dựng lại chỉ nằm trong tests.

| Lệnh/case | P03 thực tế | So baseline P02 |
|---|---|---|
| `node --test tests/js/scene-engine.test.js` | 6 PASS/0FAIL | Mới: inert import, loop/resize/reset/DPR/hidden, ownership/share, init và runtime failures |
| `npm.cmd run build:vendor` | PASS exit0 | Chart/Three/hash/lock giữ nguyên |
| `npm.cmd test` | **68 PASS/0FAIL/0SKIP**,706.2418ms | 62→68, giữ nguyên mọi test cũ |
| `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider` | **175 PASS/40 Atlas SKIP**,5.29s | 174→175, thêm1 exact static mapping; production adapter vẫn404 |
| `node tests/e2e/vendor3d.mjs` | PASS exit0 | ESM/singleton/lazy/Chart/private404 giữ nguyên |
| `node tests/e2e/photosynthesis.mjs` | PASS exit0 | Chart/table/trials/CO2/reset/390/320/destroy giữ nguyên |
| `node tests/e2e/onion.mjs` | PASS exit0 | Drag/drop/keyboard/completion/reset/390/320/reopen giữ nguyên |
| `node tests/e2e/phase01.mjs` | PASS exit0 | Library/3lab/search/network/retry/race/390/320 giữ nguyên |
| `node tests/e2e/scene-engine.mjs` | PASS exit0, Chrome158.0.8127.89 | WebGL2/lifecycle/touch gate mới |
| `git diff --check` | PASS exit0 | Không whitespace errors; warning LF→CRLF theo Git config cũ |

Python/Flask chạy child shell scrub MONGODB_URI/MONGODB_DB_NAME/PRODUCTION_MONGODB_URI/SECRET_KEY/BIOLAB_TEST_MONGODB_URI/BIOLAB_TEST_DB_NAME/BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION/VERCEL/VERCEL_ENV/LLM_API_KEY, persistence=false; pytest testing, Flask development. Không Atlas/seed/migrate/LLM;40 skips có chủ đích, không coi persistence là PASS.

**Browser thực**, raw result: `test-results/scene-engine-results.json` (ignored):

- Chrome **158.0.8127.89**, WebGL2RenderingContext thật,4 draw calls/1242 triangles; canvas1094×480 ở viewport1280×1000. Đã xem screenshot, xác minh thấy plane/hộp/cầu/màu; không chỉ dựa canvas tồn tại/mock.
- Native mouse drag thay camera, wheel thay distance, reset đúng position/target. Wheel cực trị clamp4/22; đặt camera dưới plane rồi controls.update clamp polar. Resize390/320 giữ aspect, không overflow; height0 pause rồi height360 resume.
- Năm instance đều render (lần cuối renders=[142,3,3,3,3]); hai instance đồng thời, dispose A vẫn render B; ba remount đều render trước dispose. Sau dispose lặp: canvas0, pendingRAF=[0,0,0,0,0], engine/vendor listener0, renders không tăng. Mỗi instance renderer/controls/observer dispose1; geometry4/material4/texture1 dispose; renderer.info.memory geometries0/textures0.
- Listener instrumentation ghi đăng ký từ stack scene-engine.js/vendor/three.js, đối chiếu remove theo target/type/function/capture. Lần chạy đầu đếm cả global input listeners Playwright; đã sửa harness chỉ đo ownership engine/vendor, vẫn đo controls. Đây là lỗi instrumentation, không sửa/bỏ test cũ.
- Renderer init throw sau đăng ký listener cleanup PASS; default factory success render primitive thật rồi cleanup PASS. Chặn getContext('webgl2') trả null → WEBGL_UNAVAILABLE/canvas0/listener0. Actual WEBGL_lose_context → onError một lần, canvas/RAF/listener0; không exception/console.error bất thường.
- Sau lỗi3D,2D forceps→onion vẫn tăng progress0→1. Request chỉ same-origin, không attempt/action; view2D không import engine/vendor trước khi test explicit3D.
- Chrome mobile emulation390×844, hasTouch/isMobile=true, DPR3 cap2. CDP native touch một ngón xoay, pinch hai ngón zoom, tap reset PASS; chưa test điện thoại vật lý.

**Screenshot thực**, local ignored theo convention repo:

- `test-results/scene-engine-desktop.png` — **đã xem**: cảnh sáng, góc chéo xuống plane, hộp/cầu/màu rõ.
- `test-results/scene-engine-390.png`, `scene-engine-320.png` — **đã xem bản320**: toolbar/canvas vừa chiều ngang, hình học không kéo giãn; plane có thể crop bởi frustum hẹp.
- `test-results/scene-engine-touch.png` — mobile touch/DPR2 sau reset.

### Kiểm tra trực tiếp và chạy lại

Server offline riêng **đang chạy tại http://127.0.0.1:5053** (exec session14108, persistence=false/không credential); Flask bind thành công đúng địa chỉ/port này, không dừng server khác. Kiểm tra port qua Get-NetTCPConnection bị sandbox từ chối; HTTP health và static trực tiếp đã xác minh thay thế. URL trực tiếp vẫn hiển thị2D. Harness inject cảnh test, không route demo public vĩnh viễn. Từ PowerShell tại E:/SmartBio:

```powershell
$env:BIOLAB_BASE_URL='http://127.0.0.1:5053'
$env:BIOLAB_PLAYWRIGHT_MODULE='C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs'
node tests/e2e/scene-engine.mjs --demo
```

Chrome mở cửa sổ, chạy các kiểm tra rồi giữ cảnh với nút **Đặt lại góc nhìn / Gỡ cảnh / Dựng lại cảnh**. Đóng Chrome để kết thúc. Không --demo thì headless regression; BIOLAB_BROWSER_PATH cho phép dùng Chrome có sẵn. Không cài dependency/browser mới; Playwright path là runtime local, không phải dependency sản phẩm.

Nếu server đã dừng, chạy block sau trong **terminal PowerShell riêng**. Env chỉ đổi trong process đó, không sửa .env/user/machine env; Ctrl+C để dừng đúng server5053:

```powershell
$taskOfflineKeys=@('MONGODB_URI','MONGODB_DB_NAME','PRODUCTION_MONGODB_URI','SECRET_KEY','BIOLAB_TEST_MONGODB_URI','BIOLAB_TEST_DB_NAME','BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION','VERCEL','VERCEL_ENV','LLM_API_KEY')
foreach ($taskKey in $taskOfflineKeys) { Remove-Item -LiteralPath "Env:$taskKey" -ErrorAction SilentlyContinue }
$env:BIOLAB_PERSISTENCE_ENABLED='false'
$env:BIOLAB_ENV='development'
.\.venv\Scripts\python.exe -m flask --app app run --host 127.0.0.1 --port 5053 --no-reload
```

### AC, file thay đổi và giới hạn

| Acceptance criterion P03 | Kết quả | Bằng chứng |
|---|---|---|
| AC-01: core độc lập, scene/camera/lighting/renderer/controls, primitive render thật | PASS | ES module độc lập, WebGL2/4 calls/1242 triangles, ảnh đã xem |
| AC-02: xoay/zoom/reset/resize, một canvas mỗi instance, không chặn app ngoài container | PASS | Mouse/touch/clamp/reset target/desktop390/320/DPR,2D sau lỗi |
| AC-03: >=3 mount/unmount, dispose lặp, không loop/listener/canvas dư, WebGL lỗi có kiểm soát | PASS | Năm instance/ba remount có render/hai renderer đồng thời, counters0, context loss/noWebGL/init throw |
| AC-04: unit/JS/browser PASS, workflow/evidence đủ, chưa UI lab/tool/API | PASS | JS68/Python175+40SKIP/build/Chrome suites/diff-check, STATUS/HANDOFF cập nhật |

File **mới P03**: `public/js/simulation3d/core/scene-engine.js`, `tests/js/scene-engine.test.js`, `tests/e2e/scene-engine-fixture.mjs`, `tests/e2e/scene-engine.mjs`.

File **sửa P03**: `backend/app.py` chỉ thêm1 exact whitelist; `tests/python/test_app.py` thêm1 public mapping + production404 assertion; STATUS/HANDOFF và append mục P03 vào EVIDENCE. P01/P02 evidence giữ nguyên; package/lock/build/vendor tests/plan là thay đổi có sẵn từ P01/P02.

- Không blocker P03. WebGL2 bắt buộc; runtime lỗi kết thúc instance, caller tạo instance mới nếu cần. Không auto restore context/auto-fit model kích thước tùy ý; camera phù hợp primitive/bàn cỡ vừa, phase assets cần giữ scale phù hợp hoặc đề xuất config riêng.
- Caller chịu ownership borrowed; không ref-count tự động, không share resource từ owned root ra view khác/dùng lại root đã dispose. Chưa GLB/loader/skeleton/render-target assets vì ngoài scope.
- Chưa test Safari/mobile vật lý/hosted hoặc benchmark FPS/GPU lâu dài; không suy luận hiệu năng từ smoke. Hosted pipeline vẫn chưa kiểm chứng/cấu hình, P01-04 giữ BLOCKED riêng.
- Không sửa HTML/CSS/app2D/router/reducer/transport/score/API/DB/seed/production; không CDN/raycast/drag object/physics/kính hiển vi/attempt-action API; không commit/push/merge/deploy.
- **3D-D1-P04 READY**: core/ownership/API đủ để factories root dùng tiếp, chỉ thực hiện sau nghiệm thu/giao. P05/P06 vẫn TODO.

**Dừng sau P03; chờ người dùng nghiệm thu.**

---

## 3D-D1-P04 — Thư viện dụng cụ và bàn thực hành 3D

Ngày thực hiện **2026-12-03 (Asia/Bangkok)**. Người dùng nghiệm thu P01–P03, giao duy nhất P04. Branch `feature/3d-lab`, HEAD `c39b0dfffbb09595a71d76fa5e65e94ad12cd165`. Bảo toàn worktree P01–P03; không commit/push/merge/deploy.

### P04-T01 — Inventory: DONE

- Đã đọc AGENTS/STATUS/HANDOFF, mục chung/P04 trong plan và evidence P01/P03; đối chiếu `public/js/views/microscope-view.js` và `public/js/simulation/microscope.js` thật. Dependency test `node --test tests/js/scene-engine.test.js tests/js/vendor.test.js`: **7 PASS**, 0 fail/skip.
- Model ID là presentation ID, không thay action/target/backend ID. `prepared_slide` là trạng thái của glass-slide sau đặt mẫu/nước/lamen; không dựng thêm tiêu bản đã chuẩn bị trong preview ban đầu.
- Nước nằm trong ống nhỏ nước; không có thuốc nhuộm, ống nghiệm, chai hay đĩa chứa bắt buộc trong inventory 2D nên không tự thêm. Củ hành nguồn tách khỏi mảnh biểu bì để đủ cả target `onion` và tool `onion_sample`.
- Y-up, world units minh họa (không phải kích thước đo thật); pivot đáy y=0; bàn top y=0, rộng6.8/sâu4.6. Bố trí chừa khoảng trung tâm/phải cho tương tác ngày2.

| Model ID | Mapping 2D (chỉ metadata) | Hình dạng / kích thước dự kiến W×H×D | Vị trí x,z / mục đích |
|---|---|---|---|
| microscope | target microscope | Đế/thân/bàn mẫu/ống kính/3 vật kính/2 núm; ~1.5×2.7×1.6 | -2,-0.5 / đặt và quan sát tiêu bản |
| glass-slide | target slide; tool prepared_slide khi đã chuẩn bị | Lam chữ nhật trong có viền; 1.35×0.04×0.5 | 0.1,0.65 / nhận mẫu, nước, lamen |
| cover-slip | tool coverslip | Kính vuông trong; 0.48×0.02×0.48 | 1.7,0.65 / phủ mẫu |
| tweezers | tool forceps | Hai nhánh thuôn/đầu gắp; ~0.3×0.12×1.5 | -0.65,-0.9 / lấy biểu bì |
| dropper | tool dropper | Thân/thủy tinh, nước, đầu nhọn, bầu bóp; ~0.34×0.34×1.5 | 0.4,-0.9 / nhỏ nước |
| onion-sample | tool onion_sample | Mảnh biểu bì mỏng cong, lớp nhạt; ~0.7×0.07×0.5 | 1.65,-0.9 / mẫu bóc tách minh họa |
| onion-bulb | target onion | Nửa củ hành có lớp đồng tâm, vỏ và cuống; ~1.05×0.65×1.05 | -1.5,1.25 / nguồn lấy biểu bì |

- P03 core hash `F3A587783AB5D96EC9273701DB7FE8BC9FF17995160F0CDE849A31309DD456D2`; plan/lock/vendor hash khớp P03. Không sửa các hợp đồng này.

### P04-T02 — Factories và manifest: DONE

- `assets/lab-tools.js` export 7 factories có tên và `ASSET_FACTORIES`; `asset-manifest.js` export immutable `ASSET_MANIFEST`/`ASSET_IDS`. Import chỉ qua vendor Three0.187.0 đã có; không DOM, listener, renderer, HTTP, texture bên ngoài.
- Mỗi factory trả Group mới, root.name/userData.assetId ổn định; UUID do Three tạo riêng. Metadata clone sâu, label/purpose/mapping2D/provenance/license/đơn vị minh họa/pivot/pickable và named Object3D anchors local (`anchor:grip`, `anchor:tip`, `anchor:stage`, ...).
- Geometry/material chỉ share trong một instance; không cache GPU ở cấp module. Pivot chuẩn hóa đáy y=0. Translucent glass opacity0.4/depthWrite=false có viền để thấy rõ; lam chữ nhật/frosted end, lamen vuông nhỏ hơn.
- Kính có C-arm, đế, bàn mẫu khoét lỗ/clip, illuminator, tube/eyepiece, ba objective/ring và coarse/fine knobs. Nhíp hai nhánh/đầu gắp; ống nhỏ nước có thủy tinh/nước/bầu bóp/nozzle; hành có mặt cắt đồng tâm và mảnh màng cong, không lục lạp/ảnh vi thể giả.
- Nguồn mọi model `procedural/self-authored`, cùng điều khoản mã BioLab; repo không có standalone license nên không tự gán MIT cho model. Không có asset/texture/font/GLB bên thứ ba; Three vẫn theo MIT của vendor.
- `node --test tests/js/lab-tools.test.js`: **5 PASS/0FAIL/0SKIP**. Xác minh manifest/inventory, factory/anchor/finite/determinism, độc lập GPU/metadata, bộ phận nhận biết và ownership thật qua P03 dispose1/resource; instance B không bị dispose khi A kết thúc.

### P04-T03 — Workbench và harness: DONE

- `experiments/onion-workbench.js` export `createOnionWorkbench()` → `{root, registry}` và immutable `WORKBENCH_LAYOUT`. Registry là `Map<modelId, {id, object, label, metadata}>`, chỉ bảy model root; environment riêng không pickable. Entries tham chiếu metadata/anchors của đúng instance, không quản lý state thí nghiệm.
- Mặt bàn6.8×4.6, top y=0, mép và bốn chân tối giản. Preparation zone phẳng cùng mặt bàn, không tạo obstacle hay thêm vật tư. Không floor/decor/texture. Vùng phải x2.25–3,z±1.7 còn trống; không chồng AABB model. Kích thước inventory là minh họa, bbox thực nằm trong tolerance test.
- `node --test tests/js/onion-workbench.test.js`: **4 PASS/0FAIL/0SKIP**. Registry đủ/độc lập, transform finite, đáy model y=0/biên bàn/no overlap, vùng trống và frustum toàn bàn với camera P03/aspect1 và1.8; kiểm tra không share GPU giữa hai bàn và budget <15k triangles/<130 meshes.
- Harness mới `tests/e2e/onion-workbench-fixture.mjs`/`onion-workbench.mjs`: inject viewer test-only trên same-origin offline page, dùng đúng `createSceneEngine`/`mountContent`; không renderer/RAF thứ hai, không route/toggle production. Platform seam chỉ bọc renderer/RAF của engine để đếm, vẫn WebGLRenderer/OrbitControls thật.
- Desktop canvas aspect1.8, mobile square aspect1 để camera reset P03 giữ nguyên vẫn bao quát toàn bàn. Nút reset/cận cảnh dụng cụ/cận cảnh kính/gỡ/dựng lại, legend Việt từ registry. CSS/DOM chỉ trong harness tests; chưa adapter UI P05.
- Backend chỉ thêm **3 exact static filenames** vào `PUBLIC_FILES` (2 dòng); Python thêm3 local mapping cases và production404 assertions. Không đổi nghiệp vụ/API/MongoDB hoặc nới whitelist theo thư mục.

### P04-T04 — Kiểm thử và nghiệm thu: DONE

| Lệnh/case | P04 thực tế | Baseline P03 / đối chiếu |
|---|---|---|
| `node --test tests/js/lab-tools.test.js` | 5 PASS | Thêm5, ownership/instance/metadata/geometry/parts |
| `node --test tests/js/onion-workbench.test.js` | 4 PASS | Thêm4, registry/bounds/clearance/camera/resources/budget |
| `npm.cmd run build:vendor` | PASS exit0 | Chart/Three/version/hash/lock không đổi |
| `npm.cmd test` (cuối sau chỉnh support) | **77 PASS/0FAIL/0SKIP**,747.4673ms | **68→77**, không sửa/bỏ test cũ |
| `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider` | **178 PASS/40 Atlas SKIP**,5.53s | **175→178**, chỉ thêm3 static cases; Atlas skip giữ nguyên |
| `node tests/e2e/vendor3d.mjs` | PASS exit0 | Same-origin/shared-core/lazy/no-global/CDN/Chart/static/private guards |
| `node tests/e2e/onion.mjs` | PASS exit0 | 2D drag đúng/sai, focus/zoom, complete, keyboard/reset390/320/reopen |
| `node tests/e2e/photosynthesis.mjs` | PASS exit0 | Chart/table0/70/100, CO2, cap10, reset/390/320/destroy |
| `node tests/e2e/phase01.mjs` | PASS exit0 | Library/3 labs/search/network/retry/race/mobile |
| `node tests/e2e/scene-engine.mjs` | PASS exit0 | WebGL2/mouse/touch/clamps/reset/resize/lifecycle/failure regression |
| `node tests/e2e/onion-workbench.mjs` (sau chỉnh support) | PASS exit0 | Desktop/390/320/native mobile touch + lifecycle/GPU/render inventory |
| `git diff --check` và scope/hash review | PASS exit0 | Không diff2D/contract/Chart/DB/production; core/plan/lock/vendor hashes giữ nguyên |

- Python/server chạy child scrub credential/hosted env như P03, `BIOLAB_PERSISTENCE_ENABLED=false`; Python testing, Flask development. Không --atlas-integration, không kết nối DB thật/seed/migrate/LLM, không sửa .env. Atlas40 **SKIP có chủ đích**, không ghi persistence PASS.
- Chrome **158.0.8127.89**, WebGL2 thật: **77 draw calls / 3216 triangles**,72 geometries/30 materials. Callback `onAfterRender` xác nhận đủ7 model IDs đã render, không chỉ canvas/registry tồn tại. Không suy diễn FPS/GPU benchmark từ số này.
- Native mouse drag/wheel đổi position/distance; reset trả đúng position/target P03, frustum corners chứa cả bàn/chân/dụng cụ. Desktop1280×1050, widths390/320 không overflow; cả mobile canvas vuông và desktop không crop toàn cảnh.
- Mobile Chrome emulation390×844, isMobile/hasTouch=true/DPR3→cap2; CDP native touch một ngón xoay/hai ngón pinch/tap reset PASS. Đây không phải điện thoại vật lý/Safari.
- **3 dispose/recreate** sau root đầu, cả4 root đều render trước dispose. Renders lần cuối desktop `[234,4,3,7]`; mobile `[105]`. Dispose lặp: canvas0/listener0/RAF0, renders không tăng; **72 geometry và30 material được dispose đúng1 lần/root**, renderer memory geometry0/texture0. Không texture asset trong cảnh. Listener đếm đúng ownership engine/vendor, gồm controls.
- Request chỉ same-origin, attempt/action0; trước harness 2D không load Three/3D. Sau gỡ workbench,2D forceps→onion vẫn tăng tiến độ0→1. Console/page error0. P03 engine/browser fixture không sửa.
- Đã xem ảnh thật: desktop, tools, microscope, mobile và320. Phát hiện stage-support thấp hơn bàn mẫu0.06 ở bản đầu; đã chỉnh chạm đúng y=1.01, thêm assertion contact trong unit và chạy lại toàn JS + browser Workbench. Ảnh cuối xác minh giá đỡ/bàn mẫu nối liền, kính/nhíp/dropper/lam/lamen/mẫu hành nhận biết được.

### Screenshot và kết quả thô

Outputs local ignored theo convention repo, không chứa tài khoản/dữ liệu nhận dạng:

- [Desktop tổng thể](../../../test-results/onion-workbench-desktop.png)
- [Cận cảnh dụng cụ](../../../test-results/onion-workbench-tools.png)
- [Cận cảnh kính hiển vi](../../../test-results/onion-workbench-microscope.png)
- [Mobile native touch390/DPR2](../../../test-results/onion-workbench-mobile.png)
- [Responsive390](../../../test-results/onion-workbench-390.png), [responsive320](../../../test-results/onion-workbench-320.png)
- [Raw JSON](../../../test-results/onion-workbench-results.json): browser/render/counters/checks/errors; có thêm ảnh/results Scene Engine và smoke2D từ regression.

### API tái sử dụng và xem demo

```js
import { createSceneEngine } from '/js/simulation3d/core/scene-engine.js';
import { createOnionWorkbench } from '/js/simulation3d/experiments/onion-workbench.js';
const { root, registry } = createOnionWorkbench();
const engine = createSceneEngine(container); // container có kích thước CSS dương
engine.mountContent(root); // chuyển exclusive ownership toàn cây cho engine
const slide = registry.get('glass-slide'); // .object / .label / .metadata.anchors
engine.resetCamera();
engine.dispose(); // bỏ cả registry/root; lần sau tạo factory mới
```

Lab khác có thể import factory cụ thể và manifest, đặt transform rồi add vào content root riêng; không cần sửa Scene Engine. `userData.source2d` chỉ là mapping tham chiếu, không phải action adapter. Không share geometry/material từ owned instance ra scene khác; borrowed ownership vẫn theo P03 nếu caller tự quản lý.

Server offline riêng đang chạy **http://127.0.0.1:5054** (exec session48066); không dừng server5053/preview khác. URL trực tiếp vẫn là BioLab2D. Chạy từ PowerShell tại `E:/SmartBio` để mở viewer WebGL trong Chrome:

```powershell
$env:BIOLAB_BASE_URL='http://127.0.0.1:5054'
$env:BIOLAB_PLAYWRIGHT_MODULE='C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs'
node tests/e2e/onion-workbench.mjs --demo
```

Chrome chạy kiểm tra rồi giữ viewer mở với các nút xoay/zoom/reset/cận cảnh/gỡ/dựng lại; đóng Chrome để kết thúc. Bỏ `--demo` để chạy headless regression. Không thêm dependency Playwright vào sản phẩm; dùng runtime có sẵn. `BIOLAB_BROWSER_PATH` tùy chọn executable Chrome nếu không dùng channel chrome.

Nếu server đã dừng, mở terminal PowerShell riêng và chạy (env chỉ trong terminal đó, không sửa .env/user/machine; Ctrl+C để dừng):

```powershell
$taskOfflineKeys=@('MONGODB_URI','MONGODB_DB_NAME','PRODUCTION_MONGODB_URI','SECRET_KEY','BIOLAB_TEST_MONGODB_URI','BIOLAB_TEST_DB_NAME','BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION','VERCEL','VERCEL_ENV','LLM_API_KEY')
foreach ($taskKey in $taskOfflineKeys) { Remove-Item -LiteralPath "Env:$taskKey" -ErrorAction SilentlyContinue }
$env:BIOLAB_PERSISTENCE_ENABLED='false'
$env:BIOLAB_ENV='development'
.\.venv\Scripts\python.exe -m flask --app app run --host 127.0.0.1 --port 5054 --no-reload
```

Port5054 đã kiểm tra socket.bind trống trước start, Flask bind thành công. Không cài dịch vụ/không hosted build/deploy.

### Acceptance criteria, file và bàn giao

| AC P04 | Kết quả | Evidence |
|---|---|---|
| AC-01 | PASS | Bàn và7 model inventory; đúng mapping2D, không thêm hóa chất/quy trình |
| AC-02 | PASS | 7 named factories/immutable manifest/Map registry, ổn định ID/metadata/anchor, procedural/self-authored, độc lập DOM/HTTP/backend |
| AC-03 | PASS | Chrome WebGL2 desktop/mobile/screenshot đã xem; full reset/frustum, rotate/zoom,4 roots/3 remount cleanup0/error0 |
| AC-04 | PASS | JS77/Python178+40SKIP/build/vendor/2D/Chart/Scene Engine/Workbench/diff PASS; STATUS/HANDOFF/EVIDENCE cập nhật |

**File mới P04 (7):** `public/js/simulation3d/assets/lab-tools.js`, `public/js/simulation3d/assets/asset-manifest.js`, `public/js/simulation3d/experiments/onion-workbench.js`, `tests/js/lab-tools.test.js`, `tests/js/onion-workbench.test.js`, `tests/e2e/onion-workbench-fixture.mjs`, `tests/e2e/onion-workbench.mjs`.

**File sửa P04 (5):** `backend/app.py` (3 exact static entries), `tests/python/test_app.py` (3 mapping cases/production guards), `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md`, append mục P04 `docs/tasks/3d-day1/EVIDENCE.md`. File modified/untracked P01–P03 khác giữ nguyên, không tính thành work P04.

- Không blocker P04. Giới hạn: preview tĩnh, tỷ lệ/phần biểu bì minh họa; chưa có tương tác/ảnh qua kính; WebGL2 bắt buộc. Mobile là Chrome emulation, chưa thiết bị vật lý/Safari/hosted/benchmark lâu dài. Frustum đã xác minh aspect>=1; adapter P05 cần container phù hợp, không dùng canvas portrait hẹp rồi giả định auto-fit (P03 không có auto-fit).
- Rà scope: không đổi HTML/CSS/app2D/router/reducer/transport/score/attempt/API/DB/seed/requirements/Vercel/Chart. Không raycast/drag object/physics/CDN/asset ngoài. Plan/lock/Three/core hash giữ đúng đầu phiên; không sửa nguồn/test/harness P03 hay package/build từ P02.
- **Phase3D-D1-P04 DONE; T01/T02/T03/T04 DONE. 3D-D1-P05 READY theo dependency**, chưa thực hiện, chờ người dùng nghiệm thu/giao riêng. P01-04 hosted gate cũ vẫn BLOCKED riêng, không thuộc scope này.

**Dừng sau P04; không commit/push/merge/deploy và không thực hiện P05/P06.**

---

## 3D-D1-P05 — Tích hợp chế độ 2D/3D vào BioLab

Ngày thực hiện **2026-12-03 (Asia/Bangkok)**. Người dùng nghiệm thu P01–P04, giao duy nhất P05. Branch **`feature/3d-lab`**, HEAD `c39b0dfffbb09595a71d76fa5e65e94ad12cd165`. **P05 DONE; T01/T02/T03/T04 DONE**. Không thực hiện P06, commit/push/merge/deploy hoặc DB thật.

### P05-T01 — View Adapter và giao diện: DONE

- Đọc AGENTS/STATUS/HANDOFF, plan P05/mục chung và evidence/bàn giao P04; đối chiếu mã core/workbench và dependency test thật: `node --test tests/js/lab-mode-view.test.js tests/js/scene-engine.test.js tests/js/onion-workbench.test.js tests/js/lab-tools.test.js` **21 PASS** (15 dependency +6 mới).
- Luồng giữ nguyên: `startApp` đọc record/khởi tạo hoặc resume attempt theo route cũ → `mountLab` → `createLabController` → `mountMicroscope`. Ngay sau tạo controller, `mountLab` gọi `mountLab3dView(container, record.id)`; adapter chèn UI làm sibling của `.simulation-placeholder`, không thay container/controller/transport hay router. Cleanup nằm trong cleanupLab sẵn có.
- `public/js/views/lab-mode-view.js` là phần nhẹ: capability `supportsLab3d`, lifecycle `createPreviewController` và DOM `mountLab3dView`. Không import Three/core/content trên đường 2D. Khi chọn3D mới dynamic import `public/js/simulation3d/views/lab3d-view.js`; module này export lại factory Scene Engine P03 và Onion Workbench P04, dùng chung vendor Three0.187.0.
- Chỉ `onion-epidermis` có hai nút native `Thực hành 2D`/`Xem trước 3D`, `aria-pressed`, active/focus rõ; mở/reopen lab mặc định2D. Chín lab khác không tạo DOM adapter. Không route mới, không đổi slug/version/catalog.
- Preview có nguyên văn notice `Xem trước 3D — thực hành và chấm điểm trong chế độ 2D.`, hướng dẫn chuột/chạm/bàn phím, reset camera/back2D, text inventory7 và nhãn minh họa. Không tool action/complete/drag/raycast/physics3D.
- Canvas desktop aspect1.4, mobile<=600px aspect1, có kích thước dương từ CSS và không tràn. Reset camera P03 không đổi; frustum corners cả bàn/chân/bảy model nằm trong NDC±0.95 tại desktop1440/390/320. Text/buttons nằm ngoài canvas để cuộn trang. Mũi tên xoay và +/− zoom khi focus khung, áp cùng giới hạn camera P03; reset/back/mode hỗ trợ Enter/native focus.
- Đã xem screenshot thật và phát hiện hover `.button-light` làm active nền nhạt/chữ trắng. Đã sửa selector scoped, thêm browser assertion màu active khi hover, chạy lại integration PASS; không đổi style chín lab khác.

### P05-T02 — State isolation và lifecycle: DONE

- Controller, transport, microscope view, canonical state, snapshot/score/feedback/history và attempt ID không nằm trong adapter. Chuyển mode chỉ set `hidden` trên view2D và preview; không destroy/remount2D/reset/dispatch/API. ResizeObserver2D vẫn thuộc view2D; mọi action pending hoàn tất qua controller cũ và render vào view2D đang ẩn.
- `createPreviewController` giữ mode/generation/destroyed; mỗi chọn2D hoặc teardown tăng token, dispose engine và bỏ reference. Sau `await import`, chỉ token hiện hành được tạo engine. Chọn3D trùng khi đang loading/active là no-op; rejection/callback token cũ không ảnh hưởng engine mới. Quay3D tạo scene/root mới, không reuse disposed resources.
- `engine.mountContent(root)` chuyển exclusive ownership toàn root cho engine P03. Adapter không có renderer/RAF riêng. Cleanup khi về2D, reset theo nút2D hiện hành, đổi hash/rời lab, logout thành công hoặc `startApp` teardown qua cleanupLab. Cleanup adapter lặp an toàn; engine dispose idempotent theo core đã kiểm thử.
- Guest browser thật: action forceps→onion, chọn sẵn onion_sample; ghi progress/label/feedback/score/stage/hint/selection và identity DOM. Vào3D rồi về2D giữ chính xác tất cả và cùng DOM; tiếp tục từ dụng cụ đã chọn đến hoàn thành **100/100**. >=3cycles,10 rapid3D/2D trong cùng JS turn, pending import→2D→3D→rời lab→load resolve, reset từ3D, route/reopen đều PASS.
- Student mock dùng UI/router/controller/HTTP transport thật, API interception in-memory: tạo đúng1 attempt, giữ URL/id `0123456789abcdef01234567`; action seq1 được giữ pending khi vào3D, response hoàn tất đúng1 lần, seq/state được render khi view2D đang ẩn. Action seq2 nhận503; qua3D/2D không retry/cancel/mất feedback, chỉ nút thử lại gửi cùng envelope seq2. Ba cycles giữ nguyên deep canonical snapshot/score/seq và không có request. Logout dọn preview. **Đây không phải kiểm thử persistence/transaction/ownership Atlas thực.**
- Observer test-only trên response core ghi camera/root/renderer/RAF và onAfterRender mỗi model, không dựng UI khác. Kết quả main lifecycle có **7 engines**, sau teardown: canvas0/listener0/RAF0, mọi geometry/material dispose đủ đúng số (72/30 mỗi root), renderer memory geometries0/textures0. Các failure/mobile/student cũng kiểm tra cleanup. Raw JSON chỉ lưu số liệu, không serialize object/reference sống.

### P05-T03 — Fallback: DONE

- Unit kiểm tra import/factory scene/factory workbench/mountContent throw, terminal callback context lost, dispose lặp, stale reject/stale callback và explicit retry.
- Browser thật giả lập import abort, WebGL2 không có, renderer getContext throw, factory workbench throw; context lost bằng `WEBGL_lose_context.loseContext()` thực. Tất cả tự trở về cùng2D, giữ progress/feedback, cleanup tài nguyên đã tạo, status tiếng Việt không lộ error/stack/internal; tiếp tục action onion_sample→slide thành công. Không alert, không tự retry.
- Status preview riêng `role=status/aria-live=polite`, không ghi đè feedback nghiệp vụ. Khi quay2D mà focus đang ở vùng preview sẽ đưa focus về nút2D; browser xác minh Enter/back và focus. Lỗi WebGL2 hiển thị `Thiết bị chưa hỗ trợ WebGL2. Bạn vẫn có thể thực hành 2D.`

### P05-T04 — Kết quả kiểm thử thực tế: DONE

| Lệnh | P05 thực tế | Baseline P04 / đối chiếu |
|---|---|---|
| `node --test tests/js/lab-mode-view.test.js tests/js/scene-engine.test.js tests/js/onion-workbench.test.js tests/js/lab-tools.test.js` | 21 PASS/0FAIL/0SKIP | 15 dependency +6 adapter; inert capability/lazy/mode/race/failure/dispose |
| `npm.cmd run build:vendor` | PASS exit0 | Three0.187.0/Chart/lock không đổi |
| `npm.cmd test` (cuối) | **83 PASS/0FAIL/0SKIP**,725.5958ms | **77→83**, không sửa/bỏ test cũ |
| `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider` | **180 PASS/40 Atlas SKIP**,5.49s | **178→180**, chỉ2 exact static cases; production404 guard đủ2 module |
| `node tests/e2e/vendor3d.mjs` | PASS exit0 | Same-origin ESM/shared-core/Chart/static/private guards/no initial Three |
| `node tests/e2e/onion.mjs` | PASS exit0 | 2D wrong/right native drag, focus/zoom/complete/reset/keyboard/reopen/390/320 |
| `node tests/e2e/photosynthesis.mjs` | PASS exit0 | Chart scatter/table/0/70/100/CO2/cap10/reset/resize/destroy |
| `node tests/e2e/phase01.mjs` | PASS exit0 | Home/library/search/filter/3 labs/keyboard/mobile/network/retry/race |
| `node tests/e2e/scene-engine.mjs` | PASS exit0 | Real WebGL2/mouse/touch/resize/limits/failure/5instances/cleanup |
| `node tests/e2e/onion-workbench.mjs` | PASS exit0 | Full7models/render/frustum/mouse/touch/3remount/GPU/cleanup |
| `node tests/e2e/lab-modes.mjs` (cuối, sau hover fix) | PASS exit0 | UI thật/library/full2Dpath/7models/camera/state/race/fallback/mobile/9labs/studentmock/network/reset/directURL |
| `git diff --check` | PASS exit0 | Scope/static whitelist/hashes review; không đổi reducer/API/schema/seed |

- Browser Chrome **158.0.8127.89**, WebGL2 thật. Desktop1440×1050,390/320 responsive; native touch Chrome emulation390×844/isMobile/hasTouch/DPR3→cap2: một ngón xoay, hai ngón pinch, tap reset/back PASS. Chưa kiểm thử điện thoại vật lý/Safari.
- Lần chạy E2E đầu phát hiện selector `data-mode` shell trùng button; đổi shell thành `data-view-mode`, chạy lại PASS. Observer failure test ban đầu chưa định nghĩa count0 cho engine chưa có root; đã sửa fixture count0, không sửa production để qua test. Sau QA hover fix chạy lại integration đầy đủ; cuối có thêm production URL không observer và screenshot toàn trang.
- Python/server chạy env scrub credential/hosted và persistence=false; không `--atlas-integration`, không DB/seed/migrate/LLM, không sửa.env. **40 Atlas SKIP có chủ đích**, không ghi persistence PASS.

### Network và screenshots

- Trace thực cuối **423 requests**, mọi request same-origin. Trước chọn3D: **0** request `/js/simulation3d/` và `/vendor/three.js`. Adapter nhẹ `/js/views/lab-mode-view.js` thuộc initial path, không kéo dependency nặng.
- Guest trước student mock: **0 attempt API request** (kể cả reset và hoàn thành2D). Toggle guest: **0 mutation**. Student toggle: **0 request**, không chỉ0 mutation; URL/attempt/state/seq giữ nguyên.
- Tổng POST trong trace chỉ gồm hành động có chủ đích của student mock: tạo attempt1, action seq1 một lần, seq2 lỗi503 và explicit retry cùng envelope, logout1. Không CDN/external request; page errors0. Mock API được intercept hoàn toàn trước khi gửi server.
- [Raw JSON](../../../test-results/lab-modes-results.json) chứa browser/checks/lifecycle/network/student mock calls/snapshot/errors; artifacts local ignored theo convention, không PII/credential.
- Đã mở và xem ảnh: [2D](../../../test-results/lab-modes-2d.png), [3D desktop](../../../test-results/lab-modes-desktop.png), [mobile touch](../../../test-results/lab-modes-mobile.png), [320](../../../test-results/lab-modes-320.png), [fallback WebGL2](../../../test-results/lab-modes-fallback.png). Có thêm [390](../../../test-results/lab-modes-390.png).
- Screenshot **toàn trang BioLab với module production nguyên bản, không observer**: [2D](../../../test-results/lab-modes-2d-page.png), [3D desktop](../../../test-results/lab-modes-desktop-page.png), [3D mobile390](../../../test-results/lab-modes-mobile-page.png). Desktop toàn trang đã xem: header/tools/lab/guide/progress1/6/disclaimer hiển thị đồng nhất, không overflow; module production tạo WebGL2 context thật.

### URL trực tiếp và chạy lại offline

Server riêng vẫn chạy **http://127.0.0.1:5055** (exec session74447). Mở **http://127.0.0.1:5055/#/lab/onion-epidermis** hoặc **http://127.0.0.1:5055/#/experiments**, chọn lab hành và `Xem trước 3D`. Không cần browser harness, tài khoản hay Atlas. Không dừng server5054/preview khác.

Nếu server đã dừng, PowerShell tại `E:/SmartBio`, env chỉ trong terminal đó:

```powershell
$taskOfflineKeys=@('MONGODB_URI','MONGODB_DB_NAME','PRODUCTION_MONGODB_URI','SECRET_KEY','BIOLAB_TEST_MONGODB_URI','BIOLAB_TEST_DB_NAME','BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION','VERCEL','VERCEL_ENV','LLM_API_KEY')
foreach ($taskKey in $taskOfflineKeys) { Remove-Item -LiteralPath "Env:$taskKey" -ErrorAction SilentlyContinue }
$env:BIOLAB_PERSISTENCE_ENABLED='false'
$env:BIOLAB_ENV='development'
.\.venv\Scripts\python.exe -c "from app import app; app.run(host='127.0.0.1',port=5055,use_reloader=False)"
```

Port5055 đã bind-probe trống trước khởi động, Flask bind thành công. Chạy E2E (runtime Playwright có sẵn, không dependency mới):

```powershell
$env:BIOLAB_BASE_URL='http://127.0.0.1:5055'
$env:BIOLAB_PLAYWRIGHT_MODULE='C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs'
node tests/e2e/lab-modes.mjs
```

### File thay đổi, acceptance criteria và giới hạn

**Mới P05 (5):** `public/js/views/lab-mode-view.js`, `public/js/simulation3d/views/lab3d-view.js`, `tests/js/lab-mode-view.test.js`, `tests/e2e/lab-modes-fixture.mjs`, `tests/e2e/lab-modes.mjs`.

**Sửa P05 (7):** `public/js/lab.js`, `public/css/styles.css`, `backend/app.py` (chỉ2 exact static entries), `tests/python/test_app.py` (2 local-public cases và2 production404 assertions), `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md`, append mục P05 trong `docs/tasks/3d-day1/EVIDENCE.md`. Các file modified/untracked P01–P04 khác giữ nguyên, không tính vào thay đổi P05.

| AC P05 | Kết quả | Bằng chứng |
|---|---|---|
| AC-01 | PASS | Onion2D default/3D preview7models/camera; 9 lab không toolbar; responsive và screenshot QA |
| AC-02 | PASS | Cùng mounted view/controller/attempt/progress/feedback/score/selection; guest complete100; student mock canonical/pending/retry; toggle0request |
| AC-03 | PASS | Lazy network0 trước3D; token race/cancel/rapid/repeateddispose; real context loss/fallback;1440/390/320/mouse/keyboard/native touch |
| AC-04 | PASS | JS83/Python180+40 intentionalSKIP/build và7 browser suites PASS; scope/hash/diff và workflow/evidence đầy đủ |

- Hash core P03 giữ `F3A587783AB5D96EC9273701DB7FE8BC9FF17995160F0CDE849A31309DD456D2`; plan giữ `0CE883DFA4AC92D956D18007507690FC6BD0862A1FCF28A4355D9819114FC5A4`; lock `5BC0D09D8073A1FD15AA12D9DC543BBE7850A08B132761553D20179C7B617F11`; Three bundle `C8C0C650C48446D1BA5D325F98353752468E34828C7A7C4CD12C4643EC085357`. Không đổi core/content P03–P04/package/build/reducer/score/API/DB/auth/router/requirements/Vercel/Chart hay asset ngoài.
- Không blocker P05. Giới hạn có chủ đích: **3D chỉ xem trước**, tỷ lệ/dữ liệu minh họa, chưa thao tác thực hành/chấm điểm3D. WebGL2 bắt buộc cho preview;2D là fallback. Không chứng nhận mobile vật lý/Safari/hosted/persistence Atlas/performance dài hạn.
- **3D-D1-P06 READY theo dependency**, chưa được giao và chưa thực hiện. Hosted gate P01-04 cũ vẫn BLOCKED riêng; P05 không đóng gate đó.

**Dừng sau P05, chờ người dùng nghiệm thu; không commit/push/merge/deploy hoặc thực hiện P06/ngày2.**

---

## 3D-D1-P05X — Expand 3D Preview to All Experiments

Ngày **2026-12-04 (Asia/Bangkok)**. Người dùng giao toàn bộ P05X và cho phép thay giới hạn onion-only bằng preview đủ 10 catalog records.
Branch `feature/3d-lab`, HEAD `c39b0dfffbb09595a71d76fa5e65e94ad12cd165`. Không commit/push/merge/deploy/DB thật. Các mục P01–P05 phía trên được giữ nguyên.

### Baseline P05 được nghiệm thu lại trước mở rộng

- Đọc AGENTS/STATUS/HANDOFF, toàn bộ plan và evidence P01–P05; review dirty work và mã/tests tương ứng. Repo chỉ có bản plan tổng hợp, không có các file phase riêng được nhắc trong mẫu prompt; đọc đúng mục phase trong plan.
- `npm.cmd run build:vendor`: PASS. `npm.cmd test`: **83 PASS/0FAIL/0SKIP**.
- `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider`: **180 PASS/40 intentional Atlas SKIP**, 4.56s.
- Chrome baseline: `node tests/e2e/{vendor3d,onion,photosynthesis,phase01,scene-engine,onion-workbench,lab-modes}.mjs` (chạy từng file, không dùng brace expansion PowerShell): **7/7 exit0**.
- Logs riêng `test-results/p05-baseline-<suite>.log`. P05 AC-01–04 vẫn PASS theo phạm vi ban đầu; không có blocker cần sửa trước mở rộng. Đây là baseline gần nhất, không dùng số P04 thay P05.

### Task, kiến trúc và mô hình

| Task | Kết quả |
|---|---|
| P05X-T01 | DONE — [mapping đầy đủ](3D-D1-P05X.md#audit-mapping-t01), catalog/seed/metadata/reducer/inventory/2D views; 10 records version1, slug giữ nguyên |
| P05X-T02 | DONE — `experiment-registry.js`, 10 exact slug → dynamic import một module cảnh; từ chối unknown/prototype keys; catalog coverage test |
| P05X-T03 | DONE — 20 factories mới/manifest/anchors/provenance; finite geometry, bottom pivot, instance isolation và cấu trúc sinh học được test |
| P05X-T04 | DONE — 9 module cảnh + builder, giữ onion P04; root/Map registry/camera riêng; default camera/frustum/recreate tests |
| P05X-T05 | DONE — adapter chung10lab, 2D default/mounted state, fallback/cancel; 14 exact static whitelist additions |
| P05X-T06 | DONE — toàn bộ regression/Chrome10lab/QA20ảnh/network/lifecycle/AC PASS; chi tiết bên dưới |

Luồng tải: UI nhẹ `views/lab-preview-catalog.js` → chọn3D → dynamic import `lab3d-view.js` + `experiment-registry.js` → registry import đúng scene slug → factories dùng chung → Scene Engine duy nhất. **Trước chọn3D: không tải bất kỳ module `simulation3d` nào hoặc Three.js**. Không tải chín module cảnh còn lại; factories không cấp phát GPU ở module scope.

Mỗi scene trả `{root, registry, camera}`; onion giữ `{root, registry}` và camera mặc định P03. `configureCamera` thêm vào core để đặt position/OrbitControls target/saveState; reset dùng controls chung. Keyboard orbit tính theo target của cảnh. Không renderer/RAF/controls riêng cho từng lab.

Adapter không nhận state/transport/attempt; chỉ ẩn/hiện view2D. Token cancellation bao phủ import view/registry/scene; callback cũ không dispose cảnh mới. View/controller/selection/feedback/pending/retry vẫn là instance2D ban đầu. Preview ghi rõ **cảnh minh họa cố định, không phản ánh tiến độ 2D**; thực hành/chấm điểm trong2D.

**Tái dùng nguyên7 factories P04:** microscope, glass-slide, cover-slip, tweezers, dropper, onion-sample, onion-bulb; onion scene/layout giữ nguyên. Các cảnh mới tái dùng kính/lam/lamen/dropper theo inventory. Dropper màu dùng instance/material riêng.

**20 models mới:** beaker, aquatic-plant, lamp, conditions-panel, record-board, seed-tray, euglena, paramecium, leaf-cell, animal-cell, celery, stem-section, scissors, test-tube, reagent-bottle, water-bath, ventilation-model, mitosis-cell, daughter-cell, dna-helix.

- Trùng roi xanh có roi/điểm mắt/lục lạp; trùng giày có lông bơi/rãnh miệng/không bào. Lá có thành/màng/không bào/lục lạp; động vật không có thành hoặc lục lạp.
- Khay có đúng10 hạt dạng đậu/rốn hạt; mầm cố định chỉ minh họa. Cành cần tây có lá/gân và mạch riêng; lát cắt không nhuộm toàn thân. Ống nghiệm đáy tròn/bể ủ/chai thuốc nhận biết được.
- Mô hình phổi là chai cứng với ốngY/hai bóng/nút/màng; không mô tả giải phẫu hoặc trao đổi khí. Nguyên phân có4NST kép/8chromatid ở kỳ giữa, hai tế bào con mỗi tế bào4NST đơn. Đã rút ngắn cánh NST để tránh chạm nhau.
- DNA sáu cặp `ATGCCA/TACGGT`, hai mạch ngược chiều, A–T2/G–C3 liên kết, tổng15 bond segments. Đoạn xoắn minh họa, không khẳng định tỷ lệ phân tử hoặc một vòng xoắn có6cặp.
- Tự tạo procedural geometry và nhãn canvas; không tải asset/font/network ngoài. Manifest ghi provenance/license project-authored, source2D IDs, pivot Y-up, anchors grip/surface/observation và ownership riêng từng instance. Không thêm dependency.
- Scene Engine sở hữu toàn bộ geometry/material/texture của root. Factory label clone geometry mặc định Sprite để tránh shared quad; không dùng ArrowHelper có shared resources. Browser observer kiểm tra texture dispose bên cạnh geometry/material/GPU memory.

### Kiểm thử bắt buộc và regression

Thiết lập E2E PowerShell (runtime Playwright có sẵn; không cài dependency):

```powershell
$env:BIOLAB_BASE_URL='http://127.0.0.1:5056'
$env:BIOLAB_PLAYWRIGHT_MODULE='C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs'
```

| Lệnh | Kết quả thực tế |
|---|---|
| `npm.cmd run build:vendor` | PASS; Three0.187.0/Chart local ESM, không đổi package/lock/build từ P05 |
| `npm.cmd test` | **89 PASS/0FAIL/0SKIP**, 1485.096ms; baseline83→89, giữ số lượng6 adapter tests cũ |
| `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider` | **194 PASS/40 intentional Atlas SKIP**,5.82s; baseline180→194 do14 exact static mappings; production404 guards đủ14 |
| `node tests/e2e/vendor3d.mjs` | PASS exit0 |
| `node tests/e2e/onion.mjs` | PASS exit0 |
| `node tests/e2e/photosynthesis.mjs` | PASS exit0 |
| `node tests/e2e/phase01.mjs` | PASS exit0 |
| `node tests/e2e/scene-engine.mjs` | PASS exit0; defaults/lifecycle/reset cũ giữ nguyên |
| `node tests/e2e/onion-workbench.mjs` | PASS exit0; giữ nguyên assertion0simulation3d trên initial2D |
| `node tests/e2e/lab-modes.mjs` | PASS exit0; đầy đủ guest/student mock/pending/retry/import/render/contextloss/keyboard/touch/cancel/cleanup của P05 |
| `node tests/e2e/phase02.mjs` | PASS exit0; germination2D regression |
| `node tests/e2e/phase04.mjs` | PASS exit0; full7lab2D keyboard/touch/conditions/wrong/complete/reset/320 |
| `node tests/e2e/library04.mjs` | PASS exit0;10catalog/search/grades/mobile/status/privacy |
| `node tests/e2e/all-labs-3d.mjs` | **PASS10/10 exit0 lần cuối sau QA**,1067requests same-origin,0page/consoleerrors |
| `node tests/e2e/preview-screenshots.mjs` | PASS exit0;20desktop/mobile captures, production modules nguyên bản, không observer |
| `git diff --check` | PASS exit0; review file mới riêng vì untracked không hiện trong git diff |

Các assertion onion-only trong capability unit test và9lab-toolbar của integration P05 được đổi theo yêu cầu mới; **không xóa case hoặc giảm gate**. Module mock được đổi tên `createOnionWorkbench`→`createContent`. Bổ sung6unit cases cho catalog/scenes/biology/camera. Các suite P01–P04 giữ nguyên; không đổi reducer fixtures hay kết quả chấm điểm.

Lỗi phát hiện và sửa trong quá trình kiểm thử: shared geometry ở ArrowHelper/Sprite; initialregistry làm assertion lazy cũ fail (đã tách UI metadata, giữ nguyên assertion); nhãn minh họa ở khay/DNA/nguyên phân chồng nhau (đã bỏ nhãn dư, giữ notice và inventory ngoài canvas). Không bỏ test lỗi để đạt PASS.

### Screenshots và ma trận10lab

Chrome **158.0.8127.89**, WebGL2 thật. Desktop1440×1050; tablet768 và320 kiểm tra frustum/overflow; mobile390×844 touch emulation, DPR3 capped2. Mỗi lab được mở từ thư viện, có action2D hợp lệ trước toggle trong E2E, rotate/wheel/keyboard/reset và native touch/pinch/reset/back. Screenshot production riêng không observer ghi trạng thái preview mặc định.

| Lab / slug | 3D | Desktop | Mobile |
|---|---|---|---|
| Biểu bì hành / onion-epidermis | PASS | [ảnh](../../../test-results/all-labs-onion-epidermis-desktop.png) | [ảnh](../../../test-results/all-labs-onion-epidermis-mobile.png) |
| Quang hợp / photosynthesis-light | PASS | [ảnh](../../../test-results/all-labs-photosynthesis-light-desktop.png) | [ảnh](../../../test-results/all-labs-photosynthesis-light-mobile.png) |
| Nảy mầm / seed-germination | PASS | [ảnh](../../../test-results/all-labs-seed-germination-desktop.png) | [ảnh](../../../test-results/all-labs-seed-germination-mobile.png) |
| Nguyên sinh vật / protist-observation | PASS | [ảnh](../../../test-results/all-labs-protist-observation-desktop.png) | [ảnh](../../../test-results/all-labs-protist-observation-mobile.png) |
| So sánh tế bào / cell-comparison | PASS | [ảnh](../../../test-results/all-labs-cell-comparison-desktop.png) | [ảnh](../../../test-results/all-labs-cell-comparison-mobile.png) |
| Vận chuyển nước / stem-water-transport | PASS | [ảnh](../../../test-results/all-labs-stem-water-transport-desktop.png) | [ảnh](../../../test-results/all-labs-stem-water-transport-mobile.png) |
| Tiêu hóa tinh bột / starch-digestion | PASS | [ảnh](../../../test-results/all-labs-starch-digestion-desktop.png) | [ảnh](../../../test-results/all-labs-starch-digestion-mobile.png) |
| Thông khí / lung-ventilation | PASS | [ảnh](../../../test-results/all-labs-lung-ventilation-desktop.png) | [ảnh](../../../test-results/all-labs-lung-ventilation-mobile.png) |
| Nguyên phân / mitosis-model | PASS | [ảnh](../../../test-results/all-labs-mitosis-model-desktop.png) | [ảnh](../../../test-results/all-labs-mitosis-model-mobile.png) |
| DNA / dna-complement | PASS | [ảnh](../../../test-results/all-labs-dna-complement-desktop.png) | [ảnh](../../../test-results/all-labs-dna-complement-mobile.png) |

Artifacts local ignored trong `test-results/`, không expose bằng static whitelist. Raw E2E [all-labs-3d-results.json](../../../test-results/all-labs-3d-results.json) và logs `p05x-<suite>.log`; không có PII/credential. Ảnh được xem trực tiếp trong phiên QA, không suy ra chất lượng chỉ từ file tồn tại.

### File mới/sửa so với baseline P05

**Mới20:**

- `docs/tasks/3d-day1/3D-D1-P05X.md`.
- `public/js/views/lab-preview-catalog.js`.
- `public/js/simulation3d/assets/biology-manifest.js`, `biology-models.js`.
- `public/js/simulation3d/experiments/experiment-registry.js`, `scene-builder.js`.
- Chín module trong cùng thư mục: `photosynthesis-scene.js`, `germination-scene.js`, `protist-scene.js`, `cell-comparison-scene.js`, `water-transport-scene.js`, `digestion-scene.js`, `ventilation-scene.js`, `mitosis-scene.js`, `dna-scene.js`.
- `tests/js/biology-models.test.js`, `experiment-registry.test.js`, `experiment-scenes.test.js`.
- `tests/e2e/all-labs-3d.mjs`, `preview-screenshots.mjs`.

**Sửa13:** core/scene-engine.js (configureCamera), simulation3d/views/lab3d-view.js (không eager export onion), views/lab-mode-view.js (generic adapter); backend/app.py (chỉ14exact whitelist) và tests/python/test_app.py; tests/js/scene-engine.test.js, lab-mode-view.test.js; tests/e2e/lab-modes.mjs, lab-modes-fixture.mjs (observer thêm textures); plan, EVIDENCE, STATUS, HANDOFF.

Không sửa backend nghiệp vụ/DB/auth/router/API contract/reducer/score/2D workflow/catalog/seed/requirements/.env/Vercel/Chart/package/build. Dirty files P01–P05 còn lại giữ nguyên. Lock hash `5BC0D09D8073A1FD15AA12D9DC543BBE7850A08B132761553D20179C7B617F11`, Three bundle `C8C0C650C48446D1BA5D325F98353752468E34828C7A7C4CD12C4643EC085357`; không dependency mới.

### URL local và giới hạn

Server offline riêng **http://127.0.0.1:5056/#/experiments**; chọn bất kỳ lab → `Xem trước 3D`. Direct URL dạng `http://127.0.0.1:5056/#/lab/<slug>` cho cả10slug trong bảng. Đã kiểm tra `/api/health` trả `ok`, UI chạy bằng module production, không cần harness/tài khoản/Atlas.

Khởi động lại trong terminal PowerShell riêng ở repo (env chỉ trong process, không sửa.env):

```powershell
$taskOfflineKeys=@('MONGODB_URI','MONGODB_DB_NAME','PRODUCTION_MONGODB_URI','SECRET_KEY','BIOLAB_TEST_MONGODB_URI','BIOLAB_TEST_DB_NAME','BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION','VERCEL','VERCEL_ENV','LLM_API_KEY')
foreach ($taskKey in $taskOfflineKeys) { Remove-Item -LiteralPath "Env:$taskKey" -ErrorAction SilentlyContinue }
$env:BIOLAB_PERSISTENCE_ENABLED='false'
$env:BIOLAB_ENV='development'
.\.venv\Scripts\python.exe -c "from app import app; app.run(host='127.0.0.1',port=5056,use_reloader=False)"
```

Không blocker triển khai. Giới hạn: preview cố định/tỷ lệ minh họa, chưa tương tác/chấm điểm3D; WebGL2 bắt buộc,2D fallback. Mobile là Chrome emulation, chưa thiết bị vật lý/Safari/hosted/benchmark dài hạn. Student giữ bằng chứng mock P05, không chứng nhận Atlas persistence/transaction thực. Không đo hoặc tuyên bố FPS mọi thiết bị. P06 cần người dùng giao riêng; không thực hiện P06/ngày2 trong scope này.

### Network, hiệu năng và lifecycle — lần cuối

- **1.067 requests**, toàn bộ cùng origin. Trước chọn3D: **0 module simulation3d/0 Three.js**. Mỗi lab trong context mới chỉ tải **1 module cảnh**, không tải9cảnh còn lại. Guest **0 attempt requests**; từ sau action2D, mọi toggle/camera/repeat đều **0 mutation**. Student mock P05 kiểm tra giữ attempt/snapshot/seq/pending503/retry và **0 request do toggle**.
- Mỗi lab desktop **4 engine instances** qua4chu kỳ, thêm10rapid3D/2D trong cùng turn; mỗi teardown canvas0/RAF0/renderer geometry0/texture0, geometry/material/texture dispose đúng một lần. Khi ra thư viện, adapter/controls/renderer/window/document listeners **0**. Mobile/contextloss cũng cleanup đầy đủ.
- Thêm cross-lab mitosis→lung→cell→seed trong cùng page; rờiDNA khi chính module cảnh pending rồi resolve không tạo engine muộn. Dynamic scene import abort và WebGL2 unavailable trả cùng2D/progress; action2D tiếp theo hợp lệ. Contextlost thực bằng `WEBGL_lose_context` được kiểm tra ở **cả10lab**.
- Metrics bên dưới lấy một frame mặc định desktop từ renderer thật; `loadMs` gồm click/import/render và Playwright overhead, đo local khi có suite khác chạy cùng lúc. Đây không phải benchmark hoặc SLA. DPR<=2. Tổng retained renderer memory sau40desktop engine teardowns: **0**; không suy ra kiểm thử heap/GPU dài hạn hoặc mọi thiết bị.

| Slug | Preview ms | Geometry / material / texture | Draw calls | Triangles |
|---|---:|---|---:|---:|
| onion-epidermis | 1116 | 72 / 30 / 0 | 77 | 3216 |
| photosynthesis-light | 720 | 58 / 53 / 4 | 60 | 4260 |
| seed-germination | 792 | 85 / 75 / 3 | 87 | 18234 |
| protist-observation | 779 | 127 / 101 / 3 | 131 | 12430 |
| cell-comparison | 854 | 105 / 79 / 3 | 109 | 53466 |
| stem-water-transport | 693 | 100 / 93 / 4 | 108 | 19300 |
| starch-digestion | 552 | 38 / 31 / 7 | 41 | 3950 |
| lung-ventilation | 568 | 17 / 17 / 4 | 18 | 4624 |
| mitosis-model | 543 | 48 / 44 / 3 | 48 | 19454 |
| dna-complement | 558 | 49 / 49 / 3 | 49 | 10950 |

### Acceptance criteria và chốt phase

| AC | Kết quả / evidence |
|---|---|
| AC-01 | PASS —10/10catalog labs có default2D/preview3D/toggle |
| AC-02 | PASS —10cảnh đúng biology/inventory,20factories mới+7P04; browser/render/model tests và QAảnh |
| AC-03 | PASS —registry/lazy/factories/engine/adapter chung; không renderer/RAF riêng |
| AC-04 | PASS —10lab cùng mounted2D/tiến độ/feedback/score/selection/URL; studentmock attempt/pending/retry;0togglemutation |
| AC-05 | PASS —initial0module/Three, đúng1scene, dynamic import cancel/failure/noWebGL/contextlost10lab |
| AC-06 | PASS —repeat/rapid/crosslab/route/contextloss; canvas/RAF/listeners/GPU0, đủ texture/material/geometry dispose |
| AC-07 | PASS —1440/768/390/320; mouse/wheel/keyboard/native touch/pinch/reset;frustum và nooverflow |
| AC-08 | PASS —build/JS89/Python194+40intentionalSKIP/7baselinebrowser+3expanded2D+10labE2E/screenshots/diff |
| AC-09 | PASS —20screenshots desktop/mobile của10lab, đã mở xem; production không observer |
| AC-10 | PASS —task/STATUS/HANDOFF/EVIDENCE và P06scope10lab/URL local cập nhật |

**3D-D1-P05X DONE; P05X-T01–T06 DONE.** P06 READY theo dependency và phạm vi mới, **chưa được giao/chưa thực hiện**. Hosted gate P01-04 vẫn BLOCKED riêng. Dừng chờ nghiệm thu P05X; không commit/push/merge/deploy/ngày2.
