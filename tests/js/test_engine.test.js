import test from 'node:test';
import assert from 'node:assert/strict';
import { registerExperiment, initialState, reduce, actionShape, result } from '../../public/js/simulation/engine.js';
import { createLocalTransport } from '../../public/js/simulation/local-transport.js';
import { createLabController } from '../../public/js/lab.js';

registerExperiment('test-engine', 1, {
  initial: () => ({ step: 0 }),
  validate: (action) => actionShape(action, { next: {}, wrong: {} }),
  reduce(state, action) {
    if (action.type === 'wrong') return result(state, false, 'WRONG_ORDER');
    state.data.step++;
    state.status = 'completed';
    return result(state, true, 'COMPLETED');
  },
});
const action = (type) => ({ type, params: {} });
function freeze(value) { Object.freeze(value); Object.values(value).filter((v) => v && typeof v === 'object').forEach(freeze); return value; }

test('registry rejects unsupported IDs/versions and invalid registration', () => {
  for (const [id, version] of [['missing', 1], ['test-engine', '1'], ['test-engine', true], ['test-engine', 2]]) {
    assert.throws(() => initialState(id, version), { code: 'UNSUPPORTED_EXPERIMENT' });
  }
  assert.throws(() => registerExperiment('test-engine', 1, {}), { code: 'UNSUPPORTED_EXPERIMENT' });
  assert.throws(() => registerExperiment('test-engine', 1, { initial() {}, validate() {}, reduce() {} }), { code: 'UNSUPPORTED_EXPERIMENT' });
});

test('wrapper validates before completed guard, returns independent deterministic JSON', () => {
  const state = freeze(initialState('test-engine'));
  const next = freeze(action('next'));
  const expected = { accepted: true, feedback_code: 'COMPLETED', state: { ...state, status: 'completed', data: { step: 1 } } };
  assert.deepEqual(reduce(state, next), expected);
  assert.deepEqual(reduce(state, next), expected);
  assert.equal(state.data.step, 0);
  const rejected = reduce(state, action('wrong'));
  assert.deepEqual(rejected.state, state);
  assert.notEqual(rejected.state.data, state.data);
  assert.equal(reduce(expected.state, next).feedback_code, 'ALREADY_COMPLETED');
  for (const invalid of [null, {}, { type: 'next' }, { type: 'next', params: {}, seq: 1 }, action('unknown'), action('toString'), action('constructor'), action('__proto__'), { type: 'next', params: [] }, { type: 'next', params: { extra: 1 } }]) {
    assert.throws(() => reduce(expected.state, invalid), { code: 'INVALID_ACTION' });
  }
});

test('local snapshot isolation, validation does not consume seq, rejection/score floor and fresh reset', async () => {
  const transport = createLocalTransport('test-engine');
  const snapshot = await transport.getSnapshot();
  snapshot.state.data.step = 99;
  await assert.rejects(transport.dispatch({ type: 'next' }), { code: 'INVALID_ACTION' });
  assert.equal((await transport.getSnapshot()).last_seq, 0);
  for (let i = 0; i < 23; i++) await transport.dispatch(action('wrong'));
  let current = await transport.getSnapshot();
  assert.equal(current.last_seq, 23);
  assert.equal(current.rejected_count, 23);
  assert.equal(current.score, null);
  current = await transport.dispatch(action('next'));
  assert.equal(current.score, 0);
  assert.equal(current.last_seq, 24);
  current.state.data.step = 99;
  assert.equal((await transport.getSnapshot()).state.data.step, 1);
  assert.equal((await createLocalTransport('test-engine').dispatch(action('next'))).score, 100);
  transport.dispose();
  await assert.rejects(transport.getSnapshot(), { code: 'TRANSPORT_DISPOSED' });
});

test('local domain rejection costs five points only on completion', async () => {
  const transport = createLocalTransport('test-engine');
  assert.equal((await transport.dispatch(action('wrong'))).score, null);
  assert.equal((await transport.dispatch(action('next'))).score, 95);
});

test('controller locks pending action, reports validation, resets and cleans up without stale render', async () => {
  const container = { setAttribute() {} };
  let release;
  let calls = 0;
  let destroys = 0;
  let disposes = 0;
  const rendered = [];
  const feedback = [];
  const controller = createLabController(container, { id: 'test-engine', version: 1 }, {
    mount: () => ({ render: (s) => rendered.push(s), destroy() { destroys++; } }),
    transportFactory: () => ({ getSnapshot: async () => ({ state: {} }), dispose() { disposes++; },
      dispatch: () => { calls++; return new Promise((resolve) => { release = resolve; }); } }),
    onFeedback: (code) => feedback.push(code),
  });
  await controller.ready;
  const pending = controller.dispatch(action('next'));
  await controller.dispatch(action('next'));
  await controller.reset();
  assert.equal(calls, 1);
  controller.destroy();
  release({ feedback_code: 'COMPLETED' });
  await pending;
  assert.equal(rendered.length, 1);
  assert.equal(destroys, 1);
  assert.equal(disposes, 1);
  const errors = createLabController(container, { id: 'test-engine', version: 1 }, {
    mount: () => ({ render() {}, destroy() { destroys++; } }),
    onFeedback: (code) => feedback.push(code),
  });
  await errors.ready;
  await errors.dispatch({ type: 'next' });
  assert.equal(feedback.at(-1), 'INVALID_ACTION');
  await errors.dispatch(action('wrong'));
  await errors.reset();
  const fresh = await errors.dispatch(action('next'));
  assert.equal(fresh.score, 100);
  errors.destroy();
});
