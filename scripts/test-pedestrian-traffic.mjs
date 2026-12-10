import assert from 'node:assert/strict';
import { isPedestrianAhead, isPedestrianInVehiclePath } from '../src/pedestrianTraffic.js';

const vehicle = { axis: 'z', direction: 1, speed: 4, currentSpeed: 4, mesh: { position: { x: 0, z: 0 } } };
const ahead = { mesh: { position: { x: 1, z: 5 } } };
const crossing = { mesh: { position: { x: 3, z: 5 } } };
const behind = { mesh: { position: { x: 0, z: -4 } } };
assert.equal(isPedestrianAhead(vehicle, ahead), true, 'pedestrian ahead in lane should cause yielding');
assert.equal(isPedestrianInVehiclePath(vehicle, ahead), true, 'approaching vehicle should be visible to pedestrian avoidance');
assert.equal(isPedestrianAhead(vehicle, crossing), false, 'pedestrian outside lane corridor should not stop traffic');
assert.equal(isPedestrianInVehiclePath(vehicle, behind), false, 'pedestrian behind vehicle should not trigger avoidance');
assert.equal(isPedestrianInVehiclePath({ ...vehicle, currentSpeed: 0.2 }, ahead), false, 'stationary traffic should not trigger panic');

const reverse = { ...vehicle, direction: -1, mesh: { position: { x: 0, z: 10 } } };
const reverseAhead = { mesh: { position: { x: 0, z: 5 } } };
assert.equal(isPedestrianAhead(reverse, reverseAhead), true, 'reverse-direction traffic should detect its forward corridor');

const horizontal = { ...vehicle, axis: 'x', direction: 1, mesh: { position: { x: 10, z: 0 } } };
const horizontalAhead = { mesh: { position: { x: 16, z: 0.5 } } };
assert.equal(isPedestrianAhead(horizontal, horizontalAhead), true, 'horizontal traffic should use the X travel axis');

console.log('Pedestrian traffic interaction tests passed.');
