> DEFERRED — yêu cầu đổi hướng Phase 4 ngày 2026-11-29. ID cũ thuộc namespace LMS; không thực hiện. Nội dung lịch sử bên dưới.

# P04-06 — Xuất CSV và nghiệm thu MVP giáo dục

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P04-05. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/06-API_EDUCATION.md` — E — CSV
- `docs/specs/08-QUALITY_DEPLOYMENT.md` — A, B — MVP gate
- `docs/specs/01-PRODUCT_REQUIREMENTS.md` — FR-01–11

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`backend/routes/teacher.py (CSV), public/js/teacher.js (export), tests/python/test_teacher_csv.py, tests/e2e/mvp.md, README.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Tái sử dụng progress scope để export CSV header cố định, escape formula injection, UTF-8, content-disposition, no-store. Không export report text. Stream toàn bộ cursor scope từ repository (không chỉ trang progress), filename từ ObjectId đã validate, không ghi file local; không tải toàn bộ lớp thành array không giới hạn.
2. UI download CSV với session, xử lý lỗi; test csv values, dấu phẩy/xuống dòng, formula, unauthorized/cross-teacher.
3. E2E dữ liệu giả: 2 classes/teachers, student join/giao bài/3 lab, wrong log, resume, report, quiz, teacher inspect/export. Ghi kết quả thực tế; không refactor module khác trong gate.

## 5. Acceptance criteria

- [ ] CSV đúng progress, không leak dữ liệu, công thức không được thực thi trực tiếp; student bị chặn.
- [ ] MVP gate FR-01–11 và test regression; nếu issue ngoài scope báo BLOCKED, tách fix task riêng.

DB integration dùng biolab_test_<run_id> trên replica set riêng theo 04-DATABASE A2; verify unique/validator/projection và scope bằng driver thật; thiếu DB thì NOT RUN và chưa DONE. Frontend giữ IDs opaque string, không parseInt.

## 6. Kiểm thử phải chạy

- python -m pytest
- npm test
- npm run build:vendor
- Browser E2E theo tests/e2e/mvp.md

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
