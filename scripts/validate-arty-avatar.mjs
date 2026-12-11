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
const missing=required.filter(name=>!clips.some(c=>c.name.toLowerCase().includes(name)));
const normalize=name=>String(name||'').toLowerCase().replace(/^mixamorig/,'').replace(/^(?:armature|skeleton)[\s:_-]+/,'').replace(/^rig[\s:_-]+/,'').replace(/[^a-z0-9]/g,'');
const jointNames=(gltf.skins||[]).flatMap(s=>(s.joints||[]).map(index=>normalize(gltf.nodes?.[index]?.name)));
const requiredRigRoles=['hips','spine','chest','neck','head','leftupperarm','rightupperarm','leftforearm','rightforearm','lefthand','righthand','leftupperleg','rightupperleg','leftlowerleg','rightlowerleg','leftfoot','rightfoot'];
const matchedRigRoles=requiredRigRoles.filter(role=>jointNames.includes(role));
const rigHierarchyReady=matchedRigRoles.length>=14&&['hips','leftupperarm','rightupperarm','leftupperleg','rightupperleg'].every(role=>jointNames.includes(role));
const report={
 file,bytes:data.length,glbVersion:version,meshes:gltf.meshes?.length||0,primitives:primitives.length,
 materials:gltf.materials?.length||0,skins,boneCount:Math.max(0,...skins.map(s=>s.joints)),
 weightedSkinnedPrimitives:primitives.filter(p=>p.attributes.JOINTS_0!==undefined&&p.attributes.WEIGHTS_0!==undefined).length,
 uvMappedPrimitives:primitives.filter(p=>p.attributes.TEXCOORD_0!==undefined).length,
 hasBaseColorMap,hasNormalMap,clips,missingCoreClips:missing,
 rigHierarchyReady,matchedRigRoles,
 runtimeRigReady:skins.some(s=>s.joints>=20)&&hasSkinWeights&&rigHierarchyReady,
 hdTextureReady:hasUv&&hasBaseColorMap&&hasNormalMap,
 textureStatus:hasUv&&hasBaseColorMap?'UV-mapped character textures available':'No UV texture maps on this GLB; authored PBR material factors are used until a UV-unwrapped export is supplied.',
 combatClips:clips.filter(c=>/punch|jab|hook|kick|bat|baseball|block|cover|guard/i.test(c.name))
};
console.log(JSON.stringify(report,null,2));
if(!report.runtimeRigReady) process.exitCode=1;
