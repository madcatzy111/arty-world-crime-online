import assert from 'node:assert/strict';
import { intersectsVehicleAabb, intersectsVehicleBounds } from '../src/vehicleCollision.js';

const car = { x: 0, z: 0, yaw: 0, halfLength: 2.4, halfWidth: 1.15 };
assert.equal(intersectsVehicleAabb(car, [0, 2.1, 2, 2]), true, 'front contact should collide');
assert.equal(intersectsVehicleAabb(car, [0, 4.0, 2, 2]), false, 'distant blocker should not collide');
assert.equal(intersectsVehicleAabb(car, [3.0, 0, 1, 1]), false, 'side gap should remain clear');

const rotatedCar = { ...car, x: 0, z: 0, yaw: Math.PI / 2 };
assert.equal(intersectsVehicleAabb(rotatedCar, [2.1, 0, 2, 2]), true, 'rotated vehicle front should collide');
assert.equal(intersectsVehicleAabb(rotatedCar, [0, 2.1, 2, 2]), false, 'rotated vehicle side should not use world-aligned bounds');

const motorcycle = { x: 0, z: 0, yaw: Math.PI / 2, halfLength: 1.18, halfWidth: .48 };
const crossingTraffic = { x: 0, z: 1.3, yaw: 0, halfLength: 2.4, halfWidth: 1.02 };
assert.equal(intersectsVehicleBounds(motorcycle, crossingTraffic), true, 'crossing motorcycle and traffic footprints should collide');
assert.equal(intersectsVehicleBounds(motorcycle, { ...crossingTraffic, x: 5 }), false, 'separated vehicles should not collide');

console.log('Vehicle collision SAT tests passed.');
