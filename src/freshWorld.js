import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Fresh, asset-independent world foundation.
 * All primary geometry is procedural so the first frame never depends on GLB/network assets.
 */
export function createFreshWorld(host) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fc7e8);
  scene.fog = new THREE.Fog(0x8fc7e8, 180, 760);

  const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 1200);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.15 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xe5f5ff, 0x53614b, 2.0));
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const sun = new THREE.DirectionalLight(0xfff1d2, 2.3);
  sun.position.set(-90, 150, -40);
  sun.castShadow = !mobile;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -140;
  sun.shadow.camera.right = 140;
  sun.shadow.camera.top = 180;
  sun.shadow.camera.bottom = -180;
  scene.add(sun);

  const mat = (color, roughness = 0.88, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const asphalt = mat(0x30383d);
  const concrete = mat(0xb8b9b2);
  const grass = mat(0x66834b, 1);
  const white = mat(0xf4f0dc, 0.7);
  const yellow = mat(0xf3c84e, 0.65);
  const glass = mat(0x7db5c9, 0.28, { metalness: 0.25 });
  const darkGlass = mat(0x294a5b, 0.22, { metalness: 0.35 });
  const buildingMats = [0xd7c8ad,0xc7d3d1,0xd6d0c3,0xc6b9a4,0xabbfc0,0xe0d6c5].map(c => mat(c));
  const roofMats = [0x626c70,0x7d5143,0x4e6470].map(c => mat(c));

  const addBox = (w,h,d,material,x,y,z, parent=scene, cast=true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
    mesh.position.set(x,y,z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Continuous terrain: a broad green ground plane beneath the whole playable district.
  // Its top surface is at y=-0.34; roads and sidewalks sit slightly above it.
  const terrain = new THREE.Mesh(
    new THREE.PlaneGeometry(1200, 1500, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x6f984d, roughness: 1, metalness: 0 })
  );
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.set(0, -0.04, 260);
  terrain.receiveShadow = true;
  terrain.userData.groundCollider = true;
  scene.add(terrain);

  // A subtle second grass verge gives the road edge a natural transition.
  addBox(1200,0.08,1500,grass,0,-0.42,260,scene,false);

  // Continuous Thai suburban road and verges.
  addBox(22,0.24,900,asphalt,0,-0.14,260,scene,false);
  addBox(5,0.32,900,concrete,-13.5,-0.1,260,scene,false);
  addBox(5,0.32,900,concrete,13.5,-0.1,260,scene,false);
  addBox(34,0.18,900,grass,0,-0.34,260,scene,false);
  for (let z=-170; z<710; z+=13) {
    addBox(0.22,0.035,6,white,0,0.005,z,scene,false);
  }
  for (const x of [-10.2,10.2]) addBox(0.18,0.04,900,yellow,x,0.02,260,scene,false);
  // Side streets and painted crossings create visible depth cues.
  for (const z of [20,150,280,410,540]) {
    addBox(100,0.2,12,asphalt,0,-0.12,z,scene,false);
    for (let i=-4;i<=4;i++) addBox(1.1,0.045,5,white,i*1.8,0.015,z-7,scene,false);
  }

  function makeBuilding(x,z,kind,index) {
    const group = new THREE.Group();
    const isShop = kind === 'shop';
    const floors = kind === 'tower' ? 8 + index%4 : kind === 'apartment' ? 4 + index%3 : isShop ? 1 : 2 + index%2;
    const width = kind === 'tower' ? 18 : kind === 'apartment' ? 14 : 12 + (index%3)*2;
    const depth = kind === 'tower' ? 18 : 14;
    const height = floors * (kind === 'tower' ? 3.2 : 3.05);
    const body = addBox(width,height,depth,buildingMats[index%buildingMats.length],0,height/2,0,group);
    addBox(width+0.7,0.7,depth+0.7,roofMats[index%roofMats.length],0,height+0.35,0,group);
    // Recessed-looking window bands on front and side.
    const floorCount = isShop ? 1 : floors;
    for (let f=0; f<floorCount; f++) {
      const y = isShop ? 2.15 : 1.9 + f*3.05;
      const windows = kind === 'tower' ? 4 : 3;
      for (let n=0;n<windows;n++) {
        const wx = -width/2 + (n+1)*width/(windows+1);
        addBox(kind==='tower'?2.4:2.2,1.35,0.12, f%2 ? darkGlass : glass,wx,y,depth/2+0.075,group,false);
        addBox(0.12,1.35,0.1,white,wx,y,depth/2+0.14,group,false);
      }
      if (kind !== 'tower') {
        for (let n=0;n<2;n++) {
          const wz=-depth/2+(n+1)*depth/3;
          addBox(0.12,1.25,2.0,glass,width/2+0.08,y,wz,group,false);
        }
      }
    }
    if (isShop) {
      addBox(width*0.72,0.9,0.18,mat(index%2?0x286c87:0xb64f3d),0,3.45,depth/2+0.12,group,false);
      addBox(width*0.48,1.9,0.18,darkGlass,0,1.0,depth/2+0.14,group,false);
    }
    group.position.set(x,0,z);
    scene.add(group);
    return group;
  }

  // Residential and commercial blocks on both sides of the Kheha-style main road.
  let buildingIndex = 0;
  if (false) for (let block=0; block<12; block++) {
    const z = -105 + block*62;
    makeBuilding(-29-(block%2)*3,z,block%4===0?'apartment':block%3===0?'shop':'house',buildingIndex++);
    makeBuilding(29+(block%3)*2,z+15,block%5===0?'tower':block%2===0?'shop':'apartment',buildingIndex++);
    if (block%2===0) {
      makeBuilding(-53,z+27,'shop',buildingIndex++);
      makeBuilding(53,z-18,'house',buildingIndex++);
    }
  }

  function makeTree(x,z,scale=1) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24*scale,0.42*scale,4.2*scale,8),mat(0x765036));
    trunk.position.set(x,2.1*scale,z); trunk.castShadow=true; scene.add(trunk);
    const crown = new THREE.Group();
    for(let i=0;i<5;i++){
      const leaf = new THREE.Mesh(new THREE.SphereGeometry((2.1+(i%2)*0.35)*scale,9,7),mat([0x397448,0x4b8950,0x639a55][i%3]));
      const a=i*Math.PI*2/5;
      leaf.position.set(Math.cos(a)*1.15*scale,4.7*scale+(i%2)*0.45*scale,Math.sin(a)*1.15*scale);
      leaf.castShadow=true; crown.add(leaf);
    }
    crown.position.set(x,0,z); scene.add(crown);
  }
  if (false) for(let z=-150;z<700;z+=22){makeTree(-19,z,0.85+(z%3)*0.04);makeTree(19,z+8,0.9);}

  // Load bundled GLB models downloaded by the GitHub Actions build.
  // Local assets keep the world independent from third-party runtime hosts.
  let modelLoadActive = true;
  const modelLoader = new GLTFLoader();
  const modelRoot = import.meta.env.BASE_URL + 'assets/models/';
  const modelCache = new Map();
  async function loadModel(file) {
    if (modelCache.has(file)) return modelCache.get(file);
    const promise = modelLoader.loadAsync(modelRoot + file).then(gltf => gltf.scene).catch(error => {
      console.warn('Optional local GLB model failed:', file, error);
      return null;
    });
    modelCache.set(file, promise);
    return promise;
  }
  function fitModel(source, targetHeight, fitLongest = false) {
    const object = source.clone(true);
    object.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(object);
    const size = bounds.getSize(new THREE.Vector3());
    const modelHeight = fitLongest ? Math.max(size.x, size.y, size.z) : (size.y || Math.max(size.x, size.y, size.z) || 1);
    object.scale.setScalar(targetHeight / modelHeight);
    object.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(object);
    object.position.y -= fitted.min.y;
    object.traverse(node => {
      if (node.isMesh) {
        node.castShadow = !mobile;
        node.receiveShadow = true;
      }
    });
    return object;
  }
  function styleImportedModel(object,file) {
    const path=file.toLowerCase();
    let palette;
    if(path.includes('/buildings/')) palette=[0xd8c7aa,0xc7d3d1,0xe2d5c0,0xb9c8c8,0xd5c1a9,0xc6b7a5];
    else if(path.includes('/nature/')) palette=[0x397b3b,0x4f9146,0x286b38,0x6b5135];
    else if(path.includes('/vehicles/')) {
      if(path.includes('taxi')) palette=[0xe7b92e,0xf2ca48,0x292d32,0x31566a];
      else if(path.includes('police')) palette=[0xe8e9e5,0x244d7d,0x252b31,0x31566a];
      else if(path.includes('delivery')) palette=[0xe5e5dc,0xc43b32,0x292d32,0x31566a];
      else if(path.includes('suv')) palette=[0x244d7d,0x303a43,0x292d32,0x31566a];
      else palette=[0xc43b32,0x8f2928,0x292d32,0x31566a];
    }
    else if(path.includes('/characters/')) palette=[0x24558c,0xb64c35,0x3b7952,0xd0a16b,0x393a42,0xdec09b];
    else palette=[0x777777];
    let index=0;
    object.traverse(node=>{
      if(!node.isMesh)return;
      const sourceMaterials=Array.isArray(node.material)?node.material:[node.material];
      const styled=sourceMaterials.map(source=>{
        if(!source)return source;
        const material=source.clone();
        const label=((node.name||'')+' '+(source.name||'')).toLowerCase();
        // Tint the base color even when a GLB includes a white/neutral texture.
        // The original map remains attached, so detailed source textures are preserved.
        let color=palette[index++ % palette.length];
        if(/window|glass|windshield/.test(label)) color=0x31566a;
        else if(/roof|tile/.test(label)) color=path.includes('/vehicles/')?0x30343a:0x56504a;
        else if(/trunk|wood|bark/.test(label)) color=0x765033;
        else if(/leaf|foliage|crown/.test(label)) color=0x397b3b;
        else if(/road|asphalt|pavement/.test(label)) color=0x343a3d;
        else if(/line|marking/.test(label)) color=0xe8dfbf;
        else if(/wheel|tire|rubber/.test(label)) color=0x202326;
        else if(/skin|face|hand/.test(label)) color=0xc99068;
        else if(/metal|chrome|bumper/.test(label)) color=0x858d91;
        if(material.color) material.color.setHex(color);
        if('roughness' in material && !/glass|window|windshield/.test(label)) material.roughness=Math.max(material.roughness||0.5,0.58);
        material.needsUpdate=true;
        return material;
      });
      node.material=Array.isArray(node.material)?styled:styled[0];
      node.castShadow=!mobile;
      node.receiveShadow=true;
    });
  }
  function addImportedModel(file,x,z,height,rotation=0,fitLongest=false) {
    return loadModel(file).then(source => {
      if (!source || !modelLoadActive) return null;
      const model = fitModel(source,height,fitLongest);
      styleImportedModel(model,file);
      model.position.x=x;
      model.position.z=z;
      model.rotation.y=rotation;
      scene.add(model);
      console.info('[ArtyWorld] GLB model added:',file,'at',x,z);
      return model;
    }).catch(error => {
      console.warn('[ArtyWorld] GLB model could not be added:',file,error);
      return null;
    });
  }

  async function populateImportedModels() {
    // All visual assets below are bundled from verified CC0 Kenney/Quaternius packs.
    // Prioritize the spawn district, then stream the rest of the Thai town.
    const buildings = [
      ['kenney/buildings/k-city-commercial-building-a.glb',-38,34,17,Math.PI/2],
      ['kenney/buildings/k-city-commercial-building-b.glb',38,52,19,-Math.PI/2],
      ['kenney/buildings/k-city-commercial-building-c.glb',-48,112,21,Math.PI/2],
      ['kenney/buildings/k-city-commercial-building-d.glb',48,142,22,-Math.PI/2],
      ['kenney/buildings/k-city-commercial-building-e.glb',-48,205,24,Math.PI/2],
      ['kenney/buildings/k-city-commercial-building-f.glb',48,235,26,-Math.PI/2],
      ['kenney/buildings/k-city-commercial-building-g.glb',-50,305,28,Math.PI/2],
      ['kenney/buildings/k-city-commercial-building-h.glb',50,335,30,-Math.PI/2],
      ['kenney/buildings/k-city-commercial-building-i.glb',-48,405,22,Math.PI/2],
      ['kenney/buildings/k-city-commercial-building-j.glb',48,435,24,-Math.PI/2]
    ];
    await Promise.all(buildings.map(args=>addImportedModel(...args)));
    if (!modelLoadActive) return;

    const roads = [
      ['kenney/buildings/k-city-roads-road-straight.glb',0,12,38,0,true],
      ['kenney/buildings/k-city-roads-road-straight.glb',0,50,38,0,true],
      ['kenney/buildings/k-city-roads-road-straight.glb',0,88,38,0,true],
      ['kenney/buildings/k-city-roads-road-crossroad.glb',0,150,38,0,true],
      ['kenney/buildings/k-city-roads-road-crossing.glb',0,280,38,0,true]
    ];
    await Promise.all(roads.map(args=>addImportedModel(...args)));
    if (!modelLoadActive) return;

    const trees = [];
    for (let z=-90;z<650;z+=42) {
      trees.push(['kenney/nature/k-nature-tree-palmdetailedtall.glb',-24,z,11,0]);
      trees.push(['kenney/nature/k-nature-tree-detailed.glb',24,z+18,12,0]);
    }
    trees.push(['kenney/nature/k-nature-tree-palm.glb',-38,75,10,0]);
    trees.push(['kenney/nature/k-nature-tree-palm.glb',38,255,10,Math.PI/2]);
    await Promise.all(trees.map(args=>addImportedModel(...args)));
    if (!modelLoadActive) return;

    const people = [
      ['kenney/characters/k-mini-characters-character-male-a.glb',-12,28,1.85,Math.PI/2],
      ['kenney/characters/k-mini-characters-character-male-c.glb',12,44,1.85,-Math.PI/2],
      ['kenney/characters/k-mini-characters-character-female-a.glb',-16,66,1.85,0],
      ['kenney/characters/k-mini-characters-character-female-c.glb',16,92,1.85,Math.PI],
      ['kenney/characters/k-mini-characters-character-male-b.glb',-22,145,1.85,Math.PI/2],
      ['kenney/characters/k-mini-characters-character-female-b.glb',22,178,1.85,-Math.PI/2]
    ];
    await Promise.all(people.map(args=>addImportedModel(...args)));
    if (!modelLoadActive) return;

    const vehicles = [
      ['kenney/vehicles/k-car-sedan.glb',-8,22,2.3,Math.PI],
      ['kenney/vehicles/k-car-taxi.glb',8,72,2.35,0],
      ['kenney/vehicles/k-car-police.glb',-9,230,2.5,Math.PI],
      ['kenney/vehicles/k-car-suv.glb',10,345,2.5,Math.PI/2],
      ['kenney/vehicles/k-car-delivery.glb',-12,92,2.5,0]
    ];
    await Promise.all(vehicles.map(args=>addImportedModel(...args)));

    // Replace the temporary capsule with a CC0 character model while keeping
    // the same player root, camera follow and movement controller.
    const playerSource = await loadModel('kenney/characters/k-blocky-characters-character-a.glb');
    if (playerSource && modelLoadActive) {
      const avatar = fitModel(playerSource,1.9);
      body.visible=false;head.visible=false;hair.visible=false;
      player.add(avatar);
    }
  }
  populateImportedModels();

  function makeLamp(x,z) {
    const poleMat=mat(0x48545a,0.55,{metalness:0.5});
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.17,7,8),poleMat);
    pole.position.set(x,3.5,z); scene.add(pole);
    addBox(2.2,0.16,0.24,poleMat,x+(x<0?0.85:-0.85),6.9,z,scene);
    const bulb=new THREE.Mesh(new THREE.BoxGeometry(0.75,0.18,0.42),mat(0xffe6a0,0.3,{emissive:0xffd36b,emissiveIntensity:0.35}));
    bulb.position.set(x+(x<0?1.7:-1.7),6.78,z);scene.add(bulb);
  }
  for(let z=-130;z<700;z+=42){makeLamp(-16,z);makeLamp(16,z+20);}

  // Parked vehicles establish scale and a recognisable street scene.
  function makeCar(x,z,color) {
    const g=new THREE.Group();
    addBox(2.5,0.85,4.8,mat(color,0.48,{metalness:0.25}),0,0.9,0,g);
    addBox(2.0,0.8,2.4,glass,0,1.65,-0.15,g);
    for(const wx of [-1.22,1.22]) for(const wz of [-1.55,1.55]) {
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(0.43,0.43,0.22,12),mat(0x171b20));
      wheel.rotation.z=Math.PI/2;wheel.position.set(wx,0.48,wz);g.add(wheel);
    }
    g.position.set(x,0,z);scene.add(g);
  }
  makeCar(-15,35,0xe1e6e8); makeCar(15,94,0xc74b3c); makeCar(-15,220,0x3675a2); makeCar(15,355,0xd9bd57);

  // Thai-language district signs, generated locally as canvas textures (no image downloads).
  function makeThaiSign(x,z,title,subtitle,rotation=0) {
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=320;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#123c58';ctx.fillRect(0,0,1024,320);
    ctx.strokeStyle='#f4d47b';ctx.lineWidth=14;ctx.strokeRect(12,12,1000,296);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#fff4d1';ctx.font='bold 92px sans-serif';ctx.fillText(title,512,126);
    ctx.fillStyle='#d6ecf4';ctx.font='42px sans-serif';ctx.fillText(subtitle,512,232);
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    const board=new THREE.Mesh(new THREE.BoxGeometry(12,3.8,0.28),mat(0x163d55));
    const face=new THREE.Mesh(new THREE.PlaneGeometry(11.7,3.5),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
    face.position.z=0.16;board.add(face);
    const legMat=mat(0x58656a,0.55,{metalness:0.45});
    for(const lx of [-4.2,4.2]){
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.18,5.8,8),legMat);
      leg.position.set(lx,-4.65,0);board.add(leg);
    }
    board.position.set(x,8,z);board.rotation.y=rotation;scene.add(board);
  }
  makeThaiSign(0,72,'เคหะบางพลี','สมุทรปราการ • เขตชุมชน',0);
  makeThaiSign(0,330,'ย่านตลาดชุมชน','ร้านค้า • อาหาร • บริการ',Math.PI);
  makeThaiSign(-40,490,'เขตที่อยู่อาศัย','โปรดขับขี่ด้วยความระมัดระวัง',Math.PI/2);
  makeThaiSign(40,610,'ทางไปศูนย์กลางเมือง','Arty World • City District',-Math.PI/2);

  // Player avatar: capsule-like body and head, visible immediately at spawn.
  const player = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.48,0.95,4,8),mat(0x243d58));
  body.position.y=1.05; body.castShadow=true; player.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34,12,10),mat(0xc98f6d));
  head.position.y=1.95; head.castShadow=true; player.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.35,12,8,0,Math.PI*2,0,Math.PI*0.52),mat(0x211b19));
  hair.position.y=2.08; player.add(hair);
  player.position.set(0,-0.1,0);scene.add(player);

  let yaw=0, pitch=0.16, speed=0, frame=0;
  const keys = Object.create(null);
  const onKeyDown=e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();};
  const onKeyUp=e=>{keys[e.code]=false;};
  const onFreshInput=e=>{const {key,down}=e.detail||{};if(key)keys[key]=!!down;};
  const onFreshTouch=e=>{const d=e.detail||{};touchMove.x=THREE.MathUtils.clamp(Number(d.x)||0,-1,1);touchMove.y=THREE.MathUtils.clamp(Number(d.y)||0,-1,1);};
  const onFreshRun=e=>{keys.ShiftLeft=!!e.detail?.down;};
  const onFreshRelease=()=>{for(const k of Object.keys(keys))keys[k]=false;touchMove.x=0;touchMove.y=0;};
  window.addEventListener('game-fresh-input',onFreshInput);
  window.addEventListener('game-fresh-touch',onFreshTouch);
  window.addEventListener('game-fresh-run',onFreshRun);
  window.addEventListener('game-fresh-release',onFreshRelease);
  window.addEventListener('keydown',onKeyDown);
  window.addEventListener('keyup',onKeyUp);
  const onCameraDrag=e=>{yaw-=e.detail?.dx*0.006||0;pitch=THREE.MathUtils.clamp(pitch-(e.detail?.dy||0)*0.003,-0.08,0.62);};
  window.addEventListener('game-camera-drag',onCameraDrag);

  let pointer=null;
  const onPointerDown=e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY};renderer.domElement.setPointerCapture?.(e.pointerId);};
  const onPointerMove=e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    const dx=e.clientX-pointer.lastX,dy=e.clientY-pointer.lastY;
    if(pointer.x>window.innerWidth*0.42){yaw-=dx*0.006;pitch=THREE.MathUtils.clamp(pitch-dy*0.003,-0.08,0.62);}
    else {touchMove.x=THREE.MathUtils.clamp((e.clientX-pointer.x)/70,-1,1);touchMove.y=THREE.MathUtils.clamp((e.clientY-pointer.y)/70,-1,1);}
    pointer.lastX=e.clientX;pointer.lastY=e.clientY;
  };
  const touchMove={x:0,y:0};
  const onPointerUp=()=>{pointer=null;touchMove.x=0;touchMove.y=0;};
  renderer.domElement.addEventListener('pointerdown',onPointerDown);
  renderer.domElement.addEventListener('pointermove',onPointerMove);
  renderer.domElement.addEventListener('pointerup',onPointerUp);
  renderer.domElement.addEventListener('pointercancel',onPointerUp);

  const clock=new THREE.Clock();
  const resize=()=>{
    const w=Math.max(1,host.clientWidth||window.innerWidth),h=Math.max(1,host.clientHeight||window.innerHeight);
    camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);
  };
  resize();
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;
  if(observer)observer.observe(host);else window.addEventListener('resize',resize);

  let raf=0;
  const direction=new THREE.Vector3();
  const cameraOffset=new THREE.Vector3();
  const lookAt=new THREE.Vector3();
  const animate=()=>{
    raf=requestAnimationFrame(animate);
    const dt=Math.min(clock.getDelta(),0.04);
    const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-touchMove.y;
    const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+touchMove.x;
    const sprint=keys.ShiftLeft||keys.ShiftRight;
    const moveSpeed=sprint?15:8;
    direction.set(Math.sin(yaw)*forward+Math.cos(yaw)*side,0,Math.cos(yaw)*forward-Math.sin(yaw)*side);
    if(direction.lengthSq()>1)direction.normalize();
    player.position.addScaledVector(direction,moveSpeed*dt);
    // Ground-following safety: keep the avatar on the terrain even if a frame is skipped.
    player.position.y = -0.1;
    player.position.x=THREE.MathUtils.clamp(player.position.x,-95,95);
    player.position.z=THREE.MathUtils.clamp(player.position.z,-165,690);
    if(direction.lengthSq()>0.001){player.rotation.y=Math.atan2(direction.x,direction.z);}
    speed=THREE.MathUtils.damp(speed,direction.length()*moveSpeed,5,dt);
    cameraOffset.set(Math.sin(yaw)*10,5.6+pitch*4,-Math.cos(yaw)*10);
    camera.position.copy(player.position).add(cameraOffset);
    lookAt.copy(player.position).add(new THREE.Vector3(0,1.35,0));
    lookAt.x+=Math.sin(yaw)*1.5;lookAt.z+=Math.cos(yaw)*1.5;
    camera.lookAt(lookAt);
    // Simple cloud drift gives the skyline subtle life without external assets.
    frame+=dt;
    renderer.render(scene,camera);
  };
  animate();

  return ()=>{
    cancelAnimationFrame(raf);
    modelLoadActive = false;
    window.removeEventListener('keydown',onKeyDown);
    window.removeEventListener('keyup',onKeyUp);
    window.removeEventListener('game-camera-drag',onCameraDrag);
    window.removeEventListener('game-fresh-input',onFreshInput);
    window.removeEventListener('game-fresh-touch',onFreshTouch);
    window.removeEventListener('game-fresh-run',onFreshRun);
    window.removeEventListener('game-fresh-release',onFreshRelease);
    renderer.domElement.removeEventListener('pointerdown',onPointerDown);
    renderer.domElement.removeEventListener('pointermove',onPointerMove);
    renderer.domElement.removeEventListener('pointerup',onPointerUp);
    renderer.domElement.removeEventListener('pointercancel',onPointerUp);
    if(observer)observer.disconnect();else window.removeEventListener('resize',resize);
    scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});
    renderer.dispose();
    if(renderer.domElement.parentNode===host)host.removeChild(renderer.domElement);
  };
}
