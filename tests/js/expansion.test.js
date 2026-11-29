import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createLocalTransport } from '../../public/js/simulation/local-transport.js';

const slugs = ['protist-observation', 'cell-comparison', 'stem-water-transport', 'starch-digestion', 'lung-ventilation', 'mitosis-model','dna-complement'];
for (const slug of slugs) test(`${slug}: local score, validation, fresh reset, snapshot isolation`, async () => {
  const cases = JSON.parse(await readFile(new URL(`../fixtures/simulation/${slug}.json`, import.meta.url), 'utf8'));
  const transport = createLocalTransport(slug);
  for (const { action, expected_error } of cases[0].actions) {
    if (expected_error) await assert.rejects(transport.dispatch(action), { code: expected_error });
    else if ((await transport.getSnapshot()).state.status === 'active') await transport.dispatch(action);
  }
  const last = await transport.getSnapshot();
  assert.equal(last.state.status, 'completed');
  assert.ok(last.rejected_count > 0);
  assert.equal(last.score, Math.max(0, 100 - last.rejected_count * 5));
  last.state.data.step = 100;
  assert.equal((await transport.getSnapshot()).state.data.step, { 'stem-water-transport': 5, 'starch-digestion': 6, 'lung-ventilation': 5, 'mitosis-model':5,'dna-complement':5 }[slug] || 7);
  assert.equal((await createLocalTransport(slug).getSnapshot()).last_seq, 0);
});
