# BioLab | 3D-D2-P03 — Kéo thả và di chuyển dụng cụ 3D

**Dự án:** BioLab · **Giai đoạn:** Day 2 – Thực hành 3D

**Nhánh:** `feature/3d-lab` · **Trạng thái ban đầu:** PENDING

**Chỉ thị cho AGENT:** Đọc file này, xác minh tiền điều kiện, triển khai đúng các task theo thứ tự và trả báo cáo nghiệm thu. Đây là kế hoạch triển khai, không phải báo cáo công việc đã hoàn thành.

## Mục tiêu

Cho phép kéo, di chuyển và thả vật thể 3D một cách ổn định. Tạo drop candidate và quản lý transform tạm thời để P04 kiểm tra vị trí; chưa chấp nhận thao tác nghiệp vụ chỉ vì vật thể được thả.

**Tiền điều kiện:** D2-P01 và D2-P02 DONE; picking, selection và lifecycle đã hoạt động.

**Đầu ra:** module drag/drop dùng chung với policy cho dụng cụ, camera controls, cancel và drop intent.

## Quy định chung cho AGENT

- Làm việc trên nhánh `feature/3d-lab`. Trước khi sửa, chạy `git status --short --branch`, `git branch --show-current` và đọc các tài liệu Day 1/Day 2 liên quan đang có trong repo. Không reset, stash, checkout ghi đè hoặc xóa thay đổi của người dùng. Nếu không đúng nhánh, báo và dừng trước khi sửa.
- Kiểm tra code thật và xác định file, API, test runner, experiment ID, object ID, action ID đang dùng. Ưu tiên cấu trúc hiện tại; các tên interface đề xuất dưới đây không bắt buộc nếu repo có API tương đương. Không tự bịa action, kết quả kiểm thử hay đường dẫn. Nếu thiếu nền tảng, báo rõ blocker.
- Giữ nguyên thực hành 2D, chế độ xem trước 3D, route, authentication, CSRF, API, cơ chế attempt/resume và chấm điểm hiện có. Tái sử dụng scene engine, thư viện mô hình, manifest/anchors Day 1; không xây phòng lab đi lại kiểu game, không thay công nghệ hoặc thêm dependency không cần thiết.
- Chỉ làm các task thuộc phase này; không tự chạy phase tiếp theo. Không tự commit, push, merge, deploy hoặc sửa dữ liệu production. Không ghi secret/URI vào log hay tài liệu. Kiểm thử persistence bằng môi trường dev/test được phép; nếu chưa có, ghi NOT RUN.
- Trước khi kết luận DONE: chạy test liên quan và regression hiện có bằng lệnh thật của repo; kiểm tra diff, lỗi console khi có thể; ghi lệnh và kết quả thật (PASS/FAIL/NOT RUN). Không tuyên bố DONE khi tiêu chí bắt buộc chưa đạt. Không bỏ/skip test để đạt PASS.

## Danh sách task

### D2-P03-T01 — Quy tắc di chuyển và hệ tọa độ
- [ ] Xác định đối tượng nào movable/fixed từ metadata thực tế; ghi drag policy, giới hạn không gian làm việc và mặt phẳng/trục di chuyển.
- [ ] Định nghĩa transform gốc và transform tạm; tính đúng world/local coordinates nếu object có parent/group transform.
- [ ] Chọn mặt phẳng kéo phù hợp bàn thực hành hoặc policy riêng của vật thể; lưu offset điểm cầm để model không nhảy khi bắt đầu kéo.

### D2-P03-T02 — Triển khai drag controller
- [ ] Từ selection P02, bắt đầu drag khi vượt ngưỡng di chuyển đã khai báo; không kéo vật thể disabled/fixed.
- [ ] Tính giao điểm ray với drag plane theo camera; giữ object trong vùng hợp lệ, không xuyên xuống bàn trái policy.
- [ ] Hỗ trợ pointer capture khi môi trường cho phép, xử lý pointer ID đang hoạt động và thả ngoài canvas.
- [ ] Tạm khóa orbit khi drag và phục hồi đúng trạng thái controls ban đầu khi drop/cancel/dispose; không khóa camera vĩnh viễn.

### D2-P03-T03 — Drop intent và rollback
- [ ] Drop tạo một candidate gồm object ID, transform/điểm thả và ngữ cảnh cần thiết; không tự quyết thao tác đúng/sai trong engine.
- [ ] Tách transform tạm khỏi trạng thái đã được chấp nhận; nếu chưa có snap resolver, dùng harness để kiểm tra rồi rollback theo policy.
- [ ] Cancel khi mất pointer capture, `pointercancel`, Escape, blur hoặc đổi lab/mode; trả transform và controls về trạng thái an toàn.
- [ ] Ngăn double drop, thao tác đồng thời ngoài policy và sự kiện tới sau khi scene dispose.

### D2-P03-T04 — Tích hợp scene mẫu
- [ ] Dùng các object có thể di chuyển từ inventory Day 1; đối tượng cố định chỉ chọn được nếu policy cho phép.
- [ ] Kiểm tra kéo ở các góc camera, resize, kéo sát biên bàn, thả ra ngoài và đổi mode trong khi kéo.
- [ ] Không mở practice đại trà và không tự biến drag/drop thành bước hoàn thành.

### D2-P03-T05 — Test và bàn giao
- [ ] Test chuyển trạng thái, offset, tọa độ parent, clamp, không kéo vật fixed, rollback, pointer cancel, cleanup và controls restore.
- [ ] Kiểm tra browser ít nhất một vật thể movable và một vật fixed; ghi kết quả thật.
- [ ] Ghi contract `drop candidate` và transform ownership để P04 sử dụng.

## Tiêu chí nghiệm thu
- [ ] Dụng cụ movable đi theo con trỏ ổn định, không nhảy khi bắt đầu kéo, không vượt giới hạn policy.
- [ ] Drop/cancel diễn ra một lần, vật thể và controls phục hồi đúng; không tạo action nghiệp vụ.
- [ ] Có drop candidate API và test; 2D/preview vẫn hoạt động.
- [ ] Các test bắt buộc PASS; test thủ công không còn lỗi chặn phase.

**Không làm:** snap resolver, xác thực thứ tự bước, hiệu ứng nghiệp vụ, chấm điểm hoặc lưu attempt.

## Báo cáo bắt buộc khi kết thúc

Trả lời theo mẫu sau, không chỉ nói “đã hoàn thành”:

```text
PHASE: 3D-D2-P03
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

**Phase tiếp theo:** D2-P04
