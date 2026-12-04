import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { THREE } from '../../public/vendor/three.js';
import { createLabController } from '../../public/js/lab.js';
import { createLocalTransport } from '../../public/js/simulation/local-transport.js';
import { createPracticeSession } from '../../public/js/simulation3d/experiments/practice-session.js';
import { getLabPractice } from '../../public/js/views/lab-practice-catalog.js';
import { createSnapResolver } from '../../public/js/simulation3d/core/snap-resolver.js';
import { snapshotTransform } from '../../public/js/simulation3d/core/drag-motion.js';

const modules = { 'protist-observation': 'protist', 'cell-comparison': 'cell-comparison', 'photosynthesis-light': 'photosynthesis', 'seed-germination': 'germination', 'stem-water-transport': 'water-transport', 'starch-digestion': 'digestion', 'lung-ventilation': 'ventilation', 'dna-complement': 'dna', 'mitosis-model': 'mitosis' };
function target() {
  const listeners = [];
  return { addEventListener(type, fn, option) { listeners.push({ type, fn, option }); },
    removeEventListener(type, fn, option) { const i = listeners.findIndex((r) => r.type === type && r.fn === fn && r.option === option); if (i >= 0) listeners.splice(i, 1); }, count: () => listeners.length };
}
function release(root) {
  const geometries = new Set(), materials = new Set(); root.traverse((o) => { if (o.geometry) geometries.add(o.geometry); [o.material].flat().filter(Boolean).forEach((m) => materials.add(m)); });
  geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose());
}
function verifyProjection(id, content, data) {
  const object = (name) => content.registry.get(name).object;
  if (id === 'photosynthesis-light') assert.equal(content.root.getObjectByName('practice-bubbles').children.filter((b) => b.visible).length, Math.floor((data.trials.at(-1)?.rate_index ?? 0) / 10));
  if (id === 'seed-germination') for (const tray of ['control', 'test']) assert.equal(object(`${tray}-tray`).getObjectByName('practice-growth').children.filter((s) => s.visible).length, data.history.at(-1)?.[`${tray}_count`] ?? 0);
  if (id === 'stem-water-transport') for (const name of ['control', 'test']) assert.equal(object(`${name}-section`).visible, data.observed.includes(name));
  if (id === 'starch-digestion') for (const name of ['control', 'test']) {
    const tube = data.tubes[name], sample = object(`${name}-tube`).getObjectByName('sample');
    assert.equal(sample.visible, tube.starch); assert.equal(sample.material.color.getHex(), tube.color === 'amber' ? 0xd2a34f : tube.color === 'blue_black' ? 0x373c68 : 0xe1dcc4);
  }
  if (id === 'lung-ventilation') { assert.equal(object('bottle-lung-model').getObjectByName('stopper').visible, data.sealed); assert.equal(object('balloons').getObjectByName('lung-balloon').scale.y, .64 * (data.air === 'in' ? 1 : .65)); }
  if (id === 'dna-complement') {
    const complement = ['T', 'A', 'C', 'G', 'G', 'T'];
    complement.forEach((base, i) => assert.equal(object('dna-six-pairs').getObjectByName(`base:${base}:${i}`).visible, Boolean(data.pairs[i])));
    let bonds = 0; object('dna-six-pairs').traverse((o) => { if (o.name === 'hydrogen-bond' && o.visible) bonds++; });
    assert.equal(bonds, data.pairs.reduce((sum, b, i) => sum + (b ? ['G', 'C'].includes(data.template[i]) ? 3 : 2 : 0), 0));
  }
  if (id === 'mitosis-model') {
    assert.equal(object('left-daughter').visible, data.daughter_cells === 2); assert.equal(object('right-daughter').visible, data.daughter_cells === 2);
    for (let n = 1; n <= 4; n++) assert.equal(object(`chromosome_${n}`).getObjectByName('double').visible, data.duplicated && !data.separated);
  }
}
for (const [id, module] of Object.entries(modules)) test(`${id}: actual session fixture parity, wrong/order, reset, remount, shape and lifecycle`, async () => {
  const { createDefinition } = await import(`../../public/js/simulation3d/experiments/${module}-practice.js`), definition = createDefinition();
  assert.equal(typeof getLabPractice({ id, version: 1 }).load, 'function');
  const content = definition.createScene(), scene = new THREE.Scene(); scene.add(content.root);
  const win = target(), canvas = { ...target(), style: {}, inert: false, ownerDocument: { defaultView: win }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 600 }) };
  const controls = { ...target(), enabled: true }, camera = new THREE.PerspectiveCamera(45, 1, .1, 100);
  const controller = createLabController({ setAttribute() {} }, { id, version: 1 }, { mount: () => ({ render() {}, destroy() {} }) }); await controller.ready;
  const make = () => createPracticeSession({ definition, content, scene, camera, domElement: canvas, controls, controller, reducedMotion: () => true });
  let session = make(); assert.equal(session.getState().faulted, false); assert.equal(session.getState().canInteract, true);
  const initialLayout = session.getLayout();
  for (const r of definition.rules) {
    assert.ok(content.registry.get(r.sourceId).object.getObjectByName(`anchor:${r.sourceAnchorId}`));
    assert.ok(content.registry.get(r.targetId).object.getObjectByName(`anchor:${r.anchorId}`));
    assert.equal(definition.mapIntent({ version: 1, type: 'snap', ownerId: 'other', ...r }), null);
    const source = content.registry.get(r.sourceId).object, destination = content.registry.get(r.targetId).object;
    const resolver = createSnapResolver({ scope: content.root, ownerId: id, getObject: (name) => content.registry.get(name)?.object, rules: definition.rules });
    const from = source.getObjectByName(`anchor:${r.sourceAnchorId}`).getWorldPosition(new THREE.Vector3());
    const to = destination.getObjectByName(`anchor:${r.anchorId}`).localToWorld(new THREE.Vector3(...r.approachOffset ?? [0, 0, 0]));
    const before = snapshotTransform(source), position = source.position.clone().add(to.sub(from));
    const matrix = new THREE.Matrix4().compose(position, source.quaternion, source.scale), world = source.parent.matrixWorld.clone().multiply(matrix);
    const candidate = { version: 1, ownerId: id, objectId: r.sourceId, insideCanvas: true, clamped: false, before,
      proposed: { position: position.toArray(), quaternion: before.quaternion, scale: before.scale, worldMatrix: world.elements } };
    const resolved = resolver.resolve(candidate); assert.equal(resolved?.ruleId, r.id, 'Every actual source/anchor has a reachable exact snap');
    const intent = { version: 1, type: 'snap', token: 1, ownerId: id, ruleId: r.id, sourceId: r.sourceId, targetId: r.targetId, sourceAnchorId: r.sourceAnchorId, anchorId: r.anchorId, transform: resolved.transform };
    assert.ok(definition.mapIntent(intent, controller.getState().snapshot));
    assert.equal(definition.mapIntent({ ...intent, sourceId: 'forged' }, controller.getState().snapshot), null);
    assert.equal(definition.mapIntent({ ...intent, score: 100 }, controller.getState().snapshot), null);
  }
  const rows = JSON.parse(readFileSync(new URL(`../fixtures/simulation/${id}.json`, import.meta.url)));
  let totalActions = 0;
  for (const fixture of rows) {
    await controller.reset(); const reference = createLocalTransport(id); let count = 0;
    for (const row of fixture.actions) {
      if (row.error || row.expected_error) { assert.equal(definition.mapIntent({ version: 1, type: 'control', action: row.action }), null); continue; }
      const mapped = definition.mapIntent({ version: 1, type: 'control', action: row.action });
      if (!mapped) { assert.ok(!row.expected?.state, 'A valid domain action must map'); continue; }
      if (controller.getState().snapshot.state.status === 'completed') break;
      const expected = await reference.dispatch(row.action); await session.submit(row.action); count++;
      assert.deepEqual(controller.getState().snapshot, expected);
      assert.equal(session.getState().faulted, false);
      verifyProjection(id, content, expected.state.data);
      const snapshot = controller.getState().snapshot;
      session.dispose(); session = make(); assert.deepEqual(controller.getState().snapshot, snapshot);
      const layout = session.getLayout();
      for (const [objectId, pose] of Object.entries(layout)) {
        assert.ok([...pose.position, ...pose.scale, ...pose.quaternion].every(Number.isFinite));
        assert.deepEqual(content.registry.get(objectId).object.position.toArray(), pose.position);
      }
    }
    totalActions += count; reference.dispose();
  }
  assert.ok(totalActions > 0);
  const before = controller.getState().snapshot;
  for (const intent of [null, {}, { version: 1, type: 'control', action: { type: 'finish', params: {}, score: 100 } },
    { version: 1, type: 'control', action: { type: 'finish', params: {} }, score: 100 }]) assert.equal(definition.mapIntent(intent), null);
  assert.deepEqual(controller.getState().snapshot, before);
  await controller.reset(); assert.equal(controller.getState().snapshot.last_seq, 0); assert.equal(session.getState().canInteract, true);
  assert.deepEqual(session.getLayout(), initialLayout, 'Reset restores the original geometry even after same-content remounts');
  verifyProjection(id, content, controller.getState().snapshot.state.data);
  for (const [objectId, pose] of Object.entries(initialLayout)) {
    assert.deepEqual(content.registry.get(objectId).object.position.toArray(), pose.position, 'Actual geometry follows a lower-sequence reset snapshot');
    assert.equal(content.registry.get(objectId).object.visible, pose.visible);
  }
  controller.destroy(); assert.equal(session.getState().disposed, true); assert.equal(canvas.count() + win.count() + controls.count(), 0);
  assert.equal(canvas.inert, false); release(content.root);
});
