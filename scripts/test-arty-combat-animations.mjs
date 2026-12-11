import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createArtyCombatAnimations } from '../src/artyCombatAnimations.js';

// Test the exact generated player artifact consumed by the game runtime,
// not the donor rig GLB or a flat list of detached test bones.
const file=fs.readFileSync('public/assets/models/characters/ArtyBentley_V4_Rigged.glb');
assert.equal(file.toString('utf8',0,4),'glTF','generated Arty V4 player asset must be a GLB');
assert.equal(file.readUInt32LE(4),2,'generated player asset must use GLB 2.0');
assert.equal(file.readUInt32LE(8),file.length,'generated player asset length must be valid');
const jsonLength=file.readUInt32LE(12);
const gltf=JSON.parse(file.toString('utf8',20,20+jsonLength).replace(/\\0+$/g,'').trim());
const skin=gltf.skins?.[0];
assert.ok(skin&&skin.joints?.length>=20,'generated player must preserve the humanoid rig');
assert.equal(skin.joints.length,24,'Arty runtime rig should preserve all 24 authored joints');
assert.equal(gltf.meshes?.length,1,'only the uploaded Arty hero mesh may be visible');
const meshNodeIndex=(gltf.nodes||[]).findIndex(node=>node.name==='ArtyBentley_V4_SkinnedMesh');
assert.ok(meshNodeIndex>=0,'generated uploaded Arty mesh node must exist');
const meshNode=gltf.nodes[meshNodeIndex];
assert.equal(meshNode.skin,0,'uploaded Arty mesh must be bound to the Arty humanoid skin');
const primitive=gltf.meshes?.[meshNode.mesh]?.primitives?.[0];
assert.ok(primitive?.attributes?.POSITION!==undefined,'uploaded Arty geometry must be present');
for(const attribute of ['JOINTS_0','WEIGHTS_0','NORMAL','TEXCOORD_0']){
  assert.ok(primitive.attributes?.[attribute]!==undefined,'uploaded Arty mesh missing '+attribute);
}

// Audit actual vertex data in the generated GLB, not just the presence of
// JOINTS_0/WEIGHTS_0 accessor names. Every vertex must have four valid,
// normalized influences and the scaled geometry must match the bind rig.
const binStart=20+jsonLength+8;
const readAccessor=(index)=>{
  const accessor=gltf.accessors[index],view=gltf.bufferViews[accessor.bufferView];
  const componentCount={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[accessor.type];
  const componentSize={5121:1,5123:2,5125:4,5126:4}[accessor.componentType];
  const stride=view.byteStride||componentCount*componentSize;
  const offset=binStart+(view.byteOffset||0)+(accessor.byteOffset||0);
  return Array.from({length:accessor.count},(_,i)=>Array.from({length:componentCount},(_,k)=>{
    const p=offset+i*stride+k*componentSize;
    return accessor.componentType===5126?file.readFloatLE(p):
      accessor.componentType===5125?file.readUInt32LE(p):
      accessor.componentType===5123?file.readUInt16LE(p):file.readUInt8(p);
  }));
};
const jointRows=readAccessor(primitive.attributes.JOINTS_0);
const weightRows=readAccessor(primitive.attributes.WEIGHTS_0);
const positionRows=readAccessor(primitive.attributes.POSITION);
assert.equal(jointRows.length,weightRows.length,'every Arty vertex must have matching joint and weight rows');
assert.equal(positionRows.length,jointRows.length,'every Arty vertex must remain in the skinned position buffer');
const rigMeta=gltf.asset?.extras?.artyV4CustomRig;
const segmentBindings=rigMeta?.skinWeightSegmentBindings||[];
for(const [joint,child] of [
  ['LeftShoulder','LeftUpperArm'],['LeftUpperArm','LeftForearm'],['LeftForearm','LeftHand'],
  ['RightShoulder','RightUpperArm'],['RightUpperArm','RightForearm'],['RightForearm','RightHand'],
  ['Hips','LeftUpperLeg'],['LeftUpperLeg','LeftLowerLeg'],['LeftLowerLeg','LeftFoot'],
  ['Hips','RightUpperLeg'],['RightUpperLeg','RightLowerLeg'],['RightLowerLeg','RightFoot']
]){
  assert.ok(segmentBindings.some(binding=>binding.joint===joint&&binding.child===child),
    'skin weights must follow the proximal controlling bone for segment '+joint+' -> '+child);
}
const influenceCounts=new Array(skin.joints.length).fill(0);
for(let i=0;i<jointRows.length;i++){
  assert.equal(jointRows[i].length,4,'each vertex must use four bone influences');
  assert.ok(jointRows[i].every(index=>Number.isInteger(index)&&index>=0&&index<skin.joints.length),
    'vertex '+i+' references a bone outside the Arty skin');
  assert.ok(weightRows[i].every(weight=>Number.isFinite(weight)&&weight>=0),
    'vertex '+i+' has an invalid skin weight');
  assert.ok(Math.abs(weightRows[i].reduce((sum,weight)=>sum+weight,0)-1)<1e-4,
    'vertex '+i+' skin weights must sum to one');
  jointRows[i].forEach((joint,slot)=>{if(weightRows[i][slot]>1e-5)influenceCounts[joint]++;});
}
for(const name of ['LeftShoulder','LeftUpperArm','LeftForearm','LeftHand','RightShoulder','RightUpperArm','RightForearm','RightHand','LeftUpperLeg','LeftLowerLeg','RightUpperLeg','RightLowerLeg']){
  const index=skin.joints.findIndex(jointIndex=>gltf.nodes[jointIndex]?.name===name);
  assert.ok(index>=0,'critical weighted joint missing: '+name);
  assert.ok(influenceCounts[index]>0,'critical joint must receive actual mesh vertex weights: '+name);
}
const positionBounds=[0,1,2].map(axis=>[
  Math.min(...positionRows.map(row=>row[axis])),
  Math.max(...positionRows.map(row=>row[axis]))
]);
assert.ok(Math.abs((positionBounds[1][1]-positionBounds[1][0])-1.68)<1e-3,
  'Arty bind mesh must be normalized to the target 1.68m height');
assert.ok(positionBounds[1][0]>=-1e-4,'Arty bind mesh feet must be aligned to ground level');

const scene=gltf.scenes?.[gltf.scene||0];
const parentOf=new Map();
(gltf.nodes||[]).forEach((node,index)=>(node.children||[]).forEach(child=>parentOf.set(child,index)));
const reachable=new Set();
const visit=index=>{if(reachable.has(index))return;reachable.add(index);for(const child of gltf.nodes[index]?.children||[])visit(child);};
for(const rootIndex of scene?.nodes||[])visit(rootIndex);
assert.ok(reachable.has(meshNodeIndex),'uploaded Arty mesh must be attached to the active scene');
assert.ok(skin.joints.every(index=>reachable.has(index)),'every custom Arty joint must be reachable from the active scene');
assert.ok(Number.isInteger(skin.skeleton)&&reachable.has(skin.skeleton),'custom rig root must be reachable from the active scene');
assert.equal(gltf.nodes[skin.skeleton]?.name,'Arty_Root','the new custom rig must have its own Arty root bone');
assert.equal(gltf.asset?.extras?.artyV4CustomRig?.rigCreatedFromScratch,true,'the output must be authored with a new rig, not donor skeleton transfer');
assert.equal(gltf.asset?.extras?.artyV4CustomRig?.donorRigUsed,false,'no legacy donor rig may be embedded');
assert.equal(gltf.asset?.extras?.artyV4CustomRig?.donorAnimationsUsed,false,'no donor animation curves may be embedded');

const jointNames=skin.joints.map(index=>gltf.nodes?.[index]?.name||'');
for(const name of [
  'LeftShoulder','LeftUpperArm','LeftForearm','LeftHand',
  'RightShoulder','RightUpperArm','RightForearm','RightHand',
  'LeftUpperLeg','LeftLowerLeg','LeftFoot',
  'RightUpperLeg','RightLowerLeg','RightFoot'
]){
  assert.ok(jointNames.includes(name),'uploaded Arty rig missing anatomical joint '+name);
}
const nativeNames=(gltf.animations||[]).map(clip=>clip.name||'');
assert.ok(nativeNames.length>=12,'custom Arty GLB must contain original locomotion and combat clips');
for(const clip of gltf.animations||[]){
  assert.ok(clip.channels?.length>=2,'custom Arty clip must animate multiple bones: '+clip.name);
  for(const channel of clip.channels){
    assert.ok(skin.joints.includes(channel.target?.node),'custom Arty animation must target a bone in the new skeleton: '+clip.name);
    assert.equal(channel.target?.path,'rotation','custom Arty animation should rotate anatomical joints');
    const sampler=clip.samplers?.[channel.sampler];
    assert.ok(sampler&&gltf.accessors[sampler.input]?.count>=6&&gltf.accessors[sampler.output]?.type==='VEC4',
      'custom Arty animation sampler must contain quaternion keyframes: '+clip.name);
  }
}
for(const name of ['Arty_Idle','Arty_Walk','Arty_Run','Arty_Jump','Arty_Crouch','Arty_Aim','Arty_Ride']){
  assert.ok(nativeNames.includes(name),'native Arty animation clip missing: '+name);
}
for(const clip of gltf.animations||[]){
  assert.ok(clip.channels?.length>0,'native clip has no animation channels: '+clip.name);
  for(const channel of clip.channels){
    assert.ok(Number.isInteger(channel.target?.node)&&gltf.nodes[channel.target.node],
      'native clip has an invalid target node: '+clip.name);
  }
}

// Rebuild the actual GLTF node hierarchy so AnimationMixer binding is tested
// against the same bone names and parent/child structure used by the runtime.
const jointIndexSet=new Set(skin.joints);
const objects=(gltf.nodes||[]).map((node,index)=>{
  const object=jointIndexSet.has(index)?new THREE.Bone():new THREE.Group();
  object.name=node.name||'gltf-node-'+index;
  object.userData.gltfNodeIndex=index;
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
const hasParent=new Set();
(gltf.nodes||[]).forEach((node,index)=>{
  for(const child of node.children||[]){
    assert.ok(objects[child],'GLTF hierarchy references a missing node');
    objects[index].add(objects[child]);
    hasParent.add(child);
  }
});
const root=new THREE.Group();
for(const index of scene.nodes||[]){
  if(!hasParent.has(index))root.add(objects[index]);
}
const boneObjects=skin.joints.map(index=>objects[index]);
assert.ok(boneObjects.every(bone=>bone.isBone),'all skin joints must be represented by real THREE.Bone objects');

// Regression test for the uploaded Arty straight-arm bind pose: each upper
// arm/forearm must have its local bend axis perpendicular to the limb segment.
// Without oriented local bone frames, rotating around local X only spins along
// the straight upper arm and the elbow appears to move while the shoulder does not.
root.updateMatrixWorld(true);
const boneByName=new Map(boneObjects.map(bone=>[bone.name,bone]));
for(const [parentName,childName] of [
  ['LeftShoulder','LeftUpperArm'],['LeftUpperArm','LeftForearm'],['LeftForearm','LeftHand'],
  ['RightShoulder','RightUpperArm'],['RightUpperArm','RightForearm'],['RightForearm','RightHand'],
  ['LeftUpperLeg','LeftLowerLeg'],['RightUpperLeg','RightLowerLeg']
]){
  const parent=boneByName.get(parentName),child=boneByName.get(childName);
  assert.ok(parent&&child,'oriented limb chain missing '+parentName+' -> '+childName);
  const from=parent.getWorldPosition(new THREE.Vector3());
  const to=child.getWorldPosition(new THREE.Vector3());
  const segment=to.sub(from).normalize();
  const localBendAxis=new THREE.Vector3(1,0,0).applyQuaternion(parent.getWorldQuaternion(new THREE.Quaternion())).normalize();
  assert.ok(Math.abs(localBendAxis.dot(segment))<.08,
    parentName+' local bend axis must be perpendicular to the limb segment; otherwise the joint spins instead of bending');
  const forwardAxis=new THREE.Vector3(0,0,1).applyQuaternion(parent.getWorldQuaternion(new THREE.Quaternion())).normalize();
  assert.ok(forwardAxis.z>.90,
    parentName+' local forward axis must remain aligned with the character front so elbow/knee flexion stays in the anatomical plane');
  if(/Shoulder|UpperArm|Forearm/.test(parentName)){
    assert.ok(Math.abs(localBendAxis.y)>.90,
      parentName+' arm flexion axis must be near vertical, not world-up/down misaligned along the arm');
  }else{
    assert.ok(Math.abs(localBendAxis.x)>.90,
      parentName+' leg flexion axis must be lateral so the knee bends in the forward/back plane');
  }
}
const result=createArtyCombatAnimations(THREE,root);
for(const key of ['idle','walk','run','jump','land','punchLeft','punchRight','punchHookLeft','punchHookRight','punchDouble','combat','kickLeft','kickRight','kick','block','hit']){
  const clip=result.actions[key];
  assert.ok(clip,key+' clip should be generated on the uploaded Arty rig');
  assert.ok(clip.tracks.length>=3,key+' should animate multiple body bones');
  for(const track of clip.tracks){
    assert.ok(track.times.length>=6,key+' should include anticipation, action and recovery');
    assert.ok(boneObjects.some(bone=>bone.name===track.name.split('.')[0]),
      'animation track must bind to an actual uploaded Arty joint: '+track.name);
    assert.ok(Array.from(track.values).every(Number.isFinite));
  }
}
assert.equal(result.report.unresolvedTracks.length,0,'all combat tracks must resolve to uploaded Arty bones');
assert.equal(result.report.ready,true,'Vega-style compatible Arty motion set must be ready');

const restBoneQuaternions=new Map(boneObjects.map(bone=>[bone.name,bone.quaternion.clone()]));
const restoreBindPose=()=>{
  for(const bone of boneObjects)bone.quaternion.copy(restBoneQuaternions.get(bone.name));
  root.updateMatrixWorld(true);
};
const mixer=new THREE.AnimationMixer(root);
const changedBy=(key,seconds)=>{
  mixer.stopAllAction();
  const before=new Map(boneObjects.map(bone=>[bone.name,bone.quaternion.clone()]));
  const action=mixer.clipAction(result.actions[key]).setLoop(THREE.LoopOnce,1).play();
  mixer.update(seconds);
  const changed=boneObjects.filter(bone=>1-Math.abs(bone.quaternion.dot(before.get(bone.name)))>1e-5).map(bone=>bone.name);
  assert.ok(action.isRunning(),key+' action must be active in AnimationMixer');
  return changed;
};
const walkChanged=changedBy('walk',.24);
assert.ok(walkChanged.some(name=>/UpperLeg|LowerLeg/.test(name)),'walk must move the actual Arty legs');
// Confirm mirrored arm frames create opposite world-space swing, not both
// arms sweeping in the same direction (a previous sign error caused this).
const armSwingSign=(name)=>{
  mixer.stopAllAction();
  restoreBindPose();
  const arm=boneByName.get(name);
  const beforeLocal=arm.quaternion.clone();
  const beforeWorld=arm.getWorldQuaternion(new THREE.Quaternion());
  mixer.clipAction(result.actions.walk).play();
  mixer.update(.24);
  const delta=beforeLocal.clone().invert().multiply(arm.quaternion).normalize();
  const angle=2*Math.acos(Math.max(-1,Math.min(1,delta.w)));
  const axis=new THREE.Vector3(delta.x,delta.y,delta.z).normalize().applyQuaternion(beforeWorld);
  return Math.sign(angle*axis.y);
};
const leftArmSwing=armSwingSign('LeftUpperArm');
const rightArmSwing=armSwingSign('RightUpperArm');
assert.ok(leftArmSwing!==0&&rightArmSwing!==0&&leftArmSwing===-rightArmSwing,
  'walk must swing Arty left/right arms in opposite world-space directions');
const jumpArmLift=(name)=>{
  mixer.stopAllAction();
  restoreBindPose();
  const arm=boneByName.get(name);
  const beforeLocal=arm.quaternion.clone();
  const beforeWorld=arm.getWorldQuaternion(new THREE.Quaternion());
  mixer.clipAction(result.actions.jump).play();
  mixer.update(.27);
  const delta=beforeLocal.clone().invert().multiply(arm.quaternion).normalize();
  const angle=2*Math.acos(Math.max(-1,Math.min(1,delta.w)));
  const axis=new THREE.Vector3(delta.x,delta.y,delta.z).normalize().applyQuaternion(beforeWorld);
  return Math.sign(angle*axis.z);
};
const leftJumpArm=jumpArmLift('LeftUpperArm');
const rightJumpArm=jumpArmLift('RightUpperArm');
assert.ok(leftJumpArm!==0&&rightJumpArm!==0&&leftJumpArm===-rightJumpArm,
  'jump must raise both Arty arms symmetrically using mirrored local rotations');
const punchChanged=changedBy('punchLeft',.3);
assert.ok(punchChanged.some(name=>/Left(Shoulder|UpperArm|Forearm|Hand)/.test(name)),
  'left punch must rotate the actual Arty shoulder/arm/forearm/hand chain');
const doublePunchChanged=changedBy('punchDouble',.3);
assert.ok(doublePunchChanged.some(name=>/Left(UpperArm|Forearm)/.test(name))&&
  doublePunchChanged.some(name=>/Right(UpperArm|Forearm)/.test(name)),
  'double punch must move both Arty arm and elbow chains');
const combatChanged=changedBy('combat',.3);
assert.ok(combatChanged.some(name=>/Left(UpperArm|Forearm)/.test(name))&&
  combatChanged.some(name=>/Right(UpperArm|Forearm)/.test(name)),
  'unarmed combat guard must raise both Arty arms and bend both elbows');
const kickChanged=changedBy('kickRight',.3);
assert.ok(kickChanged.some(name=>/Right(UpperLeg|LowerLeg|Foot)/.test(name)),
  'right kick must rotate the actual Arty hip/leg/foot chain');

// Directional checks: movement of the actual child joints must match Arty's
// forward (+Z) and upward (+Y) axes. Previous tests only checked that joints
// rotated, so a backwards punch or backward-bending jump still passed.
const childDelta=(actionKey,parentName,childName,time)=>{
  mixer.stopAllAction();
  restoreBindPose();
  root.updateMatrixWorld(true);
  const child=boneByName.get(childName);
  const before=child.getWorldPosition(new THREE.Vector3());
  const action=mixer.clipAction(result.actions[actionKey]).setLoop(THREE.LoopOnce,1).play();
  mixer.update(time);
  root.updateMatrixWorld(true);
  const after=child.getWorldPosition(new THREE.Vector3());
  assert.ok(action.isRunning(),actionKey+' directional sample must be active');
  return after.sub(before);
};
for(const [side] of [['Left'],['Right']]){
  const kneeDelta=childDelta('jump',side+'UpperLeg',side+'LowerLeg',.27);
  assert.ok(kneeDelta.z>0.015,side+' jump knee must bend forward, not backward');
  const armDelta=childDelta('jump',side+'UpperArm',side+'Forearm',.27);
  assert.ok(armDelta.y>0.015,side+' jump arm must lift upward');
  const punchDelta=childDelta(side==='Left'?'punchLeft':'punchRight',
    side+'UpperArm',side+'Forearm',.27);
  assert.ok(punchDelta.z>0.015,side+' straight punch must drive the forearm forward (+Z)');
  const kickDelta=childDelta(side==='Left'?'kickLeft':'kickRight',
    side+'UpperLeg',side+'LowerLeg',.27);
  assert.ok(kickDelta.z>0.015,side+' front kick must drive the knee forward (+Z)');
}
const leftWalkKnee=childDelta('walk','LeftUpperLeg','LeftLowerLeg',.24);
const rightWalkKnee=childDelta('walk','RightUpperLeg','RightLowerLeg',.24);
assert.ok(leftWalkKnee.z*rightWalkKnee.z<0,
  'walk must alternate forward/back leg swing rather than moving both legs together');


// Verify that the actual skinned surface deforms, not merely that detached bone
// quaternions change. Earlier tests could pass while a bind-matrix mismatch left
// the rendered Arty mesh visually frozen.
restoreBindPose();
root.updateMatrixWorld(true);
const geometry=new THREE.BufferGeometry();
geometry.setAttribute('position',new THREE.Float32BufferAttribute(positionRows.flat(),3));
geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(jointRows.flat(),4));
geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weightRows.flat(),4));
if(primitive.indices!==undefined)geometry.setIndex(readAccessor(primitive.indices).flat());
const skinnedMesh=new THREE.SkinnedMesh(geometry,new THREE.MeshBasicMaterial());
objects[meshNodeIndex].add(skinnedMesh);
root.updateMatrixWorld(true);
const inverseBindMatrices=readAccessor(skin.inverseBindMatrices).map(row=>new THREE.Matrix4().fromArray(row));
const skeleton=new THREE.Skeleton(boneObjects,inverseBindMatrices);
skinnedMesh.bind(skeleton,skinnedMesh.matrixWorld.clone());
root.updateMatrixWorld(true);
skeleton.update();
const beforeSurface=Array.from({length:positionRows.length},(_,i)=>skinnedMesh.getVertexPosition(i,new THREE.Vector3()).clone());
mixer.stopAllAction();
const surfaceWalk=mixer.clipAction(result.actions.walk).setLoop(THREE.LoopRepeat,Infinity).play();
mixer.update(.24);
root.updateMatrixWorld(true);
skeleton.update();
const deformedVertices=beforeSurface.reduce((count,before,i)=>{
  const after=skinnedMesh.getVertexPosition(i,new THREE.Vector3());
  return count+(before.distanceTo(after)>1e-5?1:0);
},0);
assert.ok(surfaceWalk.isRunning(),'walk action must remain active on the real skinned mesh');
assert.ok(deformedVertices>Math.max(8,positionRows.length*.002),
  'walk must visibly deform uploaded Arty mesh vertices; bone-only movement is not sufficient');
console.log(JSON.stringify({
  result:'passed',
  visibleMesh:gltf.meshes[0].name,
  joints:skin.joints.length,
  nativeClips:nativeNames,
  generatedClips:result.report.created.map(item=>item.name),
  walkChanged,punchChanged,kickChanged
},null,2));
