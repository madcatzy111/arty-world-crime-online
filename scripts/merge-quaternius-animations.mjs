import fs from 'node:fs/promises';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';

const [, , characterPath, outputPath, ...animationPaths] = process.argv;
if (!characterPath || !outputPath || animationPaths.length === 0) {
  throw new Error('Usage: node merge-quaternius-animations.mjs <character.gltf> <output.glb> <animation1.glb> [animation2.glb]');
}
const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);
const document = await io.read(characterPath);
const characterRoot = document.getRoot();
const characterNodes = new Map();
for (const node of characterRoot.listNodes()) {
  if (node.getName()) characterNodes.set(node.getName(), node);
}
function copyAccessor(source) {
  const array = source.getArray();
  const accessor = document.createAccessor()
    .setType(source.getType())
    .setNormalized(source.getNormalized());
  if (array) accessor.setArray(array.slice());
  return accessor;
}
let totalChannels = 0;
const names = [];
for (const animationPath of animationPaths) {
  const animationDocument = await io.read(animationPath);
  const animationRoot = animationDocument.getRoot();
  const nodeMap = new Map();
  for (const node of animationRoot.listNodes()) {
    const name = node.getName();
    if (name && characterNodes.has(name)) nodeMap.set(node, characterNodes.get(name));
  }
  for (const animation of animationRoot.listAnimations()) {
    const channels = [];
    for (const channel of animation.listChannels()) {
      const targetNode = nodeMap.get(channel.getTargetNode());
      const sampler = channel.getSampler();
      if (!targetNode || !sampler?.getInput() || !sampler?.getOutput()) continue;
      channels.push({channel,targetNode,sampler});
    }
    if (!channels.length) continue;
    const merged = document.createAnimation(animation.getName() || 'Animation');
    for (const {channel,targetNode,sampler} of channels) {
      const input = copyAccessor(sampler.getInput());
      const output = copyAccessor(sampler.getOutput());
      const copiedSampler = document.createAnimationSampler()
        .setInput(input)
        .setOutput(output)
        .setInterpolation(sampler.getInterpolation());
      const copiedChannel = document.createAnimationChannel()
        .setTargetNode(targetNode)
        .setTargetPath(channel.getTargetPath())
        .setSampler(copiedSampler);
      merged.addSampler(copiedSampler).addChannel(copiedChannel);
      totalChannels++;
    }
    names.push(merged.getName());
  }
}
if (names.length < 40 || totalChannels < 500) {
  throw new Error('Animation merge incomplete: '+names.length+' clips, '+totalChannels+' channels. Check rig compatibility.');
}
await fs.mkdir(path.dirname(outputPath), {recursive:true});
const binary = await io.writeBinary(document);
await fs.writeFile(outputPath, binary);
console.log('Merged '+names.length+' CC0 clips / '+totalChannels+' channels into '+outputPath);
console.log('Available clips: '+names.join(', '));
console.log('Output size: '+(binary.byteLength/1024/1024).toFixed(2)+' MB');
