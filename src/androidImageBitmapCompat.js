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

const patchedLoaders = new WeakSet();
const patchedTextureLoaderPrototypes = new WeakSet();

function installTextureDiagnostics(THREE) {
  const wrapImageLoader = (name, prototype, getImage) => {
    if (!prototype || patchedTextureLoaderPrototypes.has(prototype)) return;
    patchedTextureLoaderPrototypes.add(prototype);
    const originalLoad = prototype.load;
    prototype.load = function (url, onLoad, onProgress, onError) {
      const state = {
        loader: name,
        url: String(url || ''),
        status: 'loading',
        startedAt: Date.now()
      };
      globalThis.__artyImageLoadDiagnostics = state;
      const history = globalThis.__artyImageLoadHistory || (globalThis.__artyImageLoadHistory = []);
      history.push(state);
      if (history.length > 16) history.splice(0, history.length - 16);
      const wrappedOnLoad = value => {
        const image = getImage(value);
        Object.assign(state, {
          status: image ? 'loaded' : 'loaded-without-image',
          imageType: image?.constructor?.name || null,
          src: image?.currentSrc || image?.src || null,
          width: image?.naturalWidth || image?.videoWidth || image?.width || 0,
          height: image?.naturalHeight || image?.videoHeight || image?.height || 0,
          complete: typeof image?.complete === 'boolean' ? image.complete : null
        });
        try {
          return onLoad?.(value);
        } catch (error) {
          state.status = 'callback-error';
          state.error = String(error?.stack || error?.message || error).slice(0, 1800);
          globalThis.__artyImageLoadFailure = { ...state, capturedAt: Date.now() };
          throw error;
        }
      };
      const wrappedOnError = error => {
        state.status = 'load-error';
        state.error = String(error?.stack || error?.message || error).slice(0, 1800);
        globalThis.__artyImageLoadFailure = { ...state, capturedAt: Date.now() };
        return onError?.(error);
      };
      try {
        return originalLoad.call(this, url, wrappedOnLoad, onProgress, wrappedOnError);
      } catch (error) {
        state.status = 'loader-threw';
        state.error = String(error?.stack || error?.message || error).slice(0, 1800);
        globalThis.__artyImageLoadFailure = { ...state, capturedAt: Date.now() };
        throw error;
      }
    };
  };

  // GLTFLoader's Android fallback path decodes embedded GLB images through
  // ImageLoader, while standalone materials may use TextureLoader directly.
  wrapImageLoader('ImageLoader', THREE?.ImageLoader?.prototype, image => image);
  wrapImageLoader('TextureLoader', THREE?.TextureLoader?.prototype, texture => texture?.image);
}

export function patchGLTFLoaderForAndroid10(loader, THREE) {
  const isAndroid10 = /Android 10/i.test(globalThis.navigator?.userAgent || '');
  if (!isAndroid10) return loader;

  installTextureDiagnostics(THREE);
  if (loader && !patchedLoaders.has(loader)) {
    patchedLoaders.add(loader);
    const originalLoad = loader.load;
    loader.load = function (url, onLoad, onProgress, onError) {
      const state = {
        url: String(url || ''),
        status: 'loading-glb',
        startedAt: Date.now()
      };
      globalThis.__artyLastGLBLoad = state;
      const wrappedOnLoad = gltf => {
        state.status = 'loaded-glb';
        state.sceneName = gltf?.scene?.name || null;
        state.scenes = gltf?.scenes?.length || 0;
        state.animations = gltf?.animations?.length || 0;
        return onLoad?.(gltf);
      };
      const wrappedOnError = error => {
        state.status = 'glb-error';
        state.error = String(error?.stack || error?.message || error).slice(0, 1800);
        return onError?.(error);
      };
      return originalLoad.call(this, url, wrappedOnLoad, onProgress, wrappedOnError);
    };
  }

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
