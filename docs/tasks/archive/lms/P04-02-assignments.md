> DEFERRED — yêu cầu đổi hướng Phase 4 ngày 2026-11-29. ID cũ thuộc namespace LMS; không thực hiện. Nội dung lịch sử bên dưới.

# P04-02 — Giao bài và gắn attempt với assignment

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P04-01. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/04-DATABASE.md` — B assignment_id, C assignments, D
- `docs/specs/06-API_EDUCATION.md` — B
- `docs/specs/05-API_CORE.md` — D — start attempt

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`backend/validators/assignments.py, scripts/create_indexes.py, backend/routes/{classroom,experiment}.py, backend/repositories/assignments.py, backend/repositories/attempts.py, backend/services/assignments.py, public/js/{teacher,student,lab,api}.js, tests/python/test_assignments.py, tests/js/ liên quan`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Tạo assignments validator/index, thêm attempts_assignment_student index. assignment_id ObjectId|null đã có từ Phase 03, không rewrite attempt cũ; service bật non-null sau kiểm tra reference/enrollment/experiment. Teacher tạo/list bài, student list có pagination; BSON Date due_at UTC optional.
2. Cập nhật start attempt: verify assignment exists/enrolled/match experiment; giữ independent attempt với null. Scope check mọi endpoint; teacher không tạo cho lớp khác.
3. UI teacher chọn experiment/giao bài, student thấy hạn và mở lab assignment; giữ assignment id khi tạo lại theo bài.

## 5. Acceptance criteria

- [ ] Unenrolled/wrong experiment bị từ chối; attempt cũ assignment null; references được validate, ObjectId serialize đúng; due late vẫn làm được.
- [ ] Student thực hành assignment, teacher chưa có dashboard (label phù hợp).

DB integration dùng biolab_test_<run_id> trên replica set riêng theo 04-DATABASE A2; verify unique/validator/projection và scope bằng driver thật; thiếu DB thì NOT RUN và chưa DONE. Frontend giữ IDs opaque string, không parseInt.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_assignments.py
- python -m pytest
- npm test
- Browser smoke giao bài → student start attempt.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
