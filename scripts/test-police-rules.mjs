import assert from 'node:assert/strict';
import { increaseWantedLevel, getPolicePursuitSpeed, getPoliceResponseCount, isPoliceIntercepted } from '../src/policeRules.js';

assert.equal(increaseWantedLevel(0), 1);
assert.equal(increaseWantedLevel(4), 5, 'wanted level is capped at five');
assert.equal(increaseWantedLevel(5), 5, 'wanted level never exceeds cap');
assert.equal(increaseWantedLevel(2, -3), 2, 'negative incidents do not reduce wanted level');
assert.equal(increaseWantedLevel('invalid'), 1, 'invalid level safely starts at one');
assert.equal(getPolicePursuitSpeed(8, 0), 8);
assert.equal(getPolicePursuitSpeed(8, 4), 10.4);
assert.equal(getPoliceResponseCount(0), 0);
assert.equal(getPoliceResponseCount(1), 1);
assert.equal(getPoliceResponseCount(3), 2);
assert.equal(getPoliceResponseCount(5), 3);
assert.equal(isPoliceIntercepted(2.8), true);
assert.equal(isPoliceIntercepted(3.1), false);
assert.equal(isPoliceIntercepted(NaN), false);
console.log('Wanted-level and police response tests passed.');
