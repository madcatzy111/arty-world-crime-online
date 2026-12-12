import * as THREE from 'three';

/**
 * Kheha Bang Phli V4 — industrial estate detail pass.
 * Adds loading-bay architecture and rooftop equipment to the existing procedural
 * warehouse rows. It never replaces warehouse bodies, roofs, roads or collision.
 */
export function createKhehaBangphliIndustrialV4({scene,mobile=false}){
 if(!scene)return{stats:{},dispose(){}};
 const geometries=[],materials=[],textures=[];let disposed=false;
 const geo=g=>(geometries.push(g),g),mat=m=>(materials.push(m),m);
 const concrete=mat(new THREE.MeshStandardMaterial({color:0x8d9692,roughness:.94}));
 const steel=mat(new THREE.MeshStandardMaterial({color:0x4b5960,roughness:.72,metalness:.52}));
 const shutter=mat(new THREE.MeshStandardMaterial({color:0x9ba5a2,roughness:.78,metalness:.32}));
 const awning=mat(new THREE.MeshStandardMaterial({color:0x586b70,roughness:.7,metalness:.26}));
 const hazard=mat(new THREE.MeshStandardMaterial({color:0xd8a947,roughness:.76}));
 const tankMat=mat(new THREE.MeshStandardMaterial({color:0x899a9b,roughness:.48,metalness:.22}));
 const dark=mat(new THREE.MeshStandardMaterial({color:0x26343a,roughness:.84}));
 const white=mat(new THREE.MeshStandardMaterial({color:0xd8d9d0,roughness:.9}));
 const ventMat=mat(new THREE.MeshStandardMaterial({color:0x6e7c7e,roughness:.72,metalness:.3}));
 const plots=[],roadXs=[-700,-470,-240,-10,220,450,680];
 for(const z of [-175,-370,-535])for(let x=-690;x<=690;x+=115){
  const blockedByServiceRoad=roadXs.some(rx=>Math.abs(x-rx)<41);
  const onRoute3268=z>=-260&&z<=1250;
  const diagonalX=-115-735*((z+260)/1510);
  const blockedByRoute=onRoute3268&&Math.abs(x-diagonalX)<48;
  if(!blockedByServiceRoad&&!blockedByRoute)plots.push({x,z});
 }
 const bayCount=plots.length*2;
 const awnings=new THREE.InstancedMesh(geo(new THREE.BoxGeometry(11.8,.42,2.8)),awning,bayCount);
 const awningBraces=new THREE.InstancedMesh(geo(new THREE.BoxGeometry(.16,1.0,2.4)),steel,bayCount*2);
 const shutterPanels=new THREE.InstancedMesh(geo(new THREE.BoxGeometry(7.7,5.0,.16)),shutter,bayCount);
 const shutterRails=new THREE.InstancedMesh(geo(new THREE.BoxGeometry(.2,5.45,.25)),steel,bayCount*2);
 const dockBumpers=new THREE.InstancedMesh(geo(new THREE.BoxGeometry(.34,1.0,.35)),concrete,bayCount*2);
 const safetyPosts=new THREE.InstancedMesh(geo(new THREE.CylinderGeometry(.13,.16,.82,8)),hazard,bayCount*4);
 const tanks=new THREE.InstancedMesh(geo(new THREE.CylinderGeometry(1.5,1.5,2.6,12)),tankMat,plots.length);
 const tankLids=new THREE.InstancedMesh(geo(new THREE.CylinderGeometry(1.56,1.56,.14,12)),steel,plots.length);
 const hvac=new THREE.InstancedMesh(geo(new THREE.BoxGeometry(3.4,1.15,2.3)),white,plots.length*2);
 const hvacFans=new THREE.InstancedMesh(geo(new THREE.CylinderGeometry(.55,.55,.1,12)),steel,plots.length*2);
 const vents=new THREE.InstancedMesh(geo(new THREE.CylinderGeometry(.42,.5,1.1,10)),ventMat,plots.length*2);
 const dummy=new THREE.Object3D();let bay=0,brace=0,rail=0,bumper=0,post=0,hvacIndex=0,ventIndex=0;
 plots.forEach((p,index)=>{
  for(const dx of [-18,18]){
   const x=p.x+dx,z=p.z+22.62;
   dummy.position.set(x,6.55,z+1.45);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();awnings.setMatrixAt(bay,dummy.matrix);
   for(const side of [-1,1]){
    dummy.position.set(x+side*5.45,6.0,z+.95);dummy.updateMatrix();awningBraces.setMatrixAt(brace++,dummy.matrix);
    dummy.position.set(x+side*4.0,3.0,z+.2);dummy.updateMatrix();shutterRails.setMatrixAt(rail++,dummy.matrix);
    dummy.position.set(x+side*4.25,.55,z+.15);dummy.updateMatrix();dockBumpers.setMatrixAt(bumper++,dummy.matrix);
    dummy.position.set(x+side*5.0,.43,z+2.5);dummy.updateMatrix();safetyPosts.setMatrixAt(post++,dummy.matrix);
   }
   dummy.position.set(x,3.35,z+.22);dummy.updateMatrix();shutterPanels.setMatrixAt(bay,dummy.matrix);
   bay++;
  }
  // Roof-mounted water tank and two low-profile ventilation/air-conditioning units.
  dummy.position.set(p.x+23,15.05,p.z-10);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();tanks.setMatrixAt(index,dummy.matrix);
  dummy.position.set(p.x+23,16.42,p.z-10);dummy.updateMatrix();tankLids.setMatrixAt(index,dummy.matrix);
  for(const dx of [-18,18]){
   dummy.position.set(p.x+dx,14.45,p.z-9);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();hvac.setMatrixAt(hvacIndex,dummy.matrix);
   dummy.position.set(p.x+dx,15.08,p.z-9);dummy.rotation.set(Math.PI/2,0,0);dummy.updateMatrix();hvacFans.setMatrixAt(hvacIndex++,dummy.matrix);
  }
  for(const dx of [-27,27]){
   dummy.position.set(p.x+dx,14.35,p.z+3);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();vents.setMatrixAt(ventIndex++,dummy.matrix);
  }
 });
 awnings.count=bay;awningBraces.count=brace;shutterPanels.count=bay;shutterRails.count=rail;dockBumpers.count=bumper;safetyPosts.count=post;tanks.count=plots.length;tankLids.count=plots.length;hvac.count=hvacIndex;hvacFans.count=hvacIndex;vents.count=ventIndex;
 const meshes=[awnings,awningBraces,shutterPanels,shutterRails,dockBumpers,safetyPosts,tanks,tankLids,hvac,hvacFans,vents];
 meshes.forEach(m=>{m.castShadow=!mobile;m.receiveShadow=true;m.frustumCulled=true;m.userData={district:'Kheha Bang Phli',visualPack:'V4',decorative:true,worldSolid:false,editorSelectable:false};scene.add(m);});
 // Painted warehouse fascia signs, rendered on small canvas textures rather than a font dependency.
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#193642';ctx.fillRect(0,0,768,192);ctx.strokeStyle='#e2c16a';ctx.lineWidth=7;ctx.strokeRect(6,6,756,180);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff8e9';ctx.font='bold 52px sans-serif';ctx.fillText('คลังสินค้า • WAREHOUSE',384,76);
 ctx.fillStyle='#cbd9d5';ctx.font='bold 25px sans-serif';ctx.fillText('KHEHA BANG PHLI INDUSTRIAL ESTATE',384,139);
 const signTexture=new THREE.CanvasTexture(canvas);signTexture.colorSpace=THREE.SRGBColorSpace;signTexture.anisotropy=4;textures.push(signTexture);
 const signMat=mat(new THREE.MeshBasicMaterial({map:signTexture,side:THREE.DoubleSide}));
 const signGeo=geo(new THREE.PlaneGeometry(12,3));
 const signs=[];
 plots.forEach((p,i)=>{
  if(i%2!==0)return;
  const sign=new THREE.Mesh(signGeo,signMat);sign.name='V4 warehouse fascia sign '+i;
  sign.position.set(p.x,10.1,p.z+22.86);
  sign.userData={district:'Kheha Bang Phli',visualPack:'V4',decorative:true,worldSolid:false};
  scene.add(sign);signs.push(sign);
 });
 const stats={warehousePlots:plots.length,loadingBays:bay,loadingAwnings:bay,rollerShutters:bay,loadingDockBumpers:bumper,warningPosts:post,roofWaterTanks:plots.length,roofHvacUnits:hvacIndex,roofVents:ventIndex,warehouseSigns:signs.length,instancedMeshes:meshes.length};
 return{stats,dispose(){if(disposed)return;disposed=true;textures.forEach(t=>t.dispose());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}