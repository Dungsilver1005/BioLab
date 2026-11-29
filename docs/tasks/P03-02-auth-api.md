# P03-02 — Session, CSRF, xác thực và role

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P03-01b. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/05-API_CORE.md` — A, C
- `docs/specs/04-DATABASE.md` — B users, D
- `docs/specs/08-QUALITY_DEPLOYMENT.md` — B — auth baseline

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`backend/routes/auth.py, backend/app.py (session, helpers, errors), backend/repositories/users.py, backend/services/auth.py, tests/python/test_auth.py, .env.example, README.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Tạo GET session, register student, login/logout, teacher CLI prompt password ẩn; validate schema/username/password, Werkzeug hash.
2. CSRF tất cả unsafe methods, rotate session/token khi auth; cookie settings theo env, preview/production missing secret fail; SECRET_KEY cố định cùng environment, session user id là ObjectId string, role đọc DB mỗi request. Auth decorators/helper role/owner dùng lại.
3. Không xây UI, không hardcode teacher demo. Chuẩn JSON errors/body size; test malicious role, thiếu/sai CSRF, stale token; unique username collision map 409; reject operator/object IDs, không trả hash.

## 5. Acceptance criteria

- [ ] Register role student, duplicate 409; password hash không xuất hiện response; sai login 401; session clear khi logout.
- [ ] Teacher chỉ CLI; role sai 403; production secure flag và missing secret test.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_auth.py
- python -m pytest

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
