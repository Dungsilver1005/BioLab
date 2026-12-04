import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.BIOLAB_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5071';
const slugs = ['onion-epidermis', 'photosynthesis-light', 'seed-germination', 'protist-observation', 'cell-comparison', 'stem-water-transport', 'starch-digestion', 'lung-ventilation', 'mitosis-model', 'dna-complement'];
const results = [], errors = [], failed = [], mutations = [];
await mkdir('test-results', { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'reduce' });
  page.on('pageerror', (e) => errors.push(e.stack || e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.text()); });
  page.on('requestfailed', (r) => failed.push({ url: r.url(), error: r.failure() }));
  page.on('response', (r) => { if (r.status() >= 400 && /\.(js|css)(\?|$)/.test(r.url())) failed.push({ url: r.url(), status: r.status() }); });
  page.on('request', (r) => { if (r.method() !== 'GET') mutations.push(r.url()); });
  // Observe actual GPU draw calls without replacing app modules or renderer.
  await page.addInitScript(() => {
    window.__draws = new Map(); window.__violations = []; window.__rejections = [];
    addEventListener('securitypolicyviolation', (e) => window.__violations.push({ directive: e.effectiveDirective, source: e.sourceFile, line: e.lineNumber }));
    addEventListener('unhandledrejection', (e) => window.__rejections.push({ message: e.reason?.message ?? String(e.reason), stack: e.reason?.stack }));
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const original = WebGL2RenderingContext.prototype[name];
      WebGL2RenderingContext.prototype[name] = function (...args) {
        window.__draws.set(this.canvas, (window.__draws.get(this.canvas) || 0) + 1);
        return original.apply(this, args);
      };
    }
  });
  const response = await page.goto(`${base}/#/experiments`);
  assert.match(response.headers()['content-security-policy'], /style-src 'self'/);
  assert.ok(!response.headers()['content-security-policy'].includes('unsafe-inline'));
  await page.locator('#cards').waitFor();
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some((r) => r.name.endsWith('/vendor/three.js'))), false);
  for (const path of ['/vendor/three.js', '/vendor/three.js.LEGAL.txt', '/vendor/three.LICENSE', '/css/styles.css']) {
    const r = await page.request.get(`${base}${path}`); assert.equal(r.status(), 200, path);
    if (path.endsWith('.js')) assert.match(r.headers()['content-type'], /javascript/);
  }
  const vendor = await page.evaluate(async () => {
    const { THREE, OrbitControls } = await import('/vendor/three.js');
    return { revision: THREE.REVISION, shared: OrbitControls.prototype instanceof THREE.Controls };
  });
  assert.deepEqual(vendor, { revision: '187', shared: true });
  for (const slug of slugs) {
    await page.evaluate((slug) => { location.hash = `#/lab/${slug}`; }, slug);
    await page.locator('.sim-workbench').waitFor();
    await page.locator('[data-mode="2d"][aria-pressed="true"]').waitFor();
    const modes = [];
    for (const mode of ['3d', 'practice', '2d', 'practice']) {
      await page.locator(`[data-mode="${mode}"]`).click();
      if (mode === '2d') { assert.equal(await page.locator('.scene-canvas').count(), 0); continue; }
      const selector = mode === '3d' ? '.lab-preview-canvas .scene-canvas' : '.practice-canvas .scene-canvas';
      await page.locator(selector).waitFor();
      await page.waitForFunction((selector) => (window.__draws.get(document.querySelector(selector)) || 0) > 10, selector);
      const rendered = await page.locator(selector).evaluate((canvas) => ({
        draws: window.__draws.get(canvas), width: canvas.width, height: canvas.height,
        css: { width: getComputedStyle(canvas).width, display: getComputedStyle(canvas).display },
      }));
      assert.ok(rendered.width > 100 && rendered.height > 100); assert.equal(rendered.css.display, 'block');
      if (mode === 'practice') await page.locator('[data-practice-camera-reset]').click();
      modes.push({ mode, ...rendered });
    }
    await page.locator('.practice-canvas').screenshot({ path: `test-results/production-loading-${slug}.png` });
    // The specimen controls render inside practice and must retain focus/zoom CSS.
    if (['protist-observation', 'cell-comparison'].includes(slug)) {
      const css = await page.locator('.lab-practice .specimen-image').evaluate((g) => ({ inline: g.getAttribute('style'), filter: getComputedStyle(g).filter, transform: getComputedStyle(g).transform }));
      assert.equal(css.inline, null); assert.equal(css.filter, 'blur(7px)'); assert.match(css.transform, /0\.45/);
    }
    await page.locator('[data-mode="2d"]').click();
    assert.equal(await page.locator('.scene-canvas').count(), 0);
    await page.evaluate(() => { location.hash = '#/experiments'; }); await page.locator('#cards').waitFor();
    results.push({ slug, modes }); console.log(`PASS ${slug}: real WebGL draws / preview / practice / remount / camera reset / dispose`);
  }
  const issues = await page.evaluate(() => ({ csp: window.__violations, promises: window.__rejections }));
  assert.deepEqual(issues, { csp: [], promises: [] }); assert.deepEqual(errors, []); assert.deepEqual(failed, []); assert.deepEqual(mutations, []);
  console.log('PASS 10/10 labs; vendor HTTP200/ESM; strict CSP; zero unhandled rejections/module failures/mutations');
  await writeFile('test-results/production-loading-results.json', JSON.stringify({ base, browser: browser.version(), results, issues, errors, failed, mutations }, null, 2));
} finally { await browser.close(); }
