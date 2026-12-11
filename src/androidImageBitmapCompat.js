/**
 * Android image-decoding compatibility for Three.js GLTFLoader.
 *
 * Three.js r171 selects ImageBitmapLoader when createImageBitmap exists. On
 * affected Android Chrome builds the bitmap path can complete with an unusable
 * image object. Route Android requests through ImageLoader,
 * which decodes to HTMLImageElement — a valid THREE.Texture image source.
 *
 * Original GLB files, embedded textures, meshes, rigs and animations remain
 * unchanged. This is one shared pipeline for the hero, NPCs, vehicles and city.
 */
const patchedLoaders = new WeakSet();
const patchedImageBitmapPrototypes = new WeakSet();
const patchedImageLoaderPrototypes = new WeakSet();

function installAndroidImagePipeline(THREE) {
  try {
    Object.defineProperty(globalThis, 'createImageBitmap', { configurable: true, writable: true, value: undefined });
  } catch {
    try { globalThis.createImageBitmap = undefined; } catch {}
  }

  const imageLoader = THREE?.ImageLoader;
  const bitmapLoader = THREE?.ImageBitmapLoader;
  if (!imageLoader?.prototype || !bitmapLoader?.prototype) {
    console.warn('[ArtyWorld] Android: Three.js image loaders unavailable; native GLTF pipeline retained.');
    return;
  }

  const imagePrototype = imageLoader.prototype;
  if (!patchedImageLoaderPrototypes.has(imagePrototype)) {
    patchedImageLoaderPrototypes.add(imagePrototype);
    const originalLoad = imagePrototype.load;
    imagePrototype.load = function (url, onLoad, onProgress, onError) {
      const state = { loader: 'ImageLoader', url: String(url || ''), status: 'loading', startedAt: Date.now() };
      globalThis.__artyImageLoadDiagnostics = state;
      const history = globalThis.__artyImageLoadHistory || (globalThis.__artyImageLoadHistory = []);
      history.push(state);
      if (history.length > 20) history.splice(0, history.length - 20);
      const loaded = image => {
        const width = image?.naturalWidth || image?.width || 0;
        const height = image?.naturalHeight || image?.height || 0;
        if (!image || !width || !height) {
          const error = new Error('Android ImageLoader returned an empty or undecoded image.');
          state.status = 'empty-image'; state.error = error.message;
          globalThis.__artyImageLoadFailure = { ...state, capturedAt: Date.now() };
          onError?.(error); return;
        }
        Object.assign(state, { status: 'loaded', imageType: image.constructor?.name || null, width, height });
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

  // GLTFParser still recognizes this as ImageBitmapLoader and wraps the
  // callback in THREE.Texture(image). HTMLImageElement is fully supported there.
  const bitmapPrototype = bitmapLoader.prototype;
  if (!patchedImageBitmapPrototypes.has(bitmapPrototype)) {
    patchedImageBitmapPrototypes.add(bitmapPrototype);
    bitmapPrototype.load = function (url, onLoad, onProgress, onError) {
      return imageLoader.prototype.load.call(this, url, onLoad, onProgress, onError);
    };
  }
}

export function patchGLTFLoaderForAndroid10(loader, THREE) {
  if (!/Android/i.test(globalThis.navigator?.userAgent || '')) return loader;
  installAndroidImagePipeline(THREE);
  if (loader && !patchedLoaders.has(loader)) {
    patchedLoaders.add(loader);
    const originalLoad = loader.load;
    loader.load = function (url, onLoad, onProgress, onError) {
      const state = { url: String(url || ''), status: 'loading-glb', startedAt: Date.now() };
      globalThis.__artyLastGLBLoad = state;
      const wrappedOnLoad = gltf => {
        if (!gltf?.scene) {
          const error = new Error('GLTFLoader completed without a valid scene.');
          state.status = 'invalid-glb-result'; state.error = error.message;
          globalThis.__artyLastGLBLoadFailure = { ...state, capturedAt: Date.now() };
          return onError?.(error);
        }
        state.status = 'loaded-glb'; state.sceneName = gltf.scene.name || null;
        state.scenes = gltf.scenes?.length || 0; state.animations = gltf.animations?.length || 0;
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
  console.info('[ArtyWorld] Android: GLTF images use validated HTMLImageElement decoding.');
  return loader;
}
