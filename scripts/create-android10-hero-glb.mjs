import fs from 'node:fs';
import path from 'node:path';

const source = path.resolve('public/assets/models/ArtyBentley_Hero_Complete_Animations.glb');
const output = path.resolve('public/assets/models/ArtyBentley_Hero_Complete_Animations.android10.glb');

function fail(message) { throw new Error('[android10-hero] ' + message); }
if (!fs.existsSync(source)) fail('Original Arty Bentley GLB is missing: ' + source);
const input = fs.readFileSync(source);
if (input.length < 20 || input.toString('ascii', 0, 4) !== 'glTF') fail('Source is not a valid GLB file.');
if (input.readUInt32LE(4) !== 2) fail('Only GLB 2.0 is supported.');
if (input.readUInt32LE(8) !== input.length) fail('GLB header length does not match the file size.');

const chunks = [];
let offset = 12;
while (offset < input.length) {
  if (offset + 8 > input.length) fail('Truncated GLB chunk header.');
  const length = input.readUInt32LE(offset);
  const type = input.readUInt32LE(offset + 4);
  const start = offset + 8;
  const end = start + length;
  if (end > input.length) fail('Truncated GLB chunk data.');
  chunks.push({ type, data: input.subarray(start, end) });
  offset = end;
}
const jsonChunk = chunks.find(chunk => chunk.type === 0x4e4f534a);
if (!jsonChunk) fail('GLB JSON chunk is missing.');
const document = JSON.parse(jsonChunk.data.toString('utf8').replace(/\\s+$/, ''));
const originalCounts = {
  nodes: document.nodes?.length || 0,
  meshes: document.meshes?.length || 0,
  skins: document.skins?.length || 0,
  animations: document.animations?.length || 0
};
if (!originalCounts.skins || !originalCounts.animations || !originalCounts.meshes) {
  fail('Original Arty GLB must contain meshes, a skin, and animations: ' + JSON.stringify(originalCounts));
}

// Remove texture-info objects from material definitions while retaining all
// non-texture PBR factors, vertex colors, mesh data, skinning and animations.
const textureInfoKeys = /texture$/i;
function stripMaterialTextures(value) {
  if (Array.isArray(value)) {
    for (const item of value) stripMaterialTextures(item);
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const key of Object.keys(value)) {
    if (textureInfoKeys.test(key) || key === 'textures') delete value[key];
    else stripMaterialTextures(value[key]);
  }
}
for (const material of document.materials || []) stripMaterialTextures(material);
document.images = [];
document.textures = [];
document.samplers = [];
document.extensionsUsed = (document.extensionsUsed || []).filter(name => name !== 'KHR_texture_transform');
document.extensionsRequired = (document.extensionsRequired || []).filter(name => name !== 'KHR_texture_transform');

const jsonBytes = Buffer.from(JSON.stringify(document), 'utf8');
const jsonPadding = (4 - (jsonBytes.length % 4)) % 4;
const paddedJson = Buffer.concat([jsonBytes, Buffer.alloc(jsonPadding, 0x20)]);
const rebuiltChunks = chunks.map(chunk => chunk.type === 0x4e4f534a
  ? { type: chunk.type, data: paddedJson }
  : chunk);
const totalLength = 12 + rebuiltChunks.reduce((sum, chunk) => sum + 8 + chunk.data.length, 0);
const header = Buffer.alloc(12);
header.write('glTF', 0, 'ascii');
header.writeUInt32LE(2, 4);
header.writeUInt32LE(totalLength, 8);
const outputParts = [header];
for (const chunk of rebuiltChunks) {
  const chunkHeader = Buffer.alloc(8);
  chunkHeader.writeUInt32LE(chunk.data.length, 0);
  chunkHeader.writeUInt32LE(chunk.type, 4);
  outputParts.push(chunkHeader, chunk.data);
}
const result = Buffer.concat(outputParts);
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, result);

// Re-open the output and enforce the Android safety invariant before Vite bundles it.
const jsonOut = JSON.parse(rebuiltChunks.find(chunk => chunk.type === 0x4e4f534a).data.toString('utf8').replace(/\\s+$/, ''));
if ((jsonOut.images || []).length || (jsonOut.textures || []).length) fail('Android-safe GLB still references embedded images/textures.');
const outputCounts = {
  nodes: jsonOut.nodes?.length || 0,
  meshes: jsonOut.meshes?.length || 0,
  skins: jsonOut.skins?.length || 0,
  animations: jsonOut.animations?.length || 0
};
if (JSON.stringify(originalCounts) !== JSON.stringify(outputCounts)) fail('Hero geometry/rig/animation structure changed: ' + JSON.stringify({ originalCounts, outputCounts }));
console.log('[android10-hero] Created textureless Android 10 hero GLB:', output);
console.log('[android10-hero] Preserved original hierarchy, meshes, skin and animations:', JSON.stringify(outputCounts));
console.log('[android10-hero] Removed embedded images and texture references; original GLB remains untouched.');
