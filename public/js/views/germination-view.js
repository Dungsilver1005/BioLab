const messages = { READY: 'Khay đối chứng đủ điều kiện; khay thử nghiệm đang thiếu nước. Có thể đổi đúng một yếu tố trước khi bắt đầu.', OK: 'Đã cập nhật mô phỏng. So sánh hai khay trong bảng theo dõi.', COMPLETED: 'Hoàn thành! So sánh số hạt nảy mầm ở hai khay sau ngày 5.', INVALID_CONTROL: 'Khay đối chứng cần có nước, nhiệt độ phù hợp và đủ oxy.', ONE_VARIABLE_ONLY: 'Khay thử nghiệm phải khác đối chứng đúng một yếu tố.', CONDITIONS_LOCKED: 'Đã bắt đầu nên điều kiện được giữ cố định. Tạo lượt mới để thay đổi.', ALREADY_STARTED: 'Mô phỏng đã bắt đầu. Hãy tiến từng ngày.', NOT_STARTED: 'Hãy bắt đầu mô phỏng trước khi theo dõi ngày hoặc hoàn thành.', NOT_ENOUGH_DAYS: 'Cần theo dõi đến hết ngày 5 trước khi hoàn thành.', DAY_LIMIT: 'Đã đến ngày 5. Hãy so sánh và hoàn thành.', ALREADY_COMPLETED: 'Lượt thực hành đã hoàn thành.' };

export function seedDiagram(count) {
  return Array.from({ length: 10 }, (_, index) => {
    const x = 35 + index % 5 * 59;
    const y = 60 + Math.floor(index / 5) * 76;
    return `<g class="seed${index < count ? ' germinated' : ''}"><ellipse cx="${x}" cy="${y}" rx="12" ry="8" fill="${index < count ? '#6d9855' : '#b68c5d'}" stroke="#7a603e"/>${index < count ? `<path d="M${x} ${y}q-8 12 1 20m-1-20v-22m0 8q-19 0-15-13 14-1 15 13m0-4q16 0 14-12-13 0-14 12" fill="none" stroke="#3c7548" stroke-width="2.5" stroke-linecap="round"/>` : ''}</g>`;
  }).join('');
}
function trayMarkup(id, name) {
  return `<section class="seed-tray" data-tray="${id}"><h3>${name}</h3><svg viewBox="0 0 310 175" role="img" aria-label="${name}: 10 hạt, chưa bắt đầu"><rect x="5" y="5" width="300" height="164" rx="20" fill="#ece7d5" stroke="#b7b293" stroke-width="3"/><g class="tray-seeds">${seedDiagram(0)}</g></svg><p class="tray-count">Chưa bắt đầu · 10 hạt</p>
    <fieldset><legend>Điều kiện ${name.toLowerCase()}</legend><label class="seed-toggle"><input type="checkbox" data-field="water">Có nước</label><label class="seed-toggle"><input type="checkbox" data-field="oxygen">Đủ oxy</label><label>Nhiệt độ<select data-field="temperature"><option value="suitable">Phù hợp</option><option value="cold">Lạnh</option></select></label></fieldset></section>`;
}
export function mountGermination(container, { dispatch }) {
  container.classList.add('sim-workbench');
  container.innerHTML = `<p class="eyebrow">THIẾT KẾ MỘT THÍ NGHIỆM CÔNG BẰNG</p><p>Giữ khay đối chứng đủ nước, nhiệt độ phù hợp và oxy. Chỉ thay đổi một yếu tố ở khay thử nghiệm.</p>
    <div class="seed-trays">${trayMarkup('control', 'Khay đối chứng')}${trayMarkup('test', 'Khay thử nghiệm')}</div>
    <p class="seed-day" aria-live="polite">Chuẩn bị · chưa bắt đầu</p><div class="sim-controls"><button type="button" data-start class="button-primary">Bắt đầu mô phỏng</button><button type="button" data-advance>Tiến 1 ngày</button><button type="button" data-finish>So sánh và hoàn thành</button></div>
    <p class="sim-hint"></p><p class="sim-feedback" role="status" aria-live="polite"></p>
    <div class="sim-table-wrap"><table><caption>Theo dõi số hạt nảy mầm trên 10 hạt mỗi khay · số liệu giả lập minh họa</caption><thead><tr><th scope="col">Ngày</th><th scope="col">Đối chứng</th><th scope="col">Thử nghiệm</th></tr></thead><tbody></tbody></table></div>
    <p class="small">Mô phỏng nhanh ngày 0–5, không cần chờ thời gian thực. Nhu cầu ánh sáng tùy loài; kết quả này không dự đoán mọi hạt ngoài đời.</p>`;
  const lifecycle = new AbortController();
  container.addEventListener('change', (event) => {
    const section = event.target.closest('[data-tray]');
    if (!section) return;
    dispatch({ type: 'configure_tray', params: {
      tray: section.dataset.tray,
      water: section.querySelector('[data-field="water"]').checked,
      temperature: section.querySelector('[data-field="temperature"]').value,
      oxygen: section.querySelector('[data-field="oxygen"]').checked,
    } });
  }, { signal: lifecycle.signal });
  container.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button?.hasAttribute('data-start')) dispatch({ type: 'start', params: {} });
    else if (button?.hasAttribute('data-advance')) dispatch({ type: 'advance_day', params: {} });
    else if (button?.hasAttribute('data-finish')) dispatch({ type: 'finish', params: {} });
  }, { signal: lifecycle.signal });
  return {
    render(snapshot) {
      const data = snapshot.state.data;
      const completed = snapshot.state.status === 'completed';
      for (const id of ['control', 'test']) {
        const section = container.querySelector(`[data-tray="${id}"]`);
        const count = data.history.at(-1)?.[`${id}_count`] ?? 0;
        const name = id === 'control' ? 'Khay đối chứng' : 'Khay thử nghiệm';
        section.querySelectorAll('input').forEach((input) => { input.checked = data[id][input.dataset.field]; });
        section.querySelector('select').value = data[id].temperature;
        section.querySelector('fieldset').disabled = data.started || completed;
        section.querySelector('.tray-seeds').innerHTML = seedDiagram(count);
        section.querySelector('svg').setAttribute('aria-label', `${name}: ${count}/10 hạt nảy mầm${data.started ? `, ngày ${data.day}` : ', chưa bắt đầu'}`);
        section.querySelector('.tray-count').textContent = data.started ? `${count}/10 hạt nảy mầm` : 'Chưa bắt đầu · 10 hạt';
      }
      container.querySelector('.seed-day').textContent = data.started ? `Ngày ${data.day}/5${completed ? ' · Đã hoàn thành' : ''}` : 'Chuẩn bị · chưa bắt đầu';
      container.querySelector('[data-start]').disabled = data.started || completed;
      container.querySelector('[data-advance]').disabled = completed || data.day === 5;
      container.querySelector('[data-finish]').disabled = completed;
      container.querySelector('.sim-hint').textContent = !data.started ? 'Chọn điều kiện rồi bắt đầu. Mỗi khay có 10 hạt.' : data.day < 5 ? 'Điều kiện đã khóa. Chọn “Tiến 1 ngày” để cập nhật cả hai khay.' : 'Đã có đủ ngày 0–5. So sánh hai khay rồi hoàn thành.';
      container.querySelector('.sim-feedback').textContent = messages[snapshot.feedback_code || 'READY'] || 'Hãy kiểm tra thao tác.';
      container.querySelector('.sim-feedback').dataset.kind = snapshot.accepted === false ? 'error' : 'success';
      container.querySelector('tbody').innerHTML = data.history.map((row) => `<tr><th scope="row">${row.day}</th><td>${row.control_count}</td><td>${row.test_count}</td></tr>`).join('');
    },
    destroy() { lifecycle.abort(); container.classList.remove('sim-workbench'); },
  };
}
