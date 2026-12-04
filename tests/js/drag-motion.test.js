import assert from 'node:assert/strict';
import test from 'node:test';
import { THREE } from '../../public/vendor/three.js';
import { createDragMotion, snapshotTransform } from '../../public/js/simulation3d/core/drag-motion.js';

function fixture(transformed = false) {
  const scene = new THREE.Scene(), frame = new THREE.Group(), parent = new THREE.Group();
  scene.add(frame); frame.add(parent);
  if (transformed) { frame.position.set(1, 2, -1); frame.rotation.set(.2, .4, 0); frame.scale.set(1.3, 1.1, .9); parent.rotation.y = .4; parent.scale.set(1.2, 1, .8); }
  const object = new THREE.Mesh(new THREE.BoxGeometry(1, .4, .6), new THREE.MeshStandardMaterial());
  object.position.y = .2; parent.add(object);
  const camera = new THREE.PerspectiveCamera(45, 1, .1, 100);
  const center = frame.localToWorld(new THREE.Vector3());
  camera.position.copy(frame.localToWorld(new THREE.Vector3(6, 7, 8))); camera.lookAt(center); camera.updateMatrixWorld(true);
  const canvas = { getBoundingClientRect: () => ({ left: 100, top: 80, width: 600, height: 600 }) };
  const policy = { id: 'bench-xz', frame, min: [-3, -2], max: [3, 2], surfaceY: 0 };
  const grab = parent.localToWorld(new THREE.Vector3(.2, .4, .1));
  const project = (v) => { const p = v.clone().project(camera), r = canvas.getBoundingClientRect(); return [r.left + (p.x + 1) * r.width / 2, r.top + (1 - p.y) * r.height / 2]; };
  const create = () => createDragMotion({ object, camera, domElement: canvas, policy, grabPoint: grab });
  return { scene, frame, parent, object, camera, canvas, policy, grab, project, create };
}
const near = (actual, expected, epsilon = 1e-8) => assert.ok(Math.abs(actual - expected) < epsilon, `${actual} != ${expected}`);

test('drag motion: off-center grab has no initial jump; world/local motion works under rotated/scaled parents', () => {
  for (const transformed of [false, true]) {
    const f = fixture(transformed), before = snapshotTransform(f.object), motion = f.create();
    motion.move(...f.project(f.grab));
    f.object.position.toArray().forEach((v, i) => near(v, before.position[i]));
    const deltaWorld = new THREE.Vector3(.7, 0, -.3).applyMatrix3(new THREE.Matrix3().setFromMatrix4(f.frame.matrixWorld));
    motion.move(...f.project(f.grab.clone().add(deltaWorld)));
    const oldWorld = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(before.worldMatrix));
    const nowWorld = f.object.getWorldPosition(new THREE.Vector3());
    nowWorld.toArray().forEach((v, i) => near(v, oldWorld.clone().add(deltaWorld).toArray()[i]));
    assert.deepEqual(f.object.quaternion.toArray(), before.quaternion); assert.deepEqual(f.object.scale.toArray(), before.scale);
    motion.rollback(); motion.rollback(); assert.deepEqual(snapshotTransform(f.object), before); assert.equal(motion.move(...f.project(f.grab)), null);
  }
});

test('drag motion: clamp complete footprint to bench bounds, preserve floor height even outside canvas', () => {
  const f = fixture(), motion = f.create();
  const result = motion.move(...f.project(f.frame.localToWorld(new THREE.Vector3(-10, .4, -10))));
  assert.equal(result.clamped, true);
  const box = new THREE.Box3().setFromObject(f.object);
  assert.ok(box.min.x >= -3 - 1e-8 && box.max.x <= 3 + 1e-8 && box.min.z >= -2 - 1e-8 && box.max.z <= 2 + 1e-8);
  near(box.min.y, 0); motion.rollback();
});

test('drag motion: safe parallel/invalid ray and zero canvas, resized rect uses current geometry', () => {
  const f = fixture(), motion = f.create();
  f.canvas.getBoundingClientRect = () => ({ left: 50, top: 20, width: 400, height: 200 });
  motion.move(...f.project(f.grab)); near(f.object.position.x, 0);
  assert.equal(motion.move(NaN, 5), null);
  f.camera.position.set(0, .4, 8); f.camera.lookAt(0, .4, 0); f.camera.updateMatrixWorld(true);
  assert.equal(motion.move(250, 120), null);
  f.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 200 });
  assert.equal(motion.move(0, 0), null); motion.rollback();
});

test('drag motion: parent/frame changes or reparenting are rejected before movement and original local transform rolls back', () => {
  for (const change of [(f) => { f.parent.position.x += 1; }, (f) => { f.frame.scale.x = 2; }, (f) => { f.scene.add(f.object); }]) {
    const f = fixture(), before = snapshotTransform(f.object), motion = f.create(); change(f);
    assert.throws(() => motion.move(...f.project(f.grab)), (e) => e.code === 'DRAG_FRAME_CHANGED');
    motion.rollback(); assert.deepEqual(f.object.position.toArray(), before.position);
  }
});

test('drag motion: invalid policy, singular/manual transform, too-large/outside/below-floor model never mutate', () => {
  for (const change of [
    (f) => { f.policy.max = [0, 0]; f.policy.min = [1, 1]; }, (f) => { f.parent.scale.x = 0; },
    (f) => { f.object.matrixAutoUpdate = false; }, (f) => { f.policy.max = [.1, .1]; f.policy.min = [-.1, -.1]; },
    (f) => { f.object.position.y = -.1; }, (f) => { f.object.position.x = 10; },
  ]) {
    const f = fixture(); change(f); const position = f.object.position.clone();
    assert.throws(() => f.create(), (e) => ['INVALID_DRAG_POLICY', 'INVALID_DRAG_TRANSFORM', 'OUTSIDE_DRAG_BOUNDS'].includes(e.code));
    assert.deepEqual(f.object.position, position);
  }
});
