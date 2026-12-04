# 3D-D2-P06 — Existing pipeline / action bridge contract v1

Pilot `onion-epidermis@1`,headless integration cho P07;không reducer/endpoint/
scoring policy mới.Không mở public practice UI hoặc9lab khác trong P06.

## T01 — Pipeline và hợp đồng đã audit

Nguồn:`public/js/views/microscope-view.js` → `lab.js::createLabController.dispatch`
→ transport hiện có.Guest:`simulation/local-transport.js` → JS engine/microscope
reducer.Tài khoản student:`app.js` lấy/tạo attempt và mount controller với
`createHttpTransport(attemptId,{experimentId,version})`;API helper same-origin,
cookie/CSRF → Flask `routes/experiment.py` → `services/attempts.py` → Python
simulation engine/microscope → repositories attempts/action_logs.

Specs đã đối chiếu:05-API_CORE phần A/C/D và services/repositories implementation;
transaction/CAS/replay code thật của attempts service,grading.py,tests/python/
test_attempts.py.Giữ contract core/snap/effects P01–P05.

| Action thật | Validation / outcome hiện có |
|---|---|
| use_tool `{tool:'forceps',target:'onion'}` | step0→1 |
| use_tool `{tool:'onion_sample',target:'slide'}` | step1→2 |
| use_tool `{tool:'dropper',target:'slide'}` | step2→3 |
| use_tool `{tool:'coverslip',target:'slide'}` | step3→4 |
| use_tool `{tool:'prepared_slide',target:'microscope'}` | step4→5,objective=4 |
| set_objective `{x:4\|10\|40}` | Integer allowlist;step<5→NOT_MOUNTED.Tăng cần focused,không bỏ mức:FOCUS_FIRST/START_LOW.Đổi mức xóa focus,cùng mức giữ focus |
| focus `{mode:'coarse'\|'fine'}` | step<5→NOT_MOUNTED;coarse khi objective khác4→USE_FINE_FOCUS;accepted đặt focused=true |
| observe `{}` | step<5→NOT_MOUNTED;chưa focus→FOCUS_FIRST;accepted→status completed,COMPLETED |

Envelope action exact `{type,params}`,unknown/missing fields/types bị validation
từ chối.Sai thứ tự/cặp use_tool hợp lệ về schema→WRONG_TOOL_TARGET.Không thay
luật để geometry luôn accepted.Hai UI chỉ sinh cùng payload,không sinh điểm.

- Domain rejection là result accepted=false,200,step giữ nguyên,seq và
  rejected_count tăng;backend vẫn có log.Active score=null;completed score do
  grading hiện có tính `max(0,100-5*rejected_count)`.Guest chỉ minh họa local,
  không DB/log persistent;student lấy score từ server.
- Server POST actions exact `{seq,action}`;không position/transform/client state/
  score/role/student_id.Owner check trước replay;ObjectId nội bộ,API24hex string.
  Snapshot/log cùng session transaction+CAS last_seq+unique(attempt,seq),không
  ghi rời.Duplicate same seq/equal action trả stored JSON,không phạt/log lần2.
-400 INVALID_ACTION/INVALID_INPUT không consume seq/log;401/403auth-role-CSRF,
 404owner/path errors;409SEQUENCE_CONFLICT hoặc ATTEMPT_COMPLETED;503storage/
  inconsistent attempt.Mới sau completed:backend409,guest raw reducer có
  ALREADY_COMPLETED;UI2D và bridge đều khóa controls khi completed.
- HTTP transport giữ exact pending seq/action khi timeout/503retryable;chỉ nút
  retry/controller.retry hiện có được gửi lại.409clear pending rồi GET reconcile,
  không tự submit lại.503INCONSISTENT_ATTEMPT và401/403/404 fatal dừng writes.
- API helper giữ credentials:same-origin,X-CSRF-Token trong memory;CSRF_FAILED
  refresh session nhưng không replay mutation.Chưa auth/teacher không có student
  attempt route;backend vẫn enforce,không tin bridge để cấp quyền.
- Guest không gọi attempts.Student route giữ attempt ID trong URL/transport
  closure;resume GET,làm lại POST attempt mới qua UI hiện có.POST tạo attempt
  timeout không âm thầm retry.Mode switch không gọi reset/transport factory.

## T02 — Allowlist input / controller observer

`experiments/onion-action-adapter.js::mapOnionIntent` dùng5rule ID/source/target/
anchor thật từ ONION_SNAP_RULES và tool/target audit ở trên.Kết quả luôn được
xây mới từ allowlist,không nhận action ID do caller tự chỉ định.

Input snap exact schema P04:
`{version:1,type:'snap',token,ownerId:'onion-epidermis',sourceId,targetId,
sourceAnchorId,anchorId,ruleId,transform:{position,quaternion,scale}}`.
Token positive safe integer,TRS finite/quaternion unit/scale positive,IDs phải
khớp toàn bộ rule.Hover/camera/select/drag/drop/cancel/unmapped/extra fields
không là business action.Bridge còn yêu cầu **chính frozen intent reference đang
pending trong snap controller**,không nhận clone/forged token/replay đã dùng.
Geometry sai/unsupported pair không tạo action;parity áp dụng cùng mapped actions.

Controls không cần snap:

```js
{version:1,type:'control',control:'objective',value:4} // or10,40 → set_objective
{version:1,type:'control',control:'focus',value:'fine'} // or coarse → focus
{version:1,type:'control',control:'observe'} // → observe,params:{}
```

`createLabController` bổ sung `getState()` và `subscribe(listener)→unsubscribe`.
Không đổi dispatch/reset/retry transport entrypoint,callbacks2D hoặc endpoint.
State frozen/deep copied:
`{experimentId,version,generation,busy,blocked,destroyed,snapshot}`.
Observer event có cùng context và `type:'status'|'snapshot'|'result'|'error'|
'reset'|'destroy'`,`action` correlation khi có;error summary chỉ code/status/
message/retryable/fatal,không stack/token/secret.Subscribe replay snapshot hiện
tại để scene mount/resume;observer exceptions/reentrant controller mutation được
cô lập.Mọi 2D/3D result vẫn render qua view2D/onFeedback trước observer notification.
Snapshot cũ sau destroy không render hoặc trả như response thành công.

## T03 — Bridge settlement / stale / retry

`core/experiment-bridge.js::createExperimentBridge` nhận **controller đang dùng
cho2D**,experimentId/version,mapIntent,snap,visual facade và onChange.
Nó không tạo transport/attempt hoặc request.`submit(intent)` trả Promise result
hiện có hoặc undefined nếu unmapped/busy/blocked/stale/disposed.

- Reservation đồng bộ chặn double submit ngay trong stack.P01/P04 callback chỉ
  quan sát;dispatch được defer một microtask,kiểm tra lại controller generation/
  busy/blocked rồi gọi controller.dispatch.Không mutate core/snap reentrantly.
- Accepted result:TRS lấy từ canonical layout dẫn xuất **snapshot trả về**,gọi
  snap.commit(token,TRS),sau đó sync/play P05.Rejected/network error rollback
  provisional trước sync snapshot.Khi target geometry đổi và commit bị từ chối,
  renderer snapshot vẫn thắng;không giữ source sai authoritative state.
- Domain error dùng accepted/feedback_code supplied và P05 error feedback;
  network/server error giữ error contract/blocked/retry của controller,không tự
  trừ điểm hoặc phát hiệu ứng “sai nghiệp vụ”.Error có snapshot409 sync hình mới;
  error không snapshot giữ canonical snapshot trước request.
- Controller observer correlation giữ action gốc khi user retry.Result replay
  cập nhật snapshot nhưng scene mới không replay animation gesture cũ.
- Generation reset đổi context;dispose unsubscribe ngay,cancel pending queued
  work.Scene cũ bỏ response;controller chung vẫn hoàn tất request hợp lệ và2D
  nhận snapshot.Scene remount subscribe snapshot hiện tại hoặc nhận result
  pending bằng sync,không tạo attempt/action hoặc replay cũ.
- Visual fault dừng bridge,cleanup session và giữ2D hoạt động.Controller.destroy
  tự đóng session/selection/snap/effects,các late update/submit không sửa model.

Visual facade có `transformFor`, `present`, `clear`, `prepareSubmit`, `setBusy`,
`dispose`;nó chỉ render result,không quyết định business acceptance.

## T04 — Session composition / ownership / P07 seam

`experiments/onion-practice-session.js::createOnionPracticeSession({controller,
scene,camera,domElement,controls,content,reducedMotion?,onFeedback?,onChange?,
isOccupied?})` compose P01/P02/P03/P04/P05 với bridge,support riêng onion@1.
Không sở hữu Scene Engine/content/controls,không mount public practice UI.

API:`submit`, `update(nowMs)`, `dispose`, `getState`,read-only picker/selection/snap
getters.P07 dùng instance controller trong mountLab,không tạo controller/attempt
thứ2;gọi session.update ở render loop hiện có,dispose session trước scene owner.
P06browser dùng renderer platform seam có sẵn,không RAF hoặc endpoint mới.

- before pointerdown capture chạy trước picker/drag arm:dispose effect lease,
  reapply canonical pose rồi mới lấy hit,không kéo từ partial tween.Hover/camera/
  selection không dispatch business action.
- Trong request,canvas inert và input gate đóng,controls business disabled qua
  onChange;không rollback provisional vì chỉ tắt input.P03 hoàn thành gesture
  trước khi dispatch microtask nên không còn controls/capture ownership conflict.
- Snap pending giữ TRS tạm cho tới result/error.P05 chỉ nhận snapshot supplied.
  `onion-effects.js` export thêm projectOnionState/getOnionVisualLayout,pure derived
  layout dùng chung cho commit và renderer,không duplicate reducer/score rules.
- Effect views được reuse cho controls/result khi còn lease;gesture/mode thay
  ownership thì dispose/recreate overlay.Không dispose borrowed materials.
- Reset dùng flow2D/controller generation hoặc student new-attempt route.Mount/
  resume dựng từ snapshot trực tiếp;mode dispose không gọi controller.destroy.
  Context loss chỉ dispose3D,shared2D tiến trình vẫn còn.

Backend/services/repositories/API/auth/CSRF/scoring/transactions giữ nguyên.
Production2D/preview vẫn lazy và không tải session trên đường2D.P07 sẽ thêm UI/
lazy entrypoint/static whitelist cần thiết;P06 harness dùng test-only page.route.

## Kiểm chứng / giới hạn

Guest browser dùng chính controller/view/local reducer hiện có.HTTP student
browser dùng real transport/API helper với **protocol server mock**,không Atlas.
Mock xác minh body/CSRF/seq/retry/records/attempt continuity,không chứng nhận role
auth thật hoặc transaction persistence.Python/backend suite hiện có kiểm tra
parity offline;Atlas integration chỉ chạy khi có test env được phép.

Phiên P06 không có BIOLAB_TEST_MONGODB_URI/DB_NAME cấu hình;không đọc/ghi DB thật
hoặc mở rộng credential exception D23/D25.Tất cả persistence/transaction thực
ghi NOT RUN,không suy từ mock ra PASS.Task cho phép ghi NOT RUN khi chưa có env.
Evidence/lệnh thật: [P06_EVIDENCE.md](P06_EVIDENCE.md).
