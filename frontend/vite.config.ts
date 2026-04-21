import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/run-agent': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/select-company': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/send-email': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
