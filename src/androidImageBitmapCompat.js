/**
 * Android 10 image-decoding compatibility for Three.js GLTFLoader.
 *
 * Three.js r171 selects ImageBitmapLoader when createImageBitmap exists. On
 * affected Android 10 Chrome builds that path can complete with an unusable
 * image object. For Android 10 only, route those requests through ImageLoader,
 * which decodes to HTMLImageElement — a valid THREE.Texture image source.
 *
 * Original GLB files, embedded textures, meshes, rigs and animations remain
 * unchanged. This is one shared pipeline for the hero, NPCs, vehicles and city.
 */
const patchedLoaders = new WeakSet();
const patchedImageBitmapPrototypes = new WeakSet();
const patchedImageLoaderPrototypes = new WeakSet();

export function isUsableImageSource(image) {
  const width = Number(image?.naturalWidth || image?.width || 0);
  const height = Number(image?.naturalHeight || image?.height || 0);
  return Boolean(image && width > 0 && height > 0);
}

/**
 * GLTFLoader normally chooses ImageBitmapLoader when createImageBitmap exists.
 * Some mobile/browser decoders can reject or resolve with an empty image. Keep
 * the native fast path, but retry that URL through HTMLImageElement decoding
 * before the failure can reach GLTFParser/THREE.Texture.
 */
function installSafeImageBitmapPipeline(THREE, forceHtmlImage = false) {
  if (forceHtmlImage) {
    try {
      Object.defineProperty(globalThis, 'createImageBitmap', {
        configurable: true, writable: true, value: undefined
      });
    } catch {
      try { globalThis.createImageBitmap = undefined; } catch {}
    }
  }

  const imageLoader = THREE?.ImageLoader;
  const bitmapLoader = THREE?.ImageBitmapLoader;
  if (!imageLoader?.prototype || !bitmapLoader?.prototype) {
    console.warn('[ArtyWorld] Safe texture pipeline unavailable; native GLTF image decoding retained.');
    return;
  }

  const imagePrototype = imageLoader.prototype;
  if (forceHtmlImage && !patchedImageLoaderPrototypes.has(imagePrototype)) {
    patchedImageLoaderPrototypes.add(imagePrototype);
    const originalLoad = imagePrototype.load;
    imagePrototype.load = function (url, onLoad, onProgress, onError) {
      const state = { loader: 'ImageLoader', url: String(url || ''), status: 'loading', startedAt: Date.now() };
      globalThis.__artyImageLoadDiagnostics = state;
      const history = globalThis.__artyImageLoadHistory || (globalThis.__artyImageLoadHistory = []);
      history.push(state);
      if (history.length > 20) history.splice(0, history.length - 20);
      const loaded = image => {
        if (!isUsableImageSource(image)) {
          const error = new Error('Texture decoder returned an empty image.');
          state.status = 'empty-image'; state.error = error.message;
          globalThis.__artyImageLoadFailure = { ...state, capturedAt: Date.now() };
          onError?.(error); return;
        }
        Object.assign(state, {
          status: 'loaded',
          imageType: image.constructor?.name || null,
          width: image.naturalWidth || image.width || 0,
          height: image.naturalHeight || image.height || 0
        });
        onLoad?.(image);
      };
      const failed = error => {
        state.status = 'load-error';
        state.error = String(error?.stack || error?.message || error).slice(0, 1600);
        globalThis.__artyImageLoadFailure = { ...state, capturedAt: Date.now() };
        onError?.(error);
      };
      try { return originalLoad.call(this, url, loaded, onProgress, failed); }
      catch (error) { failed(error); return undefined; }
    };
  }

  const bitmapPrototype = bitmapLoader.prototype;
  if (patchedImageBitmapPrototypes.has(bitmapPrototype)) return;
  patchedImageBitmapPrototypes.add(bitmapPrototype);
  const originalBitmapLoad = bitmapPrototype.load;

  bitmapPrototype.load = function (url, onLoad, onProgress, onError) {
    let settled = false;
    let fallbackStarted = false;
    const fallback = cause => {
      if (settled || fallbackStarted) return;
      fallbackStarted = true;
      try {
        return imagePrototype.load.call(this, url, image => {
          if (settled) return;
          if (!isUsableImageSource(image)) {
            settled = true;
            onError?.(new Error('HTML image fallback returned an empty texture image.'));
            return;
          }
          settled = true;
          onLoad?.(image);
        }, onProgress, error => {
          if (settled) return;
          settled = true;
          onError?.(error || cause || new Error('Texture image fallback failed.'));
        });
      } catch (error) {
        if (!settled) {
          settled = true;
          onError?.(error || cause);
        }
        return undefined;
      }
    };

    if (forceHtmlImage) return fallback();
    try {
      return originalBitmapLoad.call(this, url, image => {
        if (settled) return;
        if (!isUsableImageSource(image)) { fallback(new Error('ImageBitmap decoder returned an empty image.')); return; }
        settled = true;
        onLoad?.(image);
      }, onProgress, error => fallback(error));
    } catch (error) {
      return fallback(error);
    }
  };
}

export function patchGLTFLoaderForAndroid10(loader, THREE) {
  const android10 = /Android 10/i.test(globalThis.navigator?.userAgent || '');
  installSafeImageBitmapPipeline(THREE, android10);
  if (!android10) return loader;
  if (loader && !patchedLoaders.has(loader)) {
    patchedLoaders.add(loader);
    const originalLoad = loader.load;
    loader.load = function (url, onLoad, onProgress, onError) {
      const state = { url: String(url || ''), status: 'loading-glb', startedAt: Date.now() };
      globalThis.__artyLastGLBLoad = state;
      const wrappedOnLoad = gltf => {
        state.status = 'loaded-glb'; state.sceneName = gltf?.scene?.name || null;
        state.scenes = gltf?.scenes?.length || 0; state.animations = gltf?.animations?.length || 0;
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
  console.info('[ArtyWorld] Android 10: GLTF images use HTMLImageElement decoding.');
  return loader;
}
