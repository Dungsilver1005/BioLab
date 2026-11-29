# REST API — nền tảng v1

## Bổ sung Phase4 (D24)
Catalog hiện có đúng10 records v1 (khối6/7/8/9:3/3/2/2). Giữ tám field JSON seed ở mục B và không thay record MongoDB cũ. `data/experiment_content.json` bổ sung nội dung công khai có whitelist/validation startup; API summary thêm `topic`, `difficulty`, `duration_minutes` (ước tính UX). API detail thêm ba field đó và `principle`, `expected_result`, `explanation`, `curriculum_alignment`, `source_urls` (HTTPS). Không chứa state/user/score/quiz answers. Repository vẫn đối chiếu base catalog, sau đó route merge learning metadata. Không thêm collection hoặc đổi endpoint/body attempts, version hay scoring. BSON validator có migration additive chủ động theo 04-DATABASE để nhận state/action mới, không sửa ba nhánh v1 cũ. UI library có10 lab, lọc6–9; student đọc latest owned attempt từng lab bằng API list hiện tại, guest không gọi attempts. Nội dung LMS ở API giáo dục DEFERRED.

## A. Quy ước

JSON UTF-8, same-origin. Thành công trả object JSON trực tiếp, list bọc key (không envelope `data` bắt buộc). Lỗi thống nhất `{"error":{"code":"INVALID_ACTION","message":"Thông báo tiếng Việt"}}`. 400 input/schema; 401 chưa login; 403 role/CSRF; 404 resource không tồn tại hoặc không thuộc phạm vi; 409 duplicate/sequence/state conflict; 429 rate limit (nếu áp dụng); 503 storage unavailable/inconsistent attempt (client retry an toàn); 500 lỗi chung không stacktrace. Request JSON đúng Content-Type, reject unknown/missing field, kiểu sai, giới hạn body hợp lý (ví dụ 32 KiB), lỗi 413 JSON. ID document (user/classroom/assignment/attempt/report/question/result) là string lowercase 24 hex serialize từ BSON ObjectId; path/body ID sai cú pháp 400 INVALID_ID, đúng cú pháp nhưng không tồn tại/ngoài scope 404. Catalog id và mọi experiment_id công khai vẫn là slug ổn định (không ObjectId); backend resolve slug ↔ experiments._id, kể cả assignment/attempt DTO. Option id giữ key ngắn, seq/version/score vẫn number; frontend không parseInt entity ID. BSON Date UTC serialize ISO 8601 milliseconds với Z; _id đổi thành id, không trả $oid/$date. Chỉ nhận scalar IDs đã validate, không đưa object/operator client vào query. Response chứa field công khai hoặc được phép, không password hash/secret. GET không mutate DB ngoài session CSRF bootstrap.

## B. Catalog (P01)

`data/experiments.json` là object `{"experiments":[...]}`. Mỗi record: `id`, `version` int, `title`, `grade` int, `description`, `objectives` list string, `tools` list string, `steps` list object `{position,title,instruction}`. 3 records MVP. Catalog không nhúng expected action/quiz answers, chỉ hướng dẫn học tập. Seed map record.id thành experiments.slug và steps nhúng; API luôn giữ id là slug. Trước P03-01b đọc JSON, sau đó đọc projection repository; dữ liệu read-only, đối chiếu JSON canonical/version. API:

| Method / path | Result |
|---|---|
| GET /api/health | 200 `{"status":"ok"}`; liveness không phụ thuộc DB và không chứa secret |
| GET /api/ready (từ P03-01) | 200 `{"status":"ready"}` hoặc 503 STORAGE_UNAVAILABLE; không chi tiết kết nối |
| GET /api/experiments | `{"experiments":[{id,version,title,grade,description}]}` |
| GET /api/experiments/<id> | Full record public của catalog, 404 nếu lạ |

Các thí nghiệm chưa triển khai ở P01 UI hiển thị "đang phát triển"; cờ availability do UI registry module quyết định, không fake completion.

## C. Session và auth (P03-02)

Flask signed cookie HttpOnly, SameSite=Lax, Secure ở preview/production. SECRET_KEY ổn định giữa instances cùng environment, không tạo key theo cold start. Không server session filesystem; cookie chỉ opaque user id string và CSRF. Không lưu mật khẩu/token trong localStorage. `GET /api/session` → `{user:null|{id,username,display_name,role},csrf_token:string}`; token ngẫu nhiên per-session. Tất cả POST/PUT/DELETE (kể cả register/login/logout) yêu cầu header `X-CSRF-Token`, token so sánh an toàn. Regenerate session/token khi login/logout/register thành công; front fetch `/api/session` khi cần. Không bật CORS rộng. Password hash Werkzeug; teacher chỉ CLI `python -m flask --app backend.app create-teacher` prompt username/display/password (password ẩn).

| Method / path | Body | Result |
|---|---|---|
| POST /api/auth/register | `{username,display_name,password}` | 201 `{user,csrf_token}`; auto-login student |
| POST /api/auth/login | `{username,password}` | 200 `{user,csrf_token}` |
| POST /api/auth/logout | `{}` | 200 `{user:null,csrf_token}` |

Username normalize trim/lower, regex `[a-z0-9_]{3,32}`; display_name trim 1–60; password 8–128 ký tự (không trim/normalize). Duplicate username 409 `USERNAME_TAKEN`; sai login 401 `INVALID_CREDENTIALS` chung. Không chấp nhận role từ body. Không log mật khẩu/cookie/token. Session chỉ lưu user id/CSRF, role đọc từ users repository mỗi request; parse ObjectId an toàn, không cache role authoritative trong RAM. Register insert unique username, race DuplicateKeyError → 409 USERNAME_TAKEN. API helper dùng `credentials:same-origin`, token trong memory, xử lý 401/403; auth UI tại P03-06.

## D. Attempts (P03-05, P03-07)

Chỉ student đã đăng nhập. Guest chỉ dùng JS local, không gọi attempt API. Snapshot: `{id,experiment_id,experiment_version,assignment_id,state,status,score,last_seq,rejected_count,started_at,completed_at}`; `state.status` nhất quán top-level; active score null. Detail và lists chỉ owner; teacher dùng endpoint riêng.

| Method / path | Body/query | Response |
|---|---|---|
| POST /api/attempts | `{experiment_id:slug,assignment_id?:string|null}` | 201 full snapshot, last_seq=0, active |
| GET /api/attempts | optional `experiment_id`, `limit` 1–100 default 20, `offset` >=0 default 0 | `{attempts:[snapshots],limit,offset}` sorted started_at DESC,id DESC |
| GET /api/attempts/<id> | — | full snapshot |
| POST /api/attempts/<id>/actions | `{seq:int>=1,action:{type,params}}` | 200 `{accepted,feedback_code,state,score,last_seq,rejected_count}` |

Theo D24, assignment non-null tiếp tục bị 400 `ASSIGNMENT_NOT_SUPPORTED`; thiết kế enrollment/assignment LMS cũ DEFERRED, không thuộc P04-02 mới. Version lấy từ server catalog. Unknown experiment 404. Action rule/sequence/scoring: `03-SIMULATION_CONTRACT.md` phần C; transaction/CAS/lỗi commit: `04-DATABASE.md` D2/D3. Attempt lưu experiment_version và reference experiment ObjectId, API/state trả slug. Assignment null đã có trong schema Phase 03. Domain rejection vẫn 200 và log. Malformed 400 không log. Duplicate same seq + structurally equal action (object order irrelevant) trả exact stored JSON; khác payload/nhảy seq 409 `SEQUENCE_CONFLICT`. New action completed 409 `ATTEMPT_COMPLETED`. Owner check trước replay. Không có endpoint set score/state trực tiếp; reject extra fields. Resume bằng GET id, làm lại bằng POST attempt mới. POST tạo attempt không có idempotency key v1: nếu timeout phải xem list để tìm lần tạo, không âm thầm retry tạo mới như action.

Frontend transport: getSnapshot lấy subset state/score/last_seq/rejected_count; UI giữ id/meta riêng. Lỗi mạng giữ state, retry nguyên seq/action, 409 sync GET và yêu cầu user chọn thao tác lại. 503 STORAGE_UNAVAILABLE/timeout chưa xác định commit: retry đúng seq/action hoặc GET; không đổi payload/seq để thử. 503 INCONSISTENT_ATTEMPT phải dừng write và báo lỗi cần kiểm tra vận hành, không retry lặp vô hạn. Sau reload lấy GET state hiện tại; không tự gửi action cũ không rõ outcome.
