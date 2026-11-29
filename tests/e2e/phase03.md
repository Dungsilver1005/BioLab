# Phase 3 — nghiệm thu backend, Atlas và thực hành đã lưu

Ngày 2026-11-29. Flask local, Chrome headless/Playwright core 1.60.0; cluster Atlas development hiện có. D22 hoãn riêng Vercel; D23 cho credential hiện có nhưng test chỉ ghi `biolab_test_p03_20261129`, app/seed `biolab_dev`. Không deploy/production/cluster mới/LLM/commit/push.

| Kiểm chứng thực tế | Kết quả |
|---|---|
| P03-01 infrastructure Atlas | 36 PASS; ping, transaction thật, client reuse, readiness200/503 |
| P03-01a schema Atlas | 7 PASS; strict BSON/enum/date/null/state, unique collision, partial maintenance/rerun, seed no-op/rollback/conflict |
| CLI create_indexes/seed_database | Mỗi script chạy hai lần trên test và development, PASS; đủ4 collections/3 experiments, giữ `_id`, seed lại inserted0 |
| P03-01b repository/catalog Atlas | 29 PASS; owner/CAS/session/unique/sort/projections/ObjectId/date UTC, canonical catalog equivalence |
| P03-02 auth Atlas | 6 PASS; register race201/409, CSRF/Origin/token rotation, role DB mỗi request, hash/cookie, CLI teacher |
| P03-03/04 Python parity | 18 PASS; đủ12 fixture cases/167 action expectations của ba lab, không sửa JS hoặc fixtures |
| P03-05 attempts Atlas | 12 PASS; grade95, replay, real rollback insert/update, competing same/different payload, committed-response-lost retry, invariant corruption |
| Final Python toàn bộ có Atlas | `python -m pytest tests/python --atlas-integration -q -p no:cacheprovider --tb=short --basetemp=.cache/pytest-p0307-final` → **161 PASS, no skips**, 122.31s |
| JS + vendor | `npm.cmd test` →34 PASS; `npm.cmd run build:vendor` PASS |
| Browser auth | `node tests/e2e/auth.mjs` PASS; student/teacher login/reload/logout/role, safe textContent, 390/320 |
| Browser Phase2 regression sau tích hợp | `node tests/e2e/run-phase02.mjs` exit0; cả4 scripts PASS, guest đủ3 lab wrong/correct/reset/keyboard/touch/mobile/console |
| Browser Phase3 | `node tests/e2e/phase03.mjs` PASS hai lượt; guest không gọi attempt API, student cả3 lab95/reload/resume/read-only/reset, lost response exact retry,409 sync/no autosubmit, unknown creation/history, pagination, account switch/owner404 |
| Review | Source UTF-8/Python syntax/whitespace/no credential literal PASS; đã xem screenshots mobile history/account, sửa hidden/button/caption; artifacts ignored |

Collections development: `users`, `experiments`, `attempts`, `action_logs` với named indexes và validators strict/error. Seed chỉ canonical experiments, không hardcode tài khoản giáo viên. Các collections Phase4 chưa tạo. Steps nhúng, không collection phụ.

Rà Atlas cuối: development đúng4 collections, schema/indexes khớp, canonical experiments3. Sau khi browser hoàn tất đã dọn6 user/26 attempts fixture cùng logs trong đúng DB test và dừng test server5020; không đụng dữ liệu development. Local development preview5021 còn chạy, health/ready/session/catalog và public modules200, private/backend/env/cache/data paths404; API cache no-store.

Luồng UI: guest dùng LocalTransport; student mở lab mới → POST create và đổi sang `#/lab/<slug>/attempt/<24hex-id>`. History ở `#/student`, filter/pagination10 lượt. HttpTransport giữ pending seq/action khi timeout/503,409 GET sync rồi chờ người dùng, inconsistent attempt khóa ghi. Reload chỉ GET, completed read-only; reset tạo lượt mới giữ lịch sử cũ. Unknown create không auto retry. Báo cáo/quiz/lớp giữ nhãn chưa triển khai.

Chạy lại browser trên **server test riêng** với BIOLAB_ENV=testing/DB test đã cấp và SECRET_KEY ổn định; teacher fixture tạo qua CLI, password fixture chỉ cho test. Đặt `BIOLAB_E2E_TEACHER` (tên giả), chạy auth.mjs để tạo student; hoặc cấp `BIOLAB_E2E_STUDENT` cho phase03.mjs. Nếu không cấp, scripts đọc tên fixture từ `.cache/p03-browser-*.json` (không URI/key). Cấp BIOLAB_PLAYWRIGHT_MODULE/BIOLAB_BROWSER_PATH/BIOLAB_BASE_URL theo README; không dùng production cho test.

Ảnh tự tạo trong test-results/ được ignore: phase03-{onion,photosynthesis,germination}-completed.png, phase03-history-mobile.png. Toàn bộ số liệu mô phỏng minh họa; nội dung chưa giáo viên thẩm định. Chưa nghiệm thu Vercel, shared rate-limit/multi-instance, production isolation policy; không claim production-ready. Không có .git nên không claim Git diff PASS.
