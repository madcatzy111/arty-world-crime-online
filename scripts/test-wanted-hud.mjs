import assert from 'node:assert/strict';
import { getWantedStatus } from '../src/wantedHud.js';
assert.equal(getWantedStatus(0), 'CLEAR');
assert.equal(getWantedStatus(1), 'POLICE SEARCHING');
assert.equal(getWantedStatus(4, true), 'POLICE INTERCEPTING');
assert.equal(getWantedStatus(2, false, true), 'SEARCH AREA • ESCAPED');
assert.equal(getWantedStatus(99), 'POLICE SEARCHING', 'status helper accepts capped display levels');
console.log('Wanted HUD status tests passed.');
