import assert from 'node:assert/strict';
import test from 'node:test';
import { THREE, OrbitControls } from '../../public/vendor/three.js';
import { Chart } from '../../public/vendor/chart.js';

test('local vendor exports Three.js and controls sharing core, alongside Chart.js', () => {
  assert.equal(typeof THREE.Scene, 'function');
  assert.equal(typeof OrbitControls, 'function');
  // This fails if controls bundle a different copy of the Three.js base class.
  assert.ok(OrbitControls.prototype instanceof THREE.Controls);
  assert.equal(typeof Chart, 'function');
  assert.ok(Chart.registry.getController('scatter'));
});
