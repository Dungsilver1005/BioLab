import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export async function openPractice(slug, options = {}) {
  const modulePath = process.env.BIOLAB_PLAYWRIGHT_MODULE;
  const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
  const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 }, reducedMotion: 'reduce', ...options });
  const errors = [];
  page.on('pageerror', (error) => { errors.push(error.message); console.error('PAGE:', error.message); });
  page.on('console', (message) => { if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico')) { errors.push(message.text()); console.error('CONSOLE:', message.location().url, message.text()); } });
  const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5000';
  const ready = () => page.waitForFunction(() => document.querySelector('#app')?.getAttribute('aria-busy') === 'false' && !!document.querySelector('.sim-workbench'));
  await mkdir('test-results', { recursive: true });
  try { await page.goto(`${base}/#/lab/${slug}`); await ready(); }
  catch (error) { console.error(await page.locator('body').innerText()); await browser.close(); throw error; }
  const noOverflow = async () => {
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const overflow = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth, elements: [...document.querySelectorAll('main *')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1).slice(0, 6).map((el) => el.className || el.tagName) }));
    assert.ok(overflow.scroll <= overflow.width, `horizontal overflow: ${JSON.stringify(overflow)}`);
  };
  return { browser, page, errors, base, ready, noOverflow };
}
