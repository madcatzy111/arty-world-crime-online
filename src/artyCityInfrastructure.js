import * as THREE from 'three';

function fitModel(source, targetSize, fitLongest = false) {
  const model = source.clone(true);
  model.updateMatrixWorld(true);
  const initial = new THREE.Box3().setFromObject(model);
  if (initial.isEmpty()) return model;
  const size = initial.getSize(new THREE.Vector3());
  const basis = fitLongest ? Math.max(size.x, size.y, size.z) : Math.max(size.y, 0.01);
  const factor = targetSize / Math.max(basis, 0.01);
  model.scale.setScalar(factor);
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  model.position.set(-center.x, -bounds.min.y, -center.z);
  model.traverse((node) => {
    if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; }
  });
  return model;
}

function makeEditor(object, kind, label, key) {
  object.userData.editorSelectable = true;
  object.userData.editorKind = kind;
  object.userData.editorLabel = label;
  object.userData.editorKey = key;
  object.userData.editorNoOverlap = true;
  object.userData.maxViewDistance = 2000;
  window.dispatchEvent(new CustomEvent('game-builder-register', { detail: { object } }));
}

export async function createArtyCityInfrastructure({ scene, mobile = false, loadModel } = {}) {
  if (!scene || !loadModel) return { stats: {}, update() {}, updateLighting() {}, dispose() {} };
  let disposed = false, editorActive = false, trainX = -340, trainDirection = 1;
  const attached = [], trainCars = [], lampMaterials = [], lampPointLights = [];
  const root = new THREE.Group();
  root.name = 'ArtyWorld elevated metro viaduct and Thai city transport';
  scene.add(root); attached.push(root);

  const concrete = new THREE.MeshStandardMaterial({ color: 0x777f80, roughness: 0.82, metalness: 0.12 });
  const track = new THREE.MeshStandardMaterial({ color: 0x343b3e, roughness: 0.66, metalness: 0.58 });
  const rail = new THREE.MeshStandardMaterial({ color: 0xaab2b3, roughness: 0.3, metalness: 0.82 });
  const amber = new THREE.MeshStandardMaterial({ color: 0xffd8a1, emissive: 0xffa64d, emissiveIntensity: 0.04, roughness: 0.34 });

  const deckY = 9.4, lineZ = 980, startX = -1160, endX = 1160, segment = 42;
  const box = (w,h,d,mat,x,y,z,parent=root) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
    return mesh;
  };

  // Raised twin-track viaduct following the existing avenue. Long structural
  // beams are single meshes; sleepers and support piers use InstancedMesh to keep
  // the added 2.3 km transit line affordable on mobile GPUs.
  const viaductLength=endX-startX;
  box(viaductLength,1.15,7.5,concrete,(startX+endX)/2,deckY,lineZ);
  box(viaductLength,.13,.14,amber,(startX+endX)/2,deckY+.65,lineZ-3.45);
  box(viaductLength,.13,.14,amber,(startX+endX)/2,deckY+.65,lineZ+3.45);
  box(viaductLength,.16,.18,track,(startX+endX)/2,deckY+.68,lineZ-1.25);
  box(viaductLength,.16,.18,track,(startX+endX)/2,deckY+.68,lineZ+1.25);

  const dummy=new THREE.Object3D();
  const sleeperCount=Math.floor(viaductLength/6)+1;
  const sleeperGeometry=new THREE.BoxGeometry(.32,.13,3.25);
  const sleepers=new THREE.InstancedMesh(sleeperGeometry,rail,sleeperCount);
  sleepers.name='Metro track sleepers • instanced';
  sleepers.count=sleeperCount;
  for(let i=0;i<sleeperCount;i++){
    dummy.position.set(startX+i*6,deckY+.79,lineZ);
    dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();
    sleepers.setMatrixAt(i,dummy.matrix);
  }
  sleepers.instanceMatrix.needsUpdate=true;
  sleepers.castShadow=!mobile;sleepers.receiveShadow=true;
  sleepers.computeBoundingSphere();root.add(sleepers);

  const pierXs=[];
  for(let x=startX+15;x<=endX-15;x+=78)pierXs.push(x);
  const pierGeometry=new THREE.BoxGeometry(2.1,deckY-.7,2.1);
  const footingGeometry=new THREE.BoxGeometry(5.6,.55,5.6);
  const capitalGeometry=new THREE.BoxGeometry(3.2,.34,3.2);
  const makeInstances=(geometry,count,name,positionFor)=>{
    const mesh=new THREE.InstancedMesh(geometry,concrete,count);
    mesh.name=name;mesh.count=count;
    pierXs.forEach((x,index)=>{
      const [px,py,pz]=positionFor(x);
      dummy.position.set(px,py,pz);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();
      mesh.setMatrixAt(index,dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=!mobile;mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);
    return mesh;
  };
  makeInstances(pierGeometry,pierXs.length,'Metro support piers • instanced',x=>[x,(deckY-.7)/2,lineZ]);
  makeInstances(footingGeometry,pierXs.length,'Metro foundations • instanced',x=>[x,.28,lineZ]);
  makeInstances(capitalGeometry,pierXs.length,'Metro pier capitals • instanced',x=>[x,deckY-1.05,lineZ]);

  let stationCount=0, busStopCount=0, lampCount=0;
  const stationSource=await loadModel('mint/elevated-metro-station.glb');
  if(disposed)return {stats:{},update(){},updateLighting(){},dispose(){}};
  if(stationSource){
    const station=fitModel(stationSource,46,true);
    station.position.set(0,deckY+.8,lineZ); station.rotation.y=Math.PI/2;
    station.name='Elevated Metro Station GLB';
    makeEditor(station,'metroStation','สถานีรถไฟฟ้ายกระดับ GLB','arty-metro-station-central');
    root.add(station); stationCount++;
  }

  const trainSource=await loadModel('mint/blue-metro-train-car.glb');
  if(disposed)return {stats:{stations:stationCount},update(){},updateLighting(){},dispose(){}};
  if(trainSource){
    for(let i=0;i<3;i++){
      const car=fitModel(trainSource,18.5,true);
      car.name='Blue Metro Train carriage GLB '+(i+1);
      car.position.set(trainX-i*20.5,deckY+2.2,lineZ); car.rotation.y=Math.PI/2;
      if(i===0)makeEditor(car,'train','ขบวนรถไฟฟ้า GLB','arty-metro-train-front');
      root.add(car); trainCars.push(car);
    }
  }

  // V8.5 metropolitan loop: the existing GLB station/train assets serve the new eastern centre.
  const loopStations=[[-1450,-1900],[-1450,-78],[-1450,1110],[-1450,2600],[1450,-1900],[1450,-78],[1450,1110],[1450,2600]];
  if(stationSource)for(const [x,z] of loopStations){
    const station=fitModel(stationSource,46,true);
    station.position.set(x,9.5,z);station.rotation.y=0;
    station.name='Metropolitan loop station GLB';
    root.add(station);stationCount++;
    makeEditor(station,'metroStation','สถานีรถไฟฟ้าวงแหวน','metro-loop:'+x+':'+z);
  }
  const loopPoints=[[-1450,-3300],[1450,-3300],[1450,3300],[-1450,3300]];
  const loopLength=19000;
  const loopPose=(distance)=>{
    let d=((distance%loopLength)+loopLength)%loopLength;
    for(let i=0;i<4;i++){
      const a=loopPoints[i],b=loopPoints[(i+1)%4],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      if(d<=length)return {x:a[0]+dx*d/length,z:a[1]+dz*d/length,yaw:Math.atan2(dx,dz)};
      d-=length;
    }
    return {x:-1450,z:-3300,yaw:Math.PI/2};
  };
  const loopTrains=[];
  if(trainSource)for(let n=0;n<2;n++){
    const train={distance:5700+n*9500,cars:[]};
    for(let i=0;i<3;i++){
      const car=fitModel(trainSource,18.5,true);
      car.name='Metropolitan loop train GLB';
      root.add(car);train.cars.push(car);
      const pose=loopPose(train.distance-i*20.5);car.position.set(pose.x,11.2,pose.z);car.rotation.y=pose.yaw;
    }
    loopTrains.push(train);
  }
  const busStopSource=await loadModel('mint/bus-stop-shelter.glb');
  if(busStopSource){
    const stops=[[-550,972,0],[550,988,Math.PI],[-890,1102,0],[890,1118,Math.PI],[-350,1232,0],[350,1248,Math.PI],[-890,1378,0],[890,1362,Math.PI]];
    stops.forEach(([x,z,rotation],i)=>{
      const shelter=fitModel(busStopSource,3.3,false);
      shelter.position.set(x,0,z); shelter.rotation.y=rotation;
      shelter.name='Thai Bus Stop Shelter GLB';
      if(i%2===0)makeEditor(shelter,'busStop','ศาลาพักรถเมล์ GLB','arty-bus-stop-'+i);
      scene.add(shelter); attached.push(shelter); busStopCount++;
    });
  }

  const lampSource=await loadModel('mint/double-arm-street-lamp.glb');
  if(lampSource){
    const positions=[[-1085,970],[-815,970],[-545,970],[-275,970],[275,970],[545,970],[815,970],[1085,970],[-1085,1100],[-815,1100],[-545,1100],[-275,1100],[275,1100],[545,1100],[815,1100],[1085,1100],[-1085,1230],[-815,1230],[-545,1230],[-275,1230],[275,1230],[545,1230],[815,1230],[1085,1230]];
    positions.forEach(([x,z],i)=>{
      const lamp=fitModel(lampSource,7.5,false); lamp.position.set(x,0,z);
      lamp.name='Thai Double Arm Street Lamp GLB';
      lamp.traverse(node=>{
        if(!node.isMesh)return;
        const sourceMats=Array.isArray(node.material)?node.material:[node.material];
        const mats=sourceMats.map(sourceMat=>{
          const mat=sourceMat.clone();
          if(/lamp|light|glass|bulb/i.test((node.name||'')+' '+(sourceMat.name||''))){
            mat.emissive=new THREE.Color(0xffa54a);mat.emissiveIntensity=.34;lampMaterials.push(mat);
          }
          return mat;
        });
        node.material=Array.isArray(node.material)?mats:mats[0];
      });
      if(i%6===0)makeEditor(lamp,'streetlight','เสาไฟถนนสองกิ่ง GLB','arty-streetlamp-'+i);
      scene.add(lamp);attached.push(lamp);lampCount++;
      if(!mobile||i%2===0){
        const pool=new THREE.PointLight(0xffb765,0,34,2.1);
        pool.position.set(lamp.position.x,5.8,lamp.position.z);
        pool.castShadow=false;scene.add(pool);attached.push(pool);lampPointLights.push(pool);
      }
    });
  }

  const onBuilderMode=e=>{editorActive=!!e.detail?.active;};
  window.addEventListener('game-builder-mode',onBuilderMode);
  const stats={source:'Mint CC0 GLB urban transit pack',elevatedMetroViaductMeters:endX-startX,metroStations:stationCount,trainCarriages:trainCars.length+loopTrains.reduce((n,t)=>n+t.cars.length,0),loopMeters:loopLength,loopTrains:loopTrains.length,busStopShelters:busStopCount,doubleArmStreetLights:lampCount,streetLampLightPools:lampPointLights.length,buildingWindowMaterials:'all imported PBR GLB building window/glass meshes'};
  window.__artyCityInfrastructureStats=stats;
  window.dispatchEvent(new CustomEvent('game-city-infrastructure-ready',{detail:stats}));

  const updateLighting=night=>{
    const amount=Math.max(0,Math.min(1,Number(night)||0));
    lampMaterials.forEach(mat=>{mat.emissiveIntensity=.28+amount*1.18;});
    lampPointLights.forEach(light=>{light.intensity=amount*.62;});
  };
  const update=dt=>{
    if(disposed||editorActive)return;
    for(const train of loopTrains){
      train.distance=(train.distance+Math.max(0,Math.min(.1,dt))*19)%loopLength;
      train.cars.forEach((car,i)=>{const pose=loopPose(train.distance-i*20.5);car.position.set(pose.x,11.2,pose.z);car.rotation.y=pose.yaw;});
    }
    if(!trainCars.length)return;
    trainX+=trainDirection*Math.max(0,dt)*17;
    if(trainX>endX+35)trainDirection=-1;
    if(trainX<startX-35)trainDirection=1;
    trainCars.forEach((car,i)=>car.position.set(trainX-i*20.5,deckY+2.2,lineZ));
  };
  return {
    stats,update,updateLighting,
    dispose(){
      if(disposed)return; disposed=true;
      window.removeEventListener('game-builder-mode',onBuilderMode);
      [...attached,root].forEach(object=>{if(object.parent)object.parent.remove(object);});
      if(window.__artyCityInfrastructureStats===stats)delete window.__artyCityInfrastructureStats;
      concrete.dispose();track.dispose();rail.dispose();amber.dispose();lampMaterials.forEach(mat=>mat.dispose());
    }
  };
}
