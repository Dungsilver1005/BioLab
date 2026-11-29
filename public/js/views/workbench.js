import { escapeHtml } from '../catalog.js';

// Shared source → target interaction. Buttons are the keyboard/touch equivalent
// of dragging; the view delegates every domain decision to its transport.
function toolIcon(id) {
  let shape;
  if (id.startsWith('chromosome_')) shape='<path d="m10 5 16 26M26 5 10 31"/>';
  else if (['A','T','G','C'].includes(id)) shape='<path d="M9 4h18v28H9zm0 10h18m-18 8h18"/>';
  else if (id.endsWith('_sample')) shape='<rect x="3" y="10" width="30" height="16" rx="3"/><ellipse cx="18" cy="18" rx="7" ry="5"/>';
  else if (id==='coverslip'||id==='prepared_slide') shape='<path d="m5 10 24-4 3 21-24 4z"/>';
  else if (id==='scissors') shape='<circle cx="9" cy="27" r="5"/><circle cx="26" cy="27" r="5"/><path d="M11 23 27 3M24 23 8 3"/>';
  else if (id==='celery') shape='<path d="M17 32V9h4v23M19 16Q0 15 5 2q15 0 14 14m0-1Q36 14 31 1q-11 2-12 14"/>';
  else if (id==='balloons') shape='<ellipse cx="11" cy="18" rx="8" ry="12"/><ellipse cx="26" cy="18" rx="8" ry="12"/>';
  else if (id==='tube') shape='<path d="M18 2v16M4 30l14-12 14 12"/>';
  else if (id==='membrane') shape='<path d="M2 20q16-24 32 0M18 9v22"/>';
  else if (id==='spindle') shape='<path d="M2 18Q18 0 34 18 18 36 2 18zm0 0h32"/>';
  else shape='<path d="m20 3 12 10-17 19-9-8zM5 28l-3 6m18-23 5 4"/>';
  return `<svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`;
}
export function toolBench(tools, targets) {
  const text = escapeHtml;
  return `<div class="sim-tools" role="group" aria-label="Chọn dụng cụ">${tools.map(([id, label]) => `<button type="button" class="sim-tool" draggable="true" data-tool="${text(id)}" aria-pressed="false">${toolIcon(id)}<span>${text(label)}</span></button>`).join('')}</div>
    <p class="sim-selection" aria-live="polite">Chọn dụng cụ rồi chọn vị trí, hoặc kéo thả.</p>
    <div class="sim-targets" role="group" aria-label="Chọn vị trí sử dụng">${targets.map(([id, label]) => `<button type="button" data-target="${text(id)}">${text(label)}</button>`).join('')}</div>`;
}

export function bindToolBench(container, dispatch, signal) {
  let selected = null;
  const select = (tool) => {
    selected = tool;
    container.querySelectorAll('[data-tool]').forEach((button) => button.setAttribute('aria-pressed', String(tool === button.dataset.tool)));
    container.querySelector('.sim-selection').textContent = tool
      ? `Đã chọn: ${container.querySelector(`[data-tool="${tool}"]`).textContent}. Chọn vị trí sử dụng.`
      : 'Chọn dụng cụ rồi chọn vị trí, hoặc kéo thả.';
  };
  const use = (target) => {
    if (!selected) return;
    const tool = selected;
    select(null);
    dispatch({ type: 'use_tool', params: { tool, target } });
  };
  container.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    if (button.dataset.tool) select(button.dataset.tool);
    if (button.dataset.target) use(button.dataset.target);
  }, { signal });
  container.addEventListener('dragstart', (event) => {
    const button = event.target.closest('[data-tool]');
    if (!button || button.disabled) { event.preventDefault(); return; }
    select(button.dataset.tool);
    event.dataTransfer.setData('text/plain', selected);
    event.dataTransfer.effectAllowed = 'copy';
  }, { signal });
  container.addEventListener('dragover', (event) => {
    if (selected && event.target.closest('[data-target]:not(:disabled)')) event.preventDefault();
  }, { signal });
  container.addEventListener('drop', (event) => {
    const target = event.target.closest('[data-target]:not(:disabled)');
    if (target && selected && event.dataTransfer.getData('text/plain') === selected) { event.preventDefault(); use(target.dataset.target); }
  }, { signal });
}

export const feedbackMessages = {
  READY: 'Chọn dụng cụ và điều kiện theo hướng dẫn để bắt đầu.',
  OK: 'Đã ghi nhận thao tác. Quan sát sự thay đổi trong mô hình.',
  COMPLETED: 'Đã hoàn thành thực hành. Xem kết quả và giải thích bên dưới.',
  ALREADY_COMPLETED: 'Lượt đã hoàn thành. Tạo lượt mới để làm lại.',
  WRONG_TOOL_TARGET: 'Dụng cụ chưa phù hợp với vị trí này. Hãy kiểm tra mẫu và nơi sử dụng.',
  WRONG_SAMPLE: 'Nước sạch không chứa mẫu cần quan sát. Hãy chọn đúng mẫu sinh vật.',
  SAMPLE_FIRST: 'Cần đặt mẫu lên lam kính trước khi đậy lamen.',
  COVER_FIRST: 'Hãy đậy lamen lên mẫu trước khi đặt tiêu bản lên kính.',
  NOT_MOUNTED: 'Cần chuẩn bị tiêu bản và đưa lên kính trước.',
  FOCUS_FIRST: 'Hãy lấy nét ở vật kính hiện tại trước khi quan sát hoặc tăng vật kính.',
  USE_FINE_FOCUS: 'Ở vật kính 40×, dùng chỉnh tinh để tránh làm hỏng tiêu bản.',
  HIGH_POWER: 'Sau khi tìm mẫu ở 10× và lấy nét, chuyển lên 40× để quan sát chi tiết.',
  COMPARE_FIRST: 'Cần quan sát đủ hai mẫu trước khi hoàn thành so sánh.',
  LOCKED: 'Điều kiện đã được giữ cố định sau khi bắt đầu. Tạo lượt mới để thiết kế lại.',
  CONTROL_REQUIRED: 'Cần hai mẫu cùng loại và cốc đối chứng là nước sạch; chỉ cốc thử nghiệm có màu.',
  START_FIRST: 'Hãy chuẩn bị đầy đủ dụng cụ rồi bắt đầu mô phỏng trước.',
  WAIT_FIRST: 'Chưa đủ thời gian mô phỏng để quan sát kết quả. Tiến thời gian theo hướng dẫn.',
  TIME_LIMIT: 'Đã tới giới hạn thời gian của mô hình này.',
  OBSERVE_FIRST: 'Cần quan sát đủ các điều kiện yêu cầu trước khi hoàn thành.',
  STARCH_FIRST: 'Cần cho tinh bột vào ống nghiệm trước khi thêm enzyme hoặc nước.',
  PAIR_REQUIRED: 'Cần tinh bột ở cả hai ống; ống đối chứng thêm nước và ống thử nghiệm thêm amylase.',
  INCUBATE_FIRST: 'Hãy ủ hai ống trước khi thử bằng iodine.',
  TESTED: 'Ống đã thử iodine. Không thay đổi mẫu sau khi thuốc thử được thêm vào.',
  ASSEMBLE_FIRST: 'Cần lắp ống dẫn, bóng phổi và màng cao su vào bình trước.',
  AIR_LEAK: 'Bình chưa kín: khí đi qua khe hở nên bóng phổi không phồng theo màng. Đóng kín để so sánh.',
  DUPLICATE_FIRST: 'DNA/NST cần nhân đôi ở kì trung gian trước nguyên phân.',
  ALIGN_FIRST: 'Cần đưa đủ NST kép lên mặt phẳng xích đạo trước khi phân li.',
  SPINDLE_FIRST: 'Cần gắn thoi phân bào vào NST trước khi phân li.',
  SEPARATE_FIRST: 'Cần phân li các chromatid chị em về hai cực trước khi chia tế bào.',
  ALREADY_SET: 'Bộ phận đã được đặt đúng vị trí. Hãy tiếp tục với phần còn lại.',
  WRONG_BASE: 'Cặp base chưa bổ sung: A ghép T, G ghép C. Chọn nucleotide khác cho vị trí này.',
  BUILD_FIRST: 'Cần ghép đủ các vị trí bổ sung trước khi hoàn thành mô hình DNA.',
};

export function renderFeedback(container, snapshot) {
  const code = snapshot.feedback_code || (snapshot.state.status === 'completed' ? 'COMPLETED' : 'READY');
  container.querySelector('.sim-feedback').textContent = feedbackMessages[code] || 'Hãy kiểm tra hướng dẫn thực hành.';
  container.querySelectorAll('button, input, select').forEach((control) => { control.disabled = snapshot.state.status === 'completed'; });
}
