import * as THREE from 'three';

/**
 * Resilient wrapper around the stock Three.js GLTFLoader.
 * It deliberately does not override GLTFLoader's internal image/texture handlers:
 * custom Android image-loader overrides caused the previous startup regression.
 */
export function loadGltfWithRetry(loader, url, {
  retries = 1,
  timeoutMs = 35000,
  retryDelayMs = 650,
  onProgress,
  onDiagnostic
} = {}) {
  return new Promise((resolve, reject) => {
    let attempt = 0;
    let settled = false;

    const run = () => {
      if (settled) return;
      attempt += 1;
      let attemptFinished = false;
      const finishAttempt = () => {
        if (attemptFinished || settled) return false;
        attemptFinished = true;
        clearTimeout(timer);
        return true;
      };
      const fail = error => {
        if (!finishAttempt()) return;
        const normalized = error instanceof Error ? error : new Error(String(error || 'GLB load failed'));
        onDiagnostic?.({ type: 'attempt-failed', url, attempt, message: normalized.message });
        if (attempt <= retries) {
          setTimeout(run, retryDelayMs * attempt);
        } else {
          settled = true;
          reject(normalized);
        }
      };
      const timer = setTimeout(() => fail(new Error('GLB load timed out after ' + timeoutMs + 'ms')), timeoutMs);

      try {
        loader.load(
          url,
          gltf => {
            if (attemptFinished || settled) return;
            if (!gltf?.scene) {
              fail(new Error('GLB parsed without a scene root'));
              return;
            }
            if (!finishAttempt()) return;
            settled = true;
            try {
              sanitizeGltfTextures(gltf.scene);
              resolve(gltf);
            } catch (error) {
              reject(error);
            }
          },
          event => {
            try { onProgress?.(event); } catch {}
          },
          fail
        );
      } catch (error) {
        fail(error);
      }
    };

    run();
  });
}

/**
 * Drop only texture slots whose decoded image is genuinely absent.
 * Authored material color/roughness/metalness remains as a safe visual fallback.
 */
export function sanitizeGltfTextures(root) {
  if (!root?.traverse) return root;
  const textureSlots = [
    'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap',
    'emissiveMap', 'alphaMap', 'bumpMap', 'displacementMap',
    'lightMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap'
  ];
  root.traverse(node => {
    if (!node?.isMesh || !node.material) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      if (!material) continue;
      let changed = false;
      for (const slot of textureSlots) {
        const texture = material[slot];
        if (!texture) continue;
        let image = null;
        try { image = texture.image || texture.source?.data || null; } catch {}
        if (!image) {
          material[slot] = null;
          changed = true;
        }
      }
      if (changed) material.needsUpdate = true;
    }
  });
  return root;
}

/** A compact report for runtime diagnostics and automated smoke checks. */
export function inspectGltfScene(gltf) {
  const report = { hasScene: !!gltf?.scene, meshes: 0, skinnedMeshes: 0, bones: 0, clips: 0, invalidMaterials: 0 };
  if (!gltf?.scene?.traverse) return report;
  report.clips = Array.isArray(gltf.animations) ? gltf.animations.length : 0;
  gltf.scene.traverse(node => {
    if (node.isMesh) {
      report.meshes += 1;
      if (node.isSkinnedMesh) report.skinnedMeshes += 1;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of materials) {
        if (!material || !material.isMaterial) report.invalidMaterials += 1;
      }
    }
    if (node.isBone) report.bones += 1;
  });
  return report;
}
