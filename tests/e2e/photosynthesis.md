# P02-05 — browser smoke quang hợp

2026-11-29, Flask local cổng 5012, Chrome headless/Playwright core 1.60.0, reduced motion. `BIOLAB_BASE_URL` chọn server; `BIOLAB_PLAYWRIGHT_MODULE` trỏ tới core runtime.

- `node tests/e2e/photosynthesis.mjs`: exit 0.
- PASS: biểu đồ rỗng trước trial; thay mức không tạo điểm; trial 0/50/100 ở CO₂=100 có index 0/70/100; finish thiếu trial báo đúng, đủ trial hoàn thành.
- PASS: CO₂=25 và light=100 có index 40; hai CO₂ tạo hai series. Bảng và scatter có cùng số trial.
- PASS: đổi mức chưa run giữ bọt khí của last trial; duplicate được phép, đủ 10 rồi lần 11 reject; cảnh báo tạo lượt mới khi thiếu điều kiện.
- PASS: reset; keyboard native select/button; resize 1440/390/320 không tràn ngang; Chart.instances rỗng sau rời route; mở lại chart mới không dữ liệu cũ.
- PASS: không page exception/console error ngoài favicon.ico 404; asset vendor local, không CDN.
- Đã sửa min-width grid/canvas để ngăn tràn ngang khi resize; đã xem ảnh desktop + 320 ở test-results/photosynthesis-*.png.
- `npm.cmd ci --ignore-scripts --offline --no-audit --no-fund --cache .cache/npm`: PASS sau lần tải sạch online thành công; build:vendor PASS; npm test 20 PASS.
- Chart.js 4.6.2 + esbuild 0.28.2 pin lockfile. Build giữ license Chart.js/@kurkle/color; không bundle app.
