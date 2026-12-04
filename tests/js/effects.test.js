import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { THREE } from '../../public/vendor/three.js';
import { createOnionWorkbench } from '../../public/js/simulation3d/experiments/onion-workbench.js';
import { createEffectController } from '../../public/js/simulation3d/core/effect-controller.js';
import { createOnionEffectsView, ONION_EFFECT_MAPPING } from '../../public/js/simulation3d/experiments/onion-effects.js';
import { snapshotTransform } from '../../public/js/simulation3d/core/drag-motion.js';

// Recorded expected results only. No reducer/transport/network execution here.
const recorded = JSON.parse(readFileSync(new URL('../fixtures/simulation/onion-epidermis.json', import.meta.url)))[0].actions;
const events = recorded.filter((entry) => entry.expected?.state).map((entry, i) => ({ ...entry.expected, action: entry.action, last_seq: i + 1 }));
const initial = { state: events[0].state, last_seq: 0 };
const stepEvent = (step) => events.find((e) => e.accepted && e.state.data.step === step);
function fixture(options = {}) {
  const scene = new THREE.Scene(), content = createOnionWorkbench(); scene.add(content.root);
  const original = [...content.registry].map(([id, { object }]) => [id, snapshotTransform(object), object.visible]);
  const view = createOnionEffectsView({ scene, content }), feedback = [];
  let reduce = false;
  const controller = createEffectController({ view, reducedMotion: () => reduce, onFeedback: (f) => feedback.push(f), ...options });
  const get = (id) => content.registry.get(id)?.object;
  const play = (event, generation = controller.getState().generation) => controller.play(event, { generation });
  const position = (id) => get(id).getWorldPosition(new THREE.Vector3());
  controller.syncFromState(initial); controller.update(0);
  return { scene, content, view, controller, get, original, feedback, play, position, setReduced: (v) => { reduce = v; },
    water: scene.getObjectByName('illustrative-water'), drop: scene.getObjectByName('illustrative-drop'), outline: scene.getObjectByName('result-feedback') };
}
const near = (a, b) => assert.ok(a.distanceTo(b) < 1e-7, `${a.toArray()} != ${b.toArray()}`);
function attached(f, id, anchorId = 'sample', offset = [0, 0, 0], target = 'glass-slide') {
  near(f.position(id), f.get(target).getObjectByName(`anchor:${anchorId}`).localToWorld(new THREE.Vector3(...offset)));
}

test('effects audit: mapping uses all five verified pairs; all23 recorded success/error/objective/focus/observe results sync without mutating fixtures', () => {
  const f = fixture(), input = JSON.stringify(events);
  assert.deepEqual(ONION_EFFECT_MAPPING.map((r) => r.tool), ['forceps', 'onion_sample', 'dropper', 'coverslip', 'prepared_slide']);
  for (const e of events) {
    assert.equal(f.play(e), true); f.controller.cancel();
    assert.equal(f.controller.getState().lastSeq, e.last_seq);
    assert.equal(f.feedback.at(-1).kind, e.accepted ? 'success' : 'error');
    assert.equal(f.get('onion-sample').visible, e.state.data.step >= 1);
    assert.equal(f.water.visible, e.state.data.step >= 3);
  }
  assert.match(f.feedback.at(-1).caption, /40×.*400×.*Đã lấy nét/);
  assert.equal(JSON.stringify(events), input); f.controller.dispose();
});

test('effects state sync: mount/resume directly at every intermediate step and complete state with no replay; transformed workbench maintains anchors', () => {
  for (const step of [0, 1, 2, 3, 4, 5]) {
    const f = fixture(); f.content.root.position.set(1, 2, -3); f.content.root.rotation.set(.1, .4, 0); f.content.root.scale.set(1.2, 1.1, .9);
    f.controller.syncFromState(step ? stepEvent(step) : initial);
    assert.equal(f.controller.getState().active, false); assert.equal(f.drop.visible || f.outline.visible, false);
    if (step >= 2) attached(f, 'onion-sample'); if (step >= 4) attached(f, 'cover-slip', 'sample', [0, .08, 0]);
    if (step >= 5) attached(f, 'glass-slide', 'stage', [0, 0, 0], 'microscope');
    f.controller.dispose();
  }
});

test('effects mount/reset reconstructs Day1 layout from snapshot even if borrowed models arrive in an old partial pose; dispose returns the original lease', () => {
  const scene = new THREE.Scene(), content = createOnionWorkbench(); scene.add(content.root);
  const slide = content.registry.get('glass-slide').object, cover = content.registry.get('cover-slip').object;
  slide.position.set(2, .7, -.1); cover.position.set(-2, 1, -1); cover.visible = false;
  const originalSlide = snapshotTransform(slide), originalCover = snapshotTransform(cover);
  const controller = createEffectController({ view: createOnionEffectsView({ scene, content }) });
  controller.syncFromState(stepEvent(5)); controller.syncFromState(initial, { reset: true });
  assert.deepEqual(slide.position.toArray(), [.1, 0, .65]); assert.deepEqual(cover.position.toArray(), [1.7, 0, .65]); assert.equal(cover.visible, true);
  controller.dispose(); assert.deepEqual(snapshotTransform(slide), originalSlide); assert.deepEqual(snapshotTransform(cover), originalCover); assert.equal(cover.visible, false);
});

test('effects peel: sample starts hidden, accepted fixture reveals it at onion then moves to tray; cancel settles supplied state', () => {
  const f = fixture(); assert.equal(f.get('onion-sample').visible, false);
  f.play(stepEvent(1)); const start = f.position('onion-sample');
  near(start, f.get('onion-bulb').getObjectByName('anchor:sample').getWorldPosition(new THREE.Vector3()));
  f.controller.update(300); assert.ok(f.position('onion-sample').distanceTo(start) > .1);
  f.controller.cancel(); near(f.position('onion-sample'), new THREE.Vector3(1.65, 0, -.9));
  assert.equal(f.outline.visible || f.drop.visible, false); f.controller.dispose();
});

test('effects sample/cover: short transforms interpolate actual models then land on real anchors', () => {
  for (const step of [2, 4]) {
    const f = fixture(); f.controller.syncFromState(stepEvent(step - 1)); f.play(stepEvent(step));
    const id = step === 2 ? 'onion-sample' : 'cover-slip', start = f.position(id);
    f.controller.update(300); assert.ok(f.position(id).distanceTo(start) > .1);
    f.controller.update(600); assert.equal(f.controller.getState().active, false);
    attached(f, id, 'sample', step === 2 ? [0, 0, 0] : [0, .08, 0]); f.controller.dispose();
  }
});

test('effects water: snapshot immediately shows illustrative water; transient droplet falls only for confirmed step and clears at end', () => {
  const f = fixture(); f.controller.syncFromState(stepEvent(2)); f.play(stepEvent(3));
  assert.equal(f.water.visible, true); assert.equal(f.drop.visible, true); const start = f.drop.position.y;
  f.controller.update(300); assert.ok(f.drop.position.y < start); f.controller.update(600);
  assert.equal(f.water.visible, true); assert.equal(f.drop.visible, false);
  f.controller.syncFromState(initial, { reset: true }); assert.equal(f.water.visible || f.drop.visible, false); f.controller.dispose();
});

test('effects slide assembly: sample, water and cover follow the moving slide and mounted snapshot', () => {
  const f = fixture(); f.controller.syncFromState(stepEvent(4)); f.play(stepEvent(5));
  for (const time of [100, 300, 600]) {
    f.controller.update(time); attached(f, 'onion-sample'); attached(f, 'cover-slip', 'sample', [0, .08, 0]);
    near(f.water.position, f.get('glass-slide').getObjectByName('anchor:sample').localToWorld(new THREE.Vector3(0, .01, 0)));
  }
  attached(f, 'glass-slide', 'stage', [0, 0, 0], 'microscope'); f.controller.dispose();
});

test('effects business feedback: supplied rejection is red and never moves prepared state; snap intent is not a confirmed effect result', () => {
  const f = fixture(), event = events[0]; f.play(event);
  assert.equal(f.outline.material.color.getHex(), 0xc3423f); assert.equal(f.water.visible, false);
  assert.equal(f.feedback.at(-1).message, 'Dụng cụ hoặc vị trí chưa đúng bước.');
  assert.throws(() => f.play({ type: 'snap', sourceId: 'dropper' }), /INVALID_EFFECT_EVENT/);
  assert.equal(f.controller.getState().lastSeq, 1); f.controller.dispose();
});

test('effects queue: latest wins immediately, repeated/stale events do not replay or interrupt; snapshot gaps use feedback without replaying history', () => {
  const f = fixture(); f.play(stepEvent(1)); f.controller.update(150);
  f.play(stepEvent(2)); assert.equal(f.controller.getState().lastSeq, 6);
  const position = f.position('onion-sample'), notifications = f.feedback.length;
  assert.equal(f.play(structuredClone(stepEvent(2))), false); assert.equal(f.play(stepEvent(1)), false);
  near(f.position('onion-sample'), position); assert.equal(f.feedback.length, notifications);
  f.play(stepEvent(5)); attached(f, 'glass-slide', 'stage', [0, 0, 0], 'microscope');
  f.controller.update(10000); assert.equal(f.controller.getState().active, false); f.controller.dispose();
});

test('effects sync/reset: same snapshot cancels tween; reset restores initial visual and generation rejects previous-attempt callbacks', () => {
  const f = fixture(), generation = f.controller.getState().generation;
  f.play(stepEvent(2)); f.controller.syncFromState(stepEvent(2)); assert.equal(f.controller.getState().active, false); attached(f, 'onion-sample');
  f.controller.syncFromState(initial, { reset: true }); assert.equal(f.get('onion-sample').visible, false);
  assert.equal(f.play(stepEvent(5), generation), false);
  assert.equal(f.controller.syncFromState(stepEvent(5), { generation }), false);
  assert.equal(f.controller.getState().lastSeq, 0); assert.equal(f.play(stepEvent(1)), true); f.controller.dispose();
});

test('effects reduced-motion: no tween on play and changed preference settles current animation; invalid/backwards time cannot move models', () => {
  const f = fixture(); f.setReduced(true); f.play(stepEvent(2)); attached(f, 'onion-sample');
  assert.equal(f.controller.getState().active, false); assert.equal(f.outline.visible, false);
  f.setReduced(false); f.play(stepEvent(3)); f.controller.update(100); const y = f.drop.position.y;
  assert.equal(f.controller.update(50), false); assert.equal(f.controller.update(NaN), false); assert.equal(f.drop.position.y, y);
  f.setReduced(true); f.controller.update(150); assert.equal(f.controller.getState().active, false); assert.equal(f.drop.visible, false); f.controller.dispose();
});

test('effects invalid snapshots are rejected before interrupting visual; inconsistent same sequence fails closed; unsupported score is ignored', () => {
  const f = fixture(); f.play(stepEvent(2)); const before = f.position('onion-sample');
  for (const state of [{ ...initial.state, experiment_id: 'other' }, { ...initial.state, data: { step: 8, objective: null, focused: false } },
    { ...initial.state, data: { step: 0, objective: 40, focused: true } }]) assert.throws(() => f.controller.syncFromState({ last_seq: 10, state }), /INVALID_ONION_EFFECT_SNAPSHOT/);
  assert.throws(() => f.controller.syncFromState({ ...initial, last_seq: 6 }), /INCONSISTENT_EFFECT_SNAPSHOT/);
  near(f.position('onion-sample'), before); assert.equal(f.controller.getState().active, true);
  f.controller.syncFromState({ ...stepEvent(3), score: { untrusted: 'ignored' } }); assert.equal('score' in f.controller.getState(), false); f.controller.dispose();
});

test('effects lifecycle: dispose mid-animation restores borrowed transforms/visibility and disposes only3owned resources once; late calls inert', () => {
  const f = fixture(); let geometry = 0, material = 0, borrowed = 0;
  f.scene.getObjectByName('onion-effects').traverse((o) => { o.geometry?.addEventListener('dispose', () => geometry++); o.material?.addEventListener('dispose', () => material++); });
  f.content.root.traverse((o) => { o.geometry?.addEventListener('dispose', () => borrowed++); o.material?.addEventListener('dispose', () => borrowed++); });
  f.play(stepEvent(2)); f.controller.update(200); f.controller.dispose(); f.controller.dispose();
  assert.equal(geometry, 3); assert.equal(material, 3); assert.equal(borrowed, 0);
  for (const [id, transform, visible] of f.original) { assert.deepEqual(snapshotTransform(f.get(id)), transform); assert.equal(f.get(id).visible, visible); }
  assert.equal(f.controller.update(500), false); assert.equal(f.play(stepEvent(3)), false); assert.equal(f.controller.syncFromState(initial), false);
  assert.equal(f.scene.getObjectByName('onion-effects'), undefined);
});

test('effects ownership: detached content, changed parent/registry or newer external transform stops animation without overwriting external state', () => {
  for (const change of [(f) => f.content.root.removeFromParent(), (f) => { f.get('onion-sample').position.set(5, 6, 7); },
    (f) => { f.scene.add(f.get('onion-sample')); }, (f) => { f.content.registry.set('onion-sample', { object: f.get('onion-sample').clone() }); }]) {
    const f = fixture(); f.play(stepEvent(2)); change(f);
    const object = f.original.find(([id]) => id === 'onion-sample'); assert.ok(object);
    const source = f.content.root.getObjectByName('onion-sample'); const position = source?.position.clone();
    f.controller.update(200); assert.equal(f.controller.getState().disposed, true);
    if (source && (!source.parent || position?.x === 5)) near(source.position, position);
  }
});

test('effects observers cannot reenter; throwing UI observers do not prevent cancel or cleanup; repeated fresh mounts have bounded resources', () => {
  let controller, results = [];
  const f = fixture({ onFeedback() { if (controller) results.push(controller.cancel(), controller.dispose()); throw Error('UI'); } }); controller = f.controller;
  f.play(stepEvent(1)); assert.ok(results.every((x) => x === false)); controller.dispose();
  for (let i = 0; i < 20; i++) { const g = fixture(); g.play(stepEvent(3)); g.controller.dispose(); assert.equal(g.scene.children.filter((o) => o.name === 'onion-effects').length, 0); }
});
