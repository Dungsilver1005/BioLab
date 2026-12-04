import { THREE } from '../../../vendor/three.js';

export function canvasToNdc(canvas, clientX, clientY) {
  if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;
  const rect = canvas.getBoundingClientRect();
  if (![rect.left, rect.top, rect.width, rect.height].every(Number.isFinite)
      || rect.width <= 0 || rect.height <= 0
      || clientX < rect.left || clientX >= rect.left + rect.width
      || clientY < rect.top || clientY >= rect.top + rect.height) return null;
  return Object.freeze({ x: (clientX - rect.left) / rect.width * 2 - 1,
    y: 1 - (clientY - rect.top) / rect.height * 2 });
}

const within = (object, root) => {
  for (let node = object; node; node = node.parent) if (node === root) return true;
  return false;
};

// A visible unregistered/disabled surface blocks picking behind it, including
// translucent glass. Only explicitly ignored feedback helpers are pass-through.
export function createObjectPicker({ scene, camera, domElement, interaction, scope = scene,
  isEnabled = () => true, ignored = new Set() }) {
  const raycaster = new THREE.Raycaster();
  function visibleHit(hit) {
    for (let node = hit.object; node; node = node.parent) {
      if (!node.visible || ignored.has(node)) return false;
    }
    if (!camera.layers.test(hit.object.layers)) return false;
    const material = Array.isArray(hit.object.material) ? hit.object.material[hit.face?.materialIndex ?? 0] : hit.object.material;
    if (!material || !material.visible || material.opacity <= 0) return false;
    const projected = hit.point.clone().project(camera);
    return Number.isFinite(projected.z) && projected.z >= -1 && projected.z <= 1;
  }
  function pick(clientX, clientY) {
    const state = interaction.getState();
    if (!state.mounted || state.disposed || !within(scope, scene)) return null;
    const ndc = canvasToNdc(domElement, clientX, clientY);
    if (!ndc) return null;
    scene.updateMatrixWorld(true); camera.updateWorldMatrix(true, false);
    raycaster.layers.mask = camera.layers.mask;
    raycaster.setFromCamera(ndc, camera);
    const owners = new Map(state.registeredIds.map((id) => {
      const record = interaction.getInteractable(id);
      return [record.object, record];
    }));
    for (const hit of raycaster.intersectObjects(scene.children, true)) {
      if (!visibleHit(hit)) continue;
      let record;
      for (let node = hit.object; node && node !== scene; node = node.parent) {
        if (owners.has(node)) { record = owners.get(node); break; }
      }
      if (!record || !record.capabilities.select || !within(record.object, scope) || !isEnabled(record)) return null;
      return Object.freeze({ objectId: record.id, object: record.object,
        point: Object.freeze({ x: hit.point.x, y: hit.point.y, z: hit.point.z }), distance: hit.distance });
    }
    return null;
  }
  return Object.freeze({ pick });
}
