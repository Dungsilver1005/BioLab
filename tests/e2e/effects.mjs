import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { installEffectsHarness } from './effects-fixture.mjs';

const { chromium } = await import(process.env.BIOLAB_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5063';
const checks = [], errors = [], requests = [], results = [];
const check = (name) => { checks.push(name); console.log('PASS ' + name); };
const settle = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const state = (page) => page.evaluate(() => window.__effectsHarness.controller().getState());
const finish = (page) => page.waitForFunction(() => !window.__effectsHarness.controller().getState().active);
async function open(mobile = false, reduced = false) {
  const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 1000 } : { width: 1280, height: 1200 },
    ...(mobile ? { isMobile: true, hasTouch: true } : {}), reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.text()); });
  page.on('request', (r) => requests.push({ url: r.url(), method: r.method() }));
  await page.goto(`${base}/#/lab/onion-epidermis`); await page.locator('.sim-workbench').waitFor();
  await page.waitForFunction(() => document.querySelector('.simulation-placeholder')?.getAttribute('aria-busy') === 'false');
  await installEffectsHarness(page); await settle(page);
  return { context, page };
}
const play = (page, index) => page.evaluate((i) => window.__effectsHarness.playIndex(i), index);
async function geometry(page) {
  return page.evaluate(async () => {
    const h = window.__selectionHarness, { THREE } = await import('/vendor/three.js');
    const get = (id) => h.content.registry.get(id).object, position = (id) => get(id).getWorldPosition(new THREE.Vector3());
    const target = (id, name, offset = [0, 0, 0]) => get(id).getObjectByName(`anchor:${name}`).localToWorld(new THREE.Vector3(...offset));
    return { sample: position('onion-sample').distanceTo(target('glass-slide', 'sample')),
      cover: position('cover-slip').distanceTo(target('glass-slide', 'sample', [0, .08, 0])),
      slide: position('glass-slide').distanceTo(target('microscope', 'stage')),
      water: h.engine.scene.getObjectByName('illustrative-water')?.visible,
      drop: h.engine.scene.getObjectByName('illustrative-drop')?.visible, frames: h.frames.size,
      sampleVisible: get('onion-sample').visible, drawCalls: h.renderer.info.render.calls };
  });
}
await mkdir('test-results', { recursive: true });
try {
  const { page, context } = await open();
  const business = await page.locator('.simulation-placeholder').textContent(), marker = requests.length;
  assert.match(await page.locator('#effects-controls').textContent(), /KẾT QUẢ FIXTURE/);
  assert.equal((await geometry(page)).sampleVisible, false);
  await page.locator('[data-effect=error]').click();
  assert.equal(await page.locator('#effects-status').getAttribute('data-kind'), 'error');
  assert.match(await page.locator('#effects-status').textContent(), /chưa đúng bước/);
  assert.equal((await geometry(page)).water, false); await finish(page);
  for (const key of ['peel', 'sample', 'water', 'cover', 'mount']) {
    await page.locator(`[data-effect=${key}]`).click();
    assert.equal(await page.locator('#effects-status').getAttribute('data-kind'), 'success');
    if (key === 'water') {
      await page.waitForFunction(() => window.__selectionHarness.engine.scene.getObjectByName('illustrative-drop')?.visible);
      await page.screenshot({ path: 'test-results/effects-water-desktop.png' });
    }
    await finish(page);
  }
  const assembled = await geometry(page); assert.ok(assembled.sample < 1e-7 && assembled.cover < 1e-7 && assembled.slide < 1e-7);
  assert.equal(assembled.water, true); assert.equal(assembled.drop, false); assert.equal(assembled.frames, 1);
  await page.locator('[data-effect=observe]').click(); await finish(page);
  assert.match(await page.locator('#effects-caption').textContent(), /40×.*400×.*Đã lấy nét/);
  await page.screenshot({ path: 'test-results/effects-complete-desktop.png' });
  check('clearly labelled fixture success/error and five main pilot effects use native controls; assembly anchors exact; supplied observation caption40x/400x; one existing RAF');

  await page.locator('[data-effect=reset]').click(); await play(page, 4);
  const notices = await page.evaluate(() => window.__effectsHarness.feedback.length);
  assert.equal(await play(page, 4), false); assert.equal(await page.evaluate(() => window.__effectsHarness.feedback.length), notices);
  await play(page, 5); await play(page, 6); await finish(page); assert.equal((await geometry(page)).water, true);
  await page.locator('[data-effect=reset]').click(); assert.equal((await geometry(page)).water, false);
  await play(page, 4); await page.locator('[data-effect=cancel]').click(); assert.equal((await state(page)).active, false);
  for (let i = 0; i < 10; i++) {
    await page.locator('[data-effect=reset]').click(); await play(page, 4);
    await page.locator('[data-effect="2d"]').click(); assert.equal((await state(page)).disposed, true);
    assert.equal(await page.evaluate(() => window.__effectsHarness.latePlay()), false);
    await page.locator('[data-effect="3d"]').click(); assert.equal((await state(page)).active, false);
  }
  await page.evaluate(() => { const h = window.__effectsHarness; h.controller().syncFromState(h.events[7]); });
  assert.ok((await geometry(page)).sample < 1e-7 && (await geometry(page)).cover < 1e-7);
  assert.equal((await state(page)).active, false);
  const modelDisposals = await page.evaluate(() => window.__selectionHarness.counts.modelGeometryDisposals + window.__selectionHarness.counts.modelMaterialDisposals);
  assert.equal(modelDisposals, 0); assert.equal(await page.locator('.simulation-placeholder').textContent(), business);
  assert.deepEqual(requests.slice(marker), []);
  check('latest wins, duplicate event suppressed, cancel/reset/resume and10mode cycles rebuild without replay; late callbacks inert; borrowed GPU alive; zero IO/domain changes');

  await page.locator('[data-effect=reset]').click(); await play(page, 4);
  await page.evaluate(() => { location.hash = '#/experiments'; });
  await page.waitForFunction(() => window.__effectsHarness.controller().getState().disposed && window.__selectionHarness.selection.getState().disposed);
  const cleanup = await page.evaluate(() => {
    const e = window.__effectsHarness, h = window.__selectionHarness;
    return { effectResources: e.resources.size, counts: e.counts, effectListeners: e.listeners(), listeners: h.listeners.length,
      frames: h.frames.size, canvas: h.section.querySelectorAll('canvas').length, owner: h.counts, expected: h.expected,
      stable: h.materialsStable(), memory: h.renderer.info.memory };
  });
  assert.equal(cleanup.counts.geometry, cleanup.effectResources); assert.equal(cleanup.counts.material, cleanup.effectResources);
  assert.equal(cleanup.effectListeners + cleanup.listeners + cleanup.frames + cleanup.canvas, 0);
  assert.equal(cleanup.owner.modelGeometryDisposals, cleanup.expected.geometry); assert.equal(cleanup.owner.modelMaterialDisposals, cleanup.expected.materials);
  assert.equal(cleanup.memory.geometries, 0); assert.equal(cleanup.memory.textures, 0); assert.equal(cleanup.stable, true); results.push({ mode: 'desktop', assembled, cleanup });
  check('route departure mid-animation disposes effects before scene; own GPU resources exactly once; borrowed owner disposes once; all listeners/RAF/canvas/GPU0');
  await context.close();

  const mobile = await open(true, true), mp = mobile.page;
  for (const key of ['peel', 'sample', 'water', 'cover', 'mount', 'observe']) {
    await mp.locator(`[data-effect=${key}]`).tap(); assert.equal((await state(mp)).active, false);
  }
  const mobileGeometry = await geometry(mp); assert.ok(mobileGeometry.sample < 1e-7 && mobileGeometry.cover < 1e-7 && mobileGeometry.slide < 1e-7);
  assert.equal(mobileGeometry.drop, false); await mp.locator('#selection-harness').screenshot({ path: 'test-results/effects-mobile.png' });
  await mp.emulateMedia({ reducedMotion: 'no-preference' }); await mp.locator('[data-effect=reset]').tap(); await play(mp, 4);
  await mp.emulateMedia({ reducedMotion: 'reduce' }); await finish(mp);
  await mp.emulateMedia({ reducedMotion: 'no-preference' }); await play(mp, 5);
  await mp.evaluate(() => { const h = window.__selectionHarness; h.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); });
  await mp.waitForFunction(() => window.__effectsHarness.controller().getState().disposed);
  assert.equal(await play(mp, 6), false);
  assert.equal(await mp.evaluate(() => window.__effectsHarness.listeners() + window.__selectionHarness.listeners.length + window.__selectionHarness.frames.size), 0);
  check('native mobile touch fixture controls, reduced-motion instant final state and live preference change; real WebGL context loss cancels active tween and late play');
  await mobile.context.close();
  assert.deepEqual(errors, []); assert.ok(requests.every((r) => r.method === 'GET' && r.url.startsWith(base)));
  console.log(JSON.stringify({ checks: checks.length, requests: requests.length, errors: errors.length }));
} finally {
  await writeFile('test-results/effects-results.json', JSON.stringify({ checks, errors, requests, results }, null, 2));
  await browser.close();
}
