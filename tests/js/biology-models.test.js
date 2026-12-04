import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../../public/vendor/three.js';
import { BIOLOGY_MANIFEST } from '../../public/js/simulation3d/assets/biology-manifest.js';
import { BIOLOGY_FACTORIES } from '../../public/js/simulation3d/assets/biology-models.js';

const named = (root, name) => { const found = []; root.traverse((o) => { if (o.name === name) found.push(o); }); return found; };
function resources(root) { const result = new Set(); root.traverse((o) => { if (o.geometry) result.add(o.geometry); for (const m of [o.material].flat().filter(Boolean)) result.add(m); }); return result; }
test('20 complete procedural factories have isolated finite geometry, bottom pivots, provenance and anchors', () => {
  assert.equal(Object.keys(BIOLOGY_FACTORIES).length, 20);
  assert.deepEqual(Object.keys(BIOLOGY_FACTORIES).sort(), Object.keys(BIOLOGY_MANIFEST).sort());
  for (const [id, factory] of Object.entries(BIOLOGY_FACTORIES)) {
    const a = factory(), b = factory(), owned = resources(a);
    assert.equal(a.userData.assetId, id);
    assert.ok(a.userData.license && a.userData.purpose && a.userData.sourceIds);
    assert.equal(a.userData.provenance, 'procedural/self-authored');
    assert.ok(a.getObjectByName('anchor:grip'));
    assert.ok(a.getObjectByName('anchor:observation'));
    const bounds = new THREE.Box3().setFromObject(a);
    assert.ok(Math.abs(bounds.min.y) < 1e-6, id);
    a.traverse((o) => { if (o.geometry?.attributes.position) assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite), id); });
    for (const r of resources(b)) assert.ok(!owned.has(r), id);
    assert.notEqual(a.userData.anchors, b.userData.anchors);
    owned.forEach((r) => r.dispose()); resources(b).forEach((r) => r.dispose());
  }
});
test('specimens contain distinguishing biology rather than primitive placeholders', () => {
  const leaf = BIOLOGY_FACTORIES['leaf-cell'](), animal = BIOLOGY_FACTORIES['animal-cell']();
  assert.equal(named(leaf, 'chloroplast').length, 6); assert.equal(named(leaf, 'cell-wall').length, 1);
  assert.equal(named(leaf, 'central-vacuole').length, 1);
  assert.equal(named(animal, 'chloroplast').length, 0); assert.equal(named(animal, 'cell-wall').length, 0);
  assert.equal(named(animal, 'mitochondrion').length, 6);
  const e = BIOLOGY_FACTORIES.euglena(), p = BIOLOGY_FACTORIES.paramecium();
  assert.equal(named(e, 'flagellum').length, 1); assert.equal(named(e, 'eyespot').length, 1);
  assert.ok(named(p, 'cilium').length >= 50); assert.equal(named(p, 'oral-groove').length, 1);
  assert.equal(named(BIOLOGY_FACTORIES['seed-tray'](), 'seed').length, 10);
  assert.equal(named(BIOLOGY_FACTORIES['ventilation-model'](), 'lung-balloon').length, 2);
});
test('mitosis and DNA retain 2n=4, six complementary antiparallel pairs and exact bond counts', () => {
  const mitosis = BIOLOGY_FACTORIES['mitosis-cell'](), daughter = BIOLOGY_FACTORIES['daughter-cell'](), dna = BIOLOGY_FACTORIES['dna-helix']();
  assert.equal(named(mitosis, 'sister-chromatid').length, 8);
  assert.equal(named(mitosis, 'centromere').length, 4);
  assert.equal(named(daughter, 'single-chromosome').length, 4);
  assert.equal(named(daughter, 'sister-chromatid').length, 0);
  assert.equal(named(dna, 'hydrogen-bond').length, 15);
  assert.equal(named(dna, 'strand-direction').length, 2);
  for (const [i, base] of [...'ATGCCA'].entries()) {
    assert.ok(dna.getObjectByName(`base:${base}:${i}`));
    assert.ok(dna.getObjectByName(`base:${'TACGGT'[i]}:${i}`));
  }
});
