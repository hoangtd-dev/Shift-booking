import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/* Dev: /api được chuyển sang server (cd server && npm run dev). Production: đặt VITE_API_URL = địa chỉ server. */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { '/api': 'http://localhost:3001' } },
  build: { chunkSizeWarningLimit: 1500 },
});
