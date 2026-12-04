import { escapeHtml, experimentArt } from './catalog.js';
import { createLocalTransport } from './simulation/local-transport.js';
import { mountMicroscope } from './views/microscope-view.js';
import { mountPhotosynthesis } from './views/photosynthesis-view.js';
import { mountGermination } from './views/germination-view.js';
import { mountSpecimen } from './views/specimen-view.js';
import { mountWater } from './views/water-view.js';
import { mountDigestion, mountVentilation } from './views/physiology-view.js';
import { mountMitosis, mountDna } from './views/genetics-view.js';
import { mountLab3dView } from './views/lab-mode-view.js';
import { getLabPractice } from './views/lab-practice-catalog.js';

export const simulatorRegistry = new Map();
simulatorRegistry.set('onion-epidermis@1', mountMicroscope);
simulatorRegistry.set('photosynthesis-light@1', mountPhotosynthesis);
simulatorRegistry.set('seed-germination@1', mountGermination);
simulatorRegistry.set('protist-observation@1', (container, context) => mountSpecimen(container, context, ['euglena', 'paramecium']));
simulatorRegistry.set('cell-comparison@1', (container, context) => mountSpecimen(container, context, ['leaf', 'animal']));
simulatorRegistry.set('stem-water-transport@1', mountWater);
simulatorRegistry.set('starch-digestion@1', mountDigestion);
simulatorRegistry.set('lung-ventilation@1', mountVentilation);
simulatorRegistry.set('mitosis-model@1', mountMitosis);
simulatorRegistry.set('dna-complement@1', mountDna);

// View mount(container, {dispatch}) -> {render(snapshot), destroy()}.
export function createLabController(container, record, { mount, transportFactory = createLocalTransport, onFeedback = () => {}, onBusy = () => {} }) {
  let transport;
  let view;
  let busy = false;
  let destroyed = false;
  let generation = 0;
  let blocked = false;
  let latest = null, pendingAction = null, notifying = false;
  const observers = new Set();
  const copy = (value) => structuredClone(value);
  function frozen(value) {
    if (value && typeof value === 'object') { Object.values(value).forEach(frozen); Object.freeze(value); }
    return value;
  }
  function getState() { return frozen({ experimentId: record.id, version: record.version, generation, busy, blocked, destroyed, snapshot: copy(latest) }); }
  function notify(listener, type, fields = {}) {
    const previous = notifying; notifying = true;
    try { listener(frozen({ type, ...getState(), ...copy(fields) })); } catch { /* Observers cannot interrupt the existing 2D pipeline. */ }
    finally { notifying = previous; }
  }
  function publish(type, fields) { for (const listener of [...observers]) if (observers.has(listener)) notify(listener, type, fields); }
  async function perform(operation, fallback = 'READY', action = null) {
    if (busy || destroyed || notifying) return;
    busy = true;
    const current = generation;
    container.inert = true;
    container.setAttribute('aria-busy', 'true');
    onBusy(true);
    publish('status');
    try {
      const snapshot = await operation();
      if (!destroyed && current === generation) {
        blocked = false; latest = copy(snapshot); pendingAction = null;
        view.render(snapshot); onFeedback(snapshot.feedback_code || fallback, false, snapshot);
        publish(typeof snapshot.accepted === 'boolean' && action ? 'result' : 'snapshot', { action });
        return snapshot;
      }
    } catch (error) {
      if (!destroyed && current === generation) {
        blocked = Boolean(error.retryable || error.fatal);
        if (!error.retryable) pendingAction = null;
        if (error.snapshot) { latest = copy(error.snapshot); view.render(error.snapshot); }
        onFeedback(error.code === 'INVALID_ACTION' ? 'INVALID_ACTION' : 'ACTION_FAILED', true, error.snapshot, error);
        publish('error', { action, error: { code: error.code, status: error.status, message: error.message,
          retryable: Boolean(error.retryable), fatal: Boolean(error.fatal) } });
      }
    } finally {
      if (!destroyed && current === generation) { busy = false; container.inert = blocked; container.setAttribute('aria-busy', 'false'); onBusy(false); publish('status'); }
    }
  }
  async function dispatch(action) {
    if (blocked || busy || destroyed || notifying) return;
    const request = copy(action); pendingAction = copy(request);
    return perform(() => transport.dispatch(request), 'READY', request);
  }
  async function reset() {
    if (destroyed || busy || notifying) return;
    generation++;
    blocked = false;
    latest = null; pendingAction = null; publish('reset');
    transport?.dispose();
    view?.destroy();
    transport = transportFactory(record.id, record.version);
    view = mount(container, { dispatch });
    return perform(() => transport.getSnapshot());
  }
  const ready = reset();
  return { dispatch, reset, ready, getState,
    subscribe(listener) {
      if (typeof listener !== 'function') throw Error('INVALID_LAB_OBSERVER');
      if (destroyed) { notify(listener, 'destroy'); return () => {}; }
      observers.add(listener); notify(listener, latest ? 'snapshot' : 'status'); return () => observers.delete(listener);
    },
    retry() {
      if (busy || destroyed || notifying) return;
      blocked = false; return perform(() => transport.retry ? transport.retry() : transport.getSnapshot(), 'READY', copy(pendingAction));
    },
    destroy() {
      if (destroyed || notifying) return;
      destroyed = true; generation++; publish('destroy'); observers.clear(); latest = null; pendingAction = null;
      view?.destroy(); transport?.dispose();
    } };
}

export function mountLab(root, record, { transportFactory = createLocalTransport, persisted = false, onNewAttempt } = {}) {
  const mount = simulatorRegistry.get(`${record.id}@${record.version}`);
  if (!mount) return () => {};
  const container = root.querySelector('.simulation-placeholder');
  const resetButton = root.querySelector('.lab-primary .button');
  const progress = root.querySelector('#lab-progress');
  const label = root.querySelector('label[for="lab-progress"]');
  const feedback = label.parentElement.querySelector('.muted');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');
  const status = root.querySelector('.status-label');
  const controls = root.ownerDocument.createElement('div');
  controls.className = 'transport-status';
  controls.innerHTML = '<button class="button button-light retry-action" hidden>Thử lại thao tác đang chờ</button>'
    + (persisted ? '<p><a href="#/student">Lịch sử thực hành của tôi</a></p>' : '');
  label.parentElement.append(controls);
  const retryButton = controls.querySelector('.retry-action');
  const controller = createLabController(container, record, { mount, transportFactory,
    onBusy(busy) { resetButton.disabled = busy; retryButton.disabled = busy; if (busy && persisted) feedback.textContent = 'Đang đồng bộ với máy chủ…'; }, onFeedback(code, invalid, snapshot, error) {
    retryButton.hidden = !invalid || !error?.retryable;
    if (snapshot) {
      const data = snapshot.state.data;
      let step = data.step ?? 0;
      if (record.id === 'photosynthesis-light') {
        const comparable = [0, 50, 100].every((light) => data.trials.some((trial) => trial.light === light && trial.co2 === 100));
        step = data.trials.length ? 2 + Number(comparable) : 1;
      }
      if (record.id === 'seed-germination') step = data.started ? 3 + Number(data.day > 0) : 0;
      progress.value = snapshot.state.status === 'completed' ? record.steps.length : Math.min(step, record.steps.length);
      label.textContent = snapshot.state.status === 'completed' ? 'Đã hoàn thành thực hành' : `Tiến độ: ${progress.value}/${record.steps.length} bước`;
      status.textContent = snapshot.state.status === 'completed' ? 'Hoàn thành' : 'Đang thực hành';
      root.querySelectorAll('.steps > li').forEach((item, index) => { item.dataset.complete = String(index < progress.value); });
      feedback.textContent = persisted
        ? snapshot.score === null ? 'Tiến độ được lưu trên máy chủ · điểm có khi hoàn thành.' : `Điểm quy trình từ máy chủ: ${snapshot.score}/100.`
        : snapshot.score === null ? 'Chế độ khách · không lưu điểm.' : `Điểm minh họa: ${snapshot.score}/100 · không lưu điểm.`;
      if (snapshot.feedback_code === 'COMPLETED') resetButton.focus({ preventScroll: true });
    }
    if (invalid) feedback.textContent = error?.status === 409 && error.snapshot
      ? 'Đã đồng bộ trạng thái máy chủ. Hãy xem lại tiến độ rồi chọn thao tác tiếp theo.'
      : error?.message || (code === 'INVALID_ACTION' ? 'Thao tác không hợp lệ. Hãy kiểm tra lựa chọn.' : 'Chưa thể thực hiện thao tác. Vui lòng thử lại.');
  } });
  const cleanupPreview = mountLab3dView(container, record.id, { practice: getLabPractice(record), labController: controller });
  const retry = () => controller.retry();
  retryButton.addEventListener('click', retry);
  const reset = () => { cleanupPreviewMode(); return persisted ? onNewAttempt?.() : controller.reset(); };
  // Reset follows the existing 2D flow; switching mode never calls reset.
  function cleanupPreviewMode() { root.querySelector('[data-mode="2d"]')?.click(); }
  resetButton.addEventListener('click', reset);
  resetButton.nextElementSibling.textContent = persisted ? 'Tạo lượt mới để làm lại; lượt cũ vẫn được giữ trong lịch sử.' : 'Tạo lượt mới để thực hành lại từ đầu. Chế độ khách không lưu tiến độ.';
  return () => { cleanupPreview(); resetButton.removeEventListener('click', reset); retryButton.removeEventListener('click', retry); controls.remove(); controller.destroy(); };
}

export function renderLab(record) {
  const text = escapeHtml;
  const learning = record.principle ? `<section class="panel learning-content"><h2>Nguyên lý sinh học</h2><p>${text(record.principle)}</p><h2>Kết quả mong đợi</h2><p>${text(record.expected_result)}</p><h2>Giải thích hiện tượng</h2><p>${text(record.explanation)}</p><p class="small">${text(record.curriculum_alignment)} · Nội dung demo chờ giáo viên thẩm định.</p><details><summary>Nguồn tham khảo giáo dục</summary><ul>${record.source_urls.map((url)=>`<li><a href="${text(url)}" target="_blank" rel="noopener noreferrer">${text(new URL(url).hostname)}</a></li>`).join('')}</ul></details></section>` : '';
  return `<a class="back-link" href="#/experiments">Về thư viện thí nghiệm</a>
  <div class="lab-heading"><div><p class="eyebrow">SINH HỌC · KHỐI ${text(record.grade)}</p><h1 tabindex="-1">${text(record.title)}</h1><p>${text(record.description)}</p></div><span class="status-label">Đang phát triển</span></div>
  <div class="lab-layout"><div class="lab-primary">
    <section class="panel tools-panel"><h2>Bàn dụng cụ</h2><p class="muted">Dụng cụ cần tìm hiểu trước khi thực hành</p><ul class="tool-list">${record.tools.map((tool) => `<li>${text(tool)}</li>`).join('')}</ul></section>
    <section class="panel simulation-panel" aria-labelledby="simulation-title"><h2 id="simulation-title">Không gian mô phỏng</h2><div class="simulation-placeholder">${experimentArt(record.id)}<h3>Phòng thực hành đang phát triển</h3><p>Bạn có thể đọc mục tiêu và hướng dẫn ngay bây giờ.<br>Thao tác mô phỏng sẽ được bổ sung sau.</p></div></section>
    <section class="panel"><h2>Tiến độ và phản hồi</h2><label for="lab-progress">Chưa bắt đầu thực hành</label><progress id="lab-progress" value="0" max="${record.steps.length}"></progress><p class="muted">Chưa có lượt thực hành hoặc kết quả mô phỏng.</p><button class="button button-light" disabled>Tạo lượt thực hành mới</button><p class="small">Chức năng này sẽ khả dụng khi mô phỏng được hoàn thiện.</p></section>
  </div><aside class="lab-guide"><section class="panel"><p class="eyebrow">TRƯỚC KHI BẮT ĐẦU</p><h2>Mục tiêu học tập</h2><ul class="objectives">${record.objectives.map((objective) => `<li>${text(objective)}</li>`).join('')}</ul><h2 class="guide-title">Hướng dẫn thực hành</h2><ol class="steps">${record.steps.map((step) => `<li><h3>${text(step.title)}</h3><p>${text(step.instruction)}</p></li>`).join('')}</ol></section></aside></div>
  ${learning}<aside class="notice">Hình ảnh và dữ liệu trong BioLab là mô phỏng minh họa, không phải số liệu thực nghiệm. Demo nội bộ · nội dung chưa được giáo viên thẩm định.</aside>`;
}
