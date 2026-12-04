import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { installSelectionHarness } from './selection-fixture.mjs';

const { chromium } = await import(process.env.BIOLAB_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5059';
const checks = [], errors = [], requests = [], results = [];
const check = (name) => { checks.push(name); console.log('PASS ' + name); };
const settle = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const point = (page, id = 'glass-slide') => page.evaluate((key) => window.__selectionHarness.pointFor(key), id);
const phase = (page) => page.evaluate(() => window.__selectionHarness.selection.getState().phase);
const transform = (page, id = 'glass-slide') => page.evaluate((key) => {
  const o = window.__selectionHarness.content.registry.get(key).object;
  return { position: o.position.toArray(), quaternion: o.quaternion.toArray(), scale: o.scale.toArray() };
}, id);
async function open(mobile = false) {
  const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 950 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.text()); });
  page.on('request', (r) => requests.push({ url: r.url(), method: r.method() }));
  await page.goto(`${base}/#/lab/onion-epidermis`); await page.locator('.sim-workbench').waitFor();
  await page.waitForFunction(() => document.querySelector('.simulation-placeholder')?.getAttribute('aria-busy') === 'false');
  await installSelectionHarness(page, { drag: true }); await settle(page);
  await page.evaluate(async () => { window.__dragThree = (await import('/vendor/three.js')).THREE; });
  return { context, page };
}
async function begin(page) {
  const p = await point(page); await page.mouse.move(p.x, p.y); await page.mouse.down(); return p;
}
async function moving(page) {
  const p = await begin(page); await page.mouse.move(p.x + 45, p.y - 12, { steps: 6 }); assert.equal(await phase(page), 'dragging'); return p;
}
const dropCount = (page) => page.evaluate(() => window.__selectionHarness.candidates.length);
const bounded = (page) => page.evaluate(() => {
  const h = window.__selectionHarness, b = new window.__dragThree.Box3().setFromObject(h.content.registry.get('glass-slide').object);
  return b.min.x >= -3.4 - 1e-6 && b.max.x <= 3.4 + 1e-6 && b.min.z >= -2.3 - 1e-6 && b.max.z <= 2.3 + 1e-6 && b.min.y >= -1e-6;
});
await mkdir('test-results', { recursive: true });
try {
  const { page, context } = await open();
  const business = await page.locator('.simulation-placeholder').textContent(), marker = requests.length;
  const original = await transform(page), fixed = await transform(page, 'microscope');
  let p = await point(page, 'microscope'); await page.mouse.click(p.x, p.y);
  assert.equal(await page.evaluate(() => window.__selectionHarness.selection.getState().selectedId), 'microscope');
  await page.mouse.down(); assert.equal(await page.evaluate(() => window.__selectionHarness.controls.enabled), true);
  await page.mouse.move(p.x + 50, p.y + 15, { steps: 8 }); await page.mouse.up();
  assert.deepEqual(await transform(page, 'microscope'), fixed); assert.equal(await dropCount(page), 0);
  await page.evaluate(() => window.__selectionHarness.engine.resetCamera());
  check('native fixed microscope remains selectable; movement orbits camera without dragging model');

  const camera = await page.evaluate(() => window.__selectionHarness.engine.camera.position.toArray());
  p = await begin(page); assert.deepEqual(await transform(page), original);
  assert.equal(await page.evaluate(() => window.__selectionHarness.controls.enabled), false);
  await page.mouse.move(p.x + 3, p.y); assert.notEqual(await phase(page), 'dragging'); assert.deepEqual(await transform(page), original);
  await page.mouse.move(p.x + 45, p.y - 12, { steps: 8 }); assert.equal(await phase(page), 'dragging');
  assert.notDeepEqual(await transform(page), original); assert.equal(await bounded(page), true);
  assert.deepEqual(await page.evaluate(() => window.__selectionHarness.engine.camera.position.toArray()), camera);
  await page.screenshot({ path: 'test-results/drag-desktop.png' });
  await page.mouse.up(); assert.equal(await dropCount(page), 1); assert.deepEqual(await transform(page), original);
  assert.equal(await page.evaluate(() => window.__selectionHarness.controls.enabled), true);
  await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, button: 0 })));
  assert.equal(await dropCount(page), 1);
  check('native movable slide keeps grab offset/threshold, locks orbit, yields one frozen candidate and rolls back');

  await moving(page);
  const box = await page.locator('#selection-harness canvas').boundingBox();
  await page.mouse.move(box.x - 70, box.y + box.height + 35, { steps: 8 }); assert.equal(await bounded(page), true);
  await page.mouse.up();
  const outside = await page.evaluate(() => window.__selectionHarness.candidates.at(-1));
  assert.equal(outside.insideCanvas, false); assert.equal(outside.clamped, true); assert.deepEqual(await transform(page), original);
  check('native pointer capture follows outside canvas; full footprint clamped; outside candidate is unaccepted and rolled back');

  for (let angle = 0; angle < 2; angle++) {
    p = await point(page, 'microscope'); await page.mouse.move(p.x, p.y); await page.mouse.down();
    await page.mouse.move(p.x + 25, p.y + 10, { steps: 5 }); await page.mouse.up();
    await moving(page); await page.mouse.up(); assert.deepEqual(await transform(page), original);
  }
  await moving(page); await page.setViewportSize({ width: 1000, height: 850 }); await settle(page);
  const resized = await page.locator('#selection-harness canvas').boundingBox();
  await page.mouse.move(resized.x + resized.width * .55, resized.y + resized.height * .65, { steps: 4 });
  assert.equal(await bounded(page), true); await page.mouse.up(); assert.deepEqual(await transform(page), original);
  check('drag remains bounded at multiple camera angles and after native canvas resize');

  for (const reason of ['escape', 'blur', 'pointercancel', 'captureloss']) {
    await moving(page); const before = await dropCount(page);
    if (reason === 'escape') await page.locator('#selection-harness canvas').press('Escape');
    if (reason === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    if (reason === 'pointercancel') await page.evaluate(() => window.__selectionHarness.canvas.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true })));
    if (reason === 'captureloss') {
      await page.evaluate(() => window.__selectionHarness.canvas.releasePointerCapture(1));
      await page.mouse.move(resized.x + resized.width / 2, resized.y + resized.height / 2);
    }
    await page.mouse.up(); assert.equal(await phase(page), 'idle'); assert.equal(await dropCount(page), before);
    assert.deepEqual(await transform(page), original); assert.equal(await page.evaluate(() => window.__selectionHarness.controls.enabled), true);
  }
  await moving(page); await page.evaluate(() => window.__selectionHarness.selection.unmount()); await page.mouse.up();
  assert.deepEqual(await transform(page), original); assert.equal(await page.evaluate(() => window.__selectionHarness.listeners.length), 0);
  await page.evaluate(() => window.__selectionHarness.mount());
  for (let i = 0; i < 3; i++) { await moving(page); await page.mouse.up(); await page.evaluate(() => { const h = window.__selectionHarness; h.selection.unmount(); h.mount(); }); }
  assert.equal(await page.evaluate(() => window.__selectionHarness.listeners.length), 16);
  assert.equal(await page.locator('.simulation-placeholder').textContent(), business);
  assert.deepEqual(requests.slice(marker), []);
  check('Escape/blur/pointercancel/capture loss/mode change cancel safely; remount listeners stable; zero interaction IO/domain changes');

  await moving(page); const countBeforeRoute = await dropCount(page);
  await page.evaluate(() => { location.hash = '#/experiments'; });
  await page.waitForFunction(() => window.__selectionHarness.selection.getState().disposed); await page.mouse.up();
  assert.equal(await dropCount(page), countBeforeRoute); assert.deepEqual(await transform(page), original);
  const cleanup = await page.evaluate(() => {
    const h = window.__selectionHarness; h.leaveLab();
    return { listeners: h.listeners.length, frames: h.frames.size, counts: h.counts, helpers: h.helpers.size, expected: h.expected,
      canvas: document.querySelectorAll('#selection-harness canvas').length, controls: h.controls.enabled, materialStable: h.materialsStable(), memory: h.renderer.info.memory };
  });
  assert.equal(cleanup.listeners + cleanup.frames + cleanup.canvas, 0); assert.equal(cleanup.controls, true);
  assert.equal(cleanup.counts.rendererDisposals, 1); assert.equal(cleanup.counts.controlsDisposals, 1);
  assert.equal(cleanup.counts.modelGeometryDisposals, cleanup.expected.geometry); assert.equal(cleanup.counts.modelMaterialDisposals, cleanup.expected.materials);
  assert.equal(cleanup.counts.helperGeometryDisposals, cleanup.helpers); assert.equal(cleanup.counts.helperMaterialDisposals, cleanup.helpers);
  assert.equal(cleanup.materialStable, true); results.push({ mode: 'desktop', outside, cleanup });
  await installSelectionHarness(page, { drag: true }); await moving(page);
  await page.evaluate(() => window.__selectionHarness.renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
  await page.waitForFunction(() => window.__selectionHarness.selection.getState().disposed);
  assert.equal(await page.evaluate(() => window.__selectionHarness.listeners.length), 0); assert.deepEqual(await transform(page), original);
  await page.evaluate(() => window.__selectionHarness.leaveLab()); await context.close();
  check('route departure and native WebGL context loss during drag roll back and clean listeners/capture/GPU; late up never drops');

  const mobile = await open(true), cdp = await mobile.context.newCDPSession(mobile.page);
  const mobileOriginal = await transform(mobile.page);
  p = await point(mobile.page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.x + 35, y: p.y - 15 }] });
  assert.equal(await phase(mobile.page), 'dragging'); assert.equal(await bounded(mobile.page), true);
  await mobile.page.screenshot({ path: 'test-results/drag-mobile.png' });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await dropCount(mobile.page), 1); assert.deepEqual(await transform(mobile.page), mobileOriginal);
  p = await point(mobile.page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.x + 25, y: p.y - 10 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x + 25, y: p.y - 10 }, { x: p.x + 70, y: p.y + 5 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await dropCount(mobile.page), 1); assert.deepEqual(await transform(mobile.page), mobileOriginal);
  assert.equal(await mobile.page.evaluate(() => window.__selectionHarness.controls.enabled), true);
  await mobile.page.evaluate(() => window.__selectionHarness.leaveLab()); await mobile.context.close();
  check('native touch drags movable slide/drop/rollback; second touch cancels active drag without extra candidate');

  assert.deepEqual(errors, []); assert.equal(requests.some((r) => r.method !== 'GET' || /\/api\/attempt/.test(r.url)), false);
  assert.equal(requests.some((r) => new URL(r.url).origin !== new URL(base).origin), false);
  await writeFile('test-results/drag-results.json', JSON.stringify({ browser: await browser.version(), checks, results, errors, requests }, null, 2));
} finally { await browser.close(); }
