# REST API — chức năng giáo dục v1

> DEFERRED theo D24: toàn bộ API LMS bên dưới là thiết kế tham khảo, chưa triển khai. Các ID P04 cũ trong tài liệu này thuộc namespace LMS-P04, không phải roadmap Phase4 mở rộng lab mới.

Dùng quy ước JSON, CSRF, status/error của `05-API_CORE.md` phần A/C. Tất cả endpoint yêu cầu login và role tương ứng. Resource không thuộc scope trả 404, role sai 403. Field optional không bắt buộc trừ khi nêu. UI không thay thế server permission check. Tất cả document IDs/question_id là ObjectId serialize string theo API_CORE A; experiment_id vẫn slug; due_at/created_at/updated_at là UTC ISO với Z, không Extended JSON. Repository map BSON và DTO, input không nhận object filter/$ operators. Các list classrooms/members/assignments/progress/history dùng limit 1..100 (default20), offset >=0 (default0), trả kèm limit/offset; sort created_at DESC,id DESC (enrollment theo joined_at, progress theo student id tăng). UI có pagination, không cắt dữ liệu âm thầm.

## A. Lớp học (P04-01)

Classroom public shape `{id,name,created_at}`; teacher shape thêm `join_code`. Tên lớp trim 1–80. Join code random 8 ký tự uppercase chữ/số (CSPRNG, unique, retry collision), input normalize uppercase trim. Unique index join_code chống race; upsert enrollment theo classroom_id/student_id + unique compound, retry join không đổi joined_at. Không lưu tên thật bắt buộc. Không expose member list cho student.

| Endpoint | Request | Result |
|---|---|---|
| POST /api/classrooms (teacher) | `{name}` | 201 teacher shape |
| GET /api/classrooms (student/teacher) | — | `{classrooms:[shape]}`: enrolled hoặc owned, đúng role |
| POST /api/classrooms/join (student) | `{join_code}` | 200 classroom public shape; join lại idempotent; code không tồn tại 404 |
| GET /api/classrooms/<id>/members (teacher) | — | `{members:[{id,username,display_name,joined_at}]}` |

## B. Giao bài (P04-02)

Assignment `{id,classroom_id,experiment_id,title,due_at,created_at}`. Title trim 1–100; due_at null hoặc ISO UTC hợp lệ, không bắt buộc tương lai; quá hạn vẫn làm được, UI ghi trễ. Teacher chỉ lớp mình, student chỉ lớp enrolled. Experiment có implementation v1. UI student chọn bài tạo POST attempt với assignment_id (server verify lớp + experiment). Không sửa assignment sau tạo trong MVP.

| Endpoint | Request | Result |
|---|---|---|
| POST /api/classrooms/<id>/assignments (teacher) | `{experiment_id,title,due_at?:string|null}` | 201 assignment |
| GET /api/classrooms/<id>/assignments (both) | — | `{assignments:[assignment]}` |
| GET /api/assignments (student) | — | `{assignments:[assignment]}` tất cả lớp enrolled |

## C. Báo cáo (P04-03)

Report `{id,attempt_id,observation,conclusion,created_at,updated_at,simulation_state}`; state lấy từ completed attempt, không client edit. Cả observation/conclusion trim 1–2000 Unicode chars, plain text (escape khi render); không lưu HTML. `PUT /api/attempts/<id>/report` student owner, body `{observation,conclusion}`, atomic upsert theo attempt_id + unique index, 201 lần đầu/200 cập nhật; hai save đồng thời last committed write wins, giữ created_at; active 409 `ATTEMPT_NOT_COMPLETED`. `GET /api/attempts/<id>/report` owner student, 200 report hoặc 404; teacher truy cập từ dashboard endpoint phần E. UI sau hoàn thành hiển thị hướng dẫn, snapshot read-only, edit/save text, tải lại vẫn thấy dữ liệu.

## D. Quiz (P04-04)

Seed `data/questions.json` dạng `{questions:[{id,experiment_id,experiment_version,prompt,options:[{id,text}],correct_option_id}]}`; tối thiểu 3 câu/experiment, 3–4 lựa chọn, duy nhất một đáp án. Seed id logical map sang questions.question_key để upsert giữ ObjectId; public question.id và submitted question_id là ObjectId string, option_id giữ key. Bộ 3..20 câu/experiment/version, options 3..4, không đổi answer key đã có result. Teacher rà soát nội dung. Question public `{id,prompt,options}`. Quiz gắn completed attempt, không lộ correct_option_id.

- `GET /api/attempts/<id>/quiz`: student owner, completed; `{questions:[public],latest_result:null|{id,score,created_at}}`.
- `POST /api/attempts/<id>/quiz`: `{answers:[{question_id,option_id}]}`. Đủ đúng tập question ids, không duplicate, option hợp lệ; 400 nếu sai schema; tính `floor(100 * correct / total)`, insert kết quả, 201 `{id,score,created_at}`. Không trả đáp án trong v1. Có thể retake, mỗi lần record mới. Nếu chưa completed 409; không có question seed thì lỗi rõ, không chia 0.

## E. Dashboard giáo viên và CSV (P04-05, P04-06)

- `GET /api/teacher/assignments/<id>/progress`: assignment thuộc lớp của teacher; `{assignment,students:[{id,username,display_name,latest_attempt:null|{id,status,score,started_at,completed_at,rejected_count},latest_quiz_score:null|int,has_report:bool,late:bool}]}`. Bao gồm chưa làm; latest attempt theo started_at,id; `late` true nếu due_at và latest started_at > due_at (chưa làm false). Quiz/report gắn attempt mới nhất. Không cộng điểm giữa các lần.
- `GET /api/teacher/assignments/<id>/students/<student_id>/attempts`: kiểm tra student enrolled; `{attempts:[full snapshot...]}` thuộc assignment, không lấy independent attempts.
- `GET /api/teacher/attempts/<id>`: chỉ attempt có assignment thuộc lớp teacher và student enrolled; `{attempt:full_snapshot,logs:[{seq,action_type,params,accepted,feedback_code,created_at}],report:null|report,latest_quiz_result:null|{id,score,created_at}}`; logs sorted seq, query after_seq >=0 default0 và logs_limit 1..100 default20; trả next_after_seq:null|int khi còn trang (trang tiếp theo cùng endpoint, không lặp state mutation). Không trả response_json hoặc đáp án. Report/quiz result không trả answers.
- `GET /api/teacher/assignments/<id>/export.csv`: same scope/progress, UTF-8 CSV có header `student_id,username,display_name,status,score,rejected_count,quiz_score,has_report,late`; no attempt status `not_started`, null fields blank. Dùng csv.writer, escape mọi cell text bắt đầu (kể cả sau khoảng trắng) bằng =,+,-,@,tab,CR,LF để ngăn spreadsheet formula injection, content-disposition filename cố định từ assignment ObjectId đã validate, không dùng tên lớp/input thô. Export stream cursor qua repository với cùng scope, không ghi file lên filesystem; export gồm toàn bộ lớp, không chỉ trang progress hiện tại. Không export log/observation text hoặc secret. Không cache shared dữ liệu riêng tư.

UI: teacher chọn lớp → assignment → bảng tiến độ → lịch sử của từng student → chi tiết attempt và log phản hồi. Empty state, lỗi quyền, tải lại; CSV không public URL, dùng session same-origin. Không expose username/names cho guest hoặc student khác.

Truy vấn giáo dục qua repositories: enrollments/student_id → classrooms/assignments; teacher_id → classroom scope → assignment → attempts(student_id,started_at,_id). Dùng index theo 04-DATABASE C/D, aggregation/projection server-side hoặc batch queries bounded, không tải mọi log/result vào một document hay lọc quyền bằng JavaScript. Missing reference/role sai bị chặn trước ghi. Không cascade/xóa lớp hoặc sửa điểm qua dashboard v1.
