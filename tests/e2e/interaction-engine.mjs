import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { installInteractionHarness } from './interaction-engine-fixture.mjs';

const { chromium } = await import(process.env.BIOLAB_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5057';
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [], requests = [], checks = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.text()); });
page.on('request', (r) => requests.push({ url: r.url(), method: r.method() }));
const check = (name) => { checks.push(name); console.log('PASS ' + name); };
const settle = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
await mkdir('test-results', { recursive: true });
try {
  await page.goto(`${base}/#/lab/onion-epidermis`);
  await page.locator('.sim-workbench').waitFor();
  await page.waitForFunction(() => document.querySelector('.simulation-placeholder')?.getAttribute('aria-busy') === 'false');
  assert.equal(requests.filter((r) => /simulation3d|vendor\/three/.test(r.url)).length, 0);
  const business = () => page.evaluate(() => ({ text: document.querySelector('.simulation-placeholder').textContent,
    progress: document.querySelector('#lab-progress').value }));
  const before = await business();
  await installInteractionHarness(page); await settle();
  const mounted = await page.evaluate(() => {
    const h = window.__interactionHarness;
    return { state: h.interaction.getState(), id: h.interaction.getInteractable('glass-slide').id,
      listeners: h.listeners.length, webgl2: h.renderer.getContext() instanceof WebGL2RenderingContext };
  });
  assert.equal(mounted.webgl2, true); assert.equal(mounted.listeners, 4);
  assert.equal(mounted.state.registeredIds.length, 7); assert.equal(mounted.id, 'glass-slide');
  check('real WebGL2 Scene Engine + seven Day1 assets + explicit registry/lookup');

  const marker = requests.length;
  const results = await page.evaluate(() => {
    const h = window.__interactionHarness, e = h.interaction;
    const model = h.content.registry.get('glass-slide').object;
    const initialPosition = model.position.toArray(), initialCamera = h.sceneEngine.camera.position.toArray();
    const intent = (type) => e.dispatchIntent({ type, objectId: 'glass-slide' });
    let cycles = 0;
    for (; cycles < 20; cycles++) {
      if (cycles > 0) { e.mount(); h.register(); }
      e.mount();
      if (h.listeners.length !== 4) throw Error('duplicate listeners');
      intent('select'); intent('drag');
      if (h.controls.enabled !== false) throw Error('camera controls not suspended');
      h.canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      if (e.getState().phase !== 'idle' || !h.controls.enabled) throw Error('Escape cleanup');
      intent('select'); intent('drag'); intent('drop'); e.reset();
      if (!e.getInteractable('glass-slide') || e.getState().phase !== 'idle') throw Error('reset registry');
      intent('select'); intent('drag'); h.leaveMode();
      if (h.listeners.length !== 0 || !h.controls.enabled || e.getState().registeredIds.length !== 0) throw Error('mode cleanup');
    }
    e.mount(); h.register();
    const other = h.createOther(); let lock;
    try { other.mount(); } catch (error) { lock = error.code; } finally { other.dispose(); }
    return { cycles, lock, counts: h.counts, sceneAlive: h.sceneEngine.scene.children.includes(h.content.root),
      modelUnchanged: JSON.stringify(initialPosition) === JSON.stringify(model.position.toArray()),
      cameraUnchanged: JSON.stringify(initialCamera) === JSON.stringify(h.sceneEngine.camera.position.toArray()),
      events: h.events.map((event) => event.type), listeners: h.listeners.length };
  });
  assert.equal(results.cycles, 20); assert.equal(results.lock, 'CANVAS_IN_USE');
  assert.equal(results.sceneAlive && results.modelUnchanged && results.cameraUnchanged, true);
  for (const key of ['rendererDisposals', 'controlsDisposals', 'geometryDisposals', 'materialDisposals']) assert.equal(results.counts[key], 0);
  assert.equal(results.listeners, 4);
  assert.deepEqual(requests.slice(marker), []); assert.deepEqual(await business(), before);
  check('20 remount/mode cycles, cancellation/drop/reset, zero IO, unchanged domain/model/camera');

  // Core unmount leaves the same renderer/controls alive and usable.
  const prior = await page.evaluate(() => {
    const h = window.__interactionHarness; h.interaction.unmount();
    h.sceneEngine.camera.position.set(8, 6, 9); h.controls.update();
    return h.counts.renders;
  });
  await settle();
  assert.equal(await page.evaluate((previous) => window.__interactionHarness.counts.renders > previous, prior), true);
  check('scene rendering and camera controls survive core unmount');

  await page.evaluate(() => {
    const h = window.__interactionHarness; h.interaction.mount(); h.register();
    h.interaction.dispatchIntent({ type: 'select', objectId: 'glass-slide' });
    h.interaction.dispatchIntent({ type: 'drag', objectId: 'glass-slide' });
    location.hash = '#/experiments';
  });
  await page.waitForFunction(() => window.__interactionHarness.interaction.getState().disposed);
  const cleanup = await page.evaluate(() => {
    const h = window.__interactionHarness;
    h.leaveLab(); // Repeated cleanup is safe.
    return { state: h.interaction.getState(), counts: h.counts, expected: h.expected,
      listeners: h.listeners.length, canvas: document.querySelectorAll('#interaction-harness canvas').length,
      enabled: h.controls.enabled, reason: h.events.at(-1).reason };
  });
  assert.equal(cleanup.listeners, 0); assert.equal(cleanup.canvas, 0); assert.equal(cleanup.enabled, true);
  assert.equal(cleanup.reason, 'dispose'); assert.equal(cleanup.state.phase, 'idle');
  assert.equal(cleanup.counts.rendererDisposals, 1); assert.equal(cleanup.counts.controlsDisposals, 1);
  assert.equal(cleanup.counts.geometryDisposals, cleanup.expected.geometry);
  assert.equal(cleanup.counts.materialDisposals, cleanup.expected.materials);
  assert.deepEqual(errors, []);
  assert.equal(requests.some((r) => r.method !== 'GET' || /\/api\/attempt/.test(r.url)), false);
  check('route departure cancels drag, core listeners=0, owner disposes GPU/controls exactly once, console clean');
  await writeFile('test-results/interaction-engine-results.json', JSON.stringify({ browser: await browser.version(), checks, mounted, results, cleanup, requests, errors }, null, 2));
} finally { await browser.close(); }
