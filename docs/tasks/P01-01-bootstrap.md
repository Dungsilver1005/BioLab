# P01-01 — Khởi tạo repo và Flask tối thiểu

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** Không có (task đầu tiên). Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/02-ARCHITECTURE.md` — A, B, D, E
- `docs/specs/05-API_CORE.md` — A, B — chỉ health

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`app.py, backend/app.py, backend/config.py, backend/__init__.py, public/index.html, public/css/styles.css, public/js/app.js, requirements*.txt, package.json, .gitignore, .env.example, tests/python/, tests/js/, README.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Kiểm tra phiên bản Git/Python/Node/npm, dùng venv nếu có; khởi tạo backend factory create_app(config=None), root app.py export app. Local adapter chỉ phục vụ / và file allowlist trong public/, cùng URL /css, /js, /assets như Vercel CDN; production không dựa Flask static_folder, không prefix /static hoặc /public. Trang placeholder BioLab tiếng Việt.
2. Tạo GET /api/health, JSON error tối thiểu cho API, .gitignore (.venv, .env, .env.*, giữ .env.example, node_modules, public/vendor, .vercel, cache, dumps), .env.example chỉ placeholder MONGODB_URI=, MONGODB_DB_NAME=biolab_dev, SECRET_KEY=, LLM_API_KEY=; chưa connect DB, không cài driver đến P01-04.
3. Khởi tạo Node ES modules/npm test và pytest, tạo test smoke có ý nghĩa. Pin Flask/test dependencies đã xác minh; chưa cần npm libs hay DB. Ghi lệnh PowerShell/Linux trong README.

## 5. Acceptance criteria

- [ ] Chạy local và GET /, /api/health thành công; source, .env, data và đường dẫn traversal không bị serve.
- [ ] Có test Python + JS chạy được; không tạo repo remote hoặc commit tự động.

## 6. Kiểm thử phải chạy

- python -m pytest
- npm test
- Smoke GET / và /api/health; kiểm tra static traversal/private source và đường dẫn CSS/JS theo public mapping.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
