# P06-02 — Cấu hình Vercel, Atlas persistence và deployment checklist

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện phạm vi task này. **Dependencies:** P06-01. Kiểm tra mã/test và trạng thái thực tế của dependencies; không chỉ tin DONE.

## 2. Context cần đọc

Luôn đọc AGENTS.md, docs/workflow/STATUS.md, docs/workflow/HANDOFF.md và task này. Chỉ đọc các mục:
- docs/specs/08-QUALITY_DEPLOYMENT.md — C, D, E
- docs/specs/02-ARCHITECTURE.md — B, E
- docs/specs/04-DATABASE.md — A2, D2/D3

Tìm code bằng rg/symbol trong phạm vi, không đọc toàn bộ docs/ hoặc DB/binary/lockfile.

## 3. Phạm vi sửa và ngoài phạm vi

vercel.json, app.py (entrypoint wiring), backend/config.py (deployment env), requirements.txt (chỉ pin dependency hiện có), package.json/package-lock.json (build/CLI hiện có), .env.example, README.md, tests/python/test_deploy_config.py, docs/workflow/DEPLOYMENT.md.

**Ngoài phạm vi:** task kế tiếp, đổi reducer/scoring/API contract, ORM/framework mới, production writes, tự tạo cloud resource, deploy thật, commit/push. Chỉ thêm dependency được task chỉ định và pin phiên bản đã kiểm chứng.

## 4. Yêu cầu thực hiện

1. Dựa evidence P01-04, hoàn thiện native Flask Function/root export và public CDN, npm ci/vendor build, headers cho static/API, timeout/region phù hợp plan. Không startup seed/index; không background worker hoặc filesystem persistence.
2. Tài liệu Vercel Development/Preview/Production + Testing riêng, SECRET_KEY ổn định, URI/key server-side; Atlas least privilege/TLS/egress allowlist. Không tự bật Static IPs/Secure Compute hoặc mở 0.0.0.0/0; policy/chi phí chưa duyệt ghi blocker production.
3. Chạy local vercel build/dev và config/HTTP smoke, backup/restore dữ liệu giả vào test DB riêng, kiểm tra version/attempt/log. Ghi deploy/redeploy smoke theo 08 E: IDs/state/log/score/report tồn tại ở Atlas qua cold start/redeploy. Thực thi remote chỉ khi người dùng yêu cầu riêng; chưa được phép thì ghi NOT RUN và pending gate, không claim live/production-ready.

## 5. Acceptance criteria

- [ ] Local build/dev/static/API smoke và backup/restore test DB đạt; config không secret, fail đúng khi thiếu env bắt buộc.
- [ ] DEPLOYMENT phân biệt local deploy-ready với remote verified, có lệnh/checklist/actual results, rollback và network policy.
- [ ] Remote redeployment persistence nếu được phép phải chạy thật; nếu chưa được phép, AC task chỉ local deploy-ready và checklist đầy đủ, release production vẫn BLOCKED đến khi remote gate xác minh (không coi đây là bỏ test).

## 6. Kiểm thử phải chạy

- python -m pytest; npm test; npm ci; npm run build:vendor
- vercel build; vercel dev + local HTTP smoke /, css/js/vendor, health/ready/auth/private paths
- Backup/restore test DB thật, đối chiếu snapshot/log/version; không export dump thật vào Git
- Remote smoke/redeploy chỉ khi được cho phép; nếu chưa, NOT RUN + production gate pending trong DEPLOYMENT

Ghi kết quả thật, môi trường/runtime và lệnh. Thiếu kiểm thử bắt buộc thì NOT RUN và IN_PROGRESS/BLOCKED, không DONE. Không dùng fake thay integration gate hoặc tự mở production để test.

## 7. Bàn giao

Tự review diff/AC, cập nhật riêng task và dependency đủ điều kiện ở STATUS; thay HANDOFF tối đa khoảng 40 dòng. Nêu file đổi, tests, blocker, bước tiếp theo; dừng sau task này.
