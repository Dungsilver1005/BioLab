import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createLabController } from '../../public/js/lab.js';
import { createLocalTransport } from '../../public/js/simulation/local-transport.js';
import { createHttpTransport } from '../../public/js/simulation/http-transport.js';
import { ApiError } from '../../public/js/api.js';
import { createExperimentBridge } from '../../public/js/simulation3d/core/experiment-bridge.js';
import { mapOnionIntent, ONION_ACTION_MAPPING } from '../../public/js/simulation3d/experiments/onion-action-adapter.js';
import { createOnionWorkbench } from '../../public/js/simulation3d/experiments/onion-workbench.js';
import { getOnionVisualLayout } from '../../public/js/simulation3d/experiments/onion-effects.js';
import { createOnionPracticeSession } from '../../public/js/simulation3d/experiments/onion-practice-session.js';
import { THREE } from '../../public/vendor/three.js';

const record = { id: 'onion-epidermis', version: 1 }, id = '0123456789abcdef01234567';
const rows = JSON.parse(readFileSync(new URL('../fixtures/simulation/onion-epidermis.json', import.meta.url)))[0].actions;
const first = rows.find((r) => r.expected?.accepted).action;
const control = (name, value) => ({ version: 1, type: 'control', control: name, ...(value === undefined ? {} : { value }) });
const transform = { position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1] };
let serial = 0;
function intentFor(action) {
  if (action.type === 'observe') return control('observe');
  if (action.type === 'focus') return control('focus', action.params.mode);
  if (action.type === 'set_objective') return control('objective', action.params.x);
  const r = ONION_ACTION_MAPPING.find((r) => r.tool === action.params.tool && r.target === action.params.target);
  return Object.freeze({ version: 1, type: 'snap', token: ++serial, ownerId: record.id, ruleId: r.id,
    sourceId: r.sourceId, targetId: r.targetId, sourceAnchorId: r.sourceAnchorId, anchorId: r.anchorId, transform });
}
async function fixture(transportFactory = createLocalTransport) {
  const renders = [], notices = [], snapshots = [], settlements = [], visuals = [], changes = [];
  const controller = createLabController({ setAttribute() {} }, record, { transportFactory,
    mount: () => ({ render: (s) => renders.push(structuredClone(s)), destroy() {} }), onFeedback: (...args) => notices.push(args) });
  controller.subscribe((e) => snapshots.push(e)); await controller.ready;
  const content = createOnionWorkbench();
  const snap = { current: null, getState() { return { intent: this.current }; },
    commit(token, pose) { if (token !== this.current?.token) return false; settlements.push({ type: 'commit', token, pose }); this.current = null; return true; },
    rollback(token) { if (!this.current || (token !== undefined && token !== this.current.token)) return false;
      settlements.push({ type: 'rollback', token: this.current.token }); this.current = null; return true; } };
  const visual = { setBusy() {}, prepareSubmit() {}, clear() { visuals.push({ type: 'clear' }); }, dispose() { visuals.push({ type: 'dispose' }); },
    transformFor: (source, s) => getOnionVisualLayout(s.state, content)[source],
    present(snapshot, options) { visuals.push({ type: 'present', snapshot: structuredClone(snapshot), ...options }); } };
  const makeBridge = () => createExperimentBridge({ controller, experimentId: record.id, mapIntent: mapOnionIntent, snap, visual, onChange: (s) => changes.push(s) });
  const bridge = makeBridge();
  async function submit(action) { const i = intentFor(action); if (i.type === 'snap') snap.current = i; return bridge.submit(i); }
  return { controller, bridge, snap, visual, visuals, settlements, renders, notices, snapshots, changes, makeBridge, submit };
}

test('bridge mapping: exact allowlisted snap/control shapes; camera/select/drag/drop, unknown IDs, client actions/state/score and malformed transforms never dispatch', async () => {
  const f = await fixture(), valid = intentFor(first);
  for (const intent of [null, {}, { type: 'select' }, { type: 'drag' }, { type: 'drop' }, { ...valid, ownerId: 'other' },
    { ...valid, ruleId: 'constructor' }, { ...valid, sourceId: 'dropper' }, { ...valid, action: first }, { ...valid, score: 100 },
    { ...valid, transform: { ...transform, position: [NaN, 0, 0] } }, { ...valid, transform: { ...transform, quaternion: [0, 0, 0, 0] } },
    control('objective', 100), control('objective', '4'), control('focus', 'fine-tune'), { ...control('observe'), state: {} }]) {
    assert.equal(mapOnionIntent(intent), null); assert.equal(await f.bridge.submit(intent), undefined);
  }
  assert.equal(await f.bridge.submit(valid), undefined); // Not a pending genuine snap.
  f.snap.current = valid; assert.equal(await f.bridge.submit({ ...valid }), undefined); // No forged clone replay.
  assert.equal(f.controller.getState().snapshot.last_seq, 0); f.bridge.dispose(); f.controller.destroy();
});

test('bridge local parity: 2D and3D share validation/reducer/score results for the real pilot sequence through completion; accepted commits, rejected rolls back', async () => {
  const a = await fixture(), b = await fixture(); let rejection = 0;
  for (const row of rows) {
    if (!row.expected?.state || a.controller.getState().snapshot.state.status === 'completed') break;
    const direct = await a.controller.dispatch(row.action), bridged = await b.submit(row.action);
    assert.deepEqual(bridged, direct); assert.deepEqual(direct.state, row.expected.state);
    rejection += Number(!direct.accepted); assert.equal(bridged.rejected_count, rejection);
    assert.deepEqual(a.controller.getState().snapshot, b.controller.getState().snapshot);
  }
  assert.equal(a.controller.getState().snapshot.score, Math.max(0, 100 - rejection * 5));
  assert.ok(b.settlements.some((s) => s.type === 'commit') && b.settlements.some((s) => s.type === 'rollback'));
  assert.equal(await b.bridge.submit(control('observe')), undefined); // Completed UI follows 2D disabled controls.
  a.controller.destroy(); b.controller.destroy(); a.bridge.dispose(); b.bridge.dispose();
});

test('bridge reservation: double event submits once, defers out of notification stack, and exact snap replay is suppressed', async () => {
  let calls = 0, release; const local = createLocalTransport(record.id);
  const f = await fixture(() => ({ getSnapshot: local.getSnapshot, dispose: local.dispose,
    dispatch(action) { calls++; return new Promise((resolve) => { release = () => local.dispatch(action).then(resolve); }); } }));
  const i = intentFor(first); f.snap.current = i; const result = f.bridge.submit(i);
  assert.equal(calls, 0); assert.equal(await f.bridge.submit(i), undefined); assert.equal(calls, 1);
  release(); assert.equal((await result).state.data.step, 1);
  f.snap.current = i; assert.equal(await f.bridge.submit(i), undefined); assert.equal(calls, 1);
  f.bridge.dispose(); f.controller.destroy();
});

test('bridge queued/unmounted and stale responses never update old visuals; shared controller still finishes and new scene syncs without replay', async () => {
  let calls = 0, release; const local = createLocalTransport(record.id);
  const f = await fixture(() => ({ getSnapshot: local.getSnapshot, dispose: local.dispose,
    dispatch(action) { calls++; return new Promise((resolve) => { release = () => local.dispatch(action).then(resolve); }); } }));
  const queued = f.submit(first); f.bridge.dispose(); assert.equal(await queued, undefined); assert.equal(calls, 0);
  const next = f.makeBridge(), i = intentFor(first); f.snap.current = i; const pending = next.submit(i); await Promise.resolve();
  next.dispose(); const marker = f.visuals.length, latest = f.makeBridge();
  release(); assert.equal(await pending, undefined); assert.equal(f.controller.getState().snapshot.state.data.step, 1);
  const fresh = f.visuals.slice(marker).filter((v) => v.type === 'present');
  assert.equal(fresh.at(-1).snapshot.last_seq, 1); assert.equal(fresh.at(-1).animate, false);
  latest.dispose(); f.controller.destroy();
});

function protocolServer({ lost = false, conflict = false, failure = null } = {}) {
  const local = createLocalTransport(record.id), writes = [], logs = new Map(); let fail = lost, reads = 0;
  return { writes, logs,
    getter: async () => { reads++; const s = await local.getSnapshot(); return { id, experiment_id: record.id, experiment_version: 1, ...s }; },
    poster: async (path, envelope) => {
      writes.push(structuredClone(envelope));
      if (failure) throw new ApiError('Lỗi thử nghiệm', failure.status, failure.code);
      if (conflict) { conflict = false; await local.dispatch(first); throw new ApiError('Xung đột', 409, 'SEQUENCE_CONFLICT'); }
      const previous = logs.get(envelope.seq);
      if (previous) { assert.deepEqual(previous.action, envelope.action); return structuredClone(previous.response); }
      const response = await local.dispatch(envelope.action); logs.set(envelope.seq, { action: structuredClone(envelope.action), response });
      if (fail) { fail = false; throw new ApiError('Mất phản hồi'); }
      return structuredClone(response);
    }, reads: () => reads };
}
const http = (server) => () => createHttpTransport(id, { experimentId: record.id, getter: server.getter, poster: server.poster });

test('bridge HTTP protocol mock parity: same action bodies/sequences/response records as2D; no client state/score or extra endpoint', async () => {
  const sa = protocolServer(), sb = protocolServer(), a = await fixture(http(sa)), b = await fixture(http(sb));
  for (const row of rows) {
    if (!row.expected?.state || a.controller.getState().snapshot.state.status === 'completed') break;
    assert.deepEqual(await a.controller.dispatch(row.action), await b.submit(row.action));
  }
  assert.deepEqual(sa.writes, sb.writes); assert.deepEqual([...sa.logs], [...sb.logs]);
  for (const body of sb.writes) assert.deepEqual(Object.keys(body).sort(), ['action', 'seq']);
  a.controller.destroy(); b.controller.destroy(); a.bridge.dispose(); b.bridge.dispose();
});

test('bridge network failure: rollback presentation, keep exact transport envelope; only explicit shared retry replays stored outcome once', async () => {
  const server = protocolServer({ lost: true }), f = await fixture(http(server));
  assert.equal(await f.submit(first), undefined); assert.equal(f.bridge.getState().blocked, true);
  assert.equal(server.writes.length, 1); assert.equal(f.controller.getState().snapshot.last_seq, 0);
  assert.equal(f.changes.findLast((s) => s.error)?.error.retryable, true);
  assert.equal(await f.submit(rows[0].action), undefined); assert.equal(server.writes.length, 1);
  await f.controller.retry(); assert.equal(server.writes.length, 2); assert.deepEqual(server.writes[0], server.writes[1]);
  assert.equal(server.logs.size, 1); assert.equal(f.controller.getState().snapshot.last_seq, 1);
  assert.equal(f.visuals.findLast((v) => v.type === 'present').snapshot.state.data.step, 1);
  assert.ok(f.snap.current === null); f.bridge.dispose(); f.controller.destroy();
});

test('bridge409: existing transport reconciles via GET and never auto-resubmits; next explicit action uses current sequence', async () => {
  const server = protocolServer({ conflict: true }), f = await fixture(http(server));
  await f.submit(first); assert.equal(server.writes.length, 1); assert.equal(server.reads(), 2);
  assert.equal(f.controller.getState().snapshot.last_seq, 1); assert.equal(f.controller.getState().snapshot.state.data.step, 1);
  assert.equal(f.bridge.getState().blocked, false);
  await f.submit(rows[5].action); assert.equal(server.writes[1].seq, 2);
  f.bridge.dispose(); f.controller.destroy();
});

test('bridge auth/CSRF/storage failures preserve 2D error contract and stop writes; no business rejection is invented', async () => {
  for (const failure of [{ status: 401, code: 'AUTH_REQUIRED' }, { status: 403, code: 'CSRF_FAILED' },
    { status: 404, code: 'NOT_FOUND' }, { status: 503, code: 'INCONSISTENT_ATTEMPT' }]) {
    const server = protocolServer({ failure }), f = await fixture(http(server)); await f.submit(first);
    assert.equal(f.bridge.getState().blocked, true); assert.equal(f.controller.getState().snapshot.rejected_count, 0);
    const error = f.changes.findLast((s) => s.error).error; assert.equal(error.code, failure.code); assert.equal(error.fatal, true);
    await f.submit(first); assert.equal(server.writes.length, 1); f.bridge.dispose(); f.controller.destroy();
  }
});

test('bridge shared mode/reset/resume: no extra transport or attempt, direct2D results sync3D and reset observes new controller generation', async () => {
  let factories = 0; const f = await fixture((...args) => { factories++; return createLocalTransport(...args); });
  await f.controller.dispatch(first); assert.equal(f.visuals.findLast((v) => v.type === 'present').snapshot.state.data.step, 1);
  f.bridge.dispose(); const next = f.makeBridge(); assert.equal(factories, 1); assert.equal(f.visuals.at(-1).animate, false);
  await f.controller.reset(); assert.equal(factories, 2); assert.equal(f.controller.getState().snapshot.last_seq, 0);
  assert.ok(f.visuals.some((v) => v.type === 'clear')); assert.equal(next.getState().canInteract, true);
  next.dispose(); f.controller.destroy();
});

test('controller subscription: immutable isolated snapshots, observer exception/reentrancy isolation, retry action correlation and terminal destroy', async () => {
  const f = await fixture(), events = [];
  const off = f.controller.subscribe((e) => {
    events.push(e); assert.ok(Object.isFrozen(e) && Object.isFrozen(e.snapshot.state.data));
    if (e.type === 'result') { void f.controller.dispatch(first); throw Error('observer'); }
  });
  await f.controller.dispatch(first); assert.equal(f.controller.getState().snapshot.last_seq, 1);
  assert.throws(() => { f.controller.getState().snapshot.state.data.step = 99; }, TypeError);
  off(); const length = events.length; f.controller.destroy(); assert.equal(events.length, length);
  assert.equal(f.bridge.getState().disposed, true);
});

test('bridge visual fault detaches unsafe visual work while allowing the shared2D pipeline; wrong experiment context fails closed', async () => {
  const f = await fixture(); assert.throws(() => createExperimentBridge({ controller: f.controller, experimentId: 'other', mapIntent: mapOnionIntent, visual: f.visual }), /INVALID_BRIDGE_CONTEXT/);
  f.visual.present = () => { throw Error('disposed renderer'); };
  await f.controller.dispatch(first); assert.equal(f.bridge.getState().faulted, true);
  await f.controller.dispatch(rows[5].action); assert.equal(f.controller.getState().snapshot.state.data.step, 2);
  assert.equal(await f.submit(rows[6].action), undefined); f.bridge.dispose(); f.controller.destroy();
  const g = await fixture(); g.visual.prepareSubmit = () => { throw Error('lost visual lease'); };
  assert.equal(await g.submit(first), undefined); assert.equal(g.controller.getState().snapshot.last_seq, 0);
  assert.equal(g.bridge.getState().faulted, true); await g.controller.dispatch(first);
  g.controller.destroy(); assert.equal(g.bridge.getState().disposed, true);
});

test('real practice session terminates with shared controller destruction and releases canvas lock/listeners/effects without disposing borrowed models', async () => {
  function target() {
    const listeners = [];
    return { addEventListener(type, fn, option) { listeners.push({ type, fn, option }); },
      removeEventListener(type, fn, option) { const i = listeners.findIndex((r) => r.type === type && r.fn === fn && r.option === option); if (i >= 0) listeners.splice(i, 1); },
      count: () => listeners.length };
  }
  const f = await fixture(), window = target(), canvas = { ...target(), style: { cursor: '' }, inert: false,
    ownerDocument: { defaultView: window }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 600 }) };
  const controls = { ...target(), enabled: true }, scene = new THREE.Scene(), content = createOnionWorkbench(); scene.add(content.root);
  const camera = new THREE.PerspectiveCamera(45, 1, .1, 100); camera.position.set(6, 7, 8); camera.lookAt(0, 0, 0);
  let borrowed = 0; content.root.traverse((o) => o.geometry?.addEventListener('dispose', () => borrowed++));
  const session = createOnionPracticeSession({ controller: f.controller, scene, camera, domElement: canvas, controls, content });
  assert.equal(session.getState().disposed, false); assert.equal(canvas.count() + window.count() + controls.count(), 18);
  for (const row of rows) {
    if (!row.expected?.state || f.controller.getState().snapshot.state.status === 'completed') break;
    await f.controller.dispatch(row.action);
  }
  assert.equal(session.getState().canInteract, false); assert.equal(canvas.inert, false);
  const completedSeq = f.controller.getState().snapshot.last_seq;
  await session.submit(control('observe')); assert.equal(f.controller.getState().snapshot.last_seq, completedSeq);
  f.controller.destroy(); assert.equal(session.getState().disposed, true); assert.equal(canvas.count() + window.count() + controls.count(), 0);
  assert.equal(scene.getObjectByName('onion-effects'), undefined); assert.equal(borrowed, 0); assert.equal(canvas.inert, false);
  session.dispose(); f.bridge.dispose();
});
