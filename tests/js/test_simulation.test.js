import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { initialState, reduce } from '../../public/js/simulation/engine.js';

const directory = new URL('../fixtures/simulation/', import.meta.url);
function freeze(value) {
  if (value && typeof value === 'object') { Object.freeze(value); Object.values(value).forEach(freeze); }
  return value;
}
for (const file of (await readdir(directory)).filter((file) => file.endsWith('.json'))) {
  const cases = JSON.parse(await readFile(new URL(file, directory), 'utf8'));
  for (const fixture of cases) test(`${file}: ${fixture.name}`, () => {
    let state = initialState(fixture.experiment_id, fixture.version);
    for (const entry of fixture.actions) {
      const before = structuredClone(state);
      freeze(state); freeze(entry.action);
      if (entry.expected_error) {
        assert.throws(() => reduce(state, entry.action), { code: entry.expected_error });
        assert.throws(() => reduce(state, entry.action), { code: entry.expected_error });
        assert.deepEqual(state, before);
      } else {
        const output = reduce(state, entry.action);
        assert.deepEqual(output, entry.expected);
        assert.deepEqual(reduce(state, entry.action), entry.expected);
        assert.deepEqual(state, before);
        state = output.state;
      }
    }
  });
}
