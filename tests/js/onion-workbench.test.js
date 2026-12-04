import assert from 'node:assert/strict';
import test from 'node:test';
import { THREE } from '../../public/vendor/three.js';
import { ASSET_IDS } from '../../public/js/simulation3d/assets/asset-manifest.js';
import { createOnionWorkbench, WORKBENCH_LAYOUT } from '../../public/js/simulation3d/experiments/onion-workbench.js';

test('workbench registry has each inventory root once with Vietnamese labels and per-instance metadata', () => {
  const { root, registry } = createOnionWorkbench(), second = createOnionWorkbench();
  assert.ok(root instanceof THREE.Group); assert.equal(root.parent, null);
  assert.deepEqual([...registry.keys()], ASSET_IDS);
  assert.equal(root.getObjectByName('environment').userData.pickable, false);
  for (const [id, entry] of registry) {
    assert.equal(entry.id, id); assert.equal(entry.object.parent, root);
    assert.equal(entry.metadata, entry.object.userData); assert.ok(entry.label.length > 3);
    assert.equal(entry.object.userData.assetId, id);
    assert.notEqual(entry.object, second.registry.get(id).object);
  }
  assert.equal(root.children.length, registry.size + 1);
});

test('finite transforms, every model rests on and inside table, no tool AABB overlaps; clear future work area', () => {
  const { root, registry } = createOnionWorkbench(), bounds = [];
  root.traverse((o) => {
    assert.ok([...o.position, ...o.quaternion, ...o.scale, ...o.matrixWorld.elements].every(Number.isFinite));
  });
  for (const [id, { object }] of registry) {
    const box = new THREE.Box3().setFromObject(object);
    assert.ok(Math.abs(box.min.y - WORKBENCH_LAYOUT.surfaceY) < 1e-6, id);
    assert.ok(box.min.x > -WORKBENCH_LAYOUT.width / 2 && box.max.x < WORKBENCH_LAYOUT.width / 2, id);
    assert.ok(box.min.z > -WORKBENCH_LAYOUT.depth / 2 && box.max.z < WORKBENCH_LAYOUT.depth / 2, id);
    assert.deepEqual(object.position.toArray(), WORKBENCH_LAYOUT.placements[id]);
    for (const [previousId, previousBox] of bounds) assert.equal(box.intersectsBox(previousBox), false, `${id} overlaps ${previousId}`);
    bounds.push([id, box]);
  }
  const table = new THREE.Box3().setFromObject(root.getObjectByName('table-top'));
  assert.ok(Math.abs(table.max.y) < 1e-6);
  const workspace = new THREE.Box3(new THREE.Vector3(2.25, 0, -1.7), new THREE.Vector3(3, 0.5, 1.7));
  for (const [id, box] of bounds) assert.equal(box.intersectsBox(workspace), false, `${id} blocks workspace`);
});

test('unchanged P03 reset camera contains entire bench and assets in desktop and square mobile viewport', () => {
  const { root } = createOnionWorkbench(), bounds = new THREE.Box3().setFromObject(root);
  for (const aspect of [1, 1.8]) {
    const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 100);
    camera.position.set(7, 6, 9); camera.lookAt(0, 0.5, 0); camera.updateMatrixWorld();
    for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
      const point = new THREE.Vector3(x, y, z).project(camera);
      assert.ok(Math.abs(point.x) < 0.95 && Math.abs(point.y) < 0.95 && Math.abs(point.z) < 1, `cropped at aspect ${aspect}`);
    }
  }
});

test('whole benches share no GPU resources; structural low-poly budget stays bounded', () => {
  const first = createOnionWorkbench(), second = createOnionWorkbench();
  function inspect(root) {
    const resources = new Set(); let triangles = 0, meshes = 0;
    root.traverse((o) => {
      if (o.geometry) { resources.add(o.geometry); meshes++; triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }
      if (o.material) resources.add(o.material);
    });
    return { resources, triangles, meshes };
  }
  const a = inspect(first.root), b = inspect(second.root);
  for (const resource of a.resources) assert.ok(!b.resources.has(resource));
  assert.ok(a.triangles < 15000, `triangles ${a.triangles}`);
  assert.ok(a.meshes < 130, `meshes ${a.meshes}`);
});
