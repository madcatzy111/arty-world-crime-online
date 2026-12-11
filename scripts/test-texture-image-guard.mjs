import assert from 'node:assert/strict';
import { isUsableImageSource } from '../src/androidImageBitmapCompat.js';

assert.equal(isUsableImageSource(null), false);
assert.equal(isUsableImageSource(undefined), false);
assert.equal(isUsableImageSource({ width: 0, height: 128 }), false);
assert.equal(isUsableImageSource({ width: 128, height: 0 }), false);
assert.equal(isUsableImageSource({ width: 256, height: 256 }), true);
assert.equal(isUsableImageSource({ naturalWidth: 512, naturalHeight: 256 }), true);
assert.equal(isUsableImageSource({ width: 0, height: 0, naturalWidth: 64, naturalHeight: 64 }), true);

console.log('Safe texture image validation tests passed.');
