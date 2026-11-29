import test from 'node:test';
import assert from 'node:assert/strict';
import { createHttpTransport } from '../../public/js/simulation/http-transport.js';
import { ApiError } from '../../public/js/api.js';
import { parseRoute } from '../../public/js/router.js';
import { historyTable } from '../../public/js/student.js';
const id = '0123456789abcdef01234567';
const state = { experiment_id: 'onion-epidermis', version: 1, status: 'active', data: { step: 0, objective: null, focused: false } };
const initial = () => ({ id, experiment_id: 'onion-epidermis', experiment_version: 1, state: structuredClone(state), score: null, last_seq: 0, rejected_count: 0 });
const action = () => ({ type: 'use_tool', params: { tool: 'forceps', target: 'onion' } });

test('HTTP snapshots are isolated, IDs opaque, and retry preserves the exact pending envelope', async () => {
  let requests = [], first = true;
  const transport = createHttpTransport(id, { getter: async () => initial(), poster: async (path, body) => {
    requests.push(structuredClone(body));
    if (first) { first = false; throw new ApiError('Mất kết nối'); }
    return { ...initial(), accepted: true, feedback_code: 'OK', last_seq: 1, state: { ...state, data: { ...state.data, step: 1 } } };
  } });
  const snapshot = await transport.getSnapshot(); snapshot.state.data.step = 5;
  assert.equal((await transport.getSnapshot()).state.data.step, 0);
  const original = action();
  await assert.rejects(transport.dispatch(original), (error) => error.retryable === true);
  original.params.tool = 'dropper';
  assert.equal((await transport.getSnapshot()).last_seq, 0);
  await assert.rejects(transport.dispatch(action()), (error) => error.code === 'RETRY_REQUIRED');
  assert.equal((await transport.retry()).last_seq, 1);
  assert.deepEqual(requests[0], requests[1]);
  assert.equal(requests[1].action.params.tool, 'forceps');
  assert.equal(transport.canRetry(), false);
  transport.dispose();
});

test('409 synchronizes once, never resubmits; the next explicit action uses the server sequence', async () => {
  let reads = 0, writes = [];
  const transport = createHttpTransport(id, { getter: async () => ({ ...initial(), last_seq: reads++ ? 2 : 0 }),
    poster: async (path, body) => {
      writes.push(body);
      if (writes.length === 1) throw new ApiError('Xung đột', 409, 'SEQUENCE_CONFLICT');
      return { ...initial(), last_seq: 3, accepted: true, feedback_code: 'OK' };
    } });
  await transport.getSnapshot();
  await assert.rejects(transport.dispatch(action()), (error) => error.status === 409 && error.snapshot.last_seq === 2);
  assert.equal(writes.length, 1); assert.equal(reads, 2);
  await transport.dispatch(action());
  assert.equal(writes[1].seq, 3);
  transport.dispose();
});

test('inconsistent attempts stop writes, disposal cancels requests, malformed IDs fail locally', async () => {
  assert.throws(() => createHttpTransport(123));
  const transport = createHttpTransport(id, { getter: async () => initial(), poster: async () => {
    throw new ApiError('Dừng ghi', 503, 'INCONSISTENT_ATTEMPT');
  } });
  await assert.rejects(transport.dispatch(action()), (error) => error.fatal && !error.retryable);
  assert.equal(transport.canRetry(), false);
  transport.dispose();
  await assert.rejects(transport.getSnapshot(), (error) => error.name === 'AbortError');
});

test('resume routes preserve string IDs and history escapes content without private fields', () => {
  assert.deepEqual(parseRoute(`#/lab/onion-epidermis/attempt/${id}`), { name: 'lab', id: 'onion-epidermis', attemptId: id });
  const output = historyTable([{ ...initial(), started_at: '2026-11-29T00:00:00.000Z', status: 'active', password_hash: 'must-not-render' }]);
  assert.match(output, new RegExp(id));
  assert.ok(!output.includes('must-not-render'));
  assert.match(historyTable([]), /Chưa có lượt/);
});

test('a mismatched experiment/version fails closed before any mutation', async () => {
  let writes = 0;
  const transport = createHttpTransport(id, { experimentId: 'seed-germination', getter: async () => initial(),
    poster: async () => { writes++; } });
  await assert.rejects(transport.dispatch(action()), (error) => error.fatal && error.code === 'UNSUPPORTED_EXPERIMENT');
  assert.equal(writes, 0);
  transport.dispose();
});
