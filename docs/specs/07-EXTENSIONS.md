# Mở rộng 3D và trợ lý

## A. 3D (P05-01)

Mục tiêu: một viewer tế bào thực vật khái quát ở `#/models/plant-cell`; khác với tiêu bản biểu bì hành. Dùng Three.js + OrbitControls, xoay/zoom/reset, chọn ít nhất thành tế bào, màng tế bào, nhân, không bào, lục lạp; highlight và chú giải tiếng Việt. Đây là mô hình khái quát, không nói biểu bì củ hành thông thường có lục lạp. Không cố gắng mô phỏng giải phẫu chính xác hoặc vật lý thật.

Procedural geometry là baseline chạy được; Blender dùng tạo/chỉnh model, export GLB/glTF, lưu `.blend`/`.glb` tự tạo nếu có Blender và được kiểm tra; ghi provenance/license và quy trình xuất. Nếu không có Blender/asset, procedural viewer + hướng dẫn Blender là kết quả kỹ thuật baseline; phải báo asset Blender chưa được nghiệm thu, không tạo file giả hoặc tải asset trái phép. Dùng GLTFLoader nếu thực sự có asset. Module `public/js/models/plant-cell.js`, bundle vendor npm/esbuild. Không CDN; dispose geometry/material/texture, RAF, controls khi rời view; WebGL không có/lỗi tải => SVG + cùng nhãn, thao tác chọn bằng danh sách accessible. Không thay đổi điểm/attempt schema.

## B. Rule-based assistant (P05-02)

Trợ lý học tập theo ngữ cảnh, không phải chatbot tự do. `POST /api/assistant/hint` student owner, body `{attempt_id,topic}`; topic enum `next_step`, `why`, `observation`; 200 `{answer:string,source:"rule-based"|"llm"}`. Server đọc canonical state, chọn hint tiếng Việt ngắn theo experiment/status/step/thông số. Không lấy answer key quiz, không làm action hộ, không chấm điểm, không persist prompt/conversation. attempt_id là ObjectId string theo API_CORE A, resolve qua repository có ownership, không query từ body tùy ý. Completed có thể giải thích kết quả. Guest có hướng dẫn tĩnh từ catalog, không gọi assistant API. Rule-based đầy đủ cho cả 3 MVP, mọi state hợp lệ có fallback. Không yêu cầu external API key.

## C. LLM tùy chọn (P05-03, cần phê duyệt riêng)

Giữ endpoint và response shape. Chỉ khi `BIOLAB_LLM_ENABLED=true`, LLM_API_KEY server-side trong Environment Variables và nhà cung cấp được người dùng duyệt: gọi provider với context tối thiểu gồm experiment id, version, topic enum, state sinh học đã whitelist (không id người dùng/attempt/lớp, tên, log, report, cookie, prompt tự do). Ground bằng hint rule-based và nội dung đã rà soát; không gửi cả database; giới hạn thời gian dưới Vercel function budget, độ dài, quota chia sẻ giữa instances được duyệt (không chỉ RAM); timeout/lỗi/empty/unsafe output fallback rule-based. Không lưu response nhạy cảm, không lộ key. Hướng dẫn review bảo vệ trẻ em, điều khoản/cost, minh bạch nguồn AI, chỉ dùng demo giả lập trước phê duyệt. Test provider bằng fake/mocks, không gọi live API hoặc chi tiền khi thực hiện task. Nếu chưa duyệt, không chọn provider, không tạo SDK hay thay đổi default.
