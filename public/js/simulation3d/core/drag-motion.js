import { THREE } from '../../../vendor/three.js';
import { InteractionEngineError } from './interaction-engine.js';

const fail = (code) => { throw new InteractionEngineError(code); };
const vector = (v) => v && [v.x, v.y, v.z].every(Number.isFinite);
const validMatrix = (m) => m.elements.every(Number.isFinite) && Math.abs(m.determinant()) > 1e-12;
const sameMatrix = (a, b) => a.elements.every((value, index) => Math.abs(value - b.elements[index]) < 1e-9);
const frozenArray = (values) => Object.freeze([...values]);

export function snapshotTransform(object) {
  object.updateWorldMatrix(true, false);
  return Object.freeze({ position: frozenArray(object.position.toArray()), quaternion: frozenArray(object.quaternion.toArray()),
    scale: frozenArray(object.scale.toArray()), worldMatrix: frozenArray(object.matrixWorld.elements) });
}

// Drag rays may extend outside the canvas under pointer capture. Picking still
// rejects outside coordinates; this function only projects onto an existing plane.
function pointerRay(camera, canvas, x, y) {
  const r = canvas.getBoundingClientRect();
  if (![x, y, r.left, r.top, r.width, r.height].every(Number.isFinite) || r.width <= 0 || r.height <= 0) return null;
  camera.updateWorldMatrix(true, false);
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera({ x: (x - r.left) / r.width * 2 - 1, y: 1 - (y - r.top) / r.height * 2 }, camera);
  return { ray: raycaster.ray, inside: x >= r.left && x < r.left + r.width && y >= r.top && y < r.top + r.height };
}

function footprint(object, inverseFrame) {
  const box = new THREE.Box3();
  object.traverse((child) => {
    if (!child.geometry) return;
    child.geometry.computeBoundingBox();
    const b = child.geometry.boundingBox;
    if (!b || b.isEmpty()) return;
    const matrix = new THREE.Matrix4().multiplyMatrices(inverseFrame, child.matrixWorld);
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
      box.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(matrix));
    }
  });
  return box;
}

/** Owns temporary POSITION only. before is accepted-at-arm; rollback restores
 * local position/quaternion/scale. No resource ownership or placement acceptance.
 */
export function createDragMotion({ object, camera, domElement, policy, grabPoint }) {
  const { id, frame, min, max, surfaceY } = policy ?? {};
  if (typeof id !== 'string' || !id || !frame?.isObject3D || frame === object
      || ![min, max].every((v) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite))
      || !Number.isFinite(surfaceY) || min.some((v, i) => v >= max[i]) || !vector(grabPoint)) fail('INVALID_DRAG_POLICY');
  for (let node = frame; node; node = node.parent) if (node === object) fail('INVALID_DRAG_POLICY');
  if (!object?.parent || !object.matrixAutoUpdate) fail('INVALID_DRAG_TRANSFORM');
  object.updateWorldMatrix(true, true); frame.updateWorldMatrix(true, false);
  const parent = object.parent, parentMatrix = parent.matrixWorld.clone(), frameMatrix = frame.matrixWorld.clone();
  if (!validMatrix(parentMatrix) || !validMatrix(frameMatrix) || !validMatrix(object.matrixWorld)) fail('INVALID_DRAG_TRANSFORM');
  const inverseFrame = frameMatrix.clone().invert(), inverseParent = parentMatrix.clone().invert();
  const origin = object.getWorldPosition(new THREE.Vector3()).applyMatrix4(inverseFrame);
  const grab = new THREE.Vector3(grabPoint.x, grabPoint.y, grabPoint.z).applyMatrix4(inverseFrame);
  const box = footprint(object, inverseFrame);
  if (box.isEmpty() || !vector(box.min) || !vector(box.max)) fail('INVALID_DRAG_TRANSFORM');
  const low = [min[0] - (box.min.x - origin.x), min[1] - (box.min.z - origin.z)];
  const high = [max[0] - (box.max.x - origin.x), max[1] - (box.max.z - origin.z)];
  if (low.some((v, i) => v > high[i]) || box.min.y < surfaceY - 1e-6
      || origin.x < low[0] - 1e-6 || origin.x > high[0] + 1e-6 || origin.z < low[1] - 1e-6 || origin.z > high[1] + 1e-6) fail('OUTSIDE_DRAG_BOUNDS');
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -grab.y).applyMatrix4(frameMatrix);
  const before = snapshotTransform(object);
  let rolledBack = false;
  function move(x, y) {
    if (rolledBack) return null;
    parent.updateWorldMatrix(true, false); frame.updateWorldMatrix(true, false);
    if (object.parent !== parent || !sameMatrix(parent.matrixWorld, parentMatrix) || !sameMatrix(frame.matrixWorld, frameMatrix)) fail('DRAG_FRAME_CHANGED');
    const pointer = pointerRay(camera, domElement, x, y);
    if (!pointer || Math.abs(pointer.ray.direction.dot(plane.normal)) < 1e-8) return null;
    const point = pointer.ray.intersectPlane(plane, new THREE.Vector3());
    if (!point || !vector(point)) return null;
    const inFrame = point.clone().applyMatrix4(inverseFrame);
    const desiredX = origin.x + inFrame.x - grab.x, desiredZ = origin.z + inFrame.z - grab.z;
    const nextX = THREE.MathUtils.clamp(desiredX, low[0], high[0]), nextZ = THREE.MathUtils.clamp(desiredZ, low[1], high[1]);
    object.position.copy(new THREE.Vector3(nextX, origin.y, nextZ).applyMatrix4(frameMatrix).applyMatrix4(inverseParent));
    object.updateMatrix(); object.updateWorldMatrix(false, true);
    return Object.freeze({ transform: snapshotTransform(object), point: Object.freeze({ x: point.x, y: point.y, z: point.z }),
      insideCanvas: pointer.inside, clamped: Math.abs(nextX - desiredX) > 1e-9 || Math.abs(nextZ - desiredZ) > 1e-9 });
  }
  function rollback() {
    if (rolledBack) return;
    rolledBack = true;
    object.position.fromArray(before.position); object.quaternion.fromArray(before.quaternion); object.scale.fromArray(before.scale);
    object.updateMatrix(); object.updateWorldMatrix(true, true);
  }
  return Object.freeze({ before, move, rollback });
}
