import { toolBench, bindToolBench, renderFeedback } from './workbench.js';

export const specimenLabels = { euglena: 'Trùng roi xanh', paramecium: 'Trùng giày', leaf: 'Tế bào lá cây', animal: 'Tế bào động vật' };
const descriptions = {
  euglena: 'Cơ thể thuôn dài, có roi chuyển động; màu xanh minh họa lục lạp.',
  paramecium: 'Cơ thể dạng chiếc giày; lông bơi bao quanh giúp di chuyển.',
  leaf: 'Tế bào lá minh họa có thành tế bào và lục lạp. Không phải mọi tế bào thực vật đều có lục lạp.',
  animal: 'Tế bào động vật có màng, tế bào chất và nhân; không có thành tế bào và lục lạp.',
};

export function specimenArt(sample) {
  if (sample === 'euglena') return '<g class="protist-swim"><ellipse cx="160" cy="140" rx="32" ry="72" fill="#9ecc83" stroke="#286249" stroke-width="3"/><path d="M160 70q60-50 22-60" fill="none" stroke="#286249" stroke-width="3"/><g fill="#408453"><ellipse cx="145" cy="110" rx="8" ry="15"/><ellipse cx="174" cy="148" rx="8" ry="15"/><ellipse cx="151" cy="177" rx="7" ry="12"/></g><circle cx="157" cy="143" r="11" fill="#e0b5b0"/></g>';
  if (sample === 'paramecium') return '<g class="protist-swim"><path d="M135 64q80-10 70 94-4 70-60 59-43-14-27-62 20-36 4-57z" fill="#b8dce1" stroke="#376e81" stroke-width="3"/><path d="M137 58l-6-9m22 8 0-12m20 13 6-10m17 22 9-8m8 29 12-3m-8 25 12 2m-13 27 12 6m-22 28 10 8m-32 25 4 12m-27-6-4 12m-21-17-10 8m-10-27-12 2m9-27-12-2m16-26-12-5m13-24-12-6" fill="none" stroke="#376e81" stroke-width="3"/><ellipse cx="164" cy="140" rx="16" ry="24" fill="#b59dc9"/></g>';
  if (sample === 'leaf') return Array.from({ length: 6 }, (_, i) => { const x = 40 + (i % 3) * 80, y = 65 + Math.floor(i / 3) * 85; return `<g><rect x="${x}" y="${y}" width="76" height="80" rx="6" fill="#e0ebc5" stroke="#41744b" stroke-width="4"/><rect x="${x+5}" y="${y+5}" width="66" height="70" rx="4" fill="none" stroke="#9ab36c"/><circle cx="${x+57}" cy="${y+23}" r="9" fill="#bc9ebd"/>${[0, 1, 2].map((n) => `<ellipse cx="${x+15}" cy="${y+15+n*23}" rx="6" ry="9" fill="#57934b"/>`).join('')}</g>`; }).join('');
  return '<g fill="#e9c8c9" stroke="#9b666c" stroke-width="3"><ellipse cx="110" cy="110" rx="48" ry="38"/><ellipse cx="204" cy="131" rx="44" ry="53"/><ellipse cx="128" cy="208" rx="51" ry="37"/></g><g fill="#8c6b9a"><circle cx="115" cy="111" r="12"/><circle cx="199" cy="137" r="13"/><circle cx="124" cy="204" r="12"/></g>';
}

export function mountSpecimen(container, { dispatch }, samples) {
  const lifecycle = new AbortController();
  container.classList.add('sim-workbench');
  container.innerHTML = `<p class="eyebrow">KHÁM PHÁ QUA KÍNH HIỂN VI</p>${toolBench([...samples.map((s) => [`${s}_sample`, specimenLabels[s]]), ['water', 'Nước sạch'], ['coverslip', 'Lamen'], ['prepared_slide', 'Tiêu bản']], [['slide', 'Lam kính'], ['microscope', 'Kính hiển vi']])}
  <p class="sample-stage" aria-live="polite"></p><div class="specimen-field" role="img" aria-label="Thị trường kính mô phỏng"></div>
  <div class="sim-controls">${[10, 40].map((x) => `<button data-objective="${x}" aria-pressed="false">Vật kính ${x}×</button>`).join('')}<button data-focus="coarse">Chỉnh thô</button><button data-focus="fine">Chỉnh tinh</button></div>
  <div class="sim-controls"><button data-observe>Ghi quan sát mẫu</button><button data-finish class="button-primary">Hoàn thành so sánh</button></div>
  <p class="sim-feedback" role="status" aria-live="polite"></p><div class="specimen-notes"></div><p class="small">Hình vẽ sơ đồ minh họa, không phải ảnh tiêu bản thật. Quan sát đủ hai mẫu ở 40×; thị kính giả định 10×.</p>`;
  bindToolBench(container, dispatch, lifecycle.signal);
  container.addEventListener('click', (event) => {
    const b = event.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.objective) dispatch({ type: 'set_objective', params: { x: Number(b.dataset.objective) } });
    if (b.dataset.focus) dispatch({ type: 'focus', params: { mode: b.dataset.focus } });
    if (b.hasAttribute('data-observe')) dispatch({ type: 'observe', params: {} });
    if (b.hasAttribute('data-finish')) dispatch({ type: 'finish', params: {} });
  }, { signal: lifecycle.signal });
  return {
    render(snapshot) {
      const d = snapshot.state.data;
      const visible = d.mounted && d.sample;
      container.querySelector('.sample-stage').textContent = `${d.sample ? specimenLabels[d.sample] : 'Chưa chọn mẫu'} · ${d.mounted ? 'Đã lên kính' : d.covered ? 'Đã phủ lamen' : 'Chuẩn bị tiêu bản'} · ${d.objective}× · ${d.focused ? 'Đã lấy nét' : 'Chưa lấy nét'}`;
      container.querySelector('.specimen-field').innerHTML = `<svg viewBox="0 0 320 300" aria-hidden="true"><defs><clipPath id="scope-clip"><circle cx="160" cy="150" r="140"/></clipPath></defs><circle cx="160" cy="150" r="142" fill="#f5f5e9" stroke="#365d51" stroke-width="8"/><g clip-path="url(#scope-clip)"><g class="specimen-image${d.focused ? '' : ' specimen-image-blurred'}${d.objective === 40 ? '' : ' specimen-image-low-power'}">${visible ? specimenArt(d.sample) : ''}</g></g></svg>`;
      container.querySelectorAll('[data-objective]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.objective) === d.objective)));
      container.querySelector('.specimen-field').setAttribute('aria-label', visible && d.focused ? `${specimenLabels[d.sample]}: ${descriptions[d.sample]}` : 'Chưa thấy mẫu rõ. Chuẩn bị tiêu bản và lấy nét.');
      container.querySelector('.specimen-notes').innerHTML = `<h3>Đã ghi quan sát: ${d.observed.length}/2 mẫu</h3><ul>${d.observed.map((s) => `<li><strong>${specimenLabels[s]}</strong>: ${descriptions[s]}</li>`).join('')}</ul>`;
      renderFeedback(container, snapshot);
    },
    destroy() { lifecycle.abort(); container.classList.remove('sim-workbench'); container.replaceChildren(); },
  };
}
