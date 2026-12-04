import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { observePreview } from './lab-modes-fixture.mjs';

const { chromium } = await import(process.env.BIOLAB_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5056';
const catalog = JSON.parse(await readFile('data/experiments.json', 'utf8')).experiments;
const results = [], requests = [], errors = [], checks = [];
const expectedDiagnostics = [];
const heavy = (url) => /\/vendor\/three\.js|\/simulation3d\//.test(url);
const deferred = () => { let resolve; const promise = new Promise((r) => { resolve = r; }); return { promise, resolve }; };
const settle = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const ready = (p) => p.waitForFunction(() => document.querySelector('#app')?.getAttribute('aria-busy') === 'false' && document.querySelector('.simulation-placeholder')?.getAttribute('aria-busy') === 'false');
const two = (p) => p.locator('[data-mode="2d"]');
async function open(mobile = false, injectedFailure = false) {
  const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 } : { viewport: { width: 1440, height: 1050 } });
  const page = await context.newPage(), trace = [];
  page.on('request', (r) => { const row = { url: r.url(), method: r.method() }; trace.push(row); requests.push(row); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() !== 'error' || /favicon|Failed to load resource/.test(m.text())) return;
    if ((mobile && m.text().startsWith('[BioLab 3D] preview runtime (WEBGL_CONTEXT_LOST)'))
      || (injectedFailure && m.text().startsWith('[BioLab 3D] preview load/mount'))) expectedDiagnostics.push(m.text());
    else errors.push(m.text());
  });
  await observePreview(page); return { context, page, trace };
}
async function library(page, slug) {
  await page.goto(`${base}/#/experiments`); await page.locator(`a[href="#/lab/${slug}"]`).first().click(); await ready(page);
  assert.equal(await two(page).getAttribute('aria-pressed'), 'true');
}
async function use(page, tool, target) { await page.locator(`[data-tool="${tool}"]`).click(); await page.locator(`[data-target="${target}"]`).click(); await ready(page); }
async function firstAction(page, slug) {
  if (slug === 'onion-epidermis') await use(page, 'forceps', 'onion');
  else if (slug === 'photosynthesis-light') { await page.locator('[data-run]').click(); await ready(page); }
  else if (slug === 'seed-germination') { await page.locator('[data-start]').click(); await ready(page); await page.locator('[data-advance]').click(); await ready(page); }
  else if (slug === 'protist-observation') await use(page, 'euglena_sample', 'slide');
  else if (slug === 'cell-comparison') await use(page, 'leaf_sample', 'slide');
  else if (slug === 'stem-water-transport') await use(page, 'celery', 'control');
  else if (slug === 'starch-digestion') await use(page, 'starch', 'control');
  else if (slug === 'lung-ventilation') await use(page, 'tube', 'chamber');
  else if (slug === 'mitosis-model') { await page.locator('[data-action="duplicate"]').click(); await ready(page); }
  else if (slug === 'dna-complement') await use(page, 'T', 'position_1');
  assert.doesNotMatch(await page.locator('.sim-feedback').textContent(), /chưa thể|không hợp lệ/i);
}
const snapshot = (p) => p.evaluate(() => ({
  text: document.querySelector('.simulation-placeholder').textContent,
  progress: document.querySelector('#lab-progress').value,
  score: document.querySelector('label[for="lab-progress"]').parentElement.textContent,
  fields: [...document.querySelectorAll('.simulation-placeholder input, .simulation-placeholder select')].map((e) => [e.value, e.checked]),
  url: location.href,
}));
const position = (p) => p.evaluate(() => window.__previewRecords.at(-1).engine.camera.position.toArray());
async function enter(page) {
  await page.locator('[data-mode="3d"]').click();
  await page.waitForFunction(() => document.querySelector('.lab-preview')?.getAttribute('aria-busy') === 'false' && document.querySelector('.lab-preview-canvas canvas') && window.__previewRecords.at(-1)?.renders >= 2);
}
async function content(page, slug) {
  const info = await page.evaluate(async () => {
    const { THREE } = await import('/vendor/three.js'); const r = window.__previewRecords.at(-1), box = new THREE.Box3().setFromObject(r.root), corners = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z).project(r.engine.camera).toArray());
    return { slug: r.root.userData.experimentId, expectedAssets: [...new Set(r.root.children.map((o) => o.userData.assetId).filter(Boolean))], renderedAssets: [...r.assets], corners,
      overflow: document.documentElement.scrollWidth > innerWidth, dpr: r.renderer.getPixelRatio(), webgl2: r.renderer.getContext() instanceof WebGL2RenderingContext,
      geometry: r.geometryCount, materials: r.materialCount, textures: r.textureCount, drawCalls: r.renderer.info.render.calls, triangles: r.renderer.info.render.triangles };
  });
  assert.equal(info.slug, slug); assert.equal(info.webgl2, true); assert.equal(info.overflow, false); assert.ok(info.dpr <= 2);
  assert.ok(info.expectedAssets.every((id) => info.renderedAssets.includes(id)), JSON.stringify(info));
  assert.ok(info.corners.every(([x, y, z]) => Math.abs(x) < .95 && Math.abs(y) < .95 && Math.abs(z) < 1), `${slug}: clipped ${JSON.stringify(info.corners)}`);
  return info;
}
async function cleanup(page, gone = false) {
  await settle(page);
  const info = await page.evaluate(() => ({ canvas: document.querySelectorAll('.lab-preview-canvas canvas').length,
    listeners: window.__previewListeners.filter((r) => !r.target.closest?.('.lab-view-adapter')).length,
    totalListeners: window.__previewListeners.length,
    records: window.__previewRecords.map((r) => ({ frames: r.frames.size, geometry: [r.geometryCount, r.geometryDisposals], material: [r.materialCount, r.materialDisposals], texture: [r.textureCount, r.textureDisposals], memory: { ...r.renderer.info.memory } })) }));
  assert.equal(info.canvas, 0); assert.equal(info.listeners, 0); if (gone) assert.equal(info.totalListeners, 0);
  for (const r of info.records) { assert.equal(r.frames, 0); for (const kind of ['geometry', 'material', 'texture']) assert.equal(r[kind][0], r[kind][1], kind); assert.equal(r.memory.geometries, 0); assert.equal(r.memory.textures, 0); }
  return info;
}
async function touch(page, context) {
  await page.locator('.lab-preview-canvas').scrollIntoViewIfNeeded();
  const b = await page.locator('.lab-preview-canvas canvas').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  const cdp = await context.newCDPSession(page), p = (x, y, id = 0) => ({ x, y, id }), initial = await position(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p(x, y)] });
  for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p(x + i * 5, y + i * 2)] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.notDeepEqual(await position(page), initial);
  const beforePinch = await position(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p(x - 20, y, 0), p(x + 20, y, 1)] });
  for (let i = 1; i <= 5; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p(x - 20 - i * 4, y, 0), p(x + 20 + i * 4, y, 1)] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.notDeepEqual(await position(page), beforePinch);
  await page.locator('[data-camera-reset]').tap(); assert.deepEqual(await position(page), initial); await cdp.detach();
}
await mkdir('test-results', { recursive: true });
try {
  for (const record of catalog) {
    const slug = record.id, f = await open(); await library(f.page, slug);
    assert.equal(f.trace.filter((r) => heavy(r.url)).length, 0);
    await firstAction(f.page, slug); const before = await snapshot(f.page);
    await f.page.evaluate(() => { window.__saved2d = document.querySelector('.simulation-placeholder'); });
    const start = Date.now(), requestCount = f.trace.length; await enter(f.page); const loadMs = Date.now() - start;
    const info = await content(f.page, slug);
    const sceneRequests = f.trace.filter((r) => /\/experiments\/.*(?:-scene|onion-workbench)\.js/.test(r.url));
    assert.equal(sceneRequests.length, 1, 'exactly one scene module on a fresh lab visit');
    const initial = await position(f.page), canvas = f.page.locator('.lab-preview-canvas canvas'); await canvas.scrollIntoViewIfNeeded();
    const b = await canvas.boundingBox(); await f.page.mouse.move(b.x + b.width * .4, b.y + b.height * .4); await f.page.mouse.down(); await f.page.mouse.move(b.x + b.width * .65, b.y + b.height * .5, { steps: 8 }); await f.page.mouse.up();
    assert.notDeepEqual(await position(f.page), initial); const rotated = await position(f.page); await f.page.mouse.wheel(0, -220); await settle(f.page); assert.notDeepEqual(await position(f.page), rotated);
    await f.page.locator('[data-camera-reset]').click(); assert.deepEqual(await position(f.page), initial);
    await f.page.locator('.lab-preview-canvas').focus(); await f.page.keyboard.press('ArrowLeft'); await f.page.keyboard.press('+'); await settle(f.page); assert.notDeepEqual(await position(f.page), initial); await f.page.locator('[data-camera-reset]').click();
    await f.page.locator('.simulation-panel').screenshot({ path: `test-results/all-labs-${slug}-desktop.png` });
    for (const width of [768, 320]) { await f.page.setViewportSize({ width, height: 950 }); await settle(f.page); await content(f.page, slug); }
    await two(f.page).click(); assert.deepEqual(await snapshot(f.page), before); await cleanup(f.page);
    assert.equal(await f.page.evaluate(() => window.__saved2d === document.querySelector('.simulation-placeholder')), true);
    for (let i = 0; i < 3; i++) { await enter(f.page); await two(f.page).click(); await cleanup(f.page); }
    await f.page.evaluate(() => { for (let i = 0; i < 10; i++) { document.querySelector('[data-mode="3d"]').click(); document.querySelector('[data-mode="2d"]').click(); } }); await settle(f.page); await cleanup(f.page);
    assert.deepEqual(await snapshot(f.page), before); assert.equal(f.trace.slice(requestCount).filter((r) => r.method !== 'GET').length, 0);
    await f.page.evaluate(() => { location.hash = '#/experiments'; }); await f.page.locator('.experiment-card').first().waitFor(); const lifecycle = await cleanup(f.page, true); await f.context.close();
    const m = await open(true); await library(m.page, slug); await firstAction(m.page, slug); const mobileBefore = await snapshot(m.page); await enter(m.page); await content(m.page, slug); await touch(m.page, m.context);
    await m.page.locator('.simulation-panel').screenshot({ path: `test-results/all-labs-${slug}-mobile.png` });
    await m.page.locator('[data-return-2d]').tap(); assert.deepEqual(await snapshot(m.page), mobileBefore); await cleanup(m.page);
    // Context loss and unsupported WebGL preserve each lab's own progress.
    await enter(m.page); await m.page.evaluate(() => window.__previewRecords.at(-1).renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
    await m.page.waitForFunction(() => document.querySelector('[data-mode="2d"]')?.getAttribute('aria-pressed') === 'true');
    assert.deepEqual(await snapshot(m.page), mobileBefore); await cleanup(m.page);
    await m.context.close();
    results.push({ slug, loadMs, ...info, lifecycle }); console.log(`PASS ${slug}: desktop/mobile, state, camera/touch, lazy, context loss, 4 cycles, rapid clicks, resource cleanup`);
  }
  // Delayed experiment module (not just the shared view) must not mount on a new lab.
  const f = await open(), gate = deferred(), started = deferred();
  await f.page.route('**/js/simulation3d/experiments/dna-scene.js', async (route) => { started.resolve(); await gate.promise; await route.continue(); });
  await library(f.page, 'dna-complement'); await f.page.locator('[data-mode="3d"]').click(); await started.promise;
  await f.page.evaluate(() => { location.hash = '#/lab/mitosis-model'; }); await ready(f.page); gate.resolve(); await f.page.waitForResponse('**/js/simulation3d/experiments/dna-scene.js'); await settle(f.page);
  assert.equal(await f.page.locator('.lab-preview-canvas canvas').count(), 0); assert.equal(await f.page.evaluate(() => window.__previewRecords.length), 0);
  for (const slug of ['mitosis-model', 'lung-ventilation', 'cell-comparison', 'seed-germination']) { await f.page.evaluate((slug) => { location.hash = '#/lab/' + slug; }, slug); await ready(f.page); await enter(f.page); await content(f.page, slug); }
  await f.page.evaluate(() => { location.hash = '#/experiments'; }); await f.page.locator('.experiment-card').first().waitFor(); await cleanup(f.page, true); await f.context.close(); checks.push('delayed scene cancellation and cross-lab teardown');
  for (const failure of ['scene-import', 'no-webgl2']) {
    const f = await open(false, true);
    if (failure === 'scene-import') await f.page.route('**/js/simulation3d/experiments/ventilation-scene.js', (route) => route.abort());
    else await f.page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...args) { return kind === 'webgl2' ? null : get.call(this, kind, ...args); }; });
    await library(f.page, 'lung-ventilation'); await firstAction(f.page, 'lung-ventilation'); const before = await snapshot(f.page); await f.page.locator('[data-mode="3d"]').click();
    await f.page.locator('.lab-view-status:not([hidden])').waitFor(); await f.page.waitForFunction(() => document.querySelector('[data-mode="2d"]').getAttribute('aria-pressed') === 'true');
    assert.deepEqual(await snapshot(f.page), before); await cleanup(f.page); await use(f.page, 'balloons', 'chamber'); await f.context.close(); checks.push(failure);
  }
  assert.equal(requests.filter((r) => /\/api\/attempts/.test(r.url)).length, 0);
  assert.ok(requests.every((r) => new URL(r.url).origin === new URL(base).origin)); assert.deepEqual(errors, []);
  assert.equal(expectedDiagnostics.length, 12); // Ten context losses + two injected initialization failures.
  await writeFile('test-results/all-labs-3d-results.json', JSON.stringify({ browser: browser.version(), results, checks, requests, errors, expectedDiagnostics }, null, 2));
  console.log(`PASS all 10 labs; ${requests.length} same-origin requests, zero guest attempts, zero page/console errors`);
} finally { await browser.close(); }
