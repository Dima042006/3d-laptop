import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' — works on GitHub Pages under any repo name (username.github.io/<repo>/)
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: '..', emptyOutDir: false, target: 'es2022', chunkSizeWarningLimit: 1200, assetsInlineLimit: 0 }
});
