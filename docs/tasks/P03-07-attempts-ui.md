# P03-07 — HttpTransport, resume và lịch sử thực hành

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P03-06. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/05-API_CORE.md` — D
- `docs/specs/03-SIMULATION_CONTRACT.md` — B, C
- `docs/specs/01-PRODUCT_REQUIREMENTS.md` — FR-07, C

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`public/js/simulation/http-transport.js, public/js/{lab,student,router,api}.js, public/css/styles.css, tests/js/ liên quan, tests/e2e/phase03.md, README.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Student tạo attempt hoặc resume từ lịch sử, route lab nhận attempt id (query hash hoặc route quy ước ghi rõ), dùng HttpTransport; guest tiếp tục LocalTransport.
2. UI snapshot server, disable action pending, retry timeout giữ seq/action, 409 sync GET và yêu cầu thao tác lại. Không tự gửi lại khi reload, không giả điểm; reset tạo attempt mới.
3. Lịch sử pagination cơ bản/continue active, completed read-only; hook chỗ báo cáo/quiz chưa triển khai có label. Phase gate guest+student 3 lab, resume, scoring.

ObjectId attempt/assignment là opaque string; timeout/503 giữ seq/action để retry, không coi request lỗi là chưa commit. Không retry POST tạo attempt như retry action.

## 5. Acceptance criteria

- [ ] Log/score vẫn sau reload; wrong action + valid completion, server score; duplicate network retry không tăng log.
- [ ] Guest không gọi attempt API; đổi tài khoản không hiện lịch sử cũ; test error/conflict, cả 3 lab.

## 6. Kiểm thử phải chạy

- npm test
- python -m pytest
- Browser smoke complete/resume/reset, timeout/retry nếu có thể mô phỏng.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
