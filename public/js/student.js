import { getAttempts } from './api.js';
import { escapeHtml } from './catalog.js';
import { attemptPath } from './router.js';
const titles = { 'onion-epidermis': 'Biểu bì hành', 'photosynthesis-light': 'Quang hợp', 'seed-germination': 'Nảy mầm' };
Object.assign(titles, { 'protist-observation':'Nguyên sinh vật','cell-comparison':'So sánh tế bào','stem-water-transport':'Vận chuyển nước','starch-digestion':'Tiêu hóa tinh bột','lung-ventilation':'Thông khí phổi','mitosis-model':'Nguyên phân','dna-complement':'DNA bổ sung' });
export function renderStudent() {
  return `<section class="panel"><p class="eyebrow">GÓC HỌC SINH</p><h1 tabindex="-1">Thực hành của tôi</h1><p data-profile-name></p><a class="button button-primary" href="#/experiments">Chọn thí nghiệm</a>
  <label for="history-filter">Lọc thí nghiệm</label><select id="history-filter"><option value="">Tất cả</option>${Object.entries(titles).map(([id, title]) => `<option value="${id}">${title}</option>`).join('')}</select>
  <p data-history-message role="status"></p><p class="small">Có thể kéo bảng sang ngang trên màn hình nhỏ để xem điểm và mở lượt thực hành.</p><div class="history-scroll" data-history></div><div class="history-pages"><button class="button button-light" data-history-prev>Trang trước</button><button class="button button-light" data-history-next>Trang sau</button><button class="button button-light" data-history-retry hidden>Thử tải lại</button></div>
  <p class="small">Điểm quy trình do máy chủ chấm trên dữ liệu mô phỏng. Lớp học, báo cáo và quiz chưa triển khai.</p></section>`;
}
export function historyTable(records) {
  if (!records.length) return '<p>Chưa có lượt thực hành ở trang này. Hãy chọn một thí nghiệm để bắt đầu.</p>';
  return `<table><caption>Lịch sử thực hành cá nhân</caption><thead><tr><th>Thí nghiệm</th><th>Bắt đầu</th><th>Trạng thái</th><th>Điểm</th><th>Mở lượt</th></tr></thead><tbody>${records.map((row) => `<tr><td>${escapeHtml(titles[row.experiment_id] || row.experiment_id)}</td><td>${escapeHtml(new Date(row.started_at).toLocaleString('vi-VN'))}</td><td>${row.status === 'completed' ? 'Hoàn thành' : 'Đang thực hành'}</td><td>${row.score === null ? '—' : escapeHtml(row.score)}</td><td><a href="${escapeHtml(attemptPath(row.experiment_id, row.id))}">${row.status === 'completed' ? 'Xem kết quả' : 'Tiếp tục'}</a></td></tr>`).join('')}</tbody></table>`;
}
export async function mountStudent(root, { signal }) {
  const previous = root.querySelector('[data-history-prev]'), next = root.querySelector('[data-history-next]');
  const retry = root.querySelector('[data-history-retry]'), filter = root.querySelector('#history-filter');
  const message = root.querySelector('[data-history-message]');
  let offset = 0, generation = 0;
  async function load() {
    const current = ++generation;
    previous.disabled = next.disabled = true; retry.hidden = true;
    message.textContent = 'Đang tải lịch sử…';
    try {
      const data = await getAttempts({ limit: 10, offset, experimentId: filter.value, signal });
      if (signal.aborted || current !== generation) return;
      root.querySelector('[data-history]').innerHTML = historyTable(data.attempts);
      previous.disabled = offset === 0; next.disabled = data.attempts.length < 10;
      message.textContent = `Trang ${offset / 10 + 1} · ${data.attempts.length} lượt`;
    } catch (error) { if (!signal.aborted && current === generation) { message.textContent = error.message; retry.hidden = false; } }
  }
  previous.addEventListener('click', () => { offset = Math.max(0, offset - 10); load(); }, { signal });
  next.addEventListener('click', () => { offset += 10; load(); }, { signal });
  filter.addEventListener('change', () => { offset = 0; load(); }, { signal });
  retry.addEventListener('click', load, { signal });
  await load();
}
