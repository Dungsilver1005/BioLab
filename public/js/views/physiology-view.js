import { toolBench, bindToolBench, renderFeedback } from './workbench.js';

const tubeColors = { amber: '#d2a34f', blue_black: '#373c68' };
const temperatureLabels = { cold: 'Lạnh', warm: 'Ấm · 37°C quy ước', boiled: 'Enzyme đã đun sôi' };
export function digestionTube(tube) {
  return `<svg viewBox="0 0 160 230" role="img" aria-label="Ống nghiệm mô phỏng"><path d="M51 30h58m-50 0v160a21 21 0 0 0 42 0V30" fill="none" stroke="#76908e" stroke-width="4"/>${tube.starch ? `<path d="M62 110h36v80a18 18 0 0 1-36 0z" fill="${tubeColors[tube.color] || '#e1dcc4'}"/>` : ''}${tube.additive ? '<circle cx="80" cy="90" r="6" fill="#7cb6c2"/>' : ''}</svg>`;
}

function bindActions(container, dispatch, signal) {
  bindToolBench(container, dispatch, signal);
  container.addEventListener('click', (event) => {
    const b = event.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.action) dispatch({ type: b.dataset.action, params: {} });
    if (b.dataset.temperature) dispatch({ type: 'set_temperature', params: { value: b.dataset.temperature } });
    if (b.dataset.seal) dispatch({ type: 'set_seal', params: { sealed: b.dataset.seal === 'true' } });
    if (b.dataset.direction) dispatch({ type: 'move_diaphragm', params: { direction: b.dataset.direction } });
  }, { signal });
}

export function mountDigestion(container, { dispatch }) {
  const lifecycle = new AbortController();
  container.classList.add('sim-workbench');
  container.innerHTML = `<p class="eyebrow">ENZYME VÀ TINH BỘT</p>${toolBench([['starch','Hồ tinh bột'],['amylase','Amylase mô phỏng'],['water','Nước'],['iodine','Iodine mô phỏng']], [['control','Ống đối chứng'],['test','Ống thử nghiệm']])}
    <div class="sim-controls" role="group" aria-label="Điều kiện nhiệt">${Object.entries(temperatureLabels).map(([id,label]) => `<button data-temperature="${id}" aria-pressed="false">${label}</button>`).join('')}</div>
    <div class="paired-observations"></div><p class="condition-caption" aria-live="polite"></p><div class="sim-controls"><button data-action="incubate">Ủ hai ống</button><button data-action="finish" class="button-primary">Hoàn thành so sánh</button></div><p class="sim-feedback" role="status" aria-live="polite"></p><p class="digestion-explanation"></p><p class="small">Chu kì ủ và màu là mô hình định tính, không phải thời gian/nồng độ thật. Lạnh làm phản ứng chậm: trong khoảng quan sát của mô hình còn tinh bột. Không dùng mẫu nước bọt người.</p>`;
  bindActions(container,dispatch,lifecycle.signal);
  return { render(snapshot) {
    const d = snapshot.state.data;
    container.querySelector('.paired-observations').innerHTML = ['control','test'].map((name) => { const t = d.tubes[name]; return `<figure>${digestionTube(t)}<figcaption>${name === 'control' ? 'Đối chứng' : 'Thử nghiệm'} · ${t.starch ? 'tinh bột' : 'chưa có mẫu'}${t.additive ? ` + ${t.additive === 'water' ? 'nước' : 'amylase'}` : ''}<br>${t.iodine ? t.color === 'amber' ? 'Iodine vàng nâu · không phát hiện tinh bột trong mô hình' : 'Xanh tím · còn tinh bột' : 'Chưa thử iodine'}</figcaption></figure>`; }).join('');
    container.querySelector('.condition-caption').textContent = `${temperatureLabels[d.temperature]} · ${d.incubated ? 'Đã ủ' : 'Chưa ủ'}`;
    container.querySelectorAll('[data-temperature]').forEach((b) => b.setAttribute('aria-pressed',String(b.dataset.temperature === d.temperature)));
    container.querySelector('.digestion-explanation').textContent = d.tubes.test.iodine ? (d.tubes.test.color === 'amber' ? 'Ở điều kiện ấm của mô hình, amylase phân giải tinh bột; mẫu thử giữ màu vàng nâu iodine, đối chứng xanh tím. Iodine không xác định sản phẩm cuối là glucose.' : 'Mẫu thử còn tinh bột: ở lạnh phản ứng chậm; enzyme đã đun sôi bị biến tính. Đối chứng giúp đối chiếu với mẫu có enzyme.') : 'Tinh bột vào cả hai ống; đối chứng thêm nước, thử nghiệm thêm amylase. Sau khi chọn nhiệt và ủ, nhỏ iodine vào từng ống.';
    renderFeedback(container,snapshot);
  }, destroy() { lifecycle.abort(); container.classList.remove('sim-workbench'); container.replaceChildren(); } };
}

export function lungArt(d) {
  const inflated = d.air === 'in';
  const ry = inflated ? 54 : 29, rx = inflated ? 38 : 23;
  const membraneY = d.diaphragm === 'down' ? 260 : d.diaphragm === 'up' ? 218 : 239;
  return `<svg viewBox="0 0 320 310" role="img" aria-label="Mô hình bình phổi"><path d="M100 40h120v30l50 50v160H50V120l50-50z" fill="#e7f0ed" stroke="#5f827a" stroke-width="4"/>
    ${d.parts.includes('tube') ? '<path d="M160 15v115m0-15-45 30m45-30 45 30" fill="none" stroke="#b99972" stroke-width="14"/>' : ''}
    ${d.parts.includes('balloons') ? `<ellipse cx="113" cy="168" rx="${rx}" ry="${ry}" fill="#d7a2a0" stroke="#9d666d" stroke-width="3"/><ellipse cx="207" cy="168" rx="${rx}" ry="${ry}" fill="#d7a2a0" stroke="#9d666d" stroke-width="3"/>` : ''}
    ${d.parts.includes('membrane') ? `<path d="M50 280Q160 ${membraneY-50} 270 280" fill="none" stroke="#d29d60" stroke-width="9"/><path d="M160 ${membraneY+14}v24" stroke="#a36b38" stroke-width="5"/>` : ''}
    ${d.sealed ? '<path d="M95 42h130" stroke="#42765b" stroke-width="12"/>' : '<path d="M98 42h30m64 0h32" stroke="#a1aaa2" stroke-width="12"/>'}
    ${['in','out'].includes(d.air) ? `<path d="M174 ${d.air === 'in' ? 25 : 85}v${d.air === 'in' ? 60 : -60}m-8 ${d.air === 'in' ? -10 : 10} 8 ${d.air === 'in' ? 10 : -10} 8 ${d.air === 'in' ? -10 : 10}" fill="none" stroke="#487aaf" stroke-width="4"/>` : ''}</svg>`;
}

export function mountVentilation(container, { dispatch }) {
  const lifecycle = new AbortController();
  container.classList.add('sim-workbench');
  container.innerHTML = `<p class="eyebrow">LẮP MÔ HÌNH THÔNG KHÍ</p>${toolBench([['tube','Ống dẫn khí'],['balloons','Bóng phổi'],['membrane','Màng cao su']], [['chamber','Bình mô hình']])}<div class="lung-field specimen-field"></div>
    <div class="sim-controls"><button data-seal="true" aria-pressed="false">Đóng kín bình</button><button data-seal="false" aria-pressed="true">Mở khe hở</button></div><div class="sim-controls"><button data-direction="down">Kéo màng xuống</button><button data-direction="up">Đẩy màng lên</button><button data-action="finish" class="button-primary">Hoàn thành mô hình</button></div>
    <p class="lung-caption" aria-live="polite"></p><p class="sim-feedback" role="status" aria-live="polite"></p><p>Trong bình kín, kéo màng xuống tăng thể tích, giảm áp suất để khí đi vào bóng; đẩy lên làm khí đi ra. Bình hở cho kết quả khác.</p><p class="small">Chai cứng và màng cao su chỉ là mô hình minh họa. Không mô tả cơ liên sườn, trao đổi khí, bệnh lý hoặc thao tác cấp cứu.</p>`;
  bindActions(container,dispatch,lifecycle.signal);
  return { render(snapshot) {
    const d = snapshot.state.data;
    container.querySelector('.lung-field').innerHTML = lungArt(d);
    container.querySelector('.lung-caption').textContent = `${d.parts.length}/3 bộ phận · bình ${d.sealed ? 'kín' : 'hở'} · ${d.air === 'in' ? 'khí vào, bóng phồng' : d.air === 'out' ? 'khí ra, bóng xẹp' : d.air === 'still' ? 'khí qua khe hở, bóng không phồng theo màng' : 'chưa di chuyển'} · ${d.observed.length}/2 hướng đã quan sát trong bình kín.`;
    container.querySelectorAll('[data-seal]').forEach((b) => b.setAttribute('aria-pressed',String((b.dataset.seal === 'true') === d.sealed)));
    renderFeedback(container,snapshot);
  }, destroy() { lifecycle.abort(); container.classList.remove('sim-workbench'); container.replaceChildren(); } };
}
