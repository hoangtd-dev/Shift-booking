import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode, command }) => {
  const { VITE_API_URL } = loadEnv(mode, process.cwd(), 'VITE_');
  if (command === 'build' && !VITE_API_URL) throw new Error('Thiếu VITE_API_URL (địa chỉ server).');
  return { plugins: [react(), tailwindcss()], build: { chunkSizeWarningLimit: 1500 } };
});
