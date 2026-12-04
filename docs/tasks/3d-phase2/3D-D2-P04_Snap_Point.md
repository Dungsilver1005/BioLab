# BioLab | 3D-D2-P04 — Snap Point – gắn dụng cụ vào đúng vị trí

**Dự án:** BioLab · **Giai đoạn:** Day 2 – Thực hành 3D

**Nhánh:** `feature/3d-lab` · **Trạng thái ban đầu:** PENDING

**Chỉ thị cho AGENT:** Đọc file này, xác minh tiền điều kiện, triển khai đúng các task theo thứ tự và trả báo cáo nghiệm thu. Đây là kế hoạch triển khai, không phải báo cáo công việc đã hoàn thành.

## Mục tiêu

Nhận biết vị trí đích hợp lệ về mặt hình học, ghép dụng cụ đúng anchor và tạo intent chuẩn cho P06. Học sinh được chỉ dẫn khi đưa dụng cụ gần đích; điều kiện khoa học và thứ tự bước vẫn do reducer hiện có quyết định.

**Tiền điều kiện:** D2-P03 DONE, manifest và anchors Day 1 được xác minh; drag controller cung cấp drop candidate.

**Đầu ra:** snap resolver dùng chung, cấu hình anchor theo lab, feedback và hợp đồng action intent.

## Quy định chung cho AGENT

- Làm việc trên nhánh `feature/3d-lab`. Trước khi sửa, chạy `git status --short --branch`, `git branch --show-current` và đọc các tài liệu Day 1/Day 2 liên quan đang có trong repo. Không reset, stash, checkout ghi đè hoặc xóa thay đổi của người dùng. Nếu không đúng nhánh, báo và dừng trước khi sửa.
- Kiểm tra code thật và xác định file, API, test runner, experiment ID, object ID, action ID đang dùng. Ưu tiên cấu trúc hiện tại; các tên interface đề xuất dưới đây không bắt buộc nếu repo có API tương đương. Không tự bịa action, kết quả kiểm thử hay đường dẫn. Nếu thiếu nền tảng, báo rõ blocker.
- Giữ nguyên thực hành 2D, chế độ xem trước 3D, route, authentication, CSRF, API, cơ chế attempt/resume và chấm điểm hiện có. Tái sử dụng scene engine, thư viện mô hình, manifest/anchors Day 1; không xây phòng lab đi lại kiểu game, không thay công nghệ hoặc thêm dependency không cần thiết.
- Chỉ làm các task thuộc phase này; không tự chạy phase tiếp theo. Không tự commit, push, merge, deploy hoặc sửa dữ liệu production. Không ghi secret/URI vào log hay tài liệu. Kiểm thử persistence bằng môi trường dev/test được phép; nếu chưa có, ghi NOT RUN.
- Trước khi kết luận DONE: chạy test liên quan và regression hiện có bằng lệnh thật của repo; kiểm tra diff, lỗi console khi có thể; ghi lệnh và kết quả thật (PASS/FAIL/NOT RUN). Không tuyên bố DONE khi tiêu chí bắt buộc chưa đạt. Không bỏ/skip test để đạt PASS.

## Danh sách task

### D2-P04-T01 — Audit anchor và mapping đích
- [ ] Đọc anchors/manifest thật; xác định source object ID, target object/anchor ID, tọa độ local/world, orientation, threshold và điều kiện chiếm chỗ về mặt hình học.
- [ ] Lập bảng mapping cho pilot biểu bì hành dựa trên inventory thật; kiểm tra các dụng cụ đã báo cáo từ Day 1 như microscope, glass-slide, cover-slip, tweezers, dropper, onion-sample, onion-bulb.
- [ ] Chỉ thêm anchor còn thiếu khi có cơ sở từ scene/2D; không giả định action ID chưa xác minh.

### D2-P04-T02 — Snap resolver và chọn candidate
- [ ] Tính khoảng cách theo world coordinates; lọc target đúng loại, enabled và khả năng tương thích về hình học.
- [ ] Hỗ trợ tolerance theo anchor, ưu tiên đích xác định và tie-break ổn định khi nhiều anchor gần nhau; phân biệt vị trí thả với điểm cầm.
- [ ] Tính transform/orientation đích và chuyển về local của object parent đúng cách.
- [ ] Giữ geometry rule độc lập với logic thứ tự thí nghiệm.

### D2-P04-T03 — Snap feedback và trạng thái provisional
- [ ] Highlight target khi gần/đủ điều kiện; xóa feedback khi rời vùng, đổi target, cancel hoặc dispose.
- [ ] Khi drop phù hợp, tạo intent chứa source ID, target ID, anchor ID và thông tin cần thiết; hiển thị snap tạm trong harness.
- [ ] Khi thả sai vị trí, rollback hoặc giữ transform theo policy đã tài liệu hóa; không tự đánh dấu đúng/sai nghiệp vụ.
- [ ] Định nghĩa commit/rollback hooks để P06 xác nhận kết quả reducer; không giữ snap trái với state authoritative.

### D2-P04-T04 — Tích hợp và test pilot geometry
- [ ] Chứng minh ít nhất các cặp source/target cần thiết đã xác minh của pilot có resolver hoạt động; không yêu cầu hoàn thành quy trình thí nghiệm ở phase này.
- [ ] Test ngoài tolerance, sai loại, hai target gần nhau, transform parent, target disabled/occupied theo policy và target di chuyển nếu có.
- [ ] Test rollback khi intent bị từ chối trong harness, tránh phát intent trùng, cleanup khi đổi lab.

### D2-P04-T05 — Tài liệu và regression
- [ ] Ghi bảng anchor ID thật, source/target, tolerance và cách bổ sung anchor cho lab khác; mô tả policy với action không cần snap.
- [ ] Chạy test và kiểm tra browser trường hợp đúng/sai hình học; lưu bằng chứng theo quy ước repo.

## Tiêu chí nghiệm thu
- [ ] Resolver phân biệt đúng đích hợp lệ/không hợp lệ về mặt hình học, chọn ổn định, snap transform chính xác.
- [ ] Feedback rõ, rollback an toàn, không coi snap là thành công nghiệp vụ.
- [ ] Mapping pilot và hợp đồng intent đủ để P06 nối reducer mà không đoán ID.
- [ ] Test bắt buộc PASS; không hồi quy 2D/preview.

**Không làm:** tự chấm điểm, tạo rule thứ tự mới, gọi API hoặc hoàn thiện các lab còn lại.

## Báo cáo bắt buộc khi kết thúc

Trả lời theo mẫu sau, không chỉ nói “đã hoàn thành”:

```text
PHASE: 3D-D2-P04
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

**Phase tiếp theo:** D2-P05
