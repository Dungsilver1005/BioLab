# P03-06 — kiểm chứng tài khoản local

Ngày 2026-11-29, Chrome headless/Playwright core 1.60.0 trên Flask local port5020, database `biolab_test_p03_20261129`, D23. Không deploy/production writes.

- `node tests/e2e/auth.mjs`: PASS, exit0; chạy lại sau chỉnh CSS mobile cũng PASS.
- Student register, sai login, login đúng, reload giữ phiên, logout xóa nav; teacher được tạo qua Flask CLI rồi login/reload/redirect role/logout PASS.
- Tên hiển thị chứa HTML được render bằng textContent, không tạo element/script; 1440/390/320 không overflow; không page exceptions.
- Đã xem ảnh mobile student, chỉnh logout nowrap/flex; screenshot test-results/auth-{student,teacher}-mobile.png ignored, không tài nguyên sản phẩm.
- npm test29 PASS; offline Python136 PASS+25 integration SKIP; riêng auth/app Atlas38 PASS. Full Atlas161 PASS ở checkpoint P03-05 trước thay auth UI/guest bootstrap.
- Secret/token chỉ memory/cookie server signed, không localStorage. Public registration không role teacher. Teacher fixture là dữ liệu giả trong DB test, không tài khoản demo production.
- Khi chưa cấu hình tài khoản, GET session cho guest bootstrap với header auth disabled, không tạo signed/writable session; UI vô hiệu form auth, guest vẫn local. Persistence enabled bắt buộc SECRET_KEY ổn định.

Chạy lại: tạo teacher qua CLI trong môi trường test và server Flask riêng; `.cache/p03-browser-server.json` chứa tên giả teacher/port/pid, không URI/password thật. Đặt BIOLAB_PLAYWRIGHT_MODULE/BIOLAB_BASE_URL theo README. Browser script dùng mật khẩu fixture chỉ cho tài khoản test.
