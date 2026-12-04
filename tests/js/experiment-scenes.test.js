import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../../public/vendor/three.js';
import { EXPERIMENT_3D_REGISTRY, loadExperiment3d } from '../../public/js/simulation3d/experiments/experiment-registry.js';

test('all ten scene modules recreate distinct owned roots and stable registries; default square camera fits complete content', async () => {
  for (const slug of Object.keys(EXPERIMENT_3D_REGISTRY)) {
    const create = await loadExperiment3d(slug), a = create(), b = create();
    assert.equal(a.root.userData.experimentId, slug);
    assert.equal(a.root.userData.previewOnly, true);
    assert.notEqual(a.root, b.root);
    assert.deepEqual([...a.registry.keys()], [...b.registry.keys()]);
    assert.ok(a.registry.size > 0);
    const owned = new Set(); a.root.traverse((o) => { if (o.geometry) owned.add(o.geometry); if (o.material) owned.add(o.material); });
    b.root.traverse((o) => { assert.ok(!owned.has(o.geometry)); assert.ok(!owned.has(o.material)); });
    for (const [id, entry] of a.registry) {
      assert.equal(entry.id, id); assert.ok(entry.object.parent); assert.ok(entry.metadata.assetId);
    }
    const camera = new THREE.PerspectiveCamera(45, 1, .1, 100), cfg = a.camera ?? { position: [7, 6, 9], target: [0, .5, 0] };
    camera.position.set(...cfg.position); camera.lookAt(...cfg.target); camera.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(a.root);
    for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
      const p = new THREE.Vector3(x, y, z).project(camera);
      assert.ok(Math.abs(p.x) < .95 && Math.abs(p.y) < .95 && Math.abs(p.z) < 1, `${slug} camera clips ${p.toArray()}`);
    }
  }
});
