import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { installSelectionHarness } from './selection-fixture.mjs';

const { chromium } = await import(process.env.BIOLAB_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5062';
const checks = [], errors = [], requests = [], results = [];
const check = (name) => { checks.push(name); console.log('PASS ' + name); };
const settle = (page) => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function open(mobile = false) {
  const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 950 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.text()); });
  page.on('request', (r) => requests.push({ url: r.url(), method: r.method() }));
  await page.goto(`${base}/#/lab/onion-epidermis`); await page.locator('.sim-workbench').waitFor();
  await page.waitForFunction(() => document.querySelector('.simulation-placeholder')?.getAttribute('aria-busy') === 'false');
  await installSelectionHarness(page, { snap: true }); await settle(page);
  return { context, page };
}
async function path(page, index = 1, wrong = false) {
  return page.evaluate(async ({ index, wrong }) => {
    const h = window.__selectionHarness, { THREE } = await import('/vendor/three.js');
    const { ONION_SNAP_RULES } = await import('/js/simulation3d/experiments/onion-snap-config.js');
    const rule = ONION_SNAP_RULES[index], source = h.content.registry.get(rule.sourceId).object;
    const target = h.content.registry.get(wrong ? 'onion-bulb' : rule.targetId).object;
    const start = h.pointFor(rule.sourceId), hit = h.selection.pick(start.x, start.y);
    const from = source.getObjectByName(`anchor:${rule.sourceAnchorId}`).getWorldPosition(new THREE.Vector3());
    const to = target.getObjectByName(`anchor:${wrong ? 'sample' : rule.anchorId}`).localToWorld(new THREE.Vector3(...(wrong ? [0, 0, 0] : rule.approachOffset ?? [0, 0, 0])));
    const delta = to.sub(from); delta.y = 0;
    const end = new THREE.Vector3(hit.point.x, hit.point.y, hit.point.z).add(delta).project(h.engine.camera), rect = h.canvas.getBoundingClientRect();
    return { start, end: { x: rect.left + (end.x + 1) * rect.width / 2, y: rect.top + (1 - end.y) * rect.height / 2 }, rule };
  }, { index, wrong });
}
async function dragTo(page, index = 1, wrong = false, release = true) {
  const p = await path(page, index, wrong);
  await page.mouse.move(p.start.x, p.start.y); await page.mouse.down();
  await page.mouse.move(p.end.x, p.end.y, { steps: 12 });
  if (release) await page.mouse.up();
  await settle(page); return p;
}
const pending = (page) => page.evaluate(() => window.__selectionHarness.snap.getState().intent);
const reject = (page) => page.evaluate(() => { const h = window.__selectionHarness; h.snap.rollback(h.snap.getState().intent?.token); });
const count = (page) => page.evaluate(() => window.__selectionHarness.snapIntents.length);
await mkdir('test-results', { recursive: true });
try {
  const { page, context } = await open();
  const business = await page.locator('.simulation-placeholder').textContent(), marker = requests.length;
  const originals = await page.evaluate(() => Object.fromEntries([...window.__selectionHarness.content.registry].map(([id, e]) => [id, e.object.position.toArray()])));
  for (const index of [0, 1, 2, 3, 4]) {
    const gesture = await dragTo(page, index, false, false), { rule } = gesture;
    assert.match(await page.locator('#snap-status').textContent(), /Có thể gắn vào/, JSON.stringify(await page.evaluate(() => {
      const h = window.__selectionHarness; return { state: h.selection.getState(), events: h.events, feedback: h.feedback.at(-1),
        positions: [...h.content.registry].map(([id, e]) => [id, e.object.position.toArray()]) };
    })) + JSON.stringify(gesture));
    if (index === 3) await page.screenshot({ path: 'test-results/snap-near-desktop.png' });
    await page.mouse.up(); await settle(page);
    const i = await pending(page); assert.equal(i.ruleId, rule.id); assert.equal(i.targetId, rule.targetId);
    assert.match(await page.locator('#snap-status').textContent(), /gắn tạm.*Chưa xác nhận/);
    const contactError = await page.evaluate(async (r) => {
      const h = window.__selectionHarness, { THREE } = await import('/vendor/three.js');
      const source = h.content.registry.get(r.sourceId).object, target = h.content.registry.get(r.targetId).object.getObjectByName(`anchor:${r.anchorId}`);
      return source.getObjectByName(`anchor:${r.sourceAnchorId}`).getWorldPosition(new THREE.Vector3()).distanceTo(target.localToWorld(new THREE.Vector3(...(r.offset ?? [0, 0, 0]))));
    }, rule);
    assert.ok(contactError < 1e-7);
    if (index === 3) await page.screenshot({ path: 'test-results/snap-provisional-desktop.png' });
    const before = await count(page);
    await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, button: 0 })));
    assert.equal(await count(page), before);
    await reject(page); assert.equal(await pending(page), null);
    assert.deepEqual(await page.evaluate((id) => window.__selectionHarness.content.registry.get(id).object.position.toArray(), rule.sourceId), originals[rule.sourceId]);
  }
  check('native mouse all five real pilot pairs highlight near target, snap exact anchors and roll back on rejection; late up never duplicates');

  const beforeWrong = await count(page);
  await dragTo(page, 1, true); assert.equal(await pending(page), null); assert.equal(await count(page), beforeWrong);
  await page.evaluate(() => window.__selectionHarness.disabled.add('glass-slide'));
  await dragTo(page); assert.equal(await pending(page), null);
  await page.evaluate(() => { const h = window.__selectionHarness; h.disabled.clear(); h.occupied.add('glass-slide:sample'); });
  await dragTo(page); assert.equal(await pending(page), null);
  await page.evaluate(() => window.__selectionHarness.occupied.clear());
  const p = await path(page); await page.mouse.move(p.start.x, p.start.y); await page.mouse.down();
  await page.mouse.move(p.start.x + 25, p.start.y, { steps: 5 }); await page.mouse.up(); assert.equal(await pending(page), null);
  check('wrong target, disabled target, occupied slot and outside tolerance never emit snap intent');

  await dragTo(page, 1, false, false); assert.match(await page.locator('#snap-status').textContent(), /Có thể gắn/);
  await page.mouse.move(p.start.x, p.start.y, { steps: 8 });
  assert.equal(await page.evaluate(() => Boolean(window.__selectionHarness.engine.scene.getObjectByName('snap-feedback'))), false);
  await page.locator('#selection-harness canvas').press('Escape'); await page.mouse.up();
  assert.equal(await pending(page), null);
  await dragTo(page); assert.ok(await pending(page));
  await page.evaluate(() => { const h = window.__selectionHarness; h.content.registry.get('glass-slide').object.position.x += .1; });
  await settle(page); assert.equal(await pending(page), null);
  await page.evaluate((pos) => window.__selectionHarness.content.registry.get('glass-slide').object.position.fromArray(pos), originals['glass-slide']);
  for (let i = 0; i < 5; i++) {
    await dragTo(page); assert.ok(await pending(page));
    await page.evaluate(() => { const h = window.__selectionHarness; h.selection.unmount(); if (h.snap.getState().intent) throw Error('pending leak'); h.mount(); });
  }
  assert.equal(await page.evaluate(() => window.__selectionHarness.listeners.length), 16);
  assert.equal(await page.locator('.simulation-placeholder').textContent(), business);
  assert.deepEqual(requests.slice(marker), []);
  check('leave target/Escape clear feedback; moved target invalidates pending; five unmount/remounts restore transforms and16listeners; zero interaction IO/domain change');

  await dragTo(page); await page.evaluate(() => { location.hash = '#/experiments'; });
  await page.waitForFunction(() => window.__selectionHarness.snap.getState().disposed);
  const cleanup = await page.evaluate(() => { const h = window.__selectionHarness; return { listeners: h.listeners.length, frames: h.frames.size,
    canvas: h.section.querySelectorAll('canvas').length, helpers: h.helpers.size, counts: h.counts,
    stable: h.materialsStable(), memory: h.renderer.info.memory, expected: h.expected }; });
  assert.equal(cleanup.listeners + cleanup.frames + cleanup.canvas, 0);
  assert.equal(cleanup.counts.helperGeometryDisposals, cleanup.helpers); assert.equal(cleanup.counts.helperMaterialDisposals, cleanup.helpers);
  assert.equal(cleanup.counts.modelGeometryDisposals, cleanup.expected.geometry); assert.equal(cleanup.counts.modelMaterialDisposals, cleanup.expected.materials);
  assert.equal(cleanup.stable, true); assert.equal(cleanup.memory.geometries, 0); results.push({ mode: 'desktop', cleanup });
  check('route cleanup rejects pending and disposes every owned helper exactly once; models disposed only by scene owner; renderer memory0');
  await context.close();

  const mobile = await open(true), mp = mobile.page, client = await mobile.context.newCDPSession(mp);
  const q = await path(mp);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: q.start.x, y: q.start.y, id: 1 }] });
  for (let i = 1; i <= 10; i++) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: q.start.x + (q.end.x - q.start.x) * i / 10, y: q.start.y + (q.end.y - q.start.y) * i / 10, id: 1 }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await settle(mp);
  assert.equal((await pending(mp)).ruleId, 'sample-slide');
  await mp.screenshot({ path: 'test-results/snap-mobile.png' });
  await mp.evaluate(() => { const h = window.__selectionHarness; h.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); });
  await mp.waitForFunction(() => window.__selectionHarness.snap.getState().disposed);
  assert.equal(await pending(mp), null); assert.equal(await mp.evaluate(() => window.__selectionHarness.listeners.length), 0);
  check('native mobile touch creates provisional snap; real context loss rolls back and terminally disposes snap/controller');
  await mobile.context.close();
  assert.deepEqual(errors, []); assert.ok(requests.every((r) => r.method === 'GET' && r.url.startsWith(base)));
  console.log(JSON.stringify({ checks: checks.length, requests: requests.length, errors: errors.length }));
} finally {
  await writeFile('test-results/snap-results.json', JSON.stringify({ checks, errors, requests, results }, null, 2));
  await browser.close();
}
