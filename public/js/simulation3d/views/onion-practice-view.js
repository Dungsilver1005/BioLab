import { createSceneEngine } from '../core/scene-engine.js';
import { createOnionWorkbench } from '../experiments/onion-workbench.js';
import { createOnionPracticeSession } from '../experiments/onion-practice-session.js';
import { ONION_HINTS, ONION_MESSAGES, drawOnionScope, onionScopeCaption } from '../../views/onion-presentation.js';

// Pilot-only UI/configuration. The session/bridge dispatches into the controller
// already mounted for 2D; this view never creates a transport or an attempt.
export function mountPracticeView(container, { controller, onFatal = () => {} }) {
  const document = container.ownerDocument, window = document.defaultView;
  container.innerHTML = `<div class="onion-practice">
    <p class="practice-notice">Thực hành 3D · Cùng tiến trình với chế độ 2D.</p>
    <p class="practice-hint">Đang tải tiến trình thực hành…</p>
    <p class="practice-feedback" role="status" aria-live="polite"></p>
    <div class="practice-layout"><div>
      <p id="practice-camera-help" class="small">Kéo nhíp đến củ hành hoặc kéo dụng cụ đến đúng đích. Kéo vùng trống để xoay bàn; cuộn hoặc chụm hai ngón để thu phóng. Dùng phím mũi tên và +/− khi chọn khung 3D. Esc để hủy kéo.</p>
      <div class="practice-canvas" role="group" aria-label="Bàn thực hành 3D" aria-describedby="practice-camera-help"></div>
      <p class="practice-selection small" role="status">Chọn dụng cụ để xem tên.</p>
      <p class="practice-snap small" role="status"></p>
      <button type="button" class="button button-light" data-practice-camera-reset>Đặt lại góc nhìn</button>
    </div><section class="practice-observation" aria-labelledby="practice-scope-title">
      <h3 id="practice-scope-title">Quan sát qua kính</h3>
      <canvas width="360" height="360" role="img" aria-label="Sơ đồ biểu bì hành"></canvas>
      <p class="practice-scope-caption small"></p>
      <div class="practice-objectives" role="group" aria-label="Vật kính thực hành 3D">${[4, 10, 40].map((x) => `<button type="button" class="button button-light" data-practice-objective="${x}" aria-pressed="false">${x}×</button>`).join('')}</div>
      <div class="practice-focus"><button type="button" class="button button-light" data-practice-focus="coarse">Chỉnh thô</button><button type="button" class="button button-light" data-practice-focus="fine">Chỉnh tinh</button></div>
      <button type="button" class="button button-primary" data-practice-observe>Quan sát và hoàn thành</button>
      <p class="small">Sơ đồ minh họa · Thị kính giả định 10×. Tiêu bản không nhuộm không đảm bảo thấy nhân.</p>
    </section></div>
    <p class="small">Tiến độ, điểm và thao tác tạo lượt mới nằm ở phần Tiến độ và phản hồi bên dưới.</p>
  </div>`;
  const root = container.firstElementChild, canvasHost = root.querySelector('.practice-canvas');
  const feedback = root.querySelector('.practice-feedback'), hint = root.querySelector('.practice-hint');
  const scopeHost = root.querySelector('.practice-observation'), scope = scopeHost.querySelector('canvas'), ctx = scope.getContext('2d');
  const selectionLabel = root.querySelector('.practice-selection'), snapLabel = root.querySelector('.practice-snap');
  let engine, session, observer, unsubscribe, disposed = false, latest, settledFeedback, fatalPending = false;
  const listeners = [];
  function listen(target, type, fn, options) { target.addEventListener(type, fn, options); listeners.push([target, type, fn, options]); }
  function closeConsumers() {
    session?.dispose(); unsubscribe?.(); observer?.disconnect();
    for (const [target, type, fn, options] of listeners.splice(0)) target.removeEventListener(type, fn, options);
  }
  function dispose() { if (disposed) return; disposed = true; closeConsumers(); engine?.dispose(); container.replaceChildren(); }
  function fatal(error) { if (disposed) return; dispose(); onFatal(error); }
  function draw() { if (latest) drawOnionScope(scope, latest, scopeHost.clientWidth, ctx); }
  function render(event) {
    if (disposed || !event.snapshot || !['snapshot', 'result', 'error'].includes(event.type)) return;
    latest = event.snapshot;
    const { step, objective } = latest.state.data, complete = latest.state.status === 'completed';
    hint.textContent = complete ? 'Đã hoàn thành. Bạn có thể tạo lượt thực hành mới.' : `Bước ${Math.min(step + 1, 6)}/6 · ${ONION_HINTS[step]}`;
    const caption = onionScopeCaption(latest); root.querySelector('.practice-scope-caption').textContent = caption;
    scope.setAttribute('aria-label', `${caption} · Sơ đồ tế bào biểu bì hành`);
    root.querySelectorAll('[data-practice-objective]').forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.practiceObjective) === objective)));
    settledFeedback = { message: event.type === 'error' ? event.error.message : ONION_MESSAGES[latest.feedback_code || 'READY'] || 'Hãy tiếp tục theo hướng dẫn.',
      kind: event.type === 'error' || latest.accepted === false ? 'error' : 'success' };
    feedback.textContent = settledFeedback.message; feedback.dataset.kind = settledFeedback.kind;
    draw();
  }
  function moveCamera(key) {
    const { camera, controls } = engine.getInteractionContext(), p = camera.position, t = controls.target;
    const radius = p.distanceTo(t); let azimuth = Math.atan2(p.x - t.x, p.z - t.z), polar = Math.acos((p.y - t.y) / radius), distance = radius;
    if (key === 'ArrowLeft') azimuth -= .12; if (key === 'ArrowRight') azimuth += .12;
    if (key === 'ArrowUp') polar -= .1; if (key === 'ArrowDown') polar += .1;
    if (key === '+' || key === '=') distance *= .9; if (key === '-') distance *= 1.1;
    polar = Math.max(Math.PI / 12, Math.min(Math.PI / 2 - .08, polar)); distance = Math.max(4, Math.min(22, distance));
    azimuth = Math.max(-Math.PI, Math.min(Math.PI, azimuth));
    p.set(t.x + distance * Math.sin(polar) * Math.sin(azimuth), t.y + distance * Math.cos(polar), t.z + distance * Math.sin(polar) * Math.cos(azimuth));
    controls.update();
  }
  try {
    engine = createSceneEngine(canvasHost, { onFrame(now) { session?.update(now); }, onDispose: closeConsumers, onError: fatal });
    const content = createOnionWorkbench(); engine.mountContent(content.root);
    content.root.userData.previewOnly = false;
    engine.configureCamera({ position: [5.5, 5.8, 7], target: [0, .55, 0] });
    const context = engine.getInteractionContext(); context.domElement.tabIndex = 0;
    context.domElement.setAttribute('aria-label', 'Bàn thực hành 3D · kéo dụng cụ, xoay vùng trống');
    session = createOnionPracticeSession({ controller, ...context, content,
      reducedMotion: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onSelection(event) { selectionLabel.textContent = event.selectedLabel ? `Đã chọn: ${event.selectedLabel}` : event.hoverLabel ? `Dụng cụ: ${event.hoverLabel}` : 'Chọn dụng cụ để xem tên.'; if (event.selectedLabel) feedback.textContent = ''; },
      onSnapFeedback(event) { snapLabel.textContent = event.provisional ? 'Đã gắn tạm · đang xác nhận thao tác…' : event.targetId ? `Gần đúng đích: ${content.registry.get(event.targetId).label}.` : ''; },
      onDrop(event) { if (!event.hasSnap) snapLabel.textContent = 'Chưa gắn được. Đưa dụng cụ gần đúng đích rồi thả lại.'; },
      onChange(event) {
        root.querySelectorAll('[data-practice-objective], [data-practice-focus], [data-practice-observe]').forEach((button) => { button.disabled = !event.canInteract; });
        if (event.error) settledFeedback = { message: event.error.message, kind: 'error' };
        if (event.pending && !event.error) { feedback.textContent = 'Đang đồng bộ tiến trình…'; feedback.dataset.kind = 'pending'; }
        else if (settledFeedback) { feedback.textContent = settledFeedback.message; feedback.dataset.kind = settledFeedback.kind; }
        if (event.faulted && !fatalPending) { fatalPending = true; queueMicrotask(() => fatal(event.error ?? { code: 'BRIDGE_VISUAL_FAILED' })); }
      } });
    unsubscribe = controller.subscribe(render);
    listen(root, 'click', (event) => {
      const button = event.target.closest('button'); if (!button || button.disabled || disposed) return;
      if (button.hasAttribute('data-practice-camera-reset')) engine.resetCamera();
      else if (button.hasAttribute('data-practice-objective')) void session.submit({ version: 1, type: 'control', control: 'objective', value: Number(button.dataset.practiceObjective) });
      else if (button.hasAttribute('data-practice-focus')) void session.submit({ version: 1, type: 'control', control: 'focus', value: button.dataset.practiceFocus });
      else if (button.hasAttribute('data-practice-observe')) void session.submit({ version: 1, type: 'control', control: 'observe' });
    });
    listen(context.domElement, 'keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-'].includes(event.key)) return;
      event.preventDefault(); moveCamera(event.key);
    });
    observer = new window.ResizeObserver(draw); observer.observe(scopeHost);
    return Object.freeze({ dispose });
  } catch (error) { dispose(); throw error; }
}
