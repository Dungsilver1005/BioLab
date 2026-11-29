# Yêu cầu sản phẩm (PRD)

## A. Vai trò và phạm vi

- Khách: xem trang chủ, thư viện và thử mô phỏng 2D local. Không lưu điểm lâu dài, không gửi log đến server. Đăng nhập không tự động nhập lịch sử guest.
- Học sinh: đăng ký, đăng nhập, tham gia lớp bằng mã; thực hành độc lập hoặc bài được giao; xem lần làm của mình, làm lại, báo cáo, quiz và gợi ý.
- Giáo viên: tài khoản do quản trị viên kỹ thuật cấp qua CLI; tạo lớp, giao bài, xem attempt/report/quiz thuộc bài của lớp mình, xuất CSV. Không có quyền xem thực hành độc lập hay lớp người khác.
- Quản trị kỹ thuật: quản lý env, MongoDB Atlas/schema/index/seed, tài khoản giáo viên; không có trang admin riêng trong phạm vi.

## B. Product backlog và tiêu chí

| ID | Ưu tiên | Yêu cầu | Nghiệm thu cấp sản phẩm |
|---|---|---|---|
| FR-01 | Must | Trang chủ/thư viện | Có 3 thí nghiệm MVP, lọc khối và mở phòng phù hợp; trạng thái chưa có phải ghi rõ |
| FR-02 | Must | Lab shell | Bàn dụng cụ, vùng mô phỏng, hướng dẫn, tiến độ, feedback, reset/attempt mới; dùng bàn phím/chạm được |
| FR-03 | Must | Biểu bì hành | Thao tác theo trình tự, vật kính/lấy nét, ảnh quan sát, phản hồi sai bước |
| FR-04 | Must | Quang hợp | Chọn mức ánh sáng/CO₂, chạy lần thử, biểu đồ, so sánh cùng CO₂ |
| FR-05 | Must | Nảy mầm | Đối chứng và test một yếu tố, ngày 0–5, bảng số hạt |
| FR-06 | Must | Xác thực | Student register/login/logout; teacher CLI; CSRF và role/access checks |
| FR-07 | Must | Lưu thực hành | Server replay reducer, action logs, điểm từ server; mở lại attempt active |
| FR-08 | Must | Lớp/giao bài | Teacher tạo lớp và assignment; student join và làm bài; cách ly dữ liệu giữa lớp |
| FR-09 | Must | Báo cáo | Chỉ attempt hoàn thành; lưu quan sát/kết luận; teacher đọc đúng lớp |
| FR-10 | Must | Quiz | Lấy câu hỏi không kèm đáp án; chấm trên server; xem điểm |
| FR-11 | Must | Dashboard | Giáo viên xem tiến độ, điểm, log lỗi, báo cáo, quiz và CSV; dữ liệu đúng lớp |
| FR-12 | Should | 3D | Một mô hình tế bào thực vật khái quát, xoay/zoom/nhãn và fallback SVG |
| FR-13 | Should | Trợ lý rule-based | Gợi ý theo bước/hiện tượng, không chấm điểm và không gửi dữ liệu ra ngoài |
| FR-14 | Could | LLM API | Tắt mặc định, chỉ gửi ngữ cảnh phi cá nhân, lỗi quay về rule-based |
| FR-15 | Could | Mendel | Punnett square và tỉ lệ kỳ vọng, sau MVP |

Ngoài phạm vi: nhận diện sinh vật, bảng xếp hạng công khai, chat xã hội, Unity/VR, video call, mobile native, thanh toán, LMS đầy đủ, tự tạo thí nghiệm cho giáo viên, AI tự chấm kết luận mở, dữ liệu thực nghiệm thật.

## C. Luồng chính

1. Guest → thư viện → chọn experiment → hướng dẫn → thực hành local → kết quả minh họa.
2. Student → login → thư viện hoặc assignment → tạo/resume attempt → mỗi action gửi server → phản hồi/tiến độ → hoàn thành → báo cáo/quiz → lịch sử.
3. Teacher → login → tạo lớp/mã → giao bài → xem danh sách học sinh và attempt gần nhất → chi tiết log/report/quiz → CSV.
4. Sai thao tác domain → feedback dễ hiểu, không thay đổi trạng thái thí nghiệm; có log nếu đã đăng nhập. Lỗi mạng → giữ state server gần nhất, cho retry cùng sequence, không tự tăng điểm.

## D. Phi chức năng

- UI tiếng Việt; ưu tiên desktop trường học, bố cục responsive, thao tác chạm/bàn phím; không phụ thuộc duy nhất màu, âm thanh hoặc kéo thả. Tôn trọng reduced motion.
- Không yêu cầu GPU riêng; 2D chạy không cần WebGL hoặc AI. Khi 3D lỗi, có SVG và chú giải.
- Bảo mật: tối thiểu dữ liệu (username + tên hiển thị giả danh), hash mật khẩu, session/CSRF, kiểm tra quyền server, không lưu secret trong source, không dùng dữ liệu học sinh thật khi chưa duyệt.
- Minh bạch: luôn ghi rõ mô phỏng định tính/dữ liệu minh họa. Không lấy kết quả giả lập làm chứng cứ thực nghiệm.
- Dễ bảo trì: module theo thí nghiệm, contract v1 ổn định; shared fixture kiểm tra JS/Python; test từng task.
- Kiến trúc: HTML/CSS/JavaScript, Flask serverless trên Vercel, MongoDB Atlas/PyMongo; frontend không kết nối DB. Dữ liệu lâu dài ở Atlas, không filesystem local. Preview/test cách ly production, environment variables server-side. Xem 02-ARCHITECTURE E và 08-QUALITY_DEPLOYMENT E.
