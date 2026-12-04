# Interaction Engine — P01 contract v1

Module: `public/js/simulation3d/core/interaction-engine.js`, export
`createInteractionEngine` và `InteractionEngineError` (`code`, thông báo Việt).
Không import Three.js, DOM global, reducer, HTTP; không raycast/transform/snap/score.
P01 không gắn core vào UI production hoặc mở practice 3D.

## Dependencies và ownership

`createInteractionEngine({scene, camera, domElement, controls, adapter?})`:
scene/camera thật của Scene Engine; domElement là canvas cùng scene, có
ownerDocument.defaultView; controls có boolean `enabled`. Caller chịu trách nhiệm
truyền đúng cặp camera/canvas/controls, giữ chúng sống suốt vòng mount.
`adapter.onIntent(notification)` tùy chọn, đồng bộ, chỉ quan sát presentation.
Không truyền transport/attempt vào core. Harness lấy canvas/controls qua platform
seam sẵn có của `createSceneEngine`, không cần export thêm ở production.

Core mượn tất cả reference. Không add/remove/reparent model, không dispose scene,
renderer, controls, geometry, material, texture, không tạo RAF hay network request.
`ownership: 'scene'` ghi rõ Scene Engine/caller sở hữu model; `ownerId` xác định
lab/content owner, không phải user ID hay quyền truy cập. Trước thay content hoặc
dispose Scene Engine, caller phải `interaction.unmount()`/`dispose()` trước.

## API

| API | Kết quả / điều kiện |
|---|---|
| mount() | true khi mount mới; false nếu đang mount; lỗi ENGINE_DISPOSED sau dispose |
| unmount() | hủy thao tác, restore controls, bỏ4listeners, clear registry, nhả canvas; false nếu đã unmount/dispose; có thể mount lại |
| registerInteractable(record) | cần mount, trả record frozen; lỗi duplicate ID/object, object ngoài scene, metadata sai |
| unregisterInteractable(id) | cần mount; false nếu thiếu; hủy selected/dragging nếu trùng ID |
| getInteractable(id) | record hoặc null; object là borrowed reference, metadata frozen |
| getState() | snapshot frozen, không chứa model/DOM/domain state |
| dispatchIntent(intent) | cần mount; true khi đổi state, false khi select cùng ID hoặc cancel idle; lỗi không đổi state trừ cancel object đã detached |
| reset() | cần mount; về idle, restore controls; giữ registry; false nếu idle |
| dispose() | terminal/idempotent; clear registry/listeners và nhả canvas; getState/getInteractable vẫn đọc được |

Record schema (không tự đăng ký con của mesh):
`{id, object, ownerId, ownership:'scene', capabilities:{select:boolean,drag:boolean}}`.
ID/ownerId ổn định, regex `[A-Za-z0-9][A-Za-z0-9._:-]{0,127}`; drag yêu cầu select.
object là Object3D descendant thuộc scene (không scene/camera); một object một ID.
Metadata capabilities được copy/freeze, không freeze model của Scene Engine.
Đăng ký chỉ là allowlist; mọi mesh/anchor khác không có quyền tương tác mặc định.
Không suy diễn action từ `userData.pickable`, sourceIds hoặc anchors.

State schema:
`{mounted:boolean, disposed:boolean, phase:'idle'|'selected'|'dragging',
selectedId:string|null, draggingId:string|null, registeredIds:readonly string[]}`.
Thứ tự registeredIds là thứ tự đăng ký; draggingId chỉ có khi dragging.

## Intent và notification

Input exact schema: `{type:'select'|'drag'|'drop',objectId:string}` hoặc
`{type:'cancel'}`. Không position, target, action, score hay client state tùy ý.

| Input | Precondition | State sau |
|---|---|---|
| select(id) | idle/selected; registered + select=true | selected(id) |
| drag(id) | selected(id); drag=true | dragging(id); lưu controls.enabled rồi đặt false |
| drop(id) | dragging(id) | selected(id); restore giá trị enabled trước drag |
| cancel | bất kỳ | idle; restore controls |

Drop chỉ báo kết thúc drag intent, không di chuyển model hay khẳng định đặt hợp lệ.
Adapter pha sau phải kiểm tra business action với controller/backend riêng.
Reset/unregister/unmount/dispose/Escape/canvas pointercancel/window blur/contextlost
cũng cancel. Cancel idle không phát sự kiện. Object bị tách scene: intent báo
OBJECT_OUTSIDE_SCENE; nếu đang chọn nó thì cancel với reason detached.

Notification frozen:
`{version:1,type:'select'|'drag'|'drop'|'cancel',objectId:string,
reason:null|'adapter'|'reset'|'unregister'|'unmount'|'dispose'|'escape'|'pointercancel'|'blur'|'contextlost'|'detached',state:<snapshot>}`.
Gọi sau transition/restore/cleanup; không timestamps/random/sequence nghiệp vụ.
Observer ném lỗi được cô lập; mutation đồng bộ trong observer bị từ chối bằng
REENTRANT_OPERATION. Getter được phép; callback phải đồng bộ, không trả Promise.
Không dispatch DOM event hoặc tự phát domain action.

Chỉ một mounted core/canvas (WeakMap). Mount lặp không thêm listener; mount thất
bại rollback listeners/canvas lock. Core chỉ lắng nghe cancel, không chọn/kéo bằng
pointer. Caller gọi unmount khi đổi mode/lab; dispose không thể dùng lại.

## Ví dụ dùng trong harness/P02

```js
const interaction = createInteractionEngine({
  scene: sceneEngine.scene, camera: sceneEngine.camera,
  domElement: canvas, controls, adapter: { onIntent: observePresentation },
});
interaction.mount();
const entry = content.registry.get('glass-slide');
interaction.registerInteractable({
  id: entry.id, object: entry.object, ownerId: 'onion-epidermis',
  ownership: 'scene', capabilities: { select: true, drag: true },
});
interaction.dispatchIntent({ type: 'select', objectId: entry.id });
interaction.dispatchIntent({ type: 'drag', objectId: entry.id });
interaction.dispatchIntent({ type: 'drop', objectId: entry.id });
interaction.reset();
interaction.dispose(); // luôn trước sceneEngine.dispose()
sceneEngine.dispose();
```

Harness/test và bằng chứng nghiệm thu được ghi tại [EVIDENCE.md](EVIDENCE.md).
P02 phải giữ ranh giới presentation/domain; chưa thực hiện P02 trong phiên này.
