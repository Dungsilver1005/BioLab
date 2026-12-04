# 3D-D2-P05 — Effects / animation evidence

Ngày 2026-12-04 (Asia/Bangkok),branch `feature/3d-lab`;chỉ P05 được giao.
Giữ dirty work P01–P04/README/harness/task plans;không commit/push/deploy/DB thật.

## Task results / AC

| Task | Kết quả | Bằng chứng |
|---|---|---|
| D2-P05-T01 | DONE |59dependency tests P01–P04 PASS;flow2D/7model/anchors/5pairs/objective/focus/observe/snapshot audit;bảng mapping trong contract |
| D2-P05-T02 | DONE | Generic controller play/cancel/sync/update/dispose;caller render loop,lease/GPU ownership,success/error callback theo result supplied |
| D2-P05-T03 | DONE |5hiệu ứng chuẩn bị từ fixture;state-derived sample/water/cover/slide assembly;mount/resume/reset không replay;không score/reducer/network |
| D2-P05-T04 | DONE | Latest wins/duplicate+stale seq/generation/late callbacks/reduced-motion;sync không chờ tween;10browser mode cycles/20unit fresh mounts |
| D2-P05-T05 | DONE |15targeted tests/finalJS163/Python194offline/build/7browser suites/QA3ảnh/diffUTF8 PASS;contract/evidence/handoff |

| Acceptance criterion | Kết quả |
|---|---|
| Reusable controller +hiệu ứng pilot từ fixture | PASS — generic controller không import Three/reducer/DOM;pilot driver/5pairs/result feedback/caption;browser native controls |
| State sync đúng,không replay/leak quan sát được | PASS — intermediate/completed snapshots,reset từ old pose,sequence/generation/interruption;33owned resources dispose33,renderer memory0 |
| Không fake scoring/source of truth/hồi quy2D-preview | PASS — snapshot/result supplied,cached projection chỉ redraw;0interaction IO;business2D nguyên vẹn;10lab regression |
| Test bắt buộc PASS,fixture được ghi rõ | PASS —15unitgroups/163JS/194Pythonoffline/7browser suites;harness ghi KẾT QUẢ FIXTURE |

Mapping/API/ownership/P06 hooks: [P05_EFFECTS_CONTRACT.md](P05_EFFECTS_CONTRACT.md).
Nguồn fixture thật `tests/fixtures/simulation/onion-epidermis.json`:23expected
state results của scenario đầu. Một expected_error=INVALID_ACTION không có
snapshot không là effect event;schema-case vẫn được test bởi suite reducer gốc.
Effects/harness không import hoặc gọi reducer/transport/score calculator.

## Files changed

Riêng P05: **7file mới +2file cập nhật**.

- Mới `public/js/simulation3d/core/effect-controller.js`: generic scheduler,
  immediate sync/latest wins/seq+generation/reduced-motion/lifecycle/callbacks.
- Mới `public/js/simulation3d/experiments/onion-effects.js`: mapping5pairs,
  sample visibility/anchor transforms/assembly/water/drop/result outline/caption.
- Mới `tests/js/effects.test.js`:15groups với geometry/model/recorded results thật.
- Mới `tests/e2e/effects-fixture.mjs`, `effects.mjs`:test-only fixture controls,
  renderer seam,real browser4groups/network/lifecycle/screenshots.
- Mới `docs/tasks/3d-phase2/P05_EFFECTS_CONTRACT.md`, `P05_EVIDENCE.md`.
- Cập nhật `docs/workflow/STATUS.md`, thay `HANDOFF.md` theo quy ước.

Không sửa implementation/contract P01–P04,selection-fixture,Scene Engine/Day1
assets/anchors/manifest,2D/controller/reducer/transport/backend/auth/CSRF/attempt,
dependencies/production preview. Vendor build không content diff. Handoff trước
ở `test-results/d2-p05-previous-handoff.md`;task plans/harness giữ nguyên.

## Lệnh / kết quả thực tế

| Lệnh | Kết quả |
|---|---|
| `node --test tests/js/interaction-engine.test.js tests/js/object-picker.test.js tests/js/selection-controller.test.js tests/js/drag-motion.test.js tests/js/drag-controller.test.js tests/js/snap.test.js` |59PASS/0FAIL/0SKIP trước triển khai |
| `node --test tests/js/effects.test.js` |15PASS/0FAIL/0SKIP;483.491ms ở final targeted run |
| `npm.cmd run build:vendor` |PASS exit0,Chart.js+Three.js ESM |
| `npm.cmd test` |**163PASS/0FAIL/0SKIP**,1654.4785ms final;148baseline+15P05 |
| `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider` |**194PASS/40intentional Atlas SKIP**,4.87s |
| `node tests/e2e/effects.mjs` |PASS exit0,4groups/105same-origin GET/0page-console errors |
| `node tests/e2e/interaction-engine.mjs` |PASS exit0,4groups |
| `node tests/e2e/selection.mjs` |PASS exit0,7groups |
| `node tests/e2e/drag.mjs` |PASS exit0,7groups |
| `node tests/e2e/snap.mjs` |PASS exit0,5groups/101same-origin GET/0errors |
| `node tests/e2e/lab-modes.mjs` |PASS exit0,9PASS lines,guest+student mock/state/toggle/fallback/touch/320 |
| `node tests/e2e/all-labs-3d.mjs` |PASS exit0,10/10lab;1067same-origin requests/0guest attempts/0page-console errors |
| `git diff --check` +strictUTF8/no BOM/trailing whitespace/final-newline scan9P05files |PASS |
| Atlas persistence/transactions/hosted,physical touch/Safari |NOT RUN;không thuộc presentation gate P05 |

Python/server child processes scrub credentials/hosted env,persistence=false;
không DB thật/seed/migrate/LLM/.env edits/secret logging.40Atlas skips do guard mặc
định,không bỏ/skip test để đạt PASS.Student regression chỉ mock hiện có.

Phát hiện và sửa trong triển khai:

- Test loader ban đầu đưa cả expected_error không có snapshot vào effect event,
  gây INVALID_EFFECT_EVENT;phân biệt recorded result và validation exception đúng
  contract transport.Không sửa fixture hoặc bỏ test;full reducer regression PASS.
- Review bổ sung tách canonical WORKBENCH_LAYOUT khỏi before-pose của lease:
  reset/mount không giữ tư thế drag/snap cũ;dispose vẫn trả đúng transform/visibility
  owner ban đầu nếu chưa bị external renderer thay. Test mới +final npm/effects PASS.
- Harness effects ẩn các nhãn selection/snap đã disable,giữ thông báo fixture rõ;
  listener registry dọn4owned subscriptions;final browser/ảnh đã xác minh lại.

## Browser / manual / lifecycle

- Chrome158.0.8127.89,WebGL2 thật;desktop1280×1200,mobile390×1000,touch tap thật
  qua Chrome emulation.Native buttons cấp fixture success/error và5hiệu ứng
  chính;không giả nối nghiệp vụ hay chấm điểm.Nút quan sát cấp snapshot40× đã có.
- Sample hidden ở step0,peel/move/dropwater/cover/mount chạy ngắn600ms;sync cuối
  sample/cover/slide contact error<=2.23e-16. Sample/nước/lamen bám lam khi đưa
  lên stage.Caption lấy đúng objective/focused/status từ snapshot40×/400×.
- Một RAF Scene Engine đang chạy;không loop/timer riêng.Mount/resume intermediate
  snapshot không replay;duplicate event không thêm notification,cancel/reset/
  latest event thắng ngay,late callback tới controller cũ trả false.
-10mode cycles khi tween chạy:effects dispose/remount,borrowed model GPU vẫn
  sống,0model disposal trước route departure. Mỗi mount chỉ3geometry+3material,
  không texture,không GPU allocation theo event/frame. Một mẫu drawCalls78 được
  ghi lại,không phải benchmark/FPS/SLA hoặc kiểm tra heap dài hạn.
- Route departure trong tween:11mounts×3=33owned resources;dispose33geometry+
 33materials.4effect subscriptions/core16listeners/frame/canvas đều0;sceneowner
  dispose72model geometries/30materials,renderer1/controls1;memory geometries0/
  textures0.Model materials/color/opacity nguyên vẹn.
- Mobile prefers-reduced-motion:tap mỗi hiệu ứng cho hình cuối ngay,active=false,
  không drop transient.Đổi preference giữa tween settle ngay.WebGL context loss
  thật trong tween dispose effects trước scene,late play false,listeners/RAF0.
- Trong interaction:0request mới,business text/state2D giữ nguyên.Toàn effects
  suite105GET cùng origin,không mutation/attempt/page-console errors.
- Đã xem [nhỏ nước desktop](../../../test-results/effects-water-desktop.png),
  [snapshot quan sát desktop](../../../test-results/effects-complete-desktop.png),
  [mobile](../../../test-results/effects-mobile.png):caption/status/fixture labels
  rõ,buttons wrap,không tràn ngang390px.Mô hình/sơ đồ minh họa,không số liệu thực nghiệm.

Artifacts ignored: `test-results/effects-results.json`,3PNG ở trên,
`test-results/d2-p05-{build,js,python,effects,interaction-engine,selection,drag,snap,lab-modes,all-labs-3d}.log`
và JSON regression;không thêm public route expose artifacts.

## Local reproduce / readiness

Server offline riêng `http://127.0.0.1:5063/#/experiments`,session57661.
Khởi động/env scrub theo Local reproduce [P03_EVIDENCE.md](P03_EVIDENCE.md),đổi
port5059→5063;persistence=false,BIOLAB_ENV=development,không.env/DB thật.

```powershell
$env:BIOLAB_BASE_URL='http://127.0.0.1:5063'
$env:BIOLAB_PLAYWRIGHT_MODULE='C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs'
node tests/e2e/effects.mjs
```

**P05/T01–T05 DONE,4AC PASS;P06 READY** theo tiền điều kiện P01–P05DONE và
intent/snap hooks/effect sync có thật;chỉ đọc dòng tiền điều kiện P06.P06 chưa
triển khai.Kết quả nghiệp vụ thực/persistence vẫn NOT RUN trong P05 theo scope;
P06 phải điều phối drag/snap/effects leases và nối controller accepted/rejected.
Dừng sau P05;không mở9lab/phase khác.D1-P06 chưa làm;hosted P01-04 giữ BLOCKED riêng.
