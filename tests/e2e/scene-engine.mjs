import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { installSceneHarness } from './scene-engine-fixture.mjs';

const modulePath = process.env.BIOLAB_PLAYWRIGHT_MODULE;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
const demo = process.argv.includes('--demo');
const browser = await chromium.launch({ headless: !demo, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5000';
const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const page = await context.newPage();
const errors = [], requests = [], checks = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico')) errors.push(message.text()); });
page.on('request', (request) => requests.push(request.url()));
const check = (name) => { checks.push(name); console.log(`PASS ${name}`); };
const position = () => page.evaluate(() => window.__sceneHarness.engine.camera.position.toArray());
const settle = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
await mkdir('test-results', { recursive: true });

try {
  await page.goto(`${base}/#/lab/onion-epidermis`);
  await page.locator('.sim-workbench').waitFor();
  // Track native event listeners during the scene's lifetime (including controls).
  await page.evaluate(() => {
    const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
    const active = [];
    EventTarget.prototype.addEventListener = function (type, fn, options) {
      const capture = typeof options === 'boolean' ? options : !!options?.capture;
      // Playwright installs its own global input observers on first native input.
      // Count only registrations from engine/vendor stacks, including OrbitControls.
      const engineOwned = /\/vendor\/three\.js|\/js\/simulation3d\/core\/scene-engine\.js/.test(new Error().stack);
      if (engineOwned && (this instanceof HTMLCanvasElement || this === document || this === window) && !active.some((r) => r.target === this && r.type === type && r.fn === fn && r.capture === capture)) active.push({ target: this, type, fn, capture });
      return add.call(this, type, fn, options);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, options) {
      const capture = typeof options === 'boolean' ? options : !!options?.capture;
      const index = active.findIndex((r) => r.target === this && r.type === type && r.fn === fn && r.capture === capture);
      if (index >= 0) active.splice(index, 1);
      return remove.call(this, type, fn, options);
    };
    window.__sceneListeners = active;
  });
  await installSceneHarness(page);
  await page.waitForFunction(() => window.__sceneHarness.records[0].renders >= 2);
  const rendered = await page.evaluate(() => {
    const h = window.__sceneHarness, r = h.records[0];
    return { webgl2: r.renderer.getContext() instanceof WebGL2RenderingContext, calls: r.renderer.info.render.calls,
      triangles: r.renderer.info.render.triangles, size: [r.renderer.domElement.width, r.renderer.domElement.height], up: h.engine.camera.up.toArray() };
  });
  assert.equal(rendered.webgl2, true); assert.equal(rendered.calls, 4); assert.ok(rendered.triangles > 100);
  assert.ok(rendered.size.every((x) => x > 0)); assert.deepEqual(rendered.up, [0, 1, 0]);
  check('real Chrome WebGL2, four visible primitives, positive canvas, Y-up');
  const initial = await position();
  const canvas = page.locator('#scene-engine-container canvas');
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.5);
  await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.65, { steps: 12 }); await page.mouse.up();
  assert.notDeepEqual(await position(), initial);
  const beforeZoom = await page.evaluate(() => window.__sceneHarness.records[0].controls.getDistance());
  await page.mouse.wheel(0, -500); await settle();
  assert.ok(await page.evaluate(() => window.__sceneHarness.records[0].controls.getDistance()) < beforeZoom);
  await page.getByRole('button', { name: 'Đặt lại góc nhìn', exact: true }).click();
  assert.deepEqual(await position(), initial);
  await page.evaluate(() => { const h = window.__sceneHarness; h.records[0].controls.target.set(2, 2, 2); h.engine.resetCamera(); });
  assert.deepEqual(await page.evaluate(() => window.__sceneHarness.records[0].controls.target.toArray()), [0, 0.5, 0]);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -100000); await settle();
  assert.equal(await page.evaluate(() => window.__sceneHarness.records[0].controls.getDistance()), 4);
  await page.mouse.wheel(0, 100000); await settle();
  assert.ok(Math.abs(await page.evaluate(() => window.__sceneHarness.records[0].controls.getDistance()) - 22) < 0.00001);
  const limits = await page.evaluate(() => {
    const controls = window.__sceneHarness.records[0].controls;
    controls.object.position.set(0, -10, 0); controls.update();
    return { polar: controls.getPolarAngle(), max: controls.maxPolarAngle };
  });
  assert.ok(limits.polar <= limits.max + 0.00001);
  await page.evaluate(() => window.__sceneHarness.engine.resetCamera());
  check('native mouse orbit/wheel zoom/reset position and target');
  await page.locator('#scene-engine-harness').screenshot({ path: 'test-results/scene-engine-desktop.png' });

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForFunction(() => {
      const h = window.__sceneHarness;
      return Math.abs(h.engine.camera.aspect - h.container.clientWidth / h.container.clientHeight) < 0.00001;
    });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.locator('#scene-engine-harness').screenshot({ path: `test-results/scene-engine-${width}.png` });
  }
  await page.evaluate(() => { window.__sceneHarness.container.style.height = '0px'; });
  await page.waitForFunction(() => window.__sceneHarness.records[0].frames.size === 0);
  await page.evaluate(() => { window.__sceneHarness.container.style.height = '360px'; });
  await page.waitForFunction(() => window.__sceneHarness.records[0].frames.size === 1);
  check('ResizeObserver desktop/390/320, aspect/no overflow, zero-size pause/resume');

  // Two real renderers: disposing A cannot stop or clear B.
  await page.evaluate(() => {
    const h = window.__sceneHarness, second = document.createElement('div');
    second.style.cssText = 'width:240px;height:180px'; h.section.append(second);
    h.second = h.mount(second); h.engine.dispose();
  });
  await page.waitForFunction(() => window.__sceneHarness.second.renders > 1);
  await page.evaluate(() => { const h = window.__sceneHarness; h.second.engine.dispose(); h.second.engine.dispose(); });
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => window.__sceneHarness.mountMain());
    await page.waitForFunction(() => window.__sceneHarness.records.at(-1).renders > 1);
    await page.evaluate(() => { window.__sceneHarness.engine.dispose(); window.__sceneHarness.engine.dispose(); });
  }
  const stopped = await page.evaluate(() => window.__sceneHarness.records.map((r) => r.renders));
  await settle();
  const disposed = await page.evaluate(() => {
    const h = window.__sceneHarness;
    return { renders: h.records.map((r) => r.renders), canvas: h.section.querySelectorAll('canvas').length,
      frames: h.records.map((r) => r.frames.size), listeners: window.__sceneListeners.map((r) => r.type),
      disposed: h.records.map((r) => [r.rendererDisposals, r.controlsDisposals, r.disconnects, r.geometryDisposals, r.materialDisposals, r.textureDisposals, r.renderer.info.memory.geometries, r.renderer.info.memory.textures]) };
  });
  assert.deepEqual(disposed.renders, stopped); assert.equal(disposed.canvas, 0);
  assert.ok(disposed.frames.every((n) => n === 0)); assert.deepEqual(disposed.listeners, []);
  assert.ok(disposed.disposed.every((values) => JSON.stringify(values) === JSON.stringify([1, 1, 1, 4, 4, 1, 0, 0])));
  check('five instances, >=3 remounts, two concurrent engines, no canvas/RAF/listener/GPU geometry residue');

  const failure = await page.evaluate(() => {
    const h = window.__sceneHarness;
    let code;
    try { h.createSceneEngine(h.container, {}, { createRenderer(canvas) { canvas.addEventListener('partial-init', () => {}); throw Error('injected init failure'); } }); }
    catch (error) { code = error.code; }
    return { code, canvases: h.container.querySelectorAll('canvas').length, listeners: window.__sceneListeners.length };
  });
  assert.deepEqual(failure, { code: 'INITIALIZATION_FAILED', canvases: 0, listeners: 0 });
  await page.evaluate(() => { window.__sceneHarness.mountMain(); window.__sceneHarness.records.at(-1).renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); });
  await page.waitForFunction(() => window.__sceneHarness.records.at(-1).errors.includes('WEBGL_CONTEXT_LOST'));
  assert.deepEqual(await page.evaluate(() => ({ canvas: window.__sceneHarness.container.querySelectorAll('canvas').length, listeners: window.__sceneListeners.length, frames: window.__sceneHarness.records.at(-1).frames.size })), { canvas: 0, listeners: 0, frames: 0 });
  // Real unsupported-WebGL path through the default factory, not the instrumented renderer.
  const noWebGL = await page.evaluate(() => {
    const h = window.__sceneHarness, original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) { return type === 'webgl2' ? null : original.call(this, type, ...args); };
    let code;
    try { h.createSceneEngine(h.container); } catch (error) { code = error.code; }
    finally { HTMLCanvasElement.prototype.getContext = original; }
    return { code, canvas: h.container.querySelectorAll('canvas').length, listeners: window.__sceneListeners.length };
  });
  assert.deepEqual(noWebGL, { code: 'WEBGL_UNAVAILABLE', canvas: 0, listeners: 0 });
  const defaultFactory = await page.evaluate(async () => {
    const h = window.__sceneHarness, engine = h.createSceneEngine(h.container);
    const mesh = new h.THREE.Mesh(new h.THREE.BoxGeometry(), new h.THREE.MeshStandardMaterial());
    engine.mountContent(mesh);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const webgl2 = h.container.querySelector('canvas').getContext('webgl2') instanceof WebGL2RenderingContext;
    engine.dispose();
    return { webgl2, canvases: h.container.querySelectorAll('canvas').length, listeners: window.__sceneListeners.length };
  });
  assert.deepEqual(defaultFactory, { webgl2: true, canvases: 0, listeners: 0 });
  check('partial init throw, actual context loss, WebGL unavailable: controlled errors and full teardown');

  await page.locator('[data-tool="forceps"]').click(); await page.locator('[data-target="onion"]').click();
  assert.equal(await page.locator('#lab-progress').getAttribute('value'), '1');
  assert.ok(!requests.some((url) => /\/api\/.*(attempt|action)/.test(url)));
  assert.ok(requests.every((url) => new URL(url).origin === new URL(base).origin));
  assert.deepEqual(errors, []);
  check('2D still works after 3D errors, zero attempt/action requests, same-origin, no unexpected console errors');

  // A mobile context with native CDP touch events and DPR=3 exercises the cap.
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  const touchPage = await mobile.newPage();
  touchPage.on('pageerror', (error) => errors.push(error.message));
  touchPage.on('console', (message) => { if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico')) errors.push(message.text()); });
  await touchPage.goto(`${base}/`); await touchPage.locator('#app[aria-busy="false"]').waitFor();
  await installSceneHarness(touchPage);
  await touchPage.waitForFunction(() => window.__sceneHarness.records[0].renders > 1);
  assert.equal(await touchPage.evaluate(() => window.__sceneHarness.records[0].renderer.getPixelRatio()), 2);
  const touchBox = await touchPage.locator('#scene-engine-container canvas').boundingBox();
  const session = await mobile.newCDPSession(touchPage);
  const x = touchBox.x + touchBox.width * 0.5, y = touchBox.y + 180;
  const p = (x, y, id = 0) => ({ x, y, id });
  const originalPosition = await touchPage.evaluate(() => window.__sceneHarness.engine.camera.position.toArray());
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p(x, y)] });
  for (let i = 1; i <= 8; i++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p(x + i * 8, y + i * 3)] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.notDeepEqual(await touchPage.evaluate(() => window.__sceneHarness.engine.camera.position.toArray()), originalPosition);
  const distance = await touchPage.evaluate(() => window.__sceneHarness.records[0].controls.getDistance());
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p(x - 30, y, 0), p(x + 30, y, 1)] });
  for (let i = 1; i <= 5; i++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p(x - 30 - i * 8, y, 0), p(x + 30 + i * 8, y, 1)] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.ok(await touchPage.evaluate(() => window.__sceneHarness.records[0].controls.getDistance()) < distance);
  await touchPage.getByRole('button', { name: 'Đặt lại góc nhìn', exact: true }).tap();
  await touchPage.locator('#scene-engine-harness').screenshot({ path: 'test-results/scene-engine-touch.png' });
  await touchPage.evaluate(() => window.__sceneHarness.engine.dispose());
  await mobile.close();
  assert.deepEqual(errors, []);
  check('native mobile touch rotate/pinch/reset, DPR3 capped at2');
  await writeFile('test-results/scene-engine-results.json', JSON.stringify({ browser: browser.version(), rendered, disposed, checks, errors }, null, 2));
  if (demo) {
    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.evaluate(() => { window.__sceneHarness.mountMain(); scrollTo(0, 0); });
    console.log(`Interactive harness at ${base}; close Chrome to finish. No permanent demo route.`);
    await new Promise((resolve) => browser.on('disconnected', resolve));
  }
} catch (error) { console.error(error); process.exitCode = 1; }
finally { await browser.close(); }
