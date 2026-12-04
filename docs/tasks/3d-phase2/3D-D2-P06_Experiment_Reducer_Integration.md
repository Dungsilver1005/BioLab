# BioLab | 3D-D2-P06 — Kết nối với Experiment Reducer hiện có

**Dự án:** BioLab · **Giai đoạn:** Day 2 – Thực hành 3D

**Nhánh:** `feature/3d-lab` · **Trạng thái ban đầu:** PENDING

**Chỉ thị cho AGENT:** Đọc file này, xác minh tiền điều kiện, triển khai đúng các task theo thứ tự và trả báo cáo nghiệm thu. Đây là kế hoạch triển khai, không phải báo cáo công việc đã hoàn thành.

## Mục tiêu

Nối tương tác 3D với chính pipeline nghiệp vụ đang phục vụ 2D. Thao tác 3D phải tạo action đúng hợp đồng, đi qua validation, reducer/controller/transport và cơ chế chấm điểm/lưu tiến trình hiện có. Không xây reducer thứ hai.

**Tiền điều kiện:** D2-P01–P05 DONE, có action intent, snap commit/rollback hooks và effect state sync. Đối chiếu lại implementation backend/frontend hiện hành, không giả định reducer chạy ở một tầng nhất định.

**Đầu ra:** action bridge/adapters, luồng xử lý accepted/rejected, đồng bộ snapshot và test tích hợp.

## Quy định chung cho AGENT

- Làm việc trên nhánh `feature/3d-lab`. Trước khi sửa, chạy `git status --short --branch`, `git branch --show-current` và đọc các tài liệu Day 1/Day 2 liên quan đang có trong repo. Không reset, stash, checkout ghi đè hoặc xóa thay đổi của người dùng. Nếu không đúng nhánh, báo và dừng trước khi sửa.
- Kiểm tra code thật và xác định file, API, test runner, experiment ID, object ID, action ID đang dùng. Ưu tiên cấu trúc hiện tại; các tên interface đề xuất dưới đây không bắt buộc nếu repo có API tương đương. Không tự bịa action, kết quả kiểm thử hay đường dẫn. Nếu thiếu nền tảng, báo rõ blocker.
- Giữ nguyên thực hành 2D, chế độ xem trước 3D, route, authentication, CSRF, API, cơ chế attempt/resume và chấm điểm hiện có. Tái sử dụng scene engine, thư viện mô hình, manifest/anchors Day 1; không xây phòng lab đi lại kiểu game, không thay công nghệ hoặc thêm dependency không cần thiết.
- Chỉ làm các task thuộc phase này; không tự chạy phase tiếp theo. Không tự commit, push, merge, deploy hoặc sửa dữ liệu production. Không ghi secret/URI vào log hay tài liệu. Kiểm thử persistence bằng môi trường dev/test được phép; nếu chưa có, ghi NOT RUN.
- Trước khi kết luận DONE: chạy test liên quan và regression hiện có bằng lệnh thật của repo; kiểm tra diff, lỗi console khi có thể; ghi lệnh và kết quả thật (PASS/FAIL/NOT RUN). Không tuyên bố DONE khi tiêu chí bắt buộc chưa đạt. Không bỏ/skip test để đạt PASS.

## Danh sách task

### D2-P06-T01 — Audit hợp đồng nghiệp vụ hiện có
- [ ] Lần theo một thao tác 2D từ UI đến controller/reducer/transport và nơi xác thực/chấm điểm/lưu snapshot/log thật.
- [ ] Lập bảng action ID, payload, validation, kết quả đúng/sai, thay đổi step/score và error contract cho pilot từ code hiện có.
- [ ] Xác định cơ chế guest, tài khoản học sinh, attempt ID, retry/resume, CSRF/auth và transaction/ordering/idempotency nếu repo có; ghi khác biệt, không thay đổi chính sách.

### D2-P06-T02 — Action mapping và dispatch bridge
- [ ] Map select/drag/drop/snap hoặc thao tác UI 3D sang action hiện có theo adapter từng lab; không dispatch thao tác thuần camera/hover/selection nếu 2D không có action tương ứng.
- [ ] Validate shape của intent, bỏ qua mapping không hỗ trợ an toàn; không dùng action ID do client tự đặt.
- [ ] Dispatch qua entrypoint hiện có với context/attempt hợp lệ; không tạo endpoint mới hoặc ghi trực tiếp MongoDB từ frontend.
- [ ] Kiểm soát in-flight/double submit theo cơ chế hiện có; không tự retry action chưa rõ đã lưu hay chưa nếu có nguy cơ chấm điểm/lưu log trùng.

### D2-P06-T03 — Accepted/rejected và đồng bộ trạng thái
- [ ] Khi nhận kết quả thật, dùng snapshot authoritative (hoặc state thật theo contract) để commit/rollback snap, cập nhật bước, feedback và effect P05.
- [ ] Phân biệt sai nghiệp vụ với lỗi network/server; giữ thông báo và quy tắc điểm của 2D, không tự cộng/trừ điểm hoặc luôn coi rejected là không có log.
- [ ] Bỏ kết quả stale thuộc attempt/scene khác; xử lý pending, lỗi, retry theo flow hiện hành, không ghi đè state mới hơn.

### D2-P06-T04 — Attempt và mode consistency
- [ ] Đảm bảo 2D và 3D dùng chung attempt/state theo cơ chế hiện có; chuyển mode không tạo attempt mới hoặc mất tiến trình.
- [ ] Sync scene từ state khi mount, reset, resume và đổi mode; không phát thêm action chỉ vì sync visual.
- [ ] Guest không bị ép lưu DB trái thiết kế; tài khoản học sinh tuân thủ role/auth/CSRF và cơ chế lưu hiện có.

### D2-P06-T05 — Test tích hợp và parity
- [ ] Dùng action hợp lệ và sai của pilot đã xác minh: so sánh 2D/3D cùng input nghiệp vụ về snapshot, step, score, log và lỗi theo contract; không đòi metadata/timestamp giống tuyệt đối.
- [ ] Test unmapped intent, double event, lỗi network, phản hồi stale, chuyển mode và resume; kiểm thử API/backend bằng suite hiện có.
- [ ] Nếu có môi trường dev/test được phép, xác minh persistence; nếu chưa có ghi NOT RUN, không dùng DB production. Lưu mapping và kết quả thật.

## Tiêu chí nghiệm thu
- [ ] Action 3D thực sự đi qua pipeline hiện có, không bypass validation và không có reducer/điểm số song song.
- [ ] Accepted/rejected cập nhật đúng visual, snapshot, step và score theo hợp đồng; không double dispatch.
- [ ] Cùng action sequence và điều kiện đầu vào cho kết quả nghiệp vụ tương đương 2D; mode switch giữ attempt.
- [ ] Test bắt buộc PASS; blocker môi trường/DB được ghi thật, không suy diễn persistence PASS.

**Không làm:** viết lại backend/DB, thay luật chấm điểm, mở practice cho toàn bộ lab. P07 hoàn thiện UI và end-to-end pilot.

## Báo cáo bắt buộc khi kết thúc

Trả lời theo mẫu sau, không chỉ nói “đã hoàn thành”:

```text
PHASE: 3D-D2-P06
STATUS: DONE / BLOCKED / IN_PROGRESS
BRANCH:
TASK RESULTS: <ID — DONE/BLOCKED/NOT RUN — bằng chứng>
FILES CHANGED: <file — mục đích>
TEST RESULTS: <lệnh thực tế — PASS/FAIL/NOT RUN — kết quả>
BROWSER / MANUAL CHECKS: <môi trường, bước, kết quả thật>
EVIDENCE: <mapping/API, test, log hoặc đường dẫn tài liệu phù hợp>
REGRESSION 2D / PREVIEW / BACKEND: <kết quả thực tế>
BLOCKERS / RISKS:
NEXT PHASE READINESS: READY / NOT READY — lý do
GIT STATUS:
```

Nếu gặp blocker, nêu nguyên nhân, bằng chứng, phần đã làm và điều kiện để tiếp tục. Dừng sau báo cáo; chờ người dùng nghiệm thu mới sang phase kế tiếp.

**Phase tiếp theo:** D2-P07
