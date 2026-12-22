import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' — works on GitHub Pages under any repo name; this app now lives at <repo>/v2/ (the classic page is the main one)
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: '../v2', emptyOutDir: true, target: ['es2020', 'safari14', 'chrome87', 'firefox78'], chunkSizeWarningLimit: 1200, assetsInlineLimit: 0 }
});
