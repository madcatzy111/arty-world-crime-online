import assert from 'node:assert/strict';
import { getWalkableSurfaceHeight, getRapierCharacterCenterY } from '../src/walkableSurfacePhysics.js';

const vertical=[{x:5.75,z:100,length:180}];
const horizontal=[{x:100,z:5.75,length:180}];
assert.equal(getWalkableSurfaceHeight(5.75,100,{verticalSegments:vertical}),.075,'district vertical sidewalk must be walkable');
assert.equal(getWalkableSurfaceHeight(100,5.75,{horizontalSegments:horizontal}),.075,'district horizontal sidewalk must be walkable');
assert.equal(getWalkableSurfaceHeight(0,-97.2),.075,'Route 1006 north pavement must be walkable');
assert.equal(getWalkableSurfaceHeight(0,-58.8),.075,'Route 1006 south pavement must be walkable');

const dx=160,dz=-1510,length=Math.hypot(dx,dz);
const nx=-dz/length,nz=dx/length;
const centerX=-900,centerZ=495;
const diagonalX=centerX+nx*14.2,diagonalZ=centerZ+nz*14.2;
assert.equal(getWalkableSurfaceHeight(diagonalX,diagonalZ),.075,'Route 3268 diagonal pavement must be walkable');
assert.equal(getWalkableSurfaceHeight(-532.65,1000),.09,'southern vertical pavement must be walkable');
assert.equal(getWalkableSurfaceHeight(0,857.35),.09,'southern horizontal pavement must be walkable');
assert.equal(getWalkableSurfaceHeight(0,0),0,'road surface remains at ground height');
assert.equal(getRapierCharacterCenterY(0),.87,'capsule bottom aligns with road plane');
assert.equal(getRapierCharacterCenterY(.075),.945,'capsule bottom aligns with Route 1006 sidewalk');
assert.equal(getRapierCharacterCenterY(.09),.96,'capsule bottom aligns with southern sidewalk');
console.log('Walkable sidewalk physics tests passed for residential, Route 1006, Route 3268 and southern district paths.');
