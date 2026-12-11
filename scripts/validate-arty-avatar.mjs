#!/usr/bin/env node
import fs from 'node:fs';

const file=process.argv[2] || 'public/assets/models/characters/ArtyBentley_V4_Rigged.glb';
const data=fs.readFileSync(file);
if(data.toString('utf8',0,4)!=='glTF') throw new Error('Invalid GLB magic header');
const version=data.readUInt32LE(4);
const declaredLength=data.readUInt32LE(8);
if(version!==2 || declaredLength!==data.length) throw new Error('Invalid GLB version or declared file length');
let offset=12,gltf=null,bin=null;
while(offset<data.length){
 const chunkLength=data.readUInt32LE(offset),chunkType=data.readUInt32LE(offset+4);
 const chunk=data.subarray(offset+8,offset+8+chunkLength);
 if(chunkType===0x4e4f534a) gltf=JSON.parse(chunk.toString('utf8').replace(/\\0+$/g,'').trim());
 if(chunkType===0x004e4942) bin=chunk;
 offset+=8+chunkLength;
}
if(!gltf) throw new Error('Missing GLB JSON chunk');
const primitives=(gltf.meshes||[]).flatMap(mesh=>(mesh.primitives||[]).map(p=>({mesh:mesh.name||'unnamed',attributes:p.attributes||{},material:gltf.materials?.[p.material]?.name||''})));
const skins=(gltf.skins||[]).map(s=>({name:s.name||'unnamed',joints:s.joints?.length||0}));
const clips=(gltf.animations||[]).map(a=>({name:a.name||'unnamed',channels:a.channels?.length||0}));
const hasUv=primitives.some(p=>p.attributes.TEXCOORD_0!==undefined);
const hasSkinWeights=primitives.some(p=>p.attributes.JOINTS_0!==undefined&&p.attributes.WEIGHTS_0!==undefined);
const renderMeshNodeCount=(gltf.nodes||[]).filter(node=>node.mesh!==undefined).length;
const onlyUploadedHeroMesh=(gltf.meshes||[]).length===1&&renderMeshNodeCount===1&&gltf.meshes?.[0]?.name==='ArtyBentley_V4_OriginalMesh';
const hasNormalMap=(gltf.materials||[]).some(m=>!!m.normalTexture);
const hasBaseColorMap=(gltf.materials||[]).some(m=>!!m.pbrMetallicRoughness?.baseColorTexture);
const componentCount={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const componentSize={5121:1,5123:2,5125:4,5126:4};
function readFloatAccessor(index){
 const a=gltf.accessors?.[index],v=a&&gltf.bufferViews?.[a.bufferView];
 if(!a||!v||!bin||a.componentType!==5126) return [];
 const count=componentCount[a.type],stride=v.byteStride||count*4,base=(v.byteOffset||0)+(a.byteOffset||0),out=[];
 for(let n=0;n<a.count;n++){const row=[];for(let k=0;k<count;k++)row.push(bin.readFloatLE(base+n*stride+k*4));out.push(row);}
 return out;
}
const v4Mesh=(gltf.meshes||[]).find(m=>m.name==='ArtyBentley_V4_OriginalMesh');
const v4PosIndex=v4Mesh?.primitives?.[0]?.attributes?.POSITION;
const v4Positions=Number.isInteger(v4PosIndex)?readFloatAccessor(v4PosIndex):[];
const v4Bounds=v4Positions.length?{
 min:[0,1,2].map(k=>Math.min(...v4Positions.map(v=>v[k]))),
 max:[0,1,2].map(k=>Math.max(...v4Positions.map(v=>v[k])))
}:null;
const isV4=file.includes('ArtyBentley_V4_Rigged');
const activeScene=gltf.scenes?.[gltf.scene||0];
const activeMeshNodeNames=[];
if(activeScene){
 const visited=new Set();
 const visit=index=>{if(visited.has(index))return;visited.add(index);const node=gltf.nodes?.[index];if(!node)return;if(node.mesh!==undefined)activeMeshNodeNames.push(node.name||'unnamed');(node.children||[]).forEach(visit);};
 (activeScene.nodes||[]).forEach(visit);
}
const onlyUploadedHeroMeshVisible=!isV4||(activeMeshNodeNames.length===1&&activeMeshNodeNames[0]==='ArtyBentley_V4_SkinnedMesh');
const v4MeshAligned=!isV4||(!!v4Bounds&&v4Bounds.max[1]-v4Bounds.min[1]>1.4&&v4Bounds.min[1]>-0.15&&v4Bounds.max[1]<2.1);

// Independently verify the actual world-space skeleton landmarks against the
// uploaded mesh bounds. This catches a rig that merely has a valid skin but is
// shifted upward, too wide, or proportioned differently from the visible hero.
const parentOf=new Map();
(gltf.nodes||[]).forEach((node,index)=>(node.children||[]).forEach(child=>parentOf.set(child,index)));
const rotateVector=(q,v)=>{
 const [x,y,z,w]=q,tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);
 return [v[0]+w*tx+(y*tz-z*ty),v[1]+w*ty+(z*tx-x*tz),v[2]+w*tz+(x*ty-y*tx)];
};
const worldCache=new Map();
function worldPosition(index){
 if(worldCache.has(index))return worldCache.get(index);
 const node=gltf.nodes[index]||{},t=node.translation||[0,0,0],s=node.scale||[1,1,1],q=node.rotation||[0,0,0,1],parent=parentOf.get(index);
 if(parent===undefined){const result={p:[...t],s:[...s],q:[...q]};worldCache.set(index,result);return result;}
 const pw=worldPosition(parent),scaled=t.map((v,k)=>v*pw.s[k]),rotated=rotateVector(pw.q,scaled);
 const result={p:pw.p.map((v,k)=>v+rotated[k]),s:s.map((v,k)=>v*pw.s[k]),q:[
  pw.q[3]*q[0]+pw.q[0]*q[3]+pw.q[1]*q[2]-pw.q[2]*q[1],
  pw.q[3]*q[1]-pw.q[0]*q[2]+pw.q[1]*q[3]+pw.q[2]*q[0],
  pw.q[3]*q[2]+pw.q[0]*q[1]-pw.q[1]*q[0]+pw.q[2]*q[3],
  pw.q[3]*q[3]-pw.q[0]*q[0]-pw.q[1]*q[1]-pw.q[2]*q[2]
 ]};
 worldCache.set(index,result);return result;
}
const heroSkin=(gltf.skins||[]).find(s=>s.joints?.length>=20);
const rigJointPositions=heroSkin?heroSkin.joints.map(index=>worldPosition(index).p):[];
const rigBounds=rigJointPositions.length?{
 min:[0,1,2].map(k=>Math.min(...rigJointPositions.map(p=>p[k]))),
 max:[0,1,2].map(k=>Math.max(...rigJointPositions.map(p=>p[k])))
}:null;
const rigProportionAligned=!isV4||(!!rigBounds&&!!v4Bounds&&[0,1,2].every(k=>{
 const meshSpan=v4Bounds.max[k]-v4Bounds.min[k],rigSpan=rigBounds.max[k]-rigBounds.min[k];
 const meshCenter=(v4Bounds.max[k]+v4Bounds.min[k])*0.5,rigCenter=(rigBounds.max[k]+rigBounds.min[k])*0.5;
 return meshSpan>0&&rigSpan/meshSpan>0.88&&rigSpan/meshSpan<1.12&&Math.abs(rigCenter-meshCenter)<0.06;
}));
const jointNames=heroSkin?(heroSkin.joints||[]).map(i=>gltf.nodes?.[i]?.name||''):[];
const requiredAnatomy=['LeftUpperArm','LeftForearm','LeftHand','RightUpperArm','RightForearm','RightHand','LeftUpperLeg','LeftLowerLeg','LeftFoot','RightUpperLeg','RightLowerLeg','RightFoot'];
const missingAnatomyJoints=requiredAnatomy.filter(name=>!jointNames.includes(name));

const required=['idle','walk','run','jump','crouch','aim','ride'];
const missing=required.filter(name=>!clips.some(c=>c.name.toLowerCase().includes(name)));
const report={
 file,bytes:data.length,glbVersion:version,meshes:gltf.meshes?.length||0,primitives:primitives.length,
 materials:gltf.materials?.length||0,skins,boneCount:Math.max(0,...skins.map(s=>s.joints)),
 weightedSkinnedPrimitives:primitives.filter(p=>p.attributes.JOINTS_0!==undefined&&p.attributes.WEIGHTS_0!==undefined).length,
 uvMappedPrimitives:primitives.filter(p=>p.attributes.TEXCOORD_0!==undefined).length,
 hasBaseColorMap,hasNormalMap,clips,missingCoreClips:missing,
 runtimeRigReady:skins.some(s=>s.joints>=20)&&hasSkinWeights&&onlyUploadedHeroMesh&&missing.length===0,
 onlyUploadedHeroMesh,onlyUploadedHeroMeshVisible,renderMeshNodeCount,
 v4MeshBounds:v4Bounds,v4MeshAligned,rigWorldBounds:rigBounds,rigProportionAligned,missingAnatomyJoints,
 hdTextureReady:hasUv&&hasBaseColorMap&&hasNormalMap,
 combatClips:clips.filter(c=>/punch|jab|hook|kick|bat|baseball|block|cover|guard/i.test(c.name))
};
console.log(JSON.stringify(report,null,2));
if(!report.runtimeRigReady||!report.v4MeshAligned||!report.rigProportionAligned||report.missingAnatomyJoints.length||!report.onlyUploadedHeroMeshVisible||report.missingCoreClips.length) process.exitCode=1;
