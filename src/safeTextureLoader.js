import * as THREE from 'three';

/**
 * Safe optional texture pipeline for the world surface maps (reference-based rebuild).
 *
 * Network/decode failures return null and leave the procedural material in place.
 * This intentionally avoids THREE.TextureLoader/ImageLoader on optional maps:
 * a broken or partially decoded image must never interrupt world startup.
 */
export async function loadSafeCanvasTexture(url, { maxSize = 2048, timeoutMs = 12000 } = {}) {
  if (typeof fetch !== 'function' || typeof createImageBitmap !== 'function' || typeof document === 'undefined') return null;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timeout = null;
  try {
    if (controller && timeoutMs > 0) {
      timeout = setTimeout(() => controller.abort(), timeoutMs);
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

    let bitmap;
    try {
      bitmap = await createImageBitmap(blob);
      const width = Number(bitmap?.width) || 0;
      const height = Number(bitmap?.height) || 0;
      if (!width || !height || !Number.isFinite(width) || !Number.isFinite(height)) {
        bitmap?.close?.();
        return null;
      }

      const scale = Math.min(1, maxSize / Math.max(width, height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext('2d', { alpha: false });
      if (!context) {
        bitmap.close?.();
        return null;
      }
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close?.();
      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;
      texture.userData = { ...(texture.userData || {}), safeDecodedTexture: true, sourceUrl: String(url) };
      return texture;
    } catch (error) {
      bitmap?.close?.();
      return null;
    }
  } catch (error) {
    return null;
  } finally {
    if (timeout !== null) clearTimeout(timeout);
  }
}
