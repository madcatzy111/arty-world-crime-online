#!/usr/bin/env node
import fs from 'node:fs';

const file = process.argv[2] || 'public/assets/models/tevy/people/arty-hero-lod0.glb';
const data = fs.readFileSync(file);
if (data.toString('utf8', 0, 4) !== 'glTF') throw new Error('Invalid GLB magic header');
if (data.readUInt32LE(4) !== 2 || data.readUInt32LE(8) !== data.length) {
  throw new Error('Invalid GLB version or declared length');
}
const jsonLength = data.readUInt32LE(12);
if (data.readUInt32LE(16) !== 0x4e4f534a) throw new Error('Missing GLB JSON chunk');
const gltf = JSON.parse(data.toString('utf8', 20, 20 + jsonLength).replace(/\\0+$/g, '').trim());
const primitives = (gltf.meshes || []).flatMap(mesh => (mesh.primitives || []).map(p => p.attributes || {}));
const skins = gltf.skins || [];
const weighted = primitives.filter(a => a.JOINTS_0 !== undefined && a.WEIGHTS_0 !== undefined);
const uvMapped = primitives.filter(a => a.TEXCOORD_0 !== undefined);
const materials = gltf.materials || [];
const report = {
  file,
  bytes: data.length,
  meshes: gltf.meshes?.length || 0,
  primitives: primitives.length,
  materials: materials.length,
  skins: skins.map(s => ({ name: s.name || 'unnamed', joints: s.joints?.length || 0 })),
  maxJointCount: Math.max(0, ...skins.map(s => s.joints?.length || 0)),
  weightedPrimitives: weighted.length,
  uvMappedPrimitives: uvMapped.length,
  embeddedImages: gltf.images?.length || 0,
  baseColorTextures: materials.filter(m => !!m.pbrMetallicRoughness?.baseColorTexture).length,
  normalTextures: materials.filter(m => !!m.normalTexture).length,
  roughnessTextures: materials.filter(m => !!m.pbrMetallicRoughness?.metallicRoughnessTexture).length,
  animations: (gltf.animations || []).map(a => a.name || 'unnamed'),
  rigReady: skins.some(s => (s.joints?.length || 0) >= 20) && weighted.length > 0,
  uvReady: uvMapped.length > 0,
  pbrTextureReady: uvMapped.length > 0 &&
    materials.some(m => !!m.pbrMetallicRoughness?.baseColorTexture) &&
    materials.some(m => !!m.normalTexture) &&
    materials.some(m => !!m.pbrMetallicRoughness?.metallicRoughnessTexture),
  animationReady: (gltf.animations || []).some(a => /idle/i.test(a.name || '')) &&
    (gltf.animations || []).some(a => /walk/i.test(a.name || ''))
};
console.log(JSON.stringify(report, null, 2));
if (!report.rigReady || !report.uvReady || !report.pbrTextureReady || !report.animationReady) {
  console.error('Hero GLB must include a weighted humanoid rig, UVs, base-color/normal/roughness PBR maps, and idle/walk clips.');
  process.exitCode = 1;
}
