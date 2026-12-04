import assert from 'node:assert/strict';
import test from 'node:test';
import { THREE } from '../../public/vendor/three.js';
import { createInteractionEngine } from '../../public/js/simulation3d/core/interaction-engine.js';
import { canvasToNdc, createObjectPicker } from '../../public/js/simulation3d/core/object-picker.js';

function fixture(options = {}) {
  const window = new EventTarget(), canvas = new EventTarget();
  canvas.ownerDocument = { defaultView: window };
  let rect = { left: 100, top: 200, width: 400, height: 200 };
  canvas.getBoundingClientRect = () => rect;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 2, .1, 20);
  camera.position.z = 8; camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  const interaction = createInteractionEngine({ scene, camera, domElement: canvas, controls: { enabled: true } });
  interaction.mount();
  const picker = createObjectPicker({ scene, camera, domElement: canvas, interaction, ...options });
  function model(id, z = 0, select = true) {
    const root = new THREE.Group(), nested = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    mesh.name = 'arbitrary-name-not-an-action'; nested.add(mesh); root.add(nested); root.position.z = z; scene.add(root);
    interaction.registerInteractable({ id, object: root, ownerId: 'sample', ownership: 'scene', capabilities: { select, drag: false } });
    return { root, mesh, nested };
  }
  return { scene, camera, canvas, interaction, picker, model, setRect(value) { rect = value; } };
}

test('picking: CSS canvas offset/resize maps NDC; zero size/outside/non-finite are safe', () => {
  const f = fixture();
  assert.deepEqual(canvasToNdc(f.canvas, 300, 300), { x: 0, y: 0 });
  assert.deepEqual(canvasToNdc(f.canvas, 100, 200), { x: -1, y: 1 });
  for (const pair of [[99, 300], [500, 300], [300, 199], [300, 400], [NaN, 300], [300, Infinity]]) assert.equal(canvasToNdc(f.canvas, ...pair), null);
  f.setRect({ left: 40, top: 80, width: 800, height: 500 });
  assert.deepEqual(canvasToNdc(f.canvas, 440, 330), { x: 0, y: 0 });
  for (const size of [0, -1, NaN]) {
    f.setRect({ left: 0, top: 0, width: size, height: 200 }); assert.equal(f.picker.pick(1, 1), null);
  }
  f.interaction.dispose();
});

test('picking: real ray child→registered ancestor, nearest distance, world point snapshots and changed camera', () => {
  const f = fixture(), back = f.model('back', -2), front = f.model('front');
  let hit = f.picker.pick(300, 300);
  assert.equal(hit.objectId, 'front'); assert.equal(hit.object, front.root);
  assert.ok(Math.abs(hit.point.z - .5) < 1e-6 && hit.distance > 0);
  assert.ok(Object.isFrozen(hit) && Object.isFrozen(hit.point));
  front.root.position.x = 3;
  assert.equal(f.picker.pick(300, 300).objectId, 'back');
  f.camera.position.set(0, 4, -8); f.camera.lookAt(back.root.position);
  assert.equal(f.picker.pick(300, 300).objectId, 'back'); f.interaction.dispose();
});

test('picking: invisible ancestor/material, opacity zero, camera layer and clip range do not occlude', () => {
  for (const change of [
    ({ root }) => { root.visible = false; }, ({ nested }) => { nested.visible = false; },
    ({ mesh }) => { mesh.material.visible = false; }, ({ mesh }) => { mesh.material.opacity = 0; },
    ({ mesh }) => { mesh.layers.set(1); }, ({ root }) => { root.position.z = 7.95; root.scale.setScalar(.01); },
  ]) {
    const f = fixture(); f.model('back', -2); const front = f.model('front'); change(front);
    assert.equal(f.picker.pick(300, 300)?.objectId, 'back'); f.interaction.dispose();
  }
  const f = fixture(); f.model('outside-far', -30); assert.equal(f.picker.pick(300, 300), null); f.interaction.dispose();
});

test('picking: visible decoration/disabled/nonselectable/translucent objects block rather than select through', () => {
  for (const variant of ['unregistered', 'disabled', 'nonselectable', 'translucent']) {
    const f = fixture({ isEnabled: (record) => variant !== 'disabled' || record.id !== 'front' });
    f.model('back', -2); const front = f.model('front', 0, variant !== 'nonselectable');
    if (['unregistered', 'translucent'].includes(variant)) f.interaction.unregisterInteractable('front');
    if (variant === 'translucent') { front.mesh.material.transparent = true; front.mesh.material.opacity = .15; }
    assert.equal(f.picker.pick(300, 300), null, variant); f.interaction.dispose();
  }
});

test('picking: scope excludes foreign registry entries; explicit helper ignore is pass-through', () => {
  const f = fixture(); f.model('back', -2); const front = f.model('front');
  const scoped = createObjectPicker({ scene: f.scene, camera: f.camera, domElement: f.canvas, interaction: f.interaction, scope: new THREE.Group() });
  assert.equal(scoped.pick(300, 300), null);
  const ignored = new Set([front.root]);
  const picker = createObjectPicker({ scene: f.scene, camera: f.camera, domElement: f.canvas, interaction: f.interaction, ignored });
  assert.equal(picker.pick(300, 300).objectId, 'back'); f.interaction.dispose();
});

test('picking: empty scene/background, unmounted/disposed and removed registry root return null', () => {
  const f = fixture(); assert.equal(f.picker.pick(300, 300), null);
  const a = f.model('one'); a.root.removeFromParent(); assert.equal(f.picker.pick(300, 300), null);
  f.interaction.unmount(); assert.equal(f.picker.pick(300, 300), null);
  f.interaction.dispose(); assert.equal(f.picker.pick(300, 300), null);
});
