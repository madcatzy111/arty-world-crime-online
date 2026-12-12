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
  const [selectedType,setSelectedType]=useState('house'),[selection,setSelection]=useState(null),[view,setView]=useState('top');
  const [notice,setNotice]=useState('Engine พร้อมใช้งาน • แตะโมเดลในคลัง แล้วแตะพื้นเมืองเพื่อวาง');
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
      window.dispatchEvent(new CustomEvent('game-builder-view',{detail:{topDown:true}}));
      window.dispatchEvent(new CustomEvent('game-builder-mode',{detail:{active:true}}));
      setEngineReady(true);
    }catch(error){setNotice('เปิดฉาก Engine ไม่สำเร็จ: '+(error?.message||error));}
    const onSelection=event=>setSelection(event.detail||null);
    const blockGameKeys=event=>{
      const key=String(event.key||'').toLowerCase();
      if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift','e','f','r','q'].includes(key)){
        event.preventDefault();event.stopImmediatePropagation();
      }
    };
    window.addEventListener('game-builder-selection',onSelection);
    window.addEventListener('keydown',blockGameKeys,true);
    updateSaved();
    const timer=window.setInterval(updateSaved,1300);
    return()=>{
      window.clearInterval(timer);window.removeEventListener('game-builder-selection',onSelection);
      window.removeEventListener('keydown',blockGameKeys,true);
      window.dispatchEvent(new CustomEvent('game-builder-mode',{detail:{active:false}}));
      if(cleanup)cleanup();
    };
  },[]);
  const choose=type=>{
    setSelectedType(type);
    window.dispatchEvent(new CustomEvent('game-builder-select',{detail:{type}}));
    setNotice('เลือก '+(labels[type]||CATALOG[type]?.label||type)+' แล้ว • แตะตำแหน่งบนเมืองเพื่อวาง');
  };
  const save=()=>{
    window.dispatchEvent(new Event('game-builder-save'));
    updateSaved();setNotice('บันทึกแผนผังเมืองในอุปกรณ์นี้แล้ว');
  };
  const changeView=next=>{
    setView(next);window.dispatchEvent(new CustomEvent('game-builder-view',{detail:{topDown:next==='top'}}));
  };
  const importMap=async event=>{
    const file=event.target.files?.[0];if(!file)return;
    try{const data=JSON.parse(await file.text());window.dispatchEvent(new CustomEvent('game-builder-import',{detail:data}));setNotice('นำเข้าแผนที่ '+file.name+' แล้ว');}
    catch{setNotice('ไฟล์ JSON ไม่ถูกต้อง');}
    event.target.value='';updateSaved();
  };
  const exportMap=()=>{window.dispatchEvent(new Event('game-builder-export'));setNotice('ส่งออกไฟล์ arty-world-map.json แล้ว');};
  const applySurface=(color,roughness,metalness)=>sendTransform({action:'setSurface',color:color??selection?.surfaceColor??0xffffff,roughness:roughness??selection?.surfaceRoughness??.62,metalness:metalness??selection?.surfaceMetalness??.12});
  const editNumber=(axis,value)=>sendTransform({action:'setPosition',axis,value});
  return <main className="engine-shell">
    <div className="engine-toolbar">
      <div className="engine-brand"><span className="engine-logo">A</span><div><b>ARTYGAME ENGINE</b><small>WORLD EDITOR • KHEHA BANG PHLI</small></div></div>
      <div className="engine-toolbar-group">
        <button className={view==='top'?'active':''} onClick={()=>changeView('top')}>▦ MAP</button>
        <button className={view==='3d'?'active':''} onClick={()=>changeView('3d')}>◈ 3D</button>
        <button onClick={()=>window.dispatchEvent(new Event('game-builder-reset-view'))}>⌖ CENTER</button>
        <button onClick={save}>💾 SAVE</button>
        <button onClick={exportMap}>⇩ EXPORT</button>
        <button onClick={()=>fileRef.current?.click()}>⇧ IMPORT</button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={importMap}/>
      </div>
      <div className="engine-toolbar-end"><span className="engine-live"><i/> {engineReady?'WORLD READY':'STARTING'}</span><button className="engine-play" onClick={()=>window.location.assign(import.meta.env.BASE_URL)}>▶ PLAY</button><button className="engine-exit" onClick={()=>window.location.assign(import.meta.env.BASE_URL)}>✕</button></div>
    </div>
    <div className="engine-layout">
      <aside className="engine-catalog panel">
        <div className="panel-heading"><div><small>ASSET BROWSER</small><b>คลังวัตถุเมือง</b></div><span>{items.length} ITEMS</span></div>
        <div className="engine-tabs"><button className={tab==='assets'?'active':''} onClick={()=>setTab('assets')}>โมเดล / Assets</button><button className={tab==='ai'?'active':''} onClick={()=>setTab('ai')}>AI & Character</button></div>
        {tab==='assets'?<>
          <input className="asset-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="ค้นหาบ้าน ถนน โมเดล…"/>
          <div className="asset-categories">{categoryOptions.map(([id,label])=><button key={id} className={category===id?'active':''} onClick={()=>setCategory(id)}>{label}</button>)}</div>
          <div className="asset-grid">{items.map(([type,definition])=><AssetCard key={type} type={type} definition={definition} selected={selectedType===type} onChoose={choose}/>)}</div>
        </>:<div className="ai-tools">
          <div className="ai-tools-title">สร้างตัวละครและโมเดล 3D ด้วย AI</div>
          <p>สร้างโมเดลจากภาพหรือข้อความบนเครื่อง PC แล้วส่งออกเป็น GLB เพื่อนำเข้า Blender และตรวจสอบ skeleton/animation ก่อนนำเข้าเกม</p>
          <a href="https://github.com/Bingeljell/image-to-3dlab" target="_blank" rel="noreferrer"><b>AssetFurnace / Image-to-3D Lab ↗</b><small>Apache-2.0 สำหรับตัวโปรแกรม • สร้างโมเดล rigged และ animation ได้ แต่ตรวจ license ของ model weights แยกทุก backend</small></a>
          <a href="https://github.com/yoslo59/TRELLIS-Studio" target="_blank" rel="noreferrer"><b>TRELLIS Studio ↗</b><small>MIT สำหรับแอป • image-to-3D, rigging, animation และ PBR export</small></a>
          <a href="https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1" target="_blank" rel="noreferrer"><b>Hunyuan3D 2.1 ↗</b><small>สร้างโมเดล PBR จากภาพ • ใช้ Tencent Community License ไม่ใช่ MIT และมีข้อจำกัดเขต/การใช้งาน</small></a>
          <div className="ai-note">แนะนำ PC ที่มี GPU NVIDIA สำหรับงานสร้างโมเดลหนัก ๆ • โมเดลที่ได้ต้องตรวจ topology, scale, UV, skeleton, skin weights และ clip ก่อนใช้จริง</div>
          <div className="ai-tools-title">Animation / Rig Workflow</div>
          <ol><li>นำ GLB เข้า Blender แล้วตรวจ Armature และชื่อกระดูก</li><li>ใช้ Rigify หรือ UniRig เพื่อจัด rig จากนั้น weight-paint และตรวจ deformation</li><li>สร้าง Idle / Walk / Run / Jump / Aim / Ride เป็น Action แยกกัน</li><li>ส่งออก glTF/GLB พร้อม animation clips และทดสอบกับ Three.js AnimationMixer</li></ol>
        </div>}
      </aside>
      <section className="engine-viewport-wrap">
        <div className="viewport-label"><b>WORLD VIEWPORT</b><span>คลิกเลือก • ลากวัตถุย้าย • หมุน/ซูมด้วยเมาส์</span></div>
        <div className="engine-viewport" ref={hostRef}/>
        <div className="viewport-hint"><b>SELECT / PLACE</b><span>เลือก Asset ด้านซ้าย แล้วแตะพื้นที่เมืองเพื่อวาง • แตะโมเดลที่มีอยู่เพื่อแก้ไข</span></div>
      </section>
      <aside className="engine-inspector panel">
        <div className="panel-heading"><div><small>OBJECT INSPECTOR</small><b>คุณสมบัติวัตถุ</b></div><span>{selection?'SELECTED':'READY'}</span></div>
        <AssetPreview type={selectedType} label={labels[selectedType]||selectedDefinition.label||selectedType}/>
        <div className="inspector-selected"><small>ACTIVE ASSET</small><b>{labels[selectedType]||selectedDefinition.label||selectedType}</b><span>{selectedPath?'GLB • '+selectedPath:'Procedural Engine Prefab'}</span></div>
        {selection?<div className="inspector-fields">
          <div className="inspector-object-title"><b>{selection.label}</b><small>ตำแหน่ง (เมตร)</small></div>
          <div className="numeric-grid">{['x','y','z'].map(axis=><label key={axis}>{axis.toUpperCase()}<input type="number" step="0.5" value={Number(selection[axis]||0).toFixed(1)} onChange={e=>editNumber(axis,e.target.value)}/></label>)}</div>
          <label className="wide-field">ROTATION <input type="number" step="1" value={Math.round((selection.rotation||0)*180/Math.PI)} onChange={e=>sendTransform({action:'setRotation',value:e.target.value})}/></label>
          <label className="wide-field">SCALE <input type="number" step="0.05" min=".25" max="8" value={Number(selection.scale||1).toFixed(2)} onChange={e=>sendTransform({action:'setScale',value:e.target.value})}/></label>
          <div className="inspector-actions"><button onClick={()=>sendTransform({action:'duplicate'})}>▣ สำเนา</button><button onClick={()=>sendTransform({action:'reset'})}>⟲ รีเซ็ต</button><button className="danger" onClick={()=>sendTransform({action:'delete'})}>⌫ ลบวัตถุ</button></div>
          <div className="inspector-section-title">SURFACE / PBR MATERIAL</div>
          <div className="surface-swatches">{surfaceColors.map(([name,color])=><button key={name} title={name} style={{background:'#'+color.toString(16).padStart(6,'0')}} onClick={()=>applySurface(color,.62,.12)}/>)}</div>
          <small className="surface-caption">เลือกสีวัสดุและการตอบสนองแสงสำหรับวัตถุที่เลือก</small>
          <label className="range-field">ROUGHNESS <input type="range" min=".08" max="1" step=".02" defaultValue=".62" onChange={e=>applySurface(undefined,Number(e.target.value),undefined)}/></label>
          <label className="range-field">METALNESS <input type="range" min="0" max="1" step=".02" defaultValue=".12" onChange={e=>applySurface(undefined,undefined,Number(e.target.value))}/></label>
        </div>:<div className="inspector-empty"><b>ยังไม่ได้เลือกวัตถุ</b><span>วางโมเดลจากคลัง หรือแตะอาคาร/ต้นไม้ในฉากเพื่อเปิดเครื่องมือปรับแต่ง</span></div>}
        <div className="inspector-footer"><button onClick={()=>sendTransform({action:'rotate',delta:-Math.PI/12})}>↺ 15°</button><button onClick={()=>sendTransform({action:'rotate',delta:Math.PI/12})}>↻ 15°</button><button onClick={()=>sendTransform({action:'scale',delta:.1})}>＋</button><button onClick={()=>sendTransform({action:'scale',delta:-.1})}>－</button></div>
      </aside>
    </div>
    <footer className="engine-statusbar"><span>ARTYGAME ENGINE • WORLD EDITOR</span><span>OBJECTS SAVED: {savedCount}</span><span>LOCAL SAVE • JSON EXPORT</span><span className="engine-toast">{notice}</span></footer>
  </main>;
}
createRoot(document.getElementById('root')).render(<EngineApp/>);
