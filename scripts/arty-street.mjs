// Preserve the CC0 body, indexed skin, KTX2 textures and compressed views verbatim.
import fs from 'node:fs'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const dir='dist/assets/models/tevy/people/'
const input=dir+'casual-walker-lod0.glb'
if(!fs.existsSync(input)){
  console.warn('Street avatar skipped: city models absent')
  process.exit(0)
}
const src=fs.readFileSync(input), end=20+src.readUInt32LE(12)
const doc=JSON.parse(src.subarray(20,end))
const chunks=[src.subarray(end+8)]
let offset=chunks[0].length
function save(data,type){
  const n=Number(type.at(-1))||1
  const a=new Float32Array(data)
  if(!a.every(Number.isFinite)||a.length%n)throw Error('Invalid attribute')
  const bufferView=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:a.byteLength})-1
  chunks.push(Buffer.from(a.buffer));offset+=a.byteLength
  const entry={bufferView,type,count:a.length/n,componentType:5126}
  if(type!=='VEC4'){
    entry.min=Array(n).fill(Infinity);entry.max=Array(n).fill(-Infinity)
    a.forEach((v,i)=>{entry.min[i%n]=Math.min(v,entry.min[i%n]);entry.max[i%n]=Math.max(v,entry.max[i%n])})
  }
  return doc.accessors.push(entry)-1
}
// Tint the jacket and cargos on the single UV atlas, leaving face and hands untouched.
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
await MeshoptDecoder.ready
const attrs=doc.meshes[0].primitives[0].attributes
const posView=doc.bufferViews[doc.accessors[attrs.POSITION].bufferView]
const ext=posView.extensions.EXT_meshopt_compression
const data=new Uint8Array(posView.byteLength)
MeshoptDecoder.decodeGltfBuffer(data,ext.count,ext.byteStride,chunks[0].subarray(ext.byteOffset,ext.byteOffset+ext.byteLength),ext.mode,ext.filter)
const samples=new DataView(data.buffer), colors=[]
for(let i=0;i<ext.count;i++){
  const coord=k=>samples.getInt16(i*ext.byteStride+2*k,true)/32767*.9
  const x=Math.abs(coord(0)),y=coord(1)+.9,z=coord(2)
  let tint=[1,1,1]
  if(y>.135&&y<.858&&x<.26)tint=[.72,.49,.22]
  if(y>=.858&&y<1.55&&x<.57)tint=x<.063&&z>.039?[2.1,2.1,2.1]:[.052,.06,.09]
  colors.push(...tint)
}
attrs.COLOR_0=save(colors,'VEC3')
const byName=new Map(doc.nodes.map((n,i)=>[n.name,i]))
const rig=doc.nodes.map(n=>{
  const o=new T.Group()
  if(n.translation)o.position.fromArray(n.translation)
  if(n.rotation)o.quaternion.fromArray(n.rotation)
  return o
})
doc.nodes.forEach((n,i)=>n.children?.forEach(k=>rig[i].add(rig[k])))
const bone=name=>rig[byName.get(name)]
const world=o=>o.getWorldQuaternion(new T.Quaternion())
const vec=(...v)=>new T.Vector3(...v)
const batches=new Map()
function detail(parent,name,color,g,x,y,z,rz=0){
  const id=parent+'/'+name
  if(!batches.has(id))batches.set(id,{parent,name,color,parts:[]})
  g=g.index?g.toNonIndexed():g
  g.deleteAttribute('uv')
  batches.get(id).parts.push(g.rotateZ(rz).translate(x,y,z))
}
const box=(w,h,d,r=.01)=>new RoundedBoxGeometry(w,h,d,2,r)
const dark=0x161822,edge=0x34394a,white=0xe6e8f3
detail('head','Teal hair',0x235d61,new T.SphereGeometry(1,30,14,0,2*Math.PI,0,1.77).scale(.104,.105,.117),0,.092,-.014)
detail('head','Teal hair',0x235d61,new T.SphereGeometry(1,24,12).scale(.094,.089,.059),0,.062,-.065)
for(let i=0;i<172;i++){
  const a=i*2.4,r=.35+.65*i/172,x=Math.cos(a)*r,z=Math.sin(a)*r
  const base=vec(.082*x,.188-.062*r,.093*z)
  const tip=vec(.101*x+.017,.198-.11*r+.012*Math.sin(i*9)+.032*Math.min(0,z),.113*z-.008)
  const mid=base.clone().lerp(tip,.48).add(vec(-.037,.032,.012*z))
  const curve=new T.QuadraticBezierCurve3(base,mid,tip)
  const g=new T.TubeGeometry(curve,7,.019,6,false),p=g.attributes.position
  for(let k=0;k<p.count;k++){
    const t=Math.floor(k/7)/7,c=curve.getPointAt(t)
    const v=vec().fromBufferAttribute(p,k).lerp(c,t*t)
    p.setXYZ(k,v.x,v.y,v.z)
  }
  g.computeVertexNormals()
  detail('head',i%3?'Mint fringe':'Hair highlights',i%3?0x347e7d:0x9bcfc2,g,0,0,0)
}
detail('chest','Black pack',dark,box(.282,.355,.142,.055),0,.028,-.155)
detail('chest','Black pocket',edge,box(.243,.123,.044,.018),0,-.057,-.234)
detail('chest','Black zipper',white,box(.206,.005,.006),0,-.018,-.257)
for(const s of [-1,1]){
  detail('chest','Black harness',edge,box(.041,.265,.035),s*.119,.068,.115,-s*.17)
  detail('chest','White crest',white,box(.013,.088,.007),s*.017,.103,-.228,s*.4)
  detail('chest','Black collar',dark,box(.071,.119,.049),s*.085,.152,.094,s*.49)
  detail('thigh_'+(s>0?'L':'R'),'Black cargo',0x383c38,box(.05,.146,.129),s*.089,.211,0)
}
detail('chest','White crest',white,box(.044,.01,.006),0,.091,-.228)
// Raised stitching, hardware and pendant.
for(const side of [-1,1]){
  detail('chest','Black binding',edge,box(.009,.274,.008),side*.124,.035,-.215)
  detail('chest','Silver buckle',0x989ea6,box(.045,.028,.014),side*.125,.113,.137)
  detail('chest','Silver chain',0xd9a84b,box(.004,.176,.004),side*.041,.132,.15,-side*.47)
  detail('chest','White crown',white,box(.008,.032,.006),side*.023,.17,-.229,-side*.5)
  detail('chest','White crown',white,box(.01,.026,.006),side*.007,.168,-.229,side*.4)
}
detail('chest','Silver pendant',0xffcb72,box(.029,.044,.007,.004),0,.036,.152)
detail('chest','White crown',white,box(.052,.006,.006),0,.153,-.229)
detail('hand_L','Black watch',dark,new T.TorusGeometry(.04,.008,8,32).rotateX(Math.PI/2),0,-.01,0)
detail('hand_L','Silver dial',0xeabc67,new T.CylinderGeometry(.021,.021,.009,20).rotateX(Math.PI/2),0,-.01,.04)
// Fine facial hair follows the head joint.
for(const sign of [-1,1]){
  const path=new T.QuadraticBezierCurve3(vec(0,.001,.087),vec(.015*sign,.005,.083),vec(.029*sign,-.006,.074))
  detail('head','Stubble',0x372927,new T.TubeGeometry(path,12,.0034,6,false),0,0,0)
}
detail('head','Stubble',0x382b29,new T.SphereGeometry(1,20,12).scale(.021,.008,.006),0,-.039,.071)
for(const {parent,name,color,parts} of batches.values()){
  const g=mergeGeometries(parts)
  const material=doc.materials.push({name,pbrMetallicRoughness:{baseColorFactor:[...new T.Color(color).toArray(),1],metallicFactor:0,roughnessFactor:.62}})-1
  const attributes={POSITION:save(g.attributes.position.array,'VEC3'),NORMAL:save(g.attributes.normal.array,'VEC3')}
  const mesh=doc.meshes.push({name,primitives:[{attributes,material}]})-1
  doc.nodes[byName.get(parent)].children.push(doc.nodes.push({name,mesh,extras:{streetDetail:true}})-1)
}
// Solve directions in bind space, then transform back to local joints. Preserve limb lengths.
const durations={run:.68,jump:.74,crouch:1.4,ride:1,aim:1.25,shoot:.26,punchLeft:.56,punchRight:.58,kickFront:.78,kickSide:.94,kickRoundhouse:.92,uppercut:.62,punchBoxing:.66,block:1.2,shootDual:.32,shootMilitary:.3,jog:.82,cover:1.6,coverAim:1.4,coverWalk:1.12,crouchWalk:1.06,shootCrouch:.34,shootCar:.38,driveCar:2.1,climbWall:1.28,ladder:1,doorOpen:.6,doorClose:.52}
for(const [key,duration] of Object.entries(durations)){
  const count=Math.ceil(duration*30),times=[],tracks=new Map()
  function write(name,q){
    if(!tracks.has(name))tracks.set(name,[])
    const a=tracks.get(name),v=q.normalize().toArray()
    const flip=a.length&&v.reduce((sum,x,i)=>sum+x*a[a.length-4+i],0)<0
    a.push(...v.map(x=>flip?-x:x))
  }
  function point(name,child,target,parentQ){
    const b=bone(name),q=world(b)
    const dir=bone(child).position.clone().normalize().applyQuaternion(q)
    const next=new T.Quaternion().setFromUnitVectors(dir,target.normalize()).multiply(q)
    write(name,(parentQ||world(b.parent)).clone().invert().multiply(next))
    return next
  }
  for(let i=0;i<=count;i++){
    const t=i/count,w=Math.sin(t*Math.PI*2),f=Math.sin(t*Math.PI)**2
    times.push(duration*t)
    const seated=['ride','driveCar','shootCar'].includes(key)
    const low=['crouch','crouchWalk','shootCrouch','cover','coverAim','coverWalk'].includes(key)
    const door=key.startsWith('door')
    const kick=key.startsWith('kick'), punch=key.startsWith('punch')||key==='uppercut'
    const shot=key.startsWith('shoot'),moving=key==='run'||key==='jog'
    const pulse=shot?Math.sin(Math.PI*t)**4:0
    const twist=door?.38*f:key==='shootCar'?-.46:key.startsWith('cover')?.31:punch?(key==='punchLeft'?-.43:.43)*(f**2-.23*w):kick?(key==='kickFront'?.16:.48)*f:moving?.17*w:0
    const lean=kick?-.22*f:moving?.19:low?.22:punch?.12*f:shot?-.055*pulse:0
    function turn(name,x,y,z){
      write(name,bone(name).quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z))))
    }
    turn('spine',lean*.55,twist*.46,kick?-.13*f:0)
    turn('chest',lean*.45,twist*.54,moving?w*.046:0)
    turn('neck',-lean*.64,-twist*.72,0)
    turn('head',.018*w,0,0)
    for(const side of ['L','R']){
      const s=side==='L'?1:-1,swing=s*w
      let arm=vec(.14*s,-1,.04),lower=vec(.02*s,-1,.32)
      let thigh=0,knee=0
      if(moving){
        thigh=.27+.77*swing;knee=.58+.65*Math.max(0,-swing)+.32*Math.max(0,s*Math.cos(t*2*Math.PI))
        arm=vec(.19*s,-1,-.96*swing);lower=vec(-.13*s,-.35-.73*swing,1)
      }
      if(key==='jog'){thigh*=.66;knee*=.68;arm.z*=.62}
      if(key==='jump'){thigh=f*(s>0?1.05:.52);knee=1.29*f;arm.z=-.75*f;lower.z+=1.5*f}
      if(low||seated){thigh=seated?1.49:.94;knee=seated?1.51:1.81;arm.z=.55;lower=vec(0,.21,1)}
      if(key==='aim'||shot){
        const dual=key==='shootDual',offset=key==='shootMilitary'?.16:0
        arm=vec(.13*s,-.24-.12*pulse-offset,1)
        lower=vec((dual?-.09:-.52)*s,.23+.32*pulse+offset,1)
      }
      if(key.endsWith('Walk')){thigh+=swing*.26;knee+=.22*Math.max(0,swing);arm.z-=swing*.16}
      if(key==='cover'||key==='coverWalk'){arm=vec(.15*s,-.8,.36);lower=vec(-.25*s,1,.29)}
      if(key==='coverAim'){arm=vec(.12*s,-.2,1);lower=vec(-.46*s,.26,1)}
      if(key==='driveCar'||(key==='shootCar'&&s>0)){arm=vec(s*.11,-.64,.72);lower=vec(-s*.1,.3,1);thigh=1.32;knee=1.02}
      if(key==='shootCar'&&s<0){arm=vec(-.68,-.15,.7);lower=vec(-.71,.18+.19*pulse,.7)}
      if(door&&s<0){const a=key==='doorOpen'?t:1-t;arm=vec(-.34*f,-1+.67*f,.24+.63*f);lower=vec(-.5*a,.16,1)}
      if(key==='ladder'||key==='climbWall'){
        const reach=key==='ladder'?swing:1-2*t
        arm=vec(.15*s,.18+.9*reach,.7);lower=vec(0,.8+.24*reach,.53)
        thigh=.77-.53*reach;knee=1.15-.55*reach
      }
      if(punch||kick||key==='block'){
        const reach=(key==='punchLeft'?s>0:s<0)?f**2:0
        arm=vec(.18*s,-.88+.84*reach,.36+.64*reach)
        lower=vec(-.24*s,.9-.83*reach,.46+.54*reach)
        if(key==='uppercut'&&s<0){arm.y=-.93+.8*reach;lower=vec(.22,.93,.5-.32*reach)}
        if(key==='punchBoxing'&&s<0){arm.x-=.47*f;lower.x+=1.4*reach;lower.z-=.52*reach}
        if(key==='block'){arm=vec(.13*s,-.63,1);lower=vec(-.36*s,1,.07)}
        if(kick&&s===(key==='kickSide'?1:-1)){
          thigh=1.61*f;knee=1.17*Math.sin(2*Math.PI*t)**2
          arm.x+=s*.76*f
        }
      }
      if(punch||kick||shot||key==='block'){
        for(const finger of ['index','middle','ring','pinky'])for(const joint of ['01','02','03']){
          const name= finger+'_'+joint+'_'+side
          const digit=bone(name)
          const bend=vec(-s,-.45,0).applyQuaternion(world(digit).invert())
          const axis=vec(0,1,0).cross(bend).normalize()
          write(name,digit.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(axis,shot?.47:.97)))
        }
      }
      const elbow=point('upperarm_'+side,'forearm_'+side,arm)
      point('forearm_'+side,'hand_'+side,lower,elbow)
      const angle=key==='kickSide'&&s>0?1.31*f:key==='kickRoundhouse'&&s<0?1.43*w*f:0
      const leg=a=>vec(.01*s+Math.sin(angle)*Math.sin(a),-Math.cos(a),Math.cos(angle)*Math.sin(a))
      const hip=point('thigh_'+side,'calf_'+side,leg(thigh))
      const shin=point('calf_'+side,'foot_'+side,leg(thigh-knee),hip)
      write('foot_'+side,shin.clone().invert().multiply(world(bone('foot_'+side))))
    }
  }
  const input=save(times,'SCALAR'),samplers=[],channels=[]
  for(const [name,values] of tracks){
    const sampler=samplers.push({input,output:save(values,'VEC4'),interpolation:'LINEAR'})-1
    channels.push({sampler,target:{node:byName.get(name),path:'rotation'}})
  }
  if(key.startsWith('kick')||key.startsWith('punch')||key==='uppercut'){
    const pos=bone('hips').position
    const values=times.flatMap(time=>{
      const weight=Math.sin(Math.PI*time/duration)**2
      return [pos.x+(key.startsWith('kick')?(key==='kickSide'?-.075:.075):0)*weight,pos.y-.016*weight,pos.z+.024*weight]
    })
    channels.push({sampler:samplers.push({input,output:save(values,'VEC3')})-1,target:{node:byName.get('hips'),path:'translation'}})
  }
  if(/^(ride|driveCar|shootCar|crouch|crouchWalk|shootCrouch|cover|coverAim|coverWalk)$/.test(key)){
    const pos=bone('hips').position.clone();pos.y-=/^(ride|driveCar|shootCar)$/.test(key)?.38:.31
    channels.push({sampler:samplers.push({input,output:save(times.flatMap(()=>pos.toArray()),'VEC3')})-1,target:{node:byName.get('hips'),path:'translation'}})
  }
  doc.animations.push({name:'arty_'+key,channels,samplers})
}
doc.buffers[0].byteLength=offset
const json=Buffer.from(JSON.stringify(doc)),len=Math.ceil(json.length/4)*4
const header=Buffer.alloc(20+len+8,32)
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(header.length+offset,8)
header.writeUInt32LE(len,12);header.write('JSON',16);json.copy(header,20)
header.writeUInt32LE(offset,20+len);header.write('BIN\0',24+len)
fs.writeFileSync(dir+'arty-hero-lod0.glb',Buffer.concat([header,...chunks]))
console.log('Arty Street',doc.skins[0].joints.length,'joints',doc.animations.length,'clips')
