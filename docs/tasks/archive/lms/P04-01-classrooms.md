> DEFERRED — yêu cầu đổi hướng Phase 4 ngày 2026-11-29. ID cũ thuộc namespace LMS; không thực hiện. Nội dung lịch sử bên dưới.

# P04-01 — Quản lý lớp và tham gia lớp

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P03-07. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/04-DATABASE.md` — C classrooms/enrollments, D
- `docs/specs/06-API_EDUCATION.md` — A
- `docs/specs/01-PRODUCT_REQUIREMENTS.md` — A, FR-08

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`backend/validators/classrooms.py, backend/repositories/classrooms.py, backend/services/classrooms.py, scripts/create_indexes.py, backend/routes/classroom.py, backend/app.py (registration), public/js/{student,teacher,api}.js, public/css/styles.css, tests/python/test_classrooms.py, tests/js/ liên quan`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Tạo validators/index cho classrooms/enrollments; tham chiếu ObjectId, service kiểm tra role/quan hệ. Unique join_code và (classroom_id,student_id), upsert join chịu concurrent duplicate, tạo lớp teacher, join code random unique, list scope và members. Join lại idempotent, role check server.
2. UI teacher tạo/xem mã/member list; student join/list lớp; form labels và lỗi. Không giao bài ở task này. Lists/members có limit/offset theo API, UI phân trang.
3. Kiểm thử hai teachers/hai classes/student không enroll, code sai, cross-scope members.

## 5. Acceptance criteria

- [ ] Teacher chỉ thấy lớp mình, student chỉ lớp enrolled; không thấy join code/member list của lớp khác.
- [ ] Tạo schema/index lại giữ dữ liệu core; concurrent join không duplicate; UI join thành công reload vẫn thấy.

DB integration dùng biolab_test_<run_id> trên replica set riêng theo 04-DATABASE A2; verify unique/validator/projection và scope bằng driver thật; thiếu DB thì NOT RUN và chưa DONE. Frontend giữ IDs opaque string, không parseInt.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_classrooms.py
- python -m pytest
- npm test
- Browser smoke create/join class.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
