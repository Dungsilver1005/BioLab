import { toolBench, bindToolBench, renderFeedback } from './workbench.js';

export const waterColors = { clear: '#bedee5', red: '#cc5b63', blue: '#4974b8' };
export function waterCup(cup, elapsed, observed) {
  const color = waterColors[cup.dye];
  return `<svg viewBox="0 0 240 260" role="img" aria-label="Cốc và đường nước mô phỏng"><path d="M40 110v120h160V110" fill="none" stroke="#708c8b" stroke-width="4"/><path d="M44 156h152v70H44z" fill="${color}" opacity=".4"/>
  ${cup.stem ? `<path d="M105 215V40h30v175" fill="#cde0a3" stroke="#638753" stroke-width="3"/><path d="M114 210v-${elapsed * 78}" stroke="${elapsed ? color : '#638753'}" stroke-width="5"/><path d="M126 210v-${elapsed * 78}" stroke="${elapsed ? color : '#638753'}" stroke-width="5"/><path d="M120 65q-50-5-48-37 48-2 48 37m0-10q48 0 48-35-43 0-48 35" fill="#76a866"/>` : ''}
  ${observed ? `<circle cx="184" cy="53" r="34" fill="#deebbd" stroke="#638753" stroke-width="3"/>${[0,1,2,3,4,5].map((i) => `<circle cx="${184+22*Math.cos(i*Math.PI/3)}" cy="${53+22*Math.sin(i*Math.PI/3)}" r="4" fill="${color}"/>`).join('')}` : ''}</svg>`;
}

export function mountWater(container, { dispatch }) {
  const lifecycle = new AbortController();
  container.classList.add('sim-workbench');
  container.innerHTML = `<p class="eyebrow">THEO DẤU NƯỚC TRONG THÂN</p>${toolBench([['celery','Cành cần tây'],['dye_red','Ống màu đỏ'],['dye_blue','Ống màu xanh'],['scissors','Kéo cắt mô phỏng']], [['control','Cốc đối chứng'],['test','Cốc thử nghiệm']])}
  <div class="paired-observations"></div><p class="time-caption" aria-live="polite"></p><div class="sim-controls"><button data-action="start">Bắt đầu theo dõi</button><button data-action="advance_time">Tiến thời gian</button><button data-action="finish" class="button-primary">Hoàn thành so sánh</button></div><p class="sim-feedback" role="status" aria-live="polite"></p><p class="water-explanation"></p><p class="small">Hai mốc thời gian và đường màu là mô phỏng định tính, không tương ứng số giờ hay tốc độ nước ngoài đời.</p>`;
  bindToolBench(container, dispatch, lifecycle.signal);
  container.addEventListener('click', (event) => {
    const b = event.target.closest('[data-action]');
    if (b && !b.disabled) dispatch({ type: b.dataset.action, params: {} });
  }, { signal: lifecycle.signal });
  return { render(snapshot) {
    const d = snapshot.state.data;
    container.querySelector('.paired-observations').innerHTML = ['control','test'].map((name) => `<figure>${waterCup(d.cups[name],d.elapsed,d.observed.includes(name))}<figcaption>${name === 'control' ? 'Đối chứng' : 'Thử nghiệm'} · ${d.cups[name].dye === 'clear' ? 'nước sạch' : d.cups[name].dye === 'red' ? 'màu đỏ' : 'màu xanh'}${d.observed.includes(name) ? ' · đã cắt quan sát' : ''}</figcaption></figure>`).join('');
    container.querySelector('.time-caption').textContent = `Mốc mô phỏng ${d.elapsed}/2 · ${d.started ? 'Đang theo dõi' : 'Chưa bắt đầu'}`;
    container.querySelector('.water-explanation').textContent = d.observed.length === 2 ? 'Mạch gỗ ở cành trong nước màu được nhuộm màu; đối chứng không nhuộm. Nước đi lên theo mạch gỗ, không phải toàn bộ mô thân đều đổi màu.' : 'Đặt hai cành tương đương, chỉ thêm màu vào cốc thử nghiệm. Sau hai mốc, dùng kéo trên từng cốc để quan sát lát cắt.';
    renderFeedback(container,snapshot);
  }, destroy() { lifecycle.abort(); container.classList.remove('sim-workbench'); container.replaceChildren(); } };
}
