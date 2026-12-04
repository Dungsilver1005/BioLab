import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreviewController, supportsLab3d, mountLab3dView } from '../../public/js/views/lab-mode-view.js';

const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
function fixture(overrides = {}) {
  const calls = { loads: 0, mounts: 0, disposals: 0, resets: 0 }, states = [], engines = [];
  const modules = {
    createSceneEngine(container, options) {
      const engine = { options, mountContent() { calls.mounts++; }, dispose() { calls.disposals++; }, resetCamera() { calls.resets++; } };
      engines.push(engine); return engine;
    },
    createContent() { return { root: {} }; }, ...overrides,
  };
  const controller = createPreviewController({ container: {}, load: async () => { calls.loads++; return modules; }, onChange: (state) => states.push(state) });
  return { calls, states, engines, modules, controller };
}

test('all ten catalog slugs support 3D; unknown slugs never touch DOM or load', () => {
  for (const slug of ['onion-epidermis', 'photosynthesis-light', 'seed-germination', 'protist-observation', 'cell-comparison', 'stem-water-transport', 'starch-digestion', 'lung-ventilation', 'mitosis-model', 'dna-complement']) assert.equal(supportsLab3d(slug), true);
  for (const slug of [undefined, 'unknown', '__proto__', 'toString']) {
    assert.equal(supportsLab3d(slug), false); mountLab3dView(null, slug)();
  }
});

test('default 2D is inert, lazy load on demand, duplicate selects, repeated cycles and disposal', async () => {
  const f = fixture(), c = f.controller;
  assert.deepEqual(f.states, [{ mode: '2d', loading: false, message: '' }]);
  assert.equal(f.calls.loads, 0);
  await Promise.all([c.select3d(), c.select3d(), c.select3d()]);
  assert.equal(f.calls.loads, 1); assert.equal(f.calls.mounts, 1);
  c.resetCamera(); assert.equal(f.calls.resets, 1);
  c.select2d(); c.select2d(); assert.equal(f.calls.disposals, 1);
  for (let i = 0; i < 3; i++) { await c.select3d(); c.select2d(); }
  assert.equal(f.calls.mounts, 4); assert.equal(f.calls.disposals, 4);
  c.dispose(); c.dispose(); await c.select3d(); c.select2d();
  assert.equal(f.calls.loads, 4);
});

test('pending imports cannot mount after returning to 2D or teardown', async () => {
  for (const action of ['select2d', 'dispose']) {
    const gate = deferred(), f = fixture();
    const c = createPreviewController({ container: {}, load: () => gate.promise });
    const pending = c.select3d(); c[action](); gate.resolve(f.modules); await pending;
    assert.equal(f.calls.mounts, 0); assert.equal(f.engines.length, 0);
  }
});

test('rapid 3D/2D/3D accepts only newest import, stale rejection cannot remove current scene', async () => {
  const a = deferred(), b = deferred(), f = fixture(), states = [];
  let loads = 0;
  const c = createPreviewController({ container: {}, load: () => (++loads === 1 ? a.promise : b.promise), onChange: (s) => states.push(s) });
  const first = c.select3d(); c.select2d(); const second = c.select3d();
  b.resolve(f.modules); await second; a.reject(new Error('old load')); await first;
  assert.equal(f.calls.mounts, 1); assert.equal(f.calls.disposals, 0);
  assert.equal(states.at(-1).mode, '3d'); c.dispose(); assert.equal(f.calls.disposals, 1);
});

test('import, renderer, workbench and mount failures restore 2D with safe Vietnamese status', async () => {
  for (const stage of ['load', 'createSceneEngine', 'createContent', 'mountContent']) {
    const f = fixture(), states = [];
    const fail = () => { throw new Error('INTERNAL_SECRET_STACK'); };
    if (stage === 'mountContent') f.modules.createSceneEngine = () => ({ mountContent: fail, dispose() { f.calls.disposals++; } });
    else if (stage !== 'load') f.modules[stage] = fail;
    const c = createPreviewController({ container: {}, load: stage === 'load' ? fail : async () => f.modules, onChange: (s) => states.push(s) });
    await c.select3d(); c.dispose(); c.dispose();
    assert.equal(states.at(-1).mode, '2d'); assert.match(states.at(-1).message, /thực hành 2D/);
    assert.doesNotMatch(states.at(-1).message, /INTERNAL_SECRET_STACK/);
    assert.equal(f.calls.disposals, ['createContent', 'mountContent'].includes(stage) ? 1 : 0);
  }
});

test('terminal WebGL callback disposes preview once, no automatic retry, explicit selection can retry', async () => {
  const f = fixture(); await f.controller.select3d();
  f.engines[0].options.onError({ code: 'WEBGL_CONTEXT_LOST' });
  assert.equal(f.states.at(-1).mode, '2d'); assert.match(f.states.at(-1).message, /gián đoạn/);
  assert.equal(f.calls.loads, 1); assert.equal(f.calls.disposals, 1);
  await f.controller.select3d();
  f.engines[0].options.onError({ code: 'WEBGL_UNAVAILABLE' });
  assert.equal(f.calls.disposals, 1);
  f.controller.dispose(); assert.equal(f.calls.disposals, 2);
});
