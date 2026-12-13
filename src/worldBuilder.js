import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const CATALOG = {
  road:{label:'ถนนเมือง',w:18,d:8,h:.18,kind:'road'},
  sidewalk:{label:'ฟุตบาท/ทางเท้า',w:18,d:3.2,h:.24,kind:'road'},
  speedbump:{label:'ลูกระนาดชะลอความเร็ว',w:8.2,d:.72,h:.16,kind:'road'},
  grass:{label:'แปลงหญ้าจริง 3 มิติ',w:12,d:12,h:.25,kind:'green'},
  shrub:{label:'พุ่มไม้ประดับ',w:3,d:3,h:2,kind:'green'},

  plaza:{label:'ลานคอนกรีต',w:18,d:18,h:.2,kind:'road'},
  parking:{label:'ลานจอดรถ',w:20,d:18,h:.2,kind:'road'},
  fence:{label:'รั้วชุมชน',w:12,d:1,h:1.8,kind:'road'},
  water:{label:'บ่อน้ำ',w:24,d:18,h:.2,kind:'water'},
  bridge:{label:'สะพานข้ามคลอง',w:18,d:34,h:1,kind:'bridge'},
  house:{label:'บ้านไทยยกพื้น',w:12,d:14,h:8.2,kind:'home'},
  temple:{label:'วัดและศาลาไทย',w:24,d:26,h:16,kind:'service'},
  townhouse:{label:'ตึกแถวไทย',w:9,d:13,h:12,kind:'shop'},

  shop:{label:'ร้านค้าชุมชน',w:10,d:9,h:8,kind:'shop'},
  seven:{label:'ร้านสะดวกซื้อ 24 ชม.',w:22,d:16,h:7,kind:'market'},
  bigc:{label:'ไฮเปอร์มาร์เก็ต',w:42,d:30,h:12,kind:'market'},
  lotus:{label:'ซูเปอร์มาร์เก็ต',w:34,d:26,h:10,kind:'market'},
  goldshop:{label:'ร้านทอง',w:10,d:9,h:7,kind:'shop'},
  phone:{label:'ร้านซ่อมมือถือ',w:9,d:8,h:7,kind:'shop'},
  laundry:{label:'ร้านซักอบรีด 24 ชม.',w:12,d:9,h:7,kind:'shop'},
  restaurant:{label:'ร้านอาหาร',w:14,d:12,h:7,kind:'shop'},
  apartment:{label:'อพาร์ตเมนต์',w:18,d:14,h:22,kind:'tower'},
  tower:{label:'อาคารสำนักงาน',w:24,d:20,h:42,kind:'tower'},
  factory:{label:'โรงงาน',w:38,d:30,h:12,kind:'factory'},
  warehouse:{label:'คลังสินค้า',w:30,d:24,h:9,kind:'factory'},
  gasstation:{label:'ปั๊มน้ำมัน',w:26,d:22,h:7,kind:'service'},
  hospital:{label:'โรงพยาบาล',w:30,d:24,h:13,kind:'service'},
  police:{label:'สถานีตำรวจ',w:22,d:18,h:9,kind:'service'},
  park:{label:'สวนสาธารณะ',w:22,d:20,h:.3,kind:'green'},
  playground:{label:'สนามเด็กเล่น',w:18,d:15,h:.3,kind:'green'},
  sport:{label:'สนามกีฬา',w:38,d:26,h:.4,kind:'green'},
  pool:{label:'สระว่ายน้ำ',w:22,d:12,h:1,kind:'water'},
  canal:{label:'คลอง/แหล่งน้ำ',w:40,d:16,h:.2,kind:'water'},
  streetlight:{label:'เสาไฟถนน',w:1,d:1,h:8,kind:'light'},
  tree:{label:'ต้นไม้ 3 มิติ',w:7,d:7,h:10,kind:'green'},
  clothing:{label:'ร้านขายเสื้อผ้า',w:16,d:13,h:7,kind:'shop'},
  barber:{label:'ร้านตัดผม',w:12,d:11,h:7,kind:'shop'},
  gunshop:{label:'ร้านขายอุปกรณ์ป้องกันตัว (เกม)',w:14,d:12,h:7,kind:'shop'},
  autoshop:{label:'อู่ซ่อมรถ',w:28,d:22,h:9,kind:'service'},
  spraybooth:{label:'ศูนย์พ่นสีรถ',w:30,d:24,h:9,kind:'service'},
  dealer:{label:'โชว์รูมขายรถ',w:34,d:26,h:9,kind:'service'},
  freshmarket:{label:'ตลาดสด',w:32,d:28,h:8,kind:'market'},
  foodcart:{label:'รถพ่วงขายอาหาร',w:4.8,d:3.8,h:3.9,kind:'street'},
  mall:{label:'ห้างสรรพสินค้า GLB',w:70,d:55,h:25,kind:'market'},
  department:{label:'ห้าง/ดีพาร์ตเมนต์ GLB',w:42,d:34,h:18,kind:'market'},
  fastFood:{label:'ร้านอาหารฟาสต์ฟู้ด GLB',w:24,d:20,h:8.5,kind:'shop'},
  busStation:{label:'สถานีรถประจำทาง GLB',w:30,d:24,h:9,kind:'service'},
  metroStation:{label:'สถานีรถไฟฟ้ายกระดับ GLB',w:46,d:24,h:9,kind:'service'},
  train:{label:'ตู้รถไฟฟ้า GLB',w:18.5,d:3.1,h:3.5,kind:'vehicle'},
  tuktuk:{label:'รถตุ๊กตุ๊กไทย GLB',w:3.4,d:1.5,h:1.8,kind:'vehicle'},
  bus:{label:'รถเมล์ประจำทาง GLB',w:10.4,d:2.6,h:3.2,kind:'vehicle'},
  busStop:{label:'ศาลาพักรถเมล์ GLB',w:7,d:3,h:3.3,kind:'road'},
  flyover:{label:'สะพานทางด่วน GLB',w:56,d:28,h:9,kind:'bridge'},
  sedan:{label:'รถเก๋ง 3D GLB',w:5.25,d:2.05,h:1.68,kind:'vehicle'},
  pickup:{label:'รถกระบะ 3D GLB',w:5.9,d:2.18,h:1.92,kind:'vehicle'},
  motorcycle:{label:'มอเตอร์ไซค์ 3D GLB',w:2.4,d:.92,h:1.55,kind:'vehicle'},
  taxi:{label:'รถแท็กซี่ 3D GLB',w:5.25,d:2.05,h:1.68,kind:'vehicle'},
  school:{label:'โรงเรียน',w:24,d:30,h:13,kind:'service'},
  carwash:{label:'ศูนย์ล้างรถ',w:28,d:22,h:8,kind:'service'},
  sportsfield:{label:'สนามกีฬาและอัฒจันทร์',w:30,d:28,h:1,kind:'green'}
};

export const WORLD_BUILDER_GLB_PATHS={
    house:'mint/thai-stilt-house.glb',townhouse:'mint/townhouse-row.glb',shop:'mint/asian-shophouse-row.glb',
    seven:'mint/supermarket.glb',bigc:'mint/supermarket.glb',lotus:'mint/supermarket.glb',
    goldshop:'mint/asian-shophouse-row.glb',phone:'mint/asian-shophouse-row.glb',laundry:'mint/asian-shophouse-row.glb',restaurant:'mint/asian-shophouse-row.glb',
    clothing:'mint/asian-shophouse-row.glb',barber:'mint/asian-shophouse-row.glb',gunshop:'mint/asian-shophouse-row.glb',
    apartment:'mint/modern-apartment-building.glb',tower:'mint/modern-apartment-building.glb',factory:'mint/modern-factory-building.glb',
    warehouse:'mint/industrial-metal-warehouse.glb',gasstation:'mint/modern-gas-station.glb',hospital:'mint/hospital-building.glb',
    police:'mint/police-station-building.glb',school:'mint/modern-school-building.glb',freshmarket:'mint/open-air-street-market.glb',
    sedan:'mint/sedan.glb',pickup:'mint/pickup.glb',motorcycle:'mint/motorcycle.glb',taxi:'kenney/vehicles/k-car-taxi.glb',
    streetlight:'mint/double-arm-street-lamp.glb',tree:'mint/palm-tree.glb',
    mall:'mint/modern-shopping-mall.glb',department:'mint/department-store.glb',fastFood:'mint/fast-food-restaurant.glb',busStation:'mint/bus-station.glb',
    metroStation:'mint/elevated-metro-station.glb',train:'mint/blue-metro-train-car.glb',tuktuk:'mint/thai-tuk-tuk.glb',bus:'mint/city-transit-bus.glb',busStop:'mint/bus-stop-shelter.glb',flyover:'tevy/city/concrete-overpass-lod1.glb'
  };



const COLORS={wall:0xd6cbbb,roof:0x78564a,glass:0x5e98a8,trim:0xf0e7d4,ground:0x4b5558,green:0x477b4d,water:0x197f9a,neon:0xff4cbe};

const sharedProceduralTextures=new Set();
let sharedFacadePbrMaps=null;

// Small shared texture set: adds real surface response without creating a unique
// 512px texture for every building. These maps are generated locally and need no network.
function getFacadePbrMaps(){
  if(sharedFacadePbrMaps)return sharedFacadePbrMaps;
  const size=512;
  const makeCanvas=()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=size;return canvas;};
  const wallCanvas=makeCanvas(),wallCtx=wallCanvas.getContext('2d');
  wallCtx.fillStyle='#d9d1c4';wallCtx.fillRect(0,0,size,size);
  let seed=173;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<24000;i++){
    const shade=Math.floor(random()*34)-17;
    wallCtx.fillStyle='rgba('+[shade+128,shade+123,shade+112].join(',')+','+(0.025+random()*.07)+')';
    const x=random()*size,y=random()*size;
    wallCtx.fillRect(x,y,.5+random()*2,.5+random()*2);
  }
  // Very subtle rain streaks and plaster variation, avoiding a noisy tiled look.
  for(let i=0;i<85;i++){
    const x=random()*size,w=.5+random()*2;
    const gradient=wallCtx.createLinearGradient(x,0,x, size);
    gradient.addColorStop(0,'rgba(70,65,57,0)');
    gradient.addColorStop(.25,'rgba(70,65,57,'+(0.015+random()*.025)+')');
    gradient.addColorStop(1,'rgba(70,65,57,0)');
    wallCtx.fillStyle=gradient;wallCtx.fillRect(x,0,w,size);
  }
  const roofCanvas=makeCanvas(),roofCtx=roofCanvas.getContext('2d');
  roofCtx.fillStyle='#966052';roofCtx.fillRect(0,0,size,size);
  for(let row=0;row<32;row++){
    const y=row*16;
    roofCtx.fillStyle=row%2?'rgba(45,28,24,.16)':'rgba(255,207,166,.13)';
    roofCtx.fillRect(0,y,size,2);
    for(let col=-1;col<17;col++){
      const x=col*32+(row%2)*16;
      roofCtx.strokeStyle='rgba(48,30,26,.2)';roofCtx.lineWidth=1;
      roofCtx.beginPath();roofCtx.moveTo(x,y);roofCtx.lineTo(x,y+16);roofCtx.stroke();
      roofCtx.fillStyle='rgba(255,221,190,'+(0.025+random()*.045)+')';
      roofCtx.fillRect(x+2,y+3,27,9);
    }
  }
  const makeRoughness=(base,variation)=>{
    const canvas=makeCanvas(),ctx=canvas.getContext('2d');
    ctx.fillStyle='rgb('+base+','+base+','+base+')';ctx.fillRect(0,0,size,size);
    for(let i=0;i<11000;i++){
      const v=Math.max(0,Math.min(255,base+(random()-.5)*variation*2));
      ctx.fillStyle='rgba('+Math.round(v)+','+Math.round(v)+','+Math.round(v)+',.22)';
      ctx.fillRect(random()*size,random()*size,1+random()*3,1+random()*3);
    }
    return canvas;
  };
  const makeNormal=(strength)=>{
    const canvas=makeCanvas(),ctx=canvas.getContext('2d');
    const image=ctx.createImageData(size,size),heightAt=(x,y)=>{
      const a=Math.sin(x*.115)*Math.cos(y*.091);
      const b=Math.sin((x+y)*.43)*.18;
      const c=Math.cos(x*.79+y*.61)*.07;
      return a*.35+b+c;
    };
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const dx=(heightAt((x+1)%size,y)-heightAt((x+size-1)%size,y))*strength;
      const dy=(heightAt(x,(y+1)%size)-heightAt(x,(y+size-1)%size))*strength;
      const i=(y*size+x)*4;
      const nx=-dx,ny=-dy,nz=1,len=Math.hypot(nx,ny,nz)||1;
      image.data[i]=Math.round((nx/len*.5+.5)*255);
      image.data[i+1]=Math.round((ny/len*.5+.5)*255);
      image.data[i+2]=Math.round((nz/len*.5+.5)*255);
      image.data[i+3]=255;
    }
    ctx.putImageData(image,0,0);return canvas;
  };
  const texture=(canvas,colorSpace=false)=>{
    const map=new THREE.CanvasTexture(canvas);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.repeat.set(2,2);map.anisotropy=8;
    if(colorSpace)map.colorSpace=THREE.SRGBColorSpace;
    sharedProceduralTextures.add(map);return map;
  };
  sharedFacadePbrMaps={
    wallColor:texture(wallCanvas,true),
    wallRoughness:texture(makeRoughness(218,24)),
    wallNormal:texture(makeNormal(2.2)),
    roofColor:texture(roofCanvas,true),
    roofRoughness:texture(makeRoughness(226,18)),
    roofNormal:texture(makeNormal(1.15))
  };
  return sharedFacadePbrMaps;
}
const mat=(color,roughness=.82,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const box=(group,w,h,d,material,x,y,z)=>{const mesh=new THREE.Mesh(new RoundedBoxGeometry(Math.max(.04,w),Math.max(.04,h),Math.max(.04,d),3,.075),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;};

export function makeAsset(type,ghost=false){
  const def=CATALOG[type]||CATALOG.shop,group=new THREE.Group();
  group.userData={builderObject:true,type,label:def.label,width:def.w,depth:def.d,worldSolid:['shop','market','service','home','tower','factory'].includes(def.kind)||['foodcart','streetlight','fence'].includes(type),walkIn:['shop','market','service','home','tower','factory'].includes(def.kind)};
  const fade=ghost?.48:1;
  const wall=mat(ghost?0x9bd7ed:COLORS.wall,.82),roof=mat(ghost?0x6fb5d0:COLORS.roof,.9),glass=mat(ghost?0xb5f2ff:COLORS.glass,.24,.15),trim=mat(ghost?0xcaf6ff:COLORS.trim,.6),dark=mat(0x26343a),neon=new THREE.MeshStandardMaterial({color:ghost?0xc9f5ff:COLORS.neon,emissive:ghost?0x55bde0:0xd51b83,emissiveIntensity:ghost?.5:1.4,roughness:.35});
  if(!ghost){
    const pbr=getFacadePbrMaps();
    wall.map=pbr.wallColor;wall.roughnessMap=pbr.wallRoughness;wall.normalMap=pbr.wallNormal;wall.normalScale.set(.2,.2);
    roof.map=pbr.roofColor;roof.roughnessMap=pbr.roofRoughness;roof.normalMap=pbr.roofNormal;roof.normalScale.set(.12,.12);
  }
  [wall,roof,glass,trim,dark,neon].forEach(m=>{if(ghost){m.transparent=true;m.opacity=fade;m.depthWrite=false;}});
  if(type==='sidewalk'){
    const concrete=mat(0xb9b8af,.94),curb=mat(0x858b89,.9),tactile=mat(0xd2b66e,.9);
    box(group,def.w,.18,def.d,concrete,0,.09,0);
    box(group,def.w,.24,.22,curb,0,.12,-def.d/2+.11);
    box(group,def.w,.24,.22,curb,0,.12,def.d/2-.11);
    for(let x=-def.w/2+1;x<def.w/2;x+=2.4){box(group,.035,.012,def.d-.5,curb,x,.19,0);}
    box(group,def.w*.22,.025,.48,tactile,0,.205,def.d*.28);
    group.userData.worldSolid=false;
  } else if(type==='speedbump'){
    const rubber=mat(0x353b3d,.88),stripe=mat(0xe6d9a7,.78);
    const crown=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,def.w,24,1,false,0,Math.PI),rubber);crown.rotation.z=Math.PI/2;crown.position.y=.13;group.add(crown);
    box(group,def.w,.12,def.d,rubber,0,.06,0);
    for(let x=-def.w/2+1;x<def.w/2;x+=2.2)box(group,.85,.015,def.d+.04,stripe,x,.125,0);
  } else if(type==='grass'){
    const soil=mat(0x4d4936,.98),bladeMats=[0x477b3d,0x5d9148,0x729d4f,0x3d6b37].map(c=>mat(c,.96));
    box(group,def.w,.22,def.d,soil,0,.11,0);
    const count=ghost?36:260,bladeGeo=new THREE.ConeGeometry(.055,.62,5);
    const blades=new THREE.InstancedMesh(bladeGeo,bladeMats[0],count);const dummy=new THREE.Object3D();
    for(let i=0;i<count;i++){const x=(Math.random()-.5)*(def.w-.5),z=(Math.random()-.5)*(def.d-.5);dummy.position.set(x,.42+(Math.random()*.08),z);dummy.rotation.set((Math.random()-.5)*.28,Math.random()*Math.PI*2,(Math.random()-.5)*.28);dummy.scale.set(.65+Math.random()*.7,.65+Math.random()*.8,.65+Math.random()*.7);dummy.updateMatrix();blades.setMatrixAt(i,dummy.matrix);}
    blades.castShadow=!ghost;blades.receiveShadow=true;group.add(blades);
    for(let i=0;i<5;i++){const tuft=new THREE.Mesh(new THREE.SphereGeometry(.32,12,8),bladeMats[i%bladeMats.length]);tuft.position.set((Math.random()-.5)*def.w,.28,(Math.random()-.5)*def.d);tuft.scale.set(1,.5,1);group.add(tuft);}
  } else if(type==='shrub'){
    const leaf=[0x356b3d,0x477f43,0x5d9148].map(c=>mat(c,.98));
    const stem=mat(0x65462f,.96);box(group,.22,1.1,.22,stem,0,.55,0);
    for(let i=0;i<9;i++){const angle=i*2.399,r=.45+(i%3)*.25;const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.72+(i%2)*.12,2),leaf[i%leaf.length]);crown.position.set(Math.cos(angle)*r,1.05+(i%3)*.22,Math.sin(angle)*r);crown.scale.set(1,.86,1);crown.castShadow=true;group.add(crown);}
  } else if(type==='temple'){
    const gold=mat(0xd9aa45,.38),tile=mat(0x9c4535,.8),cream=mat(0xf1e5c9,.85);
    box(group,def.w,.3,def.d,cream,0,.15,0);
    box(group,17,7,17,cream,0,3.8,0);
    for(const side of [-1,1]){
      const slope=box(group,19,.32,11,tile,0,9.2,side*4.1);
      slope.rotation.x=side*.36;
      box(group,19,.18,.32,gold,0,10.5,side*.25);
    }
    for(const x of [-7,7])for(const z of [-7,7])box(group,.7,7,.7,gold,x,3.7,z);
    const spire=new THREE.Mesh(new THREE.ConeGeometry(1.5,6,8),gold);
    spire.position.y=13.5;group.add(spire);
  } else if(type==='road'||type==='bridge'){
    box(group,def.w,.22,def.d,dark,0,.11,0);
    if(type==='road'){for(let x=-def.w/2+2;x<def.w/2-1;x+=5)box(group,2,.025,.16,trim,x,.24,0);}
    else{box(group,def.w,.35,1.1,trim,0,.32,-def.d/2+1);box(group,def.w,.35,1.1,trim,0,.32,def.d/2-1);for(const x of [-def.w/2+1,def.w/2-1])box(group,.28,1,def.d,trim,x,.7,0);}
  } else if(type==='canal'||type==='pool'){
    box(group,def.w,.25,def.d,mat(COLORS.water,.2,.15),0,.1,0);
    for(let x=-def.w/2;x<=def.w/2;x+=4)box(group,.08,.04,.18,glass,x,.25,0);
  } else if(type==='park'||type==='playground'||type==='sport'){
    const turf=mat(type==='sport'?0x477c65:0x527b43,.98);
    box(group,def.w,.25,def.d,turf,0,.12,0);
    if(type==='park'||type==='playground'){
      const grassGeo=new THREE.ConeGeometry(.045,.48,5),grassMat=mat(0x67934c,.98);
      const grassBlades=new THREE.InstancedMesh(grassGeo,grassMat,ghost?28:220),dummy=new THREE.Object3D();
      for(let i=0;i<(ghost?28:220);i++){dummy.position.set((Math.random()-.5)*(def.w-1),.42,(Math.random()-.5)*(def.d-1));dummy.rotation.set((Math.random()-.5)*.22,Math.random()*Math.PI*2,(Math.random()-.5)*.22);dummy.updateMatrix();grassBlades.setMatrixAt(i,dummy.matrix);}
      grassBlades.castShadow=!ghost;group.add(grassBlades);
      if(type==='park'){
        box(group,def.w*.72,.12,1.5,mat(0xc3bba8,.96),0,.28,0);
        for(const x of [-def.w*.3,def.w*.3]){box(group,2.4,.12,.55,mat(0x76563e,.82),x,.85,def.d*.28);for(const leg of [-1,1])box(group,.12,.78,.12,mat(0x414b4b,.7),x+leg*.9,.42,def.d*.28);}
      }
    }
    if(type==='sport'){box(group,def.w*.7,.04,def.d*.55,trim,0,.27,0);for(const x of [-def.w*.34,def.w*.34])box(group,.12,.08,def.d*.55,trim,x,.3,0);}
    else for(const [x,z] of [[-5,-4],[5,-4],[-5,4],[5,4]]){box(group,.35,2,.35,mat(0x76533a),x,1,z);const crown=new THREE.Mesh(new THREE.SphereGeometry(2.1,24,16),mat(0x4b9657));crown.position.set(x,3,z);crown.scale.set(1.08,1,.98);crown.castShadow=true;group.add(crown);}
    if(type==='playground'){box(group,5,.3,.5,mat(0xe8b64f),0,1.5,0);for(const x of [-2,2])box(group,.16,3,.16,trim,x,1.6,0);}
  } else if(type==='foodcart'){
    const rubber=mat(0x1c2023,.96),steel=mat(0xb8c2c1,.38,.62),awning=mat(0xd9a34b,.72);
    box(group,2.5,1.1,1.7,wall,0,1.0,0);box(group,2.7,.16,1.9,steel,0,1.62,0);
    for(const x of [-.95,.95]){const wheel=new THREE.Mesh(new THREE.TorusGeometry(.42,.13,8,16),rubber);wheel.rotation.y=Math.PI/2;wheel.position.set(x,.48,-.45);group.add(wheel);}
    for(const x of [-1.18,1.18])for(const z of [-.86,.86])box(group,.07,2.25,.07,steel,x,1.2,z);
    box(group,2.9,.18,2.1,awning,0,2.55,0);
    box(group,2.65,.12,.08,neon,0,2.35,.98);
    for(let i=0;i<3;i++){const tray=new THREE.Mesh(new THREE.CylinderGeometry(.32,.36,.09,18),steel);tray.position.set(-.7+i*.7,1.76,.12);group.add(tray);const food=new THREE.Mesh(new THREE.SphereGeometry(.2,14,10),mat([0xd68b38,0x9c4b35,0x6f9a45][i]));food.scale.y=.45;food.position.set(-.7+i*.7,1.88,.12);group.add(food);}
  } else if(type==='sportsfield'){
    box(group,def.w,.22,def.d,mat(0x367b52,.96),0,.11,0);
    box(group,def.w*.72,.035,def.d*.62,trim,0,.25,0);
    for(const x of [-def.w*.36,def.w*.36])for(const z of [-def.d*.31,def.d*.31])box(group,.15,2,.15,trim,x,1,z);
    for(const side of [-1,1]){box(group,def.w*.72,1.8,.3,mat(0x6c7478),0,.9,side*def.d*.42);for(let row=0;row<3;row++)box(group,def.w*.68,.35,.5,mat(0x386b9a),0,2+row*.45,side*(def.d*.42+row*.42));}
  } else if(['sedan','pickup','motorcycle','taxi'].includes(type)){
    const paint=new THREE.MeshStandardMaterial({color:ghost?0x9bd7ed:(type==='taxi'?0xe2c23e:type==='pickup'?0x486f8e:0x7d3338),roughness:.42,metalness:.18,transparent:ghost,opacity:fade});
    const glassMat=new THREE.MeshStandardMaterial({color:ghost?0xbceeff:0x38545d,roughness:.18,metalness:.22,transparent:true,opacity:ghost?.42:.84});
    const rubber=mat(0x15191c,.96),chrome=mat(0xaeb8b8,.34,.62);
    if(type==='motorcycle'){
      box(group,1.45,.36,.42,paint,0,.82,0);box(group,.48,.34,.42,mat(0x252b30,.7),0,1.12,-.08);
      for(const z of [-.72,.72]){
        const wheel=new THREE.Mesh(new THREE.TorusGeometry(.36,.095,10,20),rubber);
        wheel.rotation.y=Math.PI/2;wheel.position.set(0,.38,z);group.add(wheel);
        const hub=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.08,16),chrome);
        hub.rotation.z=Math.PI/2;hub.position.set(0,.38,z);group.add(hub);
      }
      box(group,.62,.12,.12,chrome,0,1.35,.46);box(group,.08,.48,.08,chrome,0,1.22,.3);
    }else{
      box(group,def.w*.84,.58,def.d*.82,paint,0,.66,0);
      box(group,def.w*.48,.63,def.d*.72,paint,0,1.22,-def.d*.035);
      box(group,def.w*.42,.42,.08,glassMat,0,1.25,def.d*.34);
      box(group,def.w*.38,.38,.08,glassMat,0,1.25,-def.d*.34);
      for(const side of [-1,1])box(group,.08,.38,def.d*.42,glassMat,side*def.w*.24,1.24,0);
      if(type==='pickup')box(group,def.w*.46,.48,def.d*.36,mat(0x303a40,.78),0,.98,-def.d*.29);
      for(const x of [-1,1])for(const z of [-1,1]){
        const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.22,20),rubber);
        wheel.rotation.z=Math.PI/2;wheel.position.set(x*def.w*.32,.39,z*def.d*.29);wheel.castShadow=!ghost;group.add(wheel);
        const hub=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.235,16),chrome);
        hub.rotation.z=Math.PI/2;hub.position.copy(wheel.position);group.add(hub);
      }
      const headlight=new THREE.MeshStandardMaterial({color:0xffe2a4,roughness:.38,emissive:0xffc36b,emissiveIntensity:ghost?0:.35});
      box(group,.18,.16,.12,headlight,-def.w*.22,.78,def.d*.43);box(group,.18,.16,.12,headlight,def.w*.22,.78,def.d*.43);
      if(type==='taxi')box(group,.58,.18,.3,mat(0xffdd4a,.5),0,1.7,0);
    }
    group.userData.worldSolid=true;group.userData.walkIn=false;
  } else if(type==='streetlight'){
    box(group,.24,def.h,.24,dark,0,def.h/2,0);box(group,2,.16,.2,trim,.85,def.h-.2,0);box(group,.75,.18,.5,mat(0xffe3a1,.3),1.4,def.h-.28,0);
  } else if(type==='tree'){
    const bark=mat(0x65432f,.96),leafMats=[0x2f713d,0x3c8446,0x57964e,0x6a9d53].map(color=>mat(color,.98));
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.58,5.8,18,4),bark);trunk.position.y=2.9;trunk.castShadow=true;group.add(trunk);
    for(let branch=0;branch<5;branch++){const angle=branch*Math.PI*2/5;const limb=new THREE.Mesh(new THREE.CylinderGeometry(.08,.18,2.8,12),bark);limb.position.set(Math.cos(angle)*.9,4.7,Math.sin(angle)*.9);limb.rotation.set(Math.cos(angle)*-.45,0,Math.sin(angle)*.45);group.add(limb);}
    for(let i=0;i<13;i++){const angle=i*2.399,radius=.8+(i%4)*.58;const crown=new THREE.Mesh(new THREE.SphereGeometry(1.45+(i%3)*.22,20,14),leafMats[i%leafMats.length]);crown.position.set(Math.cos(angle)*radius,5.8+(i%4)*.46,Math.sin(angle)*radius);crown.scale.set(1.12,.92,1.05);crown.castShadow=true;group.add(crown);}
    group.userData.worldSolid=false;group.userData.walkIn=false;
  } else if(type==='gasstation'){
    box(group,def.w,.25,def.d,mat(0x777e79),0,.12,0);box(group,def.w*.85,.45,def.d*.8,trim,0,4,0);box(group,def.w*.9,.5,def.d*.82,neon,0,4.5,0);
    for(const x of [-7,0,7]){box(group,.35,2,.35,trim,x,1,0);box(group,1.2,1.8,.9,wall,x,1,2);}
  } else {
    const h=def.h;
    const frontZ=def.d/2+.06;
    // Shop shells use separate walls and an open central entrance, with visible interior fixtures.
    if(['shop','market','service'].includes(def.kind)){
      box(group,def.w,.22,def.d,mat(0xb7b2a7),0,.11,0);
      box(group,def.w,h,.55,wall,0,h/2,-def.d/2+.25);
      box(group,.55,h,def.d,wall,-def.w/2+.275,h/2,0);
      box(group,.55,h,def.d,wall,def.w/2-.275,h/2,0);
      box(group,def.w+0.5,.45,def.d+.5,roof,0,h+.2,0);
      box(group,def.w*.48,1.15,.65,mat(0x8a6346),0,1.2,def.d*.16);
      for(let x=-def.w*.32;x<=def.w*.32;x+=def.w*.32)box(group,.22,2.5,.35,trim,x,2.3,-def.d*.22);
      // Wide glazed frontage with a central walk-in opening.
      box(group,def.w*.38,2.7,.18,glass,-def.w*.29,2.5,frontZ);
      box(group,def.w*.38,2.7,.18,glass,def.w*.29,2.5,frontZ);
      box(group,def.w*.2,.18,.18,trim,0,3.85,frontZ);
      // Leave the central doorway open so the player can enter the shop shell.
      box(group,def.w*.96,.55,.45,neon,0,h-.75,frontZ+.12);
      const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=96;const signCtx=signCanvas.getContext('2d');signCtx.fillStyle=type==='seven'?'#168b4b':type==='bigc'?'#1558a6':type==='lotus'?'#a52a79':'#203744';signCtx.fillRect(0,0,512,96);signCtx.fillStyle='#ffffff';signCtx.font='bold 54px sans-serif';signCtx.textAlign='center';signCtx.textBaseline='middle';signCtx.fillText(type==='seven'?'7-ELEVEN':type==='bigc'?'BIG C':type==='lotus'?'Lotus’s':type==='goldshop'?'GOLD SHOP':type==='laundry'?'24H LAUNDRY':type==='phone'?'PHONE SERVICE':type==='restaurant'?'THAI FOOD':type==='autoshop'?'AUTO SERVICE':type==='spraybooth'?'CAR PAINT':type==='dealer'?'CAR DEALER':type==='carwash'?'CAR WASH':def.label.toUpperCase(),256,48);const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;const sign=new THREE.Mesh(new THREE.PlaneGeometry(def.w*.78,.36),new THREE.MeshBasicMaterial({map:signTexture,side:THREE.DoubleSide}));sign.position.set(0,h-.72,frontZ+.37);group.add(sign);
      if(type==='seven'){box(group,def.w*.9,.18,.18,mat(0x159b59),0,h-1.05,frontZ+.16);box(group,def.w*.9,.18,.18,mat(0xd9483e),0,h-1.28,frontZ+.16);}
      // Detailed interior furniture is attached to the same walk-in shell, not floating props.
      const shelfMat=mat(0x9b8062,.72),coolerMat=mat(0x9bc8d2,.28,.18),steel=mat(0x89979a,.4,.62);
      if(['seven','bigc','lotus','freshmarket'].includes(type)){
        const rows=type==='seven'?2:3;
        for(let row=0;row<rows;row++){
          const z=-def.d*.22+row*2.15;
          box(group,def.w*.56,.12,.72,shelfMat,0,1.05,z);
          box(group,def.w*.56,.12,.72,shelfMat,0,2.05,z);
          for(let col=0;col<5;col++)for(let level=0;level<2;level++)box(group,.48,.62,.42,mat([0xd75a47,0x4d8c63,0xd7b34e,0x527fa8][(col+level+row)%4],.65),-def.w*.24+col*def.w*.12,1.42+level*.95,z);
        }
        if(type==='seven')for(let i=0;i<3;i++)box(group,1.45,2.7,.62,coolerMat,def.w*.32,1.45,-def.d*.22+i*1.7);
        for(let i=0;i<2;i++)box(group,1.8,1.0,1.1,mat(0x6b5947),-def.w*.22+i*def.w*.44,.55,def.d*.3);
      }
      if(type==='clothing'){
        for(let row=0;row<2;row++){box(group,def.w*.58,.12,.12,steel,0,2.8,-def.d*.2+row*def.d*.35);for(let i=0;i<6;i++)box(group,.55,1.15,.18,mat([0x3d72a0,0xb64d50,0x54835c,0xd2a64d][i%4]),-def.w*.25+i*def.w*.1,2.15,-def.d*.2+row*def.d*.35);}
        box(group,def.w*.28,1.0,1.0,shelfMat,0,.5,def.d*.3);
      }
      if(type==='barber'){
        for(const x of [-2.8,2.8]){box(group,1.5,2.0,.12,coolerMat,x,2.3,-def.d*.34);box(group,.9,.85,.9,mat(0x30373b),x,.95,0);box(group,.25,1.6,.25,mat(0x31363a),x,1.7,0);}
        box(group,def.w*.5,.18,1.0,shelfMat,0,1.1,def.d*.28);
      }
      if(type==='gunshop'){
        for(const x of [-def.w*.28,0,def.w*.28]){box(group,2.0,1.15,.75,coolerMat,x,1.0,def.d*.24);box(group,2.0,.08,.75,trim,x,1.62,def.d*.24);}
        // Generic locked display props only; no functional weapon handling or mechanics.
        for(let i=0;i<4;i++)box(group,.22,.18,1.1,mat(0x626d72,.4,.55),-def.w*.28+i*def.w*.18,1.85,def.d*.24);
      }
      if(['autoshop','spraybooth','carwash','dealer'].includes(type)){
        for(const x of [-def.w*.28,def.w*.28]){box(group,.38,3.2,.38,mat(0x48545a),x,1.6,-def.d*.2);box(group,1.1,.2,1.2,mat(0x69777b),x,3.25,-def.d*.2);}
        if(type==='dealer'){box(group,def.w*.52,.5,def.d*.24,glass,0,1.1,-def.d*.12);box(group,def.w*.62,.2,.35,neon,0,h-.65,frontZ);}
        else {for(let i=0;i<4;i++){const tire=new THREE.Mesh(new THREE.TorusGeometry(.58,.2,10,18),dark);tire.rotation.y=Math.PI/2;tire.position.set(-def.w*.34+i*def.w*.22,.62,-def.d*.32);group.add(tire);}box(group,def.w*.62,.16,2.0,mat(0x777e80),0,.9,def.d*.22);}
      }
      if(type==='freshmarket'){
        for(let row=0;row<2;row++)for(let i=0;i<3;i++){const x=-def.w*.28+i*def.w*.28,z=-def.d*.2+row*def.d*.38;box(group,def.w*.2,1.15,def.d*.18,mat([0x9d6843,0x718c54,0xb34c3c][i]),x,.65,z);for(let j=0;j<4;j++){const produce=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),mat([0xd5a83e,0x6b9a4b,0xc54e3e][(i+j)%3]));produce.position.set(x-.6+j*.4,1.38,z);group.add(produce);}}
      }
      if(type==='school'){
        for(let row=0;row<3;row++)for(let col=0;col<4;col++){const x=-def.w*.32+col*def.w*.21,z=-def.d*.25+row*def.d*.27;box(group,2.1,.16,1.0,shelfMat,x,.95,z);box(group,.12,.8,.12,steel,x-.8,.5,z);box(group,.12,.8,.12,steel,x+.8,.5,z);box(group,1.2,.12,.55,mat(0x426b91),x,1.65,z);}
        box(group,def.w*.72,.16,1.1,shelfMat,0,1.0,def.d*.34);
      }
      if(type==='hospital'){
        for(let row=0;row<2;row++)for(let col=0;col<3;col++){const x=-def.w*.3+col*def.w*.3,z=-def.d*.22+row*def.d*.42;box(group,3.2,.28,1.4,trim,x,.62,z);box(group,3.0,.12,1.25,mat(0xdce8ec),x,.84,z);box(group,.14,1.2,.14,steel,x-1.35,1.1,z);}
        box(group,def.w*.45,1.0,1.1,shelfMat,0,.55,def.d*.34);
      }
      if(type==='police'){
        for(let i=0;i<3;i++){const x=-def.w*.28+i*def.w*.28;box(group,3.2,1.0,1.2,shelfMat,x,.55,-def.d*.2);box(group,2.8,.08,1.0,glass,x,1.1,-def.d*.2);}
        box(group,def.w*.55,1.0,1.0,trim,0,.55,def.d*.3);
      }
      if(type==='goldshop'){box(group,def.w*.5,.22,.12,mat(0xd6a92d,.25,.7),0,2.3,frontZ+.2);}
      if(type==='phone'||type==='laundry'||type==='restaurant'){for(let x=-2;x<=2;x+=2)box(group,.8,.8,.3,trim,x,1.3,frontZ+.2);}
    } else {
      // Residential and industrial shells are built from separate wall pieces, not a solid cube.
      // The front opening is wide enough for the player to walk inside the building.
      const doorWidth=(type==='factory'||type==='warehouse')?Math.min(7,def.w*.24):Math.min(3.2,def.w*.24);
      const sideWallWidth=(def.w-doorWidth)/2;
      box(group,def.w,.22,def.d,mat(0xb7b2a7),0,.11,0);
      box(group,def.w,h,.55,wall,0,h/2,-def.d/2+.25);
      box(group,.55,h,def.d,wall,-def.w/2+.275,h/2,0);
      box(group,.55,h,def.d,wall,def.w/2-.275,h/2,0);
      box(group,sideWallWidth,h,.55,wall,-doorWidth/2-sideWallWidth/2,h/2,frontZ);
      box(group,sideWallWidth,h,.55,wall,doorWidth/2+sideWallWidth/2,h/2,frontZ);
      box(group,doorWidth,.5,.55,wall,0,h-.25,frontZ);
      box(group,def.w+0.5,.45,def.d+.5,roof,0,h+.2,0);
      if(type==='factory'||type==='warehouse'){
        for(const x of [-def.w*.28,def.w*.28]){box(group,2.8,3.8,.16,dark,x,2,frontZ+.12);box(group,2.4,.14,.2,trim,x,4,frontZ+.16);}
        box(group,def.w*.78,.12,.5,neon,0,h-.6,frontZ+.2);
      }else{
        const floors=Math.max(2,Math.floor(h/3.5));
        for(let floor=0;floor<floors;floor++)for(let x=-def.w/2+2;x<def.w/2-1;x+=4)for(const side of [-1,1]){
          box(group,1.8,1.35,.12,glass,x,floor*3.2+2,side*(def.d/2+.08));
        }
      }
      if(type==='house'){
        // Thai-inspired pitched ceramic roof, visible eaves, ridge cap and porch columns.
        const roofSideA=box(group,def.w*1.14,.24,def.d*.76,roof,0,h+1.15,-def.d*.19);roofSideA.rotation.x=.47;
        const roofSideB=box(group,def.w*1.14,.24,def.d*.76,roof,0,h+1.15,def.d*.19);roofSideB.rotation.x=-.47;
        box(group,def.w*1.18,.24,.38,mat(0x593d35,.72),0,h+2.08,0);
        for(const side of [-1,1])for(let row=0;row<4;row++){
          const tileLine=box(group,def.w*1.12,.055,.07,mat(row%2?0x8e4d3f:0x9c5948,.82),0,h+1.88-row*.38,side*(.45+row*.66));
          tileLine.rotation.x=side*.47;
        }
        for(const x of [-def.w*.38,def.w*.38])for(const z of [-def.d*.34,def.d*.34])box(group,.32,2.7,.32,trim,x,1.35,z);
        box(group,4.2,.2,2.2,mat(0x9c9b8d,.96),0,.12,def.d*.5+1.0);
        for(let step=0;step<3;step++)box(group,3.8,.16,.55,mat(0xb3b1a7,.95),0,.12+step*.16,def.d*.5+.25+step*.52);
        for(const x of [-2.2,2.2]){box(group,.12,1.0,.12,trim,x,2.15,def.d*.5+.9);box(group,4.5,.12,.12,trim,0,2.62,def.d*.5+.9);}
        // Front-facing timber shutters and framed windows.
        for(const x of [-def.w*.31,def.w*.31]){
          box(group,2.1,1.55,.13,glass,x,3.5,frontZ+.05);
          for(const dx of [-1.08,1.08])box(group,.09,1.8,.12,trim,x+dx,3.5,frontZ+.12);
          box(group,2.25,.1,.15,trim,x,4.34,frontZ+.12);
        }
        // Furnished Thai home interior: raised sleeping platform, mattress, kitchen counter and timber storage.
        const timber=mat(0x80583d,.88),linen=mat(0xd7d0bd,.98),cabinet=mat(0x9b7656,.82),ceramic=mat(0x9baeb0,.42);
        box(group,3.2,.42,2.2,timber,-2.65,.48,-1.8);
        box(group,3.05,.18,2.05,linen,-2.65,.78,-1.8);
        for(const x of [-3.7,-1.6])for(const z of [-2.5,-1.1])box(group,.12,.46,.12,timber,x,.22,z);
        box(group,1.45,.62,.68,cabinet,3.65,.42,-2.9);
        box(group,1.5,.1,.72,ceramic,3.65,.78,-2.9);
        box(group,2.1,.9,.55,timber,3.5,.55,1.45);
        box(group,2.2,.08,.6,linen,3.5,1.04,1.45);
        // Low central table and a warm pendant lamp make the interior legible through the doorway.
        box(group,1.45,.18,.9,timber,.25,.62,.1);
        const pendantMat=new THREE.MeshStandardMaterial({color:0xffd58c,roughness:.32,emissive:0xffc56e,emissiveIntensity:.6});
        const pendant=new THREE.Mesh(new THREE.CylinderGeometry(.06,.34,.24,12),pendantMat);
        pendant.position.set(0,5.45,-1.1);group.add(pendant);
        for(const z of [-3.2,2.7])box(group,def.w*.7,.08,.12,timber,0,.16,z);
      }else if(type==='townhouse'){
        box(group,def.w+1,.18,def.d+1,mat(0x58646a,.78),0,h+.28,0);
        for(const x of [-def.w*.32,def.w*.32]){box(group,.16,1.5,.18,trim,x,h*.55,frontZ+.15);box(group,2.1,.12,.18,trim,x,h*.55+.75,frontZ+.15);}
        for(let floor=0;floor<Math.floor(h/3.5);floor++)box(group,def.w*.84,.1,.2,mat(0x66777b,.62,{metalness:.3}),0,floor*3.5+1.1,frontZ+.22);
      }
    }
    // Exterior architecture pass: ledges, canopies, service hardware and realistic scale cues.
    const facadeSteel=mat(0x48555a,.42,{metalness:.52});
    if(['shop','market','service'].includes(def.kind)){
      const canopy=box(group,def.w*.96,.16,1.35,mat(type==='seven'?0x178b50:type==='bigc'?0x1958a6:type==='lotus'?0xa82c7a:0x65777b,.72),0,3.05,frontZ+.62);
      canopy.rotation.x=-.045;
      for(const x of [-def.w*.43,def.w*.43])box(group,.12,2.8,.12,facadeSteel,x,1.55,frontZ+.72);
      box(group,def.w*.22,.12,.12,trim,0,.24,frontZ+.36);
      for(const x of [-def.w*.32,def.w*.32])box(group,.12,2.25,.12,trim,x,1.15,frontZ+.08);
      if(type!=='seven'&&type!=='bigc'&&type!=='lotus'){
        for(const x of [-def.w*.35,def.w*.35])box(group,.75,.18,.12,mat(0xffe1a0,.38,{emissive:0xffc66b,emissiveIntensity:.65}),x,4.2,frontZ+.18);
      }
    }
    if(type==='factory'||type==='warehouse'){
      for(const x of [-def.w*.28,0,def.w*.28]){
        box(group,2.5,4,.3,dark,x,2,frontZ);
        box(group,2.35,.16,.38,mat(0x75858a,.42,{metalness:.48}),x,4.05,frontZ+.08);
      }
      for(const x of [-def.w*.32,0,def.w*.32]){
        const vent=box(group,3.2,.65,2.2,mat(0x899493,.68,{metalness:.25}),x,h+.55,-def.d*.2);
        for(let slat=0;slat<3;slat++)box(group,2.6,.06,1.7,facadeSteel,x,h+.25+slat*.18,-def.d*.2);
      }
      box(group,def.w*.8,.18,2.4,mat(0x7d8582,.9),0,.12,frontZ+1.0);
      // Warehouse interior: steel pallet racks, crates and a marked forklift aisle.
      const rackSteel=mat(0x46545a,.48,{metalness:.62}),crateMat=mat(0x99734c,.94),aisle=mat(0xb8b6a9,.95);
      box(group,def.w*.62,.025,2.8,aisle,0,.245,-def.d*.12);
      for(const x of [-def.w*.34,def.w*.34]){
        for(const z of [-def.d*.28,def.d*.05,def.d*.34]){
          for(const y of [.3,2.1,3.9]){
            box(group,.12,y+.35,.12,rackSteel,x,y/2,z);
            box(group,2.8,.12,.12,rackSteel,x*.84,y,z);
            for(let crate=0;crate<2;crate++)box(group,1.05,.78,.95,crateMat,x*.84+(crate?-.7:.7),y+.48,z);
          }
        }
      }
    }
    if(type==='hospital'||type==='police'){box(group,def.w*.35,1.1,.2,neon,0,h-.9,frontZ+.1);}
    if(type==='apartment'||type==='tower'){
      // Ground-floor lobby and stair core are visible from the open entrance.
      const lobbyFloor=mat(0xb9b4a8,.92),lobbyWall=mat(0xd1c9b8,.88),stairMat=mat(0x777e80,.84),doorMat=mat(0x76543c,.82);
      box(group,def.w*.78,.12,def.d*.76,lobbyFloor,0,.28,-.1);
      box(group,.16,2.8,def.d*.42,lobbyWall,-def.w*.23,1.55,-def.d*.08);
      box(group,def.w*.18,2.8,.16,lobbyWall,def.w*.12,1.55,-def.d*.22);
      box(group,def.w*.24,2.15,.12,doorMat,-def.w*.12,1.3,-def.d*.36);
      // Two short stair flights with visible treads and a landing; the opening remains clear.
      for(let step=0;step<7;step++){
        const tread=box(group,3.4,.18,.62,stairMat,def.w*.22,step*.34+.35,-def.d*.24+step*.52);
        tread.rotation.x=-.035;
      }
      box(group,3.6,.18,2.0,stairMat,def.w*.22,2.72,def.d*.18);
      // Mailboxes, reception counter, elevator doors and ceiling lights.
      box(group,1.65,1.25,.22,doorMat,-def.w*.31,.92,def.d*.18);
      for(let slot=0;slot<5;slot++)box(group,.27,.16,.06,trim,-def.w*.31-.55+(slot%3)*.54,.55+Math.floor(slot/3)*.38,def.d*.055);
      box(group,2.8,1.0,.7,lobbyWall,def.w*.25,.72,def.d*.28);
      box(group,2.35,.1,.78,trim,def.w*.25,1.27,def.d*.28);
      const lobbyLight=new THREE.MeshStandardMaterial({color:0xffe7ad,roughness:.25,emissive:0xffd27d,emissiveIntensity:.55});
      for(const x of [-def.w*.22,def.w*.22])box(group,.45,.08,.45,lobbyLight,x,h-.28,-def.d*.25);
      const floors=Math.floor(h/4);
      for(let floor=0;floor<floors;floor++){
        const y=floor*4+2;
        box(group,def.w*.92,.12,.18,neon,0,y,frontZ+.12);
        if(floor>0){
          box(group,def.w*.58,.16,1.15,mat(0x7b8586,.86),0,y-.72,frontZ+.42);
          for(const x of [-def.w*.29,0,def.w*.29])box(group,.07,1.05,.07,mat(0x53636a,.48,{metalness:.58}),x,y-.2,frontZ+.9);
          box(group,def.w*.58,.07,.07,mat(0x53636a,.48,{metalness:.58}),0,y+.32,frontZ+.9);
        }
      }
      for(const side of [-1,1])for(let floor=1;floor<Math.min(5,floors);floor++){
        const unit=new THREE.Group();unit.position.set(side*(def.w/2+.22),floor*4+1.1,0);
        box(unit,1.1,.85,.82,mat(0xe0dfd5,.68),0,0,0);
        box(unit,.68,.42,.86,mat(0x64777d,.42,{metalness:.28}),0,-.02,side*.06);
        for(let fin=0;fin<4;fin++)box(unit,.035,.38,.06,dark,-.23+fin*.15,-.02,side*.5);
        group.add(unit);
      }
    }
  }
  // High-detail façade pass: real-scale sill bands, framed glazing, AC condensers and roof hardware.
  if(['house','townhouse','apartment','tower','shop','market','service','factory','warehouse','hospital','police','school'].includes(type)){
    const metal=mat(0x59666a,.48,.58),rubber=mat(0x303638,.92),frame=mat(0xe3ded0,.72);
    const floors=Math.max(1,Math.floor(def.h/3.4));
    for(let floor=0;floor<floors;floor++){
      const y=Math.min(def.h-.8,1.7+floor*3.2);
      if(y<1.2)continue;
      for(const x of [-def.w*.32,def.w*.32]){
        if(x<-def.w/2+1||x>def.w/2-1)continue;
        box(group,1.65,.09,.2,frame,x,y-.78,def.d/2+.17);
        box(group,.09,1.45,.16,frame,x-0.86,y,def.d/2+.17);
        box(group,.09,1.45,.16,frame,x+0.86,y,def.d/2+.17);
        box(group,1.7,.09,.16,frame,x,y+.73,def.d/2+.17);
      }
      if((type==='apartment'||type==='tower'||type==='townhouse')&&floor>0){
        box(group,def.w*.74,.1,.78,mat(0x727c7d,.86),0,y-1.02,def.d/2+.42);
        for(let rail=-2;rail<=2;rail++)box(group,.045,.72,.045,metal,rail*def.w*.14,y-.62,def.d/2+.78);
        box(group,def.w*.72,.055,.055,metal,0,y-.24,def.d/2+.78);
      }
    }
    if(['house','townhouse','apartment','tower'].includes(type)){
      for(const side of [-1,1])for(let floor=0;floor<Math.min(4,floors);floor++){
        const ac=new THREE.Group();ac.position.set(side*(def.w/2+.18),1.8+floor*3.2,-def.d*.18);
        box(ac,.95,.7,.78,frame,0,0,0);box(ac,.66,.42,.12,metal,0,0,side*.42);
        for(let fin=0;fin<5;fin++)box(ac,.035,.34,.025,rubber,-.2+fin*.1,0,side*.5);
        group.add(ac);
      }
      const tank=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,1.25,24,1),mat(0x8d9999,.48,.22));tank.position.set(def.w*.3,def.h+.8,-def.d*.24);tank.castShadow=true;group.add(tank);
      box(group,def.w*.48,.12,.18,metal,0,def.h+.12,-def.d*.38);
    }
  }
  group.traverse(o=>{if(o.isMesh){o.userData.builderPart=true;o.castShadow=!ghost;o.receiveShadow=!ghost;if(group.userData.walkIn&&(o.material===wall||o.material===glass))o.userData.worldCollisionWall=true;}});
  return group;
}

export function createWorldBuilder({scene,camera,renderer,host,player,loadModel,mobile=false}){
  const storageKey='arty-world-builder-v3',legacyKey='arty-world-builder-v2';
  const placed=new Map(),existingByKey=new Map(),removedKeys=new Set(),removedBuildIds=new Set();
  let nextId=1,active=false,topDown=false,preview=null,selected=null,drag=null;
  let roadDrawActive=false,roadStroke=null;
  const glbPrefabPaths=WORLD_BUILDER_GLB_PATHS;
  const glbPrefabTemplates=new Map(),glbPrefabLoads=new Map();
  let cameraHeight=115,panX=0,panZ=0,lastPrefabCull=0;
  let orbitYaw=.72,orbitPitch=.62,orbitDistance=155,orbitTargetX=player.position.x,orbitTargetZ=player.position.z;
  let navigationMode=false,snapEnabled=true,gridEnabled=true;
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),ground=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();
  const grid=new THREE.GridHelper(3000,150,0x55c9e7,0x365b70);grid.position.y=.025;grid.visible=false;scene.add(grid);
  const selectionBox=new THREE.Box3Helper(new THREE.Box3(),new THREE.Color(0x66e7ff));selectionBox.visible=false;scene.add(selectionBox);
  // Source-style XYZ translation gizmo: large touch-friendly hit volumes with coloured axis handles.
  const gizmoRoot=new THREE.Group();gizmoRoot.name='Source Engine XYZ transform gizmo';gizmoRoot.visible=false;scene.add(gizmoRoot);
  const gizmoAxisVector={x:new THREE.Vector3(1,0,0),y:new THREE.Vector3(0,1,0),z:new THREE.Vector3(0,0,1)};
  for(const [axis,color] of [['x',0xff554f],['y',0x55e58b],['z',0x55aaff]]){
    const handle=new THREE.Group();handle.name='Move '+axis.toUpperCase();
    handle.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),gizmoAxisVector[axis]);
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,1.0,12),new THREE.MeshStandardMaterial({color,roughness:.36,metalness:.28,emissive:color,emissiveIntensity:.12}));
    shaft.position.y=.46;shaft.userData.gizmoAxis=axis;handle.add(shaft);
    const tip=new THREE.Mesh(new THREE.ConeGeometry(.17,.34,16),new THREE.MeshStandardMaterial({color,roughness:.34,metalness:.24,emissive:color,emissiveIntensity:.14}));
    tip.position.y=1.13;tip.userData.gizmoAxis=axis;handle.add(tip);
    const hitShaft=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,1.12,8),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
    hitShaft.position.y=.52;hitShaft.userData.gizmoAxis=axis;handle.add(hitShaft);
    const hitTip=new THREE.Mesh(new THREE.SphereGeometry(.31,8,6),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
    hitTip.position.y=1.16;hitTip.userData.gizmoAxis=axis;handle.add(hitTip);
    gizmoRoot.add(handle);
  }
  const snap=v=>snapEnabled?Math.round(v/2)*2:v;
  const snapAxis=v=>snapEnabled?Math.round(v*2)/2:v;
  const updateGizmo=()=>{
    if(!selected||!active){gizmoRoot.visible=false;return;}
    scene.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(selected),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    gizmoRoot.position.copy(center);
    gizmoRoot.scale.setScalar(THREE.MathUtils.clamp(Math.max(size.x,size.y,size.z)*.24,3.5,9));
    gizmoRoot.visible=true;
  };
  const announceSelection=()=>{
    const detail=selected?{label:selected.userData.editorLabel||selected.userData.type||'วัตถุในเมือง',type:selected.userData.editorKind||selected.userData.type||'object',x:selected.position.x,y:selected.position.y,z:selected.position.z,rotation:selected.rotation.y,scale:selected.scale.x,surfaceColor:selected.userData.surfaceColor??0xffffff,surfaceRoughness:selected.userData.surfaceRoughness??.62,surfaceMetalness:selected.userData.surfaceMetalness??.12}:null;
    window.dispatchEvent(new CustomEvent('game-builder-selection',{detail}));
  };

  const getPoint=e=>{const r=renderer.domElement.getBoundingClientRect();pointer.x=(e.clientX-r.left)/r.width*2-1;pointer.y=-(e.clientY-r.top)/r.height*2+1;raycaster.setFromCamera(pointer,camera);return raycaster.ray.intersectPlane(ground,hit)?hit.clone():null;};
  const disposeObject=object=>{if(object?.userData?.glbPrefab)return;object.traverse(node=>{if(node.geometry)node.geometry.dispose();if(node.material)for(const material of Array.isArray(node.material)?node.material:[node.material]){for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap']){const map=material[key];if(map&&!sharedProceduralTextures.has(map))map.dispose();}material.dispose();}});};
  const removePreview=()=>{if(preview){scene.remove(preview);disposeObject(preview);preview=null;}};
  const makeGlbPrefab=(type,ghost=false)=>{
    const template=glbPrefabTemplates.get(type),def=CATALOG[type];
    if(!template||!def)return makeAsset(type,ghost);
    const root=new THREE.Group(),model=template.clone(true);
    model.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    const fit=Math.min(def.w/Math.max(size.x,.01),def.h/Math.max(size.y,.01),def.d/Math.max(size.z,.01));
    model.scale.setScalar(fit);
    model.position.set(-center.x*fit,-bounds.min.y*fit,-center.z*fit);
    model.traverse(node=>{if(!node.isMesh)return;node.castShadow=!ghost;node.receiveShadow=!ghost;if(ghost&&node.material){node.material=Array.isArray(node.material)?node.material.map(m=>m.clone()):node.material.clone();for(const material of Array.isArray(node.material)?node.material:[node.material]){material.transparent=true;material.opacity=.55;material.depthWrite=false;material.color?.lerp(new THREE.Color(0x9bd7ed),.42);}}});
    root.add(model);
    const collider=new THREE.Mesh(new THREE.BoxGeometry(def.w,def.h,def.d),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false}));
    collider.position.y=def.h/2;collider.userData.builderCollisionProxy=true;root.add(collider);
    root.userData={builderObject:true,type,label:def.label,width:def.w,depth:def.d,editorHeight:def.h,worldSolid:true,walkIn:false,glbPrefab:true,maxViewDistance:mobile?205:340};
    return root;
  };
  const applySurface=(object)=>{
    if(!object||object.userData.surfaceColor===undefined||object.userData.surfaceColor===null)return;
    object.traverse(node=>{
      if(!node.isMesh||!node.material)return;
      if(!node.userData.builderSurfaceCloned){
        node.material=Array.isArray(node.material)?node.material.map(material=>material.clone()):node.material.clone();
        node.userData.builderSurfaceCloned=true;
      }
      const materials=Array.isArray(node.material)?node.material:[node.material];
      for(const material of materials){
        if(material.color)material.color.setHex(Number(object.userData.surfaceColor)||0xffffff);
        if('roughness' in material&&Number.isFinite(Number(object.userData.surfaceRoughness)))material.roughness=THREE.MathUtils.clamp(Number(object.userData.surfaceRoughness),.08,1);
        if('metalness' in material&&Number.isFinite(Number(object.userData.surfaceMetalness)))material.metalness=THREE.MathUtils.clamp(Number(object.userData.surfaceMetalness),0,1);
        material.needsUpdate=true;
      }
    });
  };
  const replacePrefabObject=(old,type)=>{
    if(!old?.parent||old.userData?.glbPrefab)return old;
    const replacement=makeGlbPrefab(type,false);
    replacement.position.copy(old.position);replacement.rotation.copy(old.rotation);replacement.scale.copy(old.scale);
    replacement.userData.buildId=old.userData.buildId;replacement.userData.editorSource=old.userData.editorSource;
    replacement.userData.editorKey=old.userData.editorKey;replacement.userData.editorProxy=old.userData.editorProxy;
    replacement.userData.surfaceColor=old.userData.surfaceColor;replacement.userData.surfaceRoughness=old.userData.surfaceRoughness;replacement.userData.surfaceMetalness=old.userData.surfaceMetalness;applySurface(replacement);
    scene.add(replacement);scene.remove(old);disposeObject(old);
    if(replacement.userData.editorProxy)replacement.userData.editorProxy.userData.editorRoot=replacement;
    if(selected===old)selected=replacement;
    if(placed.has(replacement.userData.buildId))placed.set(replacement.userData.buildId,replacement);
    window.dispatchEvent(new CustomEvent('game-world-collider-register',{detail:{object:replacement}}));
    window.dispatchEvent(new CustomEvent('game-builder-register',{detail:{object:replacement}}));
    return replacement;
  };
  const ensureGlbPrefab=type=>{
    const path=glbPrefabPaths[type];
    if(!path||!loadModel||glbPrefabTemplates.has(type))return Promise.resolve(glbPrefabTemplates.get(type)||null);
    if(glbPrefabLoads.has(type))return glbPrefabLoads.get(type);
    const request=loadModel(path).then(template=>{
      if(!template)return null;
      glbPrefabTemplates.set(type,template);
      for(const [id,object] of [...placed])if(object.userData.type===type&&!object.userData.glbPrefab)replacePrefabObject(object,type);
      if(preview?.userData.type===type&&!preview.userData.glbPrefab){
        const old=preview,next=makeGlbPrefab(type,true);next.position.copy(old.position);next.rotation.copy(old.rotation);next.scale.copy(old.scale);next.userData.surfaceColor=old.userData.surfaceColor;next.userData.surfaceRoughness=old.userData.surfaceRoughness;next.userData.surfaceMetalness=old.userData.surfaceMetalness;applySurface(next);
        scene.add(next);scene.remove(old);disposeObject(old);preview=next;
      }
      return template;
    }).catch(error=>{console.warn('[Artygame Engine] Optional GLB prefab unavailable:',path,error);return null;});
    glbPrefabLoads.set(type,request);return request;
  };
  const makeBuilderAsset=(type,ghost=false)=>glbPrefabTemplates.has(type)?makeGlbPrefab(type,ghost):makeAsset(type,ghost);
  const tint=(object,valid)=>{object.traverse(o=>{if(o.isMesh&&o.material?.emissive){o.material.emissive.set(valid?0x123d24:0x5a1010);}});};
  const syncProxy=object=>{if(!object)return;const proxy=object.userData?.editorProxy;if(proxy){proxy.position.set(object.position.x,object.position.y+(object.userData.editorHeight||0)*object.scale.y/2,object.position.z);proxy.rotation.y=object.rotation.y;proxy.scale.copy(object.scale);}object.userData?.editorSync?.();};
  const overlaps=(object,exclude=null)=>{
    scene.updateMatrixWorld(true);
    const a=new THREE.Box3().setFromObject(object);
    if(a.isEmpty())return false;
    for(const other of placed.values()){
      if(other===exclude||other===object||other.userData.editorNoOverlap||object.userData.editorNoOverlap)continue;
      if(!other.visible||!other.parent)continue;
      const b=new THREE.Box3().setFromObject(other);
      if(!b.isEmpty()&&a.intersectsBox(b))return true;
    }
    return false;
  };
  const record=o=>({id:o.userData.buildId,type:o.userData.type||'shop',x:o.position.x,y:o.position.y,z:o.position.z,rotation:o.rotation.y,scale:o.scale.x,source:o.userData.editorSource||'custom',editorKey:o.userData.editorKey||null,surfaceColor:o.userData.surfaceColor??null,surfaceRoughness:o.userData.surfaceRoughness??null,surfaceMetalness:o.userData.surfaceMetalness??null});
  const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify({version:3,items:[...placed.values()].map(record),removed:[...removedKeys],removedItems:[...removedBuildIds]}));}catch{}};
  const add=(item)=>{if(!CATALOG[item.type])return;const object=makeBuilderAsset(item.type);object.position.set(Number(item.x)||0,Math.max(0,Number(item.y)||0),Number(item.z)||0);object.rotation.y=Number(item.rotation)||0;object.scale.setScalar(THREE.MathUtils.clamp(Number(item.scale)||1,.5,3));object.userData.buildId=Number(item.id)||nextId++;object.userData.editorSource=item.source||'custom';object.userData.surfaceColor=item.surfaceColor??null;object.userData.surfaceRoughness=item.surfaceRoughness??null;object.userData.surfaceMetalness=item.surfaceMetalness??null;applySurface(object);nextId=Math.max(nextId,object.userData.buildId+1);scene.add(object);window.dispatchEvent(new CustomEvent('game-world-collider-register',{detail:{object}}));placed.set(object.userData.buildId,object);if(glbPrefabPaths[item.type]&&!glbPrefabTemplates.has(item.type))ensureGlbPrefab(item.type);return object;};
  // Register the buildings already generated by the city. Their low-detail proxy is linked
  // to the same editable root so both representations move, rotate, scale and delete together.
  let saved=null;
  try{saved=JSON.parse(localStorage.getItem(storageKey)||localStorage.getItem(legacyKey)||'null');}catch{}
  for(const key of saved?.removed||[])removedKeys.add(key);
  for(const id of saved?.removedItems||[])removedBuildIds.add(Number(id));
  const savedWorldItems=new Map((saved?.items||[]).filter(item=>item.source==='world'&&item.editorKey).map(item=>[item.editorKey,item]));
  const registerExisting=object=>{
    if(!object?.userData?.editorSelectable||object.userData.editorProxy)return;
    // Some map systems mark a group editable before assigning a persistent key.
    // Give those groups a deterministic fallback so they can still be selected and transformed.
    const key=object.userData.editorKey||(object.userData.editorKey='runtime:'+String(object.name||object.userData.editorLabel||'map-object')+':'+Number(object.position?.x||0).toFixed(1)+':'+Number(object.position?.z||0).toFixed(1));
    if(existingByKey.has(key))return;
    const proxy=object.userData.editorProxy;
    if(removedKeys.has(key)){object.userData.editorRemove?.();scene.remove(object);if(proxy)scene.remove(proxy);return;}
    object.userData.builderObject=true;object.userData.type='world-building';object.userData.editorSource='world';object.userData.buildId=nextId++;
    if(proxy){proxy.userData.editorRoot=object;proxy.userData.builderPick=true;}
    const savedItem=savedWorldItems.get(key);
    if(savedItem){object.position.set(Number(savedItem.x)||0,Math.max(0,Number(savedItem.y)||0),Number(savedItem.z)||0);object.rotation.y=Number(savedItem.rotation)||0;object.scale.setScalar(THREE.MathUtils.clamp(Number(savedItem.scale)||1,.5,3));}
    placed.set(object.userData.buildId,object);existingByKey.set(key,object);syncProxy(object);
  };
  scene.traverse(registerExisting);
  const onRegister=e=>registerExisting(e.detail?.object);
  window.addEventListener('game-builder-register',onRegister);
  if(saved){for(const item of (saved.items||[]).slice(0,700)){if(item.source==='world'&&item.editorKey)continue;else if(item.type&&CATALOG[item.type])add(item);}}
  const starterCityAssets=[
    {id:8101,type:'clothing',x:472.5,z:45,source:'seed'},
    {id:8102,type:'barber',x:517.5,z:45,source:'seed'},
    {id:8103,type:'gunshop',x:562.5,z:45,source:'seed'},
    {id:8104,type:'foodcart',x:652.5,z:245,source:'seed'},
    {id:8105,type:'freshmarket',x:607.5,z:245,source:'seed'},
    {id:8106,type:'autoshop',x:472.5,z:345,source:'seed'},
    {id:8107,type:'spraybooth',x:517.5,z:345,source:'seed'},
    {id:8108,type:'dealer',x:562.5,z:345,source:'seed'},
    {id:8109,type:'carwash',x:607.5,z:445,source:'seed'},
    {id:8110,type:'school',x:-517.5,z:545,source:'seed'},
    {id:8111,type:'sportsfield',x:150,z:645,source:'seed'}
  ];
  // High-visibility landmarks added with new IDs so old local deletions cannot hide them.
  // The southern stadium parcel replaces four ordinary houses in the matching reserved block.
  const landmarkCityAssets=[
    {id:8401,type:'seven',x:382.5,z:45,source:'seed'},
    {id:8402,type:'sportsfield',x:450,z:1305,source:'seed'},
    {id:8403,type:'parking',x:450,z:1343,source:'seed'}
  ];
  // Populate the reserved inner-city blocks with every major Admin Building category.
  // The two columns sit between the residential road grid and the outer shop-house blocks.
  const cityFillAssets=[
    {id:8201,type:'seven',x:202.5,z:45,source:'seed'},{id:8202,type:'house',x:202.5,z:75,source:'seed'},
    {id:8203,type:'bigc',x:202.5,z:145,source:'seed'},{id:8204,type:'townhouse',x:202.5,z:175,source:'seed'},
    {id:8205,type:'lotus',x:202.5,z:245,source:'seed'},{id:8206,type:'shop',x:202.5,z:275,source:'seed'},
    {id:8207,type:'freshmarket',x:202.5,z:345,source:'seed'},{id:8208,type:'goldshop',x:202.5,z:375,source:'seed'},
    {id:8209,type:'apartment',x:202.5,z:445,source:'seed'},{id:8210,type:'phone',x:202.5,z:475,source:'seed'},
    {id:8211,type:'hospital',x:202.5,z:545,source:'seed'},{id:8212,type:'laundry',x:202.5,z:575,source:'seed'},
    {id:8213,type:'school',x:202.5,z:645,source:'seed'},{id:8214,type:'restaurant',x:202.5,z:675,source:'seed'},
    {id:8215,type:'tower',x:-202.5,z:45,source:'seed'},{id:8216,type:'clothing',x:-202.5,z:75,source:'seed'},
    {id:8217,type:'factory',x:-202.5,z:145,source:'seed'},{id:8218,type:'barber',x:-202.5,z:175,source:'seed'},
    {id:8219,type:'warehouse',x:-202.5,z:245,source:'seed'},{id:8220,type:'gunshop',x:-202.5,z:275,source:'seed'},
    {id:8221,type:'gasstation',x:-202.5,z:345,source:'seed'},{id:8222,type:'autoshop',x:-202.5,z:375,source:'seed'},
    {id:8223,type:'police',x:-202.5,z:445,source:'seed'},{id:8224,type:'spraybooth',x:-202.5,z:475,source:'seed'},
    {id:8225,type:'dealer',x:-202.5,z:545,source:'seed'},{id:8226,type:'carwash',x:-202.5,z:575,source:'seed'},
    {id:8227,type:'sportsfield',x:-202.5,z:645,source:'seed'},{id:8228,type:'foodcart',x:-202.5,z:675,source:'seed'},
    {id:8229,type:'park',x:157.5,z:245,source:'seed'},{id:8230,type:'playground',x:157.5,z:445,source:'seed'},
    {id:8231,type:'sport',x:-157.5,z:245,source:'seed'},{id:8232,type:'pool',x:-157.5,z:545,source:'seed'}
  ];
  // Expand the northern industrial edge into a connected mixed-use district.
  // Lots sit between the existing service roads (x=-600/-300/0/300/600,
  // z=-650/-780/-910), with clearance from Route 3268 and the construction site.
  // The existing road and canal/bridge network is already part of the base map.
  const northCityTypes=[
    'house','townhouse','shop','seven','bigc','lotus','goldshop','phone','laundry',
    'restaurant','apartment','tower','factory','warehouse','gasstation','hospital',
    'police','park','playground','sport','pool','clothing','barber','gunshop',
    'autoshop','spraybooth','dealer','freshmarket','foodcart','school','carwash',
    'sportsfield','parking','plaza','fence','streetlight'
  ];
  const northCityPositions=[];
  for(const blockZ of [-715,-845]){
    for(const blockX of [-450,-150,150,450]){
      for(const dz of [-36,36]){
        for(const dx of [-90,0,90]){
          const x=blockX+dx,z=blockZ+dz;
          const diagonalRoadX=-115-735*((z+260)/1510);
          const nearRoute3268=Math.abs(x-diagonalRoadX)<52;
          const nearConstruction=Math.abs(x-450)<43&&Math.abs(z+845)<45;
          if(nearRoute3268||nearConstruction)continue;
          northCityPositions.push({x,z});
        }
      }
    }
  }
  const northCityAssets=northCityPositions.map((p,i)=>({
    id:8301+i,type:northCityTypes[i%northCityTypes.length],x:p.x,z:p.z,source:'seed'
  }));
  // One-time migration: earlier 8301-8328 assets were mistakenly placed on the
  // residential cross streets. Move only untouched defaults into the new northern
  // parcels; preserve any positions the player has already edited in Admin Building.
  const legacyOuterXs=[-562.5,-382.5,382.5,562.5];
  for(const item of saved?.items||[]){
    const index=Number(item.id)-8301;
    if(item.source!=='seed'||index<0||index>=28||removedBuildIds.has(Number(item.id)))continue;
    const row=Math.floor(index/4),col=index%4;
    const oldX=legacyOuterXs[col],oldZ=95+row*100;
    if(Math.abs(Number(item.x)-oldX)<0.1&&Math.abs(Number(item.z)-oldZ)<0.1){
      const destination=northCityPositions[index];
      if(destination){item.x=destination.x;item.z=destination.z;item.type=northCityTypes[index%northCityTypes.length];}
    }
  }
  const savedSeedIds=new Set((saved?.items||[]).filter(item=>item.source==='seed').map(item=>Number(item.id)));
  for(const item of [...starterCityAssets,...cityFillAssets,...northCityAssets,...landmarkCityAssets])if(!savedSeedIds.has(Number(item.id))&&!removedBuildIds.has(Number(item.id)))add(item);
  save();
  const pickRoots=()=>{const list=[];for(const object of placed.values()){list.push(object);if(object.userData.editorProxy)list.push(object.userData.editorProxy);}return list;};
  const resolveEditorRoot=node=>{
    let current=node;
    while(current){
      if(current.userData?.editorRoot)return current.userData.editorRoot;
      if(current.userData?.builderObject||current.userData?.editorSelectable)return current;
      current=current.parent;
    }
    return null;
  };
  const choose=type=>{removePreview();if(!CATALOG[type])return;roadDrawActive=type==='road';preview=makeBuilderAsset(type,true);preview.position.set(snap(player.position.x+28),0,snap(player.position.z-28));scene.add(preview);if(glbPrefabPaths[type])ensureGlbPrefab(type);selected=null;selectionBox.visible=false;gizmoRoot.visible=false;announceSelection();};
  const setMode=e=>{active=!!e.detail?.active;grid.visible=active&&gridEnabled;if(!active){removePreview();selected=null;selectionBox.visible=false;gizmoRoot.visible=false;drag=null;roadStroke=null;roadDrawActive=false;announceSelection();}};
  const setView=e=>{
    const next=e.detail?.mode||(e.detail?.topDown?'top':'orbit');
    const nextTop=next==='top'||next==='map';
    if(topDown&&!nextTop){orbitTargetX=player.position.x+panX;orbitTargetZ=player.position.z+panZ;orbitYaw=.72;orbitPitch=.62;orbitDistance=Math.max(90,cameraHeight*1.3);}
    if(!topDown&&nextTop){panX=orbitTargetX-player.position.x;panZ=orbitTargetZ-player.position.z;}
    topDown=nextTop;
  };
  const setNavigationMode=e=>{navigationMode=!!e.detail?.active;};
  const setSnapMode=e=>{snapEnabled=e.detail?.enabled!==false;};
  const setGridMode=e=>{gridEnabled=e.detail?.enabled!==false;grid.visible=active&&gridEnabled;};
  const cameraCommand=e=>{
    const action=e.detail?.action;
    if(action==='zoomIn'){if(topDown)cameraHeight=Math.max(24,cameraHeight*.84);else orbitDistance=Math.max(18,orbitDistance*.84);}
    if(action==='zoomOut'){if(topDown)cameraHeight=Math.min(620,cameraHeight*1.19);else orbitDistance=Math.min(900,orbitDistance*1.19);}
    if(action==='rotateLeft'&&!topDown)orbitYaw-=Math.PI/12;
    if(action==='rotateRight'&&!topDown)orbitYaw+=Math.PI/12;
    if(action==='reset')resetView();
  };
  const removeSelected=()=>{if(!selected)return;const key=selected.userData.editorKey;if(key){removedKeys.add(key);existingByKey.delete(key);}if(selected.userData.editorSource==='seed')removedBuildIds.add(selected.userData.buildId);selected.userData.editorRemove?.();if(selected.userData.editorProxy)scene.remove(selected.userData.editorProxy);scene.remove(selected);placed.delete(selected.userData.buildId);selected=null;selectionBox.visible=false;gizmoRoot.visible=false;save();announceSelection();};
  const transform=e=>{if(!active)return;const action=e.detail?.action;if(action==='setSurface'){const object=selected||preview;if(!object)return;const color=Number(e.detail.color);if(Number.isFinite(color))object.userData.surfaceColor=color;const roughness=Number(e.detail.roughness);if(Number.isFinite(roughness))object.userData.surfaceRoughness=roughness;const metalness=Number(e.detail.metalness);if(Number.isFinite(metalness))object.userData.surfaceMetalness=metalness;applySurface(object);if(selected){save();announceSelection();}return;}if(action==='deselect'){selected=null;selectionBox.visible=false;gizmoRoot.visible=false;announceSelection();return;}if(action==='duplicate'&&selected){const type=selected.userData.editorKind||selected.userData.type;if(CATALOG[type]){selected=add({id:nextId++,type,x:selected.position.x+20,y:selected.position.y,z:selected.position.z+12,rotation:selected.rotation.y,scale:selected.scale.x});selectionBox.visible=true;selectionBox.box.setFromObject(selected);updateGizmo();save();announceSelection();}return;}const object=selected||preview;if(!object)return;const before={rotation:object.rotation.y,scale:object.scale.x,y:object.position.y,x:object.position.x,z:object.position.z};if(action==='setPosition'&&['x','y','z'].includes(e.detail?.axis)){const value=Number(e.detail.value);if(Number.isFinite(value))object.position[e.detail.axis]=e.detail.axis==='y'?Math.max(0,Math.min(120,value)):THREE.MathUtils.clamp(value,-1400,1400);}if(action==='setRotation'){const value=Number(e.detail.value);if(Number.isFinite(value))object.rotation.y=value*Math.PI/180;}if(action==='setScale'){const value=Number(e.detail.value);if(Number.isFinite(value))object.scale.setScalar(THREE.MathUtils.clamp(value,.25,8));}if(action==='rotate')object.rotation.y+=Number(e.detail.delta)||Math.PI/12;if(action==='rotate90')object.rotation.y+=Math.PI/2;if(action==='scale')object.scale.setScalar(THREE.MathUtils.clamp(object.scale.x+(Number(e.detail.delta)||.1),.35,4));if(action==='raise')object.position.y=Math.min(80,object.position.y+1);if(action==='lower')object.position.y=Math.max(0,object.position.y-1);if(action==='reset'){object.rotation.y=0;object.scale.setScalar(1);object.position.y=0;}if(action==='delete'&&selected){removeSelected();return;}if(selected&&overlaps(selected,selected)){object.rotation.y=before.rotation;object.scale.setScalar(before.scale);object.position.set(before.x,before.y,before.z);}if(selected){syncProxy(selected);selectionBox.box.setFromObject(selected);updateGizmo();save();announceSelection();}};
  const down=e=>{
    if(!active)return;
    const isMiddle=e.button===1,isRight=e.button===2;
    const isHandDrag=navigationMode&&e.button===0;
    if(isMiddle||isRight||isHandDrag){
      e.preventDefault();e.stopImmediatePropagation();renderer.domElement.setPointerCapture?.(e.pointerId);
      if(!topDown&&isRight){
        drag={id:e.pointerId,mode:'orbit',startX:e.clientX,startY:e.clientY,originYaw:orbitYaw,originPitch:orbitPitch};
      }else if(!topDown&&isHandDrag){
        drag={id:e.pointerId,mode:'orbit',startX:e.clientX,startY:e.clientY,originYaw:orbitYaw,originPitch:orbitPitch};
      }else{
        drag={id:e.pointerId,mode:'pan',startX:e.clientX,startY:e.clientY,originX:topDown?panX:orbitTargetX,originZ:topDown?panZ:orbitTargetZ};
      }
      return;
    }
    if(e.button!==0)return;
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.x=(e.clientX-rect.left)/rect.width*2-1;pointer.y=-(e.clientY-rect.top)/rect.height*2+1;
    raycaster.setFromCamera(pointer,camera);
    if(selected&&gizmoRoot.visible){
      const axisHit=raycaster.intersectObjects(gizmoRoot.children,true).find(hit=>hit.object.userData?.gizmoAxis);
      if(axisHit){
        e.preventDefault();e.stopImmediatePropagation();renderer.domElement.setPointerCapture?.(e.pointerId);
        const axis=gizmoAxisVector[axisHit.object.userData.gizmoAxis].clone();
        const view=camera.getWorldDirection(new THREE.Vector3());
        let normal=new THREE.Vector3().crossVectors(axis,view).cross(axis);
        if(normal.lengthSq()<.01){normal.copy(camera.up);if(Math.abs(normal.dot(axis))>.9)normal.set(1,0,0);}
        normal.normalize();
        const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,gizmoRoot.position);
        const start=raycaster.ray.intersectPlane(plane,new THREE.Vector3());
        if(start)drag={id:e.pointerId,mode:'axis',axis,plane,start:start.clone(),origin:selected.position.clone()};
        return;
      }
    }
    const point=getPoint(e);if(!point)return;e.preventDefault();e.stopImmediatePropagation();renderer.domElement.setPointerCapture?.(e.pointerId);
    if(roadDrawActive){
      const x=snap(point.x),z=snap(point.z),object=add({id:nextId++,type:'road',x,z,rotation:0});
      roadStroke={lastX:x,lastZ:z,first:object,last:object,oriented:false};selected=null;selectionBox.visible=false;gizmoRoot.visible=false;
      removePreview();drag={id:e.pointerId,mode:'road'};return;
    }
    const hitObject=raycaster.intersectObjects(pickRoots(),true).find(h=>resolveEditorRoot(h.object));
    if(hitObject){
      let root=resolveEditorRoot(hitObject.object);
      if(root.userData.editorProxy)root=root.userData.editorRoot;
      selected=root;selectionBox.visible=true;selectionBox.box.setFromObject(selected);updateGizmo();announceSelection();
      drag={id:e.pointerId,mode:'move',offset:{x:root.position.x-point.x,z:root.position.z-point.z},origin:{x:root.position.x,z:root.position.z}};return;
    }
    if(preview){preview.position.set(snap(point.x),0,snap(point.z));if(overlaps(preview)){tint(preview,false);return;}const item={id:nextId++,type:preview.userData.type,x:preview.position.x,y:preview.position.y,z:preview.position.z,rotation:preview.rotation.y,scale:preview.scale.x};const object=add(item);selected=object;removePreview();selectionBox.visible=true;selectionBox.box.setFromObject(selected);updateGizmo();save();announceSelection();}
  };
  const move=e=>{
    if(!active||!drag||drag.id!==e.pointerId)return;
    if(drag.mode==='pan'){
      const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
      const scale=(topDown?cameraHeight:orbitDistance)/Math.max(1,renderer.domElement.clientHeight);
      if(topDown){panX=drag.originX-dx*scale;panZ=drag.originZ+dy*scale;}
      else{
        const sin=Math.sin(orbitYaw),cos=Math.cos(orbitYaw),tilt=Math.sin(orbitPitch);
        orbitTargetX=drag.originX+(-dx*cos+dy*sin*tilt)*scale;
        orbitTargetZ=drag.originZ+(dx*sin+dy*cos*tilt)*scale;
      }
      return;
    }
    if(drag.mode==='orbit'){
      const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
      orbitYaw=drag.originYaw-dx*.006;
      orbitPitch=THREE.MathUtils.clamp(drag.originPitch+dy*.004,.14,1.38);
      return;
    }
    if(drag.mode==='road'){
      const point=getPoint(e);if(!point||!roadStroke)return;
      const dx=point.x-roadStroke.lastX,dz=point.z-roadStroke.lastZ,distance=Math.hypot(dx,dz);
      if(distance>.65){const angle=Math.atan2(dz,dx);if(!roadStroke.oriented){roadStroke.first.rotation.y=-angle;roadStroke.oriented=true;}
        while(Math.hypot(point.x-roadStroke.lastX,point.z-roadStroke.lastZ)>=15.4){
          const stepX=Math.cos(angle)*15.4,stepZ=Math.sin(angle)*15.4;
          roadStroke.lastX+=stepX;roadStroke.lastZ+=stepZ;
          roadStroke.last=add({id:nextId++,type:'road',x:snap(roadStroke.lastX),z:snap(roadStroke.lastZ),rotation:-angle});
        }
      }
      return;
    }
    if(drag.mode==='axis'){
      const rect=renderer.domElement.getBoundingClientRect();pointer.x=(e.clientX-rect.left)/rect.width*2-1;pointer.y=-(e.clientY-rect.top)/rect.height*2+1;raycaster.setFromCamera(pointer,camera);
      const point=raycaster.ray.intersectPlane(drag.plane,new THREE.Vector3());
      if(point&&selected){const distance=snapAxis(point.sub(drag.start).dot(drag.axis));selected.position.copy(drag.origin).addScaledVector(drag.axis,distance);syncProxy(selected);selectionBox.box.setFromObject(selected);tint(selected,!overlaps(selected,selected));updateGizmo();}
      return;
    }
    const point=getPoint(e);if(point&&selected){selected.position.x=snap(point.x+drag.offset.x);selected.position.z=snap(point.z+drag.offset.z);syncProxy(selected);selectionBox.box.setFromObject(selected);tint(selected,!overlaps(selected,selected));updateGizmo();}
  };
  const up=e=>{if(!drag||drag.id!==e.pointerId)return;if(drag.mode==='road'){save();roadStroke=null;drag=null;if(roadDrawActive){preview=makeBuilderAsset('road',true);preview.position.set(snap(player.position.x+28),0,snap(player.position.z-28));scene.add(preview);}announceSelection();return;}if((drag.mode==='move'||drag.mode==='axis')&&selected){if(overlaps(selected,selected)){if(drag.mode==='axis')selected.position.copy(drag.origin);else{selected.position.x=drag.origin.x;selected.position.z=drag.origin.z;}syncProxy(selected);tint(selected,true);}else tint(selected,true);selectionBox.box.setFromObject(selected);updateGizmo();save();announceSelection();}drag=null;};
  const wheel=e=>{if(!active)return;e.preventDefault();const factor=e.deltaY>0?1.12:.89;if(topDown)cameraHeight=THREE.MathUtils.clamp(cameraHeight*factor,24,620);else orbitDistance=THREE.MathUtils.clamp(orbitDistance*factor,18,900);};
  const exportMap=()=>{const data={format:'arty-world-map',version:3,items:[...placed.values()].map(record),removed:[...removedKeys]};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='arty-world-map.json';a.click();URL.revokeObjectURL(url);};
  const importMap=e=>{const items=e.detail?.items||e.detail?.buildings;if(!Array.isArray(items))return;for(const [id,o] of [...placed]){if(o.userData.editorSource==='custom'){scene.remove(o);disposeObject(o);placed.delete(id);}}for(const item of items.slice(0,700)){if(item.source==='world'&&item.editorKey){const object=existingByKey.get(item.editorKey);if(object){object.position.set(Number(item.x)||0,Math.max(0,Number(item.y)||0),Number(item.z)||0);object.rotation.y=Number(item.rotation)||0;object.scale.setScalar(THREE.MathUtils.clamp(Number(item.scale)||1,.5,3));syncProxy(object);}}else if(CATALOG[item.type])add(item);}selected=null;save();};
  const clear=()=>{for(const [id,o] of [...placed]){if(o.userData.editorSource!=='custom')continue;scene.remove(o);disposeObject(o);placed.delete(id);}selected=null;save();selectionBox.visible=false;};
  const onContext=e=>{if(active)e.preventDefault();};
  const resetView=()=>{cameraHeight=115;panX=0;panZ=0;orbitYaw=.72;orbitPitch=.62;orbitDistance=155;orbitTargetX=player.position.x;orbitTargetZ=player.position.z;};
  const listeners=[['game-builder-reset-view',resetView],['game-builder-mode',setMode],['game-builder-view',setView],['game-builder-navigation-mode',setNavigationMode],['game-builder-snap',setSnapMode],['game-builder-grid',setGridMode],['game-builder-camera',cameraCommand],['game-builder-select',e=>choose(e.detail?.type)],['game-builder-transform',transform],['game-builder-export',exportMap],['game-builder-import',importMap],['game-builder-save',()=>save()],['game-builder-clear',clear]];
  listeners.forEach(([name,fn])=>window.addEventListener(name,fn));
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',up);renderer.domElement.addEventListener('wheel',wheel,{passive:false});renderer.domElement.addEventListener('contextmenu',onContext);
  const update=()=>{
    const now=performance.now();
    if(now-lastPrefabCull>450){lastPrefabCull=now;for(const object of placed.values())if(object.userData.glbPrefab){
      const distance=Math.hypot(object.position.x-player.position.x,object.position.z-player.position.z);
      object.visible=(active&&topDown)||distance<=(object.userData.maxViewDistance||340)||selected===object;
    }}
    if(!active)return;
    if(topDown){const targetX=player.position.x+panX,targetZ=player.position.z+panZ;camera.position.set(targetX,cameraHeight,targetZ+.001);camera.up.set(0,0,-1);camera.lookAt(targetX,0,targetZ);camera.up.set(0,1,0);}
    else{
      const horizontal=Math.cos(orbitPitch)*orbitDistance;
      camera.position.set(orbitTargetX+Math.sin(orbitYaw)*horizontal,Math.sin(orbitPitch)*orbitDistance,orbitTargetZ+Math.cos(orbitYaw)*horizontal);
      camera.up.set(0,1,0);camera.lookAt(orbitTargetX,0,orbitTargetZ);
    }
    if(selected&&selectionBox.visible){selectionBox.box.setFromObject(selected);updateGizmo();}
  };
  const dispose=()=>{window.removeEventListener('game-builder-register',onRegister);listeners.forEach(([name,fn])=>window.removeEventListener(name,fn));renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('pointermove',move);renderer.domElement.removeEventListener('pointerup',up);renderer.domElement.removeEventListener('pointercancel',up);renderer.domElement.removeEventListener('wheel',wheel);renderer.domElement.removeEventListener('contextmenu',onContext);grid.geometry.dispose();grid.material.dispose();scene.remove(grid,selectionBox,gizmoRoot);selectionBox.geometry.dispose();selectionBox.material.dispose();gizmoRoot.traverse(node=>{if(node.isMesh){node.geometry.dispose();if(node.material)node.material.dispose();}});for(const o of placed.values())if(o.userData.editorSource==='custom'){scene.remove(o);disposeObject(o);}removePreview();};
  return {update,dispose,get active(){return active;},get count(){return placed.size;},catalog:CATALOG};
}
