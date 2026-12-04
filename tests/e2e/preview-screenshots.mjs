// Capture the production UI without response instrumentation or alternate views.
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(process.env.BIOLAB_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5056';
const records = JSON.parse(await readFile('data/experiments.json', 'utf8')).experiments;
await mkdir('test-results', { recursive: true });
try {
  for (const mode of ['desktop', 'mobile']) {
    const context = await browser.newContext(mode === 'desktop' ? { viewport: { width: 1440, height: 1050 } } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    for (const { id } of records) {
      await page.goto(`${base}/#/experiments`);
      await page.locator(`a[href="#/lab/${id}"]`).first().click();
      await page.waitForFunction(() => document.querySelector('.simulation-placeholder')?.getAttribute('aria-busy') === 'false');
      assert.equal(await page.locator('[data-mode="2d"]').getAttribute('aria-pressed'), 'true');
      await page.locator('[data-mode="3d"]').click();
      await page.waitForFunction(() => document.querySelector('.lab-preview')?.getAttribute('aria-busy') === 'false' && document.querySelector('.lab-preview-canvas canvas'));
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      assert.equal(await page.locator('.lab-preview-canvas canvas').evaluate((c) => c.getContext('webgl2') instanceof WebGL2RenderingContext), true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.locator('.simulation-panel').screenshot({ path: `test-results/all-labs-${id}-${mode}.png` });
      await page.locator('[data-return-2d]').click(); assert.equal(await page.locator('.lab-preview-canvas canvas').count(), 0);
      console.log(`PASS production screenshot ${id}/${mode}`);
    }
    assert.deepEqual(errors, []); await context.close();
  }
} finally { await browser.close(); }
