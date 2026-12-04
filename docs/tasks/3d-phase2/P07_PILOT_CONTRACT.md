# P07 — Pilot thực hành biểu bì hành và mẫu adapter

**Ngoại lệ user duyệt 2026-12-05:** P08 được triển khai trong scope offline sau
`P07_OFFLINE_ACCEPTANCE` PASS. `P07_ATLAS_PERSISTENCE` DEFERRED, P07/T04 vẫn BLOCKED.
Phần “P08 NOT READY” dưới đây là gate tổng thể trước ngoại lệ; không còn chặn
scope offline đã duyệt. [Quyết định và bằng chứng](P08_EVIDENCE.md#gate-decision).

Ngày 2026-12-04; branch `feature/3d-lab`. Phạm vi chỉ P07.
Pilot thật: `onion-epidermis@1`, route `#/lab/onion-epidermis`.
Nguồn nghiệp vụ: `data/experiments.json`, `public/js/simulation/microscope.js`,
`backend/simulation/microscope.py`, local/HTTP transport và rubric hiện có.
P01–P06 đã DONE và 18 dependency tests được chạy lại trước triển khai.

## Checklist nghiệp vụ T01

Catalog không có step ID string; khóa thật là `steps[].position` 1–6.
Reducer dùng `state.data.step` 0–5; hoàn thành đổi `state.status`, không tăng step lên 6.
Các hàng 1–5 đều phát `use_tool` với `params` trong bảng.

| Position / step trước | Thao tác 2D | Tương tác 3D / source → target anchor | Params / state và effect xác nhận | Điều kiện kiểm tra |
|---|---|---|---|---|
| 1 / 0 — Lấy mẫu | Kẹp → củ hành | `tweezers.tip → onion-bulb.sample` | `{tool:'forceps',target:'onion'}`; step1, mẫu xuất hiện | Native drag đúng tiếp tục; sai thứ tự bị reducer từ chối |
| 2 / 1 — Đặt mẫu | Mẫu → lam | `onion-sample.surface → glass-slide.sample` | `{tool:'onion_sample',target:'slide'}`; step2, mẫu trên lam | Snap đúng hình học mới tạo intent; vị trí/state từ response |
| 3 / 2 — Nhỏ nước | Ống nhỏ nước → lam | `dropper.tip → glass-slide.sample` | `{tool:'dropper',target:'slide'}`; step3, giọt/vùng nước mô phỏng | Sai geometry không action; dropper trước lấy mẫu tăng rejected_count |
| 4 / 3 — Đặt lamen | Lamen → lam | `cover-slip.surface → glass-slide.sample`, offset Y .08 | `{tool:'coverslip',target:'slide'}`; step4, lamen phủ mẫu | Không bypass validation; rollback khi rejected/lỗi |
| 5 / 4 — Đưa lên kính | Tiêu bản → kính | `glass-slide.surface → microscope.stage`, Y1.11; approachOffset `[0,-1.11,0]` | `{tool:'prepared_slide',target:'microscope'}`; step5, objective4, cụm lam/mẫu/nước/lamen trên kính | Tiếp cận ngang theo bench; snap commit vẫn đúng stage thật |
| 6 / 5 — Lấy nét và quan sát | Vật kính / chỉnh nét / quan sát | Nút 4×/10×/40×, Chỉnh thô/tinh, Quan sát và hoàn thành | `set_objective:{x}`, `focus:{mode}`, `observe:{}`; focus/objective/scope theo snapshot; Observe hợp lệ → completed | Focus trước tăng kính, tăng lần lượt, chỉnh tinh ở 10/40; Observe chưa focus bị từ chối |

7 model/ID có sẵn: microscope, glass-slide, cover-slip, tweezers, dropper,
onion-sample, onion-bulb. Tái sử dụng manifest, anchors, policy, P04 snap,
P05 effect và P06 adapter/session. Không thêm model hay action nghiệp vụ.
Chỉ có nước theo catalog; không thêm thuốc nhuộm, nhân hay lục lạp.

Theo reducer đã duyệt, Observe sau lấy nét ở 4× cũng có thể hoàn thành.
UI cho phép luyện 4→10→40 trước Observe, không tự siết contract.
`procedure_score` dùng kết quả server cho student; guest local giữ quy tắc hiện có:
active score=null, completed `max(0,100-5*rejected_count)`.
Native browser chứng minh wrong+valid score95 và toàn bộ snapshot khớp 2D;
happy path qua cả 10×/40× score100. Hình kính là sơ đồ mô phỏng dùng chung 2D.

## Tích hợp và ownership

- `lab-practice-catalog.js` là registry nhẹ opt-in đúng ID/version. Chỉ pilot
  có nút Thực hành 3D; 9 lab còn lại chỉ có 2D và Xem trước 3D.
- `lab.js` truyền controller đang mounted vào `mountLab3dView`. Không tạo
  controller, transport, attempt, endpoint hay reducer thứ hai khi đổi mode.
- `practice-controller.js` quản lý lazy import, generation, stale completion,
  failure và dispose. `lab-mode-view.js` giữ 3 pane loại trừ lẫn nhau.
  Selector preview `data-return-2d` giữ duy nhất; practice dùng
  `data-practice-return-2d`. Import lỗi/WebGL/factory/context loss trả về 2D,
  thông báo tiếng Việt, giữ snapshot và tiếp tục thao tác được.
- `onion-practice-view.js` giữ riêng UI pilot, compose scene/workbench/session;
  selection/snap/drop chỉ hiển thị feedback. Nút Observe gọi action thật,
  không có Next hoặc tự hoàn thành. Kết quả/tiến độ/reset/history dùng UI cũ.
- Engine cho mượn `{scene,camera,domElement,controls}` qua
  `getInteractionContext()`; trả null sau dispose. Consumer không sở hữu chúng.
  `onFrame(nowMs)` chạy trong RAF có sẵn; `onDispose()` dọn session/subscription/
  observer/listeners trước engine dọn models/controls/renderer. Không có RAF thứ hai.
- Session P06 nhận thêm callback đọc `onSelection/onSnapFeedback/onDrop`.
  Pending/blocked vẫn khóa input. Completed khóa mọi business action nhưng cho
  xem camera; quay/reset/keyboard camera không phát action. Canvas completed
  không inert để vẫn dùng camera được. Unit + browser xác minh teardown.
- `onion-presentation.js` tách nguyên thông điệp, hints và thuật toán vẽ kính
  từ 2D, dùng chung 2D/3D. Resize/DPR/focus/magnification không đổi domain state.
  Feedback đặt trước workbench, giữ chiều cao để không xê dịch canvas khi kéo.
- Chỉ nâng preparation-zone khỏi mặt bàn đồng phẳng .001 để bỏ z-fighting;
  không đổi tọa độ dụng cụ/anchor. Practice đánh dấu previewOnly=false.
- Flask local chỉ thêm whitelist đúng 18 module cần thiết; hosted vẫn không
  serve static từ Flask. Không thêm dependency hoặc sửa auth/CSRF/API/DB.

## Mẫu để nhân rộng khi P08 đủ điều kiện

1. Đọc catalog, JS/Python reducer, rubric và 2D view của lab được giao.
   Ghi position/step/action/payload thật, điều kiện reject, score/result.
   Không suy nghiệp vụ từ model hay animation.
2. Tạo module cấu hình trong `simulation3d/experiments/`: IDs trong manifest,
   source contact/target anchor, tolerance/offset/slot, policy fixed/movable.
   Dùng snap resolver chung; không hardcode ID lab vào core.
3. Tạo adapter allowlist intent→action chuẩn; dùng `createExperimentBridge`
   với controller hiện có. Geometry hợp lệ chỉ là intent, response mới xác nhận.
   Không đưa client score/state vào payload, không tự retry mutation.
4. Project snapshot thành visual/layout thuần; dùng effect controller và
   authoritative TRS cho snap commit/rollback/resume. Resume/reset sync trực tiếp,
   không phát lại action hay effect lịch sử. Giữ ownership/generation/lease gates.
5. Tạo view/session riêng lab theo mẫu pilot; truyền controller đang có.
   Dùng UI tương đương 2D cho thao tác không phải drag. Đăng ký lazy đúng
   ID/version sau kiểm chứng; thêm đúng static modules cho local.
6. Viết fixture từ ID/anchor thật và native input; không dùng fixture để
   dispatch thay UI. Kiểm tra same-sequence parity, sai geometry/thứ tự,
   pending/retry/reset/mode/route/resize/context loss/resources/no camera action.
   Protocol mock phải ghi rõ là mock. Gate bắt buộc student persistence phải
   chạy auth/API/Atlas test thật, gồm resume/result/history và không double log.

P08 **NOT READY**: T04/AC persistence của P07 chưa xác minh với DB test/dev thật.
Người dùng chọn offline, giữ BLOCKED; không triển khai 9 lab còn lại.
Kết quả và lệnh tái hiện: [P07_EVIDENCE.md](P07_EVIDENCE.md).
