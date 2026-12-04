# BioLab | 3D-D2-P01 — Xây dựng 3D Interaction Engine

**Dự án:** BioLab · **Giai đoạn:** Day 2 – Thực hành 3D

**Nhánh:** `feature/3d-lab` · **Trạng thái ban đầu:** PENDING

**Chỉ thị cho AGENT:** Đọc file này, xác minh tiền điều kiện, triển khai đúng các task theo thứ tự và trả báo cáo nghiệm thu. Đây là kế hoạch triển khai, không phải báo cáo công việc đã hoàn thành.

## Mục tiêu

Tạo nền tảng tương tác dùng chung, tách biệt khỏi scene rendering và logic nghiệp vụ. Engine có vòng đời, registry vật thể, trạng thái tương tác và hợp đồng sự kiện rõ ràng để P02–P06 triển khai lần lượt. Chưa mở chế độ thực hành cho học sinh.

**Đầu vào:** nhánh Day 1, scene engine và thư viện assets 3D. Day 1 từng báo cáo API `createSceneEngine`, `mountContent`, `resetCamera`, `resize`, `dispose` và vùng mã `public/js/simulation3d/`; AGENT phải đối chiếu lại với checkout hiện tại trước khi sử dụng.

**Đầu ra:** interaction core có thể mount/unmount an toàn, tài liệu hợp đồng và kiểm thử nền tảng.

## Quy định chung cho AGENT

- Làm việc trên nhánh `feature/3d-lab`. Trước khi sửa, chạy `git status --short --branch`, `git branch --show-current` và đọc các tài liệu Day 1/Day 2 liên quan đang có trong repo. Không reset, stash, checkout ghi đè hoặc xóa thay đổi của người dùng. Nếu không đúng nhánh, báo và dừng trước khi sửa.
- Kiểm tra code thật và xác định file, API, test runner, experiment ID, object ID, action ID đang dùng. Ưu tiên cấu trúc hiện tại; các tên interface đề xuất dưới đây không bắt buộc nếu repo có API tương đương. Không tự bịa action, kết quả kiểm thử hay đường dẫn. Nếu thiếu nền tảng, báo rõ blocker.
- Giữ nguyên thực hành 2D, chế độ xem trước 3D, route, authentication, CSRF, API, cơ chế attempt/resume và chấm điểm hiện có. Tái sử dụng scene engine, thư viện mô hình, manifest/anchors Day 1; không xây phòng lab đi lại kiểu game, không thay công nghệ hoặc thêm dependency không cần thiết.
- Chỉ làm các task thuộc phase này; không tự chạy phase tiếp theo. Không tự commit, push, merge, deploy hoặc sửa dữ liệu production. Không ghi secret/URI vào log hay tài liệu. Kiểm thử persistence bằng môi trường dev/test được phép; nếu chưa có, ghi NOT RUN.
- Trước khi kết luận DONE: chạy test liên quan và regression hiện có bằng lệnh thật của repo; kiểm tra diff, lỗi console khi có thể; ghi lệnh và kết quả thật (PASS/FAIL/NOT RUN). Không tuyên bố DONE khi tiêu chí bắt buộc chưa đạt. Không bỏ/skip test để đạt PASS.

## Danh sách task

### D2-P01-T01 — Audit nền tảng Day 1
- [ ] Xác định adapter gắn scene vào từng lab, cách bật preview, renderer/camera/controls, asset factories, manifest, anchors, cách dispose và quy trình test hiện có.
- [ ] Lập inventory toàn bộ lab hiện có: ID thật, preview, model, anchors, trạng thái 2D; đối chiếu mục tiêu 10 lab, ghi thiếu hoặc chênh lệch nếu có.
- [ ] Xác định điểm nối với controller/reducer/transport hiện có; phân biệt state hiển thị 3D và state nghiệp vụ, không sửa backend ở task này.
- [ ] Ghi mapping cùng đường dẫn/biểu tượng mã nguồn thực tế vào tài liệu evidence theo quy ước repo.

### D2-P01-T02 — Thiết kế hợp đồng Interaction Engine
- [ ] Tạo module dùng chung trong cấu trúc 3D hiện có; quy định dependency đầu vào scene, camera, DOM element, controls và adapter.
- [ ] Thiết kế API tương đương `mount`, `registerInteractable`, `unregisterInteractable`, `getState`, `reset`, `dispose`; chọn tên khớp repo.
- [ ] Registry dùng ID ổn định, metadata về khả năng select/drag, ownership và tham chiếu model; không giả định mọi mesh đều tương tác được.
- [ ] Định nghĩa hợp đồng sự kiện/intent cho select, drag, drop, cancel; có schema tài liệu, không phát nghiệp vụ giả.

### D2-P01-T03 — Vòng đời và state machine
- [ ] Tách trạng thái tương tác `idle`, `selected`, `dragging` (hoặc tên tương đương); quy định chuyển trạng thái và reset hợp lệ.
- [ ] Hỗ trợ mount/unmount nhiều lần, xóa registry, dọn listener, khôi phục controls và hủy thao tác khi đổi lab/mode.
- [ ] Tránh đăng ký listener trùng, tránh nhiều engine cùng điều khiển một canvas; engine không tự dispose tài nguyên thuộc scene engine.

### D2-P01-T04 — Integration harness tối thiểu
- [ ] Kết nối core vào scene/adapter qua điểm mở rộng có kiểm soát; sử dụng fixture hoặc harness dev thay vì bật practice công khai.
- [ ] Chứng minh đăng ký vật thể, truy vấn ID, reset và dispose hoạt động với scene mẫu.
- [ ] Preview và 2D phải giữ hành vi cũ; không tạo thêm attempt hoặc network request từ engine.

### D2-P01-T05 — Kiểm thử và tài liệu
- [ ] Test registry, ID trùng/không tồn tại, chuyển trạng thái, reset, mount lại và dispose lặp.
- [ ] Test cleanup khi rời lab; xác nhận scene/controls không bị phá hủy bởi core.
- [ ] Chạy regression phù hợp; ghi ví dụ dùng API và đường dẫn module thực tế để P02 dùng tiếp.

## Tiêu chí nghiệm thu
- [ ] Có interaction core dùng chung, API và state contract được ghi rõ, không phụ thuộc vào một lab cụ thể.
- [ ] Mount/unmount/reset không tạo lỗi hoặc leak listener quan sát được trong test.
- [ ] Có inventory và mapping integration đã xác minh từ repo.
- [ ] 2D/preview hoạt động như trước; các test bắt buộc PASS.

**Không làm:** raycasting thật, kéo thả thật, snap, hiệu ứng, chấm điểm hay hoàn thiện lab. Các phase sau phụ thuộc vào contract ổn định ở P01.

## Báo cáo bắt buộc khi kết thúc

Trả lời theo mẫu sau, không chỉ nói “đã hoàn thành”:

```text
PHASE: 3D-D2-P01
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

**Phase tiếp theo:** D2-P02
