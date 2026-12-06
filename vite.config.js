import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative asset URLs work both on GitHub Pages project paths and local previews.
export default defineConfig({
  base: './',
  plugins: [react()],
  // Temporary diagnostic build: retain original lexical names and source maps to trace startup TDZ errors.
  build: { minify: false, sourcemap: true }
});
