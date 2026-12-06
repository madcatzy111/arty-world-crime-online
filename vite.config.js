import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative asset URLs work both on GitHub Pages project paths and local previews.
export default defineConfig({
  base: './',
  plugins: [react()],
  // Temporary diagnostic build to expose original lexical variable names and startup stack.
  build: { minify: false, sourcemap: true },
});
