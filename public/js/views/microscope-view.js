import { ONION_MESSAGES as messages, ONION_HINTS as hints, drawOnionScope } from './onion-presentation.js';
const tools = [['forceps', 'Kẹp lấy mẫu', 'M12 5 7 30m5-25 6 25m-11 0 3 4m8-4-3 4'], ['onion_sample', 'Mẫu biểu bì', 'M5 10h25v18H5zm8 0v18m9-18v18M5 19h25'], ['dropper', 'Ống nhỏ nước', 'm20 5 9 8-15 17-6-5zm-12 23-3 6'], ['coverslip', 'Lamen', 'm7 10 20-4 4 20-20 4z'], ['prepared_slide', 'Tiêu bản', 'M3 11h30v15H3zm10 3h10v9H13z']];
const icon = (path) => `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function mountMicroscope(container, { dispatch }) {
  container.classList.add('sim-workbench');
  container.innerHTML = `<p class="eyebrow">CHUẨN BỊ TIÊU BẢN</p><p>Kéo dụng cụ đến vị trí cần dùng, hoặc chọn dụng cụ rồi chọn vị trí.</p>
    <div class="sim-tools" role="group" aria-label="Chọn dụng cụ">${tools.map(([id, label, path]) => `<button type="button" class="sim-tool" draggable="true" data-tool="${id}" aria-pressed="false">${icon(path)}<span>${label}</span></button>`).join('')}</div>
    <p class="sim-selection" aria-live="polite">Chưa chọn dụng cụ</p>
    <div class="sim-targets" role="group" aria-label="Chọn vị trí sử dụng">
      <button type="button" data-target="onion">${icon('M18 3c-1 10-13 9-13 20 0 15 26 15 26 0C31 12 19 13 18 3zm0 8c-12 16-4 25 0 25m0-25c12 16 4 25 0 25')}<span>Củ hành</span></button>
      <button type="button" data-target="slide">${icon('M3 11h30v15H3zm9 3h12v9H12z')}<span>Lam kính</span><small class="slide-stage">Chưa có mẫu</small></button>
      <button type="button" data-target="microscope">${icon('m14 3 10 5-3 6-10-5zm7 11c17 6 12 18 0 18M8 22h16m-8 0v10M5 33h27')}<span>Kính hiển vi</span></button>
    </div>
    <p class="sim-hint"></p><div class="microscope-observation"><canvas width="360" height="360" role="img" aria-label="Thị trường kính hiển vi mô phỏng"></canvas><p class="scope-caption">Chưa có tiêu bản trên kính</p></div>
    <div class="sim-controls" role="group" aria-label="Vật kính"><span>Vật kính</span>${[4, 10, 40].map((x) => `<button type="button" data-objective="${x}" aria-pressed="false">${x}×</button>`).join('')}</div>
    <div class="sim-controls"><button type="button" data-focus="coarse">Chỉnh thô</button><button type="button" data-focus="fine">Chỉnh tinh</button><button type="button" data-observe class="button-primary">Quan sát và hoàn thành</button></div>
    <p class="sim-feedback" role="status" aria-live="polite"></p><p class="small">Sơ đồ minh họa · thị kính giả định 10×. Không khẳng định quan sát thấy nhân trên tiêu bản không nhuộm.</p>`;
  const lifecycle = new AbortController();
  let selected = null;
  let snapshot;
  const canvas = container.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  function select(tool) {
    selected = tool;
    container.querySelectorAll('[data-tool]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.tool === tool)));
    container.querySelector('.sim-selection').textContent = tool ? `Đã chọn: ${tools.find(([id]) => id === tool)?.[1]}. Chọn vị trí sử dụng.` : 'Chưa chọn dụng cụ';
  }
  function use(tool, target) { select(null); dispatch({ type: 'use_tool', params: { tool, target } }); }
  container.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const { tool, target, objective, focus } = button.dataset;
    if (tool) select(tool);
    else if (target) {
      if (selected) use(selected, target);
      else container.querySelector('.sim-selection').textContent = 'Hãy chọn một dụng cụ trước.';
    } else if (objective) dispatch({ type: 'set_objective', params: { x: Number(objective) } });
    else if (focus) dispatch({ type: 'focus', params: { mode: focus } });
    else if (button.hasAttribute('data-observe')) dispatch({ type: 'observe', params: {} });
  }, { signal: lifecycle.signal });
  container.addEventListener('dragstart', (event) => {
    const tool = event.target.closest('[data-tool]')?.dataset.tool;
    if (!tool || snapshot?.state.status === 'completed') { event.preventDefault(); return; }
    event.dataTransfer.setData('text/plain', tool);
    event.dataTransfer.effectAllowed = 'copy';
    select(tool);
  }, { signal: lifecycle.signal });
  container.addEventListener('dragover', (event) => {
    if (event.target.closest('[data-target]') && selected) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }
  }, { signal: lifecycle.signal });
  container.addEventListener('drop', (event) => {
    const target = event.target.closest('[data-target]')?.dataset.target;
    if (!target || !selected || snapshot?.state.status === 'completed') return;
    event.preventDefault();
    const tool = event.dataTransfer.getData('text/plain');
    if (tools.some(([id]) => id === tool)) use(tool, target);
  }, { signal: lifecycle.signal });
  function draw() { drawOnionScope(canvas, snapshot, container.clientWidth, ctx); }
  const observer = new ResizeObserver(draw); observer.observe(container);
  return {
    render(next) {
      snapshot = next;
      const { step, objective, focused } = next.state.data;
      const complete = next.state.status === 'completed';
      container.querySelector('.sim-feedback').textContent = messages[next.feedback_code || 'READY'] || 'Hãy thử lại thao tác.';
      container.querySelector('.sim-feedback').dataset.kind = next.accepted === false ? 'error' : 'success';
      container.querySelector('.sim-hint').textContent = complete ? 'Đã hoàn thành. Bạn có thể tạo lượt thực hành mới.' : `Bước ${Math.min(step + 1, 6)}/6 · ${hints[step]}`;
      container.querySelector('.slide-stage').textContent = ['Chưa có mẫu', 'Chưa có mẫu', 'Đã đặt mẫu', 'Đã nhỏ nước', 'Đã phủ lamen', 'Đã đặt lên kính'][step];
      container.querySelector('.scope-caption').textContent = step < 5 ? 'Chưa có tiêu bản trên kính' : `${objective}× · Tổng độ phóng đại ${objective * 10}× · ${focused ? 'Đã lấy nét: thấy thành tế bào' : 'Chưa lấy nét: ảnh mờ'}`;
      canvas.setAttribute('aria-label', container.querySelector('.scope-caption').textContent + ' · Sơ đồ tế bào biểu bì hành');
      container.querySelectorAll('[data-objective]').forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.objective) === objective)));
      container.querySelectorAll('button').forEach((button) => { button.disabled = complete; });
      draw();
    },
    destroy() { lifecycle.abort(); observer.disconnect(); container.classList.remove('sim-workbench'); },
  };
}
