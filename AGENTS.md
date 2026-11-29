# AGENTS.md — BioLab

## Quy tắc bắt buộc
- Thực hiện **task ID hoặc phase** người dùng chỉ định. Khi được giao một phase, làm lần lượt các task bắt buộc trong phase theo dependency; kiểm tra mã/test và hoàn tất AC của task trước khi chuyển task phụ thuộc, không hỏi lại giữa các task đã được giao. Không tự sang phase khác hoặc làm task OPTIONAL. Nếu chưa có task ID/phase, đọc STATUS rồi đề xuất task/phase đủ điều kiện.
- Trong phạm vi phase đã được giao, quy tắc dừng sau từng task trong file task được hiểu là checkpoint: cập nhật STATUS/HANDOFF rồi tiếp tục task đủ dependency trong cùng phase. Nếu bị chặn, ghi rõ blocker, tiếp tục phần độc lập đủ điều kiện; không bỏ qua integration gate hay đánh dấu DONE khi thiếu kiểm thử.
- Đọc `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file task hiện tại; kiểm tra dependencies DONE có mã/test tương ứng. Đọc đúng các mục đặc tả được chỉ định; không nạp tất cả `docs/` hay lịch sử chat.
- Thứ tự ưu tiên: yêu cầu mới rõ ràng của người dùng > hợp đồng đã duyệt trong specs/DECISIONS > task. Nếu mâu thuẫn hợp đồng, báo BLOCKED và đề xuất thay đổi; không tự sửa contract đã chốt để làm test qua.
- Bảo toàn thay đổi sẵn có; kiểm tra `git status --short` và diff liên quan. Không reset, checkout đè, xóa file ngoài phạm vi, commit/push, deploy thật, cài dịch vụ trả phí hay gọi LLM thật nếu chưa được yêu cầu.
- Giữ HTML/CSS/JavaScript thuần, Flask, MongoDB Atlas qua PyMongo, Vercel; dùng Environment Variables. Không React/Next.js, Node backend hoặc FastAPI. Không tự thêm framework, ORM, Docker, microservices, React/Unity hoặc đổi stack. Chỉ thêm dependency đã nêu trong task, pin và ghi lockfile nếu phù hợp.
- Vercel: root `app.py` export Flask app từ `backend/app.py` factory; static chỉ `public/` qua CDN. Routes → services → repositories, DB chỉ backend. Không local filesystem persistence; MongoClient tái sử dụng theo instance, không close mỗi request. Action snapshot/log phải cùng transaction + CAS/unique sequence, không ghi rời.
- DB dùng ObjectId nội bộ, API ID string; experiment slug giữ ổn định, Date UTC. Test/seed/index cách ly production và deny production mặc định; không seed trong cold start/build. Không tự mở Atlas network rộng hoặc bật dịch vụ trả phí.
- UI tiếng Việt, code/ID/API tiếng Anh; UTF-8, đường dẫn tương đối, Windows/Linux. Không hardcode thông tin xác thực hay lưu secret/DB thật vào Git.
- Simulation reducer thuần, deterministic, tách khỏi DOM và HTTP. Frontend mô phỏng; backend quyết định điểm và quyền truy cập. Không tin điểm/state do client tự gửi.
- Không mô tả dữ liệu mô phỏng là số liệu thực nghiệm. Không đưa dữ liệu nhận dạng trẻ em vào AI, log hoặc demo. Tài nguyên phải tự tạo hoặc có giấy phép phù hợp.

## Cách làm để giữ context nhỏ
1. Đọc task hiện tại + các mục được chỉ định, kiểm tra repo, tìm symbol bằng `rg`/công cụ tương đương. Khi làm theo phase, đọc từng task tại checkpoint tương ứng, không nạp toàn bộ specs. Ưu tiên vài file trực tiếp; đọc thêm khi thật cần, không dump cả thư mục, vendor, lockfile, DB, tài nguyên nhị phân hoặc log dài.
2. Nêu kế hoạch tối đa 3–5 bước; triển khai theo lát cắt nhỏ. Nếu task cần sửa giao diện/contract của nhiều module ngoài phạm vi, dừng và đề xuất chia task; không tự mở rộng.
3. Chạy test mục tiêu rồi regression phù hợp. Không xóa/bỏ test để đạt PASS; nếu môi trường thiếu công cụ, ghi rõ lệnh chưa chạy và lý do.
4. Tự rà diff, kiểm tra acceptance criteria. Cập nhật dòng task hiện tại và các task phụ thuộc trực tiếp đủ điều kiện trong STATUS và thay nội dung HANDOFF (tối đa khoảng 40 dòng); không chép lại specs vào đó.
5. Trả lời ngắn khi kết thúc phạm vi được giao: task ID/phase, trạng thái từng task trong phase, thay đổi, lệnh + kết quả test thực tế, blocker, bước kế tiếp. Dừng sau task đơn lẻ hoặc phase được giao; không nhận hoàn thành nếu kiểm thử bắt buộc chưa xác minh.

## Quy ước trạng thái
`TODO` = chưa đến lượt; `READY` = đủ phụ thuộc; `IN_PROGRESS` = đang làm; `DONE` = đã đáp ứng AC + chạy test bắt buộc; `BLOCKED` = thiếu điều kiện/test hoặc mâu thuẫn; `OPTIONAL` = chưa được duyệt. Chỉ chuyển task sau sang READY khi mọi phụ thuộc DONE và task không phải tùy chọn. Người dùng xác nhận/commit riêng.

Nếu context bị thu gọn hoặc phải dừng giữa chừng, ghi rõ file đã đổi, việc còn lại, test chưa chạy, bước tiếp theo và trạng thái IN_PROGRESS/BLOCKED. Không giả định test xanh.
