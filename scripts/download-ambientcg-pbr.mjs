#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';

const root='public/assets/textures/ambientcg';
const assets=[
  {id:'Road014C',role:'road-asphalt'},
  {id:'Grass001',role:'terrain-grass'},
  {id:'Concrete049',role:'sidewalk-concrete'}
];
const api='https://ambientcg.com/api/v3/assets';
const response=await fetch(api+'?id='+assets.map(a=>a.id).join(',')+'&include=title,downloads',{
  headers:{'User-Agent':'ArtyWorldCrime3D-TexturePipeline/1.0','Accept':'application/json'}
});
if(!response.ok)throw new Error('ambientCG API returned '+response.status);
const payload=await response.json();
const catalog=new Map((payload.assets||[]).map(a=>[a.id,a]));
const manifest={schemaVersion:1,source:'ambientCG API v3',license:'CC0-1.0',resolution:'1K-JPG',assets:[]};
for(const asset of assets){
  const item=catalog.get(asset.id);
  if(!item)throw new Error('ambientCG asset missing: '+asset.id);
  const pack=(item.downloads||[]).find(d=>d.attributes==='1K-JPG'&&d.extension==='zip');
  if(!pack?.url)throw new Error('No 1K-JPG download for '+asset.id);
  const res=await fetch(pack.url,{headers:{'User-Agent':'ArtyWorldCrime3D-TexturePipeline/1.0'}});
  if(!res.ok)throw new Error('ambientCG download '+res.status+' for '+asset.id);
  const zip=Buffer.from(await res.arrayBuffer());
  if(pack.size&&zip.length!==pack.size)throw new Error('ambientCG ZIP size mismatch for '+asset.id);
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'arty-ambientcg-'));
  const zipPath=path.join(temp,asset.id+'.zip');
  await fs.writeFile(zipPath,zip);
  const extract=path.join(temp,'extract');
  await fs.mkdir(extract,{recursive:true});
  execFileSync('unzip',['-q',zipPath,'-d',extract]);
  const found=[];
  async function walk(dir){
    for(const entry of await fs.readdir(dir,{withFileTypes:true})){
      const full=path.join(dir,entry.name);
      if(entry.isDirectory())await walk(full);else found.push(full);
    }
  }
  await walk(extract);
  const find=(suffix)=>found.find(file=>new RegExp('_'+suffix+'\\.jpg$','i').test(file));
  const maps={color:find('Color'),normal:find('NormalGL'),roughness:find('Roughness'),ao:find('AmbientOcclusion')};
  if(!maps.color||!maps.normal||!maps.roughness)throw new Error('Missing required PBR maps for '+asset.id+': '+JSON.stringify(Object.fromEntries(Object.entries(maps).map(([k,v])=>[k,!!v]))));
  const folder=path.join(root,asset.id);
  await fs.mkdir(folder,{recursive:true});
  const files={};
  for(const [kind,file] of Object.entries(maps)){
    if(!file)continue;
    const name=kind+'.jpg',bytes=await fs.readFile(file);
    await fs.writeFile(path.join(folder,name),bytes);
    files[kind]={path:'assets/textures/ambientcg/'+asset.id+'/'+name,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
  }
  manifest.assets.push({id:asset.id,title:item.title||asset.id,role:asset.role,license:'CC0-1.0',sourceUrl:'https://ambientcg.com/view?id='+asset.id,download:pack.url,zipBytes:zip.length,maps:files});
  await fs.rm(temp,{recursive:true,force:true});
  console.log('Verified ambientCG '+asset.id+': '+Object.keys(files).join(', '));
}
await fs.mkdir(root,{recursive:true});
await fs.writeFile(path.join(root,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
await fs.writeFile(path.join(root,'LICENSE.txt'),'ambientCG materials are licensed CC0 1.0 Universal.\nhttps://ambientcg.com/license\n');
console.log('Verified '+manifest.assets.length+' ambientCG PBR materials.');
