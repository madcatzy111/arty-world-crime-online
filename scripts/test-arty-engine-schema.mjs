import assert from 'node:assert/strict';
import { createArtyEngineProject, createArtyEngineAssetRecord, validateArtyEngineProject } from '../src/artyEngine/projectSchema.js';
const project = createArtyEngineProject({ name: 'Arty World Crime', gameId: 'arty-world-crime' });
project.assets.push(createArtyEngineAssetRecord({ id: 'road-kit', name: 'Road Kit', type: 'road', uri: 'assets/road-kit.glb', license: 'CC0-1.0' }));
assert.equal(validateArtyEngineProject(project).valid, true);
project.assets.push({ ...project.assets[0] });
assert.equal(validateArtyEngineProject(project).valid, false);
assert.throws(() => createArtyEngineAssetRecord({ id: 'bad', name: 'Unknown', type: 'unknown', uri: 'x' }));
console.log('ArtyGame Engine project schema tests passed.');
