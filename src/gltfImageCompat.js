/**
 * Android GLTF image-decoding guard for Three.js.
 *
 * Android Chrome may expose createImageBitmap while returning an invalid
 * bitmap for some embedded GLB images. Keep the browser API intact for the
 * optional surface-map pipeline, but route GLTF ImageBitmapLoader requests
 * through ImageLoader and validate the decoded image before invoking Three.js.
 */
const patchedLoaders = new WeakSet();
const patchedBitmapPrototypes = new WeakSet();
const patchedImagePrototypes = new WeakSet();

function installAndroidGLTFImagePipeline(THREE) {
  const imageLoader = THREE?.ImageLoader;
  const bitmapLoader = THREE?.ImageBitmapLoader;
  if (!imageLoader?.prototype || !bitmapLoader?.prototype) {
    console.warn('[ArtyWorld] Android image compatibility unavailable; native GLTF image pipeline retained.');
    return;
  }

  const imagePrototype = imageLoader.prototype;
  if (!patchedImagePrototypes.has(imagePrototype)) {
    patchedImagePrototypes.add(imagePrototype);
    const originalLoad = imagePrototype.load;
    imagePrototype.load = function (url, onLoad, onProgress, onError) {
      const loaded = image => {
        const width = image?.naturalWidth || image?.width || 0;
        const height = image?.naturalHeight || image?.height || 0;
        if (!image || !Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
          const error = new Error('GLTF image decode returned an empty image.');
          globalThis.__artyImageLoadFailure = {
            url: String(url || ''), status: 'empty-image', error: error.message, capturedAt: Date.now()
          };
          onError?.(error);
          return;
        }
        onLoad?.(image);
      };
      const failed = error => {
        globalThis.__artyImageLoadFailure = {
          url: String(url || ''), status: 'load-error',
          error: String(error?.stack || error?.message || error).slice(0, 1600),
          capturedAt: Date.now()
        };
        onError?.(error);
      };
      try { return originalLoad.call(this, url, loaded, onProgress, failed); }
      catch (error) { failed(error); return undefined; }
    };
  }

  const bitmapPrototype = bitmapLoader.prototype;
  if (!patchedBitmapPrototypes.has(bitmapPrototype)) {
    patchedBitmapPrototypes.add(bitmapPrototype);
    bitmapPrototype.load = function (url, onLoad, onProgress, onError) {
      return imageLoader.prototype.load.call(this, url, onLoad, onProgress, onError);
    };
  }
}

export function patchGLTFLoaderForAndroid(loader, THREE) {
  if (!/Android/i.test(globalThis.navigator?.userAgent || '')) return loader;
  installAndroidGLTFImagePipeline(THREE);
  if (loader && !patchedLoaders.has(loader)) {
    patchedLoaders.add(loader);
    const originalLoad = loader.load;
    loader.load = function (url, onLoad, onProgress, onError) {
      const state = { url: String(url || ''), status: 'loading-glb', startedAt: Date.now() };
      globalThis.__artyLastGLBLoad = state;
      const wrappedOnLoad = gltf => {
        if (!gltf?.scene) {
          const error = new Error('GLTFLoader completed without a valid scene.');
          state.status = 'invalid-glb-result';
          state.error = error.message;
          globalThis.__artyLastGLBLoadFailure = { ...state, capturedAt: Date.now() };
          onError?.(error);
          return;
        }
        state.status = 'loaded-glb';
        state.sceneName = gltf.scene.name || null;
        state.scenes = gltf.scenes?.length || 0;
        state.animations = gltf.animations?.length || 0;
        onLoad?.(gltf);
      };
      const wrappedOnError = error => {
        state.status = 'glb-error';
        state.error = String(error?.stack || error?.message || error).slice(0, 1800);
        globalThis.__artyLastGLBLoadFailure = { ...state, capturedAt: Date.now() };
        onError?.(error);
      };
      try { return originalLoad.call(this, url, wrappedOnLoad, onProgress, wrappedOnError); }
      catch (error) { wrappedOnError(error); return undefined; }
    };
  }
  console.info('[ArtyWorld] Android: GLTF embedded images use validated HTMLImageElement decoding.');
  return loader;
}
