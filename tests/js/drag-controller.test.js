import assert from 'node:assert/strict';
import test from 'node:test';
import { THREE } from '../../public/vendor/three.js';
import { createSelectionController } from '../../public/js/simulation3d/core/selection-controller.js';
import { createDragController } from '../../public/js/simulation3d/core/drag-controller.js';
import { snapshotTransform } from '../../public/js/simulation3d/core/drag-motion.js';

function target() {
  const listeners = [];
  return {
    addEventListener(type, fn, capture = false) { if (!listeners.some((r) => r.type === type && r.fn === fn && r.capture === capture)) listeners.push({ type, fn, capture }); },
    removeEventListener(type, fn, capture = false) { const i = listeners.findIndex((r) => r.type === type && r.fn === fn && r.capture === capture); if (i >= 0) listeners.splice(i, 1); },
    emit(type, fields = {}) {
      const current = listeners.filter((r) => r.type === type).sort((a, b) => Number(b.capture) - Number(a.capture));
      for (const r of current) if (listeners.includes(r)) r.fn({ target: this, ...fields });
    },
    count() { return listeners.length; },
  };
}
function fixture({ enabled = true, capture = true, onDropCandidate, transformed = false } = {}) {
  const window = target(), canvas = { ...target(), style: { cursor: 'grab' } };
  canvas.ownerDocument = { defaultView: window };
  let rect = { left: 100, top: 80, width: 600, height: 600 };
  canvas.getBoundingClientRect = () => rect;
  const captures = new Set();
  if (capture) {
    canvas.setPointerCapture = (id) => captures.add(id);
    canvas.hasPointerCapture = (id) => captures.has(id);
    canvas.releasePointerCapture = (id) => { captures.delete(id); canvas.emit('lostpointercapture', { pointerId: id }); };
  }
  const controls = { ...target(), enabled, dispose() { assert.fail('borrowed controls'); } };
  const scene = new THREE.Scene(), frame = new THREE.Group(), parent = new THREE.Group(); scene.add(frame); frame.add(parent);
  if (transformed) { frame.rotation.y = .3; frame.scale.set(1.2, 1, .9); parent.rotation.y = -.2; parent.scale.set(1.1, 1, 1.2); }
  const camera = new THREE.PerspectiveCamera(45, 1, .1, 100); camera.position.set(6, 7, 8); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(true);
  const disabled = new Set(), events = [], candidates = [];
  const controller = createSelectionController({ scene, camera, domElement: canvas, controls, scope: frame,
    isEnabled: (record) => !disabled.has(record.id), onIntent: (e) => events.push(e),
    drag: { createController: createDragController,
      policyFor: () => ({ id: 'bench', frame, min: [-3, -2], max: [3, 2], surfaceY: 0 }),
      onDropCandidate: onDropCandidate ?? ((candidate) => candidates.push(candidate)) } });
  function register(id, x = 0, drag = true) {
    const object = new THREE.Mesh(new THREE.BoxGeometry(1, .4, .6), new THREE.MeshStandardMaterial()); object.position.set(x, .2, 0); parent.add(object);
    controller.registerInteractable({ id, object, ownerId: 'sample', ownership: 'scene', capabilities: { select: true, drag } }); return object;
  }
  const project = (p) => { const q = p.clone().project(camera); return [rect.left + (q.x + 1) * rect.width / 2, rect.top + (1 - q.y) * rect.height / 2]; };
  const event = (xy, extra = {}) => ({ target: canvas, clientX: xy[0], clientY: xy[1], button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true, ...extra });
  const down = (xy, extra) => canvas.emit('pointerdown', event(xy, extra));
  const move = (xy, extra) => window.emit('pointermove', event(xy, extra));
  const up = (xy, extra) => window.emit('pointerup', event(xy, { buttons: 0, ...extra }));
  controller.mount();
  const object = register('glass-slide'), fixed = register('microscope', 2, false);
  const original = snapshotTransform(object);
  const start = () => project(object.getWorldPosition(new THREE.Vector3()));
  function begin() { const xy = start(); const hit = controller.pick(...xy); down(xy); return { xy, hit }; }
  const moveWorld = (hit, x = .7, z = -.3) => {
    frame.updateWorldMatrix(true, false);
    const delta = new THREE.Vector3(x, 0, z).applyMatrix3(new THREE.Matrix3().setFromMatrix4(frame.matrixWorld));
    const point = new THREE.Vector3(hit.point.x, hit.point.y, hit.point.z).add(delta); const xy = project(point); move(xy); return xy;
  };
  return { window, canvas, captures, controls, scene, frame, parent, camera, disabled, events, candidates, controller, object, fixed,
    original, project, event, down, move, up, start, begin, moveWorld, setRect(r) { rect = r; }, count: () => canvas.count() + window.count() + controls.count() };
}

test('drag controller: arm reserves orbit before threshold, click remains P02 selection, capture is optional', () => {
  for (const capture of [true, false]) {
    const f = fixture({ capture }); const xy = f.start();
    f.down(xy); assert.equal(f.controls.enabled, false); assert.equal(f.controller.getState().phase, 'idle');
    f.move([xy[0] + 3, xy[1]]); assert.deepEqual(snapshotTransform(f.object), f.original);
    f.up(xy); assert.equal(f.controller.getState().phase, 'selected'); assert.equal(f.controls.enabled, true);
    assert.deepEqual(f.events.map((e) => e.type), ['select']); assert.equal(f.candidates.length, 0); assert.equal(f.captures.size, 0);
    f.controller.dispose(); assert.equal(f.count(), 0);
  }
});

test('drag controller: threshold starts P01 dragging, follows world delta and restores controls on drop under transformed parents', () => {
  for (const transformed of [false, true]) for (const enabled of [false, true]) {
    const f = fixture({ transformed, enabled }), { hit } = f.begin();
    const xy = f.moveWorld(hit);
    assert.equal(f.controller.getState().phase, 'dragging'); assert.equal(f.controls.enabled, false);
    assert.notDeepEqual(f.object.position.toArray(), f.original.position);
    f.up(xy); assert.equal(f.controller.getState().phase, 'selected'); assert.equal(f.controls.enabled, enabled);
    assert.deepEqual(snapshotTransform(f.object), f.original); assert.equal(f.candidates.length, 1); f.controller.dispose();
  }
});

test('drag controller: fixed/disabled cannot arm or move; fixed still selects; foreign pointer never drops', () => {
  const f = fixture();
  const fixedPoint = f.project(f.fixed.getWorldPosition(new THREE.Vector3())), fixedBefore = snapshotTransform(f.fixed);
  f.down(fixedPoint); assert.equal(f.controls.enabled, true); f.up(fixedPoint); assert.equal(f.controller.getState().selectedId, 'microscope');
  f.down(fixedPoint); f.move([fixedPoint[0] + 40, fixedPoint[1]]); f.up([fixedPoint[0] + 40, fixedPoint[1]]);
  assert.deepEqual(snapshotTransform(f.fixed), fixedBefore); assert.equal(f.candidates.length, 0);
  f.disabled.add('glass-slide'); const xy = f.start(); f.down(xy); assert.equal(f.controls.enabled, true); f.up(xy);
  f.disabled.clear(); const { hit } = f.begin(), next = f.moveWorld(hit);
  f.up(next, { pointerId: 2 }); assert.equal(f.controller.getState().phase, 'dragging'); assert.equal(f.candidates.length, 0);
  f.up(next, { button: 2 }); assert.equal(f.controller.getState().phase, 'dragging'); assert.equal(f.candidates.length, 0);
  f.up(next); assert.equal(f.candidates.length, 1); f.controller.dispose();
});

test('drop candidate: frozen before/proposed snapshots and world point survive rollback; no double drop or late event after dispose', () => {
  const f = fixture(), { hit } = f.begin(), xy = f.moveWorld(hit);
  f.up(xy); f.up(xy); f.move(xy);
  const candidate = f.candidates[0];
  assert.equal(f.candidates.length, 1); assert.equal(candidate.objectId, 'glass-slide'); assert.equal(candidate.ownerId, 'sample');
  assert.deepEqual(candidate.before, f.original); assert.notDeepEqual(candidate.proposed.position, f.original.position);
  assert.ok(Object.isFrozen(candidate) && Object.isFrozen(candidate.proposed.position) && Object.isFrozen(candidate.point));
  assert.throws(() => { candidate.proposed.position[0] = 55; }, TypeError);
  assert.deepEqual(f.events.map((e) => e.type), ['select', 'drag', 'drop']);
  assert.equal(candidate.version, 1); assert.equal(candidate.policyId, 'bench'); assert.equal(candidate.pointerType, 'mouse');
  assert.equal(candidate.insideCanvas, true); f.controller.dispose(); f.up(xy); assert.equal(f.candidates.length, 1);
});

test('drag cancellation: Escape/blur/pointercancel/capture loss/multitouch/disable/reset/unregister/unmount/dispose rollback once', () => {
  const operations = [
    (f) => f.canvas.emit('keydown', { key: 'Escape' }), (f) => f.window.emit('blur'),
    (f) => { f.canvas.emit('pointercancel', { pointerId: 1 }); f.window.emit('pointercancel', { pointerId: 1 }); },
    (f) => f.canvas.releasePointerCapture(1),
    (f) => f.down(f.start(), { pointerId: 2, pointerType: 'touch', isPrimary: false }),
    (f) => f.controller.setEnabled(false), (f) => f.controller.reset(),
    (f) => f.controller.unregisterInteractable('glass-slide'), (f) => f.controller.unmount(), (f) => f.controller.dispose(),
    (f) => f.move(f.start(), { buttons: 0 }),
  ];
  for (const operation of operations) for (const stage of ['armed', 'dragging']) {
    const f = fixture(), { hit, xy } = f.begin();
    if (stage === 'dragging') f.moveWorld(hit);
    operation(f);
    assert.deepEqual(snapshotTransform(f.object), f.original); assert.equal(f.controls.enabled, true); assert.equal(f.captures.size, 0);
    f.up(xy);
    assert.deepEqual(snapshotTransform(f.object), f.original); assert.equal(f.controls.enabled, true); assert.equal(f.captures.size, 0);
    assert.equal(f.candidates.length, 0); assert.equal(f.events.filter((e) => e.type === 'cancel').length, stage === 'dragging' ? 1 : 0);
    f.controller.dispose(); assert.equal(f.count(), 0);
  }
});

test('drag controller: pointer outside canvas clamps full model and drops a bounded unaccepted candidate', () => {
  const f = fixture(), { hit } = f.begin(); f.moveWorld(hit);
  const outside = [-100, 1000]; f.move(outside); f.up(outside);
  assert.equal(f.candidates.length, 1); const c = f.candidates[0]; assert.equal(c.insideCanvas, false); assert.equal(c.clamped, true);
  assert.ok(Math.abs(c.proposed.position[0]) <= 2.5 + 1e-6 && Math.abs(c.proposed.position[2]) <= 1.7 + 1e-6);
  assert.deepEqual(snapshotTransform(f.object), f.original); f.controller.dispose();
});

test('drag controller: resize, invalid ray, moved parent and disabled mid-gesture are safe and restore controls', () => {
  for (const operation of [
    (f) => { f.setRect({ left: 10, top: 20, width: 0, height: 0 }); },
    (f) => { f.parent.position.x += 1; }, (f) => { f.disabled.add('glass-slide'); },
  ]) {
    const f = fixture(), { hit, xy } = f.begin(); f.moveWorld(hit); operation(f); f.move(xy);
    assert.equal(f.controller.getState().phase, 'idle'); assert.equal(f.controls.enabled, true); assert.equal(f.candidates.length, 0);
    assert.deepEqual(f.object.position.toArray(), f.original.position); f.controller.dispose();
  }
  const f = fixture(), { hit } = f.begin(); f.moveWorld(hit);
  f.setRect({ left: 30, top: 40, width: 500, height: 400 });
  const xy = f.moveWorld(hit, .8, -.3); f.up(xy); assert.equal(f.candidates.length, 1); f.controller.dispose();
});

test('drop candidate: callback runs after rollback/control restore, cannot reenter, and exceptions do not leak capture', () => {
  let f, observed;
  f = fixture({ onDropCandidate() {
    observed = { transform: snapshotTransform(f.object), enabled: f.controls.enabled };
    try { f.controller.reset(); } catch (error) { observed.reentrant = error.code; }
    throw Error('observer');
  } });
  const { hit } = f.begin(); const xy = f.moveWorld(hit); f.up(xy);
  assert.deepEqual(observed.transform, f.original); assert.equal(observed.enabled, true); assert.equal(observed.reentrant, 'REENTRANT_OPERATION');
  assert.equal(f.captures.size, 0); assert.equal(f.controller.getState().phase, 'selected'); f.controller.dispose();
});
