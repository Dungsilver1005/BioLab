import { parseRoute, attemptPath } from './router.js';
import { getExperiments, getExperiment, startAttempt } from './api.js';
import { escapeHtml, renderCatalog, bindFilters, renderCards, loadPracticeProgress } from './catalog.js';
import { renderLab, mountLab } from './lab.js';
import { accountState, loadSession, renderAuth, bindAuth, signOut, renderAccountNav } from './auth.js';
import { renderStudent, mountStudent } from './student.js';
import { renderTeacher } from './teacher.js';
import { createHttpTransport } from './simulation/http-transport.js';
export { escapeHtml } from './catalog.js';

function renderHome(records) {
  return `<section class="hero"><div class="hero-copy"><p class="eyebrow">PHÒNG THÍ NGHIỆM SINH HỌC ẢO</p><h1 tabindex="-1">Khơi mở tò mò.<br><span>Khám phá sự sống.</span></h1><p>Một không gian để đặt câu hỏi, tìm hiểu và chuẩn bị thực hành. Bắt đầu hành trình Sinh học của bạn cùng BioLab.</p><a class="button button-primary" href="#/experiments">Khám phá thư viện</a><p class="hero-note">Dành cho học sinh trung học cơ sở</p></div>
  <div class="hero-art" aria-hidden="true"><svg viewBox="0 0 420 340" focusable="false"><circle cx="218" cy="170" r="146" fill="#215b4b"/><circle cx="218" cy="170" r="112" fill="none" stroke="#43806c" stroke-dasharray="4 8"/><g stroke="#d9eee0" stroke-width="12" stroke-linejoin="round"><path d="m192 76 58 33-14 25-58-33z" fill="#a6d4b6"/><path d="m199 110-35 64 29 17 36-64" fill="#f0b68c"/><path d="M225 154c67 16 70 101-14 103" fill="none"/><path d="M161 209h79m-43 0v62m-54 0h128" fill="none" stroke-linecap="round"/></g><rect x="100" y="113" width="62" height="62" rx="15" fill="#e9f5d8" transform="rotate(-12 131 144)"/><path d="M117 149q1-26 26-24 2 24-26 24m3-2 19-17" fill="none" stroke="#3c7651" stroke-width="3"/><circle cx="307" cy="244" r="34" fill="#f3bc98"/><g fill="none" stroke="#794c36" stroke-width="2"><rect x="290" y="231" width="34" height="25" rx="6"/><path d="M301 231v25m12-25v25m-23-13h34"/></g><circle cx="309" cy="89" r="7" fill="#a6d4b6"/><circle cx="101" cy="238" r="5" fill="#f3bc98"/></svg><span class="art-caption">TỪ NHỮNG ĐIỀU NHỎ BÉ</span></div></section>
  <section class="home-video" aria-label="Video hướng dẫn BioLab">
    <div class="home-video-frame"><iframe src="https://www.youtube-nocookie.com/embed/4LQPBjPSjUo?rel=0&amp;playsinline=1" title="Video hướng dẫn sử dụng BioLab" width="960" height="540" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>
    <a class="text-link home-video-link" href="https://www.youtube.com/watch?v=4LQPBjPSjUo" target="_blank" rel="noopener noreferrer">Xem trên YouTube <span aria-hidden="true">↗</span></a>
  </section>
  <section class="home-library"><div class="section-heading"><div><p class="eyebrow">HỌC QUA KHÁM PHÁ</p><h2>Bắt đầu với một thí nghiệm</h2></div><a class="text-link" href="#/experiments">Xem thư viện</a></div><div class="card-grid">${renderCards(records.slice(0,3))}</div></section>
  <section class="learning-note"><div class="note-icon" aria-hidden="true">✦</div><div><h2>Hiểu trước khi thực hành</h2><p>Đọc mục tiêu, làm quen dụng cụ rồi thực hành từng bước. Khách có thể thử các mô phỏng không lưu tiến độ. Học sinh đăng nhập để lưu lượt và tiếp tục từ lịch sử; hình ảnh và dữ liệu đều mang tính minh họa.</p></div></section>`;
}

function renderError(message, missing = false) {
  return `<section class="empty-state error-state"><p class="eyebrow">${missing ? 'KHÔNG TÌM THẤY' : 'KẾT NỐI BỊ GIÁN ĐOẠN'}</p><h1 tabindex="-1">${missing ? 'Nội dung chưa có ở đây' : 'Chưa thể tải nội dung'}</h1><p>${escapeHtml(message)}</p><div class="error-actions">${missing ? '' : '<button class="button button-primary" id="retry">Thử lại</button>'}<a class="button button-light" href="#/experiments">Về thư viện</a></div></section>`;
}

export function startApp(documentRef = document, windowRef = window) {
  const root = documentRef.querySelector('#app');
  const skipLink = documentRef.querySelector('.skip-link');
  const skipNavigation = (event) => { event.preventDefault(); documentRef.querySelector('#main-content').focus(); };
  skipLink?.addEventListener('click', skipNavigation);
  let controller;
  let generation = 0;
  let cleanupLab;
  const updateNav = () => renderAccountNav(documentRef, accountState().user);
  const sessionReady = loadSession().catch(() => {}).finally(updateNav);
  const logout = async (event) => {
    const button = event.target.closest('[data-logout]');
    if (!button || button.disabled) return;
    button.disabled = true;
    try { await signOut(); updateNav(); windowRef.location.hash = '#/login'; }
    catch (error) { button.disabled = false; button.textContent = 'Thử đăng xuất lại'; button.title = error.message; }
  };
  documentRef.querySelector('nav').addEventListener('click', logout);
  const navigate = async () => {
    cleanupLab?.();
    cleanupLab = undefined;
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller;
    const current = ++generation;
    const route = parseRoute(windowRef.location.hash);
    root.dataset.route = windowRef.location.hash;
    documentRef.querySelectorAll('[data-nav]').forEach((link) => {
      const active = link.dataset.nav === route.name || (link.dataset.nav === 'experiments' && route.name === 'lab');
      if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    });
    root.setAttribute('aria-busy', 'true');
    root.innerHTML = '<div class="loading-state" role="status"><span class="loader" aria-hidden="true"></span>Đang tải nội dung…</div>';
    let title = 'BioLab · Phòng thí nghiệm Sinh học';
    try {
      if (route.name === 'not-found') root.innerHTML = renderError('Đường dẫn này không tồn tại. Hãy chọn một thí nghiệm trong thư viện.', true);
      else if (['login', 'register', 'student', 'teacher'].includes(route.name)) {
        await sessionReady;
        if (current !== generation) return;
        if (!accountState().known) { await loadSession({ signal }); updateNav(); }
        const user = accountState().user;
        if (['student', 'teacher'].includes(route.name)) {
          if (!user) { windowRef.location.hash = '#/login'; return; }
          if (user.role !== route.name) { windowRef.location.hash = `#/${user.role}`; return; }
          root.innerHTML = route.name === 'student' ? renderStudent() : renderTeacher();
          root.querySelector('[data-profile-name]').textContent = user.display_name;
          if (route.name === 'student') await mountStudent(root, { signal });
          title = route.name === 'student' ? 'Thực hành của tôi · BioLab' : 'Giáo viên · BioLab';
        } else {
          if (user) { windowRef.location.hash = `#/${user.role}`; return; }
          root.innerHTML = renderAuth(route.name);
          bindAuth(root, route.name, { signal, onSuccess(user) { updateNav(); windowRef.location.hash = `#/${user.role}`; } });
          title = route.name === 'register' ? 'Đăng ký · BioLab' : 'Đăng nhập · BioLab';
        }
      }
      else if (route.name === 'lab') {
        await sessionReady;
        if (!accountState().known) { await loadSession({ signal }); updateNav(); }
        const user = accountState().user;
        if (route.attemptId && user?.role !== 'student') {
          windowRef.location.hash = user ? `#/${user.role}` : '#/login'; return;
        }
        const record = await getExperiment(route.id, { signal });
        if (current !== generation) return;
        if (user?.role === 'student' && !route.attemptId) {
          const created = await startAttempt(record.id, { signal });
          if (current === generation) windowRef.location.hash = attemptPath(record.id, created.id);
          return;
        }
        root.innerHTML = renderLab(record);
        cleanupLab = mountLab(root, record, route.attemptId ? {
          persisted: true, transportFactory: () => createHttpTransport(route.attemptId, { experimentId: record.id, version: record.version }),
          onNewAttempt: () => { windowRef.location.hash = `#/lab/${record.id}`; },
        } : {});
        title = `${record.title} · BioLab`;
      } else {
        const records = await getExperiments({ signal });
        if (current !== generation) return;
        root.innerHTML = route.name === 'home' ? renderHome(records) : renderCatalog(records);
        if (route.name === 'experiments') {
          const applyProgress = bindFilters(root, records, signal);
          await sessionReady;
          if (current !== generation) return;
          loadPracticeProgress(records,{student:accountState().user?.role === 'student',signal}).then((progress)=>{
            if (!signal.aborted && current === generation) applyProgress(progress);
          });
          title = 'Thư viện thí nghiệm · BioLab';
        }
      }
    } catch (error) {
      if (error.name === 'AbortError' || current !== generation) return;
      root.innerHTML = renderError(error.message, error.status === 404);
      if (error.creationUnknown) {
        root.innerHTML = '<section class="panel"><h1 tabindex="-1">Chưa xác nhận lượt thực hành mới</h1><p>Hãy kiểm tra lịch sử trước khi tạo lượt khác; yêu cầu trước có thể đã được lưu.</p><a href="#/student">Xem lịch sử thực hành</a></section>';
      }
      root.querySelector('#retry')?.addEventListener('click', navigate, { signal });
    } finally {
      if (current === generation) {
        root.setAttribute('aria-busy', 'false');
        documentRef.title = title;
        root.querySelector('h1')?.focus({ preventScroll: true });
        windowRef.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
  };
  windowRef.addEventListener('hashchange', navigate);
  navigate();
  return () => { cleanupLab?.(); controller?.abort(); windowRef.removeEventListener('hashchange', navigate); skipLink?.removeEventListener('click', skipNavigation); documentRef.querySelector('nav').removeEventListener('click', logout); };
}

if (typeof document !== 'undefined') startApp();
