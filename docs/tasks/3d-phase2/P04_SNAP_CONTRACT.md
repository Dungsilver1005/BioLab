# 3D-D2-P04 — Snap geometry / provisional contract v1

Chỉ presentation, pilot `onion-epidermis`. Bổ sung opt-in bên ngoài P01/P02/P03;
không sửa schema intent của core, reducer, controller 2D, transport hoặc API.
`snap` dưới đây không phải domain action và không được gửi thẳng lên backend.

## Mapping đã audit — D2-P04-T01

Nguồn: `assets/asset-manifest.js`, `assets/lab-tools.js`,
`experiments/onion-workbench.js`, `simulation/microscope.js` và
`views/microscope-view.js`. Tất cả ID là ID thật; không thêm model/anchor mới.
Mỗi anchor là Object3D con trực tiếp tên `anchor:<ID>`, tọa độ local Y-up.
Root model có pivot bottom-center, surface `[0,0,0]`.

| Rule ID | Source / anchor / local XYZ | Target / anchor / local XYZ | Tolerance world | Slot | `use_tool` params đã xác minh, chỉ tham chiếu cho P06 |
|---|---|---|---|---|---|
| forceps-onion | tweezers / tip / `[0,.04,.72]` | onion-bulb / sample / `[0,.5,0]` | .65 | không | `{tool:'forceps',target:'onion'}` |
| sample-slide | onion-sample / surface / `[0,0,0]` | glass-slide / sample / `[0,.04,0]` | .32 | sample | `{tool:'onion_sample',target:'slide'}` |
| water-slide | dropper / tip / `[0,.17,.78]` | glass-slide / sample / `[0,.04,0]` | .40 | không | `{tool:'dropper',target:'slide'}` |
| coverslip-slide | cover-slip / surface / `[0,0,0]` | glass-slide / sample / `[0,.04,0]` | .32 | cover | `{tool:'coverslip',target:'slide'}` |
| slide-stage | glass-slide / surface / `[0,0,0]` | microscope / stage / `[0,1.11,.2]` | .38 | stage | `{tool:'prepared_slide',target:'microscope'}` |

`glass-slide` và `prepared_slide` là cùng model presentation; chỉ state reducer
quyết định đã chuẩn bị. Không tạo thêm source/asset ID `prepared-slide`.
microscope/onion-bulb fixed; năm source còn lại movable theo allowlist P03 harness.
Anchor `grip`/`eyepiece` không là đích snap; vị trí click không dùng làm contact.

`experiments/onion-snap-config.js::ONION_SNAP_RULES` là cấu hình frozen dùng chung
cho harness/test. Orientation mặc định: source contact anchor cùng world rotation
với target anchor; preserve world scale, không reparent. Destination local TRS
tính qua inverse matrix của parent source, không gán world position vào local.
Tolerance là khoảng cách Euclidean world từ **source contact anchor ở proposed
transform**, không phải candidate.point (điểm cầm trên drag plane).

- `approachOffset` local của target anchor chỉ dùng tìm vùng gần đích.
  `slide-stage` có `[0,-1.11,0]`: vùng tiếp cận trên mặt bàn bên dưới stage.
  Đây là projection từ anchor stage thật, phù hợp P03 kéo ngang; khi snap tạm
  destination vẫn là stage thật Y1.11, không ép tolerance rộng theo chiều cao.
- `offset` local của target anchor chỉ dùng destination. Lamen có `[0,.08,0]`
  nên đáy lamen ở Y.12 trong lab mặc định, trên mẫu biểu bì cao khoảng .07.
  Các rule khác offset0. Contact nhíp/ống nhỏ là vị trí minh họa tạm; không tự
  bóc mẫu, sinh nước, đổi appearance hay xác nhận một bước khoa học.
- `slot` là occupancy hình học theo loại placement: sample/cover trên cùng lam
  có thể cùng tồn tại; stage nhận một lam. Callback
  `isOccupied(targetId, slot, sourceId)` do adapter cấp từ authoritative layout.
  Resolver không tự chiếm slot. Tool contact không giữ slot; rollback không có
  side effect occupancy. Harness có Set để thử occupied/disabled, không state reducer.
- `isEnabled(id)` là allowlist presentation; hidden/detached source/target/anchor
  cũng bị loại. Không suy điều kiện thứ tự từ enabled hoặc metadata pickable.

## Resolver API — D2-P04-T02

`createSnapResolver({scope,ownerId,getObject,rules,isEnabled?,isOccupied?})`
trả `{resolve(candidate),getObject,rules}`. Borrowed registry/object refs, không
DOM/network/controls/RAF, không mutation transform của model.

Input `resolve` là candidate v1 P03 hoặc preview tương đương có
`{version:1,objectId,ownerId,proposed,insideCanvas,clamped}`.
proposed chứa position/quaternion/scale/worldMatrix snapshot P03.
Outside canvas, clamped, wrong owner/source/type, disabled/occupied, thiếu anchor,
source matrix manual hoặc matrix singular/reflected/shear không biểu diễn chính xác bằng TRS → null.
World matrix proposed phải khớp parent hiện tại; không resolve candidate từ frame cũ.

Khi nhiều rule hợp lệ: priority cao trước (mặc định0), khoảng cách world nhỏ trước,
cuối cùng rule ID theo thứ tự code-unit tăng. Không phụ thuộc thứ tự đăng ký.
World anchors đọc lại mỗi lần resolve; target di chuyển trước drop được tính lại.
Kết quả frozen chứa ruleId/sourceId/targetId/sourceAnchorId/anchorId/slot,
distance/priority/local transform và targetWorld/parentWorld để kiểm tra freshness.

## Provisional owner / hooks — D2-P04-T03

`createSnapController({resolver,scene,onIntent?,onFeedback?})`:

| API | Hành vi |
|---|---|
| preview(candidate hoặc null) | Resolve và highlight xanh target; clear khi null/không hợp lệ; không di chuyển source |
| offer(candidate) | Chỉ nhận candidate P03 sau rollback, before local/world phải còn đúng; tạo tối đa1intent cho cùng candidate reference; snap tạm, highlight tím |
| getState() | `{disposed,intent}` frozen; intent null nếu không chờ xác nhận |
| rollback(token?) | Token phải đúng nếu có; clear feedback/pending; restore before nếu source còn cùng parent và transform do owner này áp dụng; idempotent |
| commit(token,authoritativeTransform) | Phải có local TRS từ kết quả state renderer/adapter; kiểm tra lại registry/source/target/parent/availability/freshness rồi áp dụng TRS đó, clear pending; không tự coi destination đề xuất là kết quả reducer |
| refresh() | Gọi trong render/update hiện có; tính lại preview hoặc bỏ provisional nếu context đã đổi; không tự tạo RAF |
| dispose() | Rollback/clear GPU helpers, terminal; không dispose borrowed model/renderer/controls |

Intent notification riêng, frozen sâu:

```js
{ version: 1, type: 'snap', token: 1, ownerId: 'onion-epidermis',
  sourceId: 'onion-sample', targetId: 'glass-slide',
  sourceAnchorId: 'surface', anchorId: 'sample', ruleId: 'sample-slide',
  transform: { position: [/* parent local */], quaternion: [/* xyzw */], scale: [/* xyz */] } }
```

Token tăng trong instance để phân biệt xác nhận muộn; không phải attempt sequence,
không persist/log danh tính. Callbacks đồng bộ, chỉ quan sát; reentrant mutation
trả false/null, không cho commit trong onIntent. Lỗi onIntent rollback ngay.
P06 xử lý reducer sau callback: rejected → rollback(token); accepted → render
authoritative layout rồi/hoặc commit(token,localTRS). Nếu state renderer đã thay
transform hoặc reparent source, rollback không ghi đè authoritative transform mới.
Callback cũ phải bị chặn bằng lifecycle token của adapter trước khi render state;
commit token hết hạn/đã dispose trả false.

Một provisional mỗi controller. Offer/gesture mới, cancel/reset/unregister nguồn,
disable/unmount/dispose/contextlost của selection → rollback. Target di chuyển,
đổi parent/registry hoặc disabled/occupied → refresh/commit từ chối và rollback.
Adapter phải gọi refresh khi thay registry/availability và ở render/update loop
nếu target có thể di chuyển. Không giữ provisional ngược state authoritative.

`createSnapDragController({...P03Options,snap})` là opt-in drag factory cho selection
controller hiện có. Nó bọc P03, không sửa core hoặc drag controller: preview từ
transform source đang kéo; finish P03 rollback trước, sau đó mới offer P04.
Thả không hợp lệ → giữ accepted transform trước drag. Cancel không phát intent;
late pointerup không thêm candidate. Khi nhấn lại chính source đang snap tạm,
rollback rồi yêu cầu gesture mới vì hit trước rollback đã cũ; không kéo bằng hit
world sai. Nhấn source khác có thể tiếp tục với anchor đích được resolve lại.

Feedback chỉ sở hữu Box3Helper riêng, raycast rỗng; không đổi borrowed materials.
Dispose geometry/material đúng1lần khi clear/switch; giữ helper nếu vẫn cùng đích.
Status tiếng Việt phân biệt gần đích/gắn tạm/chưa xác nhận bước thực hành.

## Mở rộng / giới hạn cho P06

Thêm lab: audit source/target từ inventory và reducer thật, xác minh anchor local
và contact direction, thêm cấu hình rule riêng + world/parent/occupancy/browser
tests. Chỉ tạo anchor mới nếu scene/2D có cơ sở; không phát minh domain action.
Actions `set_objective`, `focus`, `observe` không cần snap: P06 nối controls/click
qua controller hiện có, không đặt dummy target/tolerance. Backend vẫn quyết định
điểm/quyền truy cập; resolver không kiểm tra hay sửa thứ tự bước.

P04 không quản lý assembly: không reparent mẫu/lamen vào lam, không tự di chuyển
cả nhóm khi lam chuyển đến kính. P06 state renderer phải đồng bộ toàn layout từ
state accepted. Chưa nối production practice mode, API/attempt/auth hoặc9lab khác;
harness là test-only page.route, không thêm Flask/CDN whitelist hay route công khai.
Chỉ hỗ trợ transform TRS dương và biểu diễn chính xác; shear/reflection/singular
fail closed. Khoảng cách/scale là đơn vị minh họa, không phải số đo thực nghiệm.
