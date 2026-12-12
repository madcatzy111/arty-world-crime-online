import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createFreshWorld} from './freshWorld.js';
import {CATALOG,WORLD_BUILDER_GLB_PATHS} from './worldBuilder.js';
import './engine.css';

const MODEL_ROOT=import.meta.env.BASE_URL+'assets/models/';
const categoryOptions=[
  ['all','ทั้งหมด'],['road','ถนน / ผังเมือง'],['home','ที่อยู่อาศัย'],['shop','ร้านค้า / ตลาด'],
  ['service','หน่วยงาน / บริการ'],['factory','อุตสาหกรรม'],['green','สวน / ธรรมชาติ'],['vehicle','ยานพาหนะ'],['bridge','สะพาน / ทางยกระดับ']
];
const icons={road:'▰',sidewalk:'▱',speedbump:'⌁',grass:'▧',shrub:'♣',plaza:'▦',parking:'P',fence:'║',water:'≈',bridge:'⌁',house:'⌂',townhouse:'⌂',shop:'▣',seven:'▤',bigc:'▤',lotus:'▤',goldshop:'◆',phone:'▣',laundry:'▣',restaurant:'♨',apartment:'▥',tower:'▥',factory:'▤',warehouse:'▤',gasstation:'⛽',hospital:'✚',police:'✦',park:'♧',playground:'⚽',sport:'⚽',pool:'▱',canal:'≈',streetlight:'☼',tree:'♣',clothing:'▣',barber:'✂',gunshop:'▣',autoshop:'⚙',spraybooth:'▤',dealer:'▤',freshmarket:'▥',foodcart:'▣',mall:'▥',department:'▥',fastFood:'♨',busStation:'▥',metroStation:'▰',train:'▰',tuktuk:'▣',bus:'▣',busStop:'▥',flyover:'⌁',sedan:'▰',pickup:'▰',motorcycle:'◢',taxi:'▰',school:'▤',carwash:'▥',sportsfield:'⚽'};
const labels={road:'ถนนเมือง',sidewalk:'ฟุตบาท',speedbump:'ลูกระนาด',grass:'พื้นหญ้า',shrub:'พุ่มไม้',plaza:'ลานเมือง',parking:'ลานจอดรถ',fence:'รั้ว',water:'บ่อน้ำ',bridge:'สะพานคลอง',house:'บ้านไทย',townhouse:'ตึกแถว',shop:'ร้านค้าชุมชน',seven:'ร้านสะดวกซื้อ',bigc:'ไฮเปอร์มาร์เก็ต',lotus:'ซูเปอร์มาร์เก็ต',goldshop:'ร้านทอง',phone:'ร้านมือถือ',laundry:'ร้านซักอบรีด',restaurant:'ร้านอาหาร',apartment:'อพาร์ตเมนต์',tower:'อาคารสำนักงาน',factory:'โรงงาน',warehouse:'คลังสินค้า',gasstation:'ปั๊มน้ำมัน',hospital:'โรงพยาบาล',police:'สถานีตำรวจ',park:'สวนสาธารณะ',playground:'สนามเด็กเล่น',sport:'สนามกีฬา',pool:'สระว่ายน้ำ',canal:'คลอง',streetlight:'เสาไฟถนน',tree:'ต้นไม้',clothing:'ร้านเสื้อผ้า',barber:'ร้านตัดผม',gunshop:'ร้านอุปกรณ์เกม',autoshop:'อู่ซ่อมรถ',spraybooth:'ศูนย์พ่นสี',dealer:'โชว์รูมรถ',freshmarket:'ตลาดสด',foodcart:'รถเข็นอาหาร',mall:'ห้างสรรพสินค้า',department:'ห้างดีพาร์ตเมนต์',fastFood:'ร้านฟาสต์ฟู้ด',busStation:'สถานีรถเมล์',metroStation:'สถานีรถไฟฟ้า',train:'ตู้รถไฟฟ้า',tuktuk:'รถตุ๊กตุ๊ก',bus:'รถเมล์',busStop:'ศาลารถเมล์',flyover:'ทางยกระดับ',sedan:'รถเก๋ง',pickup:'รถกระบะ',motorcycle:'มอเตอร์ไซค์',taxi:'แท็กซี่',school:'โรงเรียน',carwash:'ศูนย์ล้างรถ',sportsfield:'สนามกีฬา / อัฒจันทร์'};
const surfaceColors=[['คอนกรีต',0xbab9ae],['ปูนอ่อน',0xd7d0c1],['อิฐแดง',0x9a5540],['กระจกฟ้า',0x76b5c8],['เขียวสวน',0x6b9461],['น้ำเงิน',0x527eaa],['เหลืองทราย',0xc7a766],['เทาเข้ม',0x505b63],['ขาว',0xf0ede4]];

const glbThumbCache=new Map();
let glbThumbQueue=Promise.resolve();
let glbThumbRenderer=null,glbThumbScene=null,glbThumbCamera=null;
function ensureThumbRenderer(){
  if(glbThumbRenderer)return;
  const canvas=document.createElement('canvas');
  glbThumbRenderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
  glbThumbRenderer.setPixelRatio(1);glbThumbRenderer.setSize(152,72,false);
  glbThumbRenderer.outputColorSpace=THREE.SRGBColorSpace;
  glbThumbRenderer.toneMapping=THREE.ACESFilmicToneMapping;
  glbThumbRenderer.toneMappingExposure=1.1;
  glbThumbScene=new THREE.Scene();glbThumbScene.background=new THREE.Color(0x14232e);
  glbThumbCamera=new THREE.PerspectiveCamera(38,152/72,.01,800);
  glbThumbCamera.position.set(3.1,2.15,3.8);
  glbThumbScene.add(new THREE.HemisphereLight(0xc9eaff,0x26313a,2.1));
  const light=new THREE.DirectionalLight(0xffe7c8,2.6);light.position.set(4,8,5);glbThumbScene.add(light);
  const fill=new THREE.DirectionalLight(0x62bce8,1.1);fill.position.set(-5,3,-4);glbThumbScene.add(fill);
}
function requestGlbThumbnail(path){
  if(!path)return Promise.resolve(null);
  if(glbThumbCache.has(path))return Promise.resolve(glbThumbCache.get(path));
  const task=glbThumbQueue.then(()=>new Promise(resolve=>{
    if(glbThumbCache.has(path)){resolve(glbThumbCache.get(path));return;}
    try{
      ensureThumbRenderer();
      const loader=new GLTFLoader();
      loader.load(MODEL_ROOT+path,gltf=>{
        const model=gltf.scene;
        const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
        const longest=Math.max(size.x,size.y,size.z)||1;
        model.position.set(-center.x,-bounds.min.y,-center.z);model.scale.setScalar(2.0/longest);model.rotation.y=.58;
        glbThumbScene.add(model);
        glbThumbRenderer.render(glbThumbScene,glbThumbCamera);
        let imageUrl=null;
        try{imageUrl=glbThumbRenderer.domElement.toDataURL('image/jpeg',.78);}catch{}
        glbThumbScene.remove(model);
        model.traverse(node=>{
          if(node.geometry)node.geometry.dispose();
          if(node.material)for(const material of Array.isArray(node.material)?node.material:[node.material]){
            for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])material[key]?.dispose?.();
            material.dispose();
          }
        });
        if(imageUrl)glbThumbCache.set(path,imageUrl);
        resolve(imageUrl);
      },undefined,()=>resolve(null));
    }catch(error){console.warn('[Artygame Engine] GLB thumbnail skipped:',path,error);resolve(null);}
  }));
  glbThumbQueue=task.catch(()=>null);
  return task;
}
function AssetCard({type,definition,selected,onChoose}){
  const ref=useRef(null),[image,setImage]=useState(null);
  const path=WORLD_BUILDER_GLB_PATHS[type];
  useEffect(()=>{
    if(!path||!ref.current)return;
    let active=true,observer=null;
    const load=()=>{requestGlbThumbnail(path).then(url=>{if(active&&url)setImage(url);});};
    if(typeof IntersectionObserver==='undefined')load();
    else{
      observer=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();load();}
      },{root:document.querySelector('.asset-grid'),rootMargin:'90px'});
      observer.observe(ref.current);
    }
    return()=>{active=false;observer?.disconnect();};
  },[path]);
  return <button ref={ref} className={'asset-card '+(selected?'selected':'')} onClick={()=>onChoose(type)}>
    <span className="asset-card-art">{image?<img src={image} alt={labels[type]||definition.label||type}/>:<b>{icons[type]||'◇'}</b>}{path&&<i>GLB</i>}</span>
    <span className="asset-card-name">{labels[type]||definition.label||type}</span>
    <small>{path?'3D MODEL • GLB':'ENGINE PREFAB'}</small>
  </button>;
}

function sendTransform(detail){window.dispatchEvent(new CustomEvent('game-builder-transform',{detail}));}
function AssetPreview({type,label}){
  const canvasRef=useRef(null),[state,setState]=useState('loading');
  const path=WORLD_BUILDER_GLB_PATHS[type];
  useEffect(()=>{
    const canvas=canvasRef.current;
    if(!canvas)return;
    if(!path){setState('procedural');return;}
    let renderer=null,frame=0,model=null,cancelled=false;
    const scene=new THREE.Scene();scene.background=new THREE.Color(0x101d29);
    const camera=new THREE.PerspectiveCamera(34,320/178,.01,500);
    camera.position.set(3.6,2.6,4.2);
    scene.add(new THREE.HemisphereLight(0xccecff,0x29313a,2.05));
    const key=new THREE.DirectionalLight(0xffe4ba,2.5);key.position.set(4,7,5);scene.add(key);
    const fill=new THREE.DirectionalLight(0x75bce5,1.05);fill.position.set(-4,3,-3);scene.add(fill);
    try{
      renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));renderer.setSize(320,178,false);
      renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
    }catch(error){setState('unavailable');return;}
    const loader=new GLTFLoader();
    loader.load(MODEL_ROOT+path,gltf=>{
      if(cancelled)return;
      model=gltf.scene;
      const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      const longest=Math.max(size.x,size.y,size.z)||1;
      model.position.set(-center.x,-bounds.min.y,-center.z);model.scale.setScalar(2.0/longest);
      scene.add(model);setState('ready');
      const render=()=>{if(cancelled)return;frame=requestAnimationFrame(render);model.rotation.y+=.0025;renderer.render(scene,camera);};
      render();
    },undefined,()=>{if(!cancelled)setState('unavailable');});
    return()=>{cancelled=true;if(frame)cancelAnimationFrame(frame);if(model){model.traverse(node=>{if(node.geometry)node.geometry.dispose();if(node.material)for(const mat of Array.isArray(node.material)?node.material:[node.material])mat.dispose();});}if(renderer)renderer.dispose();};
  },[path]);
  return <div className="asset-preview"><canvas ref={canvasRef}/>{state==='loading'&&<span>กำลังโหลดโมเดล GLB…</span>}{state==='procedural'&&<span>โมเดลสร้างจาก Geometry ของ Engine</span>}{state==='unavailable'&&<span>ไม่มีไฟล์ GLB ใน build นี้ • ใช้โมเดลสำรอง</span>}<b>{label}</b></div>;
}
function EngineApp(){
  const hostRef=useRef(null),fileRef=useRef(null);
  const [category,setCategory]=useState('all'),[search,setSearch]=useState(''),[tab,setTab]=useState('assets');
  const [selectedType,setSelectedType]=useState('house'),[selection,setSelection]=useState(null),[view,setView]=useState('orbit');
  const [catalogOpen,setCatalogOpen]=useState(true),[inspectorOpen,setInspectorOpen]=useState(false);
  const [navigationMode,setNavigationMode]=useState(false),[snapEnabled,setSnapEnabled]=useState(true),[gridEnabled,setGridEnabled]=useState(true);
  const [notice,setNotice]=useState('เลือกโมเดลจากคลัง แล้วแตะพื้นเมืองเพื่อวาง • ใช้ปุ่มมือเพื่อหมุนกล้องรอบเมือง');
  const [savedCount,setSavedCount]=useState(0),[engineReady,setEngineReady]=useState(false);
  const items=useMemo(()=>Object.entries(CATALOG).filter(([type,def])=>{
    const text=(type+' '+(labels[type]||def.label||'')+' '+(def.kind||'')).toLowerCase();
    const categoryMatch=category==='all'||(category==='road'&&['road','water','light','street'].includes(def.kind))||(category==='home'&&['home','tower'].includes(def.kind))||(category==='shop'&&['shop','market','street'].includes(def.kind))||(category==='service'&&def.kind==='service')||(category==='factory'&&def.kind==='factory')||(category==='green'&&def.kind==='green')||(category==='bridge'&&def.kind==='bridge')||(category==='vehicle'&&def.kind==='vehicle');
    return categoryMatch&&text.includes(search.toLowerCase());
  }),[category,search]);
  const selectedDefinition=CATALOG[selectedType]||CATALOG.house;
  const selectedPath=WORLD_BUILDER_GLB_PATHS[selectedType];
  const updateSaved=()=>{
    try{const data=JSON.parse(localStorage.getItem('arty-world-builder-v3')||'{}');setSavedCount(Array.isArray(data.items)?data.items.length:0);}catch{setSavedCount(0);}
  };
  useEffect(()=>{
    const host=hostRef.current;if(!host)return;
    let cleanup=null;
    try{
      cleanup=createFreshWorld(host);
      window.dispatchEvent(new CustomEvent('game-builder-view',{detail:{mode:'orbit',topDown:false}}));
      window.dispatchEvent(new CustomEvent('game-builder-navigation-mode',{detail:{active:false}}));
      window.dispatchEvent(new CustomEvent('game-builder-snap',{detail:{enabled:true}}));
      window.dispatchEvent(new CustomEvent('game-builder-grid',{detail:{enabled:true}}));
      window.dispatchEvent(new CustomEvent('game-builder-mode',{detail:{active:true}}));
      setEngineReady(true);
    }catch(error){setNotice('เปิดฉาก Engine ไม่สำเร็จ: '+(error?.message||error));}
    const onSelection=event=>{setSelection(event.detail||null);if(event.detail)setInspectorOpen(true);};
    const blockGameKeys=event=>{
      const key=String(event.key||'').toLowerCase();
      if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift','e','f','r','q'].includes(key)){
        event.preventDefault();event.stopImmediatePropagation();
      }
    };
    window.addEventListener('game-builder-selection',onSelection);
    window.addEventListener('keydown',blockGameKeys,true);
    updateSaved();
    const timer=window.setInterval(updateSaved,1500);
    return()=>{
      window.clearInterval(timer);window.removeEventListener('game-builder-selection',onSelection);
      window.removeEventListener('keydown',blockGameKeys,true);
      window.dispatchEvent(new CustomEvent('game-builder-mode',{detail:{active:false}}));
      if(cleanup)cleanup();
    };
  },[]);
  const choose=type=>{
    setSelectedType(type);setNavigationMode(false);
    window.dispatchEvent(new CustomEvent('game-builder-navigation-mode',{detail:{active:false}}));
    window.dispatchEvent(new CustomEvent('game-builder-select',{detail:{type}}));
    setNotice('เลือก '+(labels[type]||CATALOG[type]?.label||type)+' แล้ว • แตะตำแหน่งบนเมืองเพื่อวาง');
    if(window.matchMedia('(max-width: 760px)').matches)setCatalogOpen(false);
  };
  const save=()=>{
    window.dispatchEvent(new Event('game-builder-save'));
    updateSaved();setNotice('บันทึกแผนผังเมืองในอุปกรณ์นี้แล้ว');
  };
  const changeView=next=>{
    setView(next);
    window.dispatchEvent(new CustomEvent('game-builder-view',{detail:{mode:next,topDown:next==='top'}}));
    setNotice(next==='orbit'?'มุมมอง 3D • ใช้ปุ่มมือแล้วลากเพื่อหมุนรอบเมือง':'มุมมองแผนที่จากด้านบน • ลากเพื่อเลื่อนดูเมือง');
  };
  const setNavigation=active=>{
    setNavigationMode(active);
    window.dispatchEvent(new CustomEvent('game-builder-navigation-mode',{detail:{active}}));
    setNotice(active?(view==='orbit'?'โหมดหมุนกล้อง • ลากเพื่อหมุนรอบเมือง / คลิกกลางหรือขวาเพื่อเลื่อน':'โหมดเลื่อนแผนที่ • ลากเพื่อเลื่อนเมือง'):'โหมดเลือกและวางวัตถุ');
  };
  const setSnap=enabled=>{
    setSnapEnabled(enabled);
    window.dispatchEvent(new CustomEvent('game-builder-snap',{detail:{enabled}}));
  };
  const setGrid=enabled=>{
    setGridEnabled(enabled);
    window.dispatchEvent(new CustomEvent('game-builder-grid',{detail:{enabled}}));
  };
  const camera=action=>window.dispatchEvent(new CustomEvent('game-builder-camera',{detail:{action}}));
  const importMap=async event=>{
    const file=event.target.files?.[0];if(!file)return;
    try{const data=JSON.parse(await file.text());window.dispatchEvent(new CustomEvent('game-builder-import',{detail:data}));setNotice('นำเข้าแผนที่ '+file.name+' แล้ว');}
    catch{setNotice('ไฟล์ JSON ไม่ถูกต้อง');}
    event.target.value='';updateSaved();
  };
  const exportMap=()=>{window.dispatchEvent(new Event('game-builder-export'));setNotice('ส่งออกไฟล์ arty-world-map.json แล้ว');};
  const applySurface=(color,roughness,metalness)=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setSurface',color:color??selection?.surfaceColor??0xffffff,roughness:roughness??selection?.surfaceRoughness??.62,metalness:metalness??selection?.surfaceMetalness??.12}}));
  const editNumber=(axis,value)=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setPosition',axis,value}}));
  return <main className="engine-shell">
    <header className="engine-topbar">
      <div className="engine-brand">
        <span className="engine-logo">A</span>
        <div><b>ARTYGAME ENGINE</b><small>WORLD STUDIO • KHEHA BANG PHLI</small></div>
      </div>
      <div className="engine-top-actions">
        <button className="top-action" onClick={()=>setCatalogOpen(v=>!v)} aria-pressed={catalogOpen}>▦ <span>คลังโมเดล</span></button>
        <button className="top-action" onClick={()=>setInspectorOpen(v=>!v)} aria-pressed={inspectorOpen}>☷ <span>คุณสมบัติ</span></button>
        <span className="engine-live"><i/> {engineReady?'WORLD READY':'STARTING'}</span>
        <button className="top-action primary" onClick={save}>💾 <span>บันทึก</span></button>
        <button className="top-action" onClick={exportMap}>⇩ <span>ส่งออก</span></button>
        <button className="top-action" onClick={()=>fileRef.current?.click()}>⇧ <span>นำเข้า</span></button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={importMap}/>
        <button className="top-action play" onClick={()=>window.location.assign(import.meta.env.BASE_URL)}>▶ <span>เล่นเกม</span></button>
        <button className="top-action exit" onClick={()=>window.location.assign(import.meta.env.BASE_URL)} aria-label="ออกจาก Engine">✕</button>
      </div>
    </header>
    <nav className="engine-toolstrip" aria-label="เครื่องมือสร้างเมือง">
      <div className="tool-group">
        <button className={!navigationMode?'tool active':'tool'} onClick={()=>setNavigation(false)} title="เลือกและวางวัตถุ">↖ <span>เลือก / วาง</span></button>
        <button className={navigationMode?'tool active':'tool'} onClick={()=>setNavigation(true)} title="ลากเพื่อหมุนหรือเลื่อนกล้อง">✋ <span>หมุน / เลื่อน</span></button>
      </div>
      <i className="tool-divider"/>
      <div className="tool-group">
        <button className={view==='orbit'?'tool active':'tool'} onClick={()=>changeView('orbit')}>◈ <span>มุมมอง 3D</span></button>
        <button className={view==='top'?'tool active':'tool'} onClick={()=>changeView('top')}>▦ <span>มุมมองแผนที่</span></button>
      </div>
      <i className="tool-divider"/>
      <div className="tool-group camera-tools">
        <button className="tool icon-only" onClick={()=>camera('zoomOut')} title="ซูมออก">－</button>
        <button className="tool icon-only" onClick={()=>camera('zoomIn')} title="ซูมเข้า">＋</button>
        {view==='orbit'&&<>
          <button className="tool icon-only" onClick={()=>camera('rotateLeft')} title="หมุนกล้องซ้าย">↶</button>
          <button className="tool icon-only" onClick={()=>camera('rotateRight')} title="หมุนกล้องขวา">↷</button>
        </>}
        <button className="tool" onClick={()=>camera('reset')}>⌖ <span>จัดกล้องใหม่</span></button>
      </div>
      <i className="tool-divider optional-divider"/>
      <div className="tool-group optional-tools">
        <button className={snapEnabled?'tool active':'tool'} onClick={()=>setSnap(!snapEnabled)} title="เปิด/ปิดการจัดตำแหน่งตามกริด">▦ <span>{snapEnabled?'Snap 2m':'วางอิสระ'}</span></button>
        <button className={gridEnabled?'tool active':'tool'} onClick={()=>setGrid(!gridEnabled)} title="แสดง/ซ่อนเส้นกริด">⌗ <span>Grid</span></button>
      </div>
      <div className="toolstrip-spacer"/>
      {selection&&<button className="tool selection-chip" onClick={()=>setInspectorOpen(v=>!v)}>เลือกอยู่: {selection.label}</button>}
    </nav>
    <section className="engine-workspace">
      <div className="engine-viewport" ref={hostRef}>
        <div className="viewport-corner"><b>WORLD VIEWPORT</b><span>{view==='orbit'?'PERSPECTIVE • ORBIT CAMERA':'TOP VIEW • CITY GRID'}</span></div>
        <div className="viewport-guide">
          <b>{navigationMode?'NAVIGATION MODE':'BUILD MODE'}</b>
          <span>{view==='orbit'?'3D: มือ + ลากเพื่อหมุนรอบเมือง • คลิกขวาเพื่อหมุน • ล้อเมาส์เพื่อซูม':'MAP: มือ + ลาก หรือคลิกขวาเพื่อเลื่อน • ล้อเมาส์เพื่อซูม'}</span>
          <small>{snapEnabled?'วางตามกริด 2 เมตร':'วางตำแหน่งได้อย่างอิสระ'} • {savedCount} วัตถุในแผนผัง</small>
        </div>
        <div className="viewport-camera-pad">
          <button onClick={()=>camera('zoomIn')} aria-label="ซูมเข้า">＋</button>
          <button onClick={()=>camera('zoomOut')} aria-label="ซูมออก">－</button>
          {view==='orbit'&&<><button onClick={()=>camera('rotateLeft')} aria-label="หมุนซ้าย">↶</button><button onClick={()=>camera('rotateRight')} aria-label="หมุนขวา">↷</button></>}
          <button onClick={()=>camera('reset')} aria-label="จัดกล้องใหม่">⌖</button>
        </div>
        {catalogOpen&&<aside className="engine-drawer engine-catalog panel">
          <div className="drawer-heading">
            <div><small>ASSET LIBRARY</small><b>คลังโมเดลและสิ่งก่อสร้าง</b><span>{items.length} รายการที่ค้นหาได้</span></div>
            <button className="drawer-close" onClick={()=>setCatalogOpen(false)} aria-label="ปิดคลังโมเดล">✕</button>
          </div>
          <div className="engine-tabs"><button className={tab==='assets'?'active':''} onClick={()=>setTab('assets')}>โมเดล / Assets</button><button className={tab==='ai'?'active':''} onClick={()=>setTab('ai')}>AI & Character</button></div>
          {tab==='assets'?<>
            <input className="asset-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="ค้นหาบ้าน ถนน ต้นไม้ รถ..."/>
            <div className="asset-categories">{categoryOptions.map(([id,label])=><button key={id} className={category===id?'active':''} onClick={()=>setCategory(id)}>{label}</button>)}</div>
            <div className="asset-grid">{items.map(([type,definition])=><AssetCard key={type} type={type} definition={definition} selected={selectedType===type} onChoose={choose}/>)}</div>
            <div className="asset-drawer-tip">เลือกโมเดล แล้วแตะบนเมืองเพื่อวาง • ลากวัตถุเพื่อย้ายตำแหน่ง</div>
          </>:<div className="ai-tools">
            <div className="ai-tools-title">สร้างตัวละครและโมเดล 3D ด้วย AI</div>
            <p>สร้างโมเดลจากภาพหรือข้อความบนเครื่อง PC แล้วส่งออกเป็น GLB เพื่อนำเข้า Blender และตรวจสอบ skeleton/animation ก่อนนำเข้าเกม</p>
            <a href="https://github.com/Bingeljell/image-to-3dlab" target="_blank" rel="noreferrer"><b>AssetFurnace / Image-to-3D Lab ↗</b><small>Apache-2.0 สำหรับตัวโปรแกรม • ตรวจ license ของ model weights แยกทุก backend</small></a>
            <a href="https://github.com/yoslo59/TRELLIS-Studio" target="_blank" rel="noreferrer"><b>TRELLIS Studio ↗</b><small>MIT สำหรับแอป • image-to-3D, rigging, animation และ PBR export</small></a>
            <a href="https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1" target="_blank" rel="noreferrer"><b>Hunyuan3D 2.1 ↗</b><small>สร้างโมเดล PBR จากภาพ • ใช้ Tencent Community License และมีข้อจำกัดการใช้งาน</small></a>
            <div className="ai-note">โมเดลที่ได้ต้องตรวจ topology, scale, UV, skeleton, skin weights และ animation clips ก่อนใช้จริง</div>
            <div className="ai-tools-title">Animation / Rig Workflow</div>
            <ol><li>นำ GLB เข้า Blender แล้วตรวจ Armature และชื่อกระดูก</li><li>ใช้ Rigify หรือ UniRig เพื่อจัด Rig จากนั้น Weight Paint</li><li>สร้าง Idle / Walk / Run / Jump / Aim / Ride เป็น Action แยกกัน</li><li>ส่งออก GLB พร้อม Animation Clips และทดสอบในเกม</li></ol>
          </div>}
        </aside>}
        {inspectorOpen&&<aside className="engine-drawer engine-inspector panel">
          <div className="drawer-heading">
            <div><small>OBJECT INSPECTOR</small><b>คุณสมบัติวัตถุ</b><span>{selection?'แก้ไขตำแหน่งและวัสดุ':'เลือกวัตถุในเมืองเพื่อแก้ไข'}</span></div>
            <button className="drawer-close" onClick={()=>setInspectorOpen(false)} aria-label="ปิดคุณสมบัติ">✕</button>
          </div>
          <AssetPreview type={selectedType} label={labels[selectedType]||selectedDefinition.label||selectedType}/>
          <div className="inspector-selected"><small>ACTIVE ASSET</small><b>{labels[selectedType]||selectedDefinition.label||selectedType}</b><span>{selectedPath?'GLB • '+selectedPath:'Procedural Engine Prefab'}</span></div>
          {selection?<div className="inspector-fields">
            <div className="inspector-object-title"><b>{selection.label}</b><small>ตำแหน่งในเมือง (เมตร)</small></div>
            <div className="numeric-grid">{['x','y','z'].map(axis=><label key={axis}>{axis.toUpperCase()}<input type="number" step={snapEnabled?2:0.1} value={Number(selection[axis]||0).toFixed(1)} onChange={e=>editNumber(axis,e.target.value)}/></label>)}</div>
            <label className="wide-field">ROTATION <input type="number" step="5" value={Math.round((selection.rotation||0)*180/Math.PI)} onChange={e=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setRotation',value:e.target.value}}))}/></label>
            <label className="wide-field">SCALE <input type="number" step="0.05" min=".25" max="8" value={Number(selection.scale||1).toFixed(2)} onChange={e=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setScale',value:e.target.value}}))}/></label>
            <div className="inspector-actions"><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'duplicate'}}))}>▣ สำเนา</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'reset'}}))}>⟲ รีเซ็ต</button><button className="danger" onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'delete'}}))}>⌫ ลบวัตถุ</button></div>
            <div className="inspector-section-title">SURFACE / PBR MATERIAL</div>
            <div className="surface-swatches">{surfaceColors.map(([name,color])=><button key={name} title={name} style={{background:'#'+color.toString(16).padStart(6,'0')}} onClick={()=>applySurface(color,.62,.12)}/>)}</div>
            <small className="surface-caption">เลือกสีวัสดุและการตอบสนองแสงของวัตถุ</small>
            <label className="range-field">ROUGHNESS <input type="range" min=".08" max="1" step=".02" defaultValue={selection.surfaceRoughness??.62} onChange={e=>applySurface(undefined,Number(e.target.value),undefined)}/></label>
            <label className="range-field">METALNESS <input type="range" min="0" max="1" step=".02" defaultValue={selection.surfaceMetalness??.12} onChange={e=>applySurface(undefined,undefined,Number(e.target.value))}/></label>
          </div>:<div className="inspector-empty"><b>ยังไม่ได้เลือกวัตถุ</b><span>แตะโมเดลที่วางไว้ในเมือง หรือเลือก Asset แล้วแตะพื้นที่เมืองเพื่อสร้าง</span></div>}
          <div className="inspector-footer"><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'rotate',delta:-Math.PI/12}}))}>↺ 15°</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'rotate',delta:Math.PI/12}}))}>↻ 15°</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'scale',delta:.1}}))}>＋</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'scale',delta:-.1}}))}>－</button></div>
        </aside>}
      </div>
    </section>
    <footer className="engine-statusbar">
      <span className="status-led"/><b>{engineReady?'WORLD READY':'STARTING'}</b>
      <span>{view==='orbit'?'3D ORBIT':'TOP MAP'}</span><span>{navigationMode?'NAVIGATION':'EDIT MODE'}</span><span>OBJECTS: {savedCount}</span>
      <span className="status-message">{notice}</span>
      <button onClick={()=>setCatalogOpen(v=>!v)}>ASSETS</button><button onClick={()=>setInspectorOpen(v=>!v)}>INSPECTOR</button>
    </footer>
  </main>;
}
createRoot(document.getElementById('root')).render(<EngineApp/>);
