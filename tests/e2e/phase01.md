# Phase 01 — browser smoke

Ngày 2026-11-29; Flask local http://127.0.0.1:5000; Chrome headless qua Playwright 1.60.0 có sẵn trong môi trường. Đây là evidence local, không phải Vercel dev/cloud.

Chạy `node tests/e2e/phase01.mjs` khi đã có Playwright/Chrome trong môi trường kiểm thử. Có thể trỏ `BIOLAB_PLAYWRIGHT_MODULE` tới index.mjs của Playwright hoặc playwright-core có sẵn; `BIOLAB_BROWSER_PATH` tùy chọn, `BIOLAB_BASE_URL` mặc định localhost:5000. Không thêm dependency runtime của app.

- [x] Desktop 1440×1050: trang chủ và thư viện có 3 cards lấy từ API.
- [x] Tìm “te bao” trả 1; kết hợp khối 7 trả empty state; xóa bộ lọc trả 3; khối 7 trả 2.
- [x] Mở lần lượt onion-epidermis, photosynthesis-light, seed-germination rồi quay lại thư viện.
- [x] Mỗi lab có dụng cụ, hướng dẫn, mục tiêu, tiến độ 0 và trạng thái đang phát triển; nút tạo lượt bị khóa, chưa có kết quả.
- [x] Mobile 390×844 và 320×844: home/library/lab không tràn ngang; đã xem ảnh lab 390px và desktop home.
- [x] Điều hướng bằng Enter, focus đến h1, Tab đến tìm kiếm, outline hiển thị; skip link vào nội dung không đổi hash route.
- [x] Unknown route và unknown experiment ID hiển thị lỗi thân thiện.
- [x] Chặn request để xác minh network error, nút thử lại tải được 3 records.
- [x] Loading được hiển thị; request lab chậm không ghi đè thư viện sau khi chuyển trang.
- [x] Không có page exception hoặc console error ngoài resource error dự kiến trong tình huống cố ý 404/chặn mạng.
- [x] npm.cmd test: 7 PASS; .venv/Scripts/python.exe -m pytest -q: 38 PASS tại checkpoint P01-03.

Ảnh tự tạo trong `test-results/` (gitignored): home-desktop.png, library-desktop.png, library-390.png, library-320.png, lab-390.png, lab-320.png. Script browser trả exit 0. Chưa kiểm tra trình đọc màn hình hoặc thiết bị vật lý.
