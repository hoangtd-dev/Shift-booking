import { api, clearToken, getToken, setToken } from '../lib/api.js';

/* Phiên đăng nhập = JWT do server cấp. Client chỉ đọc username / hạn để hiển thị; server mới là nơi kiểm tra thật. */
export function currentSession() {
  try {
    const payload = JSON.parse(atob(getToken().split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp * 1000 > Date.now() && payload.username ? { username: payload.username, role: payload.role, displayName: payload.displayName || payload.username, mustChange: !!payload.mustChange } : null;
  } catch {
    return null;
  }
}

export const logout = clearToken;

// Trả về phiên nếu đúng, null nếu sai; lỗi mạng thì ném ra
export async function login(username, password) {
  try {
    const { token } = await api('/api/login', { method: 'POST', body: { username, password } });
    setToken(token);
    return currentSession();
  } catch (e) {
    if (e.message === 'Wrong username or password.') return null;
    throw e;
  }
}
