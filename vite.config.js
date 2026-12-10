import crypto from 'node:crypto';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/* Chỉ đưa MÃ BĂM của mật khẩu vào bản build, không bao giờ đưa mật khẩu gốc.
   Biến môi trường (Vercel) được ưu tiên hơn file .env. */
function authConfig(mode, command) {
  const env = loadEnv(mode, process.cwd(), ['ADMIN_', 'SUPERADMIN_', 'STAFF_', 'APP_']);
  const passwords = { admin: env.ADMIN_PASSWORD || env.APP_PASSWORD, staff: env.STAFF_PASSWORD, superadmin: env.SUPERADMIN_PASSWORD };
  if (!passwords.admin && command === 'build') {
    throw new Error('Missing ADMIN_PASSWORD (in .env or Environment Variables).');
  }
  const iterations = 310000;
  const accounts = {};
  for (const [username, password] of Object.entries(passwords)) {
    if (!password) continue;
    const salt = crypto.randomBytes(16);
    const hash = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256');
    accounts[username] = { salt: salt.toString('hex'), iterations, hash: hash.toString('hex') };
  }
  return accounts;
}

export default defineConfig(({ mode, command }) => ({
  plugins: [react(), tailwindcss()],
  define: { __ACCOUNTS__: JSON.stringify(authConfig(mode, command)) },
  build: { chunkSizeWarningLimit: 1500 },
}));
