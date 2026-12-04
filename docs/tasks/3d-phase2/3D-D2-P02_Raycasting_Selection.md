# BioLab | 3D-D2-P02 — Raycasting – nhận diện và lựa chọn vật thể

**Dự án:** BioLab · **Giai đoạn:** Day 2 – Thực hành 3D

**Nhánh:** `feature/3d-lab` · **Trạng thái ban đầu:** PENDING

**Chỉ thị cho AGENT:** Đọc file này, xác minh tiền điều kiện, triển khai đúng các task theo thứ tự và trả báo cáo nghiệm thu. Đây là kế hoạch triển khai, không phải báo cáo công việc đã hoàn thành.

## Mục tiêu

Cho phép học sinh chọn đúng dụng cụ 3D bằng con trỏ. Từ giao điểm raycast phải tìm được object ID thuộc registry P01, hiển thị feedback rõ ràng và tránh chọn nhầm bàn, nền hay mesh trang trí.

**Tiền điều kiện:** D2-P01 DONE; registry, event contract, scene/camera/controls và lifecycle đã được nghiệm thu. Đọc evidence P01, không tự tạo core thứ hai.

**Đầu ra:** module picking/selection dùng chung, feedback lựa chọn và test ánh xạ vật thể.

## Quy định chung cho AGENT

- Làm việc trên nhánh `feature/3d-lab`. Trước khi sửa, chạy `git status --short --branch`, `git branch --show-current` và đọc các tài liệu Day 1/Day 2 liên quan đang có trong repo. Không reset, stash, checkout ghi đè hoặc xóa thay đổi của người dùng. Nếu không đúng nhánh, báo và dừng trước khi sửa.
- Kiểm tra code thật và xác định file, API, test runner, experiment ID, object ID, action ID đang dùng. Ưu tiên cấu trúc hiện tại; các tên interface đề xuất dưới đây không bắt buộc nếu repo có API tương đương. Không tự bịa action, kết quả kiểm thử hay đường dẫn. Nếu thiếu nền tảng, báo rõ blocker.
- Giữ nguyên thực hành 2D, chế độ xem trước 3D, route, authentication, CSRF, API, cơ chế attempt/resume và chấm điểm hiện có. Tái sử dụng scene engine, thư viện mô hình, manifest/anchors Day 1; không xây phòng lab đi lại kiểu game, không thay công nghệ hoặc thêm dependency không cần thiết.
- Chỉ làm các task thuộc phase này; không tự chạy phase tiếp theo. Không tự commit, push, merge, deploy hoặc sửa dữ liệu production. Không ghi secret/URI vào log hay tài liệu. Kiểm thử persistence bằng môi trường dev/test được phép; nếu chưa có, ghi NOT RUN.
- Trước khi kết luận DONE: chạy test liên quan và regression hiện có bằng lệnh thật của repo; kiểm tra diff, lỗi console khi có thể; ghi lệnh và kết quả thật (PASS/FAIL/NOT RUN). Không tuyên bố DONE khi tiêu chí bắt buộc chưa đạt. Không bỏ/skip test để đạt PASS.

## Danh sách task

### D2-P02-T01 — Xác minh object picking
- [ ] Đọc manifest/model factories và registry P01; đối chiếu ID thật với mesh con, group cha, vật thể chỉ trang trí và vật thể selectable.
- [ ] Xác định camera đang dùng, canvas DOM rect, chế độ camera orbit hiện có và chính sách occlusion: chọn vật thể hợp lệ nhìn thấy được, không xuyên vật cản trái chủ đích.
- [ ] Định nghĩa kết quả picking: object ID, tham chiếu object, giao điểm (nếu có), hoặc `null`; không dùng tên mesh ngẫu nhiên làm action ID.

### D2-P02-T02 — Raycasting chuẩn theo canvas
- [ ] Dùng `THREE.Raycaster` (hoặc API tương đương hiện có), chuyển client coordinates sang NDC theo `getBoundingClientRect()` của canvas, không theo toàn cửa sổ.
- [ ] Raycast đúng camera, xử lý group/children, lấy hit hợp lệ theo thứ tự khoảng cách và mapping về registry.
- [ ] Bỏ qua mục disabled/hidden hoặc ngoài phạm vi tương tác; canvas rỗng, kích thước 0 và con trỏ ngoài vùng phải xử lý an toàn.

### D2-P02-T03 — Selection state và pointer events
- [ ] Kết nối click/tap theo khả năng thiết bị hiện được hỗ trợ với selection state P01; phân biệt click và gesture orbit để không chọn nhầm khi xoay camera.
- [ ] Có select, deselect, đổi đối tượng, click vùng trống và cancel; không đăng ký event trùng.
- [ ] Phát sự kiện selection chuẩn một lần cho thay đổi thực sự; không tạo action nghiệp vụ hoặc gọi backend.

### D2-P02-T04 — Feedback trực quan
- [ ] Hover/selection highlight nhẹ và rõ (ưu tiên cơ chế sẵn có), con trỏ phù hợp; hiện tên dụng cụ dựa vào metadata thực tế nếu UI có chỗ phù hợp.
- [ ] Không mutate material dùng chung gây đổi màu các vật thể khác; khôi phục màu/material khi deselect, reset hoặc dispose.
- [ ] Không phá preview hay thao tác camera; không thêm UI giả thực hành cho lab chưa hoàn thiện.

### D2-P02-T05 — Test và evidence
- [ ] Test NDC khi canvas có offset/resize; mapping child → object ID; click nền; hidden/disabled; chọn A rồi B; cancel và cleanup.
- [ ] Kiểm tra browser với scene mẫu: chọn ít nhất hai dụng cụ thật, quay camera rồi chọn lại, click rỗng, rời scene và quay lại.
- [ ] Ghi mapping object ID, cách bật/tắt picking và bằng chứng kiểm thử cho P03.

## Tiêu chí nghiệm thu
- [ ] Chọn đúng đối tượng từ nhiều góc camera, kể cả mesh con; không chọn nền/đối tượng không hợp lệ.
- [ ] Highlight được khôi phục đúng; không xung đột orbit, không double event.
- [ ] Selection state và lifecycle tương thích P01, 2D và preview không hồi quy.
- [ ] Test bắt buộc PASS; kết quả browser được ghi thật.

**Không làm:** drag, snap, hiệu ứng nghiệp vụ, dispatch reducer, hoặc triển khai lab hoàn chỉnh.

## Báo cáo bắt buộc khi kết thúc

Trả lời theo mẫu sau, không chỉ nói “đã hoàn thành”:

```text
PHASE: 3D-D2-P02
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

**Phase tiếp theo:** D2-P03
