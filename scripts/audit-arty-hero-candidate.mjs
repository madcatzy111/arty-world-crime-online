#!/usr/bin/env node
import fs from 'node:fs';

const file = process.argv[2] || 'public/assets/models/innerscene/sam-locomotion.glb';
const data = fs.readFileSync(file);
if (data.toString('utf8', 0, 4) !== 'glTF') throw new Error('Invalid GLB magic header');
if (data.readUInt32LE(4) !== 2 || data.readUInt32LE(8) !== data.length) throw new Error('Invalid GLB version or declared length');
const jsonLength = data.readUInt32LE(12);
if (data.readUInt32LE(16) !== 0x4e4f534a) throw new Error('Missing GLB JSON chunk');
const gltf = JSON.parse(data.toString('utf8', 20, 20 + jsonLength).replace(/\\0+$/g, '').trim());
const nodes = gltf.nodes || [];
const primitives = (gltf.meshes || []).flatMap(mesh => (mesh.primitives || []).map(p => p.attributes || {}));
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
  meshes: gltf.meshes?.length || 0,
  primitives: primitives.length,
  materials: materials.length,
  skins: skins.map(skin => ({ name: skin.name || 'unnamed', joints: skin.joints?.length || 0 })),
  weightedPrimitives: primitives.filter(attributes => attributes.JOINTS_0 !== undefined && attributes.WEIGHTS_0 !== undefined).length,
  uvPrimitives: primitives.filter(attributes => attributes.TEXCOORD_0 !== undefined).length,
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
  decision: 'Audit inventory only. This report does not prove anatomy, hierarchy compatibility, skin deformation, animation quality, or runtime readiness.'
};
console.log(JSON.stringify(report, null, 2));
if (!skins.some(skin => (skin.joints?.length || 0) >= 20) || !report.weightedPrimitives) {
  console.error('Candidate is not a weighted humanoid GLB.');
  process.exitCode = 1;
}
