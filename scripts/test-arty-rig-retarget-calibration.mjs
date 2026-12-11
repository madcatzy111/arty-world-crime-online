import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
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
  return {root,gltf};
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
console.log(JSON.stringify({
  synthetic:{ok:result.ok,mappedBones:result.mapping.length,validatedAxes:result.axes.length},
  actual:{ok:actual.ok,mappedBones:actual.mapping.length,validatedAxes:actual.axes.length,hip:actual.hip,sourceRigBones:actual.sourceBoneCount,targetRigBones:actual.targetBoneCount}
},null,2));
