# Tài nguyên dùng trong Phase 2 local

Phase4: SVG nguyên sinh vật/tế bào/lát cắt mạch gỗ/ống nghiệm/bình phổi/NST/DNA, icon dụng cụ và10 hình card được tự vẽ trực tiếp trong public/js/views và catalog.js. Không lấy hình/trang sách từ nguồn giáo dục; chỉ tham khảo kiến thức, link ở PHASE04_AUDIT và metadata công khai. Không thêm font/texture/ảnh bên thứ ba hoặc dependency. Sơ đồ và dữ liệu chỉ minh họa.

- SVG dụng cụ/kính hiển vi, Canvas biểu bì hành, SVG bình nước/cây/đèn và hai khay hạt được vẽ trực tiếp trong `public/js/views/` cho BioLab trong phiên này; không lấy ảnh, texture, font hay tài nguyên bên ngoài. Không thêm license của bên thứ ba cho hình tự tạo.
- Chart.js 4.6.2: MIT, nguồn package `chart.js` từ npm; nguyên văn license được build copy vào `public/vendor/chart.LICENSE.md`.
- @kurkle/color 0.6.6: MIT, dependency của Chart.js theo lockfile; license được copy vào `public/vendor/color.LICENSE`. Esbuild giữ legal comments trong `public/vendor/chart.js.LEGAL.txt`.
- esbuild 0.28.2: MIT, công cụ build dev; không ship runtime Node vào ứng dụng. Lockfile pin dependency/platform package.
- Không dùng CDN, hình thực nghiệm, dữ liệu nhận dạng học sinh hoặc tài nguyên từ SmartBio360. Các sơ đồ/số liệu chỉ minh họa, chưa có giáo viên thẩm định nội dung.
