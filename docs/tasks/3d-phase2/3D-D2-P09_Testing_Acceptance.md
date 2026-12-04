# BioLab | 3D-D2-P09 — Kiểm thử và nghiệm thu toàn bộ

**Dự án:** BioLab · **Giai đoạn:** Day 2 – Thực hành 3D

**Nhánh:** `feature/3d-lab` · **Trạng thái ban đầu:** PENDING

**Chỉ thị cho AGENT:** Đọc file này, xác minh tiền điều kiện, triển khai đúng các task theo thứ tự và trả báo cáo nghiệm thu. Đây là kế hoạch triển khai, không phải báo cáo công việc đã hoàn thành.

## Mục tiêu

Nghiệm thu toàn bộ Day 2 trên `feature/3d-lab`: 10 lab thực hành 3D, giữ 2D/preview, chấm điểm và persistence đúng. Phát hiện, sửa lỗi trong phạm vi và bàn giao bằng evidence kiểm thử thật trước khi người dùng quyết định merge/deploy.

**Tiền điều kiện:** D2-P01–P08 đã bàn giao; 10 lab được ghi trong ma trận P08. Nếu phase trước chưa DONE, kiểm tra phần có thể chạy nhưng không kết luận Day 2 DONE.

**Đầu ra:** báo cáo nghiệm thu, ma trận 10 lab, kết quả suite, danh sách lỗi đã sửa/còn lại và khuyến nghị readiness.

## Quy định chung cho AGENT

- Làm việc trên nhánh `feature/3d-lab`. Trước khi sửa, chạy `git status --short --branch`, `git branch --show-current` và đọc các tài liệu Day 1/Day 2 liên quan đang có trong repo. Không reset, stash, checkout ghi đè hoặc xóa thay đổi của người dùng. Nếu không đúng nhánh, báo và dừng trước khi sửa.
- Kiểm tra code thật và xác định file, API, test runner, experiment ID, object ID, action ID đang dùng. Ưu tiên cấu trúc hiện tại; các tên interface đề xuất dưới đây không bắt buộc nếu repo có API tương đương. Không tự bịa action, kết quả kiểm thử hay đường dẫn. Nếu thiếu nền tảng, báo rõ blocker.
- Giữ nguyên thực hành 2D, chế độ xem trước 3D, route, authentication, CSRF, API, cơ chế attempt/resume và chấm điểm hiện có. Tái sử dụng scene engine, thư viện mô hình, manifest/anchors Day 1; không xây phòng lab đi lại kiểu game, không thay công nghệ hoặc thêm dependency không cần thiết.
- Chỉ làm các task thuộc phase này; không tự chạy phase tiếp theo. Không tự commit, push, merge, deploy hoặc sửa dữ liệu production. Không ghi secret/URI vào log hay tài liệu. Kiểm thử persistence bằng môi trường dev/test được phép; nếu chưa có, ghi NOT RUN.
- Trước khi kết luận DONE: chạy test liên quan và regression hiện có bằng lệnh thật của repo; kiểm tra diff, lỗi console khi có thể; ghi lệnh và kết quả thật (PASS/FAIL/NOT RUN). Không tuyên bố DONE khi tiêu chí bắt buộc chưa đạt. Không bỏ/skip test để đạt PASS.

## Danh sách task

### D2-P09-T01 — Audit và baseline kiểm thử
- [ ] Xác minh branch, trạng thái Git, scope diff so với base phù hợp; đọc báo cáo P01–P08, inventory, test scripts và hướng dẫn chạy app thật.
- [ ] Chọn môi trường local/dev/test không phá dữ liệu; ghi version/cấu hình cần thiết nhưng không ghi secret.
- [ ] Chạy build/lint/typecheck (nếu repo có), suite JS/frontend, Python/backend và integration hiện có; ghi command, số lượng PASS/FAIL/SKIP/NOT RUN thật.

### D2-P09-T02 — End-to-end thực hành 3D trên cả 10 lab
- [ ] Với từng lab ID thật trong ma trận P08, chạy từ chọn chế độ 3D đến hoàn thành mọi bước bắt buộc; kiểm tra thao tác, feedback, effect, step và kết quả.
- [ ] Chạy ít nhất một kịch bản sai thực tế cho mỗi lab; kiểm tra thứ tự bước, retry/reset, không tạo điểm hoặc action trùng; đối chiếu flow 2D tương đương.
- [ ] Kiểm tra chuyển chế độ 2D ↔ 3D giữa chừng và resume theo state/attempt; dùng browser thực tế hoặc browser automation có evidence, không thay bằng đọc source rồi suy diễn PASS.
- [ ] Lưu bảng theo từng lab: happy path | wrong action | parity | mode switch | resume | console | status. Thêm cột phù hợp với contract thật nếu cần.

### D2-P09-T03 — Tài khoản, persistence và độ tin cậy
- [ ] Kiểm tra guest và student theo chính sách hiện có; xác minh role, CSRF/auth, không truy cập/ghi attempt người khác theo cơ chế test phù hợp.
- [ ] Dùng DB dev/test được phép kiểm tra attempt, action logs, snapshot, score, history và resume (theo collection/contract hiện có); không ghi DB production.
- [ ] Kiểm tra double click/drop, nhiều request, lỗi mạng, retry, reload và stale response; không tạo attempt/action ngoài ý muốn hoặc làm mất tiến trình.
- [ ] Xác nhận preview, orbit, hover, scene hydration không sinh action nghiệp vụ.

### D2-P09-T04 — Browser, resource và fallback
- [ ] Kiểm tra WebGL/camera, canvas resize, nhiều góc camera, rời lab, vào lại và chuyển qua nhiều lab liên tiếp; theo dõi console errors/unhandled rejections.
- [ ] Kiểm tra cleanup pointer/listener, animation loop, controls, renderer/material ownership; dùng quan sát công cụ phù hợp, không tuyên bố tuyệt đối không leak nếu chưa đo.
- [ ] Kiểm tra lỗi tải model/WebGL không hỗ trợ và fallback 2D, giữ state; kiểm tra trình duyệt/môi trường dự án hỗ trợ thực tế, không tuyên bố hỗ trợ thiết bị chưa test.

### D2-P09-T05 — Sửa lỗi và chạy lại
- [ ] Phân loại lỗi blocker/major/minor; sửa lỗi Day 2 trong phạm vi và thêm regression test khi phù hợp.
- [ ] Không xóa feature/test, không nới validation, không thay rubric để làm test PASS; ghi lỗi còn lại và ảnh hưởng.
- [ ] Chạy lại các test bị ảnh hưởng, suite bắt buộc, kịch bản browser liên quan; kiểm tra `git diff --check` và `git status --short --branch`.

### D2-P09-T06 — Báo cáo nghiệm thu và bàn giao
- [ ] Tổng hợp trạng thái từng phase, ma trận 10 lab, thống kê test thật, môi trường, file thay đổi, lỗi và giới hạn kiểm chứng.
- [ ] Đưa kết luận `READY` hoặc `NOT READY` cho review/merge; nêu rõ điều kiện chưa đạt. Lưu evidence theo quy ước repo, không tự merge/push/deploy.
- [ ] Đề xuất lệnh Git hoặc bước review tiếp theo nếu phù hợp; không thực thi thay người dùng.

## Tiêu chí nghiệm thu cuối Day 2
- [ ] 10/10 lab thực hành 3D hoàn chỉnh, tất cả happy path và kịch bản sai bắt buộc có bằng chứng PASS.
- [ ] Có lựa chọn 2D/3D, giữ preview và flow cũ; đúng thao tác, feedback, hiệu ứng, thứ tự bước, điểm và hoàn thành.
- [ ] Guest/student, attempt/resume, lưu tiến trình/kết quả và history theo chức năng hiện có đã được kiểm tra thật.
- [ ] Không còn lỗi blocker/major liên quan Day 2; test bắt buộc và regression PASS; lỗi minor còn lại nếu có phải ghi rõ ảnh hưởng.
- [ ] Báo cáo xác nhận phạm vi kiểm thử thực tế, không đánh đồng NOT RUN với PASS. Nếu thiếu browser/DB hoặc bất kỳ tiêu chí bắt buộc nào, kết luận NOT READY và không tuyên bố DONE.

**Không làm:** triển khai production, merge `main`, refactor lớn không liên quan hoặc sửa dữ liệu thật. Quyết định merge/deploy thuộc người dùng.

## Báo cáo bắt buộc khi kết thúc

Trả lời theo mẫu sau, không chỉ nói “đã hoàn thành”:

```text
PHASE: 3D-D2-P09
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

**Phase tiếp theo:** Không có phase Day 2 tiếp theo; bàn giao người dùng review.
