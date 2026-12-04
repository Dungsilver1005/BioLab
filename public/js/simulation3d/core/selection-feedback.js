import { THREE } from '../../../vendor/three.js';

// Own helpers only; never replace, clone or mutate a borrowed model material.
export function createSelectionFeedback({ scene, camera, domElement, getRecord, ignored, onFeedback }) {
  let root, selected, hover, cursor, last;
  function publish(selectedId, hoverId) {
    const label = (id) => id ? getRecord(id)?.object.userData.label ?? id : null;
    const snapshot = Object.freeze({ selectedId, selectedLabel: label(selectedId), hoverId, hoverLabel: label(hoverId) });
    const key = JSON.stringify(snapshot);
    if (key === last) return;
    last = key;
    try { onFeedback(snapshot); } catch { /* UI observers cannot interrupt cleanup. */ }
  }
  function mount() {
    if (root) return;
    cursor = domElement.style.cursor;
    root = new THREE.Group(); root.name = 'selection-feedback';
    selected = new THREE.Box3Helper(new THREE.Box3(), 0x087f8c);
    hover = new THREE.Box3Helper(new THREE.Box3(), 0xe89519);
    for (const helper of [selected, hover]) {
      helper.visible = false; helper.material.depthWrite = false;
      helper.raycast = () => {}; root.add(helper);
    }
    ignored.add(root); scene.add(root); last = undefined;
  }
  function update(selectedId, hoverId, pointerActive = false) {
    if (!root) return;
    for (const [helper, id] of [[selected, selectedId], [hover, hoverId === selectedId ? null : hoverId]]) {
      helper.layers.mask = camera.layers.mask;
      const record = id ? getRecord(id) : null;
      helper.visible = Boolean(record);
      if (record) { helper.box.setFromObject(record.object); helper.visible = !helper.box.isEmpty(); }
    }
    if (!pointerActive) domElement.style.cursor = hoverId ? 'pointer' : cursor;
    publish(selectedId, hoverId);
  }
  function unmount() {
    if (!root) return;
    root.removeFromParent(); ignored.delete(root);
    for (const helper of [selected, hover]) { helper.geometry.dispose(); helper.material.dispose(); }
    root = selected = hover = undefined;
    domElement.style.cursor = cursor;
    publish(null, null);
  }
  return Object.freeze({ mount, update, unmount });
}
