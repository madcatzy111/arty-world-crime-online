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
    scene.background = new THREE.Color(0x91c9e8);
    scene.fog = new THREE.Fog(0x91c9e8, 55, 190);
    const camera = new THREE.PerspectiveCamera(62, host.clientWidth / host.clientHeight, 0.1, 500);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe8f6ff, 0x58734a, 2.0));
    const sun = new THREE.DirectionalLight(0xffedcf, 2.2);
    sun.position.set(-35, 65, 25); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); scene.add(sun);

    const mat = (color, roughness = 1) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
    const groundMat = mat(0x6b9b55);
    const roadMat = mat(0x343b42);
    const sidewalkMat = mat(0xb8b5a8);
    const sandMat = mat(0xd9c18f);
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x42b9c9, roughness: 0.35, metalness: 0.08 });
    const box = (w,h,d,material,x,y,z,cast=true) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
      mesh.position.set(x,y,z); mesh.castShadow = cast; mesh.receiveShadow = true; scene.add(mesh); return mesh;
    };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(500,500), groundMat);
    ground.rotation.x = -Math.PI/2; ground.position.y = -0.12; ground.receiveShadow = true; scene.add(ground);

    // Thai town street, sidewalks, canal and market blocks.
    box(15,0.12,220,roadMat,0,0,-10,false);
    box(4,0.2,220,sidewalkMat,-9.5,0.02,-10,false);
    box(4,0.2,220,sidewalkMat,9.5,0.02,-10,false);
    for (let z=-112; z<100; z+=12) box(0.06,0.025,4,mat(0xf2eee0),0,0.08,z,false);
    box(32,0.15,20,sandMat,35,-0.02,24,false);
    box(34,0.5,30,waterMat,55,-0.3,35,false);
    box(9,0.12,22,sidewalkMat,18,0.04,25,false);

    const building = (x,z,w,d,h,color,roof=0x984b36) => {
      box(w,h,d,mat(color),x,h/2,z);
      box(w+0.6,0.35,d+0.6,mat(roof),x,h+0.17,z);
      for(let i=-1;i<=1;i++) {
        box(0.8,1.4,0.08,mat(0x263b4a),x+i*w*0.27,1.35,z-d/2-0.045,false);
        box(0.95,0.12,0.12,mat(0xe9d8b7),x+i*w*0.27,0.65,z-d/2-0.1,false);
      }
    };
    building(-17,-8,10,12,6,0xe8d9bb);
    building(-19,13,12,10,5,0xd8c5a0);
    building(20,-22,13,12,7,0xf0e5ce);
    building(21,0,11,10,5,0xd9c9aa);
    building(35,15,10,9,4,0xe7bd79);
    building(35,34,12,10,5,0xe8d9bb);

    // Small Thai-style market awnings and stalls.
    for(let i=0;i<5;i++) {
      const x=28+(i%3)*5, z=2+Math.floor(i/3)*6;
      box(3.8,1.8,3,mat(i%2?0xe7bd69:0x6b9d86),x,0.9,z);
      box(4.2,0.18,3.5,mat(i%2?0xb54d3d:0x315d77),x,1.95,z);
    }

    // Trees: low-poly trunks and layered foliage.
    const tree = (x,z,s=1) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.22*s,.34*s,2.1*s,6),mat(0x765034));
      trunk.position.set(x,1.05*s,z); trunk.castShadow=true; scene.add(trunk);
      for(let i=0;i<3;i++) {
        const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35*s-i*.12,1),mat(i===1?0x4d873e:0x5e9846));
        crown.position.set(x+(i-1)*.45*s,2.45*s+i*.25*s,z); crown.castShadow=true; scene.add(crown);
      }
    };
    [[-31,-28],[-29,28],[12,42],[47,-13],[48,48],[-5,54]].forEach(([x,z])=>tree(x,z,1.15));

    // Player avatar: pixel-inspired blocky 3D character.
    const player = new THREE.Group(); scene.add(player);
    const bodyMat=mat(0x247db5), skinMat=mat(0xe4b58d), darkMat=mat(0x202b38), hairMat=mat(0x30251f);
    const torso=new THREE.Mesh(new THREE.BoxGeometry(.78,1.05,.42),bodyMat); torso.position.y=1.35; torso.castShadow=true; player.add(torso);
    const head=new THREE.Mesh(new THREE.BoxGeometry(.55,.58,.52),skinMat); head.position.y=2.18; head.castShadow=true; player.add(head);
    const hair=new THREE.Mesh(new THREE.BoxGeometry(.59,.2,.56),hairMat); hair.position.set(0,2.53,0); player.add(hair);
    const legs=[];
    for(const x of [-.22,.22]) { const leg=new THREE.Mesh(new THREE.BoxGeometry(.25,.75,.3),darkMat); leg.position.set(x,.48,0); leg.castShadow=true; player.add(leg); legs.push(leg); }
    const arms=[];
    for(const x of [-.52,.52]) { const arm=new THREE.Mesh(new THREE.BoxGeometry(.22,.78,.25),skinMat); arm.position.set(x,1.35,0); arm.castShadow=true; player.add(arm); arms.push(arm); }
    player.position.set(0,0,8);

    // Collision blockers around building footprints.
    const blockers=[[-17,-8,11,13],[-19,13,13,11],[20,-22,14,13],[21,0,12,11],[35,15,11,10],[35,34,13,11]];
    const cameraTarget=new THREE.Vector3();
    let yaw=0, pitch=0.22, frame=0, previous=performance.now(), animation=0;
    const onCameraDrag=(event)=>{yaw-=event.detail.dx*0.006;pitch=THREE.MathUtils.clamp(pitch-event.detail.dy*0.004,-0.12,0.72);};
    window.addEventListener('game-camera-drag',onCameraDrag);
    const clock=new THREE.Clock();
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
    <footer className="bottom-hud"><span>WASD / จอย: เคลื่อนที่</span><span>ลากหน้าจอ: หมุนกล้อง</span><span>BUILD 0.1.0 • TPS CORE</span></footer>
  </main>;
}

createRoot(document.getElementById('root')).render(<Game />);
