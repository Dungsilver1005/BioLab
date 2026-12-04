import assert from 'node:assert/strict';
import test from 'node:test';
import { THREE } from '../../public/vendor/three.js';
import { createOnionWorkbench } from '../../public/js/simulation3d/experiments/onion-workbench.js';
import { ONION_SNAP_RULES } from '../../public/js/simulation3d/experiments/onion-snap-config.js';
import { createSnapResolver, applyTransform, matrixNear } from '../../public/js/simulation3d/core/snap-resolver.js';
import { createSnapController, createSnapDragController } from '../../public/js/simulation3d/core/snap-controller.js';
import { snapshotTransform } from '../../public/js/simulation3d/core/drag-motion.js';

function fixture(rules = ONION_SNAP_RULES, options = {}) {
  const content = createOnionWorkbench(), scene = new THREE.Scene(); scene.add(content.root);
  const getObject = (id) => content.registry.get(id)?.object;
  const disabled = new Set(), occupied = new Set(), intents = [], feedback = [];
  const resolver = createSnapResolver({ scope: content.root, ownerId: 'onion-epidermis', rules, getObject,
    isEnabled: (id) => !disabled.has(id), isOccupied: (id, slot) => occupied.has(`${id}:${slot}`) });
  const snap = createSnapController({ resolver, scene, onIntent: (i) => intents.push(i), onFeedback: (f) => feedback.push(f), ...options });
  function candidate(rule = rules[1], delta = [0, 0, 0]) {
    const source = getObject(rule.sourceId), target = getObject(rule.targetId), before = snapshotTransform(source);
    const to = target.getObjectByName(`anchor:${rule.anchorId}`), from = source.getObjectByName(`anchor:${rule.sourceAnchorId}`);
    target.updateWorldMatrix(true, true);
    const point = new THREE.Vector3().fromArray(rule.approachOffset ?? [0, 0, 0]).applyMatrix4(to.matrixWorld).add(new THREE.Vector3(...delta));
    // P03's proposed source placement, independent of the pointer/grab position.
    source.position.copy(source.parent.worldToLocal(point)).sub(from.position.clone().multiply(source.scale).applyQuaternion(source.quaternion));
    const proposed = snapshotTransform(source); applyTransform(source, before);
    return Object.freeze({ version: 1, objectId: rule.sourceId, ownerId: 'onion-epidermis', before, proposed,
      point: Object.freeze({ x: 100, y: 200, z: 300 }), insideCanvas: true, clamped: false });
  }
  return { content, scene, getObject, disabled, occupied, intents, feedback, resolver, snap, candidate };
}
const near = (a, b) => assert.ok(a.distanceTo(b) < 1e-7, `${a.toArray()} != ${b.toArray()}`);

test('snap pilot: all five real inventory pairs resolve actual anchors and exact contact/orientation without changing models', () => {
  const f = fixture();
  for (const rule of ONION_SNAP_RULES) {
    const c = f.candidate(rule), source = f.getObject(rule.sourceId), before = snapshotTransform(source), r = f.resolver.resolve(c);
    assert.equal(r.ruleId, rule.id); assert.equal(r.anchorId, rule.anchorId); assert.ok(r.distance < 1e-8);
    assert.deepEqual(snapshotTransform(source), before); applyTransform(source, r.transform);
    const to = f.getObject(rule.targetId).getObjectByName(`anchor:${rule.anchorId}`);
    near(source.getObjectByName(`anchor:${rule.sourceAnchorId}`).getWorldPosition(new THREE.Vector3()), to.localToWorld(new THREE.Vector3(...(rule.offset ?? [0, 0, 0]))));
    applyTransform(source, before);
  }
});

test('snap resolver: world tolerance inclusive boundary, outside, wrong source/type/owner, outside canvas and clamped fail closed', () => {
  const f = fixture(), rule = ONION_SNAP_RULES[1];
  assert.ok(f.resolver.resolve(f.candidate(rule, [rule.tolerance, 0, 0])));
  assert.equal(f.resolver.resolve(f.candidate(rule, [rule.tolerance + .00001, 0, 0])), null);
  const c = f.candidate();
  for (const change of [{ objectId: 'microscope' }, { ownerId: 'another-lab' }, { insideCanvas: false }, { clamped: true }, { version: 2 }, { proposed: { ...c.proposed, worldMatrix: Array(16).fill(0) } }]) assert.equal(f.resolver.resolve({ ...c, ...change }), null);
  assert.equal(f.resolver.resolve(null), null);
});

test('snap resolver: explicit priority, world distance then stable rule ID decide overlapping targets independent of registration order', () => {
  const base = ONION_SNAP_RULES[1], a = { ...base, id: 'a' }, b = { ...base, id: 'b' };
  for (const rules of [[b, a], [a, b]]) { const f = fixture(rules); assert.equal(f.resolver.resolve(f.candidate(a)).ruleId, 'a'); }
  const f = fixture([a, { ...b, priority: 1 }]); assert.equal(f.resolver.resolve(f.candidate(a)).ruleId, 'b');
  const g = fixture([a, { ...b, approachOffset: [.1, 0, 0] }]); assert.equal(g.resolver.resolve(g.candidate(a, [.09, 0, 0])).ruleId, 'b');
});

test('snap resolver: disabled/hidden/detached targets, missing anchors and occupied per-slot placement deny; transient tools have no occupancy', () => {
  const f = fixture(), c = f.candidate();
  f.disabled.add('glass-slide'); assert.equal(f.resolver.resolve(c), null); f.disabled.clear();
  f.disabled.add('onion-sample'); assert.equal(f.resolver.resolve(c), null); f.disabled.clear();
  f.occupied.add('glass-slide:sample'); assert.equal(f.resolver.resolve(c), null);
  assert.ok(f.resolver.resolve(f.candidate(ONION_SNAP_RULES[2]))); f.occupied.clear();
  const slide = f.getObject('glass-slide'); slide.visible = false; assert.equal(f.resolver.resolve(c), null); slide.visible = true;
  const a = slide.getObjectByName('anchor:sample'); a.removeFromParent(); assert.equal(f.resolver.resolve(c), null); slide.add(a);
  slide.removeFromParent(); assert.equal(f.resolver.resolve(c), null);
});

test('snap resolver: transformed separate parents, target orientation and live target movement; source scale preserved in world', () => {
  const f = fixture(), source = f.getObject('onion-sample'), slide = f.getObject('glass-slide');
  f.content.root.position.set(2, 1, -3); f.content.root.rotation.set(.1, .4, .2); f.content.root.scale.setScalar(1.3);
  const parent = new THREE.Group(); parent.position.set(.3, .1, .4); parent.rotation.set(0, .2, 0); parent.scale.setScalar(.8); f.content.root.add(parent); parent.add(source);
  slide.rotation.y = .7; slide.position.x += .4;
  const c = f.candidate(), r = f.resolver.resolve(c); assert.ok(r); applyTransform(source, r.transform);
  near(source.getObjectByName('anchor:surface').getWorldPosition(new THREE.Vector3()), slide.getObjectByName('anchor:sample').getWorldPosition(new THREE.Vector3()));
  assert.ok(Math.abs(source.getWorldQuaternion(new THREE.Quaternion()).dot(slide.getWorldQuaternion(new THREE.Quaternion()))) > 1 - 1e-7);
  applyTransform(source, c.before); slide.position.x += 2; assert.equal(f.resolver.resolve(c), null);
  assert.ok(f.resolver.resolve(f.candidate()));
});

test('snap resolver: nonuniform target transform supports exact aligned TRS; shear, singular, manual and malformed transforms rejected', () => {
  const f = fixture(); f.content.root.scale.set(2, 1, .7); assert.ok(f.resolver.resolve(f.candidate()));
  f.getObject('glass-slide').rotation.y = .7; assert.equal(f.resolver.resolve(f.candidate()), null);
  f.content.root.scale.x = 0; assert.equal(f.resolver.resolve(f.candidate()), null);
  const g = fixture(), c = g.candidate(); g.getObject('onion-sample').matrixAutoUpdate = false; assert.equal(g.resolver.resolve(c), null);
  assert.equal(g.resolver.resolve({ ...c, proposed: { position: [NaN, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] } }), null);
  assert.throws(() => fixture([ONION_SNAP_RULES[1], ONION_SNAP_RULES[1]]), /INVALID_SNAP_RULE/);
});

test('snap ownership: immutable provisional intent, explicit rejection restores once, same candidate and stale tokens cannot replay', () => {
  const f = fixture(), c = f.candidate(), source = f.getObject(c.objectId), i = f.snap.offer(c);
  assert.ok(i); assert.ok(Object.isFrozen(i) && Object.isFrozen(i.transform.position));
  assert.equal(i.sourceId, 'onion-sample'); assert.equal(i.targetId, 'glass-slide'); assert.equal(i.type, 'snap'); assert.equal('action' in i, false);
  assert.notDeepEqual(source.position.toArray(), c.before.position); assert.equal(f.intents.length, 1);
  assert.equal(f.snap.rollback(i.token + 1), false); assert.equal(f.snap.getState().intent, i);
  assert.equal(f.snap.rollback(i.token), true); assert.deepEqual(snapshotTransform(source), c.before);
  assert.equal(f.snap.rollback(i.token), false); assert.equal(f.snap.offer(c), null); assert.equal(f.intents.length, 1);
});

test('snap commit: requires explicit authoritative transform, never assumes geometry is reducer success', () => {
  const f = fixture(), c = f.candidate(), i = f.snap.offer(c);
  assert.equal(f.snap.commit(i.token), false); assert.equal(f.snap.commit(i.token + 1, i.transform), false);
  const authoritative = { position: [.4, .2, -.3], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] };
  assert.equal(f.snap.commit(i.token, authoritative), true); assert.equal(f.snap.getState().intent, null);
  assert.deepEqual(f.getObject(i.sourceId).position.toArray(), authoritative.position);
  f.snap.rollback(); assert.deepEqual(f.getObject(i.sourceId).position.toArray(), authoritative.position);
});

test('snap refresh/commit: moving, disabled, occupied or detached target invalidates provisional and restores source', () => {
  for (const change of [(f) => { f.getObject('glass-slide').position.x += .1; }, (f) => f.disabled.add('glass-slide'),
    (f) => f.occupied.add('glass-slide:sample'), (f) => f.getObject('glass-slide').removeFromParent(),
    (f) => { f.content.root.position.x += .1; }]) {
    for (const commit of [false, true]) {
      const f = fixture(), c = f.candidate(), i = f.snap.offer(c); change(f);
      assert.equal(commit ? f.snap.commit(i.token, i.transform) : f.snap.refresh(), false);
      assert.equal(f.snap.getState().intent, null); assert.deepEqual(f.getObject(i.sourceId).position.toArray(), c.before.position);
    }
  }
});

test('snap ownership: external authoritative update is never overwritten; stale candidate/changed parent rejected', () => {
  const f = fixture(), c = f.candidate(), i = f.snap.offer(c), source = f.getObject(i.sourceId);
  source.position.set(2, 3, 4); f.snap.rollback(); assert.deepEqual(source.position.toArray(), [2, 3, 4]);
  assert.equal(f.snap.offer({ ...c }), null);
  const g = fixture(), next = g.candidate(); g.content.root.position.x += .1; assert.equal(g.snap.offer(next), null);
});

test('snap refresh: registry replacement invalidates pending even at identical transforms; moving preview target clears highlight without another pointer event', () => {
  for (const id of ['onion-sample', 'glass-slide']) {
    const f = fixture(), c = f.candidate(), intent = f.snap.offer(c), old = f.getObject(id), replacement = old.clone();
    f.content.root.add(replacement); f.content.registry.set(id, { id, object: replacement });
    assert.equal(f.snap.commit(intent.token, intent.transform), false); assert.equal(f.snap.getState().intent, null);
  }
  const f = fixture(); f.snap.preview(f.candidate()); assert.ok(f.scene.getObjectByName('snap-feedback'));
  f.getObject('glass-slide').position.x += 2; f.snap.refresh();
  assert.equal(f.scene.getObjectByName('snap-feedback'), undefined); f.snap.dispose();
});

test('snap feedback: target switch/leave/cancel/dispose remove owned GPU helpers; borrowed materials unchanged; observer failure safe', () => {
  const f = fixture(), borrowed = f.getObject('glass-slide').getObjectByName('glass').material;
  let geometries = 0, materials = 0, created = 0;
  f.scene.addEventListener('childadded', ({ child }) => { if (child.name === 'snap-feedback') { created++; child.geometry.addEventListener('dispose', () => geometries++); child.material.addEventListener('dispose', () => materials++); } });
  f.snap.preview(f.candidate()); assert.equal(f.scene.getObjectByName('snap-feedback').visible, true);
  f.snap.preview(f.candidate(ONION_SNAP_RULES[0])); assert.equal(f.feedback.at(-1).targetId, 'onion-bulb');
  f.snap.preview(null); assert.equal(f.scene.getObjectByName('snap-feedback'), undefined);
  const c = f.candidate(); f.snap.offer(c); f.snap.dispose(); f.snap.dispose();
  assert.deepEqual(snapshotTransform(f.getObject(c.objectId)), c.before); assert.equal(geometries, created); assert.equal(materials, created);
  assert.equal(f.getObject('glass-slide').getObjectByName('glass').material, borrowed); assert.equal(f.snap.offer(f.candidate()), null);
  const g = fixture(ONION_SNAP_RULES, { onIntent() { throw Error('observer'); } }); const gc = g.candidate();
  assert.equal(g.snap.offer(gc), null); assert.deepEqual(snapshotTransform(g.getObject(gc.objectId)), gc.before);
});

test('snap observers cannot reenter provisional mutation or commit during notification', () => {
  let snap, attempts = [];
  const f = fixture(ONION_SNAP_RULES, { onIntent(i) { attempts.push(snap.rollback(), snap.commit(i.token, i.transform)); },
    onFeedback() { if (snap) attempts.push(snap.rollback()); } }); snap = f.snap;
  const i = snap.offer(f.candidate()); assert.ok(i); assert.ok(attempts.every((v) => v === false)); snap.dispose();
});

test('snap drag factory: existing P03 rollback precedes one provisional offer; cancel and late up never duplicate intent', () => {
  const f = fixture(), object = f.getObject('onion-sample'), camera = new THREE.PerspectiveCamera(45, 1, .1, 100);
  camera.position.set(6, 7, 8); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(true);
  const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 600 }) }, controls = { enabled: true };
  let state = { mounted: true, disposed: false, phase: 'idle' };
  const record = { id: 'onion-sample', object, ownerId: 'onion-epidermis', capabilities: { drag: true } };
  const interaction = { getInteractable: (id) => id === record.id ? record : null, getState: () => state,
    dispatchIntent(i) { state = { ...state, phase: i.type === 'drag' ? 'dragging' : i.type === 'cancel' ? 'idle' : 'selected' }; controls.enabled = i.type !== 'drag'; } };
  const drag = createSnapDragController({ camera, domElement: canvas, controls, interaction, isEligible: () => true,
    snap: f.snap, policyFor: () => ({ id: 'bench', frame: f.content.root, min: [-3.4, -2.3], max: [3.4, 2.3], surfaceY: 0 }) });
  const project = (p) => { const q = p.clone().project(camera); return { clientX: (q.x + 1) * 300, clientY: (1 - q.y) * 300, pointerId: 1, button: 0, buttons: 1 }; };
  const start = object.getWorldPosition(new THREE.Vector3()), end = f.getObject('glass-slide').getWorldPosition(new THREE.Vector3());
  const before = snapshotTransform(object); drag.arm(project(start), { objectId: record.id, point: start });
  const e = project(end); drag.move(e); assert.equal(f.feedback.at(-1).targetId, 'glass-slide'); drag.finish(e); drag.finish(e);
  assert.equal(f.intents.length, 1); assert.equal(controls.enabled, true); assert.ok(f.snap.getState().intent);
  const staleHit = { objectId: record.id, point: object.getWorldPosition(new THREE.Vector3()) };
  assert.equal(drag.arm(e, staleHit), false); assert.equal(f.snap.getState().intent, null);
  assert.equal(controls.enabled, true); assert.equal(drag.getState().phase, 'idle');
  drag.rollback(); assert.deepEqual(snapshotTransform(object), before); drag.finish(e); assert.equal(f.intents.length, 1);
  assert.ok(matrixNear(before.worldMatrix, snapshotTransform(object).worldMatrix));
});
