# P02-04 — Reducer JS quang hợp và fixture

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P02-03. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/experiments/PHOTOSYNTHESIS.md` — A, C
- `docs/specs/03-SIMULATION_CONTRACT.md` — A, D

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`public/js/simulation/photosynthesis.js, public/js/simulation/engine.js (registration), tests/fixtures/simulation/photosynthesis-light.json, tests/js/ liên quan`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Cài initial, set_light/set_co2, run_trial, finish, bảng index/min và cap 10. Trial lưu snapshot độc lập.
2. Viết fixtures: so sánh cùng CO2, yếu tố giới hạn, điều kiện hoàn thành, invalid level và giới hạn trial. Dùng runner chung.
3. Không đổi microscope, không xây chart/UI trong task này.

## 5. Acceptance criteria

- [ ] Index 0/70/100 ở CO2=100; index 40 ở light=100, CO2=25; finish thiếu trial reject; không mutate trial cũ.
- [ ] Fixture đầy đủ, regression onion xanh.

## 6. Kiểm thử phải chạy

- npm test

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
