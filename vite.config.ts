import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Relative asset URLs so the packaged Electron app can load dist/index.html over file://.
  base: './',
  server: {
    port: 5180,
    strictPort: true,
  },
  build: {
    // The 3D board (three.js + r3f) is a lazily loaded ~1 MB chunk; the main bundle stays small.
    chunkSizeWarningLimit: 1200,
  },
});
