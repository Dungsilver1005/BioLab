const use = (tool, target) => ({ type: 'use_tool', params: { tool, target } });
const action = (type, params = {}) => ({ type, params });
const specimen = (samples) => samples.flatMap((s) => [use(`${s}_sample`, 'slide'), use('coverslip', 'slide'), use('prepared_slide', 'microscope'),
  action('focus', { mode: 'coarse' }), action('set_objective', { x: 40 }), action('focus', { mode: 'fine' }), action('observe')]).concat(action('finish'));
export const plans = {
  'protist-observation': { module: 'protist', wrong: use('coverslip', 'slide'), code: 'SAMPLE_FIRST', happy: specimen(['euglena', 'paramecium']) },
  'cell-comparison': { module: 'cell-comparison', wrong: use('coverslip', 'slide'), code: 'SAMPLE_FIRST', happy: specimen(['leaf', 'animal']) },
  'photosynthesis-light': { module: 'photosynthesis', dragActions: ['set_light'], wrong: action('finish'), code: 'INSUFFICIENT_TRIALS',
    happy: [action('set_light', { level: 0 }), action('run_trial'), action('set_light', { level: 50 }), action('run_trial'), action('set_light', { level: 100 }), action('run_trial'), action('finish')] },
  'seed-germination': { module: 'germination', drag: [action('configure_tray', { tray: 'test', water: true, temperature: 'cold', oxygen: true })],
    wrong: action('advance_day'), code: 'NOT_STARTED', happy: [
      action('configure_tray', { tray: 'test', water: false, temperature: 'cold', oxygen: true }),
      action('configure_tray', { tray: 'test', water: true, temperature: 'cold', oxygen: true }), action('start'),
      ...Array.from({ length: 5 }, () => action('advance_day')), action('finish')] },
  'stem-water-transport': { module: 'water-transport', wrong: use('scissors', 'test'), code: 'START_FIRST', happy: [
    use('celery', 'control'), use('celery', 'test'), use('dye_red', 'test'), action('start'), action('advance_time'), action('advance_time'), use('scissors', 'control'), use('scissors', 'test'), action('finish')] },
  'starch-digestion': { module: 'digestion', wrong: use('iodine', 'test'), code: 'INCUBATE_FIRST', happy: [
    use('starch', 'control'), use('starch', 'test'), use('water', 'control'), use('amylase', 'test'), action('set_temperature', { value: 'warm' }), action('incubate'), use('iodine', 'control'), use('iodine', 'test'), action('finish')] },
  'lung-ventilation': { module: 'ventilation', dragActions: ['move_diaphragm'], wrong: action('move_diaphragm', { direction: 'down' }), code: 'ASSEMBLE_FIRST', happy: [
    use('tube', 'chamber'), use('balloons', 'chamber'), use('membrane', 'chamber'), action('move_diaphragm', { direction: 'down' }),
    action('set_seal', { sealed: true }), action('move_diaphragm', { direction: 'down' }), action('move_diaphragm', { direction: 'up' }), action('finish')] },
  'dna-complement': { module: 'dna', wrong: use('A', 'position_1'), code: 'WRONG_BASE', happy: [
    ...['T', 'A', 'C', 'G', 'G', 'T'].map((base, i) => use(base, `position_${i + 1}`)), action('finish')] },
  'mitosis-model': { module: 'mitosis', wrong: use('chromosome_1', 'equator'), code: 'DUPLICATE_FIRST', happy: [
    action('duplicate'), ...[1, 2, 3, 4].map((n) => use(`chromosome_${n}`, 'equator')), use('spindle', 'cell'), action('separate'), action('divide')] },
};
export async function control(page, action, prefix = '.practice-controls') {
  const p = action.params, root = page.locator(prefix);
  if (action.type === 'set_objective') return root.locator(`[data-objective="${p.x}"]`).click();
  if (action.type === 'focus') return root.locator(`[data-focus="${p.mode}"]`).click();
  if (action.type === 'set_light' || action.type === 'set_co2') return root.locator(`[data-setting="${action.type.slice(4)}"]`).selectOption(String(p.level));
  if (action.type === 'run_trial') return root.locator('[data-run]').click();
  if (action.type === 'set_temperature') return root.locator(`[data-temperature="${p.value}"]`).click();
  if (action.type === 'set_seal') return root.locator(`[data-seal="${p.sealed}"]`).click();
  if (action.type === 'move_diaphragm') return root.locator(`[data-direction="${p.direction}"]`).click();
  if (action.type === 'advance_day') return root.locator('[data-advance]').click();
  if (action.type === 'configure_tray') {
    const data = await page.evaluate(() => window.__labControllers.at(-1).getState().snapshot.state.data), tray = root.locator(`[data-tray="${p.tray}"]`);
    if (data[p.tray].temperature !== p.temperature) return tray.locator('[data-field=temperature]').selectOption(p.temperature);
    for (const field of ['water', 'oxygen']) if (data[p.tray][field] !== p[field]) return tray.locator(`[data-field=${field}]`).setChecked(p[field]);
    throw Error('Test plan must change exactly one tray condition per native event');
  }
  if (await root.locator(`[data-action="${action.type}"]`).count()) return root.locator(`[data-action="${action.type}"]`).click();
  return root.locator(`[data-${action.type}]`).click();
}
