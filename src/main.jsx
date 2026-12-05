import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import './style.css';

function Game() {
  const mountRef = useRef(null);
  const [hint, setHint] = useState('ยินดีต้อนรับสู่ประเทศไทย');
  const [speed, setSpeed] = useState(false);
  const input = useRef({ forward: false, back: false, left: false, right: false, sprint: false });
  const touch = useRef({ x: 0, y: 0, active: false });
  const cameraDrag = useRef({ active: false, x: 0, y: 0 });
  const joystickRef = useRef(null);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9bbfd0);
    scene.fog = new THREE.FogExp2(0xa9c7d0, 0.0048);
    const camera = new THREE.PerspectiveCamera(62, host.clientWidth / host.clientHeight, 0.1, 500);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setClearColor(0x9bbfd0, 1);
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xd8edff, 0x66513b, 1.55));
    scene.add(new THREE.AmbientLight(0xffffff, 0.28));
    const sun = new THREE.DirectionalLight(0xffe2b8, 3.0);
    sun.position.set(-42, 72, 32); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -75; sun.shadow.camera.right = 75;
    sun.shadow.camera.top = 75; sun.shadow.camera.bottom = -75;
    sun.shadow.bias = -0.00018; sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 3; scene.add(sun);

    const mat = (color, roughness = 0.88, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const makeNoiseTexture=(base,spread=18)=>{
      const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
      const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
      for(let i=0;i<15000;i++){const v=Math.floor(Math.random()*spread);ctx.fillStyle=`rgba(${v},${v},${v},0.16)`;ctx.fillRect(Math.random()*256,Math.random()*256,1.5,1.5);}
      const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;return tex;
    };
    const asphaltMap=makeNoiseTexture('#45494b',48);asphaltMap.repeat.set(5,35);
    const concreteMap=makeNoiseTexture('#aaa89f',28);concreteMap.repeat.set(4,35);
    const groundMat = mat(0x78915b);
    const roadMat = new THREE.MeshStandardMaterial({color:0x777777,map:asphaltMap,roughness:0.98});
    const sidewalkMat = new THREE.MeshStandardMaterial({color:0xffffff,map:concreteMap,roughness:0.96});
    const sandMat = mat(0xd9c18f);
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x329cae, roughness: 0.22, metalness: 0.18, transparent:true, opacity:0.94 });
    const box = (w,h,d,material,x,y,z,cast=true) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
      mesh.position.set(x,y,z); mesh.castShadow = cast; mesh.receiveShadow = true; scene.add(mesh); return mesh;
    };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(500,500), groundMat);
    ground.rotation.x = -Math.PI/2; ground.position.y = -0.12; ground.receiveShadow = true; scene.add(ground);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), new THREE.MeshBasicMaterial({color:0x9bbfd0, side:THREE.BackSide}));
    scene.add(sky);
    const cloudMat = new THREE.MeshStandardMaterial({color:0xf4f3e9, roughness:1});
    for(let i=0;i<12;i++){
      const cloud=new THREE.Group();
      for(let j=0;j<4;j++){
        const puff=new THREE.Mesh(new THREE.SphereGeometry(2.2+(j%2)*.7,10,8),cloudMat);
        puff.position.set(j*2.5,Math.sin(j*1.7)*.45,Math.cos(j)*.8); cloud.add(puff);
      }
      cloud.position.set(-75+(i*29)%160,34+(i%3)*5,-95+(i*37)%180); scene.add(cloud);
    }

    // Thai town street, sidewalks, canal and market blocks.
    box(15,0.12,220,roadMat,0,0,-10,false);
    box(4,0.2,220,sidewalkMat,-9.5,0.02,-10,false);
    box(4,0.2,220,sidewalkMat,9.5,0.02,-10,false);
    for (let z=-112; z<100; z+=12) box(0.06,0.025,4,mat(0xf2eee0),0,0.08,z,false);
    box(32,0.15,20,sandMat,35,-0.02,24,false);
    box(34,0.5,30,waterMat,55,-0.3,35,false);
    box(9,0.12,22,sidewalkMat,18,0.04,25,false);

    const building = (x,z,w,d,h,color,roof=0x984b36) => {
      const wall=mat(color,0.94), trim=mat(0xe7ddc8,0.78), glass=new THREE.MeshStandardMaterial({color:0x29485a,roughness:0.22,metalness:0.35}), wood=mat(0x69452d,0.82);
      box(w,h,d,wall,x,h/2,z);
      box(w+0.9,0.28,d+0.9,trim,x,h+0.08,z);
      box(w+1.3,0.34,d+1.3,mat(roof,0.9),x,h+0.38,z);
      // Front facade: framed windows, sills and wooden shopfront.
      for(let floor=0;floor<Math.max(1,Math.floor(h/2.7));floor++){
        for(let i=-1;i<=1;i++){
          const wx=x+i*w*0.29, wy=1.35+floor*2.35;
          box(1.05,1.55,0.12,trim,wx,wy,z-d/2-0.09,false);
          box(0.82,1.28,0.035,glass,wx,wy,z-d/2-0.17,false);
          box(0.9,0.07,0.22,wood,wx,wy-0.82,z-d/2-0.12,false);
          box(0.06,1.34,0.06,trim,wx,wy,z-d/2-0.2,false);
        }
      }
      box(1.35,2.15,0.16,wood,x,h>5?1.08:1.02,z-d/2-0.16,false);
      box(0.08,2.1,0.2,trim,x-0.72,1.08,z-d/2-0.18,false);
      // Thai roof ridge and eaves.
      box(w+1.7,0.18,0.28,mat(roof),x,h+0.62,z,false);
      box(w+1.2,0.14,0.22,trim,x,h+0.22,z-d/2-0.55,false);
      // Air conditioners and small signboard.
      for(const side of [-1,1]){
        box(0.72,0.38,0.38,mat(0xd7d9d5),x+side*w*0.34,2.65,z-d/2-0.34,false);
      }
      box(Math.min(w-1,5),0.62,0.18,mat(0x263b48),x,h>5?3.05:2.55,z-d/2-0.22,false);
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

    // Trees: low-poly trunks and layered foliage.
    const tree = (x,z,s=1) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.22*s,.34*s,2.1*s,6),mat(0x765034));
      trunk.position.set(x,1.05*s,z); trunk.castShadow=true; scene.add(trunk);
      for(let i=0;i<4;i++) {
        const crown = new THREE.Mesh(new THREE.SphereGeometry(1.15*s-i*.12,12,10),mat(i===1?0x477e3b:0x568d42));
        crown.position.set(x+(i-1.5)*.32*s,2.45*s+i*.22*s,z); crown.castShadow=true; crown.receiveShadow=true; scene.add(crown);
      }
    };
    [[-31,-28],[-29,28],[12,42],[47,-13],[48,48],[-5,54]].forEach(([x,z])=>tree(x,z,1.15));

    // Player avatar: pixel-inspired blocky 3D character.
    const player = new THREE.Group(); scene.add(player);
    const bodyMat=mat(0x315f78,.82), skinMat=mat(0xc98f6d,.78), darkMat=mat(0x202a32,.9), hairMat=mat(0x211b19,.88), shoeMat=mat(0x171b20,.85);
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.58,5,10),bodyMat); torso.position.y=1.38; torso.castShadow=true; torso.receiveShadow=true; player.add(torso);
    const collar=new THREE.Mesh(new THREE.TorusGeometry(.17,.045,6,12),mat(0xd8d2c2));collar.rotation.x=Math.PI/2;collar.position.set(0,1.78,.03);player.add(collar);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.29,12,10),skinMat); head.scale.set(1,.98,.92);head.position.y=2.2;head.castShadow=true;player.add(head);
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.3,12,8,0,Math.PI*2,0,Math.PI*.55),hairMat);hair.scale.set(1.05,.9,1.02);hair.position.set(0,2.34,0);player.add(hair);
    // Face details and ears.
    for(const x of [-.105,.105]){
      const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),mat(0x17191c));eye.position.set(x,2.22,.265);player.add(eye);
    }
    const nose=new THREE.Mesh(new THREE.SphereGeometry(.045,8,8),skinMat);nose.position.set(0,2.14,.29);player.add(nose);
    const legs=[], arms=[];
    for(const x of [-.2,.2]) {
      const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.48,4,8),darkMat);leg.position.set(x,.55,0);leg.castShadow=true;player.add(leg);legs.push(leg);
      const shoe=new THREE.Mesh(new THREE.BoxGeometry(.25,.13,.4),shoeMat);shoe.position.set(x,.12,.07);shoe.castShadow=true;player.add(shoe);
    }
    for(const x of [-.47,.47]) {
      const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.095,.48,4,8),skinMat);arm.position.set(x,1.35,0);arm.rotation.z=x<0?-.12:.12;arm.castShadow=true;player.add(arm);arms.push(arm);
      const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.2,4,8),bodyMat);sleeve.position.set(x*.91,1.58,0);player.add(sleeve);
    }
    const backpack=new THREE.Mesh(new THREE.BoxGeometry(.42,.55,.2),mat(0x594633));backpack.position.set(0,1.42,-.29);backpack.castShadow=true;player.add(backpack);
    player.position.set(0,0,8);

    // Collision blockers around building footprints.
    const blockers=[[-17,-8,11,13],[-19,13,13,11],[20,-22,14,13],[21,0,12,11],[35,15,11,10],[35,34,13,11]];
    const cameraTarget=new THREE.Vector3();
    let yaw=0, pitch=0.22, frame=0, previous=performance.now(), animation=0;
    const onCameraDrag=(event)=>{yaw-=event.detail.dx*0.006;pitch=THREE.MathUtils.clamp(pitch-event.detail.dy*0.004,-0.12,0.72);};
    window.addEventListener('game-camera-drag',onCameraDrag);
    const clock=new THREE.Clock();
    const hemiScene=scene;
    const keyMap={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'sprint',ShiftRight:'sprint'};
    const onKey=(e,down)=>{ const k=keyMap[e.code]; if(k){input.current[k]=down;e.preventDefault();}};
    const kd=e=>onKey(e,true), ku=e=>onKey(e,false);
    window.addEventListener('keydown',kd); window.addEventListener('keyup',ku);
    const onResize=()=>{const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};
    const ro=new ResizeObserver(onResize); ro.observe(host);

    const animate=()=>{
      frame=requestAnimationFrame(animate);
      const now=performance.now(), dt=Math.min((now-previous)/1000,.04); previous=now;
      const keys=input.current;
      const forward=(keys.forward?1:0)-(keys.back?1:0)-touch.current.y;
      const side=(keys.right?1:0)-(keys.left?1:0)+touch.current.x;
      const moving=Math.abs(forward)+Math.abs(side)>.05;
      const moveSpeed=(keys.sprint||speed?8:4.2)*dt;
      const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)*moveSpeed;
      const dz=(Math.cos(yaw)*forward-Math.sin(yaw)*side)*moveSpeed;
      const nx=player.position.x+dx,nz=player.position.z+dz;
      const blocked=blockers.some(([x,z,w,d])=>Math.abs(nx-x)<w/2+.65&&Math.abs(nz-z)<d/2+.65);
      if(!blocked){player.position.x=THREE.MathUtils.clamp(nx,-75,75);player.position.z=THREE.MathUtils.clamp(nz,-115,90);}
      if(moving){player.rotation.y=Math.atan2(dx,dz);animation+=dt*(keys.sprint||speed?13:8);}
      legs.forEach((leg,i)=>{leg.rotation.x=moving?Math.sin(animation+i*Math.PI)*.55:0;});
      arms.forEach((arm,i)=>{arm.rotation.x=moving?-Math.sin(animation+i*Math.PI)*.4:0;});
      cameraTarget.set(player.position.x,1.5,player.position.z);
      const distance=7.8, horizontal=Math.cos(pitch)*distance;
      const desired=new THREE.Vector3(cameraTarget.x-Math.sin(yaw)*horizontal,cameraTarget.y+2.2+Math.sin(pitch)*distance,cameraTarget.z-Math.cos(yaw)*horizontal);
      camera.position.lerp(desired,1-Math.pow(.001,dt)); camera.lookAt(cameraTarget);
      renderer.render(scene,camera);
    };
    animate();
    return ()=>{cancelAnimationFrame(frame);ro.disconnect();window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);window.removeEventListener('game-camera-drag',onCameraDrag);renderer.dispose();if(host.contains(renderer.domElement))host.removeChild(renderer.domElement);};
  },[speed]);

  const setMove=(key,value)=>{input.current[key]=value;};
  const startStick=e=>{e.preventDefault();joystickRef.current=e.currentTarget;const r=e.currentTarget.getBoundingClientRect();const move=ev=>{const p=ev.touches?ev.touches[0]:ev;const dx=p.clientX-(r.left+r.width/2),dy=p.clientY-(r.top+r.height/2);const len=Math.max(1,Math.hypot(dx,dy));touch.current.x=Math.max(-1,Math.min(1,dx/len));touch.current.y=Math.max(-1,Math.min(1,dy/len));};move(e);};
  const stopStick=()=>{touch.current={x:0,y:0,active:false};joystickRef.current=null;};
  const startLook=e=>{cameraDrag.current={active:true,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture?.(e.pointerId);};
  const moveLook=e=>{if(!cameraDrag.current.active)return;const dx=e.clientX-cameraDrag.current.x,dy=e.clientY-cameraDrag.current.y;cameraDrag.current.x=e.clientX;cameraDrag.current.y=e.clientY;window.dispatchEvent(new CustomEvent('game-camera-drag',{detail:{dx,dy}}));};
  const stopLook=()=>{cameraDrag.current.active=false;};

  return <main className="game-shell">
    <div className="game-view" ref={mountRef} onPointerDown={startLook} onPointerMove={moveLook} onPointerUp={stopLook} onPointerCancel={stopLook}/>
    <header className="top-hud"><div className="brand"><span className="brand-mark">AW</span><div><b>ARTY WORLD</b><small>CRIME ONLINE</small></div></div><div className="server-pill"><i/> THAILAND • OPEN WORLD</div><button className="menu-btn" onClick={()=>setHint('ระบบเมนูกำลังพัฒนา')}>☰</button></header>
    <div className="mission"><small>FREE ROAM</small><b>สำรวจเมืองประเทศไทย</b><span>{hint}</span></div>
    <div className="status"><span>LV. 01</span><div className="bar"><i/></div><span>HP 100</span></div>
    <div className="mobile-controls">
      <div className="stick-zone" onPointerDown={startStick} onPointerMove={e=>{if(e.buttons)startStick(e)}} onPointerUp={stopStick} onPointerCancel={stopStick}><div className="stick-base"><div className="stick-knob">✥</div></div><small>MOVE</small></div>
      <div className="action-zone"><button className="action-btn jump" onClick={()=>setHint('กระโดด — ระบบแอนิเมชันกำลังพัฒนา')}>↑<small>JUMP</small></button><button className="action-btn run" onPointerDown={()=>setSpeed(true)} onPointerUp={()=>setSpeed(false)} onPointerLeave={()=>setSpeed(false)}>»<small>RUN</small></button><button className="action-btn interact" onClick={()=>setHint('ยังไม่มีสิ่งที่โต้ตอบได้ใกล้ตัว')}>E<small>USE</small></button></div>
    </div>
    <footer className="bottom-hud"><span>WASD / จอย: เคลื่อนที่</span><span>ลากหน้าจอ: หมุนกล้อง</span><span>BUILD 0.2.0 • REALISTIC HYBRID TPS</span></footer>
  </main>;
}

createRoot(document.getElementById('root')).render(<Game />);
