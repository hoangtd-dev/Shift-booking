import crypto from 'node:crypto';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/* Chỉ đưa MÃ BĂM của mật khẩu vào bản build, không bao giờ đưa mật khẩu gốc.
   Biến môi trường (Vercel) được ưu tiên hơn file .env. */
function authConfig(mode, command) {
  const env = loadEnv(mode, process.cwd(), 'APP_');
  const { APP_USERNAME: username, APP_PASSWORD: password } = env;
  if (!username || !password) {
    if (command === 'build') throw new Error('Thiếu APP_USERNAME / APP_PASSWORD (trong .env hoặc Environment Variables).');
    return null;
  }
  const salt = crypto.randomBytes(16);
  const iterations = 310000;
  const hash = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256');
  return { username, salt: salt.toString('hex'), iterations, hash: hash.toString('hex') };
}

export default defineConfig(({ mode, command }) => ({
  plugins: [react(), tailwindcss()],
  define: { __AUTH_CONFIG__: JSON.stringify(authConfig(mode, command)) },
  build: { chunkSizeWarningLimit: 1500 },
}));
