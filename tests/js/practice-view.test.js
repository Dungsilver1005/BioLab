import assert from 'node:assert/strict';
import test from 'node:test';
import { createPracticeController } from '../../public/js/views/practice-controller.js';
import { getLabPractice } from '../../public/js/views/lab-practice-catalog.js';
import { drawOnionScope, onionScopeCaption, ONION_HINTS } from '../../public/js/views/onion-presentation.js';

const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
function fixture(load) {
  const states = [], calls = { mounts: 0, disposals: 0 }, shared = { dispatch() { assert.fail('Mode switch must not dispatch'); } };
  const module = { mountPracticeView(container, options) {
    assert.equal(options.controller, shared); calls.mounts++; calls.fatal = options.onFatal;
    return { dispose() { calls.disposals++; } };
  } };
  const controller = createPracticeController({ container: {}, controller: shared, load: load ?? (async () => module),
    failureMessage: () => 'Bạn có thể tiếp tục thực hành 2D.', onChange: (s) => states.push(s) });
  return { states, calls, module, controller, shared };
}
test('practice registry opts in canonical version1 labs and fails closed for unknown/prototype IDs without loading modules', () => {
  assert.equal(typeof getLabPractice({ id: 'onion-epidermis', version: 1 }).load, 'function');
  for (const record of [null, {}, { id: '__proto__', version: 1 }, { id: 'toString', version: 1 },
    { id: 'unknown', version: 1 }, { id: 'onion-epidermis', version: 2 }]) assert.equal(getLabPractice(record), null);
});
test('practice lifecycle: lazy single mount shares controller; duplicate selections and repeated teardown never create actions', async () => {
  const f = fixture(); assert.equal(f.calls.mounts, 0);
  await Promise.all([f.controller.select3d(), f.controller.select3d()]); assert.equal(f.calls.mounts, 1);
  f.controller.select2d(); f.controller.select2d(); assert.equal(f.calls.disposals, 1);
  for (let i = 0; i < 10; i++) { await f.controller.select3d(); f.controller.select2d(); }
  f.controller.dispose(); f.controller.dispose(); await f.controller.select3d(); assert.equal(f.calls.mounts, 11); assert.equal(f.calls.disposals, 11);
});
test('practice lifecycle: canceled imports cannot mount; newer import wins and stale failure cannot remove active practice', async () => {
  const a = deferred(), b = deferred(), f = fixture(); let loads = 0;
  const states = [];
  const c = createPracticeController({ container: {}, controller: f.shared, load: () => (++loads === 1 ? a.promise : b.promise), onChange: (s) => states.push(s) });
  const first = c.select3d(); c.select2d(); const second = c.select3d(); b.resolve(f.module);
  // A separate canceled lifetime proves no creation after dispose.
  const gate = deferred(), canceled = fixture(() => gate.promise), pending = canceled.controller.select3d();
  canceled.controller.dispose(); gate.resolve(canceled.module); await pending; assert.equal(canceled.calls.mounts, 0);
  await second; a.reject(Error('old load')); await first;
  assert.equal(f.calls.mounts, 1); assert.equal(f.calls.disposals, 0); assert.equal(states.at(-1).active, true);
  c.dispose(); assert.equal(f.calls.disposals, 1);
});
test('practice lifecycle: loader/factory and synchronous/runtime failures fall back safely, old fatal callback cannot close a new view', async () => {
  for (const load of [async () => { throw Error('PRIVATE'); }, async () => ({ mountPracticeView() { throw Error('PRIVATE'); } })]) {
    const f = fixture(load); await f.controller.select3d(); assert.equal(f.states.at(-1).active, false);
    assert.match(f.states.at(-1).message, /thực hành 2D/); assert.doesNotMatch(f.states.at(-1).message, /PRIVATE/); f.controller.dispose();
  }
  const f = fixture(); await f.controller.select3d(); const oldFatal = f.calls.fatal;
  f.controller.select2d(); await f.controller.select3d(); oldFatal(Error('old')); assert.equal(f.calls.disposals, 1);
  f.calls.fatal(Error('context')); assert.equal(f.calls.disposals, 2); assert.equal(f.states.at(-1).active, false); f.controller.dispose();
  let disposals = 0; const sync = fixture(async () => ({ mountPracticeView(container, { onFatal }) { onFatal(Error('sync')); return { dispose() { disposals++; } }; } }));
  await sync.controller.select3d(); assert.equal(disposals, 1); sync.controller.dispose();
});
test('shared onion observation draws only supplied state, keeps focus/magnification semantics and never mutates snapshots', () => {
  const log = [], ctx = { scale() {}, clearRect() {}, save() {}, beginPath() {}, arc() {}, clip() {}, fillRect() {}, roundRect() { log.push('wall'); }, fill() {}, stroke() {}, restore() {} };
  const canvas = { ownerDocument: { defaultView: { devicePixelRatio: 3 } }, getContext: () => ctx };
  const make = (step, objective = null, focused = false) => ({ state: { data: { step, objective, focused } } });
  drawOnionScope(canvas, make(0), 250); assert.equal(log.length, 0); assert.equal(canvas.width, 452);
  const blurred = make(5, 4, false), copy = structuredClone(blurred); drawOnionScope(canvas, blurred, 250);
  assert.ok(log.length > 0); assert.equal(ctx.filter, 'blur(7px)'); assert.deepEqual(blurred, copy);
  drawOnionScope(canvas, make(5, 40, true), 250); assert.equal(ctx.filter, 'none');
  assert.match(onionScopeCaption(make(5, 40, true)), /40×.*400×.*Đã lấy nét/); assert.equal(ONION_HINTS.length, 6);
});
