import { readFile } from 'node:fs/promises';
import { installSelectionHarness } from './selection-fixture.mjs';

// Observer wrapper around the real lab factory; same mountLab/2D controller,
// view and transports. No alternate business pipeline is mounted by this test.
export async function observeLabController(page) {
  let source = await readFile(new URL('../../public/js/lab.js', import.meta.url), 'utf8');
  source = source.replace('export function createLabController(', 'function createObservedLabController(');
  source += `\nexport function createLabController(...args) {
    const controller = createObservedLabController(...args);
    (window.__labControllers ??= []).push(controller); return controller;
  }\n`;
  await page.route('**/js/lab.js', (route) => route.fulfill({ contentType: 'text/javascript', body: source }));
}

export async function installBridgeHarness(page) {
  for (const path of ['core/experiment-bridge', 'core/effect-controller', 'experiments/onion-action-adapter',
    'experiments/onion-effects', 'experiments/onion-practice-session']) {
    const source = await readFile(new URL(`../../public/js/simulation3d/${path}.js`, import.meta.url), 'utf8');
    await page.route(`**/js/simulation3d/${path}.js`, (route) => route.fulfill({ contentType: 'text/javascript', body: source }));
  }
  await installSelectionHarness(page, { snap: true });
  await page.evaluate(async () => {
    const { createOnionPracticeSession } = await import('/js/simulation3d/experiments/onion-practice-session.js');
    const h = window.__selectionHarness, controller = window.__labControllers.at(-1);
    h.selection.dispose(); h.snap.dispose();
    h.section.querySelector('h2').textContent = 'Kiểm thử bridge 3D · pipeline thực hành hiện có';
    h.section.querySelector('#selection-status').hidden = h.section.querySelector('#snap-status').hidden = true;
    const panel = document.createElement('div'); panel.id = 'bridge-panel';
    const notice = document.createElement('p'); notice.textContent = 'Harness tích hợp · Khách dùng reducer thật; HTTP học sinh được ghi rõ khi dùng mock.';
    const status = document.createElement('p'); status.id = 'bridge-status'; status.setAttribute('role', 'status'); status.style.minHeight = '4em';
    const buttons = document.createElement('div'); buttons.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';
    for (const [key, text] of [['4','4×'],['10','10×'],['40','40×'],['coarse','Chỉnh thô'],['fine','Chỉnh tinh'],['observe','Quan sát'],['2d','Ẩn practice3D'],['3d','Hiện practice3D']]) {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.bridge = key; button.textContent = text; buttons.append(button);
    }
    panel.append(notice, status, buttons); h.section.insertBefore(panel, h.canvas.parentElement);
    const changes = [], feedback = [], listeners = [], resources = new Set(), counts = { geometry: 0, material: 0 };
    const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, options) {
      if (/onion-practice-session\.js/.test(new Error().stack)) listeners.push([this, type, fn, options]);
      return add.call(this, type, fn, options);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, options) {
      const index = listeners.findIndex((r) => r[0] === this && r[1] === type && r[2] === fn && r[3] === options);
      if (index >= 0) listeners.splice(index, 1); return remove.call(this, type, fn, options);
    };
    function track({ child }) {
      if (child.name !== 'onion-effects') return;
      child.traverse((o) => { if (o.geometry) { resources.add(o); o.geometry.addEventListener('dispose', () => counts.geometry++); o.material.addEventListener('dispose', () => counts.material++); } });
    }
    h.engine.scene.addEventListener('childadded', track);
    let session, disposed = false;
    function mount() {
      if (disposed || session && !session.getState().disposed) return;
      h.canvas.parentElement.style.display = ''; h.engine.resize();
      session = createOnionPracticeSession({ controller, scene: h.engine.scene, camera: h.engine.camera, domElement: h.canvas,
        controls: h.controls, content: h.content, reducedMotion: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
        onFeedback(event) { feedback.push(event); status.textContent = `${event.message}${event.caption ? ' · ' + event.caption : ''}`; },
        onChange(event) {
          changes.push(event);
          if (event.error) status.textContent = event.error.message;
          for (const b of buttons.querySelectorAll('[data-bridge]')) if (!['2d','3d'].includes(b.dataset.bridge)) b.disabled = !event.canInteract;
        } });
    }
    function suspend() { session.dispose(); h.canvas.parentElement.style.display = 'none'; h.engine.resize(); }
    async function pointFor(id) {
      const { THREE } = await import('/vendor/three.js'), object = h.content.registry.get(id).object;
      h.engine.scene.updateMatrixWorld(true); h.engine.camera.updateMatrixWorld(true);
      const r = h.canvas.getBoundingClientRect(), points = [new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3())];
      object.traverse((o) => { if (o.geometry) { o.geometry.computeBoundingSphere(); points.push(o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld)); } });
      for (const p of points) { const v = p.project(h.engine.camera), x = r.left + (v.x + 1) * r.width / 2, y = r.top + (1 - v.y) * r.height / 2;
        if (session.pick(x, y)?.objectId === id) return { x, y }; }
      throw Error(`No session hit for ${id}`);
    }
    const render = h.renderer.render;
    const disposeEngine = h.engine.dispose;
    h.engine.dispose = () => { cleanup(); disposeEngine(); };
    h.renderer.render = (...args) => { session?.update(performance.now()); return render(...args); };
    function click(event) {
      const key = event.target.closest('[data-bridge]')?.dataset.bridge;
      if (key === '2d') suspend(); else if (key === '3d') mount();
      else if (['4','10','40'].includes(key)) void session.submit({ version: 1, type: 'control', control: 'objective', value: Number(key) });
      else if (['coarse','fine'].includes(key)) void session.submit({ version: 1, type: 'control', control: 'focus', value: key });
      else if (key === 'observe') void session.submit({ version: 1, type: 'control', control: 'observe' });
    }
    function cleanup() {
      if (disposed) return; disposed = true; session?.dispose();
      panel.removeEventListener('click', click); window.removeEventListener('hashchange', cleanup, true); h.canvas.removeEventListener('webglcontextlost', cleanup, true);
      h.engine.scene.removeEventListener('childadded', track); h.renderer.render = render;
      h.engine.dispose = disposeEngine;
      EventTarget.prototype.addEventListener = add; EventTarget.prototype.removeEventListener = remove;
    }
    panel.addEventListener('click', click); window.addEventListener('hashchange', cleanup, true); h.canvas.addEventListener('webglcontextlost', cleanup, true);
    window.__bridgeHarness = { controller, session: () => session, mount, suspend, cleanup, changes, feedback, resources, counts, listeners, pointFor };
    mount(); scrollTo(0, 0);
  });
}
