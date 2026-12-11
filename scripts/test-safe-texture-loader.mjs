import assert from 'node:assert/strict';
import { loadSafeCanvasTexture } from '../src/safeTextureLoader.js';

const original = {
  fetch: globalThis.fetch,
  createImageBitmap: globalThis.createImageBitmap,
  document: globalThis.document
};
const restore = () => {
  if (original.fetch === undefined) delete globalThis.fetch; else globalThis.fetch = original.fetch;
  if (original.createImageBitmap === undefined) delete globalThis.createImageBitmap; else globalThis.createImageBitmap = original.createImageBitmap;
  if (original.document === undefined) delete globalThis.document; else globalThis.document = original.document;
};

try {
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {} }) }) };

  globalThis.fetch = async () => ({ ok: false, status: 404 });
  assert.equal(await loadSafeCanvasTexture('/missing.jpg'), null, '404 must use fallback');

  globalThis.fetch = async () => ({ ok: true, blob: async () => ({ size: 0, type: 'image/jpeg' }) });
  assert.equal(await loadSafeCanvasTexture('/empty.jpg'), null, 'empty image must use fallback');

  globalThis.fetch = async () => ({ ok: true, blob: async () => ({ size: 128, type: 'image/jpeg' }) });
  globalThis.createImageBitmap = async () => { throw new Error('decode failed'); };
  assert.equal(await loadSafeCanvasTexture('/broken.jpg'), null, 'decode failure must use fallback');

  let closed = 0;
  globalThis.createImageBitmap = async () => ({ width: 64, height: 32, close() { closed++; } });
  const texture = await loadSafeCanvasTexture('/valid.jpg');
  assert.equal(texture?.isTexture, true, 'valid image must become a Three.js texture');
  assert.equal(texture.image.width, 64);
  assert.equal(texture.image.height, 32);
  assert.equal(texture.userData.safeDecodedTexture, true);
  assert.equal(closed, 1, 'decoded bitmap must be released');

  console.log('Safe texture loader tests passed (404, empty file, decode failure, valid image).');
} finally {
  restore();
}
