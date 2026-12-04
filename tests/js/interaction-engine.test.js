import assert from 'node:assert/strict';
import test from 'node:test';
import { THREE } from '../../public/vendor/three.js';
import { createInteractionEngine, InteractionEngineError } from '../../public/js/simulation3d/core/interaction-engine.js';

function target() {
  const listeners = new Map();
  return {
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    emit(type, event = {}) { [...(listeners.get(type) ?? [])].forEach((fn) => fn(event)); },
    count() { return [...listeners.values()].reduce((sum, set) => sum + set.size, 0); },
  };
}
function fixture({ enabled = true, onIntent } = {}) {
  const window = target(), domElement = { ...target(), ownerDocument: { defaultView: window } };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const object = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  scene.add(object);
  let disposals = 0;
  object.geometry.addEventListener('dispose', () => disposals++);
  object.material.addEventListener('dispose', () => disposals++);
  const controls = { enabled, dispose() { disposals++; } }, events = [];
  const dependencies = { scene, camera, domElement, controls,
    adapter: { onIntent: onIntent ?? ((event) => events.push(event)) } };
  const engine = createInteractionEngine(dependencies);
  const record = (extra = {}) => ({ id: 'glass-slide', object, ownerId: 'onion-epidermis', ownership: 'scene',
    capabilities: { select: true, drag: true }, ...extra });
  const register = (extra) => engine.registerInteractable(record(extra));
  const intent = (type, objectId = 'glass-slide') => engine.dispatchIntent(type === 'cancel' ? { type } : { type, objectId });
  return { window, domElement, scene, camera, object, controls, events, dependencies, engine, record, register, intent,
    get disposals() { return disposals; }, count: () => window.count() + domElement.count() };
}
const code = (expected) => (error) => error instanceof InteractionEngineError && error.code === expected;

test('interaction contract: inert import, validates dependencies and explicit mount', () => {
  assert.equal(typeof globalThis.document, 'undefined');
  assert.throws(() => createInteractionEngine(), code('INVALID_DEPENDENCIES'));
  const f = fixture();
  assert.equal(f.count(), 0);
  for (const patch of [{ scene: {} }, { camera: {} }, { controls: {} }, { domElement: {} }, { adapter: null }, { adapter: { onIntent: true } }]) {
    assert.throws(() => createInteractionEngine({ ...f.dependencies, ...patch }), code('INVALID_DEPENDENCIES'));
  }
  assert.throws(() => f.register(), code('ENGINE_NOT_MOUNTED'));
  assert.throws(() => f.intent('select'), code('ENGINE_NOT_MOUNTED'));
  f.engine.dispose(); assert.equal(f.count(), 0);
});

test('interaction registry: explicit metadata, copied immutable capabilities, ID lookup and duplicate guards', () => {
  const f = fixture(); f.engine.mount();
  const record = f.record(), registered = f.engine.registerInteractable(record);
  record.capabilities.drag = false;
  assert.equal(registered.capabilities.drag, true);
  assert.equal(registered.object, f.object);
  assert.ok(Object.isFrozen(registered) && Object.isFrozen(registered.capabilities));
  assert.equal(f.engine.getInteractable('glass-slide'), registered);
  assert.equal(f.engine.getInteractable('toString'), null);
  assert.throws(() => f.register(), code('DUPLICATE_ID'));
  assert.throws(() => f.register({ id: 'other-id' }), code('DUPLICATE_OBJECT'));
  assert.equal(f.engine.unregisterInteractable('missing'), false);
  assert.equal(f.engine.unregisterInteractable('glass-slide'), true);
  assert.equal(f.engine.getInteractable('glass-slide'), null);
  assert.equal(f.events.length, 0); f.engine.dispose();
});

test('interaction registry: rejects unstable IDs, invalid metadata and models outside scene', () => {
  const f = fixture(); f.engine.mount();
  for (const patch of [{ id: '' }, { id: ' bad id' }, { id: 'a'.repeat(129) }, { ownerId: '' }, { ownership: 'interaction' },
    { object: {} }, { object: f.scene }, { object: f.camera }, { capabilities: {} },
    { capabilities: { select: false, drag: true } }, { capabilities: { select: 1, drag: false } }]) {
    assert.throws(() => f.register(patch), code('INVALID_INTERACTABLE'));
  }
  assert.throws(() => f.register({ object: new THREE.Group() }), code('OBJECT_OUTSIDE_SCENE'));
  assert.deepEqual(f.engine.getState().registeredIds, []); f.engine.dispose();
});

test('interaction registry: frozen state snapshots are independent and contain no model or domain state', () => {
  const f = fixture(); f.engine.mount();
  const before = f.engine.getState(); f.register(); f.intent('select');
  assert.deepEqual(before, { mounted: true, disposed: false, phase: 'idle', selectedId: null, draggingId: null, registeredIds: [] });
  assert.ok(Object.isFrozen(before) && Object.isFrozen(before.registeredIds));
  assert.throws(() => before.registeredIds.push('fake'), TypeError);
  assert.equal(f.engine.getState().selectedId, 'glass-slide'); f.engine.dispose();
});

test('state machine: select/drag/drop/cancel are presentation-only and restore both initial control values', () => {
  for (const enabled of [true, false]) {
    const f = fixture({ enabled }); f.engine.mount(); f.register();
    const position = f.object.position.clone();
    assert.equal(f.intent('select'), true); assert.equal(f.intent('select'), false);
    f.intent('drag');
    assert.equal(f.engine.getState().phase, 'dragging');
    assert.equal(f.engine.getState().draggingId, 'glass-slide');
    assert.equal(f.controls.enabled, false);
    f.intent('drop'); assert.equal(f.engine.getState().phase, 'selected');
    assert.equal(f.controls.enabled, enabled);
    f.intent('cancel'); assert.equal(f.intent('cancel'), false);
    assert.equal(f.engine.getState().phase, 'idle');
    assert.deepEqual(f.events.map((e) => e.type), ['select', 'drag', 'drop', 'cancel']);
    assert.equal(f.events.at(-1).reason, 'adapter');
    assert.deepEqual(f.object.position, position); assert.equal(f.object.parent, f.scene);
    assert.equal(f.disposals, 0); f.engine.dispose();
  }
});

test('state machine: schema, unknown ID, invalid transitions and capability denial preserve state', () => {
  const f = fixture(); f.engine.mount(); f.register();
  for (const input of [null, [], {}, { type: 'drop' }, { type: 'unknown', objectId: 'glass-slide' },
    Object.create({ type: 'select', objectId: 'glass-slide' }),
    { type: 'select', objectId: 'glass-slide', action: 'FAKE' }, { type: 'cancel', objectId: 'glass-slide' }]) {
    assert.throws(() => f.engine.dispatchIntent(input), code('INVALID_INTENT'));
  }
  assert.throws(() => f.intent('select', 'missing'), code('UNKNOWN_ID'));
  for (const type of ['drag', 'drop']) assert.throws(() => f.intent(type), code('INVALID_TRANSITION'));
  f.intent('select'); f.intent('drag');
  const state = f.engine.getState();
  for (const type of ['select', 'drag']) assert.throws(() => f.intent(type), code('INVALID_TRANSITION'));
  assert.deepEqual(f.engine.getState(), state);
  f.engine.reset(); f.engine.unregisterInteractable('glass-slide');
  f.register({ capabilities: { select: false, drag: false } });
  assert.throws(() => f.intent('select'), code('CAPABILITY_DENIED'));
  f.engine.unregisterInteractable('glass-slide'); f.register({ capabilities: { select: true, drag: false } });
  f.intent('select'); assert.throws(() => f.intent('drag'), code('CAPABILITY_DENIED')); f.engine.dispose();
});

test('state machine: drag/drop require the selected ID; selection can change outside drag', () => {
  const f = fixture(); f.engine.mount(); f.register();
  const second = new THREE.Group(); f.scene.add(second); f.register({ id: 'other', object: second });
  f.intent('select');
  assert.throws(() => f.intent('drag', 'other'), code('INVALID_TRANSITION'));
  f.intent('select', 'other'); f.intent('drag', 'other');
  assert.throws(() => f.intent('drop'), code('INVALID_TRANSITION'));
  f.intent('drop', 'other'); assert.equal(f.engine.getState().selectedId, 'other'); f.engine.dispose();
});

test('lifecycle: reset preserves registry; unregister selected or dragging cancels and restores controls', () => {
  for (const phase of ['selected', 'dragging']) {
    const f = fixture(); f.engine.mount(); f.register(); f.intent('select'); if (phase === 'dragging') f.intent('drag');
    f.engine.reset(); assert.equal(f.engine.getState().phase, 'idle');
    assert.equal(f.controls.enabled, true); assert.ok(f.engine.getInteractable('glass-slide'));
    assert.equal(f.engine.reset(), false);
    f.intent('select'); if (phase === 'dragging') f.intent('drag');
    f.engine.unregisterInteractable('glass-slide');
    assert.equal(f.controls.enabled, true); assert.equal(f.events.at(-1).reason, 'unregister');
    assert.equal(f.engine.getState().phase, 'idle'); f.engine.dispose();
  }
});

test('lifecycle: cancellation listeners restore controls without consuming camera input', () => {
  for (const [scope, type, event, reason] of [
    ['domElement', 'keydown', { key: 'Escape', preventDefault() { assert.fail('should not consume'); } }, 'escape'],
    ['domElement', 'pointercancel', {}, 'pointercancel'], ['window', 'blur', {}, 'blur'],
    ['domElement', 'webglcontextlost', {}, 'contextlost'],
  ]) {
    const f = fixture(); f.engine.mount(); f.register(); f.intent('select'); f.intent('drag');
    f.domElement.emit('keydown', { key: 'ArrowLeft' }); assert.equal(f.engine.getState().phase, 'dragging');
    f[scope].emit(type, event);
    assert.equal(f.engine.getState().phase, 'idle'); assert.equal(f.controls.enabled, true);
    assert.equal(f.events.at(-1).reason, reason);
    f.engine.dispose(); assert.equal(f.count(), 0);
    const eventCount = f.events.length; f[scope].emit(type, event); assert.equal(f.events.length, eventCount);
  }
});

test('lifecycle: repeated mount/unmount clears registry/listeners, retains scene resources and can reacquire canvas', () => {
  const f = fixture();
  for (let i = 0; i < 40; i++) {
    assert.equal(f.engine.mount(), true); assert.equal(f.engine.mount(), false); assert.equal(f.count(), 4);
    f.register(); f.intent('select'); f.intent('drag');
    assert.equal(f.engine.unmount(), true); assert.equal(f.engine.unmount(), false);
    assert.equal(f.controls.enabled, true); assert.equal(f.count(), 0);
    assert.equal(f.events.at(-1).reason, 'unmount');
    assert.deepEqual(f.engine.getState().registeredIds, []);
    assert.equal(f.object.parent, f.scene); assert.equal(f.disposals, 0);
  }
  f.engine.dispose();
  assert.equal(f.scene.children.length, 1); assert.equal(f.disposals, 0);
});

test('lifecycle: canvas lock survives duplicate engine dispose, transfers only after release, independent canvases work', () => {
  const f = fixture(), other = createInteractionEngine(f.dependencies), separate = fixture();
  f.engine.mount(); separate.engine.mount();
  assert.throws(() => other.mount(), code('CANVAS_IN_USE'));
  other.dispose(); assert.equal(f.count(), 4);
  const next = createInteractionEngine(f.dependencies);
  assert.throws(() => next.mount(), code('CANVAS_IN_USE'));
  f.engine.unmount(); next.mount(); assert.equal(f.count(), 4);
  f.engine.dispose(); assert.equal(f.count(), 4);
  next.dispose(); separate.engine.dispose(); assert.equal(f.count() + separate.count(), 0);
});

test('lifecycle: partially failed mount rolls back canvas lock and listeners', () => {
  const f = fixture(), add = f.domElement.addEventListener;
  f.domElement.addEventListener = function (type, fn) { add.call(this, type, fn); if (type === 'pointercancel') throw Error('test listener failure'); };
  assert.throws(() => f.engine.mount(), /test listener failure/); assert.equal(f.count(), 0);
  assert.equal(f.engine.getState().mounted, false);
  f.domElement.addEventListener = add;
  const other = createInteractionEngine(f.dependencies); other.mount(); other.dispose();
  f.engine.mount(); f.engine.dispose(); assert.equal(f.count(), 0);
});

test('lifecycle: dispose is terminal and idempotent, including active drag and disabled controls', () => {
  for (const enabled of [true, false]) {
    const f = fixture({ enabled }); f.engine.mount(); f.register(); f.intent('select'); f.intent('drag');
    f.engine.dispose(); f.engine.dispose(); assert.equal(f.engine.unmount(), false);
    assert.equal(f.controls.enabled, enabled); assert.equal(f.count(), 0); assert.equal(f.disposals, 0);
    assert.deepEqual(f.engine.getState(), { mounted: false, disposed: true, phase: 'idle', selectedId: null, draggingId: null, registeredIds: [] });
    assert.equal(f.events.at(-1).reason, 'dispose'); assert.equal(f.events.at(-1).state.disposed, true);
    for (const operation of [() => f.engine.mount(), () => f.engine.reset(), () => f.register(), () => f.engine.unregisterInteractable('missing'), () => f.intent('cancel')]) {
      assert.throws(operation, code('ENGINE_DISPOSED'));
    }
  }
});

test('state machine: detached selected model cancels before rejecting intent', () => {
  const f = fixture(); f.engine.mount(); f.register(); f.intent('select'); f.intent('drag');
  f.object.removeFromParent();
  assert.throws(() => f.intent('drop'), code('OBJECT_OUTSIDE_SCENE'));
  assert.equal(f.events.at(-1).reason, 'detached'); assert.equal(f.controls.enabled, true);
  assert.equal(f.engine.getState().phase, 'idle'); f.engine.dispose();
});

test('notifications: frozen snapshots, observer exception isolation and reentrant mutation rejection', () => {
  let engine;
  const errors = [], events = [];
  const f = fixture({ onIntent(event) {
    events.push(event);
    assert.ok(Object.isFrozen(event) && Object.isFrozen(event.state));
    assert.deepEqual(engine.getState(), event.state);
    try { engine.reset(); } catch (error) { errors.push(error.code); }
    throw Error('adapter observer');
  } });
  engine = f.engine; engine.mount(); f.register(); f.intent('select'); f.intent('drag');
  engine.dispose();
  assert.deepEqual(errors, ['REENTRANT_OPERATION', 'REENTRANT_OPERATION', 'REENTRANT_OPERATION']);
  assert.deepEqual(events.map((e) => e.type), ['select', 'drag', 'cancel']);
  assert.equal(f.count(), 0); assert.equal(f.controls.enabled, true); assert.equal(f.disposals, 0);
});
