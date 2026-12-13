import * as T from 'three'

// Each neighbourhood shares geometry, materials and a distance gate.
export function streetLife(scene,plan,mobile){
  const tiles=new Map(),signs=new Map()
  const cube=new T.BoxGeometry(),crown=new T.IcosahedronGeometry(1,1)
  const stone=new T.MeshStandardMaterial({roughness:.83})
  const light=new T.MeshBasicMaterial({toneMapped:false})
  const foliage=new T.MeshStandardMaterial({roughness:1})
  const o=new T.Object3D()
  function add(x,y,z,w,h,d,color,type=0,tilt=0,roll=0){
    const key=Math.floor(x/240)+','+Math.floor(z/240)
    if(!tiles.has(key))tiles.set(key,{x:Math.floor(x/240)*240+120,z:Math.floor(z/240)*240+120,group:new T.Group(),layers:[[],[],[]]})
    const tile=tiles.get(key)
    o.position.set(x,y,z);o.rotation.set(tilt,0,roll);o.scale.set(w,h,d);o.updateMatrix()
    tile.layers[type].push([o.matrix.clone(),color])
    return tile.group
  }
  for(const [i,[x,z]] of plan.trees.entries()){
    const s=.8+(i*13%7)/16
    add(x,2*s,z,.38,4*s,.38,0x705343)
    for(const side of [-1,1])add(x+side*s,(4.6+side*.52)*s,z,2.35*s,2.25*s,2.6*s,side>0?0x578243:0x365f39,2,i)
    add(x,6*s,z,2.2*s,1.85*s,2.25*s,i%3?0x729644:0x87a555,2)
  }
  // Suspended festival lights over the central market. Keep the vehicle corridor open.
  for(let z=17;z<90;z+=14){
    for(let x=-8;x<=8;x++){
      const y=6.1+.018*x*x
      add(x,y,z,1.06,.045,.045,0x283033,0,0,Math.atan(.036*x))
      add(x,y-.22,z,.06,.42,.06,0x262e34)
      add(x,y-.52,z,.29,.37,.29,[0xffbe66,0xf45943,0xffe2a3][(x+8)%3],1)
    }
    for(const x of [-8,8])add(x,3.62,z,.115,7.24,.115,0x455055)
  }
  const cGlow=document.createElement('canvas')
  cGlow.width=cGlow.height=128
  const brush=cGlow.getContext('2d'),gradient=brush.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'rgba(255,191,105,.54)')
  gradient.addColorStop(.45,'rgba(255,157,80,.22)')
  gradient.addColorStop(1,'rgba(255,126,50,0)')
  brush.fillStyle=gradient;brush.fillRect(0,0,128,128)
  const glow=new T.MeshBasicMaterial({map:new T.CanvasTexture(cGlow),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0})
  const pool=new T.PlaneGeometry(17,13)
  const pools=new T.InstancedMesh(pool,glow,plan.stations.length+6)
  let count=0
  function illuminate(x,z,y){
    o.position.set(x,y,z);o.rotation.set(-Math.PI/2,0,0);o.scale.setScalar(1);o.updateMatrix()
    pools.setMatrixAt(count++,o.matrix)
  }
  for(let z=17;z<90;z+=14)illuminate(0,z,.035)
  for(const stop of plan.stations)illuminate(stop.x,stop.z,.155)
  pools.count=count;scene.add(pools)
  const panel=new T.PlaneGeometry(6,1.16)
  for(const [i,{x,z,name}] of plan.stations.entries()){
    const roof=[0x934331,0x236263,0x345371][i%3],metal=0x303e43
    const group=add(x,.03,z,15,.22,8,0xb1aca3)
    for(const side of [-1,1]){
      for(const dx of [-6,0,6])add(x+dx,1.9,z+side*2.6,.21,3.65,.21,metal)
      add(x,4.14,z+side*1.8,14,.24,3.86,roof,0,side*.3)
      add(x,3.5,z+side*3.6,14,.24,.16,0xe4c692)
      add(x,3.31,z+side*3.5,13.8,.08,.08,0xffcf85,1)
      for(let n=-6;n<=6;n++)add(x+n,4.28,z+side*1.8,.055,.06,3.86,roof,0,side*.3)
      for(const dx of [-3,3]){
        add(x+dx,.58,z+side,3.2,.15,.55,0x936039)
        for(const foot of [-1,1])add(x+dx+foot,.34,z+side,.15,.44,.46,metal)
      }
    }
    add(x,4.76,z,14,.18,.24,metal)
    for(const dx of [-4,-2,2,4]){
      add(x+dx,3.06,z+2.9,.04,1,.04,metal)
      add(x+dx,2.55,z+2.9,.35,.46,.35,i%2?0xff7c45:0xffce72,1)
    }
    if(!signs.has(name)){
      const c=document.createElement('canvas');c.width=768;c.height=148
      const ctx=c.getContext('2d')
      ctx.fillStyle='#133639';ctx.fillRect(0,0,768,148)
      ctx.strokeStyle='#f0b762';ctx.lineWidth=5;ctx.strokeRect(6,6,756,136)
      ctx.fillStyle='#fff0cc';ctx.font='bold 86px sans-serif';ctx.textAlign='center';ctx.fillText(name,384,103,730)
      const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
      signs.set(name,new T.MeshBasicMaterial({map,toneMapped:false}))
    }
    for(const s of [-1,1]){
      const sign=new T.Mesh(panel,signs.get(name))
      sign.position.set(x,4,z+3.71*s);sign.rotation.y=s<0?Math.PI:0;group.add(sign)
    }
  }
  for(const tile of tiles.values()){
    tile.group.userData.lodManaged=true
    tile.layers.forEach((items,i)=>{
      if(!items.length)return
      const m=new T.InstancedMesh(i===2?crown:cube,[stone,light,foliage][i],items.length)
      items.forEach(([matrix,color],j)=>{m.setMatrixAt(j,matrix);m.setColorAt(j,new T.Color(color))})
      m.receiveShadow=true;tile.group.add(m)
    })
    delete tile.layers
    scene.add(tile.group)
  }
  let timer=0
  return {update(p,night,dt){
    timer-=dt;if(timer>0)return
    timer=.25;glow.opacity=night*.64;pools.visible=night>.02;light.color.setScalar(.28+night*1.6)
    for(const t of tiles.values())t.group.visible=(t.x-p.x)**2+(t.z-p.z)**2<(mobile?445:750)**2
  },dispose(){glow.map.dispose();for(const mat of signs.values())mat.map.dispose()}}
}
