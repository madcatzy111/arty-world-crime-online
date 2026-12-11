/**
 * Android 10 compatibility for Three.js GLTFLoader.
 *
 * GLTFParser resolves image dependencies asynchronously. Temporarily hiding
 * createImageBitmap only for the synchronous parse() call is too early: the
 * parser may select ImageBitmapLoader later, after the API has been restored.
 * Keep it disabled until GLTFLoader calls onLoad/onError. A shared lease count
 * makes this safe when the main scene and streamed world load GLBs concurrently.
 */
let activeAndroid10Parses = 0;
let originalImageBitmapDescriptor = null;
let changedImageBitmap = false;

export function patchGLTFLoaderForAndroid10(loader) {
  if (!/Android 10/i.test(globalThis.navigator?.userAgent || '') || !loader?.parse) return loader;

  const originalParse = loader.parse.bind(loader);
  loader.parse = (data, path, onLoad, onError) => {
    if (activeAndroid10Parses === 0) {
      originalImageBitmapDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap') || null;
      changedImageBitmap = typeof globalThis.createImageBitmap === 'function';
      if (changedImageBitmap) {
        try {
          Object.defineProperty(globalThis, 'createImageBitmap', {
            configurable: true,
            writable: true,
            value: undefined
          });
        } catch {
          try {
            globalThis.createImageBitmap = undefined;
            changedImageBitmap = globalThis.createImageBitmap === undefined;
          } catch {
            changedImageBitmap = false;
          }
        }
      }
    }

    activeAndroid10Parses++;
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      activeAndroid10Parses = Math.max(0, activeAndroid10Parses - 1);
      if (activeAndroid10Parses !== 0 || !changedImageBitmap) return;
      try {
        if (originalImageBitmapDescriptor) {
          Object.defineProperty(globalThis, 'createImageBitmap', originalImageBitmapDescriptor);
        } else {
          delete globalThis.createImageBitmap;
        }
      } catch {
        try {
          globalThis.createImageBitmap = originalImageBitmapDescriptor?.value;
        } catch {}
      }
      originalImageBitmapDescriptor = null;
      changedImageBitmap = false;
    };

    try {
      return originalParse(
        data,
        path,
        (...args) => {
          release();
          onLoad?.(...args);
        },
        error => {
          release();
          onError?.(error);
        }
      );
    } catch (error) {
      release();
      throw error;
    }
  };
  return loader;
}
