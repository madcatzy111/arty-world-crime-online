import * as THREE from 'three';
/** Additive, visual-only Thai utility infrastructure for Kheha Bang Phli. */
export function createKhehaBangphliCityDetailV3({scene,mobile=false}){
 if(!scene)return{stats:{},dispose(){}};
 const geometries=[],materials=[],textures=[];let disposed=false;
 const geo=v=>(geometries.push(v),v),mat=v=>(materials.push(v),v);
 const galvanized=mat(new THREE.MeshStandardMaterial({color:0x69777b,roughness:.48,metalness:.68}));
 const ceramic=mat(new THREE.MeshStandardMaterial({color:0xb6b9ad,roughness:.35,metalness:.08}));
 const cableMat=mat(new THREE.MeshStandardMaterial({color:0x171f25,roughness:.72,metalness:.18}));
 const darkConcrete=mat(new THREE.MeshStandardMaterial({color:0x303b3d,roughness:.98}));
 const warningMat=mat(new THREE.MeshStandardMaterial({color:0xd6a64c,roughness:.76,metalness:.08}));
 const signBack=mat(new THREE.MeshStandardMaterial({color:0x143e50,roughness:.68,metalness:.12}));
 const poleGeo=geo(new THREE.CylinderGeometry(.105,.17,8.8,mobile?7:10));
 const armGeo=geo(new THREE.BoxGeometry(2.2,.14,.16));
 const insulatorGeo=geo(new THREE.CylinderGeometry(.075,.11,.42,7));
 const transformerGeo=geo(new THREE.BoxGeometry(.9,1.05,.82));
 const finGeo=geo(new THREE.BoxGeometry(.08,.8,.12));
 const roadXs=[-540,-360,-180,0,180,360,540],verticalZs=[900,1010,1120,1230,1320];
 const horizontalZs=[850,980,1110,1240,1370],horizontalXs=[-500,-320,-140,40,220,400];
 const locations=[];
 for(const x of roadXs)for(const z of verticalZs)locations.push({x:x-9.6,z,axis:'v'});
 for(const z of horizontalZs)for(const x of horizontalXs)locations.push({x,z:z+9.6,axis:'h'});
 const poles=new THREE.InstancedMesh(poleGeo,galvanized,locations.length);
 const arms=new THREE.InstancedMesh(armGeo,galvanized,locations.length);
 const insulators=new THREE.InstancedMesh(insulatorGeo,ceramic,locations.length*3);
 const transformers=new THREE.InstancedMesh(transformerGeo,galvanized,Math.ceil(locations.length/5));
 const fins=new THREE.InstancedMesh(finGeo,darkConcrete,Math.ceil(locations.length/5)*4);
 const dummy=new THREE.Object3D();let transformerCount=0,finCount=0;
 locations.forEach((p,i)=>{
  dummy.position.set(p.x,4.4,p.z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();poles.setMatrixAt(i,dummy.matrix);
  dummy.position.set(p.x,8.45,p.z);dummy.rotation.set(0,p.axis==='v'?Math.PI/2:0,0);dummy.updateMatrix();arms.setMatrixAt(i,dummy.matrix);
  for(let w=0;w<3;w++){const off=(w-1)*.78;dummy.position.set(p.x+(p.axis==='v'?0:off),8.55,p.z+(p.axis==='v'?off:0));dummy.rotation.set(0,0,Math.PI/2);dummy.updateMatrix();insulators.setMatrixAt(i*3+w,dummy.matrix);}
  if(i%5===2){dummy.position.set(p.x,7.15,p.z);dummy.rotation.set(0,0,0);dummy.updateMatrix();transformers.setMatrixAt(transformerCount++,dummy.matrix);for(let f=0;f<4;f++){dummy.position.set(p.x+(f-1.5)*.18,7.15,p.z+.43);dummy.updateMatrix();fins.setMatrixAt(finCount++,dummy.matrix);}}
 });
 transformers.count=transformerCount;fins.count=finCount;
 [poles,arms,insulators,transformers,fins].forEach(m=>{m.castShadow=!mobile;m.receiveShadow=true;m.userData={visualPack:'Kheha Bang Phli V3',decorative:true,worldSolid:false};scene.add(m);});
 const cableMeshes=[];
 function cableRun(points,sag){for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],mid=a.clone().lerp(b,.5);mid.y-=sag;const curve=new THREE.QuadraticBezierCurve3(a,mid,b);const tube=geo(new THREE.TubeGeometry(curve,mobile?7:12,.027,5,false));const mesh=new THREE.Mesh(tube,cableMat);mesh.name='Kheha Bang Phli V3 • overhead utility cable';mesh.castShadow=false;mesh.userData={decorative:true,worldSolid:false,visualPack:'V3'};scene.add(mesh);cableMeshes.push(mesh);}}
 for(const x of roadXs)cableRun(verticalZs.map(z=>new THREE.Vector3(x-9.6,8.95,z)),1.25);
 for(const z of horizontalZs)cableRun(horizontalXs.map(x=>new THREE.Vector3(x,8.95,z+9.6)),1.0);
 const drainGeo=geo(new THREE.BoxGeometry(.44,.17,520)),grateGeo=geo(new THREE.BoxGeometry(.4,.055,.82));
 const beds=new THREE.InstancedMesh(drainGeo,darkConcrete,roadXs.length*2);
 const grates=new THREE.InstancedMesh(grateGeo,galvanized,roadXs.length*2*42);let grateCount=0;
 roadXs.forEach((x,ri)=>{for(const side of [-1,1]){dummy.position.set(x+side*5.05,-.015,1110);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();beds.setMatrixAt(ri*2+(side>0?1:0),dummy.matrix);for(let i=0;i<42;i++){dummy.position.set(x+side*5.05,.09,850+i*12.3);dummy.updateMatrix();grates.setMatrixAt(grateCount++,dummy.matrix);}}});
 grates.count=grateCount;[beds,grates].forEach(m=>{m.castShadow=false;m.receiveShadow=true;m.userData={decorative:true,worldSolid:false,visualPack:'V3'};scene.add(m);});
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#123d50';ctx.fillRect(0,0,768,256);ctx.strokeStyle='#e6c66e';ctx.lineWidth=9;ctx.strokeRect(7,7,754,242);
 ctx.fillStyle='#fff7e8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 66px sans-serif';ctx.fillText('เคหะบางพลี',384,84);ctx.font='bold 38px sans-serif';ctx.fillText('ซอยชุมชน • RESIDENTIAL SOI',384,176);
 const signTexture=new THREE.CanvasTexture(canvas);signTexture.colorSpace=THREE.SRGBColorSpace;signTexture.anisotropy=4;textures.push(signTexture);
 const faceMat=mat(new THREE.MeshBasicMaterial({map:signTexture,side:THREE.DoubleSide}));
 const faceGeo=geo(new THREE.PlaneGeometry(3.4,1.12));
 const signs=[[-549.5,980,0],[-189.5,1110,Math.PI/2],[350.5,1240,Math.PI/2],[530.5,980,0]];
 signs.forEach(([x,z,rot],i)=>{const g=new THREE.Group();g.name='ป้ายบอกทางซอยเคหะบางพลี V3 '+(i+1);g.position.set(x,0,z);g.rotation.y=rot;g.userData={visualPack:'Kheha Bang Phli V3',decorative:true,worldSolid:false,editorSelectable:true,editorKind:'sign',editorLabel:'ป้ายบอกทางซอยชุมชน',editorKey:'kheha-v3:soi-sign:'+i};const post=new THREE.Mesh(geo(new THREE.CylinderGeometry(.075,.11,2.5,8)),galvanized);post.position.y=1.25;g.add(post);const back=new THREE.Mesh(geo(new THREE.BoxGeometry(3.62,1.3,.12)),signBack);back.position.y=2.55;g.add(back);const face=new THREE.Mesh(faceGeo,faceMat);face.position.set(0,2.55,.068);g.add(face);scene.add(g);});
 const bollardGeo=geo(new THREE.CylinderGeometry(.12,.15,.85,8)),bollards=new THREE.InstancedMesh(bollardGeo,warningMat,24);
 for(let i=0;i<24;i++){const row=Math.floor(i/6),col=i%6;dummy.position.set(-525+col*2,.43,858+row*2);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();bollards.setMatrixAt(i,dummy.matrix);}
 bollards.castShadow=!mobile;bollards.userData={decorative:true,worldSolid:false,visualPack:'V3'};scene.add(bollards);
 const stats={utilityPoles:locations.length,overheadCableSpans:cableMeshes.length,transformers:transformerCount,drainageRuns:roadXs.length*2,drainageGrates:grateCount,directionSigns:signs.length,safetyBollards:24,instanced:true};
 return{stats,dispose(){if(disposed)return;disposed=true;textures.forEach(t=>t.dispose());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}