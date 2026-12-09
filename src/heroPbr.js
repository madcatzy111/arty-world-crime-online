import * as THREE from 'three';

const textureCache = new Map();
const fallbackCache = new Map();


const fabricDetailCache = new Map();
const skinDetailCache = new Map();

function skinDetailTexture(kind, size, anisotropy) {
  const key = kind + ':' + size;
  if (skinDetailCache.has(key)) return skinDetailCache.get(key);
  const canvas = document.createElement('canvas');
  const resolution = Math.min(size, 1024);
  canvas.width = canvas.height = resolution;
  const ctx = canvas.getContext('2d', { alpha: false });
  const image = ctx.createImageData(resolution, resolution);
  // Fine, low-contrast pore breakup adds skin response without painting color
  // over the authored albedo or creating a plastic/waxy appearance.
  for (let y = 0; y < resolution; y++) {
    for (let x = 0; x < resolution; x++) {
      const i = (y * resolution + x) * 4;
      const wave = Math.sin(x * .31 + Math.sin(y * .07) * 1.8) * Math.cos(y * .27) * 2.2
        + Math.sin((x + y) * .83) * 1.1;
      const pore = Math.sin(x * .091) * Math.cos(y * .103);
      const value = kind === 'bump'
        ? Math.max(0, Math.min(255, 128 + wave * 2.2 + pore * 2.4))
        : Math.max(0, Math.min(255, 190 + wave * 2.1 + pore * 2.8));
      image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = configure(new THREE.CanvasTexture(canvas), kind === 'bump' ? 'roughness' : 'roughness', null, resolution, anisotropy);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  skinDetailCache.set(key, texture);
  return texture;
}

function fabricDetailTexture(kind, size, anisotropy) {
  const key = kind + ':' + size;
  if (fabricDetailCache.has(key)) return fabricDetailCache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (kind === 'normal') {
    ctx.fillStyle = 'rgb(128,128,255)';
    ctx.fillRect(0, 0, size, size);
    // Fine woven microstructure, not a replacement for authored garment UV textures.
    const step = Math.max(6, Math.round(size / 256));
    for (let y = 0; y < size; y += step) {
      ctx.fillStyle = 'rgba(142,128,250,0.32)';
      ctx.fillRect(0, y, size, 1);
    }
    for (let x = 0; x < size; x += step) {
      ctx.fillStyle = 'rgba(114,128,250,0.28)';
      ctx.fillRect(x, 0, 1, size);
    }
    for (let y = step / 2; y < size; y += step) {
      for (let x = step / 2; x < size; x += step) {
        ctx.fillStyle = 'rgba(128,128,255,0.55)';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  } else {
    ctx.fillStyle = 'rgb(214,214,214)';
    ctx.fillRect(0, 0, size, size);
    const step = Math.max(6, Math.round(size / 256));
    for (let y = 0; y < size; y += step) {
      ctx.fillStyle = 'rgba(190,190,190,0.28)';
      ctx.fillRect(0, y, size, 1);
    }
    for (let x = 0; x < size; x += step) {
      ctx.fillStyle = 'rgba(232,232,232,0.24)';
      ctx.fillRect(x, 0, 1, size);
    }
  }
  const texture = configure(new THREE.CanvasTexture(canvas), kind, null, size, anisotropy);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  fabricDetailCache.set(key, texture);
  return texture;
}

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
  if (Math.max(width, height) === size) {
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
  const scale = size / Math.max(width || size, height || size);
  const targetWidth = Math.max(1, Math.round((width || size) * scale));
  const targetHeight = Math.max(1, Math.round((height || size) * scale));
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const context = canvas.getContext('2d', { alpha: false });
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.fillStyle = kind === 'normal' ? 'rgb(128,128,255)' : kind === 'roughness' ? 'rgb(184,184,184)' : '#ffffff';
  context.fillRect(0, 0, targetWidth, targetHeight);
  try { context.drawImage(image, 0, 0, targetWidth, targetHeight); } catch { /* neutral fill remains as a safe fallback */ }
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
  const surfaceMaterialCounts = { skin: 0, hair: 0, eyes: 0, fabric: 0, leather: 0, metal: 0, other: 0 };
  let skinnedMeshes = 0, skeletonBones = 0, morphTargetMeshes = 0, morphTargetCount = 0;
  const meshGeometryDiagnostics = [];
  const rigGeometryIssues = [];
  const modelBounds = new THREE.Box3().setFromObject(root);
  const modelSize = modelBounds.getSize(new THREE.Vector3());
  const seenSkeletons = new Set();
  root.traverse((node) => {
    if (node.isSkinnedMesh && node.skeleton) {
      skinnedMeshes++;
      if (!seenSkeletons.has(node.skeleton)) { seenSkeletons.add(node.skeleton); skeletonBones = Math.max(skeletonBones, node.skeleton.bones?.length || 0); }
    }
    if (node.isMesh) {
      if (node.morphTargetDictionary) { morphTargetMeshes++; morphTargetCount += Object.keys(node.morphTargetDictionary).length; }
      const geometry = node.geometry;
      const position = geometry?.attributes?.position;
      const normal = geometry?.attributes?.normal;
      const skinIndex = geometry?.attributes?.skinIndex;
      const skinWeight = geometry?.attributes?.skinWeight;
      const item = {
        name: node.name || 'unnamed',
        skinned: !!node.isSkinnedMesh,
        vertices: position?.count || 0,
        hasNormals: !!normal && normal.count === position?.count,
        hasSkinIndex: !!skinIndex && skinIndex.count === position?.count,
        hasSkinWeight: !!skinWeight && skinWeight.count === position?.count,
        morphTargets: Object.keys(node.morphTargetDictionary || {}).length
      };
      meshGeometryDiagnostics.push(item);
      if (node.isSkinnedMesh) {
        if (!position?.count) rigGeometryIssues.push({ mesh: item.name, issue: 'missing-position-attribute' });
        if (!normal || normal.count !== position?.count) rigGeometryIssues.push({ mesh: item.name, issue: 'missing-or-mismatched-normals' });
        if (!skinIndex || skinIndex.count !== position?.count) rigGeometryIssues.push({ mesh: item.name, issue: 'missing-or-mismatched-skin-indices' });
        if (!skinWeight || skinWeight.count !== position?.count) rigGeometryIssues.push({ mesh: item.name, issue: 'missing-or-mismatched-skin-weights' });
        if (position?.array) {
          for (let i = 0; i < position.array.length; i++) {
            if (!Number.isFinite(position.array[i])) { rigGeometryIssues.push({ mesh: item.name, issue: 'non-finite-position-values' }); break; }
          }
        }
        if (normal?.array) {
          for (let i = 0; i < normal.array.length; i++) {
            if (!Number.isFinite(normal.array[i])) { rigGeometryIssues.push({ mesh: item.name, issue: 'non-finite-normal-values' }); break; }
          }
        }
        if (skinIndex && skinWeight && skinIndex.count === skinWeight.count && skinIndex.itemSize >= 4 && skinWeight.itemSize >= 4) {
          const boneCount = node.skeleton?.bones?.length || 0;
          let invalidInfluenceCount = 0, unnormalizedVertexCount = 0, zeroWeightVertexCount = 0;
          let nonIntegerBoneIndexCount = 0;
          let maxWeightSumError = 0, maxBoneIndex = 0;
          for (let vertex = 0; vertex < skinWeight.count; vertex++) {
            const indices = [skinIndex.getX(vertex), skinIndex.getY(vertex), skinIndex.getZ(vertex), skinIndex.getW(vertex)];
            const weights = [skinWeight.getX(vertex), skinWeight.getY(vertex), skinWeight.getZ(vertex), skinWeight.getW(vertex)];
            let weightSum = 0;
            let validIndices = true, validWeights = true;
            for (let influence = 0; influence < 4; influence++) {
              const index = indices[influence], weight = weights[influence];
              if (!Number.isFinite(index) || index < 0 || index >= boneCount) { invalidInfluenceCount++; validIndices = false; }
              else {
                if (!Number.isInteger(index)) { nonIntegerBoneIndexCount++; invalidInfluenceCount++; validIndices = false; }
                maxBoneIndex = Math.max(maxBoneIndex, index);
              }
              if (!Number.isFinite(weight) || weight < -1e-5) { invalidInfluenceCount++; validWeights = false; }
              else weightSum += weight;
            }
            if (weightSum <= 1e-6) zeroWeightVertexCount++;
            // glTF skin weights are expected to sum to one. Normalize only
            // vertices with valid bone indices and finite non-negative weights;
            // never guess at broken bone references or zero-weight vertices.
            if (validIndices && validWeights && weightSum > 1e-6 && Math.abs(weightSum - 1) > 1e-4) {
              skinWeight.setXYZW(vertex, weights[0] / weightSum, weights[1] / weightSum, weights[2] / weightSum, weights[3] / weightSum);
              weightSum = 1;
              item.skinWeightsNormalized = (item.skinWeightsNormalized || 0) + 1;
            }
            const sumError = Math.abs(weightSum - 1);
            maxWeightSumError = Math.max(maxWeightSumError, sumError);
            if (sumError > 0.025) unnormalizedVertexCount++;

          }
          if (item.skinWeightsNormalized) skinWeight.needsUpdate = true;
          item.skinIntegrity = {
            boneCount, maxBoneIndex, invalidInfluenceCount, nonIntegerBoneIndexCount, unnormalizedVertexCount,
            zeroWeightVertexCount, maxWeightSumError: +maxWeightSumError.toFixed(5)
          };
          if (nonIntegerBoneIndexCount) rigGeometryIssues.push({ mesh: item.name, issue: 'non-integer-skin-bone-indices', count: nonIntegerBoneIndexCount });
          if (invalidInfluenceCount) rigGeometryIssues.push({ mesh: item.name, issue: 'invalid-skin-influence-indices-or-weights', count: invalidInfluenceCount });
          if (unnormalizedVertexCount) rigGeometryIssues.push({ mesh: item.name, issue: 'unnormalized-skin-weight-sums', count: unnormalizedVertexCount });
          if (zeroWeightVertexCount) rigGeometryIssues.push({ mesh: item.name, issue: 'vertices-with-zero-skin-weight', count: zeroWeightVertexCount });
        }
      }
    }
  });
  root.traverse((node) => {
    if (!node.isMesh || !node.material) return;
    const originals = Array.isArray(node.material) ? node.material : [node.material];
    const nodeLabel = String(node.name || '').toLowerCase();
    const materialLabel = originals.map((m) => m?.name || '').join(' ').toLowerCase();
    const label = nodeLabel + ' ' + materialLabel;
    const isMetal = /metal|chrome|gold|watch|chain|ring|buckle/.test(label);
    const isHair = /hair|brow|eyebrow|lash|beard|mustache/.test(label);
    const isEye = /eye|iris|pupil|cornea/.test(label);
    const isSkin = !isHair && !isEye && (/skin|face|body|hand|arm|leg|neck/.test(materialLabel) || /skin|face|head|hand|arm|leg|neck/.test(nodeLabel));
    const isFabric = /jacket|coat|shirt|tee|pant|trouser|jean|hoodie|sleeve|cloth|fabric/.test(label);
    const isLeather = /leather|boot|shoe|belt|glove/.test(label);
    const role = isMetal ? 'metal' : isEye ? 'eyes' : isHair ? 'hair' : isSkin ? 'skin' : isFabric ? 'fabric' : isLeather ? 'leather' : 'other';
    surfaceMaterialCounts[role] += originals.length;
    node.material = originals.map((source) => {
      if (source?.map) sourceBaseMaps++;
      if (source?.normalMap) sourceNormalMaps++;
      if (!source?.roughnessMap) generatedRoughnessMaps++;
      upgradedMaterials++;
      // Every upgraded hero surface receives normal/roughness maps below.
      // Keep all of them on a material whose shader actually declares those uniforms.
      // MeshBasicMaterial does not support normal maps; mixing it with PBR slots
      // makes WebGLMaterials.refreshMaterialUniforms access missing uniforms.
      const material = new THREE.MeshStandardMaterial().copy(source || new THREE.MeshStandardMaterial());
      // Correct accidentally green-tinted skin albedo multipliers while preserving
      // the authored texture detail, UVs, skeleton and physically based response.
      if (isSkin && material.color && material.color.g > material.color.r * 1.18 && material.color.g > material.color.b * 1.12) {
        material.color.setHex(0xffc6a8);
      }
      const maps = {
        map: upgradeTexture(source?.map, 'base', size, anisotropy),
        normalMap: source?.normalMap ? upgradeTexture(source.normalMap, 'normal', size, anisotropy) : isFabric ? fabricDetailTexture('normal', size, anisotropy) : upgradeTexture(null, 'normal', size, anisotropy),
        roughnessMap: source?.roughnessMap ? upgradeTexture(source.roughnessMap, 'roughness', size, anisotropy) : isFabric ? fabricDetailTexture('roughness', size, anisotropy) : isSkin ? skinDetailTexture('roughness', size, anisotropy) : upgradeTexture(null, 'roughness', size, anisotropy)
      };
      Object.assign(material, maps);
      material.roughness = isMetal ? 0.3 : isSkin ? 0.76 : isEye ? 0.2 : isHair ? 0.56 : isLeather ? 0.64 : isFabric ? 0.88 : 0.82;
      material.metalness = isMetal ? 0.72 : Math.min(material.metalness || 0, 0.08);
      if (isSkin) {
        // Opaque body surfaces must not become see-through when source GLB
        // materials contain unintended blend/alpha flags.
        material.transparent = false;
        material.opacity = 1;
        material.alphaTest = 0;
        material.depthWrite = true;
        material.side = THREE.FrontSide;
        material.bumpMap = skinDetailTexture('bump', size, anisotropy);
        material.bumpScale = 0.012;
        material.clearcoat = 0.035;
        material.clearcoatRoughness = 0.62;
        material.sheen = 0.12;
        material.sheenRoughness = 0.82;
        material.sheenColor.set(0xb88775);
      }
      if (isHair) {
        material.clearcoat = 0.16;
        material.clearcoatRoughness = 0.48;
        material.sheen = 0.24;
        material.sheenRoughness = 0.56;
        material.sheenColor.set(0x6ca99e);
      }
      if (isEye) {
        material.clearcoat = 0.72;
        material.clearcoatRoughness = 0.12;
        material.envMapIntensity = mobile ? 0.9 : 1.2;
      }
      if (isLeather) {
        material.clearcoat = 0.22;
        material.clearcoatRoughness = 0.48;
      }
      if (material.normalScale) material.normalScale.set(isSkin ? 0.16 : isFabric ? 0.34 : 0.48, isSkin ? 0.16 : isFabric ? 0.34 : 0.48);
      if (isFabric && 'clearcoat' in material) material.clearcoat = 0.04;
      if (isFabric) material.userData = { ...(material.userData || {}), artyProceduralFabric: true, artyFabricResolution: size };
      if (isSkin) material.userData = { ...(material.userData || {}), artySkinMicrodetail: true, artySkinDetailResolution: Math.min(size, 1024) };
      if (isHair) material.userData = { ...(material.userData || {}), artyHairPhysicalSurface: true };
      if (isEye) material.userData = { ...(material.userData || {}), artyEyeClearcoat: true };
      material.envMapIntensity = mobile ? 0.72 : 1;
      // Dither alpha-to-coverage edges and preserve smooth gradients under ACES tone mapping.
      material.dithering = true;
      material.needsUpdate = true;
      return material;
    });
    node.castShadow = !mobile;
    node.receiveShadow = true;
  });
  return {
    resolution: size, upgradedMaterials, sourceBaseMaps, sourceNormalMaps, generatedRoughnessMaps,
    surfaceMaterialCounts,
    rig: {
      skinnedMeshes, skeletonBones,
      meshGeometry: meshGeometryDiagnostics,
      geometryIssues: rigGeometryIssues,
      geometryReady: skinnedMeshes > 0 && rigGeometryIssues.length === 0,
      modelBounds: {
        min: { x: +modelBounds.min.x.toFixed(4), y: +modelBounds.min.y.toFixed(4), z: +modelBounds.min.z.toFixed(4) },
        max: { x: +modelBounds.max.x.toFixed(4), y: +modelBounds.max.y.toFixed(4), z: +modelBounds.max.z.toFixed(4) },
        size: { x: +modelSize.x.toFixed(4), y: +modelSize.y.toFixed(4), z: +modelSize.z.toFixed(4) }
      }
    },
    morphTargets: { meshes: morphTargetMeshes, count: morphTargetCount },
    proceduralFabricMaterials: fabricDetailCache.size ? 1 : 0, mobile
  };
}
