export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function filterExperiments(records, query = '', grade = '') {
  const normalize = (value) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const search = normalize(query.trim());
  return records.filter((item) => (!grade || String(item.grade) === String(grade)) && normalize(item.title).includes(search));
}

// Original inline illustrations; decorative, with no simulated results.
export function experimentArt(id) {
  const shapes = {
    'onion-epidermis': `<g fill="none" stroke="currentColor" stroke-width="3"><rect x="58" y="34" width="124" height="92" rx="18"/><path d="M99 34v92m42-92v92M58 65h124M58 96h124"/><path d="M56 137h128" stroke-width="6"/></g><g fill="currentColor" opacity=".2"><rect x="66" y="42" width="25" height="15" rx="5"/><rect x="107" y="73" width="26" height="15" rx="5"/><rect x="149" y="104" width="25" height="15" rx="5"/></g>`,
    'photosynthesis-light': `<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M85 44v54a35 35 0 0 0 70 0V44M80 44h80M86 105h68M120 128V77m0 23q-30 0-24-24 24 0 24 24m0 12q30 0 24-24-24 0-24 24"/><circle cx="182" cy="39" r="14"/><path d="m182 15 0-7m0 62v-7m24-24h7m-62 0h7m41-17 5-5m-44 44 5-5"/></g><path d="M88 104h64v5q-3 22-32 22t-32-22" fill="currentColor" opacity=".12"/>`,
    'seed-germination': `<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M59 103h122l-10 32H69zM120 102V64m0 22q-39-3-33-30 31 0 33 30m0-12q3-33 33-32 5 28-33 32"/><path d="M78 117h12m24 0h12m24 0h12"/></g><path d="M89 59q21 0 29 24-28 0-29-24m34 12q2-25 26-26 0 22-26 26" fill="currentColor" opacity=".18"/>`,
  };
  return `<svg viewBox="0 0 240 164" aria-hidden="true" focusable="false">${shapes[id] || shapes['seed-germination']}</svg>`;
}

export function renderCards(records) {
  if (!records.length) return '<div class="empty-state"><h2>Chưa tìm thấy thí nghiệm</h2><p>Thử một tên khác hoặc chọn tất cả các khối lớp.</p></div>';
  return records.map((item) => `<article class="experiment-card">
    <div class="card-art art-${escapeHtml(item.id)}">${experimentArt(item.id)}<span class="grade-badge">Khối ${escapeHtml(item.grade)}</span></div>
    <div class="card-content"><span class="eyebrow">SINH HỌC · MÔ PHỎNG</span>
    <h2><a href="#/lab/${escapeHtml(item.id)}">${escapeHtml(item.title)}</a></h2>
    <p>${escapeHtml(item.description)}</p>
    <div class="card-footer"><span class="status-label">Đang phát triển</span><a class="text-link" href="#/lab/${escapeHtml(item.id)}">Xem hướng dẫn<span class="sr-only">: ${escapeHtml(item.title)}</span></a></div>
    </div></article>`).join('');
}

export function renderCatalog(records) {
  return `<div class="page-heading"><p class="eyebrow">THƯ VIỆN THÍ NGHIỆM</p><h1 tabindex="-1">Mỗi câu hỏi, một khám phá</h1><p>Chọn chủ đề, đọc hướng dẫn và chuẩn bị cho hành trình tìm hiểu Sinh học.</p></div>
  <form class="filters" role="search"><div class="search-field"><label for="search">Tìm theo tên thí nghiệm</label><input id="search" type="search" placeholder="Ví dụ: tế bào, quang hợp…" autocomplete="off"></div>
  <div><label for="grade">Khối lớp</label><select id="grade"><option value="">Tất cả khối lớp</option><option value="6">Khối 6</option><option value="7">Khối 7</option></select></div><button class="button button-light" type="reset">Xóa bộ lọc</button></form>
  <p id="result-count" class="result-count" role="status">${records.length} thí nghiệm</p><div id="cards" class="card-grid">${renderCards(records)}</div>
  <aside class="notice">Mô phỏng giúp tìm hiểu kiến thức và không thay thế thực hành thật. Các phòng thực hành hiện đang phát triển.</aside>`;
}

export function bindFilters(root, records, signal) {
  const form = root.querySelector('form');
  const search = root.querySelector('#search');
  const grade = root.querySelector('#grade');
  const update = () => {
    const filtered = filterExperiments(records, search.value, grade.value);
    root.querySelector('#cards').innerHTML = renderCards(filtered);
    root.querySelector('#result-count').textContent = `${filtered.length} thí nghiệm`;
  };
  form.addEventListener('submit', (event) => event.preventDefault(), { signal });
  search.addEventListener('input', update, { signal });
  grade.addEventListener('change', update, { signal });
  form.addEventListener('reset', () => { search.value = ''; grade.value = ''; update(); }, { signal });
}
