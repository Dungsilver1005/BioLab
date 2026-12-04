# 3D-D2-P02 — Picking/selection evidence

Ngày 2026-12-04 (Asia/Bangkok), branch `feature/3d-lab`; chỉ P02 được giao.
Giữ nguyên dirty work P01 và9 task docs người dùng; không commit/push/deploy/DB thật.

## D2-P02-T01 — Audit / chính sách picking

- Dependency P01 xác minh bằng mã `core/interaction-engine.js`, contract v1,
  P01 [evidence](EVIDENCE.md), chạy lại15tests P01: PASS/0FAIL/0SKIP.
- Scene Engine dùng PerspectiveCamera Y-up và OrbitControls, canvas riêng.
  Canvas/controls lấy qua platform seam trong harness như P01; production preview
  `views/lab-mode-view.js` không bật practice. Không thay contract/core P01.
- Mapping model chung10lab và27factories/anchors đã xác minh tại audit P01.
  P02 map mesh hit → ancestor gần nhất được đăng ký P01, dùng registry ID,
  không dùng `mesh.name`, `userData.pickable` hoặc source2D IDs để phát action.
- Scene mẫu `experiments/onion-workbench.js::createOnionWorkbench`,7registry IDs:
  microscope (Kính hiển vi), glass-slide (Lam kính), cover-slip (Lamen), tweezers
  (Nhíp lấy mẫu), dropper (Ống nhỏ nước), onion-sample (Mẫu biểu bì hành),
  onion-bulb (Củ hành). Metadata tên từ `assets/asset-manifest.js`, model được
  tạo trong `lab-tools.js`; `visual` group chứa mesh và anchors không geometry.
- `environment`/bàn/zones/legs là decoration, không registry; vẫn chắn ray khi
  nhìn thấy. Scene-builder của9lab còn lại cũng có background/labels ngoài registry.
- Chính sách occlusion bảo thủ: sort hit gần→xa trên toàn scene; bỏ hit invisible
  (kể cả ancestor/material), opacity0 và ngoài clip/layer camera. Hit nhìn thấy đầu
  tiên phải map tới ID trong scope có select=true và isEnabled(record)=true;
  nếu không thì trả null, không xuyên vật cản hoặc object disabled. Vật trong suốt
  opacity>0 cũng chắn; không alpha-pixel picking. Chỉ helper feedback của controller
  được loại khỏi ray bằng ignore-set riêng, không tự bỏ bàn hoặc decoration.
- Kết quả: `{objectId, object, point:{x,y,z}, distance}` hoặc null; object mượn từ
  P01, point snapshot world coordinates. NDC theo rect canvas hiện tại, CSS pixels,
  không viewport/DPR. Empty/zero-size/outside/non-finite → null an toàn.

## Kết quả triển khai

| Task | Kết quả | Bằng chứng |
|---|---|---|
| D2-P02-T01 | DONE | Audit/mapping/occlusion/camera/rect ở trên,15P01 tests chạy lại PASS |
| D2-P02-T02 | DONE | `object-picker.js`,6tests dùng actual Raycaster: offset/resize/child mapping/nearest/hidden/material/layer/clip/disabled/scope/background |
| D2-P02-T03 | DONE | `selection-controller.js` tạo đúng1core P01;7selection tests: A→B/empty/cancel/orbit/camera/wheel/capture/multitouch/remount/terminal contextloss |
| D2-P02-T04 | DONE | `selection-feedback.js`,4tests:2Box3Helpers riêng/metadata/cursor,shared materials nguyên vẹn,refresh/reset/dispose/observer isolation |
| D2-P02-T05 | DONE | Build,JS121,Python194offline,selection WebGL2,lab-modes,10lab regression PASS;2ảnh đã xem; contract/evidence/diff/UTF8 |

API và ví dụ bật/tắt: [P02_SELECTION_CONTRACT.md](P02_SELECTION_CONTRACT.md).
Giữ nguyên P01 contract/core, Scene Engine, factories/manifest và production
2D/preview/controller/reducer/transport/backend/Flask whitelist. Không dependency mới.
Không drag/snap/domain action/LLM/DB thật. Picker/pointer/feedback chỉ bật harness.

### Files của riêng P02 — 9 mới,2 cập nhật

- `public/js/simulation3d/core/object-picker.js`: NDC/raycast/registry mapping/occlusion.
- `public/js/simulation3d/core/selection-controller.js`: tái dùng core P01,
  pointer click/tap vs orbit, selection/cancel/reset/lifecycle, setEnabled/refresh.
- `public/js/simulation3d/core/selection-feedback.js`: helpers/cursor/label snapshot,
  không mutate/replace material model.
- `tests/js/object-picker.test.js`, `tests/js/selection-controller.test.js`:17tests.
- `tests/e2e/selection-fixture.mjs`, `tests/e2e/selection.mjs`: harness với model thật,
  native mouse/touch/CDP pinch, route/contextloss/resources/IO/state checks.
- `docs/tasks/3d-phase2/P02_SELECTION_CONTRACT.md`, `P02_EVIDENCE.md`.
- Cập nhật `docs/workflow/STATUS.md`, `HANDOFF.md`.

Không tính dirty work P01 hay9 task docs có sẵn là thay đổi P02.
Build vendor không tạo content diff. Không commit/push/merge/deploy.

## Lệnh và kết quả thực tế

| Lệnh | Kết quả |
|---|---|
| `node --test tests/js/interaction-engine.test.js` | 15PASS/0FAIL/0SKIP; kiểm tra dependency trước sửa |
| `node --test tests/js/object-picker.test.js` | 6PASS/0FAIL/0SKIP |
| `node --test tests/js/selection-controller.test.js` | 6PASS khi checkpoint T03; sau T04 và contextlost,11tests này nằm trong npm test PASS |
| `npm.cmd run build:vendor` | PASS exit0; Chart.js + Three.js ESM |
| `npm.cmd test` | **121PASS/0FAIL/0SKIP**,1695ms; baseline104 +17P02 |
| `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider` | **194PASS/40intentional Atlas SKIP**,6.38s; không thay backend |
| `node tests/e2e/selection.mjs` | PASS exit0,7nhóm check native mouse/touch/WebGL2/contextloss |
| `node tests/e2e/lab-modes.mjs` | PASS exit0; mounted2D/state/completion100/fallback/pending/retry/student mock/touch/320 |
| `node tests/e2e/all-labs-3d.mjs` | PASS exit0,10/10lab;1067same-origin requests,guest0attempt,console0 |
| `git diff --check` và strict UTF8/trailing-whitespace/final-newline scan11file P02 | PASS |
| Atlas persistence/transaction/hosted deployment/thiết bị vật lý/Safari | NOT RUN; không bắt buộc cho P02, không chứng nhận persistence thật |

Python/server dùng child process scrub credentials/hosted env, persistence=false;
không `--atlas-integration`, không seed/migrate/đọc secret để kết nối DB thật.
Không bỏ test cũ để đạt PASS. Lần đầu browser Escape chưa nhận do canvas harness
không focusable; đã thêm `tabIndex=0` trong fixture, chạy lại PASS. Không sửa
contract P01 hoặc production UI để làm test qua.

## Browser / feedback / lifecycle

- Chrome **158.0.8127.89**, WebGL2 thật. Desktop1280×950 →1000×850, đổi margin
  để test offset; mobile390×844 touch emulation. Không dùng giả raycast trong browser.
- Mouse hover/select microscope và glass-slide từ mesh con, tên đúng metadata
  `Kính hiển vi`/`Lam kính`. Click cùngID không double event; A→B, click background
  và Escape clear selection. Native orbit/zoom không chọn, chọn lại thành công ở
  góc camera mới. Native touch tap chọn2dụng cụ; vuốt và pinch không phát select;
  tap sau gesture vẫn hoạt động. Module không chiếm pointer capture của controls.
- Đã xem [ảnh desktop](../../../test-results/selection-desktop.png) và
  [ảnh mobile](../../../test-results/selection-mobile.png): khung xanh trên lam,
  tên dụng cụ rõ. Mobile chụp sau pinch zoom; đây là harness kiểm thử, không UI
  practice công khai. Hover vàng, selected xanh dùng2helper resources độc lập;
  không thay reference/color/opacity của bất kỳ material model nào.
- Desktop10remount cycles: **15listeners** khi mounted (4P01 +10DOM selection
  +1controls change), **0** sau unmount.40remount unit cycles cho pointercancel/blur;
  partial mount failure rollback listeners/core canvas lock/helpers.
- Rời lab: canvas0/RAF0/listeners0;22helpers qua11mounts dispose22geometries và
  22materials đúng một lần. Scene owner mới dispose72model geometries/30materials,
  renderer1/controls1; renderer memory geometries0/textures0. Model materials giữ
  nguyên sau cleanup. Quay lại dựng instance mới và chọn lại thành công.
- Bổ sung check WebGL contextloss thật vì Scene Engine tự dispose renderer:
  controller kết thúc session và dispose helpers/listeners, không để window
  listeners sống trên canvas đã tháo. Native loss: disposed=true/listeners0/RAF0/helpers0.
- Selection suite tổng91GET cùng origin, không attempt/mutation; trong đoạn
  selection/orbit/resize/reset10cycles: **0request mới**, text/domain2D nguyên vẹn.
  Console/page errors0. Không tạo action nghiệp vụ hoặc tính điểm.
- Regression production10lab: desktop/mobile/camera/keyboard/touch/reset/lazy1scene/
  contextloss4cycles/rapid clicks/state/cleanup PASS. `lab-modes` dùng student mock
  kiểm tra attempt/seq/pending/retry/logout, không suy ra Atlas persistence PASS.

Artifacts local ignored: `test-results/selection-results.json`,2ảnh nêu trên;
`d2-p02-js.log`, `d2-p02-python.log`, `d2-p02-lab-modes.log`,
`d2-p02-all-labs-3d.log`, cùng JSON của2suite regression.

## Chạy lại local

Server riêng offline đang chạy `http://127.0.0.1:5058/#/experiments`, session19124.
UI production vẫn2D/preview; harness chỉ được inject bằng test, không có route mới.
Không dừng các server cũ của người dùng. Khởi động trong terminal riêng:

```powershell
$taskOfflineKeys=@('MONGODB_URI','MONGODB_DB_NAME','PRODUCTION_MONGODB_URI','SECRET_KEY','BIOLAB_TEST_MONGODB_URI','BIOLAB_TEST_DB_NAME','BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION','VERCEL','VERCEL_ENV','LLM_API_KEY')
foreach ($taskKey in $taskOfflineKeys) { Remove-Item -LiteralPath "Env:$taskKey" -ErrorAction SilentlyContinue }
$env:BIOLAB_PERSISTENCE_ENABLED='false'
$env:BIOLAB_ENV='development'
.venv/Scripts/python.exe -c "from app import app; app.run(host='127.0.0.1',port=5058,use_reloader=False)"
```

Terminal khác:

```powershell
$env:BIOLAB_BASE_URL='http://127.0.0.1:5058'
$env:BIOLAB_PLAYWRIGHT_MODULE='C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs'
node tests/e2e/selection.mjs
node tests/e2e/lab-modes.mjs
node tests/e2e/all-labs-3d.mjs
```

## Acceptance criteria / readiness

| AC | Kết quả |
|---|---|
| Chọn đúng từ nhiều góc/mesh con, không nền/invalid | PASS — actual ray unit + microscope/glass-slide native mouse/touch ở camera khác nhau; occlusion/visibility/disabled/layer/clip tested |
| Highlight khôi phục, không xung đột orbit/double event | PASS — helper ownership/material isolation tests và browser A→A→B/orbit/pinch/reset/dispose |
| Selection/lifecycle theo P01,2D/preview không hồi quy | PASS — core/contract P01 giữ nguyên; terminal wrapper cleanup/contextloss;2browser regression suites vàJS/Python |
| Test bắt buộc PASS, browser evidence thật | PASS —121JS/194Pythonoffline/build/new E2E/2regression/QA2ảnh/diffUTF8 |

**3D-D2-P02 DONE; D2-P02-T01–T05 DONE.** D2-P03 READY về dependency P01+P02
(đã đọc riêng dòng tiền điều kiện P03); chưa đọc/triển khai phần còn lại.
Chờ người dùng nghiệm thu/giao phase tiếp theo. D1-P06 vẫn chưa thực hiện;
hosted P01-04 giữ BLOCKED riêng. Giới hạn: triangle occlusion bảo thủ qua vật
trong suốt, Chrome touch emulation; không drag/snap/hoàn thiện lab/persistence thật.
