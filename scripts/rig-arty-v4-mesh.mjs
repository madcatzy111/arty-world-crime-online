#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const sourcePath='public/assets/models/ArtyBentley_Hero_Complete_Animations.glb';
const outputPath='public/assets/models/characters/ArtyBentley_V4_Rigged.glb';
const align4=n=>(n+3)&~3;

function readGlb(file){
  const data=fs.readFileSync(file);
  if(data.toString('utf8',0,4)!=='glTF'||data.readUInt32LE(4)!==2||data.readUInt32LE(8)!==data.length)throw new Error('Invalid GLB: '+file);
  let offset=12,json=null,bin=null;
  while(offset<data.length){
    const length=data.readUInt32LE(offset),type=data.readUInt32LE(offset+4),chunk=data.subarray(offset+8,offset+8+length);
    if(type===0x4e4f534a)json=JSON.parse(chunk.toString('utf8').trim());
    else if(type===0x004e4942)bin=Buffer.from(chunk);
    offset+=8+length;
  }
  if(!json||!bin)throw new Error('Missing GLB JSON or BIN chunk: '+file);
  return {json,bin};
}
function writeGlb(file,json,bin){
  const raw=Buffer.from(JSON.stringify(json)),jsonChunk=Buffer.concat([raw,Buffer.alloc(align4(raw.length)-raw.length,0x20)]);
  const binChunk=Buffer.concat([bin,Buffer.alloc(align4(bin.length)-bin.length)]);
  const total=12+8+jsonChunk.length+8+binChunk.length,out=Buffer.alloc(total);
  out.write('glTF',0);out.writeUInt32LE(2,4);out.writeUInt32LE(total,8);
  out.writeUInt32LE(jsonChunk.length,12);out.writeUInt32LE(0x4e4f534a,16);jsonChunk.copy(out,20);
  const bo=20+jsonChunk.length;out.writeUInt32LE(binChunk.length,bo);out.writeUInt32LE(0x004e4942,bo+4);binChunk.copy(out,bo+8);
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,out);
}
function readAccessor(g,bin,index){
  const a=g.accessors[index],v=g.bufferViews[a.bufferView],components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
  const sizes={5121:1,5123:2,5125:4,5126:4},size=sizes[a.componentType],stride=v.byteStride||components*size;
  const offset=(v.byteOffset||0)+(a.byteOffset||0),out=[];
  for(let i=0;i<a.count;i++){
    const values=[];
    for(let k=0;k<components;k++){
      const p=offset+i*stride+k*size;
      values.push(a.componentType===5126?bin.readFloatLE(p):a.componentType===5125?bin.readUInt32LE(p):a.componentType===5123?bin.readUInt16LE(p):bin.readUInt8(p));
    }
    out.push(values);
  }
  return out;
}
const {json:g,bin:originalBin}=readGlb(sourcePath);
if(g.meshes?.length!==1||g.meshes[0]?.primitives?.length!==1||g.nodes?.length<2)throw new Error('Expected the uploaded static Arty hero GLB with one mesh and one complete primitive; refusing to skin only part of a multi-primitive character');
const meshNode=g.nodes.findIndex(node=>node.mesh===0);
if(meshNode<0)throw new Error('Uploaded Arty mesh node is missing');
const primitive=g.meshes[0].primitives?.[0];
if(!primitive||primitive.attributes?.POSITION===undefined||primitive.attributes?.TEXCOORD_0===undefined)throw new Error('Uploaded Arty mesh must retain positions and UVs');
// Bake the source mesh node's local TRS into vertex coordinates before
// measuring the body and placing joints. The mesh and generated skeleton then
// share one identical sourceRoot-local coordinate space.
const sourceMeshNode=g.nodes[meshNode];
const sourceMeshLocal=sourceMeshNode.matrix
  ? new THREE.Matrix4().fromArray(sourceMeshNode.matrix)
  : new THREE.Matrix4().compose(
      new THREE.Vector3(...(sourceMeshNode.translation||[0,0,0])),
      new THREE.Quaternion(...(sourceMeshNode.rotation||[0,0,0,1])),
      new THREE.Vector3(...(sourceMeshNode.scale||[1,1,1]))
    );
const positions=readAccessor(g,originalBin,primitive.attributes.POSITION)
  .map(([x,y,z])=>new THREE.Vector3(x,y,z).applyMatrix4(sourceMeshLocal).toArray());
const indices=readAccessor(g,originalBin,primitive.indices).flat();
const sourceBounds={min:[0,1,2].map(k=>Math.min(...positions.map(v=>v[k]))),max:[0,1,2].map(k=>Math.max(...positions.map(v=>v[k])))};
// The mesh may have an artist-authored pivot away from the body center. Move
// the geometry into a body-centered rig space so the pelvis and spine do not
// inherit an arbitrary mesh-origin offset. Preserve vertical ground alignment.
const sourceCenterX=(sourceBounds.min[0]+sourceBounds.max[0])*0.5;
const sourceCenterZ=(sourceBounds.min[2]+sourceBounds.max[2])*0.5;
const sourceHeight=sourceBounds.max[1]-sourceBounds.min[1];
if(!Number.isFinite(sourceHeight)||sourceHeight<0.25)throw new Error('Uploaded Arty source geometry has invalid height');
const targetHeight=1.68,scale=targetHeight/sourceHeight,offsetY=-sourceBounds.min[1]*scale;
const vertices=positions.map(([x,y,z])=>[(x-sourceCenterX)*scale,y*scale+offsetY,(z-sourceCenterZ)*scale]);
const meshBounds={min:[0,1,2].map(k=>Math.min(...vertices.map(v=>v[k]))),max:[0,1,2].map(k=>Math.max(...vertices.map(v=>v[k])))};
const span=meshBounds.max.map((v,k)=>v-meshBounds.min[k]);
if(span[0]<0.15||span[0]>1.4||span[2]<0.08||span[2]>1.0)throw new Error('Uploaded Arty geometry proportions are outside safe humanoid bounds: '+JSON.stringify(span));

// A completely new Arty skeleton is authored here. It does not import the old
// polygon mannequin, donor skeleton, or donor animation curves. Joint locations
// are expressed as proportions of the uploaded Arty mesh's measured height.
const H=targetHeight,side=span[0]*0.5;
const boneDefs=[
  ['Arty_Root',null,[0,0,0]],
  ['Hips',0,[0,H*.542,0]],
  ['Spine',1,[0,H*.101,0]],
  ['Chest',2,[0,H*.155,0]],
  ['Neck',3,[0,H*.113,0]],
  ['Head',4,[0,H*.089,0]],
  ['Jaw',5,[0,-H*.042,H*.033]],
  ['HairRoot',5,[0,H*.060,0]],
  // The uploaded Arty bind pose has straight, laterally extended arms.
  // Keep shoulder/elbow/wrist landmarks on the measured arm line instead of
  // forcing a steep downward chain that makes punches shear the torso.
  ['LeftShoulder',3,[-side*.30,H*.006,0]],
  ['LeftUpperArm',8,[-side*.30,-H*.004,0]],
  ['LeftForearm',9,[-side*.28,-H*.003,0]],
  ['LeftHand',10,[-side*.12,-H*.002,H*.004]],
  ['RightShoulder',3,[side*.30,H*.006,0]],
  ['RightUpperArm',12,[side*.30,-H*.004,0]],
  ['RightForearm',13,[side*.28,-H*.003,0]],
  ['RightHand',14,[side*.12,-H*.002,H*.004]],
  ['LeftUpperLeg',1,[-side*.24,-H*.042,0]],
  ['LeftLowerLeg',16,[0,-H*.244,0]],
  ['LeftFoot',17,[0,-H*.202,H*.012]],
  ['LeftToe',18,[0,-H*.027,H*.071]],
  ['RightUpperLeg',1,[side*.24,-H*.042,0]],
  ['RightLowerLeg',20,[0,-H*.244,0]],
  ['RightFoot',21,[0,-H*.202,H*.012]],
  ['RightToe',22,[0,-H*.027,H*.071]]
];
const nodes=g.nodes;
const jointNodeIndices=boneDefs.map((def,i)=>nodes.length+i);
const children=boneDefs.map(()=>[]);
boneDefs.forEach(([name,parent,translation],i)=>{
  nodes.push({name,translation,children:[]});
  if(parent!==null)children[parent].push(i);
});
boneDefs.forEach(([,parent],i)=>{nodes[jointNodeIndices[i]].children=children[i].map(index=>jointNodeIndices[index]);});
const rootJointIndex=jointNodeIndices[0];
const activeScene=g.scenes?.[g.scene||0];
if(!activeScene)throw new Error('Uploaded Arty GLB has no active scene');
const sourceRoot=g.nodes.findIndex(node=>(node.children||[]).includes(meshNode));
if(sourceRoot<0)throw new Error('Cannot find uploaded Arty mesh parent');
nodes[sourceRoot].children=[...(nodes[sourceRoot].children||[]),rootJointIndex];

const worldPositions=[];
function worldJoint(i){
  if(worldPositions[i])return worldPositions[i];
  const [,parent,local]=boneDefs[i];
  const p=parent===null?[0,0,0]:worldJoint(parent);
  return worldPositions[i]=[p[0]+local[0],p[1]+local[1],p[2]+local[2]];
}
boneDefs.forEach((_,i)=>worldJoint(i));

// Give every articulated limb bone a meaningful local frame. The uploaded
// Arty mesh is a straight-arm bind pose: its upper arms run along +/-X, while
// the animation curves rotate around local X. With identity bone rotations,
// that axis is parallel to the arm and the shoulder barely moves; only the
// elbow appears to bend. Align local +Y with each limb segment, then express
// child translations and animation rotations in that oriented bone frame.
const worldRotations=boneDefs.map(()=>new THREE.Quaternion());
const directionChildNames={
  LeftShoulder:'LeftUpperArm',RightShoulder:'RightUpperArm',
  LeftUpperArm:'LeftForearm',RightUpperArm:'RightForearm',
  LeftForearm:'LeftHand',RightForearm:'RightHand',
  LeftUpperLeg:'LeftLowerLeg',RightUpperLeg:'RightLowerLeg',
  LeftLowerLeg:'LeftFoot',RightLowerLeg:'RightFoot',
  LeftFoot:'LeftToe',RightFoot:'RightToe'
};
const boneIndexByName=new Map(boneDefs.map((def,i)=>[def[0],i]));
// Build a complete anatomical frame instead of rotating only local +Y onto
// the limb. The old fromUnitVectors() frame left local +X pointing vertically
// on the horizontal arms, so the "elbow bend" axis was not the forward/back
// flexion axis. Keep local +Z facing the character's front and derive local
// +X from the limb direction; this gives arms a near-vertical elbow axis and
// legs a lateral knee axis, consistently on both sides.
const characterForward=new THREE.Vector3(0,0,1);
for(const [name,childName] of Object.entries(directionChildNames)){
  const i=boneIndexByName.get(name),child=boneIndexByName.get(childName);
  if(i===undefined||child===undefined)continue;
  const from=new THREE.Vector3(...worldPositions[i]);
  const to=new THREE.Vector3(...worldPositions[child]);
  const localY=to.sub(from).normalize();
  if(localY.lengthSq()<1e-8)continue;
  const localZ=characterForward.clone().addScaledVector(localY,-characterForward.dot(localY)).normalize();
  if(localZ.lengthSq()<1e-8)localZ.set(0,1,0).addScaledVector(localY,-localY.y).normalize();
  const localX=new THREE.Vector3().crossVectors(localY,localZ).normalize();
  localZ.crossVectors(localX,localY).normalize();
  const frame=new THREE.Matrix4().makeBasis(localX,localY,localZ);
  worldRotations[i].setFromRotationMatrix(frame).normalize();
}
const boneLocalRotations=[];
boneDefs.forEach(([,parent],i)=>{
  const parentWorldRotation=parent===null?new THREE.Quaternion():worldRotations[parent];
  const inverseParent=parentWorldRotation.clone().invert();
  const parentPosition=parent===null?new THREE.Vector3():new THREE.Vector3(...worldPositions[parent]);
  const localPosition=new THREE.Vector3(...worldPositions[i]).sub(parentPosition).applyQuaternion(inverseParent);
  const localRotation=inverseParent.clone().multiply(worldRotations[i]).normalize();
  const node=nodes[jointNodeIndices[i]];
  node.translation=localPosition.toArray();
  node.rotation=[localRotation.x,localRotation.y,localRotation.z,localRotation.w];
  boneLocalRotations[i]=localRotation;
});
// Skin weights belong to the bone at the START of each anatomical segment.
// The previous implementation attached each segment to its child joint (one
// joint too far down the chain), so upper-arm vertices followed the elbow and
// thigh vertices followed the knee. Build explicit outgoing segments instead.
const segmentBindings=[
  ['Hips','Spine','torso'],['Spine','Chest','torso'],['Chest','Neck','torso'],
  ['Neck','Head','head'],['Head','Jaw','head'],['Head','HairRoot','head'],
  ['Chest','LeftShoulder','arm'],['LeftShoulder','LeftUpperArm','arm'],
  ['LeftUpperArm','LeftForearm','arm'],['LeftForearm','LeftHand','arm'],
  ['Chest','RightShoulder','arm'],['RightShoulder','RightUpperArm','arm'],
  ['RightUpperArm','RightForearm','arm'],['RightForearm','RightHand','arm'],
  ['Hips','LeftUpperLeg','leg'],['LeftUpperLeg','LeftLowerLeg','leg'],
  ['LeftLowerLeg','LeftFoot','leg'],['LeftFoot','LeftToe','leg'],
  ['Hips','RightUpperLeg','leg'],['RightUpperLeg','RightLowerLeg','leg'],
  ['RightLowerLeg','RightFoot','leg'],['RightFoot','RightToe','leg']
];
const segmentList=segmentBindings.map(([parentName,childName,group])=>{
  const joint=boneIndexByName.get(parentName),child=boneIndexByName.get(childName);
  if(joint===undefined||child===undefined)throw new Error('Missing skin segment joints: '+parentName+' -> '+childName);
  return {joint,a:worldPositions[joint],b:worldPositions[child],name:parentName+'->'+childName,group,
    side:/^Left/.test(parentName)||/^Left/.test(childName)?'left':/^Right/.test(parentName)||/^Right/.test(childName)?'right':'center'};
});
// Terminal bones also need influence at the hand/toe/head extremities. Extend
// their final segment a short distance along the preceding anatomical axis.
const terminalBindings=[
  ['LeftHand','LeftForearm','arm',H*.055],['RightHand','RightForearm','arm',H*.055],
  ['LeftToe','LeftFoot','leg',H*.025],['RightToe','RightFoot','leg',H*.025],
  ['Jaw','Head','head',H*.025],['HairRoot','Head','head',H*.035]
];
for(const [name,parentName,group,length] of terminalBindings){
  const joint=boneIndexByName.get(name),parent=boneIndexByName.get(parentName);
  const a=new THREE.Vector3(...worldPositions[joint]);
  const direction=a.clone().sub(new THREE.Vector3(...worldPositions[parent])).normalize();
  if(direction.lengthSq()<1e-8)direction.set(0,1,0);
  const b=a.clone().addScaledVector(direction,length).toArray();
  segmentList.push({joint,a:a.toArray(),b,name:name+'->terminal',group,side:/^Left/.test(name)?'left':/^Right/.test(name)?'right':'center'});
}
function vertexRegion([x,y]){
  if(y>H*.81)return 'head';
  if(y<H*.52)return 'leg';
  if(Math.abs(x)>side*.42&&y>H*.49&&y<H*.91)return 'arm';
  return 'torso';
}
function regionSegments(vertex){
  const [x,y]=vertex,region=vertexRegion(vertex),absX=Math.abs(x);
  let candidates=segmentList.filter(segment=>segment.group===region);
  // Blend influences across anatomical seams rather than cutting them at a
  // single Y/X threshold: pelvis/hip, shoulder/torso and neck/head transitions.
  if(region==='leg'&&y>H*.44)candidates.push(...segmentList.filter(segment=>segment.group==='torso'));
  if(region==='torso'&&y<H*.59)candidates.push(...segmentList.filter(segment=>segment.group==='leg'));
  if(region==='arm'&&absX<side*.62)candidates.push(...segmentList.filter(segment=>segment.group==='torso'));
  if(region==='torso'&&absX>side*.30&&y>H*.50&&y<H*.90)candidates.push(...segmentList.filter(segment=>segment.group==='arm'));
  if(region==='head'&&y<H*.86)candidates.push(...segmentList.filter(segment=>segment.group==='torso'));
  if(region==='torso'&&y>H*.75)candidates.push(...segmentList.filter(segment=>segment.group==='head'));
  if(region==='arm'||(region==='torso'&&absX>side*.30&&y>H*.50&&y<H*.90)){
    const sideName=x<0?'left':'right';
    const sameSide=candidates.filter(segment=>segment.group!=='arm'||segment.side===sideName);
    if(sameSide.length)candidates=sameSide;
  }
  if(region==='leg'||(region==='torso'&&y<H*.59)){
    const sideName=x<0?'left':'right';
    const sameSide=candidates.filter(segment=>segment.group!=='leg'||segment.side===sideName);
    if(sameSide.length)candidates=sameSide;
  }
  return [...new Map(candidates.map(segment=>[segment.name,segment])).values()];
}
function segmentDistance(point,a,b){
  const ab=b.map((v,k)=>v-a[k]),ap=point.map((v,k)=>v-a[k]),den=ab.reduce((s,v)=>s+v*v,0);
  const t=den>1e-10?Math.max(0,Math.min(1,ap.reduce((s,v,k)=>s+v*ab[k],0)/den)):0;
  return Math.hypot(...point.map((v,k)=>v-(a[k]+ab[k]*t)));
}
const joints=new Uint16Array(vertices.length*4),weights=new Float32Array(vertices.length*4);
for(let i=0;i<vertices.length;i++){
  const ranked=regionSegments(vertices[i]).map(segment=>({joint:segment.joint,d:segmentDistance(vertices[i],segment.a,segment.b)})).sort((a,b)=>a.d-b.d).slice(0,4);
  const inverse=ranked.map(item=>1/Math.max(0.0008,item.d*item.d)),sum=inverse.reduce((a,b)=>a+b,0);
  ranked.forEach((item,k)=>{joints[i*4+k]=item.joint;weights[i*4+k]=inverse[k]/sum;});
}
const normals=new Float32Array(vertices.length*3);
for(let i=0;i<indices.length;i+=3){
  const a=vertices[indices[i]],b=vertices[indices[i+1]],c=vertices[indices[i+2]];
  const ab=b.map((v,k)=>v-a[k]),ac=c.map((v,k)=>v-a[k]);
  const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
  for(const index of [indices[i],indices[i+1],indices[i+2]])for(let k=0;k<3;k++)normals[index*3+k]+=n[k];
}
for(let i=0;i<vertices.length;i++){const n=Math.hypot(normals[i*3],normals[i*3+1],normals[i*3+2])||1;for(let k=0;k<3;k++)normals[i*3+k]/=n;}

let bin=Buffer.from(originalBin);
function appendBytes(bytes){
  const offset=align4(bin.length),padded=Buffer.alloc(offset-bin.length);bin=Buffer.concat([bin,padded,bytes]);
  const view=g.bufferViews.length;g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length});return view;
}
function floatBytes(values){const out=Buffer.alloc(values.length*4);values.forEach((v,i)=>out.writeFloatLE(v,i*4));return out;}
function u16Bytes(values){const out=Buffer.alloc(values.length*2);values.forEach((v,i)=>out.writeUInt16LE(v,i*2));return out;}
function addAccessor(view,componentType,type,count,min,max){
  const index=g.accessors.length,accessor={bufferView:view,componentType,type,count};
  if(min)accessor.min=min;if(max)accessor.max=max;g.accessors.push(accessor);return index;
}
const jointView=appendBytes(u16Bytes(joints)),weightView=appendBytes(floatBytes(weights)),normalView=appendBytes(floatBytes(normals));
const positionMin=[0,1,2].map(k=>Math.min(...vertices.map(v=>v[k]))),positionMax=[0,1,2].map(k=>Math.max(...vertices.map(v=>v[k])));
const positionView=appendBytes(floatBytes(vertices.flat()));
const positionAccessor=addAccessor(positionView,5126,'VEC3',vertices.length,positionMin,positionMax);
const jointAccessor=addAccessor(jointView,5123,'VEC4',vertices.length);
const weightAccessor=addAccessor(weightView,5126,'VEC4',vertices.length);
const normalAccessor=addAccessor(normalView,5126,'VEC3',vertices.length);
primitive.attributes.POSITION=positionAccessor;primitive.attributes.JOINTS_0=jointAccessor;primitive.attributes.WEIGHTS_0=weightAccessor;primitive.attributes.NORMAL=normalAccessor;
nodes[meshNode].name='ArtyBentley_V4_SkinnedMesh';nodes[meshNode].skin=0;
// The source mesh TRS was baked into its positions above. Reset its node
// transform so Three.js/glTF does not apply that transform a second time.
const meshNodeDef=nodes[meshNode];
delete meshNodeDef.matrix;
delete meshNodeDef.translation;
delete meshNodeDef.rotation;
delete meshNodeDef.scale;
// Mesh and joints now share sourceRoot-local coordinates; inverse bind is
// simply the inverse of each joint's rest-pose local/world translation.
const inverseBind=boneDefs.flatMap((_,i)=>{
  const worldMatrix=new THREE.Matrix4().compose(
    new THREE.Vector3(...worldPositions[i]),worldRotations[i],new THREE.Vector3(1,1,1)
  );
  return worldMatrix.invert().toArray();
});
const ibmView=appendBytes(floatBytes(inverseBind));
const ibmAccessor=addAccessor(ibmView,5126,'MAT4',boneDefs.length);
g.skins=[{name:'ArtyV4_CustomBuilt_HumanoidRig',skeleton:rootJointIndex,joints:jointNodeIndices,inverseBindMatrices:ibmAccessor}];

// Create real GLTF animation samplers and quaternion channels. These are saved
// inside the exported GLB and can be played by any standards-compliant GLTF runtime.
function quatAxis(axis,angle){
  const l=Math.hypot(...axis)||1,s=Math.sin(angle/2)/l;
  return [axis[0]*s,axis[1]*s,axis[2]*s,Math.cos(angle/2)];
}
function quatMultiply(a,b){
  return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
    a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
    a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
    a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
}
const byBone=new Map(boneDefs.map((def,i)=>[def[0],i]));
const timeFractions=[0,.18,.42,.68,.86,1];
function pose(axis,angles,secondaryAxis=null,secondaryAngles=[]){return {axis,angles,secondaryAxis,secondaryAngles};}
const clips=[
  {name:'Arty_Idle',duration:1.8,loop:true,poses:{
    Chest:pose([1,0,0],[.012,.026,.012,0]),Head:pose([0,0,1],[-.012,.012,-.012,0]),
    LeftUpperArm:pose([0,0,1],[-.025,-.035,-.025,0]),RightUpperArm:pose([0,0,1],[.025,.035,.025,0])}},
  {name:'Arty_Walk',duration:.92,loop:true,poses:{
    LeftUpperLeg:pose([1,0,0],[.42,-.42,-.18,.35]),RightUpperLeg:pose([1,0,0],[-.42,.42,.18,-.35]),
    LeftLowerLeg:pose([1,0,0],[.08,.56,.12,.04]),RightLowerLeg:pose([1,0,0],[.56,.08,.04,.12]),
    LeftUpperArm:pose([1,0,0],[-.28,.28,.12,-.24]),RightUpperArm:pose([1,0,0],[.28,-.28,-.12,.24]),
    Chest:pose([0,1,0],[-.035,.035,.025,-.025]),Hips:pose([0,1,0],[.025,-.025,-.02,.02])}},
  {name:'Arty_Run',duration:.68,loop:true,poses:{
    LeftUpperLeg:pose([1,0,0],[.72,-.72,-.28,.62]),RightUpperLeg:pose([1,0,0],[-.72,.72,.28,-.62]),
    LeftLowerLeg:pose([1,0,0],[.18,.82,.16,.08]),RightLowerLeg:pose([1,0,0],[.82,.18,.08,.16]),
    LeftUpperArm:pose([1,0,0],[-.52,.52,.22,-.42]),RightUpperArm:pose([1,0,0],[.52,-.52,-.22,.42]),
    Chest:pose([1,0,0],[-.08,-.16,-.08,0]),Hips:pose([0,1,0],[.045,-.045,-.03,.03])}},
  {name:'Arty_Jump',duration:.82,loop:false,poses:{
    LeftUpperLeg:pose([1,0,0],[-.22,-.72,-.55,-.08]),RightUpperLeg:pose([1,0,0],[-.22,-.72,-.55,-.08]),
    LeftLowerLeg:pose([1,0,0],[.08,.42,.24,.04]),RightLowerLeg:pose([1,0,0],[.08,.42,.24,.04]),
    LeftUpperArm:pose([0,0,1],[-.72,-1.05,-.62,-.12]),RightUpperArm:pose([0,0,1],[.72,1.05,.62,.12]),
    Chest:pose([1,0,0],[-.06,-.18,-.1,0])}},
  {name:'Arty_Land',duration:.48,loop:false,poses:{
    LeftUpperLeg:pose([1,0,0],[-.45,-.2,-.08,0]),RightUpperLeg:pose([1,0,0],[-.45,-.2,-.08,0]),
    LeftLowerLeg:pose([1,0,0],[.52,.24,.08,0]),RightLowerLeg:pose([1,0,0],[.52,.24,.08,0]),
    Chest:pose([1,0,0],[.16,.08,.02,0]),Hips:pose([1,0,0],[-.12,-.06,-.02,0])}},
  {name:'Arty_Crouch',duration:1,loop:true,poses:{
    LeftUpperLeg:pose([1,0,0],[-.55,-.72,-.68,-.55]),RightUpperLeg:pose([1,0,0],[-.55,-.72,-.68,-.55]),
    LeftLowerLeg:pose([1,0,0],[.92,1.18,1.12,.92]),RightLowerLeg:pose([1,0,0],[.92,1.18,1.12,.92]),
    Chest:pose([1,0,0],[.16,.22,.2,.16]),LeftUpperArm:pose([1,0,0],[-.12,-.2,-.16,-.12]),RightUpperArm:pose([1,0,0],[-.12,-.2,-.16,-.12])}},
  {name:'Arty_Aim',duration:.8,loop:true,poses:{
    LeftUpperArm:pose([0,0,1],[-.85,-.92,-.9,-.85]),RightUpperArm:pose([0,0,1],[.85,.92,.9,.85]),
    LeftForearm:pose([1,0,0],[-.48,-.52,-.5,-.48]),RightForearm:pose([1,0,0],[-.48,-.52,-.5,-.48]),
    Chest:pose([1,0,0],[-.04,-.06,-.05,-.04]),Head:pose([0,1,0],[.02,.04,.03,.02])}},
  {name:'Arty_Ride',duration:1.1,loop:true,poses:{
    LeftUpperArm:pose([0,0,1],[-.72,-.78,-.75,-.72]),RightUpperArm:pose([0,0,1],[.72,.78,.75,.72]),
    LeftForearm:pose([1,0,0],[-.8,-.9,-.85,-.8]),RightForearm:pose([1,0,0],[-.8,-.9,-.85,-.8]),
    LeftUpperLeg:pose([1,0,0],[-.62,-.7,-.66,-.62]),RightUpperLeg:pose([1,0,0],[-.62,-.7,-.66,-.62]),
    LeftLowerLeg:pose([1,0,0],[.72,.82,.78,.72]),RightLowerLeg:pose([1,0,0],[.72,.82,.78,.72])}},
  {name:'Arty_Punch_Left',duration:.72,loop:false,poses:{
    LeftShoulder:pose([0,0,1],[-.22,-.42,-.12,-.08]),LeftUpperArm:pose([1,0,0],[-.45,-1.38,-.72,-.12]),
    LeftForearm:pose([1,0,0],[-.22,-.88,-.38,-.08]),Chest:pose([0,1,0],[-.12,.24,.12,0]),Hips:pose([0,1,0],[-.06,.12,.04,0])}},
  {name:'Arty_Punch_Right',duration:.72,loop:false,poses:{
    RightShoulder:pose([0,0,1],[.22,.42,.12,.08]),RightUpperArm:pose([1,0,0],[-.45,-1.38,-.72,-.12]),
    RightForearm:pose([1,0,0],[-.22,-.88,-.38,-.08]),Chest:pose([0,1,0],[.12,-.24,-.12,0]),Hips:pose([0,1,0],[.06,-.12,-.04,0])}},
  {name:'Arty_Kick_Left',duration:.82,loop:false,poses:{
    LeftUpperLeg:pose([1,0,0],[-.18,-1.08,-.72,-.12]),LeftLowerLeg:pose([1,0,0],[.12,-.96,-.38,-.06]),
    RightUpperLeg:pose([1,0,0],[.12,.22,.08,0]),Chest:pose([1,0,0],[.12,-.22,-.08,0])}},
  {name:'Arty_Kick_Right',duration:.82,loop:false,poses:{
    RightUpperLeg:pose([1,0,0],[-.18,-1.08,-.72,-.12]),RightLowerLeg:pose([1,0,0],[.12,-.96,-.38,-.06]),
    LeftUpperLeg:pose([1,0,0],[.12,.22,.08,0]),Chest:pose([1,0,0],[.12,-.22,-.08,0])}},
  {name:'Arty_Guard',duration:.56,loop:false,poses:{
    LeftUpperArm:pose([0,0,1],[-.7,-.9,-.9,-.7]),LeftForearm:pose([1,0,0],[-.32,-.72,-.72,-.62]),
    RightUpperArm:pose([0,0,1],[.7,.9,.9,.7]),RightForearm:pose([1,0,0],[-.32,-.72,-.72,-.62]),
    Chest:pose([1,0,0],[-.08,-.14,-.12,-.08])}}
];
g.animations=[];
for(const clip of clips){
  const times=timeFractions.map(t=>t*clip.duration),timeView=appendBytes(floatBytes(times));
  const input=addAccessor(timeView,5126,'SCALAR',times.length,[0],[clip.duration]);
  const samplers=[],channels=[];
  for(const [boneName,spec] of Object.entries(clip.poses)){
    const bone=byBone.get(boneName);if(bone===undefined)throw new Error('Animation targets missing custom bone: '+boneName);
    const values=[];
    for(let key=0;key<timeFractions.length;key++){
      const angle=key===0||key===5?0:(spec.angles[key-1]||0);
      let q=quatAxis(spec.axis,angle);
      if(spec.secondaryAxis){const secondary=quatAxis(spec.secondaryAxis,key===0||key===5?0:(spec.secondaryAngles?.[key-1]||0));q=quatMultiply(q,secondary);}
      // glTF rotation tracks are absolute local rotations, so preserve the
      // oriented rest frame before applying the authored motion delta.
      const rest=boneLocalRotations[bone];
      q=quatMultiply([rest.x,rest.y,rest.z,rest.w],q);
      const length=Math.hypot(...q)||1;values.push(...q.map(v=>v/length));
    }
    const outputView=appendBytes(floatBytes(values)),output=addAccessor(outputView,5126,'VEC4',timeFractions.length);
    const sampler=samplers.length;samplers.push({input,output,interpolation:'LINEAR'});
    channels.push({sampler,target:{node:jointNodeIndices[bone],path:'rotation'}});
  }
  g.animations.push({name:clip.name,samplers,channels,extras:{style:'original Vega-inspired Arty full-body motion',loop:clip.loop}});
}
g.buffers[0].byteLength=bin.length;
g.asset.extras={...(g.asset.extras||{}),artyV4CustomRig:{
  source:sourcePath,rigCreatedFromScratch:true,donorRigUsed:false,donorAnimationsUsed:false,
  boneCount:boneDefs.length,bones:boneDefs.map(def=>def[0]),
  rigCalibration:'body-centered mesh space; anatomically oriented bone frames keep local +Z facing character-forward and local +X aligned to the limb flexion plane',
  skinWeighting:'nearest four anatomically constrained outgoing bone segments; each segment is weighted to its proximal controlling joint with smooth influence across shoulder, hip, elbow and knee seams',
  skinWeightSegmentBindings:[...segmentBindings.map(([parent,child,group])=>({joint:parent,child,group})),...terminalBindings.map(([joint,parent,group])=>({joint,child:'terminal',group}))],
  meshHeight:H,meshBounds,clips:g.animations.map(clip=>clip.name),animationTracks:g.animations.reduce((sum,clip)=>sum+clip.channels.length,0)
}};
writeGlb(outputPath,g,bin);
const report={output:outputPath,bytes:fs.statSync(outputPath).size,vertices:vertices.length,triangles:indices.length/3,
  rigCreatedFromScratch:true,donorRigUsed:false,bones:boneDefs.map(def=>def[0]),clips:g.animations.map(clip=>({name:clip.name,tracks:clip.channels.length})),
  meshHeight:+span[1].toFixed(4),meshWidth:+span[0].toFixed(4),meshDepth:+span[2].toFixed(4)};
console.log(JSON.stringify(report,null,2));
