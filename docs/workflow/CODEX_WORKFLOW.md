# Cách làm việc với Codex — một task mỗi phiên

## 1. Setup và Git

Tạo repo `biolab`, giải nén starter vào root, mở VS Code tại root. Chạy `git status`, xác nhận repo đúng và Python/Node/npm có sẵn. Nếu khởi tạo repo mới, commit bộ tài liệu trước để có baseline; không đưa `.env`, DB thật hoặc tài nguyên không có quyền vào Git. Không cần GitHub connector để chạy code local. Chủ repo tự tạo remote/push khi muốn.

## 2. Một phiên = một task

1. Chọn task READY trong `STATUS.md`, xem dependency ở `ROADMAP.md`. Nếu BLOCKED, xử lý đúng blocker trước; không chạy song song các task sửa cùng file.
2. Mở phiên Codex mới tại root. Dán prompt dưới và thay ID/path. Codex nhận quy tắc repo từ `AGENTS.md`; nếu môi trường không tự nạp file này, yêu cầu đọc trực tiếp.
3. Agent đọc STATUS, HANDOFF và **chỉ các mục spec được ghi trong task**; xem file code cần thiết, triển khai, test, update bàn giao. Không yêu cầu agent đọc toàn bộ repo/chat.
4. Chủ repo xem `git diff --stat`, `git diff` và test outputs. Nếu đạt, commit riêng task (ví dụ `git add <cac-file-da-review>` rồi `git commit -m "feat(P02-02): onion simulation rules"`). Không dùng `git add .` khi chưa kiểm tra secrets/file lạ.
5. Mở phiên mới cho task READY tiếp theo. Không paste nguyên transcript; HANDOFF + task + contract + code là đủ nguồn sự thật.

Prompt mẫu:

```text
Thực hiện duy nhất task P02-02 tại docs/tasks/P02-02-onion-rules.md.
Đọc AGENTS.md, docs/workflow/STATUS.md, docs/workflow/HANDOFF.md và đúng mục spec được task chỉ định.
Kiểm tra dependencies và diff sẵn có. Viết code trong phạm vi, chạy test, tự review acceptance criteria, cập nhật STATUS/HANDOFF.
Nếu thiếu dependency hoặc contract mâu thuẫn, báo BLOCKED và dừng. Không làm task khác, không commit/push/deploy.
```

## 3. Context budget thực dụng

Đây là ngân sách mục tiêu, không phải giới hạn token chính xác của Codex hay bảo đảm không compact context.

| Nội dung nạp | Mục tiêu |
|---|---|
| AGENTS + STATUS + HANDOFF | Ngắn, HANDOFF khoảng 40 dòng tối đa |
| Task hiện tại | 1 file, khoảng 1–2 trang Markdown |
| Spec | Chỉ 2–4 file/mục được chỉ định; ưu tiên đúng section |
| Code | Khởi đầu 3–6 file hoặc đoạn liên quan; đọc thêm nếu thực sự cần |
| Log/test | Chỉ lỗi và phần tóm tắt cần chẩn đoán; tránh dump cả log |
| Tổng đầu vào tài liệu | Hướng tới dưới khoảng 8k–12k tokens/phiên; thực tế phụ thuộc tokenizer, code và tool output |

Nếu một task quá lớn: dừng sau lát cắt có test, ghi IN_PROGRESS và HANDOFF, đề xuất subtask ID (ví dụ P03-05a, P03-05b). Không tự thay phạm vi. Phiên tiếp theo bắt đầu bằng cùng task ID hoặc subtask đã duyệt. Tránh yêu cầu đọc hàng loạt Markdown, file `.glb`, `node_modules`, lockfile, ảnh hoặc DB. Không làm sạch/reset repo để tiết kiệm context.

## 4. Mẫu handoff (một task gần nhất)

```text
Task: Pxx-yy
Status: DONE / IN_PROGRESS / BLOCKED
Changed: file1 (mục đích), file2 (mục đích)
Contract: giữ nguyên / đề xuất thay đổi chưa duyệt
Tests: command — PASS/FAIL/NOT RUN + lý do
Acceptance: đạt/chưa đạt (điểm còn thiếu)
Blockers: ...
Next: task READY hoặc bước cụ thể để tiếp tục
```

Không append mọi task vào HANDOFF; lưu lịch sử bằng Git. Giữ STATUS gọn. Khi cần đổi kiến trúc/schema/API, ghi quyết định đề xuất ở DECISIONS, chỉ áp dụng khi chủ repo duyệt, cập nhật task phụ thuộc/test.

## 5. Phase gate và khắc phục lỗi

Gate cuối phase không phải task “làm tất cả phần còn thiếu”. Nó chỉ kiểm tra phạm vi; lỗi mới được phân thành fix tasks nhỏ, có dependencies và regression test. Nếu browser không sẵn, ghi NOT RUN, giữ trạng thái BLOCKED/IN_PROGRESS và chủ repo chạy manual checklist. Nếu thiếu Blender, rule assistant không cần API key; việc chấp nhận 3D procedural baseline phải ghi rõ. Optional LLM/genetics không được tự chuyển READY. Không bắt đầu deployment thật cho đến khi chủ repo cho phép. P01-04 chỉ probe development có sẵn và Vercel local compatibility; P06-02 phân biệt deploy-ready local với remote smoke/redeploy được phép. MongoDB transaction/unique/validator integration dùng replica set DB test riêng; fake không thay gate, thiếu môi trường ghi NOT RUN/chưa DONE.

Tham khảo hướng dẫn AGENTS.md và compaction của Codex: https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide. Không dựa vào một context-window size cố định; tool output và history cũng tiêu thụ context.
## 6. Checkpoint cập nhật kiến trúc

DOC-ARCH-01 là ngoại lệ phạm vi tài liệu do yêu cầu rõ 2026-11-29: audit/specs/API/tasks/workflow/validation theo batch, không triển khai phase coding. Kết quả ở DECISIONS và HANDOFF. Các phiên coding tiếp tục One session = One task = One bounded scope, context tài liệu mục tiêu 8k–12k tokens. Khi thiếu Git, ghi rõ hạn chế và dùng snapshot/hash đối chiếu; không tự init/commit để tạo bằng chứng giả. Không nâng coding task DONE chỉ vì task spec đổi.

## 7. Tài liệu đầu ra sẽ tạo ở task coding

Những đường dẫn dưới là output được giao cho task tương lai, hiện chưa tồn tại. Không coi chúng là context bắt buộc đã có và không tạo placeholder để giả hoàn thành; các Markdown links tới tài liệu hiện hành phải tồn tại.

| Đầu ra tương lai (từ gốc repo) | Task tạo |
|---|---|
| `docs/workflow/PLATFORM_CHECK.md` | P01-04 |
| `docs/workflow/BLENDER_WORKFLOW.md` | P05-01 |
| `docs/workflow/CONTENT_REVIEW.md` | P06-01 |
| `docs/workflow/DEPLOYMENT.md` | P06-02 |
| `docs/workflow/RELEASE_CHECKLIST.md` | P06-03 |
