/* Gọi server. Token (JWT, 1 tuần) gửi qua header Authorization. */
const BASE = import.meta.env.VITE_API_URL || '';
const TOKEN = 'token';

export const getToken = () => localStorage.getItem(TOKEN) || '';
export const setToken = (token) => localStorage.setItem(TOKEN, token);
export const clearToken = () => localStorage.removeItem(TOKEN);

export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(getToken() && { Authorization: `Bearer ${getToken()}` }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Check your connection.');
  }
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && getToken()) {
    clearToken();
    window.dispatchEvent(new Event('auth-expired'));
  }
  if (!res.ok) throw new Error(json.error || `Server error (${res.status})`);
  return json;
}
