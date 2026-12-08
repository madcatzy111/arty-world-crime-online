#!/usr/bin/env node
import fs from 'node:fs';

const file = process.argv[2] || 'public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb';
const data = fs.readFileSync(file);
if (data.toString('utf8', 0, 4) !== 'glTF') throw new Error('Invalid GLB magic header');
if (data.readUInt32LE(4) !== 2 || data.readUInt32LE(8) !== data.length) throw new Error('Invalid GLB version or declared length');
const jsonLength = data.readUInt32LE(12);
if (data.readUInt32LE(16) !== 0x4e4f534a) throw new Error('Missing GLB JSON chunk');
const gltf = JSON.parse(data.toString('utf8', 20, 20 + jsonLength).trim());

const meshes = gltf.meshes || [];
const nodes = gltf.nodes || [];
const accessors = gltf.accessors || [];
const skins = gltf.skins || [];
const materials = gltf.materials || [];
const textures = gltf.textures || [];
const images = gltf.images || [];
const clips = gltf.animations || [];
const primitives = meshes.flatMap((mesh, meshIndex) =>
  (mesh.primitives || []).map((primitive, primitiveIndex) => ({
    mesh: mesh.name || `mesh-${meshIndex}`,
    primitiveIndex,
    attributes: primitive.attributes || {},
    material: primitive.material,
    indices: primitive.indices
  }))
);
const weighted = primitives.filter(p => p.attributes.JOINTS_0 !== undefined && p.attributes.WEIGHTS_0 !== undefined);
const uvMapped = primitives.filter(p => p.attributes.TEXCOORD_0 !== undefined);
const errors = [];
const warnings = [];
const accessorValid = (index, label) => {
  if (!Number.isInteger(index) || !accessors[index]) {
    errors.push(`${label} references missing accessor ${index}`);
    return false;
  }
  const a = accessors[index];
  if (!Number.isInteger(a.count) || a.count <= 0) errors.push(`${label} has empty accessor ${index}`);
  if (!Number.isInteger(a.componentType) || !a.type) errors.push(`${label} has incomplete accessor metadata ${index}`);
  return true;
};

for (const [i, primitive] of primitives.entries()) {
  const label = `${primitive.mesh} primitive ${primitive.primitiveIndex}`;
  const attrs = primitive.attributes;
  if (attrs.POSITION === undefined) errors.push(`${label} has no POSITION attribute`);
  for (const [semantic, accessor] of Object.entries(attrs)) accessorValid(accessor, `${label} ${semantic}`);
  if (primitive.indices !== undefined) accessorValid(primitive.indices, `${label} indices`);
  if (primitive.material !== undefined && !materials[primitive.material]) errors.push(`${label} references missing material ${primitive.material}`);
  if ((attrs.JOINTS_0 === undefined) !== (attrs.WEIGHTS_0 === undefined)) errors.push(`${label} has incomplete skin attributes`);
  if (attrs.JOINTS_0 !== undefined && attrs.WEIGHTS_0 !== undefined) {
    const joints = accessors[attrs.JOINTS_0];
    const weights = accessors[attrs.WEIGHTS_0];
    if (joints && weights && joints.count !== weights.count) errors.push(`${label} JOINTS_0/WEIGHTS_0 vertex counts differ`);
  }
}
for (const [i, node] of nodes.entries()) {
  if (node.mesh !== undefined && !meshes[node.mesh]) errors.push(`node ${i} references missing mesh ${node.mesh}`);
  if (node.skin !== undefined && !skins[node.skin]) errors.push(`node ${i} references missing skin ${node.skin}`);
  for (const child of node.children || []) if (!nodes[child]) errors.push(`node ${i} references missing child node ${child}`);
}
for (const [i, skin] of skins.entries()) {
  if (!Array.isArray(skin.joints) || skin.joints.length === 0) errors.push(`skin ${i} has no joints`);
  for (const joint of skin.joints || []) if (!nodes[joint]) errors.push(`skin ${i} references missing joint node ${joint}`);
  if (skin.inverseBindMatrices !== undefined) accessorValid(skin.inverseBindMatrices, `skin ${i} inverseBindMatrices`);
}
for (const [i, texture] of textures.entries()) {
  if (texture.source !== undefined && !images[texture.source]) errors.push(`texture ${i} references missing image ${texture.source}`);
  if (texture.sampler !== undefined && !(gltf.samplers || [])[texture.sampler]) errors.push(`texture ${i} references missing sampler ${texture.sampler}`);
}
for (const [i, animation] of clips.entries()) {
  if (!animation.channels?.length || !animation.samplers?.length) warnings.push(`animation ${animation.name || i} has no channels/samplers`);
  for (const channel of animation.channels || []) {
    if (!animation.samplers?.[channel.sampler]) errors.push(`animation ${animation.name || i} references missing sampler`);
    if (!nodes[channel.target?.node]) errors.push(`animation ${animation.name || i} targets missing node`);
    if (!['translation', 'rotation', 'scale', 'weights'].includes(channel.target?.path)) warnings.push(`animation ${animation.name || i} has unusual target path`);
  }
}

const names = clips.map(a => a.name || '');
const actionCoverage = Object.fromEntries([
  ['idle', /idle|stand|breath|relax/i], ['walk', /walk|locomotion/i],
  ['run', /run|sprint|jog/i], ['carry-walk', /walk.?carry|carry/i],
  ['sit-stand', /sit|stand.?up/i], ['jump', /jump|leap/i], ['land', /land|landing/i],
  ['hit', /hit|hurt|damage|flinch|stagger|react/i], ['melee', /punch|melee|kick|combat/i],
  ['aim', /aim|target/i], ['fire', /fire|shoot/i], ['reload', /reload/i],
  ['crouch', /crouch|squat/i], ['ride', /ride|motorcycle|drive/i],
  ['eat', /eat|eating/i], ['drink', /drink|drinking/i], ['sleep', /sleep|lie.?down/i],
  ['smoke', /smoke|cigarette/i]
].map(([key, pattern]) => [key, names.some(name => pattern.test(name))]));
const report = {
  file, bytes: data.length, meshCount: meshes.length, nodeCount: nodes.length,
  primitiveCount: primitives.length, materialCount: materials.length, textureCount: textures.length,
  maxJointCount: Math.max(0, ...skins.map(s => s.joints?.length || 0)),
  weightedPrimitives: weighted.length, uvMappedPrimitives: uvMapped.length,
  baseColorTextures: materials.filter(m => !!m.pbrMetallicRoughness?.baseColorTexture).length,
  normalTextures: materials.filter(m => !!m.normalTexture).length,
  roughnessTextures: materials.filter(m => !!m.pbrMetallicRoughness?.metallicRoughnessTexture).length,
  animations: names,
  animationTracks: clips.reduce((sum, clip) => sum + (clip.channels?.length || 0), 0),
  runtimeTextureTarget: '2K desktop / 1K mobile; existing UVs retained; missing roughness maps generated at runtime',
  rigReady: skins.some(s => (s.joints?.length || 0) >= 40) && weighted.length >= 5,
  uvReady: uvMapped.length >= 5,
  pbrReady: materials.some(m => !!m.pbrMetallicRoughness?.baseColorTexture) && materials.some(m => !!m.normalTexture),
  animationReady: names.some(n => /idle|stand|breath/i.test(n)) && names.some(n => /walk|locomotion/i.test(n)),
  actionCoverage,
  actionCoverageCount: Object.values(actionCoverage).filter(Boolean).length,
  structuralErrors: errors,
  warnings
};
console.log(JSON.stringify(report, null, 2));
if (!report.rigReady || !report.uvReady || !report.pbrReady || !report.animationReady || report.animationTracks === 0 || errors.length) {
  console.error('Hero GLB failed structural, humanoid rig, UV, PBR, or idle/walk acceptance checks.');
  process.exitCode = 1;
}
