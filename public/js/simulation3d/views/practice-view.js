import { createSceneEngine } from '../core/scene-engine.js';
import { createPracticeSession } from '../experiments/practice-session.js';

// Reuses each lab's existing controls, diagrams and feedback as a presentation
// beside the real 3D objects. Neither view owns a second transport or reducer.
export function mountConfiguredPractice(container, { controller, onFatal = () => {} }, definition) {
  container.innerHTML = `<div class="configured-practice">
    <p class="practice-notice">Thực hành 3D · Cùng tiến trình với chế độ 2D. Hình ảnh và dữ liệu là mô phỏng.</p>
    <p class="practice-feedback" role="status" aria-live="polite"></p>
    <p class="small">Kéo dụng cụ đến đúng mẫu hoặc vị trí. Kéo vùng trống để xoay bàn, cuộn hoặc chụm hai ngón để thu phóng. Esc hủy kéo. Có thể dùng các nút dụng cụ và vị trí bên dưới bằng bàn phím.</p>
    <div class="practice-canvas" role="group" aria-label="Bàn thực hành 3D"></div>
    <p class="practice-selection small" role="status">Chọn dụng cụ để xem tên.</p>
    <p class="practice-snap small" role="status"></p>
    <button type="button" class="button button-light" data-practice-camera-reset>Đặt lại góc nhìn</button>
    <section class="practice-controls" aria-label="Điều khiển và quan sát thí nghiệm"></section>
  </div>`;
  const root = container.firstElementChild, host = root.querySelector('.practice-canvas'), panel = root.querySelector('.practice-controls');
  const feedback = root.querySelector('.practice-feedback'), snapLabel = root.querySelector('.practice-snap');
  let engine, session, view, unsubscribe, disposed = false, settled = '', fatalPending = false;
  const listeners = [];
  function close() { session?.dispose(); unsubscribe?.(); view?.destroy(); for (const [target, type, fn] of listeners.splice(0)) target.removeEventListener(type, fn); }
  function dispose() { if (disposed) return; disposed = true; close(); engine?.dispose(); container.replaceChildren(); }
  function fatal(error) { if (disposed) return; dispose(); onFatal(error); }
  function listen(target, type, fn) { target.addEventListener(type, fn); listeners.push([target, type, fn]); }
  try {
    view = definition.mountControls(panel, { dispatch: (action) => session?.submit(action) });
    engine = createSceneEngine(host, { onFrame: (now) => session?.update(now), onDispose: close, onError: fatal });
    const content = definition.createScene(); content.root.userData.previewOnly = false;
    engine.mountContent(content.root); engine.configureCamera(content.camera);
    const context = engine.getInteractionContext(); context.domElement.tabIndex = 0;
    context.domElement.setAttribute('aria-label', 'Bàn thực hành 3D · kéo dụng cụ; phím mũi tên để xoay, +/− để thu phóng');
    session = createPracticeSession({ definition, controller, content, ...context,
      reducedMotion: () => container.ownerDocument.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onSelection(event) { root.querySelector('.practice-selection').textContent = event.selectedLabel || event.hoverLabel || 'Chọn dụng cụ để xem tên.'; },
      onSnapFeedback(event) { snapLabel.textContent = event.provisional ? 'Đang xác nhận thao tác…' : event.targetId ? `Đích: ${content.registry.get(event.targetId).label}` : ''; },
      onDrop(event) { if (!event.hasSnap) snapLabel.textContent = 'Chưa gắn được. Đưa dụng cụ gần đúng đích rồi thả lại.'; },
      onChange(event) {
        panel.inert = !event.canInteract;
        if (event.error) settled = event.error.message;
        feedback.textContent = event.pending ? 'Đang đồng bộ tiến trình…' : settled;
        if (event.faulted && !fatalPending) { fatalPending = true; queueMicrotask(() => fatal(event.error ?? { code: 'BRIDGE_VISUAL_FAILED' })); }
      } });
    unsubscribe = controller.subscribe((event) => {
      if (disposed || !event.snapshot || !['snapshot', 'result', 'error'].includes(event.type)) return;
      view.render(event.snapshot);
      settled = event.error?.message || panel.querySelector('.sim-feedback')?.textContent || '';
      feedback.textContent = settled;
    });
    listen(root.querySelector('[data-practice-camera-reset]'), 'click', () => engine.resetCamera());
    listen(context.domElement, 'keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-'].includes(event.key)) return;
      event.preventDefault(); const { camera, controls } = context, offset = camera.position.clone().sub(controls.target);
      if (event.key.startsWith('Arrow')) offset.applyAxisAngle({ x: 0, y: 1, z: 0 }, event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -.12 : .12);
      else offset.multiplyScalar(event.key === '-' ? 1.1 : .9);
      offset.clampLength(4, 22); camera.position.copy(controls.target).add(offset); controls.update();
    });
    return Object.freeze({ dispose });
  } catch (error) { dispose(); throw error; }
}
