# P03-03 — Python reducer nền và parity biểu bì hành

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P03-02. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/03-SIMULATION_CONTRACT.md` — A, D
- `docs/specs/experiments/ONION.md` — A, C

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`backend/simulation/{__init__,engine,microscope}.py, tests/python/test_simulation.py, tests/fixtures/simulation/onion-epidermis.json (chỉ đọc)`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Tạo Python registry và validation/error code tương đương JS, pure reduce, reject bool cho integer enum, không đụng DB.
2. Mirror onion reducer và runner đọc shared fixture. Runner chỉ parametrized experiment đã port, không giả PASS cho fixture chưa có Python; thêm explicit danh sách supported.
3. Kiểm tra deterministic/nonmutation. Không sửa JS hay expected fixture để hợp code. Nếu spec mâu thuẫn báo BLOCKED.

## 5. Acceptance criteria

- [ ] Tất cả onion fixture pass ở Python và JS; unsupported experiment error rõ.
- [ ] Không phụ thuộc browser/HTTP, không xử lý scoring trong reducer.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_simulation.py
- npm test

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
