#!/usr/bin/env node
import fs from 'node:fs';

const file = process.argv[2] || 'public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb';
const data = fs.readFileSync(file);
if (data.toString('utf8', 0, 4) !== 'glTF') throw new Error('Invalid GLB magic header');
if (data.readUInt32LE(4) !== 2 || data.readUInt32LE(8) !== data.length) throw new Error('Invalid GLB version or declared length');
const jsonLength = data.readUInt32LE(12);
if (data.readUInt32LE(16) !== 0x4e4f534a) throw new Error('Missing GLB JSON chunk');
const gltf = JSON.parse(data.toString('utf8', 20, 20 + jsonLength).trim());
const primitives = (gltf.meshes || []).flatMap(mesh => (mesh.primitives || []).map(p => p.attributes || {}));
const skins = gltf.skins || [];
const weighted = primitives.filter(a => a.JOINTS_0 !== undefined && a.WEIGHTS_0 !== undefined);
const uvMapped = primitives.filter(a => a.TEXCOORD_0 !== undefined);
const materials = gltf.materials || [];
const clips = (gltf.animations || []).map(a => a.name || '');
const report = {
  file, bytes: data.length, meshes: gltf.meshes?.length || 0,
  primitives: primitives.length, materials: materials.length,
  maxJointCount: Math.max(0, ...skins.map(s => s.joints?.length || 0)),
  weightedPrimitives: weighted.length, uvMappedPrimitives: uvMapped.length,
  baseColorTextures: materials.filter(m => !!m.pbrMetallicRoughness?.baseColorTexture).length,
  normalTextures: materials.filter(m => !!m.normalTexture).length,
  roughnessTextures: materials.filter(m => !!m.pbrMetallicRoughness?.metallicRoughnessTexture).length,
  animations: clips,
  runtimeTextureTarget: '2K desktop / 1K mobile; existing UVs retained; missing roughness maps generated at runtime',
  rigReady: skins.some(s => (s.joints?.length || 0) >= 40) && weighted.length >= 5,
  uvReady: uvMapped.length >= 5,
  pbrReady: materials.some(m => !!m.pbrMetallicRoughness?.baseColorTexture) && materials.some(m => !!m.normalTexture),
  animationReady: clips.some(n => /idle|stand|breath/i.test(n)) && clips.some(n => /walk|locomotion/i.test(n)),
  actionCoverage: Object.fromEntries([['run',/run|sprint/i],['jump',/jump|leap/i],['land',/land|landing/i],['hit',/hit|hurt|damage|flinch|stagger|react/i],['melee',/punch|melee|kick|combat/i],['aim',/aim|target/i],['fire',/fire|shoot/i],['reload',/reload/i],['crouch',/crouch|squat/i],['ride',/ride|motorcycle|drive/i],['eat',/eat|eating/i],['drink',/drink|drinking/i],['sleep',/sleep|lie.?down/i],['smoke',/smoke|cigarette/i]].map(([key,pattern])=>[key,clips.some(name=>pattern.test(name))]))
};
report.actionCoverageCount=Object.values(report.actionCoverage).filter(Boolean).length;
console.log(JSON.stringify(report, null, 2));
if (!report.rigReady || !report.uvReady || !report.pbrReady || !report.animationReady) {
  console.error('Hero GLB failed the humanoid rig, UV, PBR base/normal map, or idle/walk acceptance gate.');
  process.exitCode = 1;
}
