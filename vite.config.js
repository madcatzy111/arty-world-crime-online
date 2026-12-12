import {readFileSync} from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Relative asset URLs work both on GitHub Pages project paths and local previews.
export default defineConfig({
  base: './',
  plugins: [react(), {
    name: 'city-basis-transcoder',
    generateBundle() {
      for (const file of ['basis_transcoder.js', 'basis_transcoder.wasm', 'README.md']) {
        const source = readFileSync(new URL('./node_modules/three/examples/jsm/libs/basis/'+file, import.meta.url));
        this.emitFile({type:'asset', fileName:'basis/'+file, source});
      }
    }
  }],
  build: { rollupOptions: { input: {
    main: fileURLToPath(new URL('./index.html', import.meta.url)),
    engine: fileURLToPath(new URL('./engine.html', import.meta.url))
  } } },
});
