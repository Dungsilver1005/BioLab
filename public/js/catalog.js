import { getAttempts } from './api.js';
import { attemptPath } from './router.js';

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
    'protist-observation': '<g fill="#c5dfb5" stroke="currentColor" stroke-width="3"><ellipse cx="85" cy="85" rx="23" ry="48"/><path d="M85 37q35-35 45-15" fill="none"/><ellipse cx="160" cy="90" rx="25" ry="43" fill="#c0dce6"/></g><g fill="currentColor"><circle cx="83" cy="84" r="7"/><circle cx="159" cy="91" r="8"/></g><path d="M138 62l-8-6m5 24-10-2m10 23-10 3m14 20-8 6m49-68 8-6m-3 24 10-2m-10 23 10 3m-14 20 8 6" stroke="currentColor" stroke-width="2"/>',
    'cell-comparison': '<g stroke="currentColor" stroke-width="3"><rect x="40" y="44" width="75" height="82" rx="5" fill="#dbe8bd"/><ellipse cx="166" cy="85" rx="39" ry="43" fill="#eac9c8"/><circle cx="91" cy="70" r="9" fill="#b39cb9"/><circle cx="165" cy="87" r="10" fill="#b39cb9"/></g><g fill="currentColor"><ellipse cx="55" cy="65" rx="5" ry="8"/><ellipse cx="55" cy="88" rx="5" ry="8"/><ellipse cx="91" cy="111" rx="5" ry="8"/></g>',
    'stem-water-transport': '<g stroke="currentColor" stroke-width="3" fill="none"><path d="M50 78v60h58V78m25 0v60h58V78M79 130V43m83 87V43M79 61q-22-3-25-23 24-2 25 23m83 0q22-3 25-23-24-2-25 23"/></g><path d="M54 105h50v29H54m83-29h50v29h-50" fill="#80acbe" opacity=".5"/><path d="M164 125V62" stroke="#c16e75" stroke-width="5"/>',
    'starch-digestion': '<g fill="none" stroke="currentColor" stroke-width="3"><path d="M57 34h46m-39 0v87a16 16 0 0 0 32 0V34m40 0h46m-39 0v87a16 16 0 0 0 32 0V34"/></g><path d="M67 85h26v36a13 13 0 0 1-26 0z" fill="#48476a"/><path d="M146 85h26v36a13 13 0 0 1-26 0z" fill="#d6ae62"/>',
    'lung-ventilation': '<g fill="none" stroke="currentColor" stroke-width="3"><path d="M85 27h70v18l27 24v72H58V69l27-24zM120 18v59m0-10-26 20m26-20 26 20"/><path d="M58 141q62-33 124 0" stroke="#cb9b63" stroke-width="6"/></g><g fill="#d7a2a0" stroke="currentColor" stroke-width="2"><ellipse cx="94" cy="96" rx="19" ry="28"/><ellipse cx="146" cy="96" rx="19" ry="28"/></g>',
    'mitosis-model': '<g fill="#e7eac9" stroke="currentColor" stroke-width="3"><ellipse cx="72" cy="82" rx="40" ry="57"/><ellipse cx="169" cy="82" rx="40" ry="57"/></g><g stroke-width="5" stroke-linecap="round"><path d="M57 56l9 18m-7 24 9 18m86-60 9 18m-7 24 9 18" stroke="#c87873"/><path d="M81 56l9 18m-7 24 9 18m86-60 9 18m-7 24 9 18" stroke="#5f96ae"/></g>',
    'dna-complement': '<g fill="none" stroke="currentColor" stroke-width="5"><path d="M83 22c90 30-16 76 74 120M157 22c-90 30 16 76-74 120"/></g><g stroke-width="4"><path d="M89 30h62m-50 27h38m-44 27h50m-44 27h38m-50 23h62" stroke="#c18c76"/></g>',
    'onion-epidermis': `<g fill="none" stroke="currentColor" stroke-width="3"><rect x="58" y="34" width="124" height="92" rx="18"/><path d="M99 34v92m42-92v92M58 65h124M58 96h124"/><path d="M56 137h128" stroke-width="6"/></g><g fill="currentColor" opacity=".2"><rect x="66" y="42" width="25" height="15" rx="5"/><rect x="107" y="73" width="26" height="15" rx="5"/><rect x="149" y="104" width="25" height="15" rx="5"/></g>`,
    'photosynthesis-light': `<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M85 44v54a35 35 0 0 0 70 0V44M80 44h80M86 105h68M120 128V77m0 23q-30 0-24-24 24 0 24 24m0 12q30 0 24-24-24 0-24 24"/><circle cx="182" cy="39" r="14"/><path d="m182 15 0-7m0 62v-7m24-24h7m-62 0h7m41-17 5-5m-44 44 5-5"/></g><path d="M88 104h64v5q-3 22-32 22t-32-22" fill="currentColor" opacity=".12"/>`,
    'seed-germination': `<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M59 103h122l-10 32H69zM120 102V64m0 22q-39-3-33-30 31 0 33 30m0-12q3-33 33-32 5 28-33 32"/><path d="M78 117h12m24 0h12m24 0h12"/></g><path d="M89 59q21 0 29 24-28 0-29-24m34 12q2-25 26-26 0 22-26 26" fill="currentColor" opacity=".18"/>`,
  };
  return `<svg viewBox="0 0 240 164" aria-hidden="true" focusable="false">${shapes[id] || shapes['seed-germination']}</svg>`;
}

export function renderCards(records, progress = {}) {
  if (!records.length) return '<div class="empty-state"><h2>Chưa tìm thấy thí nghiệm</h2><p>Thử một tên khác hoặc chọn tất cả các khối lớp.</p></div>';
  return records.map((item) => {
    const practice = Object.hasOwn(progress,item.id) ? progress[item.id] : null;
    const resumable = practice && /^[0-9a-f]{24}$/.test(practice.id || '');
    const stateText = practice?.unavailable ? 'Chưa tải được lịch sử' : practice?.status === 'active' ? 'Đang thực hành' : practice?.status === 'completed' ? 'Đã hoàn thành' : practice ? 'Chưa thực hành' : 'Sẵn sàng';
    return `<article class="experiment-card">
    <div class="card-art art-${escapeHtml(item.id)}">${experimentArt(item.id)}<span class="grade-badge">Khối ${escapeHtml(item.grade)}</span></div>
    <div class="card-content"><span class="eyebrow">${escapeHtml(item.topic || 'SINH HỌC · MÔ PHỎNG')}</span>
    <h2><a href="#/lab/${escapeHtml(item.id)}">${escapeHtml(item.title)}</a></h2>
    <p>${escapeHtml(item.description)}</p>
    <p class="card-meta">${escapeHtml(item.difficulty || 'Cơ bản')} · Khoảng ${escapeHtml(item.duration_minutes || '10–15')} phút</p>
    <div class="card-footer"><span class="status-label">${stateText}</span>${resumable ? `<a class="text-link" href="${escapeHtml(attemptPath(item.id,practice.id))}">${practice.status === 'active' ? 'Tiếp tục' : 'Xem kết quả'}</a>` : ''}</div>
    <a class="button button-light card-start" href="#/lab/${escapeHtml(item.id)}">Bắt đầu thực hành<span class="sr-only">: ${escapeHtml(item.title)}</span></a>
    </div></article>`;
  }).join('');
}

export function renderCatalog(records) {
  return `<div class="page-heading"><p class="eyebrow">THƯ VIỆN THÍ NGHIỆM</p><h1 tabindex="-1">Mỗi câu hỏi, một khám phá</h1><p>Chọn chủ đề, đọc hướng dẫn và chuẩn bị cho hành trình tìm hiểu Sinh học.</p></div>
  <form class="filters" role="search"><div class="search-field"><label for="search">Tìm theo tên thí nghiệm</label><input id="search" type="search" placeholder="Ví dụ: tế bào, quang hợp…" autocomplete="off"></div>
  <div><label for="grade">Khối lớp</label><select id="grade"><option value="">Tất cả khối lớp</option><option value="6">Khối 6</option><option value="7">Khối 7</option><option value="8">Khối 8</option><option value="9">Khối 9</option></select></div><button class="button button-light" type="reset">Xóa bộ lọc</button></form>
  <p id="result-count" class="result-count" role="status">${records.length} thí nghiệm</p><div id="cards" class="card-grid">${renderCards(records)}</div>
  <aside class="notice">Mô phỏng minh họa giúp tìm hiểu kiến thức và không thay thế thực hành thật. Thời lượng là ước tính để học, không phải thời gian xảy ra hiện tượng sinh học. Nội dung demo chưa được giáo viên thẩm định.</aside>`;
}

export function bindFilters(root, records, signal) {
  let progress = {};
  const form = root.querySelector('form');
  const search = root.querySelector('#search');
  const grade = root.querySelector('#grade');
  const update = () => {
    const filtered = filterExperiments(records, search.value, grade.value);
    root.querySelector('#cards').innerHTML = renderCards(filtered,progress);
    root.querySelector('#result-count').textContent = `${filtered.length} thí nghiệm`;
  };
  form.addEventListener('submit', (event) => event.preventDefault(), { signal });
  search.addEventListener('input', update, { signal });
  grade.addEventListener('change', update, { signal });
  form.addEventListener('reset', () => { search.value = ''; grade.value = ''; update(); }, { signal });
  return (next) => { progress = next; update(); };
}

export async function loadPracticeProgress(records,{ student = false, signal, fetchAttempts = getAttempts } = {}) {
  if (!student) return {};
  const results = await Promise.allSettled(records.map((record) => fetchAttempts({ experimentId:record.id,limit:1,signal })));
  return Object.fromEntries(results.map((result,i) => {
    const attempt = result.status === 'fulfilled' ? result.value.attempts?.[0] : null;
    const progress = result.status === 'rejected' ? { unavailable:true } : attempt && attempt.experiment_id === records[i].id && ['active','completed'].includes(attempt.status) ? { id:attempt.id,status:attempt.status } : {};
    return [records[i].id,progress];
  }));
}
