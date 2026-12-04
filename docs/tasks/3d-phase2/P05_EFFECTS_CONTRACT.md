# 3D-D2-P05 — Effects / animation contract v1

Presentation only, pilot `onion-epidermis`. P05 không nối reducer/network,
không tạo action/score/state nghiệp vụ. P06 sẽ cấp kết quả đã xác nhận.
Production2D/preview và các contract P01–P04 giữ nguyên.

## T01 — Inventory / mapping đã xác minh

Nguồn: `simulation/microscope.js`, `simulation/engine.js`, `local-transport.js`,
`http-transport.js`, `views/microscope-view.js`, Day1 `assets/lab-tools.js`,
`experiments/onion-workbench.js` và [P04_SNAP_CONTRACT.md](P04_SNAP_CONTRACT.md).
Fixture nguồn thật: `tests/fixtures/simulation/onion-epidermis.json`,scenario đầu
có23kết quả expected(state/accepted/feedback_code),1lỗi schema không có snapshot.
Không import/chạy reducer trong lớp effects hoặc harness.

Snapshot có `{state:{experiment_id,version,status,data:{step,objective,focused}},
last_seq,score,rejected_count}`. Chỉ đọc state và last_seq; không lưu/đọc score,
rejected_count,attempt/user ID. Step0–4:objective=null/focused=false;step5:
objective4/10/40. Completion do status supplied,không suy từ vị trí3D.

| State / accepted action thật | Hình dựng trực tiếp từ snapshot | Animation ngắn nếu có transition liên tiếp |
|---|---|---|
| step0 |7model ở vị trí Day1,ẩn onion-sample chưa lấy;không nước | không |
| step1 / use_tool(forceps,onion) | Hiện onion-sample ở vị trí khay Day1 | Mảnh mẫu từ onion-bulb/anchor:sample `[0,.5,0]` về khay |
| step2 / use_tool(onion_sample,slide) | Mẫu tại glass-slide/anchor:sample `[0,.04,0]` | Mẫu từ khay đến anchor thật |
| step3 / use_tool(dropper,slide) | Hiện lớp nước minh họa trên lam | Một giọt rơi ngắn,không mô phỏng thủy động học |
| step4 / use_tool(coverslip,slide) | Lamen tại sample anchor +localY.08,theo P04 | Lamen từ khay lên mẫu |
| step5 / use_tool(prepared_slide,microscope) | Lam tại microscope/anchor:stage `[0,1.11,.2]`;mẫu/nước/lamen đi theo | Lam và các phần gắn đi cùng từ bàn đến stage |
| step5 / set_objective{x:4/10/40},focus{mode:coarse/fine},observe{} | Caption lấy đúng objective/focused/status supplied | Highlight kính +message success/error;không tự xoay lens hoặc tạo hình ảnh sinh học mới |
| rejected result bất kỳ | Dựng đúng snapshot supplied,không chạy animation chuẩn bị | Outline đỏ target và message theo feedback_code |

`ONION_EFFECT_MAPPING` export5pairs thật từ `experiments/onion-effects.js`.
Param keys như bảng là viết tắt; action thật là `{type:'use_tool',params:{tool,target}}`.
`prepared_slide` vẫn là model `glass-slide`,không tạo model ID mới.
Nhíp/dropper return về inventory; đây là animation minh họa mẫu/nước,không mô
phỏng kỹ thuật cầm dụng cụ thật. Không hóa chất nhuộm,không tự thêm nhân/lục lạp.
Nước dùng màu0x5aafce đã có trong dropper Day1,không biểu thị đổi màu sinh học.
Caption40×/400× và thành tế bào lấy từ UI2D hiện có,không phải đo/ảnh thực nghiệm.
Sơ đồ thị kính2D giữ nguyên;lớp P05 chưa dựng trường nhìn quang học3D.

## T02 — Controller dùng chung

`core/effect-controller.js::createEffectController({view,reducedMotion?,onFeedback?})`
không import Three.js/reducer/DOM/HTTP,không tạo RAF,timer,Promise hoặc listener.
Driver view cung cấp `project(state)` (projection phẳng immutable),`isAlive()`,
`sync(projection)`,`begin(result)→{duration,...plan}`,`frame(plan,progress,state)`,
`caption(state)`,`message(code)`,`dispose()`. Pilot có duration600ms.

| API | Hành vi |
|---|---|
| syncFromState(snapshot,{reset=false,generation?}={}) | Validate/sync ngay,hủy transient;mount/resume không replay.Nếu generation được cấp phải khớp.Reset rõ ràng mới nhận sequence thấp và tăng generation |
| play({...response,action},{generation}) | Cần token hiện tại đã capture khi đăng ký/yêu cầu;chỉ nhận accepted:boolean/feedback_code/state/last_seq/action supplied;snapshot sync trước,animation chỉ trang trí |
| update(nowMs) | Gọi từ render loop hiện có;ms monotonic,không tích lũy dt/step nghiệp vụ;NaN/backwards time không làm model nhảy;tab pause dài kết thúc tại canonical visual |
| cancel() | Bỏ transient,giữ hình canonical mới nhất;không rollback business state |
| dispose() | Terminal/idempotent,ngăn late update/play/sync,trả lease và dispose overlay resources |
| getState() | Frozen `{disposed,active,lastSeq,generation}`,không trả mutable business snapshot |

onFeedback nhận frozen `{kind:'state'|'success'|'error',message,caption?,seq}`.
Kind chỉ từ accepted supplied;không từ snap geometry. Observer lỗi được cô lập,
reentrant mutation trả false. UI dùng role=status/textContent như cơ chế hiện có.
Snapshot/action đầu vào không bị sửa;projection giữ vài trường cần redraw,
không là source of truth mới. Invalid/inconsistent snapshot bị báo lỗi trước
khi ngắt transient hiện tại;P06 phải xử lý lỗi adapter bằng teardown/fallback.

## T03/T04 — Sync, interruption và lifecycle

- Một transient tối đa,không queue. Event mới hơn thay ngay event cũ;visual mới
  không chờ animation xong. Transition step không liên tiếp/không có before chỉ
  dựng snapshot+highlight kết quả mới,không replay lịch sử chuẩn bị.
- last_seq tăng trong một attempt;duplicate same seq/same projected state không
  replay và không ngắt tween.Same seq/different state → INCONSISTENT_EFFECT_SNAPSHOT;
  seq cũ → false.Sync rõ ràng cùng snapshot vẫn settle ngay nếu đang tween.
- Reset/new attempt: `syncFromState(initial,{reset:true})` tăng generation;callbacks
  capture generation cũ bị từ chối.Controller reference cũng phải gắn với mount,
  không lookup controller mới khi callback cũ trả về.
- Mount/resume:sync snapshot hiện tại trực tiếp.Snapshot trễ cần truyền generation
  đã capture;không bật reset chỉ để chấp nhận reply sequence thấp.
- Caller cung cấp `reducedMotion:()=>matchMedia('(prefers-reduced-motion: reduce)').matches`
  theo media query đã có của UI.Khi reduce,không begin tween;giữ caption/state
  cuối ngay.Preference đổi giữa tween được kiểm tra ở update và settle ngay.
  Không thêm loop hay listener cho media query trong controller.
- Dispose trước đổi lab/mode/owner Scene Engine/contextloss.Sau dispose,callback
  cũ không thay model.Alive guard phát hiện root detached,registry/parent đổi hoặc
  borrowed transform/visibility bị owner khác sửa,dừng effects thay vì ghi đè.

Ví dụ bàn giao P06 (chỉ mô tả hook,không phải integration đã triển khai):

```js
effects.syncFromState(snapshot); // mount/resume, no history animation
const generation = effects.getState().generation; // capture at request/subscription
// After an existing controller supplies a confirmed result:
effects.play({ ...confirmedResult, action }, { generation });
// Existing render callback, not another requestAnimationFrame:
effects.update(nowMs);
// Reset/new attempt:
effects.syncFromState(initialSnapshot, { reset: true });
// Before releasing scene resources:
effects.dispose();
```

Không gọi sync(snapshot) rồi play(same response) để yêu cầu animation:sync coi
snapshot đó đã hiển thị,play cùng seq sẽ bị loại. Chọn play cho confirmed event
hoặc sync cho resume/reconciliation. Schema validation errors không có snapshot
không là effect result;UI/controller hiện có xử lý chúng,không tạo sequence giả.

## Ownership và giới hạn pilot

`createOnionEffectsView({scene,content})` dùng7borrowed model Day1,cùng parent
content.root.Phép đặt anchor tính trong frame đó,hỗ trợ transformed workbench,
không reparent.Giữ geometry/material/color/opacity borrowed nguyên vẹn;
chỉ lease transform/visibility cho view.Canonical rest lấy từ WORKBENCH_LAYOUT
và root TRS Day1,không từ pose cũ lúc mount;reset không giữ sót vị trí kéo/snap.
Transform/visibility lúc nhận lease lưu riêng để trả owner.Khi dispose,chỉ restore lease baseline nếu
object còn cùng parent và đúng transform/visibility view vừa áp dụng;không ghi
đè external authoritative update mới.Root đã rời scene thì không restore models.

Overlay root riêng `onion-effects` đặt trực tiếp dưới scene,không chuyển ownership
cho Scene Engine content:3geometry+3material (water sphere,drop sphere,Box3Helper),
không texture.Không allocate thêm GPU objects mỗi event/frame;resources reuse tới
dispose,raycast rỗng.Outline xanh/đỏ là kết quả nghiệp vụ supplied,khác snap
gần đích xanh/provisional tím của P04.Luôn dispose effects trước scene owner.

P06 phải cancel gesture/snap và điều phối lease trước khi sync effects;không để
P03drag/P04provisional và P05 cùng sở hữu transform một model.P05 không tự suy
readiness/capability/scoring hoặc khóa bước dựa trên thời lượng animation.
P06/P07 sẽ nối state accepted/rejected thật và interaction availability.
View pilot dựng assembly từ state supplied;không thêm assembly nghiệp vụ vào P04.

## Harness / phạm vi

`tests/e2e/effects-fixture.mjs::installEffectsHarness(page)` tái dùng scene/selection/
snap fixture nhưng disable selection khi effects lease active.Camera vẫn dùng
OrbitControls.Renderer seam gọi update trong RAF Scene Engine có sẵn;không sửa
production scene-engine/fixture cũ.Flask/CDN whitelist/route công khai giữ nguyên.

Các nút được ghi **KẾT QUẢ FIXTURE**,đọc expected result từ fixture thật,không chạy
reducer/transport,không gửi action hoặc chấm điểm. Nút Snapshot quan sát40× cấp
snapshot đã hoàn thành có sẵn,không giả lập quy trình accepted mới.Ẩn/hiện3D chỉ
kiểm thử lifecycle effects;không tuyên bố đã nối public practice mode.
Browser student regression là mock hiện có,không chứng nhận Atlas persistence.

Evidence và lệnh thật: [P05_EVIDENCE.md](P05_EVIDENCE.md).
Chưa mở rộng9lab,không deploy/production writes/real LLM hoặc đổi dependencies.
