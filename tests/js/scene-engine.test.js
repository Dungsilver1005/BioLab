import assert from 'node:assert/strict';
import test from 'node:test';
import { THREE } from '../../public/vendor/three.js';
import { createSceneEngine, SceneEngineError } from '../../public/js/simulation3d/core/scene-engine.js';

function target() {
  const events = new Map();
  return {
    addEventListener(type, fn) {
      if (!events.has(type)) events.set(type, new Set());
      events.get(type).add(fn);
    },
    removeEventListener(type, fn) { events.get(type)?.delete(fn); },
    emit(type, event = {}) { [...(events.get(type) ?? [])].forEach((fn) => fn(event)); },
    get listenerCount() { return [...events.values()].reduce((sum, set) => sum + set.size, 0); },
  };
}

function fixture(overrides = {}) {
  const frames = new Map();
  let sequence = 0;
  const counts = { renders: 0, rendererDisposals: 0, controlsDisposals: 0, disconnects: 0, lost: 0 };
  const window = { ...target(), devicePixelRatio: 3 };
  const canvases = [];
  const document = { ...target(), defaultView: window, hidden: false, createElement() {
    const canvas = { ...target(), style: {}, setAttribute() {}, remove() { container.children = container.children.filter((item) => item !== canvas); } };
    canvases.push(canvas);
    return canvas;
  } };
  const container = { ownerDocument: document, clientWidth: 800, clientHeight: 400, children: [], appendChild(canvas) { this.children.push(canvas); } };
  let renderer;
  const platform = {
    requestFrame(fn) { const id = ++sequence; frames.set(id, fn); return id; },
    cancelFrame(id) { frames.delete(id); },
    ResizeObserver: class { observe() {} disconnect() { counts.disconnects++; } },
    createRenderer(canvas) {
      const listener = () => {};
      canvas.addEventListener('renderer-event', listener);
      renderer = { setPixelRatio(value) { this.ratio = value; }, setSize(width, height) { this.size = [width, height]; },
        render() { counts.renders++; }, dispose() { counts.rendererDisposals++; }, forceContextLoss() { counts.lost++; } };
      return renderer;
    },
    createControls(camera) {
      let initial;
      return { target: new THREE.Vector3(), update() {}, saveState() { initial = { position: camera.position.clone(), target: this.target.clone() }; },
        reset() { camera.position.copy(initial.position); this.target.copy(initial.target); }, dispose() { counts.controlsDisposals++; } };
    },
    ...overrides,
  };
  return { container, document, window, frames, counts, canvases, platform, get renderer() { return renderer; },
    tick() { const batch = [...frames.values()]; frames.clear(); batch.forEach((fn) => fn()); },
    create(options = {}) { return createSceneEngine(container, options, platform); } };
}

test('import is inert without browser globals; invalid container has controlled error', () => {
  assert.equal(typeof globalThis.document, 'undefined');
  assert.throws(() => createSceneEngine(null), (error) => error instanceof SceneEngineError && error.code === 'INVALID_CONTAINER');
});

test('borrowed interaction context and frame/dispose hooks reuse the single loop and release consumers before model resources', () => {
  const f = fixture(), order = [], engine = f.create({ onFrame(now) { assert.equal(Number.isFinite(now), true); order.push('frame'); },
    onDispose() { order.push('consumer'); } });
  const context = engine.getInteractionContext(); assert.ok(Object.isFrozen(context)); assert.equal(context.scene, engine.scene);
  assert.equal(context.domElement, f.canvases[0]); assert.equal(context.camera, engine.camera); assert.equal(context.controls.target.isVector3, true);
  const root = new THREE.Group(), geometry = new THREE.BoxGeometry(); root.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial()));
  geometry.addEventListener('dispose', () => order.push('geometry')); engine.mountContent(root);
  f.tick(); assert.equal(f.frames.size, 1); engine.dispose(); engine.dispose();
  assert.deepEqual(order, ['frame', 'consumer', 'geometry']); assert.equal(engine.getInteractionContext(), null);
});

test('frame hook failure or disposal cannot schedule/render after teardown; failing consumer cleanup does not block GPU disposal', () => {
  let engine;
  const f = fixture(); engine = f.create({ onFrame() { engine.dispose(); }, onDispose() { throw Error('consumer cleanup'); } });
  f.tick(); assert.equal(f.counts.renders, 0); assert.equal(f.frames.size, 0); assert.equal(f.counts.rendererDisposals, 1);
  const errors = [], g = fixture(), broken = g.create({ onFrame() { throw Error('private'); }, onError: (e) => errors.push(e.code) });
  g.tick(); assert.deepEqual(errors, ['RENDER_FAILED']); assert.equal(broken.getInteractionContext(), null); assert.equal(g.frames.size, 0);
});

test('per-experiment camera config saves target and resets with the shared controls', () => {
  const f = fixture(), engine = f.create();
  engine.configureCamera({ position: [6, 5, 8], target: [0, 1.1, 0] });
  engine.camera.position.set(1, 2, 3); engine.resetCamera();
  assert.deepEqual(engine.camera.position.toArray(), [6, 5, 8]);
  assert.throws(() => engine.configureCamera({ position: [NaN, 2, 3], target: [0, 0, 0] }), (e) => e.code === 'INVALID_CAMERA');
  engine.dispose();
});

test('one loop; container resize, DPR cap, reset, hidden and idempotent teardown', () => {
  const f = fixture();
  const engine = f.create();
  assert.equal(f.container.children.length, 1);
  assert.equal(f.frames.size, 1);
  assert.equal(engine.camera.aspect, 2);
  assert.equal(f.renderer.ratio, 2);
  const initial = engine.camera.position.clone();
  engine.camera.position.set(1, 1, 1);
  engine.resetCamera();
  assert.deepEqual(engine.camera.position, initial);
  for (let i = 0; i < 4; i++) { engine.resize(); f.tick(); assert.equal(f.frames.size, 1); }
  f.container.clientWidth = 0;
  engine.resize();
  assert.equal(f.frames.size, 0);
  assert.deepEqual(f.renderer.size, [800, 400]);
  f.container.clientWidth = 320; f.container.clientHeight = 480;
  engine.resize();
  assert.equal(engine.camera.aspect, 320 / 480);
  f.document.hidden = true; f.document.emit('visibilitychange');
  assert.equal(f.frames.size, 0);
  f.document.hidden = false; f.document.emit('visibilitychange');
  assert.equal(f.frames.size, 1);
  engine.dispose(); engine.dispose(); engine.resize(); engine.resetCamera(); f.tick();
  assert.equal(f.container.children.length, 0);
  assert.equal(f.frames.size, 0);
  assert.equal(f.document.listenerCount + f.window.listenerCount + f.canvases[0].listenerCount, 0);
  assert.deepEqual(f.counts, { renders: 4, rendererDisposals: 1, controlsDisposals: 1, disconnects: 1, lost: 1 });
  assert.throws(() => engine.mountContent(new THREE.Group()), { code: 'ENGINE_DISPOSED' });
});

test('owned GPU resources are deduplicated, including arrays and shader uniforms; replace detaches', () => {
  const f = fixture(), engine = f.create();
  const root = new THREE.Group(), geometry = new THREE.BoxGeometry(), texture = new THREE.Texture();
  const material = new THREE.ShaderMaterial({ uniforms: { nested: { value: [texture, texture] } } });
  material.map = texture;
  const calls = { geometry: 0, texture: 0, material: 0 };
  for (const [name, resource] of Object.entries({ geometry, texture, material })) resource.addEventListener('dispose', () => calls[name]++);
  root.add(new THREE.Mesh(geometry, [material, material]), new THREE.Mesh(geometry, material));
  engine.mountContent(root); engine.mountContent(root);
  engine.mountContent(new THREE.Group());
  assert.equal(root.parent, null);
  assert.deepEqual(calls, { geometry: 1, texture: 1, material: 1 });
  engine.dispose();
  assert.deepEqual(calls, { geometry: 1, texture: 1, material: 1 });
});

test('borrowed resources survive disposal of another instance and reject reparenting', () => {
  const a = fixture(), b = fixture(), engineA = a.create(), engineB = b.create();
  const geometry = new THREE.SphereGeometry(), material = new THREE.MeshStandardMaterial();
  let disposals = 0;
  geometry.addEventListener('dispose', () => disposals++);
  const rootA = new THREE.Group(), rootB = new THREE.Group();
  rootA.add(new THREE.Mesh(geometry, material)); rootB.add(new THREE.Mesh(geometry, material));
  engineA.mountContent(rootA, { owned: false }); engineB.mountContent(rootB, { owned: false });
  assert.throws(() => engineB.mountContent(rootA), { code: 'INVALID_CONTENT' });
  assert.throws(() => engineA.mountContent(engineA.scene), { code: 'INVALID_CONTENT' });
  engineA.dispose(); b.tick();
  assert.equal(disposals, 0); assert.equal(b.counts.renders, 1); assert.equal(b.container.children.length, 1);
  engineB.dispose(); geometry.dispose(); material.dispose();
  assert.equal(disposals, 1);
});

test('partial renderer/controls initialization failures clean canvas listeners and renderer', () => {
  for (const stage of ['renderer', 'controls']) {
    const f = fixture();
    if (stage === 'renderer') f.platform.createRenderer = (canvas) => { canvas.addEventListener('partial', () => {}); throw Error('init'); };
    else f.platform.createControls = () => { throw Error('controls init'); };
    assert.throws(() => f.create(), { code: 'INITIALIZATION_FAILED' });
    assert.equal(f.container.children.length, 0); assert.equal(f.frames.size, 0);
    assert.equal(f.canvases[0].listenerCount + f.document.listenerCount + f.window.listenerCount, 0);
    assert.equal(f.counts.rendererDisposals, stage === 'renderer' ? 0 : 1);
  }
});

test('context lost and render errors are terminal, notify once, no retry; fallback resize listener removed', () => {
  for (const code of ['WEBGL_CONTEXT_LOST', 'RENDER_FAILED', 'RESIZE_FAILED']) {
    const f = fixture({ ResizeObserver: null }), errors = [];
    const engine = f.create({ onError(error) { errors.push(error.code); throw Error('consumer'); } });
    if (code === 'WEBGL_CONTEXT_LOST') f.canvases[0].emit('webglcontextlost', { preventDefault() {} });
    else if (code === 'RENDER_FAILED') { f.renderer.render = () => { throw Error('GPU'); }; f.tick(); }
    else { f.renderer.setSize = () => { throw Error('resize GPU'); }; engine.resize(); }
    engine.dispose(); f.tick();
    assert.deepEqual(errors, [code]); assert.equal(f.frames.size, 0); assert.equal(f.container.children.length, 0);
    assert.equal(f.window.listenerCount + f.document.listenerCount + f.canvases[0].listenerCount, 0);
  }
});
