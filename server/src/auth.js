import crypto from 'node:crypto';

export const ACCOUNTS = ['admin', 'staff'];
const TTL = 12 * 60 * 60 * 1000;

const sha = (text) => crypto.createHash('sha256').update(String(text)).digest();
const sign = (body, secret) => crypto.createHmac('sha256', secret).update(body).digest('base64url');

export const checkPassword = (config, username, password) =>
  ACCOUNTS.includes(username) && crypto.timingSafeEqual(sha(password), sha(config.passwords[username]));

// Đổi mật khẩu thì phiên cũ hết hiệu lực (v)
const version = (config, username) => sign(config.passwords[username], config.secret).slice(0, 12);

export function createToken(config, username) {
  const body = Buffer.from(JSON.stringify({ u: username, v: version(config, username), exp: Date.now() + TTL })).toString('base64url');
  return `${body}.${sign(body, config.secret)}`;
}

export function readToken(config, token) {
  const [body, signature] = String(token || '').split('.');
  if (!body || !signature || !crypto.timingSafeEqual(sha(signature), sha(sign(body, config.secret)))) return null;
  const { u, v, exp } = JSON.parse(Buffer.from(body, 'base64url'));
  return ACCOUNTS.includes(u) && v === version(config, u) && exp > Date.now() ? u : null;
}
