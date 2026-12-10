import assert from 'node:assert/strict';
import { getLocomotionTimeScale, getHeroBodyLean } from '../src/heroMotion.js';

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
