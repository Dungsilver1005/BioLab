# P03-04 — Parity quang hợp và nảy mầm trên Python

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P03-03. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/03-SIMULATION_CONTRACT.md` — A, D
- `docs/specs/experiments/PHOTOSYNTHESIS.md` — A, C
- `docs/specs/experiments/GERMINATION.md` — A, C

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`backend/simulation/{engine,photosynthesis,germination}.py, tests/python/test_simulation.py`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Port hai reducer theo fixtures/spec; register đủ ba IDs. Bảo toàn initial/result/error schema và integer/bool distinction.
2. Mở rộng parity runner bắt buộc đọc cả ba shared fixture, không skip case. So sánh expected full JSON.
3. Không xây API, không sửa fixture/JS nếu chưa có change approval.

## 5. Acceptance criteria

- [ ] All shared fixtures pass cả JS/Python; unknown/invalid không mutate; deterministic.
- [ ] Registry supported đúng 3 catalog IDs.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_simulation.py
- npm test

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
