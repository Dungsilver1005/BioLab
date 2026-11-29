import assert from 'node:assert/strict';
import { openPractice } from './practice-helpers.mjs';
const { browser, page, errors, base, ready, noOverflow } = await openPractice('seed-germination', { hasTouch: true });
const field = (tray, key) => page.locator(`[data-tray="${tray}"] [data-field="${key}"]`);
const press = async (locator) => { await locator.focus(); await page.keyboard.press('Enter'); };
const rows = () => page.locator('tbody tr').evaluateAll((elements) => elements.map((row) => [...row.children].map((cell) => Number(cell.textContent))));
const reset = () => page.getByRole('button', { name: 'Tạo lượt thực hành mới' }).click();
const image = async (path) => { await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: `test-results/${path}.png`, fullPage: true }); };
try {
  await press(page.locator('[data-advance]'));
  await page.locator('.sim-feedback').filter({ hasText: 'bắt đầu mô phỏng trước' }).waitFor();
  await field('control', 'water').uncheck(); await press(page.locator('[data-start]'));
  await page.locator('.sim-feedback').filter({ hasText: 'Khay đối chứng cần' }).waitFor();
  await field('control', 'water').check(); await field('test', 'water').check();
  await press(page.locator('[data-start]'));
  await page.locator('.sim-feedback').filter({ hasText: 'đúng một yếu tố' }).waitFor();
  await field('test', 'temperature').selectOption('cold');
  await press(page.locator('[data-start]'));
  assert.ok(await field('control', 'water').isDisabled());
  assert.ok(await field('test', 'temperature').isDisabled());
  for (let day = 1; day <= 4; day++) await press(page.locator('[data-advance]'));
  await press(page.locator('[data-finish]'));
  await page.locator('.sim-feedback').filter({ hasText: 'hết ngày 5' }).waitFor();
  await press(page.locator('[data-advance]'));
  assert.deepEqual(await rows(), [[0,0,0],[1,0,0],[2,2,0],[3,5,1],[4,8,1],[5,9,2]]);
  assert.equal(await page.locator('[data-tray="control"] .germinated').count(), 9);
  assert.equal(await page.locator('[data-tray="test"] .germinated').count(), 2);
  assert.ok(await page.locator('[data-advance]').isDisabled());
  await press(page.locator('[data-finish]'));
  assert.match(await page.locator('.lab-primary').textContent(), /80\/100/);
  await noOverflow(); await image('germination-desktop');
  console.log('PASS germination: invalid control, one-variable rule, premature actions, keyboard day 0-5, cold 9/2, history/SVG, locks/complete');

  // A new attempt restores default configuration, with no history or stored score.
  await reset(); assert.deepEqual(await rows(), []);
  assert.ok(!(await field('test', 'water').isChecked()));
  await field('test', 'water').check(); await field('test', 'oxygen').uncheck();
  await page.locator('[data-start]').click();
  for (let day = 1; day <= 5; day++) await page.locator('[data-advance]').click();
  assert.deepEqual((await rows()).at(-1), [5,9,0]);
  await page.locator('[data-finish]').click();

  // Complete all three labs by touch, navigating from home each time.
  for (const slug of ['onion-epidermis', 'photosynthesis-light', 'seed-germination']) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('link', { name: 'Trang chủ', exact: true }).tap();
    await page.locator('.experiment-card').first().waitFor();
    assert.equal(await page.locator('.experiment-card').count(), 3);
    await page.locator(`.experiment-card h2 a[href="#/lab/${slug}"]`).tap(); await ready();
    if (slug === 'onion-epidermis') {
      await page.locator('[data-tool="dropper"]').tap(); await page.locator('[data-target="slide"]').tap();
      await page.locator('.sim-feedback').filter({ hasText: 'chưa đúng bước' }).waitFor();
      for (const [tool,target] of [['forceps','onion'],['onion_sample','slide'],['dropper','slide'],['coverslip','slide'],['prepared_slide','microscope']]) {
        await page.locator(`[data-tool="${tool}"]`).tap(); await page.locator(`[data-target="${target}"]`).tap();
      }
      await page.locator('[data-focus="coarse"]').tap(); await page.locator('[data-observe]').tap();
    } else if (slug === 'photosynthesis-light') {
      await page.locator('[data-finish]').tap();
      await page.locator('.sim-feedback').filter({ hasText: 'Chưa đủ' }).waitFor();
      for (const level of [0,50,100]) {
        await page.locator('[data-setting="light"]').selectOption(String(level)); await page.locator('[data-run]').tap();
      }
      await page.locator('[data-finish]').tap();
    } else {
      await page.locator('[data-finish]').tap();
      await page.locator('.sim-feedback').filter({ hasText: 'bắt đầu mô phỏng trước' }).waitFor();
      await page.locator('[data-start]').tap();
      for (let day = 1; day <= 5; day++) await page.locator('[data-advance]').tap();
      assert.deepEqual(await rows(), [[0,0,0],[1,0,0],[2,2,0],[3,5,0],[4,8,0],[5,9,0]]);
      await page.locator('[data-finish]').tap();
      await image('germination-390');
    }
    assert.equal(await page.locator('.status-label').textContent(), 'Hoàn thành');
    await noOverflow();
    await page.getByRole('button', { name: 'Tạo lượt thực hành mới' }).tap();
    assert.equal(await page.locator('.status-label').textContent(), 'Đang thực hành');
    assert.doesNotMatch(await page.locator('.lab-primary').textContent(), /Điểm minh họa:/);
    console.log(`PASS from home, touch wrong/correct/completion/reset: ${slug}`);
  }
  await page.setViewportSize({ width: 320, height: 844 }); await noOverflow(); await image('germination-320');
  // Hash navigation must clean up the old view without a page reload.
  await page.getByRole('link', { name: 'Về thư viện thí nghiệm', exact: true }).tap();
  await page.locator('.experiment-card').first().waitFor();
  await page.locator('a[href="#/lab/seed-germination"]').first().tap(); await ready();
  await page.locator('[data-start]').tap(); await page.locator('[data-advance]').tap();
  assert.deepEqual(await rows(), [[0,0,0],[1,0,0]]);
  assert.deepEqual(errors, []);
  console.log('PASS no duplicate events on reopen, default/no-water and no-oxygen cases, 390/320, reduced motion, console');
} catch (error) { console.error(error); process.exitCode = 1; } finally { await browser.close(); }
