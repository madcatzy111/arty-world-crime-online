#!/usr/bin/env node
import fs from 'node:fs';

const file=process.argv[2]||'public/assets/models/characters/ArtyBentley_V4_Rigged.glb';
const data=fs.readFileSync(file);
if(data.toString('utf8',0,4)!=='glTF')throw new Error('Invalid GLB magic header');
if(data.readUInt32LE(4)!==2||data.readUInt32LE(8)!==data.length)throw new Error('Invalid GLB version or declared length');
const jsonLength=data.readUInt32LE(12);
if(data.readUInt32LE(16)!==0x4e4f534a)throw new Error('Missing GLB JSON chunk');
const gltf=JSON.parse(data.toString('utf8',20,20+jsonLength).replace(/\\0+$/g,'').trim());
const meshes=gltf.meshes||[];
const primitives=meshes.flatMap(mesh=>(mesh.primitives||[]).map(p=>p.attributes||{}));
const skins=gltf.skins||[];
const weighted=primitives.filter(a=>a.JOINTS_0!==undefined&&a.WEIGHTS_0!==undefined);
const uvMapped=primitives.filter(a=>a.TEXCOORD_0!==undefined);
const materials=gltf.materials||[];
const animations=(gltf.animations||[]).map(a=>a.name||'unnamed');
const required=['idle','walk','run','jump','crouch','aim','ride'];
const missing=required.filter(name=>!animations.some(clip=>clip.toLowerCase().includes(name)));
const baseColorTextures=materials.filter(m=>!!m.pbrMetallicRoughness?.baseColorTexture).length;
const normalTextures=materials.filter(m=>!!m.normalTexture).length;
const roughnessTextures=materials.filter(m=>!!m.pbrMetallicRoughness?.metallicRoughnessTexture).length;
const report={
 file,bytes:data.length,meshes:meshes.length,meshNames:meshes.map(m=>m.name||'unnamed'),
 primitives:primitives.length,materials:materials.length,
 skins:skins.map(s=>({name:s.name||'unnamed',joints:s.joints?.length||0})),
 maxJointCount:Math.max(0,...skins.map(s=>s.joints?.length||0)),
 weightedPrimitives:weighted.length,uvMappedPrimitives:uvMapped.length,
 embeddedImages:gltf.images?.length||0,baseColorTextures,normalTextures,roughnessTextures,
 animations,missingCoreAnimations:missing,
 rigReady:skins.some(s=>(s.joints?.length||0)>=20)&&weighted.length>0,
 uvReady:uvMapped.length>0,
 uploadedMeshOnly:meshes.length===1&&meshes[0]?.name==='ArtyBentley_V4_OriginalMesh',
 baseColorReady:baseColorTextures>0,
 normalMapReady:normalTextures>0,
 roughnessMapReady:roughnessTextures>0,
 animationReady:missing.length===0
};
console.log(JSON.stringify(report,null,2));
if(!report.rigReady||!report.uvReady||!report.uploadedMeshOnly||!report.baseColorReady||!report.animationReady){
 console.error('Arty V4 must contain only the uploaded mesh, a weighted humanoid rig, UV/base-color texture and all seven native animation clips. Normal/roughness maps are reported separately and are not required by this source asset.');
 process.exitCode=1;
}
