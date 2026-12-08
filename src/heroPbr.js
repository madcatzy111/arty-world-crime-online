import * as THREE from 'three';

const textureCache = new Map();
const fallbackCache = new Map();

function fallbackCanvas(kind, size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  const pixels = context.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const wave = Math.sin(x * 0.173) * Math.cos(y * 0.137) * 2 + Math.sin((x + y) * 0.071);
      if (kind === 'normal') {
        pixels.data[i] = 128 + wave;
        pixels.data[i + 1] = 128 - wave;
        pixels.data[i + 2] = 255;
      } else {
        const v = kind === 'roughness' ? 184 + wave * 2 : 250 + wave * 0.4;
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = Math.max(0, Math.min(255, v));
      }
      pixels.data[i + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}

function configure(texture, kind, source, size, anisotropy) {
  texture.colorSpace = kind === 'base' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = source?.wrapS ?? THREE.RepeatWrapping;
  texture.wrapT = source?.wrapT ?? THREE.RepeatWrapping;
  if (source?.repeat) texture.repeat.copy(source.repeat);
  if (source?.offset) texture.offset.copy(source.offset);
  if (source?.center) texture.center.copy(source.center);
  if (source?.rotation !== undefined) texture.rotation = source.rotation;
  texture.flipY = source?.flipY ?? false;
  texture.anisotropy = anisotropy;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  texture.userData = { ...(texture.userData || {}), artyResolution: size, artyMapType: kind };
  return texture;
}

function fallbackTexture(kind, size, anisotropy) {
  const key = kind + ':' + size;
  if (!fallbackCache.has(key)) {
    fallbackCache.set(key, configure(new THREE.CanvasTexture(fallbackCanvas(kind, size)), kind, null, size, anisotropy));
  }
  return fallbackCache.get(key);
}

function upgradeTexture(source, kind, size, anisotropy) {
  if (!source?.image) return fallbackTexture(kind, size, anisotropy);
  const image = source.image;
  const width = image.width || image.videoWidth || 0;
  const height = image.height || image.videoHeight || 0;
  if (width >= size && height >= size) {
    source.colorSpace = kind === 'base' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    source.anisotropy = Math.max(source.anisotropy || 1, anisotropy);
    source.generateMipmaps = true;
    source.minFilter = THREE.LinearMipmapLinearFilter;
    source.magFilter = THREE.LinearFilter;
    source.needsUpdate = true;
    return source;
  }
  const key = source.uuid + ':' + kind + ':' + size;
  if (textureCache.has(key)) return textureCache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d', { alpha: false });
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.fillStyle = kind === 'normal' ? 'rgb(128,128,255)' : kind === 'roughness' ? 'rgb(184,184,184)' : '#ffffff';
  context.fillRect(0, 0, size, size);
  try { context.drawImage(image, 0, 0, size, size); } catch { /* neutral fill remains as a safe fallback */ }
  const texture = configure(new THREE.CanvasTexture(canvas), kind, source, size, anisotropy);
  textureCache.set(key, texture);
  return texture;
}

/**
 * Preserve the source humanoid skeleton and UV layout while bringing its PBR
 * maps to a consistent 2K desktop target. Mobile uses 1K to avoid GPU spikes.
 */
export function upgradeHeroPbrMaterials(root, { mobile = false, maxAnisotropy = 16 } = {}) {
  const size = mobile ? 1024 : 2048;
  const anisotropy = mobile ? Math.min(4, maxAnisotropy) : Math.min(16, maxAnisotropy);
  let upgradedMaterials = 0;
  let sourceBaseMaps = 0;
  let sourceNormalMaps = 0;
  let generatedRoughnessMaps = 0;
  root.traverse((node) => {
    if (!node.isMesh || !node.material) return;
    const originals = Array.isArray(node.material) ? node.material : [node.material];
    const label = (node.name + ' ' + originals.map((m) => m?.name || '').join(' ')).toLowerCase();
    const isMetal = /metal|chrome|gold|watch|chain|ring|buckle/.test(label);
    const isSkin = /skin|face|body|head|hand|arm|leg/.test(label);
    originals.forEach((source) => {
      const material = source ? source.clone() : new THREE.MeshStandardMaterial();
      if (source?.map) sourceBaseMaps++;
      if (source?.normalMap) sourceNormalMaps++;
      if (!source?.roughnessMap) generatedRoughnessMaps++;
      material.map = upgradeTexture(source?.map, 'base', size, anisotropy);
      material.normalMap = upgradeTexture(source?.normalMap, 'normal', size, anisotropy);
      material.roughnessMap = upgradeTexture(source?.roughnessMap, 'roughness', size, anisotropy);
      material.roughness = isMetal ? 0.3 : isSkin ? 0.72 : 0.82;
      material.metalness = isMetal ? 0.72 : Math.min(material.metalness || 0, 0.08);
      if (material.normalScale) material.normalScale.set(isSkin ? 0.28 : 0.48, isSkin ? 0.28 : 0.48);
      material.envMapIntensity = mobile ? 0.72 : 1;
      material.needsUpdate = true;
      upgradedMaterials++;
      return material;
    });
    node.material = originals.map((source) => {
      const material = source ? source.clone() : new THREE.MeshStandardMaterial();
      const maps = {
        map: upgradeTexture(source?.map, 'base', size, anisotropy),
        normalMap: upgradeTexture(source?.normalMap, 'normal', size, anisotropy),
        roughnessMap: upgradeTexture(source?.roughnessMap, 'roughness', size, anisotropy)
      };
      Object.assign(material, maps);
      material.roughness = isMetal ? 0.3 : isSkin ? 0.72 : 0.82;
      material.metalness = isMetal ? 0.72 : Math.min(material.metalness || 0, 0.08);
      if (material.normalScale) material.normalScale.set(isSkin ? 0.28 : 0.48, isSkin ? 0.28 : 0.48);
      material.envMapIntensity = mobile ? 0.72 : 1;
      material.needsUpdate = true;
      return material;
    });
    node.castShadow = !mobile;
    node.receiveShadow = true;
  });
  return { resolution: size, upgradedMaterials, sourceBaseMaps, sourceNormalMaps, generatedRoughnessMaps, mobile };
}
