import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    // Two separate pages: the public site, and InstantFlow (private)
    rollupOptions: { input: { main: 'index.html', instantflow: 'instantflow.html' } },
  },
  // In dev, proxy /api/* to Vercel CLI dev server
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});
