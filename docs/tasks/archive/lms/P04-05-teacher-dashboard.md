> DEFERRED — yêu cầu đổi hướng Phase 4 ngày 2026-11-29. ID cũ thuộc namespace LMS; không thực hiện. Nội dung lịch sử bên dưới.

# P04-05 — Dashboard giáo viên và chi tiết action logs

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P04-04. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/06-API_EDUCATION.md` — E — progress/history/detail, chưa CSV
- `docs/specs/04-DATABASE.md` — D
- `docs/specs/01-PRODUCT_REQUIREMENTS.md` — FR-11

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`backend/repositories/teacher.py, backend/services/teacher.py, backend/routes/teacher.py, backend/app.py (registration), public/js/teacher.js, public/js/api.js, public/css/styles.css, tests/python/test_teacher_progress.py, tests/js/ liên quan`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Implement progress, student attempt history, detail scoped. Latest attempt theo started_at/id; chưa làm null; latest quiz/report gắn đúng attempt; late theo spec. MongoDB queries/aggregation có scope/index/projection, không join ở client; lists phân trang và log after_seq/logs_limit, UI tải trang kế.
2. UI chọn lớp/assignment, bảng tiến độ, drill-down history/log (feedback code tiếng Việt), report read-only và quiz score. Loading/empty/error.
3. Test two teachers/classes, student enrolled/unrelated, practice private; verify assignment_id null bị chặn, không trả đáp án/response_json.

## 5. Acceptance criteria

- [ ] Teacher xem đúng học sinh và log sai bước, quiz/report; không truy cập independent attempt hoặc lớp khác bằng URL trực tiếp.
- [ ] Chưa CSV thì label chưa có; không tính gộp điểm.

DB integration dùng biolab_test_<run_id> trên replica set riêng theo 04-DATABASE A2; verify unique/validator/projection và scope bằng driver thật; thiếu DB thì NOT RUN và chưa DONE. Frontend giữ IDs opaque string, không parseInt.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_teacher_progress.py
- python -m pytest
- npm test
- Browser smoke dashboard/drill-down.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
