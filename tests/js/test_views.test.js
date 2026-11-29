import test from 'node:test';
import assert from 'node:assert/strict';
import { trialDatasets } from '../../public/js/views/photosynthesis-view.js';
import { seedDiagram } from '../../public/js/views/germination-view.js';

test('scatter contains only recorded trials with distinct CO2 series and isolated points', () => {
  const trials = [{ light: 0, co2: 100, rate_index: 0 }, { light: 100, co2: 25, rate_index: 40 }, { light: 50, co2: 100, rate_index: 70 }];
  const before = structuredClone(trials);
  const datasets = trialDatasets(trials);
  assert.equal(datasets.length, 2);
  assert.equal(datasets.flatMap((series) => series.data).length, trials.length);
  assert.deepEqual(datasets[0].data, [{ x: 100, y: 40 }]);
  assert.deepEqual(datasets[1].data, [{ x: 0, y: 0 }, { x: 50, y: 70 }]);
  datasets[1].data[0].x = 50;
  assert.deepEqual(trials, before);
  assert.deepEqual(trialDatasets([]), []);
});

test('each tray depicts exactly ten seeds and the recorded germination count', () => {
  for (const count of [0, 2, 9]) {
    const svg = seedDiagram(count);
    assert.equal((svg.match(/<ellipse /g) || []).length, 10);
    assert.equal((svg.match(/class="seed germinated"/g) || []).length, count);
  }
});
