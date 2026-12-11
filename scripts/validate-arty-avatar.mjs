#!/usr/bin/env node
import fs from 'node:fs';

const file=process.argv[2] || 'public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb';
const data=fs.readFileSync(file);
if(data.toString('utf8',0,4)!=='glTF') throw new Error('Invalid GLB magic header');
const version=data.readUInt32LE(4);
const declaredLength=data.readUInt32LE(8);
if(version!==2 || declaredLength!==data.length) throw new Error('Invalid GLB version or declared file length');
const jsonLength=data.readUInt32LE(12);
const jsonType=data.readUInt32LE(16);
if(jsonType!==0x4e4f534a) throw new Error('Missing GLB JSON chunk');
const gltf=JSON.parse(data.toString('utf8',20,20+jsonLength).replace(/\\0+$/g,'').trim());
const primitives=(gltf.meshes||[]).flatMap(mesh=>(mesh.primitives||[]).map(p=>({mesh:mesh.name||'unnamed',attributes:p.attributes||{},material:gltf.materials?.[p.material]?.name||''})));
const skins=(gltf.skins||[]).map(s=>({name:s.name||'unnamed',joints:s.joints?.length||0}));
const clips=(gltf.animations||[]).map(a=>({name:a.name||'unnamed',channels:a.channels?.length||0}));
const hasUv=primitives.some(p=>p.attributes.TEXCOORD_0!==undefined);
const hasSkinWeights=primitives.some(p=>p.attributes.JOINTS_0!==undefined&&p.attributes.WEIGHTS_0!==undefined);
const hasNormalMap=(gltf.materials||[]).some(m=>!!m.normalTexture);
const hasBaseColorMap=(gltf.materials||[]).some(m=>!!m.pbrMetallicRoughness?.baseColorTexture);
const required=['idle','walk','run','jump','crouch','aim','ride'];
const expectedNativeClips=['Arty_Idle','Arty_Walk','Arty_Run','Arty_Jump','Arty_Crouch','Arty_Aim','Arty_Ride'];
const nativeClipNames=clips.map(c=>c.name.toLowerCase());
const missingNativeClips=expectedNativeClips.filter(name=>!nativeClipNames.includes(name.toLowerCase()));
const nodeNames=gltf.nodes||[];
const limbCoverage=Object.fromEntries((gltf.animations||[]).map(clip=>{
  const targets=new Set((clip.channels||[]).map(channel=>nodeNames[channel.target.node]?.name||''));
  const count=pattern=>[...targets].filter(name=>pattern.test(name)).length;
  return [clip.name,{leftArm:count(/left.*(shoulder|upperarm|forearm|hand)/i),rightArm:count(/right.*(shoulder|upperarm|forearm|hand)/i),leftLeg:count(/left.*(upperleg|lowerleg|foot|toe)/i),rightLeg:count(/right.*(upperleg|lowerleg|foot|toe)/i)}];
}));
const missing=required.filter(name=>!clips.some(c=>c.name.toLowerCase().includes(name)));
const walkCoverage=limbCoverage.Arty_Walk||{};
const runCoverage=limbCoverage.Arty_Run||{};
const motionClips=['Arty_Walk','Arty_Run','Arty_Jump','Arty_Crouch','Arty_Ride'];
const fullBodyMotionCoverage=Object.fromEntries(motionClips.map(name=>{
 const coverage=limbCoverage[name]||{};
 return [name,['leftArm','rightArm','leftLeg','rightLeg'].every(role=>coverage[role]>0)];
}));
const aimCoverage=limbCoverage.Arty_Aim||{};
const idleCoverage=limbCoverage.Arty_Idle||{};
const nativeLocomotionReady=['leftArm','rightArm','leftLeg','rightLeg'].every(role=>walkCoverage[role]>0&&runCoverage[role]>0);
const nativeActionCoverageReady=Object.values(fullBodyMotionCoverage).every(Boolean)&&aimCoverage.leftArm>0&&aimCoverage.rightArm>0&&idleCoverage.leftArm>0&&idleCoverage.rightArm>0;
const report={
 file,bytes:data.length,glbVersion:version,meshes:gltf.meshes?.length||0,primitives:primitives.length,
 materials:gltf.materials?.length||0,skins,boneCount:Math.max(0,...skins.map(s=>s.joints)),
 weightedSkinnedPrimitives:primitives.filter(p=>p.attributes.JOINTS_0!==undefined&&p.attributes.WEIGHTS_0!==undefined).length,
 uvMappedPrimitives:primitives.filter(p=>p.attributes.TEXCOORD_0!==undefined).length,
 hasBaseColorMap,hasNormalMap,clips,missingCoreClips:missing,
 missingNativeClips,limbCoverage,nativeLocomotionReady,fullBodyMotionCoverage,nativeActionCoverageReady,
 runtimeRigReady:skins.some(s=>s.joints>=20)&&hasSkinWeights,
 hdTextureReady:hasUv&&hasBaseColorMap&&hasNormalMap,
 combatClips:clips.filter(c=>/punch|jab|hook|kick|bat|baseball|block|cover|guard/i.test(c.name))
};
console.log(JSON.stringify(report,null,2));
if(!report.runtimeRigReady || missingNativeClips.length || !nativeLocomotionReady || !nativeActionCoverageReady) process.exitCode=1;
