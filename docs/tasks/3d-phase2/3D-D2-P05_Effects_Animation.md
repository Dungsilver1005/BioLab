# BioLab | 3D-D2-P05 — Hiệu ứng và chuyển động thí nghiệm

**Dự án:** BioLab · **Giai đoạn:** Day 2 – Thực hành 3D

**Nhánh:** `feature/3d-lab` · **Trạng thái ban đầu:** PENDING

**Chỉ thị cho AGENT:** Đọc file này, xác minh tiền điều kiện, triển khai đúng các task theo thứ tự và trả báo cáo nghiệm thu. Đây là kế hoạch triển khai, không phải báo cáo công việc đã hoàn thành.

## Mục tiêu

Tạo lớp phản hồi 3D dùng chung để biểu diễn kết quả thí nghiệm một cách dễ hiểu. Hiệu ứng chỉ minh họa trạng thái/hành động đã được hệ thống nghiệp vụ xác nhận (khi P06 kết nối), không điều khiển kết quả hay điểm số.

**Tiền điều kiện:** D2-P04 DONE; engine, selection, drag và snap đã ổn định. Đọc trình tự 2D và assets của pilot trước khi chọn hiệu ứng.

**Đầu ra:** effect/animation layer, mapping hiệu ứng pilot, hooks cho P06 và kiểm thử lifecycle.

## Quy định chung cho AGENT

- Làm việc trên nhánh `feature/3d-lab`. Trước khi sửa, chạy `git status --short --branch`, `git branch --show-current` và đọc các tài liệu Day 1/Day 2 liên quan đang có trong repo. Không reset, stash, checkout ghi đè hoặc xóa thay đổi của người dùng. Nếu không đúng nhánh, báo và dừng trước khi sửa.
- Kiểm tra code thật và xác định file, API, test runner, experiment ID, object ID, action ID đang dùng. Ưu tiên cấu trúc hiện tại; các tên interface đề xuất dưới đây không bắt buộc nếu repo có API tương đương. Không tự bịa action, kết quả kiểm thử hay đường dẫn. Nếu thiếu nền tảng, báo rõ blocker.
- Giữ nguyên thực hành 2D, chế độ xem trước 3D, route, authentication, CSRF, API, cơ chế attempt/resume và chấm điểm hiện có. Tái sử dụng scene engine, thư viện mô hình, manifest/anchors Day 1; không xây phòng lab đi lại kiểu game, không thay công nghệ hoặc thêm dependency không cần thiết.
- Chỉ làm các task thuộc phase này; không tự chạy phase tiếp theo. Không tự commit, push, merge, deploy hoặc sửa dữ liệu production. Không ghi secret/URI vào log hay tài liệu. Kiểm thử persistence bằng môi trường dev/test được phép; nếu chưa có, ghi NOT RUN.
- Trước khi kết luận DONE: chạy test liên quan và regression hiện có bằng lệnh thật của repo; kiểm tra diff, lỗi console khi có thể; ghi lệnh và kết quả thật (PASS/FAIL/NOT RUN). Không tuyên bố DONE khi tiêu chí bắt buộc chưa đạt. Không bỏ/skip test để đạt PASS.

## Danh sách task

### D2-P05-T01 — Inventory hiệu ứng và state
- [ ] Đối chiếu flow 2D, ảnh/model và các state/visuals đã có; lập bảng hành động hoặc state transition → phản hồi 3D.
- [ ] Với pilot, cân nhắc biểu diễn lấy lớp biểu bì, đặt mẫu trên lam, nhỏ dung dịch, đặt lamen, đặt lam vào kính hiển vi và quan sát, chỉ áp dụng bước thực sự có trong repo.
- [ ] Chọn chuyển động đơn giản, đúng kiến thức thí nghiệm đang mô phỏng; không tự thêm hóa chất, màu sắc, kết quả khoa học hoặc thao tác ngoài nội dung có sẵn.

### D2-P05-T02 — Effect controller dùng chung
- [ ] Định nghĩa API tương đương `play`, `cancel`, `syncFromState`, `dispose`; tái sử dụng render loop/animation sẵn có thay vì tạo nhiều loop.
- [ ] Hỗ trợ animation ngắn, visibility, transform, highlight đúng/sai, thông báo UI qua cơ chế hiện có; phân biệt feedback hình học với kết quả nghiệp vụ.
- [ ] Quản lý ownership của mesh/material/resource; xử lý interruption, cancellation và cleanup scene. Không để animation tiếp tục thao tác scene đã dispose.

### D2-P05-T03 — Tạo hiệu ứng pilot theo state
- [ ] Implement các visual đã xác minh cần thiết cho pilot; dùng model và anchor Day 1 thay vì thay toàn bộ assets.
- [ ] Xây dựng visual state dẫn xuất từ snapshot nghiệp vụ: khi mount/resume/reset phải dựng đúng hình ảnh mà không replay tất cả animation quá khứ.
- [ ] Hiệu ứng đúng/sai phải dựa trên kết quả được cung cấp; trước P06 chỉ dùng fixture/harness đánh dấu rõ, không bật giả chấm điểm cho người dùng.

### D2-P05-T04 — Quản lý queue và trải nghiệm
- [ ] Xác định cách xử lý khi thao tác nhanh, reset hoặc chuyển mode trong animation; không replay trùng khi nhận lại cùng snapshot/sự kiện.
- [ ] Không chặn việc đồng bộ state vì animation chưa xong; không để hiệu ứng quyết định bước tiếp theo hay điểm.
- [ ] Kiểm tra khả năng đọc thông tin và hiệu năng; nếu hệ thống có reduced-motion thì tôn trọng, không thêm hiệu ứng gây cản trở thực hành.

### D2-P05-T05 — Kiểm thử và tài liệu
- [ ] Test play/cancel, state sync, mount với snapshot trung gian, event trùng, dispose và reset.
- [ ] Kiểm tra browser với fixture success/error và hiệu ứng chính pilot; ghi rõ đâu là mock kết quả, đâu là tích hợp thật.
- [ ] Ghi bảng effect mapping, resource cleanup, API và test evidence cho P06/P07.

## Tiêu chí nghiệm thu
- [ ] Có effect controller tái sử dụng được và các hiệu ứng chính của pilot có thể chạy từ fixture.
- [ ] State sync tái dựng scene chính xác, không replay sai hoặc leak resource quan sát được.
- [ ] Không có chấm điểm giả, không tạo source of truth riêng; không ảnh hưởng 2D/preview.
- [ ] Test bắt buộc PASS; hiệu ứng chưa được kiểm chứng nghiệp vụ thật phải ghi rõ là fixture.

**Không làm:** nối network/reducer thực sự, hoàn thiện luồng nghiệp vụ pilot hoặc mở rộng 9 lab. P06 sẽ nối accepted/rejected events vào hiệu ứng.

## Báo cáo bắt buộc khi kết thúc

Trả lời theo mẫu sau, không chỉ nói “đã hoàn thành”:

```text
PHASE: 3D-D2-P05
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

**Phase tiếp theo:** D2-P06
