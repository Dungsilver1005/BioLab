# DOC-ARCH-01 — Báo cáo cập nhật và kiểm tra tài liệu

Ngày thực hiện: 2026-11-29. Phạm vi: tài liệu; không mã ứng dụng, cloud resource, commit/push hoặc deployment. Thư mục thực tế: docs/, không tạo .docs/. Chưa có task coding DONE.

## Updated files

Các file hiện hữu đã sửa (46 file):

```text
AGENTS.md
README.md
docs/specs/00-PROJECT_REPORT.md
docs/specs/01-PRODUCT_REQUIREMENTS.md
docs/specs/02-ARCHITECTURE.md
docs/specs/03-SIMULATION_CONTRACT.md
docs/specs/04-DATABASE.md
docs/specs/05-API_CORE.md
docs/specs/06-API_EDUCATION.md
docs/specs/07-EXTENSIONS.md
docs/specs/08-QUALITY_DEPLOYMENT.md
docs/specs/experiments/GENETICS.md
docs/tasks/P01-01-bootstrap.md
docs/tasks/P01-02-catalog.md
docs/tasks/P01-03-app-shell.md
docs/tasks/P02-01-simulation-engine.md
docs/tasks/P02-02-onion-rules.md
docs/tasks/P02-03-onion-view.md
docs/tasks/P02-04-photosynthesis-rules.md
docs/tasks/P02-05-photosynthesis-view.md
docs/tasks/P02-06-germination-rules.md
docs/tasks/P02-07-germination-view.md
docs/tasks/P03-01-database.md
docs/tasks/P03-02-auth-api.md
docs/tasks/P03-03-python-engine-onion.md
docs/tasks/P03-04-python-engine-other.md
docs/tasks/P03-05-attempts-api.md
docs/tasks/P03-06-auth-ui.md
docs/tasks/P03-07-attempts-ui.md
docs/tasks/P04-01-classrooms.md
docs/tasks/P04-02-assignments.md
docs/tasks/P04-03-lab-reports.md
docs/tasks/P04-04-quiz.md
docs/tasks/P04-05-teacher-dashboard.md
docs/tasks/P04-06-csv-mvp-gate.md
docs/tasks/P05-01-plant-cell-3d.md
docs/tasks/P05-02-rule-assistant.md
docs/tasks/P05-03-llm-optional.md
docs/tasks/P06-01-hardening.md
docs/tasks/P06-03-release-handoff.md
docs/tasks/P07-01-genetics-plan.md
docs/workflow/CODEX_WORKFLOW.md
docs/workflow/DECISIONS.md
docs/workflow/HANDOFF.md
docs/workflow/ROADMAP.md
docs/workflow/STATUS.md
```

Các file mới: task DOC-ARCH-01, P01-04, P03-01a, P03-01b, task file P06-02 về Vercel và báo cáo này. P06-02 giữ ID, thay tên file để thể hiện deployment mới; mọi link đã đổi. Chi tiết đường dẫn task ở [ROADMAP](ROADMAP.md). Nội dung cũ chỉ giữ trong mục lịch sử [DECISIONS](DECISIONS.md).

README/AGENTS/workflow đồng bộ stack, đường dẫn, cách giao task và trạng thái. Specs 00–02/04–08 đồng bộ kiến trúc/dữ liệu/API/security/deployment. Spec 03 chỉ thêm diễn giải slug/transaction; GENETICS chỉ đổi thuật ngữ seed/schema. Tasks còn lại sửa đường dẫn public, phạm vi, repository/interface, tests hoặc out of scope theo yêu cầu.

## Architecture changes

HTML/CSS/JavaScript → REST cùng origin → Flask routes/services → PyMongo repositories → MongoDB Atlas. Vercel phục vụ frontend public/ qua CDN và Flask Function; root app.py export app, backend/app.py là factory. Không filesystem persistence, không browser→DB. MongoClient reuse theo instance, không giữ tiến độ authoritative trong RAM. Giữ FSM, rule-based, JS/Python parity, Three.js/Blender/Chart.js và AI tùy chọn.

Nguồn chính thức đã kiểm tra online: [Vercel Flask](https://vercel.com/docs/frameworks/backend/flask), [Static IPs](https://vercel.com/docs/networking/static-ips), [Atlas network access](https://www.mongodb.com/docs/atlas/security/ip-access-list/), [PyMongo transactions](https://www.mongodb.com/docs/languages/python/pymongo-driver/current/crud/transactions/). Kiểm tra tài liệu không thay smoke thực thi của BioLab.

## Database changes

10 collections: users, classrooms, enrollments, experiments (steps nhúng), attempts, action_logs, lab_reports, questions, quiz_results, assignments. [Database spec](../specs/04-DATABASE.md) ghi BSON type/required/default/validation/Extended JSON/index/unique/embedding/references/quyền cho từng collection. Internal ObjectId, public experiment slug, BSON Date UTC → REST ISO Z, attempt giữ experiment_version.

Unique username/slug/join code/enrollment/report-per-attempt/question seed key/action sequence; indexes theo student/classroom/experiment/attempt. Multi-document transaction + CAS last_seq giữ attempt/log nguyên tử; exact replay, duplicate races, unknown commit và corruption có quy trình riêng. Không tin điểm/state client, không trả hash/đáp án hoặc nhúng mảng log tăng mãi.

## Task changes

- Thêm P01-04: local Vercel compatibility + Atlas development ping, trước Phase 02.
- P03-01 chỉ connection/config; thêm P03-01a schema/index/seed, P03-01b repositories/serialization; P03-02 phụ thuộc P03-01b.
- Phase 04 giữ lớp/giao bài/report/quiz/dashboard/CSV, đổi persistence sang MongoDB repositories và scope/index phù hợp.
- P06-02 đổi deployment target/file name, giữ ID; local deploy-ready và remote verified là hai gate riêng.
- Giữ sáu phase chính, 31 coding tasks bắt buộc và 2 optional. DOC-ARCH-01 là task tài liệu riêng. P01-01 vẫn là coding task READY duy nhất.

## Validation results

Validation bằng Node script tạm trong phiên: `node "$env:TEMP\biolab-docs-audit.cjs"` (PowerShell; baseline được cấp bằng BIOLAB_DOC_BASELINE). Kiểm tra UTF-8, code fences, JSON examples/BSON IDs/dates, relative links/anchors/context paths/sections, task IDs/dependencies/graph/READY/OPTIONAL, sáu phase, schema coverage, thuật ngữ cũ, secret patterns, phạm vi file và hash baseline.

- Lượt kiểm tra gồm báo cáo cuối: PASS, 56 Markdown, 69 relative links, 13 JSON examples, 34 task IDs, 10 collections; không issue còn lại. Các đường dẫn output tương lai được đối chiếu task tạo và đánh dấu rõ ở CODEX_WORKFLOW, không phải required context/link hỏng.
- Đối chiếu snapshot SHA-256: ba thí nghiệm ONION/PHOTOSYNTHESIS/GERMINATION và experiment index byte-identical; contract mô phỏng chỉ đổi đúng hai câu slug/transaction, không đổi state/action/scoring/fixtures.
- `git status --short`: không chạy được vì thư mục chưa có .git. Dùng snapshot trước sửa và `git diff --no-index` để review; exit 1 của diff thông thường nghĩa có thay đổi.
- Whitespace review dùng `git -c core.autocrlf=false diff --no-index --check <baseline> <workspace>`: PASS, không whitespace diagnostics sau khi sửa trailing spaces/blank EOF ở lượt đầu. Exit 1 trong chế độ no-index có thay đổi; không có thông báo lỗi whitespace. Kết quả cuối cũng ghi trong HANDOFF.
- Không tìm thấy credential/URI thật qua scan mẫu và review; kiểm tra này không phải chứng nhận an ninh sản phẩm.
- Runtime pytest/npm/browser/Vercel deploy/Atlas writes: NOT RUN, chưa có application code/manifests/test suite, ngoài phạm vi tài liệu. Không gắn PASS cho các gate coding này.

## Decisions and blockers

D15 APPROVED theo yêu cầu mới về stack; D16–D20 PROPOSED ghi chi tiết thiết kế để chủ repo review, không giả phê duyệt từng chi tiết. Không blocker tài liệu còn lại sau validation cuối; thiếu Git baseline gốc đã được ghi và đối chiếu snapshot thay thế.

Các điều kiện tương lai chưa xác minh: phiên bản/runtime/build thực thi, account/env/Atlas credential, transaction integration, network policy/plan/cost, restore/redeploy persistence, rate-limit nhiều instances, content review và provider LLM. Không tự mở network rộng/bật paid service hoặc triển khai để gỡ các điều kiện này trong task tài liệu.

## Next task

[P01-01](../tasks/P01-01-bootstrap.md): bootstrap Flask/root entrypoint/public, tooling/test tối thiểu. Đọc đúng context được task chỉ định, kiểm tra môi trường thực tế; không tự làm P01-02 hoặc các task probe/database.
