#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const root='public/assets/models/polyhaven';
const assets=[
  {slug:'metal_trash_can',role:'street-trash-can'},
  {slug:'Barrel_01',role:'industrial-oil-drum'},
  {slug:'portable_generator',role:'utility-generator'},
  {slug:'potted_plant_01',role:'street-planter'},
  {slug:'metal_tool_chest',role:'workshop-tool-chest'}
];
const headers={'User-Agent':'ArtyWorldCrime3D-AssetPipeline/1.0','Accept':'application/json'};
async function getJson(url){
  const response=await fetch(url,{headers});
  if(!response.ok)throw new Error('Poly Haven API '+response.status+' for '+url);
  return response.json();
}
async function download(file,destination){
  const response=await fetch(file.url,{headers:{'User-Agent':'ArtyWorldCrime3D-AssetPipeline/1.0'}});
  if(!response.ok)throw new Error('Asset download '+response.status+' '+file.url);
  const bytes=Buffer.from(await response.arrayBuffer());
  if(file.size&&bytes.length!==file.size)throw new Error('Size mismatch for '+destination+': '+bytes.length+' != '+file.size);
  if(file.md5){
    const md5=crypto.createHash('md5').update(bytes).digest('hex');
    if(md5.toLowerCase()!==file.md5.toLowerCase())throw new Error('MD5 mismatch for '+destination);
  }
  await fs.mkdir(path.dirname(destination),{recursive:true});
  await fs.writeFile(destination,bytes);
  return {path:destination,size:bytes.length,md5:file.md5||null};
}
const catalog=await getJson('https://api.polyhaven.com/assets?t=models');
const manifest={schemaVersion:1,source:'Poly Haven public API',license:'CC0-1.0',assets:[]};
for(const asset of assets){
  const files=await getJson('https://api.polyhaven.com/files/'+encodeURIComponent(asset.slug));
  const variants=files.gltf||{};
  const resolution=variants['1k']?'1k':variants['2k']?'2k':null;
  if(!resolution||!variants[resolution]?.gltf)throw new Error('No downloadable glTF variant for '+asset.slug);
  const model=variants[resolution].gltf;
  const folder=path.join(root,asset.slug);
  const downloaded=[];
  const includes=model.include||{};
  for(const [relative,file] of Object.entries(includes)){
    const safe=path.normalize(relative).replace(/^([.][.][/\\\\])+/, '');
    if(path.isAbsolute(safe)||safe.startsWith('..'))throw new Error('Unsafe Poly Haven include path '+relative);
    downloaded.push(await download(file,path.join(folder,safe)));
  }
  const main=await download(model,path.join(folder,'model.gltf'));
  downloaded.push(main);
  manifest.assets.push({
    slug:asset.slug,role:asset.role,resolution,license:'CC0-1.0',
    sourceUrl:'https://polyhaven.com/a/'+asset.slug,
    authors:Object.keys(catalog[asset.slug]?.authors||{}),
    entry:'assets/models/polyhaven/'+asset.slug+'/model.gltf',
    files:downloaded
  });
  console.log('Downloaded Poly Haven '+asset.slug+' ('+downloaded.length+' files)');
}
await fs.mkdir(root,{recursive:true});
await fs.writeFile(path.join(root,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
await fs.writeFile(path.join(root,'ATTRIBUTION.txt'),
  'Poly Haven models used by Arty World Crime 3D.\nAll listed assets are CC0-1.0.\nSources and authors are recorded in manifest.json.\nhttps://polyhaven.com/license\nhttps://polyhaven.com/our-api\n');
console.log('Verified '+manifest.assets.length+' Poly Haven city-detail models.');
