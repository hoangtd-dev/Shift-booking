import fs from 'node:fs/promises';
import path from 'node:path';

/* Nơi lưu quyền: Redis REST (Vercel) nếu có cấu hình, không thì file JSON. */
const KEY = 'roster:permissions';

function redisStore({ url, token }) {
  const run = async (command) => {
    const res = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(command) });
    if (!res.ok) throw new Error(`Redis trả lỗi ${res.status}`);
    return (await res.json()).result;
  };
  return {
    read: async () => JSON.parse((await run(['GET', KEY])) || 'null'),
    write: (value) => run(['SET', KEY, JSON.stringify(value)]),
  };
}

const fileStore = (file) => ({
  async read() {
    try {
      return JSON.parse(await fs.readFile(file, 'utf8'));
    } catch (e) {
      if (e.code === 'ENOENT') return null;
      throw e;
    }
  },
  async write(value) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(`${file}.tmp`, JSON.stringify(value, null, 2));
    await fs.rename(`${file}.tmp`, file);
  },
});

export const createStore = (config) => (config.redis ? redisStore(config.redis) : fileStore(config.dataFile));
