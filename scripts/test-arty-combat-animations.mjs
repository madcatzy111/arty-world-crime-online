import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createArtyCombatAnimations } from '../src/artyCombatAnimations.js';

const file=fs.readFileSync('public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb');
assert.equal(file.toString('utf8',0,4),'glTF','Arty hero asset must be a GLB');
const jsonLength=file.readUInt32LE(12);
const gltf=JSON.parse(file.toString('utf8',20,20+jsonLength));
const jointIndices=new Set((gltf.skins||[]).flatMap(skin=>skin.joints||[]));
const bones=(gltf.nodes||[]).map((node,index)=>({node,index})).filter(({node,index})=>node.name&&jointIndices.has(index));
assert.ok(bones.length>=12,'uploaded Arty GLB must contain a usable humanoid skeleton');

const root=new THREE.Group();
const boneObjects=[];
for(const {node} of bones){const bone=new THREE.Bone();bone.name=node.name;root.add(bone);boneObjects.push(bone);}
const names=new Set(boneObjects.map(bone=>bone.name.toLowerCase().replace(/[^a-z0-9]/g,'')));
const hasAny=aliases=>aliases.some(name=>names.has(name.toLowerCase().replace(/[^a-z0-9]/g,'')));
for(const [role,aliases] of Object.entries({
  head:['Head','mixamorigHead'],
  chest:['Chest','UpperChest','Spine2','mixamorigSpine2'],
  leftArm:['LeftUpperArm','LeftArm','mixamorigLeftArm'],
  rightArm:['RightUpperArm','RightArm','mixamorigRightArm'],
  leftForearm:['LeftForearm','LeftLowerArm','mixamorigLeftForeArm'],
  rightForearm:['RightForearm','RightLowerArm','mixamorigRightForeArm']
})) assert.ok(hasAny(aliases),'uploaded Arty GLB missing compatible '+role+' bone');

const result=createArtyCombatAnimations(THREE,root);
for(const key of ['idle','walk','run','jump','land','punchLeft','punchRight','punchHookRight','kickLeft','kickRight','kick','block','hit']){
  const clip=result.actions[key];
  assert.ok(clip,key+' clip should be generated');
  assert.ok(clip.tracks.length>=3,key+' should animate multiple body bones');
  for(const track of clip.tracks){
    assert.ok(track.times.length>=6,key+' should include wind-up, strike and recovery');
    assert.ok(names.has(track.name.split('.')[0].toLowerCase().replace(/[^a-z0-9]/g,'')),'track must bind to an actual uploaded Arty bone: '+track.name);
    assert.ok(Array.from(track.values).every(Number.isFinite));
  }
}
assert.equal(result.report.unresolvedTracks.length,0,'all combat tracks must resolve to uploaded Arty rig');
assert.equal(result.report.ready,true,'combat animation report must be ready');
const mixer=new THREE.AnimationMixer(root);
const before=boneObjects.map(bone=>bone.quaternion.clone());
const action=mixer.clipAction(result.actions.punchLeft).setLoop(THREE.LoopOnce,1).play();
mixer.update(.3);
assert.ok(boneObjects.some((bone,index)=>1-Math.abs(bone.quaternion.dot(before[index]))>1e-5),'mixer must rotate actual rig bones');
assert.ok(action.isRunning());
console.log('Arty combat animation tests passed against the uploaded GLB rig.');
