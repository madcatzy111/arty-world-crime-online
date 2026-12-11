/**
 * Android GLTF image compatibility.
 *
 * Do not monkey-patch ImageLoader.prototype: GLTFLoader and ImageBitmapLoader
 * have different callback contracts, and borrowing the ImageLoader method on
 * an ImageBitmapLoader instance can deliver an undefined image to GLTFParser.
 * Use a dedicated HTMLImageElement loader for the bitmap-loader fallback.
 */
const patchedLoaders = new WeakSet();

function validImage(image) {
  const width = Number(image?.naturalWidth || image?.width || 0);
  const height = Number(image?.naturalHeight || image?.height || 0);
  return !!image && Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0;
}

export function patchGLTFLoaderForAndroid(loader, THREE) {
  if (!/Android/i.test(globalThis.navigator?.userAgent || '')) return loader;
  const BitmapLoader = THREE?.ImageBitmapLoader;
  const ImageLoader = THREE?.ImageLoader;
  if (!BitmapLoader?.prototype || !ImageLoader) {
    console.warn('[ArtyWorld] Android GLTF image fallback unavailable; native loader retained.');
    return loader;
  }

  const prototype = BitmapLoader.prototype;
  if (!prototype.__artySafeImageFallback) {
    const originalLoad = prototype.load;
    Object.defineProperty(prototype, '__artySafeImageFallback', { value: true });
    prototype.load = function (url, onLoad, onProgress, onError) {
      // GLTFLoader expects a usable image object, not an ImageBitmap specifically.
      // A dedicated ImageLoader preserves its own manager/path/header contract.
      const imageLoader = new ImageLoader(this.manager);
      imageLoader.setCrossOrigin?.(this.crossOrigin);
      imageLoader.setPath?.(this.path);
      imageLoader.setRequestHeader?.(this.requestHeader || {});
      imageLoader.setWithCredentials?.(!!this.withCredentials);
      try {
        return imageLoader.load(url, image => {
          if (!validImage(image)) {
            const error = new Error('Android GLTF image fallback returned an empty image.');
            globalThis.__artyImageLoadFailure = {
              url: String(url || ''), status: 'empty-image', error: error.message,
              capturedAt: Date.now()
            };
            onError?.(error);
            return;
          }
          onLoad?.(image);
        }, onProgress, error => {
          globalThis.__artyImageLoadFailure = {
            url: String(url || ''), status: 'load-error',
            error: String(error?.stack || error?.message || error).slice(0, 1600),
            capturedAt: Date.now()
          };
          onError?.(error);
        });
      } catch (error) {
        globalThis.__artyImageLoadFailure = {
          url: String(url || ''), status: 'sync-error',
          error: String(error?.stack || error?.message || error).slice(0, 1600),
          capturedAt: Date.now()
        };
        onError?.(error);
        return undefined;
      }
    };
    // Keep originalLoad referenced for diagnostics only; no unsafe mixed-prototype call.
    prototype.__artyNativeBitmapLoad = originalLoad;
  }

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
  console.info('[ArtyWorld] Android: GLTF embedded images use a dedicated validated HTMLImageElement loader.');
  return loader;
}
