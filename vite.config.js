import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative asset URLs work both on GitHub Pages project paths and local previews.
export default defineConfig({
  base: './',
  plugins: [react()],
});
