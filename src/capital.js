import * as T from 'three'

// Blocks north of the old industrial belt. Each block shares a single draw call.
export function capital(scene, mobile){
  const cells=[],solids=[],climbs=[]
  const cube=new T.BoxGeometry(),surface=new T.MeshStandardMaterial({roughness:.76})
  const lit=new T.MeshBasicMaterial(),lights=[]
  const labels=new Map()
  function label(text,x,y,z,w){
    if(!labels.has(text)){
      const c=document.createElement('canvas');c.width=1024;c.height=128
      const ctx=c.getContext('2d');ctx.fillStyle='#064951';ctx.fillRect(0,0,1024,128)
      ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 68px sans-serif';ctx.fillText(text,512,86,970)
      const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
      labels.set(text,new T.MeshBasicMaterial({map,side:T.DoubleSide}))
    }
    const m=new T.Mesh(new T.PlaneGeometry(w,w/8),labels.get(text));m.position.set(x,y,z);scene.add(m)
  }
  function block(x,z,build){
    const list=[],glow=[]
    function box(dx,y,dz,w,h,d,color,light=false,solid=false){
      ;(light?glow:list).push([dx,y,dz,w,h,d,color])
      if(solid)solids.push({minX:x+dx-w/2,maxX:x+dx+w/2,minZ:z+dz-d/2,maxZ:z+dz+d/2})
    }
    build(box)
    for(const data of [list,glow]){
      if(!data.length)continue
      const m=new T.InstancedMesh(cube,data===list?surface:lit,data.length)
      const o=new T.Object3D()
      data.forEach(([a,b,c,w,h,d,col],i)=>{
        o.position.set(a,b,c);o.scale.set(w,h,d);o.updateMatrix()
        m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(col))
      })
      m.position.set(x,0,z);scene.add(m);cells.push(m)
      if(data===glow)lights.push(m)
    }
  }
  const road=0x42484f,white=0xebe6d6,glass=0x254756
  block(0,-1200,b=>{
    b(0,-.37,0,3630,.5,730,0x768166)
    for(const z of [-1000,-1160,-1320,-1490]){
      b(0,-.065,z+1200,3500,.12,18,road)
      for(let x=-1730;x<=1730;x+=14)b(x,.007,z+1200,6,.013,.16,white)
    }
    for(const x of [-1740,-1560,-1380,-1200,-960,-720,-480,-240,0,240,480,720,960,1200,1380,1560,1740]){
      const end=Math.abs(x)<960?-1160:-1490
      const start=Math.abs(x)>=1200?-858:-998
      b(x,-.073,1200+(start+end)/2,16,.12,start-end+16,road)
      for(let z=end+16;z<start-10;z+=14)b(x,.01,z+1200,.18,.013,5,white)
    }
  })
  for(const x of [-1740,-1560,-1380,-1200,1200,1380,1560,1740]){
    label('↑ สนามบินบางพลี  •  AIRPORT',x,6,-905,15)
    block(x,-905,b=>{for(const s of [-1,1])b(s*8,3,0,.22,6,.22,glass)})
  }
  for(const s of [-1,1])for(const [j,x] of [120,360,600,840,1080,1290,1470,1650].entries()){
    for(const z of [-1080,-1240,-1405]){
      if(j<4&&z!==-1080)continue
      block(x*s,z,b=>{
        const span=j<5?220:160
        b(0,.02,0,span,.12,138,0xaaa99e)
        for(const dx of [-.32,0,.32])for(const k of [-1,1]){
          const cx=dx*span,cz=k*36
          const floors=4+Math.abs(Math.round(cx*3+z/5+j*7+s*2))%(j<4?22:12)
          const h=floors*3.35,w=j<5?44:35
          b(cx,h/2,cz,w,h,42,[0xd7cfbd,0xb2bdc4,0x789498,0xc9aca0][floors%4],false,true)
          b(cx,h+1.4,cz,16,3,13,0x788186)
          for(let f=0;f<floors;f++){
            const y=f*3.35+1.84
            for(const face of [-1,1]){
              b(cx,y,cz+face*21,w-2,2,.22,glass)
              for(let i=-2;i<=2;i++)if((i+f+j)%3===0)b(cx+i*6,y,cz+face*21.15,4.6,1.75,.1,0xffdc98,true)
            }
            b(cx,y,cz,w+.22,1.86,37,glass)
          }
          b(cx,3.6,cz+k*23,w,.28,5,0x526470)
          for(const off of [-1,1])b(cx+off*(w/2-2),1.8,cz+k*24,.35,3.6,.35,white)
        }
      })
      label(j<4?'บางพลี ซิตี้':s<0?'เมืองตะวันตก':'นครตะวันออก',s*x,6,z+57.4,22)
    }
  }
  block(0,-1240,b=>{
    b(0,.02,0,1770,.11,132,0x9ba3a4)
    b(0,11,0,340,22,66,glass,false,true)
    for(let x=-168;x<=168;x+=12){
      b(x,11,34,.75,22,1,white)
      b(x,23,0,11.9,1.5+1.2*Math.cos(x*.08),83,white)
      b(x,9,42,12,.3,.6,0x82ffff,true)
    }
    b(0,9,38,350,.6,12,white)
    for(const side of [-1,1]){
      const x=side*235
      b(x,23,0,13,46,13,white,false,true);b(x,48,0,29,8,29,glass);b(x,53,0,31,2,31,white)
      for(let i=0;i<5;i++){
        const a=side*(320+i*115)
        b(a,8,0,82,16,55,0xbabec2,false,true);b(a,7,28,72,14,.28,0x465568)
        b(a,17,0,86,2,59,white)
      }
    }
  })
  label('ท่าอากาศยานบางพลี   BANG PHLI AIRPORT',0,16,-1204,79)
  block(0,-1400,b=>{
    b(0,.018,0,1760,.09,62,0x30343a)
    for(let x=-860;x<880;x+=24){
      b(x,.075,0,12,.02,.8,white)
      for(const s of [-1,1])b(x,.18,s*29,.6,.28,.6,0x7ddaff,true)
    }
    for(const x of [-480,0,480]){
      b(x,4,0,46,6,5,white);b(x,4,0,10,1,45,white)
      b(x-18,8,0,6,10,1,0x187891);b(x-18,6,0,6,.7,15,white)
      for(const s of [-1,1])b(x,2,s*9,7,3,3,glass)
    }
  })
  for(const x of [-24,24]){
    const z=-1187
    block(x,z,b=>{
      b(0,.86,0,8,1.72,.48,0x87939c,false,true)
      for(const dx of [-.6,.6])b(dx,1,.42,.08,2,.08,white)
      for(let i=1;i<=5;i++)b(0,i*.33,.42,1.23,.065,.08,white)
    })
    climbs.push({x,z})
  }
  let elapsed=0
  return {climbs,blocked(x,z,r){
    return z< -990&&solids.some(b=>x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r)
  },update(p,night,dt){
    elapsed-=dt;if(elapsed>0)return;elapsed=.24
    lit.color.setScalar(.16+night*1.6)
    for(const cell of cells)cell.visible=cell.count>500&&cell.position.x===0||Math.abs(cell.position.z-p.z)<(mobile?630:960)&&Math.abs(cell.position.x-p.x)<(cell.position.x===0?1750:mobile?650:960)
  }}
}
