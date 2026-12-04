import assert from 'node:assert/strict';
import test from 'node:test';
import { THREE } from '../../public/vendor/three.js';
import { ASSET_MANIFEST, ASSET_IDS } from '../../public/js/simulation3d/assets/asset-manifest.js';
import * as tools from '../../public/js/simulation3d/assets/lab-tools.js';
import { createSceneEngine } from '../../public/js/simulation3d/core/scene-engine.js';

export function resources(root) {
  const all = new Set();
  root.traverse((o) => {
    if (o.geometry) all.add(o.geometry);
    for (const m of [o.material].flat().filter(Boolean)) {
      all.add(m);
      Object.values(m).filter((v) => v?.isTexture).forEach((t) => all.add(t));
    }
  });
  return all;
}
function owner() {
  const target = { addEventListener() {}, removeEventListener() {} };
  const window = { ...target, devicePixelRatio: 1 };
  const document = { ...target, defaultView: window, createElement: () => ({ ...target, style: {}, setAttribute() {}, remove() {} }) };
  const container = { ownerDocument: document, clientWidth: 600, clientHeight: 400, appendChild() {} };
  return createSceneEngine(container, {}, {
    requestFrame: () => 1, cancelFrame() {}, ResizeObserver: class { observe() {} disconnect() {} },
    createRenderer: () => ({ setSize() {}, setPixelRatio() {}, dispose() {}, forceContextLoss() {} }),
    createControls: () => ({ target: new THREE.Vector3(), update() {}, saveState() {}, dispose() {} }),
  });
}

test('manifest matches seven named factories; stable unique IDs and complete 2D inventory', () => {
  assert.deepEqual(ASSET_IDS, ['microscope', 'glass-slide', 'cover-slip', 'tweezers', 'dropper', 'onion-sample', 'onion-bulb']);
  assert.deepEqual(Object.keys(tools.ASSET_FACTORIES), ASSET_IDS);
  const toolIds = new Set(), targetIds = new Set();
  for (const id of ASSET_IDS) {
    const entry = ASSET_MANIFEST[id];
    assert.equal(entry.id, id);
    assert.equal(tools[entry.factory], tools.ASSET_FACTORIES[id]);
    assert.equal(entry.provenance, 'procedural/self-authored');
    entry.source2d.toolIds.forEach((v) => toolIds.add(v));
    entry.source2d.targetIds.forEach((v) => targetIds.add(v));
    assert.ok(Object.isFrozen(entry.source2d.toolIds));
  }
  assert.deepEqual([...toolIds].sort(), ['forceps', 'onion_sample', 'dropper', 'coverslip', 'prepared_slide'].sort());
  assert.deepEqual([...targetIds].sort(), ['onion', 'slide', 'microscope'].sort());
  assert.equal(typeof globalThis.document, 'undefined');
});

test('every factory creates finite deterministic geometry, bottom pivot and useful anchors', () => {
  for (const id of ASSET_IDS) {
    const a = tools.ASSET_FACTORIES[id](), b = tools.ASSET_FACTORIES[id]();
    assert.ok(a instanceof THREE.Group);
    assert.equal(a.parent, null);
    assert.equal(a.name, id); assert.equal(a.userData.assetId, id);
    assert.notEqual(a.uuid, b.uuid);
    const bounds = new THREE.Box3().setFromObject(a);
    assert.ok(Math.abs(bounds.min.y) < 1e-6, `${id} rests on y=0`);
    assert.ok(bounds.getSize(new THREE.Vector3()).toArray().every((n) => n > 0 && Number.isFinite(n)));
    a.traverse((o) => {
      assert.ok([...o.position, ...o.scale, ...o.quaternion].every(Number.isFinite));
      if (o.geometry) assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite));
    });
    for (const [name, position] of Object.entries(a.userData.anchors)) {
      assert.deepEqual(a.getObjectByName(`anchor:${name}`).position.toArray(), position);
      assert.ok(position.every(Number.isFinite));
    }
    const signature = (root) => {
      const value = []; root.traverse((o) => { if (o.geometry) value.push([o.name, o.position.toArray(), [...o.geometry.attributes.position.array]]); }); return value;
    };
    assert.deepEqual(signature(a), signature(b));
  }
});

test('instances share no geometry/material/metadata and do not mutate the manifest', () => {
  const previous = new Set();
  for (const id of ASSET_IDS) {
    for (let i = 0; i < 2; i++) {
      const root = tools.ASSET_FACTORIES[id]();
      for (const r of resources(root)) { assert.ok(!previous.has(r)); previous.add(r); }
      root.userData.source2d.toolIds.push('local-only');
      root.userData.anchors.surface[0] = 100;
      const fresh = tools.ASSET_FACTORIES[id]();
      assert.ok(!fresh.userData.source2d.toolIds.includes('local-only'));
      assert.equal(fresh.userData.anchors.surface[0], 0);
      assert.ok(!ASSET_MANIFEST[id].source2d.toolIds.includes('local-only'));
    }
  }
});

test('recognizable optical parts, transparent distinguishable glass, two tweezers branches and layered onion', () => {
  const scope = tools.createMicroscope();
  for (const name of ['base', 'arm', 'specimen-stage', 'eyepiece-tube', 'objective', 'coarse-focus', 'fine-focus']) assert.ok(scope.getObjectByName(name));
  const support = new THREE.Box3().setFromObject(scope.getObjectByName('stage-support'));
  const stage = new THREE.Box3().setFromObject(scope.getObjectByName('specimen-stage'));
  assert.ok(Math.abs(support.max.y - stage.min.y) < 1e-6, 'stage touches its support');
  const slide = tools.createGlassSlide(), cover = tools.createCoverSlip();
  for (const root of [slide, cover]) {
    const m = root.getObjectByName('glass').material;
    assert.equal(m.transparent, true); assert.ok(m.opacity >= 0.25 && m.opacity <= 0.65);
    assert.equal(m.depthWrite, false); assert.ok(root.getObjectByName('glass-edge'));
  }
  assert.ok(new THREE.Box3().setFromObject(slide).getSize(new THREE.Vector3()).x > 2 * new THREE.Box3().setFromObject(cover).getSize(new THREE.Vector3()).x);
  let branches = 0, layers = 0;
  tools.createTweezers().traverse((o) => { if (o.name === 'branch') branches++; });
  tools.createOnionBulb().traverse((o) => { if (o.name === 'onion-layer') layers++; });
  assert.equal(branches, 2); assert.ok(layers >= 4);
  for (const name of ['glass-barrel', 'nozzle', 'rubber-bulb', 'water']) assert.ok(tools.createDropper().getObjectByName(name));
});

test('P03 owned disposal releases each asset resource once and leaves another instance intact', () => {
  for (const id of ASSET_IDS) {
    const a = tools.ASSET_FACTORIES[id](), b = tools.ASSET_FACTORIES[id]();
    const countsA = new Map(), countsB = new Map();
    for (const [root, counts] of [[a, countsA], [b, countsB]]) {
      for (const r of resources(root)) { counts.set(r, 0); r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1)); }
    }
    const first = owner(), second = owner(); first.mountContent(a); second.mountContent(b);
    first.dispose(); first.dispose();
    assert.ok([...countsA.values()].every((n) => n === 1));
    assert.ok([...countsB.values()].every((n) => n === 0));
    assert.equal(b.parent, second.scene); assert.equal(a.parent, null);
    second.dispose(); assert.ok([...countsB.values()].every((n) => n === 1));
  }
});
