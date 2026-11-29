import { fetchSession, postJson, authIsEnabled } from './api.js';

let account = { user: null, known: false, enabled: true };
export function accountState() { return account; }
export async function loadSession(options) {
  try {
    const data = await fetchSession(options);
    account = { user: data.user, known: true, enabled: authIsEnabled() };
    return account;
  } catch (error) {
    if (error.authDisabled) { account = { user: null, known: true, enabled: false }; return account; }
    account = { ...account, known: false };
    throw error;
  }
}
export function renderAuth(mode) {
  const register = mode === 'register';
  return `<section class="panel account-panel"><p class="eyebrow">TÀI KHOẢN BIOLAB</p><h1 tabindex="-1">${register ? 'Đăng ký học sinh' : 'Đăng nhập'}</h1><p>Dùng tên giả danh; không cần cung cấp tên thật hay thông tin cá nhân.</p>
  <form id="auth-form"><label for="username">Tên đăng nhập</label><input id="username" name="username" required minlength="3" maxlength="32" pattern="[a-zA-Z0-9_]{3,32}" autocomplete="username">
  ${register ? '<label for="display-name">Tên hiển thị</label><input id="display-name" name="display_name" required maxlength="60" autocomplete="nickname">' : ''}
  <label for="password">Mật khẩu</label><input id="password" name="password" type="password" required minlength="8" maxlength="128" autocomplete="${register ? 'new-password' : 'current-password'}">
  <p class="form-message" role="status" aria-live="polite"></p><button class="button button-primary" type="submit">${register ? 'Tạo tài khoản học sinh' : 'Đăng nhập'}</button></form>
  <p>${register ? 'Đã có tài khoản? <a href="#/login">Đăng nhập</a>' : 'Chưa có tài khoản? <a href="#/register">Đăng ký học sinh</a>'}</p><p class="small">Tài khoản giáo viên được quản trị viên kỹ thuật cấp riêng.</p></section>`;
}
export function bindAuth(root, mode, { signal, onSuccess }) {
  const form = root.querySelector('#auth-form');
  if (!account.enabled) {
    form.querySelector('button').disabled = true;
    form.querySelector('.form-message').textContent = 'Đăng nhập chưa khả dụng. Bạn vẫn có thể thử ba mô phỏng ở chế độ khách.';
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button');
    if (button.disabled) return;
    button.disabled = true;
    const message = form.querySelector('.form-message');
    message.textContent = 'Đang xử lý…';
    const values = new FormData(form);
    const body = { username: values.get('username'), password: values.get('password') };
    if (mode === 'register') body.display_name = values.get('display_name');
    try {
      const data = await postJson(`/api/auth/${mode}`, body, { signal });
      account = { user: data.user, known: true, enabled: true };
      form.querySelector('[name="password"]').value = '';
      onSuccess(data.user);
    } catch (error) { if (error.name !== 'AbortError') message.textContent = error.message; }
    finally { if (!signal.aborted) button.disabled = false; }
  }, { signal });
}
export async function signOut(options) {
  const data = await postJson('/api/auth/logout', {}, options);
  account = { user: data.user, known: true, enabled: true };
}
export function renderAccountNav(documentRef, user) {
  const nav = documentRef.querySelector('nav');
  nav.querySelector('[data-account-nav]')?.remove();
  const group = documentRef.createElement('span');
  group.dataset.accountNav = '';
  group.className = 'account-nav';
  const link = documentRef.createElement('a');
  link.href = user ? `#/${user.role === 'teacher' ? 'teacher' : 'student'}` : '#/login';
  link.textContent = user ? user.display_name : 'Đăng nhập';
  group.append(link);
  if (user) {
    const logout = documentRef.createElement('button');
    logout.type = 'button'; logout.dataset.logout = ''; logout.textContent = 'Đăng xuất';
    group.append(logout);
  }
  nav.append(group);
}
