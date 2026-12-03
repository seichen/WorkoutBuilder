import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    // The browser calls /api on this origin; Vite forwards it to Express.
    proxy: { '/api': 'http://127.0.0.1:3001' },
  },
});
