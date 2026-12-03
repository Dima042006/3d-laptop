import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' — works on GitHub Pages under any repo name (username.github.io/<repo>/)
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: '..', emptyOutDir: false, target: ['es2020', 'safari14', 'chrome87', 'firefox78'], chunkSizeWarningLimit: 1200, assetsInlineLimit: 0 }
});
