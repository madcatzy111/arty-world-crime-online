import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'

const origin=6500
const unpack=bytes=>JSON.parse(new TextDecoder().decode(gunzipSync(bytes)))
export function cityData(bytes){
 const end=4+new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true)
 const [entries,colors,labels,index,route]=unpack(bytes.subarray(4,end))
 const read=id=>{const [a,n]=index[id];return unpack(bytes.subarray(end+a,end+a+n))}
 return {entries,colors,labels,read,route}
}

export function openCapital(scene,mobile,bytes){
 const {entries,colors,labels,read,route}=cityData(bytes)
 const root=new T.Group(),cache=new Map(),signs=new Map()
 root.position.z=origin;scene.add(root)
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const board=new T.PlaneGeometry(9.6,1.06)
 const moving=[],light=new T.PointLight(0xffedcc,18,10)
 root.add(light)
 function label(text){
  if(!signs.has(text)){
   const c=document.createElement('canvas');c.width=512;c.height=64
   const ctx=c.getContext('2d')
   ctx.fillStyle=text==='7-ELEVEN'?'#007759':'#1d3443';ctx.fillRect(0,0,512,64)
   if(text==='7-ELEVEN'){ctx.fillStyle='#ef7721';ctx.fillRect(0,0,512,6);ctx.fillStyle='#ed3722';ctx.fillRect(0,58,512,6)}
   ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 40px sans-serif';ctx.fillText(text,256,46,488)
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
   signs.set(text,new T.MeshBasicMaterial({map,toneMapped:false}))
  }
  return new T.Mesh(board,signs.get(text))
 }
 function model(id){
  if(cache.has(id))return cache.get(id)
  const [v,faces,keys,boxes,rooms]=read(id)
  const pos=new Float32Array(v.length),rgb=new Float32Array(v.length)
  for(let i=0;i<v.length;i+=3){pos[i]=v[i];pos[i+1]=v[i+2];pos[i+2]=-v[i+1]}
  const ix=[]
  for(const face of faces){
   const col=colors[keys[face[0]]]
   for(let j=1;j<face.length;j++)rgb.set(col,face[j]*3)
   for(let j=2;j+1<face.length;j++)ix.push(face[1],face[j],face[j+1])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setIndex(ix);g.computeVertexNormals()
  const data={g,boxes,rooms};cache.set(id,data);return data
 }
 const tiles=entries.map(([id,x,y,a])=>({id,x,y,a}))
 let near=[],lastX=Infinity,lastY=Infinity
 function refresh(p){
  const x=p.x,y=origin-p.z
  if(Math.hypot(x-lastX,y-lastY)<10)return
  lastX=x;lastY=y;near=[]
  for(const t of tiles){
   const d=Math.hypot(t.x-x,t.y-y)
   const show=d<(mobile?244:420)||(!t.x&&!t.y)||(t.x===2600&&t.y===600&&d<1550)
   if(!show){if(t.mesh)t.mesh.visible=false;continue}
   if(!t.mesh){
    const data=model(t.id)
    t.mesh=new T.Mesh(data.g,material);t.mesh.position.set(t.x,0,-t.y);t.mesh.rotation.y=t.a
    root.add(t.mesh)
    for(const [u,f,w,,kind] of data.rooms){
     if(w>10)continue
     const sign=label(kind==='Shop'?labels[Math.round((u+75)/10)]:kind)
     sign.position.set(u,4.14,-f+.85);t.mesh.add(sign)
    }
   }
   t.mesh.visible=true
   if(d<166||!t.x&&!t.y||t.x===2600&&t.y===600&&d<1550)near.push(t)
  }
 }
 function blocked(x,z,r){
  const y=origin-z
  if(Math.abs(y+1000)<8+r&&Math.abs(x-200*Math.round(x/200))>8-r)return true
  for(const t of near){
   const u=x-t.x,v=y-t.y
   for(const [a,b,c,d] of cache.get(t.id).boxes)
    if(u>a-r&&u<c+r&&v>b-r&&v<d+r)return true
  }
  return false
 }
 function resolve(p,x,z,r){
  refresh(p)
  if(!blocked(p.x,p.z,r))return false
  if(!blocked(x,p.z,r))p.x=x
  else if(!blocked(p.x,z,r))p.z=z
  else {p.x=x;p.z=z}
  return true
 }
 const curve=new T.CurvePath()
 for(let i=1;i<route.length;i++){
  const at=j=>new T.Vector3(route[j][0],12.8,-route[j][1])
  curve.add(new T.LineCurve3(at(i-1),at(i)))
 }
 const unit=new T.BoxGeometry()
 function part(parent,x,y,z,w,h,d,color){
  const m=new T.Mesh(unit,new T.MeshLambertMaterial({color}));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
 }
 for(let i=0;i<12;i++){
  const train=new T.Group();root.add(train);moving.push(train)
  part(train,0,0,0,3,3.3,16,0xe8edf0);part(train,0,.35,0,3.06,1.3,15.8,0x173854);part(train,0,-1,0,3.1,.48,16,0x1875ab)
 }
 const shoppers=[]
 for(let i=0;i<14;i++){
  const o=new T.Group()
  root.add(o);shoppers.push(o)
  part(o,0,1.2,0,.44,.66,.26,[0xbd5636,0xffdc8b,0x408996,0x40557d][i%4])
  part(o,0,1.67,0,.26,.32,.26,0xc88d62)
  part(o,0,1.83,0,.28,.12,.28,0x241e1e)
  for(const side of [-1,1]){
   part(o,.12*side,.5,0,.16,.86,.21,0x252535)
   part(o,.28*side,1.12,0,.1,.62,.16,0xcd946c)
  }
 }
 const step=new T.Vector3()
 function update(p,camera,dt,night,time,driving){
  refresh(p)
  moving.forEach((o,i)=>{let t=(time/450+Math.floor(i/3)/4+(i%3)*.00185)%1
   o.position.copy(curve.getPoint(t));o.lookAt(curve.getPoint((t+.0001)%1))})
  const bx=Math.floor(p.x/200)*200,by=Math.floor((origin-p.z)/200)*200
  const shopping=near.some(t=>t.x===bx+100&&t.y===by+100&&cache.get(t.id).rooms.length===25)
  shoppers.forEach((o,i)=>{
   o.visible=shopping
   if(!shopping)return
   const a=(time*1.3+i*23)%320
   o.position.set(bx+20+Math.min(a,320-a),.13,-by-11-i%3)
   o.rotation.y=a<160?Math.PI/2:-Math.PI/2
   for(let j=3;j<7;j++)o.children[j].rotation.x=Math.sin(time*6+i)*(j===3||j===6?.44:-.44)
  })
  let inside=false
  for(const t of near)for(const [x,y,w,d] of cache.get(t.id).rooms)
   if(Math.abs(p.x-t.x-x)<w/2&&origin-p.z>t.y+y&&origin-p.z<t.y+y+d)inside=true
  light.position.set(p.x,2.98,p.z-origin);light.intensity=inside?34:night*15
  if(!driving){
   step.set(p.x,p.y+1.65,p.z)
   const delta=camera.position.clone().sub(step)
   for(let i=1;i<=24;i++){
    const f=i/24
    if(blocked(step.x+delta.x*f,step.z+delta.z*f,.16)||inside&&step.y+delta.y*f>3.55){
     camera.position.copy(step).addScaledVector(delta,Math.max(.04,f-.06));break
    }
   }
  }
 }
 return {update,resolve,blocked,refresh,dispose(){
  root.removeFromParent();for(const {g} of cache.values())g.dispose()
  for(const m of signs.values()){m.map.dispose();m.dispose()}
  material.dispose();board.dispose();unit.dispose();moving.concat(shoppers).forEach(o=>o.children.forEach(m=>m.material.dispose()));cache.clear()
 }}
}
export async function fetchCapital(){
 const chunks=await Promise.all(Array.from({length:17},async(_,i)=>{
  const r=await fetch(import.meta.env.BASE_URL+'bpl27-'+String(i).padStart(2,'0'))
  if(!r.ok)throw Error('Capital '+r.status)
  return r.arrayBuffer()
 }))
 return new Uint8Array(await new Blob(chunks).arrayBuffer())
}
