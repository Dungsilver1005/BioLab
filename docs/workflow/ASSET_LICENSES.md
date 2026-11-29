# Tài nguyên dùng trong Phase 2 local

- SVG dụng cụ/kính hiển vi, Canvas biểu bì hành, SVG bình nước/cây/đèn và hai khay hạt được vẽ trực tiếp trong `public/js/views/` cho BioLab trong phiên này; không lấy ảnh, texture, font hay tài nguyên bên ngoài. Không thêm license của bên thứ ba cho hình tự tạo.
- Chart.js 4.6.2: MIT, nguồn package `chart.js` từ npm; nguyên văn license được build copy vào `public/vendor/chart.LICENSE.md`.
- @kurkle/color 0.6.6: MIT, dependency của Chart.js theo lockfile; license được copy vào `public/vendor/color.LICENSE`. Esbuild giữ legal comments trong `public/vendor/chart.js.LEGAL.txt`.
- esbuild 0.28.2: MIT, công cụ build dev; không ship runtime Node vào ứng dụng. Lockfile pin dependency/platform package.
- Không dùng CDN, hình thực nghiệm, dữ liệu nhận dạng học sinh hoặc tài nguyên từ SmartBio360. Các sơ đồ/số liệu chỉ minh họa, chưa có giáo viên thẩm định nội dung.
