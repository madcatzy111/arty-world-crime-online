import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative asset URLs work both on GitHub Pages project paths and local previews.
export default defineConfig({
  base: './',
  plugins: [react()],
  // Temporary source-mapped diagnostic build to identify the remaining startup TDZ precisely.
  build: { minify: false, sourcemap: true },
});
