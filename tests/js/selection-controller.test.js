import assert from 'node:assert/strict';
import test from 'node:test';
import { THREE } from '../../public/vendor/three.js';
import { createSelectionController } from '../../public/js/simulation3d/core/selection-controller.js';

function target() {
  const listeners = new Map();
  return {
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    emit(type, fields = {}) { for (const fn of [...(listeners.get(type) ?? [])]) fn({ target: this, ...fields }); },
    count() { return [...listeners.values()].reduce((sum, set) => sum + set.size, 0); },
  };
}
function fixture(options = {}) {
  const window = target(), canvas = { ...target(), style: { cursor: 'grab' } };
  canvas.ownerDocument = { defaultView: window };
  canvas.getBoundingClientRect = () => ({ left: 100, top: 100, width: 400, height: 400 });
  const controls = { ...target(), enabled: true, dispose() { assert.fail('borrowed controls'); } };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, .1, 100);
  camera.position.z = 8; camera.lookAt(0, 0, 0);
  const events = [], feedback = [];
  const controller = createSelectionController({ scene, camera, domElement: canvas, controls,
    onIntent: (e) => events.push(e), onFeedback: (e) => feedback.push(e), ...options });
  function register(id, x = 0, material = new THREE.MeshStandardMaterial()) {
    const root = new THREE.Group(), mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
    root.userData.label = id === 'first' ? 'Lam kính' : 'Ống nhỏ nước'; root.add(mesh); root.position.x = x; scene.add(root);
    controller.registerInteractable({ id, object: root, ownerId: 'sample', ownership: 'scene', capabilities: { select: true, drag: false } });
    return { root, mesh };
  }
  function point(x = 300, y = 300, extra = {}) {
    return { target: canvas, pointerId: 1, button: 0, buttons: 0, isPrimary: true, pointerType: 'mouse', clientX: x, clientY: y, ...extra };
  }
  function tap(x = 300, y = 300, extra = {}) {
    canvas.emit('pointerdown', point(x, y, { buttons: 1, ...extra })); window.emit('pointerup', point(x, y, extra));
  }
  return { window, canvas, controls, scene, camera, controller, register, events, feedback, point, tap,
    count: () => window.count() + canvas.count() + controls.count() };
}

test('selection: real ray click A→A→B emits exactly once/change, empty clears, Escape cancels', () => {
  const f = fixture(); f.controller.mount(); const a = f.register('first'), b = f.register('second', 2);
  f.tap(); f.tap(); assert.deepEqual(f.events.map((e) => e.type), ['select']);
  a.root.position.x = -2; b.root.position.x = 0; f.tap();
  assert.equal(f.controller.getState().selectedId, 'second');
  f.tap(101, 101); f.tap(101, 101);
  assert.deepEqual(f.events.map((e) => e.type), ['select', 'select', 'cancel']);
  f.tap(); f.canvas.emit('keydown', { key: 'Escape' });
  assert.equal(f.events.at(-1).reason, 'escape'); assert.equal(f.controller.getState().phase, 'idle'); f.controller.dispose();
});

test('selection: motion threshold, return motion, camera changes, wheel and capture loss suppress clicks', () => {
  for (const change of [
    (f) => { f.window.emit('pointermove', f.point(320, 300)); f.window.emit('pointermove', f.point()); },
    (f) => { f.camera.position.x += .01; },
    (f) => { f.canvas.emit('wheel', {}); },
    (f) => { f.canvas.emit('lostpointercapture', {}); },
    (f) => { f.controls.emit('change'); },
  ]) {
    const f = fixture(); f.controller.mount(); f.register('first');
    f.canvas.emit('pointerdown', f.point()); change(f); f.window.emit('pointerup', f.point());
    assert.equal(f.events.length, 0); assert.equal(f.controls.enabled, true); f.controller.dispose();
  }
});

test('selection: touch tap selects; multitouch, secondary buttons and up without down never select', () => {
  const f = fixture(); f.controller.mount(); f.register('first');
  f.tap(300, 300, { pointerType: 'touch' }); assert.equal(f.controller.getState().selectedId, 'first');
  f.controller.cancel(); f.events.length = 0;
  f.canvas.emit('pointerdown', f.point(300, 300, { pointerType: 'touch' }));
  f.canvas.emit('pointerdown', f.point(300, 300, { pointerId: 2, pointerType: 'touch', isPrimary: false }));
  f.window.emit('pointerup', f.point(300, 300, { pointerType: 'touch' }));
  f.window.emit('pointerup', f.point(300, 300, { pointerId: 2, pointerType: 'touch' }));
  f.tap(300, 300, { button: 2 }); f.window.emit('pointerup', f.point());
  assert.equal(f.events.length, 0); f.controller.dispose();
});

test('selection: runtime disable/cancel/reset/unregister preserve P01 semantics and clear transient input', () => {
  const f = fixture(); f.controller.mount(); f.register('first'); f.tap();
  f.controller.setEnabled(false); assert.equal(f.controller.getState().phase, 'idle'); assert.equal(f.controller.pick(300, 300), null);
  f.tap(); assert.equal(f.events.length, 2);
  f.controller.setEnabled(true); f.tap(); f.controller.reset();
  assert.ok(f.controller.getInteractable('first')); assert.equal(f.controller.getState().phase, 'idle');
  f.tap(); f.controller.unregisterInteractable('first'); assert.equal(f.events.at(-1).reason, 'unregister');
  f.controller.dispose(); assert.equal(f.count(), 0);
});

test('selection: pointercancel/blur cancel once; unmount/remount/dispose remove all owned listeners', () => {
  for (const [where, type] of [['window', 'pointercancel'], ['window', 'blur']]) {
    const f = fixture();
    for (let cycle = 0; cycle < 20; cycle++) {
      assert.equal(f.controller.mount(), true); const count = f.count(); assert.equal(f.controller.mount(), false); assert.equal(f.count(), count);
      f.register('first'); f.tap(); f[where].emit(type);
      assert.equal(f.controller.getState().phase, 'idle'); assert.equal(f.events.at(-1).type, 'cancel');
      f.controller.unmount(); assert.equal(f.count(), 0);
      f.scene.clear(); // Models remain caller owned.
    }
    f.controller.dispose(); f.controller.dispose(); assert.equal(f.count(), 0);
    assert.throws(() => f.controller.mount(), (e) => e.code === 'ENGINE_DISPOSED');
  }
});

test('selection: terminal context loss clears hover/selection, helpers and all listeners', () => {
  const f = fixture(); f.controller.mount(); f.register('first'); f.tap();
  f.canvas.emit('webglcontextlost');
  assert.equal(f.controller.getState().disposed, true); assert.equal(f.count(), 0);
  assert.equal(f.scene.getObjectByName('selection-feedback'), undefined);
  assert.equal(f.feedback.at(-1).selectedId, null); assert.equal(f.canvas.style.cursor, 'grab');
  f.controller.dispose(); assert.equal(f.count(), 0);
});

test('selection: partial listener mount rollback releases P01 canvas lock and all listeners', () => {
  const f = fixture(), add = f.window.addEventListener;
  f.window.addEventListener = function (type, fn) { add.call(this, type, fn); if (type === 'pointerup') throw Error('test mount failure'); };
  assert.throws(() => f.controller.mount(), /test mount failure/); assert.equal(f.count(), 0);
  f.window.addEventListener = add;
  f.controller.mount(); f.controller.dispose(); assert.equal(f.count(), 0);
});

test('feedback: hover/selection bounds, metadata labels and cursor; shared materials stay untouched', () => {
  const f = fixture(); f.controller.mount();
  const shared = new THREE.MeshStandardMaterial({ color: 0x123456 });
  const a = f.register('first', 0, shared), b = f.register('second', 2, shared);
  const before = shared.color.getHex();
  f.window.emit('pointermove', f.point());
  const helpers = f.scene.getObjectByName('selection-feedback');
  assert.equal(f.controller.getHoverId(), 'first'); assert.equal(f.canvas.style.cursor, 'pointer');
  assert.equal(helpers.children[1].visible, true); assert.equal(f.events.length, 0);
  assert.equal(f.feedback.at(-1).hoverLabel, 'Lam kính');
  const count = f.feedback.length; f.window.emit('pointermove', f.point()); assert.equal(f.feedback.length, count);
  f.tap(); assert.equal(helpers.children[0].visible, true); assert.equal(helpers.children[1].visible, false);
  assert.equal(f.feedback.at(-1).selectedLabel, 'Lam kính');
  assert.equal(f.controller.pick(300, 300).objectId, 'first'); // Helper cannot occlude model.
  assert.equal(a.mesh.material, shared); assert.equal(b.mesh.material, shared); assert.equal(shared.color.getHex(), before);
  f.controller.reset(); assert.equal(helpers.children.every((h) => !h.visible), true); assert.equal(f.canvas.style.cursor, 'grab');
  f.controller.dispose(); assert.equal(f.scene.children.includes(a.root), true); assert.equal(shared.color.getHex(), before);
});

test('feedback: hover-only reset/unregister, pointerleave, control change and runtime-hidden selection cleanup', () => {
  const f = fixture(); f.controller.mount(); const a = f.register('first');
  f.window.emit('pointermove', f.point()); f.controller.reset(); assert.equal(f.controller.getHoverId(), null);
  f.window.emit('pointermove', f.point()); f.canvas.emit('pointerleave'); assert.equal(f.canvas.style.cursor, 'grab');
  f.window.emit('pointermove', f.point()); f.controls.emit('change'); assert.equal(f.controller.getHoverId(), null);
  f.tap(); a.root.visible = false; f.controller.refresh(); assert.equal(f.controller.getState().phase, 'idle');
  a.root.visible = true; f.window.emit('pointermove', f.point()); f.controller.unregisterInteractable('first');
  assert.equal(f.controller.getHoverId(), null); assert.equal(f.feedback.at(-1).hoverId, null); f.controller.dispose();
});

test('feedback: own GPU resources dispose once per mount; borrowed geometry/material/controls survive', () => {
  const f = fixture(); f.controller.mount(); const a = f.register('first');
  let helperDisposals = 0, borrowedDisposals = 0;
  for (const helper of f.scene.getObjectByName('selection-feedback').children) {
    helper.geometry.addEventListener('dispose', () => helperDisposals++); helper.material.addEventListener('dispose', () => helperDisposals++);
  }
  a.mesh.geometry.addEventListener('dispose', () => borrowedDisposals++); a.mesh.material.addEventListener('dispose', () => borrowedDisposals++);
  f.tap(); f.controller.unmount(); f.controller.unmount(); f.controller.dispose(); f.controller.dispose();
  assert.equal(helperDisposals, 4); assert.equal(borrowedDisposals, 0); assert.equal(f.canvas.style.cursor, 'grab');
  assert.equal(f.scene.getObjectByName('selection-feedback'), undefined); assert.equal(a.root.parent, f.scene);
});

test('feedback: observers cannot reenter controller; throwing observers do not prevent selection or cleanup', () => {
  let controller;
  const rejected = [];
  const f = fixture({ onFeedback() {
    try { controller?.reset(); } catch (error) { rejected.push(error.code); }
    throw Error('UI observer failed');
  }, onIntent() { throw Error('intent observer failed'); } });
  controller = f.controller; controller.mount(); f.register('first'); f.tap();
  assert.equal(controller.getState().selectedId, 'first'); controller.dispose();
  assert.ok(rejected.length > 0 && rejected.every((code) => code === 'REENTRANT_OPERATION'));
  assert.equal(f.count(), 0); assert.equal(f.scene.getObjectByName('selection-feedback'), undefined);
});
