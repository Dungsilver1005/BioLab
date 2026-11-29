> DEFERRED — yêu cầu đổi hướng Phase 4 ngày 2026-11-29. ID cũ thuộc namespace LMS; không thực hiện. Nội dung lịch sử bên dưới.

# P04-03 — Báo cáo thực hành

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P04-02. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/04-DATABASE.md` — C lab_reports, D
- `docs/specs/06-API_EDUCATION.md` — C
- `docs/specs/01-PRODUCT_REQUIREMENTS.md` — FR-09

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`backend/validators/reports.py, backend/repositories/reports.py, backend/services/reports.py, scripts/create_indexes.py, backend/routes/report.py, backend/app.py (registration), public/js/report.js, public/js/{lab,student,api}.js, public/css/styles.css, tests/python/test_reports.py, tests/js/ liên quan`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Tạo lab_reports validator + unique attempt_id, GET/PUT owner completed; validate text/length, atomic upsert chịu race, last committed write wins, giữ created_at; state lấy từ attempts repository, không copy vào report.
2. UI report form sau completion và lịch sử, prefill, save/update, feedback, show snapshot theo thí nghiệm (không cho edit state). Escape text.
3. Test active/foreign attempt, spoof state, HTML payload safe rendering; teacher read qua dashboard task sau.

## 5. Acceptance criteria

- [ ] Report lưu reload được, update không tạo duplicate; active 409, cross-owner 404.
- [ ] Không tự sinh báo cáo bằng AI hoặc chấm kết luận.

DB integration dùng biolab_test_<run_id> trên replica set riêng theo 04-DATABASE A2; verify unique/validator/projection và scope bằng driver thật; thiếu DB thì NOT RUN và chưa DONE. Frontend giữ IDs opaque string, không parseInt.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_reports.py
- python -m pytest
- npm test
- Browser smoke report create/edit/reload.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
