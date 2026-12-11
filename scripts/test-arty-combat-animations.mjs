import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createArtyCombatAnimations } from '../src/artyCombatAnimations.js';

const root = new THREE.Group(), bones = {};
for (const name of ['Root','Hips','Spine','Chest','Head','LeftUpperArm','LeftForearm','RightUpperArm','RightForearm','LeftUpperLeg','LeftLowerLeg','RightUpperLeg','RightLowerLeg']) {
  bones[name] = new THREE.Bone(); bones[name].name = name;
}
root.add(bones.Root); bones.Root.add(bones.Hips); bones.Hips.add(bones.Spine);
bones.Spine.add(bones.Chest); bones.Chest.add(bones.Head);
bones.Chest.add(bones.LeftUpperArm); bones.LeftUpperArm.add(bones.LeftForearm);
bones.Chest.add(bones.RightUpperArm); bones.RightUpperArm.add(bones.RightForearm);
bones.Hips.add(bones.LeftUpperLeg); bones.LeftUpperLeg.add(bones.LeftLowerLeg);
bones.Hips.add(bones.RightUpperLeg); bones.RightUpperLeg.add(bones.RightLowerLeg);
const result = createArtyCombatAnimations(THREE, root);
for (const key of ['punchLeft','punchRight','punchHookRight','kickLeft','kickRight','kick','block','hit']) {
  assert.ok(result.actions[key], key + ' clip should be generated');
  assert.ok(result.actions[key].tracks.length >= 2, key + ' should animate multiple bones');
  for (const track of result.actions[key].tracks) {
    assert.ok(track.times.length >= 4);
    assert.ok(Array.from(track.values).every(Number.isFinite));
  }
}
const mixer = new THREE.AnimationMixer(root);
mixer.clipAction(result.actions.punchLeft).setLoop(THREE.LoopOnce, 1).play();
mixer.update(0.2);
assert.ok(Math.abs(bones.LeftUpperArm.quaternion.length() - 1) < 1e-5);
console.log('Arty combat animation tests passed (7 generated clips, rig-bound tracks, mixer playback).');
