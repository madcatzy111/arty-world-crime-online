import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinnedModel } from 'three/addons/utils/SkeletonUtils.js';
import './style.css';

function Game() {
  const mountRef = useRef(null);
  const [hint, setHint] = useState('ยินดีต้อนรับสู่ประเทศไทย');
  const [speed, setSpeed] = useState(false);
  const [driving, setDriving] = useState(false);
  const [panel, setPanel] = useState('');
  const [profile, setProfile] = useState(() => {
    try { return {cash:5000,level:1,xp:0,job:'อิสระ',home:'ยังไม่มีบ้าน',outfit:'ชุดพลเมือง',completed:0,...JSON.parse(localStorage.getItem('arty-world-profile')||'{}')}; }
    catch { return {cash:5000,level:1,xp:0,job:'อิสระ',home:'ยังไม่มีบ้าน',outfit:'ชุดพลเมือง',completed:0}; }
  });
  const [activeMission, setActiveMission] = useState('');
  const [notice, setNotice] = useState('');
  const [rainMode, setRainMode] = useState(false);
  useEffect(() => { try { localStorage.setItem('arty-world-profile', JSON.stringify(profile)); } catch {} }, [profile]);
  const changeProfile = patch => setProfile(p => ({...p,...patch}));
  const chooseJob = job => { changeProfile({job}); setNotice('รับอาชีพ '+job+' แล้ว'); };
  const buyHome = (name,cost) => { if(profile.cash<cost){setNotice('เงินไม่เพียงพอ');return;} changeProfile({cash:profile.cash-cost,home:name});setNotice('ซื้อ '+name+' สำเร็จ'); };
  const chooseOutfit = (outfit,color) => { changeProfile({outfit});window.dispatchEvent(new CustomEvent('game-change-outfit',{detail:{color}}));setNotice('เปลี่ยนเป็น '+outfit+' แล้ว'); };
  const startMission = (name,x,z) => { setActiveMission(name);window.dispatchEvent(new CustomEvent('game-start-mission',{detail:{name,x,z}}));setPanel('');setNotice('รับภารกิจแล้ว: '+name+' • ไปยังจุดหมายบนแผนที่'); };
  useEffect(()=>{const arrived=()=>{setActiveMission('');setProfile(p=>({...p,cash:p.cash+750,xp:p.xp+100,completed:p.completed+1}));setNotice('ถึงจุดหมายแล้ว! ภารกิจสำเร็จ รับ ฿750 และ 100 XP');};window.addEventListener('game-mission-arrived',arrived);return()=>window.removeEventListener('game-mission-arrived',arrived);},[]);

  const drivingRef = useRef(false);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const input = useRef({ forward: false, back: false, left: false, right: false, sprint: false, gas: false, brake: false });
  const touch = useRef({ x: 0, y: 0, active: false });
  const cameraDrag = useRef({ active: false, x: 0, y: 0 });
  const joystickRef = useRef(null);

  // Surface startup/runtime failures instead of leaving a silent black game view.
  useEffect(() => {
    const showFailure = (reason) => {
      const host = mountRef.current;
      if (!host) return;
      let panel = host.querySelector('.game-runtime-error');
      if (!panel) {
        panel = document.createElement('div');
        panel.className = 'game-runtime-error';
        panel.setAttribute('role', 'alert');
        host.appendChild(panel);
      }
      panel.textContent = 'เกมเริ่มทำงานไม่สำเร็จ: ' + String(reason || 'Unknown error').slice(0, 220) + ' • กรุณาลองโหลดหน้าใหม่';
    };
    const onError = event => showFailure(event.message || event.error?.message || 'JavaScript error');
    const onRejection = event => showFailure(event.reason?.message || event.reason || 'Async loading error');
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    const scene = new THREE.Scene();
    // Clearer tropical distance haze keeps the expanded town readable on phones.
    scene.background = new THREE.Color(0x9bbfd0);
    scene.fog = new THREE.FogExp2(0xa9c7d0, 0.00058);
    const camera = new THREE.PerspectiveCamera(68, host.clientWidth / host.clientHeight, 0.1, 3200);
    // Device-aware rendering: prioritise stable frame time on Android phones.
    const mobileQuality = window.matchMedia('(max-width: 760px)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
    const memoryGB = navigator.deviceMemory || 4;
    const cpuCores = navigator.hardwareConcurrency || 4;
    const lowEndDevice = mobileQuality && (memoryGB <= 4 || cpuCores <= 4);
    const renderer = new THREE.WebGLRenderer({ antialias: !lowEndDevice, alpha: false, powerPreference: mobileQuality ? 'low-power' : 'high-performance', failIfMajorPerformanceCaveat: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileQuality ? (lowEndDevice ? 0.78 : 1.08) : 1.8));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = !mobileQuality;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.setClearColor(0x9bbfd0, 1);
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xd8edff, 0x66513b, 1.48));
    scene.add(new THREE.AmbientLight(0xffffff, 0.32));
    const coolFill = new THREE.DirectionalLight(0xb8dcff, 0.48);
    coolFill.position.set(48, 26, -38); scene.add(coolFill);
    const sun = new THREE.DirectionalLight(0xffe6c4, 3.15);
    sun.position.set(-42, 72, 32); sun.castShadow = !mobileQuality;
    sun.shadow.mapSize.set(lowEndDevice ? 512 : mobileQuality ? 1024 : 2048, lowEndDevice ? 512 : mobileQuality ? 1024 : 2048);
    sun.shadow.camera.left = -75; sun.shadow.camera.right = 75;
    sun.shadow.camera.top = 75; sun.shadow.camera.bottom = -75;
    sun.shadow.bias = -0.00018; sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 3; scene.add(sun);

    const mat = (color, roughness = 0.88, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const makeNoiseTexture=(base,spread=18)=>{
      const canvas=document.createElement('canvas');canvas.width=mobileQuality?384:512;canvas.height=mobileQuality?384:512;
      const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,canvas.width,canvas.height);
      for(let i=0;i<(mobileQuality?4200:15000);i++){const v=Math.floor(Math.random()*spread);ctx.fillStyle=`rgba(${v},${v},${v},0.16)`;ctx.fillRect(Math.random()*canvas.width,Math.random()*canvas.height,1.5,1.5);}
      const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;return tex;
    };
    const asphaltMap=makeNoiseTexture('#45494b',48);asphaltMap.repeat.set(5,35);
    const concreteMap=makeNoiseTexture('#aaa89f',28);concreteMap.repeat.set(4,35);
    const terrainMap=makeNoiseTexture('#71885a',34);terrainMap.repeat.set(85,85);
    const facadeMap=makeNoiseTexture('#e4e0d6',22);facadeMap.repeat.set(1.2,2.4);
    // Convert the procedural surface grain into tangent-space normal maps.
    // This adds real light-response detail without downloading large texture assets.
    const makeNormalTexture=(source,strength=2.2)=>{
      const sourceCanvas=source.image;
      const w=mobileQuality?128:sourceCanvas.width,h=mobileQuality?128:sourceCanvas.height;
      const normalCanvas=document.createElement('canvas');normalCanvas.width=w;normalCanvas.height=h;
      const ctx=normalCanvas.getContext('2d');
      if(mobileQuality)ctx.drawImage(sourceCanvas,0,0,w,h);
      else ctx.drawImage(sourceCanvas,0,0,w,h);
      const pixels=ctx.getImageData(0,0,w,h).data;
      const nctx=normalCanvas.getContext('2d'),out=nctx.createImageData(w,h);
      const sample=(x,y)=>pixels[(Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x)))*4];
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const dx=(sample(x+1,y)-sample(x-1,y))/255*strength;
        const dy=(sample(x,y+1)-sample(x,y-1))/255*strength;
        const nx=-dx,ny=-dy,nz=1,len=Math.hypot(nx,ny,nz),i=(y*w+x)*4;
        out.data[i]=(nx/len*.5+.5)*255;
        out.data[i+1]=(ny/len*.5+.5)*255;
        out.data[i+2]=(nz/len*.5+.5)*255;
        out.data[i+3]=255;
      }
      nctx.putImageData(out,0,0);
      const texture=new THREE.CanvasTexture(normalCanvas);
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
      texture.colorSpace=THREE.NoColorSpace;
      return texture;
    };
    // Mobile GPUs can lose the WebGL context when several generated normal maps are uploaded at startup.
    // Keep the detailed normal maps on desktop; mobile uses lightweight colour/roughness textures.
    const asphaltNormal=mobileQuality?null:makeNormalTexture(asphaltMap.image,2.8);
    const concreteNormal=mobileQuality?null:makeNormalTexture(concreteMap.image,1.8);
    const terrainNormal=mobileQuality?null:makeNormalTexture(terrainMap.image,1.25);
    const facadeNormal=mobileQuality?null:makeNormalTexture(facadeMap.image,1.1);
    const textureAnisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),mobileQuality?2:8);
    [asphaltMap,concreteMap,terrainMap,facadeMap,asphaltNormal,concreteNormal,terrainNormal,facadeNormal].filter(Boolean).forEach(tex=>{tex.anisotropy=textureAnisotropy;tex.needsUpdate=true;});
    const groundMat = new THREE.MeshStandardMaterial({color:0xffffff,map:terrainMap,normalMap:terrainNormal,normalScale:new THREE.Vector2(mobileQuality ? 0.12 : 0.22,mobileQuality?.12:.22),roughness:1});
    const roadMat = new THREE.MeshStandardMaterial({color:0x777777,map:asphaltMap,normalMap:asphaltNormal,normalScale:new THREE.Vector2(mobileQuality ? 0.20 : 0.34,mobileQuality?.2:.34),roughness:0.98});
    const sidewalkMat = new THREE.MeshStandardMaterial({color:0xffffff,map:concreteMap,normalMap:concreteNormal,normalScale:new THREE.Vector2(mobileQuality ? 0.14 : 0.24,mobileQuality?.14:.24),roughness:0.96});
    const sandMat = mat(0xd9c18f);
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x329cae, roughness: 0.22, metalness: 0.18, transparent:true, opacity:0.94 });
    const box = (w,h,d,material,x,y,z,cast=true) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
      mesh.position.set(x,y,z); mesh.castShadow = cast; mesh.receiveShadow = true; scene.add(mesh); return mesh;
    };
    // Smooth, high-detail tropical trees with rounded canopy forms.
    const tree = (x,z,s=1) => {
      const bark=mat(0x68432d,.96),leafMats=[mat(0x315f35,.94),mat(0x477c3c,.92),mat(0x5c9148,.92)];
      if(mobileQuality){
        const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18*s,.34*s,3.15*s,10,2),bark);
        trunk.position.set(x,1.55*s,z);trunk.castShadow=true;scene.add(trunk);
        for(let b=0;b<3;b++){
          const branch=new THREE.Mesh(new THREE.CylinderGeometry(.055*s,.11*s,1.15*s,7),bark);
          branch.position.set(x+(b-1)*.38*s,2.55*s,z+(b%2?.22:-.22)*s);
          branch.rotation.z=(b-1)*.38;branch.castShadow=true;scene.add(branch);
        }
        const crowns=[[0,3.25,0,1.18],[-.58,3.05,.12,.78],[.58,3.08,-.12,.8],[0,3.82,.08,.86]];
        crowns.forEach((p,i)=>{
          const crown=new THREE.Mesh(new THREE.SphereGeometry(p[3]*s,12,9),leafMats[i%3]);
          crown.position.set(x+p[0]*s,p[1]*s,z+p[2]*s);crown.scale.y=1.12;
          crown.castShadow=true;crown.receiveShadow=true;scene.add(crown);
        });
        return;
      }
      const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18*s,.38*s,3.15*s,18,3),bark);
      trunk.position.set(x,1.55*s,z);trunk.castShadow=true;scene.add(trunk);
      for(let b=0;b<4;b++){
        const branch=new THREE.Mesh(new THREE.CylinderGeometry(.07*s,.13*s,1.55*s,14,2),bark);
        branch.position.set(x+(b%2?1:-1)*.48*s,2.45*s,z+(b<2?-.35:.35)*s);
        branch.rotation.z=(b%2?-.65:.65);branch.rotation.x=(b<2?.28:-.28);branch.castShadow=true;scene.add(branch);
      }
      const crownPositions=[[0,3.35,0],[-.78,3.05,.18],[.78,3.12,-.12],[0,4.05,.1],[-.38,3.65,-.62],[.42,3.62,.62]];
      crownPositions.forEach((p,i)=>{
        const crown=new THREE.Mesh(new THREE.SphereGeometry((i===0?1.28:.86)*s,20,16),leafMats[i%3]);
        crown.position.set(x+p[0]*s,p[1]*s,z+p[2]*s);crown.scale.y=1.08;crown.castShadow=true;crown.receiveShadow=true;scene.add(crown);
      });
    };

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2800,2800), groundMat);
    ground.rotation.x = -Math.PI/2; ground.position.y = -0.12; ground.receiveShadow = true; scene.add(ground);
    // Procedural tropical roadside ecology: instanced vegetation keeps draw calls low.
    const foliageGroup=new THREE.Group(); scene.add(foliageGroup);
    const shrubGeo=new THREE.SphereGeometry(1,14,10);
    const shrubMats=[mat(0x477747,.98),mat(0x5b8b4c,.98),mat(0x386641,.98)];
    const shrubInstances=shrubMats.map(m=>new THREE.InstancedMesh(shrubGeo,m,mobileQuality?60:260));
    shrubInstances.forEach(mesh=>{mesh.castShadow=true;mesh.receiveShadow=true;foliageGroup.add(mesh);});
    const grassGeo=new THREE.ConeGeometry(.16,.65,9,2);
    const grassMat=mat(0x6d8d4b,1);
    const grassInstances=new THREE.InstancedMesh(grassGeo,grassMat,mobileQuality?120:1250);
    grassInstances.receiveShadow=true;foliageGroup.add(grassInstances);
    const dummy=new THREE.Object3D();
    let shrubCounts=[0,0,0], grassCount=0, seed=9137;
    const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<(mobileQuality?60:260);i++){
      const x=(rand()-.5)*1900,z=(rand()-.5)*1900;
      // Keep road corridors and the central Kheha market/play area clear.
      if(Math.abs(x%150)<17||Math.abs(z%150)<17)continue;
      if(Math.abs(x)<75&&Math.abs(z)<115)continue;
      const type=i%3,mesh=shrubInstances[type],idx=shrubCounts[type]++;
      dummy.position.set(x,.48,z);const scale=.65+rand()*.9;
      dummy.scale.set(scale,.55+rand()*.65,scale);dummy.rotation.y=rand()*Math.PI*2;dummy.updateMatrix();
      mesh.setMatrixAt(idx,dummy.matrix);
    }
    shrubInstances.forEach((mesh,i)=>{mesh.count=shrubCounts[i];mesh.instanceMatrix.needsUpdate=true;});
    for(let i=0;i<(mobileQuality?120:1250);i++){
      const x=(rand()-.5)*1950,z=(rand()-.5)*1950;
      if(Math.abs(x%150)<13||Math.abs(z%150)<13)continue;
      if(Math.abs(x)<65&&Math.abs(z)<105)continue;
      dummy.position.set(x,.12,z);dummy.scale.set(.65+rand()*.8,.65+rand()*.9,.65+rand()*.8);
      dummy.rotation.y=rand()*Math.PI*2;dummy.updateMatrix();grassInstances.setMatrixAt(grassCount++,dummy.matrix);
    }
    grassInstances.count=grassCount;grassInstances.instanceMatrix.needsUpdate=true;
    // Palm trees add a recognisable tropical silhouette at major roads and districts.
    const palmTrunkGeo=new THREE.CylinderGeometry(.16,.34,5.8,7);
    const palmTrunkMat=mat(0x795438,.98),palmLeafGeo=new THREE.ConeGeometry(2.15,.42,7);
    const palmLeafMat=mat(0x347447,.95);
    const palmTrunks=new THREE.InstancedMesh(palmTrunkGeo,palmTrunkMat,mobileQuality?0:90);
    const palmLeaves=new THREE.InstancedMesh(palmLeafGeo,palmLeafMat,mobileQuality?0:450);
    for(let i=0;i<(mobileQuality?0:90);i++){
      const x=(rand()-.5)*1750,z=(rand()-.5)*1750;
      if(Math.abs(x%150)<20||Math.abs(z%150)<20)continue;
      if(Math.abs(x)<100&&Math.abs(z)<130)continue;
      dummy.position.set(x,2.9,z);dummy.scale.setScalar(.8+rand()*.45);dummy.rotation.z=(rand()-.5)*.16;dummy.updateMatrix();palmTrunks.setMatrixAt(i,dummy.matrix);
      for(let f=0;f<5;f++){
        dummy.position.set(x+Math.cos(f*Math.PI*2/5)*.95,5.6+rand()*.35,z+Math.sin(f*Math.PI*2/5)*.95);
        dummy.scale.set(1,1,1);dummy.rotation.set(.45, f*Math.PI*2/5, (rand()-.5)*.28);dummy.updateMatrix();
        palmLeaves.setMatrixAt(i*5+f,dummy.matrix);
      }
    }
    palmTrunks.count=mobileQuality?0:90;palmLeaves.count=mobileQuality?0:450;palmTrunks.instanceMatrix.needsUpdate=true;palmLeaves.instanceMatrix.needsUpdate=true;
    palmTrunks.castShadow=true;palmLeaves.castShadow=true;scene.add(palmTrunks,palmLeaves);

    const skyMaterial = new THREE.MeshBasicMaterial({color:0x9bbfd0, side:THREE.BackSide});
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1450, 32, 16), skyMaterial);
    scene.add(sky);
    // Local rain field recycles particles around the player to keep mobile GPU cost low.
    const rainCount=mobileQuality?260:900, rainPositions=new Float32Array(rainCount*3);
    for(let i=0;i<rainCount;i++){rainPositions[i*3]=(Math.random()-.5)*34;rainPositions[i*3+1]=Math.random()*24;rainPositions[i*3+2]=(Math.random()-.5)*34;}
    const rainGeometry=new THREE.BufferGeometry();rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
    const rainMaterial=new THREE.PointsMaterial({color:0xc9e6f5,size:mobileQuality?.075:.11,transparent:true,opacity:.68,depthWrite:false,sizeAttenuation:true});
    const rain=new THREE.Points(rainGeometry,rainMaterial);rain.visible=false;scene.add(rain);
    let weatherEnabled=false;
    const onWeatherChange=e=>{weatherEnabled=!!e.detail?.rain;rain.visible=weatherEnabled;};
    window.addEventListener('game-weather-change',onWeatherChange);
    const cloudMat = new THREE.MeshStandardMaterial({color:0xf4f3e9, roughness:1});
    for(let i=0;i<(mobileQuality?3:12);i++){
      const cloud=new THREE.Group();
      for(let j=0;j<4;j++){
        const puff=new THREE.Mesh(new THREE.SphereGeometry(2.2+(j%2)*.7,10,8),cloudMat);
        puff.position.set(j*2.5,Math.sin(j*1.7)*.45,Math.cos(j)*.8); cloud.add(puff);
      }
      cloud.position.set(-75+(i*29)%160,34+(i%3)*5,-95+(i*37)%180); scene.add(cloud);
    }

    const buildingBlockers = [];
    const building = (x,z,w,d,h,color,roof=0x984b36) => {
      buildingBlockers.push([x,z,w+1.5,d+1.5]);
      if(mobileQuality){
        const wall=new THREE.MeshStandardMaterial({color,map:facadeMap,normalMap:facadeNormal,normalScale:new THREE.Vector2(mobileQuality ? 0.10 : 0.18,mobileQuality?.10:.18),roughness:.94}),cap=mat(roof,.88),trim=mat(0xe7dfd0,.72),glass=new THREE.MeshStandardMaterial({color:0x36596a,roughness:.24,metalness:.12});
        const shell=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,.12),wall);
        shell.position.set(x,h/2,z);shell.receiveShadow=true;scene.add(shell);
        box(w+1,.24,d+1,cap,x,h+.12,z,false);
        box(w+1.25,.13,.38,trim,x,h+.23,z-d/2-.18,false);
        // Shaded window frames, sills and balconies give Thai apartment blocks real facade depth.
        const floors=Math.max(1,Math.floor(h/3));
        for(let floor=0;floor<floors;floor++){
          for(let col=-1;col<=1;col++){
            const wx=x+col*w*.29,wy=1.35+floor*2.65;
            box(1.22,1.38,.10,trim,wx,wy,z-d/2-.07,false);
            box(.98,1.12,.035,glass,wx,wy,z-d/2-.14,false);
            box(.045,1.12,.045,trim,wx,wy,z-d/2-.17,false);
            box(1.08,.08,.26,trim,wx,wy-.72,z-d/2-.2,false);
            if(floor>0){
              box(1.36,.10,.48,trim,wx,wy-.77,z-d/2-.34,false);
              for(let rail=-1;rail<=1;rail++)box(.035,.38,.035,trim,wx+rail*.48,wy-.54,z-d/2-.53,false);
            }
          }
        }
        // Shopfront, awning and split air-conditioning units.
        box(Math.min(w-1,5),.55,.12,mat(0x244456),x,Math.min(h-1,3),z-d/2-.12,false);
        box(Math.min(w+.4,6),.14,.38,mat(0xd1a052),x,Math.min(h-1,3.34),z-d/2-.2,false);
        for(const side of [-1,1]){
          const ac=box(.68,.34,.38,trim,x+side*w*.34,2.55,z-d/2-.28,false);
          box(.42,.035,.025,mat(0x68777c),x+side*w*.34,2.55,z-d/2-.49,false);
        }
        if(h<=7){
          box(w+1.6,.16,d+1.6,cap,x,h+.35,z,false);
          box(w+1.1,.12,.3,trim,x,h+.48,z-d/2-.58,false);
        }
        return;
      }
      const wall=new THREE.MeshStandardMaterial({color,map:facadeMap,normalMap:facadeNormal,normalScale:new THREE.Vector2(.2,.2),roughness:.94}), trim=mat(0xe7ddc8,0.78), glass=new THREE.MeshPhysicalMaterial({color:0x29485a,roughness:0.16,metalness:0.28,clearcoat:.72}), wood=mat(0x69452d,0.82);
      box(w,h,d,wall,x,h/2,z);
      box(w+0.9,0.28,d+0.9,trim,x,h+0.08,z);
      box(w+1.3,0.34,d+1.3,mat(roof,0.9),x,h+0.38,z);
      // Front facade: framed windows, sills and wooden shopfront.
      for(let floor=0;floor<Math.max(1,Math.floor(h/2.7));floor++){
        for(let i=-1;i<=1;i++){
          const wx=x+i*w*0.29, wy=1.35+floor*2.35;
          box(1.05,1.55,0.12,trim,wx,wy,z-d/2-0.09,false);
          box(0.82,1.28,0.035,glass,wx,wy,z-d/2-0.17,false);
          // Window mullions and deep sill create readable facade depth.
          box(0.045,1.28,0.045,trim,wx,wy,z-d/2-0.205,false);
          box(0.86,0.045,0.05,trim,wx,wy,z-d/2-0.205,false);
          box(0.9,0.07,0.22,wood,wx,wy-0.82,z-d/2-0.12,false);
          box(0.06,1.34,0.06,trim,wx,wy,z-d/2-0.2,false);
          // Shallow balcony ledges on upper residential floors.
          if(floor>0 && i!==0 && h>=5.5){
            box(1.35,0.12,0.62,trim,wx,wy-0.78,z-d/2-0.42,false);
            box(1.3,0.055,0.055,wood,wx,wy-0.25,z-d/2-0.72,false);
            for(let rail=-2;rail<=2;rail++)box(0.035,0.48,0.035,trim,wx+rail*.29,wy-0.51,z-d/2-0.72,false);
          }
        }
      }
      box(1.35,2.15,0.16,wood,x,h>5?1.08:1.02,z-d/2-0.16,false);
      box(0.08,2.1,0.2,trim,x-0.72,1.08,z-d/2-0.18,false);
      // Thai roof ridge, eaves and a compact rooftop water tank.
      box(w+1.7,0.18,0.28,mat(roof),x,h+0.62,z,false);
      box(w+1.2,0.14,0.22,trim,x,h+0.22,z-d/2-0.55,false);
      if(h>=5){
        const tankMat=mat(0x87969a,.48,.22);
        const tank=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.9,16),tankMat);
        tank.position.set(x+w*.28,h+1.02,z);tank.castShadow=true;scene.add(tank);
        box(.95,.08,.95,mat(0x626d70),x+w*.28,h+.58,z,false);
      }
      // Air conditioners, ventilation grilles and Thai shop signage.
      for(const side of [-1,1]){
        const acX=x+side*w*0.34;
        box(0.72,0.38,0.38,mat(0xd7d9d5),acX,2.65,z-d/2-0.34,false);
        box(.42,.045,.025,mat(0x727b7d),acX,2.65,z-d/2-.55,false);
      }
      box(Math.min(w-1,5),0.62,0.18,mat(0x263b48),x,h>5?3.05:2.55,z-d/2-0.22,false);
      box(Math.min(w+.5,6),.12,.42,mat(0xd6a34c),x,h>5?3.43:2.93,z-d/2-.3,false);
    };
    building(-17,-8,10,12,6,0xe8d9bb);
    building(-19,13,12,10,5,0xd8c5a0);
    building(20,-22,13,12,7,0xf0e5ce);
    building(21,0,11,10,5,0xd9c9aa);
    building(35,15,10,9,4,0xe7bd79);
    building(35,34,12,10,5,0xe8d9bb);

    // Thai-style market stalls with striped fabric canopies and counters.
    for(let i=0;i<5;i++) {
      const x=28+(i%3)*5, z=2+Math.floor(i/3)*6;
      box(3.8,1.8,3,mat(i%2?0xe7bd69:0x6b9d86),x,0.9,z);
      box(4.2,0.18,3.5,mat(i%2?0xb54d3d:0x315d77),x,1.95,z);
      for(let k=0;k<5;k++) box(.72,.2,3.52,mat(k%2?0xf2dfb9:0x9c3f37),x-1.7+k*.85,2.08,z,false);
      box(3.9,.12,.18,mat(0x5b3926),x,.85,z-1.58,false);
      for(let k=0;k<4;k++) box(.45,.4,.45,mat([0xd9a64a,0x8cbb65,0xc95e45,0xe8d8b0][k]),x-1.3+k*.85,1.08,z-1.58,false);
    }
    // Thai roadside infrastructure: utility poles, overhead cables, traffic signals and street furniture.
    const utilityMat=mat(0x555b5c,.9), cableMat=new THREE.MeshStandardMaterial({color:0x24292d,roughness:.8});
    for(let side of [-1,1]){
      for(let z=-96;z<=96;z+=32){
        const pole=new THREE.Group();
        const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.13,.18,7.8,8),utilityMat);shaft.position.y=3.9;shaft.castShadow=true;pole.add(shaft);
        const cross=new THREE.Mesh(new THREE.BoxGeometry(2.1,.12,.16),utilityMat);cross.position.set(0,6.8,0);pole.add(cross);
        for(let k=-1;k<=1;k++){
          const ins=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.45,8),mat(0xddd7c7));ins.position.set(k*.7,7.05,0);pole.add(ins);
        }
        pole.position.set(side*13.8,0,z);scene.add(pole);
      }
      const points=[];
      for(let z=-96;z<=96;z+=32)points.push(new THREE.Vector3(side*13.8,7.1,z));
      const cable=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),80,.025,5,false),cableMat);scene.add(cable);
      const cable2=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p.x+.32,p.y-.55,p.z))),80,.018,5,false),cableMat);scene.add(cable2);
    }
    // Traffic lights at the central Thai town junction.
    for(const [x,z] of [[-9,-13],[9,13]]){
      const post=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,5.4,8),utilityMat);post.position.set(x,2.7,z);scene.add(post);
      const head=new THREE.Mesh(new THREE.BoxGeometry(.48,1.35,.38),mat(0x20282d));head.position.set(x,4.65,z);scene.add(head);
      for(let i=0;i<3;i++){
        const colors=[0xe33e35,0xe9b63e,0x36c66b];
        const bulb=new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),new THREE.MeshStandardMaterial({color:colors[i],emissive:colors[i],emissiveIntensity:i===2?.45:.08}));
        bulb.position.set(x,5.08-i*.42,z+.21);scene.add(bulb);
      }
      const arm=new THREE.Mesh(new THREE.BoxGeometry(2.8,.1,.1),utilityMat);arm.position.set(x+(x<0?1.25:-1.25),5.15,z);scene.add(arm);
    }
    // Roadside planters and small public bins add scale and detail to the walkable streets.
    for(let side of [-1,1])for(let z=-90;z<=90;z+=24){
      const planter=box(1.5,.55,1.5,mat(0x8b8170),side*11.2,.28,z,false);
      const shrub=new THREE.Mesh(new THREE.DodecahedronGeometry(.72,1),mat(z%48?0x477b43:0x568c4c));shrub.position.set(side*11.2,.95,z);shrub.castShadow=true;scene.add(shrub);
      if(z%48===0){
        const bin=box(.55,.9,.55,mat(0x34736c),side*10.8,.48,z+5,false);
        box(.6,.08,.6,mat(0x252d31),side*10.8,.95,z+5,false);
      }
    }
    // Road markings, curb stones, crosswalk and street lamps.
    for(let side of [-1,1]){
      for(let z=-105;z<95;z+=7) box(.22,.16,5.8,mat(0x8b8980),side*7.75,.12,z,false);
      for(let z=-80;z<85;z+=34){
        const pole=new THREE.Group();
        const stem=new THREE.Mesh(new THREE.CylinderGeometry(.07,.11,4.5,8),mat(0x303943));stem.position.y=2.25;pole.add(stem);
        const arm=new THREE.Mesh(new THREE.BoxGeometry(.75,.09,.09),mat(0x303943));arm.position.set(side*.25,4.4,0);pole.add(arm);
        const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.34),new THREE.MeshStandardMaterial({color:0xffe8b1,emissive:0xffc56b,emissiveIntensity:.25}));lamp.position.set(side*.55,4.32,0);pole.add(lamp);
        pole.position.set(side*12,0,z);scene.add(pole);
      }
    }
    for(let z=-18;z<10;z+=2.4) box(14,.025,.85,mat(0xe7e5dc),0,.09,z,false);

    // EXPANDED THAILAND WORLD: a continuous 1.5 km x 1.5 km playable terrain.
    // The central residential district is inspired by Kheha Bang Phli, Samut Prakan.
    const districtRoads = [];
    for(let p=-600;p<=600;p+=150){
      box(18,.14,1320,roadMat,p,.015,0,false);
      box(1320,.14,18,roadMat,0,.016,p,false);
      for(let q=-620;q<620;q+=(mobileQuality?72:18)){
        box(.12,.025,5.5,mat(0xe8e3d5),p,.095,q,false);
        box(5.5,.025,.12,mat(0xe8e3d5),q,.096,p,false);
      }
      districtRoads.push(p);
    }
    // A broad ring road links the residential estate, market, town centre and industrial edge.
    const ringSegments=48;
    for(let i=0;i<ringSegments;i++){
      const a=i/ringSegments*Math.PI*2, b=(i+1)/ringSegments*Math.PI*2;
      const x=(Math.cos(a)+Math.cos(b))*420/2, z=(Math.sin(a)+Math.sin(b))*420/2;
      const length=Math.hypot(Math.cos(a)-Math.cos(b),Math.sin(a)-Math.sin(b))*420;
      const seg=box(18,.14,length,roadMat,x,.025,z,false);
      seg.rotation.y=-Math.atan2(Math.sin(b)-Math.sin(a),Math.cos(b)-Math.cos(a));
    }
    // Lane markings, raised sidewalks and zebra crossings across the expanded road grid.
    const lanePaint=mat(0xf4f0dc,.72), curbPaint=mat(0xc8c4b8,.9), sidewalkEdge=mat(0x777b78,.94);
    for(let p=-600;p<=600;p+=150){
      // Main road center dashes and shoulder edge lines.
      for(let q=-630;q<630;q+=(mobileQuality?96:24)){
        box(.22,.035,8,lanePaint,p,.105,q,false);
        box(8,.035,.22,lanePaint,q,.106,p,false);
      }
      for(const side of [-1,1]){
        box(.55,.22,1320,curbPaint,p+side*9.35,.11,0,false);
        box(1320,.22,.55,curbPaint,0,.11,p+side*9.35,false);
        box(1.6,.16,1320,sidewalkMat,p+side*11,.08,0,false);
        box(1320,.16,1.6,sidewalkMat,0,.08,p+side*11,false);
      }
      // Crosswalk bars around every major intersection.
      if(!mobileQuality)for(let q=-600;q<=600;q+=150){
        for(let stripe=0;stripe<6;stripe++){
          const offset=-5+stripe*2;
          box(8,.04,.72,lanePaint,p+offset,.12,q-11,false);
          box(8,.04,.72,lanePaint,p+offset,.12,q+11,false);
          box(.72,.04,8,lanePaint,q-11,.12,p+offset,false);
          box(.72,.04,8,lanePaint,q+11,.12,p+offset,false);
        }
      }
    }
    // More visible road shoulders at the central Kheha town streets.
    for(let side of [-1,1]){
      box(.18,.06,220,mat(0xf0e7d4),side*7.15,.13,-10,false);
      for(let z=-104;z<100;z+=16){
        box(.18,.16,3.2,curbPaint,side*9.35,.16,z,false);
      }
    }
    // District signs and simple landmark pylons.
    const sign=(label,x,z,color=0x164d65)=>{
      const board=box(15,3.4,.5,mat(color),x,5,z,false);
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.font='bold 44px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,64);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
      const face=new THREE.Mesh(new THREE.PlaneGeometry(14.4,2.9),new THREE.MeshBasicMaterial({map:texture,transparent:true}));
      face.position.set(x,5,z+.28);scene.add(face);
      return board;
    };
    sign('SIAM BAY CITY',0,118,0x145b70);
    sign('BANG PHLI MARKET',300,0,0x8a4b2c);
    sign('SAMUT PRAKAN CITY',-300,-150,0x31583f);
    sign('INDUSTRIAL ZONE',450,300,0x454b58);

    // Kheha Bang Phli residential estate: rows of apartment blocks, walkways and pocket parks.
    for(let row=0;row<4;row++){
      for(let col=0;col<5;col++){
        const x=-95+col*48, z=145+row*43;
        const height=14+(col%3)*2;
        building(x,z,27,20,height,[0xd5d0c2,0xd9c7ad,0xbfcbd0,0xe0d7c5][(row+col)%4],0x77766e);
        for(let floor=0;floor<Math.floor(height/2.8);floor++){
          for(let w=0;w<4;w++) box(.8,.9,.07,mat(0x3e6273),x-10+w*6.5,1.8+floor*2.6,z-10.12,false);
        }
      }
    }
    // Community park, football court, playground and covered pavilion.
    box(95,.18,62,mat(0x4d8a4c),70,.02,175,false);
    box(48,.12,28,mat(0x3b7651),70,.14,175,false);
    for(let side of [-1,1]) for(let z=145;z<=205;z+=18) tree(70+side*42,z,.85);
    box(18,.18,10,mat(0xc6b58f),70,.2,215,false);
    box(12,3,8,mat(0x9a7049),70,1.7,215);
    // Local Kheha-style shophouses and food stalls.
    for(let i=0;i<12;i++){
      const x=155+(i%6)*22,z=140+Math.floor(i/6)*28;
      building(x,z,16,15,5, i%2?0xe6d3b5:0xd9c4a5,0x984b3c);
      box(5,.65,.22,mat([0x24617b,0x8b3e35,0x49784b][i%3]),x,3.1,z-7.7,false);
    }
    // A larger Thai fresh market with a covered roof and loading court.
    box(100,.3,65,mat(0xb5a58b),310,.05,25,false);
    box(88,1.1,55,mat(0x8a4a38),310,6,25);
    for(let x=275;x<=345;x+=14) box(.8,5.8,.8,mat(0x6c6256),x,2.9,0);
    for(let i=0;i<10;i++){
      const x=275+(i%5)*17,z=8+Math.floor(i/5)*22;
      box(12,1.6,9,mat(i%2?0x63836a:0xd4a45f),x,.9,z);
      box(13,.2,10,mat(i%2?0x315d77:0x9b4336),x,1.85,z);
    }
    // Industrial / logistics edge: warehouses, loading bays and container stacks.
    for(let i=0;i<8;i++){
      const x=430+(i%4)*34,z=265+Math.floor(i/4)*58;
      box(28,12,42,mat(i%2?0xb9b8ad:0x9da9a8),x,6,z);
      box(29,.45,43,mat(0x56646b),x,12.2,z);
      for(let c=0;c<3;c++) box(8,2.8,3,mat([0x9a4b3b,0x355f7b,0x66815b][c]),x-8+c*8,1.4,z-22,false);
    }
    // Canal-side settlement and a long bridge on the eastern side.
    box(28,.5,360,waterMat,570,-.28,0,false);
    box(38,.45,18,mat(0x777b78),548,.25,60,false);
    for(let i=0;i<10;i++){
      const z=-155+i*32;
      building(520,z,22,18,5+(i%3)*2, i%2?0xd4c4a7:0xc4d0c7,0x8b5140);
      tree(490,z,.95);
    }
    // Small suburban housing blocks and roadside trees across the expanded map.
    for(let i=0;i<(mobileQuality?24:95);i++){
      const gx=((i*137)%1100)-550, gz=((i*197)%1100)-550;
      if(Math.abs(gx)<145 && gz>105 && gz<350) continue;
      if(Math.abs(gx%150)<20 || Math.abs(gz%150)<20) continue;
      if(Math.abs(gx)<65 && Math.abs(gz)<100) continue;
      const w=13+(i%4)*2,d=12+(i%3)*3,h=4+(i%4)*1.5;
      building(gx,gz,w,d,h,[0xd8c8ad,0xc6d1c8,0xe0d8c8,0xbfc7cb][i%4],0x875343);
      if(i%3===0) tree(gx+12,gz+9,.8);
    }
    // Outer metropolitan expansion: second ring boulevard, arterial roads and distant skyline.
    const outerRoad=roadMat, outerMark=mat(0xe8e3d5);
    for(const p of [-900,-750,750,900]){
      box(24,.16,2000,outerRoad,p,.02,0,false);
      box(2000,.16,24,outerRoad,0,.02,p,false);
      for(let q=-980;q<980;q+=30){
        box(.14,.03,7,outerMark,p,.11,q,false);
        box(7,.03,.14,outerMark,q,.11,p,false);
      }
      for(const side of [-1,1]){
        box(1.2,.2,2000,curbPaint,p+side*13,.12,0,false);
        box(2000,.2,1.2,curbPaint,0,.12,p+side*13,false);
      }
    }
    // Distant city blocks create a larger metropolitan skyline beyond Kheha's core.
    for(let i=0;i<(mobileQuality?10:48);i++){
      const x=((i*173)%1740)-870,z=((i*251)%1740)-870;
      if(Math.abs(x)<650&&Math.abs(z)<650)continue;
      const w=22+(i%4)*8,d=20+(i%3)*9,h=18+(i%6)*7;
      const tower=new THREE.Group();
      const shell=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat([0x9eafb5,0xb6b2a6,0x8d9eaa,0xc5bca9][i%4]));
      shell.position.y=h/2;tower.add(shell);
      const roof=new THREE.Mesh(new THREE.BoxGeometry(w+1,.5,d+1),mat(0x53636b));roof.position.y=h+.25;tower.add(roof);
      for(let floor=1;floor<h/2.8;floor++){
        const band=new THREE.Mesh(new THREE.BoxGeometry(w+.025,.12,d+.025),mat(0x536b78));band.position.y=floor*2.8;tower.add(band);
      }
      tower.position.set(x,0,z);scene.add(tower);
    }
    
    // OUTER THAI CITY EXPANSION: extend the playable grid to roughly 2.4 km x 2.4 km.
    for(const p of [-1200,-1050,1050,1200]){
      box(22,.16,2600,roadMat,p,.02,0,false);
      box(2600,.16,22,roadMat,0,.02,p,false);
      for(let q=-1260;q<=1260;q+=mobileQuality?96:32){
        box(.16,.03,7,outerMark,p,.11,q,false);
        box(7,.03,.16,outerMark,q,.11,p,false);
      }
      for(const side of [-1,1]){
        box(.9,.2,2600,curbPaint,p+side*11.5,.12,0,false);
        box(2600,.2,.9,curbPaint,0,.12,p+side*11.5,false);
      }
    }
    sign('KEHA BANG PHLI • RESIDENTIAL',-780,980,0x17556a);
    sign('BANG PHLI SCHOOL',-1050,520,0x356343);
    sign('THAI COMMUNITY TEMPLE',820,-980,0x8b5c28);
    sign('LOCAL BUS TERMINAL',1020,620,0x235a75);
    sign('SAMUT PRAKAN LOGISTICS',-980,-1040,0x48515b);

    // School campus, sports field and classroom buildings.
    building(-1050,470,48,28,9,0xe5d8bd,0x9a5140);
    building(-990,470,38,26,7,0xd9d2bd,0x7e5141);
    box(72,.16,48,mat(0x4b8751),-1020,.02,535,false);
    box(42,.08,22,mat(0x4276a0),-1020,.14,535,false);
    for(let x=-1040;x<=-1000;x+=20) tree(x,570,.85);

    // Thai temple compound with courtyard and golden roof spires.
    box(92,.18,76,mat(0xc7b99c),820,.02,-1000,false);
    building(820,-1000,34,24,10,0xe8d7b4,0x9b4b32);
    for(const side of [-1,1]){
      const spire=new THREE.Mesh(new THREE.ConeGeometry(2.1,8,6),mat(0xc69b45,.5,.35));
      spire.position.set(820+side*18,14,-1000);scene.add(spire);
    }
    for(let x=780;x<=860;x+=20) tree(x,-1040,.9);

    // Covered Thai local bus terminal with marked bus bays.
    box(100,.2,62,mat(0x8c918d),1020,.02,620,false);
    box(82,.6,14,mat(0x6a7376),1020,4,590);
    for(let x=985;x<=1055;x+=14){
      const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.22,.25,4,8),mat(0xd1c5a8));
      pillar.position.set(x,2,590);scene.add(pillar);
    }
    for(let i=0;i<4;i++){
      box(12,.12,5,mat(0xd7d5c9),990+i*20,.14,640,false);
    }

    // Outer housing estates, Thai row houses and neighbourhood shops.
    for(let i=0;i<(mobileQuality?18:42);i++){
      const district=i%3,row=Math.floor(i/3);
      const x=district===0?-900+(row%3)*34:district===1?900-(row%3)*34:(row%2?1120:-1120);
      const z=district===0?760+Math.floor(row/3)*34:district===1?-760-Math.floor(row/3)*34:-700+Math.floor(row/3)*42;
      building(x,z,16+(i%3)*3,14+(i%2)*3,5+(i%4)*1.2,[0xe0d2bd,0xcbd6d2,0xd9c5aa,0xbfcbd0][i%4],i%2?0x8a5140:0x77756e);
      if(i%4===0) tree(x+13,z+10,.85);
    }

    // Canal-side road, bridge and low-rise riverside community.
    box(34,.45,420,waterMat,1180,-.28,0,false);
    box(48,.5,22,mat(0x747c7c),1145,.25,120,false);
    for(let i=0;i<7;i++){
      const z=-180+i*55;
      building(1115,z,24,18,5+(i%3)*1.5,i%2?0xd7cbb5:0xc4d0c9,0x8c5140);
    }

// NEW MAP DISTRICTS: hospital, police & fire station, community mall, fuel stop and sports park.
    // These landmarks make the expanded Thai city feel like connected neighbourhoods, not empty road grid.
    const districtTrim=mat(0xe4dfd2,.82), districtGlass=new THREE.MeshStandardMaterial({color:0x315c70,roughness:.25,metalness:.12});
    // Bang Phli community hospital with emergency entrance, parking and a visible red-cross landmark.
    building(660,700,58,34,16,0xe5e7df,0x7b8586);
    building(710,700,30,28,9,0xd7e1df,0x7b8586);
    box(24,.5,12,mat(0x315d70),660,4,676,false);
    box(2.2,5,.35,mat(0xf4f4ed),660,8.2,675,false);
    box(5.2,1.4,.4,mat(0xc83d3d),660,8.2,675,false);
    box(1.2,5.4,.45,mat(0xc83d3d),660,8.2,675,false);
    box(42,.16,32,mat(0x777f80),660,.02,744,false);
    for(let i=0;i<4;i++){const x=642+i*12;box(2.2,.08,4,mat(0xe8e5d8),x,.13,738,false);box(.7,.18,.25,mat(0xc83d3d),x,.95,742,false);}
    sign('BANG PHLI COMMUNITY HOSPITAL',660,770,0x23647a);
    // Police and fire response centre with garage doors and a drill yard.
    building(-760,-700,48,28,9,0xd8d9d2,0x536477);
    building(-700,-700,34,24,7,0xd9d4c5,0x9b493b);
    box(76,.16,42,mat(0x777d7c),-730,.02,-755,false);
    for(let i=0;i<3;i++){box(8,3.6,.35,mat(0x354b60),-775+i*20,2,-714,false);box(7.4,.18,.5,mat(0xd4d6d2),-775+i*20,4,-714,false);}
    sign('POLICE • FIRE & RESCUE',-730,-665,0x284c6c);
    // Community mall, food court and landscaped pedestrian plaza.
    building(680,-700,72,40,13,0xd9d5cb,0x5e6870);
    box(90,.18,70,mat(0x8e9691),680,.02,-760,false);
    for(let i=0;i<6;i++){const x=640+i*16;box(11,.18,8,mat([0x9b4a3c,0x376b83,0x557b4d][i%3]),x,.2,-735,false);if(i%2===0)tree(x,-785,.72);}
    sign('BANG PHLI COMMUNITY MALL',680,-665,0x8b5433);
    // Neighbourhood fuel station with canopy, pumps and convenience store.
    building(-300,850,30,22,6,0xd8d4c8,0x3c7184);
    box(66,.5,30,mat(0xd6d6cf),-300,5.1,850);
    for(let x=-322;x<=-278;x+=22){box(.65,4.8,.65,districtTrim,x,2.5,838);box(2.4,1.4,1.4,mat(0xd04a3e),x,1.1,850);box(.22,2.2,.22,mat(0x333b3d),x+1,1.6,850);}
    sign('FUEL • MINI MART',-300,880,0x346c56);
    // Public sports park and football ground with running track and spectator stand.
    box(120,.16,82,mat(0x4d8b51),0,.02,-850,false);box(88,.1,54,mat(0x347c4b),0,.13,-850,false);
    for(let side of [-1,1]){box(5,1.6,62,mat(0x9b9d99),side*52,1,-850);for(let row=0;row<3;row++)box(5,.28,58,mat(0xc3c3bb),side*52,1.9+row*.38,-850);}
    for(let x=-35;x<=35;x+=35)box(.22,.03,54,mat(0xf0f0e7),x,.2,-850,false);
    for(let z of [-877,-823])box(88,.03,.22,mat(0xf0f0e7),0,.2,z,false);
    sign('SAMUT PRAKAN SPORTS PARK',0,-800,0x397044);
    // Pedestrian crossings and street lamps around the new civic districts.
    for(const [cx,cz] of [[660,700],[-730,-700],[680,-700],[-300,850],[0,-850]])for(let side of [-1,1]){
      const pole=new THREE.Group();const stem=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,6,8),mat(0x39434a));stem.position.y=3;pole.add(stem);
      const arm=new THREE.Mesh(new THREE.BoxGeometry(1.3,.09,.1),mat(0x39434a));arm.position.set(.48,5.7,0);pole.add(arm);
      const lamp=new THREE.Mesh(new THREE.BoxGeometry(.5,.18,.36),new THREE.MeshStandardMaterial({color:0xffe7b3,emissive:0xffcf7b,emissiveIntensity:.38}));lamp.position.set(.95,5.55,0);pole.add(lamp);pole.position.set(cx+side*44,0,cz+42);scene.add(pole);
    }

    // SIAM BAY CITY — completely new metropolitan map, replacing the former Kheha town layout.
    // A dense downtown core, elevated-style ring boulevards, airport, harbour, stadium and suburbs.
    const lanePaint=mat(0xf2eee2,.72), curbPaint=mat(0xb8b9b4,.9), districtTrim=mat(0xe3e0d7,.82);
    const roadLine=(x,z,w,d)=>box(w,.035,d,lanePaint,x,.13,z,false);
    // Four-lane central boulevards and a rectangular orbital expressway.
    box(34,.18,2600,roadMat,0,.02,0,false);
    box(2600,.18,34,roadMat,0,.02,0,false);
    for(const p of [-900,-600,-300,300,600,900]){
      box(18,.16,2500,roadMat,p,.015,0,false);
      box(2500,.16,18,roadMat,0,.015,p,false);
    }
    for(const side of [-1,1]){
      box(.65,.2,2500,curbPaint,side*18,.12,0,false);
      box(2500,.2,.65,curbPaint,0,.12,side*18,false);
    }
    for(let q=-1200;q<=1200;q+=(mobileQuality?72:22)){
      roadLine(-5,q,.22,8);roadLine(5,q,.22,8);
      roadLine(q,-5,8,.22);roadLine(q,5,8,.22);
    }
    // Broad orbital road is built as four clear straight segments for stable mobile rendering.
    box(30,.18,1560,roadMat,-780,.025,0,false);
    box(30,.18,1560,roadMat,780,.025,0,false);
    box(1560,.18,30,roadMat,0,.025,-780,false);
    box(1560,.18,30,roadMat,0,.025,780,false);
    for(const p of [-780,780]){
      for(let q=-740;q<=740;q+=mobileQuality?96:28){
        roadLine(p-7,q,.18,7);roadLine(p+7,q,.18,7);
        roadLine(q,p-7,7,.18);roadLine(q,p+7,7,.18);
      }
    }
    // Elevated expressway flyovers at the east and south approaches.
    for(const [x,z,length,rot] of [[520,0,440,Math.PI/2],[0,520,440,0]]){
      const deck=box(22,.9,length,mat(0x555b60,.82),x,5.2,z,false);deck.rotation.y=rot;
      for(let k=-2;k<=2;k++)box(.5,5.2,.5,mat(0x858b8c),x+k*8,2.6,z-length*.38,false);
      for(let q=-length/2+18;q<length/2;q+=18){
        const rail=box(.35,.75,1.2,mat(0x9ca5a7),x+11,5.9,z+q,false);rail.rotation.y=rot;
      }
    }
    // New district signage.
    const sign=(label,x,z,color=0x174d68)=>{
      box(18,3.8,.55,mat(color),x,6,z,false);
      const canvas=document.createElement('canvas');canvas.width=640;canvas.height=144;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.font='bold 48px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,320,72);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
      const face=new THREE.Mesh(new THREE.PlaneGeometry(17.2,3.2),new THREE.MeshBasicMaterial({map:texture,transparent:true}));
      face.position.set(x,6,z+.31);scene.add(face);
    };
    sign('SIAM BAY CITY',0,92,0x123d5c);
    sign('DOWNTOWN • FINANCIAL DISTRICT',0,-330,0x244a69);
    sign('INTERNATIONAL AIRPORT',-930,-360,0x365a71);
    sign('EASTERN CONTAINER PORT',930,420,0x48535b);
    sign('OLD TOWN • RIVERSIDE',-660,720,0x8b5737);
    sign('INDUSTRIAL PARK',420,930,0x48535b);
    sign('METRO STADIUM',-620,-900,0x356443);

    // Downtown skyline: glass towers with varied silhouettes and illuminated roof crowns.
    const tower=(x,z,w,d,h,color,accent=0x6aa4b9)=>{
      const shell=box(w,h,d,mat(color,.34,.28),x,h/2,z,false);
      box(w+1,.7,d+1,mat(0x384b58,.42,.3),x,h+.35,z,false);
      for(let floor=1;floor<h/3;floor++){
        box(w+.08,.12,d+.08,mat(accent,.32,.35),x,floor*3,z,false);
      }
      box(w*.56,.7,d*.56,mat(0x344b59,.42,.4),x,h+.95,z,false);
      return shell;
    };
    const towers=[
      [-230,-230,42,38,62,0x9baeb6],[-125,-245,34,32,44,0x8c9fa8],[10,-235,48,42,82,0x9eafb5],[145,-235,38,34,56,0x7d939f],[255,-225,34,34,38,0xb7b8b1],
      [-250,-115,36,32,46,0x8b9eaa],[-135,-110,46,40,70,0x9caeb8],[5,-105,54,46,96,0x819ba8],[155,-110,42,38,66,0xaab8bd],[260,-105,32,30,42,0x9caaa9],
      [-240,35,36,34,48,0xb1b4ad],[-125,45,42,38,62,0x8299a5],[25,40,46,42,76,0xa6b4ba],[165,40,42,38,52,0x899da6],[270,45,34,34,40,0xb6b8b0],
      [-190,190,40,34,46,0x9eaaa9],[-70,195,34,32,58,0x8ba1aa],[70,195,42,36,66,0xaab5b6],[190,190,38,34,48,0x8a9aa1]
    ];
    towers.forEach(t=>tower(...t));
    // Downtown street-level podiums and parking decks.
    for(let i=0;i<8;i++){
      const x=-260+(i%4)*175,z=285+Math.floor(i/4)*48;
      building(x,z,48,30,9+(i%3)*2,[0xd5d8d4,0xbfcbd0,0xd9d2c6][i%3],0x53616b);
      box(54,.3,36,mat(0x3c454a),x,10+(i%3)*2,z,false);
    }
    // Residential suburbs: apartment clusters, townhouses and pocket parks north-west.
    for(let row=0;row<5;row++)for(let col=0;col<6;col++){
      const x=-1050+col*58,z=520+row*54;
      building(x,z,30,24,12+(col%3)*5,[0xc9d2d0,0xd8cbb8,0xb9c7ce,0xdedbd1][(row+col)%4],0x65727a);
      if((row+col)%2===0)tree(x+22,z+18,.9);
    }
    for(let i=0;i<22;i++){
      const x=520+(i%6)*38,z=-850+Math.floor(i/6)*42;
      building(x,z,22,18,5+(i%3)*2,[0xd8c8b2,0xc5d2ce,0xe0d9c9][i%3],0x8a5140);
      if(i%3===0)tree(x+15,z+12,.85);
    }
    // Central riverfront promenade and canal system.
    box(78,.6,820,waterMat,1110,-.34,160,false);
    box(104,.35,18,mat(0x777d7d),1058,.18,220,false);
    box(104,.35,18,mat(0x777d7d),1058,.18,-60,false);
    for(let z=-220;z<=520;z+=72){
      building(1000,z,34,25,7+(z%3)*1.2,z%2?0xd2c8b7:0xbfcfce,0x765144);
      tree(960,z+18,.9);
    }
    // Eastern container harbour with cranes, stacked containers and loading yards.
    box(340,.2,260,mat(0x747b7a),900,.02,600,false);
    for(let i=0;i<18;i++){
      const x=760+(i%6)*54,z=500+Math.floor(i/6)*62;
      const colors=[0x9c4639,0x315c7b,0x657b55,0xb18a43,0x59616a];
      box(38,5.5,18,mat(colors[i%colors.length]),x,2.8,z);
      if(i%2===0)box(38,.12,.12,mat(0xd6d1c2),x,5.6,z-8.8,false);
      box(.12,5.2,18,mat(0x252f36),x-18.5,2.8,z,false);
    }
    for(let i=0;i<3;i++){
      const crane=new THREE.Group();
      const mast=new THREE.Mesh(new THREE.BoxGeometry(1.4,30,1.4),mat(0xc1a65e));mast.position.y=15;crane.add(mast);
      const boom=new THREE.Mesh(new THREE.BoxGeometry(2,2,48),mat(0xc1a65e));boom.position.set(0,29,-18);crane.add(boom);
      const brace=new THREE.Mesh(new THREE.BoxGeometry(.7,26,.7),mat(0x7c6c4a));brace.position.set(0,17,-16);brace.rotation.x=-.65;crane.add(brace);
      crane.position.set(690+i*180,0,720);scene.add(crane);
    }
    // International airport and runway west of the city.
    box(520,.18,76,mat(0x343a3e),-920,.02,-360,false);
    for(let z=-600;z<=-120;z+=36)box(2,.035,15,mat(0xf3f0df),-920,.13,z,false);
    for(const side of [-1,1])box(1.1,.08,500,mat(0xd9d9d2),-920+side*34,.13,-360,false);
    building(-690,-360,120,28,15,0xc8d0d0,0x536d7b);
    building(-690,-420,82,24,10,0xd8d8d0,0x64747a);
    for(let i=0;i<5;i++)box(12,2.4,10,mat(0x9aa6a8),-740+i*24,-.0,-330,false);
    // Stadium and surrounding sports campus south-west.
    box(180,.18,140,mat(0x4a8150),-620,.02,-900,false);
    box(120,.14,82,mat(0x39754b),-620,.14,-900,false);
    box(126,.1,88,mat(0x2c6c44),-620,.22,-900,false);
    for(const side of [-1,1])for(let row=0;row<4;row++)box(8,.42,100,mat(0xb4b7b2),-620+side*72,1+row*.5,-900,false);
    building(-620,-805,95,22,16,0xd4d5ce,0x53616c);
    // Civic landmarks in the new city: hospital, police HQ, mall and central fuel stop.
    building(-520,600,68,38,18,0xe2e7e3,0x77868b);
    building(-455,600,34,30,10,0xd5e0df,0x71848b);
    box(26,.4,14,mat(0x315b70),-520,4,580,false);
    box(2,5,.4,mat(0xf5f4ed),-520,8.2,579,false);
    box(5,1.4,.45,mat(0xc83d3d),-520,8.2,579,false);
    sign('SIAM BAY GENERAL HOSPITAL',-520,650,0x23647a);
    building(520,650,62,34,12,0xd8d9d2,0x536477);
    building(585,650,34,30,8,0xd9d4c5,0x9b493b);
    for(let i=0;i<3;i++)box(9,3.8,.4,mat(0x354b60),490+i*22,2,632,false);
    sign('POLICE & EMERGENCY HQ',550,690,0x284c6c);
    building(420,-260,92,52,17,0xd9d5cb,0x5e6870);
    box(112,.18,82,mat(0x8e9691),420,.02,-330,false);
    for(let i=0;i<8;i++){const x=370+(i%4)*34;box(15,.2,9,mat([0x9b4a3c,0x376b83,0x557b4d][i%3]),x,.2,-310-Math.floor(i/4)*20,false);if(i%2===0)tree(x,-375,.8);}
    sign('GRAND SIAM MALL',420,-205,0x8b5433);
    building(300,850,34,24,7,0xd8d4c8,0x3c7184);
    box(78,.5,34,mat(0xd6d6cf),300,5.1,850);
    for(let x=270;x<=330;x+=20){box(.65,4.8,.65,districtTrim,x,2.5,835);box(2.4,1.4,1.4,mat(0xd04a3e),x,1.1,850);}
    sign('CITY FUEL & 24H MART',300,890,0x346c56);
    // Distinct street furniture, traffic lights and planted medians.
    const utilityMat=mat(0x4e555a,.9);
    for(const x of [-36,36])for(let z=-1000;z<=1000;z+=100){
      const pole=new THREE.Group();
      const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,8,9),utilityMat);shaft.position.y=4;pole.add(shaft);
      const arm=new THREE.Mesh(new THREE.BoxGeometry(2.6,.14,.16),utilityMat);arm.position.set(x<0?1:-1,7.2,0);pole.add(arm);
      const lamp=new THREE.Mesh(new THREE.BoxGeometry(.7,.2,.5),new THREE.MeshStandardMaterial({color:0xffe8b1,emissive:0xffc56b,emissiveIntensity:.24}));lamp.position.set(x<0?2.1:-2.1,7.05,0);pole.add(lamp);
      pole.position.set(x,0,z);scene.add(pole);
    }
    for(const [x,z] of [[-18,-18],[18,18],[-618,-900],[420,-330],[900,600]]){
      const head=box(.65,1.5,.55,mat(0x20282d),x,4.6,z,false);
      for(let i=0;i<3;i++){
        const color=[0xe33e35,0xe9b63e,0x36c66b][i];
        const bulb=new THREE.Mesh(new THREE.SphereGeometry(.15,10,8),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.22}));
        bulb.position.set(x,5.05-i*.42,z+.31);scene.add(bulb);
      }
    }
    for(let i=0;i<(mobileQuality?20:85);i++){
      const x=((i*149)%2100)-1050,z=((i*233)%2100)-1050;
      if(Math.abs(x%150)<22||Math.abs(z%150)<22)continue;
      if(Math.abs(x)<330&&Math.abs(z)<330)continue;
      if(Math.abs(x)>1080||Math.abs(z)>1080)continue;
      if(i%3===0)tree(x,z,.75+(i%4)*.12);
      else building(x,z,14+(i%3)*4,13+(i%2)*4,5+(i%4)*2,[0xd4c8b7,0xc1cdca,0xe0d9cc][i%3],0x795144);
    }
    // World edge scenery fades into green fields rather than a hard visible boundary.
    for(let i=0;i<(mobileQuality?18:180);i++){
      const angle=i*2.399, radius=900+(i%5)*32;
      tree(Math.cos(angle)*radius,Math.sin(angle)*radius,.7+(i%4)*.12);
    }

    [[-31,-28],[-29,28],[12,42],[47,-13],[48,48],[-5,54]].forEach(([x,z])=>tree(x,z,1.15));

    // Lightweight ambient traffic and local residents for a living Thai neighborhood.
    const traffic=[];
    const vehicle=(x,z,color=0xe6e6e0,rotation=0)=>{
      const car=new THREE.Group();
      const paint=new THREE.MeshPhysicalMaterial({color,roughness:.34,metalness:.32,clearcoat:.82,clearcoatRoughness:.2});
      const glass=new THREE.MeshPhysicalMaterial({color:0x294554,roughness:.12,metalness:.28,clearcoat:.9,transparent:false});
      const body=new THREE.Mesh(new RoundedBoxGeometry(2.05,.68,4.15,6,.18),paint);body.position.y=.72;body.castShadow=true;car.add(body);
      const hood=new THREE.Mesh(new RoundedBoxGeometry(1.9,.16,1.05,4,.07),paint);hood.position.set(0,1.08,1.38);car.add(hood);
      const trunk=new THREE.Mesh(new RoundedBoxGeometry(1.88,.18,.82,4,.07),paint);trunk.position.set(0,1.06,-1.62);car.add(trunk);
      const cabin=new THREE.Mesh(new RoundedBoxGeometry(1.66,.82,2.08,6,.22),glass);cabin.position.set(0,1.38,-.18);cabin.castShadow=true;car.add(cabin);
      const roof=new THREE.Mesh(new RoundedBoxGeometry(1.52,.12,1.62,4,.05),paint);roof.position.set(0,1.83,-.2);car.add(roof);
      const bumperMat=mat(0x262b2e,.55,.25),chrome=mat(0xb7c1c5,.32,.7);
      for(const zf of [-2.08,2.08]){
        const bumper=new THREE.Mesh(new THREE.BoxGeometry(2.12,.18,.16),bumperMat);bumper.position.set(0,.48,zf);car.add(bumper);
        for(const xh of [-.68,.68]){
          const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.22,.07),new THREE.MeshStandardMaterial({color:zf>0?0xfff0ce:0xd43b32,emissive:zf>0?0xffd58a:0x7a1010,emissiveIntensity:.22}));lamp.position.set(xh,.82,zf+(zf>0?.04:-.04));car.add(lamp);
        }
      }
      const grille=new THREE.Mesh(new THREE.BoxGeometry(.72,.28,.055),chrome);grille.position.set(0,.68,2.13);car.add(grille);
      for(const sx of [-1,1]){
        const mirror=new THREE.Mesh(new THREE.BoxGeometry(.22,.16,.3),paint);mirror.position.set(sx*.95,1.35,.55);car.add(mirror);
        for(const wz of [-1.35,1.35]){
          const tire=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.24,18),mat(0x17191b));tire.rotation.z=Math.PI/2;tire.position.set(sx*1.02,.38,wz);tire.castShadow=true;car.add(tire);
          const rim=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.255,16),chrome);rim.rotation.z=Math.PI/2;rim.position.set(sx*1.02,.38,wz);car.add(rim);
        }
      }
      const plate=new THREE.Mesh(new THREE.BoxGeometry(.62,.2,.035),mat(0xe9e8dc));plate.position.set(0,.56,2.17);car.add(plate);
      car.position.set(x,0,z);car.rotation.y=rotation;scene.add(car);return car;
    };
    for(let i=0;i<(mobileQuality?5:15);i++){
      const z=-125+i*18;
      const car=vehicle(i%2?-5.1:5.1,z,[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5],i%2?0:Math.PI);
      traffic.push({mesh:car,direction:i%2?1:-1,speed:2.2+(i%3)*.45,axis:'z',min:-125,max:125});
    }
    // Light ambient traffic on outer arterial roads, with independent district routes.
    const outerTrafficCount=mobileQuality?4:10;
    for(let i=0;i<outerTrafficCount;i++){
      const route=i%5,lane=route===0?-750:route===1?750:route===2?-900:route===3?900:0;
      const x=-760+(i%5)*340,z=lane+(i%2?5:-5);
      const car=vehicle(x,z,[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5],Math.PI/2);
      traffic.push({mesh:car,direction:i%2?1:-1,speed:4.5+(i%3)*.7,axis:'x',min:-1180,max:1180});
    }
    const pedestrians=[];
    const makePed=(x,z,shirt)=>{
      const npc=new THREE.Group(),skin=mat(0xc58d6b,.78),top=new THREE.MeshPhysicalMaterial({color:shirt,roughness:.72,clearcoat:.08}),pants=mat(0x343a40,.86);
      const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.25,.48,10,20),top);torso.position.y=1.25;torso.castShadow=true;torso.receiveShadow=true;npc.add(torso);
      const neck=new THREE.Mesh(new THREE.CylinderGeometry(.075,.085,.16,16,2),skin);neck.position.y=1.66;npc.add(neck);
      const head=new THREE.Mesh(new THREE.SphereGeometry(.2,24,18),skin);head.position.y=1.95;head.castShadow=true;npc.add(head);
      const hair=new THREE.Mesh(new THREE.SphereGeometry(.207,24,16,0,Math.PI*2,0,Math.PI*.52),mat(0x29211e,.92));hair.position.set(0,2.02,-.015);npc.add(hair);
      const legs=[],arms=[];
      for(const side of [-1,1]){
        const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.38,8,16),pants);leg.position.set(side*.11,.52,0);leg.castShadow=true;npc.add(leg);legs.push(leg);
        const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.31,8,16),top);arm.position.set(side*.29,1.3,0);arm.rotation.z=side*.12;arm.castShadow=true;npc.add(arm);arms.push(arm);
        const hand=new THREE.Mesh(new THREE.SphereGeometry(.065,14,10),skin);hand.position.set(side*.3,1.02,.015);npc.add(hand);
      }
      npc.position.set(x,0,z);scene.add(npc);
      pedestrians.push({mesh:npc,legs,arms,originX:x,originZ:z,phase:Math.random()*Math.PI*2,radius:3+Math.random()*5});
    };
    for(let i=0;i<(mobileQuality?6:18);i++)makePed(-100+(i%6)*24,110+Math.floor(i/6)*16,[0x376e9b,0x9a513d,0x4d8154,0xd2b77c,0x555b77][i%5]);
    // More local residents around the market, park and residential walkways.
    for(let i=0;i<8;i++)makePed(390+(i%4)*14,-300+Math.floor(i/4)*18,[0x397b9b,0xb65c45,0x638d55,0xd5b978][i%4]);
    for(let i=0;i<6;i++)makePed(-1010+(i%3)*18,520+Math.floor(i/3)*18,[0x4e658b,0x9c5146,0x467d65][i%3]);
    // Residents, shoppers and civic workers animate around the new landmarks.
    const civicCrowd=mobileQuality?10:24,civicSpots=[[-520,600],[550,650],[420,-330],[300,850],[-620,-900]];
    for(let i=0;i<civicCrowd;i++){const spot=civicSpots[i%civicSpots.length],row=Math.floor(i/civicSpots.length);makePed(spot[0]-14+(i%3)*13,spot[1]-12+row*8,[0x376e9b,0x9a513d,0x4d8154,0xd2b77c,0x555b77][i%5]);}
    for(let i=0;i<6;i++)makePed(420+(i%3)*18,-385+Math.floor(i/3)*18,[0x3d718d,0xc17c4e,0x627b56][i%3]);

    // Player avatar: smooth, high-resolution human-style 3D character.
    const player = new THREE.Group(); scene.add(player);
    const bodyMat=new THREE.MeshPhysicalMaterial({color:0x315f78,roughness:.7,clearcoat:.16,clearcoatRoughness:.55});
    const onOutfitChange=e=>bodyMat.color.setHex(e.detail.color);
    window.addEventListener('game-change-outfit',onOutfitChange);
    const skinMat=new THREE.MeshPhysicalMaterial({color:0xc98f6d,roughness:.78,subsurface:0});
    const darkMat=mat(0x202a32,.84),hairMat=mat(0x211b19,.9),shoeMat=mat(0x171b20,.55,.12);
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.36,.62,12,24),bodyMat);torso.position.y=1.38;torso.castShadow=true;torso.receiveShadow=true;player.add(torso);
    const collar=new THREE.Mesh(new THREE.TorusGeometry(.17,.04,12,32),mat(0xd8d2c2,.72));collar.rotation.x=Math.PI/2;collar.position.set(0,1.78,.03);player.add(collar);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.29,32,24),skinMat);head.scale.set(1,.98,.92);head.position.y=2.2;head.castShadow=true;player.add(head);
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.3,32,20,0,Math.PI*2,0,Math.PI*.55),hairMat);hair.scale.set(1.05,.9,1.02);hair.position.set(0,2.34,0);player.add(hair);
    for(const x of [-.105,.105]){
      const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,16,12),mat(0x17191c,.42));eye.position.set(x,2.22,.265);player.add(eye);
      const brow=new THREE.Mesh(new THREE.CapsuleGeometry(.018,.065,4,10),hairMat);brow.position.set(x,2.275,.255);brow.rotation.z=x<0?-.08:.08;player.add(brow);
      const ear=new THREE.Mesh(new THREE.SphereGeometry(.065,16,12),skinMat);ear.position.set(x<0?-.285:.285,2.18,0);ear.scale.set(.55,1,.72);player.add(ear);
    }
    const nose=new THREE.Mesh(new THREE.SphereGeometry(.045,16,12),skinMat);nose.position.set(0,2.14,.29);player.add(nose);
    const mouth=new THREE.Mesh(new THREE.CapsuleGeometry(.012,.055,4,8),mat(0x75483e));mouth.position.set(0,2.075,.274);mouth.rotation.z=Math.PI/2;player.add(mouth);
    const legs=[],arms=[];
    for(const x of [-.2,.2]) {
      const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.48,10,18),darkMat);leg.position.set(x,.55,0);leg.castShadow=true;player.add(leg);legs.push(leg);
      const shoe=new THREE.Mesh(new RoundedBoxGeometry(.25,.14,.4,4,.055),shoeMat);shoe.position.set(x,.12,.07);shoe.castShadow=true;player.add(shoe);
    }
    for(const x of [-.47,.47]) {
      const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.095,.48,10,18),skinMat);arm.position.set(x,1.35,0);arm.rotation.z=x<0?-.12:.12;arm.castShadow=true;player.add(arm);arms.push(arm);
      const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.2,10,16),bodyMat);sleeve.position.set(x*.91,1.58,0);player.add(sleeve);
      const hand=new THREE.Mesh(new THREE.SphereGeometry(.09,18,14),skinMat);hand.position.set(x,1.04,.02);player.add(hand);
    }
    const backpack=new THREE.Mesh(new RoundedBoxGeometry(.42,.55,.2,5,.07),mat(0x594633,.86));backpack.position.set(0,1.42,-.29);backpack.castShadow=true;player.add(backpack);
    for(const x of [-.22,.22]){const strap=new THREE.Mesh(new RoundedBoxGeometry(.055,.58,.055,3,.02),mat(0x30291f,.9));strap.position.set(x,1.43,-.19);strap.rotation.z=x*.18;player.add(strap);}
    player.position.set(0,0,8);

    // Player-owned motorcycle prototype with a mount/dismount interaction.
    const motorcycle=new THREE.Group();
    const bikeFrame=mat(0xc52f2f,.48,.25), bikeBlack=mat(0x20252a,.72), bikeMetal=mat(0x8b969b,.35,.7);
    const bikeBody=new THREE.Mesh(new RoundedBoxGeometry(.48,.48,1.35,5,.12),bikeFrame);bikeBody.position.set(0,.92,0);bikeBody.castShadow=true;motorcycle.add(bikeBody);
    const seat=new THREE.Mesh(new RoundedBoxGeometry(.42,.18,.72,5,.08),bikeBlack);seat.position.set(0,1.22,-.08);motorcycle.add(seat);
    const tank=new THREE.Mesh(new THREE.SphereGeometry(.36,28,20),bikeFrame);tank.scale.set(.72,.7,1.15);tank.position.set(0,1.25,.35);motorcycle.add(tank);
    const wheelMeshes=[];
    for(const z of [-.78,.82]){
      const tire=new THREE.Mesh(new THREE.TorusGeometry(.36,.09,8,16),bikeBlack);tire.rotation.y=Math.PI/2;tire.position.set(0,.43,z);tire.castShadow=true;motorcycle.add(tire);wheelMeshes.push(tire);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.13,12),bikeMetal);hub.rotation.z=Math.PI/2;hub.position.set(0,.43,z);motorcycle.add(hub);
    }
    const fork=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.72,8),bikeMetal);fork.position.set(0,.82,.78);fork.rotation.x=-.22;motorcycle.add(fork);
    const handle=new THREE.Mesh(new THREE.BoxGeometry(1.05,.07,.08),bikeMetal);handle.position.set(0,1.35,.68);motorcycle.add(handle);
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(.18,10,8),new THREE.MeshStandardMaterial({color:0xffefbd,emissive:0xffd16c,emissiveIntensity:.55}));lamp.position.set(0,1.15,.78);motorcycle.add(lamp);
    motorcycle.position.set(2,0,8);scene.add(motorcycle);
    let bikeVelocity=0,bikeSteer=0;

    // Optional production GLB asset pipeline. Procedural models remain as fallbacks
    // until licensed high-detail assets are added under public/assets/models/.
    const modelLoader=new GLTFLoader();
    const modelMixers=[];
    const assetLodMeshes=[];
    const optimizedTextures=new WeakSet();
    const mobileTextureLimit=lowEndDevice?512:mobileQuality?768:2048;
    const optimizeAssetTexture=texture=>{
      if(!texture?.isTexture||optimizedTextures.has(texture))return;
      optimizedTextures.add(texture);
      const image=texture.image;
      if(image?.width&&image?.height&&Math.max(image.width,image.height)>mobileTextureLimit){
        const scale=mobileTextureLimit/Math.max(image.width,image.height);
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(image.width*scale));
        canvas.height=Math.max(1,Math.round(image.height*scale));
        const ctx=canvas.getContext('2d',{alpha:true});
        if(ctx){ctx.drawImage(image,0,0,canvas.width,canvas.height);texture.image=canvas;texture.needsUpdate=true;}
      }
      texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),mobileQuality?2:8);
      texture.generateMipmaps=true;
      texture.minFilter=THREE.LinearMipmapLinearFilter;
      texture.magFilter=THREE.LinearFilter;
    };
    const prepareModel=(source,{height=2.1,length=null}={})=>{
      const model=cloneSkinnedModel(source);
      model.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
      const horizontal=Math.max(size.x,size.z)||1;
      const factor=length?length/horizontal:height/(size.y||1);
      model.scale.multiplyScalar(factor);
      model.updateMatrixWorld(true);
      const fitted=new THREE.Box3().setFromObject(model),center=fitted.getCenter(new THREE.Vector3());
      model.position.x-=center.x;model.position.z-=center.z;model.position.y-=fitted.min.y;
      model.updateMatrixWorld(true);
      model.traverse(node=>{
        if(!node.isMesh)return;
        node.castShadow=!mobileQuality;node.receiveShadow=!mobileQuality;node.frustumCulled=true;
        if(node.geometry&&!node.geometry.boundingBox)node.geometry.computeBoundingBox();
        const box=node.geometry?.boundingBox;
        if(box){
          const dims=box.getSize(new THREE.Vector3()).multiply(node.getWorldScale(new THREE.Vector3()));
          const detailSize=Math.max(dims.x,dims.y,dims.z);
          node.userData.assetLodDistance=detailSize<.055?38:detailSize<.16?90:detailSize<.38?170:520;
          assetLodMeshes.push(node);
        }
        if(node.material){
          const mats=Array.isArray(node.material)?node.material:[node.material];
          mats.forEach(m=>{
            if('envMapIntensity' in m)m.envMapIntensity=1.15;
            ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap','bumpMap'].forEach(key=>optimizeAssetTexture(m[key]));
            if(m.roughness!==undefined)m.roughness=Math.max(m.roughness,.28);
          });
        }
      });
      return model;
    };
    const loadOptionalModel=async(path,onLoaded)=>{
      try{
        const response=await fetch(path,{method:'HEAD'});
        if(!response.ok)return;
        modelLoader.load(path,gltf=>onLoaded(gltf),undefined,error=>console.warn('Optional model load failed:',path,error));
      }catch(error){console.warn('Optional model unavailable:',path,error);}
    };
    loadOptionalModel('/assets/models/player.glb',gltf=>{
      const model=prepareModel(gltf.scene,{height:2.12});
      player.clear();player.add(model);
      if(gltf.animations?.length){
        const mixer=new THREE.AnimationMixer(model);
        const clip=gltf.animations.find(c=>/walk|idle|run/i.test(c.name))||gltf.animations[0];
        mixer.clipAction(clip).play();modelMixers.push(mixer);
      }
    });
    loadOptionalModel('/assets/models/sedan.glb',gltf=>{
      traffic.forEach(item=>{
        const model=prepareModel(gltf.scene,{length:4.45});
        item.mesh.clear();item.mesh.add(model);
      });
    });
    loadOptionalModel('/assets/models/motorcycle.glb',gltf=>{
      const model=prepareModel(gltf.scene,{length:2.25});
      motorcycle.clear();motorcycle.add(model);
      if(gltf.animations?.length){
        const mixer=new THREE.AnimationMixer(model);
        mixer.clipAction(gltf.animations[0]).play();modelMixers.push(mixer);
      }
    });

    // Collision blockers around building footprints.
    const blockers=[...buildingBlockers,[-17,-8,11,13],[-19,13,13,11],[20,-22,14,13],[21,0,12,11],[35,15,11,10],[35,34,13,11]];
    const cameraTarget=new THREE.Vector3();
    let yaw=0, pitch=0.22, frame=0, previous=performance.now(), animation=0;
    const onCameraDrag=(event)=>{yaw-=event.detail.dx*0.006;pitch=THREE.MathUtils.clamp(pitch-event.detail.dy*0.004,-0.12,0.72);};
    window.addEventListener('game-camera-drag',onCameraDrag);
    const onToggleVehicle=()=>{
      if(drivingRef.current){
        drivingRef.current=false;
        bikeVelocity=0;
        player.position.set(motorcycle.position.x+1.35,0,motorcycle.position.z);
        player.rotation.y=motorcycle.rotation.y;
        setHint('ลงจากมอเตอร์ไซค์แล้ว');
        return;
      }
      const distance=Math.hypot(player.position.x-motorcycle.position.x,player.position.z-motorcycle.position.z);
      if(distance>5){
        setHint('เดินเข้าไปใกล้มอเตอร์ไซค์ก่อน จึงจะขึ้นขี่ได้');
        return;
      }
      drivingRef.current=true;
      bikeVelocity=0;
      setHint('ขึ้นขี่แล้ว • ปุ่มซ้าย/ขวาเลี้ยว • GAS เร่ง • BRAKE เบรก • REV ถอยหลัง');
    };
    window.addEventListener('game-toggle-vehicle',onToggleVehicle);
    const assetWorldPosition=new THREE.Vector3();
    let missionDestination=null;
    const missionMarker=new THREE.Group();
    const markerRing=new THREE.Mesh(new THREE.TorusGeometry(5,.35,8,36),new THREE.MeshBasicMaterial({color:0xffd45e}));markerRing.rotation.x=Math.PI/2;markerRing.position.y=.25;missionMarker.add(markerRing);
    const markerBeam=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,9,8),new THREE.MeshBasicMaterial({color:0xffd45e,transparent:true,opacity:.48}));markerBeam.position.y=5;missionMarker.add(markerBeam);missionMarker.visible=false;scene.add(missionMarker);
    const onStartMission=e=>{missionDestination={x:e.detail.x,z:e.detail.z};missionMarker.position.set(e.detail.x,0,e.detail.z);missionMarker.visible=true;};
    window.addEventListener('game-start-mission',onStartMission);
    const clock=new THREE.Clock();
    const hemiScene=scene;
    const keyMap={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'sprint',ShiftRight:'sprint'};
    const onKey=(e,down)=>{ const k=keyMap[e.code]; if(k){input.current[k]=down;e.preventDefault();}};
    const kd=e=>onKey(e,true), ku=e=>onKey(e,false);
    window.addEventListener('keydown',kd); window.addEventListener('keyup',ku);
    const onContextLost=(event)=>{event.preventDefault();const panel=document.createElement('div');panel.className='game-runtime-error';panel.textContent='กราฟิกมือถือหยุดทำงาน (WebGL context lost) • ลดคุณภาพภาพแล้ว กรุณาปิดแท็บอื่นและเปิดเกมใหม่';host.appendChild(panel);};
    renderer.domElement.addEventListener('webglcontextlost',onContextLost,false);
    const onResize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};
    const ro=new ResizeObserver(onResize); ro.observe(host);

    const animate=()=>{
      frame=requestAnimationFrame(animate);
      const now=performance.now(), dt=Math.min((now-previous)/1000,.04); previous=now;
      modelMixers.forEach(mixer=>mixer.update(dt));
      // Full in-game day lasts eight real minutes, beginning at 08:00.
      const gameHours=(8+clock.elapsedTime/20)%24;
      const daylight=THREE.MathUtils.clamp((Math.sin(gameHours/24*Math.PI*2-Math.PI/2)+.12)*1.12,.055,1);
      sun.position.set(Math.cos(gameHours/24*Math.PI*2)*90,Math.max(8,Math.sin(gameHours/24*Math.PI*2)*105),32);
      sun.intensity=.12+daylight*3.03;sun.color.setRGB(1,.72+.25*daylight,.52+.43*daylight);
      scene.background.setRGB(.012+daylight*.59,.025+daylight*.72,.07+daylight*.74);
      skyMaterial.color.copy(scene.background);
      const hemi=scene.children.find(o=>o.isHemisphereLight);if(hemi)hemi.intensity=.28+daylight*1.2;
      const ambient=scene.children.find(o=>o.isAmbientLight);if(ambient)ambient.intensity=.12+daylight*.2;
      const timeNode=document.getElementById('world-clock');
      if(timeNode&&frame%12===0){const hh=Math.floor(gameHours),mm=Math.floor((gameHours-hh)*60);timeNode.textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');}
      if(weatherEnabled){rain.position.set(player.position.x,0,player.position.z);const rainData=rainGeometry.attributes.position;for(let i=0;i<rainCount;i++){let y=rainData.getY(i)-dt*24;if(y<0){y=18+Math.random()*7;rainData.setX(i,(Math.random()-.5)*34);rainData.setZ(i,(Math.random()-.5)*34);}rainData.setY(i,y);}rainData.needsUpdate=true;}
      const keys=input.current;
      const forward=(keys.forward?1:0)-(keys.back?1:0)-touch.current.y;
      const side=(keys.right?1:0)-(keys.left?1:0)+touch.current.x;
      const moving=Math.abs(forward)+Math.abs(side)>.05;
      const moveSpeed=(keys.sprint||speedRef.current?8:4.2)*dt;
      let dx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)*moveSpeed;
      let dz=(Math.cos(yaw)*forward-Math.sin(yaw)*side)*moveSpeed;
      if(drivingRef.current){
        const targetSpeed=keys.back?-8:((keys.gas||keys.forward||keys.sprint||speedRef.current)?19:0);
        bikeVelocity=THREE.MathUtils.damp(bikeVelocity,targetSpeed,keys.brake?10:2.1,dt);
        if(keys.brake) bikeVelocity=THREE.MathUtils.damp(bikeVelocity,0,12,dt);
        bikeSteer=THREE.MathUtils.damp(bikeSteer,side,7,dt);
        motorcycle.rotation.y+=bikeSteer*dt*Math.min(1,Math.abs(bikeVelocity)*.20);
        const bx=motorcycle.position.x+Math.sin(motorcycle.rotation.y)*bikeVelocity*dt;
        const bz=motorcycle.position.z+Math.cos(motorcycle.rotation.y)*bikeVelocity*dt;
        const bikeBlocked=blockers.some(([x,z,w,d])=>Math.abs(bx-x)<w/2+1&&Math.abs(bz-z)<d/2+1);
        if(!bikeBlocked){motorcycle.position.x=THREE.MathUtils.clamp(bx,-1320,1320);motorcycle.position.z=THREE.MathUtils.clamp(bz,-1320,1320);}
        motorcycle.rotation.z=THREE.MathUtils.clamp(-bikeSteer* bikeVelocity*.012,-.22,.22);
        wheelMeshes.forEach(w=>w.rotation.x+=bikeVelocity*dt*2.5);
        player.position.set(motorcycle.position.x,0,motorcycle.position.z);
        player.rotation.y=motorcycle.rotation.y;
        dx=Math.sin(motorcycle.rotation.y)*bikeVelocity*dt;dz=Math.cos(motorcycle.rotation.y)*bikeVelocity*dt;
      }else{
        const nx=player.position.x+dx,nz=player.position.z+dz;
        const blocked=blockers.some(([x,z,w,d])=>Math.abs(nx-x)<w/2+.65&&Math.abs(nz-z)<d/2+.65);
        if(!blocked){player.position.x=THREE.MathUtils.clamp(nx,-1320,1320);player.position.z=THREE.MathUtils.clamp(nz,-1320,1320);}
        if(moving)player.rotation.y=Math.atan2(dx,dz);
      }
      if(missionDestination){const md=Math.hypot(player.position.x-missionDestination.x,player.position.z-missionDestination.z);markerRing.rotation.z+=dt*.8;markerBeam.material.opacity=.35+Math.sin(now*.004)*.13;if(md<16){missionDestination=null;missionMarker.visible=false;window.dispatchEvent(new Event('game-mission-arrived'));}}
      if(moving){animation+=dt*(keys.sprint||speed?13:8);}
      legs.forEach((leg,i)=>{leg.rotation.x=drivingRef.current?-.18:(moving?Math.sin(animation+i*Math.PI)*.55:0);});
      arms.forEach((arm,i)=>{arm.rotation.x=drivingRef.current?-.12:(moving?-Math.sin(animation+i*Math.PI)*.4:0);});
      traffic.forEach(t=>{const axis=t.axis||'z',key=axis==='x'?'x':'z';t.mesh.position[key]+=t.direction*t.speed*dt;if(t.mesh.position[key]>t.max)t.mesh.position[key]=t.min;if(t.mesh.position[key]<t.min)t.mesh.position[key]=t.max;});
      pedestrians.forEach(p=>{p.phase+=dt*.8;p.mesh.position.x=p.originX+Math.cos(p.phase)*p.radius;p.mesh.position.z=p.originZ+Math.sin(p.phase)*p.radius;p.mesh.rotation.y=-p.phase;p.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(p.phase*3+i*Math.PI)*.32);p.arms.forEach((arm,i)=>arm.rotation.x=-Math.sin(p.phase*3+i*Math.PI)*.24);});
      cameraTarget.set(player.position.x,drivingRef.current?1.8:1.5,player.position.z);
      const distance=7.8, horizontal=Math.cos(pitch)*distance;
      const cameraYaw=yaw;
      const desired=new THREE.Vector3(cameraTarget.x-Math.sin(cameraYaw)*horizontal,cameraTarget.y+2.2+Math.sin(pitch)*distance,cameraTarget.z-Math.cos(cameraYaw)*horizontal);
      camera.position.lerp(desired,1-Math.pow(.001,dt)); camera.lookAt(cameraTarget);
      // Live vehicle dashboard and world-position minimap.
      const speedNode=document.getElementById('live-speed');
      if(speedNode) speedNode.textContent=drivingRef.current?String(Math.round(Math.abs(bikeVelocity)*3.6)):'0';
      const mapNode=document.getElementById('map-player');
      if(mapNode){
        const mx=THREE.MathUtils.clamp((player.position.x+1300)/2600*100,4,96);
        const mz=THREE.MathUtils.clamp((player.position.z+1300)/2600*100,4,96);
        mapNode.style.left=mx+'%'; mapNode.style.top=mz+'%';
        mapNode.style.transform='translate(-50%,-50%) rotate('+(-player.rotation.y*180/Math.PI)+'deg)';
      }
      if(frame%6===0&&assetLodMeshes.length){
        const px=player.position.x,pz=player.position.z;
        assetLodMeshes.forEach(mesh=>{
          const limit=mesh.userData.assetLodDistance;
          if(!limit)return;
          mesh.getWorldPosition(assetWorldPosition);
          const dx=assetWorldPosition.x-px;
          const dz=assetWorldPosition.z-pz;
          const range=mobileQuality?limit:limit*1.8;
          mesh.visible=dx*dx+dz*dz<range*range;
        });
      }
      renderer.render(scene,camera);
    };
    animate();
    return ()=>{cancelAnimationFrame(frame);ro.disconnect();window.removeEventListener('game-weather-change',onWeatherChange);window.removeEventListener('game-start-mission',onStartMission);window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);window.removeEventListener('game-camera-drag',onCameraDrag);window.removeEventListener('game-toggle-vehicle',onToggleVehicle);window.removeEventListener('game-change-outfit',onOutfitChange);renderer.domElement.removeEventListener('webglcontextlost',onContextLost,false);renderer.dispose();if(host.contains(renderer.domElement))host.removeChild(renderer.domElement);};
  },[]);

  const toggleVehicle=()=>{
    window.dispatchEvent(new Event('game-toggle-vehicle'));
    setDriving(drivingRef.current);
  };
  // Pointer capture keeps each mobile control active during multi-touch gestures.
  const pressMove=(key,e)=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);input.current[key]=true;};
  const releaseMove=(key,e)=>{e.preventDefault();e.stopPropagation();input.current[key]=false;};
  const pressRun=e=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);setSpeed(true);};
  const releaseRun=e=>{e.preventDefault();e.stopPropagation();setSpeed(false);};
  const startStick=e=>{e.preventDefault();e.stopPropagation();joystickRef.current=e.currentTarget;e.currentTarget.setPointerCapture?.(e.pointerId);const r=e.currentTarget.getBoundingClientRect();const move=ev=>{const p=ev.touches?ev.touches[0]:ev;const dx=p.clientX-(r.left+r.width/2),dy=p.clientY-(r.top+r.height/2);const len=Math.max(1,Math.hypot(dx,dy));touch.current.x=Math.max(-1,Math.min(1,dx/len));touch.current.y=Math.max(-1,Math.min(1,dy/len));};move(e);};
  const moveStick=e=>{if(!joystickRef.current)return;e.preventDefault();const r=joystickRef.current.getBoundingClientRect();const dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const len=Math.max(1,Math.hypot(dx,dy));touch.current.x=Math.max(-1,Math.min(1,dx/len));touch.current.y=Math.max(-1,Math.min(1,dy/len));};
  const stopStick=()=>{touch.current={x:0,y:0,active:false};joystickRef.current=null;};
  const startLook=e=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});if(screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});cameraDrag.current={active:true,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture?.(e.pointerId);};
  const moveLook=e=>{if(!cameraDrag.current.active)return;const dx=e.clientX-cameraDrag.current.x,dy=e.clientY-cameraDrag.current.y;cameraDrag.current.x=e.clientX;cameraDrag.current.y=e.clientY;window.dispatchEvent(new CustomEvent('game-camera-drag',{detail:{dx,dy}}));};
  const stopLook=()=>{cameraDrag.current.active=false;};

  return <main className="game-shell">
    <div className="game-view" ref={mountRef} onPointerDown={startLook} onPointerMove={moveLook} onPointerUp={stopLook} onPointerCancel={stopLook}/>
    <header className="top-hud">
      <div className="player-card"><div className="avatar">AW</div><div className="player-info"><b>ARTY WORLD</b><small>LV. 01 • FREE ROAM</small><div className="player-bars"><span>HP</span><i><em/></i><strong>100</strong></div></div></div>
      <div className="server-pill"><i/> SIAM BAY CITY • THAILAND</div>
      <div className="world-clock-pill">🕒 <b id="world-clock">08:00</b></div>
      <button className="wallet-pill" onClick={()=>setPanel('wallet')}>฿ {profile.cash.toLocaleString('th-TH')}</button>
      <button className="menu-btn" onClick={()=>setPanel(panel?'':'main')}>☰</button>
    </header>
    <div className="mission"><small>MISSION • FREE ROAM</small><b>SIAM BAY CITY • THAILAND</b><span>{hint}</span></div>
    <div className="status"><span>LV. 01</span><div className="bar"><i/></div><span>HP 100</span><span className="speed-readout"><b id="live-speed">0</b><small>KM/H</small></span></div>
    <div className="minimap"><div className="map-grid"/><i className="map-player" id="map-player">▲</i><b>N</b><small>MAP</small></div>
    <div className="mobile-controls">
      <div className="direction-pad">
        <button className="dir-btn left" onPointerDown={e=>pressMove('left',e)} onPointerUp={e=>releaseMove('left',e)} onPointerCancel={e=>releaseMove('left',e)}>◀</button>
        <button className="dir-btn right" onPointerDown={e=>pressMove('right',e)} onPointerUp={e=>releaseMove('right',e)} onPointerCancel={e=>releaseMove('right',e)}>▶</button>
        <button className="dir-btn forward" onPointerDown={e=>pressMove('forward',e)} onPointerUp={e=>releaseMove('forward',e)} onPointerCancel={e=>releaseMove('forward',e)}>▲</button>
        <button className="dir-btn reverse" onPointerDown={e=>pressMove('back',e)} onPointerUp={e=>releaseMove('back',e)} onPointerCancel={e=>releaseMove('back',e)}>{driving?'REV':'▼'}</button>
        <small>{driving?'STEER':'MOVE'}</small>
      </div>
      <div className="action-zone">{driving?<><button className="action-btn brake" onPointerDown={e=>pressMove('brake',e)} onPointerUp={e=>releaseMove('brake',e)} onPointerCancel={e=>releaseMove('brake',e)}>▼<small>BRAKE</small></button><button className="action-btn throttle" onPointerDown={e=>pressMove('gas',e)} onPointerUp={e=>releaseMove('gas',e)} onPointerCancel={e=>releaseMove('gas',e)}>▲<small>GAS</small></button><button className="action-btn interact" onClick={toggleVehicle}>E<small>EXIT</small></button></>:<><button className="action-btn jump" onClick={()=>setHint('กระโดด — ระบบแอนิเมชันกำลังพัฒนา')}>↑<small>JUMP</small></button><button className="action-btn run" onPointerDown={pressRun} onPointerUp={releaseRun} onPointerCancel={releaseRun}>»<small>RUN</small></button><button className="action-btn interact" onClick={toggleVehicle}>E<small>RIDE</small></button></>}</div>
    </div>
    <footer className="bottom-hud"><span>ปุ่มทิศทาง: เคลื่อนที่ / เลี้ยว</span><span>ลากพื้นที่ว่าง: หมุนกล้อง</span><span>BUILD 1.3.0 • DYNAMIC WORLD</span></footer>
    <nav className="quick-menu">
      <button onClick={()=>setPanel('missions')}>📋 ภารกิจ</button><button onClick={()=>setPanel('jobs')}>💼 อาชีพ</button><button onClick={()=>setPanel('wallet')}>💰 เงิน</button><button onClick={()=>setPanel('home')}>🏠 บ้าน</button><button onClick={()=>setPanel('wardrobe')}>👕 แต่งตัว</button><button onClick={()=>setPanel('online')}>🌐 ออนไลน์</button>
      <button className={rainMode?'weather-active':''} onClick={()=>{const next=!rainMode;setRainMode(next);window.dispatchEvent(new CustomEvent('game-weather-change',{detail:{rain:next}}));setNotice(next?'เริ่มมีฝนตกในเมืองแล้ว':'ฝนหยุดตกแล้ว');}}>🌦️ {rainMode?'หยุดฝน':'ฝนตก'}</button>
    </nav>
    {panel && <section className="game-panel">
      <header><div><small>ARTY WORLD CRIME ONLINE</small><h2>{({main:'เมนูเมือง',missions:'ภารกิจ',jobs:'ระบบอาชีพ',wallet:'กระเป๋าเงิน',home:'บ้านและอสังหาริมทรัพย์',wardrobe:'แต่งตัวละคร',online:'Multiplayer'})[panel]||'เมนูเกม'}</h2></div><button onClick={()=>setPanel('')}>✕</button></header>
      {panel==='main' && <div className="panel-grid">{[['missions','📋','ภารกิจ'],['jobs','💼','อาชีพ'],['wallet','💰','กระเป๋าเงิน'],['home','🏠','บ้าน'],['wardrobe','👕','แต่งตัว'],['online','🌐','ออนไลน์']].map(([id,ico,label])=><button key={id} onClick={()=>setPanel(id)}><b>{ico}</b>{label}</button>)}<button onClick={()=>{const next=!rainMode;setRainMode(next);window.dispatchEvent(new CustomEvent('game-weather-change',{detail:{rain:next}}));setNotice(next?'เริ่มมีฝนตกในเมืองแล้ว':'ฝนหยุดตกแล้ว');}}><b>🌦️</b>{rainMode?'หยุดฝน':'เริ่มฝนตก'}</button></div>}
      {panel==='missions' && <div className="panel-content"><div className="info-card"><b>📦 ส่งพัสดุไปโรงพยาบาลสยามเบย์</b><p>เดินทางไปยังจุดหมายโรงพยาบาล (สัญลักษณ์สีทอง) รับ ฿750 + 100 XP เมื่อเข้าใกล้จุดส่งของ</p><button disabled={!!activeMission} onClick={()=>startMission('ส่งพัสดุไปโรงพยาบาลสยามเบย์',-520,600)}>{activeMission?'กำลังทำภารกิจ':'รับภารกิจ'}</button></div><div className="info-card"><b>🚕 รับ–ส่งผู้โดยสารที่ Grand Siam Mall</b><p>เดินทางไปยังลานหน้าศูนย์การค้าบางพลี แล้วรับรางวัลเมื่อถึงพื้นที่</p><button disabled={!!activeMission} onClick={()=>startMission('รับ–ส่งผู้โดยสารที่ Grand Siam Mall',420,-330)}>รับภารกิจ</button></div>{activeMission&&<div className="active-task"><b>กำลังทำ: {activeMission}</b><p>เดินทางไปยังวงแหวนสีทองเพื่อจบภารกิจโดยอัตโนมัติ</p></div>}<small>สำเร็จแล้ว {profile.completed} ภารกิจ</small></div>}
      {panel==='jobs' && <div className="panel-grid">{[['🚓','ตำรวจ'],['🚕','คนขับแท็กซี่'],['🛵','ส่งอาหาร'],['🔧','ช่างซ่อมรถ'],['📦','พนักงานส่งพัสดุ'],['🧑‍🍳','พ่อค้าแม่ค้า']].map(([ico,name])=><button key={name} className={profile.job===name?'selected':''} onClick={()=>chooseJob(name)}><b>{ico}</b>{name}{profile.job===name?' ✓':''}</button>)}</div>}
      {panel==='wallet' && <div className="panel-content"><div className="money-card"><small>ยอดเงินในเกม</small><strong>฿ {profile.cash.toLocaleString('th-TH')}</strong><span>ระดับ {profile.level} • {profile.xp} XP</span></div><p>เงินและความคืบหน้าบันทึกไว้ในอุปกรณ์นี้</p><small>ระบบชำระเงินจริงและการซื้อขายระหว่างผู้เล่นยังไม่เปิดใช้งาน</small></div>}
      {panel==='home' && <div className="panel-grid">{[['🏠','ห้องเช่าเคหะบางพลี',1500],['🏡','บ้านชั้นเดียว',12000],['🏢','ห้องชุดใจกลางเมือง',8000]].map(([ico,name,cost])=><button key={name} onClick={()=>buyHome(name,cost)}><b>{ico}</b>{name}<small>฿{cost.toLocaleString('th-TH')}</small></button>)}</div>}
      {panel==='wardrobe' && <div className="panel-grid">{[['👕','ชุดพลเมือง',0x315f78],['👮','ชุดตำรวจ',0x263f75],['🧑‍🔧','ชุดช่าง',0xc17a2c],['🧥','ชุดสตรีท',0x542d70]].map(([ico,name,color])=><button key={name} className={profile.outfit===name?'selected':''} onClick={()=>chooseOutfit(name,color)}><b>{ico}</b>{name}</button>)}</div>}
      {panel==='online' && <div className="panel-content"><div className="info-card"><b>🌐 ห้องออนไลน์ — เตรียมระบบ</b><p>ตอนนี้เกมยังเป็นโหมดผู้เล่นคนเดียว ข้อมูลตัวละครและระบบเกมบันทึกในเครื่อง ยังไม่มีเซิร์ฟเวอร์ Multiplayer ที่เชื่อมผู้เล่นจริง</p><span className="connection-state">● LOCAL MODE</span></div><p>ขั้นตอนถัดไป: เชื่อมบัญชีผู้เล่น ห้องเกม ตำแหน่งเรียลไทม์ และระบบป้องกันโกงบนเซิร์ฟเวอร์</p></div>}
      {notice&&<div className="game-notice">{notice}<button onClick={()=>setNotice('')}>ตกลง</button></div>}
    </section>}

  </main>;
}

createRoot(document.getElementById('root')).render(<Game />);
