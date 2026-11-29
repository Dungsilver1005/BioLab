# P03-01a — Core collection validators, indexes và seed an toàn

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện phạm vi task này. **Dependencies:** P03-01. Kiểm tra mã/test và trạng thái thực tế của dependencies; không chỉ tin DONE.

## 2. Context cần đọc

Luôn đọc AGENTS.md, docs/workflow/STATUS.md, docs/workflow/HANDOFF.md và task này. Chỉ đọc các mục:
- docs/specs/04-DATABASE.md — A, B (core), D2/D3 invariants
- docs/specs/05-API_CORE.md — B (catalog source/mapping)
- docs/specs/03-SIMULATION_CONTRACT.md — A (state/action shape, không triển khai reducer Python)

Tìm code bằng rg/symbol trong phạm vi, không đọc toàn bộ docs/ hoặc DB/binary/lockfile.

## 3. Phạm vi sửa và ngoài phạm vi

backend/validators/core.py, scripts/create_indexes.py, scripts/seed_database.py, tests/python/test_database_schema.py, .env.example (guard docs), README.md.

**Ngoài phạm vi:** task kế tiếp, đổi reducer/scoring/API contract, ORM/framework mới, production writes, tự tạo cloud resource, deploy thật, commit/push. Chỉ thêm dependency được task chỉ định và pin phiên bản đã kiểm chứng.

## 4. Yêu cầu thực hiện

1. Tạo validators/index cho users/experiments/attempts/action_logs theo BSON schema; steps nhúng, assignment_id nullable có sẵn. Không collection steps hay bảng quan hệ; unique username/slug/attempt-seq có tên.
2. Scripts đọc env, deny production mặc định, maintenance quyền riêng; create/collMod/index idempotent có checkpoint, không drop/reset; conflict báo lỗi. Seed validate catalog rồi transaction/upsert theo slug giữ _id/version, không overwrite luật đã dùng.
3. Test fresh/re-run, lỗi giữa bước schema và chạy lại, invalid BSON/enum/date/null, unique collision, lỗi seed rollback/no-op, experiment version mismatch; không đổi dữ liệu ba thí nghiệm. Chưa API/repository.

## 5. Acceptance criteria

- [ ] Validators và unique indexes bị vi phạm bị MongoDB thật từ chối; seed hai lần không trùng hoặc đổi _id.
- [ ] State/steps/version đúng canonical; lỗi không tạo seed nửa chừng, script guard chặn production trước network write.
- [ ] Scripts không chạy khi import/startup/build và không output secret.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_database_schema.py (replica set thật, DB test riêng)
- Chạy scripts/create_indexes.py và scripts/seed_database.py hai lần với BIOLAB_ENV=testing, MONGODB_DB_NAME=biolab_test_<run_id>; so counts/_id; kiểm tra guard production không ghi
- python -m pytest; npm test

Ghi kết quả thật, môi trường/runtime và lệnh. Thiếu kiểm thử bắt buộc thì NOT RUN và IN_PROGRESS/BLOCKED, không DONE. Không dùng fake thay integration gate hoặc tự mở production để test.

## 7. Bàn giao

Tự review diff/AC, cập nhật riêng task và dependency đủ điều kiện ở STATUS; thay HANDOFF tối đa khoảng 40 dòng. Nêu file đổi, tests, blocker, bước tiếp theo; dừng sau task này.
