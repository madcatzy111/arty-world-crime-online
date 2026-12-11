#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const staticPath='public/assets/models/ArtyBentley_Hero_Complete_Animations.glb';
const rigPath='public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb';
const outPath='public/assets/models/characters/ArtyBentley_V4_Rigged.glb';
const align4=n=>(n+3)&~3;

function readGlb(file){
  const data=fs.readFileSync(file);
  if(data.toString('utf8',0,4)!=='glTF'||data.readUInt32LE(4)!==2||data.readUInt32LE(8)!==data.length) throw new Error('Invalid GLB: '+file);
  let offset=12,json=null,bin=null;
  while(offset<data.length){
    const length=data.readUInt32LE(offset),type=data.readUInt32LE(offset+4);
    const chunk=data.subarray(offset+8,offset+8+length);
    if(type===0x4e4f534a) json=JSON.parse(chunk.toString('utf8').trim());
    else if(type===0x004e4942) bin=Buffer.from(chunk);
    offset+=8+length;
  }
  if(!json||!bin) throw new Error('Missing JSON or BIN chunk: '+file);
  return {json,bin};
}
function writeGlb(file,json,bin){
  const jsonRaw=Buffer.from(JSON.stringify(json));
  const jsonChunk=Buffer.concat([jsonRaw,Buffer.alloc(align4(jsonRaw.length)-jsonRaw.length,0x20)]);
  const binChunk=Buffer.concat([bin,Buffer.alloc(align4(bin.length)-bin.length)]);
  const total=12+8+jsonChunk.length+8+binChunk.length;
  const out=Buffer.alloc(total);out.write('glTF',0);out.writeUInt32LE(2,4);out.writeUInt32LE(total,8);
  out.writeUInt32LE(jsonChunk.length,12);out.writeUInt32LE(0x4e4f534a,16);jsonChunk.copy(out,20);
  const bo=20+jsonChunk.length;out.writeUInt32LE(binChunk.length,bo);out.writeUInt32LE(0x004e4942,bo+4);binChunk.copy(out,bo+8);
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,out);
}
function accessorArray(gltf,bin,index){
  const a=gltf.accessors[index],v=gltf.bufferViews[a.bufferView];
  const comps={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
  const sizes={5121:1,5123:2,5125:4,5126:4};
  const size=sizes[a.componentType],stride=v.byteStride||comps*size;
  const offset=(v.byteOffset||0)+(a.byteOffset||0),out=[];
  for(let i=0;i<a.count;i++){
    const vals=[];
    for(let k=0;k<comps;k++){
      const p=offset+i*stride+k*size;
      vals.push(a.componentType===5126?bin.readFloatLE(p):a.componentType===5125?bin.readUInt32LE(p):a.componentType===5123?bin.readUInt16LE(p):bin.readUInt8(p));
    }
    out.push(vals);
  }
  return out;
}
const stat=readGlb(staticPath),rig=readGlb(rigPath),g=rig.json,s=stat.json;
if(g.skins?.length!==1||g.skins[0].joints.length<20) throw new Error('Expected a humanoid rig with at least 20 joints');
if(!g.animations?.length) throw new Error('Rig GLB has no animation clips');
const prim=s.meshes?.[0]?.primitives?.[0];
if(!prim||prim.attributes?.POSITION===undefined||prim.attributes?.TEXCOORD_0===undefined) throw new Error('Static Arty mesh must contain POSITION and TEXCOORD_0');
const positions=accessorArray(s,stat.bin,prim.attributes.POSITION);
const uvs=accessorArray(s,stat.bin,prim.attributes.TEXCOORD_0);
const indices=accessorArray(s,stat.bin,prim.indices).flat();
if(positions.length!==uvs.length) throw new Error('Position/UV vertex counts differ');
const skin=g.skins[0],nodes=g.nodes,jointNodes=skin.joints;
const scale=1.68, offsetY=0.84;
const p3=positions.map(([x,y,z])=>[x*scale,y*scale+offsetY,z*scale]);
const bounds=(points)=>({
  min:[0,1,2].map(k=>Math.min(...points.map(v=>v[k]))),
  max:[0,1,2].map(k=>Math.max(...points.map(v=>v[k])))
});
const meshBounds=bounds(p3);
const parent=new Map();
nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parent.set(c,i)));
const world=new Array(nodes.length);
function worldPos(i){
  if(world[i])return world[i];
  const t=nodes[i].translation||[0,0,0],p=parent.get(i);
  const q=p===undefined?[0,0,0]:worldPos(p);
  return world[i]=[q[0]+t[0],q[1]+t[1],q[2]+t[2]];
}
const rigBounds=bounds(jointNodes.map(worldPos));
const meshSpan=meshBounds.max.map((v,k)=>v-meshBounds.min[k]);
const rigSpan=rigBounds.max.map((v,k)=>v-rigBounds.min[k]);
const proportionScale={
  x:meshSpan[0]/Math.max(rigSpan[0],1e-6),
  y:meshSpan[1]/Math.max(rigSpan[1],1e-6),
  z:meshSpan[2]/Math.max(rigSpan[2],1e-6)
};
const meshCenter=meshBounds.min.map((v,k)=>(v+meshBounds.max[k])*0.5);
const rigCenter=rigBounds.min.map((v,k)=>(v+rigBounds.max[k])*0.5);
const rigOffset=meshCenter.map((v,k)=>v-rigCenter[k]*proportionScale[['x','y','z'][k]]);
for(const axis of ['x','y','z']){
  if(!Number.isFinite(proportionScale[axis])||proportionScale[axis]<0.2||proportionScale[axis]>4)
    throw new Error('Unsafe humanoid '+axis+' proportion calibration: '+JSON.stringify({meshSpan,rigSpan,proportionScale}));
}

// Apply one calibrated transform above the original rig. This preserves every
// original joint's local anatomy and animation curves while aligning shoulder,
// elbow, wrist, hip, knee, ankle and foot positions to the uploaded mesh bounds.
const originalScene=g.scenes?.[g.scene||0];
if(!originalScene)throw new Error('Rig GLB has no active scene');
const oldRoot=jointNodes.find(i=>!parent.has(i));
if(oldRoot===undefined)throw new Error('Cannot identify humanoid skeleton root');
// Calibration must wrap the complete skeleton hierarchy at its top-level root.
// Inserting it only above the first joint leaves Armature/container transforms
// outside the calibration, while the inverse-bind correction assumes the
// calibration is applied in world-root space. That mismatch can collapse the
// skinned mesh to an invalid pose even though the GLB parses successfully.
const skeletonHierarchyRoots=[...new Set(jointNodes.map(joint=>{
  let root=joint;
  while(parent.has(root))root=parent.get(root);
  return root;
}))];
const sceneRoots=originalScene.nodes||[];
if(!skeletonHierarchyRoots.length||skeletonHierarchyRoots.some(root=>!sceneRoots.includes(root)))
  throw new Error('Every humanoid skeleton root must be attached to the active scene');
const calibrationNode=nodes.length;
nodes.push({name:'ArtyV4_ProportionCalibration',translation:rigOffset,scale:[proportionScale.x,proportionScale.y,proportionScale.z],children:skeletonHierarchyRoots});
const firstRootSlot=Math.min(...skeletonHierarchyRoots.map(root=>sceneRoots.indexOf(root)));
originalScene.nodes=sceneRoots.filter(root=>!skeletonHierarchyRoots.includes(root));
originalScene.nodes.splice(firstRootSlot,0,calibrationNode);
parent.set(calibrationNode,undefined);
skeletonHierarchyRoots.forEach(root=>parent.set(root,calibrationNode));
world.length=nodes.length;world.fill(undefined);
jointNodes.forEach(worldPos);
// Fail generation if the calibrated hierarchy is disconnected from the scene.
const reachable=new Set();
const visit=nodeIndex=>{
  if(reachable.has(nodeIndex))return;
  reachable.add(nodeIndex);
  for(const child of nodes[nodeIndex]?.children||[])visit(child);
};
for(const rootIndex of originalScene.nodes||[])visit(rootIndex);
if(!reachable.has(calibrationNode)||!reachable.has(oldRoot)||jointNodes.some(index=>!reachable.has(index))){
  throw new Error('Calibrated Arty skeleton is not fully connected to the active scene');
}

// The new parent applies T(offset) * S to every joint. Update inverse bind
// matrices as IBM * S^-1 * T(-offset), retaining a neutral bind pose.
const ibmIndex=skin.inverseBindMatrices;
const ibmAccessor=g.accessors[ibmIndex];
if(!ibmAccessor||ibmAccessor.componentType!==5126||ibmAccessor.type!=='MAT4'||
   ibmAccessor.count!==jointNodes.length) throw new Error('Unexpected inverse-bind matrix accessor');
const ibmView=g.bufferViews[ibmAccessor.bufferView];
const ibmStride=ibmView.byteStride||64;
const ibmBase=(ibmView.byteOffset||0)+(ibmAccessor.byteOffset||0);
const inverseBindMatrices=accessorArray(g,rig.bin,ibmIndex);
for(let i=0;i<ibmAccessor.count;i++){
  const m=inverseBindMatrices[i];
  for(let row=0;row<4;row++){
    const c0=m[row]/proportionScale.x;
    const c1=m[4+row]/proportionScale.y;
    const c2=m[8+row]/proportionScale.z;
    rig.bin.writeFloatLE(c0,ibmBase+i*ibmStride+row*4);
    rig.bin.writeFloatLE(c1,ibmBase+i*ibmStride+16+row*4);
    rig.bin.writeFloatLE(c2,ibmBase+i*ibmStride+32+row*4);
    rig.bin.writeFloatLE(m[12+row]-rigOffset[0]*c0-rigOffset[1]*c1-rigOffset[2]*c2,ibmBase+i*ibmStride+48+row*4);
  }
}
const jointIndex=new Map(jointNodes.map((node,i)=>[node,i]));
const segments=jointNodes.map((node,i)=>{
  const p=parent.get(node);
  return {joint:i,a:p!==undefined&&jointIndex.has(p)?worldPos(p):worldPos(node),b:worldPos(node)};
});
function pointSegmentDistance(p,a,b){
  const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ap=[p[0]-a[0],p[1]-a[1],p[2]-a[2]];
  const den=ab[0]*ab[0]+ab[1]*ab[1]+ab[2]*ab[2];
  const t=den>1e-10?Math.max(0,Math.min(1,(ap[0]*ab[0]+ap[1]*ab[1]+ap[2]*ab[2])/den)):0;
  const dx=p[0]-(a[0]+ab[0]*t),dy=p[1]-(a[1]+ab[1]*t),dz=p[2]-(a[2]+ab[2]*t);
  return Math.sqrt(dx*dx+dy*dy+dz*dz);
}
const joints=new Uint16Array(p3.length*4),weights=new Float32Array(p3.length*4);
for(let i=0;i<p3.length;i++){
  const ranked=segments.map(seg=>({joint:seg.joint,d:pointSegmentDistance(p3[i],seg.a,seg.b)})).sort((a,b)=>a.d-b.d).slice(0,4);
  if(ranked[0].d<1e-5){joints[i*4]=ranked[0].joint;weights[i*4]=1;continue;}
  const inv=ranked.map(x=>1/Math.max(1e-5,x.d*x.d)),sum=inv.reduce((a,b)=>a+b,0);
  ranked.forEach((x,k)=>{joints[i*4+k]=x.joint;weights[i*4+k]=inv[k]/sum;});
}
const normals=new Float32Array(p3.length*3);
for(let i=0;i<indices.length;i+=3){
  const ia=indices[i],ib=indices[i+1],ic=indices[i+2],a=p3[ia],b=p3[ib],c=p3[ic];
  const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
  for(const id of [ia,ib,ic]){normals[id*3]+=n[0];normals[id*3+1]+=n[1];normals[id*3+2]+=n[2];}
}
for(let i=0;i<p3.length;i++){const x=normals[i*3],y=normals[i*3+1],z=normals[i*3+2],l=Math.hypot(x,y,z)||1;normals[i*3]=x/l;normals[i*3+1]=y/l;normals[i*3+2]=z/l;}
const toFloat=arr=>{const b=Buffer.alloc(arr.length*4);for(let i=0;i<arr.length;i++)b.writeFloatLE(arr[i],i*4);return b;};
const toU16=arr=>{const b=Buffer.alloc(arr.length*2);for(let i=0;i<arr.length;i++)b.writeUInt16LE(arr[i],i*2);return b;};
const baseBinLen=align4(rig.bin.length),staticBinOffset=baseBinLen;
const generatedOffset=align4(staticBinOffset+stat.bin.length);
let cursor=generatedOffset;
const jointBuf=toU16(joints),weightBuf=toFloat(weights),normalBuf=toFloat(normals);
const jointOffset=cursor;cursor=align4(cursor+jointBuf.length);
const weightOffset=cursor;cursor=align4(cursor+weightBuf.length);
const normalOffset=cursor;cursor=align4(cursor+normalBuf.length);
const positionValues=p3.flat();
const positionBuf=toFloat(positionValues);
const positionOffset=cursor;cursor=align4(cursor+positionBuf.length);
const bin=Buffer.alloc(cursor);rig.bin.copy(bin,0);stat.bin.copy(bin,staticBinOffset);jointBuf.copy(bin,jointOffset);weightBuf.copy(bin,weightOffset);normalBuf.copy(bin,normalOffset);positionBuf.copy(bin,positionOffset);
const baseViewCount=g.bufferViews.length,baseAccessorCount=g.accessors.length;
g.images ||= [];g.textures ||= [];g.samplers ||= [];
for(const v of s.bufferViews||[])g.bufferViews.push({...v,buffer:0,byteOffset:staticBinOffset+(v.byteOffset||0)});
for(const a of s.accessors||[])g.accessors.push({...a,bufferView:a.bufferView===undefined?undefined:baseViewCount+a.bufferView});
const addView=(byteOffset,byteLength)=>{const i=g.bufferViews.length;g.bufferViews.push({buffer:0,byteOffset,byteLength});return i;};
const jointView=addView(jointOffset,jointBuf.length),weightView=addView(weightOffset,weightBuf.length),normalView=addView(normalOffset,normalBuf.length),positionView=addView(positionOffset,positionBuf.length);
const addAccessor=(bufferView,componentType,type,count,min,max)=>{const i=g.accessors.length;g.accessors.push({bufferView,componentType,type,count,min,max});return i;};
const jointAccessor=addAccessor(jointView,5123,'VEC4',p3.length);
const weightAccessor=addAccessor(weightView,5126,'VEC4',p3.length);
const normalAccessor=addAccessor(normalView,5126,'VEC3',p3.length);
const positionMin=[0,1,2].map(k=>Math.min(...p3.map(v=>v[k])));
const positionMax=[0,1,2].map(k=>Math.max(...p3.map(v=>v[k])));
const posAccessor=addAccessor(positionView,5126,'VEC3',p3.length,positionMin,positionMax);
const uvAccessor=baseAccessorCount+prim.attributes.TEXCOORD_0,indexAccessor=baseAccessorCount+prim.indices;
const positionAccessor=g.accessors[posAccessor];positionAccessor.min=[0,0,0];positionAccessor.max=[0,0,0];
for(const p of p3)for(let k=0;k<3;k++){positionAccessor.min[k]=Math.min(positionAccessor.min[k],p[k]);positionAccessor.max[k]=Math.max(positionAccessor.max[k],p[k]);}
const imageOffset=g.images?.length||0,textureOffset=g.textures?.length||0,samplerOffset=g.samplers?.length||0,materialOffset=g.materials?.length||0;
for(const x of s.images||[])g.images.push({...x,bufferView:x.bufferView===undefined?undefined:baseViewCount+x.bufferView});
for(const x of s.samplers||[])g.samplers.push({...x});
for(const x of s.textures||[])g.textures.push({...x,source:x.source===undefined?undefined:imageOffset+x.source,sampler:x.sampler===undefined?undefined:samplerOffset+x.sampler});
function remapTextureInfo(info){if(info&&Number.isInteger(info.index))info.index+=textureOffset;}
const material=structuredClone(s.materials?.[prim.material]||{pbrMetallicRoughness:{baseColorFactor:[0.8,0.8,0.8,1],metallicFactor:0,roughnessFactor:0.8}});
remapTextureInfo(material.pbrMetallicRoughness?.baseColorTexture);remapTextureInfo(material.normalTexture);remapTextureInfo(material.occlusionTexture);remapTextureInfo(material.emissiveTexture);
material.name='Arty V4 original base-color material';
g.materials.push(material);
const mesh={name:'ArtyBentley_V4_OriginalMesh',primitives:[{attributes:{POSITION:posAccessor,TEXCOORD_0:uvAccessor,NORMAL:normalAccessor,JOINTS_0:jointAccessor,WEIGHTS_0:weightAccessor},indices:indexAccessor,material:materialOffset,mode:prim.mode??4}]};
// Strip all visible geometry from the old polygon mannequin while preserving its
// skeleton nodes, transforms, inverse bind matrices and animation targets.
const removedLegacyMeshNodes=[];
g.nodes.forEach((node,index)=>{
  if(node.mesh!==undefined){
    removedLegacyMeshNodes.push(index);
    delete node.mesh;
    delete node.skin;
  }
});
g.meshes=[];
g.meshes.push(mesh);
const meshNodeIndex=g.nodes.length;
g.nodes.push({name:'ArtyBentley_V4_SkinnedMesh',mesh:g.meshes.length-1,skin:0});
const scene=g.scenes?.[g.scene||0];if(!scene)throw new Error('Rig GLB has no active scene');
scene.nodes=(scene.nodes||[]).filter(i=>i!==meshNodeIndex);scene.nodes.push(meshNodeIndex);
g.buffers[0].byteLength=bin.length;
g.asset.extras={...(g.asset.extras||{}),artyV4RigTransfer:{source:staticPath,rig:rigPath,vertices:p3.length,triangles:indices.length/3,joints:jointNodes.length,weighting:'nearest four humanoid bone segments with inverse-square distance',meshScale:scale,meshYOffset:offsetY,proportionScale,meshBounds,rigBoundsBeforeCalibration:rigBounds,rigOffset,animationClips:g.animations.map(a=>a.name)}};
writeGlb(outPath,g,bin);
console.log(JSON.stringify({output:outPath,bytes:fs.statSync(outPath).size,vertices:p3.length,triangles:indices.length/3,joints:jointNodes.length,clips:g.animations.map(a=>a.name),uvs:uvs.length,material:material.name},null,2));
