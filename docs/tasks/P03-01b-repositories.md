# P03-01b — Core PyMongo repositories và REST serialization

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện phạm vi task này. **Dependencies:** P03-01a. Kiểm tra mã/test và trạng thái thực tế của dependencies; không chỉ tin DONE.

## 2. Context cần đọc

Luôn đọc AGENTS.md, docs/workflow/STATUS.md, docs/workflow/HANDOFF.md và task này. Chỉ đọc các mục:
- docs/specs/04-DATABASE.md — A1, B, D (quyền/query/transaction interface)
- docs/specs/05-API_CORE.md — A, B, D snapshot shape
- docs/specs/02-ARCHITECTURE.md — C

Tìm code bằng rg/symbol trong phạm vi, không đọc toàn bộ docs/ hoặc DB/binary/lockfile.

## 3. Phạm vi sửa và ngoài phạm vi

backend/repositories/{users,experiments,attempts,action_logs}.py, backend/services/serialization.py, backend/routes/catalog.py (đọc repository), tests/python/test_repositories.py, tests/python/test_catalog.py.

**Ngoài phạm vi:** task kế tiếp, đổi reducer/scoring/API contract, ORM/framework mới, production writes, tự tạo cloud resource, deploy thật, commit/push. Chỉ thêm dependency được task chỉ định và pin phiên bản đã kiểm chứng.

## 4. Yêu cầu thực hiện

1. Tạo queries core nhận scalar/ObjectId đã validate, projections whitelist và owner filters, session injection cho transaction. database.py không queries nghiệp vụ. Attempts snapshot và action log helpers/CAS primitive; chưa routes auth/actions/scoring orchestration.
2. Serializer _id→id hex, Date→UTC Z, resolve experiment ObjectId↔slug, version cố định; không expose hash/response_json/keys; malformed ObjectId không thành 500. Giữ params/state object, không JSON text roundtrip hoặc nhận filter client.
3. Chuyển catalog từ JSON reader sang experiments repository, cùng public DTO/slug/version; test equivalence JSON canonical. Tests primitive CAS và unique log, owner filtering, pagination/projection; authoritative action transaction orchestration ở P03-05.

## 5. Acceptance criteria

- [ ] Catalog không đổi JSON public, internal ObjectId không lộ trong experiment_id/state; password_hash không serialize.
- [ ] Queries không operator injection/cross-owner leak; session được truyền đủ và CAS stale không update.
- [ ] Integration real DB cho sort/index/unique và serialization, unit không thay gate này.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_repositories.py tests/python/test_catalog.py (unit + replica set test riêng)
- python -m pytest; npm test

Ghi kết quả thật, môi trường/runtime và lệnh. Thiếu kiểm thử bắt buộc thì NOT RUN và IN_PROGRESS/BLOCKED, không DONE. Không dùng fake thay integration gate hoặc tự mở production để test.

## 7. Bàn giao

Tự review diff/AC, cập nhật riêng task và dependency đủ điều kiện ở STATUS; thay HANDOFF tối đa khoảng 40 dòng. Nêu file đổi, tests, blocker, bước tiếp theo; dừng sau task này.
