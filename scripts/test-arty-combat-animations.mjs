import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createArtyCombatAnimations } from '../src/artyCombatAnimations.js';

// Build the actual bone hierarchy declared by the uploaded Arty GLB.
const file=fs.readFileSync('public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb');
assert.equal(file.toString('utf8',0,4),'glTF','Arty hero asset must be a GLB');
const jsonLength=file.readUInt32LE(12);
const gltf=JSON.parse(file.toString('utf8',20,20+jsonLength));
const nodes=gltf.nodes||[];
const bones=nodes.map((node,index)=>({node,index})).filter(({node,index})=>
  node.name&&(node.skin!==undefined||(gltf.skins||[]).some(skin=>skin.joints.includes(index)))
);
const boneByIndex=new Map();
for(const {node,index} of bones){const bone=new THREE.Bone();bone.name=node.name;boneByIndex.set(index,bone);}
for(const {node,index} of bones){
  const parent=boneByIndex.get(index);
  for(const childIndex of node.children||[]){const child=boneByIndex.get(childIndex);if(child)parent.add(child);}
}
const root=new THREE.Group();
for(const {index} of bones){
  const parentIndex=bones.find(({node})=>(node.children||[]).includes(index))?.index;
  if(parentIndex===undefined)root.add(boneByIndex.get(index));
}
const actualBoneNames=new Set([...boneByIndex.values()].map(bone=>bone.name));
for(const name of ['Chest','Head','LeftUpperArm','LeftForearm','RightUpperArm','RightForearm','LeftUpperLeg','LeftLowerLeg','RightUpperLeg','RightLowerLeg']){
  assert.ok(actualBoneNames.has(name),'uploaded Arty GLB missing expected bone: '+name);
}
const result=createArtyCombatAnimations(THREE,root);
for(const key of ['punchLeft','punchRight','punchHookRight','kickLeft','kickRight','kick','block','hit']){
  const clip=result.actions[key];
  assert.ok(clip,key+' clip should be generated');
  assert.ok(clip.tracks.length>=4,key+' should animate multiple body bones');
  for(const track of clip.tracks){
    assert.ok(track.times.length>=6,key+' should include wind-up, strike and recovery');
    assert.ok(actualBoneNames.has(track.name.split('.')[0]),'track must bind to actual uploaded Arty bone: '+track.name);
    assert.ok(Array.from(track.values).every(Number.isFinite));
  }
}
assert.equal(result.report.unresolvedTracks.length,0,'all combat tracks must resolve to uploaded Arty rig');
assert.equal(result.report.ready,true,'combat animation report must be ready');
const mixer=new THREE.AnimationMixer(root);
const action=mixer.clipAction(result.actions.punchLeft).setLoop(THREE.LoopOnce,1).play();
mixer.update(.3);
assert.ok([...boneByIndex.values()].some(bone=>Math.abs(bone.quaternion.x)>1e-4||Math.abs(bone.quaternion.y)>1e-4||Math.abs(bone.quaternion.z)>1e-4),'mixer must visibly rotate real rig bones');
assert.ok(action.isRunning());
console.log('Arty combat animation tests passed against the uploaded GLB rig.');
