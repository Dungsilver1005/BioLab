# P03 — Drag policy / drop candidate v1

Module ở `public/js/simulation3d/core/`: `drag-motion.js` và `drag-controller.js`.
P01 [contract](INTERACTION_CONTRACT.md) và P02 [default selection contract](P02_SELECTION_CONTRACT.md)
giữ nguyên. P03 là tùy chọn của `createSelectionController`, dùng đúng core P01
đã có, không thêm core/state machine nghiệp vụ hoặc mở practice production.

## Bật/tắt và policy

```js
import { createSelectionController } from './selection-controller.js';
import { createDragController } from './drag-controller.js';

const controller = createSelectionController({
  scene, camera, domElement: canvas, controls, scope: content.root,
  drag: {
    createController: createDragController,
    policyFor: (record) => movableIds.has(record.id) ? {
      id: 'onion-bench-horizontal-v1', frame: content.root,
      min: [-3.4, -2.3], max: [3.4, 2.3], surfaceY: 0,
    } : null,
    onDropCandidate: inspectCandidate,
  },
});
controller.mount();
for (const [id, entry] of content.registry) controller.registerInteractable({
  id, object: entry.object, ownerId: 'onion-epidermis', ownership: 'scene',
  capabilities: { select: true, drag: movableIds.has(id) },
});
controller.setEnabled(false); // cancel cả gesture pending/active, restore controls
controller.setEnabled(true);
// Khi đổi mode/lab:
controller.unmount(); // hoặc dispose() nếu không dùng lại
// Luôn trước sceneEngine.dispose().
```

Không truyền `drag` (mặc định null): hành vi P02 giữ nguyên, không import thêm
drag modules, không thêm listener/capture hoặc khóa controls. Factory injection
là điểm mở rộng có kiểm soát; chỉ caller/harness tin cậy cung cấp factory.

Policy là metadata presentation explicit, không suy từ mesh name/pickable:
`{id:string,frame:Object3D,min:[minX,minZ],max:[maxX,maxZ],surfaceY:number}`.
Các số phải finite, min<max. Frame tĩnh trong gesture, không nằm trong model kéo.
Chỉ record P01 `capabilities.drag=true`, select=true và isEnabled/scope/visibility
hợp lệ mới được arm. Policy null/sai/không vừa bounds → không arm/không khóa orbit.
`policyFor` phải đồng bộ và read-only.

Scene mẫu:7IDs thật từ manifests.5movable: glass-slide,cover-slip,tweezers,dropper,
onion-sample;2fixed selectable: microscope,onion-bulb. Đây là allowlist harness,
manifest Day1 chưa có cờ movable/fixed. Bounds từ WORKBENCH_LAYOUT width6.8,
depth4.6,surfaceY0; không thêm vật thể/domain tool mới.

## Gesture / controls

Primary pointer down trên movable: arm, snapshot transform/điểm cầm/pointer ID,
thử capture và tạm giữ `controls.enabled=false` **trước** OrbitControls xử lý down.
Pending arm không đổi selection/model; down/up tối đa6CSS pixels vẫn là click
P02. Vượt6CSS pixels → select(ID) rồi drag(ID) theo đúng intent P01; phase core
`selected → dragging`. Không threshold theo DPR/viewport.

Quyền gesture rõ ràng: bắt đầu trên movable → drag; trên fixed/background →
camera orbit theo P02. Controls ban đầu true/false đều được khôi phục đúng. Khi
armed feature giữ flag; khi active chuyển ownership flag cho cơ chế drag P01.
Không disable renderer/RAF, không dispose controls.

Pointer capture khi browser hỗ trợ; nếu không có hoặc ném lỗi thì dùng window
move/up listeners. Chỉ pointer ID đang active được move/drop. Pointer thứ hai hủy
gesture hiện tại; không đồng thời kéo2model. Up nút phụ không drop; mouse/pen move
không còn primary button thì cancel. Thả ngoài canvas vẫn tính ray và clamp,
outside browser/blur thì cancel. Bỏ qua up/move tới sau drop/dispose.

Escape/pointercancel/blur/lostcapture/controls change hoặc wheel/reset/disable/
unregister/hidden/đổi mode/lab/contextlost đều rollback. Contextlost terminal cho
selection session như P02. Capture được nhả sau khi session nội bộ đã clear để
lostcapture do cleanup không phát cancel/drop lặp.

## Tọa độ / transform ownership

`createDragMotion({object,camera,domElement,policy,grabPoint})` trả
`{before,move(clientX,clientY),rollback()}`. Internal feature sử dụng API này;
caller production không cần gọi motion trực tiếp.

- Drag plane song song XZ frame, đi qua world hit điểm cầm của P02. Tính delta
  trong frame, giữ offset pivot→grab để không nhảy. Chỉ đổi position, giữ root
  quaternion/scale. Ray theo rect canvas mới mỗi lần, cho phép NDC ngoài[-1,1].
- Clamp toàn footprint geometry trong frame (các góc local bounding boxes được
  chuyển bằng world matrix từng child), không chỉ pivot. Giữ frame Y ban đầu;
  object bắt đầu xuyên floor/ngoài bounds/không vừa bàn bị từ chối thay vì teleport.
- World→frame→world→parent-local hỗ trợ rotated/scaled parents và frame. Model
  cần matrixAutoUpdate=true; singular/non-finite/manual model matrices bị từ chối.
  Khi parent/frame world matrix đổi hoặc model bị reparent giữa gesture: cancel,
  rollback local transform. Không tự khôi phục transform của parent thuộc owner.
- Ray gần song song plane/không giao phía trước camera hoặc rect0/non-finite
  không tạo NaN; active drag cancel, không candidate. Resize hợp lệ dùng rect và
  camera projection mới; controls vẫn khóa trong drag.
- `before` là snapshot accepted-at-arm; model.position tạm thay trong gesture,
  không phải reducer/server state. Rollback restore position/quaternion/scale
  local đã snapshot, idempotent. Không reparent/dispose model/GPU; geometry
  bounding-box cache có thể được tính, không đổi attributes/material.

## Drop candidate v1

Candidate thuần dữ liệu, deep-frozen; không DOM/model reference, timestamp,
attempt ID, action ID, score hoặc field accepted:

```js
{
  version: 1,
  objectId: 'glass-slide',
  ownerId: 'onion-epidermis',
  policyId: 'onion-bench-horizontal-v1',
  pointerId: 1,                 // chỉ gesture UI, không sequence nghiệp vụ
  pointerType: 'mouse',         // hoặc touch/pen theo PointerEvent
  before: { position: [x,y,z], quaternion: [x,y,z,w], scale: [x,y,z], worldMatrix: [/*16*/] },
  proposed: { position: [x,y,z], quaternion: [x,y,z,w], scale: [x,y,z], worldMatrix: [/*16*/] },
  point: { x, y, z },           // world ray/plane point, CHƯA clamp
  insideCanvas: true,
  clamped: false,
}
```

position/quaternion/scale thuộc parent-local ở lúc arm; worldMatrix là world pose
snapshot tương ứng. Proposed đã clamp footprint, còn point là vị trí pointer trên
plane nên có thể ngoài bàn/canvas. Consumer P04 query registry bằng objectId và
policyId để kiểm tra anchors/placement; không dùng pointerId làm action sequence.

Thứ tự finish: chụp proposed → clear session/rollback model/nhả capture → P01
drop(ID) khôi phục controls và về selected → onDropCandidate(candidate). Observer
intent và candidate đều nhìn thấy model đã rollback. Drop P01 chỉ kết thúc gesture,
không khẳng định đúng vị trí. Mỗi gesture nhiều nhất1candidate; cancel không có
candidate. Invalid projection/lifecycle không biến thành drop.

P03 **luôn rollback**, không có API accept/snap/persist. onDropCandidate chỉ quan
sát/ghi candidate vào harness, đồng bộ/read-only; mutation reentrant qua controller
bị từ chối. Callback ném lỗi không cản rollback/controls/capture cleanup. P04 phải
thêm resolver rõ ràng và kiểm tra context còn hợp lệ; không tự apply candidate
cũ từ queue sau khi scene đã rời hoặc thay đổi registry.

## Harness / bàn giao

`tests/e2e/selection-fixture.mjs::installSelectionHarness(page,{drag:true})`
đăng ký5movable/2fixed và cấp6modules qua test-only page.route; mặc định fixture
vẫn P02. `node tests/e2e/drag.mjs` kiểm tra browser thực, không route/practice mới.
Chi tiết mapping/tests/QA/server/env tại [P03_EVIDENCE.md](P03_EVIDENCE.md).
