import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { patchGLTFLoaderForAndroid10 } from './androidImageBitmapCompat.js';
import { clone as cloneSkinnedModel, retargetClip } from 'three/addons/utils/SkeletonUtils.js';
import './style.css';
// HUD and playable-character presentation restored from approved 3df0846e preview baseline.
import { createFreshWorld } from './freshWorld.js';
import { upgradeHeroPbrMaterials } from './heroPbr.js';
import { addVehicleContactShadow, enhanceVehicleMaterials } from './vehiclePresentation.js';
import { intersectsVehicleBounds, intersectsVehicleAabb } from './vehicleCollision.js';
import { isPedestrianAhead, isPedestrianInVehiclePath } from './pedestrianTraffic.js';
import { getTrafficSignalState } from './trafficRules.js';
import { increaseWantedLevel, getPolicePursuitSpeed, getPoliceResponseCount, isPoliceIntercepted } from './policeRules.js';
import { getWantedStatus } from './wantedHud.js';
import { getVehicleSteeringDelta, getVehicleCameraYaw } from './vehicleHandling.js';
import { getLocomotionTimeScale, getHeroBodyLean, getChairThrowPose, getHeroActionForInput, getWeaponJamPose, getKickPose, getThrowableReleaseState, getTwoHandAimPose, getFirearmLocomotionAction, resolveHeroBoneBindings, getPunchPose, getFirearmPose, getCrouchedWalkPose, getHeroGroundingCorrection } from './heroMotion.js';
import { resolveThrowableKind, getEquippedWeaponIdleAction } from './heroInteraction.js';

function BuilderThumbnail({ type }) {
  const colors = ({house:['#f0d3a0','#b77c4e','#9e493e'],shop:['#e9d8b8','#a56a42','#d49a48'],apartment:['#c9d7dc','#758b97','#506f80'],tower:['#c7d5db','#718994','#394f61'],supermarket:['#e8e4d9','#9caeae','#41647a'],hospital:['#e7eceb','#9aacab','#c54650'],police:['#dce6eb','#627d93','#244b70'],warehouse:['#c6c5b9','#818a85','#59666b'],gasstation:['#e8e7dc','#879795','#cf4a3f'],clothing:['#d9c7aa','#8b6d58','#9b4c62'],barber:['#d8e0e2','#627c89','#b18b4d'],gunshop:['#b7c1c2','#4c5a61','#28353d'],school:['#e7dfc9','#9caaab','#477a9a'],dealer:['#dce3e4','#718a91','#347caa'],autoshop:['#c7c7c0','#737e80','#d49a42'],spraybooth:['#cfd5d5','#7b8a8b','#d95c47'],freshmarket:['#dfd2b4','#9d754d','#4e8b60'],foodcart:['#e8d6a9','#b17c39','#4e765d']})[type] || ['#d7d7cd','#8c9694','#56656b'];
  const [front,side,roof]=colors;
  const height=type==='tower'?12:type==='apartment'?19:type==='warehouse'?30:type==='house'?38:type==='shop'?34:27;
  const isRoofed=type==='house'||type==='shop';
  return <svg className="builder-thumbnail" viewBox="0 0 110 84" role="img" aria-label={'ภาพตัวอย่าง '+type}>
    <defs><linearGradient id="builder-floor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#345568"/><stop offset="1" stopColor="#142735"/></linearGradient><linearGradient id="builder-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d8f7ff"/><stop offset="1" stopColor="#5595a8"/></linearGradient></defs>
    <ellipse cx="55" cy="70" rx="34" ry="8" fill="#000" opacity=".25"/>
    <path d="M7 54 52 80 103 51 58 25Z" fill="url(#builder-floor)" stroke="#80a9b4" strokeOpacity=".35"/>
    {type==='road' && <><path d="M11 54 54 78 99 52 56 28Z" fill="#343e45" stroke="#77878b"/><path d="m18 53 8-5 42 23-8 5Z" fill="#f3d982"/><path d="m44 38 7-4 42 24-7 4Z" fill="#e7e7dc"/>{[0,1,2,3,4].map(i=><path key={i} d={'M'+(48+i*7)+' '+(41+i*4)+'l3 -2'} stroke="#fff2bd" strokeWidth="1.5"/>)}</>}
    {type==='bridge' && <><path d="M13 54 54 77 98 51 57 28Z" fill="#477f91"/><path d="M17 47 58 70 94 50 53 27Z" fill="#3d464c" stroke="#d7e0dc"/><path d="m18 46 4-2 42 23-4 3Z" fill="#e7d69f"/><path d="M20 42 22 32 57 52 90 34 92 45 57 64Z" fill="none" stroke="#c9d9d8" strokeWidth="2"/><path d="M25 36 26 25 31 28 31 39 M85 34 85 23 90 20 90 35" stroke="#d5e0db" strokeWidth="2" fill="none"/></>}
    {type==='water' && <><path d="M8 53 53 78 102 50 58 25Z" fill="#187fa8" stroke="#84d9e8"/><path d="m20 53 12-7 10 6 12-7 10 6 12-7 10 5" stroke="#a9f0f6" strokeWidth="2" fill="none" opacity=".8"/><path d="m31 65 13-7 9 5 12-7" stroke="#6fd1e8" strokeWidth="1.5" fill="none"/></>}
    {type==='park' && <><path d="M8 54 52 79 103 51 58 25Z" fill="#477d4e" stroke="#a0c47a"/>{[[35,45],[58,48],[75,39]].map((p,i)=><g key={i}><path d={'M'+p[0]+' '+(p[1]+7)+'v13'} stroke="#9b7049" strokeWidth="3"/><circle cx={p[0]} cy={p[1]} r={7+i%2*2} fill={i%2?'#4c9658':'#71a95c'} stroke="#b8d889" strokeWidth=".8"/></g>)}<path d="m15 58 35 19 16-9" stroke="#d8c89c" strokeWidth="2" fill="none"/></>}
    {type==='parking' && <><path d="M9 54 53 79 102 51 58 25Z" fill="#4a555a" stroke="#aab7b4"/>{[-1,0,1].map(n=><path key={n} d={'M'+(37+n*12)+' 46l19 11'} stroke="#fff2c2" strokeWidth="1.5"/>)}<path d="m49 44 10-6 10 6-10 6Z" fill="#79a3b2"/><path d="M59 45v-8" stroke="#c8edf0"/></>}
    {type==='plaza' && <><path d="M8 54 52 79 103 51 58 25Z" fill="#adb9b4" stroke="#e8eee5"/>{[-1,0,1].map(n=><path key={n} d={'M'+(22+n*10)+' 55l36 20'} stroke="#e7ece5" strokeWidth="1" opacity=".8"/>)}<circle cx="56" cy="53" r="6" fill="#6a9eaa"/><path d="M56 47v12m-5-6h10" stroke="#eef7e8" strokeWidth="1.5"/></>}
    {type==='streetlight' && <><path d="M55 66V24" stroke="#9daeb0" strokeWidth="3"/><path d="M55 26h19l5 5" stroke="#d8e2dd" strokeWidth="3" fill="none"/><path d="M74 29h10l-2 5h-10Z" fill="#ffdf8d" stroke="#fff1bd"/><path d="M55 66 53 67" stroke="#c2a56a" strokeWidth="4"/></>}
    {type==='fence' && <><path d="M14 59 52 79 96 54" stroke="#9aa9a8" strokeWidth="3" fill="none"/>{[0,1,2,3,4].map(i=><path key={i} d={'M'+(19+i*15)+' 50v13'} stroke="#d6d6c6" strokeWidth="2"/>)}<path d="M17 51 88 48" stroke="#e1e6dc" strokeWidth="2"/></>}
    {type==='gasstation' && <><path d="M27 48 54 33 84 50 56 66Z" fill={roof}/><path d="M30 48v10l26 15V63Z" fill={side}/><path d="M56 63v10l28-16V50Z" fill={front}/>{[0,1,2].map(i=><g key={i}><path d={'M'+(39+i*13)+' 52v-9'} stroke="#f4e8c3" strokeWidth="2"/><rect x={36+i*13} y="51" width="6" height="8" rx="1" fill="#e8eae2" stroke="#73848a"/></g>)}<path d="M29 46 54 32 84 48" fill="none" stroke="#fff1bd" strokeWidth="2"/></>}
    {!['road','bridge','water','park','parking','plaza','streetlight','fence','gasstation'].includes(type) && <>
      <path d={'M29 '+(56-height)+' 55 '+(70-height)+' 55 69 29 55Z'} fill={front} stroke="#e7ece2" strokeOpacity=".45"/>
      <path d={'M55 '+(70-height)+' 79 '+(56-height)+' 79 55 55 69Z'} fill={side} stroke="#d8e2da" strokeOpacity=".35"/>
      <path d={'M29 '+(56-height)+' 53 '+(42-height)+' 79 '+(56-height-14)+' 55 '+(70-height)} fill={roof} stroke="#d5e2da" strokeOpacity=".5"/>
      {Array.from({length:Math.max(1,Math.min(4,Math.floor(height/10)))},(_,i)=><g key={i}><path d={'M'+(34+i*4)+' '+(48-height+i*8)+'l7 4v5l-7-4Z'} fill="url(#builder-glass)" stroke="#effaff" strokeWidth=".5"/><path d={'M'+(60+i*4)+' '+(48-height+i*8)+'l8-4v5l-8 4Z'} fill="url(#builder-glass)" stroke="#effaff" strokeWidth=".5"/></g>)}
      {isRoofed ? <path d="M25 36 52 12 84 31 56 49Z" fill={roof} stroke="#f7d49a" strokeWidth="1.1"/> : <path d="M29 56 53 42 81 57 56 72Z" fill={roof} stroke="#dbe5e2" strokeOpacity=".5"/>}
      {type==='hospital' && <g><rect x="47" y="46" width="15" height="7" rx="1.2" fill="#c6484e"/><path d="M54.5 47v5m-2.5-2.5h5" stroke="#fff" strokeWidth="1.7"/></g>}
      {type==='police' && <path d="M50 49 55 45 60 49 55 54Z" fill="#e4c76e" stroke="#fff2b4" strokeWidth=".7"/>}
      {type==='warehouse' && <path d="M37 49 53 40 69 49v5L53 45 37 54Z" fill="#626e72"/>}
      {type==='supermarket' && <path d="M31 50h43v5H31Z" fill="#f4d06c" stroke="#fff3c3" strokeWidth=".5"/>}
      <path d="M43 58v8l7 4v-8Z" fill="#72513d" stroke="#efdfc7" strokeWidth=".5"/>
    </>}
  </svg>;
}


// In-game schematic of the planned district. No external satellite tiles or map imagery.
function DistrictPlanMap({position={x:-9,z:18,yaw:0}}){
  const [mapZoom,setMapZoom]=useState(1);
  const [mapPan,setMapPan]=useState({x:0,y:0});
  const mapDrag=useRef(null);
  const mapX=x=>(x+1000)/2000*1000;
  const mapY=z=>(z+950)/2400*1200;
  const route3268X=z=>-980+160*((1250-z)/1510);
  const playerX=mapX(position.x),playerY=mapY(position.z);
  const playerRotation=(Number(position.yaw)||0)*180/Math.PI+180;
  const verticalRoads=[...Array.from({length:33},(_,i)=>-720+i*45),-150,-75,0,75,150,300,600].filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>a-b);
  const horizontalRoads=[-910,-780,-650,-590,-490,-420,-300,-275,-205,-145,-78,-5,95,195,295,395,495,595,695,850,980,1110,1240,1370];
  const buildingLots=[];
  for(let rz=0;rz<horizontalRoads.length-1;rz++){
    const z0=horizontalRoads[rz],z1=horizontalRoads[rz+1],gapZ=z1-z0,cz=(z0+z1)/2;
    if(gapZ<26||Math.abs(cz+245)<28||Math.abs(cz-735)<30||Math.abs(cz+78)<22||cz< -640||cz>1480)continue;
    const routeX=route3268X(cz);
    for(let cx=0;cx<verticalRoads.length-1;cx++){
      const x0=verticalRoads[cx],x1=verticalRoads[cx+1],gapX=x1-x0;
      if(gapX<24)continue;
      const countX=gapX>105?3:gapX>65?2:1,countZ=gapZ>150?2:1;
      for(let ix=0;ix<countX;ix++)for(let iz=0;iz<countZ;iz++){
        const px=x0+gapX*(ix+.5)/countX,pz=z0+gapZ*(iz+.5)/countZ;
        if(Math.abs(px-routeX)<24)continue;
        const width=Math.min(15,gapX/countX*.58),depth=Math.min(17,gapZ/countZ*.58);
        buildingLots.push({x:px-width/2,z:pz-depth/2,w:width,h:depth,tone:(rz*13+cx*7+ix*3+iz)%5});
      }
    }
  }
  const landmarks=[
    {x:202.5,z:245,label:'7',name:'7-Eleven',kind:'retail'},
    {x:382.5,z:45,label:'7',name:'7-Eleven',kind:'retail'},
    {x:-202.5,z:245,label:'7',name:'7-Eleven',kind:'retail'},
    {x:562.5,z:545,label:'7',name:'7-Eleven',kind:'retail'},
    {x:-562.5,z:645,label:'7',name:'7-Eleven',kind:'retail'},
    {x:382.5,z:345,label:'BC',name:'Big C',kind:'retail'},
    {x:-382.5,z:245,label:'BC',name:'Big C',kind:'retail'},
    {x:-382.5,z:545,label:'L',name:'Lotus’s',kind:'retail'},
    {x:202.5,z:545,label:'L',name:'Lotus’s',kind:'retail'},
    {x:-607.5,z:545,label:'ST',name:'สนามกีฬา',kind:'civic'},
    {x:150,z:645,label:'ST',name:'สนามกีฬา',kind:'civic'},
    {x:450,z:1305,label:'ST',name:'สนามกีฬาใหม่',kind:'civic'},
    {x:562.5,z:245,label:'M',name:'ตลาดสด',kind:'civic'},
    {x:-202.5,z:545,label:'M',name:'ตลาดสด',kind:'civic'},
    {x:-562.5,z:345,label:'P',name:'สถานีตำรวจ',kind:'civic'},
    {x:-517.5,z:545,label:'S',name:'โรงเรียน',kind:'civic'},
    {x:500,z:345,label:'H',name:'โรงพยาบาล',kind:'medical'},
    {x:650,z:45,label:'G',name:'ปั๊มน้ำมัน',kind:'service'},
    {x:-650,z:45,label:'G',name:'ปั๊มน้ำมัน',kind:'service'},
    {x:650,z:645,label:'W',name:'ร้านซักอบรีด',kind:'service'},
    {x:-150,z:845,label:'HM',name:'หมู่บ้านและบ้านพัก',kind:'home'},
    {x:350,z:945,label:'HM',name:'ชุมชนบ้านพัก',kind:'home'},
    {x:-350,z:945,label:'RM',name:'ห้องเช่า',kind:'home'},
    {x:50,z:445,label:'FIX',name:'อู่ซ่อมรถ',kind:'service'},
    {x:750,z:445,label:'TX',name:'จุดจอดแท็กซี่',kind:'transport'},
    {x:-750,z:445,label:'TX',name:'จุดจอดรถสองแถว',kind:'transport'},
    {x:250,z:1145,label:'F',name:'โรงงาน',kind:'industrial'},
    {x:-550,z:1145,label:'F',name:'โรงงาน',kind:'industrial'},
    {x:50,z:145,label:'AU',name:'ร้านทองและร้านค้า',kind:'retail'},
    {x:-50,z:345,label:'PH',name:'ร้านซ่อมโทรศัพท์',kind:'retail'}
  ];
  const district=position.z<-600?'นิคมอุตสาหกรรม':position.z<-245?'เขตถนนสายหลัก 1006':position.z<735?'เคหะบางพลีและเมืองใหม่':position.z<1450?'ชุมชนฝั่งใต้คลองบางปู':'เขตชานเมือง';
  return <div className="district-plan">
    <div className="district-plan-header">
      <b>ARTY WORLD • KEHA BANG PHLI / CONNECTED CITY</b>
      <small>แผนที่อ้างอิงพิกัดโลกในเกมเดียวกัน • ทิศเหนืออยู่ด้านบน • แสดงตำแหน่งผู้เล่นแบบเรียลไทม์</small>
    </div>
    <div className="map-live-readout"><span><i className="map-live-dot"/> ตำแหน่งปัจจุบัน</span><b>{district}</b><small>X {position.x.toFixed(1)} • Z {position.z.toFixed(1)}</small></div>
    <div className="district-map-toolbar"><button onClick={()=>setMapZoom(v=>Math.max(.65,Number((v-.15).toFixed(2))))}>−</button><span>{Math.round(mapZoom*100)}%</span><button onClick={()=>setMapZoom(v=>Math.min(2.8,Number((v+.15).toFixed(2))))}>＋</button><button onClick={()=>{setMapZoom(1);setMapPan({x:0,y:0});}}>รีเซ็ต</button><small>ลากแผนที่เพื่อเลื่อน • ใช้ล้อเมาส์หรือปุ่มซูม</small></div>
    <div className="district-map-viewport" onWheel={e=>{e.preventDefault();setMapZoom(v=>Math.max(.65,Math.min(2.8,Number((v+(e.deltaY<0?.1:-.1)).toFixed(2)))));}} onPointerDown={e=>{mapDrag.current={x:e.clientX,y:e.clientY,pan:mapPan};e.currentTarget.setPointerCapture?.(e.pointerId);}} onPointerMove={e=>{if(!mapDrag.current)return;setMapPan({x:mapDrag.current.pan.x+(e.clientX-mapDrag.current.x)/mapZoom,y:mapDrag.current.pan.y+(e.clientY-mapDrag.current.y)/mapZoom});}} onPointerUp={()=>{mapDrag.current=null;}} onPointerCancel={()=>{mapDrag.current=null;}}>
    <svg style={{transform:`translate(${mapPan.x}px,${mapPan.y}px) scale(${mapZoom})`,transformOrigin:"center center"}} className="district-plan-svg live-city-map" viewBox="0 0 1000 1200" role="img" aria-label="แผนที่เมืองทั้งผืน มีถนน 1006 ถนน 3268 คลองบางปู เขตโรงงาน เขตเคหะ และตำแหน่งผู้เล่น">
      <defs>
        <pattern id="live-map-ground" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#54734e"/><path d="M0 8L26 2M3 26L19 0" stroke="#aeb2b4" strokeWidth="1" opacity=".28"/></pattern>
        <pattern id="live-map-industrial" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#586e5c"/><path d="M0 4H18M0 12H18" stroke="#aeb3b6" strokeWidth="2"/></pattern>
        <filter id="live-player-glow"><feGaussianBlur stdDeviation="5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="1000" height="1200" fill="url(#live-map-ground)"/>
      <rect x="0" y={mapY(-950)} width="1000" height={mapY(-245)-mapY(-950)} fill="#a8bd82" opacity=".24"/>
      <rect x="0" y={mapY(-910)} width="1000" height={mapY(-650)-mapY(-910)} fill="url(#live-map-industrial)" opacity=".76"/>
      {Array.from({length:7},(_,row)=>Array.from({length:12},(_,col)=><rect key={'factory-'+row+'-'+col} x={mapX(-680+col*115)} y={mapY(-175-row*65)} width="39" height="22" rx="2" fill="#71816d" stroke="#c7d0b1" strokeWidth="1.5"/>))}
      {horizontalRoads.map((z,i)=><g key={'hr-'+i}><rect x="0" y={mapY(z)-3.4} width="1000" height="6.8" fill="#30383b"/><path d={'M0 '+mapY(z)+'H1000'} stroke="#c9c9b9" strokeWidth=".8" strokeDasharray="12 12"/></g>)}
      {verticalRoads.map((x,i)=><g key={'vr-'+i}><rect x={mapX(x)-2.8} y="0" width="5.6" height="1200" fill="#30383b"/><path d={'M'+mapX(x)+' 0V1200'} stroke="#b9b9aa" strokeWidth=".7" strokeDasharray="9 12"/></g>)}
      {[-600,-300,0,300,600].map((x,i)=><rect key={'factory-road-'+i} x={mapX(x)-4.5} y={mapY(-910)} width="9" height={mapY(-650)-mapY(-910)} fill="#333c40"/>)}
      <path d={'M0 '+mapY(-78)+'H1000'} stroke="#c7cbce" strokeWidth="23" fill="none"/>
      <path d={'M0 '+mapY(-78)+'H1000'} stroke="#343b3e" strokeWidth="19" fill="none"/>
      <path d={'M0 '+mapY(-78)+'H1000'} stroke="#e8d36b" strokeWidth="1.4" strokeDasharray="20 14" fill="none"/>
      <text x="500" y={mapY(-78)-13} fill="#fff" textAnchor="middle" fontSize="17" fontWeight="bold">ถนน 1006 • ถนนสายหลัก</text>
      <path d={'M'+mapX(-980)+' '+mapY(1250)+'L'+mapX(-820)+' '+mapY(-260)} stroke="#d9dcdd" strokeWidth="23" fill="none"/>
      <path d={'M'+mapX(-980)+' '+mapY(1250)+'L'+mapX(-820)+' '+mapY(-260)} stroke="#343b40" strokeWidth="18" fill="none"/>
      <path d={'M'+mapX(-980)+' '+mapY(1250)+'L'+mapX(-820)+' '+mapY(-260)} stroke="#d9d9c9" strokeWidth="1.2" strokeDasharray="16 13" fill="none"/>
      {[95,295,495,695].map(z=><path key={'route-link-'+z} d={'M'+mapX(route3268X(z))+' '+mapY(z)+'L'+mapX(-750)+' '+mapY(z)} stroke="#343b40" strokeWidth="7" fill="none"/>)}
      <path d={'M'+mapX(route3268X(-78))+' '+mapY(-78)+'L'+mapX(route3268X(-78)+34)+' '+mapY(-78)} stroke="#343b40" strokeWidth="9" fill="none"/>
      <text x={mapX(route3268X(520))+18} y={mapY(520)} fill="#fff" fontSize="15" fontWeight="bold">ถนน 3268 • ถนนสายหลัก</text>
      <path d={'M0 '+mapY(-245)+'H1000'} stroke="#153f54" strokeWidth="26" fill="none"/>
      <path d={'M0 '+mapY(-245)+'H1000'} stroke="#2588a5" strokeWidth="18" fill="none"/>
      <text x="500" y={mapY(-245)-10} fill="#e7ffff" fontSize="14" fontWeight="bold" textAnchor="middle">คลองหัวเกลือ • คลองด้านเหนือ</text>
      <path d={'M0 '+mapY(735)+'H1000'} stroke="#153f54" strokeWidth="32" fill="none"/>
      <path d={'M0 '+mapY(735)+'H1000'} stroke="#2588a5" strokeWidth="22" fill="none"/>
      <text x="500" y={mapY(735)-13} fill="#eaffff" fontSize="17" fontWeight="bold" textAnchor="middle">คลองบางปู</text>
      {/* Draw Route 3268 after the canal so the map clearly shows the road crossing over it. */}
      <path d={'M'+mapX(-980)+' '+mapY(1250)+'L'+mapX(-820)+' '+mapY(-260)} stroke="#d5d8da" strokeWidth="29" fill="none"/>
      <path d={'M'+mapX(-980)+' '+mapY(1250)+'L'+mapX(-820)+' '+mapY(-260)} stroke="#303a40" strokeWidth="23" fill="none"/>
      <path d={'M'+mapX(-980)+' '+mapY(1250)+'L'+mapX(-820)+' '+mapY(-260)} stroke="#e8dfc2" strokeWidth="1.5" strokeDasharray="18 14" fill="none"/>
      <path d={'M'+mapX(route3268X(765))+' '+mapY(765)+'L'+mapX(route3268X(705))+' '+mapY(705)} stroke="#d9d9c9" strokeWidth="31" fill="none"/>
      <path d={'M'+mapX(route3268X(765))+' '+mapY(765)+'L'+mapX(route3268X(705))+' '+mapY(705)} stroke="#414b50" strokeWidth="24" fill="none"/>
      <path d={'M'+mapX(route3268X(765))+' '+mapY(765)+'L'+mapX(route3268X(705))+' '+mapY(705)} stroke="#f1d56f" strokeWidth="1.4" strokeDasharray="7 5" fill="none"/>
      <text x={mapX(route3268X(735))+20} y={mapY(735)-12} fill="#fff3bb" fontSize="11" fontWeight="bold">สะพานถนน 3268</text>
      <text x={mapX(route3268X(520))+18} y={mapY(520)-8} fill="#fff3bb" fontSize="12" fontWeight="bold">ถนน 3268</text>
      <g className="map-building-lots">
        {buildingLots.map((lot,i)=><g key={'lot-'+i}>
          <rect x={mapX(lot.x)} y={mapY(lot.z)} width={lot.w*.5} height={lot.h*.5} rx="1.2" fill={['#d7c39e','#b6c9bd','#d7d0bf','#aebfc2','#c7b6a3'][lot.tone]} stroke="#eef0f1" strokeWidth=".85"/>
          <path d={'M'+(mapX(lot.x)+1.4)+' '+(mapY(lot.z)+1.7)+'h'+Math.max(1,lot.w*.5-3)} stroke="#7e878c" strokeWidth=".65" opacity=".8"/>
        </g>)}
      </g>
      <g opacity=".65">
        {[-720,-540,-360,-180,0,180,360,540,720].map((x,i)=><rect key={'bridge-'+i} x={mapX(x)-4} y={mapY(735)-15} width="8" height="30" fill="#d1d6c9" stroke="#27343a" strokeWidth="1"/>)}
      </g>
      {landmarks.map((item,i)=><g key={'landmark-'+i} className={'district-map-poi poi-'+item.kind} transform={'translate('+mapX(item.x)+' '+mapY(item.z)+')'}>
        <circle r="10.5" fill={item.kind==='retail'?'#555b60':item.kind==='medical'?'#777d81':item.kind==='home'?'#9a9fa2':item.kind==='service'?'#686e72':item.kind==='transport'?'#858b8e':item.kind==='industrial'?'#484e52':'#747a7e'} stroke="#f0f1f1" strokeWidth="1.7"/>
        <text y="3.5" fill="#fff" fontSize={item.label.length>1?7.5:10} fontWeight="900" textAnchor="middle" stroke="none">{item.label}</text>
        <title>{item.name}</title>
      </g>)}
      <g transform={'translate('+playerX+' '+playerY+')'} filter="url(#live-player-glow)">
        <circle r="18" fill="#55dcff" opacity=".25"/>
        <circle r="9" fill="#0b1b25" stroke="#fff" strokeWidth="2.5"/>
        <path d="M0 -15L9 9L0 5L-9 9Z" fill="#fff35c" stroke="#101d24" strokeWidth="1.5" transform={'rotate('+playerRotation+')'}/>
      </g>
      <g transform="translate(945 48)"><circle r="25" fill="#0c1c23" stroke="#e7f5e6" strokeWidth="2"/><path d="M0 -18L7 7L0 3L-7 7Z" fill="#fff"/><text x="0" y="-29" fill="#fff" fontSize="12" textAnchor="middle" fontWeight="bold">N</text></g>
      <text x="18" y="28" fill="#fff" fontSize="12" fontWeight="bold">NORTH • BANG PHLI</text>
    </svg></div>
    <div className="district-plan-legend"><span><i className="legend-player"/> ผู้เล่น / GPS</span><span>▣ ร้านค้า / ห้าง / ตลาด</span><span>✚ โรงพยาบาล / สถานีตำรวจ / โรงเรียน</span><span>⌂ บ้าน / ห้องเช่า</span><span>⚒ บริการ / ปั๊มน้ำมัน / อู่</span><span>━ คลองและสะพาน</span></div>
  </div>;
}
function DistrictMiniMap({position={x:-9,z:18,yaw:0},wantedState={},destination=null,className='district-minimap-svg',overview=false}){
  const x=v=>(v+1000)/2000*1000,y=v=>(v+950)/2400*1200;
  // The radar follows the player and shows a readable neighbourhood window,
  // rather than shrinking the entire district into an indistinguishable grey disc.
  const viewSize=540;
  const viewX=overview?0:Math.max(0,Math.min(1000-viewSize,x(position.x)-viewSize/2));
  const viewY=overview?0:Math.max(0,Math.min(1200-viewSize,y(position.z)-viewSize/2));
  const viewWidth=overview?1000:viewSize,viewHeight=overview?1200:viewSize;
  const vertical=[...Array.from({length:33},(_,i)=>-720+i*45),-150,-75,0,75,150,300,600];
  const horizontal=[-910,-780,-650,-590,-490,-420,-300,-275,-205,-145,-78,-5,95,195,295,395,495,595,695,850,980,1110,1240,1370];
  const pois=[[-562.5,345,'P'],[500,345,'H'],[382.5,345,'BC'],[202.5,245,'7'],[-382.5,545,'L'],[562.5,545,'M'],[650,45,'G'],[-150,845,'⌂'],[50,445,'⚒']];
  return <div className={className}><svg className="minimap-live-svg" viewBox={viewX+' '+viewY+' '+viewWidth+' '+viewHeight} preserveAspectRatio={overview?'xMidYMid meet':'xMidYMid slice'} aria-hidden="true">
    <rect x="0" y="0" width="1000" height="1200" fill="#252b30"/>
    <path d={'M'+x(-89)+' '+y(345)+'h38v48h-38z M'+x(88)+' '+y(245)+'h34v26h-34z M'+x(-88)+' '+y(545)+'h32v34h-32z'} fill="#394147" stroke="#6c767d" strokeWidth="2"/>
    {horizontal.filter(z=>Math.abs(z+78)>1).map((z,i)=><g key={'mh'+i}>
      <path d={'M0 '+y(z)+'H1000'} stroke="#10171c" strokeWidth="17" fill="none"/>
      <path d={'M0 '+y(z)+'H1000'} stroke="#aeb5b9" strokeWidth="11" fill="none"/>
      <path d={'M0 '+y(z)+'H1000'} stroke="#d7dcdf" strokeWidth="1.1" strokeDasharray="8 13" opacity=".6" fill="none"/>
    </g>)}
    {vertical.map((v,i)=><g key={'mv'+i}>
      <path d={'M'+x(v)+' 0V1200'} stroke="#10171c" strokeWidth="16" fill="none"/>
      <path d={'M'+x(v)+' 0V1200'} stroke="#aeb5b9" strokeWidth="10" fill="none"/>
    </g>)}
    <path d={'M0 '+y(-78)+'H1000'} stroke="#161d22" strokeWidth="20" fill="none"/>
    <path d={'M0 '+y(-78)+'H1000'} stroke="#e0e3e4" strokeWidth="14" fill="none"/>
    <path d={'M0 '+y(-78)+'H1000'} stroke="#aeb6bd" strokeWidth="1.8" strokeDasharray="18 14" fill="none" opacity=".95"/>
    <path d={'M'+x(-980)+' '+y(1250)+'L'+x(-820)+' '+y(-260)} stroke="#10171c" strokeWidth="24" fill="none"/>
    <path d={'M'+x(-980)+' '+y(1250)+'L'+x(-820)+' '+y(-260)} stroke="#e9c36e" strokeWidth="15" fill="none"/>
    <path d={'M0 '+y(-245)+'H1000M0 '+y(735)+'H1000'} stroke="#151e24" strokeWidth="26" fill="none"/>
    <path d={'M0 '+y(-245)+'H1000M0 '+y(735)+'H1000'} stroke="#858e94" strokeWidth="17" fill="none"/>
    {vertical.slice(0,-1).map((vx,i)=>horizontal.slice(0,-1).map((hz,j)=>{
      const nx=vertical[i+1],nz=horizontal[j+1],gx=nx-vx,gz=nz-hz,cx=(vx+nx)/2,cz=(hz+nz)/2;
      if(gx<24||gz<26||Math.abs(cz+245)<34||Math.abs(cz-735)<36||Math.abs(cz+78)<28||Math.abs(cx-(-980+160*((1250-cz)/1510)))<28)return null;
      const w=Math.min(14,gx*.54),h=Math.min(15,gz*.54);
      const palette=['#434a50','#5c656b','#343b41','#697278','#4c555c'];
      const fill=palette[(i*3+j*7)%palette.length];
      return <g key={'mini-lot-'+i+'-'+j}>
        <rect x={x(cx-w/2)} y={y(cz-h/2)} width={w*.5} height={h*.5} rx="1.5" fill={fill} stroke="#c4c5a9" strokeWidth="1.5"/>
        <path d={'M'+(x(cx-w/2)+1)+' '+(y(cz-h/2)+1.5)+'h'+Math.max(1,w*.5-2)} stroke="#d5c69a" strokeWidth="1" opacity=".9"/>
      </g>;
    }))}
    {pois.map(([px,pz,label],i)=>{
      const color=label==='H'?'#d8dce0':label==='7'?'#c5cbd0':label==='BC'?'#e6e9eb':label==='P'?'#b4bcc2':'#8e979d';
      return <g key={'mp'+i} transform={'translate('+x(px)+' '+y(pz)+')'}>
        <circle r="17" fill={color} stroke="#fff7dc" strokeWidth="4"/>
        <text y="6" textAnchor="middle" fontSize="17" fill="#fff" fontWeight="bold">{label}</text>
      </g>;
    })}
    {destination&&<g><path d={'M'+x(position.x)+' '+y(position.z)+' L'+x(destination.x)+' '+y(destination.z)} stroke="#11161c" strokeWidth="17" strokeLinecap="round" opacity=".76" fill="none"/><path d={'M'+x(position.x)+' '+y(position.z)+' L'+x(destination.x)+' '+y(destination.z)} stroke="#a36cff" strokeWidth="8" strokeLinecap="round" strokeDasharray="18 8" fill="none"/><circle cx={x(destination.x)} cy={y(destination.z)} r="18" fill="#a36cff" stroke="#f4f2fb" strokeWidth="4"/></g>}
    {wantedState.level>0&&wantedState.zone&&<circle cx={x(wantedState.zone.x)} cy={y(wantedState.zone.z)} r={wantedState.zone.radius/2} fill="#ed2525" fillOpacity=".2" stroke="#ff4b48" strokeWidth="7" strokeDasharray="16 10"/>}
    {(wantedState.police||[]).map((p,i)=><g key={'pol'+i} transform={'translate('+x(p.x)+' '+y(p.z)+')'}><circle r="13" fill="#e04a4a" stroke="#fff" strokeWidth="3"/><path d="M-8 0H8M0 -8V8" stroke="#fff" strokeWidth="4"/></g>)}
    <g transform={'translate('+x(position.x)+' '+y(position.z)+') rotate('+(-position.yaw*180/Math.PI)+')'}>
      <circle r="25" fill="#35d9ff" fillOpacity=".24" stroke="#b7f5ff" strokeWidth="2"/>
      <path d="M0 -25L15 16L0 9L-15 16Z" fill="#f7fbff" stroke="#087b9d" strokeWidth="4"/>
    </g>
  </svg></div>;
}
function WeaponGlyph({type='pistol',weaponId=''}){
  const previewMap={colt:'pistol.png',glock17:'pistol.png',eagle:'pistol.png',revolver38:'revolver.png',uzi:'uzi.png',mini_uzi:'uzi-long.png',mp5:'submachinegun.png',ak47:'assault-rifle-a.png',m4a1:'assault-rifle-b.png',m16:'assault-rifle-a.png',shotgun:'shotgun.png',combat_shotgun:'combat-shotgun.png',sniper:'sniper-rifle.png',rpg:'rocket-launcher.png',grenade:'grenade.png',flashbang:'flashbang.png',knife:'knife.png',minigun:'machinegun.png'};
  if(previewMap[weaponId])return <img className="weapon-glyph weapon-glyph-preview" src={import.meta.env.BASE_URL+'assets/models/weapons/previews/'+previewMap[weaponId]} alt={weaponId} loading="lazy"/>;
  if(type==='chair')return <span className="weapon-object-glyph">🪑</span>;
  if(type==='bottle')return <span className="weapon-object-glyph">🍾</span>;
  if(type==='rock')return <span className="weapon-object-glyph">🪨</span>;
  if(type==='plank')return <span className="weapon-object-glyph">🪵</span>;
  if(type==='knife'||type==='katana')return <svg className="weapon-glyph weapon-glyph-blade" viewBox="0 0 150 72" aria-hidden="true"><path d={type==='katana'?"M12 54 125 9 139 14 25 60Z":"M18 53 78 15 115 12 85 34 28 61Z"} fill="#cbd4d8" stroke="#f4f7f8" strokeWidth="2"/><path d="M13 50 28 62 20 68 5 56Z" fill="#6e4832" stroke="#d2a27a" strokeWidth="2"/><path d="M24 46 32 57" stroke="#e7c08d" strokeWidth="3"/></svg>;
  if(type==='knuckles')return <svg className="weapon-glyph" viewBox="0 0 120 72" aria-hidden="true"><path d="M17 27H103V49H17Z" fill="#aeb8bd" stroke="#edf1f2" strokeWidth="3"/>{[0,1,2,3].map(i=><circle key={i} cx={28+i*21} cy="26" r="10" fill="#77838a" stroke="#e6ecee" strokeWidth="3"/>)}<path d="M23 50H97L88 62H32Z" fill="#58636a"/></svg>;
  if(type==='grenade'||type==='flash')return <svg className="weapon-glyph" viewBox="0 0 120 72" aria-hidden="true"><rect x="35" y="15" width="50" height="46" rx="15" fill={type==='grenade'?"#586d4b":"#aeb9bd"} stroke="#eef3f4" strokeWidth="3"/>{Array.from({length:5},(_,i)=><path key={i} d={'M'+(37+i*11)+' 18v40'} stroke="#28343a" strokeWidth="3" opacity=".65"/>)}<path d="M48 14V7H73V14M73 7 84 2" fill="none" stroke="#c5ced2" strokeWidth="5"/></svg>;
  if(type==='molotov')return <svg className="weapon-glyph" viewBox="0 0 120 72" aria-hidden="true"><path d="M42 22H78L83 59Q60 68 37 59Z" fill="#64824e" stroke="#d7e3d1" strokeWidth="3"/><path d="M48 22V11H72V22" fill="#98633c" stroke="#d4b28c" strokeWidth="3"/><path d="M60 9Q47 -2 58 -9Q65 2 60 9" fill="#ffb34b" stroke="#ffdf87" strokeWidth="2"/></svg>;
  if(type==='revolver')return <svg className="weapon-glyph" viewBox="0 0 150 72" aria-hidden="true"><path d="M20 24H89L107 31 89 41H20Z" fill="#6f777c" stroke="#dce2e5" strokeWidth="3"/><circle cx="66" cy="31" r="13" fill="#343c42" stroke="#cbd4d8" strokeWidth="3"/><path d="M37 40 55 43 49 65 29 61Z" fill="#5b4635" stroke="#c9a47e" strokeWidth="2"/><path d="M105 27H140V33H105Z" fill="#aeb9bd"/></svg>;
  if(type==='sniper')return <svg className="weapon-glyph" viewBox="0 0 150 72" aria-hidden="true"><path d="M6 27H142V35H6Z" fill="#41494d" stroke="#c6d0d3" strokeWidth="2"/><path d="M32 35 48 35 44 59 29 59Z" fill="#6b5239"/><path d="M61 18H98V27H61Z" fill="#252c31" stroke="#c3cdd0" strokeWidth="2"/><path d="M72 10H87V18H72Z" fill="#667278" stroke="#d4dcdf" strokeWidth="2"/><path d="M122 24H149V29H122Z" fill="#c0c9cc"/></svg>;
  if(type==='launcher')return <svg className="weapon-glyph" viewBox="0 0 150 72" aria-hidden="true"><path d="M9 22H128V48H9Z" fill="#6d7775" stroke="#d4dcda" strokeWidth="3"/><path d="M22 22 8 11H39L51 22M32 48 22 65H44L57 48" fill="#3e4948" stroke="#aeb9b6" strokeWidth="2"/><path d="M119 18 145 35 119 52Z" fill="#343c3d" stroke="#c8d1d0" strokeWidth="2"/></svg>;
  if(type==='minigun')return <svg className="weapon-glyph" viewBox="0 0 150 72" aria-hidden="true"><path d="M20 24H91V47H20Z" fill="#343c42" stroke="#cbd3d7" strokeWidth="2"/>{[0,1,2,3,4,5].map(i=><path key={i} d={'M'+(88+Math.cos(i*Math.PI/3)*9)+' '+(34+Math.sin(i*Math.PI/3)*9)+'L145 '+(34+Math.sin(i*Math.PI/3)*9)} stroke="#aeb8bd" strokeWidth="4" strokeLinecap="round"/>)}<path d="M38 47 31 65H51L59 47" fill="#6a5039"/></svg>;
  if(type==='fist')return <svg className="weapon-glyph weapon-glyph-fist" viewBox="0 0 120 72" aria-hidden="true"><path d="M23 38 27 20Q29 11 37 14L42 29 44 10Q46 2 54 5L57 29 61 11Q65 4 72 10L72 30 79 19Q85 13 91 20L89 43Q86 60 68 64L47 65Q30 62 23 49Z" fill="#d9a27b" stroke="#f2c9a6" strokeWidth="2.5"/><path d="M30 40Q47 36 67 40M37 51Q54 56 72 50" fill="none" stroke="#9d654d" strokeWidth="2.2" strokeLinecap="round"/><path d="M25 48 18 55 26 63 35 56" fill="#bd825f" stroke="#f2c9a6" strokeWidth="2"/></svg>;
  if(type==='bat')return <svg className="weapon-glyph weapon-glyph-bat" viewBox="0 0 120 72" aria-hidden="true"><path d="M14 55 25 43 89 8Q98 4 103 12L108 20Q110 25 102 30L36 61Q23 68 14 55Z" fill="#b8793d" stroke="#f0c48a" strokeWidth="2.5"/><path d="m17 54 10-12 10 16-12 9Z" fill="#34383c" stroke="#aeb4b6" strokeWidth="2"/><path d="M87 10 102 30M77 15 91 35" stroke="#e6b77a" strokeWidth="2" opacity=".8"/></svg>;
  const rifle=type==='rifle',smg=type==='smg',shotgun=type==='shotgun';
  return <svg className={'weapon-glyph weapon-glyph-'+type} viewBox="0 0 150 72" aria-hidden="true">
    {rifle?<g fill="#343a3e" stroke="#b9c0c3" strokeWidth="2"><path d="M8 24 28 17 45 21 51 27 140 27 140 35 51 35 43 42 24 42 22 34 8 34Z"/><path d="M10 24 4 19 4 39 10 34Z" fill="#6a7175"/><path d="M49 35 64 35 61 60 47 60Z" fill="#4b4035"/><path d="M77 35 91 35 88 50 78 50Z" fill="#7a5a3d"/><path d="M53 20 67 13 98 13 98 20Z" fill="#252a2d"/><path d="M122 23 145 23 145 29 122 29Z" fill="#171b1e"/></g>:smg?<g fill="#343a3e" stroke="#b9c0c3" strokeWidth="2"><path d="M12 24 28 18 49 21 55 26 136 26 136 35 54 35 46 41 28 41 26 34 12 34Z"/><path d="M12 24 5 20 5 38 12 34Z" fill="#687176"/><path d="M47 35 61 35 59 58 45 58Z" fill="#514233"/><path d="M68 35 82 35 80 50 69 50Z" fill="#6b5139"/><path d="M85 18 111 18 111 24 85 24Z" fill="#22282c"/></g>:shotgun?<g fill="#343a3e" stroke="#b9c0c3" strokeWidth="2"><path d="M8 24 29 18 48 22 53 28 143 28 143 35 52 35 43 42 25 42 23 34 8 34Z"/><path d="M8 24 4 20 4 38 9 34Z" fill="#687176"/><path d="M45 35 62 35 59 60 44 60Z" fill="#77553a"/><path d="M53 21H144" stroke="#171b1e" strokeWidth="5"/></g>:<g fill="#343a3e" stroke="#c2c8ca" strokeWidth="2"><path d="M20 25 36 18 48 21 55 28 123 28 130 33 55 36 45 43 31 43 30 35 20 35Z"/><path d="M20 25 15 21 15 38 21 35Z" fill="#687176"/><path d="M42 36 58 36 55 57 42 57Z" fill="#6d4e35"/><path d="M73 35 85 35 82 47 72 47Z" fill="#22282c"/><path d="M91 24H126V29H91Z" fill="#171b1e"/></g>}
    <path d="M48 19H101" stroke="#d9dddf" strokeWidth="1.4" opacity=".65"/><path d="M52 27v-7M59 27v-7" stroke="#11171b" strokeWidth="1.6"/>
  </svg>;
}
function Game() {
  const mountRef = useRef(null);
  const [hint, setHint] = useState('ยินดีต้อนรับสู่ประเทศไทย');
  const [speed, setSpeed] = useState(false);
  const [driving, setDriving] = useState(false);
  const [vehicleFuel,setVehicleFuel]=useState({fuel:100,kind:'bike',nearStation:false});
  const [vehicleCondition,setVehicleCondition]=useState(100);
  const [fuelGrade,setFuelGrade]=useState('91');
  const [panel, setPanel] = useState(()=>new URLSearchParams(window.location.search).get('cityEditor')==='1'?'builder':'');
  const [interactionNearby,setInteractionNearby]=useState(null);
  const [interactionMenu,setInteractionMenu]=useState('');
  const [fuelPayment,setFuelPayment]=useState('200');
  const [atmAmount,setAtmAmount]=useState('1000');
  const [atmTarget,setAtmTarget]=useState('');
  const [atmAccount,setAtmAccount]=useState('');
  const [atmBill,setAtmBill]=useState('electric');
  const [cashHudVisible,setCashHudVisible]=useState(false);
  const [cashHudDelta,setCashHudDelta]=useState(0);
  const cashHudTimer=useRef(null);
  const [profile, setProfile] = useState(() => {
    const defaults={cash:5000,level:1,xp:0,respect:0,endurance:0,fitness:0,lungCapacity:0,job:'อิสระ',home:'ยังไม่มีบ้าน',outfit:'Arty Bentley • Signature Streetwear',outfitColor:0x171b20,skinColor:0xc98f6d,hairColor:0x73e4d0,characterAsset:'characters/ArtyBentley_Hero_Complete_Animations.glb',completed:0};
    try {
      const saved=JSON.parse(localStorage.getItem('arty-world-profile')||'{}');
      if(saved.characterAsset==='characters/ArtyBentley_Hero_Complete_Animations.glb'||saved.characterAsset==='characters/ArtyBentley_Hero_Rigged.glb') saved.characterAsset='characters/ArtyBentley_Hero_Complete_Animations.glb';
      return {...defaults,...saved};
    }
    catch { return defaults; }
  });
  const [activeMission, setActiveMission] = useState('');
  const [notice, setNotice] = useState('');
  const [wardrobePresetName,setWardrobePresetName]=useState('ชุดของฉัน');
  const [wardrobePresets,setWardrobePresets]=useState([]);
  const [bodyShapeSupport,setBodyShapeSupport]=useState({});
  const [bodyShapeValues,setBodyShapeValues]=useState({face:0,torso:0,arms:0,legs:0,muscle:0});
  const refreshWardrobePresets=()=>{try{setWardrobePresets(window.__artyHeroWardrobe?.list?.()||[]);}catch{setWardrobePresets([]);}};
  const saveCurrentWardrobe=()=>{const result=window.__artyHeroWardrobe?.save?.(wardrobePresetName);if(result?.ok){refreshWardrobePresets();setNotice('บันทึก '+result.preset.name+' แล้ว');}else setNotice('ยังบันทึกชุดไม่ได้ กรุณารอโมเดลตัวละครโหลด');};
  const loadSavedWardrobe=name=>{const result=window.__artyHeroWardrobe?.load?.(name);if(result?.ok){const savedProfile=result.preset.profile||{};changeProfile({...savedProfile,avatarParts:savedProfile.avatarParts||result.preset.options||{}});setBodyShapeValues(prev=>({...prev,...Object.fromEntries(Object.entries(result.preset.bodyShape||{}).map(([key,value])=>[key,Math.round(Number(value)*100)]))}));window.dispatchEvent(new CustomEvent('game-avatar-customize',{detail:result.preset.options||{}}));if(savedProfile.skinColor!==undefined||savedProfile.hairColor!==undefined||savedProfile.outfitColor!==undefined)window.dispatchEvent(new CustomEvent('game-change-character',{detail:{skinColor:savedProfile.skinColor,hairColor:savedProfile.hairColor,outfitColor:savedProfile.outfitColor}}));if(savedProfile.outfit)window.dispatchEvent(new CustomEvent('game-change-outfit',{detail:{outfit:savedProfile.outfit,color:savedProfile.outfitColor}}));refreshWardrobePresets();setNotice('โหลดชุด '+name+' แล้ว');}else setNotice('ไม่พบชุดที่บันทึกไว้');};
  const deleteSavedWardrobe=name=>{if(window.__artyHeroWardrobe?.remove?.(name)){refreshWardrobePresets();setNotice('ลบชุด '+name+' แล้ว');}};
  useEffect(()=>{if(panel!=='wardrobe')return;refreshWardrobePresets();const applyDiagnostics=e=>{const d=e?.detail||window.__artyHeroDiagnostics||{};setBodyShapeSupport(d.morphCategories||{});};applyDiagnostics();const onHeroReady=e=>{refreshWardrobePresets();applyDiagnostics(e);};window.addEventListener('game-hero-diagnostics-ready',onHeroReady);return()=>window.removeEventListener('game-hero-diagnostics-ready',onHeroReady);},[panel]);
  const setCharacterBodyShape=(category,value)=>{const weight=Number(value)/100;const result=window.__artyHeroSetBodyShape?.(category,weight);if(result?.ok)setBodyShapeValues(prev=>({...prev,[category]:Number(value)}));else setNotice('โมเดลปัจจุบันไม่มี Morph Target สำหรับปรับ '+category);};
  const [rainMode, setRainMode] = useState(false);
  const [playerMapPosition,setPlayerMapPosition]=useState({x:-9,z:18,yaw:0});
  const [missionRoute,setMissionRoute]=useState(null);
  const [gpsCoordinate,setGpsCoordinate]=useState('');
  const [wantedState,setWantedState]=useState({level:0,zone:null,police:[],escaped:false});
  const [nearbyVehicle,setNearbyVehicle]=useState(null);
  const [armor,setArmor]=useState(0);
  const [survival,setSurvival]=useState(()=>{try{return {...{hunger:100,thirst:100,energy:100,health:100},...JSON.parse(localStorage.getItem('arty-survival-state')||'{}')};}catch{return {hunger:100,thirst:100,energy:100,health:100};}});
  const [vehicleIdentity,setVehicleIdentity]=useState('เดินเท้า');
  const [identityMask,setIdentityMask]=useState(0);
  const identityChangeRef=useRef({outfit:null,hat:null,vehicle:null,times:{}});
  const [cameraHeading,setCameraHeading]=useState(0);
  const [cameraTurnDirection,setCameraTurnDirection]=useState('none');
  const [analogStick,setAnalogStick]=useState({x:0,y:0});
  const [analogActive,setAnalogActive]=useState(false);
  const [analogOrigin,setAnalogOrigin]=useState({x:70,y:70});
  const analogOriginRef=useRef({x:70,y:70});
  const analogPointer=useRef(null);
  const [weaponWheelOpen,setWeaponWheelOpen]=useState(false);
  const [quickWeaponWheelOpen,setQuickWeaponWheelOpen]=useState(false);
  const [quickWheelTab,setQuickWheelTab]=useState('weapons');
  const [stamina,setStamina]=useState(100);
  const [staminaVisible,setStaminaVisible]=useState(false);
  const [selectedWeapon,setSelectedWeapon]=useState('unarmed');
  const [weaponJammed,setWeaponJammed]=useState(false);
  const weaponJammedRef=useRef(false);
  const [coverMode,setCoverMode]=useState(false);
  const [weaponInventory,setWeaponInventory]=useState(()=>{try{const v=JSON.parse(localStorage.getItem('arty-weapon-inventory')||'null');return Array.isArray(v?.items)?v:{items:[{id:'unarmed',ammo:null}],bag:false};}catch{return {items:[{id:'unarmed',ammo:null}],bag:false};}});
  const [weaponShopOpen,setWeaponShopOpen]=useState(false);
  const [weaponPage,setWeaponPage]=useState(0);
  const [trainingOpen,setTrainingOpen]=useState(false);
  const [combatSkills,setCombatSkills]=useState(()=>{try{return JSON.parse(localStorage.getItem('arty-combat-skills')||'{"fire":0,"sidearm":0,"melee":0,"kick":0}');}catch{return {fire:0,sidearm:0,melee:0,kick:0};}});
  const weaponCatalog=[
    {id:'unarmed',name:'หมัดเปล่า',icon:'fist',ammo:'∞',kind:'melee'},
    {id:'knife',name:'มีด',icon:'knife',ammo:'-',kind:'melee'},
    {id:'bat',name:'ไม้เบสบอล',icon:'bat',ammo:'-',kind:'melee'},
    {id:'folding_chair',name:'เก้าอี้พับ',icon:'chair',ammo:'-',kind:'melee'},
    {id:'plank',name:'ไม้หน้าสาม',icon:'plank',ammo:'-',kind:'melee'},
    {id:'bottle',name:'ขวดแก้ว',icon:'bottle',ammo:'1',kind:'throwable'},
    {id:'rock',name:'ก้อนหิน',icon:'rock',ammo:'1',kind:'throwable'},
    {id:'katana',name:'มีดซามูไร',icon:'katana',ammo:'-',kind:'melee'},
    {id:'knuckles',name:'สนับมือ',icon:'knuckles',ammo:'-',kind:'melee'},
    {id:'colt',name:'Colt',icon:'pistol',ammo:'7 / 42',kind:'sidearm'},
    {id:'glock17',name:'Glock 17',icon:'pistol',ammo:'17 / 85',kind:'sidearm'},
    {id:'revolver38',name:'ลูกโม่ .38',icon:'revolver',ammo:'6 / 36',kind:'sidearm'},
    {id:'uzi',name:'Uzi',icon:'smg',ammo:'32 / 128',kind:'smg'},
    {id:'mp5',name:'MP5',icon:'smg',ammo:'30 / 150',kind:'smg'},
    {id:'mini_uzi',name:'Mini Uzi',icon:'smg',ammo:'20 / 120',kind:'smg'},
    {id:'ak47',name:'AK-47',icon:'rifle',ammo:'30 / 180',kind:'rifle'},
    {id:'m4a1',name:'M4A1',icon:'rifle',ammo:'30 / 180',kind:'rifle'},
    {id:'m16',name:'M16',icon:'rifle',ammo:'30 / 180',kind:'rifle'},
    {id:'shotgun',name:'Shotgun',icon:'shotgun',ammo:'8 / 40',kind:'shotgun'},
    {id:'combat_shotgun',name:'Combat Shotgun',icon:'shotgun',ammo:'10 / 50',kind:'shotgun'},
    {id:'sniper',name:'Sniper',icon:'sniper',ammo:'5 / 25',kind:'rifle'},
    {id:'rpg',name:'RPG',icon:'launcher',ammo:'1 / 5',kind:'heavy'},
    {id:'grenade',name:'ระเบิดมือ',icon:'grenade',ammo:'3',kind:'throwable'},
    {id:'flashbang',name:'ระเบิดแฟลช',icon:'flash',ammo:'3',kind:'throwable'},
    {id:'molotov',name:'ระเบิดขวด',icon:'molotov',ammo:'3',kind:'throwable'},
    {id:'eagle',name:'Desert Eagle',icon:'pistol',ammo:'7 / 42',kind:'sidearm'},
    {id:'minigun',name:'Minigun',icon:'minigun',ammo:'200 / 600',kind:'heavy'}
  ];
  const weaponPrices={knife:250,bat:180,folding_chair:220,plank:80,bottle:20,rock:50,katana:1800,knuckles:350,colt:950,glock17:1250,revolver38:850,uzi:2200,mp5:3200,mini_uzi:1900,ak47:4200,m4a1:4800,m16:4500,shotgun:1900,combat_shotgun:2600,sniper:6500,rpg:12000,grenade:300,flashbang:350,molotov:250,eagle:2800,minigun:18000};
  const weaponMagazineSizes={colt:7,glock17:17,revolver38:6,uzi:32,mp5:30,mini_uzi:20,ak47:30,m4a1:30,m16:30,shotgun:8,combat_shotgun:10,sniper:5,rpg:1,eagle:7,minigun:200};
  const weaponCapacity=weaponInventory.bag?8:4;
  const ownedWeapons=weaponInventory.items||[{id:'unarmed',ammo:null}];
  const activeWeapon=weaponCatalog.find(w=>w.id===selectedWeapon)||weaponCatalog[0];
  const activeWeaponItem=ownedWeapons.find(item=>item.id===selectedWeapon)||null;
  const activeAmmoTotal=Math.max(0,Number(activeWeaponItem?.ammo)||0);
  const activeMagazineSize=weaponMagazineSizes[selectedWeapon]||0;
  const activeMagazine=activeMagazineSize?Math.min(activeMagazineSize,Math.max(0,Number(activeWeaponItem?.magazine??activeMagazineSize)||0),activeAmmoTotal):0;
  const activeReserve=activeMagazineSize?Math.max(0,activeAmmoTotal-activeMagazine):0;
  const weaponUsesAmmo=activeMagazineSize>0;
  const weaponPageItems=Array.from({length:weaponCapacity},(_,i)=>ownedWeapons[i]||null);
  const quickWheelItems=ownedWeapons.filter(item=>{const def=weaponCatalog.find(w=>w.id===item.id);return quickWheelTab==='weapons'?(item.id==='unarmed'||(def&&def.kind!=='melee'&&def.kind!=='throwable')):(def?.kind==='throwable'||(def?.kind==='melee'&&item.id!=='unarmed'));}).slice(0,8);
  const inventoryAmmo=Object.fromEntries(ownedWeapons.filter(x=>x.id!=='unarmed').map(x=>[x.id,x.ammo]));
  const skillStyle=(combatSkills.sidearm||0)>=200?'dual':combatSkills.fire>=100?'military':'normal';
  const meleeStyle=combatSkills.melee>=120?'boxing':combatSkills.melee>=60?'trained':'normal';
  const kickStyle=combatSkills.kick>=100?'taekwondo':'normal';
  useEffect(()=>{try{localStorage.setItem('arty-combat-skills',JSON.stringify(combatSkills));}catch{}},[combatSkills]);
  useEffect(()=>{
    try{localStorage.setItem('arty-weapon-inventory',JSON.stringify(weaponInventory));}catch{}
    window.__artyWeaponInventory={items:weaponInventory.items.map(x=>x.id),ammo:Object.fromEntries(weaponInventory.items.filter(x=>x.id!=='unarmed').map(x=>[x.id,x.ammo])),selected:selectedWeapon,bag:!!weaponInventory.bag};window.__artyWeaponInventoryItems=weaponInventory.items;
  },[weaponInventory,selectedWeapon]);
  useEffect(()=>{
    const onPickup=e=>{const id=String(e.detail?.weapon||'');const def=weaponCatalog.find(w=>w.id===id);if(!def||id==='unarmed')return;const inv=window.__artyWeaponInventory||{};if((inv.items||[]).includes(id)){setHint('มีอาวุธชนิดนี้อยู่แล้ว');return;}if((inv.items||[]).length>=(inv.bag?8:4)){setHint('ช่องเก็บอาวุธเต็ม ต้องทิ้งอาวุธหรือซื้อกระเป๋า');return;}const ammo=def.kind==='melee'?null:Object.prototype.hasOwnProperty.call(e.detail||{},'ammo')?Math.max(0,Number(e.detail.ammo)||0):({sidearm:60,smg:120,rifle:180,shotgun:48,heavy:24,throwable:3}[def.kind]||1);const magazine=def.kind==='melee'?null:Math.min(weaponMagazineSizes[id]||ammo,ammo);setWeaponInventory(v=>v.items.some(x=>x.id===id)||v.items.length>=(v.bag?8:4)?v:{...v,items:[...v.items,{id,ammo,magazine}]});setSelectedWeapon(id);window.dispatchEvent(new CustomEvent('game-weapon-change',{detail:{weapon:id}}));setHint('เก็บ '+def.name+' แล้ว');};
    const onEmpty=e=>{const id=e.detail?.weapon;const item=(window.__artyWeaponInventory?.items||[]).includes(id);if(item)window.dispatchEvent(new CustomEvent('game-drop-weapon',{detail:{weapon:id,ammo:0}}));setWeaponInventory(v=>({...v,items:v.items.filter(x=>x.id!==id)}));setSelectedWeapon('unarmed');window.dispatchEvent(new CustomEvent('game-weapon-change',{detail:{weapon:'unarmed'}}));setHint('กระสุนหมด • ทิ้ง '+(weaponCatalog.find(w=>w.id===id)?.name||'อาวุธ')+' แล้ว');};
    const onAmmo=e=>{const d=e.detail||{};if(!d.weapon)return;setWeaponInventory(v=>({...v,items:v.items.map(x=>x.id===d.weapon?{...x,ammo:Math.max(0,Number(d.ammo)||0),...(Number.isFinite(Number(d.magazine))?{magazine:Math.max(0,Number(d.magazine))}:{})}:x)}));};
    const onPickupBlocked=e=>setHint(e.detail?.reason==='duplicate'?'มีอาวุธชนิดนี้อยู่แล้ว':'ช่องเก็บอาวุธเต็ม • ทิ้งอาวุธหรือซื้อกระเป๋าก่อน');
    const onPickupNone=()=>setHint('ไม่มีอาวุธหรือสิ่งของอยู่ใกล้พอให้หยิบ');
    const onFire=e=>{const id=String(e.detail?.weapon||'');const inv=window.__artyWeaponInventory;if(!id||id==='unarmed'||!inv?.items?.includes(id)||weaponJammedRef.current)return;const ammo=Math.max(0,Number(inv.ammo?.[id])||0);const entry=window.__artyWeaponInventoryItems?.find(item=>item.id===id);const capacity=weaponMagazineSizes[id]||ammo;const magazine=Math.max(0,Number(entry?.magazine??Math.min(capacity,ammo))||0);if(ammo<=0){window.dispatchEvent(new CustomEvent('game-weapon-empty',{detail:{weapon:id}}));return;}if(magazine<=0){window.dispatchEvent(new CustomEvent('game-weapon-reload-needed',{detail:{weapon:id,reserve:ammo}}));return;}if(Math.random()<.0015){weaponJammedRef.current=true;setWeaponJammed(true);window.dispatchEvent(new CustomEvent('game-weapon-jammed',{detail:{weapon:id}}));setHint('ปืนขัดลำกล้อง • กด CLEAR JAM เพื่อแก้ไข');return;}const next=ammo-1,nextMagazine=magazine-1;inv.ammo[id]=next;window.dispatchEvent(new CustomEvent('game-weapon-ammo',{detail:{weapon:id,ammo:next,magazine:nextMagazine}}));window.dispatchEvent(new CustomEvent('game-weapon-shot',{detail:{weapon:id,ammo:next,magazine:nextMagazine}}));window.dispatchEvent(new CustomEvent('game-combat-progress',{detail:{kind:'fire',weapon:id,amount:1}}));if(next===0)window.dispatchEvent(new CustomEvent('game-weapon-empty',{detail:{weapon:id}}));};
    window.addEventListener('game-weapon-pickup',onPickup);window.addEventListener('game-weapon-pickup-blocked',onPickupBlocked);window.addEventListener('game-pickup-none',onPickupNone);window.addEventListener('game-weapon-empty',onEmpty);window.addEventListener('game-weapon-ammo',onAmmo);window.addEventListener('game-player-fire',onFire);
    return()=>{window.removeEventListener('game-weapon-pickup',onPickup);window.removeEventListener('game-weapon-pickup-blocked',onPickupBlocked);window.removeEventListener('game-pickup-none',onPickupNone);window.removeEventListener('game-weapon-empty',onEmpty);window.removeEventListener('game-weapon-ammo',onAmmo);window.removeEventListener('game-player-fire',onFire);};
  },[]);

  useEffect(()=>{const onProgress=e=>{const d=e.detail||{};setCombatSkills(v=>({...v,[d.kind]:Math.min(300,(v[d.kind]||0)+(Number(d.amount)||1)),...(d.kind==='fire'&&['colt','glock17','revolver38','eagle'].includes(d.weapon)?{sidearm:Math.min(300,(v.sidearm||0)+(Number(d.amount)||1))}:{})}));};window.addEventListener('game-combat-progress',onProgress);return()=>window.removeEventListener('game-combat-progress',onProgress);},[]);
  useEffect(()=>{window.__artyCombatStyle={fire:skillStyle,melee:meleeStyle,kick:kickStyle};window.dispatchEvent(new CustomEvent('game-combat-style',{detail:window.__artyCombatStyle}));},[skillStyle,meleeStyle,kickStyle]);

  const staminaRef=useRef(stamina),staminaHideAt=useRef(0);
  const enduranceAwardAt=useRef(0);
  useEffect(()=>{
    const id=window.setInterval(()=>{
      const now=performance.now(),activelyTraining=!!(input.current?.sprint&&speedRef.current&&!drivingRef.current);
      if(!activelyTraining||now-enduranceAwardAt.current<12000)return;
      enduranceAwardAt.current=now;
      setCombatSkills(v=>({...v,endurance:Math.min(300,(Number(v.endurance)||0)+.5)}));
      window.dispatchEvent(new CustomEvent('game-endurance-progress',{detail:{amount:.5}}));
    },1000);
    return()=>window.clearInterval(id);
  },[]);
  useEffect(()=>{staminaRef.current=stamina;},[stamina]);
  const survivalRef=useRef(survival);
  useEffect(()=>{survivalRef.current=survival;},[survival]);
  const enduranceSkillRef=useRef(Number(combatSkills.endurance)||0);
  useEffect(()=>{enduranceSkillRef.current=Number(combatSkills.endurance)||0;},[combatSkills.endurance]);
  useEffect(()=>{let last=performance.now();const show=()=>{setStaminaVisible(true);staminaHideAt.current=performance.now()+1800;};const tick=()=>{const now=performance.now(),dt=Math.min(.12,(now-last)/1000);last=now;const exerting=!!(speedRef.current||input.current?.sprint||input.current?.jump);const vitals=survivalRef.current||{hunger:100,thirst:100,energy:100};const depleted=Math.min(vitals.hunger??100,vitals.thirst??100,vitals.energy??100);const strain=depleted<15?1.65:depleted<35?1.3:1;const endurance=Math.min(300,Math.max(0,enduranceSkillRef.current));const trainingBenefit=endurance/300;if(exerting){staminaRef.current=Math.max(0,staminaRef.current-dt*23*strain*(1-trainingBenefit*.25));setStamina(staminaRef.current);setStaminaVisible(true);staminaHideAt.current=now+1400;}else{const recovery=(vitals.hunger<15||vitals.thirst<15||vitals.energy<15)?6.5:13;staminaRef.current=Math.min(100,staminaRef.current+dt*recovery*(1+trainingBenefit*.2));setStamina(staminaRef.current);if(now>staminaHideAt.current&&staminaRef.current>=99.5)setStaminaVisible(false);}};const id=window.setInterval(tick,100);window.addEventListener('game-stamina-use',show);return()=>{window.clearInterval(id);window.removeEventListener('game-stamina-use',show);};},[]);
  const driveTrainingRef=useRef({x:null,z:null,at:0});
  const drivingSkillRef=useRef(Number(profile.drivingSkill)||0);
  useEffect(()=>{drivingSkillRef.current=Number(profile.drivingSkill)||0;},[profile.drivingSkill]);
  useEffect(()=>{
    const onMap=e=>{
      const d=e.detail||{},x=Number(d.x)||0,z=Number(d.z)||0;
      setPlayerMapPosition({x,z,yaw:Number(d.yaw)||0});
      if(drivingRef.current){
        const p=driveTrainingRef.current,now=performance.now();
        if(p.x===null||p.z===null){p.x=x;p.z=z;p.at=now;}
        else{
          const distance=Math.hypot(x-p.x,z-p.z);
          if(distance>=8&&now-p.at>=4000){
            p.x=x;p.z=z;p.at=now;
            const nextSkill=Math.min(100,drivingSkillRef.current+.5);drivingSkillRef.current=nextSkill;changeProfile({drivingSkill:nextSkill});
            window.dispatchEvent(new CustomEvent('game-driving-progress',{detail:{distance,amount:.5}}));
          }
        }
      }else{driveTrainingRef.current.x=null;driveTrainingRef.current.z=null;driveTrainingRef.current.at=0;}
    };
    const onHeading=e=>{const d=e.detail||{};setCameraHeading(Number(d.yaw)||0);if(d.direction&&d.direction!=='none')setCameraTurnDirection(d.direction);};
    const onWanted=e=>{const d=e.detail||{};setWantedState({level:Math.max(0,Math.min(6,Number(d.level)||0)),heat:Math.max(0,Math.min(600,Number(d.heat)||0)),zone:d.zone||null,police:Array.isArray(d.police)?d.police:[],escaped:!!d.escaped});};
    const onWantedLevelChange=e=>{
      const level=Math.max(0,Math.min(5,Number(e.detail?.level)||0));
      setWantedState(prev=>({...prev,level,heat:level?Math.max(Number(prev.heat)||0,level*100):0,escaped:false,status:getWantedStatus(level,false,false)}));
    };
    const onPoliceIntercept=e=>{
      setWantedState(prev=>({...prev,level:Math.max(prev.level,Number(e.detail?.wantedLevel)||1),intercepted:true,status:getWantedStatus(Math.max(prev.level,Number(e.detail?.wantedLevel)||1),true,false)}));
      setNotice('ตำรวจเข้าประชิดแล้ว • ระวังการถูกสกัดกั้น');
    };
    const onPoliceDispatchEnded=()=>{
      setWantedState(prev=>({...prev,level:0,heat:0,intercepted:false,escaped:false,status:getWantedStatus(0)}));
    };
    window.addEventListener('game-map-position',onMap);
    window.addEventListener('game-wanted-state',onWanted);
    window.addEventListener('game-wanted-level-change',onWantedLevelChange);
    window.addEventListener('game-police-intercept',onPoliceIntercept);
    window.addEventListener('game-police-dispatch-ended',onPoliceDispatchEnded);
    window.addEventListener('game-camera-heading',onHeading);
    return()=>{
      window.removeEventListener('game-wanted-state',onWanted);
      window.removeEventListener('game-wanted-level-change',onWantedLevelChange);
      window.removeEventListener('game-police-intercept',onPoliceIntercept);
      window.removeEventListener('game-police-dispatch-ended',onPoliceDispatchEnded);
      window.removeEventListener('game-map-position',onMap);
      window.removeEventListener('game-camera-heading',onHeading);
    };
  },[]);
  const [builderType,setBuilderType]=useState('shop');
  const [builderTopDown,setBuilderTopDown]=useState(false);
  const [builderCategory,setBuilderCategory]=useState('all');
  const [builderSearch,setBuilderSearch]=useState('');
  const [builderSelection,setBuilderSelection]=useState(null);
  useEffect(()=>{const onSelection=e=>setBuilderSelection(e.detail||null);window.addEventListener('game-builder-selection',onSelection);return()=>window.removeEventListener('game-builder-selection',onSelection);},[]);
  const [animationLibrary,setAnimationLibrary]=useState([]);
  const [selectedAnimation,setSelectedAnimation]=useState('');
  const [animationSearch,setAnimationSearch]=useState('');
  const [adminClock,setAdminClock]=useState(()=>{try{return JSON.parse(localStorage.getItem('arty-world-admin-clock')||'{"enabled":false,"hours":12}');}catch{return {enabled:false,hours:12};}});
  const isGameAdmin=profile.role==='admin'||profile.isAdmin===true;
  useEffect(()=>{try{localStorage.setItem('arty-world-admin-clock',JSON.stringify(adminClock));}catch{}window.__artyAdminClock=adminClock;},[adminClock]);
  const [graphicsMode,setGraphicsMode]=useState(()=>{try{return localStorage.getItem('arty-world-graphics')||'balanced';}catch{return 'balanced';}});
  useEffect(()=>{try{localStorage.setItem('arty-world-graphics',graphicsMode);}catch{}window.__artyGraphicsMode=graphicsMode;window.dispatchEvent(new CustomEvent('game-graphics-change',{detail:{mode:graphicsMode}}));},[graphicsMode]);
  useEffect(() => { try { localStorage.setItem('arty-world-profile', JSON.stringify(profile)); } catch {} window.__artyProfile=profile; window.dispatchEvent(new CustomEvent('game-profile-change',{detail:profile})); }, [profile]);
  useEffect(()=>{try{localStorage.setItem('arty-survival-state',JSON.stringify(survival));}catch{}const movementMultiplier=(survival.hunger<12||survival.thirst<12||survival.energy<10)?0.68:(survival.hunger<28||survival.thirst<25||survival.energy<25)?0.84:1;window.__artySurvival={...survival,movementMultiplier};window.dispatchEvent(new CustomEvent('game-survival-effects',{detail:window.__artySurvival}));},[survival]);
  useEffect(()=>{let previous=identityChangeRef.current;const now=Date.now();const outfit=profile.outfit||'ชุดพลเมือง',hat=profile.avatarParts?.hat||'none',vehicle=vehicleIdentity||'เดินเท้า';if(previous.outfit!==null&&previous.outfit!==outfit)previous.times.outfit=now;if(previous.hat!==null&&previous.hat!==hat)previous.times.hat=now;if(previous.vehicle!==null&&previous.vehicle!==vehicle)previous.times.vehicle=now;previous.outfit=outfit;previous.hat=hat;previous.vehicle=vehicle;const score=Object.values(previous.times).filter(t=>now-t<120000).length*34;setIdentityMask(Math.min(100,score));window.__artyDisguise={score:Math.min(100,score),outfit,hat,vehicle,changedAt:{...previous.times}};},[profile.outfit,profile.avatarParts?.hat,vehicleIdentity]);
  useEffect(()=>{const id=window.setInterval(()=>{const now=Date.now(),times=identityChangeRef.current.times,score=Object.values(times).filter(t=>now-t<120000).length*34;setIdentityMask(Math.min(100,score));window.__artyDisguise={...(window.__artyDisguise||{}),score:Math.min(100,score)};},5000);return()=>window.clearInterval(id);},[]);
  useEffect(()=>{
    const clampStat=(value,fallback=100)=>Math.max(0,Math.min(100,Number.isFinite(Number(value))?Number(value):fallback));
    const onConsume=e=>{
      const d=e.detail||{},kind=String(d.kind||d.type||'').toLowerCase(),amount=clampStat(d.amount,0);
      if(!amount)return;
      setSurvival(v=>{
        if(kind==='food'||kind==='meal')return {...v,hunger:clampStat(v.hunger+amount),energy:clampStat(v.energy+clampStat(d.energy,8))};
        if(kind==='drink'||kind==='water')return {...v,thirst:clampStat(v.thirst+amount)};
        if(kind==='energy'||kind==='rest')return {...v,energy:clampStat(v.energy+amount)};
        if(kind==='medkit'||kind==='heal')return {...v,health:clampStat(v.health+amount)};
        return v;
      });
    };
    const onDamage=e=>{const amount=Math.max(0,Math.min(100,Number(e.detail?.amount)||0));if(amount){setSurvival(v=>({...v,health:Math.max(0,v.health-amount)}));window.dispatchEvent(new CustomEvent('game-character-action',{detail:{key:'hit',once:true}}));}};
    const onRest=e=>{const hours=Math.max(.5,Math.min(12,Number(e.detail?.hours)||8));window.__artyWorldTimeOffset=(Number(window.__artyWorldTimeOffset)||0)+hours;setSurvival(v=>{const next={...v,energy:clampStat(v.energy+100),health:clampStat(v.health+18)};try{localStorage.setItem('arty-survival-state',JSON.stringify(next));}catch{}return next;});setStamina(100);staminaRef.current=100;try{localStorage.setItem('arty-world-time-offset',String(window.__artyWorldTimeOffset));localStorage.setItem('arty-world-profile',JSON.stringify(window.__artyProfile||{}));}catch{}window.dispatchEvent(new CustomEvent('game-world-time-advanced',{detail:{hours,totalOffset:window.__artyWorldTimeOffset}}));window.dispatchEvent(new CustomEvent('game-character-action',{detail:{key:'sleep',once:true}}));};
    window.addEventListener('game-survival-consume',onConsume);
    window.addEventListener('game-player-damage',onDamage);
    window.addEventListener('game-player-rest',onRest);
    let last=Date.now();
    const id=window.setInterval(()=>{
      const now=Date.now(),dt=Math.min(5,(now-last)/1000);last=now;
      setSurvival(v=>{
        const exertion=staminaRef.current<96;
        const hunger=Math.max(0,v.hunger-dt*(exertion?.018:.012));
        const thirst=Math.max(0,v.thirst-dt*(exertion?.032:.019));
        const energy=Math.max(0,Math.min(100,v.energy+(exertion?-dt*.16:dt*.045)));
        const starvation=(hunger<=0||thirst<=0)?dt*.22:0;
        const recovery=hunger>15&&thirst>15&&energy>35?dt*.008:0;
        return {hunger,thirst,energy,health:Math.max(0,Math.min(100,v.health-starvation+recovery))};
      });
    },1000);
    return()=>{window.clearInterval(id);window.removeEventListener('game-survival-consume',onConsume);window.removeEventListener('game-player-damage',onDamage);window.removeEventListener('game-player-rest',onRest);};
  },[]);
  const changeProfile = patch => setProfile(p => ({...p,...patch}));
  useEffect(()=>{
    const onRange=e=>{const marker=e.detail?.marker||null;setInteractionNearby(marker);if(!marker)setInteractionMenu('');};
    const onKey=e=>{
      if(e.code!=='KeyE'||e.repeat||interactionMenu||!interactionNearby)return;
      if(e.target instanceof HTMLElement&&['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
      e.preventDefault();setInteractionMenu(interactionNearby.type);
    };
    window.addEventListener('game-interaction-range',onRange);
    window.addEventListener('keydown',onKey);
    return()=>{window.removeEventListener('game-interaction-range',onRange);window.removeEventListener('keydown',onKey);};
  },[interactionNearby,interactionMenu]);
  const commitFuelPurchase=()=>{
    if(interactionNearby?.type!=='gas')return;
    if(!driving){setNotice('กรุณานำรถหรือมอเตอร์ไซค์เข้ามาที่หัวจ่ายก่อนเติมน้ำมัน');return;}
    const amount=Math.max(0,Math.min(100,Number(fuelPayment)||0));
    const unitPrice=({'91':36,'92':38,'diesel':33,'epower':30})[fuelGrade]||36;
    const liters=Math.min(Math.max(0,100-vehicleFuel.fuel),amount/unitPrice);
    const cost=Math.ceil(liters*unitPrice);
    if(cost<=0){setNotice('กรุณาระบุยอดเงินและตรวจสอบระดับน้ำมัน');return;}
    if(Number(profile.cash||0)<cost){setNotice('เงินสดไม่เพียงพอสำหรับเติมน้ำมัน');return;}
    changeProfile({cash:Number(profile.cash||0)-cost});
    window.dispatchEvent(new CustomEvent('game-refuel-apply',{detail:{amount:liters,fuelType:fuelGrade}}));
    setNotice('เติมน้ำมันสำเร็จ '+liters.toFixed(2)+' ลิตร • ฿'+cost.toLocaleString('th-TH'));
    setInteractionMenu('');
  };
  const commitAtmTransaction=()=>{
    if(interactionNearby?.type!=='atm')return;
    const amount=Math.floor(Math.max(0,Number(atmAmount)||0));
    if(!amount){setNotice('กรุณากรอกจำนวนเงิน');return;}
    const balance=Number(profile.bankBalance||0),cash=Number(profile.cash||0);
    if(atmTarget==='deposit'){
      if(cash<amount){setNotice('เงินสดไม่เพียงพอ');return;}
      changeProfile({cash:cash-amount,bankBalance:balance+amount,bankLedger:[...(profile.bankLedger||[]),{type:'ฝากเงิน',amount,at:Date.now()}]});
    }else if(atmTarget==='withdraw'){
      if(balance<amount){setNotice('ยอดเงินในบัญชีไม่เพียงพอ');return;}
      changeProfile({cash:cash+amount,bankBalance:balance-amount,bankLedger:[...(profile.bankLedger||[]),{type:'ถอนเงิน',amount,at:Date.now()}]});
    }else if(atmTarget==='transfer'){
      const account=atmAccount.replace(/\\D/g,'');
      if(account.length<8){setNotice('กรุณากรอกเลขบัญชีปลายทางอย่างน้อย 8 หลัก');return;}
      if(balance<amount){setNotice('ยอดเงินในบัญชีไม่เพียงพอ');return;}
      changeProfile({bankBalance:balance-amount,bankLedger:[...(profile.bankLedger||[]),{type:'โอนเงินออก',account,amount,at:Date.now()}]});
    }else if(atmTarget==='pay'){
      if(balance<amount){setNotice('ยอดเงินในบัญชีไม่เพียงพอ');return;}
      const billName=({electric:'ค่าไฟฟ้า',water:'ค่าน้ำประปา',internet:'ค่าอินเทอร์เน็ต'})[atmBill]||'ค่าบริการ';
      changeProfile({bankBalance:balance-amount,bankLedger:[...(profile.bankLedger||[]),{type:'ชำระ'+billName,amount,at:Date.now()}]});
    }else{setNotice('เลือกประเภทรายการก่อน');return;}
    const actionLabel=({deposit:'ฝากเงิน',withdraw:'ถอนเงิน',transfer:'บันทึกคำสั่งโอนเงิน',pay:'ชำระบิล'})[atmTarget]||'ทำรายการ';
    setNotice(actionLabel+' ฿'+amount.toLocaleString('th-TH')+' สำเร็จ (บันทึกในเครื่อง)');
    setInteractionMenu('');
  };
  const commitRepairService=()=>{
    if(interactionNearby?.type!=='repair')return;
    if(!driving){setNotice('นำรถหรือมอเตอร์ไซค์เข้าจุดซ่อมก่อน');return;}
    const damage=100-vehicleCondition,cost=Math.max(0,Math.ceil(damage*35));
    if(damage<1){setNotice('ยานพาหนะอยู่ในสภาพสมบูรณ์แล้ว');return;}
    if(Number(profile.cash||0)<cost){setNotice('เงินสดไม่เพียงพอ • ค่าซ่อม ฿'+cost.toLocaleString('th-TH'));return;}
    changeProfile({cash:Number(profile.cash||0)-cost});window.dispatchEvent(new Event('game-vehicle-repair-apply'));
    setVehicleCondition(100);setNotice('ซ่อมยานพาหนะเรียบร้อย • ฿'+cost.toLocaleString('th-TH'));setInteractionMenu('');
  };
  const commitHospitalService=()=>{
    if(interactionNearby?.type!=='hospital')return;
    if(driving){setNotice('ลงจากยานพาหนะก่อนเข้ารับการรักษา');return;}
    const cost=survival.health<100?250:0;
    if(!cost){setNotice('สุขภาพสมบูรณ์แล้ว');return;}
    if(Number(profile.cash||0)<cost){setNotice('เงินสดไม่เพียงพอ • ค่ารักษา ฿250');return;}
    changeProfile({cash:Number(profile.cash||0)-cost});setSurvival(v=>({...v,health:100}));
    setNotice('รักษาพยาบาลเรียบร้อย • ฟื้นฟูสุขภาพเต็ม 100%');setInteractionMenu('');
  };
  const buyServiceItem=(kind)=>{
    if(interactionNearby?.type!=='shop')return;
    const item=kind==='food'?{label:'อาหาร',price:60,event:{kind:'food',amount:38,energy:8}}:{label:'น้ำดื่ม',price:25,event:{kind:'drink',amount:45}};
    if(Number(profile.cash||0)<item.price){setNotice('เงินสดไม่เพียงพอสำหรับซื้อ'+item.label);return;}
    changeProfile({cash:Number(profile.cash||0)-item.price});window.dispatchEvent(new CustomEvent('game-survival-consume',{detail:item.event}));
    setNotice('ซื้อ'+item.label+'แล้ว • ฿'+item.price);setInteractionMenu('');
  };
  const roleplayXpAwardAt=useRef(0);
  useEffect(()=>{
    const award=e=>{
      const now=performance.now(),d=e.detail||{};
      if(now-roleplayXpAwardAt.current<1800)return;
      const kind=String(d.kind||'');
      const xp=kind==='fire'?1:kind==='melee'||kind==='kick'?1.5:kind==='driving'?1:kind==='endurance'?1:0;
      if(!xp)return;
      roleplayXpAwardAt.current=now;
      setProfile(p=>{
        let level=Math.max(1,Number(p.level)||1),totalXp=Math.max(0,Number(p.xp)||0)+xp;
        let required=level*100;
        while(totalXp>=required&&level<100){totalXp-=required;level++;required=level*100;}
        return {...p,xp:totalXp,level};
      });
    };
    window.addEventListener('game-combat-progress',award);
    window.addEventListener('game-driving-progress',award);
    window.addEventListener('game-endurance-progress',award);
    return()=>{
      window.removeEventListener('game-combat-progress',award);
      window.removeEventListener('game-driving-progress',award);
      window.removeEventListener('game-endurance-progress',award);
    };
  },[]);
  const previousCash=useRef(profile.cash);
  useEffect(()=>{if(previousCash.current!==profile.cash){const delta=Number(profile.cash||0)-Number(previousCash.current||0);previousCash.current=profile.cash;setCashHudDelta(delta);setCashHudVisible(true);if(cashHudTimer.current)window.clearTimeout(cashHudTimer.current);cashHudTimer.current=window.setTimeout(()=>setCashHudVisible(false),2800);}return()=>{if(cashHudTimer.current)window.clearTimeout(cashHudTimer.current);};},[profile.cash]);

  const chooseJob = job => { changeProfile({job}); setNotice('รับอาชีพ '+job+' แล้ว'); };
  const buyHome = (name,cost) => { if(profile.cash<cost){setNotice('เงินไม่เพียงพอ');return;} changeProfile({cash:profile.cash-cost,home:name});setNotice('ซื้อ '+name+' สำเร็จ'); };
  const chooseOutfit = (outfit,color) => { changeProfile({outfit,outfitColor:color,characterAsset:''});window.dispatchEvent(new CustomEvent('game-change-outfit',{detail:{outfit,color}}));setNotice('เปลี่ยนเป็น '+outfit+' แล้ว'); };
  const chooseCharacterAsset=asset=>{changeProfile({characterAsset:asset});window.dispatchEvent(new CustomEvent('game-profile-change',{detail:{...profile,characterAsset:asset}}));setNotice('เปลี่ยนโมเดลตัวละครแล้ว');};
  const chooseCharacterColor=(kind,color)=>{changeProfile({[kind]:color});window.dispatchEvent(new CustomEvent('game-change-character',{detail:{[kind]:color}}));setNotice('บันทึกการปรับแต่งตัวละครแล้ว');};
  const chooseAvatarPart=(key,value)=>{const avatarParts={...(profile.avatarParts||{}),[key]:value};changeProfile({avatarParts});window.dispatchEvent(new CustomEvent('game-avatar-customize',{detail:avatarParts}));setNotice('ปรับแต่งตัวละครแล้ว');};
  const startMission = (name,x,z) => { setActiveMission(name);window.dispatchEvent(new CustomEvent('game-start-mission',{detail:{name,x,z}}));setPanel('');setNotice('รับภารกิจแล้ว: '+name+' • ไปยังจุดหมายบนแผนที่'); };
  useEffect(()=>{const arrived=()=>{setActiveMission('');setMissionRoute(null);setProfile(p=>({...p,cash:p.cash+750,xp:p.xp+100,completed:p.completed+1}));setNotice('ถึงจุดหมายแล้ว! ภารกิจสำเร็จ รับ ฿750 และ 100 XP');};window.addEventListener('game-mission-arrived',arrived);return()=>window.removeEventListener('game-mission-arrived',arrived);},[]);
  useEffect(()=>{const ready=e=>{const items=e.detail?.items||[];setAnimationLibrary(items);setSelectedAnimation(current=>current||items[0]?.key||'');};window.addEventListener('game-animation-library-ready',ready);if(Array.isArray(window.__artyAnimationLibrary))ready({detail:{items:window.__artyAnimationLibrary}});return()=>window.removeEventListener('game-animation-library-ready',ready);},[]);
  const playSelectedAnimation=()=>{if(!selectedAnimation)return;window.dispatchEvent(new CustomEvent('game-play-animation',{detail:{key:selectedAnimation,once:true}}));setNotice('เล่นท่าทางแอนิเมชันแล้ว');};

  const drivingRef = useRef(false);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const input = useRef({ forward: false, back: false, left: false, right: false, sprint: false, gas: false, brake: false, jump: false });
  const touch = useRef({ x: 0, y: 0, active: false });
  useEffect(()=>{
    const onNearby=e=>setNearbyVehicle(e.detail?.nearby?{label:e.detail.label||'รถยนต์',distance:Number(e.detail.distance)||0}:null);
    const onArmor=e=>setArmor(Math.max(0,Math.min(100,Number(e.detail?.value??e.detail?.armor)||0)));
    const onRoute=e=>{const x=Number(e.detail?.x),z=Number(e.detail?.z);setMissionRoute(Number.isFinite(x)&&Number.isFinite(z)?{x,z}:null);};
    window.addEventListener('game-nearby-vehicle',onNearby);window.addEventListener('game-player-armor',onArmor);window.addEventListener('game-start-mission',onRoute);
    return ()=>{window.removeEventListener('game-nearby-vehicle',onNearby);window.removeEventListener('game-player-armor',onArmor);window.removeEventListener('game-start-mission',onRoute);};
  },[]);
  const cameraDrag = useRef({ active: false, x: 0, y: 0 });
  const [autoWalking,setAutoWalking]=useState(false);
  const builderModeRef = useRef(false);
  useEffect(()=>{builderModeRef.current=panel==='builder';if(panel==='builder'){setBuilderTopDown(true);window.dispatchEvent(new CustomEvent('game-builder-view',{detail:{topDown:true}}));}window.dispatchEvent(new CustomEvent('game-builder-mode',{detail:{active:panel==='builder'}}));},[panel]);

  // Capture actionable startup diagnostics; the previous one-line banner hid the stack.
  useEffect(() => {
    const showFailure = (reason, stack = '') => {
      const host = mountRef.current;
      if (!host) return;
      let panel = host.querySelector('.game-runtime-error');
      if (!panel) {
        panel = document.createElement('div');
        panel.className = 'game-runtime-error';
        panel.setAttribute('role', 'alert');
        host.appendChild(panel);
      }
      const message = String(reason || 'Unknown error').slice(0, 500);
      const imageDiagnostics = window.__artyImageLoadDiagnostics || {};
      const imageFailure = window.__artyImageLoadFailure || {};
      const imageHistory = Array.isArray(window.__artyImageLoadHistory) ? window.__artyImageLoadHistory.slice(-10) : [];
      const modelDiagnostics = window.__artyLastGLBLoad || {};
      const diagnostic = ['Arty World Crime Online startup error', message, String(stack || '').slice(0, 3500), 'Last GLB: ' + JSON.stringify(modelDiagnostics).slice(0, 1800), 'Last image/texture: ' + JSON.stringify(imageDiagnostics).slice(0, 1800), 'Image failure: ' + JSON.stringify(imageFailure).slice(0, 2200), 'Recent image loads: ' + JSON.stringify(imageHistory).slice(0, 4200), 'User agent: ' + navigator.userAgent, 'Viewport: ' + window.innerWidth + 'x' + window.innerHeight].filter(Boolean).join('\n');
      panel.replaceChildren();
      const heading = document.createElement('strong');
      heading.textContent = 'เกมเริ่มทำงานไม่สำเร็จ';
      const summary = document.createElement('p');
      summary.textContent = message + ' • กรุณาคัดลอกรายละเอียดส่งกลับมา';
      const details = document.createElement('pre');
      details.textContent = diagnostic;
      details.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;max-height:32vh;overflow:auto;font-size:11px;text-align:left;background:#101923;padding:10px;border-radius:8px;user-select:text';
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.textContent = 'คัดลอกรายละเอียดข้อผิดพลาด';
      copy.style.cssText = 'padding:10px 14px;border:0;border-radius:8px;background:#62c7e8;color:#07131c;font-weight:700';
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(diagnostic);
          copy.textContent = 'คัดลอกแล้ว • วางส่งในแชตได้เลย';
        } catch {
          const range = document.createRange();
          range.selectNodeContents(details);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          copy.textContent = 'เลือกข้อความแล้ว • กดคัดลอก';
        }
      });
      panel.append(heading, summary, details, copy);
    };
    const onError = event => showFailure(event.message || event.error?.message || 'JavaScript error', event.error?.stack || event.filename || '');
    const onRejection = event => showFailure(event.reason?.message || event.reason || 'Async loading error', event.reason?.stack || '');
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
    // The legacy world is retained only as a reversible fallback. The default game
    // now boots the clean, deterministic procedural world with no remote GLB dependency.
    let useLegacyWorld = new URLSearchParams(window.location.search).get('legacyworld') === '1';
    if (!useLegacyWorld) {
      try {
        return createFreshWorld(host);
      } catch (error) {
        console.error('[ArtyWorld] Fresh world startup failed; switching to legacy renderer:', error);
        // Remove partial startup nodes before the independent fallback world is created.
        host.querySelectorAll('canvas,button,.game-runtime-error').forEach(node => node.remove());
        const notice = document.createElement('div');
        notice.className = 'game-runtime-error';
        // Diagnostic: display the full source-mapped startup stack in the viewport.
        notice.textContent = 'ระบบฉากใหม่เริ่มต้นไม่สำเร็จ กำลังเปิดระบบสำรอง\n' + String(error?.message || error) + '\n' + String(error?.stack || 'No stack available');
        notice.style.cssText = 'position:absolute;z-index:9999;top:8px;left:8px;right:8px;max-height:56vh;overflow:auto;padding:9px 12px;border-radius:10px;background:rgba(12,18,25,.97);color:#fff;font:11px/1.4 monospace;white-space:pre-wrap;overflow-wrap:anywhere;pointer-events:auto';
        host.appendChild(notice);
        window.setTimeout(() => notice.remove(), 45000);
        useLegacyWorld = true;
      }
    }
    const debug3d = new URLSearchParams(window.location.search).get('debug3d') === '1';
    let debugPanel = null;
    if (debug3d) {
      debugPanel = document.createElement('pre');
      debugPanel.className = 'game-runtime-error';
      debugPanel.style.cssText = 'position:absolute;z-index:30;inset:auto 8px 8px 8px;max-height:38vh;overflow:auto;margin:0;padding:10px;background:rgba(4,12,20,.94);color:#d8f6ff;border:1px solid #6bdcff;border-radius:10px;font:11px/1.45 monospace;white-space:pre-wrap;pointer-events:auto;user-select:text';
      debugPanel.textContent = 'กำลังตรวจระบบ 3D...';
      host.appendChild(debugPanel);
    }
    const scene = new THREE.Scene();
    // Clearer tropical distance haze keeps the expanded town readable on phones.
    scene.background = new THREE.Color(0x071126);
    scene.fog = new THREE.FogExp2(0x10152b, 0.00062);
    const camera = new THREE.PerspectiveCamera(68, (host.clientWidth||window.innerWidth||1) / (host.clientHeight||window.innerHeight||1), 0.1, 3200);
    // Reversible material-isolation mode: bypass scene materials and fog without changing world geometry.
    const debugMaterialMode = debug3d && new URLSearchParams(window.location.search).get('debugmaterial') === 'normal';
    // Device-aware rendering: prioritise stable frame time on Android phones.
    const narrowRenderTarget=(host.clientWidth||window.innerWidth||0)<=1280;
    const mobileQuality = window.matchMedia('(max-width: 1280px)').matches || narrowRenderTarget || /Android|iPhone|iPad/i.test(navigator.userAgent);
    const memoryGB = navigator.deviceMemory || 4;
    const cpuCores = navigator.hardwareConcurrency || 4;
    // navigator.deviceMemory is a coarse browser estimate (commonly 2/4/8 GB), not an exact RAM reading.
    // Keep 2 GB devices conservative; 3–4 GB use balanced defaults; 6–8 GB may use high quality.
    const lowEndDevice = mobileQuality && (memoryGB <= 2 || cpuCores <= 4);
    // Mid-tier desktop browsers and constrained GPUs use compact static city facades.
    // This reduces thousands of per-window draw calls without changing the hero rig or PBR materials.
    const compactScene = mobileQuality || memoryGB <= 4 || cpuCores <= 4;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !mobileQuality, alpha: false, powerPreference: mobileQuality ? 'low-power' : 'high-performance', failIfMajorPerformanceCaveat: false });
    } catch (error) {
      const fallback=document.createElement('div');fallback.className='game-runtime-error';fallback.textContent='เปิดระบบกราฟิก 3D ไม่สำเร็จ: '+String(error?.message||error).slice(0,180)+' • กรุณาเปิด Hardware Acceleration และลองใช้ Chrome รุ่นล่าสุด';host.appendChild(fallback);return ()=>{if(host.contains(fallback))host.removeChild(fallback);};
    }
    // Bound the initial GPU workload: the legacy scene contains 10k+ meshes and can exhaust mobile/driver contexts.
    const safePixelRatio=Math.min(window.devicePixelRatio||1,mobileQuality?(lowEndDevice?0.9:1.2):1.35);
    renderer.setPixelRatio(safePixelRatio);
    renderer.setSize(host.clientWidth||window.innerWidth||1, host.clientHeight||window.innerHeight||1);
    // Avoid synchronous shadow-map allocation for the very dense procedural scene; keep baked/contact shading and all material detail.
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = mobileQuality ? 1.04 : 1.12;
    // Modern physically based light response while retaining the classic PC-era contrast grade.
    if ('useLegacyLights' in renderer) renderer.useLegacyLights = false;
    renderer.setClearColor(0x071126, 1);
    if (debugMaterialMode) {
      scene.overrideMaterial = new THREE.MeshNormalMaterial({side: THREE.DoubleSide});
      renderer.toneMapping = THREE.NoToneMapping;
    }
    host.appendChild(renderer.domElement);
    // A camera-visible, unlit test marker isolates camera/rendering from world materials.
    let debugMarker = null;
    if (debug3d) {
      debugMarker = new THREE.Mesh(new THREE.BoxGeometry(1.8,1.8,1.8), new THREE.MeshBasicMaterial({color:0xff00cc,wireframe:false}));
      debugMarker.position.set(2.5,2.1,8);
      scene.add(debugMarker);
    }

    scene.add(new THREE.HemisphereLight(0x304f8a, 0x17111f, 0.42));
    scene.add(new THREE.AmbientLight(0x8797c8, 0.18));
    const coolFill = new THREE.DirectionalLight(0x789bdf, 0.32);
    coolFill.position.set(48, 26, -38); scene.add(coolFill);
    const sun = new THREE.DirectionalLight(0x9bb9ff, 0.16);
    sun.position.set(-42, 72, 32); sun.castShadow = !mobileQuality;
    sun.shadow.mapSize.set(lowEndDevice ? 512 : mobileQuality ? 1024 : 2048, lowEndDevice ? 512 : mobileQuality ? 1024 : 2048);
    // Keep the real-time shadow frustum tight around the player instead of wasting
    // texels on the entire world; it will follow the player in the render loop.
    sun.shadow.camera.left = -52; sun.shadow.camera.right = 52;
    sun.shadow.camera.top = 52; sun.shadow.camera.bottom = -52;
    sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 220;
    sun.shadow.bias = -0.00018; sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 3; scene.add(sun); scene.add(sun.target);

    const detectedGraphicsTier = (memoryGB <= 2 || cpuCores <= 2) ? 'low' : ((memoryGB >= 6 && cpuCores >= 6) ? 'high' : 'balanced');
    const graphicsProfiles = {
      low: {pixelRatio: mobileQuality ? (lowEndDevice ? 0.9 : 1.12) : 1.15, shadows: false, shadowSize: 512, fog: 0.00078},
      balanced: {pixelRatio: mobileQuality ? (lowEndDevice ? 0.96 : 1.28) : 1.7, shadows: !lowEndDevice, shadowSize: mobileQuality ? 768 : 1536, fog: 0.00058},
      // Typical phones render above native CSS resolution; only genuinely low-memory/low-core devices stay below 1x.
      high: {pixelRatio: mobileQuality ? (lowEndDevice ? 1.0 : 1.4) : 2.0, shadows: true, shadowSize: mobileQuality ? 1024 : 2048, fog: 0.00046}
    };
    let activeGraphicsTier = 'balanced';
    const applyGraphicsMode = mode => {
      let tier = mode === 'auto' ? detectedGraphicsTier : mode;
      // A manual setting cannot force unsafe high quality on very constrained phones.
      if (memoryGB <= 2 || cpuCores <= 2) tier = 'low';
      else if (memoryGB <= 4 && tier === 'high') tier = 'balanced';
      else if (mobileQuality && tier === 'high' && (memoryGB < 6 || cpuCores < 6)) tier = 'balanced';
      const profile = graphicsProfiles[tier] || graphicsProfiles[detectedGraphicsTier];
      activeGraphicsTier = tier;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.pixelRatio));
      renderer.setSize(host.clientWidth || window.innerWidth || 1, host.clientHeight || window.innerHeight || 1);
      renderer.shadowMap.enabled = profile.shadows;
      sun.castShadow = profile.shadows;
      sun.shadow.mapSize.set(profile.shadowSize, profile.shadowSize);
      sun.shadow.needsUpdate = true;
      scene.fog.density = debugMaterialMode ? 0 : profile.fog;
      renderer.domElement.dataset.graphicsTier = tier;
      renderer.domElement.dataset.deviceMemory = String(memoryGB);
    };
    const onGraphicsChange = event => {savedGraphicsMode=event.detail?.mode||'auto';applyGraphicsMode(savedGraphicsMode);adaptivePixelRatio=renderer.getPixelRatio();};
    window.addEventListener('game-graphics-change', onGraphicsChange);
    let savedGraphicsMode = 'auto';
    try { savedGraphicsMode = localStorage.getItem('arty-world-graphics') || 'auto'; } catch {}
    applyGraphicsMode(savedGraphicsMode);
    let adaptiveWindowStart = performance.now(), adaptiveFrameCount = 0, adaptiveSampleAt = adaptiveWindowStart;
    let adaptivePixelRatio = renderer.getPixelRatio();
    let adaptiveShadowsReduced = false;
    const adaptivePixelFloor = mobileQuality ? (lowEndDevice ? 0.82 : 1.02) : 0.95;
    const adaptivePixelCeiling = () => Math.min(window.devicePixelRatio || 1, graphicsProfiles[activeGraphicsTier].pixelRatio);

    const mat = (color, roughness = 0.88, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const makeNoiseTexture=(base,spread=18)=>{
      // Higher-resolution multi-scale surface grain for desktop; keep phone uploads bounded.
      const size=mobileQuality?384:1024;
      const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
      const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,size,size);
      const grains=mobileQuality?5200:52000;
      for(let i=0;i<grains;i++){
        const v=Math.floor(Math.random()*spread),alpha=.07+Math.random()*.12;
        ctx.fillStyle=`rgba(${v},${v},${v},${alpha})`;
        const radius=mobileQuality?.8:0.65+Math.random()*1.5;
        ctx.fillRect(Math.random()*size,Math.random()*size,radius,radius);
      }
      const stains=mobileQuality?36:180;
      for(let i=0;i<stains;i++){
        const x=Math.random()*size,y=Math.random()*size,r=8+Math.random()*(mobileQuality?28:72);
        const gradient=ctx.createRadialGradient(x,y,1,x,y,r);
        gradient.addColorStop(0,`rgba(18,20,18,${mobileQuality?.035:.045})`);
        gradient.addColorStop(1,'rgba(18,20,18,0)');
        ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      }
      const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;return tex;
    };
    const asphaltMap=makeNoiseTexture('#45494b',48);asphaltMap.repeat.set(5,35);
    // Fine hairline wear and repaired seams make asphalt read as a road surface at close range.
    if(!mobileQuality){
      const roadCanvas=asphaltMap.image,roadCtx=roadCanvas.getContext('2d');
      for(let i=0;i<95;i++){
        const x=Math.random()*roadCanvas.width,y=Math.random()*roadCanvas.height;
        roadCtx.beginPath();roadCtx.moveTo(x,y);
        roadCtx.lineTo(x+(Math.random()-.5)*28,y+4+Math.random()*34);
        roadCtx.lineWidth=.45+Math.random()*.65;
        roadCtx.strokeStyle=i%3===0?'rgba(190,185,165,.10)':'rgba(8,10,11,.18)';
        roadCtx.stroke();
      }
      asphaltMap.needsUpdate=true;
    }
    const concreteMap=makeNoiseTexture('#aaa89f',28);concreteMap.repeat.set(4,35);
    const terrainMap=makeNoiseTexture('#71885a',34);terrainMap.repeat.set(85,85);
    const facadeMap=makeNoiseTexture('#e4e0d6',22);facadeMap.repeat.set(1.2,2.4);
    // Convert the procedural surface grain into tangent-space normal maps.
    // This adds real light-response detail without downloading large texture assets.
    const makeNormalTexture=(source,strength=2.2)=>{
      const sourceCanvas=source;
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
    // Tropical broadleaf trees: varied crowns, visible roots and mobile-friendly geometry.
    const tree = (x,z,s=1) => {
      const bark=mat(0x68432d,.96),leafMats=[mat(0x294f30,.98),mat(0x3d7138,.96),mat(0x588b45,.94),mat(0x71984d,.96)];
      const rootCount=mobileQuality?3:5;
      for(let r=0;r<rootCount;r++){
        const a=r*Math.PI*2/rootCount;
        const root=new THREE.Mesh(new THREE.CylinderGeometry(.035*s,.19*s,1.05*s,20,4),bark);
        root.position.set(x+Math.cos(a)*.38*s,.34*s,z+Math.sin(a)*.38*s);
        root.rotation.z=Math.cos(a)*.42;root.rotation.x=Math.sin(a)*.42;root.castShadow=true;scene.add(root);
      }
      const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16*s,.4*s,3.35*s,activeGraphicsTier==='high'?32:mobileQuality?10:18,activeGraphicsTier==='high'?6:3),bark);
      trunk.position.set(x,1.65*s,z);trunk.castShadow=true;trunk.receiveShadow=true;scene.add(trunk);
      const branchCount=mobileQuality?3:5;
      for(let b=0;b<branchCount;b++){
        const a=b*Math.PI*2/branchCount;
        const branch=new THREE.Mesh(new THREE.CylinderGeometry(.045*s,.12*s,1.45*s,activeGraphicsTier==='high'?16:mobileQuality?6:10,activeGraphicsTier==='high'?4:2),bark);
        branch.position.set(x+Math.cos(a)*.52*s,2.55*s,z+Math.sin(a)*.52*s);
        branch.rotation.z=Math.cos(a)*.62;branch.rotation.x=-Math.sin(a)*.62;branch.castShadow=true;scene.add(branch);
      }
      const crowns=[[0,3.45,0,1.18],[-.72,3.18,.18,.82],[.72,3.22,-.16,.86],[0,4.12,.12,.9],[-.4,3.78,-.62,.72],[.42,3.72,.62,.76]];
      const crownSegments=activeGraphicsTier==='high'?48:mobileQuality?28:36;
      crowns.forEach((p,i)=>{
        const crown=new THREE.Mesh(new THREE.SphereGeometry(p[3]*s,crownSegments,activeGraphicsTier==='high'?32:mobileQuality?18:24),leafMats[i%leafMats.length]);
        crown.position.set(x+p[0]*s,p[1]*s,z+p[2]*s);
        crown.scale.set(1,1.08+(i%2)*.08,1.02);crown.rotation.y=(i*1.7)%Math.PI;
        crown.castShadow=!mobileQuality;crown.receiveShadow=true;scene.add(crown);
      });
    };

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2800,2800), groundMat);
    ground.rotation.x = -Math.PI/2; ground.position.y = -0.12; ground.receiveShadow = true; scene.add(ground);
    // Procedural tropical roadside ecology: instanced vegetation keeps draw calls low.
    const foliageGroup=new THREE.Group(); scene.add(foliageGroup);
    const shrubGeo=new THREE.SphereGeometry(1,28,20);
    const shrubMats=[mat(0x477747,.98),mat(0x5b8b4c,.98),mat(0x386641,.98)];
    const shrubInstances=shrubMats.map(m=>new THREE.InstancedMesh(shrubGeo,m,mobileQuality?60:260));
    shrubInstances.forEach(mesh=>{mesh.castShadow=true;mesh.receiveShadow=true;foliageGroup.add(mesh);});
    const grassGeo=new THREE.ConeGeometry(.16,.65,18,4);
    const grassMat=mat(0x6d8d4b,1);
    const grassInstances=new THREE.InstancedMesh(grassGeo,grassMat,mobileQuality?120:1250);
    grassInstances.receiveShadow=true;foliageGroup.add(grassInstances);
    const dummy=new THREE.Object3D();
    let shrubCounts=[0,0,0], grassCount=0, seed=9137;
    const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    const foliageRoadAxes=[-600,-510,-420,-330,-240,-150,0,150,240,330,420,510,600];
    const onRoadCorridor=(v,clearance=25)=>foliageRoadAxes.some(axis=>Math.abs(v-axis)<clearance);
    // Planting is laid out in deliberate verge strips beside roads and in park pockets,
    // rather than scattered randomly across carriageways or building lots.
    const plantingSites=[];
    for(const axis of foliageRoadAxes){
      for(let side of [-1,1]){
        for(let along=-660;along<=660;along+=92){
          if(foliageRoadAxes.some(cross=>Math.abs(along-cross)<24))continue;
          let x=axis+side*36+(rand()-.5)*3;
          let z=along+(rand()-.5)*8;
          if(Math.abs(x)<92&&Math.abs(z)<132)continue;
          plantingSites.push([x,z]);
        }
      }
    }
    // Small green pockets in residential blocks and beside the market plaza.
    for(const [cx,cz] of [[-690,-690],[690,-690],[-690,690],[690,690],[-690,0],[690,0],[0,-690],[0,690]]){
      for(let row=-2;row<=2;row++)for(let col=-2;col<=2;col++){
        plantingSites.push([cx+col*8+(rand()-.5)*2,cz+row*8+(rand()-.5)*2]);
      }
    }
    const maxShrubs=mobileQuality?60:260;
    for(let i=0;i<Math.min(maxShrubs,plantingSites.length);i++){
      const [x,z]=plantingSites[i];
      if(onRoadCorridor(x,27)||onRoadCorridor(z,27))continue;
      const type=i%3,mesh=shrubInstances[type],idx=shrubCounts[type]++;
      dummy.position.set(x,.48,z);const scale=.65+rand()*.55;
      dummy.scale.set(scale,.5+rand()*.45,scale);dummy.rotation.y=rand()*Math.PI*2;dummy.updateMatrix();
      mesh.setMatrixAt(idx,dummy.matrix);
    }
    shrubInstances.forEach((mesh,i)=>{mesh.count=shrubCounts[i];mesh.instanceMatrix.needsUpdate=true;});
    const maxGrass=mobileQuality?120:1250;
    for(let i=0;i<Math.min(maxGrass,plantingSites.length*2);i++){
      const [baseX,baseZ]=plantingSites[i%plantingSites.length];
      const x=baseX+(rand()-.5)*12,z=baseZ+(rand()-.5)*12;
      if(onRoadCorridor(x,24)||onRoadCorridor(z,24))continue;
      if(Math.abs(x)<65&&Math.abs(z)<105)continue;
      dummy.position.set(x,.12,z);dummy.scale.set(.55+rand()*.45,.55+rand()*.55,.55+rand()*.45);
      dummy.rotation.y=rand()*Math.PI*2;dummy.updateMatrix();grassInstances.setMatrixAt(grassCount++,dummy.matrix);
    }
    grassInstances.count=grassCount;grassInstances.instanceMatrix.needsUpdate=true;
    // Palm trees add a recognisable tropical silhouette at major roads and districts.
    // Instanced Thai-style tropical palms remain enabled on phones at a reduced density.
    const palmCount=mobileQuality?28:90,palmFronds=7;
    const palmTrunkGeo=new THREE.CylinderGeometry(.16,.34,5.8,28,8);
    const palmTrunkMat=mat(0x795438,.98),palmLeafGeo=new THREE.ConeGeometry(2.45,.34,24,5);
    const palmLeafMat=mat(0x347447,.95);
    const palmTrunks=new THREE.InstancedMesh(palmTrunkGeo,palmTrunkMat,palmCount);
    const palmLeaves=new THREE.InstancedMesh(palmLeafGeo,palmLeafMat,palmCount*palmFronds);
    palmTrunks.castShadow=!mobileQuality;palmLeaves.castShadow=!mobileQuality;
    let placedPalms=0;
    for(let i=0;i<palmCount;i++){
      const x=(rand()-.5)*1750,z=(rand()-.5)*1750;
      if(onRoadCorridor(x,30)||onRoadCorridor(z,30))continue;
      if(Math.abs(x)<100&&Math.abs(z)<130)continue;
      const palmIndex=placedPalms++,scale=.78+rand()*.48;
      dummy.position.set(x,2.9*scale,z);dummy.scale.setScalar(scale);dummy.rotation.z=(rand()-.5)*.16;dummy.updateMatrix();palmTrunks.setMatrixAt(palmIndex,dummy.matrix);
      for(let f=0;f<palmFronds;f++){
        const angle=f*Math.PI*2/palmFronds;
        dummy.position.set(x+Math.cos(angle)*1.02*scale,5.6*scale+rand()*.3,z+Math.sin(angle)*1.02*scale);
        dummy.scale.set(scale,scale,scale);dummy.rotation.set(.42,angle,(rand()-.5)*.24);dummy.updateMatrix();
        palmLeaves.setMatrixAt(palmIndex*palmFronds+f,dummy.matrix);
      }
    }
    palmTrunks.count=placedPalms;palmLeaves.count=placedPalms*palmFronds;
    palmTrunks.instanceMatrix.needsUpdate=true;palmLeaves.instanceMatrix.needsUpdate=true;
    palmTrunks.castShadow=true;palmLeaves.castShadow=true;scene.add(palmTrunks,palmLeaves);

    const skyMaterial = new THREE.MeshBasicMaterial({color:0x071126, side:THREE.BackSide});
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1450, 64, 32), skyMaterial);
    scene.add(sky);
    // Local rain field recycles particles around the player to keep mobile GPU cost low.
    const rainCount=mobileQuality?260:900, rainPositions=new Float32Array(rainCount*3);
    for(let i=0;i<rainCount;i++){rainPositions[i*3]=(Math.random()-.5)*34;rainPositions[i*3+1]=Math.random()*24;rainPositions[i*3+2]=(Math.random()-.5)*34;}
    const rainGeometry=new THREE.BufferGeometry();rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
    const rainMaterial=new THREE.PointsMaterial({color:0xc9e6f5,size:mobileQuality?.075:.11,transparent:true,opacity:.68,depthWrite:false,sizeAttenuation:true});
    const rain=new THREE.Points(rainGeometry,rainMaterial);rain.visible=false;scene.add(rain);
    let weatherEnabled=false;
    let setWetRoadAppearance=()=>{};
    const onWeatherChange=e=>{weatherEnabled=!!e.detail?.rain;rain.visible=weatherEnabled;setWetRoadAppearance(weatherEnabled);};
    window.addEventListener('game-weather-change',onWeatherChange);
    const cloudMat = new THREE.MeshStandardMaterial({color:0xf4f3e9, roughness:1});
    for(let i=0;i<(mobileQuality?3:12);i++){
      const cloud=new THREE.Group();
      for(let j=0;j<4;j++){
        const puff=new THREE.Mesh(new THREE.SphereGeometry(2.2+(j%2)*.7,24,16),cloudMat);
        puff.position.set(j*2.5,Math.sin(j*1.7)*.45,Math.cos(j)*.8); cloud.add(puff);
      }
      cloud.position.set(-75+(i*29)%160,34+(i%3)*5,-95+(i*37)%180); scene.add(cloud);
    }

    const buildingBlockers = [];
    // Keep every building footprint outside the full road corridors, including
    // the arterial, project roads and narrow residential lanes.
    // Road and canal exclusion is derived from the actual Khaha Bang Phli street grid.
    const cityRoadXs=[];for(let axis=-720;axis<=720;axis+=45)if(Math.abs(axis)>140)cityRoadXs.push(axis);
    cityRoadXs.push(-120,-60,0,60,120);
    const cityRoadZs=[-5,95,195,295,395,495,595,695];
    const industrialRoadXs=[-150,-75,0,75,150];for(let axis=-700;axis<=700;axis+=230)industrialRoadXs.push(axis);
    const industrialRoadZs=[-145,-205,-275,-300,-420,-490,-590];
    const pointToSegmentDistance=(px,pz,ax,az,bx,bz)=>{
      const dx=bx-ax,dz=bz-az,lenSq=dx*dx+dz*dz||1;
      const t=THREE.MathUtils.clamp(((px-ax)*dx+(pz-az)*dz)/lenSq,0,1);
      return Math.hypot(px-(ax+t*dx),pz-(az+t*dz));
    };
    const roadFootprintBlocked=(x,z,halfW,halfD,margin=1.5)=>{
      if(Math.abs(z+78)<halfD+19.7+margin)return true;
      if(cityRoadXs.some(axis=>Math.abs(x-axis)<halfW+5.6+margin))return true;
      if(cityRoadZs.some(axis=>Math.abs(z-axis)<halfD+5.6+margin))return true;
      if(industrialRoadXs.some(axis=>Math.abs(x-axis)<halfW+5+margin))return true;
      if(industrialRoadZs.some(axis=>Math.abs(z-axis)<halfD+5+margin))return true;
      if(pointToSegmentDistance(x,z,-850,1250,-115,-260)<12+Math.hypot(halfW,halfD)+margin)return true;
      if([-245,735].some(axis=>Math.abs(z-axis)<halfD+20+margin))return true;
      const mappedCanal=[[790,770],[825,815],[865,875],[910,950],[945,1020],[980,1085],[1020,1180]];
      for(let i=0;i<mappedCanal.length-1;i++)if(pointToSegmentDistance(x,z,...mappedCanal[i],...mappedCanal[i+1])<17+Math.hypot(halfW,halfD)+margin)return true;
      return false;
    };
    const isBuildingSiteClear=(x,z,w,d,margin=3)=>{
      const withinWorld=Math.abs(x)+w/2<742&&Math.abs(z)+d/2<742;
      if(!withinWorld)return false;
      return !roadFootprintBlocked(x,z,w/2,d/2,Math.max(1.5,margin-1.5));
    };
    // Batch compact-city window frames and glazing into two draw calls instead of
    // spawning six individual meshes for every building on mobile/narrow screens.
    const compactWindowCapacity=4096;
    const compactWindowFrameMaterial=compactScene?mat(0xe7dfd0,.72):null;
    const compactWindowGlassMaterial=compactScene?new THREE.MeshStandardMaterial({color:0x36596a,roughness:.28,metalness:.08,emissive:0x526f78,emissiveIntensity:.10}):null;
    const compactWindowFrames=compactScene?new THREE.InstancedMesh(new THREE.BoxGeometry(1.08,1.18,.065),compactWindowFrameMaterial,compactWindowCapacity):null;
    const compactWindowGlass=compactScene?new THREE.InstancedMesh(new THREE.BoxGeometry(.90,.98,.035),compactWindowGlassMaterial,compactWindowCapacity):null;
    let compactWindowCount=0;
    const compactWindowDummy=new THREE.Object3D();
    if(compactWindowFrames&&compactWindowGlass){
      compactWindowFrames.count=0;compactWindowGlass.count=0;
      compactWindowFrames.castShadow=false;compactWindowFrames.receiveShadow=false;
      compactWindowGlass.castShadow=false;compactWindowGlass.receiveShadow=false;
      compactWindowFrames.frustumCulled=false;compactWindowGlass.frustumCulled=false;
      scene.add(compactWindowFrames,compactWindowGlass);
    }
    const addCompactWindow=(x,y,z)=>{
      if(!compactWindowFrames||!compactWindowGlass||compactWindowCount>=compactWindowCapacity)return;
      compactWindowDummy.position.set(x,y,z);
      compactWindowDummy.rotation.set(0,0,0);
      compactWindowDummy.scale.set(1,1,1);
      compactWindowDummy.updateMatrix();
      compactWindowFrames.setMatrixAt(compactWindowCount,compactWindowDummy.matrix);
      compactWindowDummy.position.z-=.052;
      compactWindowDummy.updateMatrix();
      compactWindowGlass.setMatrixAt(compactWindowCount,compactWindowDummy.matrix);
      compactWindowCount++;
    };
    const building = (x,z,w,d,h,color,roof=0x984b36) => {
      if(!isBuildingSiteClear(x,z,w,d,3))return null;
      buildingBlockers.push([x,z,w+1.5,d+1.5]);
      if(compactScene){
        const wall=new THREE.MeshStandardMaterial({color,map:facadeMap,normalMap:facadeNormal,normalScale:new THREE.Vector2(mobileQuality ? 0.10 : 0.14,mobileQuality?.10:.14),roughness:.94});
        const cap=mat(roof,.88),trim=compactWindowFrameMaterial;
        const shell=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,6,.12),wall);
        shell.position.set(x,h/2,z);shell.receiveShadow=true;scene.add(shell);
        box(w+1,.20,d+1,cap,x,h+.10,z,false);
        box(w+1.15,.10,.30,trim,x,h+.20,z-d/2-.14,false);
        // Three clear shop/residential windows are instanced across the entire block.
        const windowY=Math.min(h-1.05,1.95);
        for(let col=-1;col<=1;col++)addCompactWindow(x+col*w*.29,windowY,z-d/2-.07);
        box(Math.min(w-1,5),.42,.10,mat(0x244456),x,Math.min(h-1,3),z-d/2-.15,false);
        box(Math.min(w+.4,6),.12,.22,mat(0xd1a052),x,Math.min(h-1,3.28),z-d/2-.19,false);
        return;
      }
      const wall=new THREE.MeshStandardMaterial({color,map:facadeMap,normalMap:facadeNormal,normalScale:new THREE.Vector2(.2,.2),roughness:.94}), trim=mat(0xe7ddc8,0.78), glass=new THREE.MeshStandardMaterial({color:0x29485a,roughness:0.16,metalness:0.28,clearcoat:.72,emissive:0x9a6338,emissiveIntensity:.2}), wood=mat(0x69452d,0.82);
      const buildingShell=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,10,.16),wall);buildingShell.position.set(x,h/2,z);buildingShell.castShadow=true;buildingShell.receiveShadow=true;scene.add(buildingShell);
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
        const tank=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.9,32,4),tankMat);
        tank.position.set(x+w*.28,h+1.02,z);tank.castShadow=true;scene.add(tank);
        box(.95,.08,.95,mat(0x626d70),x+w*.28,h+.58,z,false);
      }
      // More recognisable Thai walk-up apartment detailing: exposed rainwater pipes,
      // floor slab edges, side windows and rooftop water equipment. Keep density lower on phones.
      const detailFloors=Math.min(Math.max(2,Math.floor(h/2.8)),compactScene?3:5);
      const pipeMat=mat(0x777e7e,.82),slabMat=mat(0xc4beb1,.9),sideGlass=new THREE.MeshStandardMaterial({color:0x3a5965,roughness:.32,metalness:.08});
      for(let floor=1;floor<detailFloors;floor++){
        const y=floor*2.8;
        box(w+.28,.10,.12,slabMat,x,y,z-d/2-.08,false);
        if(!compactScene){
          box(.12,.10,d+.18,slabMat,x-w/2-.08,y,z,false);
          box(.12,.10,d+.18,slabMat,x+w/2+.08,y,z,false);
        }
      }
      for(const side of [-1,1]){
        const px=x+side*(w/2-.65);
        box(.12,h-.5,.14,pipeMat,px,h/2,z-d/2-.16,false);
        if(!compactScene){
          for(let floor=0;floor<detailFloors;floor++){
            const wy=1.45+floor*2.8;
            box(.92,1.08,.07,trim,x+side*w/2+.045,wy,z,false);
            box(.72,.86,.035,sideGlass,x+side*w/2+.09,wy,z,false);
            box(.95,.08,.16,slabMat,x+side*w/2+.13,wy-.52,z,false);
          }
        }
      }
      // Rooftop tanks, vents and satellite dishes make the skyline less repetitive.
      const tankBase=box(1.35,.14,1.35,mat(0x6b7475,.75),x-w*.22,h+.72,z,false);
      const roofTank=new THREE.Mesh(new THREE.CylinderGeometry(.52,.52,1.25,32,6),mat(0x8b999a,.42,.12));
      roofTank.position.set(x-w*.22,h+1.4,z);roofTank.castShadow=!mobileQuality;scene.add(roofTank);
      const vent=new THREE.Mesh(new THREE.CylinderGeometry(.22,.28,.72,24,4),mat(0x858b88,.82));
      vent.position.set(x+w*.25,h+.82,z+d*.18);scene.add(vent);
      if(!compactScene){
        const dish=new THREE.Mesh(new THREE.SphereGeometry(.58,24,16,0,Math.PI*2,0,Math.PI/2),mat(0xbfc4c2,.5,.18));
        dish.position.set(x+w*.34,h+.85,z-d*.22);dish.rotation.x=Math.PI;scene.add(dish);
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
    // KHEHA BANG PHLI — recreated Thai public-housing town, using real-world road and district references.
    // Georeference anchor supplied by the player from Google Maps (Kheha Bang Phli).
    // The game world uses a local metre-like coordinate grid; this anchor is metadata for future GIS alignment,
    // not a claim that every generated street/building is already traced from surveyed map data.
    const KHEHA_MAP_ANCHOR={latitude:13.5871409,longitude:100.7809495,initialRadiusMeters:1000};
    scene.userData.cityIdentity={name:'เคหะบางพลี',province:'สมุทรปราการ',mapAnchor:KHEHA_MAP_ANCHOR};
    // Roads and blocks are original game geometry, not copied Google Maps imagery or 3D tiles.
    const lanePaint=mat(0xf2eee2,.72),curbPaint=mat(0xb8b9b4,.9),districtTrim=mat(0xe3e0d7,.82);
    const makeSurfaceTexture=(base,seed=1)=>{
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
      const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
      let v=seed;for(let i=0;i<18000;i++){v=(v*1664525+1013904223)>>>0;const x=v%512;v=(v*1664525+1013904223)>>>0;const y=v%512;const alpha=.025+((v>>>8)%35)/1000;ctx.fillStyle=(v&1)?'rgba(255,255,255,'+alpha+')':'rgba(0,0,0,'+alpha+')';ctx.fillRect(x,y,1+(v%3),1+(v%2));}
      const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=mobileQuality?2:8;return tex;
    };
    const asphaltDetailMap=makeSurfaceTexture('#777b7b',31);
    const sidewalkDetailMap=makeSurfaceTexture('#bab8ae',17);
    // Desktop road surfaces use generated micro-normal detail; mobile keeps the same high-frequency colour texture
    // but skips extra normal-map uploads to protect WebGL memory on mid-range Android devices.
    const asphaltDetailNormal=mobileQuality?null:makeNormalTexture(asphaltDetailMap.image,2.1);
    const sidewalkDetailNormal=mobileQuality?null:makeNormalTexture(sidewalkDetailMap.image,1.35);
    const asphaltMat=new THREE.MeshStandardMaterial({color:0x777b7b,map:asphaltDetailMap,normalMap:asphaltDetailNormal,normalScale:new THREE.Vector2(.16,.16),roughness:.97,metalness:0});
    const sidewalkDetailMat=new THREE.MeshStandardMaterial({color:0xbab8ae,map:sidewalkDetailMap,normalMap:sidewalkDetailNormal,normalScale:new THREE.Vector2(.12,.12),roughness:.94,metalness:0});
    // Replace the procedural close-up surfaces with verified ambientCG CC0 PBR maps
    // when available; retain the procedural textures as an immediate offline-safe fallback.
    const loadAmbientPbr=(id,material,repeat,normalStrength=1)=>{
      const loader=new THREE.TextureLoader();
      const configure=(texture,colorSpace=THREE.NoColorSpace)=>{
        if(!texture?.isTexture||!texture.image)return null;
        texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
        texture.repeat.set(repeat[0],repeat[1]);
        texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),mobileQuality?4:16);
        texture.colorSpace=colorSpace;
        texture.needsUpdate=true;
        return texture;
      };
      const load=(kind,colorSpace)=>new Promise(resolve=>{
        loader.load(import.meta.env.BASE_URL+'assets/textures/ambientcg/'+id+'/'+kind+'.jpg',texture=>{
          try{resolve(configure(texture,colorSpace));}catch(error){console.warn('[ArtyWorld] PBR texture setup skipped:',id,kind,error);resolve(null);}
        },undefined,()=>resolve(null));
      });
      Promise.all([load('color',THREE.SRGBColorSpace),mobileQuality?Promise.resolve(null):load('normal',THREE.NoColorSpace),load('roughness',THREE.NoColorSpace)]).then(([color,normal,roughness])=>{
        if(color){material.map=color;material.color.set(0xffffff);}
        if(normal){material.normalMap=normal;material.normalScale.set(normalStrength,normalStrength);}
        if(roughness)material.roughnessMap=roughness;
        material.needsUpdate=true;
      }).catch(error=>console.warn('ambientCG PBR fallback:',id,error));
    };
    loadAmbientPbr('Road014C',roadMat,[5,35],.32);
    loadAmbientPbr('Grass001',groundMat,[85,85],.22);
    loadAmbientPbr('Concrete049',sidewalkMat,[4,35],.24);
    loadAmbientPbr('Road014C',asphaltMat,[5,35],.16);
    loadAmbientPbr('Concrete049',sidewalkDetailMat,[4,35],.12);
    // Rain reveals low-cost puddle reflections and a darker wet asphalt response.
    const puddleMaterial=new THREE.MeshStandardMaterial({color:0x344c5b,roughness:.12,metalness:.38,clearcoat:1,clearcoatRoughness:.06,transparent:true,opacity:.38,depthWrite:false});
    const puddleGeometry=new THREE.PlaneGeometry(1,1);
    const puddleCount=mobileQuality?28:76;
    const puddles=new THREE.InstancedMesh(puddleGeometry,puddleMaterial,puddleCount);
    const puddleDummy=new THREE.Object3D();
    const roadAxes=[-600,-510,-420,-330,-240,-150,0,150,240,330,420,510,600];
    for(let i=0;i<puddleCount;i++){
      const axis=roadAxes[i%roadAxes.length],along=(Math.random()-.5)*1320;
      const horizontal=i%2===0;
      puddleDummy.position.set(horizontal?along:axis,.145,horizontal?axis:along);
      puddleDummy.rotation.set(-Math.PI/2,0,Math.random()*Math.PI);
      puddleDummy.scale.set(.8+Math.random()*2.2,.7+Math.random()*2.8,1);
      puddleDummy.updateMatrix();puddles.setMatrixAt(i,puddleDummy.matrix);
    }
    puddles.instanceMatrix.needsUpdate=true;puddles.visible=false;scene.add(puddles);
    setWetRoadAppearance=wet=>{asphaltMat.roughness=wet?.34:.97;asphaltMat.metalness=wet?.16:0;sidewalkDetailMat.roughness=wet?.58:.94;puddleMaterial.opacity=wet?.42:0;puddles.visible=wet;};
    const roadTop=(x,z,w,d)=>{const m=box(w,.2,d,asphaltMat,x,.02,z,false);return m;};
    const roadLine=(x,z,w,d)=>box(w,.035,d,lanePaint,x,.14,z,false);
    // Small, repeatable Thai-road details: drain covers and patched asphalt at selected junctions.
    const drainMat=mat(0x41494b,.94),patchMat=mat(0x666b6b,.99),drainRimMat=mat(0x9a9b93,.88);
    const addDrain=(x,z,rotation=0)=>{
      const grate=new THREE.Group();
      const frame=new THREE.Mesh(new THREE.BoxGeometry(1.35,.08,2.15),drainRimMat);frame.position.y=.16;grate.add(frame);
      const inner=new THREE.Mesh(new THREE.BoxGeometry(1.12,.045,1.86),drainMat);inner.position.y=.205;grate.add(inner);
      for(let k=0;k<7;k++){const bar=new THREE.Mesh(new THREE.BoxGeometry(.055,.035,1.72),drainRimMat);bar.position.set(-.45+k*.15,.235,0);grate.add(bar);}
      grate.position.set(x,0,z);grate.rotation.y=rotation;scene.add(grate);
    };
    for(const z of [-660,-480,-300,-120,120,300,480,660]){addDrain(-11.8,z);addDrain(11.8,z);}
    for(const x of [-660,-480,-300,-120,120,300,480,660]){addDrain(x,-11.8,Math.PI/2);addDrain(x,11.8,Math.PI/2);}
    const addRoadPatch=(x,z,w,d,rotation=0)=>{
      const patch=new THREE.Mesh(new THREE.PlaneGeometry(w,d),patchMat);patch.rotation.x=-Math.PI/2;patch.rotation.z=rotation;patch.position.set(x,.126,z);patch.receiveShadow=true;scene.add(patch);
    };
    [[-7,-188,2.8,5.5,.08],[6,214,3.5,4.2,-.12],[238,84,4.5,2.8,.05],[-242,-86,3.2,5,.1],[420,-212,3.6,4.4,-.08]].forEach(p=>addRoadPatch(...p));
    // Local road hierarchy: SP.1006 Kheha Bang Phli arterial, National Housing access road,
    // and narrower internal lanes linking housing projects and the market.
    roadTop(0,0,22,1500);roadTop(0,0,1500,22);
    box(1.15,.22,1500,mat(0xd2c6a2),0,.15,0,false);
    for(const offset of [-8.5,8.5]){box(.45,.18,1500,curbPaint,offset,.16,0,false);box(1500,.18,.45,curbPaint,0,.16,offset,false);}
    for(let z=-720;z<=720;z+=22){roadLine(-4.8,z,.16,9);roadLine(4.8,z,.16,9);}
    for(let x=-720;x<=720;x+=22){roadLine(x,-4.8,9,.16);roadLine(x,4.8,9,.16);}
    for(const p of [-600,-420,-240,240,420,600]){
      roadTop(p,0,12,1500);roadTop(0,p,1500,12);
      for(const side of [-1,1]){
        box(.32,.14,1500,curbPaint,p+side*6.1,.15,0,false);
        box(1500,.14,.32,curbPaint,0,.15,p+side*6.1,false);
      }
      for(let q=-700;q<=700;q+=24){roadLine(p-2.8,q,.12,8);roadLine(p+2.8,q,.12,8);roadLine(q,p-2.8,8,.12);roadLine(q,p+2.8,8,.12);}
    }
    // Smaller residential lanes and T-junctions, with footpaths and drains.
    for(const p of [-510,-330,-150,150,330,510]){
      roadTop(p,0,8,1500);roadTop(0,p,1500,8);
      for(const side of [-1,1]){box(.22,.12,1500,curbPaint,p+side*4.1,.13,0,false);box(1500,.12,.22,curbPaint,0,.13,p+side*4.1,false);}
    }
    for(const axis of [-600,-420,-240,240,420,600]){
      for(let q=-690;q<=690;q+=90){
        box(1.6,.18,7,mat(0x454b4c),axis+8.8,.12,q,false);
        box(7,.18,1.6,mat(0x454b4c),q,.12,axis+8.8,false);
      }
    }
    // Raised pavements and shopfront sidewalks along the central market streets.
    for(let q=-700;q<=700;q+=140){
      for(const side of [-1,1]){
        box(3.2,.34,116,sidewalkDetailMat,side*16,.22,q,false);
        box(116,.34,3.2,sidewalkDetailMat,q,.22,side*16,false);
      }
    }
    // Continuous pedestrian footpaths: each block-side segment stops before junctions,
    // keeping crossings and carriageways clear while giving every street a defined edge.
    const footpathMat=sidewalkDetailMat,footpathCurb=curbPaint;
    const footpathAxes=[-600,-510,-420,-330,-240,-150,0,150,240,330,420,510,600];
    const footpathWidth=2.15,footpathY=.24;
    const addFootpathRun=(horizontal,fixed,from,to,offset)=>{
      const length=to-from;
      if(length<8)return;
      const mid=(from+to)/2;
      if(horizontal){
        box(length,.28,footpathWidth,footpathMat,mid,footpathY,fixed+offset,false);
        box(length,.22,.18,footpathCurb,mid,footpathY+.05,fixed+offset-Math.sign(offset)*1.12,false);
      }else{
        box(footpathWidth,.28,length,footpathMat,fixed+offset,footpathY,mid,false);
        box(.18,.22,length,footpathCurb,fixed+offset-Math.sign(offset)*1.12,footpathY+.05,mid,false);
      }
    };
    for(const axis of footpathAxes){
      const roadWidth=axis===0?22:axis%180===0?12:8;
      const offset=roadWidth/2+1.45;
      for(const side of [-1,1]){
        const cuts=[-750,...footpathAxes.filter(v=>v!==axis).map(v=>v-13),...footpathAxes.filter(v=>v!==axis).map(v=>v+13),750].sort((a,b)=>a-b);
        for(let i=0;i<cuts.length-1;i++){
          const from=cuts[i],to=cuts[i+1];
          const mid=(from+to)/2;
          if(footpathAxes.some(v=>Math.abs(mid-v)<13))continue;
          addFootpathRun(true,axis,from,to,side*offset);
          addFootpathRun(false,axis,from,to,side*offset);
        }
      }
    }
    // Pedestrian crossings at selected arterial junctions. Markings sit on the asphalt
    // and leave clear gaps for vehicle lanes and turning paths.
    const zebraMat=mat(0xe8e4d7,.82);
    for(const cross of [-600,-420,-240,240,420,600]){
      for(let stripe=0;stripe<9;stripe++){
        const pos=-8+stripe*2;
        box(.92,.035,3.8,zebraMat,pos,.145,cross-15,false);
        box(3.8,.035,.92,zebraMat,cross-15,.145,pos,false);
      }
    }
    // Two compact bus shelters on the market arterial footpath, outside the road edge.
    const shelterMat=mat(0x526a70,.78),shelterRoof=mat(0x29444d,.72),seatMat=mat(0x9a7654,.88);
    for(const side of [-1,1]){
      const sx=side*18.2,sz=side*1.0-178;
      box(5.4,.18,2.8,shelterRoof,sx,3.25,sz,false);
      for(const dx of [-2.45,2.45])for(const dz of [-1.15,1.15])box(.16,3,.16,shelterMat,sx+dx,1.65,sz+dz,false);
      box(4.7,.18,.62,seatMat,sx,1.05,sz+.62,false);
      box(4.5,.08,.12,shelterMat,sx,2.15,sz-1.28,false);
      const stopPost=box(.16,2.5,.16,shelterMat,sx+side*3.2,1.3,sz,false);
      box(.95,.78,.12,mat(0x176b65),sx+side*3.2,2.55,sz,false);
      // Waste bins and benches are placed at the outer edge of the footpath, not on the carriageway.
      for(const dz of [-5.5,5.5]){
        box(.72,1.05,.72,mat(0x315e56),sx+side*2.4,.72,sz+dz,false);
      }
    }
    // Street furniture in the market pedestrian pocket.
    for(const [bx,bz] of [[38,132],[148,132],[-38,132],[-148,132]]){
      box(3.2,.22,.62,seatMat,bx,.72,bz,false);
      for(const leg of [-1,1])box(.12,.68,.12,shelterMat,bx+leg*1.25,.34,bz,false);
    }
    // Thai town signboards with Thai lettering rendered into texture.
    const sign=(label,x,z,color=0x174d68,width=18)=>{
      box(width,2.7,.55,mat(color),x,4.8,z,false);
      const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=180;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.font='bold 62px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,512,90);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
      const face=new THREE.Mesh(new THREE.PlaneGeometry(width-.8,2.25),new THREE.MeshBasicMaterial({map:texture,transparent:true}));
      face.position.set(x,4.8,z+.31);scene.add(face);
    };
    sign('เคหะบางพลี • KHEHA BANG PHLI',0,34,0x174d68,26);
    sign('ตลาดสดเคหะบางพลี',105,105,0x8b5433,18);
    sign('โครงการ 1 • ชุมชนที่อยู่อาศัย',-330,34,0x315d55,22);
    sign('โครงการ 2 • แฟลตเคหะบางพลี',330,34,0x315d55,22);
    sign('โครงการ 3 • ตลาดและชุมชน',0,-330,0x315d55,22);
    // Dense but varied housing blocks: Thai walk-up flats, rowhouses and shop-houses.
    const apartmentPalette=[0xd8d0c2,0xc6d0cd,0xd9d9d1,0xc5c9c7,0xe0d4c4,0xb9c7ca];
    for(let bz=-3;bz<=3;bz++)for(let bx=-3;bx<=3;bx++){
      if(Math.abs(bx)<=0&&Math.abs(bz)<=0)continue;
      const cx=bx*180+90,cz=bz*180+90;
      if(Math.abs(cx)<170&&Math.abs(cz)<170)continue;
      const count=mobileQuality?2:3;
      for(let k=0;k<count;k++){
        const x=cx+(k-(count-1)/2)*34,z=cz+(k%2?24:-22);
        const floors=3+((Math.abs(bx*7+bz*11+k*3))%3);
        building(x,z,25+(k%2)*3,19+(k%3)*2,5+floors*2.65,apartmentPalette[Math.abs(bx+bz+k*2)%apartmentPalette.length],0x64777c);
        if((bx+bz+k)%3===0)tree(x+17,z+14,.78);
      }
      // Small planted courtyards between apartment slabs.
      if((bx+bz)%2===0){box(18,.16,14,mat(0x69845b),cx, .08,cz+52,false);tree(cx-5,cz+50,.82);tree(cx+5,cz+55,.72);}
    }
    // Row houses and shop-houses on the busier local streets.
    for(let i=0;i<18;i++){
      const x=-520+i*60,z=(i%2?260:-260);
      building(x,z,18,15,5.8+(i%3)*1.1,[0xd6c6b0,0xc5d0ce,0xd9d8d0][i%3],0x785b48);
    }
    // Market quarter: compact covered stalls, awnings, produce counters and parking.
    building(96,96,62,42,9,0xd8d1c2,0x735b49);
    for(let row=0;row<3;row++)for(let col=0;col<6;col++){
      const x=62+col*12,z=70+row*12;
      box(8,.22,7,mat(0x8d8170),x,.85,z,false);
      box(8,.16,7,mat([0xb84c3e,0x347c83,0xc49a46,0x52764e][(row+col)%4]),x,2.9,z,false);
      for(const sx of [-3.6,3.6])box(.16,2.1,.16,mat(0x5b5147),x+sx,1.8,z,false);
      box(6,.8,.3,mat(0xe7d8b8),x,1.55,z+3.6,false);
    }
    // Busy neighbourhood market frontage: produce crates, baskets, hanging lamps and Thai shop signs.
    const produceMats=[mat(0xc94d3d),mat(0xe2a83b),mat(0x54834e),mat(0x8c5d9e),mat(0xd9c7a0)];
    for(let row=0;row<3;row++)for(let col=0;col<6;col++){
      const sx=62+col*12,sz=70+row*12;
      for(let bin=0;bin<3;bin++){
        const bx=sx-2.1+bin*2.1,bz=sz+1.5;
        box(1.65,.48,1.25,mat(0x79583c),bx,1.23,bz,false);
        for(let p=0;p<5;p++){
          const fruit=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),produceMats[(col+row+p)%produceMats.length]);
          fruit.position.set(bx-.48+(p%3)*.42,1.62+Math.floor(p/3)*.16,bz-.2+(p%2)*.28);scene.add(fruit);
        }
      }
      // Warm stall bulbs and a coloured fascia strip.
      box(7.4,.09,.12,mat(0xffd58a),sx,3.04,sz-3.48,false);
      for(let bulb=0;bulb<4;bulb++){
        const light=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),new THREE.MeshStandardMaterial({color:0xffd18a,emissive:0xffa83a,emissiveIntensity:.55}));
        light.position.set(sx-2.7+bulb*1.8,2.78,sz-3.42);scene.add(light);
      }
    }
    // Food carts and parked scooters at the market edge.
    for(let i=0;i<4;i++){
      const x=38+i*19,z=145;
      const cart=new THREE.Group(),frame=mat(0x4a5153,.65),paint=mat([0xb64b3e,0x347c83,0xc49a46,0x52764e][i]);
      const part=(geo,m,px,py,pz)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);cart.add(o);return o;};
      part(new THREE.BoxGeometry(3.2,.8,1.8),paint,0,1.05,0);
      part(new THREE.BoxGeometry(3.5,.14,2.1),mat(0xe8d9bd),0,1.52,0);
      part(new THREE.BoxGeometry(3.7,.13,2.2),paint,0,2.35,0);
      for(const wx of [-1.2,1.2])part(new THREE.CylinderGeometry(.32,.32,.16,16),frame,wx,.42,.82).rotation.x=Math.PI/2;
      cart.position.set(x,0,z);scene.add(cart);
    }
    for(let i=0;i<3;i++){
      const x=150+i*3.2,z=139;
      const scooter=new THREE.Group(),rubber=mat(0x202326,.95),body=mat([0x2672a1,0xb84438,0xe4e0d4][i],.48,.18),handleMat=mat(0x4a5153,.65);
      const wheel=(px)=>{const w=new THREE.Mesh(new THREE.TorusGeometry(.36,.11,8,16),rubber);w.rotation.y=Math.PI/2;w.position.set(px,.42,0);scooter.add(w);};
      wheel(-.85);wheel(.82);
      const shell=new THREE.Mesh(new THREE.BoxGeometry(1.15,.48,.48),body);shell.position.set(0,.88,0);scooter.add(shell);
      const seat=new THREE.Mesh(new THREE.BoxGeometry(.65,.14,.42),mat(0x292c2e));seat.position.set(-.12,1.2,0);scooter.add(seat);
      const handle=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.8,8),handleMat);handle.rotation.z=Math.PI/2;handle.position.set(.62,1.32,0);scooter.add(handle);
      scooter.position.set(x,0,z);scooter.rotation.y=-.15;scene.add(scooter);
    }
    sign('ตลาดสด • อาหาร • ร้านค้าชุมชน',96,122,0x8b5433,24);
    box(70,.18,38,mat(0x42494b),96,.12,151,false);
    for(let x=65;x<=125;x+=10)box(.12,.04,24,mat(0xe8e2d2),x,.23,151,false);
    // School campus and playground.
    building(-260,160,58,28,12,0xe2d8c7,0x6d8290);
    building(-315,160,22,18,7,0xd8d4c8,0x6d8290);
    box(76,.18,48,mat(0x4d8054),-285,.12,218,false);
    box(34,.12,20,mat(0xc9a56a),-285,.24,218,false);
    for(let x=-315;x<=-255;x+=15)tree(x,245,.78);
    sign('โรงเรียนชุมชนเคหะบางพลี',-285,190,0x285d79,22);
    // Community health centre and police station on the arterial road.
    building(-110,360,42,28,10,0xe1e5df,0x6a7e86);
    sign('ศูนย์สุขภาพชุมชน',-110,380,0x287a72,18);
    building(145,-360,38,28,9,0xdce1e1,0x435c70);
    sign('สถานีตำรวจชุมชน',145,-340,0x24476b,18);
    // Local canal and drainage retention pond at the edge of the housing estate.
    box(36,.55,1050,waterMat,690,-.28,0,false);
    box(42,.28,1050,mat(0x777c77),666,.12,0,false);box(42,.28,1050,mat(0x777c77),714,.12,0,false);
    for(let z=-480;z<=480;z+=80){tree(650,z,.9);tree(752,z,.82);}
    // Perimeter industrial/logistics fringe — low warehouses, not a fantasy harbour/airport skyline.
    for(let i=0;i<8;i++){
      const x=780+(i%4)*74,z=-420+Math.floor(i/4)*160;
      building(x,z,52,38,8+(i%2)*2,[0xb9c1bd,0xc7c0b3,0xb9c6c8][i%3],0x5b6870);
      box(58,.22,42,mat(0x4c5557),x,.12,z+34,false);
      for(let bay=0;bay<3;bay++)box(9,5,.24,mat(0x56636a),x-16+bay*16,2.7,z-19,false);
    }
    // Lively Thai streetscape: lamps, overhead cables, signposts, trees and bus shelters.
    const utilityMat=mat(0x4e555a,.9);
    for(const x of [-28,28])for(let z=-680;z<=680;z+=82){
      const pole=new THREE.Group();
      const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,8,9),utilityMat);shaft.position.y=4;pole.add(shaft);
      const arm=new THREE.Mesh(new THREE.BoxGeometry(2.6,.14,.16),utilityMat);arm.position.set(x<0?1:-1,7.2,0);pole.add(arm);
      const lamp=new THREE.Mesh(new THREE.BoxGeometry(.7,.2,.5),new THREE.MeshStandardMaterial({color:0xffe8b1,emissive:0xffc56b,emissiveIntensity:1.25}));lamp.position.set(x<0?2.1:-2.1,7.05,0);pole.add(lamp);pole.position.set(x,0,z);scene.add(pole);
    }
    const streetLightPool=[];
    // Streetlights and utility poles are placed by the road-aligned city layer; keep only selected night glows here.
    const neonPink=new THREE.MeshStandardMaterial({color:0xff6edb,emissive:0xff159f,emissiveIntensity:2.4,roughness:.28});
    const neonCyan=new THREE.MeshStandardMaterial({color:0x6cecff,emissive:0x05bce9,emissiveIntensity:2.1,roughness:.25});
    const neonGold=new THREE.MeshStandardMaterial({color:0xffd28b,emissive:0xff9b32,emissiveIntensity:1.35,roughness:.32});
    const neonPanel=(x,y,z,w,h,material)=>{const panel=new THREE.Mesh(new THREE.BoxGeometry(w,h,.12),material);panel.position.set(x,y,z);scene.add(panel);};
    neonPanel(-18,5.7,35,16,.22,neonPink);neonPanel(18,5.7,35,16,.22,neonCyan);neonPanel(105,5.1,121,12,.2,neonPink);neonPanel(96,4.2,150,18,.16,neonGold);
    const neonPools=[];
    for(const [x,z,color] of [[-18,35,0xff39c8],[18,35,0x20dfff],[105,121,0xff35b8],[96,150,0xffb44d],[-285,190,0x38cfff],[145,-340,0xff3b9c]]){const light=new THREE.PointLight(color,mobileQuality?4:7,30,2);light.position.set(x,5.4,z);scene.add(light);neonPools.push(light);}
    const trafficSignals=[]; // Main-road signal heads are the road-aligned GLB models in freshWorld.js.
    const trafficLampGeometry=new THREE.SphereGeometry(.085,10,8);
    const trafficLampMaterials={
      red:new THREE.MeshStandardMaterial({color:0xff3939,emissive:0xff1616,emissiveIntensity:1.35}),
      amber:new THREE.MeshStandardMaterial({color:0xffc04b,emissive:0xffa21a,emissiveIntensity:.035}),
      green:new THREE.MeshStandardMaterial({color:0x49e77c,emissive:0x12d957,emissiveIntensity:.035})
    };
    const registerTrafficSignalModels=()=>{
      scene.traverse(root=>{
        if(root.userData?.editorKind!=='trafficlight'||root.userData.artySignalIndicators)return;
        const indicatorGroup=new THREE.Group();indicatorGroup.name='Arty directional signal LEDs';indicatorGroup.position.set(0,3.45,.2);
        const indicators={};
        [['red',.18],['amber',0],['green',-.18]].forEach(([key,y])=>{
          const material=trafficLampMaterials[key].clone();
          const lamp=new THREE.Mesh(trafficLampGeometry,material);lamp.position.y=y;indicatorGroup.add(lamp);indicators[key]=material;
        });
        root.add(indicatorGroup);
        root.userData.artySignalIndicators=true;
        trafficSignals.push({axis:Math.abs(Math.sin(root.rotation.y))>.5?'x':'z',...indicators});
      });
    };
    const policeUnits=[];
    let policeDispatchCooldown=0;
    let policeBackupWave=0;
    const busStop=(x,z,rotation=0)=>{
      const shelter=new THREE.Group(),steel=mat(0x46535b,.55,.38),roof=mat(0x315d70,.38,.28),glass=new THREE.MeshStandardMaterial({color:0x9cc5d0,transparent:true,opacity:.32,roughness:.2});
      const part=(g,m,px,py,pz)=>{const o=new THREE.Mesh(g,m);o.position.set(px,py,pz);shelter.add(o);return o;};
      part(new THREE.BoxGeometry(7,.22,2.8),roof,0,3,0);
      for(const sx of [-3,3])for(const sz of [-1,1])part(new THREE.BoxGeometry(.16,3,.16),steel,sx,1.5,sz);
      part(new THREE.BoxGeometry(5.7,1.8,.07),glass,0,1.8,-1);part(new THREE.BoxGeometry(4.2,.18,.55),steel,0,.72,.45);
      part(new THREE.BoxGeometry(1.2,1.5,.12),roof,-4,1.5,0);part(new THREE.BoxGeometry(1,.15,.16),mat(0xffd45a),-4,2.25,.08);
      shelter.position.set(x,0,z);shelter.rotation.y=rotation;scene.add(shelter);
    };
    busStop(35,48,0);busStop(265,-35,Math.PI/2);busStop(-265,35,Math.PI/2);
    // Pocket parks, informal food carts and tropical roadside planting.
    for(let i=0;i<(mobileQuality?18:60);i++){
      const x=((i*97)%1320)-660,z=((i*173)%1320)-660;
      if(Math.abs(x%180)<26||Math.abs(z%180)<26||Math.abs(x)<70&&Math.abs(z)<70)continue;
      if(i%4===0){tree(x,z,.72+(i%4)*.1);continue;}
      const cart=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(2.8,1.1,1.7),mat([0xb64b3e,0x347c83,0xc49a46][i%3]));body.position.y=.8;cart.add(body);
      const canopy=new THREE.Mesh(new THREE.BoxGeometry(3.2,.16,2),mat([0xe6d6b8,0xd8e0d9,0xe0c7a5][i%3]));canopy.position.y=1.55;cart.add(canopy);cart.position.set(x,0,z);scene.add(cart);
    }
    // Green fringe and flat low-lying Samut Prakan horizon.
    for(let i=0;i<(mobileQuality?22:110);i++){const angle=i*2.399,radius=760+(i%5)*34;tree(Math.cos(angle)*radius,Math.sin(angle)*radius,.72+(i%4)*.12);}
    [[-31,-28],[-29,28],[12,42],[47,-13],[48,48],[-5,54]].forEach(([x,z])=>tree(x,z,1.05));
    // Lightweight ambient traffic and local residents for a living Thai neighborhood.
    const traffic=[];
    const vehicleEscapers=[];
    const setVehicleDoorState=(car,open)=>{
      if(!car)return;
      if(car.userData?.doors?.length){car.userData.doorTarget=open?1:0;if(open)car.userData.doorCloseAt=performance.now()+720;}
      const importedDoors=car.userData?.importedDoorActions||[car.userData?.importedDoorAction].filter(Boolean);
      importedDoors.forEach(importedDoor=>{
        const clip=importedDoor.getClip();
        importedDoor.stop();importedDoor.reset();importedDoor.setLoop(THREE.LoopOnce,1);importedDoor.clampWhenFinished=true;
        if(!open)importedDoor.time=clip.duration;
        importedDoor.timeScale=open?1:-1;
        importedDoor.play();
      });
    };
    const settleVehicleOnRoad=(root,contactY=.025)=>{
      root.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(root);
      if(!bounds.isEmpty())root.position.y+=contactY-bounds.min.y;
      root.userData.roadContactY=root.position.y;
      root.updateMatrixWorld(true);
      return root.userData.roadContactY;
    };
    const vehicle=(x,z,color=0xe6e6e0,rotation=0)=>{
      const car=new THREE.Group();
      const rollingWheels=[];
      const paint=new THREE.MeshStandardMaterial({color,roughness:.34,metalness:.32,clearcoat:.82,clearcoatRoughness:.2});
      const glass=new THREE.MeshStandardMaterial({color:0x294554,roughness:.12,metalness:.28,clearcoat:.9,transparent:true,opacity:.46,depthWrite:false});
      const body=new THREE.Mesh(new RoundedBoxGeometry(2.18,.72,4.5,6,.19),paint);body.position.y=.72;body.castShadow=true;car.add(body);
      const hoodHinge=new THREE.Group();hoodHinge.position.set(0,1.02,1.0);const hood=new THREE.Mesh(new RoundedBoxGeometry(2.02,.17,1.12,4,.07),paint);hood.position.set(0,.08,.5);hoodHinge.add(hood);car.add(hoodHinge);car.userData.hoodHinge=hoodHinge;car.userData.hoodOpen=false;
      const trunk=new THREE.Mesh(new RoundedBoxGeometry(2.0,.19,.9,4,.07),paint);trunk.position.set(0,1.08,-1.72);car.add(trunk);
      const cabin=new THREE.Mesh(new RoundedBoxGeometry(1.76,.86,2.18,6,.22),glass);cabin.position.set(0,1.4,-.18);cabin.castShadow=true;car.add(cabin);
      // Visible cabin details: dashboard, steering wheel, centre console and front/rear seats.
      // These are lightweight authored meshes, so the interior is present even on low-end devices.
      const cabinDark=mat(0x20272b,.78,.12),seatMat=mat(0x343a3e,.88,.04),trimMat=mat(0x9da6a8,.38,.58);
      const dashboard=new THREE.Mesh(new RoundedBoxGeometry(1.58,.22,.34,4,.06),cabinDark);dashboard.position.set(0,1.17,.72);car.add(dashboard);
      const instrumentPanel=new THREE.Mesh(new RoundedBoxGeometry(.56,.16,.045,4,.025),trimMat);instrumentPanel.position.set(-.48,1.29,.53);car.add(instrumentPanel);
      const steeringColumn=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.28,10),cabinDark);steeringColumn.rotation.x=Math.PI/2;steeringColumn.position.set(-.52,1.22,.48);car.add(steeringColumn);
      const steeringWheel=new THREE.Mesh(new THREE.TorusGeometry(.17,.027,8,20),cabinDark);steeringWheel.position.set(-.52,1.31,.34);car.add(steeringWheel);
      const steeringHub=new THREE.Mesh(new THREE.SphereGeometry(.052,10,8),trimMat);steeringHub.position.copy(steeringWheel.position);car.add(steeringHub);
      for(const seatX of [-.46,.46]){
        const cushion=new THREE.Mesh(new RoundedBoxGeometry(.56,.16,.66,5,.07),seatMat);cushion.position.set(seatX,.88,.12);car.add(cushion);
        const backrest=new THREE.Mesh(new RoundedBoxGeometry(.56,.66,.16,5,.07),seatMat);backrest.position.set(seatX,1.19,-.17);backrest.rotation.x=-.08;car.add(backrest);
        const headrest=new THREE.Mesh(new RoundedBoxGeometry(.28,.22,.13,4,.05),seatMat);headrest.position.set(seatX,1.62,-.2);car.add(headrest);
      }
      const rearBench=new THREE.Mesh(new RoundedBoxGeometry(1.32,.22,.48,5,.08),seatMat);rearBench.position.set(0,.91,-.92);car.add(rearBench);
      const centreConsole=new THREE.Mesh(new RoundedBoxGeometry(.22,.18,.62,4,.045),cabinDark);centreConsole.position.set(.02,1.02,.03);car.add(centreConsole);
      const roof=new THREE.Mesh(new RoundedBoxGeometry(1.62,.13,1.72,4,.05),paint);roof.position.set(0,1.87,-.2);car.add(roof);
      // Hinged front doors and two seated NPC silhouettes are shared by ambient and player vehicles.
      const doorHinges=[];for(const side of [-1,1]){const hinge=new THREE.Group();hinge.position.set(side*.88,1.04,-.22);const panel=new THREE.Mesh(new RoundedBoxGeometry(.09,.48,1.02,4,.035),paint);panel.position.set(side*.035,-.16,0);hinge.add(panel);const windowPane=new THREE.Mesh(new RoundedBoxGeometry(.045,.34,.82,4,.025),glass);windowPane.position.set(side*.035,.25,0);hinge.add(windowPane);const handle=new THREE.Mesh(new THREE.BoxGeometry(.035,.045,.2),mat(0xb7c1c5,.32,.7));handle.position.set(side*.085,-.12,.22);hinge.add(handle);hinge.userData.openSign=side;car.add(hinge);doorHinges.push(hinge);}
      const occupants=[];for(const seatX of [-.46,.46]){const npc=new THREE.Group(),skin=mat(0xc58d6b,.82),shirt=mat(seatX<0?0x344d68:0x6d5540,.86),pants=mat(0x29323a,.9);const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.19,.32,6,10),shirt);torso.position.y=1.18;npc.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.145,12,10),skin);head.position.set(0,1.55,.015);npc.add(head);const hair=new THREE.Mesh(new THREE.SphereGeometry(.15,12,8,0,Math.PI*2,0,Math.PI*.55),mat(0x29211e,.95));hair.position.set(0,1.59,-.015);npc.add(hair);const legs=new THREE.Mesh(new THREE.BoxGeometry(.32,.18,.4),pants);legs.position.set(0,.91,-.08);npc.add(legs);npc.position.set(seatX,0,-.18);npc.userData.isDriver=seatX<0;npc.traverse(o=>{if(o.isMesh){o.castShadow=!mobileQuality;o.renderOrder=2;}});car.add(npc);occupants.push(npc);}
      car.userData.doors=doorHinges;car.userData.occupants=occupants;car.userData.doorTarget=0;
      const bumperMat=mat(0x262b2e,.55,.25),chrome=mat(0xb7c1c5,.32,.7);
      for(const zf of [-2.28,2.28]){
        const bumper=new THREE.Mesh(new THREE.BoxGeometry(2.24,.19,.17),bumperMat);bumper.position.set(0,.48,zf);car.add(bumper);
        for(const xh of [-.68,.68]){
          const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.22,.07),new THREE.MeshStandardMaterial({color:zf>0?0xfff0ce:0xd43b32,emissive:zf>0?0xffd58a:0x7a1010,emissiveIntensity:zf>0?1.35:1.05}));lamp.position.set(xh,.82,zf+(zf>0?.04:-.04));car.add(lamp);
        }
      }
      const grille=new THREE.Mesh(new THREE.BoxGeometry(.72,.28,.055),chrome);grille.position.set(0,.68,2.13);car.add(grille);
      for(const sx of [-1,1]){
        const mirror=new THREE.Mesh(new THREE.BoxGeometry(.22,.16,.3),paint);mirror.position.set(sx*.95,1.35,.55);car.add(mirror);
        for(const wz of [-1.48,1.48]){
          const tire=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.24,18),mat(0x17191b));tire.rotation.z=Math.PI/2;tire.position.set(sx*1.09,.4,wz);tire.castShadow=true;car.add(tire);rollingWheels.push(tire);
          const rim=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.255,16),chrome);rim.rotation.z=Math.PI/2;rim.position.set(sx*1.09,.4,wz);car.add(rim);
        }
      }
      const plate=new THREE.Mesh(new THREE.BoxGeometry(.68,.2,.035),mat(0xe9e8dc));plate.position.set(0,.58,2.36);car.add(plate);
      car.scale.setScalar(1.20); // Enlarge traffic vehicles uniformly to better match the city scale.
      car.position.set(x,.06,z);car.rotation.y=rotation;car.userData.wheels=rollingWheels;settleVehicleOnRoad(car,.025);enhanceVehicleMaterials(car,{mobile:mobileQuality});addVehicleContactShadow(car,{length:5.3,width:2.55,opacity:mobileQuality?.3:.5});scene.add(car);return car;
    };
    // Thai-style police patrol sedan with roof lightbar, reflective side stripe and door insignia.
    const policeVehicle=(x,z,rotation=0)=>{
      const patrol=vehicle(x,z,0xf0f0e9,rotation);
      const navy=mat(0x172e4c,.42,.22),white=mat(0xf4f3eb,.48,.08);
      const red=new THREE.MeshStandardMaterial({color:0xe33b35,emissive:0x7d0908,emissiveIntensity:.8});
      const blue=new THREE.MeshStandardMaterial({color:0x287bff,emissive:0x124cff,emissiveIntensity:1.15});
      const add=(g,m,px,py,pz)=>{const o=new THREE.Mesh(g,m);o.position.set(px,py,pz);o.castShadow=!mobileQuality;patrol.add(o);return o;};
      // Deep-blue lower body stripe on both doors.
      for(const side of [-1,1]){
        add(new THREE.BoxGeometry(.035,.2,1.72),navy,side*1.035,.78,-.12);
        add(new THREE.BoxGeometry(.045,.43,.48),white,side*1.045,.91,-.12);
        add(new THREE.CircleGeometry(.16,20),navy,side*1.073,.94,-.12).rotation.y=Math.PI/2;
        add(new THREE.BoxGeometry(.035,.08,.54),white,side*1.04,.68,-.12);
      }
      // Compact roof-mounted red/blue emergency lightbar.
      add(new RoundedBoxGeometry(1.12,.13,.32,4,.055),navy,0,1.94,-.2);
      add(new RoundedBoxGeometry(.43,.18,.28,4,.07),red,-.29,2.08,-.2);
      add(new RoundedBoxGeometry(.43,.18,.28,4,.07),blue,.29,2.08,-.2);
      // Antenna and front push bar.
      add(new THREE.CylinderGeometry(.018,.025,.42,8),navy,0,2.13,-.72);
      add(new THREE.BoxGeometry(1.72,.1,.12),navy,0,.43,2.2);
      patrol.userData={...(patrol.userData||{}),vehicleType:"thai-police-patrol",redLight:red,blueLight:blue};
      return patrol;
    };
    const dispatchPolice=()=>{
      const now=performance.now();
      if(now<policeDispatchCooldown)return;
      policeDispatchCooldown=now+18000;
      policeBackupWave++;
      const wantedLevel=increaseWantedLevel(window.__artyWantedLevel,0)||1;
      window.__artyWantedLevel=wantedLevel;
      window.dispatchEvent(new CustomEvent('game-wanted-level-change',{detail:{level:wantedLevel,reason:'dispatch'}}));
      const offsets=[[-42,34],[38,-46],[-58,-18],[56,22],[-18,62]].slice(0,getPoliceResponseCount(wantedLevel));
      offsets.forEach(([ox,oz],index)=>{
        const patrol=policeVehicle(player.position.x+ox,player.position.z+oz,Math.atan2(-ox,-oz));
        patrol.userData.redLight.emissiveIntensity=.2;patrol.userData.blueLight.emissiveIntensity=.2;
        policeUnits.push({mesh:patrol,speed:getPolicePursuitSpeed(7.5+index*1.2,wantedLevel),phase:index*.8,life:42,backup:policeBackupWave,intercepting:false});
        window.dispatchEvent(new CustomEvent('game-police-unit-dispatched',{detail:{unit:index+1,wave:policeBackupWave}}));
      });
      window.__artyPoliceDispatch={active:true,wave:policeBackupWave,wantedLevel,until:now+42000,backupAt:now+12000};
    };
    // Detailed Thai single-cab pickup truck: separate cabin, cargo bed, wheel arches and lamps.
    const pickupVehicle=(x,z,color=0xd8d8d2,rotation=0)=>{
      const truck=new THREE.Group();
      const paint=new THREE.MeshStandardMaterial({color,roughness:.32,metalness:.28,clearcoat:.9,clearcoatRoughness:.18});
      const glass=new THREE.MeshStandardMaterial({color:0x203b4a,roughness:.14,metalness:.18,clearcoat:.95});
      const rubber=mat(0x17191b,.94),chrome=mat(0xb9c2c4,.28,.78),dark=mat(0x252a2d,.65,.2);
      const add=(geometry,material,px,py,pz)=>{const m=new THREE.Mesh(geometry,material);m.position.set(px,py,pz);m.castShadow=!mobileQuality;m.receiveShadow=true;truck.add(m);return m;};
      // Chassis, front bonnet and rear cargo bed.
      add(new THREE.BoxGeometry(1.92,.28,4.65),dark,0,.52,0);
      add(new RoundedBoxGeometry(2.02,.7,1.28,5,.16),paint,0,.86,1.48);
      add(new RoundedBoxGeometry(1.94,.18,1.08,4,.07),paint,0,1.24,1.5);
      add(new RoundedBoxGeometry(1.94,.48,1.55,4,.08),paint,0,.78,-1.28);
      // Open cargo bed with inner floor and four raised sides.
      add(new THREE.BoxGeometry(1.76,.08,1.38),dark,0,1.08,-1.3);
      for(const sx of [-1,1])add(new RoundedBoxGeometry(.13,.46,1.62,3,.035),paint,sx*.91,1.27,-1.3);
      add(new RoundedBoxGeometry(1.9,.46,.13,3,.035),paint,0,1.27,-2.03);
      add(new RoundedBoxGeometry(1.9,.46,.13,3,.035),paint,0,1.27,-.57);
      // Cab, windscreen, rear glass and side windows framed by visible pillars.
      const cab=add(new RoundedBoxGeometry(1.78,.88,1.95,5,.18),glass,0,1.48,-.03);
      cab.scale.set(.96,1,.98);
      add(new RoundedBoxGeometry(1.82,.12,1.68,4,.06),paint,0,1.96,-.04);
      for(const sx of [-1,1]){
        add(new THREE.BoxGeometry(.055,.76,.07),paint,sx*.88,1.5,.73);
        add(new THREE.BoxGeometry(.055,.76,.07),paint,sx*.88,1.5,-.82);
        add(new THREE.BoxGeometry(.055,.76,.07),paint,sx*.88,1.5,-.03);
        add(new THREE.BoxGeometry(.06,.08,1.48),paint,sx*.89,1.86,-.03);
        add(new THREE.BoxGeometry(.18,.12,.32),paint,sx*1.02,1.42,.72);
        add(new THREE.BoxGeometry(.08,.12,.34),dark,sx*1.02,1.39,.72);
        add(new THREE.BoxGeometry(.055,.035,.36),chrome,sx*1.02,.9,.08);
      }
      // Front fascia, grille, headlamps, rear lamps and bumpers.
      add(new THREE.BoxGeometry(.78,.28,.06),dark,0,.72,2.13);
      add(new THREE.BoxGeometry(.68,.12,.07),chrome,0,.76,2.17);
      for(const sx of [-1,1]){
        add(new RoundedBoxGeometry(.43,.24,.08,3,.035),new THREE.MeshStandardMaterial({color:0xffedc6,emissive:0xffd18a,emissiveIntensity:.35}),sx*.69,.88,2.12);
        add(new THREE.BoxGeometry(.32,.32,.09),new THREE.MeshStandardMaterial({color:0xb93430,emissive:0x4b0908}),sx*.73,.83,-2.08);
      }
      add(new THREE.BoxGeometry(2.08,.18,.18),chrome,0,.48,2.18);
      add(new THREE.BoxGeometry(2.08,.18,.18),dark,0,.48,-2.13);
      // Four road wheels with metallic hubs and arch lips.
      for(const sx of [-1,1])for(const wz of [-1.48,1.48]){
        const tire=add(new THREE.CylinderGeometry(.39,.39,.25,20),rubber,sx*1.02,.4,wz);tire.rotation.z=Math.PI/2;
        const rim=add(new THREE.CylinderGeometry(.22,.22,.27,18),chrome,sx*1.02,.4,wz);rim.rotation.z=Math.PI/2;
        const hub=add(new THREE.CylinderGeometry(.09,.09,.29,12),dark,sx*1.02,.4,wz);hub.rotation.z=Math.PI/2;
      }
      truck.scale.setScalar(1.16);truck.position.set(x,.06,z);truck.rotation.y=rotation;settleVehicleOnRoad(truck,.025);enhanceVehicleMaterials(truck,{mobile:mobileQuality});addVehicleContactShadow(truck,{length:6.25,width:2.6,opacity:mobileQuality?.3:.5});scene.add(truck);return truck;
    };
    for(let i=0;i<(mobileQuality?5:15);i++){
      const z=-125+i*18;
      const kind=i===2?'police':i%5===1?'pickup':i%5===2?'suv':i%5===3?'taxi':i%5===4?'delivery':'sedan';
      const paint=kind==='taxi'?0xe8bd36:kind==='suv'?0x35434b:kind==='delivery'?0xe7e7df:[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5];
      const car=kind==='police'?policeVehicle(i%2?-5.1:5.1,z,i%2?0:Math.PI):(kind==='pickup'||kind==='suv'||kind==='delivery')?pickupVehicle(i%2?-5.1:5.1,z,paint,i%2?0:Math.PI):vehicle(i%2?-5.1:5.1,z,paint,i%2?0:Math.PI);
      car.userData.vehicleType=kind;
      traffic.push({mesh:car,kind,direction:i%2?1:-1,speed:2.2+(i%3)*.45,axis:'z',min:-125,max:125,occupied:true,hijacked:false,fleeUntil:0});
    }
    // Light ambient traffic on outer arterial roads, with independent district routes.
    const outerTrafficCount=mobileQuality?4:10;
    for(let i=0;i<outerTrafficCount;i++){
      const route=i%5,lane=route===0?-750:route===1?750:route===2?-900:route===3?900:0;
      const x=-760+(i%5)*340,z=lane+(i%2?5:-5);
      const car=vehicle(x,z,[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5],Math.PI/2);
      traffic.push({mesh:car,kind:'sedan',direction:i%2?1:-1,speed:4.5+(i%3)*.7,axis:'x',min:-1180,max:1180,occupied:true,hijacked:false,fleeUntil:0});
    }
    const pedestrians=[];
    const reactToTrafficThreat=(entry,forceExit=false)=>{if(!entry||entry.hijacked||!entry.occupied)return;const now=performance.now();if(!forceExit&&entry.fleeUntil>now)return;if(!forceExit&&Math.random()<.62){entry.fleeUntil=now+6500;entry.speed=Math.max(entry.speed||0,10.5);const axis=entry.axis||'z',delta=axis==='x'?entry.mesh.position.x-player.position.x:entry.mesh.position.z-player.position.z;entry.direction=delta>=0?1:-1;entry.currentSpeed=entry.speed;entry.mesh.userData.hazardLights=true;return;}const driver=entry.mesh.userData.occupants?.find(npc=>npc.userData.isDriver);if(driver&&driver.parent===entry.mesh){scene.attach(driver);driver.visible=true;const away=new THREE.Vector3(driver.position.x-player.position.x,0,driver.position.z-player.position.z);if(away.lengthSq()<.01)away.set(1,0,0);away.normalize();vehicleEscapers.push({mesh:driver,velocity:away.multiplyScalar(5.2),life:7});}entry.occupied=false;entry.fleeUntil=0;entry.speed=0;entry.currentSpeed=0;setVehicleDoorState(entry.mesh,true);entry.mesh.userData.doorCloseAt=now+1100;};
    // Gunshots / dispatches create a short-lived threat stimulus for nearby civilians.
    const onCrowdGunshot=e=>{const d=e.detail||{};const pos=Array.isArray(d.position)?d.position:[player.position.x,0,player.position.z];window.__artyNpcThreat={x:Number(pos[0])||0,z:Number(pos[2])||0,until:performance.now()+8500,kind:'gunfire'};window.__artyWantedLevel=increaseWantedLevel(window.__artyWantedLevel,1);window.dispatchEvent(new CustomEvent('game-wanted-level-change',{detail:{level:window.__artyWantedLevel,reason:'gunfire'}}));dispatchPolice();const origin=new THREE.Vector3(player.position.x,0,player.position.z),forward=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));traffic.forEach(t=>{if(t.hijacked)return;const delta=new THREE.Vector3(t.mesh.position.x-origin.x,0,t.mesh.position.z-origin.z),distance=delta.length();if(distance<30&&distance>0&&forward.dot(delta.normalize())>.72)reactToTrafficThreat(t,false);});};
    const onCrowdDispatch=e=>{const z=e.detail?.zone;if(z)window.__artyNpcThreat={x:z.x,z:z.z,until:performance.now()+11000,kind:'police'};};
    window.addEventListener('game-player-fire',onCrowdGunshot);
    window.addEventListener('game-police-dispatch',onCrowdDispatch);
    const makePed=(x,z,shirt)=>{
      const npc=new THREE.Group(),skin=mat(0xc58d6b,.78),top=new THREE.MeshStandardMaterial({color:shirt,roughness:.72,clearcoat:.08}),pants=mat(0x343a40,.86);
      const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.25,.48,10,20),top);torso.position.y=1.25;torso.castShadow=true;torso.receiveShadow=true;npc.add(torso);
      const neck=new THREE.Mesh(new THREE.CylinderGeometry(.075,.085,.16,16,2),skin);neck.position.y=1.66;npc.add(neck);
      const head=new THREE.Mesh(new THREE.SphereGeometry(.2,24,18),skin);head.position.y=1.95;head.castShadow=true;npc.add(head);
      const hair=new THREE.Mesh(new THREE.SphereGeometry(.207,24,16,0,Math.PI*2,0,Math.PI*.52),mat(0x29211e,.92));hair.position.set(0,2.02,-.015);npc.add(hair);
      const legs=[],arms=[];
      const phone=new THREE.Mesh(new RoundedBoxGeometry(.095,.16,.025,3,.012),mat(0x171b20,.35,.3));phone.position.set(.34,1.05,.08);phone.visible=false;npc.add(phone);
      const shoppingBag=new THREE.Mesh(new RoundedBoxGeometry(.22,.28,.16,3,.035),mat(0x9c653b,.82));shoppingBag.position.set(-.36,.86,-.02);shoppingBag.visible=false;npc.add(shoppingBag);
      const bench=new THREE.Group(),benchWood=mat(0x765039,.82),benchMetal=mat(0x333c42,.7,.45);
      const benchSeat=new THREE.Mesh(new THREE.BoxGeometry(1.25,.12,.42),benchWood);benchSeat.position.y=.58;bench.add(benchSeat);
      const benchBack=new THREE.Mesh(new THREE.BoxGeometry(1.25,.52,.1),benchWood);benchBack.position.set(0,.88,-.17);bench.add(benchBack);
      for(const bx of [-.48,.48])for(const bz of [-.13,.13]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.075,.56,.075),benchMetal);leg.position.set(bx,.29,bz);bench.add(leg);}
      bench.position.set(x,0,z);bench.visible=false;scene.add(bench);
      for(const side of [-1,1]){
        const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.38,8,16),pants);leg.position.set(side*.11,.52,0);leg.castShadow=true;npc.add(leg);legs.push(leg);
        const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.31,8,16),top);arm.position.set(side*.29,1.3,0);arm.rotation.z=side*.12;arm.castShadow=true;npc.add(arm);arms.push(arm);
        const hand=new THREE.Mesh(new THREE.SphereGeometry(.065,14,10),skin);hand.position.set(side*.3,1.02,.015);npc.add(hand);
      }
      npc.position.set(x,0,z);scene.add(npc);
      const pedIndex=pedestrians.length;
      let commuteCar=null;
      if(pedIndex%11===0){
        commuteCar=vehicle(x+3.8,z+2.4,[0x354b5c,0x8c4b3e,0xd5d5ce][pedIndex%3],Math.PI);
        commuteCar.userData.npcCommuteCar=true;
      }
      pedestrians.push({mesh:npc,legs,arms,torso,head,phone,shoppingBag,bench,originX:x,originZ:z,phase:Math.random()*Math.PI*2,radius:3+Math.random()*5,lookPhase:Math.random()*Math.PI*2,activity:'walk',activityUntil:performance.now()+3500+pedIndex*430,activityPhase:0,commuteCar,commuteBusy:false});
    };
    for(let i=0;i<(mobileQuality?6:18);i++)makePed(-100+(i%6)*24,110+Math.floor(i/6)*16,[0x376e9b,0x9a513d,0x4d8154,0xd2b77c,0x555b77][i%5]);
    // Shoppers and vendors around the Kheha fresh market pedestrian lanes.
    for(let i=0;i<(mobileQuality?5:12);i++)makePed(48+(i%4)*15,52+Math.floor(i/4)*15,[0x376e9b,0x9a513d,0x4d8154,0xd2b77c,0x555b77][i%5]);
    // More local residents around the market, park and residential walkways.
    for(let i=0;i<8;i++)makePed(390+(i%4)*14,-300+Math.floor(i/4)*18,[0x397b9b,0xb65c45,0x638d55,0xd5b978][i%4]);
    for(let i=0;i<6;i++)makePed(-1010+(i%3)*18,520+Math.floor(i/3)*18,[0x4e658b,0x9c5146,0x467d65][i%3]);
    // Residents, shoppers and civic workers animate around the new landmarks.
    const civicCrowd=mobileQuality?10:24,civicSpots=[[-520,600],[550,650],[420,-330],[300,850],[-620,-900]];
    for(let i=0;i<civicCrowd;i++){const spot=civicSpots[i%civicSpots.length],row=Math.floor(i/civicSpots.length);makePed(spot[0]-14+(i%3)*13,spot[1]-12+row*8,[0x376e9b,0x9a513d,0x4d8154,0xd2b77c,0x555b77][i%5]);}
    for(let i=0;i<6;i++)makePed(420+(i%3)*18,-385+Math.floor(i/3)*18,[0x3d718d,0xc17c4e,0x627b56][i%3]);
    // Market shoppers follow short pedestrian routes between stalls and the sidewalk.
    const marketWalkways=[
      [[46,48],[55,48],[68,58],[82,58],[96,48],[112,48]],
      [[112,65],[98,65],[84,78],[70,78],[55,92],[44,92]],
      [[45,112],[62,112],[78,126],[96,126],[116,112],[132,112]],
      [[132,82],[118,82],[104,94],[88,94],[72,82],[56,82]]
    ];
    pedestrians.forEach((p,i)=>{
      if(i<Math.min(pedestrians.length,mobileQuality?4:8)){
        p.route=marketWalkways[i%marketWalkways.length].map(([x,z])=>new THREE.Vector3(x,0,z));
        p.routeIndex=i%p.route.length;p.walkSpeed=1.05+(i%3)*.18;p.routeWait=0;
        p.mesh.position.copy(p.route[p.routeIndex]);
      }else{
        const ox=p.originX,oz=p.originZ,span=3.8+(i%4)*.65;
        p.route=[[ox-span,oz-span],[ox+span,oz-span],[ox+span,oz+span],[ox-span,oz+span]].map(([x,z])=>new THREE.Vector3(x,0,z));
        p.routeIndex=i%p.route.length;p.walkSpeed=.62+(i%4)*.12;p.routeWait=.25+(i%5)*.18;
      }
    });

    // Player avatar: smooth, high-resolution human-style 3D character.
    const player = new THREE.Group(); scene.add(player);
    const bodyMat=new THREE.MeshStandardMaterial({color:0x171b20,roughness:.58,metalness:.08,clearcoat:.2,clearcoatRoughness:.38});
    const onOutfitChange=e=>bodyMat.color.setHex(e.detail.color);
    const onCharacterChange=e=>{const d=e.detail||{};if(d.skinColor!==undefined)skinMat.color.setHex(d.skinColor);if(d.hairColor!==undefined)hairMat.color.setHex(d.hairColor);if(d.outfitColor!==undefined)bodyMat.color.setHex(d.outfitColor);};
    window.addEventListener('game-change-outfit',onOutfitChange);
    window.addEventListener('game-change-character',onCharacterChange);
    const skinMat=new THREE.MeshStandardMaterial({color:0xc98f72,roughness:.68,metalness:0,clearcoat:.06,clearcoatRoughness:.72});
    const darkMat=mat(0x24533e,.82),hairMat=mat(0x42d7c4,.76),shoeMat=mat(0xf0f1ed,.5,.04);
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
    // Premium streetwear layers: white inner tee, jacket hardware and stitched seams.
    const shirtMat=new THREE.MeshStandardMaterial({color:0xe9e9e4,roughness:.82});
    const shirtFront=new THREE.Mesh(new RoundedBoxGeometry(.36,.62,.035,5,.025),shirtMat);
    shirtFront.position.set(0,1.39,.356);player.add(shirtFront);
    const jacketZip=new THREE.Mesh(new THREE.BoxGeometry(.012,.54,.018),mat(0xb8bec0,.34,.72));
    jacketZip.position.set(0,1.39,.383);player.add(jacketZip);
    for(const side of [-1,1]){
      const lapel=new THREE.Mesh(new RoundedBoxGeometry(.12,.42,.035,4,.018),bodyMat);
      lapel.position.set(side*.16,1.56,.35);lapel.rotation.z=side*.22;player.add(lapel);
      for(let stitch=0;stitch<5;stitch++){
        const seam=new THREE.Mesh(new THREE.BoxGeometry(.006,.035,.006),mat(0x697078,.9));
        seam.position.set(side*.29,1.2+stitch*.075,.343);player.add(seam);
      }
    }
    const legs=[],arms=[];
    for(const x of [-.2,.2]) {
      const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.48,10,18),darkMat);leg.position.set(x,.55,0);leg.castShadow=true;player.add(leg);legs.push(leg);
      const shoe=new THREE.Mesh(new RoundedBoxGeometry(.25,.14,.4,4,.055),shoeMat);shoe.position.set(x,.12,.07);shoe.castShadow=true;player.add(shoe);
    }
    for(const x of [-.47,.47]) {
      const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.095,.48,10,18),skinMat);arm.position.set(x,1.35,0);arm.rotation.z=x<0?-.12:.12;arm.castShadow=true;player.add(arm);arms.push(arm);
      const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.2,10,16),bodyMat);sleeve.position.set(x*.91,1.58,0);player.add(sleeve);
      const hand=new THREE.Mesh(new THREE.SphereGeometry(.09,18,14),skinMat);hand.position.set(x,1.04,.02);player.add(hand);
      // Defined forearm volume, subtle tendon/vein paths and old-school ink.
      const forearmMuscle=new THREE.Mesh(new THREE.SphereGeometry(.092,18,14),skinMat);
      forearmMuscle.scale.set(.9,1.52,.92);forearmMuscle.position.set(0,-.16,.008);arm.add(forearmMuscle);
      const tattooMat=new THREE.MeshStandardMaterial({color:0x263d43,roughness:.92,transparent:true,opacity:.82});
      const veinMat=new THREE.MeshStandardMaterial({color:0x8b5c58,roughness:.9,transparent:true,opacity:.42});
      const forearmInk=new THREE.Group();forearmInk.position.set(0,-.12,.087);forearmInk.rotation.z=0;arm.add(forearmInk);
      const tattooPath=new THREE.CatmullRomCurve3([
        new THREE.Vector3(-.045,-.19,.005),new THREE.Vector3(.035,-.12,.012),
        new THREE.Vector3(-.025,-.045,.015),new THREE.Vector3(.04,.035,.012),
        new THREE.Vector3(-.035,.12,.006),new THREE.Vector3(.02,.19,.002)
      ]);
      forearmInk.add(new THREE.Mesh(new THREE.TubeGeometry(tattooPath,28,.006,5,false),tattooMat));
      const tattooArc=new THREE.Mesh(new THREE.TorusGeometry(.045,.005,5,24,Math.PI*1.5),tattooMat);
      tattooArc.position.set(0,.035,.014);tattooArc.rotation.z=.55;forearmInk.add(tattooArc);
      const veinPath=new THREE.CatmullRomCurve3([
        new THREE.Vector3(-.045,-.19,.012),new THREE.Vector3(-.018,-.11,.024),
        new THREE.Vector3(.012,-.035,.026),new THREE.Vector3(.032,.055,.022),
        new THREE.Vector3(.018,.15,.014)
      ]);
      forearmInk.add(new THREE.Mesh(new THREE.TubeGeometry(veinPath,24,.0024,4,false),veinMat));
      // Rolled cuff, gold watch and a separate bracelet.
      const cuff=new THREE.Mesh(new THREE.TorusGeometry(.103,.018,8,24),mat(0x111418,.72));
      cuff.rotation.x=Math.PI/2;cuff.position.set(0,-.25,.01);arm.add(cuff);
      const goldMat=new THREE.MeshStandardMaterial({color:0xd5ae55,metalness:.88,roughness:.22});
      const watchBand=new THREE.Mesh(new THREE.TorusGeometry(.104,.012,8,24),goldMat);
      watchBand.rotation.x=Math.PI/2;watchBand.position.set(0,-.28,.01);arm.add(watchBand);
      const watchFace=new THREE.Mesh(new RoundedBoxGeometry(.105,.075,.025,4,.018),goldMat);
      watchFace.position.set(0,-.28,.105);arm.add(watchFace);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.045,.009,6,18),goldMat);
      ring.position.set(0,-.31,.085);ring.rotation.x=Math.PI/2;arm.add(ring);
      const upperMuscle=new THREE.Mesh(new THREE.SphereGeometry(.115,18,14),skinMat);
      upperMuscle.scale.set(1.02,1.42,.94);upperMuscle.position.set(0,.13,.005);arm.add(upperMuscle);
    }
    // Gold chain and pendant catch the light without looking oversized.
    const chainMat=new THREE.MeshStandardMaterial({color:0xd6b35f,metalness:.9,roughness:.24});
    const chain=new THREE.Mesh(new THREE.TorusGeometry(.205,.012,8,48),chainMat);
    chain.rotation.x=Math.PI/2;chain.position.set(0,1.82,.12);player.add(chain);
    const pendant=new THREE.Mesh(new THREE.BoxGeometry(.055,.075,.018),chainMat);
    pendant.position.set(0,1.59,.345);player.add(pendant);
    const duffelMat=mat(0x202329,.72,.12);
    const backpack=new THREE.Mesh(new RoundedBoxGeometry(.58,.34,.29,7,.09),duffelMat);backpack.visible=false;backpack.position.set(-.38,1.16,-.18);backpack.rotation.z=-.12;backpack.castShadow=true;player.add(backpack);
    const bagEnd=new THREE.Mesh(new THREE.CylinderGeometry(.145,.145,.04,24),mat(0x353a40,.62));bagEnd.visible=false;bagEnd.rotation.z=Math.PI/2;bagEnd.position.set(-.68,1.16,-.18);player.add(bagEnd);
    const bagHandle=new THREE.Mesh(new THREE.TorusGeometry(.13,.022,8,20,Math.PI),mat(0x9aa2a4,.48,.35));bagHandle.visible=false;bagHandle.rotation.z=Math.PI;bagHandle.position.set(-.38,1.37,-.18);player.add(bagHandle);
    for(const x of [-.22,.22]){const strap=new THREE.Mesh(new RoundedBoxGeometry(.045,.64,.055,4,.018),mat(0x292e33,.8));strap.visible=false;strap.position.set(x,1.43,-.19);strap.rotation.z=x*.18;player.add(strap);}
    player.scale.set(1.09,1.09,1.09);
    player.position.set(0,0,8);
    const playerContactShadow=addVehicleContactShadow(player,{length:.96,width:.66,opacity:mobileQuality?.2:.34});
    // Keep the hero's contact shadow on the ground plane instead of letting it rise with the jump.
    scene.add(playerContactShadow);

    // Detailed Thai street motorcycle with visible engine, exhaust, suspension and road equipment.
    const motorcycle=new THREE.Group();
    const bikeFrame=new THREE.MeshStandardMaterial({color:0xc52f2f,roughness:.32,metalness:.38,clearcoat:.92,clearcoatRoughness:.16}),bikeBlack=mat(0x20252a,.76,.08),bikeMetal=mat(0x89969d,.3,.76);
    const bikeRubber=mat(0x111416,.96),bikeChrome=mat(0xb9c2c5,.24,.82),bikeDarkRed=mat(0x711f20,.42,.2);
    const bikeAdd=(geometry,material,x,y,z)=>{const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=!mobileQuality;m.receiveShadow=true;motorcycle.add(m);return m;};
    const bikeRod=(a,b,r,material,segments=10)=>{
      const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);
      const rod=new THREE.Mesh(new THREE.CylinderGeometry(r,r,delta.length(),segments),material);
      rod.position.copy(start).add(end).multiplyScalar(.5);rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
      rod.castShadow=!mobileQuality;motorcycle.add(rod);return rod;
    };
    // Main frame, engine cradle and sculpted fuel tank.
    bikeAdd(new THREE.BoxGeometry(.16,.16,1.55),bikeMetal,0,.88,-.02);
    bikeAdd(new RoundedBoxGeometry(.48,.46,1.34,6,.13),bikeFrame,0,.96,.02);
    const tank=bikeAdd(new THREE.SphereGeometry(.36,28,20),bikeFrame,0,1.28,.38);tank.scale.set(.78,.72,1.18);
    const seat=bikeAdd(new RoundedBoxGeometry(.43,.17,.78,6,.075),bikeBlack,0,1.28,-.37);seat.rotation.x=-.035;
    bikeAdd(new RoundedBoxGeometry(.36,.1,.34,4,.04),bikeBlack,0,1.31,-.91);
    // Detailed air-cooled engine block with cooling fins and side covers.
    bikeAdd(new RoundedBoxGeometry(.64,.62,.58,5,.1),mat(0x777f82,.58,.5),0,.78,-.02);
    for(let i=0;i<6;i++)bikeAdd(new THREE.BoxGeometry(.69,.035,.62),bikeMetal,0,.57+i*.075,-.02);
    bikeAdd(new THREE.CylinderGeometry(.2,.2,.12,20),bikeDarkRed,.36,.78,-.05);
    const crankCover=bikeAdd(new THREE.CylinderGeometry(.22,.22,.1,24),bikeChrome,.37,.78,-.05);crankCover.rotation.z=Math.PI/2;
    bikeAdd(new THREE.BoxGeometry(.28,.24,.38),bikeBlack,0,1.02,-.02);
    // Wheels, hubs, spokes and brake discs.
    const wheelMeshes=[];
    for(const z of [-.86,.88]){
      const tire=bikeAdd(new THREE.TorusGeometry(.36,.095,10,24),bikeRubber,0,.43,z);tire.rotation.y=Math.PI/2;wheelMeshes.push(tire);
      const rim=bikeAdd(new THREE.TorusGeometry(.255,.025,7,24),bikeChrome,0,.43,z);rim.rotation.y=Math.PI/2;
      const hub=bikeAdd(new THREE.CylinderGeometry(.115,.115,.16,16),bikeMetal,0,.43,z);hub.rotation.z=Math.PI/2;
      for(let s=0;s<2;s++){
        const disc=bikeAdd(new THREE.CylinderGeometry(.19,.19,.025,20),bikeChrome,(s?1:-1)*.105,.43,z);disc.rotation.z=Math.PI/2;
      }
      for(let k=0;k<8;k++){
        const angle=k*Math.PI/4;
        for(const side of [-1,1])bikeRod([side*.055,.43+Math.sin(angle)*.235,z+Math.cos(angle)*.235],[side*.055,.43-Math.sin(angle)*.235,z-Math.cos(angle)*.235],.009,bikeMetal,6);
      }
    }
    // Front telescopic forks and rear twin shock absorbers.
    for(const side of [-1,1]){
      bikeRod([side*.13,1.08,.57],[side*.13,.48,.91],.045,bikeChrome,12);
      bikeRod([side*.16,.93,-.62],[side*.16,.49,-.83],.035,bikeMetal,10);
      bikeRod([side*.18,.92,-.63],[side*.18,.51,-.82],.018,bikeBlack,8);
    }
    bikeRod([-.18,.68,-.7],[.18,.68,-.7],.055,bikeMetal);
    // Front and rear mudguards.
    const frontGuard=bikeAdd(new THREE.TorusGeometry(.39,.045,7,24,Math.PI),bikeFrame,0,.48,.88);frontGuard.rotation.z=Math.PI;
    const rearGuard=bikeAdd(new THREE.TorusGeometry(.4,.05,7,24,Math.PI),bikeBlack,0,.5,-.86);
    // Exhaust header and silencer on right side.
    bikeRod([.22,.68,.05],[.34,.48,-.45],.045,bikeMetal,10);
    bikeRod([.34,.48,-.45],[.43,.55,-.91],.05,bikeChrome,12);
    bikeAdd(new THREE.CylinderGeometry(.085,.105,.62,14),bikeChrome,.43,.58,-.64).rotation.x=Math.PI/2;
    bikeAdd(new THREE.CylinderGeometry(.075,.075,.12,14),bikeBlack,.43,.58,-.98).rotation.x=Math.PI/2;
    // Chain, sprockets, foot pegs and side stand.
    bikeAdd(new THREE.TorusGeometry(.19,.018,6,24),bikeMetal,.23,.43,-.72).rotation.y=Math.PI/2;
    bikeRod([-.28,.58,-.35],[-.28,.58,-.72],.022,bikeBlack,8);
    for(const side of [-1,1]){
      bikeAdd(new THREE.CylinderGeometry(.045,.045,.28,10),bikeMetal,side*.34,.59,-.28).rotation.z=Math.PI/2;
      bikeAdd(new RoundedBoxGeometry(.14,.07,.22,3,.025),bikeBlack,side*.42,.59,-.28);
    }
    bikeRod([-.08,.42,-.1],[-.18,.08,-.38],.025,bikeMetal,8);
    // Handlebar, mirrors, headlight, indicators and rear lamp.
    const bikeHandlebar=bikeAdd(new THREE.BoxGeometry(1.02,.065,.07),bikeMetal,0,1.42,.66);
    for(const side of [-1,1]){
      bikeRod([side*.34,1.43,.66],[side*.48,1.72,.62],.018,bikeMetal,8);
      const mirror=bikeAdd(new THREE.SphereGeometry(.105,14,10),bikeChrome,side*.49,1.76,.62);mirror.scale.set(1,.72,.28);
      bikeAdd(new THREE.CylinderGeometry(.055,.055,.12,12),bikeBlack,side*.52,1.08,.77);
      bikeAdd(new THREE.SphereGeometry(.07,12,8),new THREE.MeshStandardMaterial({color:0xffa52c,emissive:0x9b4300}),side*.52,1.08,.84);
    }
    const lamp=bikeAdd(new THREE.SphereGeometry(.18,18,14),new THREE.MeshStandardMaterial({color:0xffefbd,emissive:0xffd16c,emissiveIntensity:.75}),0,1.19,.82);
    const tail=bikeAdd(new THREE.BoxGeometry(.24,.12,.1),new THREE.MeshStandardMaterial({color:0xe43b31,emissive:0x79100b,emissiveIntensity:.55}),0,1.12,-1.03);
    bikeAdd(new THREE.BoxGeometry(.42,.22,.035),bikeChrome,0,.55,-1.08);
    bikeAdd(new THREE.BoxGeometry(.36,.15,.025),mat(0xf0eee5),0,.56,-1.105);
    motorcycle.scale.setScalar(1.16); // Enlarge the motorcycle uniformly to match the revised vehicle scale.
    motorcycle.position.set(2,.08,8);scene.add(motorcycle);
    // Align each drivable vehicle from its actual wheel/body bounds, rather than
    // assuming a fixed root height. This prevents different model sizes from
    // clipping into the road surface and keeps the same contact height in motion.
    const alignVehicleToRoad=(root,contactY=.025)=>{
      root.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(root);
      const bottomOffset=bounds.isEmpty()?0:bounds.min.y-root.position.y;
      // bounds.min.y is a WORLD-space coordinate. Correct the root by the
      // difference between the desired tyre contact plane and that world bound;
      // subtracting only the local offset repeatedly lifts the vehicle on every fit.
      if(!bounds.isEmpty())root.position.y+=contactY-bounds.min.y;
      root.userData.roadContactY=root.position.y;
      root.userData.roadBottomOffset=bottomOffset;
      root.updateMatrixWorld(true);
      return root.userData.roadContactY;
    };
    alignVehicleToRoad(motorcycle,.025);
    // Character showcase disabled while city environment is being polished.
    let driveCar=vehicle(-5.1,8,0xd8d9d5,0);driveCar.scale.multiplyScalar(1.05);driveCar.userData.vehicleType='player-sedan';
    // Driver/passenger seats, dashboard and steering wheel are separate cabin meshes.
    const cabinSeatMat=mat(0x242b30,.82,.04),cabinTrimMat=mat(0x9b9d99,.48,.24);
    for(const side of [-1,1]){const seat=new THREE.Mesh(new RoundedBoxGeometry(.72,.18,.72,5,.09),cabinSeatMat);seat.position.set(side*.48,.92,-.45);driveCar.add(seat);const back=new THREE.Mesh(new RoundedBoxGeometry(.72,.92,.18,5,.08),cabinSeatMat);back.position.set(side*.48,1.34,-.82);driveCar.add(back);}
    const dashboard=new THREE.Mesh(new RoundedBoxGeometry(1.55,.18,.28,5,.06),cabinTrimMat);dashboard.position.set(0,1.17,.72);driveCar.add(dashboard);
    const steeringWheel=new THREE.Mesh(new THREE.TorusGeometry(.25,.035,8,24),cabinTrimMat);steeringWheel.position.set(-.48,1.36,.63);steeringWheel.rotation.x=.45;driveCar.add(steeringWheel);
    const steeringHub=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.08,12),mat(0x42494d,.5,.4));steeringHub.position.copy(steeringWheel.position);steeringHub.rotation.x=Math.PI/2;driveCar.add(steeringHub);
    alignVehicleToRoad(driveCar,.025);
    // Shared curb/sidewalk height sampling. The generated footpaths are raised
    // 0.36 world units above the road; smooth the step so pedestrians and
    // vehicles climb the curb instead of clipping through it or sinking.
    const sidewalkRiseAt=(x,z,margin=0)=>{
      let rise=0;
      for(const axis of footpathAxes){
        const roadWidth=axis===0?22:axis%180===0?12:8;
        const offset=roadWidth/2+1.45;
        for(const side of [-1,1]){
          const lane=axis+side*offset;
          const nearX=Math.abs(x-lane)<=1.075+margin&&Math.abs(z-axis)>13&&Math.abs(z-axis)<750;
          const nearZ=Math.abs(z-lane)<=1.075+margin&&Math.abs(x-axis)>13&&Math.abs(x-axis)<750;
          if(nearX||nearZ)rise=.36;
        }
      }
      return rise;
    };
    let bikeVelocity=0,bikeSteer=0,carVelocity=0,carSteer=0,activeVehicle='bike',vehicleCollisionCooldownUntil=0;
    const trafficCollisionBounds=t=>({x:t.mesh.position.x,z:t.mesh.position.z,yaw:t.mesh.rotation.y,halfLength:t.kind==='pickup'||t.kind==='suv'||t.kind==='delivery'?2.75:2.4,halfWidth:t.kind==='pickup'||t.kind==='suv'?1.12:1.02});
    let bikeFuel=100,carFuel=100,bikeCondition=100,carCondition=100,bikeFuelType='91',carFuelType='91',lastFuelHudAt=0,lastFuelStationAt=0,nearFuelStation=false;
    const vehicleStateKey='arty-world-vehicle-state-v1';
    try{const saved=JSON.parse(localStorage.getItem(vehicleStateKey)||'{}');bikeFuel=THREE.MathUtils.clamp(Number(saved.bikeFuel??100),0,100);carFuel=THREE.MathUtils.clamp(Number(saved.carFuel??100),0,100);bikeCondition=THREE.MathUtils.clamp(Number(saved.bikeCondition??100),0,100);carCondition=THREE.MathUtils.clamp(Number(saved.carCondition??100),0,100);bikeFuelType=String(saved.bikeFuelType||'91');carFuelType=String(saved.carFuelType||'91');}catch{}
    const persistVehicleState=()=>{try{localStorage.setItem(vehicleStateKey,JSON.stringify({bikeFuel,carFuel,bikeCondition,carCondition,bikeFuelType,carFuelType,updatedAt:Date.now()}));}catch{}};
    const currentCondition=()=>activeVehicle==='bike'?bikeCondition:carCondition;
    const emitVehicleCondition=()=>{persistVehicleState();window.dispatchEvent(new CustomEvent('game-vehicle-damage',{detail:{condition:currentCondition(),kind:activeVehicle}}));};
    const applyVehicleDamage=amount=>{const damage=THREE.MathUtils.clamp(Number(amount)||0,0,100);if(activeVehicle==='bike')bikeCondition=Math.max(0,bikeCondition-damage);else carCondition=Math.max(0,carCondition-damage);emitVehicleCondition();window.dispatchEvent(new CustomEvent('game-character-action',{detail:{action:'hit',once:true}}));};
    const onRepairApply=()=>{if(activeVehicle==='bike')bikeCondition=100;else carCondition=100;emitVehicleCondition();};
    window.addEventListener('game-vehicle-repair-apply',onRepairApply);
    const currentFuel=()=>activeVehicle==='bike'?bikeFuel:carFuel;
    const currentFuelType=()=>activeVehicle==='bike'?bikeFuelType:carFuelType;
    const emitFuel=()=>{persistVehicleState();window.dispatchEvent(new CustomEvent('game-vehicle-fuel',{detail:{fuel:currentFuel(),kind:activeVehicle,fuelType:currentFuelType()}}));};
    const onRefuelApply=e=>{const amount=THREE.MathUtils.clamp(Number(e.detail?.amount)||0,0,100),type=String(e.detail?.fuelType||currentFuelType());if(activeVehicle==='bike'){bikeFuel=Math.min(100,bikeFuel+amount);bikeFuelType=type;}else{carFuel=Math.min(100,carFuel+amount);carFuelType=type;}emitFuel();};
    window.addEventListener('game-refuel-apply',onRefuelApply);
    let jumpVelocity=0,isGrounded=true;

    // Required player GLB pipeline. The uploaded Arty mesh is the sole player appearance.
    const modelLoader=new GLTFLoader();
    // Keep ImageBitmap disabled until asynchronous GLTF image dependencies finish.
    patchGLTFLoaderForAndroid10(modelLoader, THREE);
    // GLTFLoader can create MeshPhysicalMaterial from KHR_materials_* extensions.
    // Normalize imported GLB materials before they can enter the live render scene.
    const physicalFallbacks=new WeakMap();
    const normalizeImportedMaterials=root=>{
      root?.traverse?.(node=>{
        if(!node.isMesh||!node.material)return;
        const normalize=material=>{
          if(!material?.isMeshPhysicalMaterial)return material;
          if(physicalFallbacks.has(material))return physicalFallbacks.get(material);
          const safe=new THREE.MeshStandardMaterial().copy(material);
          safe.name=material.name||'Arty mobile-safe PBR';
          safe.userData={...(material.userData||{}),artyPhysicalFallback:true};
          safe.needsUpdate=true;
          physicalFallbacks.set(material,safe);
          return safe;
        };
        if(Array.isArray(node.material)){
          let changed=false;
          const next=node.material.map(material=>{const safe=normalize(material);if(safe!==material)changed=true;return safe;});
          if(changed)node.material=next;
        }else node.material=normalize(node.material);
      });
      return root;
    };
    const modelAsset=path=>`${import.meta.env.BASE_URL}${String(path).split('/').filter(Boolean).join('/')}`;
    const modelMixers=[];
    // Track every bundled GLB request so failures are visible in diagnostics.
    const assetLoadStats={requested:0,loaded:0,failed:0,active:0,errors:[]};
    const assetLoadLabel=path=>String(path).split('/').pop()||String(path);
    const loadTrackedModel=(path,onLoaded,onError)=>{
      assetLoadStats.requested++;assetLoadStats.active++;
      modelLoader.load(path,gltf=>{
        assetLoadStats.active=Math.max(0,assetLoadStats.active-1);
        if(!gltf?.scene){
          assetLoadStats.failed++;
          assetLoadStats.errors.push(assetLoadLabel(path)+': GLTFLoader returned no scene');
          onError?.(new Error('GLTFLoader returned no scene for '+assetLoadLabel(path)));
          return;
        }
        assetLoadStats.loaded++;
        try{
          normalizeImportedMaterials(gltf.scene);
          onLoaded(gltf);
        }catch(error){assetLoadStats.failed++;assetLoadStats.errors.push(assetLoadLabel(path)+': '+(error?.message||'setup failed'));console.error('GLB setup failed:',path,error);onError?.(error);}
      },event=>{
        if(event.lengthComputable)assetLoadStats.progress={file:assetLoadLabel(path),loaded:event.loaded,total:event.total};
      },error=>{
        assetLoadStats.active=Math.max(0,assetLoadStats.active-1);assetLoadStats.failed++;
        assetLoadStats.errors.push(assetLoadLabel(path)+': '+(error?.message||'load failed'));
        console.warn('GLB load failed:',path,error);onError?.(error);
      });
    };
    const playerAnimation={actions:{},active:null,returnAction:null,oneShot:false,mixer:null,clips:[]};
    const switchPlayerAnimation=(name,{once=false,force=false}={})=>{
      const requested=String(name||'idle');
      const requestedAvailable=!!playerAnimation.actions[requested];
      const resolved=requestedAvailable?requested:(requested==='idle'?null:(playerAnimation.actions.idle?'idle':null));
      const next=resolved?playerAnimation.actions[resolved]:null;
      if(next)next.timeScale=requested==='run'&&playerAnimation.actions.run===playerAnimation.actions.walk?1.38:1;
      const diagnostic={requested,actual:resolved||null,available:requestedAvailable,fallback:!!resolved&&resolved!==requested,blocked:!!(!force&&playerAnimation.oneShot),timestamp:performance.now()};
      const previous=window.__artyHeroLocomotionState;
      window.__artyHeroLocomotionState=diagnostic;
      if(!previous||previous.requested!==diagnostic.requested||previous.actual!==diagnostic.actual||previous.fallback!==diagnostic.fallback){
        window.dispatchEvent(new CustomEvent('game-hero-locomotion-state',{detail:diagnostic}));
      }
      if(!next||diagnostic.blocked||next===playerAnimation.active)return diagnostic;
      const previousAction=playerAnimation.active;
      if(once&&previousAction&&previousAction!==next&&!playerAnimation.oneShot)playerAnimation.returnAction=previousAction;
      else if(!once)playerAnimation.returnAction=null;
      next.reset();next.enabled=true;next.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);next.clampWhenFinished=!!once;
      next.fadeIn(.24).play();previousAction?.fadeOut(.24);playerAnimation.active=next;playerAnimation.oneShot=!!once;
      return diagnostic;
    };
    let heroActionRequestId=0;
    let heroPunchVariantIndex=0;
    const playHeroAction=(key,once=true)=>{
      const raw=String(key||'').toLowerCase().trim();
      if(!raw)return {ok:false,requested:key||'',reason:'empty-action'};
      const requestId=++heroActionRequestId;
      const aliases=[
        // Match specific transitions before broad idle/locomotion aliases.
        // Otherwise "stand_up" is swallowed by the generic "stand" idle rule.
        ['walkCrouched',/^walk.?crouch/],['standUp',/^stand.?up/],['sitDown',/^sit.?down/],
        ['idleRelaxed',/^idle[ _-]?relaxed/],['idleFolded',/(?:arms|arm)[ _-]?folded|folded[ _-]?arms/],
        ['walkFormal',/^walk[ _-]?formal/],['sprint',/^run[ _-]?sprint/],
        ['idle',/^(idle|stand|breath|relax)(?:$|[ _-])/],['walk',/walk|walking|locomotion/],['run',/run|running|sprint|jog/],['carry',/carry|carrying/],
        ['jump',/jump|leap|take.?off/],['land',/land|landing/],['ride',/ride|motorcycle|drive|riding/],['crouch',/crouch|squat|stealth/],
        ['dodge',/dodge|roll/],['getup',/get.?up|rise.?from.?ground/],
        ['pickup',/pick.?up|pickup/],['talk',/talk|speaking/],['dance',/dance|dancing/],['interact',/interact/],['block',/block|guard/],['swordAttack',/sword.?slash|sword.?attack/],['death',/death|die|dead/],
        // Weapon/combat aliases are deliberately explicit: generic "attack" or
        // "combat" clip names must not be mistaken for firearm actions.
        ['pistolIdle',/^(?:draw|weapon[ _-]?draw|unholster|equip|pistol[ _-]?idle|weapon[ _-]?(?:idle|ready|hold)|holding[ _-]?weapon)(?:$|[ _-])/],
        ['aim',/^(?:aim|aiming|target|weapon[ _-]?aim)(?:$|[ _-])/],
        ['fire',/^(?:fire|firing|shoot|shooting)(?:$|[ _-])/],
        ['reload',/^(?:reload|reloading|magazine[ _-]?reload)(?:$|[ _-])/],
        ['holster',/^(?:holster|weapon[ _-]?store|unequip)(?:$|[ _-])/],
        ['hitHead',/^(?:hit|hurt)[ _-]?(?:head|face)(?:$|[ _-])/],['hitChest',/^(?:hit|hurt)[ _-]?(?:chest|torso|body)(?:$|[ _-])/],
        ['hit',/^(?:hit|hurt|damage|flinch|stagger|react)(?:$|[ _-])/],
        ['punchLeft',/^(?:punch|jab|melee)[ _-]?(?:left|l)(?:$|[ _-])/],
        ['punchRight',/^(?:punch|jab|melee)[ _-]?(?:right|r)(?:$|[ _-])/],['punchHookRight',/^(?:punch|hook)[ _-]?(?:hook[ _-]?)?right(?:$|[ _-])/],
        ['kick',/^(?:kick|kicking|roundhouse|side[ _-]?kick|front[ _-]?kick)(?:$|[ _-])/],
        ['melee',/^(?:punch|melee|attack[ _-]?melee)(?:$|[ _-])/],
        ['zippo',/zippo|lighter|ignite/],['smoke',/smoke|cigarette/],['drink',/drink|drinking|sip/],['eat',/eat|eating|consume/],['sit',/sit|sitting/],['sleep',/sleep|sleeping|lie.?down/],['swim',/swim|swimming/],['climb',/climb|climbing/]
      ];
      const match=aliases.find(([,pattern])=>pattern.test(raw));
      let action=match?.[0]||raw;
      // Cycle generic punch input through distinct CC0 retargeted strikes rather
      // than replaying the same jab on every button press.
      if(action==='melee'&&/^(punch|melee|unarmed|attack melee)$/.test(raw.replace(/[ _-]+/g,' ').trim())){
        const variants=['punchLeft','punchRight','punchHookRight'];
        action=variants[heroPunchVariantIndex++%variants.length];
      }
      const looping=['idle','idleRelaxed','idleFolded','walk','walkFormal','run','sprint','ride','crouch','cover','sit','carry','walkCrouched','talk','dance','aim','drivebyAim','pistolIdle'];
      let result={ok:false,requested:raw,action,reason:'animation-not-found',available:Object.keys(playerAnimation.actions)};
      if(playerAnimation.actions[action]){
        switchPlayerAnimation(action,{once:once&&!looping.includes(action),force:true});
        result={ok:true,requested:raw,action,source:'mapped-action'};
      }else if(['kick','punchLeft','punchRight','punchHookRight'].includes(action)&&playerAnimation.actions.melee&&!heroRetargetClipNames[action]){
        switchPlayerAnimation('melee',{once:true,force:true});
        result={ok:true,requested:raw,action:'melee',source:action+'-melee-fallback'};
      }else if(playerAnimation.mixer&&playerAnimation.clips.length){
        const clip=playerAnimation.clips.find(c=>c.name.toLowerCase()===raw||c.name.toLowerCase().includes(raw));
        if(clip){
          const previousAction=playerAnimation.active;
          if(once&&previousAction&&!playerAnimation.oneShot)playerAnimation.returnAction=previousAction;
          else if(!once)playerAnimation.returnAction=null;
          const dynamic=playerAnimation.mixer.clipAction(clip);
          dynamic.reset();dynamic.enabled=true;
          dynamic.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);
          dynamic.clampWhenFinished=!!once;
          dynamic.fadeIn(.22).play();previousAction?.fadeOut(.22);
          playerAnimation.active=dynamic;playerAnimation.oneShot=!!once;
          result={ok:true,requested:raw,action:clip.name,source:'native-clip'};
        }
      }
      // UAL clips (pistol aim/fire/reload and vehicle driving) are loaded on demand
      // from their own CC0 GLB. Route both retarget libraries through the same
      // request path so these actions do not fall through as "animation-not-found".
      if(!result.ok&&(heroRetargetClipNames[action]||heroUalClipNames[action])){
        const actionSource=heroUalClipNames[action]?'quaternius-ual-cc0':'cc0-retarget-library';
        result={ok:false,requested:raw,action,pending:true,source:actionSource,reason:'retarget-loading'};
        ensureRetargetedHeroAction(action).then(ok=>{
          if(!ok||requestId!==heroActionRequestId)return;
          // Do not let a slow, on-demand retarget override a newer player input.
          switchPlayerAnimation(action,{once:once&&!looping.includes(action),force:true});
          window.__artyHeroLastActionResult={ok:true,requested:raw,action,source:heroUalClipNames[action]?'quaternius-ual-cc0-retargeted':'cc0-retargeted',requestId};
          window.dispatchEvent(new CustomEvent('game-hero-action-ready',{detail:window.__artyHeroLastActionResult}));
        }).catch(error=>{
          if(requestId!==heroActionRequestId)return;
          window.__artyHeroLastActionResult={ok:false,requested:raw,action,reason:'retarget-failed',message:String(error?.message||error),requestId};
          window.dispatchEvent(new CustomEvent('game-hero-action-unavailable',{detail:window.__artyHeroLastActionResult}));
        });
      }
      window.__artyHeroLastActionResult=result;
      if(!result.ok&&!result.pending)window.dispatchEvent(new CustomEvent('game-hero-action-unavailable',{detail:result}));
      return result;
    };
    const assetLodMeshes=[];
    const distanceLoadQueue=[];
    const builderModelTemplates=Object.create(null);
    const optimizedTextures=new WeakSet();
    const mobileTextureLimit=lowEndDevice?768:mobileQuality?1024:2048;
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
    const prepareModel=(source,{height=2.1,length=null,width=null}={})=>{
      const model=cloneSkinnedModel(source);
      model.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
      const horizontal=Math.max(size.x,size.z)||1;
      const factor=length?length/horizontal:height/(size.y||1);
      model.scale.multiplyScalar(factor);
      if(length&&width){
        const longAxis=size.x>=size.z?'x':'z',shortAxis=longAxis==='x'?'z':'x';
        const shortSize=size[shortAxis]*factor;
        if(shortSize>0.001)model.scale[shortAxis]*=width/shortSize;
      }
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
    // Skip HEAD preflight: some static hosts reject HEAD while serving GLB GETs.
    const loadOptionalModel=(path,onLoaded,onError)=>loadTrackedModel(path,onLoaded,onError);
    // Shared CC0 Spectral GT RS vehicle asset: detailed body, glass, wheels and full cockpit.
    // Source repository is pinned to a reviewed commit; its GLB includes door and steering clips.
    const spectralVehicleAsset=modelAsset('assets/models/spectral/spectral-gt-rs.glb');
    const attachSpectralVehicle=(car,sourceScene,clips)=>{
      if(!car||car.userData.spectralVehicleAttached)return;
      const imported=sourceScene.clone(true);
      imported.name='Spectral GT RS • CC0 imported vehicle';
      imported.rotation.y=-Math.PI/2; // source front is +X; game vehicle forward is +Z
      imported.updateMatrixWorld(true);
      let bounds=new THREE.Box3().setFromObject(imported);
      const size=bounds.getSize(new THREE.Vector3());
      const fitScale=4.5/Math.max(size.x,size.z,.001);
      imported.scale.setScalar(fitScale);
      imported.updateMatrixWorld(true);
      bounds=new THREE.Box3().setFromObject(imported);
      const center=bounds.getCenter(new THREE.Vector3());
      imported.position.set(-center.x,-bounds.min.y,-center.z);
      imported.traverse(node=>{
        if(node.isMesh){node.castShadow=!mobileQuality;node.receiveShadow=true;}
      });
      // Keep gameplay root, steering, traffic routing and hijack state; replace only its visual shell.
      car.children.forEach(child=>{child.visible=false;});
      car.add(imported);
      const mixer=new THREE.AnimationMixer(imported);
      const actions={};
      clips.forEach(clip=>{
        const action=mixer.clipAction(clip);
        actions[clip.name]=action;
      });
      // Bind the imported wheel nodes to the existing speed-based driving update.
      const spectralWheelNodes=[];
      imported.traverse(node=>{
        const name=String(node.name||'');
        if(/wheel/i.test(name)&&!/(steer|spare|display)/i.test(name)&&!spectralWheelNodes.includes(node))spectralWheelNodes.push(node);
      });
      if(spectralWheelNodes.length)car.userData.wheels=spectralWheelNodes;
      const doorClips=clips.filter(clip=>/^Doors_PingPong(?:\\.001)?$/i.test(clip.name));
      const doorActions=doorClips.map(clip=>mixer.clipAction(clip));
      if(doorActions.length){
        car.userData.importedDoorActions=doorActions;
        car.userData.importedDoorAction=doorActions[0];
      }
      car.userData.spectralVehicleRoot=imported;
      car.userData.spectralVehicleActions=actions;
      car.userData.spectralVehicleAttached=true;
      modelMixers.push(mixer);
      return imported;
    };
    loadOptionalModel(spectralVehicleAsset,gltf=>{
      const candidates=[driveCar,...traffic.filter(entry=>entry.kind==='sedan').map(entry=>entry.mesh)];
      candidates.forEach(car=>attachSpectralVehicle(car,gltf.scene,gltf.animations||[]));
      window.__artyVehicleAssetStatus={name:'Spectral GT RS',license:'CC0 1.0',source:'JaronKBragg7337/spectral-gt-rs',loaded:true,instances:candidates.length,clips:(gltf.animations||[]).map(clip=>clip.name)};
      console.info('[ArtyWorld] CC0 Spectral GT RS vehicle model attached',window.__artyVehicleAssetStatus);
    },error=>{
      window.__artyVehicleAssetStatus={name:'Spectral GT RS',loaded:false,error:String(error?.message||error)};
    });
    const attachStaticVehicleAsset=(car,sourceScene,name,targetLength=4.5)=>{
      if(!car||car.userData.staticVehicleAssetAttached)return;
      const imported=sourceScene.clone(true);
      imported.name=name+' • CC0 imported vehicle';
      imported.updateMatrixWorld(true);
      let bounds=new THREE.Box3().setFromObject(imported);
      const size=bounds.getSize(new THREE.Vector3());
      imported.scale.setScalar(targetLength/Math.max(size.x,size.z,.001));
      imported.updateMatrixWorld(true);
      bounds=new THREE.Box3().setFromObject(imported);
      const center=bounds.getCenter(new THREE.Vector3());
      imported.position.set(-center.x,-bounds.min.y,-center.z);
      imported.traverse(node=>{if(node.isMesh){node.castShadow=!mobileQuality;node.receiveShadow=true;}});
      car.children.forEach(child=>{child.visible=false;});
      car.add(imported);
      car.userData.staticVehicleAssetAttached=true;
      car.userData.importedVehicleRoot=imported;
    };
    loadOptionalModel(modelAsset('assets/models/mint/pickup.glb'),gltf=>{
      const entries=traffic.filter(entry=>entry.kind==='pickup');
      entries.forEach(entry=>attachStaticVehicleAsset(entry.mesh,gltf.scene,'Mint CC0 pickup'));
      window.__artyPickupAssetStatus={loaded:true,instances:entries.length,source:'Mint CC0'};
    });
    loadOptionalModel(modelAsset('assets/models/mint/police-car.glb'),gltf=>{
      const entries=traffic.filter(entry=>entry.kind==='police');
      entries.forEach(entry=>attachStaticVehicleAsset(entry.mesh,gltf.scene,'Mint CC0 police car'));
      window.__artyPoliceCarAssetStatus={loaded:true,instances:entries.length,source:'Mint CC0'};
    });
    // The uploaded Arty GLB is the only visible player body; no procedural substitute is shown.
    player.children.forEach(child=>{child.visible=false;});
    const heroGroundProbeBounds=new THREE.Box3();
    let heroModel=null,heroBaseRotation={x:0,z:0},heroLookGroup=null,heroLookAttached=[],heroLookOptions={hair:'mint-swept',beard:false,backpack:false,hat:false,jacket:'black',shirt:'white',pants:'olive',shoes:'white',watch:true,chain:true,ring:true,tattoo:true};
    const heroUalClipNames={aim:'Pistol_Aim_Neutral',fire:'Pistol_Shoot',reload:'Pistol_Reload',pistolIdle:'Pistol_Idle_Loop',ride:'Driving_Loop',drivebyAim:'Pistol_Aim_Neutral',drivebyFire:'Pistol_Shoot'};
    let heroHeldChairRequested=false,heroHeldChair=null,heroRightHandBone=null,heroThrowBones=null,heroThrowMotion={active:false,elapsed:0},heroJamMotion={active:false,elapsed:0},heroKickMotion={active:false,elapsed:0},heroPunchMotion={active:false,elapsed:0,side:'right',hook:false},heroFireMotion={active:false,elapsed:0,kind:'fire'},heroWeaponJammed=false,heroCovering=false,driveByPoseUntil=0,heroKickBones=null,heroAimBones=null,heroPunchBones=null,heroCoverBones=null;
     // Restore procedural additive bone layers before each mixer tick so combat poses never accumulate drift.
     const heroAdditiveBoneBase=new Map();
    const makeFoldingChair=()=>{
      const object=new THREE.Group(),metal=mat(0x68747a,.38,.62),seatMat=mat(0x343b42,.78);
      const seat=new THREE.Mesh(new THREE.BoxGeometry(.9,.09,.82),seatMat);seat.position.y=.65;object.add(seat);
      const back=new THREE.Mesh(new THREE.BoxGeometry(.9,.78,.08),seatMat);back.position.set(0,1.02,-.36);object.add(back);
      for(const x of [-.37,.37])for(const z of [-.3,.3]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.72,7),metal);leg.position.set(x,.35,z);object.add(leg);}
      object.traverse(node=>{if(node.isMesh){node.castShadow=!mobileQuality;node.receiveShadow=true;}});
      return object;
    };
    const syncHeroHeldChair=held=>{
      heroHeldChairRequested=!!held;
      if(!heroHeldChairRequested){if(heroHeldChair){heroHeldChair.parent?.remove(heroHeldChair);heroHeldChair=null;}return true;}
      if(!heroModel||!heroRightHandBone)return false;
      if(!heroHeldChair){heroHeldChair=makeFoldingChair();heroHeldChair.name='ArtyHeldFoldingChair';heroHeldChair.scale.setScalar(.48);}
      if(heroHeldChair.parent!==heroRightHandBone)heroRightHandBone.add(heroHeldChair);
      heroHeldChair.position.set(.035,-.30,.015);heroHeldChair.rotation.set(.12,0,-.18);
      return true;
    };
    window.__artySyncHeldChair=syncHeroHeldChair;
    const onHeroHoldChair=event=>syncHeroHeldChair(!!event.detail?.held);
    window.addEventListener('game-hero-hold-chair',onHeroHoldChair);
    const heroRetargetClipNames={
      jump:'Jump_in_the_air',land:'Jump_landing',hit:'Hit_knockback',hitChest:'Hit_to_the_chest',hitHead:'Hit_to_the_head',melee:'Punch_jab_left_2',punchLeft:'Punch_jab_left_2',punchRight:'Punch_cross_right_2',punchHookRight:'Punch_hook_right_2',
      crouch:'Idle_crouching',sit:'Idle_sitting',carry:'Walk_carrying',walkCrouched:'Walk_crouched_forwards',
      dodge:'Dodge_roll',getup:'Move_get_up_from_the_ground',climb:'Move_climb_up_1_m',
      pickup:'Action_pick_up_from_a_table',sitDown:'Action_sit_down',standUp:'Action_stand_up_from_sitting',
      talk:'Idle_talking',dance:'Action_dance',interact:'Action_interact',block:'Block_with_the_sword',
      swordAttack:'Sword_slash',death:'Death_fall_backwards',idleRelaxed:'Idle_relaxed',idleFolded:'Idle_arms_folded_waiting',
      walkFormal:'Walk_formal',sprint:'Run_sprint',jumpTakeoff:'Jump_take_off',cover:'Idle_crouching',clubSwing:'Sword_slash',knifeSlash:'Sword_slash',throw:'Action_interact',jamClear:'Action_interact'
    };
    let heroRetargetManifestPromise=null,heroRetargetSourcePromise=null,heroUalSourcePromise=null;
    const heroRetargetPromises=new Map();
    const loadHeroGltf=url=>new Promise((resolve,reject)=>modelLoader.load(url,resolve,undefined,reject));
    const ensureRetargetedHeroAction=action=>{
      if(playerAnimation.actions[action])return Promise.resolve(true);
      if(heroRetargetPromises.has(action))return heroRetargetPromises.get(action);
      const ualClipName=heroUalClipNames[action];
      const clipName=ualClipName||heroRetargetClipNames[action];
      if(!clipName||!heroModel||!playerAnimation.mixer)return Promise.resolve(false);
      const task=(async()=>{
        let sourceRig=null,sourceClip=null,clipGltf=null;
        if(ualClipName){
          if(!heroUalSourcePromise)heroUalSourcePromise=loadHeroGltf(modelAsset('assets/animations/ual/UAL1_Standard.glb')).catch(error=>{heroUalSourcePromise=null;throw error;});
          sourceRig=await heroUalSourcePromise;
          sourceClip=sourceRig.animations?.find(clip=>clip.name.toLowerCase()===ualClipName.toLowerCase());
          if(!sourceClip)throw new Error('Quaternius UAL1 clip missing: '+ualClipName);
        }else{
          if(!heroRetargetManifestPromise)heroRetargetManifestPromise=fetch(modelAsset('assets/animations/manifest.json')).then(response=>{if(!response.ok)throw new Error('CC0 animation manifest unavailable');return response.json();}).catch(error=>{heroRetargetManifestPromise=null;throw error;});
          const manifest=await heroRetargetManifestPromise;
          const entry=(manifest.files||[]).find(item=>item.name===clipName);
          if(!entry?.file)throw new Error('CC0 animation clip missing: '+clipName);
          if(!heroRetargetSourcePromise){
            const rigEntry=(manifest.files||[]).find(item=>item.name==='KinemIQ_Mannequin');
            if(!rigEntry?.file)throw new Error('KinemIQ source rig missing');
            heroRetargetSourcePromise=loadHeroGltf(modelAsset('assets/animations/cc0/'+rigEntry.file)).catch(error=>{heroRetargetSourcePromise=null;throw error;});
          }
          [sourceRig,clipGltf]=await Promise.all([heroRetargetSourcePromise,loadHeroGltf(modelAsset('assets/animations/cc0/'+entry.file))]);
          sourceClip=clipGltf.animations?.[0];
          if(!sourceClip)throw new Error('Animation has no native clip: '+clipName);
        }
        const retargeted=retargetClip(heroModel,sourceRig.scene,sourceClip,{hip:'pelvis',useFirstFramePosition:true,scale:1});
        if(!retargeted?.tracks?.length)throw new Error('Retarget produced no tracks: '+clipName);
        // Validate every animation binding against the active hero rig before
        // creating an action. Drop only unresolved tracks to prevent broken
        // bindings from producing console errors or partial pose corruption.
        const resolvedTracks=[],unresolvedTracks=[];
        retargeted.tracks.forEach(track=>{
          let resolved=false,nodeName=null;
          try{
            const parsed=THREE.PropertyBinding.parseTrackName(track.name);
            nodeName=parsed.nodeName;
            resolved=!!THREE.PropertyBinding.findNode(heroModel,nodeName);
          }catch{}
          if(resolved)resolvedTracks.push(track);
          else unresolvedTracks.push({track:track.name,node:nodeName});
        });
        if(!resolvedTracks.length)throw new Error('Retarget has no tracks compatible with the active hero rig: '+clipName);
        // Structural compatibility alone can accept a clip whose tracks contain
        // invalid numbers or no actual motion. Validate keyframes before making
        // the action available to gameplay.
        const animatedNodes=new Set(),invalidTracks=[];
        let keyframeCount=0,animatedTrackCount=0;
        resolvedTracks.forEach(track=>{
          const times=track.times||[],values=track.values||[];
          const itemSize=track.getValueSize?.()||0;
          const finite=times.length>=2&&values.length>=itemSize*2&&
            Array.from(times).every(Number.isFinite)&&Array.from(values).every(Number.isFinite);
          if(!finite){invalidTracks.push({track:track.name,reason:'invalid-or-empty-keyframes'});return;}
          keyframeCount+=times.length;
          let moving=false;
          for(let component=0;component<itemSize&&!moving;component++){
            const first=values[component],last=values[values.length-itemSize+component];
            if(Math.abs(last-first)>1e-5)moving=true;
          }
          if(moving){animatedTrackCount++;const parsed=THREE.PropertyBinding.parseTrackName(track.name);animatedNodes.add(parsed.nodeName||track.name);}
        });
        if(invalidTracks.length)throw new Error('Retarget contains invalid keyframes: '+invalidTracks.slice(0,3).map(item=>item.track).join(', '));
        if(animatedTrackCount<3||keyframeCount<6)throw new Error('Retarget clip has insufficient motion data: '+clipName);
        // Imported retarget clips must never scale individual bones: non-uniform
        // scale tracks are a common source of twisted limbs and collapsing joints.
        // Quaternion tracks are normalized key-by-key before they reach the live rig.
        const poseTracks=[];let removedScaleTracks=0,normalizedQuaternionKeys=0;
        resolvedTracks.forEach(track=>{
          const parsed=THREE.PropertyBinding.parseTrackName(track.name);
          if(parsed.propertyName==='scale'){removedScaleTracks++;return;}
          if(track.ValueTypeName==='quaternion'||track.getValueSize?.()===4&&/quaternion/i.test(track.name)){
            const values=track.values;
            for(let i=0;i+3<values.length;i+=4){
              const length=Math.hypot(values[i],values[i+1],values[i+2],values[i+3]);
              if(length>1e-8){values[i]/=length;values[i+1]/=length;values[i+2]/=length;values[i+3]/=length;normalizedQuaternionKeys++;}
            }
          }
          poseTracks.push(track);
        });
        if(poseTracks.length<3)throw new Error('Retarget clip has too few safe pose tracks: '+clipName);
        retargeted.tracks=poseTracks;
        const actionObject=playerAnimation.mixer.clipAction(retargeted);
        playerAnimation.actions[action]=actionObject;
        // Reuse verified CC0 locomotion clips when the uploaded Arty GLB has
        // no native walk/run/idle clips. Replace only the old walk-as-run fallback.
        if(action==='walkFormal'&&!playerAnimation.actions.walk)playerAnimation.actions.walk=actionObject;
        if(action==='sprint'&&(!playerAnimation.actions.run||playerAnimation.actions.run===playerAnimation.actions.walk))playerAnimation.actions.run=actionObject;
        if(action==='idleRelaxed'&&!playerAnimation.actions.idle)playerAnimation.actions.idle=actionObject;
        if(clipGltf)clipGltf.scene?.traverse(node=>{node.geometry?.dispose?.();if(node.material){(Array.isArray(node.material)?node.material:[node.material]).forEach(material=>material?.dispose?.());}});
        window.__artyHeroRetargetReport??={};
        window.__artyHeroRetargetReport[action]={clip:clipName,tracks:retargeted.tracks.length,resolvedTracks:resolvedTracks.length,unresolvedTracks,removedScaleTracks,normalizedQuaternionKeys,duration:+retargeted.duration.toFixed(3),keyframeCount,animatedTrackCount,animatedNodeCount:animatedNodes.size,invalidTrackCount:invalidTracks.length,validation:'finite-keyframes-motion-verified-scale-tracks-removed-quaternions-normalized',source:ualClipName?'Quaternius_UAL1_Standard':'KinemIQ_Mannequin'};
        window.dispatchEvent(new CustomEvent('game-hero-retarget-ready',{detail:{action,clip:clipName,tracks:retargeted.tracks.length}}));
        return true;
      })().finally(()=>heroRetargetPromises.delete(action));
      heroRetargetPromises.set(action,task);
      return task;
    };
    const heroMaterialColor=(material,color)=>{if(material?.color)material.color.setHex(color);};
    const applyHeroLook=(options={})=>{
      heroLookOptions={...heroLookOptions,...options,backpack:false};
      if(!heroModel)return;
      const palette={jacket:heroLookOptions.jacket==='navy'?0x26394b:0x171b20,shirt:heroLookOptions.shirt==='black'?0x22252a:0xf3f2ed,pants:heroLookOptions.pants==='denim'?0x263d58:heroLookOptions.pants==='black'?0x24272a:0x686448,shoes:heroLookOptions.shoes==='black'?0x24272a:0xf5f5f1,hair:heroLookOptions.hair==='black'?0x20242a:0x73e4d0,skin:0xffc6a7};
      heroModel.traverse(node=>{
        if(!node.isMesh||!node.material)return;
        const box=new THREE.Box3().setFromObject(node),center=box.getCenter(new THREE.Vector3()),height=box.max.y-box.min.y;
        const key=(node.name+' '+(Array.isArray(node.material)?node.material.map(m=>m.name).join(' '):node.material.name||'')).toLowerCase();
        const mats=Array.isArray(node.material)?node.material:[node.material];
        mats.forEach(material=>{
          if(/skin|face|body|head|hand|eye|mouth/.test(key)){if(/skin|face|body|head|hand/.test(key)&&material?.color){const col=material.color;if(col.g>col.r*1.18&&col.g>col.b*1.12)col.setHex(palette.skin);}return;}
          if(/hair/.test(key)){heroMaterialColor(material,palette.hair,0,.55,'hair');return;}
          if(/shoe|boot|footwear/.test(key)){heroMaterialColor(material,palette.shoes);return;}
          if(/pant|trouser|jean/.test(key)){heroMaterialColor(material,palette.pants);return;}
          if(/shirt|tee/.test(key)){heroMaterialColor(material,palette.shirt);return;}
          if(/jacket|coat|top|hoodie/.test(key)){heroMaterialColor(material,palette.jacket);return;}
          // Tevy outfit meshes are separated by material/mesh; use their fitted
          // vertical region only as a safe fallback when names are generic.
          if(center.y<.12&&height<.22)heroMaterialColor(material,palette.shoes);
          else if(center.y<.78&&center.y>.25)heroMaterialColor(material,center.y<.48?palette.pants:palette.jacket);
        });
      });
      heroLookAttached.forEach(o=>{o.parent?.remove(o);o.geometry?.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m?.dispose?.());});heroLookAttached=[];
      if(heroLookGroup){heroModel.remove(heroLookGroup);heroLookGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});}
      heroLookGroup=new THREE.Group();heroLookGroup.name='ArtyHeroModularAccessories';heroModel.add(heroLookGroup);
      const accessory=(geometry,color,metalness=0,roughness=.55,slot='root')=>{const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,metalness,roughness,clearcoat:metalness>.55?.68:.12,clearcoatRoughness:.22}));mesh.name='ArtyAccessory_'+slot;mesh.userData.heroBoneSlot=slot;mesh.castShadow=!mobileQuality;mesh.receiveShadow=true;heroLookGroup.add(mesh);return mesh;};
      // Coordinates are fitted to the 1.84 m hero rig; all pieces follow the
      // animated character root and can be toggled independently in wardrobe.
      if(heroLookOptions.hair!=='none'){
        const hair=accessory(new THREE.SphereGeometry(.145,24,16,0,Math.PI*2,0,Math.PI*.62),palette.hair,0,.55,'hair');
        hair.scale.set(1.12,.82,1.08);hair.position.set(0,1.72,-.005);
        const fringe=accessory(new RoundedBoxGeometry(.19,.075,.13,5,.035),palette.hair,0,.55,'hair');
        fringe.position.set(-.075,1.69,.105);fringe.rotation.z=-.28;fringe.rotation.x=-.12;
        // Signature swept-back mint hairstyle: layered locks add a readable
        // silhouette while remaining attached to the head bone with the cap.
        const crownSweep=accessory(new THREE.SphereGeometry(.105,20,14),0x82eadb,0,.48,'hair');
        crownSweep.scale.set(1.18,.42,.78);crownSweep.position.set(.075,1.805,-.035);crownSweep.rotation.z=-.18;
        const sideSweep=accessory(new THREE.SphereGeometry(.073,18,12),palette.hair,0,.52,'hair');
        sideSweep.scale.set(.72,1.18,.68);sideSweep.position.set(.118,1.735,-.075);sideSweep.rotation.z=-.24;
        const templeLock=accessory(new THREE.SphereGeometry(.052,16,12),palette.hair,0,.54,'hair');
        templeLock.scale.set(.62,1.28,.62);templeLock.position.set(-.112,1.69,.018);templeLock.rotation.z=.18;
      }
      // Lightweight facial detail layer: attach eyes, brows, nose and mouth to
      // the actual head bone so they follow head turns without floating in world space.
      // These are runtime details, not a substitute for a bespoke sculpted face GLB.
      const faceParts={};
      const eyeWhiteMat=0xf1e8dc, irisMat=0x493126, pupilMat=0x171311, browMat=0x38271f, mouthMat=0x59332e;
      for(const side of [-1,1]){
        const eye=accessory(new THREE.SphereGeometry(.024,18,12),eyeWhiteMat,0,.32,'head');
        eye.scale.set(1.18,.72,.55);eye.position.set(side*.052,1.716,.125);
        const iris=accessory(new THREE.SphereGeometry(.0105,14,10),irisMat,0,.28,'head');
        iris.scale.set(1,.92,.55);iris.position.set(side*.052,1.715,.139);
        const pupil=accessory(new THREE.SphereGeometry(.0055,12,8),pupilMat,0,.2,'head');
        pupil.scale.set(1,.95,.45);pupil.position.set(side*.052,1.715,.145);
        const brow=accessory(new RoundedBoxGeometry(.052,.012,.012,4,.005),browMat,0,.72,'head');
        brow.position.set(side*.052,1.751,.119);brow.rotation.z=side*.08;
        faceParts[side<0?'leftEye':'rightEye']=eye;
        faceParts[side<0?'leftBrow':'rightBrow']=brow;
      }
      const nose=accessory(new THREE.SphereGeometry(.018,16,12),0xb77f68,0,.58,'head');
      nose.scale.set(.72,1.18,.8);nose.position.set(0,1.681,.139);
      const mouth=accessory(new RoundedBoxGeometry(.052,.009,.009,5,.004),mouthMat,0,.62,'head');
      mouth.position.set(0,1.645,.126);
      faceParts.mouth=mouth;
      window.__artyHeroFace={
        setExpression:(name='neutral',weight=0)=>{
          const expression=String(name||'neutral').toLowerCase();
          const amount=THREE.MathUtils.clamp(Number(weight)||0,0,1);
          const blink=expression==='blink';
          const wink=expression==='wink';
          for(const key of ['leftEye','rightEye']){
            const eye=faceParts[key];if(!eye)continue;
            const isWink=wink&&key==='rightEye';
            eye.scale.y=(blink||isWink)?Math.max(.035,.72*(1-amount*.96)):.72;
          }
          for(const key of ['leftBrow','rightBrow']){
            const brow=faceParts[key];if(!brow)continue;
            const side=key==='leftBrow'?-1:1;
            const angry=expression==='angry'?amount*.34:0;
            const surprised=expression==='surprised'?-amount*.22:0;
            const sad=expression==='sad'?side*amount*.13:0;
            brow.rotation.z=side*(.08+angry+surprised)+sad;
            brow.position.y=1.751+(expression==='surprised'?amount*.012:expression==='sad'?-amount*.008:0);
          }
          if(faceParts.mouth){
            const smiling=expression==='smile'||expression==='happy';
            const talking=expression==='talk'||expression==='talking';
            faceParts.mouth.scale.x=.052*(smiling?1+amount*.35:1);
            faceParts.mouth.scale.y=.009*(smiling?1+amount*1.5:expression==='surprised'||talking?1+amount*(talking?5:3):1);
            faceParts.mouth.rotation.z=smiling?-.025*amount:expression==='sad'?.018*amount:0;
          }
          return {ok:true,expression,weight:amount,procedural:true,meshBased:false};
        }
      };
      // Beard proxy removed: facial hair must be part of the authored head texture/mesh, not a floating sphere.
      // Backpack intentionally removed from the default hero silhouette; no bag or shoulder straps are generated.
      if(heroLookOptions.hat){
        const cap=accessory(new THREE.SphereGeometry(.16,20,12,0,Math.PI*2,0,Math.PI*.5),0x202832,0,.6,'hat');
        cap.scale.set(1.1,.62,1.06);cap.position.set(0,1.79,0);
        const brim=accessory(new THREE.CylinderGeometry(.15,.15,.025,24),0x151b22,0,.65,'hat');brim.scale.set(1,.35,.8);brim.position.set(0,1.76,.035);
      }
      if(heroLookOptions.chain){
        const chain=accessory(new THREE.TorusGeometry(.105,.009,8,32),0xd8b55b,.86,.25,'chain');
        chain.rotation.x=Math.PI/2;chain.position.set(0,1.385,.105);
      }
      if(heroLookOptions.watch){
        const watch=accessory(new THREE.TorusGeometry(.047,.012,8,20),0xd7ad45,.9,.2,'watch');
        watch.rotation.y=Math.PI/2;watch.position.set(-.36,.91,.015);
        const face=accessory(new THREE.CylinderGeometry(.035,.035,.018,20),0xe5c36a,.85,.22,'watch');
        face.rotation.z=Math.PI/2;face.position.set(-.36,.91,.015);
      }
      if(heroLookOptions.ring){
        const ring=accessory(new THREE.TorusGeometry(.018,.006,7,16),0xd6d7da,.82,.2,'ring');
        ring.position.set(.39,.9,.055);ring.rotation.x=Math.PI/2;
      }
      // Tattoo ring meshes were intersecting the forearm/neck and reading as blue fragments.
      // Keep the wardrobe flag for compatibility; do not generate those intersecting proxy meshes.
      if(heroLookOptions.tattoo){ /* replaced by future UV/decal tattoos on the actual skin mesh */ }
      // Avoid root-space seam/zipper proxy geometry: it can intersect the jacket during animation.
      // Keep modular accessories attached to the matching rig bones so they
      // follow the animated head, spine and arms instead of floating at the root.
      const bonePatterns={
        hair:/head/i,head:/head/i,hat:/head/i,neck:/neck/i,
        chain:/spine|chest/i,
        // Side-specific patterns only: never fall back to an arbitrary hand/wrist,
        // which could attach an accessory to the opposite arm on rigs with reordered bones.
        watch:[/left.*(?:wrist|hand)/i,/(?:wrist|hand)[._ -]?l(?:eft)?$/i,/^l[._ -]?(?:wrist|hand)/i],
        ring:[/right.*(?:hand|finger)/i,/(?:hand|finger)[._ -]?r(?:ight)?$/i,/^r[._ -]?(?:hand|finger)/i]
      };
      const bones=[];heroModel.traverse(o=>{if(o.isBone)bones.push(o);});
      heroModel.updateMatrixWorld(true);
      const meshes=[];heroLookGroup.traverse(o=>{if(o.isMesh)meshes.push(o);});
      meshes.forEach(mesh=>{
        const pattern=bonePatterns[mesh.userData.heroBoneSlot||'root'];
        const bone=Array.isArray(pattern)
          ?bones.find(b=>pattern.some(candidate=>candidate.test(b.name)))
          :pattern?bones.find(b=>pattern.test(b.name)):null;
        if(bone){bone.attach(mesh);heroLookAttached.push(mesh);}
      });
      // Publish face-rig attachment diagnostics so facial detail alignment can
      // be checked against the imported head bone without guessing new offsets.
      const headBone=bones.find(b=>/head/i.test(b.name))||null;
      const faceAccessoryReport={headBone:headBone?.name||null,parts:{},attachedCount:0,unattached:[]};
      Object.entries(faceParts).forEach(([part,mesh])=>{
        mesh.updateMatrixWorld(true);
        const worldPosition=mesh.getWorldPosition(new THREE.Vector3());
        const localToHead=headBone?headBone.worldToLocal(worldPosition.clone()):null;
        const round=v=>({x:+v.x.toFixed(4),y:+v.y.toFixed(4),z:+v.z.toFixed(4)});
        const attachedToHead=!!headBone&&mesh.parent===headBone;
        faceAccessoryReport.parts[part]={attachedToHead,parentBone:mesh.parent?.name||null,
          worldPosition:round(worldPosition),headLocalPosition:localToHead?round(localToHead):null};
        if(attachedToHead)faceAccessoryReport.attachedCount++;
        else faceAccessoryReport.unattached.push(part);
      });
      faceAccessoryReport.ready=!!headBone&&faceAccessoryReport.attachedCount===Object.keys(faceParts).length;
      window.__artyHeroFaceRigReport=faceAccessoryReport;
    };
    const onAvatarCustomize=e=>applyHeroLook(e.detail||{});window.addEventListener('game-avatar-customize',onAvatarCustomize);
    const onHeroAction=e=>{const d=e.detail||{};const key=String(d.key||d.action||d.name||'').toLowerCase();if(key==='reload'||key==='fire')heroFireMotion={active:true,elapsed:0,kind:key};playHeroAction(key,d.once!==false);};
    let punchComboIndex=0;
    const onHeroGameplayAction=e=>{
      const d=e.detail||{};const action=String(d.action||'').toLowerCase();
      if(d.down===false){if(action==='aim'||action==='drivebyaim')window.__artyHeroAiming=false;return;}
      if(action==='aim'||action==='drivebyaim')window.__artyHeroAiming=true;if(action==='fire'||action==='reload')heroFireMotion={active:true,elapsed:0,kind:action};if(action==='kick')heroKickMotion={active:true,elapsed:0,side:d.side==='left'?'left':'right'};if(['punch','melee','punchleft','punchright','punchhookright','club','bat','knife'].includes(action))heroPunchMotion={active:true,elapsed:0,side:action==='punchleft'?'left':'right',hook:action==='punchhookright'||action==='club'||action==='bat'||action==='knife'};if(action==='cover')heroCovering=true;if(action==='uncover')heroCovering=false;if(action==='clearjam'){heroWeaponJammed=false;heroJamMotion={active:true,elapsed:0};}
      const punchCombo=['punchLeft','punchRight','punchHookRight'];
      const punchAction=action==='punch'?punchCombo[punchComboIndex%punchCombo.length]:action==='punchleft'?'punchLeft':action==='punchright'?'punchRight':action==='punchhookright'?'punchHookRight':null;
      if(action==='punch')punchComboIndex=(punchComboIndex+1)%punchCombo.length;
      const routed=getHeroActionForInput(action,window.__artyHeroWeaponState?.weapon||'unarmed',drivingRef.current);const map={fire:routed==='fire'?'fire':routed,reload:'reload',crouch:'crouch',cover:'crouch',uncover:'idleRelaxed',clearjam:'jamClear',throw:'throw',melee:routed,jump:'jump',kick:'kick',aim:routed==='aim'?'aim':routed,usezippo:'zippo',smoke:'smoke',hit:'hit',hitchest:'hitChest',hithead:'hitHead',drink:'drink',eat:'eat',sit:'sit',sleep:'sleep',swim:'swim',climb:'climb',dodge:'dodge',getup:'getup',walkcrouched:'walkCrouched',carry:'carry',pickup:'pickup',sitdown:'sitDown',standup:'standUp',talk:'talk',dance:'dance',wave:'interact',idle:'idleRelaxed',idlerelaxed:'idleRelaxed',idlefolded:'idleFolded',walkformal:'walkFormal',sprint:'sprint',bat:'clubSwing',knife:'knifeSlash',club:'clubSwing',drivebyfire:'drivebyFire',drivebyaim:'drivebyAim'};
      const heldWeapon=String(window.__artyHeroWeaponState?.weapon||'unarmed');const heldMeleeAction=getHeroActionForInput('melee',heldWeapon,false);const requested=action==='punch'&&['bat','plank','folding_chair','knife','katana'].includes(heldWeapon)?heldMeleeAction:(punchAction||map[action]);
      if(requested)playHeroAction(requested,!['crouch','aim'].includes(requested));
      if(['punch','punchleft','punchright','punchhookright','kick'].includes(action))window.dispatchEvent(new CustomEvent('game-combat-progress',{detail:{kind:action==='kick'?'kick':'melee',amount:1}}));
    };
    const heroFirearmIds=new Set(['colt','glock17','eagle','revolver38','uzi','mp5','mini_uzi','ak47','m4a1','m16','shotgun','combat_shotgun','sniper','rpg','minigun']);
    const onHeroWeaponChange=e=>{
      const weapon=String(e.detail?.weapon||'unarmed');
      if(heroFirearmIds.has(weapon))ensureRetargetedHeroAction('pistolIdle').catch(error=>console.warn('[ArtyWorld] pistol idle retarget unavailable',error));
      const previous=String(window.__artyHeroWeaponState?.weapon||'unarmed');
      window.__artyHeroAiming=false;
      // Play a holster request when leaving an equipped item; idle is not
      // reported as a successful holster transition.
      const action=weapon==='folding_chair'?'carry':weapon==='unarmed'?'idle':'pistolIdle';
      // Use Arty's native, weighted Arty_Aim pose as the weapon-ready stance.
      const result=playHeroAction(action,false);
      window.dispatchEvent(new CustomEvent('game-hero-hold-chair',{detail:{held:weapon==='folding_chair'}}));
      window.__artyHeroWeaponState={weapon,previous,transition:action,animation:result,updatedAt:performance.now()};
      window.dispatchEvent(new CustomEvent('game-hero-weapon-state',{detail:window.__artyHeroWeaponState}));
      window.__artyHeroInspectWeapon?.(weapon);
    };
    const onHeroFire=e=>{
      const weapon=String(e.detail?.weapon||window.__artyHeroWeaponState?.weapon||'');
      if(!heroFirearmIds.has(weapon)||heroWeaponJammed)return;
      if(drivingRef.current&&activeVehicle==='car')driveByPoseUntil=performance.now()+1250;playHeroAction(drivingRef.current?'drivebyFire':'fire',true);
    };
    const onHeroWeaponJammed=()=>{heroWeaponJammed=true;heroJamMotion={active:true,elapsed:0};playHeroAction('jamClear',true);window.__artyHeroWeaponState={...(window.__artyHeroWeaponState||{}),jammed:true,jammedAt:performance.now()};window.dispatchEvent(new CustomEvent('game-hero-weapon-state',{detail:window.__artyHeroWeaponState}));};
    const onHeroReloadNeeded=e=>{
      const weapon=String(e.detail?.weapon||window.__artyHeroWeaponState?.weapon||'');
      if(!heroFirearmIds.has(weapon))return;
      const result=playHeroAction('reload',true);
      window.__artyHeroWeaponState={...(window.__artyHeroWeaponState||{}),weapon,reloadAnimation:result,reloadRequestedAt:performance.now()};
      window.dispatchEvent(new CustomEvent('game-hero-weapon-state',{detail:window.__artyHeroWeaponState}));
    };
    window.addEventListener('game-character-action',onHeroAction);
    window.addEventListener('game-play-animation',onHeroAction);
    window.addEventListener('game-fresh-action',onHeroGameplayAction);
    window.addEventListener('game-weapon-change',onHeroWeaponChange);
    window.addEventListener('game-weapon-shot',onHeroFire);
    window.addEventListener('game-weapon-reload-needed',onHeroReloadNeeded);window.addEventListener('game-weapon-jammed',onHeroWeaponJammed);
    loadOptionalModel(modelAsset('assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb'),gltf=>{
      const hasSkinnedMesh=(()=>{let found=false;gltf.scene.traverse(node=>{if(node.isSkinnedMesh&&node.skeleton?.bones?.length)found=true;});return found;})();
      if(!hasSkinnedMesh){assetLoadStats.failed++;assetLoadStats.errors.push('ArtyBentley_Hero_Complete_Animations.glb: missing SkinnedMesh/skeleton; no substitute character will be shown');console.error('[ArtyWorld] Required uploaded Arty hero GLB is not rigged; no substitute character will be shown.');return;}
      // Strip non-rendering authoring helpers and placeholder meshes from the shipped hero asset.
      // Never remove skinned body meshes or alter the skeleton hierarchy.
      const removedHeroHelpers=[];
      gltf.scene.traverse(node=>{
        if(node===gltf.scene||node.isBone||node.isSkinnedMesh)return;
        const label=String(node.name||'').toLowerCase();
        if(node.isMesh&&/(^|[_ .-])(helper|collision|collider|proxy|placeholder|debug|temp|template|rig.?guide|control.?shape)([_ .-]|$)/i.test(label)){
          node.visible=false;removedHeroHelpers.push(node.name||'unnamed-helper');
        }
      });
      const model=prepareModel(gltf.scene,{height:1.78});
      // Normalize Arty Bentley to a realistic 1.75 m human game-world height.
      // prepareModel applies one uniform root scale, preserving the complete
      // SkinnedMesh, skeleton hierarchy, proportions and native animation clips.
      model.updateMatrixWorld(true);
      const heroPbrReport=upgradeHeroPbrMaterials(model,{mobile:mobileQuality,maxAnisotropy:16});
      heroPbrReport.removedAuthoringHelpers=removedHeroHelpers;
      heroPbrReport.opaqueMeshCount=0;
      model.traverse(node=>{
        if(!node.isMesh)return;
        const mats=Array.isArray(node.material)?node.material:[node.material];
        mats.forEach(material=>{
          if(!material)return;
          // Prevent unfinished alpha-blended body/clothing surfaces from exposing inner geometry.
          if(material.transparent&&material.opacity>=0.98&&!material.alphaMap){material.transparent=false;material.opacity=1;material.depthWrite=true;material.needsUpdate=true;}else if(material.alphaTest>0){material.transparent=false;material.depthWrite=true;material.needsUpdate=true;}
          heroPbrReport.opaqueMeshCount++;
        });
      });
      const morphEntries=[];
      model.traverse(node=>{
        if(!node.isMesh||!node.morphTargetDictionary||!node.morphTargetInfluences)return;
        Object.entries(node.morphTargetDictionary).forEach(([name,index])=>morphEntries.push({mesh:node.name||'unnamed',name,index,weights:node.morphTargetInfluences}));
      });
      const expressionPatterns={
        smile:/smile|mouth.?smile|happy/i,
        blink:/blink|eye.?close|close.?eye/i,
        wink:/wink|one.?eye.?close/i,
        angry:/angry|brow.?down|frown/i,
        sad:/sad|unhappy|mouth.?frown/i,
        surprised:/surpris|mouth.?open|jaw.?open/i,
        talk:/talk|phoneme|viseme|mouth.?open/i,
        neutral:/(?:^$)/
      };
      const facialMorphPattern=/smile|mouth|happy|blink|eye.?close|wink|angry|brow|frown|sad|surpris|jaw|talk|phoneme|viseme/i;
      const setHeroExpression=(expression,intensity=1)=>{
        const key=String(expression||'').toLowerCase();
        const pattern=expressionPatterns[key];
        if(!pattern)return {ok:false,reason:'unknown-expression',available:Object.keys(expressionPatterns)};
        let applied=0;
        const amount=THREE.MathUtils.clamp(Number(intensity)||0,0,1);
        // Clear only facial-expression morphs so expressions do not stack or leave stale mouth/eye poses.
        morphEntries.forEach(entry=>{
          if(facialMorphPattern.test(entry.name))entry.weights[entry.index]=0;
          if(pattern.test(entry.name)){
            entry.weights[entry.index]=amount;
            applied++;
          }
        });
        const procedural=window.__artyHeroFace?.setExpression?.(key,amount)||null;
        return {ok:applied>0||!!procedural?.ok,expression:key,intensity:amount,applied,procedural,availableMorphs:morphEntries.map(entry=>entry.name)};
      };
      const resetHeroExpression=()=>{
        morphEntries.forEach(entry=>{entry.weights[entry.index]=0;});
        return {reset:true,count:morphEntries.length};
      };
      const setHeroMorph=(targetName,weight=0)=>{
        let applied=0;
        morphEntries.forEach(entry=>{
          if(entry.name.toLowerCase()===String(targetName||'').toLowerCase()){
            entry.weights[entry.index]=THREE.MathUtils.clamp(Number(weight)||0,0,1);
            applied++;
          }
        });
        return {ok:applied>0,targetName,weight:THREE.MathUtils.clamp(Number(weight)||0,0,1),applied};
      };
      window.__artySetHeroMorph=setHeroMorph;
      window.__artySetHeroExpression=setHeroExpression;
      window.__artyResetHeroExpression=resetHeroExpression;
      const heroMeshCatalog=[],heroBoneCatalog=[];
      const meshGeometryAudit=[];
      model.updateMatrixWorld(true);
      const heroWorldBounds=new THREE.Box3().setFromObject(model);
      const heroWorldSize=heroWorldBounds.getSize(new THREE.Vector3());
      model.traverse(node=>{
        if(!node.isMesh)return;
        if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
        const local=node.geometry.boundingBox;
        const worldBox=local.clone().applyMatrix4(node.matrixWorld);
        const dims=worldBox.getSize(new THREE.Vector3());
        const center=worldBox.getCenter(new THREE.Vector3());
        const position=node.geometry.attributes.position;
        const skinWeight=node.geometry.attributes.skinWeight;
        const skinIndex=node.geometry.attributes.skinIndex;
        const positionCount=position?.count||0;
        const hasSkin=node.isSkinnedMesh&&!!node.skeleton?.bones?.length;
        const hasWeights=!!skinWeight&&!!skinIndex;
        let nonFinitePositions=0,invalidSkinWeights=0,zeroWeightVertices=0,invalidJointIndices=0;
        if(position){
          for(let vertex=0;vertex<position.count;vertex++){
            if(!Number.isFinite(position.getX(vertex))||!Number.isFinite(position.getY(vertex))||!Number.isFinite(position.getZ(vertex)))nonFinitePositions++;
            if(hasWeights){
              const weights=[skinWeight.getX(vertex),skinWeight.getY(vertex),skinWeight.getZ(vertex),skinWeight.getW(vertex)];
              const joints=[skinIndex.getX(vertex),skinIndex.getY(vertex),skinIndex.getZ(vertex),skinIndex.getW(vertex)];
              const sum=weights.reduce((total,value)=>total+value,0);
              if(weights.some(value=>!Number.isFinite(value)||value<-.0001))invalidSkinWeights++;
              if(sum<.0001)zeroWeightVertices++;
              if(joints.some(value=>!Number.isInteger(value)||value<0||value>=(node.skeleton?.bones?.length||0)))invalidJointIndices++;
            }
          }
        }
        const maxDimension=Math.max(dims.x,dims.y,dims.z);
        const outlier=maxDimension>Math.max(heroWorldSize.x,heroWorldSize.y,heroWorldSize.z)*.78
          ||Math.abs(center.x)>heroWorldSize.x*.72||Math.abs(center.z)>heroWorldSize.z*.72
          ||center.y<heroWorldBounds.min.y-.08||center.y>heroWorldBounds.max.y+.08;
        const meshName=String(node.name||'unnamed');
        const materialNames=(Array.isArray(node.material)?node.material:[node.material]).map(mat=>String(mat?.name||'')).join(' ');
        const semanticLabel=(meshName+' '+materialNames).toLowerCase();
        const helperCandidate=/(^|[_ .-])(helper|collision|collider|proxy|placeholder|debug|temp|template|rig.?guide|control.?shape)([_ .-]|$)/i.test(semanticLabel);
        const bodyPartCandidate=/head|face|hair|eye|brow|teeth|tongue|neck|torso|chest|body|spine|arm|hand|finger|leg|foot|shoe|boot|jacket|coat|shirt|sleeve|pant|trouser|belt|watch|chain|ring|accessory/i.test(semanticLabel);
        const artifactCandidate=helperCandidate||positionCount<3||nonFinitePositions>0||invalidSkinWeights>0||invalidJointIndices>0||(outlier&&!bodyPartCandidate);
        meshGeometryAudit.push({name:meshName,materials:materialNames,skinned:hasSkin,skinAttributes:hasWeights,vertices:positionCount,
          bounds:{x:+dims.x.toFixed(3),y:+dims.y.toFixed(3),z:+dims.z.toFixed(3)},
          center:{x:+center.x.toFixed(3),y:+center.y.toFixed(3),z:+center.z.toFixed(3)},
          semanticRole:helperCandidate?'authoring-helper':bodyPartCandidate?'character-part':'unclassified',
          helperCandidate,bodyPartCandidate,artifactCandidate,
          outlier,empty:positionCount<3,nonFinitePositions,invalidSkinWeights,zeroWeightVertices,invalidJointIndices});
      });
      const geometryAuditSummary={
        worldBounds:{x:+heroWorldSize.x.toFixed(3),y:+heroWorldSize.y.toFixed(3),z:+heroWorldSize.z.toFixed(3)},
        meshCount:meshGeometryAudit.length,skinnedMeshCount:meshGeometryAudit.filter(x=>x.skinned).length,
        unweightedSkinnedMeshes:meshGeometryAudit.filter(x=>x.skinned&&!x.skinAttributes).map(x=>x.name),
        vertexDataIssues:meshGeometryAudit.filter(x=>x.nonFinitePositions||x.invalidSkinWeights||x.zeroWeightVertices||x.invalidJointIndices),
        outlierMeshes:meshGeometryAudit.filter(x=>x.outlier||x.empty),
        helperCandidates:meshGeometryAudit.filter(x=>x.helperCandidate).map(x=>x.name),
        characterPartCandidates:meshGeometryAudit.filter(x=>x.bodyPartCandidate).map(x=>x.name),
        artifactCandidates:meshGeometryAudit.filter(x=>x.artifactCandidate).map(x=>({name:x.name,reason:x.helperCandidate?'helper-name':x.empty?'empty-geometry':x.nonFinitePositions?'non-finite-position':x.invalidSkinWeights?'invalid-skin-weight':x.invalidJointIndices?'invalid-joint-index':'unclassified-outlier'})),
        automaticMeshDeletion:false,
        meshDetails:meshGeometryAudit
      };
      const seenMaterials=new Set(),seenBones=new Set();
      model.traverse(node=>{
        if(node.isMesh){
          const mats=Array.isArray(node.material)?node.material:[node.material];
          mats.forEach(mat=>{if(mat?.name)seenMaterials.add(mat.name);});
          heroMeshCatalog.push({name:node.name||'unnamed',type:node.isSkinnedMesh?'skinned-mesh':'mesh',materials:mats.map(mat=>mat?.name||'unnamed'),vertices:node.geometry?.attributes?.position?.count||0,morphTargets:Object.keys(node.morphTargetDictionary||{})});
        }
        if(node.isBone&&!seenBones.has(node.uuid)){seenBones.add(node.uuid);heroBoneCatalog.push(node.name);}
      });
      const supportedWardrobeParts={
        hair:heroMeshCatalog.filter(item=>/hair|headwear/i.test(item.name+' '+item.materials.join(' '))).map(item=>item.name),
        jacket:heroMeshCatalog.filter(item=>/jacket|coat|hoodie|outerwear/i.test(item.name+' '+item.materials.join(' '))).map(item=>item.name),
        shirt:heroMeshCatalog.filter(item=>/shirt|tee|top/i.test(item.name+' '+item.materials.join(' '))).map(item=>item.name),
        pants:heroMeshCatalog.filter(item=>/pant|trouser|jean/i.test(item.name+' '+item.materials.join(' '))).map(item=>item.name),
        shoes:heroMeshCatalog.filter(item=>/shoe|boot|footwear/i.test(item.name+' '+item.materials.join(' '))).map(item=>item.name)
      };
      const morphCategories={
        face:/face|jaw|chin|cheek|nose|brow|eye|mouth|lip|smile|blink/i,
        torso:/chest|torso|body|waist|belly|abdomen|back/i,
        arms:/arm|bicep|tricep|forearm|shoulder/i,
        legs:/leg|thigh|calf|knee/i,
        muscle:/muscle|bulk|strength|definition/i
      };
      const morphCatalog=Object.fromEntries(Object.entries(morphCategories).map(([category,pattern])=>[category,morphEntries.filter(entry=>pattern.test(entry.name)).map(entry=>({name:entry.name,mesh:entry.mesh}))]));
      const setMorphCategory=(category,weight)=>{
        const pattern=morphCategories[String(category||'').toLowerCase()];
        if(!pattern)return {ok:false,reason:'unknown-category',available:Object.keys(morphCategories)};
        const value=THREE.MathUtils.clamp(Number(weight)||0,0,1);
        let applied=0;
        morphEntries.forEach(entry=>{if(pattern.test(entry.name)){entry.weights[entry.index]=value;applied++;}});
        return {ok:applied>0,category,weight:value,applied,morphs:morphCatalog[category]||[]};
      };
      const wardrobeStorageKey='arty-world-avatar-customization-v1';
      const currentBodyShape={};
      const setBodyShapeAndRemember=(category,weight)=>{
        const result=setMorphCategory(category,weight);
        if(result.ok){currentBodyShape[category]=result.weight;try{localStorage.setItem(wardrobeStorageKey,JSON.stringify({options:heroLookOptions,bodyShape:currentBodyShape}));}catch{}}
        return result;
      };
      const saveWardrobe=(name='ชุดของฉัน')=>{
        const profile=window.__artyProfile||{};
        const preset={name:String(name).slice(0,32)||'ชุดของฉัน',options:{...heroLookOptions},bodyShape:{...currentBodyShape},profile:{outfit:profile.outfit,outfitColor:profile.outfitColor,skinColor:profile.skinColor,hairColor:profile.hairColor,characterAsset:profile.characterAsset,avatarParts:{...(profile.avatarParts||heroLookOptions)}},savedAt:new Date().toISOString()};
        try{const all=JSON.parse(localStorage.getItem(wardrobeStorageKey+'_presets')||'{}');all[preset.name]=preset;localStorage.setItem(wardrobeStorageKey+'_presets',JSON.stringify(all));return {ok:true,preset,names:Object.keys(all)};}catch(error){return {ok:false,reason:'storage-unavailable',message:String(error)};}
      };
      const loadWardrobe=(name)=>{
        try{
          const all=JSON.parse(localStorage.getItem(wardrobeStorageKey+'_presets')||'{}'),preset=all[name];
          if(!preset)return {ok:false,reason:'preset-not-found',names:Object.keys(all)};
          applyHeroLook(preset.options||{});
          Object.entries(preset.bodyShape||{}).forEach(([category,weight])=>{const result=setMorphCategory(category,weight);if(result.ok)currentBodyShape[category]=result.weight;});
          if(preset.profile){window.dispatchEvent(new CustomEvent('game-profile-restore',{detail:preset.profile}));}
          return {ok:true,preset};
        }catch(error){return {ok:false,reason:'invalid-preset',message:String(error)};}
      };
      const listWardrobes=()=>{try{return Object.values(JSON.parse(localStorage.getItem(wardrobeStorageKey+'_presets')||'{}')).map(({name,savedAt})=>({name,savedAt}));}catch{return [];}};
      const removeWardrobe=name=>{try{const all=JSON.parse(localStorage.getItem(wardrobeStorageKey+'_presets')||'{}');if(!all[name])return false;delete all[name];localStorage.setItem(wardrobeStorageKey+'_presets',JSON.stringify(all));return true;}catch{return false;}};
      window.__artyHeroSetBodyShape=setBodyShapeAndRemember;
      window.__artyHeroWardrobe={
        getCatalog:()=>({parts:supportedWardrobeParts,meshes:heroMeshCatalog,bones:heroBoneCatalog,materials:[...seenMaterials],morphs:morphCatalog}),
        setOptions:options=>{applyHeroLook(options||{});try{localStorage.setItem(wardrobeStorageKey,JSON.stringify({options:heroLookOptions,bodyShape:currentBodyShape}));}catch{}return {applied:true,options:{...heroLookOptions},catalog:supportedWardrobeParts};},
        setAccessory:(name,enabled)=>{const allowed=['beard','backpack','hat','watch','chain','ring','tattoo'];if(!allowed.includes(name))return {applied:false,reason:'unsupported-accessory',allowed};applyHeroLook({[name]:Boolean(enabled)});try{localStorage.setItem(wardrobeStorageKey,JSON.stringify({options:heroLookOptions,bodyShape:currentBodyShape}));}catch{}return {applied:true,name,enabled:Boolean(enabled)};},
        previewRotate:(degrees=45)=>{if(!heroModel)return {ok:false,reason:'hero-not-loaded'};const amount=THREE.MathUtils.degToRad(THREE.MathUtils.clamp(Number(degrees)||0,-180,180));heroModel.rotation.y+=amount;return {ok:true,rotation:heroModel.rotation.y};},
        previewReset:()=>{if(!heroModel)return {ok:false,reason:'hero-not-loaded'};heroModel.rotation.y=0;return {ok:true};},
        save:saveWardrobe,load:loadWardrobe,list:listWardrobes,remove:removeWardrobe,
        reset:()=>{applyHeroLook({hair:'mint-swept',beard:false,backpack:false,hat:false,jacket:'black',shirt:'white',pants:'olive',shoes:'white',watch:true,chain:true,ring:true,tattoo:true});Object.keys(currentBodyShape).forEach(key=>delete currentBodyShape[key]);morphEntries.forEach(entry=>{entry.weights[entry.index]=0;});try{localStorage.removeItem(wardrobeStorageKey);}catch{}return {ok:true,options:{...heroLookOptions}};}
      };
      try{
        const saved=JSON.parse(localStorage.getItem(wardrobeStorageKey)||'null');
        if(saved?.options)applyHeroLook(saved.options);
        Object.entries(saved?.bodyShape||{}).forEach(([category,weight])=>{const result=setMorphCategory(category,weight);if(result.ok)currentBodyShape[category]=result.weight;});
      }catch(error){console.warn('[ArtyWorld] avatar customization restore skipped',error);}
      window.__artyHeroDiagnostics={...heroPbrReport,geometryAudit:geometryAuditSummary,sourceAnimationClips:(gltf.animations||[]).map(clip=>clip.name),sourceMorphTargets:{...heroPbrReport.morphTargets,names:morphEntries.map(entry=>entry.name)},expressionSupport:Object.fromEntries(Object.entries(expressionPatterns).map(([key,pattern])=>[key,morphEntries.some(entry=>pattern.test(entry.name))])),meshCatalog:heroMeshCatalog,materials:[...seenMaterials],bones:heroBoneCatalog,wardrobeSupport:Object.fromEntries(Object.entries(supportedWardrobeParts).map(([key,value])=>[key,value.length>0])),morphCategories:Object.fromEntries(Object.entries(morphCatalog).map(([key,value])=>[key,value.length>0]))};
      window.dispatchEvent(new CustomEvent('game-hero-diagnostics-ready',{detail:window.__artyHeroDiagnostics}));
      console.info('[ArtyWorld] Arty Bentley rig/material diagnostics',window.__artyHeroDiagnostics);
      console.info('[ArtyWorld] hero geometry audit',geometryAuditSummary);
      model.name='ArtyBentleyRiggedHero';
      const heroTextureAnisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),mobileQuality?4:16);
      model.traverse(node=>{
        if(!node.isMesh)return;
        node.castShadow=!mobileQuality;
        node.receiveShadow=true;
        const materials=Array.isArray(node.material)?node.material:[node.material];
        materials.filter(Boolean).forEach(material=>{
          ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap'].forEach(slot=>{
            const texture=material[slot];
            if(texture?.isTexture&&texture.anisotropy<heroTextureAnisotropy){
              texture.anisotropy=heroTextureAnisotropy;
              texture.needsUpdate=true;
            }
          });
        });
      });
      // Once the authored, skinned Arty Bentley GLB is ready, remove the temporary capsule/sphere mannequin completely. Keep the real rig as the only visible player body.
      player.children.forEach(child=>{child.visible=false;});heroModel=model;heroBaseRotation={x:model.rotation.x,z:model.rotation.z};player.add(heroModel);applyHeroLook(window.__artyProfile?.avatarParts||{});
      const heroBones=[];heroModel.traverse(node=>{if(node.isBone)heroBones.push(node);});
      const boneBindings=resolveHeroBoneBindings(heroBones);
      heroRightHandBone=boneBindings.rightHand||boneBindings.rightForearm;
      const rightUpper=boneBindings.rightUpperArm,rightFore=boneBindings.rightForearm,leftUpper=boneBindings.leftUpperArm,leftFore=boneBindings.leftForearm;
      heroThrowBones=rightUpper&&rightFore?{upper:rightUpper,fore:rightFore,upperRest:rightUpper.quaternion.clone(),foreRest:rightFore.quaternion.clone()}:null;
      heroAimBones=rightUpper&&rightFore&&leftUpper&&leftFore?{rightUpper,rightFore,leftUpper,leftFore}:null;
      heroPunchBones=heroAimBones;
      heroCoverBones={hips:boneBindings.hips,leftThigh:boneBindings.leftUpperLeg,rightThigh:boneBindings.rightUpperLeg,leftShin:boneBindings.leftLowerLeg,rightShin:boneBindings.rightLowerLeg};
      const rightThigh=boneBindings.rightUpperLeg,rightShin=boneBindings.rightLowerLeg,leftThigh=boneBindings.leftUpperLeg,leftShin=boneBindings.leftLowerLeg;
      heroKickBones=rightThigh&&rightShin&&leftThigh&&leftShin?{right:{thigh:rightThigh,shin:rightShin,thighRest:rightThigh.quaternion.clone(),shinRest:rightShin.quaternion.clone()},left:{thigh:leftThigh,shin:leftShin,thighRest:leftThigh.quaternion.clone(),shinRest:leftShin.quaternion.clone()}}:null;
      window.__artyHeroBoneDiagnostics={...Object.fromEntries(Object.entries(boneBindings).map(([key,bone])=>[key,bone?.name||null])),skeletonBoneCount:heroBones.length,visibleHeroMeshes:gltf.scene.children.filter(node=>node.isMesh||node.isSkinnedMesh).length,donorMeshAttached:false,throwPoseReady:!!heroThrowBones,twoHandAimReady:!!heroAimBones,kickPoseReady:!!heroKickBones,punchPoseReady:!!heroPunchBones,crouchedWalkPoseReady:Object.values(heroCoverBones||{}).every(Boolean)};
      if(heroHeldChairRequested)syncHeroHeldChair(true);
      {
        // Always create a mixer for the uploaded rig. The hero GLB may contain
        // only the skinned mesh; CC0/UAL clips are retargeted into this mixer later.
        const mixer=new THREE.AnimationMixer(heroModel);modelMixers.push(mixer);playerAnimation.mixer=mixer;playerAnimation.clips=gltf.animations||[];
        const clips=gltf.animations||[];
        const pick=(pattern)=>clips.find(clip=>pattern.test(clip.name));
        const bind=(key,pattern)=>{const clip=pick(pattern);if(clip)playerAnimation.actions[key]=mixer.clipAction(clip);};
        bind('idle',/idle|stand|breath/i);bind('walk',/walk|locomotion/i);bind('run',/run|sprint/i);bind('carry',/walk.?carry|carry/i);
        // Keep a safe locomotion fallback if a future hero rig revision omits its run clip.
        if(!playerAnimation.actions.run&&playerAnimation.actions.walk)playerAnimation.actions.run=playerAnimation.actions.walk;
        bind('jump',/jump|leap|take.?off/i);bind('land',/land|landing|touch.?down/i);bind('ride',/ride|motorcycle|drive|riding/i);bind('crouch',/crouch|squat|stealth/i);bind('cover',/crouch|squat|stealth/i);bind('walkCrouched',/walk|locomotion/i);
        bind('pistolIdle',/aim/i);
         // Keep firearm clips semantically isolated from generic combat clips.
        // A clip named "Combat Idle" or "Attack" must never become draw/fire/reload.
        bind('draw',/(?:draw[ _.-]?weapon|weapon[ _.-]?draw|unholster|equip[ _.-]?weapon|weapon[ _.-]?pull)/i);
        bind('aim',/(?:aim(?:ing)?[ _.-]?(?:weapon|gun)?|weapon[ _.-]?aim|gun[ _.-]?aim|target[ _.-]?weapon|holding[ _.-]?weapon)/i);
        bind('fire',/(?:fire[ _.-]?(?:weapon|gun)?|weapon[ _.-]?fire|gun[ _.-]?fire|shoot(?:ing)?[ _.-]?(?:weapon|gun)?)/i);
        bind('reload',/(?:reload[ _.-]?(?:weapon|gun|magazine)?|weapon[ _.-]?reload|gun[ _.-]?reload|magazine[ _.-]?reload)/i);
        bind('holster',/(?:holster[ _.-]?(?:weapon|gun)?|weapon[ _.-]?(?:holster|store)|unequip[ _.-]?weapon)/i);
        bind('hit',/hit|hurt|damage|flinch|stagger|react/i);
        bind('punchLeft',/(?:punch|jab|melee)[ _.-]?(?:left|l)(?:$|[ _.-])/i);
        bind('punchRight',/(?:punch|jab|melee)[ _.-]?(?:right|r)(?:$|[ _.-])/i);bind('punchHookRight',/(?:punch|hook)[ _.-]?(?:hook[ _.-]?)?right(?:$|[ _.-])/i);
        bind('melee',/(?:punch|melee|unarmed[ _.-]?attack|attack[ _.-]?melee)/i);bind('kick',/(?:kick|roundhouse|side[ _.-]?kick|front[ _.-]?kick)/i);bind('zippo',/zippo|lighter|ignite/i);bind('smoke',/smoke|cigarette/i);bind('drink',/drink|drinking|sip/i);bind('eat',/eat|eating|consume/i);bind('sit',/sit|sitting|chair/i);bind('sleep',/sleep|sleeping|lie.?down|rest.?ground/i);bind('swim',/swim|swimming/i);bind('climb',/climb|climbing|ladder/i);
        if(!playerAnimation.actions.idle&&clips[0])playerAnimation.actions.idle=mixer.clipAction(clips[0]);
        mixer.addEventListener('finished',event=>{
          if(event.action!==playerAnimation.active)return;
          playerAnimation.oneShot=false;
          playerAnimation.active=null;
          // A clamped LoopOnce action keeps its final pose and weight after
          // "finished". Fade it out explicitly before restoring locomotion,
          // otherwise its frozen pose can blend with the resumed action.
          const completedAction=event.action;
          const resume=playerAnimation.returnAction||playerAnimation.actions.idle;
          playerAnimation.returnAction=null;
          completedAction.fadeOut(.2);
          if(resume&&resume!==completedAction){
            resume.enabled=true;resume.setLoop(THREE.LoopRepeat,Infinity);
            resume.clampWhenFinished=false;resume.paused=false;
            resume.reset().fadeIn(.2).play();
            playerAnimation.active=resume;
          }
          window.dispatchEvent(new CustomEvent('game-hero-action-finished',{detail:{action:completedAction?.getClip?.()?.name||'unknown',resumedAction:resume?.getClip?.()?.name||null,returnedToLocomotion:!!resume,finishedAt:performance.now()}}));
        });
        Object.values(playerAnimation.actions).forEach(action=>action.enabled=true);
        switchPlayerAnimation('idle',{force:true});
        const clipDiagnostics=clips.map(clip=>{
          const targets=clip.tracks.map(track=>{
            let nodeName=null,property=null,resolved=false;
            try{const parsed=THREE.PropertyBinding.parseTrackName(track.name);nodeName=parsed.nodeName;property=parsed.propertyName;resolved=!!THREE.PropertyBinding.findNode(heroModel,nodeName);}catch{}
            return {track:track.name,node:nodeName,property,resolved};
          });
          return {name:clip.name,duration:+clip.duration.toFixed(3),trackCount:clip.tracks.length,
            positionTracks:targets.filter(x=>x.property==='position').length,
            rotationTracks:targets.filter(x=>x.property==='quaternion'||x.property==='rotation').length,
            scaleTracks:targets.filter(x=>x.property==='scale').length,
            unresolvedTargets:targets.filter(x=>!x.resolved).map(x=>x.track),
            targets};
        });
        const nativeAnimationAudit={
          clipCount:clipDiagnostics.length,
          mappedActions:Object.fromEntries(Object.entries(playerAnimation.actions).map(([key,action])=>[key,action.getClip()?.name||null])),
          nativeCoverage:Object.fromEntries(['idle','walk','run','jump','land','crouch','ride','draw','aim','fire','reload','holster','hit','melee','sit','sleep','swim','climb'].map(key=>[key,!!playerAnimation.actions[key]])),
          unresolvedTrackCount:clipDiagnostics.reduce((sum,clip)=>sum+clip.unresolvedTargets.length,0),
          rootMotionCandidates:clipDiagnostics.map(clip=>({name:clip.name,tracks:clip.targets.filter(track=>track.property==='position'&&/(root|hips|pelvis)/i.test(track.node||'' )).map(track=>track.track)})).filter(clip=>clip.tracks.length>0),
          limbTrackCoverage:clipDiagnostics.map(clip=>{
            const tracks=clip.targets.filter(track=>track.resolved&&track.node);
            const count=pattern=>tracks.filter(track=>pattern.test(track.node)).length;
            return {name:clip.name,
              leftArm:count(/left.*(arm|shoulder|forearm|hand)|^(arm|shoulder|forearm|hand).*left/i),
              rightArm:count(/right.*(arm|shoulder|forearm|hand)|^(arm|shoulder|forearm|hand).*right/i),
              leftLeg:count(/left.*(leg|thigh|calf|foot)|^(leg|thigh|calf|foot).*left/i),
              rightLeg:count(/right.*(leg|thigh|calf|foot)|^(leg|thigh|calf|foot).*right/i),
              fingers:count(/finger|thumb|index|middle|ring|pinky/i),
              animatedHandTracks:count(/hand|wrist|finger|thumb/i)
            };
          }),
          clipSummaries:clipDiagnostics.map(clip=>({name:clip.name,duration:clip.duration,trackCount:clip.trackCount,unresolvedTargets:clip.unresolvedTargets.length}))
        };
        window.__artyHeroDiagnostics.animationAudit=nativeAnimationAudit;
        window.dispatchEvent(new CustomEvent('game-hero-animation-audit-ready',{detail:nativeAnimationAudit}));
        console.info('[ArtyWorld] Arty Bentley animation audit',nativeAnimationAudit);
        const boneHierarchy=heroBoneCatalog.map(name=>({name,matched:heroModel.getObjectByName(name)?.isBone===true}));
        const boneRolePatterns={
          hips:/hips|pelvis|root/i,spine:/spine|chest|torso/i,neckHead:/neck|head/i,
          leftArm:/left.*(shoulder|arm|upperarm|forearm|hand)|^(shoulder|arm|upperarm|forearm|hand).*left/i,
          rightArm:/right.*(shoulder|arm|upperarm|forearm|hand)|^(shoulder|arm|upperarm|forearm|hand).*right/i,
          leftLeg:/left.*(thigh|upleg|leg|calf|shin|foot)|^(thigh|upleg|leg|calf|shin|foot).*left/i,
          rightLeg:/right.*(thigh|upleg|leg|calf|shin|foot)|^(thigh|upleg|leg|calf|shin|foot).*right/i
        };
        const rigRoleCandidates=Object.fromEntries(Object.entries(boneRolePatterns).map(([role,pattern])=>[role,heroBoneCatalog.filter(name=>pattern.test(name))]));
        // Resolve weapon grip bones from the actual imported rig, but do not
        // attach a model until its authored forward/grip axis has been inspected.
        // This avoids guessing offsets that can make a weapon float or pierce the hand.
        const rightHandPatterns=[/right.*hand/i,/hand.*right/i,/^hand[_ .-]?r(?:ight)?$/i,/^r[_ .-]?hand$/i];
        const leftHandPatterns=[/left.*hand/i,/hand.*left/i,/^hand[_ .-]?l(?:eft)?$/i,/^l[_ .-]?hand$/i];
        const resolveGripBone=patterns=>heroBoneCatalog.find(name=>patterns.some(pattern=>pattern.test(name)))||null;
        const weaponGripRig={
          rightHand:resolveGripBone(rightHandPatterns),
          leftHand:resolveGripBone(leftHandPatterns),
          rightHandCandidates:heroBoneCatalog.filter(name=>rightHandPatterns.some(pattern=>pattern.test(name))),
          leftHandCandidates:heroBoneCatalog.filter(name=>leftHandPatterns.some(pattern=>pattern.test(name))),
          attachmentReady:!!resolveGripBone(rightHandPatterns),
          attachmentMode:'diagnostic-only-until-grip-axis-calibrated'
        };
        const gripBoneTransform=name=>{
          if(!name)return null;
          const bone=heroModel.getObjectByName(name);
          if(!bone)return {name,found:false};
          heroModel.updateMatrixWorld(true);
          const position=bone.getWorldPosition(new THREE.Vector3());
          const rotation=bone.getWorldQuaternion(new THREE.Quaternion());
          const axis=vector=>vector.applyQuaternion(rotation);
          const right=axis(new THREE.Vector3(1,0,0));
          const up=axis(new THREE.Vector3(0,1,0));
          const forward=axis(new THREE.Vector3(0,0,1));
          const round=v=>({x:+v.x.toFixed(4),y:+v.y.toFixed(4),z:+v.z.toFixed(4)});
          return {name,found:true,position:round(position),worldAxes:{right:round(right),up:round(up),forward:round(forward)}};
        };
        weaponGripRig.handTransforms={
          right:gripBoneTransform(weaponGripRig.rightHand),
          left:gripBoneTransform(weaponGripRig.leftHand)
        };
        const weaponAssetCatalog={
          pistol:'assets/models/weapons/pistol.glb',revolver:'assets/models/weapons/revolver.glb',
          smg:'assets/models/weapons/submachinegun.glb',uzi:'assets/models/weapons/uzi.glb',
          miniUzi:'assets/models/weapons/uzi-long.glb',
          rifle:'assets/models/weapons/assault-rifle-a.glb',rifleB:'assets/models/weapons/assault-rifle-b.glb',
          shotgun:'assets/models/weapons/shotgun.glb',combatShotgun:'assets/models/weapons/combat-shotgun.glb',
          sniper:'assets/models/weapons/sniper-rifle.glb',heavy:'assets/models/weapons/rocket-launcher.glb',
          machinegun:'assets/models/weapons/machinegun.glb',
          knife:'assets/models/weapons/knife.glb',grenade:'assets/models/weapons/grenade.glb',
          flashbang:'assets/models/weapons/flashbang.glb'
        };
        const weaponModelDiagnostics={};
        window.__artyHeroWeaponRigReport={...weaponGripRig,assetCatalog:weaponAssetCatalog,models:weaponModelDiagnostics,heroReady:true,assetsReady:false};
        // Load only the selected weapon for diagnostics. Eagerly downloading every
        // GLB on mobile startup wastes bandwidth and delays the city scene.
        const weaponIdToAsset={
          colt:'pistol',glock17:'pistol',eagle:'pistol',revolver38:'revolver',
          uzi:'uzi',mp5:'smg',mini_uzi:'miniUzi',
          ak47:'rifle',m4a1:'rifleB',m16:'rifle',sniper:'sniper',
          shotgun:'shotgun',combat_shotgun:'combatShotgun',rpg:'heavy',minigun:'machinegun',
          knife:'knife',grenade:'grenade',flashbang:'flashbang'
        };
        const weaponLoadsInFlight=new Set();
        window.__artyHeroWeaponRigReport.selectedWeapon='unarmed';
        window.__artyHeroWeaponRigReport.selectedAsset=null;
        window.__artyHeroWeaponRigReport.assetsReady=false;
        const inspectWeaponAsset=kind=>{
          const relativePath=weaponAssetCatalog[kind];
          if(!relativePath||weaponModelDiagnostics[kind]||weaponLoadsInFlight.has(kind))return;
          weaponLoadsInFlight.add(kind);
          loadTrackedModel(modelAsset(relativePath),gltf=>{
            weaponLoadsInFlight.delete(kind);
            const weaponRoot=gltf.scene;
            weaponRoot.updateMatrixWorld(true);
            const bounds=new THREE.Box3().setFromObject(weaponRoot);
            const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
            const meshes=[];
            weaponRoot.traverse(node=>{
              if(!node.isMesh)return;
              const materialList=Array.isArray(node.material)?node.material:[node.material];
              meshes.push({name:node.name||'unnamed',vertices:node.geometry?.attributes?.position?.count||0,
                position:{x:+node.position.x.toFixed(4),y:+node.position.y.toFixed(4),z:+node.position.z.toFixed(4)},
                rotation:{x:+node.rotation.x.toFixed(4),y:+node.rotation.y.toFixed(4),z:+node.rotation.z.toFixed(4)},
                materials:materialList.map(material=>material?.name||'unnamed')});
            });
            const dimensions=[['x',size.x],['y',size.y],['z',size.z]].sort((a,b)=>b[1]-a[1]);
            const positiveDimensions=dimensions.filter(([,value])=>Number.isFinite(value)&&value>1e-5);
            const warnings=[];
            if(meshes.length===0)warnings.push('no-renderable-meshes');
            if(positiveDimensions.length<3)warnings.push('zero-or-degenerate-bounds-axis');
            if(positiveDimensions.length===3&&dimensions[0][1]/Math.max(dimensions[2][1],1e-5)>80)warnings.push('extreme-model-aspect-ratio');
            const vertexCount=meshes.reduce((sum,mesh)=>sum+mesh.vertices,0);
            if(vertexCount===0)warnings.push('no-vertex-data');
            const materialNames=[...new Set(meshes.flatMap(mesh=>mesh.materials))];
            weaponModelDiagnostics[kind]={loaded:true,meshCount:meshes.length,vertexCount,
              materialCount:materialNames.length,materialNames,
              validation:{valid:meshes.length>0&&vertexCount>0&&positiveDimensions.length===3,warnings},
              bounds:{min:{x:+bounds.min.x.toFixed(4),y:+bounds.min.y.toFixed(4),z:+bounds.min.z.toFixed(4)},
                max:{x:+bounds.max.x.toFixed(4),y:+bounds.max.y.toFixed(4),z:+bounds.max.z.toFixed(4)}},
              size:{x:+size.x.toFixed(4),y:+size.y.toFixed(4),z:+size.z.toFixed(4)},
              longestAxis:dimensions[0][0],center:{x:+center.x.toFixed(4),y:+center.y.toFixed(4),z:+center.z.toFixed(4)},meshes};
            const report=window.__artyHeroWeaponRigReport;
            report.models={...weaponModelDiagnostics};
            report.lastLoadedAsset=kind;
            report.selectedAssetReady=report.selectedAsset===kind&&weaponModelDiagnostics[kind].validation?.valid===true;
            report.assetsReady=report.selectedAssetReady;
            window.dispatchEvent(new CustomEvent('game-hero-weapon-assets-ready',{detail:report}));
          },error=>{
            weaponLoadsInFlight.delete(kind);
            const report=window.__artyHeroWeaponRigReport;
            weaponModelDiagnostics[kind]={loaded:false,error:String(error?.message||error||'load failed'),retryable:true};
            report.models={...weaponModelDiagnostics};
            report.selectedAssetReady=false;
            report.assetsReady=false;
            report.lastLoadError={asset:kind,message:weaponModelDiagnostics[kind].error};
            window.dispatchEvent(new CustomEvent('game-hero-weapon-assets-error',{detail:report.lastLoadError}));
          });
        };
        window.__artyHeroInspectWeapon=weaponId=>{
          const id=String(weaponId||'unarmed');
          const kind=weaponIdToAsset[id]||null;
          const report=window.__artyHeroWeaponRigReport;
          report.selectedWeapon=id;
          report.selectedAsset=kind;
          report.selectedAssetReady=!!(kind&&weaponModelDiagnostics[kind]?.loaded&&weaponModelDiagnostics[kind]?.validation?.valid===true);
          report.assetsReady=report.selectedAssetReady;
          if(kind&&weaponModelDiagnostics[kind]&&!weaponModelDiagnostics[kind].loaded)delete weaponModelDiagnostics[kind];
          if(kind)inspectWeaponAsset(kind);
          report.unsupportedWeapons=(weaponCatalog||[]).filter(item=>item.id!=='unarmed'&&!weaponIdToAsset[item.id]).map(item=>item.id);
          window.dispatchEvent(new CustomEvent('game-hero-weapon-selection-diagnostic',{detail:{weapon:id,asset:kind,loaded:report.selectedAssetReady,supported:!!kind}}));
        };
        window.__artyHeroRetryWeaponAsset=()=>{
          const report=window.__artyHeroWeaponRigReport;
          const kind=report?.selectedAsset;
          if(!kind)return {ok:false,reason:'selected-weapon-has-no-matching-model'};
          delete weaponModelDiagnostics[kind];
          inspectWeaponAsset(kind);
          return {ok:true,asset:kind,retrying:true};
        };
        // Sample the currently animated hand pose on demand. This lets grip
        // calibration compare draw/aim/fire/reload poses without adding a
        // guessed weapon offset or running continuous diagnostic work.
        window.__artyHeroSampleWeaponPose=()=>{
          heroModel.updateMatrixWorld(true);
          const round=v=>({x:+v.x.toFixed(4),y:+v.y.toFixed(4),z:+v.z.toFixed(4)});
          const sample=name=>{
            if(!name)return null;
            const bone=heroModel.getObjectByName(name);
            if(!bone)return {name,found:false};
            const p=bone.getWorldPosition(new THREE.Vector3());
            const q=bone.getWorldQuaternion(new THREE.Quaternion());
            const axis=v=>round(v.applyQuaternion(q));
            return {name,found:true,position:round(p),axes:{
              right:axis(new THREE.Vector3(1,0,0)),
              up:axis(new THREE.Vector3(0,1,0)),
              forward:axis(new THREE.Vector3(0,0,1))
            }};
          };
          const report=window.__artyHeroWeaponRigReport;
          const result={weapon:report?.selectedWeapon||'unarmed',
            activeAction:playerAnimation.active?.getClip?.().name||null,
            right:sample(report?.rightHand),left:sample(report?.leftHand),
            sampledAt:performance.now()};
          report.lastPoseSample=result;
          return result;
        };
        const ridePoseSupport={arms:rigRoleCandidates.leftArm.length>0&&rigRoleCandidates.rightArm.length>0,
          legs:rigRoleCandidates.leftLeg.length>0&&rigRoleCandidates.rightLeg.length>0,
          torso:rigRoleCandidates.hips.length>0&&(rigRoleCandidates.spine.length>0||rigRoleCandidates.neckHead.length>0)};
        window.__artyHeroAnimationReport={
          available:Object.keys(playerAnimation.actions),
          clips:clips.map(clip=>clip.name),clipDiagnostics,
          missing:['idle','walk','run','jump','land','ride','crouch','draw','aim','fire','reload','holster','hit','melee','punchLeft','punchRight','punchHookRight','kick','zippo','smoke','drink','eat','sit','sleep','swim','climb'].filter(key=>!playerAnimation.actions[key]),
          coverage:Object.fromEntries(['idle','walk','run','jump','land','ride','crouch','draw','aim','fire','reload','holster','hit','melee','punchLeft','punchRight','punchHookRight','kick','zippo','smoke','drink','eat','sit','sleep','swim','climb'].map(key=>[key,!!playerAnimation.actions[key]])),
          retargetable:Object.fromEntries(Object.entries(heroRetargetClipNames).map(([key,clip])=>[key,{clip,available:true}])),
          retargeted:Object.fromEntries(Object.entries(window.__artyHeroRetargetReport||{}).map(([key,value])=>[key,value])),
          clipCount:clips.length,riggedMeshCount:heroPbrReport.rig.skinnedMeshes,skeletonBoneCount:heroPbrReport.rig.skeletonBones,
          boneHierarchy,rigRoleCandidates,ridePoseSupport,
          unresolvedTrackCount:clipDiagnostics.reduce((sum,clip)=>sum+clip.unresolvedTargets.length,0)
        };
        window.dispatchEvent(new CustomEvent('game-hero-animation-ready',{detail:window.__artyHeroAnimationReport}));
        // Keep one authoritative readiness summary. A passing GLB/build is not
        // enough to claim full gameplay readiness: weapon grip and combat clips
        // must also be present on the actual hero rig.
        const updateHeroReadiness=()=>{
          const animation=window.__artyHeroAnimationReport||{};
          const weapons=window.__artyHeroWeaponRigReport||{};
          const native=animation.coverage||{};
          const retargeted=animation.retargeted||window.__artyHeroRetargetReport||{};
          const basicActions=['idle','walk','run'];
          const firearmActions=['draw','aim','fire','reload','holster'];
          const meleeActions=['hit','melee','punchLeft','punchRight','punchHookRight'];
          const basicAnimationsReady=basicActions.every(key=>!!native[key]);
          // Never count a generic punch, sword block or sword slash as a
          // firearm animation. Gun handling is ready only when the actual
          // hero GLB contains the matching native clips.
          const firearmAnimationCoverage={draw:!!(native.draw||retargeted.draw||native.pistolIdle),aim:!!(native.aim||retargeted.aim),fire:!!(native.fire||retargeted.fire),reload:!!(native.reload||retargeted.reload),holster:!!(native.holster||retargeted.holster||native.idle)};
          const firearmAnimationsReady=firearmActions.every(key=>firearmAnimationCoverage[key]);
          const meleeAnimationCoverage=Object.fromEntries(meleeActions.map(key=>[key,!!native[key]||!!retargeted[key]]));
          const meleeAnimationsReady=meleeActions.every(key=>meleeAnimationCoverage[key]);
          const combatAnimationsReady=firearmAnimationsReady&&meleeAnimationsReady;
          const rigGeometryReady=heroPbrReport.rig.geometryReady===true;
          const rigReady=heroPbrReport.rig.skinnedMeshes>0&&heroPbrReport.rig.skeletonBones>=20&&rigGeometryReady;
          const gripReady=!!(weapons.rightHand&&weapons.leftHand&&weapons.attachmentMode==='calibrated');
          let faceMeshReady=false,facialExpressionReady=false;
          heroModel?.traverse(node=>{
            if(node.isSkinnedMesh&&/face|head/i.test(node.name||''))faceMeshReady=true;
            const morphNames=Object.keys(node.morphTargetDictionary||{});
            if(morphNames.some(name=>/blink|smile|jaw|brow|mouth|eye/i.test(name)))facialExpressionReady=true;
          });
          const proceduralFaceDetailReady=!!(window.__artyHeroFace&&typeof window.__artyHeroFace.setExpression==='function');
          const faceRigReport=window.__artyHeroFaceRigReport||{ready:false,attachedCount:0,unattached:['face-rig-report-not-created'],headBone:null};
          const faceAccessoriesReady=faceRigReport.ready===true;
          const warmup=window.__artyHeroRetargetWarmup||{status:'not-started',loaded:[],failed:[],required:[]};
          const warmupRequired=warmup.required||[];
          const warmupLoaded=new Set(warmup.loaded||[]);
          const warmupMissing=warmupRequired.filter(action=>!warmupLoaded.has(action));
          const retargetWarmupReady=warmup.status==='completed'&&warmupMissing.length===0&&(warmup.failed||[]).length===0;
          const readiness={
            modelReady:rigReady,
            pbrReady:Number(heroPbrReport.upgradedMaterials)>0&&Number(heroPbrReport.resolution)>0,
            basicAnimationsReady,
            firearmAnimationCoverage,
            firearmAnimationsReady,
            meleeAnimationCoverage,
            meleeAnimationsReady,
            combatAnimationsReady,
            faceMeshReady,
            facialExpressionReady,
            proceduralFaceDetailReady,
            faceAccessoriesReady,
            faceAccessoryAttachedCount:faceRigReport.attachedCount||0,
            faceAccessoryUnattached:faceRigReport.unattached||[],
            faceHeadBone:faceRigReport.headBone||null,
            faceGeometrySource:faceMeshReady?'source-glb':'procedural-details-only',
            facialExpressionSource:facialExpressionReady?'source-glb-morph-targets':proceduralFaceDetailReady?'procedural-runtime-details':'missing',
            faceSculptComplete:faceMeshReady&&facialExpressionReady,
            retargetWarmupStatus:warmup.status,
            retargetWarmupTotal:warmup.total||0,
            retargetWarmupLoaded:warmup.loaded?.length||0,
            retargetWarmupFailed:warmup.failed?.length||0,
            retargetWarmupPercent:warmup.total?Math.round(((warmup.loaded?.length||0)/warmup.total)*100):0,
            retargetWarmupMissing:[...(warmup.failed||[]).map(item=>({action:item.action,reason:item.reason})),...warmupMissing.filter(action=>!(warmup.failed||[]).some(item=>item.action===action)).map(action=>({action,reason:'required-action-not-loaded'}))],
            retargetWarmupReady,
            rightHandFound:!!weapons.rightHand,
            leftHandFound:!!weapons.leftHand,
            weaponGripCalibrated:gripReady,
            selectedWeaponAssetReady:!!weapons.selectedAssetReady,
            readyForBasicMovement:rigReady&&basicAnimationsReady,
            readyForCombat:rigReady&&basicAnimationsReady&&combatAnimationsReady&&gripReady,
            fullyReady:rigReady&&basicAnimationsReady&&combatAnimationsReady&&gripReady&&faceMeshReady&&facialExpressionReady&&retargetWarmupReady
          };
          // Keep progress math limited to actual pass/fail checks. Diagnostic
          // arrays and bounds are reported separately and must never inflate
          // the percentage merely because an object or array is truthy.
          readiness.checks={
            rigReady,rigGeometryReady,pbrReady:readiness.pbrReady,basicAnimationsReady,
            firearmAnimationsReady,meleeAnimationsReady,weaponGripCalibrated:gripReady,
            faceMeshReady,facialExpressionReady,faceAccessoriesReady,retargetWarmupReady
          };
          readiness.diagnostics={
            rigGeometryIssueCount:heroPbrReport.rig.geometryIssues?.length||0,
            rigGeometryIssues:heroPbrReport.rig.geometryIssues||[],
            rigMeshGeometry:heroPbrReport.rig.meshGeometry||[],
            rigModelBounds:heroPbrReport.rig.modelBounds||null
          };
          readiness.completedChecks=Object.values(readiness.checks).filter(value=>value===true).length;
          readiness.totalChecks=Object.keys(readiness.checks).length;
          readiness.completionPercent=readiness.totalChecks?Math.round(readiness.completedChecks/readiness.totalChecks*100):0;
          // Full readiness must mean every required check passed, including
          // PBR and the head-attached face rig; avoid a partial-ready false positive.
          readiness.fullyReady=readiness.totalChecks>0&&readiness.completedChecks===readiness.totalChecks;
          readiness.blockers=[];
          if(!readiness.pbrReady)readiness.blockers.push('hero-pbr-materials-not-ready');
          if(!rigReady)readiness.blockers.push('hero-rig-not-ready');
          if(!rigGeometryReady)readiness.blockers.push('hero-skinned-geometry-invalid');
          if(!basicAnimationsReady)readiness.blockers.push('idle-walk-run-animation-incomplete');
          if(!firearmAnimationsReady)readiness.blockers.push('firearm-draw-aim-fire-reload-holster-clips-missing');
          if(!meleeAnimationsReady)readiness.blockers.push('melee-hit-animation-incomplete');
          if(!gripReady)readiness.blockers.push('weapon-grip-not-calibrated');
          if(!faceMeshReady)readiness.blockers.push('source-face-mesh-missing');
          if(!facialExpressionReady)readiness.blockers.push('source-facial-morph-targets-missing');
          if(!faceAccessoriesReady)readiness.blockers.push('procedural-face-accessories-not-attached-to-head-bone');
          if(!retargetWarmupReady)readiness.blockers.push('retarget-animation-warmup-incomplete');
          window.__artyHeroReadinessReport=readiness;
          window.dispatchEvent(new CustomEvent('game-hero-readiness-updated',{detail:readiness}));
          return readiness;
        };
        window.__artyHeroCheckReadiness=updateHeroReadiness;
        window.addEventListener('game-hero-retarget-ready',event=>{
          const animation=window.__artyHeroAnimationReport;
          if(animation){
            animation.retargeted??={};
            const action=event.detail?.action;
            const value=window.__artyHeroRetargetReport?.[action];
            if(action&&value)animation.retargeted[action]=value;
            updateHeroReadiness();
          }
        });
        window.addEventListener('game-hero-weapon-assets-ready',updateHeroReadiness);
        window.addEventListener('game-hero-weapon-selection-diagnostic',updateHeroReadiness);
        window.addEventListener('game-hero-retarget-warmup-progress',updateHeroReadiness);
        window.addEventListener('game-hero-retarget-warmup-ready',updateHeroReadiness);
        updateHeroReadiness();
        // Warm the core missing movement/combat clips after the hero rig is
        // attached. Sequential loading avoids a burst of large GLB requests,
        // especially on Android; each clip is retarget-validated before use.
        const coreRetargetWarmup=['fire','reload','pistolIdle','jump','jumpTakeoff','land','hit','melee','punchLeft','punchRight','punchHookRight','crouch','sit','carry','walkCrouched','walkFormal','sprint','idleRelaxed','idleFolded','dodge','getup','climb','pickup','sitDown','standUp','talk','interact','dance','block','swordAttack','death'];
        window.__artyHeroRetargetWarmup={status:'queued',total:coreRetargetWarmup.length,loaded:[],failed:[],required:coreRetargetWarmup.slice()};
        const warmCoreRetargets=async()=>{
          const report=window.__artyHeroRetargetWarmup;
          report.status='loading';
          for(const action of coreRetargetWarmup){
            try{
              const ready=await ensureRetargetedHeroAction(action);
              if(ready)report.loaded.push(action);
              else report.failed.push({action,reason:'retarget-not-available'});
            }catch(error){
              report.failed.push({action,reason:String(error?.message||error)});
            }
            report.completed=report.loaded.length+report.failed.length;
            report.progress=report.completed/report.total;
            window.__artyHeroCheckReadiness?.();
            window.dispatchEvent(new CustomEvent('game-hero-retarget-warmup-progress',{detail:{...report}}));
            // Yield between downloads so gameplay and city assets retain priority.
            await new Promise(resolve=>setTimeout(resolve,140));
          }
          report.status=report.failed.length?'completed-with-gaps':'completed';
          window.dispatchEvent(new CustomEvent('game-hero-retarget-warmup-ready',{detail:{...report}}));
        };
        setTimeout(()=>{warmCoreRetargets().catch(error=>{
          window.__artyHeroRetargetWarmup.status='failed';
          window.__artyHeroRetargetWarmup.error=String(error?.message||error);
          window.dispatchEvent(new CustomEvent('game-hero-retarget-warmup-ready',{detail:{...window.__artyHeroRetargetWarmup}}));
        });},1100);
      }
      // Hide only after the validated skinned model is attached.
      player.children.forEach(child=>{if(child!==heroModel&&child.name!=='ArtyVehicleContactShadow')child.visible=false;});
      window.__artyHeroModel=heroModel;
      window.__artyHeroActions={play:playHeroAction,model:heroModel};
      console.info('[ArtyWorld] Arty Bentley rigged GLB base ready:',gltf.animations?.map(c=>c.name).join(', ')||'no animation clips');
    },error=>{assetLoadStats.errors.push('Required Arty hero GLB failed to load: '+String(error?.message||error));window.dispatchEvent(new CustomEvent('game-hero-model-load-failed',{detail:{message:String(error?.message||error),asset:'ArtyBentley_Hero_Complete_Animations.glb'}}));console.error('[ArtyWorld] Required uploaded Arty character failed to load; no substitute character will be shown.',error);});
    const replaceTrafficModels=(kind,gltf,length,width)=>{
      traffic.filter(item=>item.kind===kind).forEach(item=>{
        const model=prepareModel(gltf.scene,{length,width});
        model.name='ArtyTraffic_'+kind;
        enhanceVehicleMaterials(model,{mobile:mobileQuality});
        addVehicleContactShadow(model,{length,width,opacity:mobileQuality?.32:.52});
        const doors=item.mesh.userData.doors||[],occupants=item.mesh.userData.occupants||[];item.mesh.clear();item.mesh.add(model,...doors,...occupants);
      });
    };
    loadOptionalModel(modelAsset('assets/models/sedan.glb'),gltf=>replaceTrafficModels('sedan',gltf,4.78,2.0));
    loadOptionalModel(modelAsset('assets/models/pickup.glb'),gltf=>replaceTrafficModels('pickup',gltf,5.62,2.15));
    loadOptionalModel(modelAsset('assets/models/police-car.glb'),gltf=>replaceTrafficModels('police',gltf,5.09,2.08));
    // Distinct CC0 traffic silhouettes: compact sedan, SUV and delivery van variants.
    loadOptionalModel(modelAsset('assets/models/kenney/vehicles/k-car-sedan.glb'),gltf=>replaceTrafficModels('sedan',gltf,4.78,2.0));
    loadOptionalModel(modelAsset('assets/models/kenney/vehicles/k-car-suv.glb'),gltf=>replaceTrafficModels('suv',gltf,5.09,2.12));
    loadOptionalModel(modelAsset('assets/models/kenney/vehicles/k-car-taxi.glb'),gltf=>replaceTrafficModels('taxi',gltf,4.67,2.0));
    loadOptionalModel(modelAsset('assets/models/kenney/vehicles/k-car-delivery.glb'),gltf=>replaceTrafficModels('delivery',gltf,5.46,2.18));
    loadOptionalModel(modelAsset('assets/models/kenney/vehicles/k-car-police.glb'),gltf=>replaceTrafficModels('police',gltf,5.15,2.08));
    // Verified CC0 environment models from the legacy Quaternius CC0 packs.
    // These are additive scene props; procedural geometry remains the offline fallback.
    const loadCC0Prop=(relativePath,{height=4,placements=[],shadow=false}={})=>{
      // modelAsset normalizes path segments and removes trailing slashes, so
      // resolve the complete relative path in one call to preserve the separator.
      const url=modelAsset('assets/models/quaternius/'+relativePath);
      loadTrackedModel(url,gltf=>{
        const template=prepareModel(gltf.scene,{height});
        placements.forEach(({x,z,rotation=0,scale=1})=>{
          const instance=cloneSkinnedModel(template);
          instance.position.x+=x;instance.position.z+=z;instance.rotation.y=rotation;instance.scale.multiplyScalar(scale);
          instance.traverse(node=>{if(node.isMesh){node.castShadow=shadow&&!mobileQuality;node.receiveShadow=!mobileQuality;}});
          scene.add(instance);
        });
      });
    };
    // Nature Kit: varied tropical greenery for park edges and residential medians.
    loadCC0Prop('tree-1.glb',{height:8.2,placements:[
      {x:-178,z:178,scale:1.05},{x:-190,z:188,scale:.88},{x:178,z:178,scale:1.1},
      {x:190,z:188,scale:.9},{x:-178,z:-178,scale:1.02},{x:178,z:-178,scale:.94}
    ]});
    loadCC0Prop('tree-3.glb',{height:7.2,placements:[
      {x:-202,z:176,scale:1},{x:202,z:176,scale:1.08},{x:-202,z:-176,scale:.92},{x:202,z:-176,scale:1}
    ]});
    // Modular Streets Kit: add authentic 3D street furniture at selected junctions.
    loadCC0Prop('streetlight-double.glb',{height:8.5,placements:[
      {x:-14,z:18,rotation:Math.PI/2},{x:14,z:18,rotation:-Math.PI/2},
      {x:-14,z:-18,rotation:Math.PI/2},{x:14,z:-18,rotation:-Math.PI/2}
    ]});
    loadCC0Prop('traffic-light.glb',{height:5.2,placements:[
      {x:-12,z:13,rotation:0},{x:12,z:-13,rotation:Math.PI}
    ]});
    // Buildings Pack 2: CC0 modular low-rise structures used as distant skyline accents.
    loadCC0Prop('building-large.glb',{height:24,placements:[
      {x:-720,z:720,rotation:.15},{x:720,z:720,rotation:-.2},
      {x:-720,z:-720,rotation:.35},{x:720,z:-720,rotation:-.3}
    ]});
    // Photoreal CC0 street and utility props from Poly Haven; downloaded at build time.
    // Small props use the same texture budget, frustum culling and distance LOD policy as vehicles.
    const loadPolyHavenProp=(slug,{height=1.2,placements=[]}={})=>{
      const url=modelAsset('assets/models/polyhaven/'+slug+'/model.gltf');
      const queueItem={url,placements,radius:mobileQuality?190:480,requested:false,requestLoad:null};
      queueItem.requestLoad=()=>{
        if(queueItem.requested)return;
        queueItem.requested=true;
        loadTrackedModel(url,gltf=>{
        const template=prepareModel(gltf.scene,{height});
        let instances=0;
        placements.forEach(({x,z,rotation=0,scale=1})=>{
          if(!isBuildingSiteClear(x,z,1.6,1.6,2))return;
          const instance=cloneSkinnedModel(template);
          instance.position.set(x,0,z);instance.rotation.y=rotation;instance.scale.multiplyScalar(scale);
          instance.userData.assetSource='Poly Haven CC0';
          instance.traverse(node=>{if(node.isMesh){node.castShadow=!mobileQuality;node.receiveShadow=!mobileQuality;}});
          scene.add(instance);instances++;
        });
        window.__artyPolyHavenPropsStatus ||= {};
        window.__artyPolyHavenPropsStatus[slug]={loaded:true,instances,license:'CC0-1.0'};
        },error=>{
          window.__artyPolyHavenPropsStatus ||= {};
          window.__artyPolyHavenPropsStatus[slug]={loaded:false,error:String(error?.message||error)};
        });
      };
      distanceLoadQueue.push(queueItem);
    };
    // Weathered street bins and planters dress sidewalks without narrowing vehicle lanes.
    loadPolyHavenProp('metal_trash_can',{height:1.05,placements:[
      {x:-628,z:660},{x:-628,z:670},{x:628,z:660}
    ]});
    loadPolyHavenProp('potted_plant_01',{height:1.35,placements:[
      {x:-674,z:660,scale:.82},{x:-674,z:670,scale:.82},{x:646,z:540,scale:.8}
    ]});
    // Industrial details for service yards and the outer workshop area.
    loadPolyHavenProp('Barrel_01',{height:.9,placements:[
      {x:720,z:700},{x:724,z:700,rotation:.4},{x:728,z:700,rotation:.8}
    ]});
    loadPolyHavenProp('portable_generator',{height:.72,placements:[
      {x:738,z:700},{x:744,z:700,rotation:Math.PI*.5}
    ]});
    loadPolyHavenProp('metal_tool_chest',{height:.82,placements:[
      {x:750,z:700,rotation:Math.PI*.5}
    ]});
    // Optional assets are only requested when their exact local path is included in the build.
    // Pedestrian crowd remains procedural to avoid replacing every actor with a single huge skinned GLB.
    /*
    loadOptionalModel(modelAsset('assets/models/pedestrian.glb'),gltf=>{
      pedestrians.forEach(person=>{
        const model=prepareModel(gltf.scene,{height:2.12});
        person.mesh.clear();person.mesh.add(model);
        if(gltf.animations?.length){
          const clip=gltf.animations.find(c=>/walk|idle/i.test(c.name))||gltf.animations[0];
          const mixer=new THREE.AnimationMixer(model);
          mixer.clipAction(clip).play();modelMixers.push(mixer);
        }
      });
    });
    */
    // Optional CC0 commercial shophouse strip. These models are additive;
    // existing procedural shopfronts and collision blockers remain as fallback.
    loadOptionalModel(modelAsset('assets/models/thai-shophouse.glb'),gltf=>{
      // Share the licensed Thai storefront asset with the RTS construction catalog.
      const shopTemplate=prepareModel(gltf.scene,{height:11});
      builderModelTemplates.shop={model:shopTemplate,height:11};
      // A planned commercial block beside the local road, not on its carriageway.
      const shopfronts=[[-660,0,660],[-648,0,660],[-636,0,660]];
      shopfronts.forEach(([x,y,z])=>{
        if(!isBuildingSiteClear(x,z,10,11,4))return;
        const shop=cloneSkinnedModel(shopTemplate);
        shop.position.set(x,y,z);
        shop.rotation.y=Math.PI;
        scene.add(shop);
        buildingBlockers.push([x,z,11,12]);
      });
    });
    // Optional CC0 Thai village architecture pack. The procedural city remains
    // untouched; these houses appear only when the licensed GLB is supplied.
    loadOptionalModel(modelAsset('assets/models/thai-stilt-house.glb'),gltf=>{
      const houseTemplate=prepareModel(gltf.scene,{height:8.2});
      builderModelTemplates.house={model:houseTemplate,height:8.2};
      const villageHomes=[[660,0,660],[690,0,660],[720,0,660]];
      villageHomes.forEach(([x,y,z],index)=>{
        if(!isBuildingSiteClear(x,z,12,12,5))return;
        const home=cloneSkinnedModel(houseTemplate);
        home.position.set(x,y,z);
        home.rotation.y=[0,Math.PI*.5,Math.PI][index];
        scene.add(home);
        buildingBlockers.push([x,z,13,13]);
      });
    });
    // Detailed game-ready sport motorcycle from Vinish.dev. The model has
    // separate Fork, Wheel_Front and Wheel_Rear nodes for real steering/rolling.
    const vinishMotorcycleAsset='https://models.vinish.dev/motorcycles/sport-motorcycle.glb';
    loadOptionalModel(vinishMotorcycleAsset,gltf=>{
      const model=prepareModel(gltf.scene,{length:2.12});
      motorcycle.clear();
      model.position.y=0;
      enhanceVehicleMaterials(model,{mobile:mobileQuality});
      addVehicleContactShadow(motorcycle,{length:2.25,width:.9,opacity:mobileQuality?.28:.46});
      motorcycle.add(model);
      const frontWheel=model.getObjectByName('Wheel_Front');
      const rearWheel=model.getObjectByName('Wheel_Rear');
      const fork=model.getObjectByName('Fork');
      const importedWheels=[frontWheel,rearWheel].filter(Boolean);
      if(importedWheels.length===2){
        wheelMeshes.splice(0,wheelMeshes.length,...importedWheels);
        motorcycle.userData.importedBikeWheels=importedWheels;
      }
      if(fork){motorcycle.userData.importedFork=fork;motorcycle.userData.importedForkBaseY=fork.rotation.y;}
      alignVehicleToRoad(motorcycle,.025);
      window.__artyMotorcycleAssetStatus={name:'Vinish Sport Motorcycle',license:'CC BY 4.0',source:'https://vinish.dev/free-3d-models/motorcycles',loaded:true,wheels:importedWheels.length,fork:!!fork};
      console.info('[ArtyWorld] Detailed sport motorcycle GLB attached',window.__artyMotorcycleAssetStatus);
    },error=>{
      window.__artyMotorcycleAssetStatus={name:'Vinish Sport Motorcycle',loaded:false,error:String(error?.message||error),fallback:'procedural motorcycle'};
      console.warn('[ArtyWorld] External motorcycle GLB unavailable; keeping procedural fallback.',error);
    });

    // CC0 GLB city dressing: supermarket, apartment and tropical palms.
    loadOptionalModel(modelAsset('assets/models/supermarket.glb'),gltf=>{
      const marketTemplate=prepareModel(gltf.scene,{height:12});
      builderModelTemplates.supermarket={model:marketTemplate,height:12};
      const market=cloneSkinnedModel(marketTemplate);
      market.position.set(-660,0,540);
      market.rotation.y=Math.PI;
      if(isBuildingSiteClear(-660,540,28,24,5)){
        scene.add(market);
        buildingBlockers.push([-660,540,30,26]);
      }
    });
    loadOptionalModel(modelAsset('assets/models/apartment.glb'),gltf=>{
      const apartmentTemplate=prepareModel(gltf.scene,{height:28});
      builderModelTemplates.apartment={model:apartmentTemplate,height:28};
      builderModelTemplates.tower={model:apartmentTemplate,height:28};
      const apartment=cloneSkinnedModel(apartmentTemplate);
      apartment.position.set(660,0,540);
      if(isBuildingSiteClear(660,540,28,26,5)){
        scene.add(apartment);
        buildingBlockers.push([660,540,30,28]);
      }
    });
    loadOptionalModel(modelAsset('assets/models/palm-tree.glb'),gltf=>{
      // Palms are grouped in the planted verge, with road and building clearance.
      [[-690,0,690],[-690,0,720],[-690,0,735],[-720,0,690]].forEach(([x,y,z],i)=>{
        if(!isBuildingSiteClear(x,z,8,8,5))return;
        const tree=prepareModel(gltf.scene,{height:9});
        tree.position.set(x,y,z);
        tree.rotation.y=i*Math.PI*.5;
        scene.add(tree);
      });
    });
    // Extra Thai neighbourhood dressing from verified CC0 GLBs.
    // street-food-cart.glb is not bundled in this repository; the detailed procedural stand-in remains active.
    // auto-rickshaw.glb is not bundled in this repository; the detailed procedural stand-in remains active.
    // coconut-palm-tree.glb is not bundled in this repository; the detailed procedural stand-in remains active.
    // Collision blockers around building footprints.
    const blockers=[...buildingBlockers];
    // Admin World Builder: editable prefab transforms persist locally on this device.
    const placedBuilds=new Map();
    let nextBuildId=1,builderActive=false,builderPreview=null,selectedBuild=null,builderDragging=false,builderTopDown=false,builderPanDragging=false,builderPanLast=null,builderCameraHeight=105,builderPinchDistance=0;
    const builderPointers=new Map();
    const builderPanOffset=new THREE.Vector2(0,0);
    const builderGrid=new THREE.GridHelper(2600,130,0x5bb9d4,0x47758b);builderGrid.position.y=.035;builderGrid.visible=false;scene.add(builderGrid);
    const builderRaycaster=new THREE.Raycaster(),builderPointer=new THREE.Vector2(),builderGround=new THREE.Plane(new THREE.Vector3(0,1,0),0),builderHit=new THREE.Vector3();
    const prefabCatalog={atm:{label:'ตู้ ATM',w:2,d:2,height:2.4},road:{label:'ถนนคอนกรีต',w:12,d:12},roadSmall:{label:'ถนนซอย 4 ม.',w:18,d:4},roadLocal:{label:'ถนนชุมชน 8 ม.',w:18,d:8},roadMain:{label:'ถนนหลัก 12 ม.',w:24,d:12},roadHighway:{label:'ถนนใหญ่ 18 ม.',w:30,d:18},bridge:{label:'สะพานข้ามคลอง',w:18,d:42},plaza:{label:'ลานคอนกรีต',w:18,d:18},shop:{label:'ร้านค้าไทย',w:10,d:8,height:11},foodcart:{label:'รถเข็นอาหาร',w:6,d:4,height:3},autoshop:{label:'อู่ซ่อมรถ',w:22,d:18,height:9},house:{label:'บ้านไทย',w:12,d:10,height:8.2},apartment:{label:'อพาร์ตเมนต์',w:16,d:12,height:18},tower:{label:'อาคารสูง',w:22,d:18,height:28},supermarket:{label:'ซูเปอร์มาร์เก็ต',w:34,d:26,height:12},hospital:{label:'โรงพยาบาล',w:28,d:24,height:12},police:{label:'สถานีตำรวจ',w:24,d:20,height:10},warehouse:{label:'โกดังสินค้า',w:24,d:18,height:8},parking:{label:'ลานจอดรถ',w:18,d:18},water:{label:'แหล่งน้ำ/คลอง',w:24,d:24},park:{label:'สวนสาธารณะ',w:18,d:18},gasstation:{label:'ปั๊มน้ำมัน',w:24,d:20,height:8},streetlight:{label:'เสาไฟถนน',w:2,d:2},fence:{label:'รั้ว',w:12,d:1}};
    const bmat=(color,ghost=false)=>new THREE.MeshStandardMaterial({color,roughness:.78,transparent:ghost,opacity:ghost?.48:1,depthWrite:!ghost});
    const part=(g,w,h,d,color,x,y,z,ghost=false)=>{const radius=Math.max(.0005,Math.min(.2,Math.min(w,h,d)*.42));const geometry=new RoundedBoxGeometry(w,h,d,activeGraphicsTier==='high'?10:7,radius);const m=new THREE.Mesh(geometry,bmat(color,ghost));m.position.set(x,y,z);m.castShadow=!mobileQuality;m.receiveShadow=true;g.add(m);return m;};
    let artyRoadTexture=null,artyRoadRoughness=null,artyWaterTexture=null;
    const roadPbr=()=>{if(artyRoadTexture)return {map:artyRoadTexture,roughnessMap:artyRoadRoughness};const size=256,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');ctx.fillStyle='#343a3c';ctx.fillRect(0,0,size,size);let seed=391;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<18000;i++){const v=Math.floor(25+rand()*48);ctx.fillStyle='rgba('+v+','+(v+2)+','+(v+3)+','+(0.12+rand()*.25)+')';const x=rand()*size,y=rand()*size,r=.4+rand()*2.8;ctx.fillRect(x,y,r,r);}for(let i=0;i<16;i++){const x=rand()*size,y=rand()*size;ctx.fillStyle='rgba(18,24,25,'+(0.035+rand()*.06)+')';ctx.beginPath();ctx.ellipse(x,y,8+rand()*25,2+rand()*8,rand()*Math.PI,0,Math.PI*2);ctx.fill();}artyRoadTexture=new THREE.CanvasTexture(canvas);artyRoadTexture.colorSpace=THREE.SRGBColorSpace;artyRoadTexture.wrapS=artyRoadTexture.wrapT=THREE.RepeatWrapping;artyRoadTexture.repeat.set(3,2);artyRoadTexture.anisotropy=mobileQuality?2:8;const rough=document.createElement('canvas');rough.width=rough.height=size;const rc=rough.getContext('2d');rc.fillStyle='#dedede';rc.fillRect(0,0,size,size);for(let i=0;i<9000;i++){const v=Math.floor(150+rand()*90);rc.fillStyle='rgba('+v+','+v+','+v+',.35)';rc.fillRect(rand()*size,rand()*size,1+rand()*2,1+rand()*2);}artyRoadRoughness=new THREE.CanvasTexture(rough);artyRoadRoughness.wrapS=artyRoadRoughness.wrapT=THREE.RepeatWrapping;artyRoadRoughness.repeat.set(3,2);return {map:artyRoadTexture,roughnessMap:artyRoadRoughness};};
    const waterPbr=()=>{if(artyWaterTexture)return artyWaterTexture;const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d'),gradient=ctx.createLinearGradient(0,0,256,256);gradient.addColorStop(0,'#287f98');gradient.addColorStop(.48,'#49a8b4');gradient.addColorStop(1,'#17647e');ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);for(let i=0;i<90;i++){ctx.strokeStyle='rgba(210,244,239,'+(0.025+Math.random()*.075)+')';ctx.lineWidth=.5+Math.random()*1.5;ctx.beginPath();const x=Math.random()*256,y=Math.random()*256;ctx.moveTo(x,y);ctx.bezierCurveTo(x+18,y-4,x+35,y+5,x+54,y);ctx.stroke();}artyWaterTexture=new THREE.CanvasTexture(canvas);artyWaterTexture.colorSpace=THREE.SRGBColorSpace;artyWaterTexture.wrapS=artyWaterTexture.wrapT=THREE.RepeatWrapping;artyWaterTexture.repeat.set(2,3);artyWaterTexture.anisotropy=mobileQuality?2:8;return artyWaterTexture;};
    const makePrefab=(type,ghost=false)=>{
      const def=prefabCatalog[type]||prefabCatalog.shop,g=new THREE.Group();g.userData={builderObject:true,type,label:def.label,width:def.w,depth:def.d};
      const wall=ghost?0x9bc8d8:0xd8d0bd,roof=ghost?0x78b6cf:0x8f4938,glass=ghost?0x9ce5ff:0x315a70,trim=ghost?0xc4efff:0xf0e7d7;
      if(type==='road'||type.startsWith('road')){
        const length=def.w||12,width=def.d||12;const asphalt=part(g,length,.18,width,0x343b40,0,.09,0,ghost);if(!ghost){const maps=roadPbr();asphalt.material.map=maps.map;asphalt.material.roughnessMap=maps.roughnessMap;asphalt.material.roughness=.94;asphalt.material.needsUpdate=true;}
        if(width>=8)part(g,length-.8,.025,.16,0xf1e4b6,0,.2,0,ghost);
        if(width>=12){for(const x of [-length*.34,length*.34])for(let z=-width*.28;z<=width*.28;z+=Math.max(2,width*.22))part(g,.13,.025,1.35,0xf4f0df,x,.205,z,ghost);}
        for(const z of [-1,1])part(g,length,.12,.22,0xb9b7a9,0,.16,z*(width/2-.11),ghost);
      }else if(type==='bridge'){
        part(g,18,.65,42,0x555d62,0,3,0,ghost);part(g,17,.14,40,0x353d43,0,3.4,0,ghost);
        for(const x of [-7.7,7.7]){part(g,.45,1.5,42,0x9ca8aa,x,4,0,ghost);for(let z=-18;z<=18;z+=6)part(g,.22,1.5,.22,0xc0c8c7,x,4.1,z,ghost);}
        for(const z of [-15,0,15])for(const x of [-5,5])part(g,1,6,1,0x69777c,x,-.1,z,ghost);
        part(g,.18,.04,40,0xe9dcae,0,3.5,0,ghost);
      }else if(type==='plaza'){
        part(g,18,.2,18,0xaaa99e,0,.1,0,ghost);for(let x=-7;x<=7;x+=2)part(g,.035,.025,18,0xd3d0c6,x,.215,0,ghost);for(let z=-7;z<=7;z+=2)part(g,18,.025,.035,0xd3d0c6,0,.215,z,ghost);
      }else if(type==='atm'){
        part(g,1.7,2.25,.75,ghost?0x8fc9d9:0x344b5a,0,1.125,0,ghost);
        part(g,1.15,.82,.08,ghost?0x9eeaff:0x152a35,0,1.55,.405,ghost);
        part(g,.85,.16,.1,ghost?0xd5f7ff:0x72cbdc,0,1.05,.43,ghost);
        part(g,.72,.09,.1,ghost?0xc4efff:0xd4dce0,0,.72,.43,ghost);
        part(g,.26,.12,.12,0x4bd49b,-.48,.72,.44,ghost);
      }else if(type==='gasstation'){
        part(g,24,.18,20,0x777d7c,0,.09,0,ghost);part(g,16,.35,9,0xe7e5dc,0,4,0,ghost);for(const x of [-7,7])part(g,.35,4,.35,trim,x,2,0,ghost);part(g,15,.35,2.2,0xd73f35,0,4.3,0,ghost);
        for(const x of [-6,-2,2,6]){part(g,.8,1.5,.65,0xe8e9e6,x,.9,5,ghost);part(g,.5,.8,.2,0x2d5968,x,1.3,4.6,ghost);}
      }else if(type==='foodcart'){
        part(g,5.6,.18,3.6,0x626b6d,0,.95,0,ghost);part(g,5.8,.22,3.8,0xe0a54d,0,2.65,0,ghost);part(g,.18,1.6,.18,trim,-2.5,1.7,-1.5,ghost);part(g,.18,1.6,.18,trim,2.5,1.7,-1.5,ghost);part(g,5.4,.14,.18,0xd94b3f,0,1.95,1.7,ghost);part(g,.7,.7,.7,0x303a40,-1.8,.42,1.3,ghost);part(g,.7,.7,.7,0x303a40,1.8,.42,1.3,ghost);part(g,2.2,.7,.12,0xeadfc9,0,1.5,1.85,ghost);
      }else if(type==='shop'||type==='house'){
        const h=type==='shop'?5.2:6.2;part(g,def.w,h,def.d,wall,0,h/2,0,ghost);part(g,def.w+1,.65,def.d+1,roof,0,h+.25,0,ghost);
        part(g,Math.min(5,def.w*.58),2.4,.14,glass,0,1.55,def.d/2+.08,ghost);part(g,def.w*.42,2.5,.22,trim,0,1.25,def.d/2+.12,ghost);
        for(const x of [-1,1])part(g,.22,1.6,.22,trim,x*def.w*.34,1.6,def.d/2+.16,ghost);
        if(type==='house')part(g,def.w*.48,1.2,def.d*.52,roof,0,h+.9,0,ghost);else part(g,def.w*.72,.22,.65,0xd6a44e,0,h-.35,def.d/2+.3,ghost);
      }else if(type==='apartment'||type==='tower'){
        const h=type==='tower'?42:18;part(g,def.w,h,def.d,wall,0,h/2,0,ghost);part(g,def.w+1,.6,def.d+1,roof,0,h+.3,0,ghost);
        const floors=Math.floor(h/3.2),cols=type==='tower'?4:3;
        for(let f=0;f<floors;f++)for(let c=0;c<cols;c++){const x=(c-(cols-1)/2)*(def.w/(cols+1));part(g,Math.min(2.5,def.w/(cols+2)),1.35,.12,glass,x,2+f*3.15,def.d/2+.08,ghost);}
        if(type==='tower')part(g,def.w*.42,2,def.d*.42,trim,0,h+1.5,0,ghost);
      }else if(type==='hospital'||type==='police'||type==='warehouse'||type==='supermarket'||type==='autoshop'){
        const h=type==='warehouse'?8:type==='supermarket'?7:type==='autoshop'?8:10,body=type==='hospital'?0xe5e5df:type==='police'?0xdce3e8:type==='supermarket'?0xe6e4da:type==='autoshop'?0xb9c1c3:0xb8a88e,accent=type==='hospital'?0xc53e43:type==='police'?0x244b70:type==='supermarket'?0xe0b34b:type==='autoshop'?0xd85b37:0x59646a;
        part(g,def.w,h,def.d,ghost?wall:body,0,h/2,0,ghost);part(g,def.w+1,.65,def.d+1,ghost?roof:0x58636a,0,h+.3,0,ghost);
        for(const z of [-1,1])for(let x=-def.w/2+4;x<=def.w/2-3;x+=5)part(g,1.5,2.2,.16,glass,x,3.1,z*def.d/2,ghost);
        part(g,def.w*.55,1.1,.5,ghost?trim:accent,0,h-.5,def.d/2+.3,ghost);
        if(type==='hospital'){part(g,1.1,3,.2,0xffffff,0,h-.5,def.d/2+.58,ghost);part(g,3,.8,.2,0xffffff,0,h-.5,def.d/2+.58,ghost);}
        if(type==='police')part(g,3,.8,.2,0xf2f4f5,0,h-.5,def.d/2+.58,ghost);
        if(type==='warehouse')for(let x=-7;x<=7;x+=7)part(g,4,5,.25,0x59636a,x,2.8,def.d/2+.18,ghost);
        if(type==='autoshop'){part(g,def.w*.5,2.4,.25,0x313b40,0,1.5,def.d/2+.2,ghost);part(g,3,.45,.35,0xe6b84f,0,4.8,def.d/2+.4,ghost);}
      }else if(type==='parking'){
        part(g,def.w,.18,def.d,0x454b50,0,.09,0,ghost);for(let x=-7;x<=7;x+=3.5)part(g,.12,.035,13,0xe8e3cf,x,.2,0,ghost);
        for(const z of [-7,7])part(g,def.w,.12,.25,0xe6e0cf,0,.2,z,ghost);
      }else if(type==='water'){
        part(g,def.w,.18,def.d,0x267eaa,0,-.12,0,ghost);const surface=part(g,def.w,.08,def.d,0x55b9d3,0,-.015,0,ghost);if(!ghost){surface.material=new THREE.MeshPhysicalMaterial({color:0x7ac5d1,map:waterPbr(),roughness:.16,metalness:.12,clearcoat:.92,clearcoatRoughness:.08,transparent:true,opacity:.9,depthWrite:false});surface.material.needsUpdate=true;}
      }else if(type==='park'){
        part(g,def.w,.18,def.d,0x6b9854,0,.09,0,ghost);
        for(const [x,z] of [[-5,-5],[5,-5],[-5,5],[5,5]]){part(g,.7,3,.7,0x765039,x,1.5,z,ghost);const crown=new THREE.Mesh(new THREE.SphereGeometry(2.1,12,9),bmat(ghost?0x8fe5a5:0x3e8145,ghost));crown.position.set(x,4,z);g.add(crown);}
        part(g,4,.5,1.2,0x866c4d,0,.8,0,ghost);
      }else if(type==='streetlight'){part(g,.28,7,.28,0x4c555a,0,3.5,0,ghost);part(g,2.8,.2,.2,0x4c555a,1.1,6.8,0,ghost);part(g,.75,.22,.55,0xffe8b2,2.2,6.65,0,ghost);}
      else if(type==='fence'){part(g,def.w,.18,.2,0x8c8f89,0,1.1,0,ghost);for(let x=-5.5;x<=5.5;x+=1.8)part(g,.16,2,.2,0x777e7b,x,1,0,ghost);}
      const modelEntry=builderModelTemplates[type];
      if(modelEntry?.model){
        g.clear();
        const model=cloneSkinnedModel(modelEntry.model);
        model.updateMatrixWorld(true);
        const modelBounds=new THREE.Box3().setFromObject(model),modelSize=modelBounds.getSize(new THREE.Vector3());
        const targetHeight=def.height||modelEntry.height||modelSize.y;
        model.scale.set(model.scale.x*(def.w/Math.max(.001,modelSize.x)),model.scale.y*(targetHeight/Math.max(.001,modelSize.y)),model.scale.z*(def.d/Math.max(.001,modelSize.z)));
        model.updateMatrixWorld(true);
        const fittedBounds=new THREE.Box3().setFromObject(model);
        model.position.y-=fittedBounds.min.y;
        model.traverse(node=>{
          if(!node.isMesh)return;
          node.visible=true;node.castShadow=!mobileQuality;node.receiveShadow=!mobileQuality;
          if(node.material){
            const convert=m=>{const material=m.clone();if(ghost){material.transparent=true;material.opacity=.52;material.depthWrite=false;if(material.color)material.color.lerp(new THREE.Color(0x91d7ee),.28);}return material;};
            node.material=Array.isArray(node.material)?node.material.map(convert):convert(node.material);
          }
        });
        g.add(model);
      }
      const edgeGeometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-def.w/2,.14,-def.d/2),new THREE.Vector3(def.w/2,.14,-def.d/2),new THREE.Vector3(def.w/2,.14,def.d/2),new THREE.Vector3(-def.w/2,.14,def.d/2)]);
      const edge=new THREE.LineLoop(edgeGeometry,new THREE.LineBasicMaterial({color:ghost?0x7be5ff:0x263b4a,transparent:true,opacity:.72}));g.add(edge);return g;
    };
    const canPlaceBuild=target=>{
      if(!target)return false;
      const w=target.userData.width*target.scale.x,d=target.userData.depth*target.scale.z;
      const rw=Math.abs(Math.cos(target.rotation.y))*w/2+Math.abs(Math.sin(target.rotation.y))*d/2;
      const rd=Math.abs(Math.sin(target.rotation.y))*w/2+Math.abs(Math.cos(target.rotation.y))*d/2;
      if(Math.abs(target.position.x)>1260||Math.abs(target.position.z)>1260)return false;
      const isBuilding=!['road','roadSmall','roadLocal','roadMain','roadHighway','plaza','streetlight','fence','water','canal','parking'].includes(target.userData.type);
      if(isBuilding&&roadFootprintBlocked(target.position.x,target.position.z,rw,rd,0.5))return false;
      const overlaps=(x,z,bw,bd)=>Math.abs(target.position.x-x)<rw+bw/2+1.2&&Math.abs(target.position.z-z)<rd+bd/2+1.2;
      if(!['road','roadSmall','roadLocal','roadMain','roadHighway','plaza'].includes(target.userData.type)&&buildingBlockers.some(([x,z,bw,bd])=>overlaps(x,z,bw,bd)))return false;
      for(const other of placedBuilds.values()){if(other===target)continue;if(['road','roadSmall','roadLocal','roadMain','roadHighway','plaza'].includes(target.userData.type)&&['road','roadSmall','roadLocal','roadMain','roadHighway','plaza'].includes(other.userData.type))continue;if(overlaps(other.position.x,other.position.z,other.userData.width*other.scale.x,other.userData.depth*other.scale.z))return false;}
      return true;
    };
    const tintPreview=valid=>{if(!builderPreview)return;builderPreview.traverse(o=>{if(o.isMesh&&o.material?.color)o.material.color.setHex(valid?0x9bc8d8:0xef7777);});};
    const snapBuilder=v=>Math.round(v/2)*2;
    const snapRoad=v=>Math.round(v/6)*6;
    let lastRoadStamp=null,dragRoadStart=null;
    const isRoadType=type=>type==='road'||String(type||'').startsWith('road');
    const stampRoadAt=(x,z,type='road',rotation=0)=>{const def=prefabCatalog[type]||prefabCatalog.road,sx=snapRoad(x),sz=snapRoad(z),rw=Math.abs(Math.cos(rotation))*def.w/2+Math.abs(Math.sin(rotation))*def.d/2,rd=Math.abs(Math.sin(rotation))*def.w/2+Math.abs(Math.cos(rotation))*def.d/2;const exists=[...placedBuilds.values()].some(g=>isRoadType(g.userData.type)&&Math.hypot(g.position.x-sx,g.position.z-sz)<Math.min(def.w,def.d)*.38);if(exists)return false;const blocked=buildingBlockers.some(([bx,bz,bw,bd])=>Math.abs(sx-bx)<rw+bw/2+1&&Math.abs(sz-bz)<rd+bd/2+1)||[...placedBuilds.values()].some(g=>!['road','roadSmall','roadLocal','roadMain','roadHighway','plaza','water'].includes(g.userData.type)&&Math.abs(sx-g.position.x)<rw+g.userData.width*g.scale.x/2+1&&Math.abs(sz-g.position.z)<rd+g.userData.depth*g.scale.z/2+1);if(blocked){setHint('วางถนนตรงนี้ไม่ได้ เพราะทับพื้นที่อาคาร');return false;}const g=makePrefab(type,false);g.userData.buildId=nextBuildId++;g.position.set(sx,0,sz);g.rotation.y=rotation;scene.add(g);placedBuilds.set(g.userData.buildId,g);return true;};
    const builderHistory=[];let builderHistoryIndex=-1,restoringBuilderHistory=false;
    const builderSnapshot=()=>[...placedBuilds.values()].map(g=>({id:g.userData.buildId,type:g.userData.type,x:g.position.x,y:g.position.y,z:g.position.z,rotation:g.rotation.y,scale:g.scale.x}));
    const commitBuilderHistory=()=>{if(restoringBuilderHistory)return;const snap=builderSnapshot(),encoded=JSON.stringify(snap);if(builderHistoryIndex>=0&&JSON.stringify(builderHistory[builderHistoryIndex])===encoded)return;builderHistory.splice(builderHistoryIndex+1);builderHistory.push(snap);if(builderHistory.length>60)builderHistory.shift();builderHistoryIndex=builderHistory.length-1;};
    const saveBuilds=()=>{const data=builderSnapshot();try{localStorage.setItem('arty-world-buildings',JSON.stringify(data));}catch{}commitBuilderHistory();};
    const updateBuilderBlockers=()=>{const custom=[...placedBuilds.values()].filter(g=>!['road','roadSmall','roadLocal','roadMain','roadHighway','plaza','streetlight','fence','water','parking'].includes(g.userData.type)).map(g=>[g.position.x,g.position.z,g.userData.width*g.scale.x,g.userData.depth*g.scale.z]);blockers.splice(0,blockers.length,...buildingBlockers,...custom);};
    const placeSavedBuild=data=>{
      const g=makePrefab(data.type,false);g.userData.buildId=data.id||nextBuildId++;nextBuildId=Math.max(nextBuildId,g.userData.buildId+1);
      g.position.set(data.x,data.y||0,data.z);g.rotation.y=data.rotation||0;g.scale.setScalar(data.scale||1);
      if(!canPlaceBuild(g)){console.warn('[ArtyWorld] Skipped saved building on a road, canal or occupied parcel:',data.id);return false;}
      scene.add(g);placedBuilds.set(g.userData.buildId,g);return true;
    };
    try{const saved=JSON.parse(localStorage.getItem('arty-world-buildings')||'[]');if(Array.isArray(saved)){saved.slice(0,180).forEach(placeSavedBuild);if(placedBuilds.size!==Math.min(saved.length,180))saveBuilds();}}catch{}
    updateBuilderBlockers();
    commitBuilderHistory();
    const restoreBuilderHistory=direction=>{const next=builderHistoryIndex+(direction==='undo'?-1:1);if(next<0||next>=builderHistory.length)return;builderHistoryIndex=next;restoringBuilderHistory=true;for(const g of placedBuilds.values())scene.remove(g);placedBuilds.clear();nextBuildId=1;for(const item of builderHistory[next])placeSavedBuild(item);updateBuilderBlockers();try{localStorage.setItem('arty-world-buildings',JSON.stringify(builderSnapshot()));}catch{}restoringBuilderHistory=false;setHint(direction==='undo'?'ย้อนกลับการแก้ไขเมืองแล้ว':'ทำซ้ำการแก้ไขเมืองแล้ว');};
    const removePreview=()=>{if(builderPreview){scene.remove(builderPreview);builderPreview=null;}};
    const setBuilderPreview=type=>{removePreview();builderPreview=makePrefab(type,true);builderPreview.position.set(snapBuilder(player.position.x+40),0,snapBuilder(player.position.z-40));builderPreview.visible=false;scene.add(builderPreview);selectedBuild=null;tintPreview(canPlaceBuild(builderPreview));};
    const pointerWorld=e=>{const rect=host.getBoundingClientRect();builderPointer.x=((e.clientX-rect.left)/rect.width)*2-1;builderPointer.y=-((e.clientY-rect.top)/rect.height)*2+1;builderRaycaster.setFromCamera(builderPointer,camera);return builderRaycaster.ray.intersectPlane(builderGround,builderHit)?builderHit.clone():null;};
    const onBuilderMode=e=>{builderActive=!!e.detail?.active;builderDragging=false;builderGrid.visible=builderActive;if(!builderActive){removePreview();selectedBuild=null;builderTopDown=false;}};
    const onBuilderView=e=>{builderTopDown=!!e.detail?.topDown;};
    const onBuilderResetView=()=>{builderPanOffset.set(0,0);builderCameraHeight=105;};
    const onBuilderZoom=e=>{if(!builderActive)return;builderCameraHeight=THREE.MathUtils.clamp(builderCameraHeight+(Number(e.detail?.delta)||0),42,220);};
    const onBuilderKey=e=>{if(!builderActive||!(e.ctrlKey||e.metaKey))return;const key=e.key.toLowerCase();if(key==='z'){e.preventDefault();restoreBuilderHistory(e.shiftKey?'redo':'undo');}else if(key==='y'){e.preventDefault();restoreBuilderHistory('redo');}};
    window.addEventListener('game-builder-zoom',onBuilderZoom);window.addEventListener('keydown',onBuilderKey);
    const onBuilderSelect=e=>{if(builderActive)setBuilderPreview(e.detail?.type||'shop');};
    const onBuilderTransform=e=>{if(!builderActive)return;const target=selectedBuild||builderPreview;if(!target)return;const oldRotation=target.rotation.y,oldScale=target.scale.x;const action=e.detail?.action;if(action==='rotate')target.rotation.y+=Math.PI/12;if(action==='rotate90')target.rotation.y+=Math.PI/2;if(action==='scale'){const n=THREE.MathUtils.clamp(target.scale.x+(e.detail.delta||.1),.5,2.5);target.scale.setScalar(n);}if(action==='raise')target.position.y=Math.min(40,target.position.y+2);if(action==='lower')target.position.y=Math.max(0,target.position.y-2);if(selectedBuild&&(action==='rotate'||action==='rotate90'||action==='scale'||action==='raise'||action==='lower')){if(!canPlaceBuild(selectedBuild)){target.rotation.y=oldRotation;target.scale.setScalar(oldScale);setHint('ปรับขนาดหรือหมุนไม่ได้ เพราะพื้นที่ไม่พอ');}saveBuilds();updateBuilderBlockers();}if(action==='duplicate'&&selectedBuild){const copy=makePrefab(selectedBuild.userData.type,false);copy.position.copy(selectedBuild.position);copy.position.x+=Math.max(4,selectedBuild.userData.width*.6);copy.rotation.copy(selectedBuild.rotation);copy.scale.copy(selectedBuild.scale);if(canPlaceBuild(copy)){copy.userData.buildId=nextBuildId++;scene.add(copy);placedBuilds.set(copy.userData.buildId,copy);selectedBuild=copy;saveBuilds();updateBuilderBlockers();}else setHint('ไม่มีพื้นที่ว่างสำหรับทำสำเนา');}if(action==='delete'&&selectedBuild){scene.remove(selectedBuild);placedBuilds.delete(selectedBuild.userData.buildId);selectedBuild=null;saveBuilds();updateBuilderBlockers();}if(action==='save')saveBuilds();};
    const onBuilderDown=e=>{if(!builderActive)return;if(e.pointerType==='touch'){builderPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(builderTopDown&&builderPointers.size>=2){const pts=[...builderPointers.values()];builderPanDragging=true;builderPanLast={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2};builderPinchDistance=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);e.preventDefault();e.stopPropagation();host.setPointerCapture?.(e.pointerId);return;}}if(builderTopDown&&e.button===2){e.preventDefault();e.stopPropagation();builderPanDragging=true;builderPanLast={x:e.clientX,y:e.clientY};host.setPointerCapture?.(e.pointerId);return;}if(e.button!==0)return;const p=pointerWorld(e);if(!p)return;e.preventDefault();e.stopPropagation();host.setPointerCapture?.(e.pointerId);const hit=builderRaycaster.intersectObjects([...placedBuilds.values()],true)[0];if(hit){let root=hit.object;while(root.parent&&!root.userData.builderObject)root=root.parent;if(root.userData.builderObject){selectedBuild=root;removePreview();builderDragging=true;selectedBuild.userData.dragOrigin={x:selectedBuild.position.x,z:selectedBuild.position.z};selectedBuild.userData.dragOffset={x:selectedBuild.position.x-p.x,z:selectedBuild.position.z-p.z};return;}}if(!builderPreview)return;builderPreview.visible=true;builderDragging=true;lastRoadStamp=null;if(isRoadType(builderPreview.userData.type)){dragRoadStart={x:snapRoad(p.x),z:snapRoad(p.z)};builderPreview.position.set(dragRoadStart.x,0,dragRoadStart.z);stampRoadAt(p.x,p.z,builderPreview.userData.type,0);lastRoadStamp={x:snapRoad(p.x),z:snapRoad(p.z)};}else builderPreview.position.set(snapBuilder(p.x),0,snapBuilder(p.z));tintPreview(canPlaceBuild(builderPreview));};
    const onBuilderMove=e=>{if(!builderActive)return;if(e.pointerType==='touch'&&builderPointers.has(e.pointerId))builderPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(builderPanDragging&&builderPanLast){const pts=[...builderPointers.values()];if(pts.length>=2){const center={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2},distanceNow=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);const dx=center.x-builderPanLast.x,dy=center.y-builderPanLast.y;builderPanOffset.x-=dx*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;builderPanOffset.y+=dy*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;if(builderPinchDistance>0&&distanceNow>0){builderCameraHeight=THREE.MathUtils.clamp(builderCameraHeight+(builderPinchDistance-distanceNow)*.16,42,220);builderPinchDistance=distanceNow;}builderPanLast=center;}else{const dx=e.clientX-builderPanLast.x,dy=e.clientY-builderPanLast.y;builderPanOffset.x-=dx*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;builderPanOffset.y+=dy*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;builderPanLast={x:e.clientX,y:e.clientY};}return;}if(!builderDragging)return;const p=pointerWorld(e);if(!p)return;e.preventDefault();e.stopPropagation();const target=selectedBuild||builderPreview;if(!target)return;const off=target.userData.dragOffset||{x:0,z:0};if(!selectedBuild&&isRoadType(target.userData.type)){const rx=snapRoad(p.x),rz=snapRoad(p.z),dx=rx-(dragRoadStart?.x??rx),dz=rz-(dragRoadStart?.z??rz),rotation=Math.abs(dx)+Math.abs(dz)>.1?Math.atan2(-dz,dx):0;target.position.set(rx,0,rz);target.rotation.y=rotation;if(!lastRoadStamp||Math.hypot(rx-lastRoadStamp.x,rz-lastRoadStamp.z)>=Math.max(5,(prefabCatalog[target.userData.type]?.w||12)*.62)){stampRoadAt(rx,rz,target.userData.type,rotation);lastRoadStamp={x:rx,z:rz};}}else target.position.set(snapBuilder(p.x+off.x),target.position.y,snapBuilder(p.z+off.z));if(builderPreview)tintPreview(canPlaceBuild(builderPreview));};
    const onBuilderUp=e=>{if(e.pointerType==='touch')builderPointers.delete(e.pointerId);if(builderPanDragging){if(builderPointers.size<2){builderPanDragging=false;builderPanLast=null;builderPinchDistance=0;builderDragging=false;}return;}if(!builderActive||!builderDragging)return;e.preventDefault();e.stopPropagation();builderDragging=false;if(selectedBuild){if(!canPlaceBuild(selectedBuild)){const old=selectedBuild.userData.dragOrigin||{x:selectedBuild.position.x,z:selectedBuild.position.z};selectedBuild.position.set(old.x,0,old.z);setHint('ตำแหน่งนี้ชนกับสิ่งก่อสร้างอื่น กรุณาเลือกพื้นที่ว่าง');}delete selectedBuild.userData.dragOffset;delete selectedBuild.userData.dragOrigin;saveBuilds();updateBuilderBlockers();return;}if(builderPreview){if(isRoadType(builderPreview.userData.type)){stampRoadAt(builderPreview.position.x,builderPreview.position.z,builderPreview.userData.type,builderPreview.rotation.y);scene.remove(builderPreview);builderPreview=null;selectedBuild=null;saveBuilds();updateBuilderBlockers();lastRoadStamp=null;dragRoadStart=null;return;}if(!canPlaceBuild(builderPreview)){setHint('พื้นที่นี้มีสิ่งก่อสร้างอยู่แล้ว กรุณาวางบนพื้นที่ว่าง');return;}const preview=builderPreview;const g=makePrefab(preview.userData.type,false);g.position.copy(preview.position);g.rotation.copy(preview.rotation);g.scale.copy(preview.scale);scene.remove(preview);builderPreview=null;g.userData.buildId=nextBuildId++;scene.add(g);placedBuilds.set(g.userData.buildId,g);selectedBuild=g;saveBuilds();updateBuilderBlockers();}};
    const onBuilderClear=()=>{if(!builderActive)return;placedBuilds.forEach(g=>scene.remove(g));placedBuilds.clear();selectedBuild=null;saveBuilds();updateBuilderBlockers();};
    const onBuilderExport=()=>{if(!builderActive)return;const payload={format:'arty-world-map',version:1,buildings:[...placedBuilds.values()].map(g=>({id:g.userData.buildId,type:g.userData.type,x:g.position.x,y:g.position.y,z:g.position.z,rotation:g.rotation.y,scale:g.scale.x}))};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='arty-world-map.json';a.click();URL.revokeObjectURL(url);setHint('ส่งออกแผนที่เป็นไฟล์ JSON แล้ว');};
    const onBuilderImport=e=>{if(!builderActive)return;const data=e.detail?.buildings;if(!Array.isArray(data))return;placedBuilds.forEach(g=>scene.remove(g));placedBuilds.clear();nextBuildId=1;data.slice(0,500).forEach(item=>{if(prefabCatalog[item.type]&&Number.isFinite(item.x)&&Number.isFinite(item.z))placeSavedBuild(item);});saveBuilds();updateBuilderBlockers();setHint('นำเข้าแผนที่เรียบร้อยแล้ว');};
    const onBuilderContextMenu=e=>{if(builderActive&&builderTopDown)e.preventDefault();};
    const onBuilderWheel=e=>{if(!builderActive||!builderTopDown)return;e.preventDefault();builderCameraHeight=THREE.MathUtils.clamp(builderCameraHeight+Math.sign(e.deltaY)*8,42,220);};
    host.addEventListener('pointerdown',onBuilderDown);host.addEventListener('pointermove',onBuilderMove);host.addEventListener('pointerup',onBuilderUp);host.addEventListener('pointercancel',onBuilderUp);host.addEventListener('contextmenu',onBuilderContextMenu);host.addEventListener('wheel',onBuilderWheel,{passive:false});
    const onBuilderUndo=()=>restoreBuilderHistory('undo'),onBuilderRedo=()=>restoreBuilderHistory('redo');window.addEventListener('game-builder-undo',onBuilderUndo);window.addEventListener('game-builder-redo',onBuilderRedo);window.addEventListener('game-builder-mode',onBuilderMode);window.addEventListener('game-builder-view',onBuilderView);window.addEventListener('game-builder-reset-view',onBuilderResetView);window.addEventListener('game-builder-select',onBuilderSelect);window.addEventListener('game-builder-transform',onBuilderTransform);window.addEventListener('game-builder-clear',onBuilderClear);window.addEventListener('game-builder-export',onBuilderExport);window.addEventListener('game-builder-import',onBuilderImport);

    // Mobile/narrow viewport scene budget: retain the nearby playable block and
    // fade distant static dressing out of the draw list. Vehicles, pedestrians,
    // hero, road network and active mission props remain live.
    const mobileStaticLodMeshes=[];
    if(mobileQuality){
      const protectedRoots=[player,motorcycle,driveCar,missionMarker];
      const protectedGroups=[...traffic.map(v=>v.mesh),...pedestrians.map(p=>p.mesh)];
      const belongsToProtectedRoot=node=>{
        let current=node;
        while(current&&current!==scene){
          if(protectedRoots.includes(current)||protectedGroups.includes(current)||current.userData?.builderObject)return true;
          current=current.parent;
        }
        return false;
      };
      scene.traverse(node=>{
        if(!node.isMesh||!node.geometry||belongsToProtectedRoot(node)||node.userData.assetLodDistance)return;
        if(node.userData.keepMobileVisible||node.userData.dynamicEffect)return;
        node.userData.artyMobileBaseVisible=node.visible;
        mobileStaticLodMeshes.push(node);
      });
    }
    const mobileStaticLodPosition=new THREE.Vector3();
    const cameraTarget=new THREE.Vector3();
    // Start the TPS camera at a valid gameplay pose before the first WebGL frame.
    // This avoids rendering several frames from the origin while the camera eases into place.
    let cameraInitialized=false;
    let yaw=0, pitch=0.22, cameraRecoil=0, frame=0, previous=performance.now(), animation=0;
    const onCameraRecoil=e=>{cameraRecoil=Math.min(.12,cameraRecoil+THREE.MathUtils.clamp(Number(e.detail?.amount)||.035,0,.08));};
    window.addEventListener('game-camera-recoil',onCameraRecoil);
    const onCameraDrag=(event)=>{yaw-=event.detail.dx*0.006;pitch=THREE.MathUtils.clamp(pitch-event.detail.dy*0.004,-0.12,0.72);};
    window.addEventListener('game-camera-drag',onCameraDrag);
    const onToggleVehicle=()=>{
      if(drivingRef.current){
        input.current.brake=false;input.current.gas=false;input.current.back=false;input.current.forward=false;
        window.dispatchEvent(new CustomEvent('game-vehicle-state',{detail:{driving:false}}));
        drivingRef.current=false;
        if(activeVehicle==='bike'){bikeVelocity=0;player.position.set(motorcycle.position.x+1.35,.02,motorcycle.position.z);player.rotation.y=motorcycle.rotation.y;motorcycle.rotation.z=0;bikeHandlebar.rotation.y=0;setHint('ลงจากมอเตอร์ไซค์แล้ว');}
        else{carVelocity=0;setVehicleDoorState(driveCar,true);driveCar.userData.doorCloseAt=performance.now()+720;player.visible=true;player.position.set(driveCar.position.x+2.1,.02,driveCar.position.z);player.rotation.y=driveCar.rotation.y;driveCar.rotation.z=0;setHint('เปิดประตูและลงจากรถยนต์แล้ว');}
        return;
      }
      const bd=Math.hypot(player.position.x-motorcycle.position.x,player.position.z-motorcycle.position.z),cd=Math.hypot(player.position.x-driveCar.position.x,player.position.z-driveCar.position.z);
      const trafficCandidate=traffic.filter(t=>!t.hijacked).map(t=>({entry:t,distance:Math.hypot(player.position.x-t.mesh.position.x,player.position.z-t.mesh.position.z)})).sort((a,b)=>a.distance-b.distance)[0];
      if(Math.min(bd,cd,trafficCandidate?.distance??Infinity)>5.5){setHint('เดินเข้าใกล้รถหรือมอเตอร์ไซค์ก่อนเพื่อขึ้นขับ');return;}
      if(trafficCandidate&&trafficCandidate.distance<Math.min(bd,cd)){driveCar=trafficCandidate.entry.mesh;reactToTrafficThreat(trafficCandidate.entry,true);trafficCandidate.entry.hijacked=true;trafficCandidate.entry.currentSpeed=0;trafficCandidate.entry.speed=0;setHint('กำลังแย่งชิงรถ • คนขับกำลังหนี');}
      activeVehicle=bd<Math.min(cd,trafficCandidate?.distance??Infinity)?'bike':'car';drivingRef.current=true;input.current.brake=false;input.current.gas=false;input.current.back=false;input.current.forward=false;bikeVelocity=0;carVelocity=0;if(activeVehicle==='car'){player.visible=false;const playerDriver=driveCar.userData.occupants?.find(npc=>npc.userData.isDriver);if(playerDriver)playerDriver.visible=false;setVehicleDoorState(driveCar,true);}
      window.dispatchEvent(new CustomEvent('game-vehicle-state',{detail:{driving:true,vehicle:activeVehicle==='bike'?'มอเตอร์ไซค์':'รถยนต์',kind:activeVehicle,fuel:currentFuel(),condition:currentCondition()}}));
      if(activeVehicle==='car'){driveCar.userData.doorCloseAt=performance.now()+720;window.dispatchEvent(new CustomEvent('game-play-animation',{detail:{key:'interact',once:true}}));}
      setHint(activeVehicle==='bike'?'ขึ้นขี่มอเตอร์ไซค์แล้ว • จอยซ้ายลากเลี้ยว/ถอย • GAS เร่ง • BRAKE เบรก':'เปิดประตูและขึ้นรถยนต์แล้ว • GAS เร่ง • BRAKE เบรก');
    };
    window.addEventListener('game-toggle-vehicle',onToggleVehicle);
    const assetWorldPosition=new THREE.Vector3();
    let missionDestination=null;
    const missionMarker=new THREE.Group();
    const markerRing=new THREE.Mesh(new THREE.TorusGeometry(5,.35,8,36),new THREE.MeshBasicMaterial({color:0xffd45e}));markerRing.rotation.x=Math.PI/2;markerRing.position.y=.25;missionMarker.add(markerRing);
    const markerBeam=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,9,8),new THREE.MeshBasicMaterial({color:0xffd45e,transparent:true,opacity:.48}));markerBeam.position.y=5;missionMarker.add(markerBeam);missionMarker.visible=false;scene.add(missionMarker);
    const onStartMission=e=>{missionDestination={x:e.detail.x,z:e.detail.z};missionMarker.position.set(e.detail.x,0,e.detail.z);missionMarker.visible=true;};
    window.addEventListener('game-start-mission',onStartMission);
    // Lightweight mobile combat VFX: short muzzle flash, sparks and grenade/molotov blast.
    const combatFx=[];
    const fxMaterial=(color,emissive=color)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending});
    const spawnCombatBurst=(kind,position)=>{
      const center=new THREE.Vector3(position.x,position.y??.9,position.z);
      const duration=kind==='muzzle'?0.17:kind==='bottle'?0.48:kind==='flashbang'?.72:1.05;
      const radius=kind==='muzzle'?.32:kind==='bottle'?2.8:kind==='flashbang'?8:kind==='molotov'?6.5:5.2;
      const color=kind==='muzzle'?0xffe49a:kind==='molotov'?0xff6a1a:kind==='bottle'?0x9eeeff:kind==='flashbang'?0xeaf7ff:0xffb34d;
      const glow=new THREE.Mesh(new THREE.SphereGeometry(kind==='muzzle'?.2:.55,12,8),fxMaterial(color));
      glow.position.copy(center);scene.add(glow);
      const light=new THREE.PointLight(color,kind==='muzzle'?4:kind==='bottle'?7:kind==='flashbang'?18:12,radius*2,2);
      light.position.copy(center);scene.add(light);
      const sparks=[];
      const count=kind==='muzzle'?8:kind==='bottle'?12:24;
      for(let i=0;i<count;i++){
        const shardGeometry=kind==='bottle'?new THREE.TetrahedronGeometry(.085,0):new THREE.SphereGeometry(kind==='muzzle'?.025:.055,6,5);
        const mesh=new THREE.Mesh(shardGeometry,fxMaterial(i%3===0?0xffe9a4:color));
        mesh.position.copy(center);
        const angle=(i/count)*Math.PI*2,spread=kind==='muzzle'?.7:2.1;
        sparks.push({mesh,v:new THREE.Vector3(Math.cos(angle)*spread*(.45+Math.random()),.5+Math.random()*2,Math.sin(angle)*spread*(.45+Math.random()))});
        scene.add(mesh);
      }
      combatFx.push({kind,glow,light,sparks,life:duration,duration,center,radius});
    };
    let gunAudioContext=null,gunNoiseBuffer=null;
    const playGunshotSound=()=>{
      try{
        const AudioContextClass=window.AudioContext||window.webkitAudioContext;
        if(!AudioContextClass)return;
        gunAudioContext??=new AudioContextClass();
        const ctx=gunAudioContext;
        if(ctx.state==='suspended')ctx.resume().catch(()=>{});
        if(!gunNoiseBuffer){
          const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.22),ctx.sampleRate);
          const data=buffer.getChannelData(0);
          for(let i=0;i<data.length;i++){const fade=1-i/data.length;data[i]=(Math.random()*2-1)*fade*fade;}
          gunNoiseBuffer=buffer;
        }
        const now=ctx.currentTime;
        const noise=ctx.createBufferSource();noise.buffer=gunNoiseBuffer;
        const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(2600,now);filter.frequency.exponentialRampToValueAtTime(320,now+.16);
        const gain=ctx.createGain();gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.62,now+.004);gain.gain.exponentialRampToValueAtTime(.0001,now+.2);
        noise.connect(filter);filter.connect(gain);gain.connect(ctx.destination);noise.start(now);noise.stop(now+.22);
        const thump=ctx.createOscillator(),thumpGain=ctx.createGain();thump.type='triangle';thump.frequency.setValueAtTime(115,now);thump.frequency.exponentialRampToValueAtTime(42,now+.11);
        thumpGain.gain.setValueAtTime(.0001,now);thumpGain.gain.exponentialRampToValueAtTime(.34,now+.003);thumpGain.gain.exponentialRampToValueAtTime(.0001,now+.13);
        thump.connect(thumpGain);thumpGain.connect(ctx.destination);thump.start(now);thump.stop(now+.14);
      }catch(error){console.debug('[ArtyWorld] gun audio unavailable',error);}
    };
    const onCombatShot=e=>{
      const p=player.getWorldPosition(new THREE.Vector3());
      const forward=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));
      const muzzle={x:p.x+forward.x*.88,y:p.y+1.32,z:p.z+forward.z*.88};
      spawnCombatBurst('muzzle',muzzle);
      playGunshotSound();
      window.dispatchEvent(new CustomEvent('game-camera-recoil',{detail:{amount:.035,duration:95}}));
    };
    const onCombatExplosion=e=>{
      const d=e.detail||{},p=d.position||{};
      const kind=d.kind==='molotov'?'molotov':d.kind==='bottle'?'bottle':d.kind==='flashbang'?'flashbang':'grenade';
      spawnCombatBurst(kind,{x:Number(p.x??player.position.x)||0,y:Number(p.y??.25)||.25,z:Number(p.z??player.position.z)||0});
    };
    window.addEventListener('game-weapon-shot',onCombatShot);
    window.addEventListener('game-grenade-explode',onCombatExplosion);
    window.addEventListener('game-molotov-explode',onCombatExplosion);
    window.addEventListener('game-bottle-break',onCombatExplosion);
    const thrownObjects=[];
    const onThrowObject=e=>{
      const weapon=String(e.detail?.weapon||'bottle');
      const origin=player.getWorldPosition(new THREE.Vector3());
      const forward=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));
      const throwableKind=resolveThrowableKind(weapon);
      const isChair=throwableKind==='chair';
      const object=isChair?makeFoldingChair():new THREE.Group();
      const glass=mat(throwableKind==='molotov'?0x6b9a4c:throwableKind==='bottle'?0x8fc7d4:0x555d61,.28,.18);
      if(!isChair){
        if(throwableKind==='rock'){
          object.add(new THREE.Mesh(new THREE.DodecahedronGeometry(.22,1),mat(0x777b79,.96)));
        }else if(throwableKind==='grenade'||throwableKind==='flashbang'){
          const shell=mat(throwableKind==='flashbang'?0xd9dfe2:0x46564a,.48,.42);
          const body=new THREE.Mesh(new THREE.SphereGeometry(.19,14,10),shell);object.add(body);
          for(let band=0;band<3;band++){const rib=new THREE.Mesh(new THREE.TorusGeometry(.16,.018,6,18),mat(throwableKind==='flashbang'?0x89949a:0x26352d,.62,.3));rib.rotation.x=Math.PI/2;rib.position.y=(band-1)*.075;object.add(rib);}
          const cap=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.11,8),mat(0x7b8586,.45,.55));cap.position.y=.2;object.add(cap);
        }else{
          const bottle=new THREE.Mesh(new THREE.CylinderGeometry(.105,.14,.48,10),glass);bottle.rotation.x=Math.PI/2;object.add(bottle);
          const neck=new THREE.Mesh(new THREE.CylinderGeometry(.045,.06,.16,8),glass);neck.position.z=.28;neck.rotation.x=Math.PI/2;object.add(neck);
          if(throwableKind==='molotov'){const wick=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),new THREE.MeshBasicMaterial({color:0xffa23a}));wick.position.z=.38;object.add(wick);}
        }
      }
      if(isChair)syncHeroHeldChair(false);
      heroThrowMotion={active:true,elapsed:0};
      object.scale.setScalar(isChair?.72:1);
      const releaseAt=.18;
      const hasHand=!!heroRightHandBone;
      if(hasHand){
        // Keep the prop attached to the actual right hand during the wind-up.
        // Detach it at the release beat so the visible hand action and projectile agree.
        heroRightHandBone.add(object);
        object.position.set(.025,-.075,.045);
        object.rotation.set(isChair?.12:Math.PI/2,0,isChair?-.18:0);
        object.updateMatrixWorld(true);
      }else{
        object.position.copy(origin).addScaledVector(forward,.85);object.position.y+=1.25;
        object.rotation.y=player.rotation.y;scene.add(object);
      }
      thrownObjects.push({object,weapon,throwableKind,velocity:forward.multiplyScalar(isChair?12:15).add(new THREE.Vector3(0,isChair?7:8,0)),life:3.2,elapsed:0,releaseAt,launched:!hasHand});
      playHeroAction?.('throw',true);
    };
    window.addEventListener('game-player-throw',onThrowObject);
    const clock=new THREE.Clock();
    try{window.__artyWorldTimeOffset=Number(localStorage.getItem('arty-world-time-offset'))||Number(window.__artyWorldTimeOffset)||0;}catch{}
    const hemiScene=scene;
    const keyMap={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'sprint',ShiftRight:'sprint',Space:'jump'};
    // Keyboard E mirrors the on-screen GTA-style interaction button. Ignore key-repeat
    // so holding E cannot rapidly enter/exit the vehicle in successive frames.
    const onKey=(e,down)=>{
      if(!down||e.repeat)return;
      if(e.code==='KeyE'){window.dispatchEvent(new Event('game-toggle-vehicle'));e.preventDefault();return;}
      if(e.code==='KeyT'){
        const nearCar=Math.hypot(player.position.x-driveCar.position.x,player.position.z-driveCar.position.z)<=5.5;
        if(activeVehicle==='car'&&drivingRef.current||nearCar){
          if(driveCar.userData.hoodHinge){const opened=!driveCar.userData.hoodOpen;driveCar.userData.hoodOpen=opened;driveCar.userData.hoodHinge.rotation.x=opened?.82:0;setHint(opened?'เปิดฝากระโปรงรถแล้ว':'ปิดฝากระโปรงรถแล้ว');}
        }else setHint('เข้าใกล้รถยนต์เพื่อเปิดฝากระโปรง');
        e.preventDefault();return;
      }
      if(e.code==='Space'&&drivingRef.current){input.current.brake=down;e.preventDefault();return;}const k=keyMap[e.code];if(k){input.current[k]=down;e.preventDefault();}
    };
    const onAnalogMove=e=>{const d=e.detail||{};touch.current.x=THREE.MathUtils.clamp(Number(d.x)||0,-1,1);touch.current.y=THREE.MathUtils.clamp(Number(d.y)||0,-1,1);};
    const clearAnalogMove=()=>{touch.current.x=0;touch.current.y=0;};
    const kd=e=>onKey(e,true), ku=e=>onKey(e,false);
    window.addEventListener('game-analog-move',onAnalogMove);
    window.addEventListener('keydown',kd); window.addEventListener('keyup',ku);
    // Recover the live Three.js view after the preview tab is backgrounded or restored.
    let contextLostPanel=null;
    const onContextLost=(event)=>{
      event.preventDefault();
      if(!contextLostPanel){
        contextLostPanel=document.createElement('div');
        contextLostPanel.className='game-runtime-error';
        contextLostPanel.textContent='กำลังกู้คืนกราฟิก 3D...';
        host.appendChild(contextLostPanel);
      }
    };
    const onContextRestored=()=>{
      try{
        renderer.resetState();
        const w=host.clientWidth||window.innerWidth||1,h=host.clientHeight||window.innerHeight||1;
        camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);
        previous=performance.now();
        if(contextLostPanel&&host.contains(contextLostPanel))host.removeChild(contextLostPanel);
        contextLostPanel=null;
        renderer.render(scene,camera);
      }catch(error){
        if(contextLostPanel)contextLostPanel.textContent='กู้คืนกราฟิกไม่สำเร็จ กรุณาเข้าเกมใหม่';
      }
    };
    const onVisibilityResume=()=>{
      if(document.visibilityState!=='visible')return;
      previous=performance.now();
      const w=host.clientWidth||window.innerWidth||1,h=host.clientHeight||window.innerHeight||1;
      camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);
      try{renderer.render(scene,camera);}catch(error){}
    };
    renderer.domElement.addEventListener('webglcontextlost',onContextLost,false);
    renderer.domElement.addEventListener('webglcontextrestored',onContextRestored,false);
    document.addEventListener('visibilitychange',onVisibilityResume);
    window.addEventListener('pageshow',onVisibilityResume);
    const onResize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};
    const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(onResize):null; if(ro)ro.observe(host);else window.addEventListener('resize',onResize);

    let lastInteractionMarker='';
    let idleVariationElapsed=0,idleVariationRemaining=0,idleVariationIndex=0,idleVariationCurrent='idleRelaxed';
    const animate=()=>{
      frame=requestAnimationFrame(animate);
      const now=performance.now(), dt=Math.min((now-previous)/1000,.04); previous=now;
      adaptiveFrameCount++;
      if(now-adaptiveSampleAt>=2000){
        const measuredFps=adaptiveFrameCount*1000/(now-adaptiveSampleAt);
        adaptiveFrameCount=0;adaptiveSampleAt=now;
        // Adaptive frame pacing also applies to manual High: keep detailed assets,
        // but lower render resolution and temporarily pause expensive shadows if needed.
        const ceiling=adaptivePixelCeiling();
        if(measuredFps<25){
          adaptivePixelRatio=Math.max(adaptivePixelFloor,adaptivePixelRatio*.88);
          if(!adaptiveShadowsReduced&&renderer.shadowMap.enabled){
            renderer.shadowMap.enabled=false;sun.castShadow=false;adaptiveShadowsReduced=true;
          }
        }else if(measuredFps>48){
          adaptivePixelRatio=Math.min(ceiling,adaptivePixelRatio+.035);
          if(adaptiveShadowsReduced&&graphicsProfiles[activeGraphicsTier].shadows){
            renderer.shadowMap.enabled=true;sun.castShadow=true;sun.shadow.needsUpdate=true;adaptiveShadowsReduced=false;
          }
        }
        if(Math.abs(renderer.getPixelRatio()-adaptivePixelRatio)>.015){
          renderer.setPixelRatio(adaptivePixelRatio);
          renderer.setSize(host.clientWidth||window.innerWidth||1,host.clientHeight||window.innerHeight||1);
        }
      }
      heroAdditiveBoneBase.forEach((base,bone)=>bone.quaternion.copy(base));
      heroAdditiveBoneBase.clear();
      modelMixers.forEach(mixer=>mixer.update(dt));
      // Snapshot the mixer-authored pose; procedural combat/aim offsets are layered on top and restored next frame.
      if(heroModel)heroModel.traverse(node=>{if(node.isBone)heroAdditiveBoneBase.set(node,node.quaternion.clone());});
      // Apply a restrained additive shoulder/elbow layer after the mixer so it
      // complements the authored aim clip without replacing its hand/weapon pose.
      const crouchWalkRequested=heroCovering&&window.__artyHeroLocomotionState?.requested==='walkCrouched';
      const crouchWalkPose=getCrouchedWalkPose(crouchWalkRequested,0.65);
      if(heroCoverBones&&crouchWalkPose.active){
        const bend=(bone,angle)=>{if(bone)bone.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(angle,0,0,'XYZ')));};
        bend(heroCoverBones.hips,crouchWalkPose.hips);bend(heroCoverBones.leftThigh,crouchWalkPose.leftThigh);bend(heroCoverBones.rightThigh,crouchWalkPose.rightThigh);bend(heroCoverBones.leftShin,crouchWalkPose.leftShin);bend(heroCoverBones.rightShin,crouchWalkPose.rightShin);
      }
      if(heroAimBones){
        const aimPose=getTwoHandAimPose(!!window.__artyHeroAiming&&!heroThrowMotion.active&&!heroJamMotion.active&&!heroPunchMotion.active&&!heroFireMotion.active);
        const applyAim=(bone,offset)=>{
          if(!aimPose.active)return;
          const delta=new THREE.Quaternion().setFromEuler(new THREE.Euler(offset.x,offset.y,offset.z,'XYZ'));
          const target=bone.quaternion.clone().multiply(delta);
          bone.quaternion.slerp(target,Math.min(1,dt*12));
        };
        applyAim(heroAimBones.rightUpper,aimPose.rightUpper);
        applyAim(heroAimBones.rightFore,aimPose.rightFore);
        applyAim(heroAimBones.leftUpper,aimPose.leftUpper);
        applyAim(heroAimBones.leftFore,aimPose.leftFore);
      }
      if(heroThrowMotion.active){
        heroThrowMotion.elapsed+=dt;
        const pose=getChairThrowPose(heroThrowMotion.elapsed);
        if(heroThrowBones&&pose.active){
          const upperOffset=new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.upperX,0,pose.upperZ,'XYZ'));
          const foreOffset=new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.foreX,0,.08*pose.release,'XYZ'));
          heroThrowBones.upper.quaternion.copy(heroThrowBones.upperRest).multiply(upperOffset);
          heroThrowBones.fore.quaternion.copy(heroThrowBones.foreRest).multiply(foreOffset);
        }else if(!pose.active){
          if(heroThrowBones){heroThrowBones.upper.quaternion.copy(heroThrowBones.upperRest);heroThrowBones.fore.quaternion.copy(heroThrowBones.foreRest);}
          heroThrowMotion.active=false;
        }
      }
      if(heroJamMotion.active){
        heroJamMotion.elapsed+=dt;const pose=getWeaponJamPose(heroJamMotion.elapsed);
        if(heroThrowBones&&pose.active){
          const upperOffset=new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.upperX,0,pose.upperZ,'XYZ'));
          const foreOffset=new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.foreX,0,pose.foreZ,'XYZ'));
          heroThrowBones.upper.quaternion.copy(heroThrowBones.upperRest).multiply(upperOffset);
          heroThrowBones.fore.quaternion.copy(heroThrowBones.foreRest).multiply(foreOffset);
        }else if(!pose.active){
          if(heroThrowBones){heroThrowBones.upper.quaternion.copy(heroThrowBones.upperRest);heroThrowBones.fore.quaternion.copy(heroThrowBones.foreRest);}
          heroJamMotion.active=false;
        }
      }
      if(heroPunchMotion.active){
        heroPunchMotion.elapsed+=dt;const pose=getPunchPose(heroPunchMotion.elapsed,heroPunchMotion.side,heroPunchMotion.hook);
        if(heroPunchBones&&pose.active){const apply=(bone,x,z=0)=>{bone.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x,0,z,'XYZ')));};apply(heroPunchBones.leftUpper,pose.leftUpper,pose.leftShoulderZ||0);apply(heroPunchBones.leftFore,pose.leftFore);apply(heroPunchBones.rightUpper,pose.rightUpper,pose.rightShoulderZ||0);apply(heroPunchBones.rightFore,pose.rightFore);}
        else if(!pose.active)heroPunchMotion.active=false;
      }
      if(heroFireMotion.active){
        heroFireMotion.elapsed+=dt;const pose=getFirearmPose(heroFireMotion.kind,heroFireMotion.elapsed);
        if(heroAimBones&&pose.active){const apply=(bone,x)=>bone.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x,0,0,'XYZ')));apply(heroAimBones.rightUpper,pose.rightUpper);apply(heroAimBones.rightFore,pose.rightFore);apply(heroAimBones.leftUpper,pose.leftUpper);apply(heroAimBones.leftFore,pose.leftFore);}
        else if(!pose.active)heroFireMotion.active=false;
      }
      if(heroKickMotion.active){
        heroKickMotion.elapsed+=dt;const pose=getKickPose(heroKickMotion.elapsed,heroKickMotion.side||'right');
        if(heroKickBones&&pose.active){
          const activeLeg=heroKickBones[pose.side]||heroKickBones.right;
          const thighOffset=new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.thighX,0,0,'XYZ'));
          const shinOffset=new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.shinX,0,0,'XYZ'));
          activeLeg.thigh.quaternion.copy(activeLeg.thighRest).multiply(thighOffset);
          activeLeg.shin.quaternion.copy(activeLeg.shinRest).multiply(shinOffset);
        }else if(!pose.active){
          if(heroKickBones)Object.values(heroKickBones).forEach(leg=>{leg.thigh.quaternion.copy(leg.thighRest);leg.shin.quaternion.copy(leg.shinRest);});
          heroKickMotion.active=false;
        }
      }
      // Stream small CC0 city props only when their district is approaching the player.
      if(frame%30===0&&distanceLoadQueue.length){
        const px=player.position.x,pz=player.position.z;
        distanceLoadQueue.forEach(item=>{
          if(item.requested)return;
          const rangeSq=item.radius*item.radius;
          if(item.placements.some(point=>{const dx=point.x-px,dz=point.z-pz;return dx*dx+dz*dz<=rangeSq;}))item.requestLoad();
        });
      }
      for(let i=thrownObjects.length-1;i>=0;i--){
        const item=thrownObjects[i];
        item.elapsed+=dt;
        if(!item.launched){
          const release=getThrowableReleaseState(item.elapsed,item.releaseAt);
          if(release.released){
            item.object.updateWorldMatrix(true,false);
            const worldPosition=item.object.getWorldPosition(new THREE.Vector3());
            const worldQuaternion=item.object.getWorldQuaternion(new THREE.Quaternion());
            const worldScale=item.object.getWorldScale(new THREE.Vector3());
            scene.add(item.object);
            item.object.position.copy(worldPosition);
            item.object.quaternion.copy(worldQuaternion);
            item.object.scale.copy(worldScale);
            item.launched=true;
          }
        }
        if(!item.launched)continue;
        item.life-=dt;item.velocity.y-=18*dt;
        item.object.position.addScaledVector(item.velocity,dt);
        item.object.rotation.x+=dt*5;item.object.rotation.z+=dt*3;
        const hitGround=item.object.position.y<=.24;
        const hitWall=blockers.some(([x,z,w,d])=>Math.abs(item.object.position.x-x)<w/2+.18&&Math.abs(item.object.position.z-z)<d/2+.18&&item.object.position.y<3);
        if(hitGround||hitWall||item.life<=0){
          const pos=item.object.position.clone();scene.remove(item.object);
          if(item.throwableKind==='grenade'||item.throwableKind==='flashbang')window.dispatchEvent(new CustomEvent('game-grenade-explode',{detail:{position:{x:pos.x,y:.25,z:pos.z},kind:item.throwableKind}}));
          else if(item.throwableKind==='molotov')window.dispatchEvent(new CustomEvent('game-molotov-explode',{detail:{position:{x:pos.x,y:.25,z:pos.z},kind:'molotov'}}));
          else if(item.throwableKind==='bottle')window.dispatchEvent(new CustomEvent('game-bottle-break',{detail:{position:{x:pos.x,y:.25,z:pos.z},kind:'bottle'}}));
          thrownObjects.splice(i,1);
        }
      }
      for(let i=combatFx.length-1;i>=0;i--){const fx=combatFx[i];fx.life-=dt;const t=THREE.MathUtils.clamp(1-fx.life/fx.duration,0,1);fx.glow.scale.setScalar(fx.kind==='muzzle'?.8+t*1.8:.7+t*fx.radius);fx.glow.material.opacity=Math.max(0,1-t);fx.light.intensity=(fx.kind==='muzzle'?4:12)*(1-t)*(1-t);fx.sparks.forEach(s=>{s.mesh.position.addScaledVector(s.v,dt);s.v.y-=dt*(fx.kind==='muzzle'?3:5);s.mesh.material.opacity=Math.max(0,1-t);});if(fx.life<=0){scene.remove(fx.glow,fx.light);fx.glow.geometry.dispose();fx.glow.material.dispose();fx.sparks.forEach(s=>{scene.remove(s.mesh);s.mesh.geometry.dispose();s.mesh.material.dispose();});combatFx.splice(i,1);}}
      // Default to noon; an admin override can freeze the clock at a chosen time.
      const adminOverride=window.__artyAdminClock;
      const sleepOffset=Number(window.__artyWorldTimeOffset)||0;
      const gameHours=adminOverride?.enabled?adminOverride.hours:(12+clock.elapsedTime/20+sleepOffset)%24;
      const daylight=THREE.MathUtils.clamp((Math.sin(gameHours/24*Math.PI*2-Math.PI/2)+.12)*1.12,.055,1);
      // Track the shadow camera with the player so nearby buildings, trees and vehicles
      // keep receiving crisp shadows while exploring beyond the city origin.
      const sunOffsetX=Math.cos(gameHours/24*Math.PI*2)*90;
      const sunHeight=Math.max(8,Math.sin(gameHours/24*Math.PI*2)*105);
      sun.target.position.set(player.position.x,player.position.y,player.position.z);
      sun.position.set(player.position.x+sunOffsetX,player.position.y+sunHeight,player.position.z+32);
      sun.target.updateMatrixWorld();sun.updateMatrixWorld();
      sun.intensity=.08+daylight*2.55;sun.color.setRGB(.58+.42*daylight,.66+.31*daylight,.94-.35*daylight);
      scene.background.setRGB(.006+daylight*.36,.012+daylight*.44,.035+daylight*.56);
      // Match atmospheric haze to the changing sky so daylight scenes do not retain a night-blue fog tint.
      scene.fog.color.copy(scene.background);
      skyMaterial.color.copy(scene.background);
      const hemi=scene.children.find(o=>o.isHemisphereLight);if(hemi)hemi.intensity=.22+daylight*.82;
      const ambient=scene.children.find(o=>o.isAmbientLight);if(ambient)ambient.intensity=.10+daylight*.17;
      streetLightPool.forEach(light=>{light.intensity=(1-daylight*.84)*(mobileQuality?11:16);});
      neonPools.forEach((light,i)=>{light.intensity=(1-daylight*.78)*(mobileQuality?5:8)*(i%2===0?.92:1);});
      // Four-stage intersection cycle: north/south green+amber, then east/west green+amber.
      const signalPhase=Math.floor(clock.elapsedTime/8)%4;
      if(frame%60===0)registerTrafficSignalModels();
      trafficSignals.forEach(signal=>{
        const state=getTrafficSignalState(signal.axis,signalPhase);
        signal.red.emissiveIntensity=state==='red'?1.8:.035;
        signal.amber.emissiveIntensity=state==='amber'?1.65:.035;
        signal.green.emissiveIntensity=state==='green'?1.8:.035;
      });
      const timeNode=document.getElementById('world-clock');
      if(timeNode&&frame%12===0){const hh=Math.floor(gameHours),mm=Math.floor((gameHours-hh)*60);timeNode.textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');}
      if(weatherEnabled){rain.position.set(player.position.x,0,player.position.z);const rainData=rainGeometry.attributes.position;for(let i=0;i<rainCount;i++){let y=rainData.getY(i)-dt*24;if(y<0){y=18+Math.random()*7;rainData.setX(i,(Math.random()-.5)*34);rainData.setZ(i,(Math.random()-.5)*34);}rainData.setY(i,y);}rainData.needsUpdate=true;}
      const keys=input.current;
      // Invisible left-side touch surface: horizontal drag turns the character; holding left/right also advances automatically. In vehicles it becomes direct steering.
      // Touch input is implemented with pointer capture; no third-party runtime dependency or remote script is injected.
      const turnInput=0;
      if(!drivingRef.current&&window.__artyHeroAiming)player.rotation.y=yaw;
      const forward=(keys.forward?1:0)-(keys.back?1:0)-touch.current.y+(Math.abs(turnInput)>.16?.82:0);
      const keyboardSteer=(keys.right?1:0)-(keys.left?1:0);const side=THREE.MathUtils.clamp(keyboardSteer+touch.current.x,-1,1);
      const moving=Math.abs(forward)+Math.abs(side)>.05;
      const equippedWeaponId=String(window.__artyHeroWeaponState?.weapon||'unarmed');
      const weaponIdleAction=getEquippedWeaponIdleAction(equippedWeaponId);
      const movementAction=moving?(keys.sprint||speedRef.current?(playerAnimation.actions.sprint?'sprint':'run'):'walk'):'idle';
      const firearmLocomotion=getFirearmLocomotionAction({driving:drivingRef.current,covering:heroCovering,aiming:!!window.__artyHeroAiming,moving,movingAction:movementAction,idleAction:weaponIdleAction||'idle'});
      let locomotionAction=firearmLocomotion||(heroHeldChairRequested?(moving?'carry':'idle'):(weaponIdleAction&&!moving?weaponIdleAction:movementAction));
      if(!drivingRef.current&&!window.__artyHeroAiming&&!heroHeldChairRequested&&!moving){
        if(idleVariationRemaining>0){idleVariationRemaining=Math.max(0,idleVariationRemaining-dt);if(idleVariationRemaining>0)locomotionAction=idleVariationCurrent;else idleVariationElapsed=0;}
        else{idleVariationElapsed+=dt;if(idleVariationElapsed>17){const variants=['idleRelaxed','idleFolded'].filter(key=>!!playerAnimation.actions[key]);if(variants.length){idleVariationCurrent=variants[idleVariationIndex++%variants.length];idleVariationRemaining=3.8;locomotionAction=idleVariationCurrent;}idleVariationElapsed=0;}}
      }else{idleVariationElapsed=0;idleVariationRemaining=0;}
      const activeClipName=playerAnimation.active?.getClip?.()?.name||'';
      // Ground movement or entering a vehicle can interrupt ordinary one-shot
      // actions, but never cut off a jump/landing pose while airborne or landing.
      const interruptAction=playerAnimation.oneShot&&(moving||drivingRef.current)&&!/(jump|land|draw|aim|fire|reload|holster|melee|punch|kick|hit|hurt)/i.test(activeClipName);
      switchPlayerAnimation(locomotionAction,{force:interruptAction});
      if(!playerAnimation.oneShot&&playerAnimation.active){
        const gaitAmount=THREE.MathUtils.clamp(Math.abs(forward)+Math.abs(side),0,1);
        playerAnimation.active.timeScale=getLocomotionTimeScale(locomotionAction,gaitAmount,!!keys.sprint);
      }
      if(heroModel){
        const lean=getHeroBodyLean(side,forward,drivingRef.current);
        const secondaryMotion=playerAnimation.oneShot?{roll:0,pitch:0}:lean;
        heroModel.rotation.z=THREE.MathUtils.damp(heroModel.rotation.z,heroBaseRotation.z+secondaryMotion.roll,8,dt);
        heroModel.rotation.x=THREE.MathUtils.damp(heroModel.rotation.x,heroBaseRotation.x+secondaryMotion.pitch,8,dt);
      }
      const survivalFactor=drivingRef.current?1:THREE.MathUtils.clamp(Number(window.__artySurvival?.movementMultiplier??1),.55,1);const staminaFactor=drivingRef.current?1:(staminaRef.current<15?.72:staminaRef.current<35?.86:1);const moveSpeed=(heroCovering?2.2:(keys.sprint||speedRef.current?8:4.2))*dt*survivalFactor*staminaFactor;
      const footVectorLength=Math.hypot(forward,side);const footVectorScale=!drivingRef.current&&footVectorLength>1?1/footVectorLength:1;
       let dx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)*moveSpeed*footVectorScale;
      let dz=(Math.cos(yaw)*forward-Math.sin(yaw)*side)*moveSpeed*footVectorScale;
      // The avatar turns into the movement direction with a short GTA-style body turn,
      // rather than snapping or free-spinning independently of the walking vector.
      if(drivingRef.current){
        const fuelEmpty=currentFuel()<=0,vehicleBroken=currentCondition()<=0;
        const targetSpeed=(fuelEmpty||vehicleBroken)?0:((keys.reverse||keys.back||forward<-.18)?-(activeVehicle==='bike'?6:9):((keys.gas||keys.forward||keys.sprint||speedRef.current||forward>.18)?(activeVehicle==='bike'?19:27):0));
        if(fuelEmpty||vehicleBroken){bikeVelocity=THREE.MathUtils.damp(bikeVelocity,0,8,dt);carVelocity=THREE.MathUtils.damp(carVelocity,0,8,dt);}
        if(activeVehicle==='bike'){
          bikeVelocity=THREE.MathUtils.damp(bikeVelocity,targetSpeed,keys.brake?10:2.1,dt);if(keys.brake)bikeVelocity=THREE.MathUtils.damp(bikeVelocity,0,12,dt);
          bikeSteer=THREE.MathUtils.damp(bikeSteer,Math.abs(side)<.08?0:side,7.2,dt);if(Math.abs(bikeVelocity)>.18)motorcycle.rotation.y+=getVehicleSteeringDelta(bikeSteer,bikeVelocity,dt,{wheelbase:1.9,speedForFullSteer:16,lowSpeedAngle:.52,highSpeedAngle:.13,maxYawRate:1.55});
          const bx=motorcycle.position.x+Math.sin(motorcycle.rotation.y)*bikeVelocity*dt,bz=motorcycle.position.z+Math.cos(motorcycle.rotation.y)*bikeVelocity*dt;
          const bikeBounds={x:bx,z:bz,yaw:motorcycle.rotation.y,halfLength:1.18,halfWidth:.48};
          const hitWorld=blockers.some(box=>intersectsVehicleAabb(bikeBounds,box,.12));
          const hitTraffic=traffic.find(t=>!t.hijacked&&intersectsVehicleBounds(bikeBounds,trafficCollisionBounds(t)));
          const hit=hitWorld||!!hitTraffic;
          if(!hit){motorcycle.position.x=THREE.MathUtils.clamp(bx,-1320,1320);motorcycle.position.y=THREE.MathUtils.damp(motorcycle.position.y,(motorcycle.userData.roadContactY??.025)+sidewalkRiseAt(bx,bz,.55),8,dt);motorcycle.position.z=THREE.MathUtils.clamp(bz,-1320,1320);}else{if(hitTraffic)reactToTrafficThreat(hitTraffic,false);if(Math.abs(bikeVelocity)>4&&performance.now()>vehicleCollisionCooldownUntil){applyVehicleDamage(Math.abs(bikeVelocity)*.34);vehicleCollisionCooldownUntil=performance.now()+650;}bikeVelocity*=.18;}
          bikeFuel=Math.max(0,bikeFuel-Math.abs(bikeVelocity*dt)*.012);if(frame%90===0)persistVehicleState();
          motorcycle.rotation.z=THREE.MathUtils.damp(motorcycle.rotation.z,THREE.MathUtils.clamp(-bikeSteer*bikeVelocity*.012,-.24,.24),8,dt);
          const bikeFork=motorcycle.userData.importedFork;if(bikeFork)bikeFork.rotation.y=THREE.MathUtils.damp(bikeFork.rotation.y,(motorcycle.userData.importedForkBaseY||0)+bikeSteer*.42,10,dt);else bikeHandlebar.rotation.y=THREE.MathUtils.damp(bikeHandlebar.rotation.y,bikeSteer*.42,10,dt);(motorcycle.userData.importedBikeWheels||wheelMeshes).forEach(w=>w.rotation.x+=bikeVelocity*dt*2.5);
          player.visible=true;player.position.set(motorcycle.position.x,.12,motorcycle.position.z);player.rotation.y=motorcycle.rotation.y;
          torso.position.y=1.23;torso.rotation.x=-.2-THREE.MathUtils.clamp(Math.abs(bikeVelocity)*.004,0,.11);torso.rotation.z=THREE.MathUtils.damp(torso.rotation.z,-bikeSteer*.13,7,dt);head.position.y=2.04;head.rotation.z=THREE.MathUtils.damp(head.rotation.z,-bikeSteer*.055,6,dt);legs.forEach((leg,i)=>{leg.rotation.x=.82;leg.rotation.z=i===0?-.16:.16;});arms.forEach((arm,i)=>{arm.rotation.x=-.62;arm.rotation.z=i===0?.2:-.2;});
          dx=Math.sin(motorcycle.rotation.y)*bikeVelocity*dt;dz=Math.cos(motorcycle.rotation.y)*bikeVelocity*dt;
        }else{
          carVelocity=THREE.MathUtils.damp(carVelocity,targetSpeed,keys.brake?9:1.65,dt);if(keys.brake)carVelocity=THREE.MathUtils.damp(carVelocity,0,10,dt);
          carSteer=THREE.MathUtils.damp(carSteer,Math.abs(side)<.07?0:side,6.4,dt);const carSpeedFactor=THREE.MathUtils.clamp(Math.abs(carVelocity)/7,0,1);if(Math.abs(carVelocity)>.2)driveCar.rotation.y+=getVehicleSteeringDelta(carSteer,carVelocity,dt);
          const cx=driveCar.position.x+Math.sin(driveCar.rotation.y)*carVelocity*dt,cz=driveCar.position.z+Math.cos(driveCar.rotation.y)*carVelocity*dt;
          const carBounds={x:cx,z:cz,yaw:driveCar.rotation.y,halfLength:2.55,halfWidth:1.22};
          const hitWorld=blockers.some(box=>intersectsVehicleAabb(carBounds,box,.16));
          const struckTraffic=traffic.find(t=>!t.hijacked&&intersectsVehicleBounds(carBounds,trafficCollisionBounds(t)));
          const hit=hitWorld||!!struckTraffic;
          if(!hit){driveCar.position.x=THREE.MathUtils.clamp(cx,-1320,1320);driveCar.position.y=THREE.MathUtils.damp(driveCar.position.y,(driveCar.userData.roadContactY??.025)+sidewalkRiseAt(cx,cz,.8),8,dt);driveCar.position.z=THREE.MathUtils.clamp(cz,-1320,1320);}else{if(struckTraffic)reactToTrafficThreat(struckTraffic,false);if(Math.abs(carVelocity)>4&&performance.now()>vehicleCollisionCooldownUntil){applyVehicleDamage(Math.abs(carVelocity)*.22);vehicleCollisionCooldownUntil=performance.now()+650;}carVelocity*=.16;}
          carFuel=Math.max(0,carFuel-Math.abs(carVelocity*dt)*.009);if(frame%90===0)persistVehicleState();
          driveCar.rotation.z=THREE.MathUtils.damp(driveCar.rotation.z,THREE.MathUtils.clamp(-carSteer*carVelocity*.0025,-.055,.055),5,dt);
          driveCar.userData.wheels?.forEach(w=>w.rotation.x+=carVelocity*dt*2.2);
          const driveByActive=performance.now()<driveByPoseUntil;
           player.visible=driveByActive;
           if(driveByActive){
             const seatOffset=new THREE.Vector3(-.48,.08,.10).applyAxisAngle(new THREE.Vector3(0,1,0),driveCar.rotation.y);
             player.position.set(driveCar.position.x+seatOffset.x,driveCar.position.y+.04,driveCar.position.z+seatOffset.z);
           }else player.position.set(driveCar.position.x,.06,driveCar.position.z);
           player.rotation.y=driveCar.rotation.y;
          dx=Math.sin(driveCar.rotation.y)*carVelocity*dt;dz=Math.cos(driveCar.rotation.y)*carVelocity*dt;
        }
      }else{
        const nx=player.position.x+dx,nz=player.position.z+dz;
        const blocked=blockers.some(([x,z,w,d])=>Math.abs(nx-x)<w/2+.65&&Math.abs(nz-z)<d/2+.65);
        if(!blocked){player.position.x=THREE.MathUtils.clamp(nx,-1320,1320);player.position.z=THREE.MathUtils.clamp(nz,-1320,1320);}
        player.position.y=THREE.MathUtils.damp(player.position.y,.02+sidewalkRiseAt(player.position.x,player.position.z,.12),10,dt);
        if(moving&&!window.__artyHeroAiming&&(Math.abs(dx)+Math.abs(dz))>.0005){
          const targetYaw=Math.atan2(dx,dz);
          const yawDelta=THREE.MathUtils.euclideanModulo(targetYaw-player.rotation.y+Math.PI,Math.PI*2)-Math.PI;
          player.rotation.y+=yawDelta*(1-Math.exp(-dt*13));
        }
      }
      if(frame%6===0){
        const interactionMarkers=[];
        for(const build of placedBuilds.values()){
          const type=build.userData.type;
          const addPoint=(id,kind,label,lx,lz)=>{
            const localZ=Number.isFinite(Number(lz))?Number(lz):0;
            const point=build.localToWorld(new THREE.Vector3(lx,.15,localZ));
            interactionMarkers.push({id:'build-'+build.userData.buildId+'-'+id,type:kind,label,x:point.x,z:point.z});
            const visuals=build.userData.serviceMarkerVisuals||(build.userData.serviceMarkerVisuals=[]);
            if(!visuals.some(v=>v.id===id)){
              const color=kind==='atm'?0x55e7a0:kind==='hospital'?0xff5968:kind==='repair'?0xffad45:kind==='shop'?0xffd66e:0x59d9ff;
              const marker=new THREE.Group();marker.position.set(lx,.12,localZ);
              const ring=new THREE.Mesh(new THREE.TorusGeometry(.72,.075,8,28),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9,depthWrite:false}));
              ring.rotation.x=Math.PI/2;ring.position.y=.04;marker.add(ring);
              const beam=new THREE.Mesh(new THREE.CylinderGeometry(.075,.12,2.2,8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.34,depthWrite:false}));
              beam.position.y=1.2;marker.add(beam);
              const cap=new THREE.Mesh(new THREE.SphereGeometry(.18,10,8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95}));
              cap.position.y=2.38;marker.add(cap);build.add(marker);
              visuals.push({id,x:lx,z:localZ,group:marker,ring,beam});
            }
          };
          const serviceFront=(Number(build.userData.depth)||8)/2+1;
          if(type==='gasstation')[-6,-2,2,6].forEach((x,i)=>addPoint('pump-'+i,'gas','ตู้จ่ายน้ำมัน • '+build.userData.label,x,6.1));
          if(type==='atm')addPoint('atm','atm','ตู้ ATM • '+build.userData.label,0,1.25);
          if(type==='autoshop')addPoint('repair','repair','ศูนย์ซ่อมรถ • '+build.userData.label,0,serviceFront);
          if(type==='hospital')addPoint('clinic','hospital','โรงพยาบาล • '+build.userData.label,0,serviceFront);
          if(['shop','supermarket','foodcart'].includes(type))addPoint('counter','shop','ร้านค้า/จุดซื้ออาหาร • '+build.userData.label,0,serviceFront);
          for(const visual of build.userData.serviceMarkerVisuals||[]){
            const world=build.localToWorld(new THREE.Vector3(visual.x,0,visual.z));
            const distance=Math.hypot(player.position.x-world.x,player.position.z-world.z);
            visual.group.visible=distance<95;
            visual.ring.rotation.z=now*.00075;
            visual.beam.material.opacity=.2+Math.sin(now*.003+visual.x)*.12;
          }
        }
        const nearest=interactionMarkers.map(m=>({...m,distance:Math.hypot(player.position.x-m.x,player.position.z-m.z)})).filter(m=>m.distance<=3.2).sort((a,b)=>a.distance-b.distance)[0]||null;
        const signature=nearest?.id||'';
        if(signature!==lastInteractionMarker){lastInteractionMarker=signature;window.dispatchEvent(new CustomEvent('game-interaction-range',{detail:{marker:nearest?{id:nearest.id,type:nearest.type,label:nearest.label}:null}}));}
      }
      if(missionDestination){const md=Math.hypot(player.position.x-missionDestination.x,player.position.z-missionDestination.z);markerRing.rotation.z+=dt*.8;markerBeam.material.opacity=.35+Math.sin(now*.004)*.13;if(md<16){missionDestination=null;missionMarker.visible=false;window.dispatchEvent(new Event('game-mission-arrived'));}}
      if(!drivingRef.current){
        if(keys.jump&&isGrounded){keys.jump=false;isGrounded=false;jumpVelocity=7.4;playHeroAction('jump',true);}
        if(!isGrounded){
          jumpVelocity-=19*dt;player.position.y=Math.max(0,player.position.y+jumpVelocity*dt);
          if(player.position.y===0){jumpVelocity=0;isGrounded=true;if(playerAnimation.actions.land)playHeroAction('land',true);}
        }
      }else{keys.jump=false;jumpVelocity=0;isGrounded=true;}
      // Ground the uploaded, animated Arty rig from its live skinned bounds.
      // Set the player root to the exact local terrain height; a tiny per-frame
      // nudge cannot fix a large bind-pose offset and caused the hero to hover.
      if(heroModel&&!drivingRef.current&&isGrounded&&frame%2===0){
        player.updateMatrixWorld(true);
        heroModel.updateMatrixWorld(true);
        heroGroundProbeBounds.makeEmpty();
        heroModel.traverse(node=>{
          if(node.isSkinnedMesh&&node.visible){
            heroGroundProbeBounds.union(new THREE.Box3().setFromObject(node,true));
          }
        });
        if(!heroGroundProbeBounds.isEmpty()){
          const groundY=.02+sidewalkRiseAt(player.position.x,player.position.z,.12);
          const correction=getHeroGroundingCorrection(heroGroundProbeBounds.min.y,groundY);
          if(Number.isFinite(correction)&&Math.abs(correction)<2.0){
            player.position.y+=correction;
            player.updateMatrixWorld(true);
          }
        }
      }
      // Ground contact shadow stays beneath the character and fades naturally while airborne.
      if(playerContactShadow){
        playerContactShadow.position.set(player.position.x,.018,player.position.z);
        playerContactShadow.material.opacity=(mobileQuality?.2:.34)*THREE.MathUtils.clamp(1-player.position.y*.72,.12,1);
        playerContactShadow.visible=!drivingRef.current;
      }
      if(moving){animation+=dt*(keys.sprint||speed?13:8);}
      if(!drivingRef.current&&!heroModel){
        const gait=animation;
        const idleBreath=Math.sin(now*.0018)*.012;
        const airborne=!isGrounded;
        const stride=Math.abs(Math.sin(gait*2));
        torso.position.y=1.38+(airborne?.035:moving?stride*(keys.sprint||speed?.055:.035):idleBreath);
        torso.rotation.x=airborne?-.08:(moving?(keys.sprint||speed?-.075:-.025):0);
        torso.rotation.z=THREE.MathUtils.damp(torso.rotation.z,moving?-side*.035:0,7,dt);
        head.position.y=2.2+(moving?Math.sin(gait*2)*.018:idleBreath*.45);
        head.rotation.x=THREE.MathUtils.damp(head.rotation.x,moving?Math.sin(gait*2)*.018:0,6,dt);
        head.rotation.z=THREE.MathUtils.damp(head.rotation.z,moving?-side*.022:0,6,dt);
        legs.forEach((leg,i)=>{leg.rotation.x=airborne?-.32+i*.12:moving?Math.sin(gait*3+i*Math.PI)*(keys.sprint||speed?.62:.48):Math.sin(now*.0015+i)*.008;leg.rotation.z=airborne?(i===0?-.08:.08):moving?Math.cos(gait*3+i*Math.PI)*.035:0;});
        arms.forEach((arm,i)=>{arm.rotation.x=airborne?-.72:moving?-Math.sin(gait*3+i*Math.PI)*(keys.sprint||speed?.34:.28):Math.sin(now*.0017+i)*.01;arm.rotation.z=airborne?(i===0?-.42:.42):(i===0?-1:1)*(moving?.055:0);});
      }
      traffic.forEach((t,index)=>{if(t.hijacked)return;if(t.fleeUntil&&now>=t.fleeUntil){t.fleeUntil=0;t.speed=t.kind==='sedan'?4.5:2.8;t.mesh.userData.hazardLights=false;}const axis=t.axis||'z',key=axis==='x'?'x':'z',crossAxis=axis==='x'?'z':'x';
        // Yield at pedestrian crossings: only actors directly ahead in this lane affect traffic.
        const pedestrianAhead=pedestrians.some(p=>isPedestrianAhead(t,p));
        let target=pedestrianAhead?0:(t.fleeUntil>now?Math.max(t.speed,10.5):t.speed);
        const nearJunction=Math.abs(Math.abs(t.mesh.position[crossAxis])-5.1)<.8;
        if(nearJunction){
          const stopLine=t.direction>0?-9:9,remaining=(stopLine-t.mesh.position[key])*t.direction;
          const signal=getTrafficSignalState(axis,signalPhase);
          const green=signal==='green',amber=signal==='amber';
          if(remaining>=0&&remaining<15){
            if(!green&&(!amber||remaining>4.5))target=0;
            else if(amber&&remaining<=4.5)target=Math.min(target,t.speed*.42);
          }
        }
        // Change lane only to avoid a slower vehicle; never cross into an occupied adjacent lane.
        if(!pedestrianAhead&&t.fleeUntil<=now&&!nearJunction){
          const aheadVehicle=traffic.find(other=>other!==t&&!other.hijacked&&other.axis===axis&&Math.abs(other.mesh.position[crossAxis]-t.mesh.position[crossAxis])<1.1&&((other.mesh.position[key]-t.mesh.position[key])*t.direction)>0&&((other.mesh.position[key]-t.mesh.position[key])*t.direction)<12);
          if(aheadVehicle&&!t.laneChangeTarget){
            const shift=(index%2?1:-1)*1.15, candidate=t.mesh.position[crossAxis]+shift;
            const occupied=traffic.some(other=>other!==t&&other.axis===axis&&Math.abs(other.mesh.position[crossAxis]-candidate)<1.25&&Math.abs(other.mesh.position[key]-t.mesh.position[key])<13);
            if(!occupied){t.laneChangeTarget=candidate;t.laneChangeUntil=now+2600;}
          }
        }
        if(t.laneChangeTarget!==undefined){
          t.mesh.position[crossAxis]=THREE.MathUtils.damp(t.mesh.position[crossAxis],t.laneChangeTarget,2.4,dt);
          if(Math.abs(t.mesh.position[crossAxis]-t.laneChangeTarget)<.12||now>(t.laneChangeUntil||0))delete t.laneChangeTarget;
        }
        t.currentSpeed=THREE.MathUtils.damp(t.currentSpeed??t.speed,target,(!target||target<t.speed*.5)?7:3,dt);t.mesh.position[key]+=t.direction*t.currentSpeed*dt;t.mesh.userData.wheels?.forEach(w=>w.rotation.x+=t.direction*t.currentSpeed*dt*2.2);t.mesh.userData.doors?.forEach((door,index)=>{const side=door.userData.openSign|| (index===0?-1:1);door.rotation.y=THREE.MathUtils.damp(door.rotation.y,side*.92*t.mesh.userData.doorTarget,8,dt);});if(t.mesh.userData.doorCloseAt&&now>t.mesh.userData.doorCloseAt){t.mesh.userData.doorTarget=0;t.mesh.userData.doorCloseAt=0;}if(t.mesh.position[key]>t.max)t.mesh.position[key]=t.min;if(t.mesh.position[key]<t.min)t.mesh.position[key]=t.max;});
      // Dispatch units pursue the active crime scene, flash emergency lights and call backup.
      for(let i=policeUnits.length-1;i>=0;i--){
        const unit=policeUnits[i],mesh=unit.mesh;
        unit.life-=dt;unit.phase+=dt*7;
        const activeThreat=window.__artyNpcThreat&&now<window.__artyNpcThreat.until;
        const targetX=activeThreat?window.__artyNpcThreat.x:player.position.x;
        const targetZ=activeThreat?window.__artyNpcThreat.z:player.position.z;
        const dx=targetX-mesh.position.x,dz=targetZ-mesh.position.z,gap=Math.hypot(dx,dz);
        const desiredYaw=Math.atan2(dx,dz);
        mesh.rotation.y=THREE.MathUtils.damp(mesh.rotation.y,desiredYaw,2.8,dt);
        const interceptRadius=2.8+(unit.intercepting?1.2:0);
        const chaseSpeed=gap>interceptRadius?unit.speed:0;
        unit.intercepting=isPoliceIntercepted(gap,interceptRadius);
        mesh.position.x+=Math.sin(mesh.rotation.y)*chaseSpeed*dt;
        mesh.position.z+=Math.cos(mesh.rotation.y)*chaseSpeed*dt;
        if(unit.intercepting&&!unit.reportedIntercept){
          unit.reportedIntercept=true;
          window.dispatchEvent(new CustomEvent('game-police-intercept',{detail:{wantedLevel:window.__artyWantedLevel||1,wave:unit.backup}}));
        }
        const flash=Math.sin(unit.phase)>0?1.9:.12;
        mesh.userData.redLight.emissiveIntensity=flash;
        mesh.userData.blueLight.emissiveIntensity=2.05-flash*.82;
        mesh.userData.wheels?.forEach(w=>w.rotation.x+=chaseSpeed*dt*2.2);
        if(unit.life<=0||(!activeThreat&&gap>115)){scene.remove(mesh);policeUnits.splice(i,1);}
      }
      if(window.__artyPoliceDispatch?.active&&now>window.__artyPoliceDispatch.until){
        window.__artyPoliceDispatch.active=false;
        window.__artyWantedLevel=0;
        window.dispatchEvent(new CustomEvent('game-wanted-level-change',{detail:{level:0,reason:'dispatch-ended'}}));
        window.dispatchEvent(new CustomEvent('game-police-dispatch-ended',{detail:{wave:window.__artyPoliceDispatch.wave}}));
      }
      if(window.__artyPoliceDispatch?.active&&now>(window.__artyPoliceDispatch.backupAt||Infinity)&&policeUnits.length<3){
        window.__artyPoliceDispatch.backupAt=now+15000;dispatchPolice();
      }
      driveCar.userData.doors?.forEach((door,index)=>{const side=door.userData.openSign||(index===0?-1:1);door.rotation.y=THREE.MathUtils.damp(door.rotation.y,side*.92*(driveCar.userData.doorTarget||0),8,dt);});if(driveCar.userData.doorCloseAt&&now>driveCar.userData.doorCloseAt){driveCar.userData.doorTarget=0;driveCar.userData.doorCloseAt=0;}
      vehicleEscapers.forEach((npc,index)=>{npc.life-=dt;npc.mesh.position.addScaledVector(npc.velocity,dt);npc.mesh.rotation.y=Math.atan2(npc.velocity.x,npc.velocity.z);npc.mesh.position.y=Math.abs(Math.sin(now*.012+index))*0.06;if(npc.life<=0||Math.hypot(npc.mesh.position.x-player.position.x,npc.mesh.position.z-player.position.z)>95){scene.remove(npc.mesh);vehicleEscapers.splice(index,1);}});
      pedestrians.forEach((p,index)=>{
        let walking=true,panicking=false;
        const threat=window.__artyNpcThreat;
        const threatActive=!!threat&&now<threat.until;
        const threatX=threatActive?threat.x:player.position.x,threatZ=threatActive?threat.z:player.position.z;
        const threatDx=p.mesh.position.x-threatX,threatDz=p.mesh.position.z-threatZ;
        const threatGap=Math.hypot(threatDx,threatDz);
        // Civilians react to nearby gunfire/dispatch: look first, then flee while keeping separation.
        const roadThreat=traffic.find(t=>isPedestrianInVehiclePath(t,p));
        if(threatActive&&p.commutePhase==='drive'&&!p.mesh.visible){p.mesh.visible=true;p.commutePhase='';p.commuteBusy=false;p.activity='walk';}
        if(!threatActive&&now>(p.activityUntil||0)){
          const choices=p.commuteCar&&!p.commuteBusy?['walk','shop','phone','sit','commute']:['walk','shop','phone','sit'];
          p.activity=choices[(index+Math.floor(now/9000))%choices.length];
          p.activityUntil=now+(p.activity==='sit'?6500:p.activity==='phone'?4200:p.activity==='shop'?5200:7200);
          p.activityPhase=0;
          if(p.activity==='commute'){p.commutePhase='approach';p.commuteBusy=true;}
        }
        p.phone.visible=p.activity==='phone';
        p.shoppingBag.visible=p.activity==='shop';
        p.bench.visible=p.activity==='sit';
        if(p.activity==='sit'&&!p.wasSitting){p.bench.position.set(p.mesh.position.x,0,p.mesh.position.z);p.wasSitting=true;}
        if(p.activity!=='sit')p.wasSitting=false;
        if(threatActive&&threatGap<34){
          panicking=true;walking=true;p.routeWait=0;
          const inv=Math.max(threatGap,.001),escapeX=threatDx/inv,escapeZ=threatDz/inv;
          const crowdAvoidX=(p.mesh.position.x-player.position.x),crowdAvoidZ=(p.mesh.position.z-player.position.z);
          const crowdGap=Math.hypot(crowdAvoidX,crowdAvoidZ);
          const avoid=crowdGap<7?1.25:0;
          const moveX=escapeX+(crowdGap>.001?crowdAvoidX/crowdGap*avoid:0),moveZ=escapeZ+(crowdGap>.001?crowdAvoidZ/crowdGap*avoid:0);
          const len=Math.max(Math.hypot(moveX,moveZ),.001),runSpeed=4.2;
          p.mesh.position.x+=moveX/len*runSpeed*dt;p.mesh.position.z+=moveZ/len*runSpeed*dt;
          p.mesh.rotation.y=Math.atan2(moveX,moveZ);
          p.panicUntil=threat.until;
        }else if(roadThreat){
          // Step out of the vehicle lane and pause briefly; traffic simultaneously yields.
          const axis=roadThreat.axis||'z',crossAxis=axis==='x'?'z':'x';
          const laneOffset=p.mesh.position[crossAxis]-roadThreat.mesh.position[crossAxis];
          const evadeSign=Math.abs(laneOffset)>.12?Math.sign(laneOffset):((index%2)?1:-1);
          p.mesh.position[crossAxis]+=evadeSign*2.8*dt;
          p.mesh.rotation.y=axis==='x'?(evadeSign>0?Math.PI/2:-Math.PI/2):(evadeSign>0?0:Math.PI);
          p.phase+=dt*2.2;walking=true;panicking=true;p.routeWait=.7;
        }else if(p.activity==='commute'&&p.commuteCar){
          const car=p.commuteCar;
          if(p.commutePhase==='approach'){
            const targetX=car.position.x+(index%2?1.35:-1.35),targetZ=car.position.z;
            const dx=targetX-p.mesh.position.x,dz=targetZ-p.mesh.position.z,dist=Math.hypot(dx,dz);
            if(dist>1.15){p.mesh.position.x+=dx/dist*1.25*dt;p.mesh.position.z+=dz/dist*1.25*dt;p.mesh.rotation.y=Math.atan2(dx,dz);walking=true;}
            else{p.mesh.visible=false;p.commutePhase='drive';p.commuteUntil=now+3600;p.commuteStart=car.position.clone();walking=false;}
          }else if(p.commutePhase==='drive'){
            const travel=Math.min(1,(now-(p.commuteUntil-3600))/3600);
            car.position.x=p.commuteStart.x+Math.sin(index+1)*5.5*travel;
            car.position.z=p.commuteStart.z+((index%2)?1:-1)*13*travel;
            car.rotation.y=Math.atan2(car.position.x-p.commuteStart.x,car.position.z-p.commuteStart.z);
            walking=false;
            if(now>=p.commuteUntil){p.mesh.position.set(car.position.x+(index%2?1.4:-1.4),0,car.position.z-1.2);p.mesh.visible=true;p.commutePhase='';p.commuteBusy=false;p.activity='walk';p.activityUntil=now+6200;}
          }
        }else if(p.activity==='sit'){
          walking=false;p.mesh.position.y=THREE.MathUtils.damp(p.mesh.position.y,-.34,5,dt);
          p.phase+=dt*.45;
        }else if(p.activity==='phone'){
          walking=false;p.phase+=dt*.7;p.mesh.rotation.y=THREE.MathUtils.damp(p.mesh.rotation.y,Math.atan2(player.position.x-p.mesh.position.x,player.position.z-p.mesh.position.z),1.2,dt);
        }else if(p.activity==='shop'){
          walking=true;p.phase+=dt*1.6;
          const shopAngle=p.phase*.45+index;
          p.mesh.position.x+=Math.cos(shopAngle)*.48*dt;p.mesh.position.z+=Math.sin(shopAngle)*.48*dt;
        }else if(p.route?.length){
          const target=p.route[p.routeIndex],dx=target.x-p.mesh.position.x,dz=target.z-p.mesh.position.z,dist=Math.hypot(dx,dz);
          if(dist<.8){p.routeIndex=(p.routeIndex+1)%p.route.length;p.routeWait=.35+(p.routeIndex%3)*.22;walking=false;}
          else if(p.routeWait>0){p.routeWait-=dt;walking=false;}
          else {const step=Math.min(dist,p.walkSpeed*dt);p.mesh.position.x+=dx/dist*step;p.mesh.position.z+=dz/dist*step;p.mesh.rotation.y=Math.atan2(dx,dz);}
          p.phase+=dt*(walking?2.5:.35);p.mesh.position.y=walking?Math.abs(Math.sin(p.phase*2.8))*.035:Math.sin(p.phase)*.008;
        }else{
          p.phase+=dt*.8;p.mesh.position.x=p.originX+Math.cos(p.phase)*p.radius;p.mesh.position.z=p.originZ+Math.sin(p.phase)*p.radius;p.mesh.rotation.y=-p.phase;
        }
        // Avoid nearby pedestrians as well as the player; use soft separation, not teleporting.
        const awayX=p.mesh.position.x-player.position.x,awayZ=p.mesh.position.z-player.position.z;
        const playerGap=Math.hypot(awayX,awayZ);
        if(playerGap<2.25&&!drivingRef.current&&playerGap>.001){
          const push=(2.25-playerGap)*Math.min(1,dt*5.5);
          p.mesh.position.x+=awayX/playerGap*push;p.mesh.position.z+=awayZ/playerGap*push;
        }
        let crowdX=0,crowdZ=0;
        for(let j=Math.max(0,index-7);j<Math.min(pedestrians.length,index+8);j++){
          if(j===index)continue;
          const other=pedestrians[j],cx=p.mesh.position.x-other.mesh.position.x,cz=p.mesh.position.z-other.mesh.position.z,gap=Math.hypot(cx,cz);
          if(gap>0.001&&gap<.9){const force=(.9-gap)*Math.min(1,dt*3.2);crowdX+=cx/gap*force;crowdZ+=cz/gap*force;}
        }
        p.mesh.position.x+=crowdX;p.mesh.position.z+=crowdZ;
        if(p.activity!=='sit'&&p.mesh.position.y<0)p.mesh.position.y=THREE.MathUtils.damp(p.mesh.position.y,0,6,dt);
        const nearPlayer=playerGap<8&&!drivingRef.current;
        const desiredLook=panicking?Math.atan2(threatX-p.mesh.position.x,threatZ-p.mesh.position.z)-p.mesh.rotation.y:nearPlayer?Math.atan2(player.position.x-p.mesh.position.x,player.position.z-p.mesh.position.z)-p.mesh.rotation.y:0;
        p.lookPhase=THREE.MathUtils.damp(p.lookPhase||0,desiredLook,panicking?7:nearPlayer?3.5:2,dt);
        if(p.head)p.head.rotation.y=THREE.MathUtils.damp(p.head.rotation.y,THREE.MathUtils.clamp(p.lookPhase,-.85,.85),5,dt);
        if(p.torso){p.torso.rotation.z=THREE.MathUtils.damp(p.torso.rotation.z,panicking?Math.sin(now*.012+p.phase)*.055:nearPlayer?Math.sin(now*.003+p.phase)*.025:0,3,dt);p.torso.rotation.x=walking?Math.sin(p.phase*3)*.035:0;}
        p.legs.forEach((leg,i)=>{const gait=walking?Math.sin(p.phase*(panicking?5.8:p.activity==='shop'?2.2:3)+i*Math.PI)*(panicking?.62:p.activity==='shop'?.22:.32):0;leg.rotation.x=p.activity==='sit'?(i===0?-.82:-.68):gait;});
        p.arms.forEach((arm,i)=>{
          const swing=walking?-Math.sin(p.phase*(panicking?5.8:p.activity==='shop'?2.2:3)+i*Math.PI)*(panicking?.56:p.activity==='shop'?.14:.24):Math.sin(now*.0012+i)*.015;
          arm.rotation.x=p.activity==='phone'?(i===1?-1.12:-.18):p.activity==='sit'?(i===0?-.12:-.08):p.activity==='shop'?(i===0?-.38:-.08):swing;
          arm.rotation.z=panicking?(i===0?-.28:.28):p.activity==='phone'?(i===0?-.16:.12):p.activity==='shop'?(i===0?-.22:.04):0;
        });
        if(p.torso){p.torso.rotation.x=THREE.MathUtils.damp(p.torso.rotation.x,p.activity==='sit'?.18:p.activity==='phone'?.08:walking?Math.sin(p.phase*3)*.035:0,5,dt);}
      });
      if(now-lastFuelHudAt>900){lastFuelHudAt=now;if(drivingRef.current){emitFuel();emitVehicleCondition();}}
      if(now-lastFuelStationAt>650){lastFuelStationAt=now;const near=Math.hypot(player.position.x-(-202.5),player.position.z-345)<25; if(near!==nearFuelStation){nearFuelStation=near;window.dispatchEvent(new CustomEvent('game-fuel-station-nearby',{detail:{near}}));}}
      if(drivingRef.current&&activeVehicle==='car')yaw=getVehicleCameraYaw(yaw,driveCar.rotation.y,dt,4.2);
      cameraTarget.set(player.position.x,drivingRef.current?1.7:1.30,player.position.z);
      const distance=builderTopDown?builderCameraHeight:(drivingRef.current?3.95:3.65), horizontal=builderTopDown?0:Math.cos(pitch)*distance;
      const cameraYaw=yaw;
      cameraRecoil=THREE.MathUtils.damp(cameraRecoil,0,9,dt);
      const desired=builderTopDown?new THREE.Vector3(cameraTarget.x+builderPanOffset.x,cameraTarget.y+distance,cameraTarget.z+builderPanOffset.y+.01):new THREE.Vector3(cameraTarget.x-Math.sin(cameraYaw)*horizontal,cameraTarget.y+.46+Math.sin(pitch+cameraRecoil)*distance,cameraTarget.z-Math.cos(cameraYaw)*horizontal);
      camera.up.set(0,builderTopDown?0:1,builderTopDown?-1:0);
      const lookTarget=builderTopDown?new THREE.Vector3(cameraTarget.x+builderPanOffset.x,cameraTarget.y,cameraTarget.z+builderPanOffset.y):cameraTarget;
      if(debug3d){
        // Diagnostic view: lock a known, level TPS-style camera down the central
        // Kheha road so camera yaw/input state cannot hide the procedural city.
        camera.up.set(0,1,0);
        camera.position.set(0,18,-38);
        camera.lookAt(0,2,58);
        cameraInitialized=true;
      }else if(!cameraInitialized){camera.position.copy(desired);camera.lookAt(lookTarget);cameraInitialized=true;}
      else{camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(lookTarget);}
      // Live vehicle dashboard and world-position minimap.
      const speedNode=document.getElementById('live-speed');
      if(speedNode) speedNode.textContent=drivingRef.current?String(Math.round(Math.abs(activeVehicle==='bike'?bikeVelocity:carVelocity)*3.6)):'0';
      const mapNode=document.getElementById('map-player'),largeMapNode=document.getElementById('map-player-large');
      const mx=THREE.MathUtils.clamp((player.position.x+1300)/2600*100,4,96),mz=THREE.MathUtils.clamp((player.position.z+1300)/2600*100,4,96);
      if(mapNode){mapNode.style.left=mx+'%';mapNode.style.top=mz+'%';mapNode.style.transform='translate(-50%,-50%) rotate('+(-player.rotation.y*180/Math.PI)+'deg)';}
      if(frame%6===0)window.dispatchEvent(new CustomEvent('game-map-position',{detail:{x:player.position.x,z:player.position.z,yaw:player.rotation.y}}));
      if(frame%8===0&&mobileStaticLodMeshes.length){
        const px=player.position.x,pz=player.position.z;
        const radius=lowEndDevice?105:135, radiusSq=radius*radius;
        for(const mesh of mobileStaticLodMeshes){
          mesh.getWorldPosition(mobileStaticLodPosition);
          const dx=mobileStaticLodPosition.x-px,dz=mobileStaticLodPosition.z-pz;
          const r=mesh.geometry?.boundingSphere?.radius||0;
          mesh.visible=mesh.userData.artyMobileBaseVisible!==false&&(dx*dx+dz*dz)<=(radius+r)*(radius+r);
        }
      }
      if(frame%6===0&&assetLodMeshes.length){
        const px=player.position.x,pz=player.position.z;
        assetLodMeshes.forEach(mesh=>{
          const limit=mesh.userData.assetLodDistance;
          if(!limit)return;
          mesh.getWorldPosition(assetWorldPosition);
          const dx=assetWorldPosition.x-px;
          const dz=assetWorldPosition.z-pz;
          const range=mobileQuality?(lowEndDevice?limit*.72:limit*1.05):limit*(activeGraphicsTier==='high'?2.2:1.7);
          const distanceSq=dx*dx+dz*dz,rangeSq=range*range;
          const wasVisible=mesh.userData.artyLodVisible!==false;
          const hysteresis=wasVisible?1.12:.88;
          const visible=distanceSq<rangeSq*hysteresis*hysteresis;
          if(visible!==wasVisible){mesh.visible=visible;mesh.userData.artyLodVisible=visible;}
        });
      }
try{
        // Mobile WebGL compatibility: downgrade only physical materials, once.
        // Rebuilding every StandardMaterial repeatedly invalidates renderer programs,
        // breaks shared-material reuse and creates avoidable GPU/CPU work.
        if(frame<120||(frame%30)===0){
          scene.traverse(object=>{
            if(!object.isMesh||!object.material)return;
            const normalize=material=>{
              if(!material?.isMeshPhysicalMaterial)return material;
              if(physicalFallbacks.has(material))return physicalFallbacks.get(material);
              const safe=new THREE.MeshStandardMaterial().copy(material);
              safe.name=material.name;
              safe.userData={...(material.userData||{}),artyPhysicalFallback:true};
              safe.needsUpdate=true;
              physicalFallbacks.set(material,safe);
              return safe;
            };
            if(Array.isArray(object.material)){
              let changed=false;
              const next=object.material.map(material=>{const safe=normalize(material);if(safe!==material)changed=true;return safe;});
              if(changed)object.material=next;
            }else object.material=normalize(object.material);
          });
        }
        renderer.render(scene,camera);
        window.__artyRenderRecoveryState={failures:0,lastError:null};
      }catch(renderError){
        // Keep input, physics and animation updates alive if a single material/program fails on mobile WebGL.
        const state=window.__artyRenderRecoveryState||(window.__artyRenderRecoveryState={failures:0,lastError:null});
        state.failures++;
        state.lastError=String(renderError?.message||renderError);
        if(state.failures===1){
          console.error('[ArtyWorld] 3D render pass failed; gameplay loop retained for recovery:',renderError);
          window.dispatchEvent(new CustomEvent('game-render-warning',{detail:{message:state.lastError,failures:state.failures}}));
        }
      }
      if (debugPanel && frame % 30 === 0) {
        const gl = renderer.getContext();
        const rect = renderer.domElement.getBoundingClientRect();
        camera.updateMatrixWorld(true);
        const viewProjection = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        const frustum = new THREE.Frustum().setFromProjectionMatrix(viewProjection);
        let meshCount=0, visibleMeshCount=0, inFrustumCount=0, hiddenMeshCount=0, instancedCount=0, lineCount=0;
        const worldBounds=new THREE.Box3();
        scene.traverse(object=>{
          if(object.isMesh || object.isInstancedMesh){
            meshCount++;
            if(object.isInstancedMesh)instancedCount++;
            let parentVisible=true, parent=object;
            while(parent){if(parent.visible===false){parentVisible=false;break;}parent=parent.parent;}
            const materialVisible=Array.isArray(object.material)?object.material.some(m=>m&&m.visible!==false):!!object.material&&object.material.visible!==false;
            if(object.visible&&parentVisible&&materialVisible){
              visibleMeshCount++;
              if(object.geometry){
                if(!object.geometry.boundingSphere)object.geometry.computeBoundingSphere();
                if(frustum.intersectsObject(object))inFrustumCount++;
                object.updateWorldMatrix(true,false);
                const bounds=new THREE.Box3().setFromObject(object);
                if(!bounds.isEmpty())worldBounds.union(bounds);
              }
            } else hiddenMeshCount++;
          } else if(object.isLine||object.isLineSegments) lineCount++;
        });
        const boundsText=worldBounds.isEmpty()?'none':worldBounds.min.toArray().map(v=>v.toFixed(0)).join(',')+' → '+worldBounds.max.toArray().map(v=>v.toFixed(0)).join(',');
        debugPanel.textContent = [
          'ARTY WORLD 3D DIAGNOSTICS • expanded' + (debugMaterialMode ? ' • NORMAL MATERIAL TEST' : ''),
          'WebGL: ' + (gl ? gl.getParameter(gl.VERSION) : 'NO CONTEXT') + ' | lost: ' + (gl ? gl.isContextLost() : 'unknown'),
          'Canvas CSS: ' + Math.round(rect.width) + ' x ' + Math.round(rect.height) + ' | buffer: ' + renderer.domElement.width + ' x ' + renderer.domElement.height,
          'Frames: ' + frame + ' | calls: ' + renderer.info.render.calls + ' | triangles: ' + renderer.info.render.triangles,
          'Scene children: ' + scene.children.length + ' | meshes: ' + meshCount + ' | visible: ' + visibleMeshCount + ' | hidden: ' + hiddenMeshCount,
          'Visible meshes in camera frustum: ' + inFrustumCount + ' | instanced meshes: ' + instancedCount + ' | lines: ' + lineCount,
          'Camera pos: ' + camera.position.toArray().map(v=>v.toFixed(1)).join(',') + ' | rot: ' + camera.rotation.toArray().slice(0,3).map(v=>v.toFixed(2)).join(','),
          'Player pos: ' + player.position.toArray().map(v=>v.toFixed(1)).join(',') + ' | pixel ratio: ' + renderer.getPixelRatio().toFixed(2),
          'Visible world bounds: ' + boundsText,
          'Ground: ' + (ground.visible?'visible':'hidden') + ' | ground material: ' + ground.material.type + ' | fog: ' + scene.fog.density,
          'GLB assets: ' + assetLoadStats.loaded + '/' + assetLoadStats.requested + ' loaded | ' + assetLoadStats.active + ' loading | ' + assetLoadStats.failed + ' failed',
          'Asset errors: ' + (assetLoadStats.errors.slice(-3).join(' ; ') || 'none'),
          'Device: ' + navigator.userAgent
        ].join('\\n');
      }
    };
    if(compactWindowFrames&&compactWindowGlass){compactWindowFrames.count=compactWindowCount;compactWindowGlass.count=compactWindowCount;compactWindowFrames.instanceMatrix.needsUpdate=true;compactWindowGlass.instanceMatrix.needsUpdate=true;}
    animate();
    return ()=>{window.removeEventListener('game-hero-hold-chair',onHeroHoldChair);window.removeEventListener('game-weapon-change',onHeroWeaponChange);window.removeEventListener('game-weapon-shot',onHeroFire);window.removeEventListener('game-weapon-reload-needed',onHeroReloadNeeded);window.removeEventListener('game-weapon-jammed',onHeroWeaponJammed);cancelAnimationFrame(frame);if(ro)ro.disconnect();else window.removeEventListener('resize',onResize);window.removeEventListener('game-weather-change',onWeatherChange);window.removeEventListener('game-start-mission',onStartMission);window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);window.removeEventListener('game-camera-drag',onCameraDrag);window.removeEventListener('game-camera-recoil',onCameraRecoil);window.removeEventListener('game-weapon-shot',onCombatShot);window.removeEventListener('game-grenade-explode',onCombatExplosion);window.removeEventListener('game-molotov-explode',onCombatExplosion);window.removeEventListener('game-bottle-break',onCombatExplosion);window.removeEventListener('game-player-throw',onThrowObject);window.removeEventListener('game-hero-hold-chair',onHeroHoldChair);window.removeEventListener('game-analog-move',onAnalogMove);clearAnalogMove();window.removeEventListener('game-toggle-vehicle',onToggleVehicle);window.removeEventListener('game-refuel-apply',onRefuelApply);window.removeEventListener('game-vehicle-repair-apply',onRepairApply);window.removeEventListener('game-change-outfit',onOutfitChange);window.removeEventListener('game-change-character',onCharacterChange);window.removeEventListener('game-avatar-customize',onAvatarCustomize);host.removeEventListener('pointerdown',onBuilderDown);host.removeEventListener('pointermove',onBuilderMove);host.removeEventListener('pointerup',onBuilderUp);host.removeEventListener('pointercancel',onBuilderUp);host.removeEventListener('contextmenu',onBuilderContextMenu);host.removeEventListener('wheel',onBuilderWheel);window.removeEventListener('game-builder-zoom',onBuilderZoom);window.removeEventListener('keydown',onBuilderKey);window.removeEventListener('game-builder-undo',onBuilderUndo);window.removeEventListener('game-builder-redo',onBuilderRedo);window.removeEventListener('game-builder-mode',onBuilderMode);window.removeEventListener('game-builder-view',onBuilderView);window.removeEventListener('game-builder-reset-view',onBuilderResetView);window.removeEventListener('game-builder-select',onBuilderSelect);window.removeEventListener('game-builder-transform',onBuilderTransform);window.removeEventListener('game-builder-clear',onBuilderClear);window.removeEventListener('game-builder-export',onBuilderExport);window.removeEventListener('game-builder-import',onBuilderImport);window.removeEventListener('game-graphics-change',onGraphicsChange);renderer.domElement.removeEventListener('webglcontextlost',onContextLost,false);renderer.domElement.removeEventListener('webglcontextrestored',onContextRestored,false);document.removeEventListener('visibilitychange',onVisibilityResume);window.removeEventListener('pageshow',onVisibilityResume);if(contextLostPanel&&host.contains(contextLostPanel))host.removeChild(contextLostPanel);gunAudioContext?.close?.().catch?.(()=>{});renderer.dispose();if(host.contains(renderer.domElement))host.removeChild(renderer.domElement);};
  },[]);

  useEffect(()=>{const onVehicleState=e=>{const active=!!e.detail?.driving;drivingRef.current=active;setDriving(active);if(active){setNearbyVehicle(null);setVehicleIdentity(e.detail?.vehicle||'รถไม่ทราบรุ่น');setVehicleCondition(Math.max(0,Math.min(100,Number(e.detail?.condition??100))));setVehicleFuel(v=>({...v,fuel:Math.max(0,Math.min(100,Number(e.detail?.fuel??v.fuel)||0)),kind:e.detail?.kind||v.kind}));setAutoWalking(false);window.dispatchEvent(new Event('game-stop-walk'));}else setVehicleIdentity('เดินเท้า');setHint(active?'กำลังขับรถ • ใช้ปุ่มเลี้ยวซ้าย/ขวา':'ลงจากรถแล้ว');};const onFuel=e=>setVehicleFuel(v=>({...v,fuel:Math.max(0,Math.min(100,Number(e.detail?.fuel)||0)),kind:e.detail?.kind||v.kind}));const onDamage=e=>setVehicleCondition(Math.max(0,Math.min(100,Number(e.detail?.condition)||0)));const onStation=e=>setVehicleFuel(v=>({...v,nearStation:!!e.detail?.near}));window.addEventListener('game-vehicle-state',onVehicleState);window.addEventListener('game-vehicle-fuel',onFuel);window.addEventListener('game-vehicle-damage',onDamage);window.addEventListener('game-fuel-station-nearby',onStation);return()=>{window.removeEventListener('game-vehicle-state',onVehicleState);window.removeEventListener('game-vehicle-fuel',onFuel);window.removeEventListener('game-vehicle-damage',onDamage);window.removeEventListener('game-fuel-station-nearby',onStation);};},[]);
  useEffect(()=>{const onRagdoll=()=>setAutoWalking(false);window.addEventListener('game-player-ragdoll',onRagdoll);return()=>window.removeEventListener('game-player-ragdoll',onRagdoll);},[]);
  const toggleVehicle=()=>window.dispatchEvent(new Event('game-toggle-vehicle'));
  const spawnAdminVehicle=kind=>{window.dispatchEvent(new CustomEvent('game-admin-spawn-vehicle',{detail:{kind}}));setNotice('กำลังโหลดโมเดลยานพาหนะและสร้างรถด้านหน้าตัวละคร...');};
  const repairCurrentVehicle=()=>{if(!vehicleFuel.nearStation){setHint('นำรถเข้าใกล้จุดบริการก่อน');return;}if(!driving){setHint('ขึ้นรถก่อนใช้บริการซ่อม');return;}const damage=100-vehicleCondition,cost=Math.ceil(damage*35);if(damage<1){setHint('รถอยู่ในสภาพสมบูรณ์แล้ว');return;}if(profile.cash<cost){setHint('เงินไม่พอซ่อมรถ • ต้องใช้ ฿'+cost.toLocaleString('th-TH'));return;}changeProfile({cash:profile.cash-cost});window.dispatchEvent(new Event('game-vehicle-repair-apply'));setVehicleCondition(100);setHint('ซ่อมรถเรียบร้อย • จ่าย ฿'+cost.toLocaleString('th-TH'));};
  const refuelCurrentVehicle=()=>{if(!vehicleFuel.nearStation){setHint('ต้องนำรถเข้าใกล้หัวจ่ายน้ำมันก่อน');return;}if(!driving){setHint('ขึ้นรถก่อนเติมน้ำมัน');return;}const missing=100-vehicleFuel.fuel,cost=Math.ceil(missing*18);if(missing<1){setHint('ถังน้ำมันเต็มแล้ว');return;}if(profile.cash<cost){setHint('เงินไม่พอเติมน้ำมัน • ต้องใช้ ฿'+cost.toLocaleString('th-TH'));return;}changeProfile({cash:profile.cash-cost});window.dispatchEvent(new CustomEvent('game-refuel-apply',{detail:{amount:missing}}));setHint('เติมน้ำมันเต็มถังแล้ว • จ่าย ฿'+cost.toLocaleString('th-TH'));};
  useEffect(()=>{const onSpawn=e=>setNotice(e.detail?.ok?'เสกรถ '+e.detail.label+' สำเร็จแล้ว':(e.detail?.message||'เสกรถไม่สำเร็จ'));const onInteraction=e=>{if(e.detail?.message)setHint(e.detail.message);};window.addEventListener('game-vehicle-spawned',onSpawn);window.addEventListener('game-vehicle-interaction',onInteraction);return()=>{window.removeEventListener('game-vehicle-spawned',onSpawn);window.removeEventListener('game-vehicle-interaction',onInteraction);};},[]);
  // Pointer capture keeps each mobile control active during multi-touch gestures.
  const emitFreshInput=(key,down)=>window.dispatchEvent(new CustomEvent('game-fresh-input',{detail:{key,down}}));
  const emitFreshAction=(action,down=true)=>window.dispatchEvent(new CustomEvent('game-fresh-action',{detail:{action,down}}));
  const pressAction=(action,e)=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);if(['jump','crouch','punch','kick','fire','reload'].includes(action))window.dispatchEvent(new Event('game-stamina-use'));if(action==='fire')window.dispatchEvent(new CustomEvent('game-player-fire',{detail:{weapon:selectedWeapon,driveBy:drivingRef.current}}));else emitFreshAction(action,true);};
  const releaseAction=(action,e)=>{e.preventDefault();e.stopPropagation();emitFreshAction(action,false);};
  const tapAction=action=>emitFreshAction(action,true);
  const pressMove=(key,e)=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);input.current[key]=true;const movementKey=({forward:'KeyW',back:'KeyS',left:'ArrowLeft',right:'ArrowRight',sprint:'ShiftLeft',jump:'Space',gas:'KeyW',brake:'Space'})[key];if(movementKey)emitFreshInput(movementKey,true);};
  const updateAnalog=(e,origin=analogOriginRef.current)=>{const r=e.currentTarget.getBoundingClientRect(),radius=Math.max(34,Math.min(r.width,r.height)*.34),dx=(e.clientX-r.left-origin.x)/radius,dy=(e.clientY-r.top-origin.y)/radius,len=Math.hypot(dx,dy),k=len>1?1/len:1,x=dx*k,y=dy*k;setAnalogStick({x,y});window.dispatchEvent(new CustomEvent('game-analog-move',{detail:{x,y}}));};
  const startAnalog=e=>{e.preventDefault();e.stopPropagation();const r=e.currentTarget.getBoundingClientRect(),radius=Math.max(34,Math.min(r.width,r.height)*.34),origin={x:Math.max(radius,Math.min(r.width-radius,e.clientX-r.left)),y:Math.max(radius,Math.min(r.height-radius,e.clientY-r.top))};analogOriginRef.current=origin;setAnalogOrigin(origin);setAnalogActive(true);analogPointer.current=e.pointerId;e.currentTarget.setPointerCapture?.(e.pointerId);updateAnalog(e,origin);};
  const moveAnalog=e=>{if(analogPointer.current!==e.pointerId)return;e.preventDefault();updateAnalog(e);};
  const stopAnalog=e=>{if(analogPointer.current!==null&&e.pointerId!==undefined&&analogPointer.current!==e.pointerId)return;analogPointer.current=null;setAnalogActive(false);setAnalogStick({x:0,y:0});window.dispatchEvent(new CustomEvent('game-analog-move',{detail:{x:0,y:0}}));};
  const chooseWeapon=id=>{if(!ownedWeapons.some(x=>x.id===id))return;setSelectedWeapon(id);window.dispatchEvent(new CustomEvent('game-weapon-change',{detail:{weapon:id}}));setWeaponWheelOpen(false);setQuickWeaponWheelOpen(false);};
  const throwSelectedObject=()=>{
    const id=selectedWeapon,def=weaponCatalog.find(w=>w.id===id);
    if(!def||!(def.kind==='throwable'||id==='folding_chair')){setHint('เลือกขวด ระเบิด หรือเก้าอี้ก่อน');return;}
    const item=ownedWeapons.find(x=>x.id===id);if(!item)return;
    window.dispatchEvent(new CustomEvent('game-player-throw',{detail:{weapon:id}}));
    if(def.kind==='throwable'){
      const next=Math.max(0,(Number(item.ammo)||0)-1);
      setWeaponInventory(v=>({...v,items:v.items.map(x=>x.id===id?{...x,ammo:next,magazine:next}:x)}));
      if(next===0)window.dispatchEvent(new CustomEvent('game-weapon-empty',{detail:{weapon:id}}));
    }else{
      setWeaponInventory(v=>({...v,items:v.items.filter(x=>x.id!==id)}));
      setSelectedWeapon('unarmed');window.dispatchEvent(new CustomEvent('game-weapon-change',{detail:{weapon:'unarmed'}}));
    }
    setHint('ขว้าง '+def.name+' แล้ว');
  };
  const clearWeaponJam=()=>{if(!weaponJammedRef.current)return;weaponJammedRef.current=false;setWeaponJammed(false);window.dispatchEvent(new CustomEvent('game-fresh-action',{detail:{action:'clearjam',down:true}}));setHint('แก้ปืนขัดลำกล้องแล้ว • พร้อมยิง');};
  const toggleCover=()=>{const next=!coverMode;setCoverMode(next);window.dispatchEvent(new CustomEvent('game-fresh-action',{detail:{action:next?'cover':'uncover',down:true}}));setHint(next?'เข้าท่าหลบกำบังแล้ว':'ออกจากท่าหลบกำบังแล้ว');};
  const fireFromVehicle=()=>{if(!weaponUsesAmmo||weaponJammedRef.current)return;window.dispatchEvent(new CustomEvent('game-fresh-action',{detail:{action:'drivebyaim',down:true}}));window.dispatchEvent(new CustomEvent('game-player-fire',{detail:{weapon:selectedWeapon,driveBy:true}}));};
  const reloadSelectedWeapon=()=>{if(!weaponUsesAmmo||!activeWeaponItem)return;const currentMagazine=Math.max(0,Number(activeWeaponItem.magazine??Math.min(activeMagazineSize,activeAmmoTotal))||0);if(currentMagazine>0){setHint('ยังมีกระสุนในแม็กกาซีนอยู่');return;}if(activeAmmoTotal<=0){setHint('กระสุนสำรองหมดแล้ว');return;}const magazine=Math.min(activeMagazineSize,activeAmmoTotal);setWeaponInventory(v=>({...v,items:v.items.map(item=>item.id===selectedWeapon?{...item,magazine}:item)}));window.dispatchEvent(new CustomEvent('game-character-action',{detail:{action:'reload',once:true}}));setHint('บรรจุกระสุนแล้ว • '+magazine+' นัด');};
  const adminSpawnWeapon=id=>{const def=weaponCatalog.find(w=>w.id===id);if(!def)return;const ammo=def.kind==='melee'?null:({sidearm:120,smg:240,rifle:300,shotgun:80,heavy:48,throwable:6}[def.kind]||1);const magazine=def.kind==='melee'?null:Math.min(weaponMagazineSizes[id]||ammo,ammo);setWeaponInventory(v=>{const kept=(v.items||[]).filter(x=>x.id!==id);return {...v,items:[...kept,{id,ammo,magazine}].slice(-weaponCapacity)};});setSelectedWeapon(id);window.dispatchEvent(new CustomEvent('game-weapon-change',{detail:{weapon:id}}));setNotice('เสก '+def.name+' เข้าคลังและติดตั้งแล้ว');};
  const buyWeapon=id=>{const def=weaponCatalog.find(w=>w.id===id),cost=weaponPrices[id]||500;if(!def||id==='unarmed')return;if(ownedWeapons.length>=weaponCapacity){setHint('ช่องเก็บอาวุธเต็ม • ทิ้งอาวุธก่อนซื้อ');return;}if(profile.cash<cost){setHint('เงินไม่เพียงพอสำหรับซื้อ'+def.name);return;}const ammo=def.kind==='melee'?null:({sidearm:60,smg:120,rifle:180,shotgun:48,heavy:24,throwable:id==='bottle'||id==='rock'?1:3}[def.kind]||1);changeProfile({cash:profile.cash-cost});window.dispatchEvent(new CustomEvent('game-drop-weapon',{detail:{weapon:id,ammo}}));setHint('ซื้อ '+def.name+' แล้ว • ไปหยิบที่จุดรับของด้วยปุ่ม PICK UP');};
  const buyWeaponBag=()=>{if(weaponInventory.bag){setHint('มีกระเป๋าเก็บอาวุธแล้ว');return;}if(profile.cash<2500){setHint('เงินไม่เพียงพอ • กระเป๋าราคา ฿2,500');return;}changeProfile({cash:profile.cash-2500});setWeaponInventory(v=>({...v,bag:true}));setHint('ซื้อกระเป๋าเก็บอาวุธแล้ว • ความจุเพิ่มเป็น 8 ช่อง');};
  const dropWeapon=()=>{if(selectedWeapon==='unarmed'){setHint('เลือกอาวุธที่ต้องการทิ้งก่อน');return;}const item=ownedWeapons.find(x=>x.id===selectedWeapon);if(!item)return;window.dispatchEvent(new CustomEvent('game-drop-weapon',{detail:{weapon:item.id,ammo:item.ammo}}));setWeaponInventory(v=>({...v,items:v.items.filter(x=>x.id!==selectedWeapon)}));setSelectedWeapon('unarmed');window.dispatchEvent(new CustomEvent('game-weapon-change',{detail:{weapon:'unarmed'}}));setHint('ทิ้ง '+(weaponCatalog.find(w=>w.id===item.id)?.name||'อาวุธ')+' แล้ว');};
  const releaseMove=(key,e)=>{e.preventDefault();e.stopPropagation();input.current[key]=false;const movementKey=({forward:'KeyW',back:'KeyS',left:'ArrowLeft',right:'ArrowRight',sprint:'ShiftLeft',jump:'Space',gas:'KeyW',brake:'Space'})[key];if(movementKey)emitFreshInput(movementKey,false);};
  const startAutoWalk=()=>{if(drivingRef.current)return;setAutoWalking(true);window.dispatchEvent(new Event('game-auto-walk'));setHint('กำลังเดินอัตโนมัติ • หมุนกล้องเพื่อเปลี่ยนทิศทาง');};
  const stopAutoWalk=()=>{setAutoWalking(false);window.dispatchEvent(new Event('game-stop-walk'));setHint('หยุดเดินแล้ว');};
  const pressRun=e=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);window.dispatchEvent(new Event('game-stamina-use'));setSpeed(true);window.dispatchEvent(new CustomEvent('game-fresh-run',{detail:{down:true}}));};
  const releaseRun=e=>{e.preventDefault();e.stopPropagation();setSpeed(false);window.dispatchEvent(new CustomEvent('game-fresh-run',{detail:{down:false}}));};
  // Prevent stuck movement/run inputs when Android interrupts a pointer or the tab loses focus.
  useEffect(()=>{
    const releaseAll=()=>{
      input.current={forward:false,back:false,left:false,right:false,sprint:false,gas:false,brake:false,jump:false};
      setAutoWalking(false);
      window.dispatchEvent(new Event('game-stop-walk'));
      setSpeed(false);
      window.dispatchEvent(new Event('game-fresh-release'));
    };
    const onVisibility=()=>{if(document.visibilityState!=='visible')releaseAll();};
    window.addEventListener('blur',releaseAll);
    document.addEventListener('visibilitychange',onVisibility);
    return ()=>{
      window.removeEventListener('blur',releaseAll);
      document.removeEventListener('visibilitychange',onVisibility);
    };
  },[]);

  const requestLandscape=()=>{const touchMode=window.matchMedia('(pointer:coarse)').matches||window.innerWidth<900;if(!touchMode||window.innerWidth>=window.innerHeight)return;if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});screen.orientation?.lock?.('landscape').catch(()=>{});};
  const startLook=e=>{if(builderModeRef.current)return;const touchMode=window.matchMedia('(pointer:coarse)').matches||window.innerWidth<900;requestLandscape();if(touchMode&&e.clientX<window.innerWidth*0.46)return;cameraDrag.current={active:true,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture?.(e.pointerId);};
  const moveLook=e=>{if(builderModeRef.current)return;if(!cameraDrag.current.active)return;const dx=e.clientX-cameraDrag.current.x,dy=e.clientY-cameraDrag.current.y;cameraDrag.current.x=e.clientX;cameraDrag.current.y=e.clientY;/* Natural orbit direction: swipe/drag left turns the view left; drag right turns it right. Keep movement aligned to the same yaw. */window.dispatchEvent(new CustomEvent('game-camera-drag',{detail:{dx,dy}}));};
  const stopLook=()=>{cameraDrag.current.active=false;};

  return <main className={"game-shell pc-console-ui "+(panel==="builder"?"city-editor-open":"")} onPointerDownCapture={requestLandscape} onContextMenu={e=>e.preventDefault()}>
    <div className="game-view" ref={mountRef} onPointerDown={e=>{startLook(e);if(e.pointerType==="mouse"&&e.button===0)window.dispatchEvent(new CustomEvent("game-player-fire",{detail:{weapon:selectedWeapon,driveBy:drivingRef.current}}));}} onPointerMove={moveLook} onPointerUp={e=>{stopLook();if(e.pointerType==="mouse")emitFreshAction("fire",false);}} onPointerCancel={e=>{stopLook();if(e.pointerType==="mouse")emitFreshAction("fire",false);}}/>
    <div className="gta-player-bars" aria-label="สุขภาพและเกราะ"><div className="gta-player-bar"><b>♥</b><span>HEALTH</span><i><em style={{width:Math.max(0,Math.min(100,Number(survival.health)||0))+'%'}}/></i></div><div className="gta-player-bar armor"><b>⬡</b><span>ARMOR</span><i><em style={{width:armor+'%'}}/></i></div></div>
    <div className="minimap minimap-gta" role="img" aria-label="แผนที่ย่อเมืองและเส้นทาง GPS" style={{position:"fixed",left:"max(10px, env(safe-area-inset-left))",right:"auto",top:"auto",bottom:"max(10px, calc(env(safe-area-inset-bottom) + 10px))",width:"clamp(112px, 14vw, 148px)",height:"clamp(72px, 11vh, 92px)",zIndex:70,display:"block",visibility:"visible",opacity:1,pointerEvents:"none"}}><DistrictMiniMap position={playerMapPosition} wantedState={wantedState} destination={missionRoute}/><span className="minimap-north">N</span><span className="minimap-distance">{missionRoute?'GPS • '+Math.round(Math.hypot(missionRoute.x-playerMapPosition.x,missionRoute.z-playerMapPosition.z))+' m':'GPS • BANG PHLI'}</span></div>
    {staminaVisible&&<div className="stamina-hud" aria-label={'Stamina '+Math.round(stamina)+' percent'}><span>STAMINA</span><div><i style={{width:stamina+'%'}}/></div></div>}
    {driving&&<div className="vehicle-condition-hud"><span>VEHICLE</span><b>{Math.round(vehicleCondition)}%</b><i><em style={{width:vehicleCondition+'%'}}/></i>{vehicleCondition<=25&&<small>{vehicleCondition<=0?'ENGINE DISABLED • VEHICLE IMMOBILE':'ENGINE DAMAGE'}</small>}</div>}
    {driving&&<div className="vehicle-fuel-hud" aria-label={'Fuel '+Math.round(vehicleFuel.fuel)+' percent'}><span>FUEL</span><b>{Math.round(vehicleFuel.fuel)}%</b><i><em style={{width:vehicleFuel.fuel+'%'}}/></i>{vehicleFuel.fuel<=12&&<small>LOW FUEL</small>}</div>}
    {driving&&vehicleFuel.nearStation&&<><button className="fuel-refill-button" onClick={refuelCurrentVehicle} disabled={vehicleFuel.fuel>=99}>⛽ เติมน้ำมัน</button><button className="vehicle-repair-button" onClick={repairCurrentVehicle} disabled={vehicleCondition>=99}>🔧 ซ่อมรถ</button></>}
    <div className="gta-top-right">
      {cashHudVisible&&<div className={'weapon-cash-hud '+(cashHudDelta>=0?'cash-in':'cash-out')}><b>{cashHudDelta>=0?'+':'−'}฿{Math.abs(cashHudDelta).toLocaleString('th-TH')}</b></div>}
      {(wantedState.level>0||wantedState.heat>0||wantedState.escaped)&&<div className="gta-wanted-stack" aria-label={"ระดับการไล่ล่า "+wantedState.level+" ดาว"}><div className="gta-wanted-stars">{Array.from({length:6},(_,i)=><i key={i} className={i<wantedState.level?"wanted-lit":""}>★</i>)}</div><div className="wanted-heat-label"><span>ระดับการจดจำ</span><b>{Math.round(wantedState.heat||0)}/600</b></div><div className="wanted-heat-track"><i style={{width:(Math.min(100,Math.max(0,(wantedState.heat||0)/6)))+"%"}}/></div><small className="wanted-status">{wantedState.status||getWantedStatus(wantedState.level,!!wantedState.intercepted,!!wantedState.escaped)}</small></div>}
      <div className="gta-status-icons" aria-label="สถานะตัวละคร">
        <span title="เกราะ">⬡</span><span title="กระเป๋า">▤</span><span title="เสื้อผ้า">♧</span><span title="ตัวละคร">♙</span><span title="อาวุธ">⌑</span>
      </div>
      {selectedWeapon!=='unarmed'&&<div className="weapon-current-label" aria-label={'อาวุธที่ถือ '+activeWeapon.name}><div className="weapon-current-copy"><b>{activeWeapon.name}</b>{weaponUsesAmmo&&<small><strong>{activeMagazine}</strong><em>MAG</em><span>{activeReserve} RES</span></small>}</div><WeaponGlyph type={activeWeapon.icon} weaponId={activeWeapon.id}/>{weaponUsesAmmo&&<button className="weapon-reload-button" aria-label="บรรจุกระสุนใหม่" onClick={reloadSelectedWeapon}>↻</button>}</div>}
      { [{key:'hunger',icon:'🍗',label:'หิว',value:survival.hunger},{key:'thirst',icon:'💧',label:'กระหายน้ำ',value:survival.thirst},{key:'energy',icon:'⚡',label:'พลังงาน',value:survival.energy},{key:'health',icon:'♥',label:'สุขภาพ',value:survival.health}].some(x=>Number(x.value)<30)&&<div className="survival-circles" aria-label="สถานะชีวิต">{[{key:'hunger',icon:'🍗',label:'หิว',value:survival.hunger},{key:'thirst',icon:'💧',label:'กระหายน้ำ',value:survival.thirst},{key:'energy',icon:'⚡',label:'พลังงาน',value:survival.energy},{key:'health',icon:'♥',label:'สุขภาพ',value:survival.health}].filter(x=>Number(x.value)<30).map(x=><div key={x.key} className={'survival-circle '+(x.value<28?'critical':'')} title={x.label+' '+Math.round(x.value)+'%'}><span>{x.icon}</span><b>{Math.round(x.value)}</b><i style={{background:`conic-gradient(#ff4554 ${x.value*3.6}deg,#24151b 0)`}}/></div>)}</div>}

      <button className="gta-menu-trigger" aria-label="เปิดเมนูเกม" onClick={()=>setPanel(panel?'':'map')}>☰</button>
    </div>
    <div className="mobile-controls gta-controls">
      <div className="direction-pad floating-steering-pad" aria-label={driving?'จอยหมุนเลี้ยวและถอยรถ':'จอยควบคุมการเดิน'} onPointerDown={startAnalog} onPointerMove={moveAnalog} onPointerUp={stopAnalog} onPointerCancel={stopAnalog} onLostPointerCapture={stopAnalog}>
        {analogActive&&<div className="floating-steering-visual" style={{left:analogOrigin.x,top:analogOrigin.y}}><div className="floating-steering-ring"/><div className="floating-steering-knob" style={{left:analogStick.x*38,top:analogStick.y*38}}/><small>{driving?'STEER / REVERSE':'TURN / MOVE'}</small></div>}
      </div>
      <div className={driving?"action-zone vehicle-action-zone":"action-zone on-foot-action-zone"}>
        {driving?<>{weaponUsesAmmo&&<button className="action-btn gta-action-fire" aria-label="ยิงจากในรถ" onClick={fireFromVehicle}><span><WeaponGlyph type={activeWeapon.icon} weaponId={activeWeapon.id}/></span><small>DRIVE-BY</small></button>}{weaponJammed&&<button className="action-btn gta-action-jam" aria-label="แก้ปืนขัดลำกล้อง" onClick={clearWeaponJam}><span>↻</span><small>CLEAR JAM</small></button>}<button className="action-btn interact" aria-label="ลงจากรถ" onClick={toggleVehicle}>⇥<small>EXIT</small></button><button className="vehicle-pedal gas" aria-label="คันเร่ง" onPointerDown={e=>pressMove('gas',e)} onPointerUp={e=>releaseMove('gas',e)} onPointerCancel={e=>releaseMove('gas',e)} onLostPointerCapture={e=>releaseMove('gas',e)}>▲<small>GAS</small></button><button className="vehicle-pedal brake" aria-label="เบรก" onPointerDown={e=>pressMove('brake',e)} onPointerUp={e=>releaseMove('brake',e)} onPointerCancel={e=>releaseMove('brake',e)} onLostPointerCapture={e=>releaseMove('brake',e)}>■<small>BRAKE</small></button></>:<>
          {activeWeapon.kind!=='throwable'&&<button className="action-btn gta-action-fire" aria-label="ยิง / โจมตี" onPointerDown={e=>pressAction(activeWeapon.kind==='melee'?'punch':'fire',e)} onPointerUp={e=>releaseAction(activeWeapon.kind==='melee'?'punch':'fire',e)} onPointerCancel={e=>releaseAction(activeWeapon.kind==='melee'?'punch':'fire',e)} onLostPointerCapture={e=>releaseAction(activeWeapon.kind==='melee'?'punch':'fire',e)}><span><WeaponGlyph type={activeWeapon.icon} weaponId={activeWeapon.id}/></span><small>{activeWeapon.kind==='melee'?'ATTACK':'FIRE'}</small></button>}
          <button className="action-btn gta-action-jump" aria-label="กระโดด" onPointerDown={e=>pressAction('jump',e)} onPointerUp={e=>releaseAction('jump',e)} onPointerCancel={e=>releaseAction('jump',e)} onLostPointerCapture={e=>releaseAction('jump',e)}><span>↑</span><small>JUMP</small></button>
          <button className="action-btn gta-action-crouch" aria-label="นั่งยอง" onPointerDown={e=>pressAction('crouch',e)} onPointerUp={e=>releaseAction('crouch',e)} onPointerCancel={e=>releaseAction('crouch',e)} onLostPointerCapture={e=>releaseAction('crouch',e)}><span>⌄</span><small>CROUCH</small></button>
          <button className="action-btn gta-action-cover" aria-label={coverMode?'ออกจากที่กำบัง':'หลบกำบัง'} onClick={toggleCover}><span>▰</span><small>{coverMode?'UNCOVER':'COVER'}</small></button>
          {weaponJammed&&<button className="action-btn gta-action-jam" aria-label="แก้ปืนขัดลำกล้อง" onClick={clearWeaponJam}><span>↻</span><small>CLEAR JAM</small></button>}
          <button className="action-btn gta-action-punch" aria-label="ต่อย" onPointerDown={e=>pressAction('punch',e)} onPointerUp={e=>releaseAction('punch',e)} onPointerCancel={e=>releaseAction('punch',e)} onLostPointerCapture={e=>releaseAction('punch',e)}><span><WeaponGlyph type="fist"/></span><small>PUNCH</small></button>
          <button className="action-btn gta-action-kick" aria-label="เตะ" onPointerDown={e=>pressAction('kick',e)} onPointerUp={e=>releaseAction('kick',e)} onPointerCancel={e=>releaseAction('kick',e)} onLostPointerCapture={e=>releaseAction('kick',e)}><span>➤</span><small>KICK</small></button>
          {(activeWeapon.kind==='throwable'||selectedWeapon==='folding_chair')&&<button className="action-btn gta-action-throw" aria-label="ขว้างสิ่งของ" onClick={throwSelectedObject}><span>↗</span><small>THROW</small></button>}
          <button className="action-btn gta-action-pickup" aria-label="หยิบอาวุธหรือสิ่งของ" onClick={()=>window.dispatchEvent(new Event('game-pickup-nearest'))}><span>＋</span><small>PICK UP</small></button>
          {interactionNearby&&!interactionMenu&&<button className="action-btn gta-action-interact" aria-label="โต้ตอบ กด E" onClick={()=>setInteractionMenu(interactionNearby.type)}><span>E</span><small>INTERACT</small></button>}

        </>}
      </div>
    </div>

    {!driving&&<div className="gta-quick-access" aria-label="กระเป๋าและอาวุธ"><button className="gta-quick-access-btn bag-access" onClick={()=>{setWeaponWheelOpen(true);setQuickWeaponWheelOpen(false);setWeaponShopOpen(false);setTrainingOpen(false);}} aria-label="เปิดกระเป๋าและคลังอาวุธ"><span><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 9V7a6 6 0 0 1 12 0v2M8 11h16a3 3 0 0 1 3 3v12H5V14a3 3 0 0 1 3-3Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/><path d="M11 17h10v5H11z" fill="none" stroke="currentColor" strokeWidth="2"/></svg></span><small>BAG</small></button><button className="gta-quick-access-btn weapon-access" onClick={()=>{setQuickWheelTab("weapons");setQuickWeaponWheelOpen(v=>!v);setWeaponWheelOpen(false);}} aria-label="เปิดวงล้ออาวุธ"><WeaponGlyph type={activeWeapon.icon} weaponId={activeWeapon.id}/><small>WEAPON</small></button>{nearbyVehicle&&<button className="gta-quick-access-btn enter-access" aria-label="ขึ้นยานพาหนะ" onClick={toggleVehicle}><span>↗</span><small>ENTER</small></button>}</div>}
    {quickWeaponWheelOpen&&!driving&&<div className="weapon-wheel-backdrop quick-weapon-backdrop" onClick={()=>setQuickWeaponWheelOpen(false)}><section className="weapon-radial-wheel" onClick={e=>e.stopPropagation()}><nav className="weapon-radial-tabs"><button className={quickWheelTab==="weapons"?"active":""} onClick={()=>setQuickWheelTab("weapons")}>WEAPONS</button><button className={quickWheelTab==="items"?"active":""} onClick={()=>setQuickWheelTab("items")}>ITEMS</button></nav><div className="weapon-radial-center"><b>{activeWeapon.name.toUpperCase()}</b><small>{activeWeapon.kind?.toUpperCase()||'MELEE'} • {selectedWeapon==='unarmed'?'∞':(inventoryAmmo[selectedWeapon]??0)+' นัด'}</small><span>เลือกอาวุธ</span></div>{quickWheelItems.map((item,i)=>{const def=weaponCatalog.find(w=>w.id===item.id);if(!def)return null;return <button key={item.id} className={'weapon-radial-slot radial-slot-'+i+(selectedWeapon===item.id?' selected':'')} onClick={()=>chooseWeapon(item.id)} aria-label={'เลือก '+def.name}><WeaponGlyph type={def.icon} weaponId={def.id}/><b>{def.name}</b>{def.kind!=='melee'&&<small>{item.ammo??0} นัด</small>}</button>;})}<button className="weapon-radial-close" onClick={()=>setQuickWeaponWheelOpen(false)}>✕</button></section></div>}
    {weaponWheelOpen&&!driving&&<div className="weapon-wheel-backdrop" onClick={()=>{setWeaponWheelOpen(false);setTrainingOpen(false);setWeaponShopOpen(false);}}><section className="weapon-wheel weapon-wheel-expanded weapon-inventory-wheel" onClick={e=>e.stopPropagation()}>
      <header className="weapon-wheel-head"><b>WEAPON WHEEL • {ownedWeapons.length}/{weaponCapacity}</b><span>{weaponInventory.bag?'BAG EQUIPPED':'NO WEAPON BAG'}</span></header>
      <nav className="inventory-tabs"><button className={!weaponShopOpen&&!trainingOpen?'active':''} onClick={()=>{setWeaponShopOpen(false);setTrainingOpen(false);}}>คลังอาวุธ</button><button className={weaponShopOpen?'active':''} onClick={()=>{setWeaponShopOpen(true);setTrainingOpen(false);}}>ร้านค้า</button><button className={trainingOpen?'active':''} onClick={()=>{setTrainingOpen(true);setWeaponShopOpen(false);}}>ฝึกทักษะ</button></nav>
      {trainingOpen?<div className="combat-training"><h3>COMBAT TRAINING</h3><p>ฝึกจากการใช้งานจริงเพื่อปลดล็อกท่าทางใหม่</p><div><b>การยิง</b><span>ยิงรวม {combatSkills.fire}/100 • ปืนพก {combatSkills.sidearm||0}/200 • {skillStyle==='dual'?'ยิงคู่ปลดล็อกแล้ว':skillStyle==='military'?'ท่ายิงทหารปลดล็อกแล้ว':'ฝึกต่อเพื่อปลดล็อกท่ายิงทหาร'}</span><i><em style={{width:Math.min(100,combatSkills.fire)+'%'}}/></i></div><div><b>การต่อย</b><span>{combatSkills.melee}/120 • {meleeStyle==='boxing'?'ท่านักมวยปลดล็อกแล้ว':meleeStyle==='trained'?'พื้นฐานนักมวยผ่านแล้ว':'ฝึกต่อยเพื่อพัฒนาทักษะ'}</span><i><em style={{width:Math.min(100,combatSkills.melee/1.2)+'%'}}/></i></div><div><b>การเตะ</b><span>{combatSkills.kick}/100 • {kickStyle==='taekwondo'?'ท่าเทควันโดปลดล็อกแล้ว':'ฝึกเตะเพื่อปลดล็อกเทควันโด'}</span><i><em style={{width:combatSkills.kick+'%'}}/></i></div><small>ท่ายิง: ปกติ → ทหารเมื่อฝึกครบ 100 → ยิงคู่เมื่อครบ 200 (ปืนพก) • ท่าต่อย: นักมวย 60 • เทควันโด 100</small></div>
      :weaponShopOpen?<div className="weapon-shop-list"><div className="weapon-bag-offer"><div><b>กระเป๋าเก็บอาวุธ</b><small>เพิ่มความจุจาก 4 เป็น 8 ช่อง</small></div><button disabled={weaponInventory.bag||profile.cash<2500} onClick={buyWeaponBag}>{weaponInventory.bag?'ซื้อแล้ว':'ซื้อ ฿2,500'}</button></div><div className="weapon-shop-grid">{weaponCatalog.filter(w=>w.id!=='unarmed'&&!ownedWeapons.some(x=>x.id===w.id)).map(w=><button key={w.id} onClick={()=>buyWeapon(w.id)} disabled={ownedWeapons.length>=weaponCapacity||profile.cash<(weaponPrices[w.id]||500)}><WeaponGlyph type={w.icon} weaponId={w.id}/><span>{w.name}</span><b>฿{(weaponPrices[w.id]||500).toLocaleString('th-TH')}</b></button>)}</div></div>
      :<><div className={'weapon-wheel-grid inventory-slots '+(weaponCapacity===4?'four-slots':'eight-slots')}>{weaponPageItems.map((item,i)=>{const w=item?weaponCatalog.find(x=>x.id===item.id):null;return <button key={i} className={'weapon-slot slot-'+i+(w&&selectedWeapon===w.id?' selected':'')+(w?'':' empty-slot')} onClick={()=>w?chooseWeapon(w.id):setHint('ช่องว่าง • ซื้ออาวุธหรือเก็บอาวุธจากพื้น')}>{w?<><b className="weapon-wheel-model"><WeaponGlyph type={w.icon} weaponId={w.id}/></b><small>{w.name}</small>{w.kind!=='melee'&&w.id!=='unarmed'&&<em>{item.ammo??0} นัด</em>}</>:<><b className="empty-slot-plus">＋</b><small>ช่องว่าง</small></>}</button>;})}<div className="weapon-wheel-center"><b>{activeWeapon.name.toUpperCase()}</b><small>{activeWeapon.kind?.toUpperCase()||'MELEE'} • {selectedWeapon==='unarmed'?'∞':(inventoryAmmo[selectedWeapon]??0)+' นัด'}</small></div></div><div className="inventory-actions"><button onClick={dropWeapon} disabled={selectedWeapon==='unarmed'}>ทิ้งอาวุธที่เลือก</button><button onClick={()=>setWeaponShopOpen(true)}>ซื้อ / เพิ่มอาวุธ</button><small>เลือกแล้วเปลี่ยนอาวุธทันที • กระสุนหมดจะทิ้งอัตโนมัติ</small></div></>}
      <button className="weapon-wheel-close" onClick={()=>{setWeaponWheelOpen(false);setTrainingOpen(false);setWeaponShopOpen(false);}}>✕</button></section></div>}
    {panel && <section className={`game-panel ${panel==='builder'?'builder-panel':''} ${panel==='builder'&&builderTopDown?'builder-topdown':''} ${panel==='map'?'gta-map-panel':''} ${panel!=='builder'?'gta-pause-fullscreen arty-pause-v2':''} ${panel==='admin-vehicles'||panel==='admin-weapons'?'pause-spawner-panel':''}`}>
      <header className="pause-v2-header"><div className="pause-v2-brand"><span className="pause-v2-emblem">AW</span><div><small>ARTY WORLD CRIME • PAUSED</small><h2>{({main:'เกม',missions:'ภารกิจ',map:'แผนที่เมือง',graphics:'ตั้งค่ากราฟิก',jobs:'ระบบอาชีพ',wallet:'กระเป๋าเงิน',home:'บ้านและอสังหาริมทรัพย์',wardrobe:'แต่งตัวละคร',online:'ออนไลน์',roleplay:'ระบบชีวิต',animations:'คลังแอนิเมชัน',builder:'เครื่องมือสร้างเมือง',time:'เวลาและสภาพอากาศ','admin-vehicles':'ยานพาหนะ','admin-weapons':'คลังอาวุธ'})[panel]||'เมนูเกม'}</h2></div></div><div className="pause-v2-header-actions"><span>MENU / {String(panel).toUpperCase()}</span><button aria-label="กลับเข้าเกม" title="กลับเข้าเกม" onClick={()=>setPanel('')}>RESUME <b>×</b></button></div></header>
      <div className="pause-profile-strip pause-v2-profile"><div className="pause-avatar">{(profile.characterName||'AW').slice(0,2).toUpperCase()}</div><div><b>{profile.characterName||'ARTY CITIZEN'}</b><small>{'Sunday • BANG PHLI • LEVEL '+(profile.level||1)}</small></div><strong>฿{Number(profile.cash||0).toLocaleString('th-TH')}</strong></div>
      <nav className="pause-menu-tabs pause-v2-nav" aria-label="เมนูพักเกม">
        <button className={panel==='map'?'active':''} onClick={()=>setPanel('map')}>MAP</button>
        <button className={panel==='brief'?'active':''} onClick={()=>setPanel('brief')}>BRIEF</button>
        <button className={panel==='stats'?'active':''} onClick={()=>setPanel('stats')}>STATS</button>
        <button className={panel==='graphics'?'active':''} onClick={()=>setPanel('graphics')}>SETTINGS</button>
        <button className={panel==='main'?'active':''} onClick={()=>setPanel('main')}>GAME</button>
        <button className={panel==='online'?'active':''} onClick={()=>setPanel('online')}>ONLINE</button>
        <button className={panel==='builder'?'active':''} onClick={()=>setPanel('builder')}>🏗 CITY BUILDER</button>
        <button className={panel==='animations'?'active':''} onClick={()=>setPanel('animations')}>🎭 ANIMATIONS</button>
        <button className={panel==='admin-vehicles'?'active':''} onClick={()=>setPanel('admin-vehicles')}>🚗 VEHICLES</button>
        <button className={panel==='admin-weapons'?'active':''} onClick={()=>setPanel('admin-weapons')}>🔫 WEAPON SPAWNER</button>
        <button className={panel==='weather'?'active':''} onClick={()=>setPanel('weather')}>🌦 TIME / WEATHER</button>
      </nav>
      {panel==='map' && <div className="panel-content city-map-overview-workspace">
        <div className="gps-coordinate-tools">
          <label htmlFor="arty-gps-coordinate">GPS • ปักหมุดพิกัด X,Z</label>
          <div><input id="arty-gps-coordinate" value={gpsCoordinate} onChange={e=>setGpsCoordinate(e.target.value)} placeholder="ตัวอย่าง -120, 340" inputMode="decimal"/>
          <button onClick={()=>{const values=gpsCoordinate.split(/[;,\s]+/).filter(Boolean).map(Number);if(values.length!==2||!values.every(Number.isFinite)){setNotice('กรุณากรอกพิกัด X,Z เช่น -120, 340');return;}setMissionRoute({x:values[0],z:values[1]});setNotice('ปักหมุด GPS ที่ X '+values[0]+' • Z '+values[1]+' แล้ว');}}>ปักหมุด GPS</button>
          <button onClick={()=>{setMissionRoute(null);setGpsCoordinate('');setNotice('ลบหมุด GPS แล้ว');}}>ลบหมุด</button></div>
          <small>กำหนดพิกัดโลกในเกมได้โดยตรง • หมุดจะแสดงบนแผนที่</small>
        </div>
        <div className="city-map-overview-canvas"><DistrictMiniMap position={playerMapPosition} wantedState={wantedState} destination={missionRoute} className="district-map-overview" overview={true}/></div>
        <aside className="city-map-overview-side">
          <div className="info-card"><b>ตำแหน่งปัจจุบัน</b><strong>KHĀHA BANGPHLI CITY</strong><span>พิกัด X: {Math.round(playerMapPosition.x)} • Z: {Math.round(playerMapPosition.z)}</span><small>ตำแหน่งผู้เล่นแสดงด้วยลูกศรสีฟ้าบนแผนที่</small></div>
          <div className="map-legend"><b>สัญลักษณ์แผนที่</b><span><i className="map-legend-road"/> ถนนหลัก / ถนนชุมชน</span><span><i className="map-legend-water"/> คลองและทางน้ำ</span><span><i className="map-legend-player"/> ตำแหน่งผู้เล่น</span><span><i className="map-legend-route"/> เส้นทาง GPS</span></div>
        </aside>
      </div>}
      {panel==='builder' && <div className="panel-content city-builder-workspace">
        <div className="info-card"><b>ARTY ENGINE • CITY SOURCE EDITOR</b><p>โหมดมุมมองด้านบน • เลือกสินทรัพย์แล้วคลิกตำแหน่งในฉากเพื่อวาง ลากวัตถุเพื่อย้าย และใช้เครื่องมือด้านล่างเพื่อหมุน/ปรับขนาด/บันทึกผังเมือง</p><span className="connection-state">● EDIT MODE • {builderSelection?.label||'ยังไม่ได้เลือกวัตถุ'}</span></div>
        <div className="city-builder-toolbar">
          <button onClick={()=>{const editorUrl=new URL(window.location.href);editorUrl.searchParams.set('cityEditor','1');window.open(editorUrl.toString(),'_blank','noopener,noreferrer');}}>↗ เปิด City Editor แท็บใหม่</button>
          <button onClick={()=>{setBuilderTopDown(v=>{const next=!v;window.dispatchEvent(new CustomEvent('game-builder-view',{detail:{topDown:next}}));return next;});}}>{builderTopDown?'มุมมอง 3D':'มุมมองผังเมือง 2D'}</button>
          <button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-zoom',{detail:{delta:-18}}))}>＋ ซูมเข้า</button>
          <button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-zoom',{detail:{delta:18}}))}>－ ซูมออก</button>
          <button onClick={()=>window.dispatchEvent(new Event('game-builder-undo'))}>↶ Undo</button>
          <button onClick={()=>window.dispatchEvent(new Event('game-builder-redo'))}>↷ Redo</button>
          <button onClick={()=>window.dispatchEvent(new Event('game-builder-reset-view'))}>จัดมุมมองใหม่</button>
        </div>
        <label className="city-builder-search"><span>⌕</span><input value={builderSearch} onChange={e=>setBuilderSearch(e.target.value)} placeholder="ค้นหาอาคาร ถนน ป้าย และอุปกรณ์เมือง…"/><button type="button" onClick={()=>setBuilderSearch('')} aria-label="ล้างคำค้น">ล้าง</button></label>
        <div className="city-builder-categories">{[{id:'all',label:'ทั้งหมด'},{id:'road',label:'ถนน/ทางเท้า'},{id:'shop',label:'ร้านค้า/บ้าน'},{id:'service',label:'บริการเมือง'},{id:'street',label:'ของริมถนน'},{id:'light',label:'ป้าย/ไฟ'},{id:'bridge',label:'สะพาน'},{id:'green',label:'สวน/ต้นไม้'},{id:'water',label:'น้ำ/คลอง'}].map(c=><button key={c.id} className={builderCategory===c.id?'active':''} onClick={()=>setBuilderCategory(c.id)}>{c.label}</button>)}</div>
        <div className="city-builder-assets">{[
          ['roadSmall','ถนนซอย 4 ม.','road'],['roadLocal','ถนนชุมชน 8 ม.','road'],['roadMain','ถนนหลัก 12 ม.','road'],['roadHighway','ถนนใหญ่ 18 ม.','road'],['sidewalk','ฟุตบาท','road'],['crosswalk','ทางม้าลาย','road'],['speedbump','ลูกระนาด','road'],['bridge','สะพานข้ามคลอง','bridge'],['overpass','สะพานลอย','bridge'],['elevatedRoad','สะพานทางด่วน','bridge'],['tollbooth','ด่านเก็บเงินทางด่วน','service'],
          ['shop','ร้านค้าชุมชน','shop'],['townhouse','ตึกแถวไทย','shop'],['house','บ้านพักอาศัย','shop'],['restaurant','ร้านอาหาร','shop'],['seven','7-ELEVEN','shop'],['bigc','BIG C','shop'],['lotus','Lotus’s','shop'],['freshmarket','ตลาดสด','shop'],['snooker','โต๊ะสนุ๊กเกอร์','shop'],
          ['hospital','โรงพยาบาล','service'],['police','สถานีตำรวจ','service'],['school','โรงเรียน','service'],['gasstation','ปั๊มน้ำมัน','service'],['autoshop','อู่ซ่อมรถ','service'],['busStop','ที่รอรถเมล์','street'],['foodcart','รถพ่วงขายของ','street'],['marketKiosk','ซุ้มตลาดสด','street'],['tuktuk','รถตุ๊กตุ๊กไทย','street'],['japanesePickup','รถกระบะเล็กญี่ปุ่น','street'],['bicycle','รถจักรยาน','street'],
          ['payphone','ตู้โทรศัพท์','street'],['extinguisher','ตู้ดับเพลิง','street'],['postbox','ตู้ไปรษณีย์','street'],['atm','ตู้ ATM','street'],['jobBoard','ป้ายรับสมัครงาน','street'],['highwaySign','ป้ายทางหลวง','light'],['soiSign','ป้ายบอกซอย','light'],['trafficLight','ไฟจราจร','light'],['billboard','ป้ายโฆษณา','light'],['lcd','จอ LCD ห้าง','light'],['streetlight','ไฟถนน','light'],
          ['park','สวนสาธารณะ','green'],['tree','ต้นไม้','green'],['shrub','พุ่มไม้','green'],['grass','แปลงหญ้า','green'],['canal','คลอง/แหล่งน้ำ','water'],['water','บ่อน้ำ','water'],['pool','สระว่ายน้ำ','water'],['motorcycleTaxi','ซุ้มวินมอเตอร์ไซค์','street'],['songthaew','รถสองแถวไทย','street'],['roadSign','ป้ายบอกทาง/จราจร','light'],['constructionSign','ป้ายเขตก่อสร้าง','light'],['gasPump','หัวจ่ายน้ำมัน','service']
        ].filter(item=>(builderCategory==='all'||item[2]===builderCategory)&&(!builderSearch.trim()||(item[0]+' '+item[1]).toLowerCase().includes(builderSearch.trim().toLowerCase()))).map(([type,label])=><button key={type} className={builderType===type?'active':''} onClick={()=>{setBuilderType(type);window.dispatchEvent(new CustomEvent('game-builder-select',{detail:{type}}));}}><b>{label}</b><small>{type.toUpperCase()}</small></button>)}</div>
        <div className="city-builder-transform"><b>เครื่องมือวัตถุ</b><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'rotate90'}}))}>หมุน 90°</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'scale',delta:.1}}))}>ขยาย</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'scale',delta:-.1}}))}>ย่อ</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'duplicate'}}))}>ทำสำเนา</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'delete'}}))}>ลบวัตถุ</button><button onClick={()=>window.dispatchEvent(new Event('game-builder-export'))}>ส่งออกผังเมือง JSON</button><label className="city-builder-import">นำเข้าผังเมือง<input type="file" accept="application/json,.json" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());window.dispatchEvent(new CustomEvent('game-builder-import',{detail:data}));setNotice('นำเข้าผังเมืองแล้ว');}catch{setNotice('ไฟล์ผังเมืองไม่ถูกต้อง');}e.target.value='';}}/></label><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'save'}}))}>บันทึก</button><button onClick={()=>window.dispatchEvent(new Event('game-builder-clear'))}>ล้างวัตถุที่สร้างเอง</button></div>
        <small>Undo / Redo ย้อนกลับและทำซ้ำการวาง ย้าย หมุน ลบ และแก้ไขวัตถุได้ • คำแนะนำ: เลือกชิ้นส่วนจากคลัง แล้วคลิก/ลากบนฉากเพื่อวาง • ใช้ล้อเมาส์หรือปุ่มซูม • การบันทึกผังเมืองเก็บไว้ในอุปกรณ์นี้</small>
      </div>}
      {panel==='animations' && <div className="panel-content city-builder-workspace">
        <div className="info-card"><b>ARTY BENTLEY • HUMANOID MOTION LIBRARY</b><p>ท่าทางจะเล่นจากคลิปแอนิเมชันที่โหลดและรีทาร์เก็ตเข้ากับโครงกระดูกตัวละครจริง ปุ่มที่ไม่มีคลิปตรงกันจะแจ้งว่าไม่พร้อมใช้งาน ไม่สร้างคลิปปลอมขึ้นมาแทน</p><span className="connection-state">● {animationLibrary.length} CLIPS LOADED</span></div>
        <div className="city-builder-categories">{[['idle','ยืน'],['walk','เดิน'],['run','วิ่ง'],['crouch','นั่งยอง'],['sit','นั่ง'],['sitDown','นั่งลง'],['standUp','ลุกขึ้น'],['wave','โบกมือทักทาย'],['dance','เต้น'],['talk','พูดคุย'],['pickup','เก็บสิ่งของ'],['climb','ปีน'],['roll','กลิ้งหลบ'],['hitReact','แสดงอาการบาดเจ็บ'],['getUp','ลุกจากพื้น'],['cover','ตั้งการ์ดป้องกัน'],['walkBackward','เดินถอยหลัง'],['punchJab','ต่อยหมัดตรง'],['punchCross','ต่อยครอส'],['punchHook','ต่อยฮุก'],['kickFront','เตะ'],['aimPistol','เล็งปืน'],['weaponReadyRifle','ถือปืนยาว'],['shootPistol','ยิงปืน'],['reloadPistol','รีโหลด'],['clearJam','แก้ปืนขัดลำกล้อง'],['throw','ขว้างสิ่งของ'],['knifeAttack','ใช้มีด'],['openDoor','เปิดประตู'],['closeDoor','ปิดประตู'],['carjack','ขโมยรถ'],['swimForward','ว่ายน้ำ'],['swimIdle','ลอยตัวในน้ำ'],['draw','ชักอาวุธ'],['holster','เก็บอาวุธ']].map(([key,label])=><button key={key} onClick={()=>{const looping=['idle','walk','run','crouch','sit','aimPistol','weaponReadyRifle','swimForward','swimIdle','dance','talk','cover'];if(window.__artyAnimationAvailability?.[key]===false){setNotice('คลิปท่า '+label+' ยังไม่มีในชุดแอนิเมชันที่โหลด');return;}window.dispatchEvent(new CustomEvent('game-play-animation',{detail:{key,once:!looping.includes(key)}}));setNotice('เล่นท่า '+label+' แล้ว');}}>{label}</button>)}</div>
        <label>ค้นหาแอนิเมชันที่โหลดแล้ว <input value={animationSearch} onChange={e=>setAnimationSearch(e.target.value)} placeholder="ค้นหาชื่อท่า / clip key"/></label>
        <button onClick={playSelectedAnimation} disabled={!selectedAnimation}>เล่นท่าที่เลือกอีกครั้ง</button><div className="city-builder-assets">{animationLibrary.filter(item=>(item.name+' '+item.key).toLowerCase().includes(String(animationSearch||'').toLowerCase())).slice(0,100).map(item=><button key={item.key} className={selectedAnimation===item.key?'active':''} onClick={()=>{setSelectedAnimation(item.key);window.dispatchEvent(new CustomEvent('game-play-animation',{detail:{key:item.key,once:true}}));}}><b>{item.name}</b><small>{item.key} • {Number(item.duration||0).toFixed(1)}s</small></button>)}</div>
      </div>}
      {panel==='stats' && <div className="panel-content gta-stats-panel">
        <div className="stats-profile-banner"><div className="stats-avatar">AW</div><div><small>CHARACTER STATUS</small><h3>{profile.characterName||'Arty Citizen'}</h3><span>LEVEL {profile.level||1} • {profile.job||'อิสระ'}</span></div><b>฿{Number(profile.cash||0).toLocaleString('th-TH')}</b></div>
        <div className="stats-bars-grid">
          <div className="stat-meter"><span>ความแข็งแรง / STAMINA</span><b>{Math.round(stamina)}%</b><i><em style={{width:stamina+'%'}}/></i></div>
          <div className="stat-meter"><span>ความอดทน / ENDURANCE</span><b>{Math.min(100,Math.round(combatSkills.endurance||0))}%</b><i><em style={{width:Math.min(100,combatSkills.endurance||0)+'%'}}/></i></div>
          <div className="stat-meter"><span>การยิง / SHOOTING</span><b>{Math.min(100,Math.round((combatSkills.fire||0)/2))}%</b><i><em style={{width:Math.min(100,(combatSkills.fire||0)/2)+'%'}}/></i></div>
          <div className="stat-meter"><span>การต่อสู้ / STRENGTH</span><b>{Math.min(100,Math.round((combatSkills.melee||0)/2))}%</b><i><em style={{width:Math.min(100,(combatSkills.melee||0)/2)+'%'}}/></i></div>
          <div className="stat-meter"><span>การขับขี่ / DRIVING</span><b>{Math.min(100,Math.round(profile.drivingSkill||0))}%</b><i><em style={{width:Math.min(100,profile.drivingSkill||0)+'%'}}/></i></div>
          <div className="stat-meter"><span>การบิน / FLYING</span><b>{Math.min(100,Math.round(profile.flyingSkill||0))}%</b><i><em style={{width:Math.min(100,profile.flyingSkill||0)+'%'}}/></i></div>
          <div className="stat-meter"><span>กลั้นหายใจใต้น้ำ / LUNG CAPACITY</span><b>{Math.min(100,Math.round(profile.lungCapacity||0))}%</b><i><em style={{width:Math.min(100,profile.lungCapacity||0)+'%'}}/></i></div>
          <div className="stat-meter"><span>ความฟิต / FITNESS</span><b>{Math.min(100,Math.round(profile.fitness||0))}%</b><i><em style={{width:Math.min(100,profile.fitness||0)+'%'}}/></i></div>
          <div className="stat-meter"><span>ความอึด / ENDURANCE</span><b>{Math.min(100,Math.round(profile.endurance||combatSkills.endurance||0))}%</b><i><em style={{width:Math.min(100,profile.endurance||combatSkills.endurance||0)+'%'}}/></i></div>
          <div className="stat-meter"><span>ความเคารพ / RESPECT</span><b>{Number(profile.respect||0).toLocaleString('th-TH')}</b><i><em style={{width:Math.min(100,Number(profile.respect||0)%101)+'%'}}/></i></div>
        </div>
        <div className="survival-stats-grid"><div><span>ความหิว</span><b>{Math.round(survival.hunger)}%</b><i><em style={{width:survival.hunger+'%'}}/></i></div><div><span>กระหายน้ำ</span><b>{Math.round(survival.thirst)}%</b><i><em style={{width:survival.thirst+'%'}}/></i></div><div><span>พลังงาน</span><b>{Math.round(survival.energy)}%</b><i><em style={{width:survival.energy+'%'}}/></i></div><div><span>สุขภาพ</span><b>{Math.round(survival.health)}%</b><i><em style={{width:survival.health+'%'}}/></i></div></div>
        <div className="survival-consumables"><button onClick={()=>{if(profile.cash<60){setNotice("เงินไม่พอซื้ออาหาร");return;}changeProfile({cash:profile.cash-60});window.dispatchEvent(new CustomEvent('game-survival-consume',{detail:{kind:'food',amount:38,energy:8}}));setNotice("รับประทานอาหารแล้ว • ความหิวลดลง");}}>🍛 ซื้ออาหาร ฿60</button><button onClick={()=>{if(profile.cash<25){setNotice("เงินไม่พอซื้อน้ำ");return;}changeProfile({cash:profile.cash-25});window.dispatchEvent(new CustomEvent('game-survival-consume',{detail:{kind:'drink',amount:45}}));setNotice("ดื่มน้ำแล้ว • ความกระหายลดลง");}}>🥤 ซื้อน้ำ ฿25</button><button onClick={()=>{if(profile.cash<180){setNotice("เงินไม่พอซื้อชุดปฐมพยาบาล");return;}changeProfile({cash:profile.cash-180});window.dispatchEvent(new CustomEvent('game-survival-consume',{detail:{kind:'medkit',amount:30}}));setNotice("ใช้ชุดปฐมพยาบาลแล้ว • ฟื้นฟูสุขภาพ 30%");}}>🩹 ชุดปฐมพยาบาล ฿180</button><button onClick={()=>{if(driving){setNotice("ต้องลงจากรถก่อนพัก");return;}window.dispatchEvent(new Event('game-player-rest'));setNotice("พักฟื้นแล้ว • ฟื้นฟูพลังงานและความเหนื่อย");}}>🛏️ พักฟื้น</button></div>
        <div className="stats-facts"><div><small>อาชีพ</small><b>{profile.job||'อิสระ'}</b></div><div><small>บ้าน</small><b>{profile.home||'ยังไม่มีบ้าน'}</b></div><div><small>ภารกิจสำเร็จ</small><b>{profile.completed||0}</b></div><div><small>ทักษะต่อย</small><b>{meleeStyle==='boxing'?'นักมวย':meleeStyle==='trained'?'ฝึกแล้ว':'พื้นฐาน'}</b></div><div><small>ทักษะยิง</small><b>{skillStyle==='dual'?'ปืนคู่':skillStyle==='military'?'ท่าทหาร':'ปกติ'}</b></div><div><small>ทักษะเตะ</small><b>{kickStyle==='taekwondo'?'เทควันโด้':'พื้นฐาน'}</b></div><div><small>ยานพาหนะล่าสุด</small><b>{vehicleIdentity}</b></div><div><small>การพรางตัว</small><b>{identityMask}%</b></div></div>
        <button className="stats-training-link" onClick={()=>{setPanel('main');setTrainingOpen(true);setWeaponWheelOpen(true);}}>🎯 ไปยังระบบฝึกทักษะ</button>
      </div>}
      {panel==='online' && <div className="panel-content"><div className="info-card"><b>🌐 ห้องออนไลน์ — เตรียมระบบ</b><p>ตอนนี้เกมยังเป็นโหมดผู้เล่นคนเดียว ข้อมูลตัวละครและระบบเกมบันทึกในเครื่อง ยังไม่มีเซิร์ฟเวอร์ Multiplayer ที่เชื่อมผู้เล่นจริง</p><span className="connection-state">● LOCAL MODE</span></div><p>ขั้นตอนถัดไป: เชื่อมบัญชีผู้เล่น ห้องเกม ตำแหน่งเรียลไทม์ และระบบป้องกันโกงบนเซิร์ฟเวอร์</p></div>}
      {panel==='admin-vehicles' && <div className="panel-content city-builder-workspace">
        <div className="info-card"><b>VEHICLE SPAWNER</b><p>เลือกยานพาหนะเพื่อสร้างด้านหน้าตัวละคร • รถที่เสกจะเพิ่มระบบขับขี่และการชนกับตัวละคร</p></div>
        <div className="panel-grid">{[['sedan','🚘','รถเก๋ง'],['pickup','🛻','รถกระบะ'],['police','🚔','รถตำรวจ'],['motorcycle','🏍️','มอเตอร์ไซค์'],['taxi','🚕','แท็กซี่'],['suv','🚙','SUV'],['delivery','🚐','รถส่งของ'],['kenneySedan','🚗','รถเก๋งสำรอง'],['kenneyPolice','🚓','รถตำรวจสำรอง']].map(([kind,icon,label])=><button key={kind} onClick={()=>spawnAdminVehicle(kind)}><b>{icon}</b><span>{label}</span><small>SPAWN</small></button>)}</div>
      </div>}
      {panel==='admin-weapons' && <div className="panel-content city-builder-workspace">
        <div className="info-card"><b>WEAPON SPAWNER</b><p>เลือกอาวุธเพื่อเพิ่มเข้าคลังและติดตั้งทันที • กระสุนเริ่มต้นกำหนดตามประเภทอาวุธ</p></div>
        <div className="city-builder-assets">{weaponCatalog.filter(w=>w.id!=='unarmed').map(w=><button key={w.id} onClick={()=>adminSpawnWeapon(w.id)}><WeaponGlyph type={w.icon} weaponId={w.id}/><b>{w.name}</b><small>{String(w.kind||'weapon').toUpperCase()}</small></button>)}</div>
      </div>}
      {panel==='weather' && <div className="panel-content city-builder-workspace">
        <div className="info-card"><b>WORLD TIME & WEATHER</b><p>เลือกสภาพอากาศของเมือง • วงจรเวลาอัตโนมัติจะสลับกลางวันและกลางคืนเอง</p></div>
        <div className="city-builder-categories">{[['clear','☀️','ท้องฟ้าโปร่ง'],['cloudy','☁️','มีเมฆ'],['fog','🌫️','หมอก'],['rain','🌧️','ฝนตก'],['storm','⛈️','พายุฝน']].map(([weather,icon,label])=><button key={weather} onClick={()=>{window.dispatchEvent(new CustomEvent('game-weather-change',{detail:{weather}}));setNotice('เปลี่ยนสภาพอากาศ: '+label);}}>{icon} {label}</button>)}</div>
        <div className="info-card"><b>ควบคุมกลางวัน / กลางคืน</b><p>{isGameAdmin?'ผู้ดูแลสามารถกำหนดเวลาโลกได้':'วงจรเวลาโลกเดินอัตโนมัติ'}</p><div className="city-builder-categories">{[['06:00',6],['12:00',12],['18:00',18],['00:00',0]].map(([label,hours])=><button key={label} disabled={!isGameAdmin} onClick={()=>{setAdminClock({enabled:true,hours});setNotice('ตั้งเวลาโลกเป็น '+label+' แล้ว');}}>{label}</button>)}<button disabled={!isGameAdmin} onClick={()=>{setAdminClock({enabled:false,hours:12});setNotice('เปิดวงจรเวลาอัตโนมัติแล้ว');}}>AUTO</button></div></div>
      </div>}

      {interactionNearby&&!interactionMenu&&<div className="world-interaction-prompt" role="status"><span>● INTERACTION</span><b>กด E</b><small>{interactionNearby.label}</small></div>}
      {interactionMenu&&<div className="world-interaction-backdrop" onClick={()=>setInteractionMenu('')}><section className="world-interaction-panel" onClick={e=>e.stopPropagation()}>
        <header><div><small>ARTY WORLD • INTERACTION</small><h2>{interactionMenu==='gas'?'สถานีบริการน้ำมัน':interactionMenu==='atm'?'ตู้ ATM':interactionMenu==='repair'?'ศูนย์ซ่อมรถ':interactionMenu==='hospital'?'โรงพยาบาล':interactionMenu==='shop'?'ร้านค้า / จุดบริการ':'บริการ'}</h2></div><button onClick={()=>setInteractionMenu('')}>✕</button></header>
        {interactionMenu==='gas'&&<div className="world-interaction-body">
          {!driving&&<p className="interaction-warning">จอดรถไว้ใกล้หัวจ่ายก่อนยืนยัน ระบบจะเติมให้ยานพาหนะที่เลือกอยู่</p>}
          <p>เลือกชนิดน้ำมันและระบุยอดเงินที่ต้องการเติม ระบบคำนวณลิตรและหักเงินสดเมื่อยืนยัน</p>
          <label>ชนิดน้ำมัน<select value={fuelGrade} onChange={e=>setFuelGrade(e.target.value)}><option value="91">แก๊สโซฮอล์ 91 • ฿36/ลิตร</option><option value="92">แก๊สโซฮอล์ 92 • ฿38/ลิตร</option><option value="diesel">ดีเซล • ฿33/ลิตร</option><option value="epower">E-Power • ฿30/ลิตร</option></select></label>
          <label>ยอดเงินที่ต้องการจ่าย (บาท)<input type="number" min="1" max={profile.cash||0} value={fuelPayment} onChange={e=>setFuelPayment(e.target.value)}/></label>
          <div className="interaction-summary"><span>เงินสดคงเหลือ</span><b>฿{Number(profile.cash||0).toLocaleString('th-TH')}</b><span>น้ำมันในถัง</span><b>{Math.round(vehicleFuel.fuel)}%</b><span>ประมาณการลิตร</span><b>{(Math.min(Math.max(0,100-vehicleFuel.fuel),(Number(fuelPayment)||0)/(({'91':36,'92':38,'diesel':33,'epower':30})[fuelGrade]||36))).toFixed(2)} L</b></div>
          <button className="interaction-primary" onClick={commitFuelPurchase}>ยืนยันเติมน้ำมันและชำระเงิน</button>
        </div>}
        {interactionMenu==='repair'&&<div className="world-interaction-body"><p>นำรถหรือมอเตอร์ไซค์จอดในจุดซ่อม ระบบตรวจสภาพและคำนวณค่าซ่อมตามความเสียหาย</p><div className="interaction-summary"><span>สภาพยานพาหนะ</span><b>{Math.round(vehicleCondition)}%</b><span>ค่าซ่อมโดยประมาณ</span><b>฿{Math.ceil((100-vehicleCondition)*35).toLocaleString('th-TH')}</b></div><button className="interaction-primary" onClick={commitRepairService} disabled={!driving||vehicleCondition>=99}>ยืนยันซ่อมยานพาหนะ</button>{!driving&&<p className="interaction-warning">ต้องขับรถเข้ามาใกล้จุดบริการก่อน</p>}</div>}
        {interactionMenu==='hospital'&&<div className="world-interaction-body"><p>บริการรักษาพยาบาลและฟื้นฟูสุขภาพตัวละคร</p><div className="interaction-summary"><span>สุขภาพปัจจุบัน</span><b>{Math.round(survival.health)}%</b><span>ค่ารักษา</span><b>฿250</b><span>เงินสด</span><b>฿{Number(profile.cash||0).toLocaleString('th-TH')}</b></div><button className="interaction-primary" onClick={commitHospitalService} disabled={driving||survival.health>=100}>รักษาพยาบาล • ฟื้นฟูเต็ม</button>{driving&&<p className="interaction-warning">ลงจากรถก่อนเข้ารับการรักษา</p>}</div>}
        {interactionMenu==='shop'&&<div className="world-interaction-body"><p>เลือกซื้อของใช้เพื่อฟื้นฟูสถานะตัวละคร</p><div className="interaction-summary"><span>เงินสดคงเหลือ</span><b>฿{Number(profile.cash||0).toLocaleString('th-TH')}</b><span>ความหิว</span><b>{Math.round(survival.hunger)}%</b><span>ความกระหาย</span><b>{Math.round(survival.thirst)}%</b></div><div className="interaction-actions"><button onClick={()=>buyServiceItem('food')}>🍛 ซื้ออาหาร • ฿60</button><button onClick={()=>buyServiceItem('drink')}>🥤 ซื้อน้ำ • ฿25</button></div></div>}
        {interactionMenu==='atm'&&<div className="world-interaction-body">
          <p>เลือกบริการทางการเงิน • ยอดเงินในบัญชี ฿{Number(profile.bankBalance||0).toLocaleString('th-TH')}</p><p className="interaction-warning">บัญชีและรายการโอนในรุ่นนี้เป็นข้อมูลจำลองที่บันทึกในเครื่อง ยังไม่ใช่ธุรกรรมเงินจริงหรือระบบออนไลน์</p>
          <div className="interaction-actions"><button className={atmTarget==='deposit'?'selected':''} onClick={()=>setAtmTarget('deposit')}>ฝากเงิน</button><button className={atmTarget==='withdraw'?'selected':''} onClick={()=>setAtmTarget('withdraw')}>ถอนเงิน</button><button className={atmTarget==='transfer'?'selected':''} onClick={()=>setAtmTarget('transfer')}>โอนเงิน</button><button className={atmTarget==='pay'?'selected':''} onClick={()=>setAtmTarget('pay')}>จ่ายบิล</button></div>
          {atmTarget==='transfer'&&<label>เลขบัญชีปลายทาง<input inputMode="numeric" value={atmAccount} onChange={e=>setAtmAccount(e.target.value)} placeholder="กรอกเลขบัญชีผู้รับ"/></label>}
          {atmTarget==='pay'&&<label>ประเภทบิล<select value={atmBill} onChange={e=>setAtmBill(e.target.value)}><option value="electric">ค่าไฟฟ้า</option><option value="water">ค่าน้ำประปา</option><option value="internet">ค่าอินเทอร์เน็ต</option></select></label>}
          <label>จำนวนเงิน (บาท)<input type="number" min="1" value={atmAmount} onChange={e=>setAtmAmount(e.target.value)}/></label>
          <div className="interaction-summary"><span>เงินสด</span><b>฿{Number(profile.cash||0).toLocaleString('th-TH')}</b><span>เงินในบัญชี</span><b>฿{Number(profile.bankBalance||0).toLocaleString('th-TH')}</b></div>
          <button className="interaction-primary" onClick={commitAtmTransaction}>ยืนยันรายการ</button>
        </div>}
      </section></div>}
      {notice&&<div className="game-notice">{notice}<button onClick={()=>setNotice('')}>ตกลง</button></div>}
    </section>}

  </main>;
}

createRoot(document.getElementById('root')).render(<Game />);
