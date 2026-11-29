# P02-03 — browser smoke biểu bì hành

2026-11-29, Flask local, Chrome headless + Playwright core 1.60.0 có sẵn; không cài dependency app.

Lệnh: `node tests/e2e/onion.mjs` với `BIOLAB_PLAYWRIGHT_MODULE` trỏ tới `playwright-core/index.mjs` trong runtime. Exit 0.

- PASS: kéo thả thật cả 5 pair, wrong pair không tiến bước; focus/objective theo thứ tự và lỗi chỉnh thô ở 40×.
- PASS: complete ở 40×, tổng 400×; điểm minh họa 80 sau 4 rejection, không lưu điểm.
- PASS: reset + full path bàn phím Enter tại 390 và 320 px, hoàn thành ở 4× với điểm 100; không tràn ngang.
- PASS: rời lab, mở lại, một thao tác chỉ tăng một bước; không page exception/console error (bỏ riêng favicon.ico 404).
- PASS: reduced motion; ResizeObserver disconnect, listener abort khi destroy. Không timer/animation loop.
- Ảnh tự tạo: test-results/onion-desktop.png, onion-390.png, onion-320.png; đã xem desktop + 390.
- `npm.cmd test`: 15 PASS sau view integration. Không thay thế gate Vercel.
