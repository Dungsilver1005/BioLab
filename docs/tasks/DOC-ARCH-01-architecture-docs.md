# DOC-ARCH-01 — Đồng bộ tài liệu MongoDB Atlas và Vercel

## 1. Mục tiêu và phụ thuộc

Yêu cầu tài liệu riêng của người dùng ngày 2026-11-29; không phải task coding/phase gate. **Dependencies:** Không có. Thay lựa chọn stack cũ theo yêu cầu mới rõ ràng; giữ nghiệp vụ và luật mô phỏng v1.

## 2. Context cần đọc

`AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md`; audit theo từng batch các file ở phần 3, chỉ đọc task/đoạn có ảnh hưởng. Kiểm tra Git trước sửa. Không nạp lịch sử chat hay tất cả specs thí nghiệm.

## 3. Phạm vi

README, AGENTS; specs 00 mục 5–7, 01 A/D, 02, 04–08; workflow CODEX_WORKFLOW/ROADMAP/STATUS/HANDOFF/DECISIONS và mọi task có đường dẫn frontend hoặc hợp đồng lưu trữ/deploy bị ảnh hưởng. Spec 03 chỉ làm rõ slug/transaction, không đổi state/action/điểm. `experiments/GENETICS.md` chỉ thuật ngữ seed/schema.

## 4. Ngoài phạm vi

Không tạo/di chuyển mã nguồn, cấu hình runtime, cloud resource; không deploy, gọi LLM, commit/push hoặc đánh dấu coding task DONE. Không thay luật/số liệu thí nghiệm.

## 5. Yêu cầu thực hiện

1. Batch 1: audit cây tài liệu, trạng thái/mã/test, lưu đối chiếu, ghi quyết định và danh sách file.
2. Batch 2: stack, kiến trúc public, root entrypoint, 10 MongoDB collections, schema/index/quyền.
3. Batch 3: ObjectId/API, atomic action/retry, security/env/serverless; xác minh nguồn Vercel chính thức.
4. Batch 4: đồng bộ tasks theo phase; tách infrastructure/schema/repository, thêm kiểm chứng sớm; giữ ID hiện hữu.
5. Batch 5: đồng bộ README/AGENTS/workflow; giữ sáu phase chính và backlog tùy chọn.
6. Batch 6: kiểm tra docs, dependency graph, links, secrets, phạm vi file; ghi kết quả thật. Sau mỗi batch thay checkpoint ngắn trong HANDOFF.

## 6. Acceptance criteria

- Tài liệu hiệu lực thống nhất Atlas/PyMongo/Vercel; nội dung cũ chỉ trong lịch sử DECISIONS.
- Mỗi collection có BSON schema, required/default/validation, Extended JSON, references/embedding, index/unique, ACL.
- ID/UTC/version nhất quán; scoring server, retry/CAS/transaction và lỗi ghi một phần rõ.
- Task đủ objective/dependencies/context/scope/out of scope/requirements/AC/testing/handoff; graph không cycle/missing ID; coding statuses không nâng giả.
- Link tài liệu tồn tại, luật ba thí nghiệm giữ nguyên; chỉ sửa Markdown, không secret/commit/deploy.

## 7. Kiểm thử tài liệu

Chạy kiểm tra UTF-8, fences/JSON examples, relative Markdown links, ID/dependencies giữa task/ROADMAP/STATUS, context sections, thuật ngữ cũ, HANDOFF <=40 dòng; so file/hash với snapshot trước sửa nếu không có Git. Review schema/transaction/API và AC thủ công. Không claim runtime tests khi chưa có app.

## 8. Bàn giao

Cập nhật riêng dòng DOC-ARCH-01; HANDOFF ghi batch cuối, file đổi, kiểm tra thực tế, blocker và P01-01 là task coding kế tiếp. Ghi báo cáo file/kiến trúc/database/task/validation/quyết định trong `docs/workflow/DOC_ARCH_VALIDATION.md`.
