# Roadmap và chỉ mục task BioLab

Thời gian là dự kiến, không phải cam kết. Có thể giao task hoặc phase; khi giao phase, thực hiện tuần tự theo AGENTS.md. Chạy theo dependencies; optional không tự chạy. Sau từng phase chỉ chuyển nếu gate đạt. Trạng thái động ở [STATUS.md](STATUS.md).

## Phase 01 — Giao diện và nền tảng (Tuần 1)

Gate: P01-04 (sau P01-03): app shell/catalog và Vercel local build/dev/static smoke + Atlas development ping; remote preview ghi riêng khi được phép. Chưa simulation/persistence nghiệp vụ.

| Task | Nhiệm vụ | Phụ thuộc |
|---|---|---|
| [P01-01](../tasks/P01-01-bootstrap.md) | Khởi tạo repo và Flask tối thiểu | — |
| [P01-02](../tasks/P01-02-catalog.md) | Catalog nội dung và API đọc thí nghiệm | P01-01 |
| [P01-03](../tasks/P01-03-app-shell.md) | Giao diện trang chủ, thư viện, lab shell | P01-02 |
| [P01-04](../tasks/P01-04-platform-probe.md) | Kiểm chứng Vercel/Flask/static và Atlas development | P01-03 |

## Phase 02 — Simulation Engine và 3 lab 2D (Tuần 2–3)

Gate: P02-07: 3 lab guest chạy, shared fixtures JS xanh.

| Task | Nhiệm vụ | Phụ thuộc |
|---|---|---|
| [P02-01](../tasks/P02-01-simulation-engine.md) | Simulation Engine JS và transport local | P01-03, P01-04 |
| [P02-02](../tasks/P02-02-onion-rules.md) | Reducer JS biểu bì hành và fixture chuẩn | P02-01 |
| [P02-03](../tasks/P02-03-onion-view.md) | Phòng thực hành biểu bì hành 2D | P02-02 |
| [P02-04](../tasks/P02-04-photosynthesis-rules.md) | Reducer JS quang hợp và fixture | P02-03 |
| [P02-05](../tasks/P02-05-photosynthesis-view.md) | UI quang hợp và Chart.js | P02-04 |
| [P02-06](../tasks/P02-06-germination-rules.md) | Reducer JS nảy mầm và fixture | P02-05 |
| [P02-07](../tasks/P02-07-germination-view.md) | UI nảy mầm và nghiệm thu 3 lab local | P02-06 |

## Phase 03 — Backend, MongoDB Atlas và lưu thực hành (Tuần 4)

Gate: P03-07: auth, Python parity, attempt logs/score, resume; guest vẫn local.

| Task | Nhiệm vụ | Phụ thuộc |
|---|---|---|
| [P03-01](../tasks/P03-01-database.md) | MongoDB connection manager, config và readiness | P02-07, P01-04 |
| [P03-01a](../tasks/P03-01a-schema-index-seed.md) | Core BSON validators, indexes và seed an toàn | P03-01 |
| [P03-01b](../tasks/P03-01b-repositories.md) | Core PyMongo repositories, ID/Date mapping và catalog | P03-01a |
| [P03-02](../tasks/P03-02-auth-api.md) | Session, CSRF, xác thực và role | P03-01b |
| [P03-03](../tasks/P03-03-python-engine-onion.md) | Python reducer nền và parity biểu bì hành | P03-02 |
| [P03-04](../tasks/P03-04-python-engine-other.md) | Parity quang hợp và nảy mầm trên Python | P03-03 |
| [P03-05](../tasks/P03-05-attempts-api.md) | API thực hành, action logs và chấm điểm server | P03-04 |
| [P03-06](../tasks/P03-06-auth-ui.md) | Giao diện tài khoản và API client CSRF | P03-05 |
| [P03-07](../tasks/P03-07-attempts-ui.md) | HttpTransport, resume và lịch sử thực hành | P03-06 |

## Phase 04 — Mở rộng phòng thí nghiệm

Theo D24, thay Phase4 LMS; đủ 10 lab/4 khối. Làm lần lượt, checkpoint sau từng task; P04-08 là gate Atlas/browser/regression thật.

| Task | Nhiệm vụ | Phụ thuộc |
|---|---|---|
| [P04-01](../tasks/P04-01-audit.md) | Audit hệ thống và thiết kế danh sách thí nghiệm | P03-07 |
| [P04-02](../tasks/P04-02-shared-components.md) | Mở rộng component và Simulation Engine | P04-01 |
| [P04-03](../tasks/P04-03-grade06.md) | Hoàn thiện thí nghiệm khối 6 | P04-02 |
| [P04-04](../tasks/P04-04-grade07.md) | Hoàn thiện thí nghiệm khối 7 | P04-03 |
| [P04-05](../tasks/P04-05-grade08.md) | Hoàn thiện thí nghiệm khối 8 | P04-04 |
| [P04-06](../tasks/P04-06-grade09.md) | Hoàn thiện thí nghiệm khối 9 | P04-05 |
| [P04-07](../tasks/P04-07-library.md) | Experiment Library và bộ lọc theo khối lớp | P04-06 |
| [P04-08](../tasks/P04-08-integration.md) | Database integration, regression testing và nghiệm thu | P04-07 |

Phase4 LMS cũ: **DEFERRED**, tài liệu ở [archive/lms](../tasks/archive/lms/). ID cũ dùng tiền tố LMS khi ghi STATUS để tránh nhầm P04 mới. Không phục hồi/xóa các file task khác đã bị xóa trước phiên.

## Phase 05 — 3D và trợ lý (Tuần 6–7)

Gate: P05-02: viewer + rule-based; P05-03 tùy chọn, không chặn Phase 06.

| Task | Nhiệm vụ | Phụ thuộc |
|---|---|---|
| [P05-01](../tasks/P05-01-plant-cell-3d.md) | Viewer tế bào thực vật 3D và Blender workflow | P04-08 |
| [P05-02](../tasks/P05-02-rule-assistant.md) | Trợ lý rule-based theo ngữ cảnh | P05-01 |
| [P05-03](../tasks/P05-03-llm-optional.md) | LLM API có kiểm soát (tùy chọn) | P05-02 |

## Phase 06 — Kiểm thử, deploy-ready và bàn giao (Tuần 8)

Gate: P06-03: test/release docs cho Vercel/Atlas; remote redeploy persistence/restore và school-ready chỉ khi xác minh. Local deploy-ready không đồng nghĩa production-ready.

| Task | Nhiệm vụ | Phụ thuộc |
|---|---|---|
| [P06-01](../tasks/P06-01-hardening.md) | Kiểm thử hồi quy và hardening bảo mật | P05-02 |
| [P06-02](../tasks/P06-02-vercel-deployment.md) | Cấu hình Vercel, Atlas persistence và deployment checklist | P06-01 |
| [P06-03](../tasks/P06-03-release-handoff.md) | Bàn giao phiên bản và tài liệu demo | P06-02 |

## Backlog tùy chọn — Mở rộng sau MVP (ID P07 giữ nguyên)

Gate: P07-01: chỉ lập spec/task Mendel khi được duyệt.

| Task | Nhiệm vụ | Phụ thuộc |
|---|---|---|
| [P07-01](../tasks/P07-01-genetics-plan.md) | Đặc tả chi tiết Mendel và chia task mở rộng | P06-03 |

## Phạm vi hiện hành

Phase4 có 8 task bắt buộc theo bảng trên. Phase5–7 chưa được giao, các task OPTIONAL giữ nguyên; số lượng roadmap cũ không còn áp dụng cho Phase4 mới. DOC-ARCH-01 là task tài liệu đã hoàn tất.
