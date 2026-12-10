#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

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

// Audit the actual humanoid anatomy rather than treating joint count alone as
// proof that hands, fingers and facial controls are usable.
const jointNames = [...new Set(skins.flatMap(skin =>
  (skin.joints || []).map(index => nodes[index]?.name || '').filter(Boolean)
))];
const sideMatches = (name, side) => side === 'l'
  ? /(?:_l$|[.]l$|left)/i.test(name)
  : /(?:_r$|[.]r$|right)/i.test(name);
const digitPatterns = {
  thumb: /thumb|pollex/i,
  index: /index/i,
  middle: /middle/i,
  ring: /ring/i,
  little: /little|pinky/i
};
const fingerCoverage = Object.fromEntries(['l', 'r'].map(side => [side,
  Object.fromEntries(Object.entries(digitPatterns).map(([digit, pattern]) => [
    digit, jointNames.some(name => pattern.test(name) && sideMatches(name, side))
  ]))
]));
const handCoverage = Object.fromEntries(['l', 'r'].map(side => [side,
  jointNames.some(name => /hand|wrist/i.test(name) && sideMatches(name, side))
]));
const faceMorphNames = meshes.flatMap(mesh => {
  const names = mesh.extras?.targetNames || [];
  const targetCount = Math.max(0, ...(mesh.primitives || []).map(primitive => (primitive.targets || []).length));
  return names.slice(0, targetCount || names.length);
});
const faceExpressionPatterns = {
  blink: /blink|eye.?close|close.?eye/i,
  smile: /smile|mouth.?smile|happy/i,
  jaw: /jaw|mouth.?open|viseme|phoneme/i,
  brow: /brow|frown|angry/i
};
const faceExpressionCoverage = Object.fromEntries(Object.entries(faceExpressionPatterns).map(([key, pattern]) => [
  key, faceMorphNames.some(name => pattern.test(name))
]));
const anatomyReadiness = {
  head: jointNames.some(name => /head/i.test(name)),
  neck: jointNames.some(name => /neck/i.test(name)),
  pelvis: jointNames.some(name => /hips|pelvis/i.test(name)),
  leftHand: handCoverage.l,
  rightHand: handCoverage.r,
  handRigReady: handCoverage.l && handCoverage.r,
  fingerCoverage,
  fingerRigReady: ['l', 'r'].every(side => Object.values(fingerCoverage[side]).filter(Boolean).length >= 4)
};
const faceReadiness = {
  faceMeshCandidates: meshes.filter(mesh => /face|head/i.test(mesh.name || '')).map(mesh => mesh.name),
  morphTargetCount: faceMorphNames.length,
  morphTargetNames: faceMorphNames,
  expressionCoverage: faceExpressionCoverage,
  facialExpressionReady: Object.values(faceExpressionCoverage).filter(Boolean).length >= 2,
  customSculptVerified: false
};
const textureMapReadiness = {
  baseColor: materials.filter(material => !!material.pbrMetallicRoughness?.baseColorTexture).length,
  normal: materials.filter(material => !!material.normalTexture).length,
  sourceMetallicRoughness: materials.filter(material => !!material.pbrMetallicRoughness?.metallicRoughnessTexture).length,
  runtimeRoughnessGenerationRequired: materials.some(material => !material.pbrMetallicRoughness?.metallicRoughnessTexture)
};
if (!anatomyReadiness.handRigReady) warnings.push('One or both hand/wrist bones are missing; weapon grip cannot be considered ready.');
if (!anatomyReadiness.fingerRigReady) warnings.push('Full finger articulation is not verified on both hands.');
if (!faceReadiness.faceMeshCandidates.length) warnings.push('A named face/head mesh was not found in the source GLB.');
if (!faceReadiness.facialExpressionReady) warnings.push('Facial expression morph targets are missing or incomplete; a bespoke animated face is not ready.');
if (!faceReadiness.customSculptVerified) warnings.push('A bespoke Arty Bentley face sculpt has not been independently verified.');
if (textureMapReadiness.runtimeRoughnessGenerationRequired) warnings.push('Source metallic-roughness maps are incomplete; runtime roughness detail is required.');
const nativeActionCoverage = Object.fromEntries([
  ['idle', /idle|stand|breath|relax/i], ['walk', /walk|locomotion/i],
  ['run', /run|sprint|jog/i], ['carry-walk', /walk.?carry|carry/i],
  ['sit-stand', /sit|stand.?up/i], ['jump', /jump|leap/i], ['land', /land|landing/i],
  ['hit', /hit|hurt|damage|flinch|stagger|react/i], ['melee', /punch|melee|kick|combat/i],
  // Firearm actions are reported independently. Never infer them from sword,
  // punch, or generic combat clips.
  ['draw', /draw|unholster|weapon.?equip/i], ['aim', /aim|target/i],
  ['fire', /fire|shoot/i], ['reload', /reload/i], ['holster', /holster|weapon.?stow/i],
  ['crouch', /crouch|squat/i], ['ride', /ride|motorcycle|drive/i],
  ['eat', /eat|eating/i], ['drink', /drink|drinking/i], ['sleep', /sleep|lie.?down/i],
  ['smoke', /smoke|cigarette/i]
].map(([key, pattern]) => [key, names.some(name => pattern.test(name))]));

const firearmActionCoverage = Object.fromEntries(['draw', 'aim', 'fire', 'reload', 'holster'].map(action => [action, nativeActionCoverage[action] === true]));
const firearmAnimationsReady = Object.values(firearmActionCoverage).every(Boolean);
const basicMovementReady = ['idle', 'walk', 'run'].every(action => nativeActionCoverage[action] === true);
const playableMovementProfile = {
  basicMovementReady,
  firearmActionCoverage,
  firearmAnimationsReady,
  combatReady: basicMovementReady && firearmAnimationsReady && nativeActionCoverage.hit && nativeActionCoverage.melee
};

const retargetActionFiles = {
  idle: 'Idle_relaxed', walk: 'Walk_forwards', run: 'Run_sprint', jog: 'Run_jog_forwards',
  jump: 'Jump_in_the_air', land: 'Jump_landing', hit: 'Hit_knockback',
  hitChest: 'Hit_to_the_chest', hitHead: 'Hit_to_the_head',
  melee: 'Punch_jab_left_2', punchLeft: 'Punch_jab_left_2', punchRight: 'Punch_cross_right_2',
  punchHookRight: 'Punch_hook_right_2', crouch: 'Idle_crouching', sit: 'Idle_sitting',
  carry: 'Walk_carrying', walkCrouched: 'Walk_crouched_forwards',
  dodge: 'Dodge_roll', getup: 'Move_get_up_from_the_ground',
  climb: 'Move_climb_up_1_m', pickup: 'Action_pick_up_from_a_table',
  sitDown: 'Action_sit_down', standUp: 'Action_stand_up_from_sitting',
  talk: 'Idle_talking', dance: 'Action_dance', interact: 'Action_interact',
  block: 'Block_with_the_sword', swordAttack: 'Sword_slash', death: 'Death_fall_backwards'
};
const manifestPath = path.resolve(path.dirname(file), '../../animations/manifest.json');
let animationManifest = null;
try {
  animationManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
} catch (error) {
  errors.push(`Unable to read retarget animation manifest at ${manifestPath}: ${error.message}`);
}
const manifestNames = new Set((animationManifest?.files || []).map(entry => entry.name));
const retargetLibraryCoverage = Object.fromEntries(
  Object.entries(retargetActionFiles).map(([action, clip]) => [action, manifestNames.has(clip)])
);
const retargetLibraryCoverageCount = Object.values(retargetLibraryCoverage).filter(Boolean).length;
if (retargetLibraryCoverageCount !== Object.keys(retargetActionFiles).length) {
  const missing = Object.entries(retargetLibraryCoverage).filter(([, present]) => !present).map(([action]) => action);
  errors.push(`Missing retarget animation assets for actions: ${missing.join(', ')}`);
}

// Validate the separate Quaternius UAL runtime library and the code path that
// loads its clips on demand. These clips are not embedded in the hero GLB, so
// native-clip coverage alone would incorrectly report firearm/drive actions absent.
const ualPath = path.resolve(path.dirname(file), '../../animations/ual/UAL1_Standard.glb');
const runtimeMainPath = path.resolve(path.dirname(file), '../../../../src/main.jsx');
const requiredUalClips = {
  pistolIdle: 'Pistol_Idle_Loop',
  aim: 'Pistol_Aim_Neutral',
  fire: 'Pistol_Shoot',
  reload: 'Pistol_Reload',
  ride: 'Driving_Loop'
};
let ualClipNames = new Set();
let runtimeUalRoutingReady = false;
try {
  const ualData = fs.readFileSync(ualPath);
  if (ualData.toString('utf8', 0, 4) !== 'glTF' || ualData.readUInt32LE(4) !== 2 || ualData.readUInt32LE(8) !== ualData.length) {
    throw new Error('Invalid UAL GLB header or declared length');
  }
  const ualJsonLength = ualData.readUInt32LE(12);
  if (ualData.readUInt32LE(16) !== 0x4e4f534a) throw new Error('Missing UAL JSON chunk');
  const ualGltf = JSON.parse(ualData.toString('utf8', 20, 20 + ualJsonLength).trim());
  ualClipNames = new Set((ualGltf.animations || []).map(clip => clip.name).filter(Boolean));
  const runtimeSource = fs.readFileSync(runtimeMainPath, 'utf8');
  runtimeUalRoutingReady =
    runtimeSource.includes("heroUalClipNames={aim:'Pistol_Aim_Neutral',fire:'Pistol_Shoot',reload:'Pistol_Reload',pistolIdle:'Pistol_Idle_Loop',ride:'Driving_Loop'}") &&
    runtimeSource.includes('if(!result.ok&&(heroRetargetClipNames[action]||heroUalClipNames[action]))') &&
    runtimeSource.includes("heroUalSourcePromise=loadHeroGltf(modelAsset('assets/animations/ual/UAL1_Standard.glb'))");
} catch (error) {
  errors.push(`Unable to validate Quaternius UAL runtime routing: ${error.message}`);
}
const runtimeUalActionCoverage = Object.fromEntries(
  Object.entries(requiredUalClips).map(([action, clip]) => [action, ualClipNames.has(clip) && runtimeUalRoutingReady])
);
const runtimeUalActionCoverageCount = Object.values(runtimeUalActionCoverage).filter(Boolean).length;
if (runtimeUalActionCoverageCount !== Object.keys(requiredUalClips).length) {
  const missing = Object.entries(runtimeUalActionCoverage).filter(([, present]) => !present).map(([action]) => action);
  errors.push(`Missing runtime UAL action routing: ${missing.join(', ')}`);
}

// UAL2 supplies object throwing and distinct melee/tool moves. Validate both its
// required clip inventory and the real runtime loader before treating them as ready.
const ual2Path = path.resolve(path.dirname(file), '../../animations/ual/UAL2_Standard.glb');
const requiredUal2Clips = {
  batAttack: 'TreeChopping_Loop',
  knifeAttack: 'Sword_Regular_A',
  punchHookRight: 'Melee_Hook',
  throw: 'OverhandThrow',
  grenadeThrow: 'OverhandThrow'
};
let ual2ClipNames = new Set();
let runtimeUal2RoutingReady = false;
try {
  const ual2Data = fs.readFileSync(ual2Path);
  if (ual2Data.toString('utf8', 0, 4) !== 'glTF' || ual2Data.readUInt32LE(4) !== 2 || ual2Data.readUInt32LE(8) !== ual2Data.length) {
    throw new Error('Invalid UAL2 GLB header or declared length');
  }
  const ual2JsonLength = ual2Data.readUInt32LE(12);
  if (ual2Data.readUInt32LE(16) !== 0x4e4f534a) throw new Error('Missing UAL2 JSON chunk');
  const ual2Gltf = JSON.parse(ual2Data.toString('utf8', 20, 20 + ual2JsonLength).trim());
  ual2ClipNames = new Set((ual2Gltf.animations || []).map(clip => clip.name).filter(Boolean));
  const runtimeSource = fs.readFileSync(runtimeMainPath, 'utf8');
  runtimeUal2RoutingReady =
    runtimeSource.includes("heroUal2ClipNames={batAttack:'TreeChopping_Loop',knifeAttack:'Sword_Regular_A',punchHookRight:'Melee_Hook',throw:'OverhandThrow',grenadeThrow:'OverhandThrow'}") &&
    runtimeSource.includes("heroUal2SourcePromise=loadHeroGltf(modelAsset('assets/animations/ual/UAL2_Standard.glb'))") &&
    runtimeSource.includes('else if(!result.ok&&heroUal2ClipNames[action])');
} catch (error) {
  errors.push(`Unable to validate Quaternius UAL2 runtime routing: ${error.message}`);
}
const runtimeUal2ActionCoverage = Object.fromEntries(
  Object.entries(requiredUal2Clips).map(([action, clip]) => [action, ual2ClipNames.has(clip) && runtimeUal2RoutingReady])
);
const runtimeUal2ActionCoverageCount = Object.values(runtimeUal2ActionCoverage).filter(Boolean).length;
if (runtimeUal2ActionCoverageCount !== Object.keys(requiredUal2Clips).length) {
  const missing = Object.entries(runtimeUal2ActionCoverage).filter(([, present]) => !present).map(([action]) => action);
  errors.push(`Missing runtime UAL2 action routing: ${missing.join(', ')}`);
}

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
  anatomyReadiness,
  faceReadiness,
  textureMapReadiness,
  runtimeTextureTarget: '2K desktop / 1K mobile; existing UVs retained; missing roughness maps generated at runtime',
  rigReady: skins.some(s => (s.joints?.length || 0) >= 40) && weighted.length >= 5,
  uvReady: uvMapped.length >= 5,
  pbrReady: materials.some(m => !!m.pbrMetallicRoughness?.baseColorTexture) && materials.some(m => !!m.normalTexture),
  animationReady: names.some(n => /idle|stand|breath/i.test(n)) && names.some(n => /walk|locomotion/i.test(n)),
  nativeActionCoverage,
  nativeActionCoverageCount: Object.values(nativeActionCoverage).filter(Boolean).length,
  playableMovementProfile,
  retargetLibraryCoverage,
  retargetLibraryCoverageCount,
  runtimeUalActionCoverage,
  runtimeUalActionCoverageCount,
  runtimeUal2ActionCoverage,
  runtimeUal2ActionCoverageCount,
  structuralErrors: errors,
  warnings
};
console.log(JSON.stringify(report, null, 2));
if (!report.rigReady || !report.uvReady || !report.pbrReady || !report.animationReady || report.animationTracks === 0 || errors.length) {
  console.error('Hero GLB failed structural, humanoid rig, UV, PBR, or idle/walk acceptance checks.');
  process.exitCode = 1;
}
