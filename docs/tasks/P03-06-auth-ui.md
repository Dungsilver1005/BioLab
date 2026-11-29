# P03-06 — Giao diện tài khoản và API client CSRF

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P03-05. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/05-API_CORE.md` — A, C
- `docs/specs/01-PRODUCT_REQUIREMENTS.md` — A, FR-06
- `docs/specs/02-ARCHITECTURE.md` — A, C

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`public/js/{api,auth,router,app,student,teacher}.js, public/css/styles.css, tests/js/ liên quan, tests/e2e/auth.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. API helper fetch session, token memory, same-origin, JSON error/401/403. Đăng ký/login/logout forms, error validation, role-based nav, redirect đúng role.
2. Trang student/teacher placeholder có status chưa phát triển, route guard UI không thay server auth. Entity IDs giữ opaque string, không parseInt. Không localStorage credential; render display_name bằng textContent.
3. Test helper với fake fetch; manual student register và teacher CLI account.

## 5. Acceptance criteria

- [ ] Reload session đúng, logout xóa state UI, login sai rõ, teacher không đăng ký công khai.
- [ ] CSRF token rotate cập nhật sau auth, lỗi network không hiển thị secret.

## 6. Kiểm thử phải chạy

- npm test
- python -m pytest
- Browser smoke student/teacher login/logout và reload.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
