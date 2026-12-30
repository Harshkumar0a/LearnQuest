import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(({ mode }) => ({
  base: '/LearnQuest/',
  // Load frontend/.env.production for production builds, and root .env.local for local dev.
  // CI/GitHub Actions environment variables always take precedence automatically.
  envDir: mode === 'production' ? __dirname : path.resolve(__dirname, '..'),
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    open: false,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
}));
