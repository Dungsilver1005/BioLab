# P03-01 — MongoDB connection manager và cấu hình môi trường

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện phạm vi task này. **Dependencies:** P02-07, P01-04. Kiểm tra mã/test và trạng thái thực tế của dependencies; không chỉ tin DONE.

## 2. Context cần đọc

Luôn đọc AGENTS.md, docs/workflow/STATUS.md, docs/workflow/HANDOFF.md và task này. Chỉ đọc các mục:
- docs/specs/04-DATABASE.md — A (không cần schema từng collection)
- docs/specs/02-ARCHITECTURE.md — C, E
- docs/specs/08-QUALITY_DEPLOYMENT.md — C readiness, E environment guard

Tìm code bằng rg/symbol trong phạm vi, không đọc toàn bộ docs/ hoặc DB/binary/lockfile.

## 3. Phạm vi sửa và ngoài phạm vi

backend/database.py, backend/config.py, backend/app.py (client injection/readiness), requirements.txt (PyMongo đã pin từ P01-04), .env.example, tests/python/test_database.py, tests/python/conftest.py, README.md.

**Ngoài phạm vi:** task kế tiếp, đổi reducer/scoring/API contract, ORM/framework mới, production writes, tự tạo cloud resource, deploy thật, commit/push. Chỉ thêm dependency được task chỉ định và pin phiên bản đã kiểm chứng.

## 4. Yêu cầu thực hiện

1. Mở rộng client/probe P01-04 thành lazy MongoClient reuse theo instance/config, DB getter/session injection, pool/timeouts bounded; teardown request không close pool. Không network write/import ping, không state authoritative trong RAM/filesystem.
2. Config development/testing/preview/production và DB/credential isolation theo spec; SECRET_KEY ổn định. Test reject tên/credential target production; thiếu URI khi persistence enabled fail cấu hình; bootstrap guest/catalog vẫn chạy không DB.
3. GET /api/ready theo spec: bounded ping, 200 ready hoặc 503 STORAGE_UNAVAILABLE scrubbed; /api/health liveness. Test topology có transaction, không provision service/cluster. Chưa tạo collections/index/seed/repository nghiệp vụ.

## 5. Acceptance criteria

- [ ] Unit client factory reuse/test injection không lẫn DB config, timeout/missing env không lộ URI.
- [ ] Integration ping + transaction capability trên DB test riêng thành công, guard chặn production; missing DB thì chưa DONE.
- [ ] Catalog/guest không phụ thuộc readiness và không bị đổi response.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_database.py (unit + integration replica set biolab_test_<run_id>)
- python -m pytest; npm test
- Smoke /api/health và /api/ready khi DB sẵn/lỗi; không seed production

Ghi kết quả thật, môi trường/runtime và lệnh. Thiếu kiểm thử bắt buộc thì NOT RUN và IN_PROGRESS/BLOCKED, không DONE. Không dùng fake thay integration gate hoặc tự mở production để test.

## 7. Bàn giao

Tự review diff/AC, cập nhật riêng task và dependency đủ điều kiện ở STATUS; thay HANDOFF tối đa khoảng 40 dòng. Nêu file đổi, tests, blocker, bước tiếp theo; dừng sau task này.
