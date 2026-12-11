import assert from 'node:assert/strict';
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
console.log(JSON.stringify({ok:result.ok,mappedBones:result.mapping.length,validatedAxes:result.axes.length,hip:result.hip},null,2));
