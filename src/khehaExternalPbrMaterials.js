import * as THREE from 'three';

/**
 * Photogrammetry-based CC0 surface maps from ambientCG.
 * Canvas maps remain the immediate startup fallback; external PBR replaces them after load.
 */
export async function createKhehaExternalPbrMaterials({ asphalt, concrete, grass, renderer } = {}) {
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
    const [roadColor, roadNormal, roadRoughness, concreteColor, concreteNormal, concreteRoughness, grassColor, grassNormal, grassRoughness] = await Promise.all([
      load('asphalt032-color.jpg', true, [84, 2.4]),
      load('asphalt032-normalgl.jpg', false, [84, 2.4]),
      load('asphalt032-roughness.jpg', false, [84, 2.4]),
      load('concrete048-color.jpg', true, [36, 36]),
      load('concrete048-normalgl.jpg', false, [36, 36]),
      load('concrete048-roughness.jpg', false, [36, 36]),
      load('grass001-color.jpg', true, [102, 126]),
      load('grass001-normalgl.jpg', false, [102, 126]),
      load('grass001-roughness.jpg', false, [102, 126])
    ]);
    // Dispose the old procedural maps once the real maps are ready.
    const oldMaps = new Set([asphalt.map, asphalt.bumpMap, asphalt.roughnessMap, concrete.map, concrete.bumpMap, concrete.roughnessMap, grass?.map, grass?.bumpMap, grass?.roughnessMap]);
    oldMaps.forEach((map) => map?.dispose?.());
    asphalt.map = roadColor;
    asphalt.normalMap = roadNormal;
    asphalt.normalScale.set(0.48, 0.48);
    asphalt.roughnessMap = roadRoughness;
    asphalt.bumpMap = null;
    asphalt.bumpScale = 0;
    asphalt.needsUpdate = true;
    concrete.map = concreteColor;
    concrete.normalMap = concreteNormal;
    concrete.normalScale.set(0.4, 0.4);
    concrete.roughnessMap = concreteRoughness;
    concrete.bumpMap = null;
    concrete.needsUpdate = true;
    if (grass) {
      grass.map = grassColor;
      grass.normalMap = grassNormal;
      grass.normalScale.set(0.4, 0.4);
      grass.roughnessMap = grassRoughness;
      grass.bumpMap = null;
      grass.bumpScale = 0;
      grass.color.setHex(0xffffff);
      grass.needsUpdate = true;
    }
    const stats = {
      loaded: true,
      source: 'ambientCG CC0 PBR surface materials',
      materials: ['Asphalt032 1K JPG', 'Concrete048 1K JPG', 'Grass001 1K JPG'],
      maps: 9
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
