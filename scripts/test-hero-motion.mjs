import assert from 'node:assert/strict';
import { getLocomotionTimeScale, getHeroBodyLean, getChairThrowPose, resolveHeroBoneBindings, getPunchPose, getFirearmPose, getCrouchedWalkPose } from '../src/heroMotion.js';

assert.equal(getLocomotionTimeScale('idle', 1), 1);
assert.ok(getLocomotionTimeScale('walk', .8) > getLocomotionTimeScale('walk', .1));
assert.ok(getLocomotionTimeScale('run', 1, true) <= 1.48);
assert.ok(getLocomotionTimeScale('walk', 1) >= .72);
const neutral=getHeroBodyLean(0,0,false);
assert.ok(Math.abs(neutral.roll)<1e-12);
assert.ok(Math.abs(neutral.pitch)<1e-12);
const lean=getHeroBodyLean(1,1,false);
assert.ok(lean.roll<0 && lean.pitch>0);
const bounded=getHeroBodyLean(99,-99,false);
assert.ok(Math.abs(bounded.roll)<=.065 && Math.abs(bounded.pitch)<=.045);
const driving=getHeroBodyLean(1,1,true);
assert.equal(driving.pitch,0);
assert.ok(Math.abs(driving.roll)<=.035);
console.log('Hero secondary motion tests passed.');

const windup=getChairThrowPose(.09);
const release=getChairThrowPose(.29);
const follow=getChairThrowPose(.50);
const recovered=getChairThrowPose(.9);
assert.equal(windup.active,true);
assert.ok(windup.foreX>0);
assert.ok(release.release>0 && release.upperZ>0);
assert.ok(follow.upperX>0);
assert.equal(recovered.active,false);
assert.ok(Math.abs(release.upperZ)<1.5 && Math.abs(release.foreX)<1.2);
console.log('Chair throw pose tests passed.');

import { getHeroActionForInput, getWeaponJamPose } from '../src/heroMotion.js';
assert.equal(getHeroActionForInput('fire','glock17',true),'drivebyFire');
assert.equal(getHeroActionForInput('aim','ak47',true),'drivebyAim');
assert.equal(getHeroActionForInput('drivebyfire','ak47',true),'drivebyFire');
assert.equal(getHeroActionForInput('drivebyaim','ak47',true),'drivebyAim');
assert.equal(getHeroActionForInput('cover'),'cover');
assert.equal(getHeroActionForInput('uncover'),'idleRelaxed');
assert.equal(getHeroActionForInput('clearjam'),'jamClear');
assert.equal(getHeroActionForInput('melee','bat'),'clubSwing');
assert.equal(getHeroActionForInput('melee','knife'),'knifeSlash');
assert.equal(getHeroActionForInput('melee','unarmed'),'punchLeft');
const jamStart=getWeaponJamPose(.08),jamTap=getWeaponJamPose(.25),jamEnd=getWeaponJamPose(.8);
assert.equal(jamStart.active,true);
assert.ok(jamTap.foreX>0 && jamTap.upperZ<0);
assert.equal(jamEnd.active,false);
console.log('Hero combat action routing and weapon jam pose tests passed.');

import { getKickPose } from '../src/heroMotion.js';
const kickWind=getKickPose(.1),kickStrike=getKickPose(.25),kickDone=getKickPose(.7);
assert.equal(kickWind.active,true);
assert.ok(kickStrike.thighX<0 && kickStrike.shinX>0);
assert.equal(kickDone.active,false);
console.log('Hero kick pose tests passed.');

import { getTwoHandAimPose } from '../src/heroMotion.js';
const relaxedAim=getTwoHandAimPose(false),activeAim=getTwoHandAimPose(true);
assert.equal(relaxedAim.active,false);
assert.equal(activeAim.active,true);
assert.equal(activeAim.weight,1);
assert.ok(activeAim.leftUpper.x<activeAim.rightUpper.x);
assert.ok(activeAim.rightFore.x<0 && activeAim.leftFore.x<0);
console.log('Two-hand firearm aim pose tests passed.');

import { getFirearmLocomotionAction } from '../src/heroMotion.js';
assert.equal(getFirearmLocomotionAction({aiming:true,moving:false,idleAction:'pistolIdle'}),'pistolIdle');
assert.equal(getFirearmLocomotionAction({aiming:true,moving:true,movingAction:'walk'}),'walk');
assert.equal(getFirearmLocomotionAction({aiming:true,moving:true,movingAction:'run'}),'run');
assert.equal(getFirearmLocomotionAction({aiming:true,driving:true,moving:true,movingAction:'run'}),'ride');
assert.equal(getFirearmLocomotionAction({aiming:true,covering:true,moving:true}),'walkCrouched');
assert.equal(getFirearmLocomotionAction({aiming:false,moving:true}),null);
console.log('Firearm locomotion separation tests passed.');


const artyRigBones = ['Root','Hips','Spine','Chest','Neck','Head','LeftShoulder','LeftUpperArm','LeftForearm','LeftHand','RightShoulder','RightUpperArm','RightForearm','RightHand','LeftUpperLeg','LeftLowerLeg','LeftFoot','RightUpperLeg','RightLowerLeg','RightFoot'].map(name=>({name}));
const artyBindings = resolveHeroBoneBindings(artyRigBones);
assert.equal(artyBindings.rightUpperArm.name,'RightUpperArm');
assert.equal(artyBindings.rightForearm.name,'RightForearm');
assert.equal(artyBindings.leftUpperArm.name,'LeftUpperArm');
assert.equal(artyBindings.leftForearm.name,'LeftForearm');
assert.equal(artyBindings.rightUpperLeg.name,'RightUpperLeg');
assert.equal(artyBindings.rightLowerLeg.name,'RightLowerLeg');
assert.equal(artyBindings.rightHand.name,'RightHand');
console.log('Arty Bentley 24-joint bone binding tests passed.');


const punch=getPunchPose(.18,'right');
assert.equal(punch.active,true);assert.ok(punch.rightUpper<0&&punch.rightFore<0);assert.equal(getPunchPose(.8).active,false);
const leftPunch=getPunchPose(.18,'left',true);assert.ok(leftPunch.leftUpper<0&&leftPunch.leftShoulderZ>0);
const recoil=getFirearmPose('fire',.08);assert.equal(recoil.active,true);assert.ok(recoil.rightUpper<0);
const reload=getFirearmPose('reload',.4);assert.equal(reload.active,true);assert.ok(reload.leftFore<0);assert.equal(getFirearmPose('reload',2).active,false);
console.log('Arty procedural melee and firearm pose tests passed.');


const coverWalk=getCrouchedWalkPose(true,.7);assert.equal(coverWalk.active,true);assert.ok(coverWalk.leftThigh<0&&coverWalk.rightThigh<0);assert.ok(coverWalk.leftShin>0&&coverWalk.rightShin>0);assert.equal(getCrouchedWalkPose(false).active,false);console.log('Crouched walking pose tests passed.');


import { getHeroGroundingCorrection } from '../src/heroMotion.js';
assert.ok(Math.abs(getHeroGroundingCorrection(0.42, 0.02) + 0.4) < 1e-9);
assert.ok(Math.abs(getHeroGroundingCorrection(-0.08, 0.02) - 0.1) < 1e-9);
assert.equal(getHeroGroundingCorrection(Number.NaN, 0.02), 0);
assert.equal(getHeroGroundingCorrection(0.4, Number.POSITIVE_INFINITY), 0);
console.log('Arty live-skin ground contact tests passed.');
