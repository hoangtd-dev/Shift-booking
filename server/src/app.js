import { checkPassword, createToken, readToken } from './auth.js';
import { defaultStaff, fullAccess, sanitize } from './permissions.js';

const send = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body ? JSON.stringify(body) : undefined);
};

async function readBody(req) {
  if (req.body !== undefined) return req.body; // Vercel đã đọc sẵn
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 20000) throw new Error('Dữ liệu quá lớn');
  }
  return JSON.parse(text || '{}');
}

export function createApp(config, store) {
  const staff = async () => {
    const saved = await store.read();
    return saved?.staff ? sanitize(saved.staff) : defaultStaff();
  };
  const session = async (username) => ({ username, permissions: username === 'admin' ? fullAccess() : await staff() });

  return async (req, res) => {
    try {
      const origin = req.headers.origin;
      if (origin && config.origins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT');
      }
      if (req.method === 'OPTIONS') return send(res, 204);
      const route = `${req.method} ${req.url.split('?')[0]}`;

      if (route === 'POST /login') {
        const { username, password } = await readBody(req);
        if (!checkPassword(config, username, password)) {
          await new Promise((r) => setTimeout(r, 800)); // làm chậm việc dò mật khẩu
          return send(res, 401, { error: 'Sai tên đăng nhập hoặc mật khẩu.' });
        }
        return send(res, 200, { token: createToken(config, username), ...(await session(username)) });
      }

      const user = readToken(config, req.headers.authorization?.replace(/^Bearer /, ''));
      if (!user) return send(res, 401, { error: 'Phiên đăng nhập đã hết hạn.' });
      if (route === 'GET /me') return send(res, 200, await session(user));

      if (user !== 'admin') return send(res, 403, { error: 'Chỉ admin được phân quyền.' });
      if (route === 'GET /permissions') return send(res, 200, { staff: await staff() });
      if (route === 'PUT /permissions') {
        const value = { staff: sanitize((await readBody(req)).staff) };
        await store.write(value);
        return send(res, 200, value);
      }
      return send(res, 404, { error: 'Không tìm thấy.' });
    } catch (e) {
      console.error(e);
      return send(res, 500, { error: 'Lỗi máy chủ.' });
    }
  };
}
