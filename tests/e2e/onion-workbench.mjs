import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { installWorkbenchHarness } from './onion-workbench-fixture.mjs';

const modulePath = process.env.BIOLAB_PLAYWRIGHT_MODULE;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
const demo = process.argv.includes('--demo');
const browser = await chromium.launch({ headless: !demo, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5000';
const context = await browser.newContext({ viewport: { width: 1280, height: 1050 } });
const page = await context.newPage(), errors = [], requests = [], checks = [];
function observe(page) {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.text()); });
  page.on('request', (r) => requests.push(r.url()));
}
observe(page);
const check = (name) => { checks.push(name); console.log(`PASS ${name}`); };
const ready = (p) => p.waitForFunction(() => window.__workbench.current.renders >= 2);
const position = (p) => p.evaluate(() => window.__workbench.current.engine.camera.position.toArray());
const settle = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
async function assertFullView(p) {
  const result = await p.evaluate(() => {
    const { current, THREE } = window.__workbench, { camera } = current.engine;
    const b = new THREE.Box3().setFromObject(current.root), points = [];
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) points.push(new THREE.Vector3(x, y, z).project(camera).toArray());
    return { points, overflow: document.documentElement.scrollWidth > innerWidth };
  });
  assert.equal(result.overflow, false);
  assert.ok(result.points.every(([x, y, z]) => Math.abs(x) < 0.95 && Math.abs(y) < 0.95 && Math.abs(z) < 1));
}
async function trackListeners(p) {
  await p.evaluate(() => {
    const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener, active = [];
    EventTarget.prototype.addEventListener = function (type, fn, options) {
      const capture = typeof options === 'boolean' ? options : !!options?.capture;
      const owned = /\/vendor\/three\.js|\/js\/simulation3d\/core\/scene-engine\.js/.test(new Error().stack);
      if (owned && (this instanceof HTMLCanvasElement || this === document || this === window) && !active.some((r) => r.target === this && r.type === type && r.fn === fn && r.capture === capture)) active.push({ target: this, type, fn, capture });
      return add.call(this, type, fn, options);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, options) {
      const capture = typeof options === 'boolean' ? options : !!options?.capture;
      const i = active.findIndex((r) => r.target === this && r.type === type && r.fn === fn && r.capture === capture);
      if (i >= 0) active.splice(i, 1);
      return remove.call(this, type, fn, options);
    };
    window.__workbenchListeners = active;
  });
}
async function cleanup(p) {
  await p.evaluate(() => { const r = window.__workbench.current; r.engine.dispose(); r.engine.dispose(); });
  const before = await p.evaluate(() => window.__workbench.records.map((r) => r.renders));
  await settle(p);
  const data = await p.evaluate(() => ({
    renders: window.__workbench.records.map((r) => r.renders),
    canvas: window.__workbench.container.querySelectorAll('canvas').length,
    listeners: window.__workbenchListeners.length,
    records: window.__workbench.records.map((r) => ({ frames: r.frames.size, geometryCount: r.geometryCount, materialCount: r.materialCount,
      geometryDisposals: r.geometryDisposals, materialDisposals: r.materialDisposals, errors: r.errors,
      memory: { ...r.renderer.info.memory } })),
  }));
  assert.deepEqual(data.renders, before); assert.equal(data.canvas, 0); assert.equal(data.listeners, 0);
  for (const r of data.records) {
    assert.equal(r.frames, 0); assert.equal(r.geometryDisposals, r.geometryCount); assert.equal(r.materialDisposals, r.materialCount);
    assert.equal(r.memory.geometries, 0); assert.equal(r.memory.textures, 0); assert.deepEqual(r.errors, []);
  }
  return data;
}
await mkdir('test-results', { recursive: true });
try {
  await page.goto(`${base}/#/lab/onion-epidermis`); await page.locator('.sim-workbench').waitFor();
  assert.ok(!requests.some((url) => /\/simulation3d\/|\/vendor\/three\.js/.test(url)));
  await trackListeners(page); await installWorkbenchHarness(page); await ready(page);
  const rendered = await page.evaluate(() => {
    const { current } = window.__workbench, r = current.renderer;
    return { webgl2: r.getContext() instanceof WebGL2RenderingContext, calls: r.info.render.calls, triangles: r.info.render.triangles,
      assets: [...current.renderedAssets], registry: [...current.registry.keys()], geometries: current.geometryCount, materials: current.materialCount };
  });
  assert.equal(rendered.webgl2, true); assert.equal(rendered.registry.length, 7);
  assert.deepEqual([...rendered.assets].sort(), [...rendered.registry].sort());
  assert.ok(rendered.calls > 20 && rendered.calls < 150); assert.ok(rendered.triangles > 1000 && rendered.triangles < 15000);
  await assertFullView(page);
  await page.locator('#onion-workbench-harness').screenshot({ path: 'test-results/onion-workbench-desktop.png' });
  check('real WebGL2 draws all seven models, complete reset view and bounded geometry');

  const initial = await position(page), canvas = page.locator('#onion-workbench-container canvas'), b = await canvas.boundingBox();
  await page.mouse.move(b.x + b.width * 0.45, b.y + b.height * 0.5); await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.62, b.y + b.height * 0.62, { steps: 12 }); await page.mouse.up();
  assert.notDeepEqual(await position(page), initial);
  const distance = await page.evaluate(() => window.__workbench.current.controls.getDistance());
  await page.mouse.wheel(0, -450); await settle(page);
  assert.ok(await page.evaluate(() => window.__workbench.current.controls.getDistance()) < distance);
  await page.getByRole('button', { name: 'Đặt lại góc nhìn', exact: true }).click();
  assert.deepEqual(await position(page), initial); await assertFullView(page);
  await page.getByRole('button', { name: 'Cận cảnh dụng cụ', exact: true }).click(); await settle(page);
  await page.locator('#onion-workbench-harness').screenshot({ path: 'test-results/onion-workbench-tools.png' });
  await page.getByRole('button', { name: 'Cận cảnh kính', exact: true }).click(); await settle(page);
  await page.locator('#onion-workbench-harness').screenshot({ path: 'test-results/onion-workbench-microscope.png' });
  await page.getByRole('button', { name: 'Đặt lại góc nhìn', exact: true }).click();
  check('native mouse rotate/wheel zoom/reset, close-up tools and microscope screenshots');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.waitForFunction(() => Math.abs(window.__workbench.current.engine.camera.aspect - 1) < 1e-5);
    await settle(page); await assertFullView(page);
    await page.locator('#onion-workbench-harness').screenshot({ path: `test-results/onion-workbench-${width}.png` });
  }
  check('390/320 responsive square canvas keeps entire bench visible with unchanged P03 camera');
  for (let i = 0; i < 3; i++) {
    await cleanup(page);
    await page.evaluate(() => window.__workbench.mountMain()); await ready(page);
    assert.equal(await page.locator('#onion-workbench-container canvas').count(), 1);
  }
  const disposed = await cleanup(page);
  assert.equal(disposed.records.length, 4);
  check('three dispose/recreate cycles render; four roots dispose every resource once, RAF/listeners/canvas/memory zero');

  await page.locator('[data-tool="forceps"]').click(); await page.locator('[data-target="onion"]').click();
  assert.equal(await page.locator('#lab-progress').getAttribute('value'), '1');
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  const mp = await mobile.newPage(); observe(mp);
  await mp.goto(`${base}/`); await mp.locator('#app[aria-busy="false"]').waitFor();
  await trackListeners(mp); await installWorkbenchHarness(mp); await ready(mp); await assertFullView(mp);
  assert.equal(await mp.evaluate(() => window.__workbench.current.renderer.getPixelRatio()), 2);
  const mb = await mp.locator('#onion-workbench-container canvas').boundingBox(), session = await mobile.newCDPSession(mp);
  const x = mb.x + mb.width / 2, y = mb.y + mb.height / 2, p = (x, y, id = 0) => ({ x, y, id });
  const mobileInitial = await position(mp);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p(x, y)] });
  for (let i = 1; i <= 8; i++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p(x + i * 6, y + i * 2)] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.notDeepEqual(await position(mp), mobileInitial);
  const mobileDistance = await mp.evaluate(() => window.__workbench.current.controls.getDistance());
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p(x - 25, y, 0), p(x + 25, y, 1)] });
  for (let i = 1; i <= 5; i++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p(x - 25 - i * 7, y, 0), p(x + 25 + i * 7, y, 1)] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.ok(await mp.evaluate(() => window.__workbench.current.controls.getDistance()) < mobileDistance);
  await mp.getByRole('button', { name: 'Đặt lại góc nhìn', exact: true }).tap();
  assert.deepEqual(await position(mp), mobileInitial); await assertFullView(mp); await settle(mp);
  await mp.locator('#onion-workbench-harness').screenshot({ path: 'test-results/onion-workbench-mobile.png' });
  const mobileDisposed = await cleanup(mp); await mobile.close();
  check('mobile native touch rotate/pinch/reset; full view/DPR2/cleanup and screenshot');
  assert.deepEqual(errors, []);
  assert.ok(requests.every((url) => new URL(url).origin === new URL(base).origin));
  assert.ok(!requests.some((url) => /\/api\/.*(attempt|action)/.test(url)));
  check('zero console/page errors, same-origin only, zero attempt/action calls; 2D works after cleanup');
  await writeFile('test-results/onion-workbench-results.json', JSON.stringify({ browser: browser.version(), rendered, disposed, mobileDisposed, checks, errors }, null, 2));
  if (demo) {
    await page.setViewportSize({ width: 1280, height: 1050 });
    await page.evaluate(() => { window.__workbench.mountMain(); scrollTo(0, 0); });
    console.log(`Viewer ready at ${base}. Close Chrome to finish. Test-only harness, no permanent demo route.`);
    await new Promise((resolve) => browser.on('disconnected', resolve));
  }
} catch (e) { console.error(e); process.exitCode = 1; }
finally { await browser.close(); }
