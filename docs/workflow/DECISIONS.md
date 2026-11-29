# Quyết định thiết kế BioLab

## Hiệu lực và audit 2026-11-29

Người dùng yêu cầu rõ việc đổi stack và đồng bộ tài liệu trong DOC-ARCH-01. Đây là phê duyệt thay lựa chọn công nghệ, không phải phê duyệt deploy, tạo cloud resource hoặc chạy task coding. Thư mục thực tế là `docs/`; tại audit chỉ có Markdown, không có `.git`, code/test hay coding task DONE. Không cần migration dữ liệu hiện hữu; giữ ID task và trạng thái coding ban đầu.

Danh sách audit/sửa: README, AGENTS; specs 00 mục 5–7, 01 A/D, 02, 04–08; spec 03 chỉ làm rõ slug/transaction; tasks Phase 01–06 có path/storage/deploy liên quan; workflow CODEX_WORKFLOW/ROADMAP/STATUS/HANDOFF. Ba đặc tả thí nghiệm MVP bảo toàn. Không có `.docs/` để đồng bộ.

## Quyết định hiện hành

| ID / ngày | Trạng thái | Quyết định / tác động |
|---|---|---|
| D15 / 2026-11-29 | APPROVED — yêu cầu người dùng | MongoDB Atlas + PyMongo, Vercel cho frontend và Flask. Thay phần storage D08 và toàn bộ D12; giữ cookie/CSRF/CLI/ACL. Database logic biolab, môi trường dùng tên riêng. Không React/Next.js/Node backend/FastAPI. |
| D16 / 2026-11-29 | PROPOSED — thiết kế DOC-ARCH-01 | public/ cho static; root app.py export app, backend/app.py là factory; thay D03 về static. Catalog read-only đến Phase 03; P01-04 probe Atlas không ghi. Specs 02/08, tasks P01/P06 chịu ảnh hưởng. |
| D17 / 2026-11-29 | PROPOSED — thiết kế DOC-ARCH-01 | ObjectId nội bộ; API string 24 hex, experiment_id công khai vẫn slug; Date UTC. Steps nhúng bounded; logs/enrollment/result tham chiếu riêng. Specs 04–06, repository/API tests kiểm chứng mapping. |
| D18 / 2026-11-29 | PROPOSED — thiết kế DOC-ARCH-01 | Action dùng multi-document transaction + CAS last_seq, unique attempt/seq và exact replay. Bắt buộc replica set hỗ trợ transaction; fake DB không đủ chứng minh atomicity. Không fallback ghi thiếu atomicity. P03-01a/b, P03-05 có integration gate. |
| D19 / 2026-11-29 | PROPOSED — thiết kế DOC-ARCH-01 | Tách Development/Testing/Preview/Production, seed/index ngoài request/build; deny production mặc định. Tái sử dụng MongoClient theo instance; không lưu state/quota authoritative trong RAM/local disk. Specs 02/04/08. |
| D20 / 2026-11-29 | PROPOSED — thiết kế DOC-ARCH-01 | P01-04 kiểm chứng Vercel/Atlas sớm; P03-01 infrastructure, P03-01a schema/index/seed, P03-01b repositories. Sáu phase chính, 31 task coding chính + 2 optional; Mendel là backlog tùy chọn. Thay số lượng D14; graph ở ROADMAP/STATUS. |
| D21 / 2026-11-29 | APPROVED — người dùng trả lời trong phiên Phase 2 | Cho phép triển khai và kiểm thử Phase 2 local, hoãn gate Vercel của P01-04. P01-04 giữ BLOCKED, không coi gate đã PASS. Ngoại lệ chỉ áp dụng Phase 2; không đổi luật reducer/API/scoring, không Phase 3, cloud provisioning, deploy, commit/push. |

D22 / 2026-11-29 — **APPROVED**, người dùng xác nhận trong phiên Phase 3: mở rộng ngoại lệ hoãn gate Vercel P01-04 cho Phase 3 local; P01-04 giữ BLOCKED. Vẫn bắt buộc integration Atlas/transaction thật và dependency nội bộ Phase 3. Dùng cluster development hiện có, không đổi luật Phase 2, không ghi production, không tạo cluster/deploy/commit/push, không Phase 4–6. Credential nhập ẩn qua terminal cục bộ.

D23 / 2026-11-29 — **APPROVED**, người dùng xác nhận sau kiểm tra quyền Atlas thật: cho dùng credential hiện có có quyền rộng hơn DB test trong Phase 3 local; test chỉ ghi `biolab_test_p03_20261129`, app/seed chỉ ghi `biolab_dev`, không production. Ngoại lệ thay yêu cầu credential chỉ có quyền DB test ở 04-DATABASE A2 trong đúng phiên local này; vẫn bắt buộc guard namespace, integration/transaction thật, không Vercel/deploy/cluster mới. Opt-in `BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION=true` chỉ được chấp nhận cho DB test cố định trên local, không phải miễn guard production hoặc thay policy vận hành thật.

PROPOSED ghi chi tiết thiết kế đề xuất trong lần cập nhật tài liệu này; không tuyên bố người dùng duyệt riêng từng chi tiết hoặc đã có code/test. Luật reducer, scoring và nghiệp vụ từ D02/D05–07/D09–11/D13 giữ nguyên.

## Nguồn chính thức và điều cần xác minh

Đã đọc online ngày 2026-11-29:

- [Vercel Flask](https://vercel.com/docs/frameworks/backend/flask): root app.py export Flask app; public/** do CDN phục vụ, không dựa Flask static_folder trên cloud; Flask thành một Function. Cơ sở D16, chưa phải kết quả deploy BioLab.
- [Vercel Static IPs](https://vercel.com/docs/networking/static-ips), [Atlas IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/): egress mặc định động; chọn network policy phù hợp plan trước production, không bật dịch vụ trả phí trong task docs.
- [PyMongo transactions](https://www.mongodb.com/docs/languages/python/pymongo-driver/current/crud/transactions/): callback có thể chạy lại; client có thể tái sử dụng. Cơ sở D18; không side effect bên ngoài trong callback.

Chưa xác minh thực thi: routing/static/vendor build trên Vercel (P01-04, P06-02); runtime/CLI/dependency phiên bản cụ thể; Atlas credential/network/transaction topology và pool khi scale; restore/rollback/redeployment persistence; rate-limit nhiều instance. Gate tương ứng phải ghi NOT RUN/BLOCKED khi thiếu điều kiện; không claim production-ready. Network policy/plan/cost cần chủ repo chọn trước cloud; không mặc định 0.0.0.0/0.

## Lịch sử starter — đã bị thay thế ở các phần ghi trên

Các mặc định dưới đây được đề xuất để các phiên Codex không phải tự quyết lại. Chủ repo có thể duyệt hoặc sửa trước khi coding. Không xem đây là bằng chứng đã xây dựng/kiểm thử sản phẩm.

| ID | Quyết định | Lý do / tác động |
|---|---|---|
| D01 | Tên BioLab, repo `biolab`; giao diện tiếng Việt | Theo tên người dùng chọn; không dùng BioLab360 |
| D02 | MVP gồm biểu bì hành, quang hợp, nảy mầm; Mendel sau MVP | Tập trung 3 mẫu tương tác khác nhau; genetics.js chỉ xuất hiện nếu duyệt |
| D03 | Flask serve frontend + catalog ngay Phase 01, chưa DB | Cùng origin, không copy catalog, phase 03 bổ sung nghiệp vụ/persistence |
| D04 | SPA hash router, ES modules; npm/Node chỉ tooling/test/vendor | Không thêm framework; Chart.js/Three.js qua npm, esbuild bundle vendor cục bộ, lockfile |
| D05 | FSM + rule-based deterministic, JS local và Python authoritative cùng fixture | Guest không cần login; student server chấm điểm, tránh client tampering |
| D06 | Version v1; JSON content → DB seed; không tự đổi luật có attempt | Bảo toàn dữ liệu và ổn định hợp đồng giữa phiên |
| D07 | Điểm quy trình 100 trừ 5 mỗi domain rejection, min 0; chỉ khi completed; quiz riêng | Công thức minh bạch, dễ test; mức phạt là mặc định đề xuất cần giáo viên duyệt |
| D08 | SQLite, cookie session + CSRF, teacher CLI, class join code; practice riêng tư | Ít dữ liệu học sinh, cách ly quyền lớp; không public ranking |
| D09 | Report text, quiz MCQ, teacher dashboard latest attempt + lịch sử/CSV | Phạm vi MVP đủ vòng học; không AI tự chấm kết luận |
| D10 | 3D một tế bào thực vật khái quát, Blender nếu môi trường có; SVG fallback | Không trộn với tiêu bản hành; nếu Blender thiếu cần chấp nhận baseline hoặc bổ sung sau |
| D11 | Rule-based assistant mặc định; LLM tùy chọn, disabled, phi cá nhân | Không cần chi phí/secret, phù hợp đối tượng trẻ; provider cần duyệt riêng |
| D12 | Render 1 instance SQLite persistent disk nếu có; ephemeral chỉ demo | Giữ stack người dùng chọn; persistent disk cần phê duyệt chi phí, chưa triển khai |
| D13 | Mô hình định tính + số giả lập có nhãn, grade mapping dự kiến | Không tuyên bố thực nghiệm; giáo viên review trước khi dùng lớp thật |
| D14 | 8 tuần dự kiến, 28 task chính + 2 tùy chọn; task DONE cần AC/test thật | Không nạp cả phase vào context; tách fix tasks nếu phát sinh |

Khi thay đổi: bổ sung ID/date, lý do, các file/spec/task/test bị ảnh hưởng, trạng thái `PROPOSED` hoặc `APPROVED` (chỉ người dùng phê duyệt). Không tự coi đề xuất là đã duyệt. Ưu tiên contract ổn định, không tự tăng scope.

## D24 / 2026-11-29 — APPROVED, yêu cầu Phase 4 mới
Người dùng thay Phase4 LMS bằng 7 lab mới, tổng đúng 10 lab cho khối 6–9. LMS cũ DEFERRED và giữ archive. Triển khai local lần lượt P04-01–08 trong phiên; giữ stack/3 lab v1, API attempts/score/transaction, không production/deploy/commit/push. P01-04 Vercel vẫn BLOCKED; yêu cầu local này không nghiệm thu Vercel. Chọn 7 lab và additive metadata theo PHASE04_AUDIT; không mở rộng OPTIONAL Mendel/Phase5–7.

## D25 / 2026-11-29 — APPROVED, trả lời người dùng trong phiên Phase 4
Mở rộng D23 cho Phase4 local: dùng credential hiện có, test chỉ biolab_test_p03_20261129, app/seed chỉ biolab_dev, explicit opt-in và guard production/hosted giữ nguyên. Không đổi policy production, không cấp quyền rộng/network/resource mới. Gate Atlas thật vẫn bắt buộc.
