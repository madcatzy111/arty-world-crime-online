import * as THREE from 'three';

/**
 * Photogrammetry-based CC0 surface maps from ambientCG.
 * Canvas maps remain the immediate startup fallback; external PBR replaces them after load.
 */
export async function createKhehaExternalPbrMaterials({ asphalt, concrete, renderer } = {}) {
  if (!asphalt || !concrete || !renderer) return { stats: { loaded: false }, dispose() {} };
  const root = import.meta.env.BASE_URL + 'assets/textures/ambientcg/';
  const loader = new THREE.TextureLoader();
  const owned = [];
  const load = async (path, color = false, repeat = [12, 12]) => {
    const texture = await loader.loadAsync(root + path);
    texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    texture.needsUpdate = true;
    owned.push(texture);
    return texture;
  };
  try {
    const [roadColor, roadNormal, roadRoughness, concreteColor, concreteNormal, concreteRoughness] = await Promise.all([
      load('asphalt032-color.jpg', true, [70, 2]),
      load('asphalt032-normalgl.jpg', false, [70, 2]),
      load('asphalt032-roughness.jpg', false, [70, 2]),
      load('concrete048-color.jpg', true, [30, 30]),
      load('concrete048-normalgl.jpg', false, [30, 30]),
      load('concrete048-roughness.jpg', false, [30, 30])
    ]);
    // Dispose the old procedural maps once the real maps are ready.
    const oldMaps = new Set([asphalt.map, asphalt.bumpMap, asphalt.roughnessMap, concrete.map, concrete.bumpMap, concrete.roughnessMap]);
    oldMaps.forEach((map) => map?.dispose?.());
    asphalt.map = roadColor;
    asphalt.normalMap = roadNormal;
    asphalt.normalScale.set(0.42, 0.42);
    asphalt.roughnessMap = roadRoughness;
    asphalt.bumpMap = null;
    asphalt.bumpScale = 0;
    asphalt.needsUpdate = true;
    concrete.map = concreteColor;
    concrete.normalMap = concreteNormal;
    concrete.normalScale.set(0.34, 0.34);
    concrete.roughnessMap = concreteRoughness;
    concrete.bumpMap = null;
    concrete.needsUpdate = true;
    const stats = {
      loaded: true,
      source: 'ambientCG CC0 photogrammetry PBR',
      materials: ['Asphalt032 1K JPG', 'Concrete048 1K JPG'],
      maps: 6
    };
    window.__artyKhehaExternalPbrStats = stats;
    window.dispatchEvent(new CustomEvent('game-kheha-external-pbr-ready', { detail: stats }));
    return {
      stats,
      dispose() {
        owned.forEach((texture) => texture.dispose());
        if (window.__artyKhehaExternalPbrStats === stats) delete window.__artyKhehaExternalPbrStats;
      }
    };
  } catch (error) {
    console.warn('[ArtyWorld] External ambientCG PBR maps unavailable; keeping startup material maps.', error);
    owned.forEach((texture) => texture.dispose());
    return { stats: { loaded: false, error: String(error?.message || error) }, dispose() {} };
  }
}
