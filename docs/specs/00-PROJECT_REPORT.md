# Báo cáo đề xuất dự án BioLab

**Tên đề tài:** Xây dựng phần mềm mô phỏng phòng thí nghiệm Sinh học dành cho học sinh trung học cơ sở.

**Tên sản phẩm:** BioLab. **Đối tượng:** học sinh lớp 6–9 và giáo viên Khoa học tự nhiên. **Hình thức:** ứng dụng web. **Tình trạng:** đề xuất thiết kế, chưa xây dựng.

## 1. Bài toán thực tế

Các nội dung Sinh học ở cấp THCS yêu cầu học sinh quan sát mẫu vật, thực hành thao tác và phân tích hiện tượng. Tại một số trường, điều kiện trang thiết bị, thời lượng lên lớp hoặc khả năng tiếp cận mẫu vật có thể hạn chế số lần thực hành. Một số quá trình như nảy mầm cần nhiều ngày; cấu trúc tế bào khó quan sát bằng mắt thường. Học sinh ít có cơ hội luyện lại quy trình tại nhà, trong khi giáo viên có thể gặp khó khăn khi theo dõi sai sót của từng em trong một tiết học đông học sinh.

BioLab giải quyết bài toán bằng môi trường mô phỏng tương tác. Học sinh được sử dụng dụng cụ ảo, thay đổi điều kiện, nhận kết quả minh họa, ghi nhận quan sát và rút ra kết luận. Hệ thống ghi lại thao tác, cho phép học sinh thực hành lại và giáo viên theo dõi tiến độ. Phần mềm đóng vai trò bổ trợ: kết quả định tính hoặc dữ liệu giả lập không thay thế quan sát, đo đạc và kỹ năng an toàn trong phòng thí nghiệm thật.

## 2. Mục tiêu

- Xây dựng thư viện thí nghiệm tương tác trên trình duyệt, phù hợp với nội dung Sinh học ở THCS.
- Xây dựng Simulation Engine tái sử dụng với máy trạng thái hữu hạn (FSM) và mô phỏng dựa trên luật.
- Cung cấp hướng dẫn, phản hồi thao tác, dữ liệu quan sát và báo cáo thực hành.
- Hỗ trợ quản lý lớp, giao bài, chấm điểm quy trình và đánh giá kiến thức.
- Mở rộng mô hình 3D và trợ lý học tập, không phụ thuộc bắt buộc vào AI tạo sinh.

## 3. Chức năng chính

| Nhóm | Chức năng |
|---|---|
| Thư viện thí nghiệm | Danh sách, tìm kiếm/lọc theo khối, mục tiêu, dụng cụ, hướng dẫn |
| Phòng thí nghiệm ảo | Kéo thả hoặc chọn dụng cụ và đích, thay đổi thông số, quan sát, nhận phản hồi, làm lại |
| Mô hình sinh học 3D | Xoay, thu phóng, chọn cấu trúc tế bào, nhãn chú thích; có phương án 2D |
| Trợ lý | Gợi ý theo bước, giải thích hiện tượng; rule-based mặc định, LLM API tùy chọn |
| Báo cáo | Ghi quan sát và kết luận, gắn kết quả mô phỏng với lần thực hành |
| Đánh giá | Chấm quy trình từ action logs, trắc nghiệm theo thí nghiệm |
| Giáo viên | Lớp học, giao bài, theo dõi từng lần làm, phản hồi thao tác, xuất CSV |
| Tài khoản | Đăng ký học sinh, đăng nhập/đăng xuất, phân quyền học sinh và giáo viên |

## 4. Các thí nghiệm

| ID | Thí nghiệm | Khối dự kiến | Mức triển khai |
|---|---|---|---|
| onion-epidermis | Quan sát tế bào biểu bì hành | 6 | MVP |
| photosynthesis-light | Ảnh hưởng của ánh sáng đến quang hợp | 7 | MVP |
| seed-germination | Ảnh hưởng điều kiện đến sự nảy mầm của hạt | 7 | MVP |
| mendel-monohybrid | Lai một cặp tính trạng Mendel | 9 | Tùy chọn sau MVP |
| — | Thoát hơi nước ở lá, hô hấp, phân bào, hệ tuần hoàn | 7–9 | Backlog, chưa giao coding |

Khối lớp là gợi ý thiết kế, cần giáo viên đối chiếu chương trình/sách đang sử dụng trước khi phát hành. Ba đặc tả MVP trong `experiments/` quy định mô hình minh họa, không phải công thức sinh học đã hiệu chỉnh.

### 4.1. Quan sát tế bào biểu bì hành

Học sinh chọn nhíp lấy mẫu, đặt lên lam kính, nhỏ nước, đặt lamen, đưa tiêu bản lên kính hiển vi, điều chỉnh vật kính và lấy nét. Giao diện thị trường kính hiển vi thể hiện hình dạng, thành tế bào và bố trí tế bào. Nhân có thể khó quan sát nếu không nhuộm hoặc điều kiện quan sát không phù hợp. Hệ thống phản hồi khi học sinh sai trình tự hoặc chưa lấy nét.

### 4.2. Ảnh hưởng của ánh sáng đến quang hợp

Học sinh thay đổi cường độ ánh sáng và mức CO₂ tương đối trong mô hình cây thủy sinh, chạy các lần thử, quan sát bọt khí tượng trưng và biểu đồ chỉ số tương đối. Để khảo sát riêng ánh sáng, giữ CO₂ ở cùng một mức và so sánh các cường độ. Mô hình minh họa xu hướng/yếu tố giới hạn, không đưa ra tốc độ quang hợp thực nghiệm.

### 4.3. Nảy mầm của hạt

Học sinh thiết lập một khay đối chứng và một khay thay đổi một yếu tố (nước, nhiệt độ hoặc oxy), mô phỏng thời gian theo ngày, ghi nhận số hạt nảy mầm giả lập. Từ kết quả, học sinh tập kỹ năng thiết kế đối chứng và kết luận có điều kiện.

## 5. Công nghệ

| Công nghệ | Mục đích |
|---|---|
| HTML Drag and Drop | Thao tác kéo thả dụng cụ |
| SVG | Dụng cụ, tế bào, cơ quan, trạng thái trực quan |
| CSS Animation | Hiệu ứng chuyển động đơn giản |
| Canvas API | Mô phỏng động 2D và thị trường kính hiển vi |
| Three.js | Hiển thị mô hình 3D tương tác |
| Blender | Tạo/chỉnh sửa tài nguyên 3D, xuất GLB/glTF khi cần |
| Chart.js | Biểu đồ kết quả mô phỏng |

| Thành phần | Công nghệ |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python Flask |
| Database / Driver | MongoDB Atlas / PyMongo |
| 2D Simulation | SVG, Canvas, CSS Animation |
| 3D Simulation | Three.js, Blender |
| AI Assistant | Rule-based mặc định; LLM API nếu được duyệt |
| Version Control / IDE | Git, GitHub / VS Code |
| Deployment / Configuration | Vercel / Environment Variables |

Frontend và Flask cùng origin trên Vercel; chỉ backend truy cập Atlas. ObjectId nội bộ, experiment slug ổn định, transaction action/log; không dùng local filesystem cho dữ liệu lâu dài. Node.js/npm chỉ dùng quản lý thư viện frontend, test và build vendor; không là backend thay thế Flask. Thiết kế theo module, chi tiết trong `02-ARCHITECTURE.md`.

## 6. Thiết kế dữ liệu và điểm mới

MongoDB gồm 10 collections: users, classrooms, enrollments, experiments (nhúng steps), attempts, action_logs, lab_reports, questions, quiz_results, assignments. `action_logs` ghi thứ tự hành động, đúng/sai, mã phản hồi và trạng thái kết quả; giáo viên có thể nhận diện khó khăn về quy trình chứ không chỉ xem điểm cuối. Phân quyền theo lớp và bài được giao; không công khai dữ liệu học sinh.

## 7. Lộ trình dự kiến

| Phase | Thời gian | Kết quả |
|---|---|---|
| 01 | Tuần 1 | Repo, giao diện, thư viện; kiểm chứng Vercel/Atlas dev |
| 02 | Tuần 2–3 | Engine và ba thí nghiệm 2D |
| 03 | Tuần 4 | Atlas/PyMongo, validators/index/seed/repositories, tài khoản, API thực hành |
| 04 | Tuần 5 | Lớp, giao bài, báo cáo, quiz, dashboard |
| 05 | Tuần 6–7 | Mô hình 3D, trợ lý; LLM tùy chọn |
| 06 | Tuần 8 | Kiểm thử, rà soát nội dung, chuẩn bị Vercel/Atlas, bàn giao |

Lịch là dự kiến; việc nghiệm thu theo task, không ép tiến độ nếu test hoặc thẩm định chưa xong. Phạm vi MVP kết thúc Phase 04; phiên bản mục tiêu bổ sung Phase 05–06. Mendel là mở rộng sau đó.

## 8. Giá trị và giới hạn

BioLab nhấn mạnh tương tác thực hành, kiểm tra quy trình, điều khiển biến thí nghiệm và khả năng mở rộng. Đánh giá chất lượng cần kiểm thử kỹ thuật, rà soát nội dung bởi giáo viên và khảo sát thực tế nếu được phép. Không tuyên bố hiệu quả giáo dục hay độ chính xác thực nghiệm khi chưa có dữ liệu đánh giá. SmartBio360 chỉ là tham khảo ý tưởng/kiến trúc, không phải mã nguồn được sao chép.
