import * as THREE from 'three';

/**
 * Connected east/west city expansion for Arty World Crime Online.
 * Roads stay on the existing southern grid; buildings are streamed as real GLB
 * architecture by KhehaExternalArchitecture (Mint + Kenney CC0 packs).
 */
export function createArtyOpenWorldExpansion({
  scene,
  addBox,
  asphalt,
  concrete,
  roadMark,
  makeEditableMapGroup,
  lots = [],
  mobile = false
} = {}) {
  if (!scene || !addBox || !asphalt || !concrete || !roadMark ||
      !makeEditableMapGroup || !Array.isArray(lots)) {
    return { stats: { districts: 0, roads: 0, buildings: 0 } };
  }

  const roadRows = [850, 980, 1110, 1240, 1370];
  const streetColumns = [720, 900, 1080, 1140];
  const roadWidth = 9;
  const sidewalkWidth = 2.35;
  const sidewalkOffset = 7.35;
  let roadCount = 0;
  let sidewalkCount = 0;

  const addEditableRoad = (label, key, x, z, width, depth) => {
    const group = makeEditableMapGroup(label, key, x, z);
    addBox(width, 0.22, depth, asphalt, 0, -0.13, 0, group, false);
    roadCount += 1;
    return group;
  };

  const addSidewalk = (label, key, x, z, width, depth) => {
    const group = makeEditableMapGroup(label, key, x, z);
    addBox(width, 0.14, depth, concrete, 0, 0.02, 0, group, false);
    sidewalkCount += 1;
  };

  // Extend all five existing south-grid avenues east and west from Route 1006.
  // They begin exactly at the current +/-540 m road ends, avoiding disconnected roads.
  for (const side of [-1, 1]) {
    const district = side < 0 ? 'ตะวันตก' : 'ตะวันออก';
    const centreX = side * 830;
    for (const z of roadRows) {
      addEditableRoad(
        'ถนนสายหลักเขตเมือง' + district,
        'open-world-' + (side < 0 ? 'west' : 'east') + '-avenue-' + z,
        centreX, z, 580, roadWidth
      );
      for (const offset of [-sidewalkOffset, sidewalkOffset]) {
        addSidewalk(
          'ฟุตบาทเขตเมือง' + district,
          'open-world-' + (side < 0 ? 'west' : 'east') + '-avenue-walk-' + z + '-' + offset,
          centreX, z + offset, 576, sidewalkWidth
        );
      }
      for (let x = side * 552; side > 0 ? x <= 1110 : x >= -1110; x += side * 28) {
        addBox(5.2, 0.035, 0.13, roadMark, x, 0.025, z, scene, false);
      }
    }

    // Four north/south streets connect every avenue, with continuous pavements.
    for (const x of streetColumns) {
      const roadX = side * x;
      addEditableRoad(
        'ถนนซอยเชื่อมเขตเมือง' + district,
        'open-world-' + (side < 0 ? 'west' : 'east') + '-connector-' + roadX,
        roadX, 1110, roadWidth, 520
      );
      for (const offset of [-sidewalkOffset, sidewalkOffset]) {
        addSidewalk(
          'ทางเท้าถนนเชื่อมเขตเมือง' + district,
          'open-world-' + (side < 0 ? 'west' : 'east') + '-connector-walk-' + roadX + '-' + offset,
          roadX + offset, 1110, sidewalkWidth, 516
        );
      }
      for (let z = 868; z <= 1352; z += 28) {
        addBox(0.13, 0.035, 5.2, roadMark, roadX, 0.025, z, scene, false);
      }
    }
  }

  // Real GLB city parcels. Large anchors (hospital, school, fuel and police)
  // are mixed with shops, apartments and Kenney commercial buildings.
  const typeRows = [
    ['commercial', 'shop', 'tower', 'commercial', 'apartment'],
    ['house', 'commercial', 'hospital', 'shop', 'market'],
    ['shop', 'commercial', 'apartment', 'market', 'tower'],
    ['commercial', 'school', 'tower', 'police', 'house']
  ];
  let buildingIndex = 52000;
  let commercialBuildingIndex = 52000;
  const initialLotCount = lots.length;

  for (const side of [-1, 1]) {
    for (let row = 0; row < roadRows.length - 1; row++) {
      const z = (roadRows[row] + roadRows[row + 1]) / 2;
      const rowTypes = typeRows[row];
      // The first narrow block abuts the existing logistics yards; keep one
      // building on its outside edge so the warehouse service apron remains clear.
      const edgeKind = rowTypes[0];
      lots.push({
        x: side * 674,
        z,
        kind: edgeKind,
        index: edgeKind === 'commercial' ? commercialBuildingIndex++ : buildingIndex++,
        rotation: side < 0 ? Math.PI : 0
      });

      // Two buildings per wider parcel, staggered to leave a generous yard/access gap.
      for (const [columnX, offsets] of [
        [810, [-27, 27]],
        [990, [-27, 27]]
      ]) {
        for (let i = 0; i < offsets.length; i++) {
          const slot = columnX === 810 ? i + 1 : i + 3;
          const kind = rowTypes[slot];
          lots.push({
            x: side * (columnX + (i === 0 ? -42 : 42)),
            z: z + offsets[i],
            kind,
            index: kind === 'commercial' ? commercialBuildingIndex++ : buildingIndex++,
            rotation: side < 0 ? Math.PI : 0
          });
        }
      }
    }
  }

  // Second infill pass: occupy the centre of each wide city parcel with real GLB
  // homes, shopfronts and apartments. 42 m separation keeps the GLB footprints clear.
  const infillKinds = ['house','shop','commercial','apartment','market','tower','warehouse','shop'];
  let infillIndex = 54000;
  let infillCommercialIndex = 54000;
  let addedInfillLots = 0;
  for (const side of [-1, 1]) {
    for (let row = 0; row < roadRows.length - 1; row++) {
      const z = (roadRows[row] + roadRows[row + 1]) / 2;
      for (const columnX of [810, 990]) {
        for (const offset of [-27, 27]) {
          const slot = (row * 4 + (columnX === 990 ? 2 : 0) + (offset > 0 ? 1 : 0) + (side < 0 ? 3 : 0)) % infillKinds.length;
          const kind = infillKinds[slot];
          lots.push({
            x: side * columnX,
            z: z + offset,
            kind,
            index: kind === 'commercial' ? infillCommercialIndex++ : infillIndex++,
            rotation: side < 0 ? Math.PI : 0
          });
          addedInfillLots++;
        }
      }
    }
  }

  // Fill the unused half of every parcel with a second CC0 GLB structure.
  // These companion lots sit in the complementary half of each 54 m block,
  // leaving the carriageways, sidewalks and junction sight lines clear.
  const companionRows = [
    ['house', 'shop', 'apartment', 'house'],
    ['market', 'apartment', 'house', 'shop'],
    ['shop', 'house', 'market', 'apartment'],
    ['apartment', 'shop', 'house', 'market']
  ];
  let companionIndex = 53000;
  for (const side of [-1, 1]) {
    for (let row = 0; row < roadRows.length - 1; row++) {
      const z = (roadRows[row] + roadRows[row + 1]) / 2;
      const kinds = companionRows[row];
      const companionSlots = [
        [768, z + 27], [852, z - 27], [948, z + 27], [1032, z - 27]
      ];
      companionSlots.forEach(([x, lotZ], index) => {
        const kind = kinds[index];
        lots.push({
          x: side * x,
          z: lotZ,
          kind,
          index: companionIndex++,
          rotation: side < 0 ? Math.PI : 0
        });
      });
    }
  }

  // V5.2: infill the outermost 60 m blocks without extending world bounds.
  // Reserve a 30 m centre setback from both connector roads.
  let outerLots = 0;
  for (const side of [-1, 1]) {
    for (let row = 0; row < roadRows.length - 1; row++) {
      const z = (roadRows[row] + roadRows[row + 1]) / 2;
      for (const offset of [-29, 29]) {
        const x = side * 1110, lotZ = z + offset;
        if (lots.some(lot => Math.hypot(lot.x-x, lot.z-lotZ)<32)) continue;
        lots.push({x,z:lotZ,kind:offset<0?'house':'shop',
          index:56000+outerLots++,rotation:side<0?Math.PI:0});
      }
    }
  }

  // Thai-inspired civic and commercial anchors using supported GLB lot kinds.
  // Reserve existing parcels instead of overlapping buildings or roads.
  const landmarks = [
    [-768, 888, 'school', 'โรงเรียนเคหะบางพลี'],
    [768, 1018, 'market', 'ตลาดเคหะบางพลี'],
    [-948, 1148, 'commercial', 'ศูนย์การค้าเคหะ'],
    [948, 1278, 'police', 'สถานีตำรวจเมือง'],
    [810, 942, 'shop', 'ร้านสะดวกซื้อ 24 ชั่วโมง'],
    [-810, 1072, 'shop', 'ร้านอาหารไทย'],
    [990, 1202, 'shop', 'ร้านอุปกรณ์ในเกม'],
    [-990, 1332, 'apartment', 'ห้องเช่าเคหะ']
  ];
  const assignedLandmarks = [];
  for (const [x,z,kind,label] of landmarks) {
    const lot = lots.find(p => Math.abs(p.x-x)<1 && Math.abs(p.z-z)<1);
    if (!lot) continue;
    lot.kind=kind;
    lot.landmarkLabel=label;
    assignedLandmarks.push({x,z,kind,label});
  }

  // Add compact street furniture at the new intersections without using heavy
  // dynamic lights on mobile; emissive heads remain visible in the day/night cycle.
  const poleMaterial = new THREE.MeshStandardMaterial({
    color: 0x53616a, roughness: 0.58, metalness: 0.62
  });
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0xffd19a, emissive: 0xff963d, emissiveIntensity: 0.06,
    roughness: 0.38, metalness: 0.08
  });
  const poleGeometry = new THREE.CylinderGeometry(0.075, 0.12, 6.4, mobile ? 7 : 10);
  const armGeometry = new THREE.BoxGeometry(1.05, 0.10, 0.10);
  const lampGeometry = new THREE.BoxGeometry(0.62, 0.15, 0.32);
  const poles = new THREE.InstancedMesh(poleGeometry, poleMaterial, 32);
  const arms = new THREE.InstancedMesh(armGeometry, poleMaterial, 32);
  const lamps = new THREE.InstancedMesh(lampGeometry, lampMaterial, 32);
  const dummy = new THREE.Object3D();
  let lampIndex = 0;
  for (const side of [-1, 1]) {
    for (const x of [720, 900, 1080, 1140]) {
      for (const z of [915, 1045, 1175, 1305]) {
        const px = side * (x + (side < 0 ? -7.8 : 7.8));
        dummy.position.set(px, 3.2, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poles.setMatrixAt(lampIndex, dummy.matrix);
        dummy.position.set(px + (side < 0 ? 0.45 : -0.45), 6.25, z);
        dummy.rotation.set(0, side < 0 ? Math.PI : 0, 0);
        dummy.updateMatrix();
        arms.setMatrixAt(lampIndex, dummy.matrix);
        dummy.position.set(px + (side < 0 ? 0.95 : -0.95), 6.18, z);
        dummy.updateMatrix();
        lamps.setMatrixAt(lampIndex, dummy.matrix);
        lampIndex++;
      }
    }
  }
  [poles, arms, lamps].forEach((mesh) => {
    mesh.count = lampIndex;
    mesh.castShadow = !mobile;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
    mesh.userData = { visualPack: 'Arty Open World Districts V1', decorative: true, worldSolid: false };
    scene.add(mesh);
  });

  // Living City V5: batched curbside planting, benches and litter bins.
  // Place only along the outer side of the existing avenue sidewalks.
  const furniture = new THREE.Group();
  furniture.name = 'Living City V5 street furniture';
  const slots = [];
  for (const side of [-1, 1]) {
    for (const z of roadRows) {
      for (const x of [580, 630, 765, 855, 945, 1035]) {
        slots.push([side * x, z + 9.5]);
      }
    }
  }
  const batch = (geometry, color, roughness, poses) => {
    const mesh = new THREE.InstancedMesh(geometry,
      new THREE.MeshStandardMaterial({color, roughness}), poses.length);
    poses.forEach(([x,y,z,sx,sy,sz], i) => {
      dummy.position.set(x,y,z);
      dummy.rotation.set(0,0,0);
      dummy.scale.set(sx,sy,sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.computeBoundingSphere();
    mesh.receiveShadow = true;
    mesh.castShadow = !mobile;
    mesh.userData = {decorative:true,worldSolid:false};
    furniture.add(mesh);
  };
  batch(new THREE.BoxGeometry(1,1,1),0x89877d,.95,
    slots.map(([x,z])=>[x,.18,z,1.35,.36,1.35]));
  batch(new THREE.CylinderGeometry(.12,.18,2.8,8),0x65503b,.95,
    slots.map(([x,z])=>[x,1.7,z,1,1,1]));
  batch(new THREE.IcosahedronGeometry(1,1),0x497449,.95,
    slots.map(([x,z],i)=>[x,3.35,z,1.15+(i%3)*.12,1.45,1.15]));
  const rest = slots.filter((_,i)=>i%3===0);
  batch(new THREE.BoxGeometry(1,1,1),0x79583c,.85,
    rest.map(([x,z])=>[x+2,.48,z,1.65,.12,.48]));
  batch(new THREE.BoxGeometry(1,1,1),0x79583c,.85,
    rest.map(([x,z])=>[x+2,.85,z+.2,1.65,.42,.1]));
  batch(new THREE.BoxGeometry(1,1,1),0x424b4e,.7,
    rest.flatMap(([x,z])=>[-.62,.62].map(o=>[x+2+o,.22,z,.12,.44,.42])));
  batch(new THREE.CylinderGeometry(.24,.22,.72,10),0x405d51,.75,
    rest.map(([x,z])=>[x+3.4,.36,z,1,1,1]));
  scene.add(furniture);

  // V6 street detail: zebra markings at each connector intersection.
  // Keep the markings inside the carriageway and clear of sidewalks.
  const crossings = [];
  for (const side of [-1, 1]) {
    for (const x of streetColumns) {
      for (const z of roadRows.slice(1,-1)) {
        for (const approach of [-1,1]) {
          for (let stripe=-3;stripe<=3;stripe++) {
            crossings.push([side*x+stripe*1.05,.038,z+approach*5.8,.52,.018,1.8]);
            crossings.push([side*x+approach*5.8,.038,z+stripe*1.05,1.8,.018,.52]);
          }
        }
      }
    }
  }
  batch(new THREE.BoxGeometry(1,1,1),0xd8d6cb,.92,crossings);

  // V7.2: connected outer districts, using the existing GLB parcel loader.
  let outerDistrictLots=0;
  const outerRows=[850,1110,1370,1850,2350,2850,3350];
  const outerColumns=[1500,2100,2700,3300,3800];
  const outerKinds=['house','apartment','shop','commercial','market','school','warehouse','police'];
  for(const side of [-1,1]){
    for(const z of outerRows){
      const start=z<=1370?1120:1500;
      addEditableRoad('ถนนวงแหวนเมือง','v72-outer-row-'+side+'-'+z,side*(start+3800)/2,z,3800-start,12);
    }
    for(const x of outerColumns){
      addEditableRoad('ถนนเชื่อมชุมชน','v72-outer-column-'+side+'-'+x,side*x,2100,12,2500);
    }
    for(let row=0;row<outerRows.length-1;row++){
      for(let col=0;col<outerColumns.length-1;col++){
        const x=(outerColumns[col]+outerColumns[col+1])/2;
        const z=(outerRows[row]+outerRows[row+1])/2;
        for(const offset of [-65,65]){
          lots.push({x:side*(x+offset),z,kind:outerKinds[(row*3+col+(offset>0?1:0)+(side<0?2:0))%outerKinds.length],index:70000+outerDistrictLots++,rotation:side<0?Math.PI:0});
        }
      }
    }
  }

  // V7.3: northern satellite districts connected to the outer grid.
  const northRows=[-3300,-2600,-1900,-1200,-500,200,850];
  const northColumns=[1500,2100,2700,3300,3800];
  const districtKinds=[
    ['house','apartment','school'],['warehouse','commercial','shop'],
    ['market','shop','apartment'],['hospital','police','commercial'],
    ['house','school','market'],['tower','commercial','apartment']
  ];
  let northLots=0;
  for(const side of [-1,1]){
    for(const z of northRows.slice(0,-1)){
      addEditableRoad('ถนนสายเหนือ','v73-north-row-'+side+'-'+z,side*2650,z,2300,12);
    }
    for(const x of northColumns){
      addEditableRoad('ถนนเชื่อมเมืองเหนือ','v73-north-col-'+side+'-'+x,side*x,-1225,12,4150);
    }
    for(let row=0;row<northRows.length-1;row++){
      for(let col=0;col<northColumns.length-1;col++){
        const x=(northColumns[col]+northColumns[col+1])/2;
        const z=(northRows[row]+northRows[row+1])/2;
        for(const offset of [-75,75]){
          const kinds=districtKinds[row];
          lots.push({x:side*(x+offset),z,kind:kinds[(col+(offset>0?1:0))%kinds.length],index:73000+northLots++,rotation:side<0?Math.PI:0});
        }
      }
    }
  }
  // Connect the two outer networks across the northern edge, outside the core.
  addEditableRoad('ถนนวงแหวนเหนือ','v73-north-ring',0,-3300,3000,14);
  // Reserve an elevated rail corridor as visual infrastructure only.
  const railDecks=[],railPiers=[],railTracks=[];
  for(const side of [-1,1]){
    for(let z=-3250;z<3350;z+=100){
      const x=side*1450;
      railDecks.push([x,9,z,7,.8,100]);
      railPiers.push([x,4.3,z,1.6,8.6,2]);
      for(const offset of [-2,2])railTracks.push([x+offset,9.48,z,.16,.15,100]);
    }
  }
  // Connect the two north/south elevated lines into a continuous metropolitan loop.
  for(const z of [-3300,3300]){
    for(let x=-1400;x<1450;x+=100){
      railDecks.push([x,9,z,100,.8,7]);
      railPiers.push([x,4.3,z,2,8.6,1.6]);
      for(const dz of [-2,2])railTracks.push([x,9.48,z+dz,100,.15,.16]);
    }
  }
  batch(new THREE.BoxGeometry(1,1,1),0x92979a,.85,railDecks);
  batch(new THREE.BoxGeometry(1,1,1),0x777d80,.9,railPiers);
  batch(new THREE.BoxGeometry(1,1,1),0x41484e,.55,railTracks);

  // V7.4: public-service lots and compact roadside service props.
  const serviceSites=[];
  for(const side of [-1,1]){
    for(const z of [-2950,-1550,-150,1610,2600]){
      const x=side*1560;
      if(lots.some(p=>Math.hypot(p.x-x,p.z-z)<55))continue;
      lots.push({x,z,kind:'gasStation',index:74000+serviceSites.length,rotation:side<0?Math.PI:0});
      serviceSites.push({x,z});
    }
  }
  const pumpBodies=[],pumpHeads=[],atmBodies=[],phoneBodies=[],extinguishers=[];
  for(const {x,z} of serviceSites){
    for(const offset of [-4,4]){
      pumpBodies.push([x+offset,.65,z+12,.55,1.3,.45]);
      pumpHeads.push([x+offset,1.18,z+12,.58,.35,.48]);
    }
    atmBodies.push([x+9,.8,z+12,.65,1.6,.55]);
    phoneBodies.push([x+11,1.05,z+12,.8,2.1,.75]);
    extinguishers.push([x+6,.42,z+12,1,1,1]);
  }
  batch(new THREE.BoxGeometry(1,1,1),0xe9e7dc,.65,pumpBodies);
  batch(new THREE.BoxGeometry(1,1,1),0x293c46,.45,pumpHeads);
  batch(new THREE.BoxGeometry(1,1,1),0x397a66,.65,atmBodies);
  batch(new THREE.BoxGeometry(1,1,1),0x397a9a,.65,phoneBodies);
  batch(new THREE.CylinderGeometry(.12,.12,.84,10),0xc83229,.5,extinguishers);
  // Fictional prison compound: visual perimeter and existing GLB civic buildings.
  const prisonX=3500,prisonZ=-3650;
  const prisonGroup=makeEditableMapGroup('เรือนจำเมืองสมมติ','v74-prison',prisonX,prisonZ);
  const prisonWall=new THREE.MeshStandardMaterial({color:0x858781,roughness:.95});
  for(const offset of [-65,65]){
    addBox(130,4,.55,prisonWall,0,2,offset,prisonGroup,false);
    addBox(.55,4,130,prisonWall,offset,2,0,prisonGroup,false);
  }
  for(const offset of [-30,30]){
    lots.push({x:prisonX+offset,z:prisonZ,kind:'police',index:74100+(offset>0?1:0),rotation:0});
  }
  addEditableRoad('ถนนบริการเขตราชการ','v74-prison-access',3500,-3475,10,350);

  // Connect the original urban core to the outer grid at existing avenue heights.
  for(const side of [-1,1]){
    for(const z of [850,1110,1370]){
      addEditableRoad('ถนนเชื่อมเขตมหานคร','v84-link-'+side+'-'+z,side*1310,z,380,12);
    }
    addEditableRoad('ถนนวงแหวนตะวันออกตะวันตก','v84-ring-'+side,side*1500,0,12,6600);
  }
  // A visible boulevard district closer to the original city, using existing GLB assets.
  let boulevardLots=0;
  for(const side of [-1,1]){
    for(const z of [850,980,1110,1240,1370]){
      for(const x of [1190,1270,1350,1430]){
        const px=side*x,pz=z+32;
        if(lots.some(l=>Math.hypot(l.x-px,l.z-pz)<32))continue;
        lots.push({x:px,z:pz,kind:['shop','apartment','commercial','market'][boulevardLots%4],index:84000+boulevardLots++,rotation:side<0?Math.PI:0});
      }
    }
  }
  // V8.5: a new mixed-use metropolitan centre, rather than empty peripheral plots.
  // Keep the original housing estate to the west, and rebuild the eastern centre on a finer street grid.
  const cityXs=[1500,1700,1900,2100,2300,2500,2700],cityZs=[-500,-300,-78,100,200];
  const cityLabels=[
    ['ห้างสรรพสินค้า','mall'],['ตลาดและอาหารริมทาง','market'],['ศูนย์การค้า','department'],
    ['สถานีตำรวจ','police'],['โรงพยาบาล','hospital'],['โรงเรียน','school'],
    ['สถานีขนส่ง','busStation'],['ร้านอาหาร','fastFood'],['ร้านสะดวกซื้อ','shop'],
    ['อาคารสำนักงาน','tower'],['อพาร์ตเมนต์','apartment'],['ชุมชนพักอาศัย','house']
  ];
  for(let i=lots.length-1;i>=0;i--){
    const p=lots[i];
    if(p.x>1500&&p.x<2700&&p.z>-500&&p.z<200&&p.index>=73000&&p.index<74000)lots.splice(i,1);
  }
  const cityLaneMarks=[],cityPavements=[],cityMedians=[];
  for(const side of [-1,1]){
    addEditableRoad('ถนนมหานคร 1006','v85-arterial-'+side,side*2355,-78,2890,34);
    for(let x=930;x<3790;x+=24)for(const dz of [-8,8])cityLaneMarks.push([side*x,.035,-78+dz,9,.035,.17]);
    for(const dz of [-.6,.6])cityMedians.push([side*2355,.035,-78+dz,2890,.035,.18]);
  }
  for(const z of [-300,100]){
    addEditableRoad('ถนนย่านธุรกิจ','v85-city-avenue-'+z,2100,z,1200,22);
    for(let x=1518;x<2690;x+=24)if(cityXs.every(a=>Math.abs(a-x)>16))cityLaneMarks.push([x,.035,z,9,.035,.18]);
  }
  for(const x of [1700,1900,2300,2500]){
    addEditableRoad('ถนนเชื่อมชุมชนเมืองใหม่','v85-city-street-'+x,x,-150,16,700);
    for(let z=-480;z<190;z+=22)if(cityZs.every(a=>Math.abs(a-z)>20))cityLaneMarks.push([x,.035,z,.17,.035,8]);
  }
  for(const z of cityZs){
    const offset=z===-78?19:14;
    for(let i=0;i<cityXs.length-1;i++)for(const sign of [-1,1]){
      cityPavements.push([(cityXs[i]+cityXs[i+1])/2,.06,z+sign*offset,166,.18,3.4]);
    }
  }
  batch(new THREE.BoxGeometry(1,1,1),0xe9e7da,.8,cityLaneMarks);
  batch(new THREE.BoxGeometry(1,1,1),0xe4bb4e,.8,cityMedians);
  batch(new THREE.BoxGeometry(1,1,1),0x98958c,.9,cityPavements);
  let metropolitanLots=0;
  for(let row=0;row<cityZs.length-1;row++)for(let col=0;col<cityXs.length-1;col++){
    const x=(cityXs[col]+cityXs[col+1])/2,z=(cityZs[row]+cityZs[row+1])/2;
    const landmark=cityLabels[(row*6+col)%cityLabels.length];
    lots.push({x,z,kind:landmark[1],landmarkLabel:landmark[0],index:85000+metropolitanLots++,rotation:row%2?Math.PI:0,height:landmark[1]==='tower'?42:undefined});
    for(const dx of [-55,55]){
      const kind=row===1||row===2?(col%2?'tower':'shop'):(col%2?'house':'apartment');
      lots.push({x:x+dx,z,kind,index:85000+metropolitanLots++,rotation:row%2?Math.PI:0,height:kind==='tower'?28+((col+row)%3)*7:undefined});
    }
  }
  // Elevated expressway skyline over the business avenue. Visual structure only until ramp physics is added.
  const highwayDeck=[],highwayPiers=[],highwayBarriers=[];
  for(let x=1530;x<2700;x+=60){
    highwayDeck.push([x,8.1,-300,60,.9,12]);
    highwayPiers.push([x,3.8,-300,2.3,7.6,2.4]);
    for(const dz of [-5.8,5.8])highwayBarriers.push([x,8.9,-300+dz,60,.8,.35]);
  }
  batch(new THREE.BoxGeometry(1,1,1),0x898d91,.87,highwayDeck);
  batch(new THREE.BoxGeometry(1,1,1),0x727b80,.92,highwayPiers);
  batch(new THREE.BoxGeometry(1,1,1),0xb0b2ac,.8,highwayBarriers);

  const stats = {
    districts: 8,
    metropolitanLots,
    expresswayVisualMeters: highwayDeck.length*60,
    boulevardLots,
    gasStationLots: serviceSites.length,
    fuelPumpProps: pumpBodies.length,
    atmProps: atmBodies.length,
    telephoneProps: phoneBodies.length,
    extinguisherProps: extinguishers.length,
    prisonCompoundVisual: true,
    northDistrictLots: northLots,
    elevatedRailVisualMeters: railDecks.length*100,
    outerDistrictLots,
    terrainExtentMeters: 8000,
    thaiLandmarks: assignedLandmarks,
    roadRows: roadRows.length,
    connectorStreetsPerDistrict: streetColumns.length,
    roadSegments: roadCount,
    sidewalkSegments: sidewalkCount,
    addedBuildingLots: lots.length - initialLotCount,
    baseGridGlbLots: 40,
    companionGlbLots: companionIndex - 53000,
    additionalInfillBuildings: addedInfillLots,
    totalEastWestGlbLots: lots.length - initialLotCount,
    commercialGlbPack: 'Kenney City Commercial Buildings A-J (CC0)',
    commercialVariantsAssigned: commercialBuildingIndex - 52000,
    architecturalGlbPack: 'Mint CC0 city architecture',
    streetLights: lampIndex,
    outerNeighbourhoodLots: outerLots,
    crosswalkStripes: crossings.length,
    roadsideTrees: slots.length,
    benches: rest.length,
    litterBins: rest.length
  };
  window.__artyOpenWorldExpansionStats = stats;
  window.dispatchEvent(new CustomEvent('game-open-world-districts-ready', { detail: stats }));
  console.info('[ArtyWorld] East/west Open World districts prepared:', stats);
  const updateLighting = (night = 0) => {
    const amount = Math.max(0, Math.min(1, Number(night) || 0));
    lampMaterial.emissiveIntensity = 0.06 + amount * 0.82;
  };
  return { stats, updateLighting };
}
