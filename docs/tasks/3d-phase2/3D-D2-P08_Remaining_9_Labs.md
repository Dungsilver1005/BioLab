# BioLab | 3D-D2-P08 — Mở rộng thực hành 3D cho 9 lab còn lại

**Dự án:** BioLab · **Giai đoạn:** Day 2 – Thực hành 3D

**Nhánh:** `feature/3d-lab` · **Trạng thái ban đầu:** PENDING

**Chỉ thị cho AGENT:** Đọc file này, xác minh tiền điều kiện, triển khai đúng các task theo thứ tự và trả báo cáo nghiệm thu. Đây là kế hoạch triển khai, không phải báo cáo công việc đã hoàn thành.

## Mục tiêu

Áp dụng mẫu pilot đã nghiệm thu để đưa **9 lab còn lại** lên chế độ thực hành 3D đầy đủ, hướng tới tổng 10 lab (1 pilot + 9). Mỗi lab phải có thao tác tương tác thật, action mapping, phản hồi và hoàn thành được đúng quy trình hiện có.

**Tiền điều kiện:** D2-P07 DONE với pilot end-to-end, adapter mẫu và evidence. Không dùng preview để thay thế thực hành.

**Đầu ra:** adapter/config và test cho từng lab, UI bật practice theo mức sẵn sàng, ma trận nghiệm thu 10 lab.

## Quy định chung cho AGENT

- Làm việc trên nhánh `feature/3d-lab`. Trước khi sửa, chạy `git status --short --branch`, `git branch --show-current` và đọc các tài liệu Day 1/Day 2 liên quan đang có trong repo. Không reset, stash, checkout ghi đè hoặc xóa thay đổi của người dùng. Nếu không đúng nhánh, báo và dừng trước khi sửa.
- Kiểm tra code thật và xác định file, API, test runner, experiment ID, object ID, action ID đang dùng. Ưu tiên cấu trúc hiện tại; các tên interface đề xuất dưới đây không bắt buộc nếu repo có API tương đương. Không tự bịa action, kết quả kiểm thử hay đường dẫn. Nếu thiếu nền tảng, báo rõ blocker.
- Giữ nguyên thực hành 2D, chế độ xem trước 3D, route, authentication, CSRF, API, cơ chế attempt/resume và chấm điểm hiện có. Tái sử dụng scene engine, thư viện mô hình, manifest/anchors Day 1; không xây phòng lab đi lại kiểu game, không thay công nghệ hoặc thêm dependency không cần thiết.
- Chỉ làm các task thuộc phase này; không tự chạy phase tiếp theo. Không tự commit, push, merge, deploy hoặc sửa dữ liệu production. Không ghi secret/URI vào log hay tài liệu. Kiểm thử persistence bằng môi trường dev/test được phép; nếu chưa có, ghi NOT RUN.
- Trước khi kết luận DONE: chạy test liên quan và regression hiện có bằng lệnh thật của repo; kiểm tra diff, lỗi console khi có thể; ghi lệnh và kết quả thật (PASS/FAIL/NOT RUN). Không tuyên bố DONE khi tiêu chí bắt buộc chưa đạt. Không bỏ/skip test để đạt PASS.

## Danh sách task

### D2-P08-T01 — Inventory và kế hoạch theo lab
- [ ] Lấy danh sách experiment ID/slug/title thật từ registry/manifest/seed/endpoint dev của repo; đối chiếu inventory P01 và preview Day 1.
- [ ] Xác nhận pilot và 9 lab còn lại. Nếu thực tế không đủ 10, ghi chênh lệch và blocker; không tự tạo nội dung thí nghiệm mới hoặc bịa tên lab để đủ số.
- [ ] Lập ma trận: lab ID/title | preview/asset | step/action count | anchors | adapter | effects | test | status. Chọn thứ tự theo khả năng tái sử dụng và độ phức tạp; mỗi dòng phải có ID thật.

### D2-P08-T02 — Hoàn thiện template adapter dùng chung
- [ ] Tái sử dụng core P01–P06 và mẫu P07; trích cấu hình dùng chung nếu cần, không copy nguyên engine/logic nghiệp vụ 9 lần.
- [ ] Định nghĩa registration, drag policy, anchor resolver, action mapping và visual sync theo lab; có khả năng hỗ trợ thao tác đặc thù bằng extension nhỏ, có test.
- [ ] Đảm bảo một adapter không làm thay đổi hành vi adapter khác hoặc pilot.

### D2-P08-T03 — Triển khai 9 lab theo từng đơn vị nghiệm thu

Mỗi subtask là **một lab thật** được xác định trong T01. Điền ID/title thật vào báo cáo trước khi sửa. Với từng lab áp dụng toàn bộ checklist bên dưới.

| Subtask | Lab | Trạng thái ban đầu |
|---|---|---|
| D2-P08-T03-L01 | ID/title từ inventory | Pending |
| D2-P08-T03-L02 | ID/title từ inventory | Pending |
| D2-P08-T03-L03 | ID/title từ inventory | Pending |
| D2-P08-T03-L04 | ID/title từ inventory | Pending |
| D2-P08-T03-L05 | ID/title từ inventory | Pending |
| D2-P08-T03-L06 | ID/title từ inventory | Pending |
| D2-P08-T03-L07 | ID/title từ inventory | Pending |
| D2-P08-T03-L08 | ID/title từ inventory | Pending |
| D2-P08-T03-L09 | ID/title từ inventory | Pending |

Checklist bắt buộc cho **mỗi lab L01–L09**:
- [ ] Audit tất cả step/action/rule 2D và đối chiếu với inventory model/anchors; lập mapping đầy đủ, không giả action ID.
- [ ] Bổ sung tài sản hoặc anchor thiếu ở phạm vi nhỏ, giữ layout và assets Day 1; implement select/drag/snap/use hoặc thao tác đặc thù phù hợp với lab.
- [ ] Nối action bridge, feedback và hiệu ứng phù hợp; dựng lại trạng thái từ snapshot khi reset/resume/đổi mode; không tạo thêm logic chấm điểm.
- [ ] Chạy toàn bộ happy path, ít nhất một kịch bản sai có thật trong rule, so sánh parity 2D/3D, kiểm tra reset và mode switch; ghi test/console thật.
- [ ] Cập nhật ma trận trạng thái, asset thiếu, mapping và bằng chứng. Chỉ đánh DONE khi lab hoàn thành đầy đủ, không dùng placeholder hay fixture làm tính năng thật.

### D2-P08-T04 — Mở practice và kiểm tra cô lập giữa các lab
- [ ] Đăng ký adapter với registry/route thật, bật chế độ thực hành 3D chỉ cho lab đã đạt checklist; phân biệt 2D/preview/practice rõ.
- [ ] Chuyển liên tiếp giữa các lab, reset, back/forward, lỗi asset: không leak state/listener, không reuse nhầm attempt, không làm hỏng pilot.
- [ ] Kiểm tra khả năng tải scene và hiệu năng thực tế; không tải toàn bộ assets 10 lab vào một canvas nếu không cần.

### D2-P08-T05 — Regression và bàn giao P09
- [ ] Chạy suite frontend/backend phù hợp, giữ test từng lab và regression P07; ghi lệnh và kết quả thật.
- [ ] Chốt ma trận tất cả 10 lab, gồm pilot; mỗi lab có bằng chứng bước đúng/sai, parity và trạng thái practice.
- [ ] Nếu còn lab chưa hoàn thiện, ghi nguyên nhân và số thực tế DONE/10; không tuyên bố hoàn tất phase vì đã tạo đủ file adapter.

## Tiêu chí nghiệm thu
- [ ] 9/9 lab ngoài pilot có thực hành 3D end-to-end, tổng 10/10 theo phạm vi đã thống nhất.
- [ ] Mỗi lab có mapping toàn bộ bước thật, test thành công/sai, kết quả nghiệp vụ parity, visual sync và bằng chứng.
- [ ] UI chỉ bật practice đúng lab sẵn sàng; không dùng preview, nút Next giả hoặc hardcode kết quả thay thực hành.
- [ ] Pilot và 2D/preview không hồi quy; tất cả test bắt buộc PASS.

**Không làm:** tạo lab mới để bù thiếu inventory, thay quy trình khoa học, đổi kiến trúc backend hoặc deploy. Nếu chỉ hoàn thành một phần, báo số lab thật và phase IN_PROGRESS/BLOCKED.

## Báo cáo bắt buộc khi kết thúc

Trả lời theo mẫu sau, không chỉ nói “đã hoàn thành”:

```text
PHASE: 3D-D2-P08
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

**Phase tiếp theo:** D2-P09
