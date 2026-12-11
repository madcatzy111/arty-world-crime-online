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
const imageBlobsByObjectUrl = new Map();
let android10ObjectUrlPatched = false;

function installTextureDiagnostics(THREE) {
  // GLTFLoader normally turns embedded GLB images into blob: URLs. On some
  // Android 10 Chrome builds, ImageLoader's blob-image callback can fail before
  // GLTFParser receives the decoded image. Keep the original GLB untouched and
  // route only those embedded image blobs through data: URLs on this device.
  if (!android10ObjectUrlPatched && globalThis.URL?.createObjectURL) {
    try {
      const originalCreateObjectURL = globalThis.URL.createObjectURL;
      const originalRevokeObjectURL = globalThis.URL.revokeObjectURL;
      globalThis.URL.createObjectURL = function (blob) {
        const objectUrl = originalCreateObjectURL.call(this, blob);
        // GLTFLoader may omit or mislabel Blob.type for embedded bufferView images.
        // ImageLoader only consumes image resources here, so retain every Blob URL.
        if (blob && typeof blob.slice === 'function') imageBlobsByObjectUrl.set(objectUrl, blob);
        return objectUrl;
      };
      if (originalRevokeObjectURL) {
        globalThis.URL.revokeObjectURL = function (objectUrl) {
          imageBlobsByObjectUrl.delete(String(objectUrl));
          return originalRevokeObjectURL.call(this, objectUrl);
        };
      }
      android10ObjectUrlPatched = true;
    } catch (error) {
      console.warn('[ArtyWorld] Android 10: could not install embedded-image URL fallback.', error);
    }
  }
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
      // For embedded GLB images, decode the stored Blob through FileReader and
      // give Three.js a data: URL instead of the fragile Android 10 blob: URL.
      const embeddedBlob = name === 'ImageLoader' ? imageBlobsByObjectUrl.get(String(url || '')) : null;
      if (embeddedBlob && typeof FileReader !== 'undefined') {
        const reader = new FileReader();
        reader.onload = () => {
          imageBlobsByObjectUrl.delete(String(url || ''));
          try {
            originalLoad.call(this, String(reader.result || ''), wrappedOnLoad, onProgress, wrappedOnError);
          } catch (error) {
            state.status = 'loader-threw';
            state.error = String(error?.stack || error?.message || error).slice(0, 1800);
            globalThis.__artyImageLoadFailure = { ...state, capturedAt: Date.now() };
            wrappedOnError(error);
          }
        };
        reader.onerror = () => {
          const error = reader.error || new Error('Android 10 embedded GLB image could not be converted to a data URL.');
          state.status = 'blob-to-data-url-error';
          state.error = String(error?.stack || error?.message || error).slice(0, 1800);
          globalThis.__artyImageLoadFailure = { ...state, capturedAt: Date.now() };
          wrappedOnError(error);
        };
        reader.readAsDataURL(embeddedBlob);
        return undefined;
      }
      // Last-resort path only: prefer the Blob captured at createObjectURL time.
      // Fetching blob: URLs can remain pending on Android 10 Chrome, which stalls
      // GLTFParser before the hero model can finish loading.
      if (name === 'ImageLoader' && !embeddedBlob && /^blob:/i.test(String(url || '')) && typeof fetch === 'function' && typeof FileReader !== 'undefined') {
        fetch(String(url)).then(response => {
          if (!response.ok) throw new Error('Embedded GLB image blob fetch failed: ' + response.status);
          return response.blob();
        }).then(blob => new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(reader.error || new Error('Embedded GLB image FileReader failed.'));
          reader.readAsDataURL(blob);
        })).then(dataUrl => {
          originalLoad.call(this, dataUrl, wrappedOnLoad, onProgress, wrappedOnError);
        }).catch(error => {
          state.status = 'blob-fetch-failed';
          state.error = String(error?.stack || error?.message || error).slice(0, 1800);
          globalThis.__artyImageLoadFailure = { ...state, capturedAt: Date.now() };
          wrappedOnError(error);
        });
        return undefined;
      }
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
