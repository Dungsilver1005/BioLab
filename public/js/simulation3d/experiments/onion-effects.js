import { THREE } from '../../../vendor/three.js';
import { snapshotTransform } from '../core/drag-motion.js';
import { applyTransform, matrixNear, transformMatrix } from '../core/snap-resolver.js';
import { WORKBENCH_LAYOUT } from './onion-workbench.js';

// Action IDs audited against simulation/microscope.js. No reducer imports.
export const ONION_EFFECT_MAPPING = Object.freeze([
  ['forceps', 'onion', 'peel', 'onion-bulb', 'onion-sample'],
  ['onion_sample', 'slide', 'place-sample', 'glass-slide', 'onion-sample'],
  ['dropper', 'slide', 'water', 'glass-slide', null],
  ['coverslip', 'slide', 'cover', 'glass-slide', 'cover-slip'],
  ['prepared_slide', 'microscope', 'mount-slide', 'microscope', 'glass-slide'],
].map(([tool, target, effect, targetId, movingId]) => Object.freeze({ tool, target, effect, targetId, movingId })));
const messages = Object.freeze({ OK: 'Thao tác đã được xác nhận.', COMPLETED: 'Đã xác nhận hoàn thành quan sát.',
  WRONG_TOOL_TARGET: 'Dụng cụ hoặc vị trí chưa đúng bước.', NOT_MOUNTED: 'Hãy chuẩn bị tiêu bản và đặt lên kính trước.',
  FOCUS_FIRST: 'Hãy lấy nét trước khi tiếp tục.', START_LOW: 'Tăng lần lượt từ 4× lên 10× rồi 40×.',
  USE_FINE_FOCUS: 'Ở vật kính 10× hoặc 40×, hãy dùng chỉnh tinh.', ALREADY_COMPLETED: 'Lượt thực hành đã hoàn thành.' });

export function projectOnionState(state) {
  const d = state?.data;
  if (state?.experiment_id !== 'onion-epidermis' || state.version !== 1 || !['active', 'completed'].includes(state.status)
      || !Number.isInteger(d?.step) || d.step < 0 || d.step > 5 || typeof d.focused !== 'boolean'
      || (d.step < 5 ? d.objective !== null || d.focused : ![4, 10, 40].includes(d.objective))
      || (state.status === 'completed' && (d.step !== 5 || !d.focused))) throw Error('INVALID_ONION_EFFECT_SNAPSHOT');
  return { step: d.step, objective: d.objective, focused: d.focused, status: state.status };
}
function layoutFromProjection(state, content) {
  const layout = Object.fromEntries(Object.entries(WORKBENCH_LAYOUT.placements).map(([id, position]) => [id,
    { position: [...position], quaternion: [0, 0, 0, 1], scale: [1, 1, 1], visible: id !== 'onion-sample' || state.step >= 1 }]));
  function place(id, targetId, anchorId, offset = [0, 0, 0]) {
    const target = layout[targetId], anchor = content.registry.get(targetId).object.getObjectByName(`anchor:${anchorId}`);
    const matrix = transformMatrix(target).multiply(new THREE.Matrix4().compose(anchor.position, anchor.quaternion, anchor.scale))
      .multiply(new THREE.Matrix4().makeTranslation(...offset));
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); matrix.decompose(p, q, s);
    layout[id] = { position: p.toArray(), quaternion: q.toArray(), scale: s.toArray(), visible: true };
  }
  if (state.step >= 5) place('glass-slide', 'microscope', 'stage');
  if (state.step >= 2) place('onion-sample', 'glass-slide', 'sample');
  if (state.step >= 4) place('cover-slip', 'glass-slide', 'sample', [0, .08, 0]);
  return layout;
}
// P06 uses the same derived layout for snap commit and P05 rendering. No score,
// reducer or mutable model transforms participate in this calculation.
export function getOnionVisualLayout(state, content) { return layoutFromProjection(projectOnionState(state), content); }

/** Leases transforms/visibility of Day1 models while mounted; owns only its
 * separate overlay root (water/drop/outline). Dispose BEFORE the scene owner.
 * P06 must cancel drag/snap before handing visual ownership to this view. */
export function createOnionEffectsView({ scene, content }) {
  const root = new THREE.Group(); root.name = 'onion-effects';
  const records = [...content.registry.values()].map(({ id, object }) => ({ id, object, parent: object.parent,
    before: snapshotTransform(object), rest: { position: WORKBENCH_LAYOUT.placements[id], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] },
    visible: object.visible, applied: null, appliedVisible: object.visible }));
  if (records.length !== 7 || records.some((r) => r.parent !== content.root || !r.rest.position)) throw Error('INVALID_ONION_EFFECT_CONTENT');
  const get = (id) => content.registry.get(id)?.object;
  const water = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), new THREE.MeshStandardMaterial({ color: 0x5aafce, transparent: true, opacity: .55, depthWrite: false }));
  water.name = 'illustrative-water'; water.scale.set(.28, .012, .2);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 8), new THREE.MeshStandardMaterial({ color: 0x5aafce }));
  drop.name = 'illustrative-drop';
  const outline = new THREE.Box3Helper(new THREE.Box3(), 0x238648); outline.name = 'result-feedback'; outline.material.depthWrite = false;
  for (const object of [water, drop, outline]) { object.visible = false; object.raycast = () => {}; root.add(object); }
  scene.add(root);
  let disposed = false;
  function own(r) {
    const matrix = transformMatrix(snapshotTransform(r.object));
    return r.object.parent === r.parent && matrix && (!r.applied || (matrixNear(matrix.elements, r.applied.elements) && r.object.visible === r.appliedVisible));
  }
  function isAlive() {
    return !disposed && content.root.parent === scene && root.parent === scene
      && records.every((r) => get(r.id) === r.object && own(r));
  }
  function remember() {
    for (const r of records) { r.applied = transformMatrix(snapshotTransform(r.object)); r.appliedVisible = r.object.visible; }
  }
  function caption(state) {
    const stage = ['Chưa có mẫu', 'Đã lấy biểu bì', 'Đã đặt mẫu trên lam', 'Đã nhỏ nước', 'Đã phủ lamen', 'Đã đặt tiêu bản lên kính'][state.step];
    return state.step < 5 ? stage : `${stage} · ${state.objective}× · Tổng độ phóng đại ${state.objective * 10}× · ${state.focused ? 'Đã lấy nét: thấy thành tế bào trên sơ đồ' : 'Chưa lấy nét: ảnh mờ'}`;
  }
  function place(id, targetId, anchorId, offset = [0, 0, 0]) {
    const object = get(id), target = get(targetId), anchor = target.getObjectByName(`anchor:${anchorId}`);
    target.updateMatrix(); anchor.updateMatrix();
    // All pilot roots have the same content parent. Anchor points are evaluated
    // in that frame, so a transformed workbench does not corrupt local positions.
    object.position.fromArray(offset).applyMatrix4(anchor.matrix).applyMatrix4(target.matrix);
    object.quaternion.copy(target.quaternion).multiply(anchor.quaternion); object.updateMatrix();
  }
  function attached(state, movingId = null) {
    if (state.step >= 2 && movingId !== 'onion-sample') place('onion-sample', 'glass-slide', 'sample');
    if (state.step >= 4 && movingId !== 'cover-slip') place('cover-slip', 'glass-slide', 'sample', [0, .08, 0]);
    if (state.step >= 3) {
      const anchor = get('glass-slide').getObjectByName('anchor:sample');
      water.position.copy(anchor.localToWorld(new THREE.Vector3(0, .01, 0)));
      water.quaternion.copy(anchor.getWorldQuaternion(new THREE.Quaternion()));
      water.scale.set(.28, .012, .2).multiply(content.root.getWorldScale(new THREE.Vector3()));
    }
  }
  function sync(state) {
    // Canonical layout comes from Day1 definitions, never a partial drag/tween
    // present at construction. before is only the borrowed-owner restore lease.
    const layout = layoutFromProjection(state, content);
    for (const r of records) { applyTransform(r.object, layout[r.id]); r.object.visible = layout[r.id].visible; }
    water.visible = state.step >= 3; drop.visible = outline.visible = false;
    attached(state); content.root.updateWorldMatrix(true, true); remember();
  }
  function begin({ before, after, action, accepted }) {
    const mapping = action.type === 'use_tool' ? ONION_EFFECT_MAPPING.find((r) => r.tool === action.params?.tool && r.target === action.params?.target) : null;
    const targetIds = { onion: 'onion-bulb', slide: 'glass-slide', microscope: 'microscope' };
    const targetId = Object.hasOwn(targetIds, action.params?.target) ? targetIds[action.params.target] : 'microscope';
    const plan = { duration: 600, targetId: mapping?.targetId ?? targetId, movingId: null, from: null, to: null, effect: 'feedback' };
    if (accepted && before && mapping && after.step === before.step + 1 && ONION_EFFECT_MAPPING[after.step - 1] === mapping) {
      plan.effect = mapping.effect;
      if (mapping.movingId) {
        plan.movingId = mapping.movingId;
        plan.to = get(plan.movingId).position.clone();
        if (mapping.effect === 'peel') plan.from = get('onion-bulb').getObjectByName('anchor:sample').position.clone().applyMatrix4(get('onion-bulb').matrix);
        else plan.from = new THREE.Vector3().fromArray(records.find((r) => r.id === plan.movingId).rest.position);
      }
    }
    plan.accepted = accepted; frame(plan, 0, after); return plan;
  }
  function frame(plan, progress, state) {
    // Always start from the supplied canonical visual, never from a partial tween.
    sync(state);
    const smooth = progress * progress * (3 - 2 * progress);
    if (plan.movingId) {
      get(plan.movingId).position.lerpVectors(plan.from, plan.to, smooth);
      get(plan.movingId).position.y += .12 * Math.sin(Math.PI * progress);
      get(plan.movingId).updateMatrix(); attached(state, plan.movingId);
    }
    if (plan.effect === 'water') {
      const anchor = get('glass-slide').getObjectByName('anchor:sample');
      drop.position.copy(anchor.localToWorld(new THREE.Vector3(0, .5 * (1 - smooth), 0)));
      drop.visible = true;
    }
    outline.box.setFromObject(get(plan.targetId)); outline.visible = true;
    outline.material.color.setHex(plan.accepted ? 0x238648 : 0xc3423f);
    content.root.updateWorldMatrix(true, true); remember();
  }
  function dispose() {
    if (disposed) return;
    // If another renderer has already supplied newer transforms, preserve them.
    if (content.root.parent === scene) for (const r of records) if (own(r)) { applyTransform(r.object, r.before); r.object.visible = r.visible; }
    disposed = true; root.removeFromParent();
    for (const object of [water, drop, outline]) { object.geometry.dispose(); object.material.dispose(); }
  }
  return Object.freeze({ project: projectOnionState, caption, message: (code) => Object.hasOwn(messages, code) ? messages[code] : 'Đã nhận kết quả thao tác.',
    sync, begin, frame, dispose, isAlive });
}
