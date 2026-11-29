# MongoDB Atlas — thiết kế dữ liệu v1

## Bổ sung Phase4 (D24) — mở rộng validator, không đổi dữ liệu cũ

State/response_json strict thêm7 nhánh v1 theo GRADE06–09; action_logs mở whitelist action/params tương ứng, vẫn additionalProperties=false, bounded arrays/enums và strict/error. Ba nhánh state v1 gốc giữ nguyên từng field/giới hạn; users/experiments/indexes không đổi. Không đổi collection hoặc rewrite user/attempt/log.

DB Phase3 hiện hữu cần chạy chủ động `python -m scripts.migrate_phase04_validators` trước provision/seed và trước dùng lab mới. Script dùng guard maintenance D25, preflight cả attempts/action_logs: chỉ chấp nhận đúng validator Phase3 đã freeze trong LEGACY_SCHEMAS hoặc đúng Phase4; schema/policy lạ dừng, không overwrite. Kiểm tra document tương thích và counts trước/sau, collMod từng collection rồi verify cả hai strict/error. DDL không transaction; gián đoạn có thể chạy lại, đã cập nhật thì no-op. Trong thời gian chuyển đổi chưa cho ghi nghiệp vụ. Fresh DB dùng provision để tạo thẳng validator Phase4; migration sau đó no-op. Không chạy migration ở startup/build/request hoặc production.

## A. Quy ước, validators và vòng đời

Database logic biolab, development biolab_dev, testing biolab_test_<run_id>, preview biolab_preview_<deployment_id>, production biolab. Truy cập chỉ bằng PyMongo backend; frontend không giữ URI/credential. Không lưu nghiệp vụ trên filesystem, không ghi DB khi import hoặc khởi tạo Flask. backend/database.py tái sử dụng MongoClient lazy theo instance/config; repositories nhận client/database và ClientSession để test/transaction.

### A1. Kiểu và chuyển đổi

- Mọi document có _id: ObjectId do server tạo; mọi tham chiếu *_id tới document là ObjectId, trừ slug trong API/state. experiments._id nội bộ; experiments.slug duy nhất ổn định: onion-epidermis, photosynthesis-light, seed-germination. State reducer vẫn experiment_id là slug.
- API chuyển _id → id string lowercase 24 hex; ref ObjectId → string cùng dạng. Ngoại lệ: API catalog id, API experiment_id và simulation state.experiment_id đều là slug, service map qua experiments. API không expose experiment ObjectId ở v1. Không dùng Extended JSON cho response REST.
- BSON Date UTC timezone-aware khi đọc; API ISO 8601 milliseconds với Z (ví dụ 2026-11-29T00:00:00.000Z). Không so thời gian theo local timezone. Ví dụ dưới là MongoDB Extended JSON, $oid/$date đại diện BSON, không phải response API.
- int là BSON int32 (validate Python bool không là int); bool là boolean. Counters/sequence 0..2147483647, score 0..100. Text Unicode plain text, trim ở service theo API, không lưu HTML.
- Required nghĩa field phải tồn tại; nullable phải khai báo cả kiểu null. MongoDB không tự điền defaults: service/seed điền trước insert, validator kiểm tra kết quả. Field không ghi default phải được cấp rõ, không suy diễn từ client.
- Validator $jsonSchema: required + bsonType + enum/range/maxLength/maxItems, validationLevel strict, validationAction error; additionalProperties false cho các envelope document và object có schema cố định (kể cả _id). State/params/response được validate theo contract/registry; không cho field tùy ý. Service kiểm tra quan hệ/cross-field/role; MongoDB không tự kiểm tra tham chiếu.
- Không nhận filter/update từ request; reject $ operators, dot paths, unknown fields ở input; query chỉ nhận scalar đã kiểm tra. Projection whitelist không trả password_hash/correct_option_id/response_json.

### A2. Provisioning/seed có thể chạy lại

P03-01 infrastructure; P03-01a core validators/index/seed; P03-01b core repositories; Phase 04 mở từng collection theo task. scripts/create_indexes.py tạo collections/validators/index có tên rõ, so sánh index options; xung đột validator/index phải báo lỗi và kế hoạch nâng schema có kiểm soát, không drop/reset ngầm. collMod không transactional: áp từng collection, ghi checkpoint không chứa PII và chỉ báo success khi kiểm tra đủ; lỗi giữa chừng chạy lại an toàn. Không cần collection kỹ thuật thứ 11.

scripts/seed_database.py validate toàn bộ input trước ghi; experiments upsert theo slug, questions theo question_key. Giữ _id cũ bằng $setOnInsert, không xóa user/attempt, không tự ghi đè luật/answer key đang có kết quả. Seed catalog lặp lại cùng nội dung là no-op; khác nội dung/version phải fail và yêu cầu kế hoạch version/schema. Chưa hỗ trợ nhiều version cùng slug: version 1 cố định; có attempt thì không được thay luật âm thầm. Index unique được tạo trước upsert. Lỗi seed dùng transaction cho nhóm nội dung liên quan, rollback; không đánh dấu hoàn thành một phần.

Tests/seed/index chỉ chạy khi BIOLAB_ENV và DB name thuộc môi trường cho phép; test yêu cầu prefix biolab_test_ và user chỉ có quyền DB test. Seed/index mặc định từ chối production và URI/DB không khớp; không có --force tự vượt guard. Thao tác production là quy trình riêng phải được duyệt và backup trước. App user tối thiểu readWrite đúng DB, không cấp quản trị Atlas; maintenance user riêng có quyền schema/index cần thiết.

Integration tests dùng Atlas test riêng hoặc MongoDB replica set đã có, hỗ trợ transaction; không thêm Docker/dịch vụ trong task. Test fake/mock chỉ kiểm tra unit, không chứng minh unique/validator/rollback/concurrency. Thiếu môi trường integration thì NOT RUN và task yêu cầu integration chưa DONE.

## B. Collections lõi

Mỗi collection bên dưới tự có _id unique index mặc định. Ký hiệu R = required; R/null = required, cho phép null. Tất cả field trong bảng là required trừ ghi khác.

### B1. users — tài khoản giả danh

| Field | BSON / required | Default / validation |
|---|---|---|
| _id | objectId R | Server tạo |
| username | string R | Không default; normalize trim/lower; ^[a-z0-9_]{3,32}$ |
| display_name | string R | Không default; trim 1–60 ký tự, không bắt buộc tên thật |
| password_hash | string R | Werkzeug hash, không plaintext; tối đa 1024, không log/serialize |
| role | string R | student khi đăng ký; enum student/teacher, teacher chỉ CLI |
| created_at | date R | Server UTC now |

Index unique users_username_uq {username:1}. Không nhúng lớp/attempt vào user (tăng không giới hạn). Student chỉ xem public profile mình; teacher chỉ projection member trong lớp được sở hữu, không đọc hash. Role/owner do service kiểm tra trên mỗi request.

```json
{"_id":{"$oid":"000000000000000000000001"},"username":"demo_student","display_name":"Học sinh mẫu","password_hash":"<hash-do-werkzeug-tao-khong-phai-mat-khau>","role":"student","created_at":{"$date":"2026-11-29T00:00:00.000Z"}}
```

### B2. experiments — metadata và steps nhúng

| Field | BSON / required | Default / validation |
|---|---|---|
| _id | objectId R | Server tạo, không public |
| slug | string R | Không default; 1–80, ^[a-z0-9]+(-[a-z0-9]+)*$; registry v1 |
| version | int R | Seed 1, >=1, bất biến với attempt hiện hữu |
| title / description | string R | Không default; title 1–200, description 1–4000 |
| grade | int R | 6..9 |
| objectives / tools | array<string> R | Không default; mỗi mảng 1..30 phần tử, mỗi string 1..500 |
| steps | array<object> R | Không default; 1..50 phần tử; position int >=1, title string 1..200, instruction string 1..2000 |

Index unique experiments_slug_uq {slug:1}. Service kiểm tra position liên tiếp từ 1, không trùng, version/registry khớp. Nhúng steps vì đọc cùng metadata và có trần; không có collection steps riêng. Catalog JSON id → slug lúc seed, API map slug → id. Public đọc projection metadata/steps; student/teacher không sửa; maintenance seed chỉ dữ liệu đã duyệt.

```json
{"_id":{"$oid":"000000000000000000000010"},"slug":"onion-epidermis","version":1,"title":"Quan sát tế bào biểu bì hành","grade":6,"description":"Mô phỏng quy trình quan sát.","objectives":["Luyện quy trình"],"tools":["Nhíp"],"steps":[{"position":1,"title":"Lấy mẫu","instruction":"Chọn nhíp và mẫu hành."}]}
```

Ví dụ rút gọn metadata, không thay bộ steps canonical phải đủ trong data/experiments.json.

### B3. attempts — snapshot authoritative của lần thực hành

| Field | BSON / required | Default / validation |
|---|---|---|
| _id | objectId R | Server tạo |
| student_id / experiment_id | objectId R | User role student / experiment tồn tại |
| experiment_version | int R | Server lấy version, >=1, bất biến |
| assignment_id | objectId hoặc null R/null | null từ Phase 03; trước P04-02 reject non-null |
| state | object R | initial_state(slug,version); đúng bốn field contract, data theo experiment |
| status | string R | active; enum active/completed, bằng state.status |
| last_seq / rejected_count | int R | 0; 0 <= rejected_count <= last_seq |
| score | int hoặc null R/null | null khi active; completed đúng công thức 0..100 |
| started_at | date R | Server UTC now |
| completed_at | date hoặc null R/null | null; completed bắt buộc date >= started_at |

Indexes: attempts_student_started {student_id:1,started_at:-1,_id:-1}; attempts_experiment {experiment_id:1}; attempts_assignment_student {assignment_id:1,student_id:1,started_at:-1,_id:-1} tạo P04-02.

Student chỉ owner đọc/ghi qua reducer. Teacher chỉ đọc attempt có assignment thuộc lớp mình và student enrolled; practice null luôn riêng tư. Repositories map slug API → experiment ObjectId, snapshot map ngược; không lấy student_id/score/state từ body. Lưu version trong attempt; nếu reducer version không hỗ trợ phải fail rõ, không tự replay luật mới.

```json
{"_id":{"$oid":"000000000000000000000020"},"student_id":{"$oid":"000000000000000000000001"},"experiment_id":{"$oid":"000000000000000000000010"},"experiment_version":1,"assignment_id":null,"state":{"experiment_id":"onion-epidermis","version":1,"status":"active","data":{"step":0,"objective":null,"focused":false}},"status":"active","last_seq":0,"rejected_count":0,"score":null,"started_at":{"$date":"2026-11-29T00:00:00.000Z"},"completed_at":null}
```

### B4. action_logs — thao tác đúng/sai và response retry

| Field | BSON / required | Default / validation |
|---|---|---|
| _id / attempt_id | objectId R | Server tạo / attempt tồn tại |
| seq | int R | Không default; >=1, tăng cả domain rejection |
| action_type | string R | Không default; enum registry experiment, max 64 |
| params | object R | Không default; đúng schema action, kể cả object rỗng |
| accepted | bool R | Kết quả reducer, không nhận client |
| feedback_code | string R | Kết quả reducer, 1..64 |
| response_json | object R | Snapshot response JSON đúng API, không BSON IDs |
| created_at | date R | Server UTC now |

Unique index action_logs_attempt_seq_uq {attempt_id:1,seq:1} vừa chống trùng vừa phục vụ log pagination. Response gồm accepted/feedback_code/state/score/last_seq/rejected_count; service validate đúng kết quả đã commit, object key order không có ý nghĩa. Params không PII, không unknown key. Mỗi log riêng vì số thao tác có thể tăng; không nhúng logs/responses vào attempts. Trần body 32 KiB; state đã bounded theo reducer (trial <=10, history <=6), không có array log không giới hạn trong document.

Student không có endpoint sửa/xóa log; chỉ backend insert cùng transaction. Teacher chỉ projection log đúng scope attempt, không response_json, phân trang seq. Ví dụ log bị từ chối dưới có response sau seq=1; attempt snapshot tương ứng phải được cập nhật nguyên tử, không phải trạng thái initial ví dụ B3.

```json
{"_id":{"$oid":"000000000000000000000021"},"attempt_id":{"$oid":"000000000000000000000020"},"seq":1,"action_type":"use_tool","params":{"tool":"dropper","target":"slide"},"accepted":false,"feedback_code":"WRONG_TOOL_TARGET","response_json":{"accepted":false,"feedback_code":"WRONG_TOOL_TARGET","state":{"experiment_id":"onion-epidermis","version":1,"status":"active","data":{"step":0,"objective":null,"focused":false}},"score":null,"last_seq":1,"rejected_count":1},"created_at":{"$date":"2026-11-29T00:00:01.000Z"}}
```

## C. Collections giáo dục

### C1. classrooms — lớp do giáo viên sở hữu

| Field | BSON / required | Default / validation |
|---|---|---|
| _id / teacher_id | objectId R | Server tạo / user role teacher tồn tại |
| name | string R | Không default; trim 1..80 |
| join_code | string R | CSPRNG 8 ký tự ^[A-Z0-9]{8}$, retry unique collision |
| created_at | date R | Server UTC now |

Index classrooms_teacher {teacher_id:1}, unique classrooms_join_code_uq {join_code:1}. Reference teacher, không nhúng members/assignments. Teacher owner tạo/đọc join_code và members; student chỉ tên/id lớp đã enroll, không join_code trong list. Không public member list.

```json
{"_id":{"$oid":"000000000000000000000030"},"teacher_id":{"$oid":"000000000000000000000002"},"name":"Lớp mẫu","join_code":"DEMO1234","created_at":{"$date":"2026-11-29T00:00:00.000Z"}}
```

### C2. enrollments — quan hệ student/lớp

| Field | BSON / required | Default / validation |
|---|---|---|
| _id / classroom_id / student_id | objectId R | Server tạo / lớp tồn tại / user role student |
| joined_at | date R | Server UTC now |

Unique index enrollments_class_student_uq {classroom_id:1,student_id:1}; index enrollments_student {student_id:1,classroom_id:1}. Reference hai bên; không mảng user/class tăng mãi. Join dùng upsert $setOnInsert và xử lý duplicate race như thành công, không thay joined_at cũ. Student join cho mình bằng code, chỉ list lớp mình; teacher đọc membership lớp mình.

```json
{"_id":{"$oid":"000000000000000000000031"},"classroom_id":{"$oid":"000000000000000000000030"},"student_id":{"$oid":"000000000000000000000001"},"joined_at":{"$date":"2026-11-29T00:00:00.000Z"}}
```

### C3. assignments — bài giao trong lớp

| Field | BSON / required | Default / validation |
|---|---|---|
| _id / classroom_id / experiment_id | objectId R | Server tạo / lớp và experiment tồn tại |
| title | string R | Không default; trim 1..100 |
| due_at | date hoặc null R/null | null; quá hạn vẫn làm được |
| created_at | date R | Server UTC now |

Index assignments_class_created {classroom_id:1,created_at:-1,_id:-1}, assignments_experiment {experiment_id:1}. Reference lớp/experiment; teacher owner tạo/đọc, student enrolled đọc. Không đổi bài/experiment sau tạo v1. attempts.assignment_id null có từ Phase 03, P04-02 chỉ bật non-null và thêm index; không rewrite attempt cũ.

```json
{"_id":{"$oid":"000000000000000000000040"},"classroom_id":{"$oid":"000000000000000000000030"},"experiment_id":{"$oid":"000000000000000000000010"},"title":"Thực hành mẫu","due_at":null,"created_at":{"$date":"2026-11-29T00:00:00.000Z"}}
```

### C4. lab_reports — quan sát và kết luận

| Field | BSON / required | Default / validation |
|---|---|---|
| _id / attempt_id | objectId R | Server tạo / completed attempt tồn tại |
| observation / conclusion | string R | Không default; trim 1..2000 Unicode chars |
| created_at / updated_at | date R | UTC now khi tạo; chỉ updated_at đổi khi sửa |

Unique index lab_reports_attempt_uq {attempt_id:1}. Reference attempt, không copy state vào report; lấy completed snapshot khi đọc. Atomic upsert theo attempt, duplicate race đọc lại/update; last committed write wins cho hai edit đồng thời, không tạo nhiều report. Student owner sửa/đọc, teacher đúng scope chỉ đọc, không tự AI sinh/chấm kết luận.

```json
{"_id":{"$oid":"000000000000000000000050"},"attempt_id":{"$oid":"000000000000000000000020"},"observation":"Quan sát trong mô phỏng.","conclusion":"Kết luận minh họa.","created_at":{"$date":"2026-11-29T00:10:00.000Z"},"updated_at":{"$date":"2026-11-29T00:10:00.000Z"}}
```

Ví dụ C4/C6 chỉ hợp lệ sau khi attempt B3 đã completed; không seed reports/results mẫu vào attempt active.

### C5. questions — ngân hàng câu hỏi có version

| Field | BSON / required | Default / validation |
|---|---|---|
| _id / experiment_id | objectId R | Server tạo / experiment tồn tại |
| question_key | string R | Seed key ổn định 1..80, ^[a-z0-9_-]+$ |
| experiment_version | int R | Server seed, >=1, bằng version bộ câu hỏi |
| prompt | string R | Không default; 1..2000 |
| options | array<object> R | 3..4 phần tử; mỗi {id:string 1..16,text:string 1..500} |
| correct_option_id | string R | Không default; phải thuộc options.id |

Unique index questions_key_uq {question_key:1}; index questions_experiment_version {experiment_id:1,experiment_version:1}. Service kiểm tra option ids khác nhau, correct id tồn tại, tối đa 20 câu/version/experiment. Nhúng options có trần; reference experiment. data/questions.json id logical được map thành question_key khi seed, không biến thành ObjectId; API question.id/question_id dùng string của _id. Lưu key để seed lại giữ _id. Không sửa đáp án/version đã có result; dùng kế hoạch version được duyệt.

Student chỉ đọc public projection ở completed attempt của mình, không correct_option_id/question_key; teacher không có endpoint sửa hoặc lấy answer key; chỉ maintenance seed được duyệt.

```json
{"_id":{"$oid":"000000000000000000000060"},"question_key":"onion-q1","experiment_id":{"$oid":"000000000000000000000010"},"experiment_version":1,"prompt":"Dụng cụ nào dùng để lấy mẫu?","options":[{"id":"a","text":"Nhíp"},{"id":"b","text":"Ống nhỏ giọt"},{"id":"c","text":"Lamen"}],"correct_option_id":"a"}
```

### C6. quiz_results — mỗi lần nộp là document riêng

| Field | BSON / required | Default / validation |
|---|---|---|
| _id / attempt_id | objectId R | Server tạo / completed attempt tồn tại |
| answers | array<object> R | 1..20; mỗi {question_id:objectId,option_id:string 1..16} |
| score | int R | Server floor(100*correct/total), 0..100 |
| created_at | date R | Server UTC now |

Index quiz_results_attempt_created {attempt_id:1,created_at:-1,_id:-1}. Reference attempt/questions; answers bounded đúng tập câu của version, không duplicate, option thuộc question. Không nhúng mọi lần nộp vào attempt. Student owner submit/đọc điểm, teacher đúng scope chỉ điểm/latest result, không trả answers/đáp án v1. Nộp lại tạo result mới, không phải action idempotency; không gộp điểm quiz với thực hành.

```json
{"_id":{"$oid":"000000000000000000000070"},"attempt_id":{"$oid":"000000000000000000000020"},"answers":[{"question_id":{"$oid":"000000000000000000000060"},"option_id":"a"}],"score":100,"created_at":{"$date":"2026-11-29T00:11:00.000Z"}}
```

Ví dụ C6 rút gọn bộ câu hỏi còn một; dữ liệu chạy thật phải đủ đúng bộ 3..20 câu được seed theo API giáo dục.

## D. Phân quyền, concurrency, atomicity và truy vấn

### D1. Quyền và quan hệ

Student chỉ owner attempts/reports/results, enrollment của mình và assignments lớp đã join. Teacher chỉ classrooms do mình tạo và dữ liệu attempts có assignment liên kết lớp đó, với student enrolled. Không nhận student_id/teacher_id từ body để đổi owner; tài nguyên ngoài scope 404, role sai 403. Kiểm tra quan hệ trong service, filter repo luôn có scope, không query toàn bộ rồi để frontend lọc. MVP không xóa user/class/experiment/enrollment, đổi role hay cascade; sau này cần quy trình giữ/audit tham chiếu riêng. Không email/ngày sinh/địa chỉ/ảnh trẻ em.

### D2. Giao thức action nguyên tử

1. Xác thực/CSRF/owner trước replay; validate envelope/schema từ contract. Bắt đầu ClientSession.with_transaction trên Atlas replica set, readConcern snapshot, writeConcern majority, primary. Mọi đọc/ghi trong callback nhận cùng session, chạy tuần tự, không HTTP/LLM hay side effect ngoài DB.
2. Đọc attempt + log theo (attempt_id,seq). Có log và action structurally equal (bỏ thứ tự key object, giữ thứ tự array/kiểu) → trả response_json đã lưu, kể cả completed. Có log khác payload hoặc seq nhảy không đúng last_seq+1 → 409 SEQUENCE_CONFLICT. Nếu seq <= last_seq nhưng thiếu log thì vi phạm invariant: 503 INCONSISTENT_ATTEMPT theo D3, không tự dựng response.
3. Nếu seq mới và completed → 409 ATTEMPT_COMPLETED. Áp Python reducer đúng slug/version: domain reject vẫn log/tăng rejected_count; malformed 400 không log.
4. Update attempt bằng CAS filter {_id,student_id,last_seq:previous,status:"active"}, set snapshot/status/counters/score/completed_at, matched_count phải bằng 1. Insert action_logs với unique (attempt_id,seq) và exact response. Hai write ở cùng transaction, thứ tự không làm thay đổi atomicity; lỗi một bước abort cả hai.
5. Commit xong mới trả 200. Write conflict được transaction retry với giới hạn thời gian dưới request budget; callback tính lại từ state đã đọc. Unique race phải abort transaction, đọc lại log với majority và kiểm tra payload/owner; cùng payload replay, khác 409. Không nuốt lỗi rồi tiếp tục session đã abort.

seq chính là idempotency key trong phạm vi attempt, không cần collection riêng. UI một request đang chờ không thay thế CAS vì nhiều tab/instances. Driver with_transaction có thể chạy callback/commit lại; ID/time cho action có thể chuẩn bị một lần trước callback để retry ổn định, không gửi response trước commit. Không dùng mutex RAM vì Vercel có nhiều instance.

### D3. Lỗi ghi một phần, mất kết nối và kiểm chứng

Transaction bảo đảm log và snapshot commit cùng nhau hoặc không có gì; không có compensation update điểm sau response. Commit outcome không xác định/timeout trả 503 STORAGE_UNAVAILABLE nếu còn kết nối HTTP, không đoán thất bại/thành công, không tự tăng seq; client retry nguyên seq/action hoặc GET snapshot. Lần retry kiểm tra log đã commit trước reducer. Không dùng retryableWrites riêng để thay multi-document transaction. Hết retry budget thì 503; service không trả success khi write lỗi. Unsupported transaction topology là blocker cấu hình, không fallback ghi rời.

Invariant: log seq liên tiếp 1..last_seq; rejected_count khớp logs accepted=false; latest response khớp snapshot/điểm. Nếu phát hiện thiếu log/corruption ngoài giao thức, dừng write attempt, 503 INCONSISTENT_ATTEMPT, log kỹ thuật chỉ opaque id, cảnh báo vận hành. Repair chỉ bằng quy trình được duyệt: backup, replay logs/version đáng tin trên DB test, đối chiếu snapshot rồi restore/correct có audit; không bù log giả hoặc tin state client. Test injection lỗi insert/update/commit, duplicate replay sau timeout, hai client cùng seq cùng/khác payload trên replica set thật.

### D4. Truy vấn và giới hạn tăng trưởng

Latest attempt theo started_at DESC,_id DESC; latest quiz theo created_at DESC,_id DESC của đúng attempt. Dashboard qua enrollments → assignments/classroom scope → attempts; aggregation $lookup/pipeline hoặc truy vấn batch bounded qua repositories; teacher không thấy practice độc lập. attempts_experiment hỗ trợ thống kê theo thí nghiệm, action_logs unique index hỗ trợ log theo attempt. Các list limit 1..100/default20, offset >=0; log cursor after_seq >=0, limit <=100. CSV stream cursor có scope, không ghi file local; đo request budget khi release, không cắt dữ liệu âm thầm.

Không có array members, attempts, results hoặc logs nhúng không giới hạn. State bị giới hạn bởi reducer, metadata/options/answers có maxItems. Retention/backup/xóa thủ công cần policy được duyệt trước lớp thật, không TTL tự xóa log làm mất khả năng phân tích hay replay.
