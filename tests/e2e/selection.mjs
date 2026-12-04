import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { installSelectionHarness } from './selection-fixture.mjs';

const { chromium } = await import(process.env.BIOLAB_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5058';
const checks = [], errors = [], requests = [], results = [];
const check = (name) => { checks.push(name); console.log('PASS ' + name); };
const settle = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const state = (page) => page.evaluate(() => window.__selectionHarness.selection.getState());
const point = (page, id) => page.evaluate((key) => window.__selectionHarness.pointFor(key), id);
async function open(mobile = false) {
  const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 950 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.text()); });
  page.on('request', (r) => requests.push({ url: r.url(), method: r.method() }));
  await page.goto(`${base}/#/lab/onion-epidermis`); await page.locator('.sim-workbench').waitFor();
  await page.waitForFunction(() => document.querySelector('.simulation-placeholder')?.getAttribute('aria-busy') === 'false');
  await installSelectionHarness(page); await settle(page);
  return { context, page };
}
async function click(page, id, touch = false) {
  const p = await point(page, id);
  if (touch) await page.touchscreen.tap(p.x, p.y); else await page.mouse.click(p.x, p.y);
  assert.equal((await state(page)).selectedId, id);
}
await mkdir('test-results', { recursive: true });
try {
  const { page, context } = await open();
  const business = await page.locator('.simulation-placeholder').textContent(), marker = requests.length;
  const p = await point(page, 'microscope'); await page.mouse.move(p.x, p.y);
  assert.equal(await page.evaluate(() => window.__selectionHarness.selection.getHoverId()), 'microscope');
  assert.match(await page.locator('#selection-status').textContent(), /Kính hiển vi/);
  await click(page, 'microscope'); await click(page, 'microscope'); await click(page, 'glass-slide');
  assert.deepEqual(await page.evaluate(() => window.__selectionHarness.events.map((e) => e.objectId)), ['microscope', 'glass-slide']);
  check('hover and native mouse select two real tools by child meshes; repeated select emits once; metadata labels');

  const events = await page.evaluate(() => window.__selectionHarness.events.length);
  const canvas = await page.locator('#selection-harness canvas').boundingBox();
  const beforeCamera = await page.evaluate(() => window.__selectionHarness.engine.camera.position.toArray());
  await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + canvas.height / 2);
  await page.mouse.down(); await page.mouse.move(canvas.x + canvas.width / 2 + 80, canvas.y + canvas.height / 2 + 25, { steps: 8 }); await page.mouse.up();
  assert.equal(await page.evaluate(() => window.__selectionHarness.events.length), events);
  assert.notDeepEqual(await page.evaluate(() => window.__selectionHarness.engine.camera.position.toArray()), beforeCamera);
  await click(page, 'microscope'); await click(page, 'glass-slide');
  await page.mouse.wheel(0, -100); await settle(page); await click(page, 'microscope');
  check('native orbit/zoom do not select; selecting real tools works again from changed camera angles');

  await page.setViewportSize({ width: 1000, height: 850 }); await settle(page);
  await page.evaluate(() => { window.__selectionHarness.section.style.marginTop = '60px'; });
  await click(page, 'glass-slide');
  const resizedCanvas = await page.locator('#selection-harness canvas').boundingBox();
  await page.mouse.click(resizedCanvas.x + 8, resizedCanvas.y + 8); // sky/background
  assert.equal((await state(page)).selectedId, null);
  await click(page, 'microscope');
  await page.locator('#selection-harness canvas').press('Escape'); assert.equal((await state(page)).selectedId, null);
  check('canvas offset/resize, background deselect and Escape cancel restore selection feedback');

  const interactionChecks = await page.evaluate(() => {
    const h = window.__selectionHarness, e = h.selection;
    const p = h.pointFor('glass-slide'); h.disabled.add('glass-slide');
    const disabled = e.pick(p.x, p.y); h.disabled.clear();
    const root = h.content.registry.get('glass-slide').object; root.visible = false;
    const hidden = e.pick(p.x, p.y); root.visible = true;
    const before = h.listeners.length;
    for (let i = 0; i < 10; i++) { e.reset(); e.unmount(); if (h.listeners.length) throw Error('listener leak'); h.mount(); }
    return { disabled, hidden, listeners: h.listeners.length, before, stable: h.materialsStable(), controls: h.controls.enabled };
  });
  assert.equal(interactionChecks.disabled, null); assert.notEqual(interactionChecks.hidden?.objectId, 'glass-slide');
  assert.equal(interactionChecks.listeners, interactionChecks.before); assert.equal(interactionChecks.stable, true); assert.equal(interactionChecks.controls, true);
  assert.equal(await page.locator('.simulation-placeholder').textContent(), business);
  assert.deepEqual(requests.slice(marker), []);
  await click(page, 'glass-slide'); await settle(page);
  await page.screenshot({ path: 'test-results/selection-desktop.png' });
  check('hidden/disabled guards,10remount cycles, exact listener count, materials stable, domain unchanged, zero interaction IO');

  await page.evaluate(() => { location.hash = '#/experiments'; });
  await page.waitForFunction(() => window.__selectionHarness.selection.getState().disposed);
  const cleanup = await page.evaluate(() => {
    const h = window.__selectionHarness; h.leaveLab();
    return { listeners: h.listeners.length, frames: h.frames.size, counts: h.counts, helpers: h.helpers.size,
      expected: h.expected, canvas: document.querySelectorAll('#selection-harness canvas').length,
      materialsStable: h.materialsStable(), memory: h.renderer.info.memory };
  });
  assert.equal(cleanup.listeners + cleanup.frames + cleanup.canvas, 0);
  assert.equal(cleanup.counts.rendererDisposals, 1); assert.equal(cleanup.counts.controlsDisposals, 1);
  assert.equal(cleanup.counts.modelGeometryDisposals, cleanup.expected.geometry); assert.equal(cleanup.counts.modelMaterialDisposals, cleanup.expected.materials);
  assert.equal(cleanup.counts.helperGeometryDisposals, cleanup.helpers); assert.equal(cleanup.counts.helperMaterialDisposals, cleanup.helpers);
  assert.equal(cleanup.materialsStable, true); results.push({ mode: 'desktop', interactionChecks, cleanup });
  await installSelectionHarness(page); await click(page, 'microscope');
  await page.evaluate(() => {
    const h = window.__selectionHarness;
    h.renderer.getContext().getExtension('WEBGL_lose_context').loseContext();
  });
  await page.waitForFunction(() => window.__selectionHarness.selection.getState().disposed);
  const contextLoss = await page.evaluate(() => ({ listeners: window.__selectionHarness.listeners.length,
    frames: window.__selectionHarness.frames.size, helpers: window.__selectionHarness.engine.scene.getObjectByName('selection-feedback')?.children.length ?? 0 }));
  assert.deepEqual(contextLoss, { listeners: 0, frames: 0, helpers: 0 });
  await page.evaluate(() => window.__selectionHarness.leaveLab()); await context.close();
  check('route departure disposes own helpers/listeners/RAF and owner GPU once; returning scene selects again');
  check('native WebGL context loss terminates selection session and removes all owned listeners/helpers');

  const mobile = await open(true); await click(mobile.page, 'microscope', true); await click(mobile.page, 'glass-slide', true);
  const mobileEvents = await mobile.page.evaluate(() => window.__selectionHarness.events.length);
  const box = await mobile.page.locator('#selection-harness canvas').boundingBox();
  const cdp = await mobile.context.newCDPSession(mobile.page);
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 45, y: y + 20 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x - 30, y }, { x: x + 30, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 45, y }, { x: x + 45, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await mobile.page.evaluate(() => window.__selectionHarness.events.length), mobileEvents);
  await click(mobile.page, 'microscope', true); await click(mobile.page, 'glass-slide', true); await settle(mobile.page);
  await mobile.page.screenshot({ path: 'test-results/selection-mobile.png' });
  await mobile.page.evaluate(() => window.__selectionHarness.leaveLab()); await mobile.context.close();
  check('native mobile touch tap selects two real tools; one-finger orbit and pinch never select; tap after gestures works');
  assert.deepEqual(errors, []); assert.equal(requests.some((r) => r.method !== 'GET' || /\/api\/attempt/.test(r.url)), false);
  await writeFile('test-results/selection-results.json', JSON.stringify({ browser: await browser.version(), checks, results, errors, requests }, null, 2));
} finally { await browser.close(); }
