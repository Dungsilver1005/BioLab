# 3D-D2-P04 — Snap point evidence

Ngày 2026-12-04 (Asia/Bangkok), branch `feature/3d-lab`. Chỉ P04 được giao.
Giữ dirty work P01–P03/harness/README/task plans; không commit/push/deploy.

## Task results / acceptance criteria

| Task | Kết quả | Bằng chứng |
|---|---|---|
| D2-P04-T01 | DONE |45dependency tests P01–P03 chạy lại PASS; audit7model thật,5use_tool pairs,anchors/pivot/frame; bảng mapping trong contract |
| D2-P04-T02 | DONE | Resolver world-distance/source-contact/priority+distance+ID/live anchors/exact parent-local TRS; geometry/transform/availability tests PASS |
| D2-P04-T03 | DONE | Helper riêng/provisional/frozen intent/commit(authoritativeTRS)/rollback(token)/refresh/dispose; rejection/stale/external state/reentrancy tests PASS |
| D2-P04-T04 | DONE |5pairs native mouse +touch sample-slide; exact contact/no duplicate/disabled/occupied/moved target/unmount/route/contextlost;14JS groups PASS |
| D2-P04-T05 | DONE | Contract/config/reproduce; build/JS148/Python194offline/6browser suites/QA3ảnh/diffUTF8 PASS |

| Acceptance criterion | Kết quả |
|---|---|
| Resolver đúng/sai hình học,ổn định,transform chính xác | PASS —5pairs assets thật,threshold/overlap/tie-break/transformed parents/orientation/live target/singular+shear rejection |
| Feedback rõ,rollback an toàn,không xác nhận nghiệp vụ | PASS —xanh gần đích/tím provisional/status Việt;explicit authoritative commit;rejection/lifecycle/external state/zero IO |
| Mapping/intent đủ cho P06 không đoán ID | PASS —5rule/source/target/contact/slot/use_tool params audit;notification snap riêng,giữ core schemas |
| Test bắt buộc PASS,2D/preview không hồi quy | PASS —final JS148/Python194offline/build/6browser suites;QA3ảnh |

Mapping/API/policy/mở rộng: [P04_SNAP_CONTRACT.md](P04_SNAP_CONTRACT.md).
Config thật `experiments/onion-snap-config.js::ONION_SNAP_RULES`.
Stage Y1.11 có approachOffset `[0,-1.11,0]` trên bàn cho P03 kéo ngang;
destination vẫn stage thật. Lamen destination cao hơn sample anchor .08.
Không thêm/sửa anchor Day1 hoặc suy action ID mới.

## Files changed

Riêng P04 **7file mới +3file cập nhật**:

- Mới `public/js/simulation3d/core/snap-resolver.js`, `snap-controller.js`:
  resolver/shared transform helpers/provisional/feedback/factory bọc P03 opt-in.
- Mới `public/js/simulation3d/experiments/onion-snap-config.js`:5rules frozen.
- Mới `tests/js/snap.test.js`, `tests/e2e/snap.mjs`:14unit groups +5browser groups.
- Mới `docs/tasks/3d-phase2/P04_SNAP_CONTRACT.md`, `P04_EVIDENCE.md`.
- Cập nhật `tests/e2e/selection-fixture.mjs`: `{snap:true}` test-only page.route;
  default P02/P03 giữ nguyên; dành sẵn chỗ status,refresh/dispose theo lifecycle.
- Cập nhật `docs/workflow/STATUS.md`, thay `HANDOFF.md` theo quy ước.

Không sửa implementations P01/P02/P03,Scene Engine/factories/manifest,2D/reducer/
transport/backend/auth/CSRF/attempt/dependencies/production preview. Vendor build
không content diff. Handoff trước ở `test-results/d2-p04-previous-handoff.md`;
scripts harness/task plans giữ nguyên,không chạy LLM/state harness.

## Test commands / kết quả thực tế

| Lệnh | Kết quả |
|---|---|
| `node --test tests/js/interaction-engine.test.js tests/js/object-picker.test.js tests/js/selection-controller.test.js tests/js/drag-motion.test.js tests/js/drag-controller.test.js` |45PASS/0FAIL/0SKIP trước triển khai |
| `node --test tests/js/snap.test.js` |14PASS/0FAIL/0SKIP;final assertions cũng qua npm test |
| `npm.cmd run build:vendor` |PASS exit0,Chart.js+Three.js ESM |
| `npm.cmd test` |**148PASS/0FAIL/0SKIP**,1138.162ms final;134baseline+14P04 |
| `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider` |**194PASS/40intentional Atlas SKIP**,4.05s |
| `node tests/e2e/snap.mjs` |PASS exit0,5groups/101same-origin GET/0page-console errors |
| `node tests/e2e/interaction-engine.mjs` |PASS exit0,4groups |
| `node tests/e2e/selection.mjs` |PASS exit0,7groups/default P02 |
| `node tests/e2e/drag.mjs` |PASS exit0,7groups/default P03 |
| `node tests/e2e/lab-modes.mjs` |PASS exit0,9PASS lines,guest+student mock/state/toggle/fallback/touch/320 |
| `node tests/e2e/all-labs-3d.mjs` |PASS exit0,10/10labs;1067same-origin requests/0guest attempts/0page-console errors |
| `git diff --check` +strict UTF8/trailing whitespace/final-newline scan10P04files |PASS |
| Atlas persistence/transaction,hosted/Vercel,physical touch/Safari |NOT RUN;không thuộc gate presentation P04 |

Python/server child processes scrub credential/hosted env,persistence=false;
không DB thật/seed/migrate/LLM/secret logging/sửa.env.40Atlas skips giữ guard mặc
định,không bỏ/skip test để đạt PASS. Student behavior là mock.

Các lỗi đã sửa và xác minh lại: port5060 bị Chrome ERR_UNSAFE_PORT trước vào lab
→ dùng5062,không vô hiệu browser security; snap-status ban đầu rỗng làm canvas
dịch giữa drag → dành sẵn chiều cao/text,không nới tolerance; click source đang
provisional có hit cũ sau rollback → từ chối arm bằng hit đó,yêu cầu gesture mới.
Final npm/snap suite đều PASS. Registry replacement/external state/live target
cũng có test freshness,không ghi đè authoritative transform mới.

## Browser / manual / lifecycle

- Chrome158.0.8127.89/WebGL2 thật;desktop1280×950,mobile390×844 native touch CDP.
  Cùng7model/Scene Engine/OrbitControls/P01/P02/P03 thật.
- Native mouse đủ5pairs: tweezers→onion-bulb,onion-sample→glass-slide,dropper→
  glass-slide,cover-slip→glass-slide,glass-slide→microscope. Preview đúng target,
  drop contact error<1e-7;reject trả vị trí trước drag,late up không thêm intent.
  Wrong target/outside tolerance/disabled/occupied không snap.
- Rời vùng/Escape clear helper;target di chuyển khi pending:render.refresh
  rollback ngay.5unmount/remount cycles khi pending restore transform,16listeners
  ổn định. Route departure: snap disposed,canvas0/RAF0/listener0.
- Desktop cleanup final:37helpers dispose37geometry+37materials;scene owner
  dispose72model geometries/30materials,renderer1/controls1;memory geometries0/
  textures0. Borrowed model material/color/opacity giữ nguyên.
- Mobile native touch snap mẫu lên lam;WebGL context loss thật rollback và
  terminal snap/controller disposed,listeners0. Chưa kiểm tra thiết bị vật lý.
- Trong đoạn interaction:0request mới,state/text2D nguyên vẹn. Toàn snap suite
 101GET cùng origin,không attempt/mutation. Production10lab regression PASS.
- Đã xem [gần đích desktop](../../../test-results/snap-near-desktop.png),
  [provisional desktop](../../../test-results/snap-provisional-desktop.png),
  [mobile](../../../test-results/snap-mobile.png): highlight xanh/tím,status rõ
  gắn tạm/chưa xác nhận,không tràn ngang390px. Cảnh mô phỏng kiểm thử,không dữ liệu
  thực nghiệm hoặc public practice3D.

Artifacts ignored: `test-results/snap-results.json`,3PNG ở trên,
`test-results/d2-p04-{build,js,python,snap,interaction-engine,selection,drag,lab-modes,all-labs-3d}.log`
và JSON regression. Không thêm route công khai expose artifacts.

## Local reproduce / readiness

Server offline riêng `http://127.0.0.1:5062/#/experiments`,session41298.
Khởi động/env scrub theo Local reproduce [P03_EVIDENCE.md](P03_EVIDENCE.md),đổi
port5059→5062;persistence=false,BIOLAB_ENV=development,không.env/DB thật.

```powershell
$env:BIOLAB_BASE_URL='http://127.0.0.1:5062'
$env:BIOLAB_PLAYWRIGHT_MODULE='C:/Users/ACER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs'
node tests/e2e/snap.mjs
```

**P04/T01–T05 DONE,4AC PASS;D2-P05 READY** theo tiền điều kiện P04DONE,chỉ đọc
dòng tiền điều kiện P05. Dừng sau P04,chưa triển khai P05/P06. P06 có mapping/hooks
sau P05,vẫn phải nối reducer/state layout;không coi transform đề xuất là state
authoritative. Giới hạn TRS/shear/occupancy/assembly/actions không snap/9lab khác
trong contract. D1-P06 chưa làm;hosted P01-04 giữ BLOCKED riêng.
