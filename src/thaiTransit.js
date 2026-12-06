// Grounded Thai roadside transit furniture for the Arty World city.
export function addThaiTransitStops(scene,THREE,mobile=false){
  const roofMat=new THREE.MeshStandardMaterial({color:0x344b57,roughness:0.62,metalness:0.42});
  const frameMat=new THREE.MeshStandardMaterial({color:0x64757a,roughness:0.48,metalness:0.72});
  const glassMat=new THREE.MeshStandardMaterial({color:0x8db8c2,roughness:0.22,metalness:0.12,transparent:true,opacity:0.34,depthWrite:false});
  const seatMat=new THREE.MeshStandardMaterial({color:0x81583d,roughness:0.78});
  const signMat=new THREE.MeshStandardMaterial({color:0x123f59,roughness:0.52,metalness:0.18,emissive:0x071a24,emissiveIntensity:0.35});
  const baseMat=new THREE.MeshStandardMaterial({color:0x858982,roughness:0.94});
  const boxGeo=new Map();
  const box=(parent,w,h,d,material,x,y,z)=>{
    const key=w+'|'+h+'|'+d;
    let geometry=boxGeo.get(key);
    if(!geometry){geometry=new THREE.BoxGeometry(w,h,d);boxGeo.set(key,geometry);}
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);mesh.castShadow=!mobile;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=256;
  const ctx=signCanvas.getContext('2d');
  ctx.fillStyle='#0b3850';ctx.fillRect(0,0,512,256);
  ctx.fillStyle='#f4d56a';ctx.fillRect(0,0,512,14);
  ctx.fillStyle='#fff8e9';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 48px sans-serif';ctx.fillText('ป้ายรถโดยสาร',256,82);
  ctx.font='bold 40px sans-serif';ctx.fillText('สาย 1006',256,148);
  ctx.font='26px sans-serif';ctx.fillText('BUS STOP',256,208);
  const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;
  const signFace=new THREE.MeshBasicMaterial({map:signTexture,side:THREE.DoubleSide});
  const stops=[];
  // Shelters are placed on the verge beyond the existing Route 1006 footpaths.
  for(const x of [-620,-350,350,620])for(const side of [-1,1])stops.push({x,z:-78+side*24,side});
  stops.forEach((stop,index)=>{
    const group=new THREE.Group();
    group.name='ป้ายรถโดยสารสาย 1006 '+(index+1);
    group.position.set(stop.x,0,stop.z);
    group.userData={editorSelectable:true,editorKind:'street-furniture',editorLabel:'ป้ายรถโดยสารและศาลาพักคอย',editorKey:'street:bus-stop-1006:'+index,editorNoOverlap:true,worldSolid:false};
    // Concrete pad sits flush with the verge and anchors the shelter to the ground.
    box(group,6.2,.12,3.25,baseMat,0,.06,0);
    for(const px of [-2.72,2.72])for(const pz of [-1.28,1.28]){
      box(group,.14,2.55,.14,frameMat,px,1.34,pz);
      box(group,.22,.12,.22,frameMat,px,.2,pz);
    }
    box(group,6.15,.2,3.2,roofMat,0,2.68,0);
    box(group,5.75,.08,2.8,frameMat,0,2.54,0);
    // Rear wind/rain screen with open sides for pedestrian access.
    box(group,5.55,1.95,.075,glassMat,0,1.42,-1.22);
    box(group,.075,1.9,2.35,glassMat,-2.68,1.4,0);
    box(group,.075,1.9,2.35,glassMat,2.68,1.4,0);
    // Bench and arm rests are fixed to the shelter frame.
    box(group,3.55,.16,.58,seatMat,0,.72,.48);
    box(group,3.55,.78,.14,seatMat,0,1.12,.77);
    for(const px of [-1.58,1.58])box(group,.12,.48,.12,frameMat,px,.52,.48);
    // Route marker is oriented toward the carriageway on either side of the road.
    const marker=new THREE.Group();
    marker.position.set(2.42,1.95,stop.side>0?1.43:-1.43);
    if(stop.side>0)marker.rotation.y=Math.PI;
    const pole=box(marker,.12,1.05,.12,frameMat,0,-.48,0);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(1.12,.56),signFace);
    face.position.y=.12;marker.add(face);group.add(marker);
    // A small lidded litter bin keeps the waiting area from feeling like an empty prop set.
    box(group,.52,.78,.5,baseMat,-2.9,.45,.82);
    box(group,.58,.1,.56,frameMat,-2.9,.86,.82);
    scene.add(group);
    window.dispatchEvent(new CustomEvent('game-builder-register',{detail:{object:group}}));
  });
  // Four small route markers connect the residential grid to the main arterial service.
  for(const [x,z,rotation] of [[-652.5,89.5,0],[-292.5,301,0],[292.5,489.5,0],[652.5,701,0]]){
    const pole=new THREE.Group();
    pole.name='ป้ายจุดรับส่งผู้โดยสารชุมชน';
    pole.position.set(x,0,z);
    pole.rotation.y=rotation;
    pole.userData={editorSelectable:true,editorKind:'street-furniture',editorLabel:'ป้ายจุดรับส่งผู้โดยสารชุมชน',editorKey:'street:local-stop:'+x+':'+z,editorNoOverlap:true,worldSolid:false};
    box(pole,.18,2.6,.18,frameMat,0,1.3,0);
    box(pole,1.25,.72,.16,signMat,0,2.25,.05);
    box(pole,.92,.1,.04,roofMat,0,2.64,.15);
    const plate=new THREE.Mesh(new THREE.PlaneGeometry(1.02,.5),signFace);
    plate.position.set(0,2.25,.145);pole.add(plate);
    scene.add(pole);
    window.dispatchEvent(new CustomEvent('game-builder-register',{detail:{object:pole}}));
  }
}
