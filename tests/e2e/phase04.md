# Phase 4 — evidence và cách chạy lại

Scope: P04-01–08 mở rộng lên10 lab, không LMS/Phase5–7/deploy/production. Nguồn nội dung/giới hạn và phân bố3/3/2/2 ở [audit](../../docs/workflow/PHASE04_AUDIT.md). Các module có spec GRADE06–09, full expected fixtures do tác giả viết từ spec độc lập với reducer.

## Kết quả đã xác minh tại checkpoint

- Python offline trước bổ sung BSON migration:167 PASS,32 SKIP Atlas. `npm.cmd test` cuối:61 PASS (thêm kiểm tra hình DNA2/3 liên kết). `npm.cmd run build:vendor`:PASS.
- `node tests/e2e/run-phase02.mjs`:exit0, đủ4 scripts; ba lab gốc đúng/sai/reset/keyboard/touch/390/320, Chart.js/table/cleanup, shell/library regression mở rộng count10.
- `node tests/e2e/phase04.mjs`:exit0, đủ7 lab mới; dụng cụ nguồn→đích, sai quy trình, điều kiện, hoàn thành/read-only/reset, bàn phím/chạm và320px. Drag/drop thật chạy hai lab kính trong nhóm06. Không claim các lab khác đã chạy drag/drop riêng.
- `node tests/e2e/library04.mjs`:exit0;10 cards,4 khối, tìm không dấu/lọc/reset/empty, hình riêng/topic/difficulty/duration/start,320px; guest không gọi attempts. Trạng thái student ở script này dùng API stub để kiểm UI, không thay gate persistence thật.
- Đã xem ảnh desktop/mobile của các nhóm và library trong test-results (ignored). Hình tự vẽ, không dùng ảnh SGK/tiêu bản thực nghiệm.
- Full Atlas lần đầu:192 PASS/7 FAIL, create attempt503 do BSON whitelist3lab. Đã bổ sung strict additive migration cho attempts/action_logs, giữ3 nhánh cũ; chạy thật hai lần: lần đầu đổi2 validator, lần sau no-op, counts4collections giữ nguyên. Không tắt validation hoặc sửa dữ liệu để qua test.
- Full Atlas sau migration: `.venv/Scripts/python.exe -m pytest tests/python --atlas-integration -q -p no:cacheprovider --tb=short --basetemp=.cache/pytest-p0408-atlas-final` → **209 PASS, không SKIP**,402.37s. Bao gồm rollback/CAS/unique/concurrency/replay cũ, workflow7lab mới và BSON strict valid/invalid/unknown-validator guard.
- Browser persistent: `auth.mjs`, `phase03.mjs`, `persistence04.mjs` exit0. Cả7 lab mới thao tác UI→server/shared-fixture parity, chấm điểm, reload/resume/history/reset/read-only/320; library latest statuses và đổi tài khoản owner404 PASS. Auth và3 lab cũ server score95/lost-response retry/409/uncertain create/pagination PASS. Server DB test5035 đã dừng sau suite.
- Target BSON sau chỉnh cleanup fixture: `pytest tests/python/test_expansion_schema.py --atlas-integration -q -p no:cacheprovider --tb=short` →10 PASS,6.18s; không SKIP. Chỉ cleanup ObjectId fixture do test tạo.
- QA cuối sửa thông báo trên snapshot completed khi resume. `node tests/e2e/persistence04.mjs --resume-only` →exit0, đủ7 lab PASS thông báo hoàn thành/điểm server/read-only/snapshot; không tạo lượt mới. Đã xem ảnh kết quả DNA sau sửa. JS cuối61 PASS.

## Chạy guest/local

Giữ Flask local đang chạy. Cần Chart.js vendor đã build, Chrome và Playwright/Playwright-core có sẵn. Chỉ Node tooling/test, không Node backend hoặc dependency runtime mới.

```powershell
$env:BIOLAB_BASE_URL='http://127.0.0.1:5000'
# Nếu Playwright không resolve được, đặt BIOLAB_PLAYWRIGHT_MODULE tới index.mjs đã cài.
npm.cmd test
npm.cmd run build:vendor
node tests/e2e/run-phase02.mjs
node tests/e2e/phase04.mjs
node tests/e2e/library04.mjs
```

Có thể thêm đối số06/07/08/09 để chạy riêng nhóm trong phase04.mjs. Các assertion kiểm state parity/immutable/schema/điểm nằm ở tests/js, tests/python và fixtures/simulation; không dùng slideshow/Next hoặc random/clock trong reducer.

## Gate Atlas và browser persistent

D25 chỉ exact DB test `biolab_test_p03_20261129`, credential hiện có đã được duyệt và opt-in local; không production/hosted. Cấp env an toàn, không URI trên argv/history hoặc file Git. Full Python dùng `BIOLAB_TEST_MONGODB_URI`, `BIOLAB_TEST_DB_NAME`, `BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION=true`.

DB Phase3 hiện hữu: chạy explicit `python -m scripts.migrate_phase04_validators` (env maintenance trỏ đúng test/development), sau đó create_indexes/seed_database. Fresh DB: create_indexes tạo schema mới trước, migration no-op. Script preflight cả2 schema, reject unknown/policy conflict; DDL không transaction, rerun an toàn, chỉ dùng nghiệp vụ khi cả2 verified strict/error. Không chạy auto ở app/build.

```powershell
./.venv/Scripts/python.exe -m pytest tests/python --atlas-integration -q -p no:cacheprovider --tb=short
node tests/e2e/auth.mjs
node tests/e2e/phase03.mjs
node tests/e2e/persistence04.mjs
```

Browser phải dùng server local với BIOLAB_ENV=testing, URI path/DB exact test, SECRET_KEY ổn định trong env và persistence bật; không dùng server development/production thay test. Auth smoke cần teacher fixture tạo bằng CLI và BIOLAB_E2E_TEACHER; mật khẩu trong script chỉ fixture, không phải tài khoản sản phẩm mặc định. Phase03 dùng student do auth smoke tạo (fixture cache) hoặc BIOLAB_E2E_STUDENT. Persistence04 tự đăng ký2 tài khoản giả danh, thao tác cả7 lab qua UI, đối chiếu server/shared fixture, reload/resume/history/reset/score/owner404. Tệp cache chỉ có username/ObjectId fixture, không MongoDB URI/key.

Cleanup chỉ đúng ObjectId fixture do suite tạo và attempts/logs của họ trong exact DB test. Không xóa người dùng/lượt cũ hoặc collections. Vercel P01-04 vẫn BLOCKED; không claim production-ready hoặc giáo viên đã thẩm định.

## Nghiệm thu cuối Phase4 local

- P04-01–08 DONE. Development hiện có: migration2 validator strict rồi rerun no-op; seed lần đầu inserted7/tổng10, lần sau inserted0. Giữ _id/nội dung3 lab v1 và counts users/attempts/action_logs. Không collection/index mới hoặc xóa/ghi lại dữ liệu nghiệp vụ.
- Preview `http://127.0.0.1:5036/#/experiments`, pid/port ở `.cache/p04-development-preview.json`, URI/SECRET_KEY chỉ trong child env/RAM. Read-only Chrome smoke PASS: Atlas ready200, catalog10, filter3/3/2/2, lab hành cũ mount, không page errors. Test server5035 đã dừng. Browser fixtures vẫn ở đúng DB test để đối chiếu, không nằm trong development.
- Rà cuối UTF-8/Python AST/no real Mongo URI/static modules200/private paths404/git diff whitespace PASS; nguyên3 reducers/fixtures cũ không đổi. Chỉ đổi required counts trong regression theo catalog10 và giữ các assertion bảo mật/cơ chế cũ.
- Đủ nghiệm thu local; P01-04 Vercel vẫn BLOCKED, không deploy/production/Phase5–7/LLM/commit/push. Nội dung giáo dục demo vẫn chờ giáo viên thẩm định, đặc biệt mức chi tiết nguyên phân và mô hình enzyme/phổi.
