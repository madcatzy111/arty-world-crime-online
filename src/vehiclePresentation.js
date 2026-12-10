import * as THREE from 'three';

let contactShadowTexture = null;

function getContactShadowTexture() {
  if (contactShadowTexture) return contactShadowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  gradient.addColorStop(0, 'rgba(0,0,0,0.72)');
  gradient.addColorStop(0.34, 'rgba(0,0,0,0.42)');
  gradient.addColorStop(0.72, 'rgba(0,0,0,0.12)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  contactShadowTexture = new THREE.CanvasTexture(canvas);
  contactShadowTexture.colorSpace = THREE.SRGBColorSpace;
  contactShadowTexture.generateMipmaps = true;
  contactShadowTexture.minFilter = THREE.LinearMipmapLinearFilter;
  contactShadowTexture.magFilter = THREE.LinearFilter;
  return contactShadowTexture;
}

/**
 * Lightweight ENB-inspired contact shading. It follows the vehicle root,
 * works even when expensive scene shadow maps are disabled, and costs one quad.
 */
export function addVehicleContactShadow(root, { length = 4, width = 2, opacity = 0.48 } = {}) {
  if (!root) return null;
  const previous = root.getObjectByName('ArtyVehicleContactShadow');
  if (previous) {
    root.remove(previous);
    previous.geometry?.dispose();
    previous.material?.dispose();
  }
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.max(0.45, width * 1.3) / (Math.abs(root.scale.x) || 1), Math.max(0.7, length * 1.22) / (Math.abs(root.scale.z) || 1)),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      color: 0x111820,
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    })
  );
  shadow.name = 'ArtyVehicleContactShadow';
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  shadow.renderOrder = 1;
  shadow.frustumCulled = false;
  root.add(shadow);
  return shadow;
}

/** Give imported and procedural vehicles a consistent clear-coated automotive finish. */
export function enhanceVehicleMaterials(root, { mobile = false } = {}) {
  let meshCount = 0;
  let materialCount = 0;
  const anisotropy = mobile ? 2 : 8;
  root?.traverse((node) => {
    if (!node.isMesh) return;
    meshCount += 1;
    node.castShadow = !mobile;
    node.receiveShadow = true;
    if (node.geometry && !node.geometry.attributes.normal) node.geometry.computeVertexNormals();
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      if (!material) return;
      materialCount += 1;
      if ('envMapIntensity' in material) material.envMapIntensity = mobile ? 0.82 : 1.28;
      if ('roughness' in material) {
        const name = (node.name + ' ' + material.name).toLowerCase();
        if (/tire|rubber|seat|plastic|interior/.test(name)) material.roughness = Math.max(material.roughness, 0.68);
        else if (/glass|window|windscreen/.test(name)) material.roughness = Math.min(material.roughness, 0.2);
        else material.roughness = Math.min(material.roughness, 0.42);
      }
      if ('clearcoat' in material) {
        material.clearcoat = Math.max(material.clearcoat || 0, 0.72);
        material.clearcoatRoughness = Math.min(material.clearcoatRoughness ?? 0.3, 0.24);
      }
      ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'].forEach((key) => {
        const texture = material[key];
        if (texture) {
          texture.anisotropy = Math.min(anisotropy, 16);
          texture.generateMipmaps = true;
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;
        }
      });
      material.needsUpdate = true;
    });
  });
  return { meshCount, materialCount, mobile };
}
