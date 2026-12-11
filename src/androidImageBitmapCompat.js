/**
 * Android 10 compatibility for Three.js GLTFLoader.
 *
 * Android 10 Chrome can expose createImageBitmap while returning an invalid
 * bitmap/image object for some GLB texture payloads. GLTFLoader chooses its
 * texture loader when GLTFParser is constructed, so temporarily hiding the API
 * only around parse() is fragile when multiple GLBs and loaders are active.
 *
 * On Android 10, disable the API once, before any GLTFLoader is constructed.
 * Three.js then consistently selects its HTMLImageElement TextureLoader path.
 * Other browsers/devices retain the normal ImageBitmap fast path.
 */
let android10FallbackApplied = false;

export function patchGLTFLoaderForAndroid10(loader) {
  const isAndroid10 = /Android 10/i.test(globalThis.navigator?.userAgent || '');
  if (!isAndroid10) return loader;

  if (!android10FallbackApplied) {
    try {
      Object.defineProperty(globalThis, 'createImageBitmap', {
        configurable: true,
        writable: true,
        value: undefined
      });
    } catch {
      try {
        globalThis.createImageBitmap = undefined;
      } catch {
        // If the browser prevents overriding the API, leave the loader untouched.
      }
    }
    android10FallbackApplied = typeof globalThis.createImageBitmap === 'undefined';
    if (android10FallbackApplied) {
      console.info('[ArtyWorld] Android 10: using HTML image texture decoding fallback.');
    } else {
      console.warn('[ArtyWorld] Android 10: could not disable createImageBitmap.');
    }
  }

  return loader;
}
