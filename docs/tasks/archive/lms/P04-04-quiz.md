> DEFERRED — yêu cầu đổi hướng Phase 4 ngày 2026-11-29. ID cũ thuộc namespace LMS; không thực hiện. Nội dung lịch sử bên dưới.

# P04-04 — Ngân hàng câu hỏi và chấm trắc nghiệm

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P04-03. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/04-DATABASE.md` — C questions/quiz_results
- `docs/specs/06-API_EDUCATION.md` — D
- `docs/specs/01-PRODUCT_REQUIREMENTS.md` — FR-10

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`data/questions.json, backend/validators/quiz.py, backend/repositories/quiz.py, backend/services/quiz.py, scripts/seed_database.py, scripts/create_indexes.py, backend/routes/quiz.py, backend/app.py (registration), public/js/quiz.js, public/js/{lab,student,api}.js, tests/python/test_quiz.py, tests/js/ liên quan`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Viết 3..20 câu/experiment/version, 3..4 options, duy nhất đáp án; tag cần giáo viên review. Seed id logical → question_key unique, giữ _id ObjectId; schemas/index cho questions/quiz_results, seed lại no-op, không thay answer key có result.
2. GET public questions không đáp án, POST validate exact set/options, chấm floor(100*correct/total), save result document riêng mỗi lần, answers bounded và question_id ObjectId, score server, Date UTC; owner/completed.
3. UI radio questions, submit, score/retake, không expose answer key. Không serve questions.json.

## 5. Acceptance criteria

- [ ] 3/3=100, 2/3=66 với 3 câu; duplicate/missing/invalid option reject; answer key không có response/static.
- [ ] Report/attempt score không bị thay đổi; quiz chỉ owner completed.

DB integration dùng biolab_test_<run_id> trên replica set riêng theo 04-DATABASE A2; verify unique/validator/projection và scope bằng driver thật; thiếu DB thì NOT RUN và chưa DONE. Frontend giữ IDs opaque string, không parseInt.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_quiz.py
- python -m pytest
- npm test
- Browser smoke quiz submit/retake.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
