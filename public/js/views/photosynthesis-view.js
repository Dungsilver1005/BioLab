import { Chart } from '../../vendor/chart.js';

const messages = { READY: 'Giữ CO₂ = 100, lần lượt chạy ở ánh sáng 0, 50 và 100.', OK: 'Đã cập nhật. Chỉ lần thử đã chạy mới được ghi vào bảng và biểu đồ.', COMPLETED: 'Hoàn thành! So sánh các lần thử cùng CO₂ và nhận xét xu hướng.', INSUFFICIENT_TRIALS: 'Chưa đủ: cần chạy ánh sáng 0, 50 và 100 với CO₂ = 100.', TRIAL_LIMIT: 'Đã hết 10 lần thử. Nếu chưa đủ điều kiện, hãy tạo lượt thực hành mới.', ALREADY_COMPLETED: 'Lượt thực hành đã hoàn thành.' };
const levels = [0, 25, 50, 75, 100];
const colors = ['#7047a0', '#b45135', '#286e9c', '#866317', '#24704b'];
export function trialDatasets(trials) {
  return levels.filter((co2) => trials.some((trial) => trial.co2 === co2)).map((co2) => ({
    label: `CO₂ = ${co2}`, backgroundColor: colors[levels.indexOf(co2)], pointStyle: ['circle', 'triangle', 'rect', 'crossRot', 'rectRot'][levels.indexOf(co2)], pointRadius: 6, clip: 8,
    data: trials.filter((trial) => trial.co2 === co2).map((trial) => ({ x: trial.light, y: trial.rate_index })),
  }));
}
export function mountPhotosynthesis(container, { dispatch }) {
  container.classList.add('sim-workbench');
  container.innerHTML = `<p class="eyebrow">ÁNH SÁNG VÀ QUANG HỢP</p><p>Thay đổi ánh sáng, giữ CO₂ ổn định để so sánh công bằng.</p>
    <div class="photo-scene" aria-hidden="true"><svg viewBox="0 0 420 250"><path class="lamp-beam" d="m85 55 240 50-120 125z" fill="#f4d979" opacity=".5"/><path d="M25 210h90M70 210V78l65-40" stroke="#456854" stroke-width="10" fill="none" stroke-linecap="round"/><path d="m121 22 45 47-42 17-23-30z" fill="#e9b852"/>
    <path d="M207 55v155q0 14 15 14h142q15 0 15-14V55" fill="#e8f4f0" stroke="#6e9a94" stroke-width="4"/><path d="M210 96h166v115q0 10-14 10H224q-14 0-14-10z" fill="#c4e5e2"/>
    <g fill="#5d9562" stroke="#3b724a" stroke-width="2"><path d="M290 211v-91" fill="none" stroke-width="5"/><path d="M290 185q-47 0-40-34 33-4 40 34M290 161q39-3 35-33-29-2-35 33M290 143q-31-7-28-29 24 0 28 29M290 198q40 2 45-28-32-7-45 28"/></g><g class="photo-bubbles"></g></svg></div>
    <div class="sim-settings"><label>Ánh sáng hiện tại (mức tương đối)<select data-setting="light">${levels.map((level) => `<option value="${level}">${level}</option>`).join('')}</select></label><label>CO₂ hiện tại (mức tương đối)<select data-setting="co2">${levels.map((level) => `<option value="${level}">${level}</option>`).join('')}</select></label></div>
    <p class="small">Nhiệt độ được giữ cố định. Mức tương đối không phải lux hoặc ppm.</p>
    <div class="sim-controls"><button type="button" data-run class="button-primary">Chạy và ghi lần thử</button><button type="button" data-finish>So sánh và hoàn thành</button></div>
    <p class="trial-budget"></p><p class="sim-hint"></p><p class="sim-feedback" role="status" aria-live="polite"></p>
    <h3>Kết quả đã ghi</h3><p class="last-trial" aria-live="polite">Chưa có lần thử nào.</p>
    <p class="small">Chỉ số quang hợp tương đối – dữ liệu mô phỏng minh họa, không phải số đo thực nghiệm. Bọt khí chỉ mang tính tượng trưng cho lần thử mới nhất.</p>
    <div class="chart-frame"><canvas role="img" aria-label="Biểu đồ phân tán ánh sáng và chỉ số quang hợp, phân nhóm theo CO₂; dữ liệu đầy đủ ở bảng bên dưới"></canvas></div>
    <div class="sim-table-wrap"><table><caption>Các lần thử đã chạy · số liệu mô phỏng</caption><thead><tr><th scope="col">Lần</th><th scope="col">Ánh sáng</th><th scope="col">CO₂</th><th scope="col">Chỉ số</th></tr></thead><tbody></tbody></table></div>`;
  const lifecycle = new AbortController();
  const chart = new Chart(container.querySelector('canvas'), { type: 'scatter', data: { datasets: [] }, options: {
    responsive: true, maintainAspectRatio: false, animation: false,
    scales: { x: { min: 0, max: 100, title: { display: true, text: 'Ánh sáng (mức tương đối)' } }, y: { min: 0, max: 100, title: { display: true, text: 'Chỉ số mô phỏng' } } },
    plugins: { legend: { position: 'bottom' } },
  } });
  container.addEventListener('change', (event) => {
    const setting = event.target.dataset.setting;
    if (setting) dispatch({ type: `set_${setting}`, params: { level: Number(event.target.value) } });
  }, { signal: lifecycle.signal });
  container.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button?.hasAttribute('data-run')) dispatch({ type: 'run_trial', params: {} });
    else if (button?.hasAttribute('data-finish')) dispatch({ type: 'finish', params: {} });
  }, { signal: lifecycle.signal });
  return {
    render(snapshot) {
      const { light, co2, trials } = snapshot.state.data;
      const completed = snapshot.state.status === 'completed';
      container.querySelector('[data-setting="light"]').value = light;
      container.querySelector('[data-setting="co2"]').value = co2;
      container.querySelectorAll('button, select').forEach((el) => { el.disabled = completed; });
      const missing = [0, 50, 100].filter((level) => !trials.some((trial) => trial.light === level && trial.co2 === 100));
      container.querySelector('.trial-budget').textContent = `Đã chạy ${trials.length}/10 · Còn ${10 - trials.length} lần thử.`;
      container.querySelector('.sim-hint').textContent = missing.length ? `Cần bổ sung ánh sáng ${missing.join(', ')} với CO₂ = 100.${trials.length === 10 ? ' Đã hết lượt thử: tạo lượt thực hành mới.' : ''}` : 'Đã đủ bộ so sánh. Chọn “So sánh và hoàn thành” để kết thúc.';
      container.querySelector('.sim-feedback').textContent = messages[snapshot.feedback_code || 'READY'] || 'Hãy kiểm tra thao tác.';
      container.querySelector('.sim-feedback').dataset.kind = snapshot.accepted === false ? 'error' : 'success';
      const last = trials.at(-1);
      container.querySelector('.last-trial').textContent = last ? `Lần ${trials.length}: ánh sáng ${last.light}, CO₂ ${last.co2} → chỉ số ${last.rate_index}.` : 'Chưa có lần thử nào. Thay đổi mức chưa tạo kết quả.';
      container.querySelector('.lamp-beam').setAttribute('opacity', String(light / 100));
      container.querySelector('.photo-bubbles').innerHTML = last ? Array.from({ length: Math.floor(last.rate_index / 10) }, (_, i) => `<circle class="photo-bubble" cx="${278 + i % 4 * 11}" cy="${178 - Math.floor(i / 4) * 32}" r="4" fill="none" stroke="#579ca2"/>`).join('') : '';
      container.querySelector('tbody').innerHTML = trials.map((trial, i) => `<tr><th scope="row">${i + 1}</th><td>${trial.light}</td><td>${trial.co2}</td><td>${trial.rate_index}</td></tr>`).join('');
      chart.data.datasets = trialDatasets(trials); chart.update('none');
    },
    destroy() { lifecycle.abort(); chart.destroy(); container.classList.remove('sim-workbench'); },
  };
}
