# P02-02 — Reducer JS biểu bì hành và fixture chuẩn

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P02-01. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/03-SIMULATION_CONTRACT.md` — A, D
- `docs/specs/experiments/ONION.md` — A, C

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`public/js/simulation/microscope.js, public/js/simulation/engine.js (registration), tests/fixtures/simulation/onion-epidermis.json, tests/js/test_simulation*.js`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Cài pure reducer theo chính xác bảng pair, objective/focus/observe, initial state và feedback codes; đăng ký ID version 1.
2. Viết fixture đầy đủ expected từ spec, không generate expected từ code. Tạo shared fixture runner dùng lại cho các thí nghiệm sau.
3. Chưa xây UI, không đổi contract/score.

## 5. Acceptance criteria

- [ ] Happy path 5 bước + focus/observe; wrong pair, objective/focus order, giảm phóng đại, malformed và completed theo spec; nonmutation/determinism.
- [ ] Fixture dùng được cho Python parity sau này.

## 6. Kiểm thử phải chạy

- npm test

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
