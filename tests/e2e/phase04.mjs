import assert from 'node:assert/strict';
import { openPractice } from './practice-helpers.mjs';

const group = process.argv[2] || 'all';
const groups = { '06': ['protist-observation', 'cell-comparison'], '07': ['stem-water-transport'], '08': ['starch-digestion','lung-ventilation'], '09':['mitosis-model','dna-complement'] };
for (const slug of Object.entries(groups).filter(([key]) => group === 'all' || group === key).flatMap(([, list]) => list)) {
  const { browser, page, errors, noOverflow } = await openPractice(slug);
  const settle = () => page.waitForFunction(() => document.querySelector('.simulation-placeholder')?.getAttribute('aria-busy') === 'false');
  const click = async (selector, keyboard = false) => {
    const button = page.locator(selector);
    if (keyboard) { await button.focus(); await page.keyboard.press('Enter'); }
    else await button.click();
    await settle();
  };
  const use = async (tool, target, keyboard = false) => { await click(`[data-tool="${tool}"]`, keyboard); await click(`[data-target="${target}"]`, keyboard); };
  try {
    await settle();
    if (slug === 'dna-complement') {
      await use('A','position_1',true);
      assert.match(await page.locator('.sim-feedback').innerText(), /bổ sung/);
      const bases=['T','A','C','G','G','T'];
      for (let i=5;i>=0;i--) await use(bases[i],`position_${i+1}`,true);
      assert.match(await page.locator('.dna-caption').innerText(), /6\/6/);
      assert.match(await page.locator('.dna-caption').innerText(), /3′–T A C G G T–5′/);
      await noOverflow();await page.screenshot({path:`test-results/${slug}-desktop.png`,fullPage:true});
      await click('[data-finish]');
    } else if (slug === 'mitosis-model') {
      await click('[data-action="divide"]',true);
      assert.match(await page.locator('.sim-feedback').innerText(), /phân li/);
      await click('[data-action="duplicate"]',true);
      await use('spindle','cell',true);
      for (let n=4;n>=1;n--) await use(`chromosome_${n}`,'equator',true);
      await click('[data-action="separate"]',true);
      assert.match(await page.locator('.mitosis-caption').innerText(), /mỗi cực có 4/);
      await click('[data-action="divide"]',true);
      assert.match(await page.locator('.mitosis-caption').innerText(), /Hai tế bào con/);
      await noOverflow();await page.screenshot({path:`test-results/${slug}-desktop.png`,fullPage:true});
    } else if (slug === 'starch-digestion') {
      await use('amylase','test',true);
      assert.match(await page.locator('.sim-feedback').innerText(), /tinh bột/);
      await use('starch','test',true); await use('amylase','test',true);
      await use('starch','control',true); await use('water','control',true);
      await click('[data-temperature="warm"]',true);
      await click('[data-action="incubate"]',true);
      await use('iodine','test',true); await use('iodine','control',true);
      assert.match(await page.locator('.paired-observations').innerText(), /vàng nâu/);
      assert.match(await page.locator('.paired-observations').innerText(), /Xanh tím/);
      await noOverflow(); await page.screenshot({path:`test-results/${slug}-desktop.png`,fullPage:true});
      await click('[data-action="finish"]');
    } else if (slug === 'lung-ventilation') {
      await click('[data-direction="down"]',true);
      assert.match(await page.locator('.sim-feedback').innerText(), /lắp/);
      for (const tool of ['membrane','balloons','tube']) await use(tool,'chamber',true);
      await click('[data-direction="down"]',true);
      assert.match(await page.locator('.lung-caption').innerText(), /khe hở/);
      await click('[data-seal="true"]',true);
      await click('[data-direction="down"]',true);
      assert.match(await page.locator('.lung-caption').innerText(), /bóng phồng/);
      await noOverflow(); await page.screenshot({path:`test-results/${slug}-desktop.png`,fullPage:true});
      await click('[data-direction="up"]',true);
      assert.match(await page.locator('.lung-caption').innerText(), /bóng xẹp/);
      await click('[data-action="finish"]');
    } else if (slug === 'stem-water-transport') {
      await click('[data-action="start"]');
      assert.match(await page.locator('.sim-feedback').innerText(), /đối chứng/);
      await use('dye_blue','test',true);
      await use('celery','test',true);
      await use('celery','control',true);
      await click('[data-action="start"]',true);
      await use('scissors','test');
      assert.match(await page.locator('.sim-feedback').innerText(), /thời gian/);
      await click('[data-action="advance_time"]',true);
      await click('[data-action="advance_time"]',true);
      await use('scissors','test',true);
      await use('scissors','control',true);
      assert.match(await page.locator('.water-explanation').innerText(), /mạch gỗ/);
      assert.match(await page.locator('.paired-observations').innerHTML(), /#4974b8/);
      await noOverflow();
      await page.screenshot({ path:`test-results/${slug}-desktop.png`,fullPage:true });
      await click('[data-action="finish"]');
      assert.ok(await page.locator('[data-action="advance_time"]').isDisabled());
    } else {
    await click('[data-finish]');
    assert.match(await page.locator('.sim-feedback').innerText(), /hai mẫu/);
    await use('water', 'slide');
    assert.match(await page.locator('.sim-feedback').innerText(), /Nước sạch/);
    const samples = slug === 'protist-observation' ? ['euglena', 'paramecium'] : ['leaf', 'animal'];
    for (const [index, sample] of samples.entries()) {
      if (index === 0) {
        await page.locator(`[data-tool="${sample}_sample"]`).dragTo(page.locator('[data-target="slide"]'));
        await settle();
      } else await use(`${sample}_sample`, 'slide', true);
      await use('coverslip', 'slide', true);
      await use('prepared_slide', 'microscope', true);
      await click('[data-objective="40"]');
      assert.match(await page.locator('.sim-feedback').innerText(), /lấy nét/);
      await click('[data-focus="coarse"]', true);
      await click('[data-objective="40"]', true);
      await click('[data-focus="fine"]', true);
      await click('[data-observe]', true);
    }
    assert.match(await page.locator('.specimen-notes').innerText(), /2\/2/);
    await noOverflow();
    await page.screenshot({ path: `test-results/${slug}-desktop.png`, fullPage: true });
    await click('[data-finish]');
    assert.ok(await page.locator('[data-observe]').isDisabled());
    }
    assert.match(await page.locator('.lab-heading .status-label').innerText(), /Hoàn thành/);
    await page.getByRole('button', { name: 'Tạo lượt thực hành mới', exact: true }).click();
    await settle();
    if (slug === 'stem-water-transport') assert.match(await page.locator('.time-caption').innerText(), /0\/2/);
    else if (slug === 'dna-complement') assert.match(await page.locator('.dna-caption').innerText(), /0\/6/);
    else if (slug === 'mitosis-model') assert.match(await page.locator('.mitosis-caption').innerText(), /ban đầu/);
    else if (slug === 'starch-digestion') assert.match(await page.locator('.condition-caption').innerText(), /Chưa ủ/);
    else if (slug === 'lung-ventilation') assert.match(await page.locator('.lung-caption').innerText(), /0\/3/);
    else assert.match(await page.locator('.specimen-notes').innerText(), /0\/2/);
    await page.setViewportSize({ width: 320, height: 860 });
    await noOverflow();
    await page.screenshot({ path: `test-results/${slug}-mobile.png`, fullPage: true });
    // A touch context exercises the same explicit source/target workflow.
    const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const mobile = await touch.newPage();
    await mobile.goto(`${process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5000'}/#/lab/${slug}`);
    if (slug === 'dna-complement') {
      await mobile.locator('[data-tool="T"]').tap();await mobile.locator('[data-target="position_1"]').tap();
      await mobile.waitForFunction(()=>document.querySelector('.dna-caption')?.textContent.includes('1/6'));
    } else if (slug === 'mitosis-model') {
      await mobile.locator('[data-action="duplicate"]').tap();
      await mobile.waitForFunction(()=>document.querySelector('.mitosis-caption')?.textContent.includes('4 NST kép'));
    } else if (slug === 'starch-digestion') {
      await mobile.locator('[data-tool="starch"]').tap(); await mobile.locator('[data-target="test"]').tap();
      await mobile.waitForFunction(() => document.querySelector('.paired-observations')?.textContent.includes('tinh bột'));
    } else if (slug === 'lung-ventilation') {
      await mobile.locator('[data-tool="tube"]').tap(); await mobile.locator('[data-target="chamber"]').tap();
      await mobile.waitForFunction(() => document.querySelector('.lung-caption')?.textContent.includes('1/3'));
    } else if (slug === 'stem-water-transport') {
      await mobile.locator('[data-tool="celery"]').tap();
      await mobile.locator('[data-target="test"]').tap();
      await mobile.waitForFunction(() => document.querySelector('.paired-observations')?.innerHTML.includes('cde0a3'));
    } else {
      await mobile.locator('[data-tool="coverslip"]').tap();
      await mobile.locator('[data-target="slide"]').tap();
      await mobile.waitForFunction(() => document.querySelector('.sim-feedback')?.textContent.includes('đặt mẫu'));
    }
    await touch.close();
    assert.deepEqual(errors, []);
    console.log(`PASS ${slug}: sources/keyboard/conditions/wrong/completion/reset/320/touch`);
  } finally { await browser.close(); }
}
