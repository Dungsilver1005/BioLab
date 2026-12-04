# BioLab | 3D-D2-P07 — Hoàn thiện thực hành 3D cho lab biểu bì hành

**Dự án:** BioLab · **Giai đoạn:** Day 2 – Thực hành 3D

**Nhánh:** `feature/3d-lab` · **Trạng thái ban đầu:** PENDING

**Chỉ thị cho AGENT:** Đọc file này, xác minh tiền điều kiện, triển khai đúng các task theo thứ tự và trả báo cáo nghiệm thu. Đây là kế hoạch triển khai, không phải báo cáo công việc đã hoàn thành.

## Mục tiêu

Hoàn thành một lab thực hành 3D end-to-end: **Quan sát tế bào biểu bì hành**. Dùng lab này làm mẫu chuẩn để P08 nhân rộng; không chỉ hiển thị preview hoặc điều khiển bằng các nút Next giả.

**Tiền điều kiện:** D2-P01–P06 DONE; đã có interaction engine, raycasting, drag, snap, effect và action bridge. Xác minh ID/slug pilot thật trong repo.

**Đầu ra:** thực hành 3D pilot đầy đủ, tích hợp UI 2D/3D, state sync và báo cáo parity.

## Quy định chung cho AGENT

- Làm việc trên nhánh `feature/3d-lab`. Trước khi sửa, chạy `git status --short --branch`, `git branch --show-current` và đọc các tài liệu Day 1/Day 2 liên quan đang có trong repo. Không reset, stash, checkout ghi đè hoặc xóa thay đổi của người dùng. Nếu không đúng nhánh, báo và dừng trước khi sửa.
- Kiểm tra code thật và xác định file, API, test runner, experiment ID, object ID, action ID đang dùng. Ưu tiên cấu trúc hiện tại; các tên interface đề xuất dưới đây không bắt buộc nếu repo có API tương đương. Không tự bịa action, kết quả kiểm thử hay đường dẫn. Nếu thiếu nền tảng, báo rõ blocker.
- Giữ nguyên thực hành 2D, chế độ xem trước 3D, route, authentication, CSRF, API, cơ chế attempt/resume và chấm điểm hiện có. Tái sử dụng scene engine, thư viện mô hình, manifest/anchors Day 1; không xây phòng lab đi lại kiểu game, không thay công nghệ hoặc thêm dependency không cần thiết.
- Chỉ làm các task thuộc phase này; không tự chạy phase tiếp theo. Không tự commit, push, merge, deploy hoặc sửa dữ liệu production. Không ghi secret/URI vào log hay tài liệu. Kiểm thử persistence bằng môi trường dev/test được phép; nếu chưa có, ghi NOT RUN.
- Trước khi kết luận DONE: chạy test liên quan và regression hiện có bằng lệnh thật của repo; kiểm tra diff, lỗi console khi có thể; ghi lệnh và kết quả thật (PASS/FAIL/NOT RUN). Không tuyên bố DONE khi tiêu chí bắt buộc chưa đạt. Không bỏ/skip test để đạt PASS.

## Danh sách task

### D2-P07-T01 — Chốt checklist nghiệp vụ pilot
- [ ] Đọc code 2D, experiment definition, rubric, action/reducer contract và inventory hiện có.
- [ ] Lập bảng từng bước: step ID thật → thao tác 2D → tương tác 3D → source/target/anchor → action ID/payload → state/effect → điều kiện nghiệm thu.
- [ ] Đối chiếu luồng dự kiến: dùng nhíp lấy mẫu biểu bì, đặt mẫu lên lam, nhỏ dung dịch, đặt lamen, đặt lam vào kính hiển vi, quan sát và hoàn thành. Đây chỉ là gợi ý; ưu tiên trình tự, thao tác, dung dịch và yêu cầu thật của lab.
- [ ] Bao phủ thao tác đặc thù không thể kéo thả đơn thuần (ví dụ quan sát qua kính) bằng cơ chế tương tác/UI tương đương theo flow hiện có.

### D2-P07-T02 — Adapter và tương tác pilot
- [ ] Đăng ký tất cả dụng cụ, anchors, policy và action mapping cần thiết của pilot qua module dùng chung; bổ sung model/anchor nhỏ nếu thực sự thiếu.
- [ ] Hoàn thiện selection/drag/drop/snap, thao tác sử dụng dụng cụ và effect của từng bước; các action bắt buộc phải có đường thực hiện trong 3D.
- [ ] Không tự cho qua bước khi thả vật thể sai hoặc bỏ qua điều kiện; không dùng nút hoàn thành để bypass reducer.

### D2-P07-T03 — Giao diện thực hành 2D/3D
- [ ] Tích hợp lựa chọn chế độ vào UI/route hiện có. Giữ preview nếu còn hữu ích, phân biệt rõ preview với thực hành 3D.
- [ ] Hiển thị hướng dẫn bước, feedback đúng/sai, tiến độ và kết quả từ state/rubric hiện có; hỗ trợ camera reset, reset thí nghiệm theo quyền và luồng có sẵn.
- [ ] Xử lý loading, lỗi assets/WebGL hoặc không hỗ trợ: thông báo rõ, cho quay lại 2D mà không mất tiến trình; chưa quảng bá practice cho lab chưa sẵn sàng.

### D2-P07-T04 — Kiểm thử nghiệp vụ và trải nghiệm
- [ ] Guest: chạy luồng đúng từ đầu đến cuối, một thao tác sai/thứ tự sai theo rule, retry/reset theo flow hiện tại.
- [ ] Học sinh: kiểm tra lưu tiến trình và kết quả, resume giữa chừng, đổi 2D ↔ 3D trong cùng attempt, kết thúc và xem kết quả/history nếu có.
- [ ] So sánh cùng kịch bản 2D/3D về step, điểm và trạng thái; test không double log/attempt, không tạo action khi quay camera.
- [ ] Kiểm tra browser thực tế, nhiều góc camera, resize, đổi lab, reload, console; lưu bằng chứng nếu có công cụ.

### D2-P07-T05 — Chuẩn hóa mẫu để nhân rộng
- [ ] Tách cấu hình riêng pilot khỏi core; không hardcode ID của pilot vào module dùng chung.
- [ ] Tài liệu hóa cách tạo lab adapter, mapping step/action, assets, anchors, effect state sync và test fixture.
- [ ] Ghi checklist tất cả bước đã chạy, test thực tế, phần thiếu và điều kiện READY cho P08.

## Tiêu chí nghiệm thu
- [ ] Pilot có nút/chế độ thực hành 3D thực sự, không chỉ preview, và hoàn thành được toàn bộ bước nghiệp vụ hiện có.
- [ ] Các thao tác đúng/sai và kết quả chấm điểm khớp logic 2D; không bỏ qua validation.
- [ ] Chuyển 2D/3D, guest, student, retry/resume theo contract; persistence được xác minh trong môi trường test/dev phù hợp.
- [ ] Browser end-to-end và test bắt buộc PASS; có adapter mẫu và bảng mapping đầy đủ.

**Không làm:** mở rộng 9 lab còn lại trước khi pilot đạt nghiệm thu. Nếu thiếu môi trường bắt buộc để kiểm tra guest/student/resume, ghi BLOCKED hoặc IN_PROGRESS thay vì DONE.

## Báo cáo bắt buộc khi kết thúc

Trả lời theo mẫu sau, không chỉ nói “đã hoàn thành”:

```text
PHASE: 3D-D2-P07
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

**Phase tiếp theo:** D2-P08
