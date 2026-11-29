# P02-01 — Simulation Engine JS và transport local

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P01-03, P01-04. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/03-SIMULATION_CONTRACT.md` — A–D
- `docs/specs/02-ARCHITECTURE.md` — C, D
- `docs/specs/01-PRODUCT_REQUIREMENTS.md` — FR-02

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`public/js/simulation/{engine,local-transport}.js, public/js/lab.js, tests/js/test_engine*.js, tests/js/test_local*.js`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Tạo registry experiment/version và validate action shape, JS reducer wrapper pure/deterministic. Dùng fixture module nhỏ trong test, chưa đăng ký experiment thật.
2. LocalTransport giữ snapshot, sequence/rejection/score theo contract; lab controller dùng mount/render/destroy, khóa action in-flight, reset mới. Hiển thị lỗi validation riêng.
3. Giữ backward-compatible shell P01, route simulator chưa có vẫn hiện đang phát triển.

## 5. Acceptance criteria

- [ ] Unit test registry unsupported/invalid, deep-copy/nonmutation, domain reject và sequence, completion/score/reset; không dùng network/DB.
- [ ] View contract rõ; cleanup khi route thay đổi.

## 6. Kiểm thử phải chạy

- npm test
- python -m pytest

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
