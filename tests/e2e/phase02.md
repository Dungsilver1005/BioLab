# Phase 2 — nghiệm thu ba lab local

Ngày 2026-11-29. Flask development local; Chrome headless qua Playwright core 1.60.0 có sẵn. Không deploy hoặc dùng DB/LLM. Phạm vi guest-only, tiến độ và điểm minh họa không lưu server.

## Cách chạy lại

1. `npm ci` rồi `npm run build:vendor`; chạy Flask ở terminal riêng theo README.
2. Đặt `BIOLAB_PLAYWRIGHT_MODULE` tới `index.mjs` của Playwright/core trong môi trường kiểm thử. `BIOLAB_BASE_URL` mặc định `http://127.0.0.1:5000`; `BIOLAB_BROWSER_PATH` tùy chọn.
3. `node tests/e2e/run-phase02.mjs` chạy tuần tự shell regression, onion, photosynthesis và phase02. Có thể chạy từng script riêng.

## Kết quả đã xác minh

| Kiểm tra | Kết quả |
|---|---|
| Cài sạch `npm.cmd ci --ignore-scripts --offline --no-audit --no-fund --cache .cache/npm` | PASS sau khi tải cache online; 6 package, pin lockfile |
| `npm.cmd run build:vendor` | PASS; bundle Chart.js local + license, không CDN/bundle app |
| `npm.cmd test` | 26 PASS, gồm 12 fixture cases / 167 action expectations của cả ba thí nghiệm |
| `.venv/Scripts/python.exe -m pytest -q -p no:cacheprovider` | 72 PASS, gồm public modules/vendor, private/traversal paths, catalog và platform unit tests |
| Import độc lập ba reducer bằng Node | PASS, không phụ thuộc DOM/registry và không import vòng |
| `node tests/e2e/phase02.mjs` | PASS, exit 0 trên server local 5013 |
| `node tests/e2e/run-phase02.mjs` | PASS, exit 0; lần cuối trên server mới 5014 sau khi tách helper validation, đầy đủ bốn browser scripts |

- Biểu bì hành: kéo thả thật và chọn nguồn/đích; sai pair/focus/zoom có phản hồi; đủ 5 bước chuẩn bị rồi focus/observe; hoàn thành ở 4×/40×; reset, keyboard và mở lại không duplicate listener. Chi tiết [onion.md](onion.md).
- Quang hợp: thay level không ghi trial/point; 0/50/100 ở CO₂=100 có index 0/70/100; CO₂=25 giới hạn index 40; series theo CO₂; bọt khí theo last trial; cap 10 và nhắc tạo lượt mới. Chart.destroy khi rời route, reset chart rỗng. Chi tiết [photosynthesis.md](photosynthesis.md).
- Nảy mầm: sai đối chứng, giống đối chứng hoặc nhiều biến có phản hồi; chưa start/finish sớm có phản hồi; sau start khóa cấu hình; ngày 0–5 khớp bảng fixture; control9/cold2, thiếu nước hoặc oxy0; SVG đúng 10 hạt mỗi khay.
- Phase gate: từ trang chủ mở từng lab, chạm sai/đúng, hoàn thành và reset cả ba. Keyboard hoàn thành hành và nảy mầm; native select/button quang hợp hoạt động. Mobile touch dùng browser context hasTouch, không phải kiểm thử thiết bị vật lý.
- Shell regression: home/library/search/filter, keyboard/skip-link/focus, loading/error/retry, unknown routes/IDs và race khi đổi trang đều PASS; cập nhật assertion trạng thái lab từ shell Phase 1 sang simulator Phase 2, giữ kiểm tra không có kết quả giả.
- Viewport 1440/390/320 không tràn ngang; reduced motion; không page exception/console error bất ngờ. Riêng favicon.ico 404 được bỏ qua; lỗi module/assets vẫn làm smoke fail.
- Đã xem ảnh tự tạo của cả ba lab tại desktop và viewport nhỏ trong `test-results/` (ignored). Sơ đồ Canvas/SVG tự vẽ; bảng HTML là dữ liệu thay thế accessible cho chart.

## Giới hạn

- D21: user cho Phase 2 local, hoãn gate Vercel; P01-04 vẫn BLOCKED ở build/dev/routing Vercel. Kiểm thử Flask không thay gate này. Atlas ping thật/reuse đã đạt ở phiên trước, không chạy lại hoặc ghi DB trong Phase 2.
- Không đăng nhập, persistence, điểm authoritative hoặc lớp học; các chức năng đó thuộc phase sau. Không tự triển khai Phase 3/deploy/commit/push.
- Nội dung chưa được giáo viên thẩm định, chỉ demo nội bộ; chưa kiểm thử thiết bị chạm vật lý, screen reader hoặc Edge. Tài nguyên/license ở [ASSET_LICENSES](../../docs/workflow/ASSET_LICENSES.md).
