#!/usr/bin/env node
import fs from 'node:fs';

const args = process.argv.slice(2);
const geometryOnly = args.includes('--geometry-only');
const outputIndex = args.indexOf('--output');
const outputFile = outputIndex >= 0 ? args[outputIndex + 1] : null;
const file = args.find((value, index) => !value.startsWith('--') && index !== outputIndex + 1) || 'public/assets/models/innerscene/sam-locomotion.glb';
const data = fs.readFileSync(file);
if (data.toString('utf8', 0, 4) !== 'glTF') throw new Error('Invalid GLB magic header');
if (data.readUInt32LE(4) !== 2 || data.readUInt32LE(8) !== data.length) throw new Error('Invalid GLB version or declared length');
const jsonLength = data.readUInt32LE(12);
if (data.readUInt32LE(16) !== 0x4e4f534a) throw new Error('Missing GLB JSON chunk');
const gltf = JSON.parse(data.toString('utf8', 20, 20 + jsonLength).replace(/\0+$/g, '').trim());
const nodes = gltf.nodes || [];
const meshList = gltf.meshes || [];
const primitives = meshList.flatMap(mesh => (mesh.primitives || []).map(p => ({ attributes: p.attributes || {}, mode: p.mode ?? 4, indices: p.indices })));
const accessors = gltf.accessors || [];
const triangleCount = primitives.reduce((sum, primitive) => {
  const accessor = Number.isInteger(primitive.indices) ? accessors[primitive.indices] : null;
  const vertexAccessor = Number.isInteger(primitive.attributes.POSITION) ? accessors[primitive.attributes.POSITION] : null;
  const count = accessor?.count || vertexAccessor?.count || 0;
  return sum + (primitive.mode === 4 ? Math.floor(count / 3) : 0);
}, 0);
const nodeMeshCount = nodes.filter(node => Number.isInteger(node.mesh)).length;
const imageCount = (gltf.images || []).length;
const textureCount = (gltf.textures || []).length;
const skins = gltf.skins || [];
const materials = gltf.materials || [];
const clips = (gltf.animations || []).map(animation => {
  const channels = animation.channels || [];
  const targeted = new Set(channels.map(channel => {
    const index = channel.target?.node;
    return Number.isInteger(index) ? (nodes[index]?.name || `node_${index}`) : 'unknown';
  }));
  return {
    name: animation.name || 'unnamed',
    durationSeconds: Math.max(0, ...(animation.samplers || []).map(sampler => {
      const accessor = gltf.accessors?.[sampler.input];
      return accessor?.max?.[0] ?? 0;
    })),
    channels: channels.length,
    targetedNodes: targeted.size,
    targetNames: [...targeted]
  };
});
const classify = pattern => clips.filter(clip => pattern.test(clip.name)).map(clip => clip.name);
const report = {
  file,
  bytes: data.length,
  meshes: meshList.length,
  nodes: nodes.length,
  nodesWithMeshes: nodeMeshCount,
  estimatedTriangles: triangleCount,
  images: imageCount,
  textures: textureCount,
  meshNames: meshList.map(mesh => mesh.name || 'unnamed'),
  primitives: primitives.length,
  materials: materials.length,
  skins: skins.map(skin => ({ name: skin.name || 'unnamed', joints: skin.joints?.length || 0 })),
  weightedPrimitives: primitives.filter(primitive => primitive.attributes.JOINTS_0 !== undefined && primitive.attributes.WEIGHTS_0 !== undefined).length,
  uvPrimitives: primitives.filter(primitive => primitive.attributes.TEXCOORD_0 !== undefined).length,
  baseColorTextures: materials.filter(material => !!material.pbrMetallicRoughness?.baseColorTexture).length,
  normalTextures: materials.filter(material => !!material.normalTexture).length,
  metallicRoughnessTextures: materials.filter(material => !!material.pbrMetallicRoughness?.metallicRoughnessTexture).length,
  clips,
  clipGroups: {
    idle: classify(/idle|stand/i),
    walk: classify(/walk/i),
    jogRun: classify(/jog|run|sprint/i),
    jumpFallRecovery: classify(/jump|fall|get.?up|land/i),
    crouchCover: classify(/crouch|cover/i),
    weaponCombat: classify(/aim|fire|shoot|reload|punch|kick|block|hit|guard/i),
    vehicle: classify(/ride|drive|mount|dismount|steer|vehicle|motorcycle|car/i)
  },
  candidateOnly: true,
  geometryOnly,
  decision: 'Audit inventory only. This report does not prove anatomy, hierarchy compatibility, skin deformation, animation quality, or runtime readiness.'
};
const serialized = JSON.stringify(report, null, 2) + '\\n';
console.log(serialized);
if (outputFile) {
  fs.mkdirSync(outputFile.split('/').slice(0, -1).join('/') || '.', { recursive: true });
  fs.writeFileSync(outputFile, serialized);
}
if (!geometryOnly && (!skins.some(skin => (skin.joints?.length || 0) >= 20) || !report.weightedPrimitives)) {
  console.error('Candidate is not a weighted humanoid GLB.');
  process.exitCode = 1;
}
