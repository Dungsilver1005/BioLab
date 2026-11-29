# P02-03 — Phòng thực hành biểu bì hành 2D

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P02-02. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/experiments/ONION.md` — B, C
- `docs/specs/03-SIMULATION_CONTRACT.md` — B
- `docs/specs/02-ARCHITECTURE.md` — C, D

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`public/js/views/microscope-view.js, public/js/lab.js (registry), public/css/styles.css, public/assets/images/ (tự tạo), tests/js/ liên quan, tests/e2e/onion.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Tạo SVG dụng cụ + kính, HTML Drag and Drop và chọn nguồn/đích bằng click/chạm/keyboard; dispatch cùng use_tool params, sai pair cũng được reducer xử lý.
2. Canvas thị trường kính hiển vi, vật kính 4/10/40, focus coarse/fine, observe, progress và feedback tiếng Việt. Thể hiện hình thành tế bào sơ đồ, không khẳng định nhìn thấy nhân.
3. Mount/render/destroy đúng contract; reset local tạo mới; xử lý resize, reduced motion, không thêm backend.

## 5. Acceptance criteria

- [ ] Có thể hoàn thành từ UI bằng drag và phương án bàn phím; thử sai và đúng bước đều phản hồi chuẩn.
- [ ] View theo state, không chấm điểm riêng; rời view/reopen không duplicate listener.

## 6. Kiểm thử phải chạy

- npm test
- Browser smoke: full path, sai pair, focus/zoom, reset, keyboard và console.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
