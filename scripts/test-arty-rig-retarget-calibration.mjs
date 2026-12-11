import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { retargetClip } from 'three/addons/utils/SkeletonUtils.js';
import { buildArtyRetargetCalibration } from '../src/artyRigRetarget.js';

const target = new THREE.Group();
target.name = 'ArtyBentley_TargetRig';
const source = new THREE.Group();
source.name = 'KinemIQ_SourceRig';

function addBone(parent, name, start, end) {
  const bone = new THREE.Bone();
  bone.name = name;
  bone.position.set(...start);
  const direction = new THREE.Vector3(...end).sub(new THREE.Vector3(...start)).normalize();
  const forward = new THREE.Vector3(0,0,1);
  const localZ = forward.clone().addScaledVector(direction,-forward.dot(direction)).normalize();
  const localX = new THREE.Vector3().crossVectors(direction,localZ).normalize();
  localZ.crossVectors(localX,direction).normalize();
  const frame = new THREE.Matrix4().makeBasis(localX,direction,localZ);
  bone.quaternion.setFromRotationMatrix(frame);
  parent.add(bone);
  return bone;
}
function addTargetChain(parentName, childName, start, end, parentBone=null) {
  const parent = addBone(parentBone || target,parentName,start,end);
  const child = new THREE.Bone();
  child.name = childName;
  const direction = new THREE.Vector3(...end).sub(new THREE.Vector3(...start));
  child.position.copy(direction.applyQuaternion(parent.quaternion.clone().invert()));
  parent.add(child);
  return parent;
}

// Build an Arty bind-pose rig whose bone-local +Y follows each segment.
[
  ['Hips',[0,1,0],[0,1.1,0]],['Spine',[0,1.1,0],[0,1.35,0]],
  ['Chest',[0,1.35,0],[0,1.48,0]],['Neck',[0,1.48,0],[0,1.6,0]],
  ['Head',[0,1.6,0],[0,1.72,0]],
  ['LeftShoulder',[0,1.48,0],[-.12,1.48,0]],
  ['LeftUpperArm',[-.12,1.48,0],[-.42,1.48,0]],
  ['LeftForearm',[-.42,1.48,0],[-.58,1.48,0]],
  ['LeftHand',[-.58,1.48,0],[-.64,1.48,0]],
  ['RightShoulder',[0,1.48,0],[.12,1.48,0]],
  ['RightUpperArm',[.12,1.48,0],[.42,1.48,0]],
  ['RightForearm',[.42,1.48,0],[.58,1.48,0]],
  ['RightHand',[.58,1.48,0],[.64,1.48,0]],
  ['LeftUpperLeg',[-.1,1,0],[-.1,.55,0]],
  ['LeftLowerLeg',[-.1,.55,0],[-.1,.1,.02]],
  ['LeftFoot',[-.1,.1,.02],[-.1,.08,.12]],
  ['RightUpperLeg',[.1,1,0],[.1,.55,0]],
  ['RightLowerLeg',[.1,.55,0],[.1,.1,.02]],
  ['RightFoot',[.1,.1,.02],[.1,.08,.12]]
].forEach(([name,start,end])=>addBone(target,name,start,end));

function sourceBone(name) { const bone=new THREE.Bone();bone.name=name;source.add(bone); }
[
  'mixamorig:Hips','mixamorig:Spine','mixamorig:Spine2','mixamorig:Neck','mixamorig:Head','mixamorig:LeftShoulder',
  'mixamorig:LeftArm','mixamorig:LeftForeArm','mixamorig:LeftHand',
  'mixamorig:RightShoulder','mixamorig:RightArm','mixamorig:RightForeArm','mixamorig:RightHand',
  'mixamorig:LeftUpLeg','mixamorig:LeftLeg','mixamorig:LeftFoot',
  'mixamorig:RightUpLeg','mixamorig:RightLeg','mixamorig:RightFoot'
].forEach(sourceBone);

target.rotation.y = 0.83; // Calibration must remain correct when the player faces a different world heading.
target.updateMatrixWorld(true);
source.updateMatrixWorld(true);
const result = buildArtyRetargetCalibration(THREE,target,source);
assert.equal(result.ok,true,'the Arty rig should pass anatomical axis calibration: '+JSON.stringify(result));
assert.equal(result.hip,'mixamorig:Hips','the target pelvis must map to the source pelvis');
assert.equal(result.names.LeftUpperArm,'mixamorig:LeftArm','left upper arm must map by anatomy');
assert.equal(result.names.RightForearm,'mixamorig:RightForeArm','right forearm must map by anatomy');
assert.equal(result.names.LeftUpperLeg,'mixamorig:LeftUpLeg','left thigh must map by anatomy');
assert.ok(result.axes.every(axis=>axis.segmentAlignment>=.92),'local +Y must follow each limb segment');
assert.ok(result.axes.every(axis=>axis.flexAxisAlignment>=.72),'local +X must match the intended flexion plane');
assert.ok(result.axes.every(axis=>axis.forwardAlignment>=.85),'local +Z must face Arty forward');
// Repeat the audit against the actual generated Arty GLB and the actual
// downloaded CC0 KinemIQ source rig used by the runtime retargeter.
function loadRigScene(file) {
  const data=fs.readFileSync(file);
  assert.equal(data.toString('utf8',0,4),'glTF','rig source must be a GLB: '+file);
  assert.equal(data.readUInt32LE(4),2,'rig source must use GLB 2.0: '+file);
  const jsonLength=data.readUInt32LE(12);
  const gltf=JSON.parse(data.toString('utf8',20,20+jsonLength).replace(/\\0+$/g,'').trim());
  const binHeader=20+jsonLength;
  assert.equal(data.toString('utf8',binHeader+4,binHeader+8),'BIN\\0','GLB binary chunk must exist');
  const binStart=binHeader+8;
  const readAccessor=index=>{
    const accessor=gltf.accessors[index],view=gltf.bufferViews[accessor.bufferView];
    const count={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[accessor.type];
    const size={5121:1,5123:2,5125:4,5126:4}[accessor.componentType];
    assert.ok(count&&size,'unsupported accessor in rig test');
    const stride=view.byteStride||count*size;
    const offset=binStart+(view.byteOffset||0)+(accessor.byteOffset||0);
    return Array.from({length:accessor.count},(_,row)=>Array.from({length:count},(_,col)=>{
      const at=offset+row*stride+col*size;
      if(accessor.componentType===5126)return data.readFloatLE(at);
      if(accessor.componentType===5123)return data.readUInt16LE(at);
      if(accessor.componentType===5121)return data.readUInt8(at);
      return data.readUInt32LE(at);
    }));
  };
  const jointIndices=new Set((gltf.skins||[]).flatMap(skin=>skin.joints||[]));
  assert.ok(jointIndices.size>=20,'GLB must contain a humanoid skeleton: '+file);
  const objects=gltf.nodes.map((node,index)=>{
    const object=jointIndices.has(index)?new THREE.Bone():new THREE.Group();
    object.name=node.name||('node_'+index);
    if(node.matrix){
      const matrix=new THREE.Matrix4().fromArray(node.matrix);
      matrix.decompose(object.position,object.quaternion,object.scale);
    }else{
      if(node.translation)object.position.fromArray(node.translation);
      if(node.rotation)object.quaternion.fromArray(node.rotation);
      if(node.scale)object.scale.fromArray(node.scale);
    }
    return object;
  });
  const parented=new Set();
  gltf.nodes.forEach((node,index)=>{
    for(const childIndex of node.children||[]){
      objects[index].add(objects[childIndex]);
      parented.add(childIndex);
    }
  });
  const root=new THREE.Group();
  const scene=gltf.scenes?.[gltf.scene||0];
  const roots=scene?.nodes||gltf.nodes.map((_,index)=>index).filter(index=>!parented.has(index));
  roots.forEach(index=>root.add(objects[index]));
  gltf.nodes.forEach((_,index)=>{if(!parented.has(index)&&!roots.includes(index))root.add(objects[index]);});
  root.updateMatrixWorld(true);
  const skinDef=gltf.skins?.[0];
  const bones=skinDef?.joints?.map(index=>objects[index])||[];
  const inverseBind=skinDef?.inverseBindMatrices!==undefined
    ?readAccessor(skinDef.inverseBindMatrices).map(values=>new THREE.Matrix4().fromArray(values))
    :[];
  const skeleton=new THREE.Skeleton(bones,inverseBind);
  const skinMesh=new THREE.SkinnedMesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial());
  skinMesh.name='RetargetCalibrationSkinnedMesh';
  root.add(skinMesh);
  skinMesh.bind(skeleton,new THREE.Matrix4());
  root.updateMatrixWorld(true);
  return {root,gltf,skeleton,skinMesh,objects,readAccessor};
}
const generatedArty=loadRigScene('public/assets/models/characters/ArtyBentley_V4_Rigged.glb');
const manifest=JSON.parse(fs.readFileSync('public/assets/animations/manifest.json','utf8'));
const kinemIQ=manifest.files?.find(entry=>entry.name==='KinemIQ_Mannequin');
assert.ok(kinemIQ?.file,'the runtime CC0 KinemIQ source rig must be present in the animation manifest');
const sourceRig=loadRigScene('public/assets/animations/cc0/'+kinemIQ.file);
const actual=buildArtyRetargetCalibration(THREE,generatedArty.root,sourceRig.root);
assert.equal(actual.ok,true,'actual Arty/KinemIQ rig calibration failed: '+JSON.stringify({
  reason:actual.reason,missing:actual.missing,invalidAxes:actual.invalidAxes,mapping:actual.mapping
}));
assert.ok(actual.mapping.length>=12,'actual source rig must map at least 12 anatomical joints');
assert.ok(actual.axes.length>=14&&actual.axes.every(axis=>axis.valid),
  'all actual Arty torso, arm and leg axes must pass calibration');

// Exercise Three.js SkeletonUtils with the actual GLB skeletons. This catches
// the prior runtime bug where scene Groups were passed instead of SkinnedMesh
// targets and source Skeleton objects, which made every imported clip fall back.
assert.ok(generatedArty.skinMesh.skeleton.bones.length>=20,'Arty retarget target must expose a real skin skeleton');
assert.ok(sourceRig.skeleton.bones.length>=20,'CC0 donor must expose a real source skeleton');
const sourceUpper=sourceRig.skeleton.bones.find(bone=>bone.name===actual.names.LeftUpperArm);
const sourceFore=sourceRig.skeleton.bones.find(bone=>bone.name===actual.names.LeftForearm);
assert.ok(sourceUpper&&sourceFore,'donor arm bones must resolve for the retarget test');
const q0=sourceUpper.quaternion.clone();
const q1=q0.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),.42));
const sourceClip=new THREE.AnimationClip('Arty_Retarget_Regression',.6,[
  new THREE.QuaternionKeyframeTrack(sourceUpper.name+'.quaternion',[0,.3,.6],[q0.x,q0.y,q0.z,q0.w,q1.x,q1.y,q1.z,q1.w,q0.x,q0.y,q0.z,q0.w]),
  new THREE.QuaternionKeyframeTrack(sourceFore.name+'.quaternion',[0,.3,.6],[q0.x,q0.y,q0.z,q0.w,q1.x,q1.y,q1.z,q1.w,q0.x,q0.y,q0.z,q0.w])
]);
const retargeted=retargetClip(generatedArty.skinMesh,sourceRig.skeleton,sourceClip,{
  hip:actual.hip,names:actual.names,useFirstFramePosition:true,
  preserveBoneMatrix:true,preserveBonePositions:true,scale:1
});
assert.ok(retargeted.tracks.length>=2,'SkeletonUtils must emit retargeted Arty bone tracks');
const normalizedTracks=retargeted.tracks.map(track=>{
  const match=track.name.match(/^\\.bones\\[([^\\]]+)\\]\\.(quaternion|position)$/);
  if(match)track.name=match[1]+'.'+match[2];
  return track;
});
assert.ok(normalizedTracks.some(track=>track.name==='LeftUpperArm.quaternion'),
  'retargeted track must bind directly to the Arty left upper-arm bone');
assert.ok(normalizedTracks.every(track=>Array.from(track.values).every(Number.isFinite)),
  'retargeted Arty keyframes must remain finite');

console.log(JSON.stringify({
  synthetic:{ok:result.ok,mappedBones:result.mapping.length,validatedAxes:result.axes.length},
  actual:{ok:actual.ok,mappedBones:actual.mapping.length,validatedAxes:actual.axes.length,hip:actual.hip,sourceRigBones:actual.sourceBoneCount,targetRigBones:actual.targetBoneCount}
},null,2));
