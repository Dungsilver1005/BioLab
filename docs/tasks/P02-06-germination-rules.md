# P02-06 — Reducer JS nảy mầm và fixture

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P02-05. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/experiments/GERMINATION.md` — A, C
- `docs/specs/03-SIMULATION_CONTRACT.md` — A, D

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`public/js/simulation/germination.js, public/js/simulation/engine.js (registration), tests/fixtures/simulation/seed-germination.json, tests/js/ liên quan`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Cài configure_tray/start/advance_day/finish, control phải chuẩn và test khác một biến, lock config sau start.
2. Cài bảng số hạt theo điều kiện/ngày, history append deterministic, validate enum/bool và feedback codes.
3. Viết fixtures bao phủ thiếu nước, oxy, cold, control sai, nhiều biến, ngày và after completed.

## 5. Acceptance criteria

- [ ] Day5 control=9, test thiếu nước/oxy=0, cold=2 theo mô hình; không vượt ngày 5.
- [ ] Fixture regression ba experiment qua runner chung.

## 6. Kiểm thử phải chạy

- npm test

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
