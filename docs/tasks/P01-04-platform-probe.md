# P01-04 — Kiểm chứng Flask/Vercel và kết nối Atlas development

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện phạm vi task này. **Dependencies:** P01-03. Kiểm tra mã/test và trạng thái thực tế của dependencies; không chỉ tin DONE.

## 2. Context cần đọc

Luôn đọc AGENTS.md, docs/workflow/STATUS.md, docs/workflow/HANDOFF.md và task này. Chỉ đọc các mục:
- docs/specs/02-ARCHITECTURE.md — A, B, E
- docs/specs/08-QUALITY_DEPLOYMENT.md — C, E (routing/network/env)

Tìm code bằng rg/symbol trong phạm vi, không đọc toàn bộ docs/ hoặc DB/binary/lockfile.

## 3. Phạm vi sửa và ngoài phạm vi

app.py, backend/config.py, backend/database.py (client/probe tối thiểu), vercel.json, requirements.txt, package.json/package-lock.json (Vercel CLI dev pin), tests/python/test_platform_probe.py, docs/workflow/PLATFORM_CHECK.md, README.md.

**Ngoài phạm vi:** task kế tiếp, đổi reducer/scoring/API contract, ORM/framework mới, production writes, tự tạo cloud resource, deploy thật, commit/push. Chỉ thêm dependency được task chỉ định và pin phiên bản đã kiểm chứng.

## 4. Yêu cầu thực hiện

1. Kiểm tra native Flask entrypoint + public mapping theo tài liệu Vercel hiện hành; cấu hình build/dev local, không tạo API forwarding layer hoặc catch-all che static/API. Pin PyMongo với DNS support (pymongo[srv]) và CLI đã test; không framework mới.
2. Dùng MONGODB_URI/MONGODB_DB_NAME development được cấp sẵn, TLS/timeouts/client reuse; ping Atlas không ghi dữ liệu. Thiếu credential/network thì ghi blocker, không tạo account/cluster hoặc mở allowlist rộng. Probe không đưa DSN/host/password vào output.
3. Chạy vercel build và vercel dev tại local, smoke /, /css/styles.css, /js/app.js, /api/health, /api/experiments, 404/private paths. Ghi phân biệt local build evidence với remote preview; chưa được yêu cầu deploy thì remote NOT RUN, dành gate remote cho P06-02. Nếu CLI yêu cầu account/link/env chưa có, giữ task chưa DONE thay vì tự deploy.

## 5. Acceptance criteria

- [ ] Local Vercel build/dev và routing/static smoke chạy thật, không expose source; chưa claim cloud deployment.
- [ ] Atlas development ping thành công qua PyMongo, client tái sử dụng/timeout test; không business writes hoặc secret output.
- [ ] PLATFORM_CHECK ghi runtime/CLI/network và evidence; mọi kết quả bắt buộc thiếu giữ BLOCKED/IN_PROGRESS.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_platform_probe.py
- vercel build; vercel dev + HTTP smoke (local, không deploy)
- Atlas development ping thật bằng probe đã scrub output, không seed
- python -m pytest; npm test

Ghi kết quả thật, môi trường/runtime và lệnh. Thiếu kiểm thử bắt buộc thì NOT RUN và IN_PROGRESS/BLOCKED, không DONE. Không dùng fake thay integration gate hoặc tự mở production để test.

## 7. Bàn giao

Tự review diff/AC, cập nhật riêng task và dependency đủ điều kiện ở STATUS; thay HANDOFF tối đa khoảng 40 dòng. Nêu file đổi, tests, blocker, bước tiếp theo; dừng sau task này.
