import * as THREE from 'three';

/**
 * Safe optional texture pipeline for world surface maps.
 * Prefer ImageBitmap, but fall back to HTMLImageElement decoding on browsers
 * where createImageBitmap is unavailable (notably some mobile WebViews).
 * A missing, invalid or timed-out image returns null and never blocks startup.
 */
export async function loadSafeCanvasTexture(url, { maxSize = 2048, timeoutMs = 12000 } = {}) {
  if (typeof fetch !== 'function' || typeof document === 'undefined') return null;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let requestTimer = null;
  let bitmap = null;
  let objectUrl = null;
  try {
    if (controller && timeoutMs > 0) {
      requestTimer = setTimeout(() => controller.abort(), timeoutMs);
    }
    const response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      cache: 'force-cache',
      signal: controller?.signal
    });
    if (!response.ok) return null;

    const blob = await response.blob();
    if (!blob || !blob.size || (blob.type && !blob.type.startsWith('image/'))) return null;

    let source = null;
    if (typeof createImageBitmap === 'function') {
      try {
        bitmap = await createImageBitmap(blob);
        if ((Number(bitmap?.width) || 0) > 0 && (Number(bitmap?.height) || 0) > 0) source = bitmap;
        else {
          bitmap?.close?.();
          bitmap = null;
        }
      } catch {
        bitmap?.close?.();
        bitmap = null;
      }
    }

    // Safari/iOS WebViews may not expose createImageBitmap. Decode the same
    // fetched blob through a temporary object URL without changing GLTFLoader.
    if (!source && typeof Image !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
      objectUrl = URL.createObjectURL(blob);
      const image = new Image();
      image.decoding = 'async';
      if (typeof image.decode === 'function') {
        image.src = objectUrl;
        let decodeTimer = null;
        try {
          await Promise.race([
            image.decode(),
            new Promise((_, reject) => {
              decodeTimer = setTimeout(() => reject(new Error('texture image decode timed out')), timeoutMs);
            })
          ]);
        } finally {
          if (decodeTimer !== null) clearTimeout(decodeTimer);
        }
      } else {
        await new Promise((resolve, reject) => {
          const decodeTimer = setTimeout(() => reject(new Error('texture image decode timed out')), timeoutMs);
          image.onload = () => { clearTimeout(decodeTimer); resolve(); };
          image.onerror = () => { clearTimeout(decodeTimer); reject(new Error('texture image decode failed')); };
          image.src = objectUrl;
        });
      }
      source = image;
    }

    const width = Number(source?.width || source?.naturalWidth) || 0;
    const height = Number(source?.height || source?.naturalHeight) || 0;
    if (!source || !width || !height || !Number.isFinite(width) || !Number.isFinite(height)) return null;

    const scale = Math.min(1, maxSize / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) return null;
    context.drawImage(source, 0, 0, canvas.width, canvas.height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    texture.userData = { ...(texture.userData || {}), safeDecodedTexture: true, sourceUrl: String(url) };
    return texture;
  } catch {
    return null;
  } finally {
    if (requestTimer !== null) clearTimeout(requestTimer);
    bitmap?.close?.();
    if (objectUrl && typeof URL !== 'undefined') URL.revokeObjectURL(objectUrl);
  }
}
