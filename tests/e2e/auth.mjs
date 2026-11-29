import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const modulePath = process.env.BIOLAB_PLAYWRIGHT_MODULE;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5020';
const teacher = process.env.BIOLAB_E2E_TEACHER || JSON.parse(await readFile('.cache/p03-browser-server.json', 'utf8')).teacher;
const student = 'e2e_student_' + Date.now().toString(36);
const ready = () => page.waitForFunction(() => document.querySelector('#app')?.getAttribute('aria-busy') === 'false');
async function login(name, password = 'fixture-browser-password') {
  await page.goto(base + '/#/login'); await ready();
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(name);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
}
try {
  await mkdir('test-results', { recursive: true });
  await mkdir('.cache', { recursive: true });
  await page.goto(base + '/#/register'); await ready();
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(student);
  await page.getByLabel('Tên hiển thị', { exact: true }).fill('<img src=x onerror=alert(1)>');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('fixture-browser-password');
  await page.getByRole('button', { name: 'Tạo tài khoản học sinh' }).click();
  await page.waitForURL('**/#/student'); await ready();
  assert.equal(await page.locator('[data-profile-name]').textContent(), '<img src=x onerror=alert(1)>');
  assert.equal(await page.locator('[data-profile-name] img').count(), 0);
  await page.reload(); await ready();
  assert.equal(await page.locator('[data-profile-name]').textContent(), '<img src=x onerror=alert(1)>');
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await page.waitForURL('**/#/login'); await ready();
  await login(student, 'wrong-browser-password');
  await page.locator('.form-message').filter({ hasText: 'không đúng' }).waitFor();
  await page.getByLabel('Mật khẩu', { exact: true }).fill('fixture-browser-password');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.waitForURL('**/#/student'); await ready();
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.screenshot({ path: 'test-results/auth-student-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await page.waitForURL('**/#/login'); await ready();
  await login(teacher);
  await page.waitForURL('**/#/teacher'); await ready();
  assert.ok(await page.getByRole('heading', { name: 'Không gian giáo viên' }).isVisible());
  await page.reload(); await ready();
  await page.goto(base + '/#/student');
  await page.waitForURL('**/#/teacher'); await ready();
  await page.screenshot({ path: 'test-results/auth-teacher-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await page.waitForURL('**/#/login'); await ready();
  assert.equal(await page.locator('[data-logout]').count(), 0);
  assert.deepEqual(errors, []);
  await writeFile('.cache/p03-browser-accounts.json', JSON.stringify({ teacher, student }));
  console.log('PASS student register/login/error/reload/logout, safe display_name, teacher CLI login/reload/guard/logout, 390/320, no page errors');
} finally { await browser.close(); }
