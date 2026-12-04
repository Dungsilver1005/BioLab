import { readFile } from 'node:fs/promises';
import { installSelectionHarness } from './selection-fixture.mjs';

export async function installEffectsHarness(page) {
  for (const path of ['core/effect-controller', 'experiments/onion-effects']) {
    const source = await readFile(new URL(`../../public/js/simulation3d/${path}.js`, import.meta.url), 'utf8');
    await page.route(`**/js/simulation3d/${path}.js`, (route) => route.fulfill({ contentType: 'text/javascript', body: source }));
  }
  const recorded = JSON.parse(await readFile(new URL('../fixtures/simulation/onion-epidermis.json', import.meta.url), 'utf8'))[0].actions;
  const events = recorded.filter((entry) => entry.expected?.state).map((entry, i) => ({ ...entry.expected, action: entry.action, last_seq: i + 1 }));
  await installSelectionHarness(page, { snap: true });
  await page.evaluate(async (events) => {
    const { createEffectController } = await import('/js/simulation3d/core/effect-controller.js');
    const { createOnionEffectsView } = await import('/js/simulation3d/experiments/onion-effects.js');
    const h = window.__selectionHarness; h.selection.setEnabled(false); h.snap.rollback();
    h.section.querySelector('h2').textContent = 'Kiểm thử hiệu ứng thí nghiệm 3D';
    h.section.querySelector('#selection-status').hidden = true;
    h.section.querySelector('#snap-status').hidden = true;
    const initial = { state: events[0].state, last_seq: 0 }, feedback = [], resources = new Set();
    const counts = { geometry: 0, material: 0, frames: 0 }, listeners = [];
    function listen(target, type, fn, options) {
      target.addEventListener(type, fn, options); listeners.push([target, type, fn, options]);
    }
    const panel = document.createElement('div'); panel.id = 'effects-controls';
    const notice = document.createElement('p'); notice.textContent = 'KẾT QUẢ FIXTURE · Chỉ kiểm thử hiệu ứng, chưa kết nối nghiệp vụ.';
    const status = document.createElement('p'); status.id = 'effects-status'; status.setAttribute('role', 'status'); status.style.minHeight = '3em';
    const caption = document.createElement('p'); caption.id = 'effects-caption'; caption.style.minHeight = '4.5em';
    const buttons = document.createElement('div'); buttons.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px';
    for (const [key, label] of [['error', 'Fixture lỗi'], ['peel', 'Lấy biểu bì'], ['sample', 'Đặt mẫu'], ['water', 'Nhỏ nước'],
      ['cover', 'Phủ lamen'], ['mount', 'Đặt lên kính'], ['observe', 'Snapshot quan sát 40×'], ['cancel', 'Hủy hiệu ứng'],
      ['reset', 'Reset fixture'], ['2d', 'Ẩn 3D'], ['3d', 'Hiện 3D']]) {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.effect = key; button.textContent = label; buttons.append(button);
    }
    panel.append(notice, status, caption, buttons); h.section.insertBefore(panel, h.canvas.parentElement);
    let effects, latest = initial, disposed = false, latePlay = () => false;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    function track({ child }) {
      if (child.name !== 'onion-effects') return;
      child.traverse((o) => {
        if (!o.geometry) return; resources.add(o);
        o.geometry.addEventListener('dispose', () => counts.geometry++); o.material.addEventListener('dispose', () => counts.material++);
      });
    }
    listen(h.engine.scene, 'childadded', track);
    function mount() {
      if (disposed || (effects && !effects.getState().disposed)) return;
      h.canvas.parentElement.style.display = ''; h.engine.resize();
      effects = createEffectController({ view: createOnionEffectsView({ scene: h.engine.scene, content: h.content }),
        reducedMotion: () => media.matches, onFeedback(event) {
          feedback.push(event); status.dataset.kind = event.kind;
          status.textContent = `Fixture · ${event.message}`;
          caption.textContent = event.caption ?? event.message;
        } });
      effects.syncFromState(latest);
    }
    const render = h.renderer.render;
    h.renderer.render = (...args) => { counts.frames++; effects?.update(performance.now()); return render(...args); };
    function playIndex(index) {
      const event = events[index]; latest = event;
      return effects.play(event, { generation: effects.getState().generation });
    }
    function suspend() {
      const previous = effects, generation = previous.getState().generation;
      latePlay = () => previous.play(events[8], { generation });
      effects.dispose(); h.canvas.parentElement.style.display = 'none'; h.engine.resize();
    }
    function reset() { latest = initial; effects.syncFromState(initial, { reset: true }); }
    function click(event) {
      const key = event.target.closest('[data-effect]')?.dataset.effect;
      const indices = { error: 0, peel: 4, sample: 5, water: 6, cover: 7, mount: 8, observe: 21 };
      if (Object.hasOwn(indices, key)) playIndex(indices[key]);
      else if (key === 'cancel') effects.cancel(); else if (key === 'reset') reset();
      else if (key === '2d') suspend(); else if (key === '3d') mount();
    }
    function cleanup() {
      if (disposed) return; disposed = true; effects?.dispose();
      h.renderer.render = render;
      for (const [target, type, fn, options] of listeners.splice(0)) target.removeEventListener(type, fn, options);
    }
    listen(panel, 'click', click); listen(window, 'hashchange', cleanup, true);
    listen(h.canvas, 'webglcontextlost', cleanup, true);
    window.__effectsHarness = { events, initial, feedback, resources, counts, mount, suspend, reset, playIndex,
      controller: () => effects, latePlay: () => latePlay(), cleanup, listeners: () => listeners.length };
    mount(); scrollTo(0, 0);
  }, events);
}
