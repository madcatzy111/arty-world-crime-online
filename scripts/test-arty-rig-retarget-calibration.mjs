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

const hips = addBone(target,'Hips',[0,1,0],[0,1.1,0]);
addBone(target,'Chest',[0,1.35,0],[0,1.5,0]);
addTargetChain('LeftShoulder','LeftUpperArm',[0,1.48,0],[-.12,1.48,0]);
addTargetChain('LeftUpperArm','LeftForearm',[-.12,1.48,0],[-.42,1.48,0]);
addTargetChain('LeftForearm','LeftHand',[-.42,1.48,0],[-.58,1.48,0]);
addTargetChain('RightShoulder','RightUpperArm',[0,1.48,0],[.12,1.48,0]);
addTargetChain('RightUpperArm','RightForearm',[.12,1.48,0],[.42,1.48,0]);
addTargetChain('RightForearm','RightHand',[.42,1.48,0],[.58,1.48,0]);
addTargetChain('LeftUpperLeg','LeftLowerLeg',[-.1,1,0],[-.1,.55,0]);
addTargetChain('LeftLowerLeg','LeftFoot',[-.1,.55,0],[-.1,.1,.02]);
addTargetChain('RightUpperLeg','RightLowerLeg',[.1,1,0],[.1,.55,0]);
addTargetChain('RightLowerLeg','RightFoot',[.1,.55,0],[.1,.1,.02]);

function sourceBone(name) { const bone=new THREE.Bone();bone.name=name;source.add(bone); }
[
  'mixamorig:Hips','mixamorig:Spine','mixamorig:Spine2','mixamorig:LeftShoulder',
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
