import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const devHost = process.env.WEB_HOST ?? '127.0.0.1';
const devPort = Number(process.env.WEB_PORT ?? 4311);
const apiTarget = process.env.API_TARGET ?? 'http://127.0.0.1:4312';

export default defineConfig({
  plugins: [react()],
  server: {
    host: devHost,
    port: devPort,
    proxy: {
      '/api': apiTarget,
      '/deck': apiTarget,
      '/runtime': apiTarget,
      '/slide-runtime.js': apiTarget,
      '/favicon.ico': apiTarget,
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
