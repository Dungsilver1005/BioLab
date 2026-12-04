// This adapter is deliberately lightweight: no Three.js imports on the 2D path.
import { LAB_PREVIEW_CATALOG } from './lab-preview-catalog.js';
import { createPracticeController } from './practice-controller.js';
import { reportSceneFailure } from './scene-diagnostics.js';
export const supportsLab3d = (slug) => Object.hasOwn(LAB_PREVIEW_CATALOG, slug);

const loadPreview = async (slug) => {
  const [view, registry] = await Promise.all([import('../simulation3d/views/lab3d-view.js'), import('../simulation3d/experiments/experiment-registry.js')]);
  const createContent = await registry.loadExperiment3d(slug);
  return { ...view, createContent };
};

function failureMessage(error) {
  if (error?.code === 'WEBGL_UNAVAILABLE') return 'Thiết bị chưa hỗ trợ WebGL2. Bạn vẫn có thể thực hành 2D.';
  if (error?.code === 'WEBGL_CONTEXT_LOST') return 'Kết nối đồ họa 3D bị gián đoạn. Bạn có thể tiếp tục thực hành 2D.';
  return 'Chưa thể tải hoặc hiển thị mô phỏng 3D. Bạn vẫn có thể thực hành 2D.';
}

// Presentation lifecycle only. Never receives a transport, attempt, or reducer.
export function createPreviewController({ container, slug, load = loadPreview, onChange = () => {} }) {
  let mode = '2d', generation = 0, destroyed = false, engine;
  let cameraTarget = [0, .5, 0];
  const notify = (loading = false, message = '') => onChange({ mode, loading, message });
  function release() {
    const previous = engine; engine = undefined;
    try { previous?.dispose(); } catch (error) { reportSceneFailure(error, 'preview dispose'); }
  }
  function select2d(message = '') {
    if (destroyed) return;
    generation++;
    mode = '2d';
    release();
    notify(false, message);
  }
  async function select3d() {
    if (destroyed || mode === '3d') return;
    const current = ++generation;
    mode = '3d';
    notify(true);
    const live = () => !destroyed && current === generation;
    try {
      const { createSceneEngine, createContent } = await load(slug);
      if (!live()) return;
      engine = createSceneEngine(container, { onError(error) { if (live()) { reportSceneFailure(error, 'preview runtime'); select2d(failureMessage(error)); } } });
      const content = createContent();
      engine.mountContent(content.root);
      engine.configureCamera?.(content.camera);
      cameraTarget = content.camera?.target ?? [0, .5, 0];
      if (!live()) { release(); return; }
      notify();
    } catch (error) { if (live()) { reportSceneFailure(error, 'preview load/mount'); select2d(failureMessage(error)); } }
  }
  notify();
  return {
    select2d, select3d,
    resetCamera() { engine?.resetCamera(); },
    moveCamera(key) {
      if (!engine) return;
      const p = engine.camera.position;
      const [tx, ty, tz] = cameraTarget;
      const radius = Math.hypot(p.x - tx, p.y - ty, p.z - tz);
      let azimuth = Math.atan2(p.x - tx, p.z - tz), polar = Math.acos((p.y - ty) / radius), distance = radius;
      if (key === 'ArrowLeft') azimuth -= 0.12;
      if (key === 'ArrowRight') azimuth += 0.12;
      if (key === 'ArrowUp') polar -= 0.1;
      if (key === 'ArrowDown') polar += 0.1;
      if (key === '+' || key === '=') distance *= 0.9;
      if (key === '-') distance *= 1.1;
      polar = Math.max(Math.PI / 12, Math.min(Math.PI / 2 - 0.08, polar));
      distance = Math.max(4, Math.min(22, distance));
      azimuth = Math.max(-Math.PI, Math.min(Math.PI, azimuth));
      p.set(tx + distance * Math.sin(polar) * Math.sin(azimuth), ty + distance * Math.cos(polar), tz + distance * Math.sin(polar) * Math.cos(azimuth));
    },
    dispose() { if (destroyed) return; destroyed = true; generation++; release(); },
  };
}

export function mountLab3dView(view2d, slug, options = {}) {
  if (!supportsLab3d(slug)) return () => {};
  const document = view2d.ownerDocument;
  const practice = options.practice && options.labController ? options.practice : null;
  let mode = '2d';
  const shell = document.createElement('div');
  shell.className = 'lab-view-adapter';
  shell.innerHTML = `<div class="lab-view-modes" role="group" aria-label="Chế độ mô phỏng">
    <button type="button" class="button button-light" data-mode="2d" aria-pressed="true">Thực hành 2D</button>
    <button type="button" class="button button-light" data-mode="3d" aria-pressed="false">Xem trước 3D</button>
    ${practice ? '<button type="button" class="button button-light" data-mode="practice" aria-pressed="false">Thực hành 3D</button>' : ''}
    </div><p class="lab-view-status small" role="status" aria-live="polite"></p>
    <section class="lab-preview" aria-label="Xem trước thí nghiệm 3D" hidden>
      <p class="lab-preview-notice">Xem trước 3D — thực hành và chấm điểm trong chế độ 2D.</p>
      <p class="small" id="lab-camera-help">Kéo chuột hoặc vuốt một ngón để xoay. Cuộn chuột hoặc chụm hai ngón để thu phóng. Khi chọn khung 3D: phím mũi tên để xoay, +/− để thu phóng. Vuốt ngoài khung để cuộn trang.</p>
      <div class="lab-preview-canvas" tabindex="0" role="group" aria-label="Điều khiển camera 3D" aria-describedby="lab-camera-help"></div>
      <div class="lab-preview-actions"><button type="button" class="button button-light" data-camera-reset>Đặt lại góc nhìn</button><button type="button" class="button button-light" data-return-2d>Quay lại 2D</button></div>
      <p class="small lab-preview-inventory"></p>
    </section>${practice ? '<section class="lab-practice" aria-label="Thực hành thí nghiệm 3D" hidden><div class="lab-practice-content"></div><div class="lab-preview-actions"><button type="button" class="button button-light" data-practice-return-2d>Quay lại 2D</button></div></section>' : ''}`;
  view2d.before(shell);
  shell.querySelector('.lab-preview-inventory').textContent = `${LAB_PREVIEW_CATALOG[slug]} Cảnh minh họa cố định, không phản ánh tiến độ 2D. Chưa hỗ trợ thao tác thực hành trong 3D.`;
  const preview = shell.querySelector('.lab-preview');
  const container = shell.querySelector('.lab-preview-canvas');
  const status = shell.querySelector('.lab-view-status');
  const two = shell.querySelector('[data-mode="2d"]');
  const three = shell.querySelector('[data-mode="3d"]');
  const reset = shell.querySelector('[data-camera-reset]');
  const practiceButton = shell.querySelector('[data-mode="practice"]'), practicePane = shell.querySelector('.lab-practice');
  function display(next, loading, message) {
    const restoreFocus = next === '2d' && mode !== '2d' && (Boolean(message) || preview.contains(document.activeElement) || practicePane?.contains(document.activeElement));
    mode = next; view2d.hidden = mode !== '2d'; preview.hidden = mode !== '3d';
    if (practicePane) { practicePane.hidden = mode !== 'practice'; practicePane.setAttribute('aria-busy', String(mode === 'practice' && loading)); }
    shell.dataset.viewMode = mode;
    two.setAttribute('aria-pressed', String(mode === '2d')); three.setAttribute('aria-pressed', String(mode === '3d'));
    practiceButton?.setAttribute('aria-pressed', String(mode === 'practice'));
    preview.setAttribute('aria-busy', String(mode === '3d' && loading)); reset.disabled = loading;
    status.textContent = message || (loading ? 'Đang tải cảnh thí nghiệm 3D…' : ''); status.hidden = !status.textContent;
    if (restoreFocus) two.focus({ preventScroll: true });
  }
  const controller = createPreviewController({ container, slug, ...options, onChange({ mode, loading, message }) {
    if (mode === '3d' || shell.dataset.viewMode !== 'practice') display(mode, loading, message);
  } });
  const practiceController = practice ? createPracticeController({ container: practicePane.querySelector('.lab-practice-content'),
    controller: options.labController, load: practice.load, failureMessage,
    onChange({ active, loading, message }) { if (active || mode === 'practice') display(active ? 'practice' : '2d', loading, message); } }) : null;
  const click = (event) => {
    if (event.target.closest('[data-mode="3d"]')) { practiceController?.select2d(); controller.select3d(); }
    if (event.target.closest('[data-mode="practice"]')) { controller.select2d(); practiceController?.select3d(); }
    if (event.target.closest('[data-mode="2d"], [data-return-2d], [data-practice-return-2d]')) { controller.select2d(); practiceController?.select2d(); }
    if (event.target.closest('[data-camera-reset]')) controller.resetCamera();
  };
  const keydown = (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-'].includes(event.key)) return;
    event.preventDefault(); controller.moveCamera(event.key);
  };
  shell.addEventListener('click', click);
  container.addEventListener('keydown', keydown);
  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    practiceController?.dispose();
    controller.dispose();
    shell.removeEventListener('click', click);
    container.removeEventListener('keydown', keydown);
    view2d.hidden = false;
    shell.remove();
  };
}
