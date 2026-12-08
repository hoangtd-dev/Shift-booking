/* Màn hình đăng nhập. Chạy ở client nên chỉ ngăn người dùng thông thường, không phải bảo mật thật. */
(function () {
  'use strict';
  const config = window.AUTH_CONFIG;
  const KEY = 'session';
  const form = document.getElementById('login-form');
  const error = document.getElementById('login-error');
  const logout = document.getElementById('logout');

  function unlock() {
    document.body.classList.remove('locked');
    window.dispatchEvent(new Event('resize')); // để lịch đo lại kích thước
  }

  logout.onclick = () => {
    sessionStorage.removeItem(KEY);
    location.reload();
  };

  if (!config) {
    error.textContent = 'Chưa cấu hình tài khoản: điền file .env rồi chạy "node build-auth.js".';
    form.querySelector('button').disabled = true;
    return;
  }
  // còn trong phiên (cùng tab) thì không hỏi lại; đổi mật khẩu sẽ phải đăng nhập lại
  if (sessionStorage.getItem(KEY) === config.hash) unlock();

  const toHex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');

  async function hashPassword(password) {
    const salt = new Uint8Array(config.salt.match(/../g).map((x) => parseInt(x, 16)));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    return toHex(await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: config.iterations }, key, 256));
  }

  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const button = form.querySelector('button');
    const password = document.getElementById('login-pass');
    button.disabled = true;
    error.textContent = '';
    try {
      const hash = await hashPassword(password.value);
      if (document.getElementById('login-user').value.trim() === config.username && hash === config.hash) {
        sessionStorage.setItem(KEY, hash);
        form.reset();
        unlock();
      } else {
        error.textContent = 'Sai tên đăng nhập hoặc mật khẩu.';
        password.value = '';
        password.focus();
      }
    } catch (e) {
      error.textContent = 'Trình duyệt không hỗ trợ đăng nhập ở địa chỉ này (cần mở file trực tiếp hoặc dùng https).';
    }
    button.disabled = false;
  };
})();
