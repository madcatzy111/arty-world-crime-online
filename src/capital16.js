import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
const url=import.meta.env.BASE_URL+'river/'
const origin=12000
async function get(file){
 const res=await fetch(url+file)
 if(!res.ok)throw Error(file+' '+res.status)
 return new Uint8Array(await res.arrayBuffer())
}
export async function capital16(scene){
 const [tiles,palette,shadows,sizes,keys,points]=JSON.parse(new TextDecoder().decode(gunzipSync(await get('atlas.dat'))))
 const cabin=tiles.splice(tiles.findIndex(t=>t[7]==='Cabin'),1)[0]
 const root=new T.Group(),packs=new Map(),pending=new Map(),live=new Map()
 root.position.z=origin
 root.name='ARTY • Bang Phli 2027'
 const stop=Number(new URLSearchParams(location.search).get('stop'))
 const start=[[4430,4211],[2000,4144],[-6000,6000],[6000,6000],[6000,-6000],[-6000,-6000],[2100,6150],[-30,-30],[-2688.39,-3954.2]][stop]||[4430,4211]
 const firstArrival=keys.find(([frame,pos])=>pos[0]===2000&&pos[2]===-4140)
 let timetableStart
 let disposed=false,px=start[0],py=start[1],sun=1,train
 const queue=[]
 let active=0
 function drain(){
  while(active<5 && queue.length){
   const {id,resolve,reject}=queue.shift()
   active++
   get('geo'+id).then(b=>{
    if(b.length!==sizes[id])throw Error('Incomplete city pack '+id)
    resolve(b)
    if(packs.size>32)for(const [key,value] of packs){
     if(value.ready){packs.delete(key);if(packs.size<=32)break}
    }
    if(packs.has(id))packs.get(id).ready=true
   }).catch(e=>{packs.delete(id);reject(e)}).finally(()=>{active--;drain()})
  }
 }
 async function bytes([id,start,len]){
  if(!packs.has(id))packs.set(id,new Promise((resolve,reject)=>{queue.push({id,resolve,reject});drain()}))
  const b=await packs.get(id)
  if(start+len>b.length)throw Error('City index outside pack '+id)
  return gunzipSync(b.subarray(start,start+len))
 }
 async function surface(name){
  const map=await new T.TextureLoader().loadAsync(url+name+'.jpg')
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.wrapS=map.wrapT=T.RepeatWrapping
  return map
 }
 const maps=await Promise.all(['road','grass','cement','wall'].map(surface))
 const size=3072,raw=new Uint16Array(size*size)
 const atlas=new T.DataTexture(raw,size,size,T.RedIntegerFormat,T.UnsignedShortType)
 atlas.internalFormat='R16UI';atlas.needsUpdate=true
 const offset=new T.Vector2(),uniforms={day:{value:1},shadowGrid:{value:atlas},corner:{value:offset}}
 maps.forEach((m,i)=>uniforms['tex'+i]={value:m})
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms,
 vertexShader:`
 attribute vec4 paint;
 varying vec4 base;
 varying vec3 world;
 void main(){
 vec4 local=vec4(position,1.);
 #ifdef USE_INSTANCING
 local=instanceMatrix*local;
 #endif
 vec4 v=modelMatrix*local;
 world=vec3(v.x,12000.-v.z,v.y);base=paint;
 gl_Position=projectionMatrix*viewMatrix*v;
 }`,
 fragmentShader:`
 uniform highp usampler2D shadowGrid;
 uniform sampler2D tex0,tex1,tex2,tex3;
 uniform float day;
 uniform vec2 corner;
 varying vec4 base;
 varying vec3 world;
 void main(){
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 vec3 p=abs(n);
 vec2 uv=p.z>max(p.x,p.y)?world.xy:p.x>p.y?world.yz:world.xz;
 vec3 c=base.rgb;
 float k=base.a;
 if(k>.5 && k<4.5){
 vec3 tex=k<1.5?texture2D(tex0,uv*.14).rgb:k<2.5?texture2D(tex1,uv*.09).rgb:k<3.5?texture2D(tex2,uv*.2).rgb:texture2D(tex3,uv*.2).rgb;
 c*=mix(vec3(1.),tex,.84);
 }
 vec2 grid=world.xy+vec2(-.064,1.205)*world.z-corner;
 float vis=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 float h=float(texelFetch(shadowGrid,clamp(ivec2(grid)+ivec2(i,j),ivec2(0),ivec2(3071)),0).r)/128.;
 vis+=step(h,world.z+.65)/9.;
 }
 vec3 light=mix(vec3(.13,.16,.24),vec3(.48,.54,.64)+vec3(1.14,.95,.76)*vis*max(0.,dot(n,normalize(vec3(.064,-1.205,1.)))),day);
 vec3 rgb=k>4.5?c*(3.-2.*day):c*light;
 if(k>7.5){
  vec3 view=normalize(cameraPosition-vec3(world.x,world.z,12000.-world.y));
  float f=pow(1.-abs(dot(view,vec3(n.x,n.z,-n.y))),3.);
  rgb=mix(rgb,vec3(.28,.52,.68)*(.28+.72*day),.17+.6*f);
  if(k>8.5)rgb+=vec3(.04,.125,.12)*(.5+.5*sin(world.x*2.+world.y*8.));
 }
 float haze=smoothstep(115.,385.,distance(cameraPosition,vec3(world.x,world.z,12000.-world.y)));
 gl_FragColor=vec4(mix(rgb,mix(vec3(.025,.036,.08),vec3(.66,.77,.89),day),haze),1.);
 #include <colorspace_fragment>
 }`})
 const colors=Object.entries(palette).map(([k,c])=>[...c,Math.max(0,['','road','lawn','walk','wall','neon','lamp','ice','glass','river'].indexOf(k))])
 function decode(t,b){
  const [nv,nt]=new Uint32Array(b.buffer,0,2),v=new Float32Array(b.buffer,8,3*nv)
  const ix=new (nv<65536?Uint16Array:Uint32Array)(b.buffer,8+12*nv,nt*3)
  const pos=new Float32Array(9*nt),paint=new Float32Array(12*nt)
  for(let j=0;j<ix.length;j++){
   const i=ix[j];pos[j*3]=v[i];pos[j*3+1]=v[i+2*nv];pos[j*3+2]=-v[i+nv]
   paint.set(colors[b[b.length-nt+Math.floor(j/3)]],j*4)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('paint',new T.BufferAttribute(paint,4))
  if(t===cabin){
   train=new T.InstancedMesh(g,material,6);train.frustumCulled=false;root.add(train);return
  }
  const m=new T.Mesh(g,material),a=new T.Matrix4().set(...t[6].flat()),rot=new T.Matrix4().makeRotationX(-Math.PI/2)
  m.matrix.multiplyMatrices(rot,a).multiply(rot.clone().invert());m.matrixAutoUpdate=false
  m.name=t[7];root.add(m);m.updateMatrixWorld(true);live.set(t,m)
 }


 // Add local access streets along the common edges of adjoining infill parcels.
 const blocks=new Set(tiles.filter(t=>t[7].startsWith('CBD addition')).map(t=>[Math.round(t[6][0][3]),Math.round(t[6][1][3])].join()))
 const lanes=[]
 for(const key of blocks){
  const [x,y]=key.split(',').map(Number)
  if(blocks.has([x+60,y].join()))lanes.push([x+30,y,10,70,.071])
  if(blocks.has([x,y+60].join()))lanes.push([x,y+30,70,10,.071])
 }
 // Market road and the links to the station, outer ring, farms and quarries
 lanes.push([4430,4207,116,15.8,.084],[4480,4317,10,212,.078],[4430,4420,110,10,.078],
 [4380,4317,10,212,.078],[4430,4155,10,74,.082])
 for(const sign of [-1,1]){
  lanes.push([0,sign*4970,9180,12,.061])
  for(let i=0;i<8;i++){
   const y=sign*(360+i*490)
   for(const side of [-1,1])lanes.push([side*5050,y,172,9,.07])
  }
 }
 for(const [x,y,w,h,z] of lanes){
  const id=tiles.length
  tiles.push([-1,id,0,x,y,Math.hypot(w,h)/2,[[1,0,0,x],[0,1,0,y],[0,0,1,z],[0,0,0,1]],'Access road',w,h])
 }
 function access(t){
  const w=t[8],d=t[9],v=[],ix=[],mat=[]
  function rect(x,y,z,a,b,k){
   const j=v.length
   v.push([x-a/2,y-b/2,z],[x+a/2,y-b/2,z],[x+a/2,y+b/2,z],[x-a/2,y+b/2,z])
   ix.push(j,j+1,j+2,j,j+2,j+3);mat.push(k,k)
  }
  const keys=Object.keys(palette)
  rect(0,0,0,w,d,keys.indexOf('road'))
  for(let i=6-Math.max(w,d)/2;i<Math.max(w,d)/2-4;i+=9)
   rect(w>d?i:0,d>w?i:0,.009,w>d?4:.15,d>w?4:.15,keys.indexOf('gold'))
  const b=new Uint8Array(8+v.length*12+ix.length*2+mat.length)
  new Uint32Array(b.buffer,0,2).set([v.length,mat.length])
  new Float32Array(b.buffer,8,v.length*3).set([0,1,2].flatMap(k=>v.map(p=>p[k])))
  new Uint16Array(b.buffer,8+v.length*12,ix.length).set(ix)
  b.set(mat,b.length-mat.length)
  return Promise.resolve(b)
 }
 let last='',version=0,sx=1e6,sy=1e6
 async function shade(){
  const x=Math.min(13,Math.max(0,Math.floor(px/1024)+7)),y=Math.min(13,Math.max(0,Math.floor(py/1024)+7))
  const key=x+16*y
  if(last===key)return
  last=key;const rev=++version
  const data=await Promise.all(Array.from({length:9},(_,i)=>bytes(shadows[key+i%3+16*Math.floor(i/3)])))
  if(disposed||rev!==version)return
  data.forEach((b,i)=>{
   const a=new Uint16Array(b.buffer)
   for(let j=0;j<1024;j++)raw.set(a.subarray(j*1024,(j+1)*1024),i%3*1024+(Math.floor(i/3)*1024+j)*size)
  })
  offset.set(x*1024-8192,y*1024-8192);atlas.needsUpdate=true
 }
 function distance(t){return Math.hypot(px-t[3],py-t[4])-t[5]}
 async function stream(){
  sx=px;sy=py
  for(const [t,m] of live)if(distance(t)>460){root.remove(m);m.geometry.dispose();live.delete(t)}
  const sorted=tiles.filter(t=>distance(t)<350&&!live.has(t)).sort((a,b)=>distance(a)-distance(b))
  await Promise.all([shade(),...sorted.map(t=>{
   if(!pending.has(t))pending.set(t,(t[0]===-1?access(t):bytes(t)).then(b=>{if(!disposed&&distance(t)<460)decode(t,b)}).finally(()=>pending.delete(t)))
   return pending.get(t)
  })])
 }
 function dispose(){
  disposed=true;root.removeFromParent();material.dispose();atlas.dispose();maps.forEach(m=>m.dispose())
  for(const m of live.values())m.geometry.dispose()
  packs.clear();if(train){train.geometry.dispose();train.dispose()}
 }
 try{await Promise.all([stream(),bytes(cabin).then(b=>decode(cabin,b))])}catch(e){dispose();throw e}
 scene.add(root)

 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0)
 let floor=stop===1?11.1:.13
 function nearby(x,z){
  const objects=[]
  for(const [t,m] of live)if(Math.hypot(t[3]-x,t[4]+z-origin)<t[5]+6)objects.push(m)

  return objects
 }
 function height(x,z){
  ray.set(new T.Vector3(x,floor+.55,z),down);ray.far=3
  const hit=ray.intersectObjects(nearby(x,z),true).find(h=>Math.abs(h.face.normal.y)>.55)
  floor=hit?hit.point.y:0
  return floor
 }
 function resolve(p,x,z,r){
  const dir=new T.Vector3(p.x-x,0,p.z-z),d=dir.length()
  if(!d)return false
  dir.normalize();ray.far=d+r
  ray.set(new T.Vector3(x,floor+1,z),dir)
  if(!ray.intersectObjects(nearby(x,z),true).length)return false
  p.x=x;p.z=z;return true
 }
 function update(p,camera,dt,night,time,driving){
  px=p.x;py=origin-p.z;sun=1-night;uniforms.day.value=sun
  if(Math.hypot(px-sx,py-sy)>32)stream().catch(e=>{last='';sx=Infinity;console.error(e)})
  if(train){
   const cycle=keys.at(-1)[0]-1
   if(timetableStart===undefined)timetableStart=stop===1&&firstArrival?firstArrival[0]-1-time*24:0
   for(let j=0;j<6;j++){
    const f=1+(time*24+timetableStart+j*cycle/6)%cycle
    let i=1;while(i<keys.length-1&&keys[i][0]<f)i++
    const [a,u,h]=keys[i-1],[b,v,k]=keys[i],t=(f-a)/(b-a)
    const pos=new T.Vector3(...u).lerp(new T.Vector3(...v),t)
    train.setMatrixAt(j,new T.Matrix4().makeRotationY(h+(k-h)*t).setPosition(pos))
   }
   train.instanceMatrix.needsUpdate=true
  }
  if(!driving){
   const eye=new T.Vector3(px,p.y+1.58,p.z),delta=camera.position.clone().sub(eye)
   ray.far=delta.length();ray.set(eye,delta.normalize())
   const hit=ray.intersectObjects(nearby(px,p.z),true)[0]
   if(hit)camera.position.copy(eye).addScaledVector(delta,Math.max(.1,hit.distance-.22))
  }
 }
 root.updateMatrixWorld(true)
 return {update,resolve,height,dispose,points,start:new T.Vector3(px,height(px,origin-py),origin-py)}
}

