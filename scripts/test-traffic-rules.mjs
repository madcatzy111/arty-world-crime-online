import assert from 'node:assert/strict';
import { getTrafficSignalState } from '../src/trafficRules.js';

assert.equal(getTrafficSignalState('z', 0), 'green', 'north/south traffic receives green first');
assert.equal(getTrafficSignalState('z', 1), 'amber', 'north/south traffic receives amber before red');
assert.equal(getTrafficSignalState('z', 2), 'red', 'north/south traffic stops for east/west green');
assert.equal(getTrafficSignalState('z', 3), 'red', 'north/south remains red during east/west amber');
assert.equal(getTrafficSignalState('x', 0), 'red', 'east/west starts red');
assert.equal(getTrafficSignalState('x', 1), 'red', 'east/west remains red during north/south amber');
assert.equal(getTrafficSignalState('x', 2), 'green', 'east/west receives its green phase');
assert.equal(getTrafficSignalState('x', 3), 'amber', 'east/west receives amber before red');
assert.equal(getTrafficSignalState('x', 6), 'green', 'signal phase wraps safely');
console.log('Directional traffic signal tests passed.');
