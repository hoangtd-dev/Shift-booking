/* Đăng nhập và phân quyền đều chạy ở client: chỉ ngăn người dùng thông thường, không phải bảo mật thật. */
const accounts = __ACCOUNTS__;
const SESSION = 'session';

export const configured = Object.keys(accounts).length > 0;

const sessionOf = (username) => ({ username });

// Phiên đang mở trong tab này; đổi mật khẩu thì phải đăng nhập lại
export function currentSession() {
  const [username, hash] = (sessionStorage.getItem(SESSION) || '').split(':');
  return accounts[username]?.hash === hash && hash ? sessionOf(username) : null;
}

export const logout = () => sessionStorage.removeItem(SESSION);

const toHex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');

// Trả về phiên nếu đúng, null nếu sai
export async function login(username, password) {
  const account = Object.hasOwn(accounts, username) ? accounts[username] : null;
  if (!account) return null;
  const salt = new Uint8Array(account.salt.match(/../g).map((x) => parseInt(x, 16)));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const hash = toHex(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: account.iterations }, key, 256));
  if (hash !== account.hash) return null;
  sessionStorage.setItem(SESSION, `${username}:${hash}`);
  return sessionOf(username);
}
