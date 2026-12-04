import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { EXPERIMENT_3D_REGISTRY, supportsExperiment3d, loadExperiment3d } from '../../public/js/simulation3d/experiments/experiment-registry.js';
import { LAB_PREVIEW_CATALOG } from '../../public/js/views/lab-preview-catalog.js';

test('3D registry covers exactly the real seed catalog; unknown/prototype keys fail closed', async () => {
  const catalog = JSON.parse(await readFile('data/experiments.json', 'utf8')).experiments;
  assert.equal(catalog.length, 10);
  assert.deepEqual(Object.keys(LAB_PREVIEW_CATALOG).sort(), catalog.map((r) => r.id).sort());
  assert.deepEqual(Object.keys(EXPERIMENT_3D_REGISTRY).sort(), catalog.map((r) => r.id).sort());
  for (const r of catalog) {
    assert.ok(supportsExperiment3d(r.id));
    assert.ok(EXPERIMENT_3D_REGISTRY[r.id].inventory.length > 30);
  }
  for (const slug of [undefined, 'unknown', 'toString', '__proto__']) {
    assert.equal(supportsExperiment3d(slug), false);
    await assert.rejects(loadExperiment3d(slug), /UNSUPPORTED/);
  }
});
