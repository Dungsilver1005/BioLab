# P06-01 — Kiểm thử hồi quy và hardening bảo mật

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P05-02. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/08-QUALITY_DEPLOYMENT.md` — A, B
- `docs/specs/05-API_CORE.md` — A, C
- `docs/specs/04-DATABASE.md` — D
- `docs/specs/06-API_EDUCATION.md` — E — isolation

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`vercel.json (CDN headers), backend/repositories/ (chỉ lỗi injection/ACL cụ thể), backend/app.py, backend/routes/auth.py, backend/routes/classroom.py, backend/routes/ai.py, public/js/ (chỉ lỗi XSS/permission cụ thể), tests/python/test_security.py, tests/e2e/release-smoke.md, docs/workflow/CONTENT_REVIEW.md, README.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Rà session/CSRF/ACL, static exposure, unsafe DOM, headers/CSP, body limits, no-store, MongoDB operator injection/ObjectId validation, rate-limit login/register/join/AI giữa nhiều instances qua cơ chế được duyệt (không khóa vĩnh viễn, không tự thêm service; local RAM chưa đủ production). Test focus; không đổi business contract.
2. Chạy full regression và browser E2E guest/student/teacher, retry, 3D fallback; ghi known issues. Nếu lỗi cần thay nhiều module, tạo đề xuất fix task nhỏ, BLOCKED thay vì rewrite.
3. Tạo checklist CONTENT_REVIEW cho giáo viên, ghi PENDING khi chưa review; fake data only. Kiểm tra secrets, asset provenance và dependencies. Nếu multi-instance rate-limit chưa kiểm chứng, ghi blocker production trong checklist; không âm thầm bỏ gate.

## 5. Acceptance criteria

- [ ] Tests chạy thật, cross-user/cross-teacher/CSRF/XSS/static/CSV/rate-limit đạt; UI vẫn chạy với CSP.
- [ ] Có checklist content và blocker production rõ; không tự nhận đã được giáo viên duyệt.

## 6. Kiểm thử phải chạy

- python -m pytest
- npm test
- npm run build:vendor
- Browser smoke/E2E, kiểm tra headers và source exposure.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
