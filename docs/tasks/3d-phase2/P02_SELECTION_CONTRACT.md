# P02 — Picking/selection contract

P01 [contract v1](INTERACTION_CONTRACT.md) giữ nguyên. P02 dùng chính
`createInteractionEngine` một lần trong `createSelectionController`, không tạo
state machine thay thế hoặc mở practice trong adapter production.

## Modules / API

Các đường dẫn bắt đầu từ `public/js/simulation3d/core/`:

| Module / export | Vai trò |
|---|---|
| `object-picker.js::canvasToNdc(canvas,x,y)` | tọa độ client CSS pixels → `{x,y}` NDC hoặc null; đọc rect mới mỗi lần |
| `object-picker.js::createObjectPicker(options)` | `{pick(clientX,clientY)}` thuần về nghiệp vụ; đọc registry P01, không thay selection |
| `selection-controller.js::createSelectionController(options)` | giữ đúng1core P01, registry/state/lifecycle và pointer gestures |
| `selection-feedback.js::createSelectionFeedback` | nội bộ:2Box3Helpers riêng, cursor và label snapshot; không sửa material model |

Picker options: `{scene,camera,domElement,interaction,scope=scene,isEnabled=()=>true,
ignored=new Set()}`. Các reference phải cùng Scene Engine, đúng P01 contract.
`interaction` cần `getState/getInteractable` của P01; `scope` phải thuộc scene.
`ignored` chỉ dành cho helpers do caller sở hữu, không tự đánh dấu decoration.

Kết quả `pick`:
`{objectId:string,object:Object3D,point:{x:number,y:number,z:number},distance:number}`
frozen hoặc null. Object là model root mượn từ registry, không phải mesh con;
point là snapshot world coordinates. Không dùng tên mesh làm ID/action.
Empty/zero-size/ngoài canvas/non-finite/unmounted/disposed → null.

Controller options: `{scene,camera,domElement,controls,scope=scene,
isEnabled=()=>true,onIntent=()=>{},onFeedback=()=>{}}`.
Canvas phải có style/getBoundingClientRect và ownerDocument.defaultView.
Để nhận Escape qua focus, caller đặt `canvas.tabIndex=0` hoặc quản lý focus phù hợp.
Controls hỗ trợ event `change` (OrbitControls hiện tại) để clear hover ngay khi orbit;
controller không disable/dispose controls hoặc chiếm pointer capture của chúng.

| Controller API | Hành vi |
|---|---|
| `mount()` | mount core + listeners + helpers; false nếu đã mount, rollback khi lỗi |
| `registerInteractable(record)` | delegation P01, schema/validation giữ nguyên; label đọc từ object.userData.label |
| `unregisterInteractable(id)` | delegation P01, dọn hover/selection feedback liên quan |
| `getInteractable(id)`, `getState()` | P01 record và frozen state nguyên schema |
| `pick(x,y)` | null nếu picking bị tắt/chưa mount; không tự select |
| `getHoverId()` | presentation ID hoặc null, không phải domain state |
| `cancel()` | P01 cancel reason adapter, về idle; no-op event khi đã idle |
| `reset()` | hủy selection/gesture/hover, giữ registry, giữ resources scene |
| `setEnabled(boolean)` | cấu hình trước/sau mount; false hủy selection/hover/gesture, giữ camera controls và registry |
| `refresh()` | caller gọi sau đổi visibility/disabled/transforms; loại selection/hover không còn hợp lệ và cập nhật bounds |
| `unmount()` | hủy thao tác, clear registry, bỏ listeners/helpers, restore cursor; có thể mount lại + đăng ký lại |
| `dispose()` | terminal/idempotent; caller gọi trước Scene Engine dispose |

Không expose domain dispatch/drag API trong P02. P03 có thể bổ sung thao tác vào
đúng core đã tạo trong controller, không dựng core thứ hai trên cùng canvas.

## Picking / occlusion

- Actual `THREE.Raycaster`, camera/scene world matrices cập nhật trước raycast;
  NDC dựa rect canvas, không `innerWidth`/DPR; raycast recursive toàn scene rồi
  map ancestor đăng ký gần nhất. Nested registry có ID riêng ưu tiên gần hit nhất.
- Sort theo khoảng cách. Bỏ hit hidden (kể cả ancestor/material), opacity0,
  camera layer không khớp hoặc ngoài near/far clip. Child visibility xét đúng
  hierarchy; riêng parent layer không tự ẩn children như Three renderer.
- Hit nhìn thấy đầu tiên là blocker nếu không được đăng ký/select, ngoài scope
  hoặc `isEnabled(record)` false. Không chọn xuyên bàn, nền, decoration hoặc vật
  disabled. Translucent opacity>0 cũng chắn. Không alpha-pixel/custom-shader
  picking; đây là chính sách triangle occlusion bảo thủ, không vật lý ánh sáng.
- `capabilities.select` trong record P01 là allowlist; `isEnabled` là điều kiện
  runtime read-only. Không suy ra quyền từ pickable, mesh name hay source2D IDs.
- 2 helpers riêng bị bỏ khỏi ray, không bao giờ chọn chính highlight.

## Pointer / notification / feedback

Pointer Events chung cho mouse/pen/touch. Chỉ primary button + down/up cùng ID,
không multi-touch, chuyển động tối đa6CSS pixels, không thay camera mới được select.
Move từng vượt threshold thì kéo về điểm cũ vẫn không tính click. Up capture tại
window diễn ra trước OrbitControls release capture; không preventDefault/
stopPropagation/setPointerCapture, không dùng thêm click listener nên không double.
Wheel, controls change, capture loss và multi-touch loại click đang chờ.

Click/tap object → P01 select; click vùng trống/decoration → P01 cancel. Chọn lại
cùng object hoặc cancel idle không phát intent mới. Escape/pointercancel/blur
hủy selection theo P01. Contextlost **terminal cho controller**: dispose listeners
và helpers vì Scene Engine hiện tại tự giải phóng renderer khi context mất.
Core P01 không thay đổi hành vi/contract; wrapper giải phóng thêm tài nguyên riêng.

`onIntent(notification)` giữ nguyên P01 schema, sau cập nhật state; không event
hover giả, domain action hoặc backend IO. Mutation reentrant trong observer bị
từ chối; observer phải đồng bộ, exception không cản cleanup.

`onFeedback({selectedId,selectedLabel,hoverId,hoverLabel})` frozen, chỉ gọi khi
snapshot thay đổi. Label từ metadata, fallback ID ổn định; UI dùng textContent.
Selected có khung xanh, hover có khung vàng; không vẽ2khung cho cùng object.
Helpers có geometry/material riêng, depth test bật, được dispose khi unmount.
Mọi material/color/opacity/reference của model giữ nguyên kể cả shared material.
Cursor pointer khi hover, giữ camera cursor trong gesture, restore cursor gốc khi
reset/deselect/unmount. Không thêm RAF, network, reducer/score/state nghiệp vụ.

## Ví dụ bật/tắt trong harness

```js
const selection = createSelectionController({
  scene: sceneEngine.scene, camera: sceneEngine.camera,
  domElement: canvas, controls, scope: content.root,
  onIntent: observePresentation,
  onFeedback: (value) => { status.textContent = value.selectedLabel ?? ''; },
});
selection.mount();
for (const [id, entry] of content.registry) selection.registerInteractable({
  id, object: entry.object, ownerId: 'onion-epidermis', ownership: 'scene',
  capabilities: { select: true, drag: false },
});
selection.setEnabled(false); // tắt picking; camera vẫn hoạt động
selection.setEnabled(true);
selection.reset();
selection.dispose();
sceneEngine.dispose();
```

Harness: `tests/e2e/selection-fixture.mjs::installSelectionHarness(page)` cấp4core
modules bằng test-only page.route; Flask whitelist và production UI giữ nguyên.
Chạy `node tests/e2e/selection.mjs` với env trong [P02 evidence](P02_EVIDENCE.md).
Khi đổi mode/lab caller unmount/dispose controller trước owner; để dựng lại scene
sau contextlost cần tạo Scene Engine và controller mới, không tái dùng renderer cũ.
