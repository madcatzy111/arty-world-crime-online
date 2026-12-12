import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Relative asset URLs work both on GitHub Pages project paths and local previews.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { rollupOptions: { input: {
    main: fileURLToPath(new URL('./index.html', import.meta.url)),
    engine: fileURLToPath(new URL('./engine.html', import.meta.url))
  } } },
});
