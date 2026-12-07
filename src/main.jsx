import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinnedModel } from 'three/addons/utils/SkeletonUtils.js';
import './style.css';
import { createFreshWorld } from './freshWorld.js';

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
  const mapX=x=>(x+1000)/2000*1000;
  const mapY=z=>(z+950)/2400*1200;
  const route3268X=z=>-980+160*((1250-z)/1510);
  const playerX=mapX(position.x),playerY=mapY(position.z);
  const playerRotation=(Number(position.yaw)||0)*180/Math.PI+180;
  const verticalRoads=[...Array.from({length:33},(_,i)=>-720+i*45),-150,-75,0,75,150,300,600].filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>a-b);
  const horizontalRoads=[-910,-780,-650,-590,-490,-420,-300,-275,-205,-145,-78,-5,95,195,295,395,495,595,695,850,980,1110,1240,1370];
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
    {x:-150,z:845,label:'⌂',name:'หมู่บ้านและบ้านพัก',kind:'home'},
    {x:350,z:945,label:'⌂',name:'ชุมชนบ้านพัก',kind:'home'},
    {x:-350,z:945,label:'⌂',name:'ห้องเช่า',kind:'home'},
    {x:50,z:445,label:'⚒',name:'อู่ซ่อมรถ',kind:'service'},
    {x:750,z:445,label:'T',name:'จุดจอดแท็กซี่',kind:'transport'},
    {x:-750,z:445,label:'T',name:'จุดจอดรถสองแถว',kind:'transport'},
    {x:250,z:1145,label:'F',name:'โรงงาน',kind:'industrial'},
    {x:-550,z:1145,label:'F',name:'โรงงาน',kind:'industrial'},
    {x:50,z:145,label:'
  const district=position.z<-600?'นิคมอุตสาหกรรม':position.z<-245?'เขตถนนสายหลัก 1006':position.z<735?'เคหะบางพลีและเมืองใหม่':position.z<1450?'ชุมชนฝั่งใต้คลองบางปู':'เขตชานเมือง';
  return <div className="district-plan">
    <div className="district-plan-header">
      <b>แผนที่เมืองเชื่อมต่อ • เคหะบางพลี – บางเสาธง</b>
      <small>แผนที่อ้างอิงพิกัดโลกในเกมเดียวกัน • ทิศเหนืออยู่ด้านบน • แสดงตำแหน่งผู้เล่นแบบเรียลไทม์</small>
    </div>
    <div className="map-live-readout"><span><i className="map-live-dot"/> ตำแหน่งปัจจุบัน</span><b>{district}</b><small>X {position.x.toFixed(1)} • Z {position.z.toFixed(1)}</small></div>
    <svg className="district-plan-svg live-city-map" viewBox="0 0 1000 1200" role="img" aria-label="แผนที่เมืองทั้งผืน มีถนน 1006 ถนน 3268 คลองบางปู เขตโรงงาน เขตเคหะ และตำแหน่งผู้เล่น">
      <defs>
        <pattern id="live-map-ground" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#777b7e"/><path d="M0 8L26 2M3 26L19 0" stroke="#aeb2b4" strokeWidth="1" opacity=".28"/></pattern>
        <pattern id="live-map-industrial" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#62676b"/><path d="M0 4H18M0 12H18" stroke="#aeb3b6" strokeWidth="2"/></pattern>
        <filter id="live-player-glow"><feGaussianBlur stdDeviation="5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="1000" height="1200" fill="url(#live-map-ground)"/>
      <rect x="0" y={mapY(-950)} width="1000" height={mapY(-245)-mapY(-950)} fill="#aeb2b4" opacity=".16"/>
      <rect x="0" y={mapY(-910)} width="1000" height={mapY(-650)-mapY(-910)} fill="url(#live-map-industrial)" opacity=".76"/>
      {Array.from({length:7},(_,row)=>Array.from({length:12},(_,col)=><rect key={'factory-'+row+'-'+col} x={mapX(-680+col*115)} y={mapY(-175-row*65)} width="39" height="22" rx="2" fill="#9da2a5" stroke="#d9dcdd" strokeWidth="1.5"/>))}
      {horizontalRoads.map((z,i)=><g key={'hr-'+i}><rect x="0" y={mapY(z)-3.4} width="1000" height="6.8" fill="#343d40"/><path d={'M0 '+mapY(z)+'H1000'} stroke="#c9c9b9" strokeWidth=".8" strokeDasharray="12 12"/></g>)}
      {verticalRoads.map((x,i)=><g key={'vr-'+i}><rect x={mapX(x)-2.8} y="0" width="5.6" height="1200" fill="#343d40"/><path d={'M'+mapX(x)+' 0V1200'} stroke="#b9b9aa" strokeWidth=".7" strokeDasharray="9 12"/></g>)}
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
      <path d={'M0 '+mapY(-245)+'H1000'} stroke="#858d92" strokeWidth="18" fill="none"/>
      <path d={'M0 '+mapY(-245)+'H1000'} stroke="#c4c9cb" strokeWidth="1.8" fill="none"/>
      <text x="500" y={mapY(-245)-10} fill="#e7ffff" fontSize="14" fontWeight="bold" textAnchor="middle">คลองหัวเกลือ • คลองด้านเหนือ</text>
      <path d={'M0 '+mapY(735)+'H1000'} stroke="#858d92" strokeWidth="24" fill="none"/>
      <path d={'M0 '+mapY(735)+'H1000'} stroke="#c4c9cb" strokeWidth="2" fill="none"/>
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
      <g opacity=".65">
        {[-720,-540,-360,-180,0,180,360,540,720].map((x,i)=><rect key={'bridge-'+i} x={mapX(x)-4} y={mapY(735)-15} width="8" height="30" fill="#d1d6c9" stroke="#27343a" strokeWidth="1"/>)}
      </g>
      <g opacity=".34">
        {Array.from({length:7},(_,row)=>Array.from({length:20},(_,col)=><rect key={'house-'+row+'-'+col} x={mapX(-690+col*70)} y={mapY(45+row*100)-13} width="21" height="24" rx="2" fill="#b5b9bb" stroke="#e5e7e8" strokeWidth="1"/>))}
        {Array.from({length:4},(_,row)=>Array.from({length:12},(_,col)=><rect key={'south-'+row+'-'+col} x={mapX(-450+col*82)} y={mapY(915+row*130)-11} width="20" height="20" rx="2" fill="#c5b69a" stroke="#e9d7b7" strokeWidth="1"/>))}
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
    </svg>
    <div className="district-plan-legend"><span><i className="legend-player"/> ผู้เล่น / GPS</span><span>▣ ร้านค้า / ห้าง / ตลาด</span><span>✚ โรงพยาบาล / สถานีตำรวจ / โรงเรียน</span><span>⌂ บ้าน / ห้องเช่า</span><span>⚒ บริการ / ปั๊มน้ำมัน / อู่</span><span>━ คลองและสะพาน</span></div>
  </div>;
}
function DistrictMiniMap({position={x:-9,z:18,yaw:0},wantedState={}}){
  const x=v=>(v+1000)/2000*1000,y=v=>(v+950)/2400*1200;
  const vertical=[...Array.from({length:33},(_,i)=>-720+i*45),-150,-75,0,75,150,300,600];
  const horizontal=[-910,-780,-650,-590,-490,-420,-300,-275,-205,-145,-78,-5,95,195,295,395,495,595,695,850,980,1110,1240,1370];
  const pois=[[-562.5,345,'P'],[500,345,'H'],[382.5,345,'BC'],[202.5,245,'7'],[-382.5,545,'L'],[562.5,545,'M'],[650,45,'G'],[-150,845,'⌂'],[50,445,'⚒']];
  return <svg className="minimap-live-svg" viewBox="0 0 1000 1200" preserveAspectRatio="none" aria-hidden="true">
    <rect width="1000" height="1200" fill="#777b7e"/>
    <g stroke="#aeb2b5" strokeWidth="1" opacity=".24">{Array.from({length:36},(_,i)=><path key={'gridx'+i} d={'M'+(i*30)+' 0V1200'}/>)}{Array.from({length:42},(_,i)=><path key={'gridy'+i} d={'M0 '+(i*30)+'H1000'}/>)}</g>
    {horizontal.map((z,i)=><path key={'mh'+i} d={'M0 '+y(z)+'H1000'} stroke={Math.abs(z+78)<1?'#e6e7e7':'#e2e4e5'} strokeWidth={Math.abs(z+78)<1?16:6} opacity=".95"/>)}
    {vertical.map((v,i)=><path key={'mv'+i} d={'M'+x(v)+' 0V1200'} stroke="#e0e2e3" strokeWidth="5" opacity=".94"/>)}
    <path d={'M'+x(-980)+' '+y(1250)+'L'+x(-820)+' '+y(-260)} stroke="#f0f1f1" strokeWidth="22" fill="none"/>
    <path d={'M'+x(-980)+' '+y(1250)+'L'+x(-820)+' '+y(-260)} stroke="#686d71" strokeWidth="17" fill="none"/>
    <path d={'M0 '+y(-245)+'H1000M0 '+y(735)+'H1000'} stroke="#8c969b" strokeWidth="17" fill="none"/>
    {Array.from({length:8},(_,row)=>Array.from({length:18},(_,col)=><rect key={'mb'+row+'-'+col} x={x(-680+col*78)} y={y(25+row*118)} width="23" height="30" fill="#50565a" stroke="#bfc3c5" strokeWidth="2"/>))}
    {pois.map(([px,pz,label],i)=><g key={'mp'+i} transform={'translate('+x(px)+' '+y(pz)+')'}><circle r="17" fill="#555b60" stroke="#f5f5f5" strokeWidth="4"/><text y="6" textAnchor="middle" fontSize="17" fill="#fff" fontWeight="bold">{label}</text></g>)}
    {wantedState.level>0&&wantedState.zone&&<circle cx={x(wantedState.zone.x)} cy={y(wantedState.zone.z)} r={wantedState.zone.radius/2} fill="#ed2525" fillOpacity=".18" stroke="#ff3030" strokeWidth="7" strokeDasharray="16 10"/>}
    {(wantedState.police||[]).map((p,i)=><g key={'pol'+i} transform={'translate('+x(p.x)+' '+y(p.z)+')'}><circle r="13" fill="#d92e39" stroke="#fff" strokeWidth="3"/><path d="M-8 0H8M0 -8V8" stroke="#fff" strokeWidth="4"/></g>)}
    <g transform={'translate('+x(position.x)+' '+y(position.z)+') rotate('+(-position.yaw*180/Math.PI)+')'}><circle r="22" fill="#fff" fillOpacity=".25"/><path d="M0 -25L15 16L0 9L-15 16Z" fill="#fff" stroke="#202326" strokeWidth="5"/></g>
  </svg>;
}
function WeaponGlyph({type='pistol'}){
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
  const [panel, setPanel] = useState('');
  const [profile, setProfile] = useState(() => {
    const defaults={cash:5000,level:1,xp:0,job:'อิสระ',home:'ยังไม่มีบ้าน',outfit:'ชุดพลเมือง',outfitColor:0x39434d,skinColor:0xc98f6d,hairColor:0x211b19,completed:0};
    try { return {...defaults,...JSON.parse(localStorage.getItem('arty-world-profile')||'{}')}; }
    catch { return defaults; }
  });
  const [activeMission, setActiveMission] = useState('');
  const [notice, setNotice] = useState('');
  const [rainMode, setRainMode] = useState(false);
  const [playerMapPosition,setPlayerMapPosition]=useState({x:-9,z:18,yaw:0});
  const [wantedState,setWantedState]=useState({level:0,zone:null,police:[],escaped:false});
  const [cameraHeading,setCameraHeading]=useState(0);
  const [cameraTurnDirection,setCameraTurnDirection]=useState('none');
  const [analogStick,setAnalogStick]=useState({x:0,y:0});
  const analogPointer=useRef(null);
  const [weaponWheelOpen,setWeaponWheelOpen]=useState(false);
  const [selectedWeapon,setSelectedWeapon]=useState('unarmed');
  const weaponCatalog=[{id:'unarmed',name:'มือเปล่า',icon:'fist',ammo:'-'},{id:'pistol',name:'ปืนพก',icon:'pistol',ammo:'20 / 80'},{id:'smg',name:'ปืนกลมือ',icon:'smg',ammo:'30 / 120'},{id:'rifle',name:'ปืนไรเฟิล',icon:'rifle',ammo:'30 / 180'},{id:'shotgun',name:'ลูกซอง',icon:'shotgun',ammo:'8 / 32'},{id:'bat',name:'ไม้เบสบอล',icon:'bat',ammo:'-'}];
  const activeWeapon=weaponCatalog.find(w=>w.id===selectedWeapon)||weaponCatalog[0];
  useEffect(()=>{
    const onMap=e=>{const d=e.detail||{};setPlayerMapPosition({x:Number(d.x)||0,z:Number(d.z)||0,yaw:Number(d.yaw)||0});};
    const onHeading=e=>{const d=e.detail||{};setCameraHeading(Number(d.yaw)||0);if(d.direction&&d.direction!=='none')setCameraTurnDirection(d.direction);};
    const onWanted=e=>{const d=e.detail||{};setWantedState({level:Math.max(0,Math.min(5,Number(d.level)||0)),zone:d.zone||null,police:Array.isArray(d.police)?d.police:[],escaped:!!d.escaped});};
    window.addEventListener('game-map-position',onMap);
    window.addEventListener('game-wanted-state',onWanted);
    window.addEventListener('game-camera-heading',onHeading);
    return()=>{window.removeEventListener('game-wanted-state',onWanted);window.removeEventListener('game-map-position',onMap);window.removeEventListener('game-camera-heading',onHeading);};
  },[]);
  const [builderType,setBuilderType]=useState('shop');
  const [builderTopDown,setBuilderTopDown]=useState(false);
  const [builderCategory,setBuilderCategory]=useState('all');
  const [builderSelection,setBuilderSelection]=useState(null);
  useEffect(()=>{const onSelection=e=>setBuilderSelection(e.detail||null);window.addEventListener('game-builder-selection',onSelection);return()=>window.removeEventListener('game-builder-selection',onSelection);},[]);
  const [animationLibrary,setAnimationLibrary]=useState([]);
  const [selectedAnimation,setSelectedAnimation]=useState('');
  const [adminClock,setAdminClock]=useState(()=>{try{return JSON.parse(localStorage.getItem('arty-world-admin-clock')||'{"enabled":false,"hours":12}');}catch{return {enabled:false,hours:12};}});
  const isGameAdmin=profile.role==='admin'||profile.isAdmin===true;
  useEffect(()=>{try{localStorage.setItem('arty-world-admin-clock',JSON.stringify(adminClock));}catch{}window.__artyAdminClock=adminClock;},[adminClock]);
  const [graphicsMode,setGraphicsMode]=useState(()=>{try{return localStorage.getItem('arty-world-graphics')||'high';}catch{return 'high';}});
  useEffect(()=>{try{localStorage.setItem('arty-world-graphics',graphicsMode);}catch{}window.__artyGraphicsMode=graphicsMode;window.dispatchEvent(new CustomEvent('game-graphics-change',{detail:{mode:graphicsMode}}));},[graphicsMode]);
  useEffect(() => { try { localStorage.setItem('arty-world-profile', JSON.stringify(profile)); } catch {} window.__artyProfile=profile; window.dispatchEvent(new CustomEvent('game-profile-change',{detail:profile})); }, [profile]);
  const changeProfile = patch => setProfile(p => ({...p,...patch}));
  const chooseJob = job => { changeProfile({job}); setNotice('รับอาชีพ '+job+' แล้ว'); };
  const buyHome = (name,cost) => { if(profile.cash<cost){setNotice('เงินไม่เพียงพอ');return;} changeProfile({cash:profile.cash-cost,home:name});setNotice('ซื้อ '+name+' สำเร็จ'); };
  const chooseOutfit = (outfit,color) => { changeProfile({outfit,outfitColor:color,characterAsset:''});window.dispatchEvent(new CustomEvent('game-change-outfit',{detail:{outfit,color}}));setNotice('เปลี่ยนเป็น '+outfit+' แล้ว'); };
  const chooseCharacterAsset=asset=>{changeProfile({characterAsset:asset});window.dispatchEvent(new CustomEvent('game-profile-change',{detail:{...profile,characterAsset:asset}}));setNotice('เปลี่ยนโมเดลตัวละครแล้ว');};
  const chooseCharacterColor=(kind,color)=>{changeProfile({[kind]:color});window.dispatchEvent(new CustomEvent('game-change-character',{detail:{[kind]:color}}));setNotice('บันทึกการปรับแต่งตัวละครแล้ว');};
  const chooseAvatarPart=(key,value)=>{const avatarParts={...(profile.avatarParts||{}),[key]:value};changeProfile({avatarParts});window.dispatchEvent(new CustomEvent('game-avatar-customize',{detail:avatarParts}));setNotice('ปรับแต่งตัวละครแล้ว');};
  const startMission = (name,x,z) => { setActiveMission(name);window.dispatchEvent(new CustomEvent('game-start-mission',{detail:{name,x,z}}));setPanel('');setNotice('รับภารกิจแล้ว: '+name+' • ไปยังจุดหมายบนแผนที่'); };
  useEffect(()=>{const arrived=()=>{setActiveMission('');setProfile(p=>({...p,cash:p.cash+750,xp:p.xp+100,completed:p.completed+1}));setNotice('ถึงจุดหมายแล้ว! ภารกิจสำเร็จ รับ ฿750 และ 100 XP');};window.addEventListener('game-mission-arrived',arrived);return()=>window.removeEventListener('game-mission-arrived',arrived);},[]);
  useEffect(()=>{const ready=e=>{const items=e.detail?.items||[];setAnimationLibrary(items);setSelectedAnimation(current=>current||items[0]?.key||'');};window.addEventListener('game-animation-library-ready',ready);if(Array.isArray(window.__artyAnimationLibrary))ready({detail:{items:window.__artyAnimationLibrary}});return()=>window.removeEventListener('game-animation-library-ready',ready);},[]);
  const playSelectedAnimation=()=>{if(!selectedAnimation)return;window.dispatchEvent(new CustomEvent('game-play-animation',{detail:{key:selectedAnimation,once:true}}));setNotice('เล่นท่าทางแอนิเมชันแล้ว');};

  const drivingRef = useRef(false);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const input = useRef({ forward: false, back: false, left: false, right: false, sprint: false, gas: false, brake: false, jump: false });
  const touch = useRef({ x: 0, y: 0, active: false });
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
      const diagnostic = ['Arty World Crime Online startup error', message, String(stack || '').slice(0, 3500), 'User agent: ' + navigator.userAgent, 'Viewport: ' + window.innerWidth + 'x' + window.innerHeight].filter(Boolean).join('\n');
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
    const mobileQuality = window.matchMedia('(max-width: 760px)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
    const memoryGB = navigator.deviceMemory || 4;
    const cpuCores = navigator.hardwareConcurrency || 4;
    // navigator.deviceMemory is a coarse browser estimate (commonly 2/4/8 GB), not an exact RAM reading.
    // Keep 2 GB devices conservative; 3–4 GB use balanced defaults; 6–8 GB may use high quality.
    const lowEndDevice = mobileQuality && (memoryGB <= 2 || cpuCores <= 2);
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !lowEndDevice, alpha: false, powerPreference: mobileQuality ? 'low-power' : 'high-performance', failIfMajorPerformanceCaveat: false });
    } catch (error) {
      const fallback=document.createElement('div');fallback.className='game-runtime-error';fallback.textContent='เปิดระบบกราฟิก 3D ไม่สำเร็จ: '+String(error?.message||error).slice(0,180)+' • กรุณาเปิด Hardware Acceleration และลองใช้ Chrome รุ่นล่าสุด';host.appendChild(fallback);return ()=>{if(host.contains(fallback))host.removeChild(fallback);};
    }
    // Bound the initial GPU workload: the legacy scene contains 10k+ meshes and can exhaust mobile/driver contexts.
    const safePixelRatio=Math.min(window.devicePixelRatio||1,mobileQuality?(lowEndDevice?0.58:0.72):1.15);
    renderer.setPixelRatio(safePixelRatio);
    renderer.setSize(host.clientWidth||window.innerWidth||1, host.clientHeight||window.innerHeight||1);
    // Avoid synchronous shadow-map allocation for the very dense procedural scene; keep baked/contact shading and all material detail.
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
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
    sun.shadow.camera.left = -75; sun.shadow.camera.right = 75;
    sun.shadow.camera.top = 75; sun.shadow.camera.bottom = -75;
    sun.shadow.bias = -0.00018; sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 3; scene.add(sun);

    const detectedGraphicsTier = memoryGB <= 2 || cpuCores <= 2 ? 'low' : (memoryGB >= 8 && cpuCores >= 6 ? 'high' : 'balanced');
    const graphicsProfiles = {
      low: {pixelRatio: mobileQuality ? 0.72 : 1.0, shadows: false, shadowSize: 512, fog: 0.00078},
      balanced: {pixelRatio: mobileQuality ? 0.98 : 1.35, shadows: !mobileQuality, shadowSize: mobileQuality ? 768 : 1536, fog: 0.00058},
      high: {pixelRatio: mobileQuality ? 1.15 : 1.8, shadows: true, shadowSize: mobileQuality ? 1024 : 2048, fog: 0.00046}
    };
    let activeGraphicsTier = 'balanced';
    const applyGraphicsMode = mode => {
      let tier = mode === 'auto' ? detectedGraphicsTier : mode;
      // A manual setting cannot force unsafe high quality on very constrained phones.
      if ((memoryGB <= 2 || cpuCores <= 2) && tier !== 'low') tier = 'low';
      else if (mobileQuality && tier === 'high') tier = 'balanced';
      else if (memoryGB <= 4 && tier === 'high') tier = 'balanced';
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
    const adaptivePixelFloor = mobileQuality ? 0.58 : 0.85;
    const adaptivePixelCeiling = () => Math.min(window.devicePixelRatio || 1, graphicsProfiles[activeGraphicsTier].pixelRatio);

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
    const building = (x,z,w,d,h,color,roof=0x984b36) => {
      if(!isBuildingSiteClear(x,z,w,d,3))return null;
      buildingBlockers.push([x,z,w+1.5,d+1.5]);
      if(mobileQuality){
        const wall=new THREE.MeshStandardMaterial({color,map:facadeMap,normalMap:facadeNormal,normalScale:new THREE.Vector2(mobileQuality ? 0.10 : 0.18,mobileQuality?.10:.18),roughness:.94}),cap=mat(roof,.88),trim=mat(0xe7dfd0,.72),glass=new THREE.MeshStandardMaterial({color:0x36596a,roughness:.24,metalness:.12,emissive:0x9a6338,emissiveIntensity:.22});
        const shell=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,activeGraphicsTier==='high'?10:8,.16),wall);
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
      const wall=new THREE.MeshStandardMaterial({color,map:facadeMap,normalMap:facadeNormal,normalScale:new THREE.Vector2(.2,.2),roughness:.94}), trim=mat(0xe7ddc8,0.78), glass=new THREE.MeshPhysicalMaterial({color:0x29485a,roughness:0.16,metalness:0.28,clearcoat:.72,emissive:0x9a6338,emissiveIntensity:.2}), wood=mat(0x69452d,0.82);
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
      const detailFloors=Math.min(Math.max(2,Math.floor(h/2.8)),mobileQuality?3:7);
      const pipeMat=mat(0x777e7e,.82),slabMat=mat(0xc4beb1,.9),sideGlass=new THREE.MeshStandardMaterial({color:0x3a5965,roughness:.32,metalness:.08});
      for(let floor=1;floor<detailFloors;floor++){
        const y=floor*2.8;
        box(w+.28,.10,.12,slabMat,x,y,z-d/2-.08,false);
        if(!mobileQuality){
          box(.12,.10,d+.18,slabMat,x-w/2-.08,y,z,false);
          box(.12,.10,d+.18,slabMat,x+w/2+.08,y,z,false);
        }
      }
      for(const side of [-1,1]){
        const px=x+side*(w/2-.65);
        box(.12,h-.5,.14,pipeMat,px,h/2,z-d/2-.16,false);
        if(!mobileQuality){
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
      if(!mobileQuality){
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
    // Rain reveals low-cost puddle reflections and a darker wet asphalt response.
    const puddleMaterial=new THREE.MeshPhysicalMaterial({color:0x344c5b,roughness:.12,metalness:.38,clearcoat:1,clearcoatRoughness:.06,transparent:true,opacity:.38,depthWrite:false});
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
    const busStop=(x,z,rotation=0)=>{
      const shelter=new THREE.Group(),steel=mat(0x46535b,.55,.38),roof=mat(0x315d70,.38,.28),glass=new THREE.MeshPhysicalMaterial({color:0x9cc5d0,transparent:true,opacity:.32,roughness:.2});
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
    const vehicle=(x,z,color=0xe6e6e0,rotation=0)=>{
      const car=new THREE.Group();
      const rollingWheels=[];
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
          const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.22,.07),new THREE.MeshStandardMaterial({color:zf>0?0xfff0ce:0xd43b32,emissive:zf>0?0xffd58a:0x7a1010,emissiveIntensity:zf>0?1.35:1.05}));lamp.position.set(xh,.82,zf+(zf>0?.04:-.04));car.add(lamp);
        }
      }
      const grille=new THREE.Mesh(new THREE.BoxGeometry(.72,.28,.055),chrome);grille.position.set(0,.68,2.13);car.add(grille);
      for(const sx of [-1,1]){
        const mirror=new THREE.Mesh(new THREE.BoxGeometry(.22,.16,.3),paint);mirror.position.set(sx*.95,1.35,.55);car.add(mirror);
        for(const wz of [-1.35,1.35]){
          const tire=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.24,18),mat(0x17191b));tire.rotation.z=Math.PI/2;tire.position.set(sx*1.02,.38,wz);tire.castShadow=true;car.add(tire);rollingWheels.push(tire);
          const rim=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.255,16),chrome);rim.rotation.z=Math.PI/2;rim.position.set(sx*1.02,.38,wz);car.add(rim);
        }
      }
      const plate=new THREE.Mesh(new THREE.BoxGeometry(.62,.2,.035),mat(0xe9e8dc));plate.position.set(0,.56,2.17);car.add(plate);
      car.position.set(x,0,z);car.rotation.y=rotation;car.userData.wheels=rollingWheels;scene.add(car);return car;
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
      patrol.userData={...(patrol.userData||{}),vehicleType:"thai-police-patrol"};
      return patrol;
    };
    // Detailed Thai single-cab pickup truck: separate cabin, cargo bed, wheel arches and lamps.
    const pickupVehicle=(x,z,color=0xd8d8d2,rotation=0)=>{
      const truck=new THREE.Group();
      const paint=new THREE.MeshPhysicalMaterial({color,roughness:.32,metalness:.28,clearcoat:.9,clearcoatRoughness:.18});
      const glass=new THREE.MeshPhysicalMaterial({color:0x203b4a,roughness:.14,metalness:.18,clearcoat:.95});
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
      truck.position.set(x,0,z);truck.rotation.y=rotation;scene.add(truck);return truck;
    };
    for(let i=0;i<(mobileQuality?5:15);i++){
      const z=-125+i*18;
      const car=i===2?policeVehicle(i%2?-5.1:5.1,z,i%2?0:Math.PI):(i%4===1||i%4===3)?pickupVehicle(i%2?-5.1:5.1,z,[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5],i%2?0:Math.PI):vehicle(i%2?-5.1:5.1,z,[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5],i%2?0:Math.PI);
      traffic.push({mesh:car,kind:i===2?'police':(i%4===1||i%4===3)?'pickup':'sedan',direction:i%2?1:-1,speed:2.2+(i%3)*.45,axis:'z',min:-125,max:125});
    }
    // Light ambient traffic on outer arterial roads, with independent district routes.
    const outerTrafficCount=mobileQuality?4:10;
    for(let i=0;i<outerTrafficCount;i++){
      const route=i%5,lane=route===0?-750:route===1?750:route===2?-900:route===3?900:0;
      const x=-760+(i%5)*340,z=lane+(i%2?5:-5);
      const car=vehicle(x,z,[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5],Math.PI/2);
      traffic.push({mesh:car,kind:'sedan',direction:i%2?1:-1,speed:4.5+(i%3)*.7,axis:'x',min:-1180,max:1180});
    }
    const pedestrians=[];
    // Gunshots / dispatches create a short-lived threat stimulus for nearby civilians.
    const onCrowdGunshot=e=>{const d=e.detail||{};const pos=Array.isArray(d.position)?d.position:[player.position.x,0,player.position.z];window.__artyNpcThreat={x:Number(pos[0])||0,z:Number(pos[2])||0,until:performance.now()+8500,kind:'gunfire'};};
    const onCrowdDispatch=e=>{const z=e.detail?.zone;if(z)window.__artyNpcThreat={x:z.x,z:z.z,until:performance.now()+11000,kind:'police'};};
    window.addEventListener('game-player-fire',onCrowdGunshot);
    window.addEventListener('game-police-dispatch',onCrowdDispatch);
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
      pedestrians.push({mesh:npc,legs,arms,torso,head,originX:x,originZ:z,phase:Math.random()*Math.PI*2,radius:3+Math.random()*5,lookPhase:Math.random()*Math.PI*2});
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
    const bodyMat=new THREE.MeshPhysicalMaterial({color:0x171b20,roughness:.58,metalness:.08,clearcoat:.2,clearcoatRoughness:.38});
    const onOutfitChange=e=>bodyMat.color.setHex(e.detail.color);
    const onCharacterChange=e=>{const d=e.detail||{};if(d.skinColor!==undefined)skinMat.color.setHex(d.skinColor);if(d.hairColor!==undefined)hairMat.color.setHex(d.hairColor);if(d.outfitColor!==undefined)bodyMat.color.setHex(d.outfitColor);};
    window.addEventListener('game-change-outfit',onOutfitChange);
    window.addEventListener('game-change-character',onCharacterChange);
    const skinMat=new THREE.MeshPhysicalMaterial({color:0xc98f72,roughness:.68,metalness:0,clearcoat:.06,clearcoatRoughness:.72});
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
    const shirtMat=new THREE.MeshPhysicalMaterial({color:0xe9e9e4,roughness:.82});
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
    const backpack=new THREE.Mesh(new RoundedBoxGeometry(.58,.34,.29,7,.09),duffelMat);backpack.position.set(-.38,1.16,-.18);backpack.rotation.z=-.12;backpack.castShadow=true;player.add(backpack);
    const bagEnd=new THREE.Mesh(new THREE.CylinderGeometry(.145,.145,.04,24),mat(0x353a40,.62));bagEnd.rotation.z=Math.PI/2;bagEnd.position.set(-.68,1.16,-.18);player.add(bagEnd);
    const bagHandle=new THREE.Mesh(new THREE.TorusGeometry(.13,.022,8,20,Math.PI),mat(0x9aa2a4,.48,.35));bagHandle.rotation.z=Math.PI;bagHandle.position.set(-.38,1.37,-.18);player.add(bagHandle);
    for(const x of [-.22,.22]){const strap=new THREE.Mesh(new RoundedBoxGeometry(.045,.64,.055,4,.018),mat(0x292e33,.8));strap.position.set(x,1.43,-.19);strap.rotation.z=x*.18;player.add(strap);}
    player.position.set(0,0,8);

    // Detailed Thai street motorcycle with visible engine, exhaust, suspension and road equipment.
    const motorcycle=new THREE.Group();
    const bikeFrame=mat(0xc52f2f,.4,.32),bikeBlack=mat(0x20252a,.76,.08),bikeMetal=mat(0x89969d,.3,.76);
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
    motorcycle.position.set(2,0,8);scene.add(motorcycle);
    // Character showcase disabled while city environment is being polished.
    const driveCar=vehicle(-5.1,8,0xd8d9d5,0);driveCar.userData.vehicleType='player-sedan';
    let bikeVelocity=0,bikeSteer=0,carVelocity=0,carSteer=0,activeVehicle='bike';
    let jumpVelocity=0,isGrounded=true;

    // Optional production GLB asset pipeline. Procedural models remain as fallbacks
    // until licensed high-detail assets are added under public/assets/models/.
    const modelLoader=new GLTFLoader();
    const modelAsset=path=>`${import.meta.env.BASE_URL}${String(path).split('/').filter(Boolean).join('/')}`;
    const modelMixers=[];
    // Track every bundled GLB request so failures are visible in diagnostics.
    const assetLoadStats={requested:0,loaded:0,failed:0,active:0,errors:[]};
    const assetLoadLabel=path=>String(path).split('/').pop()||String(path);
    const loadTrackedModel=(path,onLoaded)=>{
      assetLoadStats.requested++;assetLoadStats.active++;
      modelLoader.load(path,gltf=>{
        assetLoadStats.active=Math.max(0,assetLoadStats.active-1);assetLoadStats.loaded++;
        try{onLoaded(gltf);}catch(error){assetLoadStats.failed++;assetLoadStats.errors.push(assetLoadLabel(path)+': '+(error?.message||'setup failed'));console.error('GLB setup failed:',path,error);}
      },event=>{
        if(event.lengthComputable)assetLoadStats.progress={file:assetLoadLabel(path),loaded:event.loaded,total:event.total};
      },error=>{
        assetLoadStats.active=Math.max(0,assetLoadStats.active-1);assetLoadStats.failed++;
        assetLoadStats.errors.push(assetLoadLabel(path)+': '+(error?.message||'load failed'));
        console.warn('GLB load failed:',path,error);
      });
    };
    const playerAnimation={actions:{},active:null};
    const switchPlayerAnimation=name=>{const next=playerAnimation.actions[name]||playerAnimation.actions.idle;if(!next||next===playerAnimation.active)return;next.reset().fadeIn(.22).play();playerAnimation.active?.fadeOut(.22);playerAnimation.active=next;};
    const assetLodMeshes=[];
    const builderModelTemplates=Object.create(null);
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
    // Skip HEAD preflight: some static hosts reject HEAD while serving GLB GETs.
    const loadOptionalModel=(path,onLoaded)=>loadTrackedModel(path,onLoaded);
    // Rigged player hero: use the verified CC0 Tevy humanoid skeleton and its
    // animation clips instead of the old rigid capsule mannequin.
    let heroModel=null,heroLookGroup=null,heroLookOptions={hair:'mint-swept',beard:true,backpack:true,hat:false,jacket:'black',shirt:'white',pants:'green',shoes:'white',watch:true,chain:true,ring:true,tattoo:true};
    const heroMaterialColor=(material,color)=>{if(material?.color)material.color.setHex(color);};
    const applyHeroLook=(options={})=>{
      heroLookOptions={...heroLookOptions,...options};
      if(!heroModel)return;
      const palette={jacket:heroLookOptions.jacket==='navy'?0x26394b:0x171b20,shirt:heroLookOptions.shirt==='black'?0x22252a:0xf3f2ed,pants:heroLookOptions.pants==='denim'?0x263d58:heroLookOptions.pants==='black'?0x24272a:0x47733c,shoes:heroLookOptions.shoes==='black'?0x24272a:0xf5f5f1,hair:heroLookOptions.hair==='black'?0x20242a:0x73e4d0};
      heroModel.traverse(node=>{
        if(!node.isMesh||!node.material)return;
        const box=new THREE.Box3().setFromObject(node),center=box.getCenter(new THREE.Vector3()),height=box.max.y-box.min.y;
        const key=(node.name+' '+(Array.isArray(node.material)?node.material.map(m=>m.name).join(' '):node.material.name||'')).toLowerCase();
        const mats=Array.isArray(node.material)?node.material:[node.material];
        mats.forEach(material=>{
          if(/skin|face|body|head|hand|eye|mouth/.test(key))return;
          if(/hair/.test(key)){heroMaterialColor(material,palette.hair);return;}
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
      if(heroLookGroup){heroModel.remove(heroLookGroup);heroLookGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});}
      heroLookGroup=new THREE.Group();heroLookGroup.name='ArtyHeroModularAccessories';heroModel.add(heroLookGroup);
      const accessory=(geometry,color,metalness=0,roughness=.55)=>{const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,metalness,roughness}));mesh.castShadow=!mobileQuality;mesh.receiveShadow=true;heroLookGroup.add(mesh);return mesh;};
      // Coordinates are fitted to the 1.84 m hero rig; all pieces follow the
      // animated character root and can be toggled independently in wardrobe.
      if(heroLookOptions.hair!=='none'){
        const hair=accessory(new THREE.SphereGeometry(.145,24,16,0,Math.PI*2,0,Math.PI*.62),palette.hair);
        hair.scale.set(1.12,.82,1.08);hair.position.set(0,1.72,-.005);
        const fringe=accessory(new RoundedBoxGeometry(.19,.075,.13,5,.035),palette.hair);
        fringe.position.set(-.075,1.69,.105);fringe.rotation.z=-.28;fringe.rotation.x=-.12;
      }
      if(heroLookOptions.beard){
        const stubble=accessory(new THREE.SphereGeometry(.074,18,12,0,Math.PI*2,Math.PI*.18,Math.PI*.34),0x465052);
        stubble.scale.set(1.15,.72,.62);stubble.position.set(0,1.535,.145);
      }
      if(heroLookOptions.backpack){
        const bag=accessory(new RoundedBoxGeometry(.31,.39,.16,7,.055),0x15191e,.12,.76);
        bag.position.set(0,1.04,-.19);bag.rotation.x=-.06;
        for(const x of [-.13,.13]){const strap=accessory(new RoundedBoxGeometry(.035,.48,.035,4,.012),0x292f35);strap.position.set(x,1.16,-.105);strap.rotation.z=x*.18;}
      }
      if(heroLookOptions.hat){
        const cap=accessory(new THREE.SphereGeometry(.16,20,12,0,Math.PI*2,0,Math.PI*.5),0x202832);
        cap.scale.set(1.1,.62,1.06);cap.position.set(0,1.79,0);
        const brim=accessory(new THREE.CylinderGeometry(.15,.15,.025,24),0x151b22);brim.scale.set(1,.35,.8);brim.position.set(0,1.76,.035);
      }
      if(heroLookOptions.chain){
        const chain=accessory(new THREE.TorusGeometry(.105,.009,8,32),0xd8b55b,.86,.25);
        chain.rotation.x=Math.PI/2;chain.position.set(0,1.385,.105);
      }
      if(heroLookOptions.watch){
        const watch=accessory(new THREE.TorusGeometry(.047,.012,8,20),0xd7ad45,.9,.2);
        watch.rotation.y=Math.PI/2;watch.position.set(-.36,.91,.015);
        const face=accessory(new THREE.CylinderGeometry(.035,.035,.018,20),0xe5c36a,.85,.22);
        face.rotation.z=Math.PI/2;face.position.set(-.36,.91,.015);
      }
      if(heroLookOptions.ring){
        const ring=accessory(new THREE.TorusGeometry(.018,.006,7,16),0xd6d7da,.82,.2);
        ring.position.set(.39,.9,.055);ring.rotation.x=Math.PI/2;
      }
      if(heroLookOptions.tattoo){
        const ink=0x243b52;
        for(let i=0;i<4;i++){
          const mark=accessory(new THREE.TorusGeometry(.055+i*.006,.004,5,20,.95*Math.PI),ink);
          mark.position.set(-.37,.99-i*.035,.02);mark.rotation.set(Math.PI/2,0,.35+i*.18);
        }
        const neckMark=accessory(new THREE.TorusGeometry(.064,.004,5,20,Math.PI*1.25),ink);
        neckMark.rotation.x=Math.PI/2;neckMark.position.set(0,1.48,.105);
      }
    };
    const onAvatarCustomize=e=>applyHeroLook(e.detail||{});window.addEventListener('game-avatar-customize',onAvatarCustomize);
    loadOptionalModel(modelAsset('assets/models/tevy/people/casual-walker-lod0.glb'),gltf=>{
      const model=prepareModel(gltf.scene,{height:1.84});
      model.name='ArtyMintRiggedHero';
      model.traverse(node=>{
        if(node.isMesh){node.castShadow=!mobileQuality;node.receiveShadow=true;}
      });
      // Retire the rigid procedural mannequin only after the rigged GLB is ready.
      player.children.forEach(child=>{child.visible=false;});
      heroModel=model;player.add(heroModel);applyHeroLook(window.__artyProfile?.avatarParts||{});
      if(gltf.animations?.length){
        const mixer=new THREE.AnimationMixer(heroModel);modelMixers.push(mixer);
        const clips=gltf.animations;
        const pick=(pattern,fallback=clips[0])=>clips.find(clip=>pattern.test(clip.name))||fallback;
        const idle=pick(/idle|stand|breath/i),walk=pick(/walk|locomotion/i,idle),run=pick(/run|sprint/i,walk),jump=pick(/jump/i,idle),ride=pick(/ride|motorcycle|drive/i,idle);
        playerAnimation.actions={idle:mixer.clipAction(idle),walk:mixer.clipAction(walk),run:mixer.clipAction(run),jump:mixer.clipAction(jump),ride:mixer.clipAction(ride)};
        Object.values(playerAnimation.actions).forEach(action=>action.enabled=true);
        switchPlayerAnimation('idle');
        console.info('[ArtyWorld] Rigged hero ready:',clips.map(c=>c.name).join(', '));
      }
    });
    const replaceTrafficModels=(kind,gltf,length)=>{
      traffic.filter(item=>item.kind===kind).forEach(item=>{
        const model=prepareModel(gltf.scene,{length});
        item.mesh.clear();item.mesh.add(model);
      });
    };
    loadOptionalModel(modelAsset('assets/models/sedan.glb'),gltf=>replaceTrafficModels('sedan',gltf,4.45));
    loadOptionalModel(modelAsset('assets/models/pickup.glb'),gltf=>replaceTrafficModels('pickup',gltf,5.25));
    loadOptionalModel(modelAsset('assets/models/police-car.glb'),gltf=>replaceTrafficModels('police',gltf,4.85));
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
    loadOptionalModel(modelAsset('assets/models/motorcycle.glb'),gltf=>{
      const model=prepareModel(gltf.scene,{length:2.25});
      motorcycle.clear();motorcycle.add(model);
      if(gltf.animations?.length){
        const mixer=new THREE.AnimationMixer(model);
        mixer.clipAction(gltf.animations[0]).play();modelMixers.push(mixer);
      }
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
    const prefabCatalog={road:{label:'ถนนคอนกรีต',w:12,d:12},bridge:{label:'สะพานข้ามคลอง',w:18,d:42},plaza:{label:'ลานคอนกรีต',w:18,d:18},shop:{label:'ร้านค้าไทย',w:10,d:8,height:11},house:{label:'บ้านไทย',w:12,d:10,height:8.2},apartment:{label:'อพาร์ตเมนต์',w:16,d:12,height:18},tower:{label:'อาคารสูง',w:22,d:18,height:28},supermarket:{label:'ซูเปอร์มาร์เก็ต',w:34,d:26,height:12},hospital:{label:'โรงพยาบาล',w:28,d:24,height:12},police:{label:'สถานีตำรวจ',w:24,d:20,height:10},warehouse:{label:'โกดังสินค้า',w:24,d:18,height:8},parking:{label:'ลานจอดรถ',w:18,d:18},water:{label:'แหล่งน้ำ/คลอง',w:24,d:24},park:{label:'สวนสาธารณะ',w:18,d:18},gasstation:{label:'ปั๊มน้ำมัน',w:24,d:20,height:8},streetlight:{label:'เสาไฟถนน',w:2,d:2},fence:{label:'รั้ว',w:12,d:1}};
    const bmat=(color,ghost=false)=>new THREE.MeshStandardMaterial({color,roughness:.78,transparent:ghost,opacity:ghost?.48:1,depthWrite:!ghost});
    const part=(g,w,h,d,color,x,y,z,ghost=false)=>{const radius=Math.max(.0005,Math.min(.2,Math.min(w,h,d)*.42));const geometry=new RoundedBoxGeometry(w,h,d,activeGraphicsTier==='high'?10:7,radius);const m=new THREE.Mesh(geometry,bmat(color,ghost));m.position.set(x,y,z);m.castShadow=!mobileQuality;m.receiveShadow=true;g.add(m);};
    const makePrefab=(type,ghost=false)=>{
      const def=prefabCatalog[type]||prefabCatalog.shop,g=new THREE.Group();g.userData={builderObject:true,type,label:def.label,width:def.w,depth:def.d};
      const wall=ghost?0x9bc8d8:0xd8d0bd,roof=ghost?0x78b6cf:0x8f4938,glass=ghost?0x9ce5ff:0x315a70,trim=ghost?0xc4efff:0xf0e7d7;
      if(type==='road'){
        part(g,12,.18,12,0x343b40,0,.09,0,ghost);part(g,.16,.025,12,0xf1e4b6,0,.2,0,ghost);
        for(const z of [-4,4])for(let n=-4;n<=4;n+=3)part(g,.13,.025,1.35,0xf4f0df,n,.205,z,ghost);
        for(const x of [-5.65,5.65])part(g,.55,.12,12,0xb9b7a9,x,.16,0,ghost);
      }else if(type==='bridge'){
        part(g,18,.65,42,0x555d62,0,3,0,ghost);part(g,17,.14,40,0x353d43,0,3.4,0,ghost);
        for(const x of [-7.7,7.7]){part(g,.45,1.5,42,0x9ca8aa,x,4,0,ghost);for(let z=-18;z<=18;z+=6)part(g,.22,1.5,.22,0xc0c8c7,x,4.1,z,ghost);}
        for(const z of [-15,0,15])for(const x of [-5,5])part(g,1,6,1,0x69777c,x,-.1,z,ghost);
        part(g,.18,.04,40,0xe9dcae,0,3.5,0,ghost);
      }else if(type==='plaza'){
        part(g,18,.2,18,0xaaa99e,0,.1,0,ghost);for(let x=-7;x<=7;x+=2)part(g,.035,.025,18,0xd3d0c6,x,.215,0,ghost);for(let z=-7;z<=7;z+=2)part(g,18,.025,.035,0xd3d0c6,0,.215,z,ghost);
      }else if(type==='gasstation'){
        part(g,24,.18,20,0x777d7c,0,.09,0,ghost);part(g,16,.35,9,0xe7e5dc,0,4,0,ghost);for(const x of [-7,7])part(g,.35,4,.35,trim,x,2,0,ghost);part(g,15,.35,2.2,0xd73f35,0,4.3,0,ghost);
        for(const x of [-6,-2,2,6]){part(g,.8,1.5,.65,0xe8e9e6,x,.9,5,ghost);part(g,.5,.8,.2,0x2d5968,x,1.3,4.6,ghost);}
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
      }else if(type==='hospital'||type==='police'||type==='warehouse'||type==='supermarket'){
        const h=type==='warehouse'?8:type==='supermarket'?7:10,body=type==='hospital'?0xe5e5df:type==='police'?0xdce3e8:type==='supermarket'?0xe6e4da:0xb8a88e,accent=type==='hospital'?0xc53e43:type==='police'?0x244b70:type==='supermarket'?0xe0b34b:0x59646a;
        part(g,def.w,h,def.d,ghost?wall:body,0,h/2,0,ghost);part(g,def.w+1,.65,def.d+1,ghost?roof:0x58636a,0,h+.3,0,ghost);
        for(const z of [-1,1])for(let x=-def.w/2+4;x<=def.w/2-3;x+=5)part(g,1.5,2.2,.16,glass,x,3.1,z*def.d/2,ghost);
        part(g,def.w*.55,1.1,.5,ghost?trim:accent,0,h-.5,def.d/2+.3,ghost);
        if(type==='hospital'){part(g,1.1,3,.2,0xffffff,0,h-.5,def.d/2+.58,ghost);part(g,3,.8,.2,0xffffff,0,h-.5,def.d/2+.58,ghost);}
        if(type==='police')part(g,3,.8,.2,0xf2f4f5,0,h-.5,def.d/2+.58,ghost);
        if(type==='warehouse')for(let x=-7;x<=7;x+=7)part(g,4,5,.25,0x59636a,x,2.8,def.d/2+.18,ghost);
      }else if(type==='parking'){
        part(g,def.w,.18,def.d,0x454b50,0,.09,0,ghost);for(let x=-7;x<=7;x+=3.5)part(g,.12,.035,13,0xe8e3cf,x,.2,0,ghost);
        for(const z of [-7,7])part(g,def.w,.12,.25,0xe6e0cf,0,.2,z,ghost);
      }else if(type==='water'){
        part(g,def.w,.18,def.d,0x267eaa,0,-.12,0,ghost);part(g,def.w,.08,def.d,0x55b9d3,0,-.015,0,ghost);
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
      const isBuilding=!['road','plaza','streetlight','fence','water','parking'].includes(target.userData.type);
      if(isBuilding&&roadFootprintBlocked(target.position.x,target.position.z,rw,rd,0.5))return false;
      const overlaps=(x,z,bw,bd)=>Math.abs(target.position.x-x)<rw+bw/2+1.2&&Math.abs(target.position.z-z)<rd+bd/2+1.2;
      if(!['road','plaza'].includes(target.userData.type)&&buildingBlockers.some(([x,z,bw,bd])=>overlaps(x,z,bw,bd)))return false;
      for(const other of placedBuilds.values()){if(other===target)continue;if(['road','plaza'].includes(target.userData.type)&&['road','plaza'].includes(other.userData.type))continue;if(overlaps(other.position.x,other.position.z,other.userData.width*other.scale.x,other.userData.depth*other.scale.z))return false;}
      return true;
    };
    const tintPreview=valid=>{if(!builderPreview)return;builderPreview.traverse(o=>{if(o.isMesh&&o.material?.color)o.material.color.setHex(valid?0x9bc8d8:0xef7777);});};
    const snapBuilder=v=>Math.round(v/2)*2;
    const snapRoad=v=>Math.round(v/12)*12;
    let lastRoadStamp=null;
    const stampRoadAt=(x,z)=>{const sx=snapRoad(x),sz=snapRoad(z);const exists=[...placedBuilds.values()].some(g=>g.userData.type==='road'&&Math.abs(g.position.x-sx)<1&&Math.abs(g.position.z-sz)<1);if(exists)return false;const blocked=buildingBlockers.some(([bx,bz,bw,bd])=>Math.abs(sx-bx)<6+bw/2+1&&Math.abs(sz-bz)<6+bd/2+1)||[...placedBuilds.values()].some(g=>!['road','plaza'].includes(g.userData.type)&&Math.abs(sx-g.position.x)<6+g.userData.width*g.scale.x/2+1&&Math.abs(sz-g.position.z)<6+g.userData.depth*g.scale.z/2+1);if(blocked){setHint('วางถนนตรงนี้ไม่ได้ เพราะทับพื้นที่อาคาร');return false;}const g=makePrefab('road',false);g.userData.buildId=nextBuildId++;g.position.set(sx,0,sz);scene.add(g);placedBuilds.set(g.userData.buildId,g);return true;};
    const saveBuilds=()=>{const data=[...placedBuilds.values()].map(g=>({id:g.userData.buildId,type:g.userData.type,x:g.position.x,y:g.position.y,z:g.position.z,rotation:g.rotation.y,scale:g.scale.x}));try{localStorage.setItem('arty-world-buildings',JSON.stringify(data));}catch{}};
    const updateBuilderBlockers=()=>{const custom=[...placedBuilds.values()].filter(g=>!['road','plaza','streetlight','fence','water','parking'].includes(g.userData.type)).map(g=>[g.position.x,g.position.z,g.userData.width*g.scale.x,g.userData.depth*g.scale.z]);blockers.splice(0,blockers.length,...buildingBlockers,...custom);};
    const placeSavedBuild=data=>{
      const g=makePrefab(data.type,false);g.userData.buildId=data.id||nextBuildId++;nextBuildId=Math.max(nextBuildId,g.userData.buildId+1);
      g.position.set(data.x,data.y||0,data.z);g.rotation.y=data.rotation||0;g.scale.setScalar(data.scale||1);
      if(!canPlaceBuild(g)){console.warn('[ArtyWorld] Skipped saved building on a road, canal or occupied parcel:',data.id);return false;}
      scene.add(g);placedBuilds.set(g.userData.buildId,g);return true;
    };
    try{const saved=JSON.parse(localStorage.getItem('arty-world-buildings')||'[]');if(Array.isArray(saved)){saved.slice(0,180).forEach(placeSavedBuild);if(placedBuilds.size!==Math.min(saved.length,180))saveBuilds();}}catch{}
    updateBuilderBlockers();
    const removePreview=()=>{if(builderPreview){scene.remove(builderPreview);builderPreview=null;}};
    const setBuilderPreview=type=>{removePreview();builderPreview=makePrefab(type,true);builderPreview.position.set(snapBuilder(player.position.x+40),0,snapBuilder(player.position.z-40));builderPreview.visible=false;scene.add(builderPreview);selectedBuild=null;tintPreview(canPlaceBuild(builderPreview));};
    const pointerWorld=e=>{const rect=host.getBoundingClientRect();builderPointer.x=((e.clientX-rect.left)/rect.width)*2-1;builderPointer.y=-((e.clientY-rect.top)/rect.height)*2+1;builderRaycaster.setFromCamera(builderPointer,camera);return builderRaycaster.ray.intersectPlane(builderGround,builderHit)?builderHit.clone():null;};
    const onBuilderMode=e=>{builderActive=!!e.detail?.active;builderDragging=false;builderGrid.visible=builderActive;if(!builderActive){removePreview();selectedBuild=null;builderTopDown=false;}};
    const onBuilderView=e=>{builderTopDown=!!e.detail?.topDown;};
    const onBuilderResetView=()=>{builderPanOffset.set(0,0);builderCameraHeight=105;};
    const onBuilderSelect=e=>{if(builderActive)setBuilderPreview(e.detail?.type||'shop');};
    const onBuilderTransform=e=>{if(!builderActive)return;const target=selectedBuild||builderPreview;if(!target)return;const oldRotation=target.rotation.y,oldScale=target.scale.x;const action=e.detail?.action;if(action==='rotate')target.rotation.y+=Math.PI/12;if(action==='rotate90')target.rotation.y+=Math.PI/2;if(action==='scale'){const n=THREE.MathUtils.clamp(target.scale.x+(e.detail.delta||.1),.5,2.5);target.scale.setScalar(n);}if(action==='raise')target.position.y=Math.min(40,target.position.y+2);if(action==='lower')target.position.y=Math.max(0,target.position.y-2);if(selectedBuild&&(action==='rotate'||action==='rotate90'||action==='scale'||action==='raise'||action==='lower')){if(!canPlaceBuild(selectedBuild)){target.rotation.y=oldRotation;target.scale.setScalar(oldScale);setHint('ปรับขนาดหรือหมุนไม่ได้ เพราะพื้นที่ไม่พอ');}saveBuilds();updateBuilderBlockers();}if(action==='delete'&&selectedBuild){scene.remove(selectedBuild);placedBuilds.delete(selectedBuild.userData.buildId);selectedBuild=null;saveBuilds();updateBuilderBlockers();}if(action==='save')saveBuilds();};
    const onBuilderDown=e=>{if(!builderActive)return;if(e.pointerType==='touch'){builderPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(builderTopDown&&builderPointers.size>=2){const pts=[...builderPointers.values()];builderPanDragging=true;builderPanLast={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2};builderPinchDistance=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);e.preventDefault();e.stopPropagation();host.setPointerCapture?.(e.pointerId);return;}}if(builderTopDown&&e.button===2){e.preventDefault();e.stopPropagation();builderPanDragging=true;builderPanLast={x:e.clientX,y:e.clientY};host.setPointerCapture?.(e.pointerId);return;}if(e.button!==0)return;const p=pointerWorld(e);if(!p)return;e.preventDefault();e.stopPropagation();host.setPointerCapture?.(e.pointerId);const hit=builderRaycaster.intersectObjects([...placedBuilds.values()],true)[0];if(hit){let root=hit.object;while(root.parent&&!root.userData.builderObject)root=root.parent;if(root.userData.builderObject){selectedBuild=root;removePreview();builderDragging=true;selectedBuild.userData.dragOrigin={x:selectedBuild.position.x,z:selectedBuild.position.z};selectedBuild.userData.dragOffset={x:selectedBuild.position.x-p.x,z:selectedBuild.position.z-p.z};return;}}if(!builderPreview)return;builderPreview.visible=true;builderDragging=true;lastRoadStamp=null;if(builderPreview.userData.type==='road'){builderPreview.position.set(snapRoad(p.x),0,snapRoad(p.z));stampRoadAt(p.x,p.z);lastRoadStamp={x:snapRoad(p.x),z:snapRoad(p.z)};}else builderPreview.position.set(snapBuilder(p.x),0,snapBuilder(p.z));tintPreview(canPlaceBuild(builderPreview));};
    const onBuilderMove=e=>{if(!builderActive)return;if(e.pointerType==='touch'&&builderPointers.has(e.pointerId))builderPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(builderPanDragging&&builderPanLast){const pts=[...builderPointers.values()];if(pts.length>=2){const center={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2},distanceNow=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);const dx=center.x-builderPanLast.x,dy=center.y-builderPanLast.y;builderPanOffset.x-=dx*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;builderPanOffset.y+=dy*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;if(builderPinchDistance>0&&distanceNow>0){builderCameraHeight=THREE.MathUtils.clamp(builderCameraHeight+(builderPinchDistance-distanceNow)*.16,42,220);builderPinchDistance=distanceNow;}builderPanLast=center;}else{const dx=e.clientX-builderPanLast.x,dy=e.clientY-builderPanLast.y;builderPanOffset.x-=dx*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;builderPanOffset.y+=dy*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;builderPanLast={x:e.clientX,y:e.clientY};}return;}if(!builderDragging)return;const p=pointerWorld(e);if(!p)return;e.preventDefault();e.stopPropagation();const target=selectedBuild||builderPreview;if(!target)return;const off=target.userData.dragOffset||{x:0,z:0};if(!selectedBuild&&target.userData.type==='road'){const rx=snapRoad(p.x),rz=snapRoad(p.z);target.position.set(rx,0,rz);if(!lastRoadStamp||Math.hypot(rx-lastRoadStamp.x,rz-lastRoadStamp.z)>=11.5){stampRoadAt(rx,rz);lastRoadStamp={x:rx,z:rz};}}else target.position.set(snapBuilder(p.x+off.x),target.position.y,snapBuilder(p.z+off.z));if(builderPreview)tintPreview(canPlaceBuild(builderPreview));};
    const onBuilderUp=e=>{if(e.pointerType==='touch')builderPointers.delete(e.pointerId);if(builderPanDragging){if(builderPointers.size<2){builderPanDragging=false;builderPanLast=null;builderPinchDistance=0;builderDragging=false;}return;}if(!builderActive||!builderDragging)return;e.preventDefault();e.stopPropagation();builderDragging=false;if(selectedBuild){if(!canPlaceBuild(selectedBuild)){const old=selectedBuild.userData.dragOrigin||{x:selectedBuild.position.x,z:selectedBuild.position.z};selectedBuild.position.set(old.x,0,old.z);setHint('ตำแหน่งนี้ชนกับสิ่งก่อสร้างอื่น กรุณาเลือกพื้นที่ว่าง');}delete selectedBuild.userData.dragOffset;delete selectedBuild.userData.dragOrigin;saveBuilds();updateBuilderBlockers();return;}if(builderPreview){if(builderPreview.userData.type==='road'){stampRoadAt(builderPreview.position.x,builderPreview.position.z);scene.remove(builderPreview);builderPreview=null;selectedBuild=null;saveBuilds();updateBuilderBlockers();lastRoadStamp=null;return;}if(!canPlaceBuild(builderPreview)){setHint('พื้นที่นี้มีสิ่งก่อสร้างอยู่แล้ว กรุณาวางบนพื้นที่ว่าง');return;}const preview=builderPreview;const g=makePrefab(preview.userData.type,false);g.position.copy(preview.position);g.rotation.copy(preview.rotation);g.scale.copy(preview.scale);scene.remove(preview);builderPreview=null;g.userData.buildId=nextBuildId++;scene.add(g);placedBuilds.set(g.userData.buildId,g);selectedBuild=g;saveBuilds();updateBuilderBlockers();}};
    const onBuilderClear=()=>{if(!builderActive)return;placedBuilds.forEach(g=>scene.remove(g));placedBuilds.clear();selectedBuild=null;saveBuilds();updateBuilderBlockers();};
    const onBuilderExport=()=>{if(!builderActive)return;const payload={format:'arty-world-map',version:1,buildings:[...placedBuilds.values()].map(g=>({id:g.userData.buildId,type:g.userData.type,x:g.position.x,y:g.position.y,z:g.position.z,rotation:g.rotation.y,scale:g.scale.x}))};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='arty-world-map.json';a.click();URL.revokeObjectURL(url);setHint('ส่งออกแผนที่เป็นไฟล์ JSON แล้ว');};
    const onBuilderImport=e=>{if(!builderActive)return;const data=e.detail?.buildings;if(!Array.isArray(data))return;placedBuilds.forEach(g=>scene.remove(g));placedBuilds.clear();nextBuildId=1;data.slice(0,500).forEach(item=>{if(prefabCatalog[item.type]&&Number.isFinite(item.x)&&Number.isFinite(item.z))placeSavedBuild(item);});saveBuilds();updateBuilderBlockers();setHint('นำเข้าแผนที่เรียบร้อยแล้ว');};
    const onBuilderContextMenu=e=>{if(builderActive&&builderTopDown)e.preventDefault();};
    const onBuilderWheel=e=>{if(!builderActive||!builderTopDown)return;e.preventDefault();builderCameraHeight=THREE.MathUtils.clamp(builderCameraHeight+Math.sign(e.deltaY)*8,42,220);};
    host.addEventListener('pointerdown',onBuilderDown);host.addEventListener('pointermove',onBuilderMove);host.addEventListener('pointerup',onBuilderUp);host.addEventListener('pointercancel',onBuilderUp);host.addEventListener('contextmenu',onBuilderContextMenu);host.addEventListener('wheel',onBuilderWheel,{passive:false});
    window.addEventListener('game-builder-mode',onBuilderMode);window.addEventListener('game-builder-view',onBuilderView);window.addEventListener('game-builder-reset-view',onBuilderResetView);window.addEventListener('game-builder-select',onBuilderSelect);window.addEventListener('game-builder-transform',onBuilderTransform);window.addEventListener('game-builder-clear',onBuilderClear);window.addEventListener('game-builder-export',onBuilderExport);window.addEventListener('game-builder-import',onBuilderImport);

    const cameraTarget=new THREE.Vector3();
    // Start the TPS camera at a valid gameplay pose before the first WebGL frame.
    // This avoids rendering several frames from the origin while the camera eases into place.
    let cameraInitialized=false;
    let yaw=0, pitch=0.22, frame=0, previous=performance.now(), animation=0;
    const onCameraDrag=(event)=>{yaw-=event.detail.dx*0.006;pitch=THREE.MathUtils.clamp(pitch-event.detail.dy*0.004,-0.12,0.72);};
    window.addEventListener('game-camera-drag',onCameraDrag);
    const onToggleVehicle=()=>{
      if(drivingRef.current){
        drivingRef.current=false;
        if(activeVehicle==='bike'){bikeVelocity=0;player.position.set(motorcycle.position.x+1.35,0,motorcycle.position.z);player.rotation.y=motorcycle.rotation.y;motorcycle.rotation.z=0;bikeHandlebar.rotation.y=0;setHint('ลงจากมอเตอร์ไซค์แล้ว');}
        else{carVelocity=0;player.visible=true;player.position.set(driveCar.position.x+2.1,0,driveCar.position.z);player.rotation.y=driveCar.rotation.y;driveCar.rotation.z=0;setHint('ลงจากรถยนต์แล้ว');}
        return;
      }
      const bd=Math.hypot(player.position.x-motorcycle.position.x,player.position.z-motorcycle.position.z),cd=Math.hypot(player.position.x-driveCar.position.x,player.position.z-driveCar.position.z);
      if(Math.min(bd,cd)>5.5){setHint('เดินเข้าใกล้มอเตอร์ไซค์หรือรถยนต์ก่อน แล้วกด E เพื่อขึ้นขับ');return;}
      activeVehicle=bd<=cd?'bike':'car';drivingRef.current=true;bikeVelocity=0;carVelocity=0;if(activeVehicle==='car')player.visible=false;
      setHint(activeVehicle==='bike'?'ขึ้นขี่มอเตอร์ไซค์แล้ว • ซ้าย/ขวาเลี้ยว • GAS เร่ง • BRAKE เบรก':'ขึ้นรถยนต์แล้ว • ซ้าย/ขวาเลี้ยว • GAS เร่ง • BRAKE เบรก • REV ถอย');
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
    const keyMap={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'sprint',ShiftRight:'sprint',Space:'jump'};
    const onKey=(e,down)=>{ const k=keyMap[e.code]; if(k){input.current[k]=down;e.preventDefault();}};
    const kd=e=>onKey(e,true), ku=e=>onKey(e,false);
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
      modelMixers.forEach(mixer=>mixer.update(dt));
      // Default to noon; an admin override can freeze the clock at a chosen time.
      const adminOverride=window.__artyAdminClock;
      const gameHours=adminOverride?.enabled?adminOverride.hours:(12+clock.elapsedTime/20)%24;
      const daylight=THREE.MathUtils.clamp((Math.sin(gameHours/24*Math.PI*2-Math.PI/2)+.12)*1.12,.055,1);
      sun.position.set(Math.cos(gameHours/24*Math.PI*2)*90,Math.max(8,Math.sin(gameHours/24*Math.PI*2)*105),32);
      sun.intensity=.08+daylight*2.55;sun.color.setRGB(.58+.42*daylight,.66+.31*daylight,.94-.35*daylight);
      scene.background.setRGB(.006+daylight*.36,.012+daylight*.44,.035+daylight*.56);
      skyMaterial.color.copy(scene.background);
      const hemi=scene.children.find(o=>o.isHemisphereLight);if(hemi)hemi.intensity=.22+daylight*.82;
      const ambient=scene.children.find(o=>o.isAmbientLight);if(ambient)ambient.intensity=.10+daylight*.17;
      streetLightPool.forEach(light=>{light.intensity=(1-daylight*.84)*(mobileQuality?11:16);});
      neonPools.forEach((light,i)=>{light.intensity=(1-daylight*.78)*(mobileQuality?5:8)*(i%2===0?.92:1);});
      const signalPhase=Math.floor(clock.elapsedTime/6)%3;
      trafficSignals.forEach(lamps=>lamps.forEach((material,i)=>{material.emissiveIntensity=i===signalPhase?1.35:.035;}));
      const timeNode=document.getElementById('world-clock');
      if(timeNode&&frame%12===0){const hh=Math.floor(gameHours),mm=Math.floor((gameHours-hh)*60);timeNode.textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');}
      if(weatherEnabled){rain.position.set(player.position.x,0,player.position.z);const rainData=rainGeometry.attributes.position;for(let i=0;i<rainCount;i++){let y=rainData.getY(i)-dt*24;if(y<0){y=18+Math.random()*7;rainData.setX(i,(Math.random()-.5)*34);rainData.setZ(i,(Math.random()-.5)*34);}rainData.setY(i,y);}rainData.needsUpdate=true;}
      const keys=input.current;
      const forward=(keys.forward?1:0)-(keys.back?1:0)-touch.current.y;
      const side=(keys.left?1:0)-(keys.right?1:0)-touch.current.x; // Positive input is screen-left; keep touch and keyboard steering consistent.
      const moving=Math.abs(forward)+Math.abs(side)>.05;
      switchPlayerAnimation(drivingRef.current?'ride':(!moving?'idle':(keys.sprint||speedRef.current?'run':'walk')));
      const moveSpeed=(keys.sprint||speedRef.current?8:4.2)*dt;
      let dx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)*moveSpeed;
      let dz=(Math.cos(yaw)*forward-Math.sin(yaw)*side)*moveSpeed;
      if(drivingRef.current){
        const targetSpeed=keys.back?-7:((keys.gas||keys.forward||keys.sprint||speedRef.current)?(activeVehicle==='bike'?19:27):0);
        if(activeVehicle==='bike'){
          bikeVelocity=THREE.MathUtils.damp(bikeVelocity,targetSpeed,keys.brake?10:2.1,dt);if(keys.brake)bikeVelocity=THREE.MathUtils.damp(bikeVelocity,0,12,dt);
          bikeSteer=THREE.MathUtils.damp(bikeSteer,side,7,dt);motorcycle.rotation.y+=bikeSteer*dt*Math.min(1,Math.abs(bikeVelocity)*.20);
          const bx=motorcycle.position.x+Math.sin(motorcycle.rotation.y)*bikeVelocity*dt,bz=motorcycle.position.z+Math.cos(motorcycle.rotation.y)*bikeVelocity*dt;
          const hit=blockers.some(([x,z,w,d])=>Math.abs(bx-x)<w/2+1&&Math.abs(bz-z)<d/2+1);
          if(!hit){motorcycle.position.x=THREE.MathUtils.clamp(bx,-1320,1320);motorcycle.position.z=THREE.MathUtils.clamp(bz,-1320,1320);}
          motorcycle.rotation.z=THREE.MathUtils.damp(motorcycle.rotation.z,THREE.MathUtils.clamp(-bikeSteer*bikeVelocity*.012,-.24,.24),8,dt);
          bikeHandlebar.rotation.y=THREE.MathUtils.damp(bikeHandlebar.rotation.y,bikeSteer*.42,10,dt);wheelMeshes.forEach(w=>w.rotation.x+=bikeVelocity*dt*2.5);
          player.visible=true;player.position.set(motorcycle.position.x,.12,motorcycle.position.z);player.rotation.y=motorcycle.rotation.y;
          torso.position.y=1.23;torso.rotation.x=-.2-THREE.MathUtils.clamp(Math.abs(bikeVelocity)*.004,0,.11);torso.rotation.z=THREE.MathUtils.damp(torso.rotation.z,-bikeSteer*.13,7,dt);head.position.y=2.04;head.rotation.z=THREE.MathUtils.damp(head.rotation.z,-bikeSteer*.055,6,dt);legs.forEach((leg,i)=>{leg.rotation.x=.82;leg.rotation.z=i===0?-.16:.16;});arms.forEach((arm,i)=>{arm.rotation.x=-.62;arm.rotation.z=i===0?.2:-.2;});
          dx=Math.sin(motorcycle.rotation.y)*bikeVelocity*dt;dz=Math.cos(motorcycle.rotation.y)*bikeVelocity*dt;
        }else{
          carVelocity=THREE.MathUtils.damp(carVelocity,targetSpeed,keys.brake?9:1.65,dt);if(keys.brake)carVelocity=THREE.MathUtils.damp(carVelocity,0,10,dt);
          carSteer=THREE.MathUtils.damp(carSteer,side,5.5,dt);driveCar.rotation.y+=carSteer*dt*Math.min(1,Math.abs(carVelocity)*.12)*(carVelocity<0?-1:1);
          const cx=driveCar.position.x+Math.sin(driveCar.rotation.y)*carVelocity*dt,cz=driveCar.position.z+Math.cos(driveCar.rotation.y)*carVelocity*dt;
          const hit=blockers.some(([x,z,w,d])=>Math.abs(cx-x)<w/2+1.35&&Math.abs(cz-z)<d/2+2.2);
          if(!hit){driveCar.position.x=THREE.MathUtils.clamp(cx,-1320,1320);driveCar.position.z=THREE.MathUtils.clamp(cz,-1320,1320);}
          driveCar.rotation.z=THREE.MathUtils.damp(driveCar.rotation.z,THREE.MathUtils.clamp(-carSteer*carVelocity*.0025,-.055,.055),5,dt);
          driveCar.userData.wheels?.forEach(w=>w.rotation.x+=carVelocity*dt*2.2);
          player.position.set(driveCar.position.x,0,driveCar.position.z);player.rotation.y=driveCar.rotation.y;
          dx=Math.sin(driveCar.rotation.y)*carVelocity*dt;dz=Math.cos(driveCar.rotation.y)*carVelocity*dt;
        }
      }else{
        const nx=player.position.x+dx,nz=player.position.z+dz;
        const blocked=blockers.some(([x,z,w,d])=>Math.abs(nx-x)<w/2+.65&&Math.abs(nz-z)<d/2+.65);
        if(!blocked){player.position.x=THREE.MathUtils.clamp(nx,-1320,1320);player.position.z=THREE.MathUtils.clamp(nz,-1320,1320);}
        if(moving)player.rotation.y=Math.atan2(dx,dz);
      }
      if(missionDestination){const md=Math.hypot(player.position.x-missionDestination.x,player.position.z-missionDestination.z);markerRing.rotation.z+=dt*.8;markerBeam.material.opacity=.35+Math.sin(now*.004)*.13;if(md<16){missionDestination=null;missionMarker.visible=false;window.dispatchEvent(new Event('game-mission-arrived'));}}
      if(!drivingRef.current){
        if(keys.jump&&isGrounded){keys.jump=false;isGrounded=false;jumpVelocity=7.4;}
        if(!isGrounded){jumpVelocity-=19*dt;player.position.y=Math.max(0,player.position.y+jumpVelocity*dt);if(player.position.y===0){jumpVelocity=0;isGrounded=true;}}
      }else{keys.jump=false;jumpVelocity=0;isGrounded=true;}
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
      traffic.forEach(t=>{const axis=t.axis||'z',key=axis==='x'?'x':'z';let target=t.speed;if(axis==='z'&&Math.abs(Math.abs(t.mesh.position.x)-5.1)<.8){const stopZ=t.direction>0?-9:9,remaining=(stopZ-t.mesh.position.z)*t.direction;if(remaining>=0&&remaining<13){if(signalPhase===0)target=0;else if(signalPhase===1&&remaining<8)target=t.speed*.42;}}t.currentSpeed=THREE.MathUtils.damp(t.currentSpeed??t.speed,target,signalPhase===0?7:3,dt);t.mesh.position[key]+=t.direction*t.currentSpeed*dt;t.mesh.userData.wheels?.forEach(w=>w.rotation.x+=t.direction*t.currentSpeed*dt*2.2);if(t.mesh.position[key]>t.max)t.mesh.position[key]=t.min;if(t.mesh.position[key]<t.min)t.mesh.position[key]=t.max;});
      pedestrians.forEach((p,index)=>{
        let walking=true,panicking=false;
        const threat=window.__artyNpcThreat;
        const threatActive=!!threat&&now<threat.until;
        const threatX=threatActive?threat.x:player.position.x,threatZ=threatActive?threat.z:player.position.z;
        const threatDx=p.mesh.position.x-threatX,threatDz=p.mesh.position.z-threatZ;
        const threatGap=Math.hypot(threatDx,threatDz);
        // Civilians react to nearby gunfire/dispatch: look first, then flee while keeping separation.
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
        const nearPlayer=playerGap<8&&!drivingRef.current;
        const desiredLook=panicking?Math.atan2(threatX-p.mesh.position.x,threatZ-p.mesh.position.z)-p.mesh.rotation.y:nearPlayer?Math.atan2(player.position.x-p.mesh.position.x,player.position.z-p.mesh.position.z)-p.mesh.rotation.y:0;
        p.lookPhase=THREE.MathUtils.damp(p.lookPhase||0,desiredLook,panicking?7:nearPlayer?3.5:2,dt);
        if(p.head)p.head.rotation.y=THREE.MathUtils.damp(p.head.rotation.y,THREE.MathUtils.clamp(p.lookPhase,-.85,.85),5,dt);
        if(p.torso){p.torso.rotation.z=THREE.MathUtils.damp(p.torso.rotation.z,panicking?Math.sin(now*.012+p.phase)*.055:nearPlayer?Math.sin(now*.003+p.phase)*.025:0,3,dt);p.torso.rotation.x=walking?Math.sin(p.phase*3)*.035:0;}
        p.legs.forEach((leg,i)=>leg.rotation.x=walking?Math.sin(p.phase*(panicking?5.8:3)+i*Math.PI)*(panicking?.62:.32):0);
        p.arms.forEach((arm,i)=>{arm.rotation.x=walking?-Math.sin(p.phase*(panicking?5.8:3)+i*Math.PI)*(panicking?.56:.24):Math.sin(now*.0012+i)*.015;arm.rotation.z=panicking?(i===0?-.28:.28):0;});
      });
      cameraTarget.set(player.position.x,drivingRef.current?1.8:1.5,player.position.z);
      const distance=builderTopDown?builderCameraHeight:7.8, horizontal=builderTopDown?0:Math.cos(pitch)*distance;
      const cameraYaw=yaw;
      const desired=builderTopDown?new THREE.Vector3(cameraTarget.x+builderPanOffset.x,cameraTarget.y+distance,cameraTarget.z+builderPanOffset.y+.01):new THREE.Vector3(cameraTarget.x-Math.sin(cameraYaw)*horizontal,cameraTarget.y+2.2+Math.sin(pitch)*distance,cameraTarget.z-Math.cos(cameraYaw)*horizontal);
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
    animate();
    return ()=>{cancelAnimationFrame(frame);if(ro)ro.disconnect();else window.removeEventListener('resize',onResize);window.removeEventListener('game-weather-change',onWeatherChange);window.removeEventListener('game-start-mission',onStartMission);window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);window.removeEventListener('game-camera-drag',onCameraDrag);window.removeEventListener('game-toggle-vehicle',onToggleVehicle);window.removeEventListener('game-change-outfit',onOutfitChange);window.removeEventListener('game-change-character',onCharacterChange);window.removeEventListener('game-avatar-customize',onAvatarCustomize);host.removeEventListener('pointerdown',onBuilderDown);host.removeEventListener('pointermove',onBuilderMove);host.removeEventListener('pointerup',onBuilderUp);host.removeEventListener('pointercancel',onBuilderUp);host.removeEventListener('contextmenu',onBuilderContextMenu);host.removeEventListener('wheel',onBuilderWheel);window.removeEventListener('game-builder-mode',onBuilderMode);window.removeEventListener('game-builder-view',onBuilderView);window.removeEventListener('game-builder-reset-view',onBuilderResetView);window.removeEventListener('game-builder-select',onBuilderSelect);window.removeEventListener('game-builder-transform',onBuilderTransform);window.removeEventListener('game-builder-clear',onBuilderClear);window.removeEventListener('game-builder-export',onBuilderExport);window.removeEventListener('game-builder-import',onBuilderImport);window.removeEventListener('game-graphics-change',onGraphicsChange);renderer.domElement.removeEventListener('webglcontextlost',onContextLost,false);renderer.domElement.removeEventListener('webglcontextrestored',onContextRestored,false);document.removeEventListener('visibilitychange',onVisibilityResume);window.removeEventListener('pageshow',onVisibilityResume);if(contextLostPanel&&host.contains(contextLostPanel))host.removeChild(contextLostPanel);renderer.dispose();if(host.contains(renderer.domElement))host.removeChild(renderer.domElement);};
  },[]);

  useEffect(()=>{const onVehicleState=e=>{const active=!!e.detail?.driving;drivingRef.current=active;setDriving(active);if(active){setAutoWalking(false);window.dispatchEvent(new Event('game-stop-walk'));}setHint(active?'กำลังขับรถ • ใช้ปุ่มเลี้ยวซ้าย/ขวา':'ลงจากรถแล้ว');};window.addEventListener('game-vehicle-state',onVehicleState);return()=>window.removeEventListener('game-vehicle-state',onVehicleState);},[]);
  useEffect(()=>{const onRagdoll=()=>setAutoWalking(false);window.addEventListener('game-player-ragdoll',onRagdoll);return()=>window.removeEventListener('game-player-ragdoll',onRagdoll);},[]);
  const toggleVehicle=()=>window.dispatchEvent(new Event('game-toggle-vehicle'));
  const spawnAdminVehicle=kind=>{window.dispatchEvent(new CustomEvent('game-admin-spawn-vehicle',{detail:{kind}}));setNotice('กำลังโหลดโมเดลยานพาหนะและสร้างรถด้านหน้าตัวละคร...');};
  useEffect(()=>{const onSpawn=e=>setNotice(e.detail?.ok?'เสกรถ '+e.detail.label+' สำเร็จแล้ว':(e.detail?.message||'เสกรถไม่สำเร็จ'));const onInteraction=e=>{if(e.detail?.message)setHint(e.detail.message);};window.addEventListener('game-vehicle-spawned',onSpawn);window.addEventListener('game-vehicle-interaction',onInteraction);return()=>{window.removeEventListener('game-vehicle-spawned',onSpawn);window.removeEventListener('game-vehicle-interaction',onInteraction);};},[]);
  // Pointer capture keeps each mobile control active during multi-touch gestures.
  const emitFreshInput=(key,down)=>window.dispatchEvent(new CustomEvent('game-fresh-input',{detail:{key,down}}));
  const emitFreshAction=(action,down=true)=>window.dispatchEvent(new CustomEvent('game-fresh-action',{detail:{action,down}}));
  const pressAction=(action,e)=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);emitFreshAction(action,true);};
  const releaseAction=(action,e)=>{e.preventDefault();e.stopPropagation();emitFreshAction(action,false);};
  const tapAction=action=>emitFreshAction(action,true);
  const pressMove=(key,e)=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);input.current[key]=true;emitFreshInput(({forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',sprint:'ShiftLeft',gas:'KeyW',brake:'KeyS',reverse:'KeyR',jump:'Space'})[key]||key,true);};
  const updateAnalog=e=>{const r=e.currentTarget.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/(r.width*.38),dy=(e.clientY-r.top-r.height/2)/(r.height*.38),len=Math.hypot(dx,dy),k=len>1?1/len:1,x=dx*k,y=dy*k;setAnalogStick({x,y});window.dispatchEvent(new CustomEvent('game-analog-move',{detail:{x,y}}));};
  const startAnalog=e=>{e.preventDefault();e.stopPropagation();analogPointer.current=e.pointerId;e.currentTarget.setPointerCapture?.(e.pointerId);updateAnalog(e);};
  const moveAnalog=e=>{if(analogPointer.current!==e.pointerId)return;e.preventDefault();updateAnalog(e);};
  const stopAnalog=e=>{if(analogPointer.current!==null&&e.pointerId!==undefined&&analogPointer.current!==e.pointerId)return;analogPointer.current=null;setAnalogStick({x:0,y:0});window.dispatchEvent(new CustomEvent('game-analog-move',{detail:{x:0,y:0}}));};
  const chooseWeapon=id=>{setSelectedWeapon(id);setWeaponWheelOpen(false);window.dispatchEvent(new CustomEvent('game-weapon-change',{detail:{weapon:id}}));};
  const releaseMove=(key,e)=>{e.preventDefault();e.stopPropagation();input.current[key]=false;emitFreshInput(({forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',sprint:'ShiftLeft',gas:'KeyW',brake:'KeyS',jump:'Space'})[key]||key,false);};
  const startAutoWalk=()=>{if(drivingRef.current)return;setAutoWalking(true);window.dispatchEvent(new Event('game-auto-walk'));setHint('กำลังเดินอัตโนมัติ • หมุนกล้องเพื่อเปลี่ยนทิศทาง');};
  const stopAutoWalk=()=>{setAutoWalking(false);window.dispatchEvent(new Event('game-stop-walk'));setHint('หยุดเดินแล้ว');};
  const pressRun=e=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);setSpeed(true);window.dispatchEvent(new CustomEvent('game-fresh-run',{detail:{down:true}}));};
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

  const startLook=e=>{if(builderModeRef.current)return;const touchMode=window.matchMedia('(pointer:coarse)').matches||window.innerWidth<900;if(touchMode&&e.clientX<window.innerWidth*0.46)return;if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});if(screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});cameraDrag.current={active:true,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture?.(e.pointerId);};
  const moveLook=e=>{if(builderModeRef.current)return;if(!cameraDrag.current.active)return;const dx=e.clientX-cameraDrag.current.x,dy=e.clientY-cameraDrag.current.y;cameraDrag.current.x=e.clientX;cameraDrag.current.y=e.clientY;window.dispatchEvent(new CustomEvent('game-camera-drag',{detail:{dx,dy}}));};
  const stopLook=()=>{cameraDrag.current.active=false;};

  return <main className="game-shell">
    <div className="game-view" ref={mountRef} onPointerDown={e=>{startLook(e);if(e.pointerType==="mouse"&&e.button===0)emitFreshAction("fire",true);}} onPointerMove={moveLook} onPointerUp={e=>{stopLook();if(e.pointerType==="mouse")emitFreshAction("fire",false);}} onPointerCancel={e=>{stopLook();if(e.pointerType==="mouse")emitFreshAction("fire",false);}}/>
    <div className="gta-top-right">
      <button className="weapon-hud weapon-hud-icon-only" onClick={()=>setWeaponWheelOpen(v=>!v)} aria-label={"เลือกอาวุธ: "+activeWeapon.name} title={activeWeapon.name}>
        <WeaponGlyph type={activeWeapon.icon}/>
        <small>{activeWeapon.id==='unarmed'?'FIST':activeWeapon.id==='bat'?'MELEE':'WEAPON'}</small>
      </button>
      <div className="gta-wanted-stack"><div className="gta-wanted-stars" aria-label={"ระดับการไล่ล่า "+wantedState.level+" ดาว"}>{Array.from({length:5},(_,i)=><i key={i} className={i<wantedState.level?"wanted-lit":""}>★</i>)}</div>{wantedState.level>0&&<small className="wanted-status">{wantedState.escaped?"SEARCH AREA • ESCAPED":"POLICE SEARCHING"}</small>}</div>
      <button className="gta-menu-trigger" aria-label="เปิดเมนูเกม" onClick={()=>setPanel(panel?'':'main')}>☰</button>
    </div>
    <button className="minimap" type="button" aria-label="เปิดแผนที่เมือง" onClick={()=>setPanel("map")}>
      <div className="map-health-edge" aria-label="พลังชีวิต"><i style={{width:'100%'}}/></div>
      <div className="map-armor-edge" aria-label="เกราะ"><i style={{height:'50%'}}/></div>
      <DistrictMiniMap position={playerMapPosition} wantedState={wantedState}/>
       {wantedState.level>0&&wantedState.zone&&<div className="wanted-map-zone" style={{left:((wantedState.zone.x+1300)/2600*100)+"%",top:((wantedState.zone.z+1300)/2600*100)+"%",width:(wantedState.zone.radius*2/2600*100)+"%",height:(wantedState.zone.radius*2/2600*100)+"%"}}/>}
       {wantedState.police.map((p,i)=><i key={i} className="police-map-blip" style={{left:((p.x+1300)/2600*100)+"%",top:((p.z+1300)/2600*100)+"%"}} title="ตำรวจ"/>) }
      <i className="map-player" id="map-player" style={{left:Math.max(4,Math.min(96,(playerMapPosition.x+1000)/2000*100))+'%',top:Math.max(4,Math.min(96,(playerMapPosition.z+950)/2400*100))+'%',transform:'translate(-50%,-50%) rotate('+(playerMapPosition.yaw*180/Math.PI+180)+'deg)'}}>▲</i>
      <b>N</b><small>KEHA DISTRICT</small>
    </button>
    {driving&&<div className="gta-speed-readout"><b id="live-speed">0</b><small>KM/H</small></div>}
    <div className="mobile-controls gta-controls">
      <div className="direction-pad">
        <div className="analog-pad" onPointerDown={startAnalog} onPointerMove={moveAnalog} onPointerUp={stopAnalog} onPointerCancel={stopAnalog} onLostPointerCapture={stopAnalog} aria-label="Move: ลากนิ้วตามทิศที่ต้องการเดิน">
          <div className="analog-ring"><i className="analog-knob" style={{transform:`translate(calc(-50% + ${analogStick.x*34}px),calc(-50% + ${analogStick.y*34}px))`}}/></div><small>MOVE</small>
        </div>
      </div>
      <div className={driving?"action-zone vehicle-action-zone":"action-zone on-foot-action-zone"}>
        {driving?<><button className="action-btn brake" onPointerDown={e=>pressMove('brake',e)} onPointerUp={e=>releaseMove('brake',e)} onPointerCancel={e=>releaseMove('brake',e)}>▼<small>BRAKE</small></button><button className="action-btn reverse" onPointerDown={e=>pressMove('reverse',e)} onPointerUp={e=>releaseMove('reverse',e)} onPointerCancel={e=>releaseMove('reverse',e)}>R<small>REV</small></button><button className="action-btn throttle" onPointerDown={e=>pressMove('gas',e)} onPointerUp={e=>releaseMove('gas',e)} onPointerCancel={e=>releaseMove('gas',e)}>▲<small>GAS</small></button><button className="action-btn interact" onClick={toggleVehicle}>E<small>EXIT</small></button></>:<>
          <button className="action-btn gta-action-fire" aria-label="ยิง / โจมตี" onPointerDown={e=>pressAction(activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'punch':'fire',e)} onPointerUp={e=>releaseAction(activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'punch':'fire',e)} onPointerCancel={e=>releaseAction(activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'punch':'fire',e)} onLostPointerCapture={e=>releaseAction(activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'punch':'fire',e)}><span>{activeWeapon.id==='unarmed'?<WeaponGlyph type="fist"/>:activeWeapon.id==='bat'?<WeaponGlyph type="bat"/>:<WeaponGlyph type={activeWeapon.icon}/>}</span><small>{activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'ATTACK':'FIRE'}</small></button>
          <button className="action-btn gta-action-jump" aria-label="กระโดด" onPointerDown={e=>pressAction('jump',e)} onPointerUp={e=>releaseAction('jump',e)} onPointerCancel={e=>releaseAction('jump',e)} onLostPointerCapture={e=>releaseAction('jump',e)}><span>↑</span><small>JUMP</small></button>
          <button className="action-btn gta-action-crouch" aria-label="นั่งยอง" onPointerDown={e=>pressAction('crouch',e)} onPointerUp={e=>releaseAction('crouch',e)} onPointerCancel={e=>releaseAction('crouch',e)} onLostPointerCapture={e=>releaseAction('crouch',e)}><span>⌄</span><small>CROUCH</small></button>
          <button className="action-btn gta-action-punch" aria-label="ต่อย" onPointerDown={e=>pressAction('punch',e)} onPointerUp={e=>releaseAction('punch',e)} onPointerCancel={e=>releaseAction('punch',e)} onLostPointerCapture={e=>releaseAction('punch',e)}><span><WeaponGlyph type="fist"/></span><small>PUNCH</small></button>
          <button className="action-btn interact gta-enter-btn" onClick={toggleVehicle}>E<small>ENTER</small></button>
        </>}
      </div>
    </div>
    {weaponWheelOpen&&!driving&&<div className="weapon-wheel-backdrop" onClick={()=>setWeaponWheelOpen(false)}><section className="weapon-wheel" onClick={e=>e.stopPropagation()}><div className="weapon-wheel-center"><b>{activeWeapon.name.toUpperCase()}</b><small>{activeWeapon.id==='unarmed'?'UNARMED':'SIDEARM / WEAPON'}</small></div>{weaponCatalog.map((w,i)=><button key={w.id} className={'weapon-slot weapon-slot-'+i+(selectedWeapon===w.id?' selected':'')} onClick={()=>chooseWeapon(w.id)}><b className="weapon-wheel-model"><WeaponGlyph type={w.icon}/></b><small>{w.name}</small>{w.id!=='unarmed'&&<em>{w.ammo}</em>}</button>)}<button className="weapon-wheel-close" onClick={()=>setWeaponWheelOpen(false)}>✕</button></section></div>}
    {panel && <section className={`game-panel ${panel==='builder'?'builder-panel':''} ${panel==='builder'&&builderTopDown?'builder-topdown':''} ${panel==='map'?'gta-map-panel':''}`}>
      <header><div><small>{panel==='map'?'ARTY WORLD • CITY NAVIGATION':'ARTY WORLD CRIME ONLINE'}</small><h2>{({main:'เมนูเมือง',missions:'ภารกิจ',map:'แผนที่เมือง',graphics:'ตั้งค่ากราฟิก',jobs:'ระบบอาชีพ',wallet:'กระเป๋าเงิน',home:'บ้านและอสังหาริมทรัพย์',wardrobe:'แต่งตัวละคร',online:'Multiplayer',animations:'CC0 • ANIMATION LIBRARY',builder:'SOURCE ENGINE • WORLD EDITOR',time:'ควบคุมเวลาแอดมิน','admin-vehicles':'เสกรถและยานพาหนะ'})[panel]||'เมนูเกม'}</h2></div><button onClick={()=>setPanel('')}>✕</button></header>
      {panel==='time' && isGameAdmin && <div className="panel-content"><div className="info-card"><b>🕒 ควบคุมเวลาโลก (Admin)</b><p>เลือกเวลาในเมืองและหยุดนาฬิกาไว้ตามต้องการ หรือกลับไปให้เวลาเดินอัตโนมัติ</p><label>เวลาในเกม</label><input type="time" value={String(Math.floor(adminClock.hours)).padStart(2,'0')+':'+String(Math.floor((adminClock.hours%1)*60)).padStart(2,'0')} onChange={e=>{const [h,m]=e.target.value.split(':').map(Number);const next={enabled:true,hours:h+m/60};setAdminClock(next);window.__artyAdminClock=next;}}/><div className="panel-grid"><button onClick={()=>{const next={enabled:true,hours:6};setAdminClock(next);window.__artyAdminClock=next;setNotice('ตั้งเวลาเป็น 06:00 น.');}}>🌅 เช้า 06:00</button><button onClick={()=>{const next={enabled:true,hours:12};setAdminClock(next);window.__artyAdminClock=next;setNotice('ตั้งเวลาเป็น 12:00 น.');}}>☀️ กลางวัน 12:00</button><button onClick={()=>{const next={enabled:true,hours:18};setAdminClock(next);window.__artyAdminClock=next;setNotice('ตั้งเวลาเป็น 18:00 น.');}}>🌇 เย็น 18:00</button><button onClick={()=>{const next={enabled:true,hours:21};setAdminClock(next);window.__artyAdminClock=next;setNotice('ตั้งเวลาเป็น 21:00 น.');}}>🌙 กลางคืน 21:00</button><button onClick={()=>{const next={enabled:false,hours:12};setAdminClock(next);window.__artyAdminClock=next;setNotice('เปิดเวลาเดินอัตโนมัติแล้ว');}}>▶ เวลาอัตโนมัติ</button></div><small>สถานะ: {adminClock.enabled?'หยุดเวลาไว้ตามเวลาที่เลือก':'เวลาเดินอัตโนมัติ'} • สิทธิ์แอดมินอ้างอิง role ในโปรไฟล์เกมปัจจุบัน</small></div></div>}
      {panel==='map' && <div className="panel-content map-panel-content">
        <div className="map-toolbar gta-map-toolbar"><div><b>KEHA BANG PHLI • SAN PHRAPHANAKHON</b><small>แผนที่เมือง • แสดงถนน ซอย อาคาร และสถานที่จากพิกัดโลกเดียวกับเกม</small></div><span className="map-live-pill">● LIVE GPS</span></div>
        <DistrictPlanMap position={playerMapPosition}/>
        <div className="gta-map-footer"><span>▲ ผู้เล่น</span><span>▰ ถนนหลัก</span><span>━ ถนนซอย</span><span>⌂ บ้าน</span><span>✚ โรงพยาบาล</span><span>▣ ร้านค้า</span><span>✦ ตำรวจ</span></div>
      </div>}
      {panel==='animations' && <div className="panel-content animation-library-panel">
        <div className="info-card"><b>🎭 คลังท่าทางจาก CC0 ภายนอก</b><p>โหลดท่าทางจาก KinemIQ Free Game Animations (CC0-1.0) และแปลงให้เข้ากับโครงกระดูกตัวละครในเกม</p><small>โหลดและเข้ากันได้แล้ว {animationLibrary.length} ท่า • ใช้คลิปจากคลังภายนอก</small></div>
        <label className="animation-select-label">เลือกท่าทาง ({animationLibrary.length} รายการ)</label>
        <select className="animation-select" value={selectedAnimation} onChange={e=>setSelectedAnimation(e.target.value)}>{animationLibrary.map(item=><option key={item.key} value={item.key}>{item.name} • {Number(item.duration||0).toFixed(1)}s</option>)}</select>
        <div className="panel-grid"><button disabled={!animationLibrary.length||!selectedAnimation} onClick={playSelectedAnimation}>▶ เล่นท่าทางที่เลือก</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-play-animation',{detail:{key:'idle',once:false}}))}>ยืนปกติ</button></div>
        {!animationLibrary.length&&<small>กำลังโหลดคลังท่าทางจากไฟล์ CC0 หรือยังไม่พบคลิปที่เข้ากับตัวละคร</small>}
      </div>}
      {panel==='graphics' && <div className="panel-content graphics-settings"><div className="info-card"><b>🎮 กราฟิกแบบปรับตามกำลังเครื่อง</b><p>อุปกรณ์: RAM โดยประมาณ {navigator.deviceMemory||'ไม่เปิดเผย'} GB • การตั้งค่า Auto จะเลือกคุณภาพตามข้อมูลที่เบราว์เซอร์รายงาน ซึ่งอาจไม่ตรงกับ RAM จริง</p></div><div className="panel-grid">{[['auto','⚙️','อัตโนมัติ'],['low','📱','Low • ประหยัดพลังงาน'],['balanced','🏙️','Balanced • ภาพคมชัด'],['high','✨','Ultra • Upscale ภาพสูงสุด']].map(([mode,icon,label])=><button key={mode} className={graphicsMode===mode?'selected':''} onClick={()=>setGraphicsMode(mode)}><b>{icon}</b>{label}{graphicsMode===mode?' ✓':''}</button>)}</div><div className="info-card"><b>ระบบ Adaptive Quality</b><p>ปรับความละเอียดเรนเดอร์แบบ High-DPI, Anti-aliasing, เงาความละเอียดสูง, HDRI และการกรองพื้นผิว PBR ตามกำลัง GPU • มือถือสเปกเริ่มต้นจะลดรายละเอียดบางส่วนอัตโนมัติเพื่อป้องกันเกมค้าง</p><small>โหมดปัจจุบัน: {graphicsMode==='auto'?'Auto':graphicsMode.toUpperCase()}</small></div></div>}
      {panel==='main' && <div className="panel-grid">{[['missions','📋','ภารกิจ'],['jobs','💼','อาชีพ'],['wallet','💰','กระเป๋าเงิน'],['home','🏠','บ้าน'],['wardrobe','👕','แต่งตัว'],['online','🌐','ออนไลน์'],['builder','🏗️','สร้างเมือง'],['admin-vehicles','🚘','เสกรถ']].map(([id,ico,label])=><button key={id} onClick={()=>setPanel(id)}><b>{ico}</b>{label}</button>)}{isGameAdmin&&<button onClick={()=>setPanel('time')}><b>🕒</b>ควบคุมเวลาแอดมิน</button>}<button onClick={()=>{const next=!rainMode;setRainMode(next);window.dispatchEvent(new CustomEvent('game-weather-change',{detail:{rain:next}}));setNotice(next?'เริ่มมีฝนตกในเมืองแล้ว':'ฝนหยุดตกแล้ว');}}><b>🌦️</b>{rainMode?'หยุดฝน':'เริ่มฝนตก'}</button></div>}
      {panel==='admin-vehicles'&&<div className="panel-content"><div className="info-card"><b>🚘 VEHICLE SPAWNER</b><p>เลือกรถหรือมอเตอร์ไซค์จากโมเดล 3D จริง เพื่อสร้างใกล้ตำแหน่งตัวละคร แล้วกด E เพื่อขึ้นขับได้</p></div><div className="admin-vehicle-grid">{[['sedan','🚗','รถเก๋ง PBR'],['pickup','🛻','รถกระบะ PBR'],['police','🚓','รถตำรวจ PBR'],['motorcycle','🏍️','มอเตอร์ไซค์ PBR'],['taxi','🚕','แท็กซี่'],['suv','🚙','รถ SUV'],['delivery','🚐','รถส่งของ'],['kenneySedan','🚘','รถเก๋งสำรอง'],['kenneyPolice','🚔','รถตำรวจสำรอง']].map(([kind,icon,label])=><button key={kind} onClick={()=>spawnAdminVehicle(kind)}><b>{icon}</b><span>{label}</span></button>)}</div><small>โมเดล Mint PBR และโมเดล CC0 Kenney ที่บันเดิลอยู่ในเกม</small></div>}
      {panel==='missions' && <div className="panel-content"><div className="info-card"><b>📦 ส่งพัสดุไปโรงพยาบาลสยามเบย์</b><p>เดินทางไปยัง Siam Bay General Hospital (สัญลักษณ์สีทอง) รับ ฿750 + 100 XP เมื่อเข้าใกล้จุดส่งของ</p><button disabled={!!activeMission} onClick={()=>startMission('ส่งพัสดุไปโรงพยาบาลสยามเบย์',-520,630)}>{activeMission?'กำลังทำภารกิจ':'รับภารกิจ'}</button></div><div className="info-card"><b>🚕 รับ–ส่งผู้โดยสารที่ Grand Siam Mall</b><p>ขับรถไปยังลานหน้า Grand Siam Mall แล้วรับรางวัลเมื่อถึงพื้นที่</p><button disabled={!!activeMission} onClick={()=>startMission('รับ–ส่งผู้โดยสารที่ Grand Siam Mall',420,-330)}>รับภารกิจ</button></div>{activeMission&&<div className="active-task"><b>กำลังทำ: {activeMission}</b><p>เดินทางไปยังวงแหวนสีทองเพื่อจบภารกิจโดยอัตโนมัติ</p></div>}<small>สำเร็จแล้ว {profile.completed} ภารกิจ</small></div>}
      {panel==='jobs' && <div className="panel-grid">{[['🚓','ตำรวจ'],['🚕','คนขับแท็กซี่'],['🛵','ส่งอาหาร'],['🔧','ช่างซ่อมรถ'],['📦','พนักงานส่งพัสดุ'],['🧑‍🍳','พ่อค้าแม่ค้า']].map(([ico,name])=><button key={name} className={profile.job===name?'selected':''} onClick={()=>chooseJob(name)}><b>{ico}</b>{name}{profile.job===name?' ✓':''}</button>)}</div>}
      {panel==='wallet' && <div className="panel-content"><div className="money-card"><small>ยอดเงินในเกม</small><strong>฿ {profile.cash.toLocaleString('th-TH')}</strong><span>ระดับ {profile.level} • {profile.xp} XP</span></div><p>เงินและความคืบหน้าบันทึกไว้ในอุปกรณ์นี้</p><small>ระบบชำระเงินจริงและการซื้อขายระหว่างผู้เล่นยังไม่เปิดใช้งาน</small></div>}
      {panel==='home' && <div className="panel-grid">{[['🏠','อพาร์ตเมนต์เมืองสยามเบย์',1500],['🏡','บ้านชั้นเดียว',12000],['🏢','ห้องชุดใจกลางเมือง',8000]].map(([ico,name,cost])=><button key={name} onClick={()=>buyHome(name,cost)}><b>{ico}</b>{name}<small>฿{cost.toLocaleString('th-TH')}</small></button>)}</div>}
      {panel==='wardrobe' && <div className="panel-content"><b>ชุดตัวละคร</b><div className="panel-grid">{[['👕','ชุดพลเมือง',0x315f78],['👮','ชุดตำรวจ',0x263f75],['🧑‍🔧','ชุดช่าง',0xc17a2c],['🧥','ชุดสตรีท',0x542d70],['🧢','ชุดนักกีฬา',0x2f805e],['🦺','ชุดกู้ภัย',0xc44b32]].map(([ico,name,color])=><button key={name} className={profile.outfit===name?'selected':''} onClick={()=>chooseOutfit(name,color)}><b>{ico}</b>{name}</button>)}</div><b>โมเดลตัวละคร 3D จริง (CC0)</b><div className="panel-grid character-model-grid">{[['casual-walker','🧍','พลเมือง'],['hiker','🥾','นักเดินทาง'],['road-worker','🦺','เจ้าหน้าที่'],['dog-walker','🐕','สตรีท'],['cyclist','🚴','นักกีฬา'],['pit-crew','🧰','ช่างทีมแข่ง']].map(([id,icon,label])=><button key={id} className={(profile.characterAsset||'tevy/people/casual-walker-lod0.glb')===`tevy/people/${id}-lod0.glb`?'selected':''} onClick={()=>chooseCharacterAsset(`tevy/people/${id}-lod0.glb`)}><b>{icon}</b>{label}</button>)}</div><small>เลือกโมเดล rigged ที่มีโครงกระดูกและแอนิเมชันจริง • ปรับสีผิว สีผม และชุดได้ด้านล่าง</small><b>โทนสีผิว</b><div className="color-swatches">{[[0xc98f6d,'ธรรมชาติ'],[0x8d5b43,'แทน'],[0xe0b18d,'สว่าง'],[0x684331,'เข้ม']].map(([c,n])=><button key={n} title={n} style={{background:'#'+c.toString(16)}} onClick={()=>chooseCharacterColor('skinColor',c)}/>)}</div><b>สีผม</b><div className="color-swatches">{[[0x211b19,'ดำ'],[0x68452c,'น้ำตาล'],[0xb58a45,'ทอง'],[0x8a3545,'แดงไวน์'],[0x293d65,'น้ำเงิน']].map(([c,n])=><button key={n} title={n} style={{background:'#'+c.toString(16)}} onClick={()=>chooseCharacterColor('hairColor',c)}/>)}</div><b>ทรงผมและใบหน้า</b><div className="panel-grid"><button className={(profile.avatarParts?.hair||'mint-swept')==='mint-swept'?'selected':''} onClick={()=>chooseAvatarPart('hair','mint-swept')}>💠 ผมปัดเป๋สีฟ้ามิ้นต์</button><button className={profile.avatarParts?.hair==='black'?'selected':''} onClick={()=>chooseAvatarPart('hair','black')}>ผมสีดำ</button><button className={profile.avatarParts?.hair==='none'?'selected':''} onClick={()=>chooseAvatarPart('hair','none')}>ไม่ใส่ทรงผมเสริม</button><button className={profile.avatarParts?.beard!==false?'selected':''} onClick={()=>chooseAvatarPart('beard',!(profile.avatarParts?.beard!==false))}>หนวดเครา</button><button className={profile.avatarParts?.hat?'selected':''} onClick={()=>chooseAvatarPart('hat',!profile.avatarParts?.hat)}>🧢 หมวก</button></div><b>เสื้อผ้าและอุปกรณ์สวมใส่</b><div className="panel-grid"><button className={(profile.avatarParts?.jacket||'black')==='black'?'selected':''} onClick={()=>chooseAvatarPart('jacket','black')}>🧥 แจ็คเก็ตดำ</button><button className={profile.avatarParts?.jacket==='navy'?'selected':''} onClick={()=>chooseAvatarPart('jacket','navy')}>แจ็คเก็ตกรมท่า</button><button className={profile.avatarParts?.shirt==='black'?'selected':''} onClick={()=>chooseAvatarPart('shirt',profile.avatarParts?.shirt==='black'?'white':'black')}>เสื้อยืดขาว/ดำ</button><button className={profile.avatarParts?.pants==='denim'?'selected':''} onClick={()=>chooseAvatarPart('pants',profile.avatarParts?.pants==='denim'?'green':'denim')}>กางเกงเขียว/ยีนส์</button><button className={profile.avatarParts?.shoes==='black'?'selected':''} onClick={()=>chooseAvatarPart('shoes',profile.avatarParts?.shoes==='black'?'white':'black')}>รองเท้าขาว/ดำ</button><button className={profile.avatarParts?.backpack!==false?'selected':''} onClick={()=>chooseAvatarPart('backpack',!(profile.avatarParts?.backpack!==false))}>🎒 กระเป๋าเป้</button><button className={profile.avatarParts?.watch!==false?'selected':''} onClick={()=>chooseAvatarPart('watch',!(profile.avatarParts?.watch!==false))}>⌚ นาฬิกา</button><button className={profile.avatarParts?.chain!==false?'selected':''} onClick={()=>chooseAvatarPart('chain',!(profile.avatarParts?.chain!==false))}>สร้อยเลส</button><button className={profile.avatarParts?.ring!==false?'selected':''} onClick={()=>chooseAvatarPart('ring',!(profile.avatarParts?.ring!==false))}>💍 แหวน</button><button className={profile.avatarParts?.tattoo!==false?'selected':''} onClick={()=>chooseAvatarPart('tattoo',!(profile.avatarParts?.tattoo!==false))}>รอยสัก Old School</button></div><div className="free-color-customizers"><label>สีผมอิสระ<input aria-label="เลือกสีผม" type="color" value={'#'+Number(profile.hairColor??0x211b19).toString(16).padStart(6,'0')} onChange={e=>chooseCharacterColor('hairColor',parseInt(e.target.value.slice(1),16))}/></label><label>สีเสื้อผ้าอิสระ<input aria-label="เลือกสีเสื้อผ้า" type="color" value={'#'+Number(profile.outfitColor??0x315f78).toString(16).padStart(6,'0')} onChange={e=>chooseCharacterColor('outfitColor',parseInt(e.target.value.slice(1),16))}/></label><label>สีผิวอิสระ<input aria-label="เลือกสีผิว" type="color" value={'#'+Number(profile.skinColor??0xc98f6d).toString(16).padStart(6,'0')} onChange={e=>chooseCharacterColor('skinColor',parseInt(e.target.value.slice(1),16))}/></label></div></div>}
      {panel==='builder' && <div className="panel-content builder-content">
        <div className="builder-dock-head"><div><b>🛠️ SOURCE ENGINE • WORLD EDITOR</b><small>เลือกวัตถุเดิม แล้วลากแกน X / Y / Z เพื่อย้ายอย่างแม่นยำ • หมุนและปรับขนาดได้</small></div><button className="builder-dock-close" aria-label="ปิดหน้าสร้างเมือง" onClick={()=>setPanel('')}>✕</button></div><div className="builder-selection-help"><b>SOURCE-STYLE XYZ EDITOR</b><span>เลือกอาคารเดิม บ้านไทย ตึก ร้านค้า ถนน ฟุตบาท ต้นไม้ เสาไฟ และสิ่งตกแต่ง • ใช้ลูกศร X สีแดง / Y สีเขียว / Z สีน้ำเงิน เพื่อย้ายตามแกน • ลากวัตถุเพื่อย้ายบนพื้น • หมุน 360° • ปรับขนาด • ทำสำเนา • ลบเฉพาะชิ้นที่เลือก</span></div>
        <div className="builder-warning">แผนที่ที่แก้ไขบันทึกในอุปกรณ์นี้ • ปุ่มล้างจะลบเฉพาะสิ่งที่สร้างเพิ่ม ไม่ลบเมืองต้นฉบับ</div>
        <div className="builder-categories">{[["all","ทั้งหมด"],["road","ถนน/โครงสร้าง"],["home","ที่อยู่อาศัย"],["business","ร้านค้า/ตลาด"],["streetlife","ร้านริมทาง"],["civic","บริการเมือง"],["industry","อุตสาหกรรม"],["green","สวน/กีฬา"]].map(([key,label])=><button key={key} className={builderCategory===key?"selected":""} onClick={()=>setBuilderCategory(key)}>{label}</button>)}</div>
        <div className="builder-catalog">{[
          ['road','ถนนเมือง','ROAD • 18×8'],['sidewalk','ฟุตบาท/ทางเท้า','SIDEWALK • 18×3.2'],['speedbump','ลูกระนาด','SPEED TABLE • 8.2×0.72'],['bridge','สะพานข้ามคลอง','BRIDGE • 18×34'],['plaza','ลานเมือง','PLAZA • 18×18'],['parking','ลานจอดรถ','PARKING • 20×18'],['water','บ่อน้ำ/แหล่งน้ำ','WATER • 24×18'],
          ['townhouse','ตึกแถวไทย','SHOPHOUSE • 9×13'],['apartment','อพาร์ตเมนต์','RESIDENTIAL • 18×14'],['tower','อาคารสำนักงาน','TOWER • 24×20'],
          ['shop','ร้านค้าชุมชน','SHOP • 10×9'],['seven','ร้านสะดวกซื้อ 24 ชม.','CONVENIENCE • 22×16'],['bigc','ไฮเปอร์มาร์เก็ต','HYPERMARKET • 42×30'],['lotus','ซูเปอร์มาร์เก็ต','SUPERMARKET • 34×26'],
          ['goldshop','ร้านทอง','GOLD • 10×9'],['phone','ร้านซ่อมมือถือ','PHONE • 9×8'],['laundry','ร้านซักอบรีด 24 ชม.','LAUNDRY • 12×9'],['restaurant','ร้านอาหาร','FOOD • 14×12'],
          ['clothing','ร้านขายเสื้อผ้า','FASHION • 16×13'],['barber','ร้านตัดผม','BARBER • 12×11'],['gunshop','ร้านขายอาวุธ (ฉากเกม)','SPECIALTY • 14×12'],['freshmarket','ตลาดสด','FRESH MARKET • 32×28'],['foodcart','รถพ่วงขายอาหาร','STREET CART • 4.8×3.8'],
          ['factory','โรงงาน','FACTORY • 38×30'],['warehouse','คลังสินค้า','WAREHOUSE • 30×24'],['gasstation','ปั๊มน้ำมัน','SERVICE • 26×22'],['autoshop','อู่ซ่อมรถ','AUTO SERVICE • 28×22'],['spraybooth','ศูนย์พ่นสีรถ','PAINT BOOTH • 30×24'],['dealer','โชว์รูมรถ','CAR DEALER • 34×26'],['carwash','ศูนย์ล้างรถ','CAR WASH • 28×22'],
          ['hospital','โรงพยาบาล','HOSPITAL • 30×24'],['police','สถานีตำรวจ','POLICE • 22×18'],['school','โรงเรียน','SCHOOL • 34×30'],
          ['park','สวนสาธารณะ','GREEN • 22×20'],['grass','แปลงหญ้า 3 มิติ','GRASS • 12×12'],['shrub','พุ่มไม้ประดับ','SHRUB • 3D'],['playground','สนามเด็กเล่น','PLAYGROUND • 18×15'],['sport','สนามกีฬา','SPORT • 38×26'],['sportsfield','สนามกีฬา/อัฒจันทร์','STADIUM • 38×28'],['pool','สระว่ายน้ำ','POOL • 22×12'],['tree','ต้นไม้ 3 มิติ','TREE • 3D FOLIAGE'],
          ['canal','คลอง/แหล่งน้ำ','WATER • 40×16'],['streetlight','เสาไฟถนน','LIGHT • 1×1'],['fence','รั้วชุมชน','FENCE • 12×1']
        ].filter(([type])=>builderCategory==='all'||(builderCategory==='road'&&['road','sidewalk','speedbump','bridge','plaza','parking','water','canal','streetlight','fence'].includes(type))||(builderCategory==='home'&&['townhouse','apartment','tower'].includes(type))||(builderCategory==='business'&&['shop','seven','bigc','lotus','goldshop','phone','laundry','restaurant','clothing','barber','gunshop','freshmarket','gasstation','dealer'].includes(type))||(builderCategory==='streetlife'&&['foodcart','restaurant','freshmarket'].includes(type))||(builderCategory==='civic'&&['hospital','police','school'].includes(type))||(builderCategory==='industry'&&['factory','warehouse','autoshop','spraybooth','carwash'].includes(type))||(builderCategory==='green'&&['park','grass','shrub','playground','sport','sportsfield','pool','tree'].includes(type))).map(([type,label,meta])=><button key={type} className={builderType===type?'selected':''} onClick={()=>{setBuilderType(type);window.dispatchEvent(new CustomEvent('game-builder-select',{detail:{type}}));}}><span className="builder-thumb"><BuilderThumbnail type={type}/></span><span className="builder-card-copy"><b>{label}</b><small>{meta}</small></span></button>)}</div><div className="builder-inspector" aria-live="polite">
          <b>{builderSelection?builderSelection.label:'ยังไม่ได้เลือกวัตถุ'}</b>
          {builderSelection?<><small>OBJECT INSPECTOR • แก้ค่าตำแหน่งและสเกลได้โดยตรง</small><div className="builder-numeric-grid">
            {['x','y','z'].map(axis=><label key={axis}>{axis.toUpperCase()} (m)<input type="number" step="0.5" value={Number(builderSelection[axis]).toFixed(1)} onChange={e=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setPosition',axis,value:e.target.value}}))}/></label>)}
            <label>ROTATION (°)<input type="number" step="1" value={(builderSelection.rotation*180/Math.PI).toFixed(0)} onChange={e=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setRotation',value:e.target.value}}))}/></label>
            <label>SCALE (×)<input type="number" min="0.25" max="8" step="0.05" value={builderSelection.scale.toFixed(2)} onChange={e=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setScale',value:e.target.value}}))}/></label>
          </div></>:<small>แตะโมเดลเดิมในฉากเพื่อเปิดเครื่องมือแกน XYZ และแก้ค่าตัวเลขได้</small>}
        </div><div className="builder-tools"><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'rotate',delta:-Math.PI/12}}))}>↺ หมุนซ้าย 15°</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'rotate',delta:Math.PI/12}}))}>↻ หมุนขวา 15°</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'rotate90'}}))}>⤾ หมุน 90°</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'scale',delta:.1}}))}>＋ ขยาย</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'scale',delta:-.1}}))}>－ ย่อ</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'raise'}}))}>⬆️ ยกสูง 1 ม.</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'lower'}}))}>⬇️ ลดต่ำ 1 ม.</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'duplicate'}}))}>▣ ทำสำเนาอาคาร</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'reset'}}))}>⟲ รีเซ็ตขนาด/มุม</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'deselect'}}))}>ยกเลิกเลือก</button><button className={builderTopDown?'selected':''} onClick={()=>{setBuilderTopDown(true);window.dispatchEvent(new CustomEvent('game-builder-view',{detail:{topDown:true}}));}}>🗺️ มุมมองแผนที่</button><button className={!builderTopDown?'selected':''} onClick={()=>{setBuilderTopDown(false);window.dispatchEvent(new CustomEvent('game-builder-view',{detail:{topDown:false}}));}}>🎮 มุมมอง 3D</button><button onClick={()=>window.dispatchEvent(new Event('game-builder-reset-view'))}>🎯 จัดกึ่งกลางแผนที่</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'delete'}}))}>🗑️ ลบที่เลือก</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-export'))}>⬇️ ส่งออกแผนที่</button><label className='builder-import'>⬆️ นำเข้าแผนที่<input type='file' accept='application/json,.json' style={{display:'none'}} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());window.dispatchEvent(new CustomEvent('game-builder-import',{detail:data}));}catch{setHint('ไฟล์แผนที่ไม่ถูกต้อง');}e.target.value='';}}/></label><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-clear'))}>ล้างสิ่งก่อสร้างที่วาง</button></div><small>แตะวัตถุที่วางไว้เพื่อเลือก แล้วลากเพื่อย้าย • บันทึกใน Local Storage ของอุปกรณ์นี้</small></div>}
      {panel==='online' && <div className="panel-content"><div className="info-card"><b>🌐 ห้องออนไลน์ — เตรียมระบบ</b><p>ตอนนี้เกมยังเป็นโหมดผู้เล่นคนเดียว ข้อมูลตัวละครและระบบเกมบันทึกในเครื่อง ยังไม่มีเซิร์ฟเวอร์ Multiplayer ที่เชื่อมผู้เล่นจริง</p><span className="connection-state">● LOCAL MODE</span></div><p>ขั้นตอนถัดไป: เชื่อมบัญชีผู้เล่น ห้องเกม ตำแหน่งเรียลไทม์ และระบบป้องกันโกงบนเซิร์ฟเวอร์</p></div>}
      {notice&&<div className="game-notice">{notice}<button onClick={()=>setNotice('')}>ตกลง</button></div>}
    </section>}

  </main>;
}

createRoot(document.getElementById('root')).render(<Game />);
,name:'ร้านทองและร้านค้า',kind:'retail'},
    {x:-50,z:345,label:'
  const district=position.z<-600?'นิคมอุตสาหกรรม':position.z<-245?'เขตถนนสายหลัก 1006':position.z<735?'เคหะบางพลีและเมืองใหม่':position.z<1450?'ชุมชนฝั่งใต้คลองบางปู':'เขตชานเมือง';
  return <div className="district-plan">
    <div className="district-plan-header">
      <b>แผนที่เมืองเชื่อมต่อ • เคหะบางพลี – บางเสาธง</b>
      <small>แผนที่อ้างอิงพิกัดโลกในเกมเดียวกัน • ทิศเหนืออยู่ด้านบน • แสดงตำแหน่งผู้เล่นแบบเรียลไทม์</small>
    </div>
    <div className="map-live-readout"><span><i className="map-live-dot"/> ตำแหน่งปัจจุบัน</span><b>{district}</b><small>X {position.x.toFixed(1)} • Z {position.z.toFixed(1)}</small></div>
    <svg className="district-plan-svg live-city-map" viewBox="0 0 1000 1200" role="img" aria-label="แผนที่เมืองทั้งผืน มีถนน 1006 ถนน 3268 คลองบางปู เขตโรงงาน เขตเคหะ และตำแหน่งผู้เล่น">
      <defs>
        <pattern id="live-map-ground" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#777b7e"/><path d="M0 8L26 2M3 26L19 0" stroke="#aeb2b4" strokeWidth="1" opacity=".28"/></pattern>
        <pattern id="live-map-industrial" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#62676b"/><path d="M0 4H18M0 12H18" stroke="#aeb3b6" strokeWidth="2"/></pattern>
        <filter id="live-player-glow"><feGaussianBlur stdDeviation="5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="1000" height="1200" fill="url(#live-map-ground)"/>
      <rect x="0" y={mapY(-950)} width="1000" height={mapY(-245)-mapY(-950)} fill="#aeb2b4" opacity=".16"/>
      <rect x="0" y={mapY(-910)} width="1000" height={mapY(-650)-mapY(-910)} fill="url(#live-map-industrial)" opacity=".76"/>
      {Array.from({length:7},(_,row)=>Array.from({length:12},(_,col)=><rect key={'factory-'+row+'-'+col} x={mapX(-680+col*115)} y={mapY(-175-row*65)} width="39" height="22" rx="2" fill="#9da2a5" stroke="#d9dcdd" strokeWidth="1.5"/>))}
      {horizontalRoads.map((z,i)=><g key={'hr-'+i}><rect x="0" y={mapY(z)-3.4} width="1000" height="6.8" fill="#343d40"/><path d={'M0 '+mapY(z)+'H1000'} stroke="#c9c9b9" strokeWidth=".8" strokeDasharray="12 12"/></g>)}
      {verticalRoads.map((x,i)=><g key={'vr-'+i}><rect x={mapX(x)-2.8} y="0" width="5.6" height="1200" fill="#343d40"/><path d={'M'+mapX(x)+' 0V1200'} stroke="#b9b9aa" strokeWidth=".7" strokeDasharray="9 12"/></g>)}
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
      <path d={'M0 '+mapY(-245)+'H1000'} stroke="#858d92" strokeWidth="18" fill="none"/>
      <path d={'M0 '+mapY(-245)+'H1000'} stroke="#c4c9cb" strokeWidth="1.8" fill="none"/>
      <text x="500" y={mapY(-245)-10} fill="#e7ffff" fontSize="14" fontWeight="bold" textAnchor="middle">คลองหัวเกลือ • คลองด้านเหนือ</text>
      <path d={'M0 '+mapY(735)+'H1000'} stroke="#858d92" strokeWidth="24" fill="none"/>
      <path d={'M0 '+mapY(735)+'H1000'} stroke="#c4c9cb" strokeWidth="2" fill="none"/>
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
      <g opacity=".65">
        {[-720,-540,-360,-180,0,180,360,540,720].map((x,i)=><rect key={'bridge-'+i} x={mapX(x)-4} y={mapY(735)-15} width="8" height="30" fill="#d1d6c9" stroke="#27343a" strokeWidth="1"/>)}
      </g>
      <g opacity=".34">
        {Array.from({length:7},(_,row)=>Array.from({length:20},(_,col)=><rect key={'house-'+row+'-'+col} x={mapX(-690+col*70)} y={mapY(45+row*100)-13} width="21" height="24" rx="2" fill="#b5b9bb" stroke="#e5e7e8" strokeWidth="1"/>))}
        {Array.from({length:4},(_,row)=>Array.from({length:12},(_,col)=><rect key={'south-'+row+'-'+col} x={mapX(-450+col*82)} y={mapY(915+row*130)-11} width="20" height="20" rx="2" fill="#c5b69a" stroke="#e9d7b7" strokeWidth="1"/>))}
      </g>
      {landmarks.map((item,i)=><g key={'landmark-'+i} transform={'translate('+mapX(item.x)+' '+mapY(item.z)+')'}>
        <circle r="10" fill={item.kind==='retail'?'#1d8e63':'#b27a32'} stroke="#fff4d2" strokeWidth="2"/>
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
    </svg>
    <div className="district-plan-legend"><span><i className="legend-player"/> ผู้เล่น</span><span>🟢 7-Eleven / Big C / Lotus’s</span><span>🟠 สนามกีฬา / โรงเรียน / ตลาด / สถานีตำรวจ</span><span>🟦 คลองและสะพาน</span><span>⬛ ถนนหลักและถนนซอย</span></div>
  </div>;
}
function WeaponGlyph({type='pistol'}){const common={fill:'none',stroke:'currentColor',strokeWidth:2.4,strokeLinecap:'round',strokeLinejoin:'round'};return <svg className={'weapon-glyph weapon-glyph-'+type} viewBox="0 0 120 54" aria-hidden="true">{type==='fist'?<g {...common}><path d="M26 32 30 18q2-6 7-2l3 8 2-14q1-6 7-4l2 18 3-13q2-5 7-2l1 17 4-8q4-5 8 0l-2 18q-2 14-16 17H45q-13-2-19-13Z" fill="#d8a47c" stroke="#f1d1b1"/><path d="M31 31h33"/></g>:type==='bat'?<g {...common}><path d="M20 40 82 10q7-3 11 4l-62 31q-7 3-11-5Z" fill="#b98550" stroke="#e5c08d"/><path d="m18 39-7 4 5 8 8-4" fill="#333"/></g>:<g {...common}><path d="M12 22h73l8 7H50l-5 8H33l3-8H12Z" fill="#34414a" stroke="#b7c2c6"/><path d="M45 37h17l-5 13H43Z" fill="#6a4935" stroke="#b7a08a"/><path d="M81 22V15h10v7M18 22v-5h9v5"/><path d="M54 20h19" stroke="#d8b46b"/> {type==='rifle'||type==='smg'?<><path d="M85 25h25v4H85M94 29v7h-8v-7"/><path d="M25 17h48"/></>:type==='shotgun'?<><path d="M84 21h29v5H84M92 26v10h-7V26"/><path d="M20 19h62"/></>:<path d="M81 23h21v4H81"/>}</g>}</svg>;}
function Game() {
  const mountRef = useRef(null);
  const [hint, setHint] = useState('ยินดีต้อนรับสู่ประเทศไทย');
  const [speed, setSpeed] = useState(false);
  const [driving, setDriving] = useState(false);
  const [panel, setPanel] = useState('');
  const [profile, setProfile] = useState(() => {
    const defaults={cash:5000,level:1,xp:0,job:'อิสระ',home:'ยังไม่มีบ้าน',outfit:'ชุดพลเมือง',outfitColor:0x39434d,skinColor:0xc98f6d,hairColor:0x211b19,completed:0};
    try { return {...defaults,...JSON.parse(localStorage.getItem('arty-world-profile')||'{}')}; }
    catch { return defaults; }
  });
  const [activeMission, setActiveMission] = useState('');
  const [notice, setNotice] = useState('');
  const [rainMode, setRainMode] = useState(false);
  const [playerMapPosition,setPlayerMapPosition]=useState({x:-9,z:18,yaw:0});
  const [wantedState,setWantedState]=useState({level:0,zone:null,police:[],escaped:false});
  const [cameraHeading,setCameraHeading]=useState(0);
  const [cameraTurnDirection,setCameraTurnDirection]=useState('none');
  const [analogStick,setAnalogStick]=useState({x:0,y:0});
  const analogPointer=useRef(null);
  const [weaponWheelOpen,setWeaponWheelOpen]=useState(false);
  const [selectedWeapon,setSelectedWeapon]=useState('unarmed');
  const weaponCatalog=[{id:'unarmed',name:'มือเปล่า',icon:'fist',ammo:'-'},{id:'pistol',name:'ปืนพก',icon:'pistol',ammo:'20 / 80'},{id:'smg',name:'ปืนกลมือ',icon:'smg',ammo:'30 / 120'},{id:'rifle',name:'ปืนไรเฟิล',icon:'rifle',ammo:'30 / 180'},{id:'shotgun',name:'ลูกซอง',icon:'shotgun',ammo:'8 / 32'},{id:'bat',name:'ไม้เบสบอล',icon:'bat',ammo:'-'}];
  const activeWeapon=weaponCatalog.find(w=>w.id===selectedWeapon)||weaponCatalog[0];
  useEffect(()=>{
    const onMap=e=>{const d=e.detail||{};setPlayerMapPosition({x:Number(d.x)||0,z:Number(d.z)||0,yaw:Number(d.yaw)||0});};
    const onHeading=e=>{const d=e.detail||{};setCameraHeading(Number(d.yaw)||0);if(d.direction&&d.direction!=='none')setCameraTurnDirection(d.direction);};
    const onWanted=e=>{const d=e.detail||{};setWantedState({level:Math.max(0,Math.min(5,Number(d.level)||0)),zone:d.zone||null,police:Array.isArray(d.police)?d.police:[],escaped:!!d.escaped});};
    window.addEventListener('game-map-position',onMap);
    window.addEventListener('game-wanted-state',onWanted);
    window.addEventListener('game-camera-heading',onHeading);
    return()=>{window.removeEventListener('game-wanted-state',onWanted);window.removeEventListener('game-map-position',onMap);window.removeEventListener('game-camera-heading',onHeading);};
  },[]);
  const [builderType,setBuilderType]=useState('shop');
  const [builderTopDown,setBuilderTopDown]=useState(false);
  const [builderCategory,setBuilderCategory]=useState('all');
  const [builderSelection,setBuilderSelection]=useState(null);
  useEffect(()=>{const onSelection=e=>setBuilderSelection(e.detail||null);window.addEventListener('game-builder-selection',onSelection);return()=>window.removeEventListener('game-builder-selection',onSelection);},[]);
  const [animationLibrary,setAnimationLibrary]=useState([]);
  const [selectedAnimation,setSelectedAnimation]=useState('');
  const [adminClock,setAdminClock]=useState(()=>{try{return JSON.parse(localStorage.getItem('arty-world-admin-clock')||'{"enabled":false,"hours":12}');}catch{return {enabled:false,hours:12};}});
  const isGameAdmin=profile.role==='admin'||profile.isAdmin===true;
  useEffect(()=>{try{localStorage.setItem('arty-world-admin-clock',JSON.stringify(adminClock));}catch{}window.__artyAdminClock=adminClock;},[adminClock]);
  const [graphicsMode,setGraphicsMode]=useState(()=>{try{return localStorage.getItem('arty-world-graphics')||'high';}catch{return 'high';}});
  useEffect(()=>{try{localStorage.setItem('arty-world-graphics',graphicsMode);}catch{}window.__artyGraphicsMode=graphicsMode;window.dispatchEvent(new CustomEvent('game-graphics-change',{detail:{mode:graphicsMode}}));},[graphicsMode]);
  useEffect(() => { try { localStorage.setItem('arty-world-profile', JSON.stringify(profile)); } catch {} window.__artyProfile=profile; window.dispatchEvent(new CustomEvent('game-profile-change',{detail:profile})); }, [profile]);
  const changeProfile = patch => setProfile(p => ({...p,...patch}));
  const chooseJob = job => { changeProfile({job}); setNotice('รับอาชีพ '+job+' แล้ว'); };
  const buyHome = (name,cost) => { if(profile.cash<cost){setNotice('เงินไม่เพียงพอ');return;} changeProfile({cash:profile.cash-cost,home:name});setNotice('ซื้อ '+name+' สำเร็จ'); };
  const chooseOutfit = (outfit,color) => { changeProfile({outfit,outfitColor:color,characterAsset:''});window.dispatchEvent(new CustomEvent('game-change-outfit',{detail:{outfit,color}}));setNotice('เปลี่ยนเป็น '+outfit+' แล้ว'); };
  const chooseCharacterAsset=asset=>{changeProfile({characterAsset:asset});window.dispatchEvent(new CustomEvent('game-profile-change',{detail:{...profile,characterAsset:asset}}));setNotice('เปลี่ยนโมเดลตัวละครแล้ว');};
  const chooseCharacterColor=(kind,color)=>{changeProfile({[kind]:color});window.dispatchEvent(new CustomEvent('game-change-character',{detail:{[kind]:color}}));setNotice('บันทึกการปรับแต่งตัวละครแล้ว');};
  const chooseAvatarPart=(key,value)=>{const avatarParts={...(profile.avatarParts||{}),[key]:value};changeProfile({avatarParts});window.dispatchEvent(new CustomEvent('game-avatar-customize',{detail:avatarParts}));setNotice('ปรับแต่งตัวละครแล้ว');};
  const startMission = (name,x,z) => { setActiveMission(name);window.dispatchEvent(new CustomEvent('game-start-mission',{detail:{name,x,z}}));setPanel('');setNotice('รับภารกิจแล้ว: '+name+' • ไปยังจุดหมายบนแผนที่'); };
  useEffect(()=>{const arrived=()=>{setActiveMission('');setProfile(p=>({...p,cash:p.cash+750,xp:p.xp+100,completed:p.completed+1}));setNotice('ถึงจุดหมายแล้ว! ภารกิจสำเร็จ รับ ฿750 และ 100 XP');};window.addEventListener('game-mission-arrived',arrived);return()=>window.removeEventListener('game-mission-arrived',arrived);},[]);
  useEffect(()=>{const ready=e=>{const items=e.detail?.items||[];setAnimationLibrary(items);setSelectedAnimation(current=>current||items[0]?.key||'');};window.addEventListener('game-animation-library-ready',ready);if(Array.isArray(window.__artyAnimationLibrary))ready({detail:{items:window.__artyAnimationLibrary}});return()=>window.removeEventListener('game-animation-library-ready',ready);},[]);
  const playSelectedAnimation=()=>{if(!selectedAnimation)return;window.dispatchEvent(new CustomEvent('game-play-animation',{detail:{key:selectedAnimation,once:true}}));setNotice('เล่นท่าทางแอนิเมชันแล้ว');};

  const drivingRef = useRef(false);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const input = useRef({ forward: false, back: false, left: false, right: false, sprint: false, gas: false, brake: false, jump: false });
  const touch = useRef({ x: 0, y: 0, active: false });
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
      const diagnostic = ['Arty World Crime Online startup error', message, String(stack || '').slice(0, 3500), 'User agent: ' + navigator.userAgent, 'Viewport: ' + window.innerWidth + 'x' + window.innerHeight].filter(Boolean).join('\n');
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
    const mobileQuality = window.matchMedia('(max-width: 760px)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
    const memoryGB = navigator.deviceMemory || 4;
    const cpuCores = navigator.hardwareConcurrency || 4;
    // navigator.deviceMemory is a coarse browser estimate (commonly 2/4/8 GB), not an exact RAM reading.
    // Keep 2 GB devices conservative; 3–4 GB use balanced defaults; 6–8 GB may use high quality.
    const lowEndDevice = mobileQuality && (memoryGB <= 2 || cpuCores <= 2);
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !lowEndDevice, alpha: false, powerPreference: mobileQuality ? 'low-power' : 'high-performance', failIfMajorPerformanceCaveat: false });
    } catch (error) {
      const fallback=document.createElement('div');fallback.className='game-runtime-error';fallback.textContent='เปิดระบบกราฟิก 3D ไม่สำเร็จ: '+String(error?.message||error).slice(0,180)+' • กรุณาเปิด Hardware Acceleration และลองใช้ Chrome รุ่นล่าสุด';host.appendChild(fallback);return ()=>{if(host.contains(fallback))host.removeChild(fallback);};
    }
    // Bound the initial GPU workload: the legacy scene contains 10k+ meshes and can exhaust mobile/driver contexts.
    const safePixelRatio=Math.min(window.devicePixelRatio||1,mobileQuality?(lowEndDevice?0.58:0.72):1.15);
    renderer.setPixelRatio(safePixelRatio);
    renderer.setSize(host.clientWidth||window.innerWidth||1, host.clientHeight||window.innerHeight||1);
    // Avoid synchronous shadow-map allocation for the very dense procedural scene; keep baked/contact shading and all material detail.
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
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
    sun.shadow.camera.left = -75; sun.shadow.camera.right = 75;
    sun.shadow.camera.top = 75; sun.shadow.camera.bottom = -75;
    sun.shadow.bias = -0.00018; sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 3; scene.add(sun);

    const detectedGraphicsTier = memoryGB <= 2 || cpuCores <= 2 ? 'low' : (memoryGB >= 8 && cpuCores >= 6 ? 'high' : 'balanced');
    const graphicsProfiles = {
      low: {pixelRatio: mobileQuality ? 0.72 : 1.0, shadows: false, shadowSize: 512, fog: 0.00078},
      balanced: {pixelRatio: mobileQuality ? 0.98 : 1.35, shadows: !mobileQuality, shadowSize: mobileQuality ? 768 : 1536, fog: 0.00058},
      high: {pixelRatio: mobileQuality ? 1.15 : 1.8, shadows: true, shadowSize: mobileQuality ? 1024 : 2048, fog: 0.00046}
    };
    let activeGraphicsTier = 'balanced';
    const applyGraphicsMode = mode => {
      let tier = mode === 'auto' ? detectedGraphicsTier : mode;
      // A manual setting cannot force unsafe high quality on very constrained phones.
      if ((memoryGB <= 2 || cpuCores <= 2) && tier !== 'low') tier = 'low';
      else if (mobileQuality && tier === 'high') tier = 'balanced';
      else if (memoryGB <= 4 && tier === 'high') tier = 'balanced';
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
    const adaptivePixelFloor = mobileQuality ? 0.58 : 0.85;
    const adaptivePixelCeiling = () => Math.min(window.devicePixelRatio || 1, graphicsProfiles[activeGraphicsTier].pixelRatio);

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
    const building = (x,z,w,d,h,color,roof=0x984b36) => {
      if(!isBuildingSiteClear(x,z,w,d,3))return null;
      buildingBlockers.push([x,z,w+1.5,d+1.5]);
      if(mobileQuality){
        const wall=new THREE.MeshStandardMaterial({color,map:facadeMap,normalMap:facadeNormal,normalScale:new THREE.Vector2(mobileQuality ? 0.10 : 0.18,mobileQuality?.10:.18),roughness:.94}),cap=mat(roof,.88),trim=mat(0xe7dfd0,.72),glass=new THREE.MeshStandardMaterial({color:0x36596a,roughness:.24,metalness:.12,emissive:0x9a6338,emissiveIntensity:.22});
        const shell=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,activeGraphicsTier==='high'?10:8,.16),wall);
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
      const wall=new THREE.MeshStandardMaterial({color,map:facadeMap,normalMap:facadeNormal,normalScale:new THREE.Vector2(.2,.2),roughness:.94}), trim=mat(0xe7ddc8,0.78), glass=new THREE.MeshPhysicalMaterial({color:0x29485a,roughness:0.16,metalness:0.28,clearcoat:.72,emissive:0x9a6338,emissiveIntensity:.2}), wood=mat(0x69452d,0.82);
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
      const detailFloors=Math.min(Math.max(2,Math.floor(h/2.8)),mobileQuality?3:7);
      const pipeMat=mat(0x777e7e,.82),slabMat=mat(0xc4beb1,.9),sideGlass=new THREE.MeshStandardMaterial({color:0x3a5965,roughness:.32,metalness:.08});
      for(let floor=1;floor<detailFloors;floor++){
        const y=floor*2.8;
        box(w+.28,.10,.12,slabMat,x,y,z-d/2-.08,false);
        if(!mobileQuality){
          box(.12,.10,d+.18,slabMat,x-w/2-.08,y,z,false);
          box(.12,.10,d+.18,slabMat,x+w/2+.08,y,z,false);
        }
      }
      for(const side of [-1,1]){
        const px=x+side*(w/2-.65);
        box(.12,h-.5,.14,pipeMat,px,h/2,z-d/2-.16,false);
        if(!mobileQuality){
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
      if(!mobileQuality){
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
    // Rain reveals low-cost puddle reflections and a darker wet asphalt response.
    const puddleMaterial=new THREE.MeshPhysicalMaterial({color:0x344c5b,roughness:.12,metalness:.38,clearcoat:1,clearcoatRoughness:.06,transparent:true,opacity:.38,depthWrite:false});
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
    const busStop=(x,z,rotation=0)=>{
      const shelter=new THREE.Group(),steel=mat(0x46535b,.55,.38),roof=mat(0x315d70,.38,.28),glass=new THREE.MeshPhysicalMaterial({color:0x9cc5d0,transparent:true,opacity:.32,roughness:.2});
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
    const vehicle=(x,z,color=0xe6e6e0,rotation=0)=>{
      const car=new THREE.Group();
      const rollingWheels=[];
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
          const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.22,.07),new THREE.MeshStandardMaterial({color:zf>0?0xfff0ce:0xd43b32,emissive:zf>0?0xffd58a:0x7a1010,emissiveIntensity:zf>0?1.35:1.05}));lamp.position.set(xh,.82,zf+(zf>0?.04:-.04));car.add(lamp);
        }
      }
      const grille=new THREE.Mesh(new THREE.BoxGeometry(.72,.28,.055),chrome);grille.position.set(0,.68,2.13);car.add(grille);
      for(const sx of [-1,1]){
        const mirror=new THREE.Mesh(new THREE.BoxGeometry(.22,.16,.3),paint);mirror.position.set(sx*.95,1.35,.55);car.add(mirror);
        for(const wz of [-1.35,1.35]){
          const tire=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.24,18),mat(0x17191b));tire.rotation.z=Math.PI/2;tire.position.set(sx*1.02,.38,wz);tire.castShadow=true;car.add(tire);rollingWheels.push(tire);
          const rim=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.255,16),chrome);rim.rotation.z=Math.PI/2;rim.position.set(sx*1.02,.38,wz);car.add(rim);
        }
      }
      const plate=new THREE.Mesh(new THREE.BoxGeometry(.62,.2,.035),mat(0xe9e8dc));plate.position.set(0,.56,2.17);car.add(plate);
      car.position.set(x,0,z);car.rotation.y=rotation;car.userData.wheels=rollingWheels;scene.add(car);return car;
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
      patrol.userData={...(patrol.userData||{}),vehicleType:"thai-police-patrol"};
      return patrol;
    };
    // Detailed Thai single-cab pickup truck: separate cabin, cargo bed, wheel arches and lamps.
    const pickupVehicle=(x,z,color=0xd8d8d2,rotation=0)=>{
      const truck=new THREE.Group();
      const paint=new THREE.MeshPhysicalMaterial({color,roughness:.32,metalness:.28,clearcoat:.9,clearcoatRoughness:.18});
      const glass=new THREE.MeshPhysicalMaterial({color:0x203b4a,roughness:.14,metalness:.18,clearcoat:.95});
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
      truck.position.set(x,0,z);truck.rotation.y=rotation;scene.add(truck);return truck;
    };
    for(let i=0;i<(mobileQuality?5:15);i++){
      const z=-125+i*18;
      const car=i===2?policeVehicle(i%2?-5.1:5.1,z,i%2?0:Math.PI):(i%4===1||i%4===3)?pickupVehicle(i%2?-5.1:5.1,z,[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5],i%2?0:Math.PI):vehicle(i%2?-5.1:5.1,z,[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5],i%2?0:Math.PI);
      traffic.push({mesh:car,kind:i===2?'police':(i%4===1||i%4===3)?'pickup':'sedan',direction:i%2?1:-1,speed:2.2+(i%3)*.45,axis:'z',min:-125,max:125});
    }
    // Light ambient traffic on outer arterial roads, with independent district routes.
    const outerTrafficCount=mobileQuality?4:10;
    for(let i=0;i<outerTrafficCount;i++){
      const route=i%5,lane=route===0?-750:route===1?750:route===2?-900:route===3?900:0;
      const x=-760+(i%5)*340,z=lane+(i%2?5:-5);
      const car=vehicle(x,z,[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5],Math.PI/2);
      traffic.push({mesh:car,kind:'sedan',direction:i%2?1:-1,speed:4.5+(i%3)*.7,axis:'x',min:-1180,max:1180});
    }
    const pedestrians=[];
    // Gunshots / dispatches create a short-lived threat stimulus for nearby civilians.
    const onCrowdGunshot=e=>{const d=e.detail||{};const pos=Array.isArray(d.position)?d.position:[player.position.x,0,player.position.z];window.__artyNpcThreat={x:Number(pos[0])||0,z:Number(pos[2])||0,until:performance.now()+8500,kind:'gunfire'};};
    const onCrowdDispatch=e=>{const z=e.detail?.zone;if(z)window.__artyNpcThreat={x:z.x,z:z.z,until:performance.now()+11000,kind:'police'};};
    window.addEventListener('game-player-fire',onCrowdGunshot);
    window.addEventListener('game-police-dispatch',onCrowdDispatch);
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
      pedestrians.push({mesh:npc,legs,arms,torso,head,originX:x,originZ:z,phase:Math.random()*Math.PI*2,radius:3+Math.random()*5,lookPhase:Math.random()*Math.PI*2});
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
    const bodyMat=new THREE.MeshPhysicalMaterial({color:0x171b20,roughness:.58,metalness:.08,clearcoat:.2,clearcoatRoughness:.38});
    const onOutfitChange=e=>bodyMat.color.setHex(e.detail.color);
    const onCharacterChange=e=>{const d=e.detail||{};if(d.skinColor!==undefined)skinMat.color.setHex(d.skinColor);if(d.hairColor!==undefined)hairMat.color.setHex(d.hairColor);if(d.outfitColor!==undefined)bodyMat.color.setHex(d.outfitColor);};
    window.addEventListener('game-change-outfit',onOutfitChange);
    window.addEventListener('game-change-character',onCharacterChange);
    const skinMat=new THREE.MeshPhysicalMaterial({color:0xc98f72,roughness:.68,metalness:0,clearcoat:.06,clearcoatRoughness:.72});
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
    const shirtMat=new THREE.MeshPhysicalMaterial({color:0xe9e9e4,roughness:.82});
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
    const backpack=new THREE.Mesh(new RoundedBoxGeometry(.58,.34,.29,7,.09),duffelMat);backpack.position.set(-.38,1.16,-.18);backpack.rotation.z=-.12;backpack.castShadow=true;player.add(backpack);
    const bagEnd=new THREE.Mesh(new THREE.CylinderGeometry(.145,.145,.04,24),mat(0x353a40,.62));bagEnd.rotation.z=Math.PI/2;bagEnd.position.set(-.68,1.16,-.18);player.add(bagEnd);
    const bagHandle=new THREE.Mesh(new THREE.TorusGeometry(.13,.022,8,20,Math.PI),mat(0x9aa2a4,.48,.35));bagHandle.rotation.z=Math.PI;bagHandle.position.set(-.38,1.37,-.18);player.add(bagHandle);
    for(const x of [-.22,.22]){const strap=new THREE.Mesh(new RoundedBoxGeometry(.045,.64,.055,4,.018),mat(0x292e33,.8));strap.position.set(x,1.43,-.19);strap.rotation.z=x*.18;player.add(strap);}
    player.position.set(0,0,8);

    // Detailed Thai street motorcycle with visible engine, exhaust, suspension and road equipment.
    const motorcycle=new THREE.Group();
    const bikeFrame=mat(0xc52f2f,.4,.32),bikeBlack=mat(0x20252a,.76,.08),bikeMetal=mat(0x89969d,.3,.76);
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
    motorcycle.position.set(2,0,8);scene.add(motorcycle);
    // Character showcase disabled while city environment is being polished.
    const driveCar=vehicle(-5.1,8,0xd8d9d5,0);driveCar.userData.vehicleType='player-sedan';
    let bikeVelocity=0,bikeSteer=0,carVelocity=0,carSteer=0,activeVehicle='bike';
    let jumpVelocity=0,isGrounded=true;

    // Optional production GLB asset pipeline. Procedural models remain as fallbacks
    // until licensed high-detail assets are added under public/assets/models/.
    const modelLoader=new GLTFLoader();
    const modelAsset=path=>`${import.meta.env.BASE_URL}${String(path).split('/').filter(Boolean).join('/')}`;
    const modelMixers=[];
    // Track every bundled GLB request so failures are visible in diagnostics.
    const assetLoadStats={requested:0,loaded:0,failed:0,active:0,errors:[]};
    const assetLoadLabel=path=>String(path).split('/').pop()||String(path);
    const loadTrackedModel=(path,onLoaded)=>{
      assetLoadStats.requested++;assetLoadStats.active++;
      modelLoader.load(path,gltf=>{
        assetLoadStats.active=Math.max(0,assetLoadStats.active-1);assetLoadStats.loaded++;
        try{onLoaded(gltf);}catch(error){assetLoadStats.failed++;assetLoadStats.errors.push(assetLoadLabel(path)+': '+(error?.message||'setup failed'));console.error('GLB setup failed:',path,error);}
      },event=>{
        if(event.lengthComputable)assetLoadStats.progress={file:assetLoadLabel(path),loaded:event.loaded,total:event.total};
      },error=>{
        assetLoadStats.active=Math.max(0,assetLoadStats.active-1);assetLoadStats.failed++;
        assetLoadStats.errors.push(assetLoadLabel(path)+': '+(error?.message||'load failed'));
        console.warn('GLB load failed:',path,error);
      });
    };
    const playerAnimation={actions:{},active:null};
    const switchPlayerAnimation=name=>{const next=playerAnimation.actions[name]||playerAnimation.actions.idle;if(!next||next===playerAnimation.active)return;next.reset().fadeIn(.22).play();playerAnimation.active?.fadeOut(.22);playerAnimation.active=next;};
    const assetLodMeshes=[];
    const builderModelTemplates=Object.create(null);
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
    // Skip HEAD preflight: some static hosts reject HEAD while serving GLB GETs.
    const loadOptionalModel=(path,onLoaded)=>loadTrackedModel(path,onLoaded);
    // Rigged player hero: use the verified CC0 Tevy humanoid skeleton and its
    // animation clips instead of the old rigid capsule mannequin.
    let heroModel=null,heroLookGroup=null,heroLookOptions={hair:'mint-swept',beard:true,backpack:true,hat:false,jacket:'black',shirt:'white',pants:'green',shoes:'white',watch:true,chain:true,ring:true,tattoo:true};
    const heroMaterialColor=(material,color)=>{if(material?.color)material.color.setHex(color);};
    const applyHeroLook=(options={})=>{
      heroLookOptions={...heroLookOptions,...options};
      if(!heroModel)return;
      const palette={jacket:heroLookOptions.jacket==='navy'?0x26394b:0x171b20,shirt:heroLookOptions.shirt==='black'?0x22252a:0xf3f2ed,pants:heroLookOptions.pants==='denim'?0x263d58:heroLookOptions.pants==='black'?0x24272a:0x47733c,shoes:heroLookOptions.shoes==='black'?0x24272a:0xf5f5f1,hair:heroLookOptions.hair==='black'?0x20242a:0x73e4d0};
      heroModel.traverse(node=>{
        if(!node.isMesh||!node.material)return;
        const box=new THREE.Box3().setFromObject(node),center=box.getCenter(new THREE.Vector3()),height=box.max.y-box.min.y;
        const key=(node.name+' '+(Array.isArray(node.material)?node.material.map(m=>m.name).join(' '):node.material.name||'')).toLowerCase();
        const mats=Array.isArray(node.material)?node.material:[node.material];
        mats.forEach(material=>{
          if(/skin|face|body|head|hand|eye|mouth/.test(key))return;
          if(/hair/.test(key)){heroMaterialColor(material,palette.hair);return;}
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
      if(heroLookGroup){heroModel.remove(heroLookGroup);heroLookGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});}
      heroLookGroup=new THREE.Group();heroLookGroup.name='ArtyHeroModularAccessories';heroModel.add(heroLookGroup);
      const accessory=(geometry,color,metalness=0,roughness=.55)=>{const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,metalness,roughness}));mesh.castShadow=!mobileQuality;mesh.receiveShadow=true;heroLookGroup.add(mesh);return mesh;};
      // Coordinates are fitted to the 1.84 m hero rig; all pieces follow the
      // animated character root and can be toggled independently in wardrobe.
      if(heroLookOptions.hair!=='none'){
        const hair=accessory(new THREE.SphereGeometry(.145,24,16,0,Math.PI*2,0,Math.PI*.62),palette.hair);
        hair.scale.set(1.12,.82,1.08);hair.position.set(0,1.72,-.005);
        const fringe=accessory(new RoundedBoxGeometry(.19,.075,.13,5,.035),palette.hair);
        fringe.position.set(-.075,1.69,.105);fringe.rotation.z=-.28;fringe.rotation.x=-.12;
      }
      if(heroLookOptions.beard){
        const stubble=accessory(new THREE.SphereGeometry(.074,18,12,0,Math.PI*2,Math.PI*.18,Math.PI*.34),0x465052);
        stubble.scale.set(1.15,.72,.62);stubble.position.set(0,1.535,.145);
      }
      if(heroLookOptions.backpack){
        const bag=accessory(new RoundedBoxGeometry(.31,.39,.16,7,.055),0x15191e,.12,.76);
        bag.position.set(0,1.04,-.19);bag.rotation.x=-.06;
        for(const x of [-.13,.13]){const strap=accessory(new RoundedBoxGeometry(.035,.48,.035,4,.012),0x292f35);strap.position.set(x,1.16,-.105);strap.rotation.z=x*.18;}
      }
      if(heroLookOptions.hat){
        const cap=accessory(new THREE.SphereGeometry(.16,20,12,0,Math.PI*2,0,Math.PI*.5),0x202832);
        cap.scale.set(1.1,.62,1.06);cap.position.set(0,1.79,0);
        const brim=accessory(new THREE.CylinderGeometry(.15,.15,.025,24),0x151b22);brim.scale.set(1,.35,.8);brim.position.set(0,1.76,.035);
      }
      if(heroLookOptions.chain){
        const chain=accessory(new THREE.TorusGeometry(.105,.009,8,32),0xd8b55b,.86,.25);
        chain.rotation.x=Math.PI/2;chain.position.set(0,1.385,.105);
      }
      if(heroLookOptions.watch){
        const watch=accessory(new THREE.TorusGeometry(.047,.012,8,20),0xd7ad45,.9,.2);
        watch.rotation.y=Math.PI/2;watch.position.set(-.36,.91,.015);
        const face=accessory(new THREE.CylinderGeometry(.035,.035,.018,20),0xe5c36a,.85,.22);
        face.rotation.z=Math.PI/2;face.position.set(-.36,.91,.015);
      }
      if(heroLookOptions.ring){
        const ring=accessory(new THREE.TorusGeometry(.018,.006,7,16),0xd6d7da,.82,.2);
        ring.position.set(.39,.9,.055);ring.rotation.x=Math.PI/2;
      }
      if(heroLookOptions.tattoo){
        const ink=0x243b52;
        for(let i=0;i<4;i++){
          const mark=accessory(new THREE.TorusGeometry(.055+i*.006,.004,5,20,.95*Math.PI),ink);
          mark.position.set(-.37,.99-i*.035,.02);mark.rotation.set(Math.PI/2,0,.35+i*.18);
        }
        const neckMark=accessory(new THREE.TorusGeometry(.064,.004,5,20,Math.PI*1.25),ink);
        neckMark.rotation.x=Math.PI/2;neckMark.position.set(0,1.48,.105);
      }
    };
    const onAvatarCustomize=e=>applyHeroLook(e.detail||{});window.addEventListener('game-avatar-customize',onAvatarCustomize);
    loadOptionalModel(modelAsset('assets/models/tevy/people/casual-walker-lod0.glb'),gltf=>{
      const model=prepareModel(gltf.scene,{height:1.84});
      model.name='ArtyMintRiggedHero';
      model.traverse(node=>{
        if(node.isMesh){node.castShadow=!mobileQuality;node.receiveShadow=true;}
      });
      // Retire the rigid procedural mannequin only after the rigged GLB is ready.
      player.children.forEach(child=>{child.visible=false;});
      heroModel=model;player.add(heroModel);applyHeroLook(window.__artyProfile?.avatarParts||{});
      if(gltf.animations?.length){
        const mixer=new THREE.AnimationMixer(heroModel);modelMixers.push(mixer);
        const clips=gltf.animations;
        const pick=(pattern,fallback=clips[0])=>clips.find(clip=>pattern.test(clip.name))||fallback;
        const idle=pick(/idle|stand|breath/i),walk=pick(/walk|locomotion/i,idle),run=pick(/run|sprint/i,walk),jump=pick(/jump/i,idle),ride=pick(/ride|motorcycle|drive/i,idle);
        playerAnimation.actions={idle:mixer.clipAction(idle),walk:mixer.clipAction(walk),run:mixer.clipAction(run),jump:mixer.clipAction(jump),ride:mixer.clipAction(ride)};
        Object.values(playerAnimation.actions).forEach(action=>action.enabled=true);
        switchPlayerAnimation('idle');
        console.info('[ArtyWorld] Rigged hero ready:',clips.map(c=>c.name).join(', '));
      }
    });
    const replaceTrafficModels=(kind,gltf,length)=>{
      traffic.filter(item=>item.kind===kind).forEach(item=>{
        const model=prepareModel(gltf.scene,{length});
        item.mesh.clear();item.mesh.add(model);
      });
    };
    loadOptionalModel(modelAsset('assets/models/sedan.glb'),gltf=>replaceTrafficModels('sedan',gltf,4.45));
    loadOptionalModel(modelAsset('assets/models/pickup.glb'),gltf=>replaceTrafficModels('pickup',gltf,5.25));
    loadOptionalModel(modelAsset('assets/models/police-car.glb'),gltf=>replaceTrafficModels('police',gltf,4.85));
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
    loadOptionalModel(modelAsset('assets/models/motorcycle.glb'),gltf=>{
      const model=prepareModel(gltf.scene,{length:2.25});
      motorcycle.clear();motorcycle.add(model);
      if(gltf.animations?.length){
        const mixer=new THREE.AnimationMixer(model);
        mixer.clipAction(gltf.animations[0]).play();modelMixers.push(mixer);
      }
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
    const prefabCatalog={road:{label:'ถนนคอนกรีต',w:12,d:12},bridge:{label:'สะพานข้ามคลอง',w:18,d:42},plaza:{label:'ลานคอนกรีต',w:18,d:18},shop:{label:'ร้านค้าไทย',w:10,d:8,height:11},house:{label:'บ้านไทย',w:12,d:10,height:8.2},apartment:{label:'อพาร์ตเมนต์',w:16,d:12,height:18},tower:{label:'อาคารสูง',w:22,d:18,height:28},supermarket:{label:'ซูเปอร์มาร์เก็ต',w:34,d:26,height:12},hospital:{label:'โรงพยาบาล',w:28,d:24,height:12},police:{label:'สถานีตำรวจ',w:24,d:20,height:10},warehouse:{label:'โกดังสินค้า',w:24,d:18,height:8},parking:{label:'ลานจอดรถ',w:18,d:18},water:{label:'แหล่งน้ำ/คลอง',w:24,d:24},park:{label:'สวนสาธารณะ',w:18,d:18},gasstation:{label:'ปั๊มน้ำมัน',w:24,d:20,height:8},streetlight:{label:'เสาไฟถนน',w:2,d:2},fence:{label:'รั้ว',w:12,d:1}};
    const bmat=(color,ghost=false)=>new THREE.MeshStandardMaterial({color,roughness:.78,transparent:ghost,opacity:ghost?.48:1,depthWrite:!ghost});
    const part=(g,w,h,d,color,x,y,z,ghost=false)=>{const radius=Math.max(.0005,Math.min(.2,Math.min(w,h,d)*.42));const geometry=new RoundedBoxGeometry(w,h,d,activeGraphicsTier==='high'?10:7,radius);const m=new THREE.Mesh(geometry,bmat(color,ghost));m.position.set(x,y,z);m.castShadow=!mobileQuality;m.receiveShadow=true;g.add(m);};
    const makePrefab=(type,ghost=false)=>{
      const def=prefabCatalog[type]||prefabCatalog.shop,g=new THREE.Group();g.userData={builderObject:true,type,label:def.label,width:def.w,depth:def.d};
      const wall=ghost?0x9bc8d8:0xd8d0bd,roof=ghost?0x78b6cf:0x8f4938,glass=ghost?0x9ce5ff:0x315a70,trim=ghost?0xc4efff:0xf0e7d7;
      if(type==='road'){
        part(g,12,.18,12,0x343b40,0,.09,0,ghost);part(g,.16,.025,12,0xf1e4b6,0,.2,0,ghost);
        for(const z of [-4,4])for(let n=-4;n<=4;n+=3)part(g,.13,.025,1.35,0xf4f0df,n,.205,z,ghost);
        for(const x of [-5.65,5.65])part(g,.55,.12,12,0xb9b7a9,x,.16,0,ghost);
      }else if(type==='bridge'){
        part(g,18,.65,42,0x555d62,0,3,0,ghost);part(g,17,.14,40,0x353d43,0,3.4,0,ghost);
        for(const x of [-7.7,7.7]){part(g,.45,1.5,42,0x9ca8aa,x,4,0,ghost);for(let z=-18;z<=18;z+=6)part(g,.22,1.5,.22,0xc0c8c7,x,4.1,z,ghost);}
        for(const z of [-15,0,15])for(const x of [-5,5])part(g,1,6,1,0x69777c,x,-.1,z,ghost);
        part(g,.18,.04,40,0xe9dcae,0,3.5,0,ghost);
      }else if(type==='plaza'){
        part(g,18,.2,18,0xaaa99e,0,.1,0,ghost);for(let x=-7;x<=7;x+=2)part(g,.035,.025,18,0xd3d0c6,x,.215,0,ghost);for(let z=-7;z<=7;z+=2)part(g,18,.025,.035,0xd3d0c6,0,.215,z,ghost);
      }else if(type==='gasstation'){
        part(g,24,.18,20,0x777d7c,0,.09,0,ghost);part(g,16,.35,9,0xe7e5dc,0,4,0,ghost);for(const x of [-7,7])part(g,.35,4,.35,trim,x,2,0,ghost);part(g,15,.35,2.2,0xd73f35,0,4.3,0,ghost);
        for(const x of [-6,-2,2,6]){part(g,.8,1.5,.65,0xe8e9e6,x,.9,5,ghost);part(g,.5,.8,.2,0x2d5968,x,1.3,4.6,ghost);}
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
      }else if(type==='hospital'||type==='police'||type==='warehouse'||type==='supermarket'){
        const h=type==='warehouse'?8:type==='supermarket'?7:10,body=type==='hospital'?0xe5e5df:type==='police'?0xdce3e8:type==='supermarket'?0xe6e4da:0xb8a88e,accent=type==='hospital'?0xc53e43:type==='police'?0x244b70:type==='supermarket'?0xe0b34b:0x59646a;
        part(g,def.w,h,def.d,ghost?wall:body,0,h/2,0,ghost);part(g,def.w+1,.65,def.d+1,ghost?roof:0x58636a,0,h+.3,0,ghost);
        for(const z of [-1,1])for(let x=-def.w/2+4;x<=def.w/2-3;x+=5)part(g,1.5,2.2,.16,glass,x,3.1,z*def.d/2,ghost);
        part(g,def.w*.55,1.1,.5,ghost?trim:accent,0,h-.5,def.d/2+.3,ghost);
        if(type==='hospital'){part(g,1.1,3,.2,0xffffff,0,h-.5,def.d/2+.58,ghost);part(g,3,.8,.2,0xffffff,0,h-.5,def.d/2+.58,ghost);}
        if(type==='police')part(g,3,.8,.2,0xf2f4f5,0,h-.5,def.d/2+.58,ghost);
        if(type==='warehouse')for(let x=-7;x<=7;x+=7)part(g,4,5,.25,0x59636a,x,2.8,def.d/2+.18,ghost);
      }else if(type==='parking'){
        part(g,def.w,.18,def.d,0x454b50,0,.09,0,ghost);for(let x=-7;x<=7;x+=3.5)part(g,.12,.035,13,0xe8e3cf,x,.2,0,ghost);
        for(const z of [-7,7])part(g,def.w,.12,.25,0xe6e0cf,0,.2,z,ghost);
      }else if(type==='water'){
        part(g,def.w,.18,def.d,0x267eaa,0,-.12,0,ghost);part(g,def.w,.08,def.d,0x55b9d3,0,-.015,0,ghost);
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
      const isBuilding=!['road','plaza','streetlight','fence','water','parking'].includes(target.userData.type);
      if(isBuilding&&roadFootprintBlocked(target.position.x,target.position.z,rw,rd,0.5))return false;
      const overlaps=(x,z,bw,bd)=>Math.abs(target.position.x-x)<rw+bw/2+1.2&&Math.abs(target.position.z-z)<rd+bd/2+1.2;
      if(!['road','plaza'].includes(target.userData.type)&&buildingBlockers.some(([x,z,bw,bd])=>overlaps(x,z,bw,bd)))return false;
      for(const other of placedBuilds.values()){if(other===target)continue;if(['road','plaza'].includes(target.userData.type)&&['road','plaza'].includes(other.userData.type))continue;if(overlaps(other.position.x,other.position.z,other.userData.width*other.scale.x,other.userData.depth*other.scale.z))return false;}
      return true;
    };
    const tintPreview=valid=>{if(!builderPreview)return;builderPreview.traverse(o=>{if(o.isMesh&&o.material?.color)o.material.color.setHex(valid?0x9bc8d8:0xef7777);});};
    const snapBuilder=v=>Math.round(v/2)*2;
    const snapRoad=v=>Math.round(v/12)*12;
    let lastRoadStamp=null;
    const stampRoadAt=(x,z)=>{const sx=snapRoad(x),sz=snapRoad(z);const exists=[...placedBuilds.values()].some(g=>g.userData.type==='road'&&Math.abs(g.position.x-sx)<1&&Math.abs(g.position.z-sz)<1);if(exists)return false;const blocked=buildingBlockers.some(([bx,bz,bw,bd])=>Math.abs(sx-bx)<6+bw/2+1&&Math.abs(sz-bz)<6+bd/2+1)||[...placedBuilds.values()].some(g=>!['road','plaza'].includes(g.userData.type)&&Math.abs(sx-g.position.x)<6+g.userData.width*g.scale.x/2+1&&Math.abs(sz-g.position.z)<6+g.userData.depth*g.scale.z/2+1);if(blocked){setHint('วางถนนตรงนี้ไม่ได้ เพราะทับพื้นที่อาคาร');return false;}const g=makePrefab('road',false);g.userData.buildId=nextBuildId++;g.position.set(sx,0,sz);scene.add(g);placedBuilds.set(g.userData.buildId,g);return true;};
    const saveBuilds=()=>{const data=[...placedBuilds.values()].map(g=>({id:g.userData.buildId,type:g.userData.type,x:g.position.x,y:g.position.y,z:g.position.z,rotation:g.rotation.y,scale:g.scale.x}));try{localStorage.setItem('arty-world-buildings',JSON.stringify(data));}catch{}};
    const updateBuilderBlockers=()=>{const custom=[...placedBuilds.values()].filter(g=>!['road','plaza','streetlight','fence','water','parking'].includes(g.userData.type)).map(g=>[g.position.x,g.position.z,g.userData.width*g.scale.x,g.userData.depth*g.scale.z]);blockers.splice(0,blockers.length,...buildingBlockers,...custom);};
    const placeSavedBuild=data=>{
      const g=makePrefab(data.type,false);g.userData.buildId=data.id||nextBuildId++;nextBuildId=Math.max(nextBuildId,g.userData.buildId+1);
      g.position.set(data.x,data.y||0,data.z);g.rotation.y=data.rotation||0;g.scale.setScalar(data.scale||1);
      if(!canPlaceBuild(g)){console.warn('[ArtyWorld] Skipped saved building on a road, canal or occupied parcel:',data.id);return false;}
      scene.add(g);placedBuilds.set(g.userData.buildId,g);return true;
    };
    try{const saved=JSON.parse(localStorage.getItem('arty-world-buildings')||'[]');if(Array.isArray(saved)){saved.slice(0,180).forEach(placeSavedBuild);if(placedBuilds.size!==Math.min(saved.length,180))saveBuilds();}}catch{}
    updateBuilderBlockers();
    const removePreview=()=>{if(builderPreview){scene.remove(builderPreview);builderPreview=null;}};
    const setBuilderPreview=type=>{removePreview();builderPreview=makePrefab(type,true);builderPreview.position.set(snapBuilder(player.position.x+40),0,snapBuilder(player.position.z-40));builderPreview.visible=false;scene.add(builderPreview);selectedBuild=null;tintPreview(canPlaceBuild(builderPreview));};
    const pointerWorld=e=>{const rect=host.getBoundingClientRect();builderPointer.x=((e.clientX-rect.left)/rect.width)*2-1;builderPointer.y=-((e.clientY-rect.top)/rect.height)*2+1;builderRaycaster.setFromCamera(builderPointer,camera);return builderRaycaster.ray.intersectPlane(builderGround,builderHit)?builderHit.clone():null;};
    const onBuilderMode=e=>{builderActive=!!e.detail?.active;builderDragging=false;builderGrid.visible=builderActive;if(!builderActive){removePreview();selectedBuild=null;builderTopDown=false;}};
    const onBuilderView=e=>{builderTopDown=!!e.detail?.topDown;};
    const onBuilderResetView=()=>{builderPanOffset.set(0,0);builderCameraHeight=105;};
    const onBuilderSelect=e=>{if(builderActive)setBuilderPreview(e.detail?.type||'shop');};
    const onBuilderTransform=e=>{if(!builderActive)return;const target=selectedBuild||builderPreview;if(!target)return;const oldRotation=target.rotation.y,oldScale=target.scale.x;const action=e.detail?.action;if(action==='rotate')target.rotation.y+=Math.PI/12;if(action==='rotate90')target.rotation.y+=Math.PI/2;if(action==='scale'){const n=THREE.MathUtils.clamp(target.scale.x+(e.detail.delta||.1),.5,2.5);target.scale.setScalar(n);}if(action==='raise')target.position.y=Math.min(40,target.position.y+2);if(action==='lower')target.position.y=Math.max(0,target.position.y-2);if(selectedBuild&&(action==='rotate'||action==='rotate90'||action==='scale'||action==='raise'||action==='lower')){if(!canPlaceBuild(selectedBuild)){target.rotation.y=oldRotation;target.scale.setScalar(oldScale);setHint('ปรับขนาดหรือหมุนไม่ได้ เพราะพื้นที่ไม่พอ');}saveBuilds();updateBuilderBlockers();}if(action==='delete'&&selectedBuild){scene.remove(selectedBuild);placedBuilds.delete(selectedBuild.userData.buildId);selectedBuild=null;saveBuilds();updateBuilderBlockers();}if(action==='save')saveBuilds();};
    const onBuilderDown=e=>{if(!builderActive)return;if(e.pointerType==='touch'){builderPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(builderTopDown&&builderPointers.size>=2){const pts=[...builderPointers.values()];builderPanDragging=true;builderPanLast={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2};builderPinchDistance=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);e.preventDefault();e.stopPropagation();host.setPointerCapture?.(e.pointerId);return;}}if(builderTopDown&&e.button===2){e.preventDefault();e.stopPropagation();builderPanDragging=true;builderPanLast={x:e.clientX,y:e.clientY};host.setPointerCapture?.(e.pointerId);return;}if(e.button!==0)return;const p=pointerWorld(e);if(!p)return;e.preventDefault();e.stopPropagation();host.setPointerCapture?.(e.pointerId);const hit=builderRaycaster.intersectObjects([...placedBuilds.values()],true)[0];if(hit){let root=hit.object;while(root.parent&&!root.userData.builderObject)root=root.parent;if(root.userData.builderObject){selectedBuild=root;removePreview();builderDragging=true;selectedBuild.userData.dragOrigin={x:selectedBuild.position.x,z:selectedBuild.position.z};selectedBuild.userData.dragOffset={x:selectedBuild.position.x-p.x,z:selectedBuild.position.z-p.z};return;}}if(!builderPreview)return;builderPreview.visible=true;builderDragging=true;lastRoadStamp=null;if(builderPreview.userData.type==='road'){builderPreview.position.set(snapRoad(p.x),0,snapRoad(p.z));stampRoadAt(p.x,p.z);lastRoadStamp={x:snapRoad(p.x),z:snapRoad(p.z)};}else builderPreview.position.set(snapBuilder(p.x),0,snapBuilder(p.z));tintPreview(canPlaceBuild(builderPreview));};
    const onBuilderMove=e=>{if(!builderActive)return;if(e.pointerType==='touch'&&builderPointers.has(e.pointerId))builderPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(builderPanDragging&&builderPanLast){const pts=[...builderPointers.values()];if(pts.length>=2){const center={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2},distanceNow=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);const dx=center.x-builderPanLast.x,dy=center.y-builderPanLast.y;builderPanOffset.x-=dx*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;builderPanOffset.y+=dy*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;if(builderPinchDistance>0&&distanceNow>0){builderCameraHeight=THREE.MathUtils.clamp(builderCameraHeight+(builderPinchDistance-distanceNow)*.16,42,220);builderPinchDistance=distanceNow;}builderPanLast=center;}else{const dx=e.clientX-builderPanLast.x,dy=e.clientY-builderPanLast.y;builderPanOffset.x-=dx*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;builderPanOffset.y+=dy*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;builderPanLast={x:e.clientX,y:e.clientY};}return;}if(!builderDragging)return;const p=pointerWorld(e);if(!p)return;e.preventDefault();e.stopPropagation();const target=selectedBuild||builderPreview;if(!target)return;const off=target.userData.dragOffset||{x:0,z:0};if(!selectedBuild&&target.userData.type==='road'){const rx=snapRoad(p.x),rz=snapRoad(p.z);target.position.set(rx,0,rz);if(!lastRoadStamp||Math.hypot(rx-lastRoadStamp.x,rz-lastRoadStamp.z)>=11.5){stampRoadAt(rx,rz);lastRoadStamp={x:rx,z:rz};}}else target.position.set(snapBuilder(p.x+off.x),target.position.y,snapBuilder(p.z+off.z));if(builderPreview)tintPreview(canPlaceBuild(builderPreview));};
    const onBuilderUp=e=>{if(e.pointerType==='touch')builderPointers.delete(e.pointerId);if(builderPanDragging){if(builderPointers.size<2){builderPanDragging=false;builderPanLast=null;builderPinchDistance=0;builderDragging=false;}return;}if(!builderActive||!builderDragging)return;e.preventDefault();e.stopPropagation();builderDragging=false;if(selectedBuild){if(!canPlaceBuild(selectedBuild)){const old=selectedBuild.userData.dragOrigin||{x:selectedBuild.position.x,z:selectedBuild.position.z};selectedBuild.position.set(old.x,0,old.z);setHint('ตำแหน่งนี้ชนกับสิ่งก่อสร้างอื่น กรุณาเลือกพื้นที่ว่าง');}delete selectedBuild.userData.dragOffset;delete selectedBuild.userData.dragOrigin;saveBuilds();updateBuilderBlockers();return;}if(builderPreview){if(builderPreview.userData.type==='road'){stampRoadAt(builderPreview.position.x,builderPreview.position.z);scene.remove(builderPreview);builderPreview=null;selectedBuild=null;saveBuilds();updateBuilderBlockers();lastRoadStamp=null;return;}if(!canPlaceBuild(builderPreview)){setHint('พื้นที่นี้มีสิ่งก่อสร้างอยู่แล้ว กรุณาวางบนพื้นที่ว่าง');return;}const preview=builderPreview;const g=makePrefab(preview.userData.type,false);g.position.copy(preview.position);g.rotation.copy(preview.rotation);g.scale.copy(preview.scale);scene.remove(preview);builderPreview=null;g.userData.buildId=nextBuildId++;scene.add(g);placedBuilds.set(g.userData.buildId,g);selectedBuild=g;saveBuilds();updateBuilderBlockers();}};
    const onBuilderClear=()=>{if(!builderActive)return;placedBuilds.forEach(g=>scene.remove(g));placedBuilds.clear();selectedBuild=null;saveBuilds();updateBuilderBlockers();};
    const onBuilderExport=()=>{if(!builderActive)return;const payload={format:'arty-world-map',version:1,buildings:[...placedBuilds.values()].map(g=>({id:g.userData.buildId,type:g.userData.type,x:g.position.x,y:g.position.y,z:g.position.z,rotation:g.rotation.y,scale:g.scale.x}))};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='arty-world-map.json';a.click();URL.revokeObjectURL(url);setHint('ส่งออกแผนที่เป็นไฟล์ JSON แล้ว');};
    const onBuilderImport=e=>{if(!builderActive)return;const data=e.detail?.buildings;if(!Array.isArray(data))return;placedBuilds.forEach(g=>scene.remove(g));placedBuilds.clear();nextBuildId=1;data.slice(0,500).forEach(item=>{if(prefabCatalog[item.type]&&Number.isFinite(item.x)&&Number.isFinite(item.z))placeSavedBuild(item);});saveBuilds();updateBuilderBlockers();setHint('นำเข้าแผนที่เรียบร้อยแล้ว');};
    const onBuilderContextMenu=e=>{if(builderActive&&builderTopDown)e.preventDefault();};
    const onBuilderWheel=e=>{if(!builderActive||!builderTopDown)return;e.preventDefault();builderCameraHeight=THREE.MathUtils.clamp(builderCameraHeight+Math.sign(e.deltaY)*8,42,220);};
    host.addEventListener('pointerdown',onBuilderDown);host.addEventListener('pointermove',onBuilderMove);host.addEventListener('pointerup',onBuilderUp);host.addEventListener('pointercancel',onBuilderUp);host.addEventListener('contextmenu',onBuilderContextMenu);host.addEventListener('wheel',onBuilderWheel,{passive:false});
    window.addEventListener('game-builder-mode',onBuilderMode);window.addEventListener('game-builder-view',onBuilderView);window.addEventListener('game-builder-reset-view',onBuilderResetView);window.addEventListener('game-builder-select',onBuilderSelect);window.addEventListener('game-builder-transform',onBuilderTransform);window.addEventListener('game-builder-clear',onBuilderClear);window.addEventListener('game-builder-export',onBuilderExport);window.addEventListener('game-builder-import',onBuilderImport);

    const cameraTarget=new THREE.Vector3();
    // Start the TPS camera at a valid gameplay pose before the first WebGL frame.
    // This avoids rendering several frames from the origin while the camera eases into place.
    let cameraInitialized=false;
    let yaw=0, pitch=0.22, frame=0, previous=performance.now(), animation=0;
    const onCameraDrag=(event)=>{yaw-=event.detail.dx*0.006;pitch=THREE.MathUtils.clamp(pitch-event.detail.dy*0.004,-0.12,0.72);};
    window.addEventListener('game-camera-drag',onCameraDrag);
    const onToggleVehicle=()=>{
      if(drivingRef.current){
        drivingRef.current=false;
        if(activeVehicle==='bike'){bikeVelocity=0;player.position.set(motorcycle.position.x+1.35,0,motorcycle.position.z);player.rotation.y=motorcycle.rotation.y;motorcycle.rotation.z=0;bikeHandlebar.rotation.y=0;setHint('ลงจากมอเตอร์ไซค์แล้ว');}
        else{carVelocity=0;player.visible=true;player.position.set(driveCar.position.x+2.1,0,driveCar.position.z);player.rotation.y=driveCar.rotation.y;driveCar.rotation.z=0;setHint('ลงจากรถยนต์แล้ว');}
        return;
      }
      const bd=Math.hypot(player.position.x-motorcycle.position.x,player.position.z-motorcycle.position.z),cd=Math.hypot(player.position.x-driveCar.position.x,player.position.z-driveCar.position.z);
      if(Math.min(bd,cd)>5.5){setHint('เดินเข้าใกล้มอเตอร์ไซค์หรือรถยนต์ก่อน แล้วกด E เพื่อขึ้นขับ');return;}
      activeVehicle=bd<=cd?'bike':'car';drivingRef.current=true;bikeVelocity=0;carVelocity=0;if(activeVehicle==='car')player.visible=false;
      setHint(activeVehicle==='bike'?'ขึ้นขี่มอเตอร์ไซค์แล้ว • ซ้าย/ขวาเลี้ยว • GAS เร่ง • BRAKE เบรก':'ขึ้นรถยนต์แล้ว • ซ้าย/ขวาเลี้ยว • GAS เร่ง • BRAKE เบรก • REV ถอย');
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
    const keyMap={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'sprint',ShiftRight:'sprint',Space:'jump'};
    const onKey=(e,down)=>{ const k=keyMap[e.code]; if(k){input.current[k]=down;e.preventDefault();}};
    const kd=e=>onKey(e,true), ku=e=>onKey(e,false);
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
      modelMixers.forEach(mixer=>mixer.update(dt));
      // Default to noon; an admin override can freeze the clock at a chosen time.
      const adminOverride=window.__artyAdminClock;
      const gameHours=adminOverride?.enabled?adminOverride.hours:(12+clock.elapsedTime/20)%24;
      const daylight=THREE.MathUtils.clamp((Math.sin(gameHours/24*Math.PI*2-Math.PI/2)+.12)*1.12,.055,1);
      sun.position.set(Math.cos(gameHours/24*Math.PI*2)*90,Math.max(8,Math.sin(gameHours/24*Math.PI*2)*105),32);
      sun.intensity=.08+daylight*2.55;sun.color.setRGB(.58+.42*daylight,.66+.31*daylight,.94-.35*daylight);
      scene.background.setRGB(.006+daylight*.36,.012+daylight*.44,.035+daylight*.56);
      skyMaterial.color.copy(scene.background);
      const hemi=scene.children.find(o=>o.isHemisphereLight);if(hemi)hemi.intensity=.22+daylight*.82;
      const ambient=scene.children.find(o=>o.isAmbientLight);if(ambient)ambient.intensity=.10+daylight*.17;
      streetLightPool.forEach(light=>{light.intensity=(1-daylight*.84)*(mobileQuality?11:16);});
      neonPools.forEach((light,i)=>{light.intensity=(1-daylight*.78)*(mobileQuality?5:8)*(i%2===0?.92:1);});
      const signalPhase=Math.floor(clock.elapsedTime/6)%3;
      trafficSignals.forEach(lamps=>lamps.forEach((material,i)=>{material.emissiveIntensity=i===signalPhase?1.35:.035;}));
      const timeNode=document.getElementById('world-clock');
      if(timeNode&&frame%12===0){const hh=Math.floor(gameHours),mm=Math.floor((gameHours-hh)*60);timeNode.textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');}
      if(weatherEnabled){rain.position.set(player.position.x,0,player.position.z);const rainData=rainGeometry.attributes.position;for(let i=0;i<rainCount;i++){let y=rainData.getY(i)-dt*24;if(y<0){y=18+Math.random()*7;rainData.setX(i,(Math.random()-.5)*34);rainData.setZ(i,(Math.random()-.5)*34);}rainData.setY(i,y);}rainData.needsUpdate=true;}
      const keys=input.current;
      const forward=(keys.forward?1:0)-(keys.back?1:0)-touch.current.y;
      const side=(keys.left?1:0)-(keys.right?1:0)-touch.current.x; // Positive input is screen-left; keep touch and keyboard steering consistent.
      const moving=Math.abs(forward)+Math.abs(side)>.05;
      switchPlayerAnimation(drivingRef.current?'ride':(!moving?'idle':(keys.sprint||speedRef.current?'run':'walk')));
      const moveSpeed=(keys.sprint||speedRef.current?8:4.2)*dt;
      let dx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)*moveSpeed;
      let dz=(Math.cos(yaw)*forward-Math.sin(yaw)*side)*moveSpeed;
      if(drivingRef.current){
        const targetSpeed=keys.back?-7:((keys.gas||keys.forward||keys.sprint||speedRef.current)?(activeVehicle==='bike'?19:27):0);
        if(activeVehicle==='bike'){
          bikeVelocity=THREE.MathUtils.damp(bikeVelocity,targetSpeed,keys.brake?10:2.1,dt);if(keys.brake)bikeVelocity=THREE.MathUtils.damp(bikeVelocity,0,12,dt);
          bikeSteer=THREE.MathUtils.damp(bikeSteer,side,7,dt);motorcycle.rotation.y+=bikeSteer*dt*Math.min(1,Math.abs(bikeVelocity)*.20);
          const bx=motorcycle.position.x+Math.sin(motorcycle.rotation.y)*bikeVelocity*dt,bz=motorcycle.position.z+Math.cos(motorcycle.rotation.y)*bikeVelocity*dt;
          const hit=blockers.some(([x,z,w,d])=>Math.abs(bx-x)<w/2+1&&Math.abs(bz-z)<d/2+1);
          if(!hit){motorcycle.position.x=THREE.MathUtils.clamp(bx,-1320,1320);motorcycle.position.z=THREE.MathUtils.clamp(bz,-1320,1320);}
          motorcycle.rotation.z=THREE.MathUtils.damp(motorcycle.rotation.z,THREE.MathUtils.clamp(-bikeSteer*bikeVelocity*.012,-.24,.24),8,dt);
          bikeHandlebar.rotation.y=THREE.MathUtils.damp(bikeHandlebar.rotation.y,bikeSteer*.42,10,dt);wheelMeshes.forEach(w=>w.rotation.x+=bikeVelocity*dt*2.5);
          player.visible=true;player.position.set(motorcycle.position.x,.12,motorcycle.position.z);player.rotation.y=motorcycle.rotation.y;
          torso.position.y=1.23;torso.rotation.x=-.2-THREE.MathUtils.clamp(Math.abs(bikeVelocity)*.004,0,.11);torso.rotation.z=THREE.MathUtils.damp(torso.rotation.z,-bikeSteer*.13,7,dt);head.position.y=2.04;head.rotation.z=THREE.MathUtils.damp(head.rotation.z,-bikeSteer*.055,6,dt);legs.forEach((leg,i)=>{leg.rotation.x=.82;leg.rotation.z=i===0?-.16:.16;});arms.forEach((arm,i)=>{arm.rotation.x=-.62;arm.rotation.z=i===0?.2:-.2;});
          dx=Math.sin(motorcycle.rotation.y)*bikeVelocity*dt;dz=Math.cos(motorcycle.rotation.y)*bikeVelocity*dt;
        }else{
          carVelocity=THREE.MathUtils.damp(carVelocity,targetSpeed,keys.brake?9:1.65,dt);if(keys.brake)carVelocity=THREE.MathUtils.damp(carVelocity,0,10,dt);
          carSteer=THREE.MathUtils.damp(carSteer,side,5.5,dt);driveCar.rotation.y+=carSteer*dt*Math.min(1,Math.abs(carVelocity)*.12)*(carVelocity<0?-1:1);
          const cx=driveCar.position.x+Math.sin(driveCar.rotation.y)*carVelocity*dt,cz=driveCar.position.z+Math.cos(driveCar.rotation.y)*carVelocity*dt;
          const hit=blockers.some(([x,z,w,d])=>Math.abs(cx-x)<w/2+1.35&&Math.abs(cz-z)<d/2+2.2);
          if(!hit){driveCar.position.x=THREE.MathUtils.clamp(cx,-1320,1320);driveCar.position.z=THREE.MathUtils.clamp(cz,-1320,1320);}
          driveCar.rotation.z=THREE.MathUtils.damp(driveCar.rotation.z,THREE.MathUtils.clamp(-carSteer*carVelocity*.0025,-.055,.055),5,dt);
          driveCar.userData.wheels?.forEach(w=>w.rotation.x+=carVelocity*dt*2.2);
          player.position.set(driveCar.position.x,0,driveCar.position.z);player.rotation.y=driveCar.rotation.y;
          dx=Math.sin(driveCar.rotation.y)*carVelocity*dt;dz=Math.cos(driveCar.rotation.y)*carVelocity*dt;
        }
      }else{
        const nx=player.position.x+dx,nz=player.position.z+dz;
        const blocked=blockers.some(([x,z,w,d])=>Math.abs(nx-x)<w/2+.65&&Math.abs(nz-z)<d/2+.65);
        if(!blocked){player.position.x=THREE.MathUtils.clamp(nx,-1320,1320);player.position.z=THREE.MathUtils.clamp(nz,-1320,1320);}
        if(moving)player.rotation.y=Math.atan2(dx,dz);
      }
      if(missionDestination){const md=Math.hypot(player.position.x-missionDestination.x,player.position.z-missionDestination.z);markerRing.rotation.z+=dt*.8;markerBeam.material.opacity=.35+Math.sin(now*.004)*.13;if(md<16){missionDestination=null;missionMarker.visible=false;window.dispatchEvent(new Event('game-mission-arrived'));}}
      if(!drivingRef.current){
        if(keys.jump&&isGrounded){keys.jump=false;isGrounded=false;jumpVelocity=7.4;}
        if(!isGrounded){jumpVelocity-=19*dt;player.position.y=Math.max(0,player.position.y+jumpVelocity*dt);if(player.position.y===0){jumpVelocity=0;isGrounded=true;}}
      }else{keys.jump=false;jumpVelocity=0;isGrounded=true;}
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
      traffic.forEach(t=>{const axis=t.axis||'z',key=axis==='x'?'x':'z';let target=t.speed;if(axis==='z'&&Math.abs(Math.abs(t.mesh.position.x)-5.1)<.8){const stopZ=t.direction>0?-9:9,remaining=(stopZ-t.mesh.position.z)*t.direction;if(remaining>=0&&remaining<13){if(signalPhase===0)target=0;else if(signalPhase===1&&remaining<8)target=t.speed*.42;}}t.currentSpeed=THREE.MathUtils.damp(t.currentSpeed??t.speed,target,signalPhase===0?7:3,dt);t.mesh.position[key]+=t.direction*t.currentSpeed*dt;t.mesh.userData.wheels?.forEach(w=>w.rotation.x+=t.direction*t.currentSpeed*dt*2.2);if(t.mesh.position[key]>t.max)t.mesh.position[key]=t.min;if(t.mesh.position[key]<t.min)t.mesh.position[key]=t.max;});
      pedestrians.forEach((p,index)=>{
        let walking=true,panicking=false;
        const threat=window.__artyNpcThreat;
        const threatActive=!!threat&&now<threat.until;
        const threatX=threatActive?threat.x:player.position.x,threatZ=threatActive?threat.z:player.position.z;
        const threatDx=p.mesh.position.x-threatX,threatDz=p.mesh.position.z-threatZ;
        const threatGap=Math.hypot(threatDx,threatDz);
        // Civilians react to nearby gunfire/dispatch: look first, then flee while keeping separation.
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
        const nearPlayer=playerGap<8&&!drivingRef.current;
        const desiredLook=panicking?Math.atan2(threatX-p.mesh.position.x,threatZ-p.mesh.position.z)-p.mesh.rotation.y:nearPlayer?Math.atan2(player.position.x-p.mesh.position.x,player.position.z-p.mesh.position.z)-p.mesh.rotation.y:0;
        p.lookPhase=THREE.MathUtils.damp(p.lookPhase||0,desiredLook,panicking?7:nearPlayer?3.5:2,dt);
        if(p.head)p.head.rotation.y=THREE.MathUtils.damp(p.head.rotation.y,THREE.MathUtils.clamp(p.lookPhase,-.85,.85),5,dt);
        if(p.torso){p.torso.rotation.z=THREE.MathUtils.damp(p.torso.rotation.z,panicking?Math.sin(now*.012+p.phase)*.055:nearPlayer?Math.sin(now*.003+p.phase)*.025:0,3,dt);p.torso.rotation.x=walking?Math.sin(p.phase*3)*.035:0;}
        p.legs.forEach((leg,i)=>leg.rotation.x=walking?Math.sin(p.phase*(panicking?5.8:3)+i*Math.PI)*(panicking?.62:.32):0);
        p.arms.forEach((arm,i)=>{arm.rotation.x=walking?-Math.sin(p.phase*(panicking?5.8:3)+i*Math.PI)*(panicking?.56:.24):Math.sin(now*.0012+i)*.015;arm.rotation.z=panicking?(i===0?-.28:.28):0;});
      });
      cameraTarget.set(player.position.x,drivingRef.current?1.8:1.5,player.position.z);
      const distance=builderTopDown?builderCameraHeight:7.8, horizontal=builderTopDown?0:Math.cos(pitch)*distance;
      const cameraYaw=yaw;
      const desired=builderTopDown?new THREE.Vector3(cameraTarget.x+builderPanOffset.x,cameraTarget.y+distance,cameraTarget.z+builderPanOffset.y+.01):new THREE.Vector3(cameraTarget.x-Math.sin(cameraYaw)*horizontal,cameraTarget.y+2.2+Math.sin(pitch)*distance,cameraTarget.z-Math.cos(cameraYaw)*horizontal);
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
    animate();
    return ()=>{cancelAnimationFrame(frame);if(ro)ro.disconnect();else window.removeEventListener('resize',onResize);window.removeEventListener('game-weather-change',onWeatherChange);window.removeEventListener('game-start-mission',onStartMission);window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);window.removeEventListener('game-camera-drag',onCameraDrag);window.removeEventListener('game-toggle-vehicle',onToggleVehicle);window.removeEventListener('game-change-outfit',onOutfitChange);window.removeEventListener('game-change-character',onCharacterChange);window.removeEventListener('game-avatar-customize',onAvatarCustomize);host.removeEventListener('pointerdown',onBuilderDown);host.removeEventListener('pointermove',onBuilderMove);host.removeEventListener('pointerup',onBuilderUp);host.removeEventListener('pointercancel',onBuilderUp);host.removeEventListener('contextmenu',onBuilderContextMenu);host.removeEventListener('wheel',onBuilderWheel);window.removeEventListener('game-builder-mode',onBuilderMode);window.removeEventListener('game-builder-view',onBuilderView);window.removeEventListener('game-builder-reset-view',onBuilderResetView);window.removeEventListener('game-builder-select',onBuilderSelect);window.removeEventListener('game-builder-transform',onBuilderTransform);window.removeEventListener('game-builder-clear',onBuilderClear);window.removeEventListener('game-builder-export',onBuilderExport);window.removeEventListener('game-builder-import',onBuilderImport);window.removeEventListener('game-graphics-change',onGraphicsChange);renderer.domElement.removeEventListener('webglcontextlost',onContextLost,false);renderer.domElement.removeEventListener('webglcontextrestored',onContextRestored,false);document.removeEventListener('visibilitychange',onVisibilityResume);window.removeEventListener('pageshow',onVisibilityResume);if(contextLostPanel&&host.contains(contextLostPanel))host.removeChild(contextLostPanel);renderer.dispose();if(host.contains(renderer.domElement))host.removeChild(renderer.domElement);};
  },[]);

  useEffect(()=>{const onVehicleState=e=>{const active=!!e.detail?.driving;drivingRef.current=active;setDriving(active);if(active){setAutoWalking(false);window.dispatchEvent(new Event('game-stop-walk'));}setHint(active?'กำลังขับรถ • ใช้ปุ่มเลี้ยวซ้าย/ขวา':'ลงจากรถแล้ว');};window.addEventListener('game-vehicle-state',onVehicleState);return()=>window.removeEventListener('game-vehicle-state',onVehicleState);},[]);
  useEffect(()=>{const onRagdoll=()=>setAutoWalking(false);window.addEventListener('game-player-ragdoll',onRagdoll);return()=>window.removeEventListener('game-player-ragdoll',onRagdoll);},[]);
  const toggleVehicle=()=>window.dispatchEvent(new Event('game-toggle-vehicle'));
  const spawnAdminVehicle=kind=>{window.dispatchEvent(new CustomEvent('game-admin-spawn-vehicle',{detail:{kind}}));setNotice('กำลังโหลดโมเดลยานพาหนะและสร้างรถด้านหน้าตัวละคร...');};
  useEffect(()=>{const onSpawn=e=>setNotice(e.detail?.ok?'เสกรถ '+e.detail.label+' สำเร็จแล้ว':(e.detail?.message||'เสกรถไม่สำเร็จ'));const onInteraction=e=>{if(e.detail?.message)setHint(e.detail.message);};window.addEventListener('game-vehicle-spawned',onSpawn);window.addEventListener('game-vehicle-interaction',onInteraction);return()=>{window.removeEventListener('game-vehicle-spawned',onSpawn);window.removeEventListener('game-vehicle-interaction',onInteraction);};},[]);
  // Pointer capture keeps each mobile control active during multi-touch gestures.
  const emitFreshInput=(key,down)=>window.dispatchEvent(new CustomEvent('game-fresh-input',{detail:{key,down}}));
  const emitFreshAction=(action,down=true)=>window.dispatchEvent(new CustomEvent('game-fresh-action',{detail:{action,down}}));
  const pressAction=(action,e)=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);emitFreshAction(action,true);};
  const releaseAction=(action,e)=>{e.preventDefault();e.stopPropagation();emitFreshAction(action,false);};
  const tapAction=action=>emitFreshAction(action,true);
  const pressMove=(key,e)=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);input.current[key]=true;emitFreshInput(({forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',sprint:'ShiftLeft',gas:'KeyW',brake:'KeyS',reverse:'KeyR',jump:'Space'})[key]||key,true);};
  const updateAnalog=e=>{const r=e.currentTarget.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/(r.width*.38),dy=(e.clientY-r.top-r.height/2)/(r.height*.38),len=Math.hypot(dx,dy),k=len>1?1/len:1,x=dx*k,y=dy*k;setAnalogStick({x,y});window.dispatchEvent(new CustomEvent('game-analog-move',{detail:{x,y}}));};
  const startAnalog=e=>{e.preventDefault();e.stopPropagation();analogPointer.current=e.pointerId;e.currentTarget.setPointerCapture?.(e.pointerId);updateAnalog(e);};
  const moveAnalog=e=>{if(analogPointer.current!==e.pointerId)return;e.preventDefault();updateAnalog(e);};
  const stopAnalog=e=>{if(analogPointer.current!==null&&e.pointerId!==undefined&&analogPointer.current!==e.pointerId)return;analogPointer.current=null;setAnalogStick({x:0,y:0});window.dispatchEvent(new CustomEvent('game-analog-move',{detail:{x:0,y:0}}));};
  const chooseWeapon=id=>{setSelectedWeapon(id);setWeaponWheelOpen(false);window.dispatchEvent(new CustomEvent('game-weapon-change',{detail:{weapon:id}}));};
  const releaseMove=(key,e)=>{e.preventDefault();e.stopPropagation();input.current[key]=false;emitFreshInput(({forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',sprint:'ShiftLeft',gas:'KeyW',brake:'KeyS',jump:'Space'})[key]||key,false);};
  const startAutoWalk=()=>{if(drivingRef.current)return;setAutoWalking(true);window.dispatchEvent(new Event('game-auto-walk'));setHint('กำลังเดินอัตโนมัติ • หมุนกล้องเพื่อเปลี่ยนทิศทาง');};
  const stopAutoWalk=()=>{setAutoWalking(false);window.dispatchEvent(new Event('game-stop-walk'));setHint('หยุดเดินแล้ว');};
  const pressRun=e=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);setSpeed(true);window.dispatchEvent(new CustomEvent('game-fresh-run',{detail:{down:true}}));};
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

  const startLook=e=>{if(builderModeRef.current)return;const touchMode=window.matchMedia('(pointer:coarse)').matches||window.innerWidth<900;if(touchMode&&e.clientX<window.innerWidth*0.46)return;if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});if(screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});cameraDrag.current={active:true,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture?.(e.pointerId);};
  const moveLook=e=>{if(builderModeRef.current)return;if(!cameraDrag.current.active)return;const dx=e.clientX-cameraDrag.current.x,dy=e.clientY-cameraDrag.current.y;cameraDrag.current.x=e.clientX;cameraDrag.current.y=e.clientY;window.dispatchEvent(new CustomEvent('game-camera-drag',{detail:{dx,dy}}));};
  const stopLook=()=>{cameraDrag.current.active=false;};

  return <main className="game-shell">
    <div className="game-view" ref={mountRef} onPointerDown={e=>{startLook(e);if(e.pointerType==="mouse"&&e.button===0)emitFreshAction("fire",true);}} onPointerMove={moveLook} onPointerUp={e=>{stopLook();if(e.pointerType==="mouse")emitFreshAction("fire",false);}} onPointerCancel={e=>{stopLook();if(e.pointerType==="mouse")emitFreshAction("fire",false);}}/>
    <div className="gta-top-right">
      <button className="weapon-hud weapon-hud-icon-only" onClick={()=>setWeaponWheelOpen(v=>!v)} aria-label={"เลือกอาวุธ: "+activeWeapon.name} title={activeWeapon.name}>
        <WeaponGlyph type={activeWeapon.icon}/>
        <small>{activeWeapon.id==='unarmed'?'FIST':activeWeapon.id==='bat'?'MELEE':'WEAPON'}</small>
      </button>
      <div className="gta-wanted-stack"><div className="gta-wanted-stars" aria-label={"ระดับการไล่ล่า "+wantedState.level+" ดาว"}>{Array.from({length:5},(_,i)=><i key={i} className={i<wantedState.level?"wanted-lit":""}>★</i>)}</div>{wantedState.level>0&&<small className="wanted-status">{wantedState.escaped?"SEARCH AREA • ESCAPED":"POLICE SEARCHING"}</small>}</div>
      <button className="gta-menu-trigger" aria-label="เปิดเมนูเกม" onClick={()=>setPanel(panel?'':'main')}>☰</button>
    </div>
    <button className="minimap" type="button" aria-label="เปิดแผนที่เมือง" onClick={()=>setPanel("map")}>
      <div className="map-health-edge" aria-label="พลังชีวิต"><i style={{width:'100%'}}/></div>
      <div className="map-armor-edge" aria-label="เกราะ"><i style={{height:'50%'}}/></div>
      <DistrictMiniMap position={playerMapPosition} wantedState={wantedState}/>
       {wantedState.level>0&&wantedState.zone&&<div className="wanted-map-zone" style={{left:((wantedState.zone.x+1300)/2600*100)+"%",top:((wantedState.zone.z+1300)/2600*100)+"%",width:(wantedState.zone.radius*2/2600*100)+"%",height:(wantedState.zone.radius*2/2600*100)+"%"}}/>}
       {wantedState.police.map((p,i)=><i key={i} className="police-map-blip" style={{left:((p.x+1300)/2600*100)+"%",top:((p.z+1300)/2600*100)+"%"}} title="ตำรวจ"/>) }
      <i className="map-player" id="map-player" style={{left:Math.max(4,Math.min(96,(playerMapPosition.x+1000)/2000*100))+'%',top:Math.max(4,Math.min(96,(playerMapPosition.z+950)/2400*100))+'%',transform:'translate(-50%,-50%) rotate('+(playerMapPosition.yaw*180/Math.PI+180)+'deg)'}}>▲</i>
      <b>N</b><small>KEHA DISTRICT</small>
    </button>
    {driving&&<div className="gta-speed-readout"><b id="live-speed">0</b><small>KM/H</small></div>}
    <div className="mobile-controls gta-controls">
      <div className="direction-pad">
        <div className="analog-pad" onPointerDown={startAnalog} onPointerMove={moveAnalog} onPointerUp={stopAnalog} onPointerCancel={stopAnalog} onLostPointerCapture={stopAnalog} aria-label="Move: ลากนิ้วตามทิศที่ต้องการเดิน">
          <div className="analog-ring"><i className="analog-knob" style={{transform:`translate(calc(-50% + ${analogStick.x*34}px),calc(-50% + ${analogStick.y*34}px))`}}/></div><small>MOVE</small>
        </div>
      </div>
      <div className="action-zone">
        {driving?<><button className="action-btn brake" onPointerDown={e=>pressMove('brake',e)} onPointerUp={e=>releaseMove('brake',e)} onPointerCancel={e=>releaseMove('brake',e)}>▼<small>BRAKE</small></button><button className="action-btn reverse" onPointerDown={e=>pressMove('reverse',e)} onPointerUp={e=>releaseMove('reverse',e)} onPointerCancel={e=>releaseMove('reverse',e)}>R<small>REV</small></button><button className="action-btn throttle" onPointerDown={e=>pressMove('gas',e)} onPointerUp={e=>releaseMove('gas',e)} onPointerCancel={e=>releaseMove('gas',e)}>▲<small>GAS</small></button><button className="action-btn interact" onClick={toggleVehicle}>E<small>EXIT</small></button></>:<>
          <button className="action-btn gta-action-fire" aria-label="ยิง / โจมตี" onPointerDown={e=>pressAction(activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'punch':'fire',e)} onPointerUp={e=>releaseAction(activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'punch':'fire',e)} onPointerCancel={e=>releaseAction(activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'punch':'fire',e)} onLostPointerCapture={e=>releaseAction(activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'punch':'fire',e)}><span>{activeWeapon.id==='unarmed'?<WeaponGlyph type="fist"/>:activeWeapon.id==='bat'?<WeaponGlyph type="bat"/>:<WeaponGlyph type={activeWeapon.icon}/>}</span><small>{activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'ATTACK':'FIRE'}</small></button>
          <button className="action-btn gta-action-jump" aria-label="กระโดด" onPointerDown={e=>pressAction('jump',e)} onPointerUp={e=>releaseAction('jump',e)} onPointerCancel={e=>releaseAction('jump',e)} onLostPointerCapture={e=>releaseAction('jump',e)}><span>↑</span><small>JUMP</small></button>
          <button className="action-btn gta-action-crouch" aria-label="นั่งยอง" onPointerDown={e=>pressAction('crouch',e)} onPointerUp={e=>releaseAction('crouch',e)} onPointerCancel={e=>releaseAction('crouch',e)} onLostPointerCapture={e=>releaseAction('crouch',e)}><span>⌄</span><small>CROUCH</small></button>
          <button className="action-btn gta-action-punch" aria-label="ต่อย" onPointerDown={e=>pressAction('punch',e)} onPointerUp={e=>releaseAction('punch',e)} onPointerCancel={e=>releaseAction('punch',e)} onLostPointerCapture={e=>releaseAction('punch',e)}><span><WeaponGlyph type="fist"/></span><small>PUNCH</small></button>
          <button className="action-btn interact gta-enter-btn" onClick={toggleVehicle}>E<small>ENTER</small></button>
        </>}
      </div>
    </div>
    {weaponWheelOpen&&!driving&&<div className="weapon-wheel-backdrop" onClick={()=>setWeaponWheelOpen(false)}><section className="weapon-wheel" onClick={e=>e.stopPropagation()}><div className="weapon-wheel-center"><b>{activeWeapon.name.toUpperCase()}</b><small>{activeWeapon.id==='unarmed'?'UNARMED':'SIDEARM / WEAPON'}</small></div>{weaponCatalog.map((w,i)=><button key={w.id} className={'weapon-slot weapon-slot-'+i+(selectedWeapon===w.id?' selected':'')} onClick={()=>chooseWeapon(w.id)}><b className="weapon-wheel-model"><WeaponGlyph type={w.icon}/></b><small>{w.name}</small>{w.id!=='unarmed'&&<em>{w.ammo}</em>}</button>)}<button className="weapon-wheel-close" onClick={()=>setWeaponWheelOpen(false)}>✕</button></section></div>}
    {panel && <section className={`game-panel ${panel==='builder'?'builder-panel':''} ${panel==='builder'&&builderTopDown?'builder-topdown':''} ${panel==='map'?'gta-map-panel':''}`}>
      <header><div><small>{panel==='map'?'ARTY WORLD • CITY NAVIGATION':'ARTY WORLD CRIME ONLINE'}</small><h2>{({main:'เมนูเมือง',missions:'ภารกิจ',map:'แผนที่เมือง',graphics:'ตั้งค่ากราฟิก',jobs:'ระบบอาชีพ',wallet:'กระเป๋าเงิน',home:'บ้านและอสังหาริมทรัพย์',wardrobe:'แต่งตัวละคร',online:'Multiplayer',animations:'CC0 • ANIMATION LIBRARY',builder:'SOURCE ENGINE • WORLD EDITOR',time:'ควบคุมเวลาแอดมิน','admin-vehicles':'เสกรถและยานพาหนะ'})[panel]||'เมนูเกม'}</h2></div><button onClick={()=>setPanel('')}>✕</button></header>
      {panel==='time' && isGameAdmin && <div className="panel-content"><div className="info-card"><b>🕒 ควบคุมเวลาโลก (Admin)</b><p>เลือกเวลาในเมืองและหยุดนาฬิกาไว้ตามต้องการ หรือกลับไปให้เวลาเดินอัตโนมัติ</p><label>เวลาในเกม</label><input type="time" value={String(Math.floor(adminClock.hours)).padStart(2,'0')+':'+String(Math.floor((adminClock.hours%1)*60)).padStart(2,'0')} onChange={e=>{const [h,m]=e.target.value.split(':').map(Number);const next={enabled:true,hours:h+m/60};setAdminClock(next);window.__artyAdminClock=next;}}/><div className="panel-grid"><button onClick={()=>{const next={enabled:true,hours:6};setAdminClock(next);window.__artyAdminClock=next;setNotice('ตั้งเวลาเป็น 06:00 น.');}}>🌅 เช้า 06:00</button><button onClick={()=>{const next={enabled:true,hours:12};setAdminClock(next);window.__artyAdminClock=next;setNotice('ตั้งเวลาเป็น 12:00 น.');}}>☀️ กลางวัน 12:00</button><button onClick={()=>{const next={enabled:true,hours:18};setAdminClock(next);window.__artyAdminClock=next;setNotice('ตั้งเวลาเป็น 18:00 น.');}}>🌇 เย็น 18:00</button><button onClick={()=>{const next={enabled:true,hours:21};setAdminClock(next);window.__artyAdminClock=next;setNotice('ตั้งเวลาเป็น 21:00 น.');}}>🌙 กลางคืน 21:00</button><button onClick={()=>{const next={enabled:false,hours:12};setAdminClock(next);window.__artyAdminClock=next;setNotice('เปิดเวลาเดินอัตโนมัติแล้ว');}}>▶ เวลาอัตโนมัติ</button></div><small>สถานะ: {adminClock.enabled?'หยุดเวลาไว้ตามเวลาที่เลือก':'เวลาเดินอัตโนมัติ'} • สิทธิ์แอดมินอ้างอิง role ในโปรไฟล์เกมปัจจุบัน</small></div></div>}
      {panel==='map' && <div className="panel-content map-panel-content">
        <div className="map-toolbar gta-map-toolbar"><div><b>KEHA BANG PHLI • SAN PHRAPHANAKHON</b><small>แผนที่เมือง • แสดงถนน ซอย อาคาร และสถานที่จากพิกัดโลกเดียวกับเกม</small></div><span className="map-live-pill">● LIVE GPS</span></div>
        <DistrictPlanMap position={playerMapPosition}/>
        <div className="gta-map-footer"><span>▲ ผู้เล่น</span><span>▰ ถนนหลัก</span><span>━ ถนนซอย</span><span>⌂ บ้าน</span><span>✚ โรงพยาบาล</span><span>▣ ร้านค้า</span><span>✦ ตำรวจ</span></div>
      </div>}
      {panel==='animations' && <div className="panel-content animation-library-panel">
        <div className="info-card"><b>🎭 คลังท่าทางจาก CC0 ภายนอก</b><p>โหลดท่าทางจาก KinemIQ Free Game Animations (CC0-1.0) และแปลงให้เข้ากับโครงกระดูกตัวละครในเกม</p><small>โหลดและเข้ากันได้แล้ว {animationLibrary.length} ท่า • ใช้คลิปจากคลังภายนอก</small></div>
        <label className="animation-select-label">เลือกท่าทาง ({animationLibrary.length} รายการ)</label>
        <select className="animation-select" value={selectedAnimation} onChange={e=>setSelectedAnimation(e.target.value)}>{animationLibrary.map(item=><option key={item.key} value={item.key}>{item.name} • {Number(item.duration||0).toFixed(1)}s</option>)}</select>
        <div className="panel-grid"><button disabled={!animationLibrary.length||!selectedAnimation} onClick={playSelectedAnimation}>▶ เล่นท่าทางที่เลือก</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-play-animation',{detail:{key:'idle',once:false}}))}>ยืนปกติ</button></div>
        {!animationLibrary.length&&<small>กำลังโหลดคลังท่าทางจากไฟล์ CC0 หรือยังไม่พบคลิปที่เข้ากับตัวละคร</small>}
      </div>}
      {panel==='graphics' && <div className="panel-content graphics-settings"><div className="info-card"><b>🎮 กราฟิกแบบปรับตามกำลังเครื่อง</b><p>อุปกรณ์: RAM โดยประมาณ {navigator.deviceMemory||'ไม่เปิดเผย'} GB • การตั้งค่า Auto จะเลือกคุณภาพตามข้อมูลที่เบราว์เซอร์รายงาน ซึ่งอาจไม่ตรงกับ RAM จริง</p></div><div className="panel-grid">{[['auto','⚙️','อัตโนมัติ'],['low','📱','Low • ประหยัดพลังงาน'],['balanced','🏙️','Balanced • ภาพคมชัด'],['high','✨','Ultra • Upscale ภาพสูงสุด']].map(([mode,icon,label])=><button key={mode} className={graphicsMode===mode?'selected':''} onClick={()=>setGraphicsMode(mode)}><b>{icon}</b>{label}{graphicsMode===mode?' ✓':''}</button>)}</div><div className="info-card"><b>ระบบ Adaptive Quality</b><p>ปรับความละเอียดเรนเดอร์แบบ High-DPI, Anti-aliasing, เงาความละเอียดสูง, HDRI และการกรองพื้นผิว PBR ตามกำลัง GPU • มือถือสเปกเริ่มต้นจะลดรายละเอียดบางส่วนอัตโนมัติเพื่อป้องกันเกมค้าง</p><small>โหมดปัจจุบัน: {graphicsMode==='auto'?'Auto':graphicsMode.toUpperCase()}</small></div></div>}
      {panel==='main' && <div className="panel-grid">{[['missions','📋','ภารกิจ'],['jobs','💼','อาชีพ'],['wallet','💰','กระเป๋าเงิน'],['home','🏠','บ้าน'],['wardrobe','👕','แต่งตัว'],['online','🌐','ออนไลน์'],['builder','🏗️','สร้างเมือง'],['admin-vehicles','🚘','เสกรถ']].map(([id,ico,label])=><button key={id} onClick={()=>setPanel(id)}><b>{ico}</b>{label}</button>)}{isGameAdmin&&<button onClick={()=>setPanel('time')}><b>🕒</b>ควบคุมเวลาแอดมิน</button>}<button onClick={()=>{const next=!rainMode;setRainMode(next);window.dispatchEvent(new CustomEvent('game-weather-change',{detail:{rain:next}}));setNotice(next?'เริ่มมีฝนตกในเมืองแล้ว':'ฝนหยุดตกแล้ว');}}><b>🌦️</b>{rainMode?'หยุดฝน':'เริ่มฝนตก'}</button></div>}
      {panel==='admin-vehicles'&&<div className="panel-content"><div className="info-card"><b>🚘 VEHICLE SPAWNER</b><p>เลือกรถหรือมอเตอร์ไซค์จากโมเดล 3D จริง เพื่อสร้างใกล้ตำแหน่งตัวละคร แล้วกด E เพื่อขึ้นขับได้</p></div><div className="admin-vehicle-grid">{[['sedan','🚗','รถเก๋ง PBR'],['pickup','🛻','รถกระบะ PBR'],['police','🚓','รถตำรวจ PBR'],['motorcycle','🏍️','มอเตอร์ไซค์ PBR'],['taxi','🚕','แท็กซี่'],['suv','🚙','รถ SUV'],['delivery','🚐','รถส่งของ'],['kenneySedan','🚘','รถเก๋งสำรอง'],['kenneyPolice','🚔','รถตำรวจสำรอง']].map(([kind,icon,label])=><button key={kind} onClick={()=>spawnAdminVehicle(kind)}><b>{icon}</b><span>{label}</span></button>)}</div><small>โมเดล Mint PBR และโมเดล CC0 Kenney ที่บันเดิลอยู่ในเกม</small></div>}
      {panel==='missions' && <div className="panel-content"><div className="info-card"><b>📦 ส่งพัสดุไปโรงพยาบาลสยามเบย์</b><p>เดินทางไปยัง Siam Bay General Hospital (สัญลักษณ์สีทอง) รับ ฿750 + 100 XP เมื่อเข้าใกล้จุดส่งของ</p><button disabled={!!activeMission} onClick={()=>startMission('ส่งพัสดุไปโรงพยาบาลสยามเบย์',-520,630)}>{activeMission?'กำลังทำภารกิจ':'รับภารกิจ'}</button></div><div className="info-card"><b>🚕 รับ–ส่งผู้โดยสารที่ Grand Siam Mall</b><p>ขับรถไปยังลานหน้า Grand Siam Mall แล้วรับรางวัลเมื่อถึงพื้นที่</p><button disabled={!!activeMission} onClick={()=>startMission('รับ–ส่งผู้โดยสารที่ Grand Siam Mall',420,-330)}>รับภารกิจ</button></div>{activeMission&&<div className="active-task"><b>กำลังทำ: {activeMission}</b><p>เดินทางไปยังวงแหวนสีทองเพื่อจบภารกิจโดยอัตโนมัติ</p></div>}<small>สำเร็จแล้ว {profile.completed} ภารกิจ</small></div>}
      {panel==='jobs' && <div className="panel-grid">{[['🚓','ตำรวจ'],['🚕','คนขับแท็กซี่'],['🛵','ส่งอาหาร'],['🔧','ช่างซ่อมรถ'],['📦','พนักงานส่งพัสดุ'],['🧑‍🍳','พ่อค้าแม่ค้า']].map(([ico,name])=><button key={name} className={profile.job===name?'selected':''} onClick={()=>chooseJob(name)}><b>{ico}</b>{name}{profile.job===name?' ✓':''}</button>)}</div>}
      {panel==='wallet' && <div className="panel-content"><div className="money-card"><small>ยอดเงินในเกม</small><strong>฿ {profile.cash.toLocaleString('th-TH')}</strong><span>ระดับ {profile.level} • {profile.xp} XP</span></div><p>เงินและความคืบหน้าบันทึกไว้ในอุปกรณ์นี้</p><small>ระบบชำระเงินจริงและการซื้อขายระหว่างผู้เล่นยังไม่เปิดใช้งาน</small></div>}
      {panel==='home' && <div className="panel-grid">{[['🏠','อพาร์ตเมนต์เมืองสยามเบย์',1500],['🏡','บ้านชั้นเดียว',12000],['🏢','ห้องชุดใจกลางเมือง',8000]].map(([ico,name,cost])=><button key={name} onClick={()=>buyHome(name,cost)}><b>{ico}</b>{name}<small>฿{cost.toLocaleString('th-TH')}</small></button>)}</div>}
      {panel==='wardrobe' && <div className="panel-content"><b>ชุดตัวละคร</b><div className="panel-grid">{[['👕','ชุดพลเมือง',0x315f78],['👮','ชุดตำรวจ',0x263f75],['🧑‍🔧','ชุดช่าง',0xc17a2c],['🧥','ชุดสตรีท',0x542d70],['🧢','ชุดนักกีฬา',0x2f805e],['🦺','ชุดกู้ภัย',0xc44b32]].map(([ico,name,color])=><button key={name} className={profile.outfit===name?'selected':''} onClick={()=>chooseOutfit(name,color)}><b>{ico}</b>{name}</button>)}</div><b>โมเดลตัวละคร 3D จริง (CC0)</b><div className="panel-grid character-model-grid">{[['casual-walker','🧍','พลเมือง'],['hiker','🥾','นักเดินทาง'],['road-worker','🦺','เจ้าหน้าที่'],['dog-walker','🐕','สตรีท'],['cyclist','🚴','นักกีฬา'],['pit-crew','🧰','ช่างทีมแข่ง']].map(([id,icon,label])=><button key={id} className={(profile.characterAsset||'tevy/people/casual-walker-lod0.glb')===`tevy/people/${id}-lod0.glb`?'selected':''} onClick={()=>chooseCharacterAsset(`tevy/people/${id}-lod0.glb`)}><b>{icon}</b>{label}</button>)}</div><small>เลือกโมเดล rigged ที่มีโครงกระดูกและแอนิเมชันจริง • ปรับสีผิว สีผม และชุดได้ด้านล่าง</small><b>โทนสีผิว</b><div className="color-swatches">{[[0xc98f6d,'ธรรมชาติ'],[0x8d5b43,'แทน'],[0xe0b18d,'สว่าง'],[0x684331,'เข้ม']].map(([c,n])=><button key={n} title={n} style={{background:'#'+c.toString(16)}} onClick={()=>chooseCharacterColor('skinColor',c)}/>)}</div><b>สีผม</b><div className="color-swatches">{[[0x211b19,'ดำ'],[0x68452c,'น้ำตาล'],[0xb58a45,'ทอง'],[0x8a3545,'แดงไวน์'],[0x293d65,'น้ำเงิน']].map(([c,n])=><button key={n} title={n} style={{background:'#'+c.toString(16)}} onClick={()=>chooseCharacterColor('hairColor',c)}/>)}</div><b>ทรงผมและใบหน้า</b><div className="panel-grid"><button className={(profile.avatarParts?.hair||'mint-swept')==='mint-swept'?'selected':''} onClick={()=>chooseAvatarPart('hair','mint-swept')}>💠 ผมปัดเป๋สีฟ้ามิ้นต์</button><button className={profile.avatarParts?.hair==='black'?'selected':''} onClick={()=>chooseAvatarPart('hair','black')}>ผมสีดำ</button><button className={profile.avatarParts?.hair==='none'?'selected':''} onClick={()=>chooseAvatarPart('hair','none')}>ไม่ใส่ทรงผมเสริม</button><button className={profile.avatarParts?.beard!==false?'selected':''} onClick={()=>chooseAvatarPart('beard',!(profile.avatarParts?.beard!==false))}>หนวดเครา</button><button className={profile.avatarParts?.hat?'selected':''} onClick={()=>chooseAvatarPart('hat',!profile.avatarParts?.hat)}>🧢 หมวก</button></div><b>เสื้อผ้าและอุปกรณ์สวมใส่</b><div className="panel-grid"><button className={(profile.avatarParts?.jacket||'black')==='black'?'selected':''} onClick={()=>chooseAvatarPart('jacket','black')}>🧥 แจ็คเก็ตดำ</button><button className={profile.avatarParts?.jacket==='navy'?'selected':''} onClick={()=>chooseAvatarPart('jacket','navy')}>แจ็คเก็ตกรมท่า</button><button className={profile.avatarParts?.shirt==='black'?'selected':''} onClick={()=>chooseAvatarPart('shirt',profile.avatarParts?.shirt==='black'?'white':'black')}>เสื้อยืดขาว/ดำ</button><button className={profile.avatarParts?.pants==='denim'?'selected':''} onClick={()=>chooseAvatarPart('pants',profile.avatarParts?.pants==='denim'?'green':'denim')}>กางเกงเขียว/ยีนส์</button><button className={profile.avatarParts?.shoes==='black'?'selected':''} onClick={()=>chooseAvatarPart('shoes',profile.avatarParts?.shoes==='black'?'white':'black')}>รองเท้าขาว/ดำ</button><button className={profile.avatarParts?.backpack!==false?'selected':''} onClick={()=>chooseAvatarPart('backpack',!(profile.avatarParts?.backpack!==false))}>🎒 กระเป๋าเป้</button><button className={profile.avatarParts?.watch!==false?'selected':''} onClick={()=>chooseAvatarPart('watch',!(profile.avatarParts?.watch!==false))}>⌚ นาฬิกา</button><button className={profile.avatarParts?.chain!==false?'selected':''} onClick={()=>chooseAvatarPart('chain',!(profile.avatarParts?.chain!==false))}>สร้อยเลส</button><button className={profile.avatarParts?.ring!==false?'selected':''} onClick={()=>chooseAvatarPart('ring',!(profile.avatarParts?.ring!==false))}>💍 แหวน</button><button className={profile.avatarParts?.tattoo!==false?'selected':''} onClick={()=>chooseAvatarPart('tattoo',!(profile.avatarParts?.tattoo!==false))}>รอยสัก Old School</button></div><div className="free-color-customizers"><label>สีผมอิสระ<input aria-label="เลือกสีผม" type="color" value={'#'+Number(profile.hairColor??0x211b19).toString(16).padStart(6,'0')} onChange={e=>chooseCharacterColor('hairColor',parseInt(e.target.value.slice(1),16))}/></label><label>สีเสื้อผ้าอิสระ<input aria-label="เลือกสีเสื้อผ้า" type="color" value={'#'+Number(profile.outfitColor??0x315f78).toString(16).padStart(6,'0')} onChange={e=>chooseCharacterColor('outfitColor',parseInt(e.target.value.slice(1),16))}/></label><label>สีผิวอิสระ<input aria-label="เลือกสีผิว" type="color" value={'#'+Number(profile.skinColor??0xc98f6d).toString(16).padStart(6,'0')} onChange={e=>chooseCharacterColor('skinColor',parseInt(e.target.value.slice(1),16))}/></label></div></div>}
      {panel==='builder' && <div className="panel-content builder-content">
        <div className="builder-dock-head"><div><b>🛠️ SOURCE ENGINE • WORLD EDITOR</b><small>เลือกวัตถุเดิม แล้วลากแกน X / Y / Z เพื่อย้ายอย่างแม่นยำ • หมุนและปรับขนาดได้</small></div><button className="builder-dock-close" aria-label="ปิดหน้าสร้างเมือง" onClick={()=>setPanel('')}>✕</button></div><div className="builder-selection-help"><b>SOURCE-STYLE XYZ EDITOR</b><span>เลือกอาคารเดิม บ้านไทย ตึก ร้านค้า ถนน ฟุตบาท ต้นไม้ เสาไฟ และสิ่งตกแต่ง • ใช้ลูกศร X สีแดง / Y สีเขียว / Z สีน้ำเงิน เพื่อย้ายตามแกน • ลากวัตถุเพื่อย้ายบนพื้น • หมุน 360° • ปรับขนาด • ทำสำเนา • ลบเฉพาะชิ้นที่เลือก</span></div>
        <div className="builder-warning">แผนที่ที่แก้ไขบันทึกในอุปกรณ์นี้ • ปุ่มล้างจะลบเฉพาะสิ่งที่สร้างเพิ่ม ไม่ลบเมืองต้นฉบับ</div>
        <div className="builder-categories">{[["all","ทั้งหมด"],["road","ถนน/โครงสร้าง"],["home","ที่อยู่อาศัย"],["business","ร้านค้า/ตลาด"],["streetlife","ร้านริมทาง"],["civic","บริการเมือง"],["industry","อุตสาหกรรม"],["green","สวน/กีฬา"]].map(([key,label])=><button key={key} className={builderCategory===key?"selected":""} onClick={()=>setBuilderCategory(key)}>{label}</button>)}</div>
        <div className="builder-catalog">{[
          ['road','ถนนเมือง','ROAD • 18×8'],['sidewalk','ฟุตบาท/ทางเท้า','SIDEWALK • 18×3.2'],['speedbump','ลูกระนาด','SPEED TABLE • 8.2×0.72'],['bridge','สะพานข้ามคลอง','BRIDGE • 18×34'],['plaza','ลานเมือง','PLAZA • 18×18'],['parking','ลานจอดรถ','PARKING • 20×18'],['water','บ่อน้ำ/แหล่งน้ำ','WATER • 24×18'],
          ['townhouse','ตึกแถวไทย','SHOPHOUSE • 9×13'],['apartment','อพาร์ตเมนต์','RESIDENTIAL • 18×14'],['tower','อาคารสำนักงาน','TOWER • 24×20'],
          ['shop','ร้านค้าชุมชน','SHOP • 10×9'],['seven','ร้านสะดวกซื้อ 24 ชม.','CONVENIENCE • 22×16'],['bigc','ไฮเปอร์มาร์เก็ต','HYPERMARKET • 42×30'],['lotus','ซูเปอร์มาร์เก็ต','SUPERMARKET • 34×26'],
          ['goldshop','ร้านทอง','GOLD • 10×9'],['phone','ร้านซ่อมมือถือ','PHONE • 9×8'],['laundry','ร้านซักอบรีด 24 ชม.','LAUNDRY • 12×9'],['restaurant','ร้านอาหาร','FOOD • 14×12'],
          ['clothing','ร้านขายเสื้อผ้า','FASHION • 16×13'],['barber','ร้านตัดผม','BARBER • 12×11'],['gunshop','ร้านขายอาวุธ (ฉากเกม)','SPECIALTY • 14×12'],['freshmarket','ตลาดสด','FRESH MARKET • 32×28'],['foodcart','รถพ่วงขายอาหาร','STREET CART • 4.8×3.8'],
          ['factory','โรงงาน','FACTORY • 38×30'],['warehouse','คลังสินค้า','WAREHOUSE • 30×24'],['gasstation','ปั๊มน้ำมัน','SERVICE • 26×22'],['autoshop','อู่ซ่อมรถ','AUTO SERVICE • 28×22'],['spraybooth','ศูนย์พ่นสีรถ','PAINT BOOTH • 30×24'],['dealer','โชว์รูมรถ','CAR DEALER • 34×26'],['carwash','ศูนย์ล้างรถ','CAR WASH • 28×22'],
          ['hospital','โรงพยาบาล','HOSPITAL • 30×24'],['police','สถานีตำรวจ','POLICE • 22×18'],['school','โรงเรียน','SCHOOL • 34×30'],
          ['park','สวนสาธารณะ','GREEN • 22×20'],['grass','แปลงหญ้า 3 มิติ','GRASS • 12×12'],['shrub','พุ่มไม้ประดับ','SHRUB • 3D'],['playground','สนามเด็กเล่น','PLAYGROUND • 18×15'],['sport','สนามกีฬา','SPORT • 38×26'],['sportsfield','สนามกีฬา/อัฒจันทร์','STADIUM • 38×28'],['pool','สระว่ายน้ำ','POOL • 22×12'],['tree','ต้นไม้ 3 มิติ','TREE • 3D FOLIAGE'],
          ['canal','คลอง/แหล่งน้ำ','WATER • 40×16'],['streetlight','เสาไฟถนน','LIGHT • 1×1'],['fence','รั้วชุมชน','FENCE • 12×1']
        ].filter(([type])=>builderCategory==='all'||(builderCategory==='road'&&['road','sidewalk','speedbump','bridge','plaza','parking','water','canal','streetlight','fence'].includes(type))||(builderCategory==='home'&&['townhouse','apartment','tower'].includes(type))||(builderCategory==='business'&&['shop','seven','bigc','lotus','goldshop','phone','laundry','restaurant','clothing','barber','gunshop','freshmarket','gasstation','dealer'].includes(type))||(builderCategory==='streetlife'&&['foodcart','restaurant','freshmarket'].includes(type))||(builderCategory==='civic'&&['hospital','police','school'].includes(type))||(builderCategory==='industry'&&['factory','warehouse','autoshop','spraybooth','carwash'].includes(type))||(builderCategory==='green'&&['park','grass','shrub','playground','sport','sportsfield','pool','tree'].includes(type))).map(([type,label,meta])=><button key={type} className={builderType===type?'selected':''} onClick={()=>{setBuilderType(type);window.dispatchEvent(new CustomEvent('game-builder-select',{detail:{type}}));}}><span className="builder-thumb"><BuilderThumbnail type={type}/></span><span className="builder-card-copy"><b>{label}</b><small>{meta}</small></span></button>)}</div><div className="builder-inspector" aria-live="polite">
          <b>{builderSelection?builderSelection.label:'ยังไม่ได้เลือกวัตถุ'}</b>
          {builderSelection?<><small>OBJECT INSPECTOR • แก้ค่าตำแหน่งและสเกลได้โดยตรง</small><div className="builder-numeric-grid">
            {['x','y','z'].map(axis=><label key={axis}>{axis.toUpperCase()} (m)<input type="number" step="0.5" value={Number(builderSelection[axis]).toFixed(1)} onChange={e=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setPosition',axis,value:e.target.value}}))}/></label>)}
            <label>ROTATION (°)<input type="number" step="1" value={(builderSelection.rotation*180/Math.PI).toFixed(0)} onChange={e=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setRotation',value:e.target.value}}))}/></label>
            <label>SCALE (×)<input type="number" min="0.25" max="8" step="0.05" value={builderSelection.scale.toFixed(2)} onChange={e=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setScale',value:e.target.value}}))}/></label>
          </div></>:<small>แตะโมเดลเดิมในฉากเพื่อเปิดเครื่องมือแกน XYZ และแก้ค่าตัวเลขได้</small>}
        </div><div className="builder-tools"><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'rotate',delta:-Math.PI/12}}))}>↺ หมุนซ้าย 15°</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'rotate',delta:Math.PI/12}}))}>↻ หมุนขวา 15°</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'rotate90'}}))}>⤾ หมุน 90°</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'scale',delta:.1}}))}>＋ ขยาย</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'scale',delta:-.1}}))}>－ ย่อ</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'raise'}}))}>⬆️ ยกสูง 1 ม.</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'lower'}}))}>⬇️ ลดต่ำ 1 ม.</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'duplicate'}}))}>▣ ทำสำเนาอาคาร</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'reset'}}))}>⟲ รีเซ็ตขนาด/มุม</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'deselect'}}))}>ยกเลิกเลือก</button><button className={builderTopDown?'selected':''} onClick={()=>{setBuilderTopDown(true);window.dispatchEvent(new CustomEvent('game-builder-view',{detail:{topDown:true}}));}}>🗺️ มุมมองแผนที่</button><button className={!builderTopDown?'selected':''} onClick={()=>{setBuilderTopDown(false);window.dispatchEvent(new CustomEvent('game-builder-view',{detail:{topDown:false}}));}}>🎮 มุมมอง 3D</button><button onClick={()=>window.dispatchEvent(new Event('game-builder-reset-view'))}>🎯 จัดกึ่งกลางแผนที่</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'delete'}}))}>🗑️ ลบที่เลือก</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-export'))}>⬇️ ส่งออกแผนที่</button><label className='builder-import'>⬆️ นำเข้าแผนที่<input type='file' accept='application/json,.json' style={{display:'none'}} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());window.dispatchEvent(new CustomEvent('game-builder-import',{detail:data}));}catch{setHint('ไฟล์แผนที่ไม่ถูกต้อง');}e.target.value='';}}/></label><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-clear'))}>ล้างสิ่งก่อสร้างที่วาง</button></div><small>แตะวัตถุที่วางไว้เพื่อเลือก แล้วลากเพื่อย้าย • บันทึกใน Local Storage ของอุปกรณ์นี้</small></div>}
      {panel==='online' && <div className="panel-content"><div className="info-card"><b>🌐 ห้องออนไลน์ — เตรียมระบบ</b><p>ตอนนี้เกมยังเป็นโหมดผู้เล่นคนเดียว ข้อมูลตัวละครและระบบเกมบันทึกในเครื่อง ยังไม่มีเซิร์ฟเวอร์ Multiplayer ที่เชื่อมผู้เล่นจริง</p><span className="connection-state">● LOCAL MODE</span></div><p>ขั้นตอนถัดไป: เชื่อมบัญชีผู้เล่น ห้องเกม ตำแหน่งเรียลไทม์ และระบบป้องกันโกงบนเซิร์ฟเวอร์</p></div>}
      {notice&&<div className="game-notice">{notice}<button onClick={()=>setNotice('')}>ตกลง</button></div>}
    </section>}

  </main>;
}

createRoot(document.getElementById('root')).render(<Game />);
,name:'ร้านซ่อมโทรศัพท์',kind:'retail'}
  ];
  const district=position.z<-600?'นิคมอุตสาหกรรม':position.z<-245?'เขตถนนสายหลัก 1006':position.z<735?'เคหะบางพลีและเมืองใหม่':position.z<1450?'ชุมชนฝั่งใต้คลองบางปู':'เขตชานเมือง';
  return <div className="district-plan">
    <div className="district-plan-header">
      <b>แผนที่เมืองเชื่อมต่อ • เคหะบางพลี – บางเสาธง</b>
      <small>แผนที่อ้างอิงพิกัดโลกในเกมเดียวกัน • ทิศเหนืออยู่ด้านบน • แสดงตำแหน่งผู้เล่นแบบเรียลไทม์</small>
    </div>
    <div className="map-live-readout"><span><i className="map-live-dot"/> ตำแหน่งปัจจุบัน</span><b>{district}</b><small>X {position.x.toFixed(1)} • Z {position.z.toFixed(1)}</small></div>
    <svg className="district-plan-svg live-city-map" viewBox="0 0 1000 1200" role="img" aria-label="แผนที่เมืองทั้งผืน มีถนน 1006 ถนน 3268 คลองบางปู เขตโรงงาน เขตเคหะ และตำแหน่งผู้เล่น">
      <defs>
        <pattern id="live-map-ground" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#777b7e"/><path d="M0 8L26 2M3 26L19 0" stroke="#aeb2b4" strokeWidth="1" opacity=".28"/></pattern>
        <pattern id="live-map-industrial" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#62676b"/><path d="M0 4H18M0 12H18" stroke="#aeb3b6" strokeWidth="2"/></pattern>
        <filter id="live-player-glow"><feGaussianBlur stdDeviation="5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="1000" height="1200" fill="url(#live-map-ground)"/>
      <rect x="0" y={mapY(-950)} width="1000" height={mapY(-245)-mapY(-950)} fill="#aeb2b4" opacity=".16"/>
      <rect x="0" y={mapY(-910)} width="1000" height={mapY(-650)-mapY(-910)} fill="url(#live-map-industrial)" opacity=".76"/>
      {Array.from({length:7},(_,row)=>Array.from({length:12},(_,col)=><rect key={'factory-'+row+'-'+col} x={mapX(-680+col*115)} y={mapY(-175-row*65)} width="39" height="22" rx="2" fill="#9da2a5" stroke="#d9dcdd" strokeWidth="1.5"/>))}
      {horizontalRoads.map((z,i)=><g key={'hr-'+i}><rect x="0" y={mapY(z)-3.4} width="1000" height="6.8" fill="#343d40"/><path d={'M0 '+mapY(z)+'H1000'} stroke="#c9c9b9" strokeWidth=".8" strokeDasharray="12 12"/></g>)}
      {verticalRoads.map((x,i)=><g key={'vr-'+i}><rect x={mapX(x)-2.8} y="0" width="5.6" height="1200" fill="#343d40"/><path d={'M'+mapX(x)+' 0V1200'} stroke="#b9b9aa" strokeWidth=".7" strokeDasharray="9 12"/></g>)}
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
      <path d={'M0 '+mapY(-245)+'H1000'} stroke="#858d92" strokeWidth="18" fill="none"/>
      <path d={'M0 '+mapY(-245)+'H1000'} stroke="#c4c9cb" strokeWidth="1.8" fill="none"/>
      <text x="500" y={mapY(-245)-10} fill="#e7ffff" fontSize="14" fontWeight="bold" textAnchor="middle">คลองหัวเกลือ • คลองด้านเหนือ</text>
      <path d={'M0 '+mapY(735)+'H1000'} stroke="#858d92" strokeWidth="24" fill="none"/>
      <path d={'M0 '+mapY(735)+'H1000'} stroke="#c4c9cb" strokeWidth="2" fill="none"/>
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
      <g opacity=".65">
        {[-720,-540,-360,-180,0,180,360,540,720].map((x,i)=><rect key={'bridge-'+i} x={mapX(x)-4} y={mapY(735)-15} width="8" height="30" fill="#d1d6c9" stroke="#27343a" strokeWidth="1"/>)}
      </g>
      <g opacity=".34">
        {Array.from({length:7},(_,row)=>Array.from({length:20},(_,col)=><rect key={'house-'+row+'-'+col} x={mapX(-690+col*70)} y={mapY(45+row*100)-13} width="21" height="24" rx="2" fill="#b5b9bb" stroke="#e5e7e8" strokeWidth="1"/>))}
        {Array.from({length:4},(_,row)=>Array.from({length:12},(_,col)=><rect key={'south-'+row+'-'+col} x={mapX(-450+col*82)} y={mapY(915+row*130)-11} width="20" height="20" rx="2" fill="#c5b69a" stroke="#e9d7b7" strokeWidth="1"/>))}
      </g>
      {landmarks.map((item,i)=><g key={'landmark-'+i} transform={'translate('+mapX(item.x)+' '+mapY(item.z)+')'}>
        <circle r="10" fill={item.kind==='retail'?'#1d8e63':'#b27a32'} stroke="#fff4d2" strokeWidth="2"/>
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
    </svg>
    <div className="district-plan-legend"><span><i className="legend-player"/> ผู้เล่น</span><span>🟢 7-Eleven / Big C / Lotus’s</span><span>🟠 สนามกีฬา / โรงเรียน / ตลาด / สถานีตำรวจ</span><span>🟦 คลองและสะพาน</span><span>⬛ ถนนหลักและถนนซอย</span></div>
  </div>;
}
function WeaponGlyph({type='pistol'}){const common={fill:'none',stroke:'currentColor',strokeWidth:2.4,strokeLinecap:'round',strokeLinejoin:'round'};return <svg className={'weapon-glyph weapon-glyph-'+type} viewBox="0 0 120 54" aria-hidden="true">{type==='fist'?<g {...common}><path d="M26 32 30 18q2-6 7-2l3 8 2-14q1-6 7-4l2 18 3-13q2-5 7-2l1 17 4-8q4-5 8 0l-2 18q-2 14-16 17H45q-13-2-19-13Z" fill="#d8a47c" stroke="#f1d1b1"/><path d="M31 31h33"/></g>:type==='bat'?<g {...common}><path d="M20 40 82 10q7-3 11 4l-62 31q-7 3-11-5Z" fill="#b98550" stroke="#e5c08d"/><path d="m18 39-7 4 5 8 8-4" fill="#333"/></g>:<g {...common}><path d="M12 22h73l8 7H50l-5 8H33l3-8H12Z" fill="#34414a" stroke="#b7c2c6"/><path d="M45 37h17l-5 13H43Z" fill="#6a4935" stroke="#b7a08a"/><path d="M81 22V15h10v7M18 22v-5h9v5"/><path d="M54 20h19" stroke="#d8b46b"/> {type==='rifle'||type==='smg'?<><path d="M85 25h25v4H85M94 29v7h-8v-7"/><path d="M25 17h48"/></>:type==='shotgun'?<><path d="M84 21h29v5H84M92 26v10h-7V26"/><path d="M20 19h62"/></>:<path d="M81 23h21v4H81"/>}</g>}</svg>;}
function Game() {
  const mountRef = useRef(null);
  const [hint, setHint] = useState('ยินดีต้อนรับสู่ประเทศไทย');
  const [speed, setSpeed] = useState(false);
  const [driving, setDriving] = useState(false);
  const [panel, setPanel] = useState('');
  const [profile, setProfile] = useState(() => {
    const defaults={cash:5000,level:1,xp:0,job:'อิสระ',home:'ยังไม่มีบ้าน',outfit:'ชุดพลเมือง',outfitColor:0x39434d,skinColor:0xc98f6d,hairColor:0x211b19,completed:0};
    try { return {...defaults,...JSON.parse(localStorage.getItem('arty-world-profile')||'{}')}; }
    catch { return defaults; }
  });
  const [activeMission, setActiveMission] = useState('');
  const [notice, setNotice] = useState('');
  const [rainMode, setRainMode] = useState(false);
  const [playerMapPosition,setPlayerMapPosition]=useState({x:-9,z:18,yaw:0});
  const [wantedState,setWantedState]=useState({level:0,zone:null,police:[],escaped:false});
  const [cameraHeading,setCameraHeading]=useState(0);
  const [cameraTurnDirection,setCameraTurnDirection]=useState('none');
  const [analogStick,setAnalogStick]=useState({x:0,y:0});
  const analogPointer=useRef(null);
  const [weaponWheelOpen,setWeaponWheelOpen]=useState(false);
  const [selectedWeapon,setSelectedWeapon]=useState('unarmed');
  const weaponCatalog=[{id:'unarmed',name:'มือเปล่า',icon:'fist',ammo:'-'},{id:'pistol',name:'ปืนพก',icon:'pistol',ammo:'20 / 80'},{id:'smg',name:'ปืนกลมือ',icon:'smg',ammo:'30 / 120'},{id:'rifle',name:'ปืนไรเฟิล',icon:'rifle',ammo:'30 / 180'},{id:'shotgun',name:'ลูกซอง',icon:'shotgun',ammo:'8 / 32'},{id:'bat',name:'ไม้เบสบอล',icon:'bat',ammo:'-'}];
  const activeWeapon=weaponCatalog.find(w=>w.id===selectedWeapon)||weaponCatalog[0];
  useEffect(()=>{
    const onMap=e=>{const d=e.detail||{};setPlayerMapPosition({x:Number(d.x)||0,z:Number(d.z)||0,yaw:Number(d.yaw)||0});};
    const onHeading=e=>{const d=e.detail||{};setCameraHeading(Number(d.yaw)||0);if(d.direction&&d.direction!=='none')setCameraTurnDirection(d.direction);};
    const onWanted=e=>{const d=e.detail||{};setWantedState({level:Math.max(0,Math.min(5,Number(d.level)||0)),zone:d.zone||null,police:Array.isArray(d.police)?d.police:[],escaped:!!d.escaped});};
    window.addEventListener('game-map-position',onMap);
    window.addEventListener('game-wanted-state',onWanted);
    window.addEventListener('game-camera-heading',onHeading);
    return()=>{window.removeEventListener('game-wanted-state',onWanted);window.removeEventListener('game-map-position',onMap);window.removeEventListener('game-camera-heading',onHeading);};
  },[]);
  const [builderType,setBuilderType]=useState('shop');
  const [builderTopDown,setBuilderTopDown]=useState(false);
  const [builderCategory,setBuilderCategory]=useState('all');
  const [builderSelection,setBuilderSelection]=useState(null);
  useEffect(()=>{const onSelection=e=>setBuilderSelection(e.detail||null);window.addEventListener('game-builder-selection',onSelection);return()=>window.removeEventListener('game-builder-selection',onSelection);},[]);
  const [animationLibrary,setAnimationLibrary]=useState([]);
  const [selectedAnimation,setSelectedAnimation]=useState('');
  const [adminClock,setAdminClock]=useState(()=>{try{return JSON.parse(localStorage.getItem('arty-world-admin-clock')||'{"enabled":false,"hours":12}');}catch{return {enabled:false,hours:12};}});
  const isGameAdmin=profile.role==='admin'||profile.isAdmin===true;
  useEffect(()=>{try{localStorage.setItem('arty-world-admin-clock',JSON.stringify(adminClock));}catch{}window.__artyAdminClock=adminClock;},[adminClock]);
  const [graphicsMode,setGraphicsMode]=useState(()=>{try{return localStorage.getItem('arty-world-graphics')||'high';}catch{return 'high';}});
  useEffect(()=>{try{localStorage.setItem('arty-world-graphics',graphicsMode);}catch{}window.__artyGraphicsMode=graphicsMode;window.dispatchEvent(new CustomEvent('game-graphics-change',{detail:{mode:graphicsMode}}));},[graphicsMode]);
  useEffect(() => { try { localStorage.setItem('arty-world-profile', JSON.stringify(profile)); } catch {} window.__artyProfile=profile; window.dispatchEvent(new CustomEvent('game-profile-change',{detail:profile})); }, [profile]);
  const changeProfile = patch => setProfile(p => ({...p,...patch}));
  const chooseJob = job => { changeProfile({job}); setNotice('รับอาชีพ '+job+' แล้ว'); };
  const buyHome = (name,cost) => { if(profile.cash<cost){setNotice('เงินไม่เพียงพอ');return;} changeProfile({cash:profile.cash-cost,home:name});setNotice('ซื้อ '+name+' สำเร็จ'); };
  const chooseOutfit = (outfit,color) => { changeProfile({outfit,outfitColor:color,characterAsset:''});window.dispatchEvent(new CustomEvent('game-change-outfit',{detail:{outfit,color}}));setNotice('เปลี่ยนเป็น '+outfit+' แล้ว'); };
  const chooseCharacterAsset=asset=>{changeProfile({characterAsset:asset});window.dispatchEvent(new CustomEvent('game-profile-change',{detail:{...profile,characterAsset:asset}}));setNotice('เปลี่ยนโมเดลตัวละครแล้ว');};
  const chooseCharacterColor=(kind,color)=>{changeProfile({[kind]:color});window.dispatchEvent(new CustomEvent('game-change-character',{detail:{[kind]:color}}));setNotice('บันทึกการปรับแต่งตัวละครแล้ว');};
  const chooseAvatarPart=(key,value)=>{const avatarParts={...(profile.avatarParts||{}),[key]:value};changeProfile({avatarParts});window.dispatchEvent(new CustomEvent('game-avatar-customize',{detail:avatarParts}));setNotice('ปรับแต่งตัวละครแล้ว');};
  const startMission = (name,x,z) => { setActiveMission(name);window.dispatchEvent(new CustomEvent('game-start-mission',{detail:{name,x,z}}));setPanel('');setNotice('รับภารกิจแล้ว: '+name+' • ไปยังจุดหมายบนแผนที่'); };
  useEffect(()=>{const arrived=()=>{setActiveMission('');setProfile(p=>({...p,cash:p.cash+750,xp:p.xp+100,completed:p.completed+1}));setNotice('ถึงจุดหมายแล้ว! ภารกิจสำเร็จ รับ ฿750 และ 100 XP');};window.addEventListener('game-mission-arrived',arrived);return()=>window.removeEventListener('game-mission-arrived',arrived);},[]);
  useEffect(()=>{const ready=e=>{const items=e.detail?.items||[];setAnimationLibrary(items);setSelectedAnimation(current=>current||items[0]?.key||'');};window.addEventListener('game-animation-library-ready',ready);if(Array.isArray(window.__artyAnimationLibrary))ready({detail:{items:window.__artyAnimationLibrary}});return()=>window.removeEventListener('game-animation-library-ready',ready);},[]);
  const playSelectedAnimation=()=>{if(!selectedAnimation)return;window.dispatchEvent(new CustomEvent('game-play-animation',{detail:{key:selectedAnimation,once:true}}));setNotice('เล่นท่าทางแอนิเมชันแล้ว');};

  const drivingRef = useRef(false);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const input = useRef({ forward: false, back: false, left: false, right: false, sprint: false, gas: false, brake: false, jump: false });
  const touch = useRef({ x: 0, y: 0, active: false });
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
      const diagnostic = ['Arty World Crime Online startup error', message, String(stack || '').slice(0, 3500), 'User agent: ' + navigator.userAgent, 'Viewport: ' + window.innerWidth + 'x' + window.innerHeight].filter(Boolean).join('\n');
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
    const mobileQuality = window.matchMedia('(max-width: 760px)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
    const memoryGB = navigator.deviceMemory || 4;
    const cpuCores = navigator.hardwareConcurrency || 4;
    // navigator.deviceMemory is a coarse browser estimate (commonly 2/4/8 GB), not an exact RAM reading.
    // Keep 2 GB devices conservative; 3–4 GB use balanced defaults; 6–8 GB may use high quality.
    const lowEndDevice = mobileQuality && (memoryGB <= 2 || cpuCores <= 2);
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !lowEndDevice, alpha: false, powerPreference: mobileQuality ? 'low-power' : 'high-performance', failIfMajorPerformanceCaveat: false });
    } catch (error) {
      const fallback=document.createElement('div');fallback.className='game-runtime-error';fallback.textContent='เปิดระบบกราฟิก 3D ไม่สำเร็จ: '+String(error?.message||error).slice(0,180)+' • กรุณาเปิด Hardware Acceleration และลองใช้ Chrome รุ่นล่าสุด';host.appendChild(fallback);return ()=>{if(host.contains(fallback))host.removeChild(fallback);};
    }
    // Bound the initial GPU workload: the legacy scene contains 10k+ meshes and can exhaust mobile/driver contexts.
    const safePixelRatio=Math.min(window.devicePixelRatio||1,mobileQuality?(lowEndDevice?0.58:0.72):1.15);
    renderer.setPixelRatio(safePixelRatio);
    renderer.setSize(host.clientWidth||window.innerWidth||1, host.clientHeight||window.innerHeight||1);
    // Avoid synchronous shadow-map allocation for the very dense procedural scene; keep baked/contact shading and all material detail.
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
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
    sun.shadow.camera.left = -75; sun.shadow.camera.right = 75;
    sun.shadow.camera.top = 75; sun.shadow.camera.bottom = -75;
    sun.shadow.bias = -0.00018; sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 3; scene.add(sun);

    const detectedGraphicsTier = memoryGB <= 2 || cpuCores <= 2 ? 'low' : (memoryGB >= 8 && cpuCores >= 6 ? 'high' : 'balanced');
    const graphicsProfiles = {
      low: {pixelRatio: mobileQuality ? 0.72 : 1.0, shadows: false, shadowSize: 512, fog: 0.00078},
      balanced: {pixelRatio: mobileQuality ? 0.98 : 1.35, shadows: !mobileQuality, shadowSize: mobileQuality ? 768 : 1536, fog: 0.00058},
      high: {pixelRatio: mobileQuality ? 1.15 : 1.8, shadows: true, shadowSize: mobileQuality ? 1024 : 2048, fog: 0.00046}
    };
    let activeGraphicsTier = 'balanced';
    const applyGraphicsMode = mode => {
      let tier = mode === 'auto' ? detectedGraphicsTier : mode;
      // A manual setting cannot force unsafe high quality on very constrained phones.
      if ((memoryGB <= 2 || cpuCores <= 2) && tier !== 'low') tier = 'low';
      else if (mobileQuality && tier === 'high') tier = 'balanced';
      else if (memoryGB <= 4 && tier === 'high') tier = 'balanced';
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
    const adaptivePixelFloor = mobileQuality ? 0.58 : 0.85;
    const adaptivePixelCeiling = () => Math.min(window.devicePixelRatio || 1, graphicsProfiles[activeGraphicsTier].pixelRatio);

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
    const building = (x,z,w,d,h,color,roof=0x984b36) => {
      if(!isBuildingSiteClear(x,z,w,d,3))return null;
      buildingBlockers.push([x,z,w+1.5,d+1.5]);
      if(mobileQuality){
        const wall=new THREE.MeshStandardMaterial({color,map:facadeMap,normalMap:facadeNormal,normalScale:new THREE.Vector2(mobileQuality ? 0.10 : 0.18,mobileQuality?.10:.18),roughness:.94}),cap=mat(roof,.88),trim=mat(0xe7dfd0,.72),glass=new THREE.MeshStandardMaterial({color:0x36596a,roughness:.24,metalness:.12,emissive:0x9a6338,emissiveIntensity:.22});
        const shell=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,activeGraphicsTier==='high'?10:8,.16),wall);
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
      const wall=new THREE.MeshStandardMaterial({color,map:facadeMap,normalMap:facadeNormal,normalScale:new THREE.Vector2(.2,.2),roughness:.94}), trim=mat(0xe7ddc8,0.78), glass=new THREE.MeshPhysicalMaterial({color:0x29485a,roughness:0.16,metalness:0.28,clearcoat:.72,emissive:0x9a6338,emissiveIntensity:.2}), wood=mat(0x69452d,0.82);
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
      const detailFloors=Math.min(Math.max(2,Math.floor(h/2.8)),mobileQuality?3:7);
      const pipeMat=mat(0x777e7e,.82),slabMat=mat(0xc4beb1,.9),sideGlass=new THREE.MeshStandardMaterial({color:0x3a5965,roughness:.32,metalness:.08});
      for(let floor=1;floor<detailFloors;floor++){
        const y=floor*2.8;
        box(w+.28,.10,.12,slabMat,x,y,z-d/2-.08,false);
        if(!mobileQuality){
          box(.12,.10,d+.18,slabMat,x-w/2-.08,y,z,false);
          box(.12,.10,d+.18,slabMat,x+w/2+.08,y,z,false);
        }
      }
      for(const side of [-1,1]){
        const px=x+side*(w/2-.65);
        box(.12,h-.5,.14,pipeMat,px,h/2,z-d/2-.16,false);
        if(!mobileQuality){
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
      if(!mobileQuality){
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
    // Rain reveals low-cost puddle reflections and a darker wet asphalt response.
    const puddleMaterial=new THREE.MeshPhysicalMaterial({color:0x344c5b,roughness:.12,metalness:.38,clearcoat:1,clearcoatRoughness:.06,transparent:true,opacity:.38,depthWrite:false});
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
    const busStop=(x,z,rotation=0)=>{
      const shelter=new THREE.Group(),steel=mat(0x46535b,.55,.38),roof=mat(0x315d70,.38,.28),glass=new THREE.MeshPhysicalMaterial({color:0x9cc5d0,transparent:true,opacity:.32,roughness:.2});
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
    const vehicle=(x,z,color=0xe6e6e0,rotation=0)=>{
      const car=new THREE.Group();
      const rollingWheels=[];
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
          const lamp=new THREE.Mesh(new THREE.BoxGeometry(.42,.22,.07),new THREE.MeshStandardMaterial({color:zf>0?0xfff0ce:0xd43b32,emissive:zf>0?0xffd58a:0x7a1010,emissiveIntensity:zf>0?1.35:1.05}));lamp.position.set(xh,.82,zf+(zf>0?.04:-.04));car.add(lamp);
        }
      }
      const grille=new THREE.Mesh(new THREE.BoxGeometry(.72,.28,.055),chrome);grille.position.set(0,.68,2.13);car.add(grille);
      for(const sx of [-1,1]){
        const mirror=new THREE.Mesh(new THREE.BoxGeometry(.22,.16,.3),paint);mirror.position.set(sx*.95,1.35,.55);car.add(mirror);
        for(const wz of [-1.35,1.35]){
          const tire=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.24,18),mat(0x17191b));tire.rotation.z=Math.PI/2;tire.position.set(sx*1.02,.38,wz);tire.castShadow=true;car.add(tire);rollingWheels.push(tire);
          const rim=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.255,16),chrome);rim.rotation.z=Math.PI/2;rim.position.set(sx*1.02,.38,wz);car.add(rim);
        }
      }
      const plate=new THREE.Mesh(new THREE.BoxGeometry(.62,.2,.035),mat(0xe9e8dc));plate.position.set(0,.56,2.17);car.add(plate);
      car.position.set(x,0,z);car.rotation.y=rotation;car.userData.wheels=rollingWheels;scene.add(car);return car;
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
      patrol.userData={...(patrol.userData||{}),vehicleType:"thai-police-patrol"};
      return patrol;
    };
    // Detailed Thai single-cab pickup truck: separate cabin, cargo bed, wheel arches and lamps.
    const pickupVehicle=(x,z,color=0xd8d8d2,rotation=0)=>{
      const truck=new THREE.Group();
      const paint=new THREE.MeshPhysicalMaterial({color,roughness:.32,metalness:.28,clearcoat:.9,clearcoatRoughness:.18});
      const glass=new THREE.MeshPhysicalMaterial({color:0x203b4a,roughness:.14,metalness:.18,clearcoat:.95});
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
      truck.position.set(x,0,z);truck.rotation.y=rotation;scene.add(truck);return truck;
    };
    for(let i=0;i<(mobileQuality?5:15);i++){
      const z=-125+i*18;
      const car=i===2?policeVehicle(i%2?-5.1:5.1,z,i%2?0:Math.PI):(i%4===1||i%4===3)?pickupVehicle(i%2?-5.1:5.1,z,[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5],i%2?0:Math.PI):vehicle(i%2?-5.1:5.1,z,[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5],i%2?0:Math.PI);
      traffic.push({mesh:car,kind:i===2?'police':(i%4===1||i%4===3)?'pickup':'sedan',direction:i%2?1:-1,speed:2.2+(i%3)*.45,axis:'z',min:-125,max:125});
    }
    // Light ambient traffic on outer arterial roads, with independent district routes.
    const outerTrafficCount=mobileQuality?4:10;
    for(let i=0;i<outerTrafficCount;i++){
      const route=i%5,lane=route===0?-750:route===1?750:route===2?-900:route===3?900:0;
      const x=-760+(i%5)*340,z=lane+(i%2?5:-5);
      const car=vehicle(x,z,[0xe2e2dc,0x2d6591,0x9d4238,0x252b31,0xc6a64f][i%5],Math.PI/2);
      traffic.push({mesh:car,kind:'sedan',direction:i%2?1:-1,speed:4.5+(i%3)*.7,axis:'x',min:-1180,max:1180});
    }
    const pedestrians=[];
    // Gunshots / dispatches create a short-lived threat stimulus for nearby civilians.
    const onCrowdGunshot=e=>{const d=e.detail||{};const pos=Array.isArray(d.position)?d.position:[player.position.x,0,player.position.z];window.__artyNpcThreat={x:Number(pos[0])||0,z:Number(pos[2])||0,until:performance.now()+8500,kind:'gunfire'};};
    const onCrowdDispatch=e=>{const z=e.detail?.zone;if(z)window.__artyNpcThreat={x:z.x,z:z.z,until:performance.now()+11000,kind:'police'};};
    window.addEventListener('game-player-fire',onCrowdGunshot);
    window.addEventListener('game-police-dispatch',onCrowdDispatch);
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
      pedestrians.push({mesh:npc,legs,arms,torso,head,originX:x,originZ:z,phase:Math.random()*Math.PI*2,radius:3+Math.random()*5,lookPhase:Math.random()*Math.PI*2});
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
    const bodyMat=new THREE.MeshPhysicalMaterial({color:0x171b20,roughness:.58,metalness:.08,clearcoat:.2,clearcoatRoughness:.38});
    const onOutfitChange=e=>bodyMat.color.setHex(e.detail.color);
    const onCharacterChange=e=>{const d=e.detail||{};if(d.skinColor!==undefined)skinMat.color.setHex(d.skinColor);if(d.hairColor!==undefined)hairMat.color.setHex(d.hairColor);if(d.outfitColor!==undefined)bodyMat.color.setHex(d.outfitColor);};
    window.addEventListener('game-change-outfit',onOutfitChange);
    window.addEventListener('game-change-character',onCharacterChange);
    const skinMat=new THREE.MeshPhysicalMaterial({color:0xc98f72,roughness:.68,metalness:0,clearcoat:.06,clearcoatRoughness:.72});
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
    const shirtMat=new THREE.MeshPhysicalMaterial({color:0xe9e9e4,roughness:.82});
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
    const backpack=new THREE.Mesh(new RoundedBoxGeometry(.58,.34,.29,7,.09),duffelMat);backpack.position.set(-.38,1.16,-.18);backpack.rotation.z=-.12;backpack.castShadow=true;player.add(backpack);
    const bagEnd=new THREE.Mesh(new THREE.CylinderGeometry(.145,.145,.04,24),mat(0x353a40,.62));bagEnd.rotation.z=Math.PI/2;bagEnd.position.set(-.68,1.16,-.18);player.add(bagEnd);
    const bagHandle=new THREE.Mesh(new THREE.TorusGeometry(.13,.022,8,20,Math.PI),mat(0x9aa2a4,.48,.35));bagHandle.rotation.z=Math.PI;bagHandle.position.set(-.38,1.37,-.18);player.add(bagHandle);
    for(const x of [-.22,.22]){const strap=new THREE.Mesh(new RoundedBoxGeometry(.045,.64,.055,4,.018),mat(0x292e33,.8));strap.position.set(x,1.43,-.19);strap.rotation.z=x*.18;player.add(strap);}
    player.position.set(0,0,8);

    // Detailed Thai street motorcycle with visible engine, exhaust, suspension and road equipment.
    const motorcycle=new THREE.Group();
    const bikeFrame=mat(0xc52f2f,.4,.32),bikeBlack=mat(0x20252a,.76,.08),bikeMetal=mat(0x89969d,.3,.76);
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
    motorcycle.position.set(2,0,8);scene.add(motorcycle);
    // Character showcase disabled while city environment is being polished.
    const driveCar=vehicle(-5.1,8,0xd8d9d5,0);driveCar.userData.vehicleType='player-sedan';
    let bikeVelocity=0,bikeSteer=0,carVelocity=0,carSteer=0,activeVehicle='bike';
    let jumpVelocity=0,isGrounded=true;

    // Optional production GLB asset pipeline. Procedural models remain as fallbacks
    // until licensed high-detail assets are added under public/assets/models/.
    const modelLoader=new GLTFLoader();
    const modelAsset=path=>`${import.meta.env.BASE_URL}${String(path).split('/').filter(Boolean).join('/')}`;
    const modelMixers=[];
    // Track every bundled GLB request so failures are visible in diagnostics.
    const assetLoadStats={requested:0,loaded:0,failed:0,active:0,errors:[]};
    const assetLoadLabel=path=>String(path).split('/').pop()||String(path);
    const loadTrackedModel=(path,onLoaded)=>{
      assetLoadStats.requested++;assetLoadStats.active++;
      modelLoader.load(path,gltf=>{
        assetLoadStats.active=Math.max(0,assetLoadStats.active-1);assetLoadStats.loaded++;
        try{onLoaded(gltf);}catch(error){assetLoadStats.failed++;assetLoadStats.errors.push(assetLoadLabel(path)+': '+(error?.message||'setup failed'));console.error('GLB setup failed:',path,error);}
      },event=>{
        if(event.lengthComputable)assetLoadStats.progress={file:assetLoadLabel(path),loaded:event.loaded,total:event.total};
      },error=>{
        assetLoadStats.active=Math.max(0,assetLoadStats.active-1);assetLoadStats.failed++;
        assetLoadStats.errors.push(assetLoadLabel(path)+': '+(error?.message||'load failed'));
        console.warn('GLB load failed:',path,error);
      });
    };
    const playerAnimation={actions:{},active:null};
    const switchPlayerAnimation=name=>{const next=playerAnimation.actions[name]||playerAnimation.actions.idle;if(!next||next===playerAnimation.active)return;next.reset().fadeIn(.22).play();playerAnimation.active?.fadeOut(.22);playerAnimation.active=next;};
    const assetLodMeshes=[];
    const builderModelTemplates=Object.create(null);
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
    // Skip HEAD preflight: some static hosts reject HEAD while serving GLB GETs.
    const loadOptionalModel=(path,onLoaded)=>loadTrackedModel(path,onLoaded);
    // Rigged player hero: use the verified CC0 Tevy humanoid skeleton and its
    // animation clips instead of the old rigid capsule mannequin.
    let heroModel=null,heroLookGroup=null,heroLookOptions={hair:'mint-swept',beard:true,backpack:true,hat:false,jacket:'black',shirt:'white',pants:'green',shoes:'white',watch:true,chain:true,ring:true,tattoo:true};
    const heroMaterialColor=(material,color)=>{if(material?.color)material.color.setHex(color);};
    const applyHeroLook=(options={})=>{
      heroLookOptions={...heroLookOptions,...options};
      if(!heroModel)return;
      const palette={jacket:heroLookOptions.jacket==='navy'?0x26394b:0x171b20,shirt:heroLookOptions.shirt==='black'?0x22252a:0xf3f2ed,pants:heroLookOptions.pants==='denim'?0x263d58:heroLookOptions.pants==='black'?0x24272a:0x47733c,shoes:heroLookOptions.shoes==='black'?0x24272a:0xf5f5f1,hair:heroLookOptions.hair==='black'?0x20242a:0x73e4d0};
      heroModel.traverse(node=>{
        if(!node.isMesh||!node.material)return;
        const box=new THREE.Box3().setFromObject(node),center=box.getCenter(new THREE.Vector3()),height=box.max.y-box.min.y;
        const key=(node.name+' '+(Array.isArray(node.material)?node.material.map(m=>m.name).join(' '):node.material.name||'')).toLowerCase();
        const mats=Array.isArray(node.material)?node.material:[node.material];
        mats.forEach(material=>{
          if(/skin|face|body|head|hand|eye|mouth/.test(key))return;
          if(/hair/.test(key)){heroMaterialColor(material,palette.hair);return;}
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
      if(heroLookGroup){heroModel.remove(heroLookGroup);heroLookGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});}
      heroLookGroup=new THREE.Group();heroLookGroup.name='ArtyHeroModularAccessories';heroModel.add(heroLookGroup);
      const accessory=(geometry,color,metalness=0,roughness=.55)=>{const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,metalness,roughness}));mesh.castShadow=!mobileQuality;mesh.receiveShadow=true;heroLookGroup.add(mesh);return mesh;};
      // Coordinates are fitted to the 1.84 m hero rig; all pieces follow the
      // animated character root and can be toggled independently in wardrobe.
      if(heroLookOptions.hair!=='none'){
        const hair=accessory(new THREE.SphereGeometry(.145,24,16,0,Math.PI*2,0,Math.PI*.62),palette.hair);
        hair.scale.set(1.12,.82,1.08);hair.position.set(0,1.72,-.005);
        const fringe=accessory(new RoundedBoxGeometry(.19,.075,.13,5,.035),palette.hair);
        fringe.position.set(-.075,1.69,.105);fringe.rotation.z=-.28;fringe.rotation.x=-.12;
      }
      if(heroLookOptions.beard){
        const stubble=accessory(new THREE.SphereGeometry(.074,18,12,0,Math.PI*2,Math.PI*.18,Math.PI*.34),0x465052);
        stubble.scale.set(1.15,.72,.62);stubble.position.set(0,1.535,.145);
      }
      if(heroLookOptions.backpack){
        const bag=accessory(new RoundedBoxGeometry(.31,.39,.16,7,.055),0x15191e,.12,.76);
        bag.position.set(0,1.04,-.19);bag.rotation.x=-.06;
        for(const x of [-.13,.13]){const strap=accessory(new RoundedBoxGeometry(.035,.48,.035,4,.012),0x292f35);strap.position.set(x,1.16,-.105);strap.rotation.z=x*.18;}
      }
      if(heroLookOptions.hat){
        const cap=accessory(new THREE.SphereGeometry(.16,20,12,0,Math.PI*2,0,Math.PI*.5),0x202832);
        cap.scale.set(1.1,.62,1.06);cap.position.set(0,1.79,0);
        const brim=accessory(new THREE.CylinderGeometry(.15,.15,.025,24),0x151b22);brim.scale.set(1,.35,.8);brim.position.set(0,1.76,.035);
      }
      if(heroLookOptions.chain){
        const chain=accessory(new THREE.TorusGeometry(.105,.009,8,32),0xd8b55b,.86,.25);
        chain.rotation.x=Math.PI/2;chain.position.set(0,1.385,.105);
      }
      if(heroLookOptions.watch){
        const watch=accessory(new THREE.TorusGeometry(.047,.012,8,20),0xd7ad45,.9,.2);
        watch.rotation.y=Math.PI/2;watch.position.set(-.36,.91,.015);
        const face=accessory(new THREE.CylinderGeometry(.035,.035,.018,20),0xe5c36a,.85,.22);
        face.rotation.z=Math.PI/2;face.position.set(-.36,.91,.015);
      }
      if(heroLookOptions.ring){
        const ring=accessory(new THREE.TorusGeometry(.018,.006,7,16),0xd6d7da,.82,.2);
        ring.position.set(.39,.9,.055);ring.rotation.x=Math.PI/2;
      }
      if(heroLookOptions.tattoo){
        const ink=0x243b52;
        for(let i=0;i<4;i++){
          const mark=accessory(new THREE.TorusGeometry(.055+i*.006,.004,5,20,.95*Math.PI),ink);
          mark.position.set(-.37,.99-i*.035,.02);mark.rotation.set(Math.PI/2,0,.35+i*.18);
        }
        const neckMark=accessory(new THREE.TorusGeometry(.064,.004,5,20,Math.PI*1.25),ink);
        neckMark.rotation.x=Math.PI/2;neckMark.position.set(0,1.48,.105);
      }
    };
    const onAvatarCustomize=e=>applyHeroLook(e.detail||{});window.addEventListener('game-avatar-customize',onAvatarCustomize);
    loadOptionalModel(modelAsset('assets/models/tevy/people/casual-walker-lod0.glb'),gltf=>{
      const model=prepareModel(gltf.scene,{height:1.84});
      model.name='ArtyMintRiggedHero';
      model.traverse(node=>{
        if(node.isMesh){node.castShadow=!mobileQuality;node.receiveShadow=true;}
      });
      // Retire the rigid procedural mannequin only after the rigged GLB is ready.
      player.children.forEach(child=>{child.visible=false;});
      heroModel=model;player.add(heroModel);applyHeroLook(window.__artyProfile?.avatarParts||{});
      if(gltf.animations?.length){
        const mixer=new THREE.AnimationMixer(heroModel);modelMixers.push(mixer);
        const clips=gltf.animations;
        const pick=(pattern,fallback=clips[0])=>clips.find(clip=>pattern.test(clip.name))||fallback;
        const idle=pick(/idle|stand|breath/i),walk=pick(/walk|locomotion/i,idle),run=pick(/run|sprint/i,walk),jump=pick(/jump/i,idle),ride=pick(/ride|motorcycle|drive/i,idle);
        playerAnimation.actions={idle:mixer.clipAction(idle),walk:mixer.clipAction(walk),run:mixer.clipAction(run),jump:mixer.clipAction(jump),ride:mixer.clipAction(ride)};
        Object.values(playerAnimation.actions).forEach(action=>action.enabled=true);
        switchPlayerAnimation('idle');
        console.info('[ArtyWorld] Rigged hero ready:',clips.map(c=>c.name).join(', '));
      }
    });
    const replaceTrafficModels=(kind,gltf,length)=>{
      traffic.filter(item=>item.kind===kind).forEach(item=>{
        const model=prepareModel(gltf.scene,{length});
        item.mesh.clear();item.mesh.add(model);
      });
    };
    loadOptionalModel(modelAsset('assets/models/sedan.glb'),gltf=>replaceTrafficModels('sedan',gltf,4.45));
    loadOptionalModel(modelAsset('assets/models/pickup.glb'),gltf=>replaceTrafficModels('pickup',gltf,5.25));
    loadOptionalModel(modelAsset('assets/models/police-car.glb'),gltf=>replaceTrafficModels('police',gltf,4.85));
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
    loadOptionalModel(modelAsset('assets/models/motorcycle.glb'),gltf=>{
      const model=prepareModel(gltf.scene,{length:2.25});
      motorcycle.clear();motorcycle.add(model);
      if(gltf.animations?.length){
        const mixer=new THREE.AnimationMixer(model);
        mixer.clipAction(gltf.animations[0]).play();modelMixers.push(mixer);
      }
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
    const prefabCatalog={road:{label:'ถนนคอนกรีต',w:12,d:12},bridge:{label:'สะพานข้ามคลอง',w:18,d:42},plaza:{label:'ลานคอนกรีต',w:18,d:18},shop:{label:'ร้านค้าไทย',w:10,d:8,height:11},house:{label:'บ้านไทย',w:12,d:10,height:8.2},apartment:{label:'อพาร์ตเมนต์',w:16,d:12,height:18},tower:{label:'อาคารสูง',w:22,d:18,height:28},supermarket:{label:'ซูเปอร์มาร์เก็ต',w:34,d:26,height:12},hospital:{label:'โรงพยาบาล',w:28,d:24,height:12},police:{label:'สถานีตำรวจ',w:24,d:20,height:10},warehouse:{label:'โกดังสินค้า',w:24,d:18,height:8},parking:{label:'ลานจอดรถ',w:18,d:18},water:{label:'แหล่งน้ำ/คลอง',w:24,d:24},park:{label:'สวนสาธารณะ',w:18,d:18},gasstation:{label:'ปั๊มน้ำมัน',w:24,d:20,height:8},streetlight:{label:'เสาไฟถนน',w:2,d:2},fence:{label:'รั้ว',w:12,d:1}};
    const bmat=(color,ghost=false)=>new THREE.MeshStandardMaterial({color,roughness:.78,transparent:ghost,opacity:ghost?.48:1,depthWrite:!ghost});
    const part=(g,w,h,d,color,x,y,z,ghost=false)=>{const radius=Math.max(.0005,Math.min(.2,Math.min(w,h,d)*.42));const geometry=new RoundedBoxGeometry(w,h,d,activeGraphicsTier==='high'?10:7,radius);const m=new THREE.Mesh(geometry,bmat(color,ghost));m.position.set(x,y,z);m.castShadow=!mobileQuality;m.receiveShadow=true;g.add(m);};
    const makePrefab=(type,ghost=false)=>{
      const def=prefabCatalog[type]||prefabCatalog.shop,g=new THREE.Group();g.userData={builderObject:true,type,label:def.label,width:def.w,depth:def.d};
      const wall=ghost?0x9bc8d8:0xd8d0bd,roof=ghost?0x78b6cf:0x8f4938,glass=ghost?0x9ce5ff:0x315a70,trim=ghost?0xc4efff:0xf0e7d7;
      if(type==='road'){
        part(g,12,.18,12,0x343b40,0,.09,0,ghost);part(g,.16,.025,12,0xf1e4b6,0,.2,0,ghost);
        for(const z of [-4,4])for(let n=-4;n<=4;n+=3)part(g,.13,.025,1.35,0xf4f0df,n,.205,z,ghost);
        for(const x of [-5.65,5.65])part(g,.55,.12,12,0xb9b7a9,x,.16,0,ghost);
      }else if(type==='bridge'){
        part(g,18,.65,42,0x555d62,0,3,0,ghost);part(g,17,.14,40,0x353d43,0,3.4,0,ghost);
        for(const x of [-7.7,7.7]){part(g,.45,1.5,42,0x9ca8aa,x,4,0,ghost);for(let z=-18;z<=18;z+=6)part(g,.22,1.5,.22,0xc0c8c7,x,4.1,z,ghost);}
        for(const z of [-15,0,15])for(const x of [-5,5])part(g,1,6,1,0x69777c,x,-.1,z,ghost);
        part(g,.18,.04,40,0xe9dcae,0,3.5,0,ghost);
      }else if(type==='plaza'){
        part(g,18,.2,18,0xaaa99e,0,.1,0,ghost);for(let x=-7;x<=7;x+=2)part(g,.035,.025,18,0xd3d0c6,x,.215,0,ghost);for(let z=-7;z<=7;z+=2)part(g,18,.025,.035,0xd3d0c6,0,.215,z,ghost);
      }else if(type==='gasstation'){
        part(g,24,.18,20,0x777d7c,0,.09,0,ghost);part(g,16,.35,9,0xe7e5dc,0,4,0,ghost);for(const x of [-7,7])part(g,.35,4,.35,trim,x,2,0,ghost);part(g,15,.35,2.2,0xd73f35,0,4.3,0,ghost);
        for(const x of [-6,-2,2,6]){part(g,.8,1.5,.65,0xe8e9e6,x,.9,5,ghost);part(g,.5,.8,.2,0x2d5968,x,1.3,4.6,ghost);}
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
      }else if(type==='hospital'||type==='police'||type==='warehouse'||type==='supermarket'){
        const h=type==='warehouse'?8:type==='supermarket'?7:10,body=type==='hospital'?0xe5e5df:type==='police'?0xdce3e8:type==='supermarket'?0xe6e4da:0xb8a88e,accent=type==='hospital'?0xc53e43:type==='police'?0x244b70:type==='supermarket'?0xe0b34b:0x59646a;
        part(g,def.w,h,def.d,ghost?wall:body,0,h/2,0,ghost);part(g,def.w+1,.65,def.d+1,ghost?roof:0x58636a,0,h+.3,0,ghost);
        for(const z of [-1,1])for(let x=-def.w/2+4;x<=def.w/2-3;x+=5)part(g,1.5,2.2,.16,glass,x,3.1,z*def.d/2,ghost);
        part(g,def.w*.55,1.1,.5,ghost?trim:accent,0,h-.5,def.d/2+.3,ghost);
        if(type==='hospital'){part(g,1.1,3,.2,0xffffff,0,h-.5,def.d/2+.58,ghost);part(g,3,.8,.2,0xffffff,0,h-.5,def.d/2+.58,ghost);}
        if(type==='police')part(g,3,.8,.2,0xf2f4f5,0,h-.5,def.d/2+.58,ghost);
        if(type==='warehouse')for(let x=-7;x<=7;x+=7)part(g,4,5,.25,0x59636a,x,2.8,def.d/2+.18,ghost);
      }else if(type==='parking'){
        part(g,def.w,.18,def.d,0x454b50,0,.09,0,ghost);for(let x=-7;x<=7;x+=3.5)part(g,.12,.035,13,0xe8e3cf,x,.2,0,ghost);
        for(const z of [-7,7])part(g,def.w,.12,.25,0xe6e0cf,0,.2,z,ghost);
      }else if(type==='water'){
        part(g,def.w,.18,def.d,0x267eaa,0,-.12,0,ghost);part(g,def.w,.08,def.d,0x55b9d3,0,-.015,0,ghost);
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
      const isBuilding=!['road','plaza','streetlight','fence','water','parking'].includes(target.userData.type);
      if(isBuilding&&roadFootprintBlocked(target.position.x,target.position.z,rw,rd,0.5))return false;
      const overlaps=(x,z,bw,bd)=>Math.abs(target.position.x-x)<rw+bw/2+1.2&&Math.abs(target.position.z-z)<rd+bd/2+1.2;
      if(!['road','plaza'].includes(target.userData.type)&&buildingBlockers.some(([x,z,bw,bd])=>overlaps(x,z,bw,bd)))return false;
      for(const other of placedBuilds.values()){if(other===target)continue;if(['road','plaza'].includes(target.userData.type)&&['road','plaza'].includes(other.userData.type))continue;if(overlaps(other.position.x,other.position.z,other.userData.width*other.scale.x,other.userData.depth*other.scale.z))return false;}
      return true;
    };
    const tintPreview=valid=>{if(!builderPreview)return;builderPreview.traverse(o=>{if(o.isMesh&&o.material?.color)o.material.color.setHex(valid?0x9bc8d8:0xef7777);});};
    const snapBuilder=v=>Math.round(v/2)*2;
    const snapRoad=v=>Math.round(v/12)*12;
    let lastRoadStamp=null;
    const stampRoadAt=(x,z)=>{const sx=snapRoad(x),sz=snapRoad(z);const exists=[...placedBuilds.values()].some(g=>g.userData.type==='road'&&Math.abs(g.position.x-sx)<1&&Math.abs(g.position.z-sz)<1);if(exists)return false;const blocked=buildingBlockers.some(([bx,bz,bw,bd])=>Math.abs(sx-bx)<6+bw/2+1&&Math.abs(sz-bz)<6+bd/2+1)||[...placedBuilds.values()].some(g=>!['road','plaza'].includes(g.userData.type)&&Math.abs(sx-g.position.x)<6+g.userData.width*g.scale.x/2+1&&Math.abs(sz-g.position.z)<6+g.userData.depth*g.scale.z/2+1);if(blocked){setHint('วางถนนตรงนี้ไม่ได้ เพราะทับพื้นที่อาคาร');return false;}const g=makePrefab('road',false);g.userData.buildId=nextBuildId++;g.position.set(sx,0,sz);scene.add(g);placedBuilds.set(g.userData.buildId,g);return true;};
    const saveBuilds=()=>{const data=[...placedBuilds.values()].map(g=>({id:g.userData.buildId,type:g.userData.type,x:g.position.x,y:g.position.y,z:g.position.z,rotation:g.rotation.y,scale:g.scale.x}));try{localStorage.setItem('arty-world-buildings',JSON.stringify(data));}catch{}};
    const updateBuilderBlockers=()=>{const custom=[...placedBuilds.values()].filter(g=>!['road','plaza','streetlight','fence','water','parking'].includes(g.userData.type)).map(g=>[g.position.x,g.position.z,g.userData.width*g.scale.x,g.userData.depth*g.scale.z]);blockers.splice(0,blockers.length,...buildingBlockers,...custom);};
    const placeSavedBuild=data=>{
      const g=makePrefab(data.type,false);g.userData.buildId=data.id||nextBuildId++;nextBuildId=Math.max(nextBuildId,g.userData.buildId+1);
      g.position.set(data.x,data.y||0,data.z);g.rotation.y=data.rotation||0;g.scale.setScalar(data.scale||1);
      if(!canPlaceBuild(g)){console.warn('[ArtyWorld] Skipped saved building on a road, canal or occupied parcel:',data.id);return false;}
      scene.add(g);placedBuilds.set(g.userData.buildId,g);return true;
    };
    try{const saved=JSON.parse(localStorage.getItem('arty-world-buildings')||'[]');if(Array.isArray(saved)){saved.slice(0,180).forEach(placeSavedBuild);if(placedBuilds.size!==Math.min(saved.length,180))saveBuilds();}}catch{}
    updateBuilderBlockers();
    const removePreview=()=>{if(builderPreview){scene.remove(builderPreview);builderPreview=null;}};
    const setBuilderPreview=type=>{removePreview();builderPreview=makePrefab(type,true);builderPreview.position.set(snapBuilder(player.position.x+40),0,snapBuilder(player.position.z-40));builderPreview.visible=false;scene.add(builderPreview);selectedBuild=null;tintPreview(canPlaceBuild(builderPreview));};
    const pointerWorld=e=>{const rect=host.getBoundingClientRect();builderPointer.x=((e.clientX-rect.left)/rect.width)*2-1;builderPointer.y=-((e.clientY-rect.top)/rect.height)*2+1;builderRaycaster.setFromCamera(builderPointer,camera);return builderRaycaster.ray.intersectPlane(builderGround,builderHit)?builderHit.clone():null;};
    const onBuilderMode=e=>{builderActive=!!e.detail?.active;builderDragging=false;builderGrid.visible=builderActive;if(!builderActive){removePreview();selectedBuild=null;builderTopDown=false;}};
    const onBuilderView=e=>{builderTopDown=!!e.detail?.topDown;};
    const onBuilderResetView=()=>{builderPanOffset.set(0,0);builderCameraHeight=105;};
    const onBuilderSelect=e=>{if(builderActive)setBuilderPreview(e.detail?.type||'shop');};
    const onBuilderTransform=e=>{if(!builderActive)return;const target=selectedBuild||builderPreview;if(!target)return;const oldRotation=target.rotation.y,oldScale=target.scale.x;const action=e.detail?.action;if(action==='rotate')target.rotation.y+=Math.PI/12;if(action==='rotate90')target.rotation.y+=Math.PI/2;if(action==='scale'){const n=THREE.MathUtils.clamp(target.scale.x+(e.detail.delta||.1),.5,2.5);target.scale.setScalar(n);}if(action==='raise')target.position.y=Math.min(40,target.position.y+2);if(action==='lower')target.position.y=Math.max(0,target.position.y-2);if(selectedBuild&&(action==='rotate'||action==='rotate90'||action==='scale'||action==='raise'||action==='lower')){if(!canPlaceBuild(selectedBuild)){target.rotation.y=oldRotation;target.scale.setScalar(oldScale);setHint('ปรับขนาดหรือหมุนไม่ได้ เพราะพื้นที่ไม่พอ');}saveBuilds();updateBuilderBlockers();}if(action==='delete'&&selectedBuild){scene.remove(selectedBuild);placedBuilds.delete(selectedBuild.userData.buildId);selectedBuild=null;saveBuilds();updateBuilderBlockers();}if(action==='save')saveBuilds();};
    const onBuilderDown=e=>{if(!builderActive)return;if(e.pointerType==='touch'){builderPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(builderTopDown&&builderPointers.size>=2){const pts=[...builderPointers.values()];builderPanDragging=true;builderPanLast={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2};builderPinchDistance=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);e.preventDefault();e.stopPropagation();host.setPointerCapture?.(e.pointerId);return;}}if(builderTopDown&&e.button===2){e.preventDefault();e.stopPropagation();builderPanDragging=true;builderPanLast={x:e.clientX,y:e.clientY};host.setPointerCapture?.(e.pointerId);return;}if(e.button!==0)return;const p=pointerWorld(e);if(!p)return;e.preventDefault();e.stopPropagation();host.setPointerCapture?.(e.pointerId);const hit=builderRaycaster.intersectObjects([...placedBuilds.values()],true)[0];if(hit){let root=hit.object;while(root.parent&&!root.userData.builderObject)root=root.parent;if(root.userData.builderObject){selectedBuild=root;removePreview();builderDragging=true;selectedBuild.userData.dragOrigin={x:selectedBuild.position.x,z:selectedBuild.position.z};selectedBuild.userData.dragOffset={x:selectedBuild.position.x-p.x,z:selectedBuild.position.z-p.z};return;}}if(!builderPreview)return;builderPreview.visible=true;builderDragging=true;lastRoadStamp=null;if(builderPreview.userData.type==='road'){builderPreview.position.set(snapRoad(p.x),0,snapRoad(p.z));stampRoadAt(p.x,p.z);lastRoadStamp={x:snapRoad(p.x),z:snapRoad(p.z)};}else builderPreview.position.set(snapBuilder(p.x),0,snapBuilder(p.z));tintPreview(canPlaceBuild(builderPreview));};
    const onBuilderMove=e=>{if(!builderActive)return;if(e.pointerType==='touch'&&builderPointers.has(e.pointerId))builderPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(builderPanDragging&&builderPanLast){const pts=[...builderPointers.values()];if(pts.length>=2){const center={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2},distanceNow=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);const dx=center.x-builderPanLast.x,dy=center.y-builderPanLast.y;builderPanOffset.x-=dx*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;builderPanOffset.y+=dy*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;if(builderPinchDistance>0&&distanceNow>0){builderCameraHeight=THREE.MathUtils.clamp(builderCameraHeight+(builderPinchDistance-distanceNow)*.16,42,220);builderPinchDistance=distanceNow;}builderPanLast=center;}else{const dx=e.clientX-builderPanLast.x,dy=e.clientY-builderPanLast.y;builderPanOffset.x-=dx*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;builderPanOffset.y+=dy*(builderCameraHeight/Math.max(240,host.clientHeight))*.82;builderPanLast={x:e.clientX,y:e.clientY};}return;}if(!builderDragging)return;const p=pointerWorld(e);if(!p)return;e.preventDefault();e.stopPropagation();const target=selectedBuild||builderPreview;if(!target)return;const off=target.userData.dragOffset||{x:0,z:0};if(!selectedBuild&&target.userData.type==='road'){const rx=snapRoad(p.x),rz=snapRoad(p.z);target.position.set(rx,0,rz);if(!lastRoadStamp||Math.hypot(rx-lastRoadStamp.x,rz-lastRoadStamp.z)>=11.5){stampRoadAt(rx,rz);lastRoadStamp={x:rx,z:rz};}}else target.position.set(snapBuilder(p.x+off.x),target.position.y,snapBuilder(p.z+off.z));if(builderPreview)tintPreview(canPlaceBuild(builderPreview));};
    const onBuilderUp=e=>{if(e.pointerType==='touch')builderPointers.delete(e.pointerId);if(builderPanDragging){if(builderPointers.size<2){builderPanDragging=false;builderPanLast=null;builderPinchDistance=0;builderDragging=false;}return;}if(!builderActive||!builderDragging)return;e.preventDefault();e.stopPropagation();builderDragging=false;if(selectedBuild){if(!canPlaceBuild(selectedBuild)){const old=selectedBuild.userData.dragOrigin||{x:selectedBuild.position.x,z:selectedBuild.position.z};selectedBuild.position.set(old.x,0,old.z);setHint('ตำแหน่งนี้ชนกับสิ่งก่อสร้างอื่น กรุณาเลือกพื้นที่ว่าง');}delete selectedBuild.userData.dragOffset;delete selectedBuild.userData.dragOrigin;saveBuilds();updateBuilderBlockers();return;}if(builderPreview){if(builderPreview.userData.type==='road'){stampRoadAt(builderPreview.position.x,builderPreview.position.z);scene.remove(builderPreview);builderPreview=null;selectedBuild=null;saveBuilds();updateBuilderBlockers();lastRoadStamp=null;return;}if(!canPlaceBuild(builderPreview)){setHint('พื้นที่นี้มีสิ่งก่อสร้างอยู่แล้ว กรุณาวางบนพื้นที่ว่าง');return;}const preview=builderPreview;const g=makePrefab(preview.userData.type,false);g.position.copy(preview.position);g.rotation.copy(preview.rotation);g.scale.copy(preview.scale);scene.remove(preview);builderPreview=null;g.userData.buildId=nextBuildId++;scene.add(g);placedBuilds.set(g.userData.buildId,g);selectedBuild=g;saveBuilds();updateBuilderBlockers();}};
    const onBuilderClear=()=>{if(!builderActive)return;placedBuilds.forEach(g=>scene.remove(g));placedBuilds.clear();selectedBuild=null;saveBuilds();updateBuilderBlockers();};
    const onBuilderExport=()=>{if(!builderActive)return;const payload={format:'arty-world-map',version:1,buildings:[...placedBuilds.values()].map(g=>({id:g.userData.buildId,type:g.userData.type,x:g.position.x,y:g.position.y,z:g.position.z,rotation:g.rotation.y,scale:g.scale.x}))};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='arty-world-map.json';a.click();URL.revokeObjectURL(url);setHint('ส่งออกแผนที่เป็นไฟล์ JSON แล้ว');};
    const onBuilderImport=e=>{if(!builderActive)return;const data=e.detail?.buildings;if(!Array.isArray(data))return;placedBuilds.forEach(g=>scene.remove(g));placedBuilds.clear();nextBuildId=1;data.slice(0,500).forEach(item=>{if(prefabCatalog[item.type]&&Number.isFinite(item.x)&&Number.isFinite(item.z))placeSavedBuild(item);});saveBuilds();updateBuilderBlockers();setHint('นำเข้าแผนที่เรียบร้อยแล้ว');};
    const onBuilderContextMenu=e=>{if(builderActive&&builderTopDown)e.preventDefault();};
    const onBuilderWheel=e=>{if(!builderActive||!builderTopDown)return;e.preventDefault();builderCameraHeight=THREE.MathUtils.clamp(builderCameraHeight+Math.sign(e.deltaY)*8,42,220);};
    host.addEventListener('pointerdown',onBuilderDown);host.addEventListener('pointermove',onBuilderMove);host.addEventListener('pointerup',onBuilderUp);host.addEventListener('pointercancel',onBuilderUp);host.addEventListener('contextmenu',onBuilderContextMenu);host.addEventListener('wheel',onBuilderWheel,{passive:false});
    window.addEventListener('game-builder-mode',onBuilderMode);window.addEventListener('game-builder-view',onBuilderView);window.addEventListener('game-builder-reset-view',onBuilderResetView);window.addEventListener('game-builder-select',onBuilderSelect);window.addEventListener('game-builder-transform',onBuilderTransform);window.addEventListener('game-builder-clear',onBuilderClear);window.addEventListener('game-builder-export',onBuilderExport);window.addEventListener('game-builder-import',onBuilderImport);

    const cameraTarget=new THREE.Vector3();
    // Start the TPS camera at a valid gameplay pose before the first WebGL frame.
    // This avoids rendering several frames from the origin while the camera eases into place.
    let cameraInitialized=false;
    let yaw=0, pitch=0.22, frame=0, previous=performance.now(), animation=0;
    const onCameraDrag=(event)=>{yaw-=event.detail.dx*0.006;pitch=THREE.MathUtils.clamp(pitch-event.detail.dy*0.004,-0.12,0.72);};
    window.addEventListener('game-camera-drag',onCameraDrag);
    const onToggleVehicle=()=>{
      if(drivingRef.current){
        drivingRef.current=false;
        if(activeVehicle==='bike'){bikeVelocity=0;player.position.set(motorcycle.position.x+1.35,0,motorcycle.position.z);player.rotation.y=motorcycle.rotation.y;motorcycle.rotation.z=0;bikeHandlebar.rotation.y=0;setHint('ลงจากมอเตอร์ไซค์แล้ว');}
        else{carVelocity=0;player.visible=true;player.position.set(driveCar.position.x+2.1,0,driveCar.position.z);player.rotation.y=driveCar.rotation.y;driveCar.rotation.z=0;setHint('ลงจากรถยนต์แล้ว');}
        return;
      }
      const bd=Math.hypot(player.position.x-motorcycle.position.x,player.position.z-motorcycle.position.z),cd=Math.hypot(player.position.x-driveCar.position.x,player.position.z-driveCar.position.z);
      if(Math.min(bd,cd)>5.5){setHint('เดินเข้าใกล้มอเตอร์ไซค์หรือรถยนต์ก่อน แล้วกด E เพื่อขึ้นขับ');return;}
      activeVehicle=bd<=cd?'bike':'car';drivingRef.current=true;bikeVelocity=0;carVelocity=0;if(activeVehicle==='car')player.visible=false;
      setHint(activeVehicle==='bike'?'ขึ้นขี่มอเตอร์ไซค์แล้ว • ซ้าย/ขวาเลี้ยว • GAS เร่ง • BRAKE เบรก':'ขึ้นรถยนต์แล้ว • ซ้าย/ขวาเลี้ยว • GAS เร่ง • BRAKE เบรก • REV ถอย');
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
    const keyMap={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'sprint',ShiftRight:'sprint',Space:'jump'};
    const onKey=(e,down)=>{ const k=keyMap[e.code]; if(k){input.current[k]=down;e.preventDefault();}};
    const kd=e=>onKey(e,true), ku=e=>onKey(e,false);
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
      modelMixers.forEach(mixer=>mixer.update(dt));
      // Default to noon; an admin override can freeze the clock at a chosen time.
      const adminOverride=window.__artyAdminClock;
      const gameHours=adminOverride?.enabled?adminOverride.hours:(12+clock.elapsedTime/20)%24;
      const daylight=THREE.MathUtils.clamp((Math.sin(gameHours/24*Math.PI*2-Math.PI/2)+.12)*1.12,.055,1);
      sun.position.set(Math.cos(gameHours/24*Math.PI*2)*90,Math.max(8,Math.sin(gameHours/24*Math.PI*2)*105),32);
      sun.intensity=.08+daylight*2.55;sun.color.setRGB(.58+.42*daylight,.66+.31*daylight,.94-.35*daylight);
      scene.background.setRGB(.006+daylight*.36,.012+daylight*.44,.035+daylight*.56);
      skyMaterial.color.copy(scene.background);
      const hemi=scene.children.find(o=>o.isHemisphereLight);if(hemi)hemi.intensity=.22+daylight*.82;
      const ambient=scene.children.find(o=>o.isAmbientLight);if(ambient)ambient.intensity=.10+daylight*.17;
      streetLightPool.forEach(light=>{light.intensity=(1-daylight*.84)*(mobileQuality?11:16);});
      neonPools.forEach((light,i)=>{light.intensity=(1-daylight*.78)*(mobileQuality?5:8)*(i%2===0?.92:1);});
      const signalPhase=Math.floor(clock.elapsedTime/6)%3;
      trafficSignals.forEach(lamps=>lamps.forEach((material,i)=>{material.emissiveIntensity=i===signalPhase?1.35:.035;}));
      const timeNode=document.getElementById('world-clock');
      if(timeNode&&frame%12===0){const hh=Math.floor(gameHours),mm=Math.floor((gameHours-hh)*60);timeNode.textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');}
      if(weatherEnabled){rain.position.set(player.position.x,0,player.position.z);const rainData=rainGeometry.attributes.position;for(let i=0;i<rainCount;i++){let y=rainData.getY(i)-dt*24;if(y<0){y=18+Math.random()*7;rainData.setX(i,(Math.random()-.5)*34);rainData.setZ(i,(Math.random()-.5)*34);}rainData.setY(i,y);}rainData.needsUpdate=true;}
      const keys=input.current;
      const forward=(keys.forward?1:0)-(keys.back?1:0)-touch.current.y;
      const side=(keys.left?1:0)-(keys.right?1:0)-touch.current.x; // Positive input is screen-left; keep touch and keyboard steering consistent.
      const moving=Math.abs(forward)+Math.abs(side)>.05;
      switchPlayerAnimation(drivingRef.current?'ride':(!moving?'idle':(keys.sprint||speedRef.current?'run':'walk')));
      const moveSpeed=(keys.sprint||speedRef.current?8:4.2)*dt;
      let dx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)*moveSpeed;
      let dz=(Math.cos(yaw)*forward-Math.sin(yaw)*side)*moveSpeed;
      if(drivingRef.current){
        const targetSpeed=keys.back?-7:((keys.gas||keys.forward||keys.sprint||speedRef.current)?(activeVehicle==='bike'?19:27):0);
        if(activeVehicle==='bike'){
          bikeVelocity=THREE.MathUtils.damp(bikeVelocity,targetSpeed,keys.brake?10:2.1,dt);if(keys.brake)bikeVelocity=THREE.MathUtils.damp(bikeVelocity,0,12,dt);
          bikeSteer=THREE.MathUtils.damp(bikeSteer,side,7,dt);motorcycle.rotation.y+=bikeSteer*dt*Math.min(1,Math.abs(bikeVelocity)*.20);
          const bx=motorcycle.position.x+Math.sin(motorcycle.rotation.y)*bikeVelocity*dt,bz=motorcycle.position.z+Math.cos(motorcycle.rotation.y)*bikeVelocity*dt;
          const hit=blockers.some(([x,z,w,d])=>Math.abs(bx-x)<w/2+1&&Math.abs(bz-z)<d/2+1);
          if(!hit){motorcycle.position.x=THREE.MathUtils.clamp(bx,-1320,1320);motorcycle.position.z=THREE.MathUtils.clamp(bz,-1320,1320);}
          motorcycle.rotation.z=THREE.MathUtils.damp(motorcycle.rotation.z,THREE.MathUtils.clamp(-bikeSteer*bikeVelocity*.012,-.24,.24),8,dt);
          bikeHandlebar.rotation.y=THREE.MathUtils.damp(bikeHandlebar.rotation.y,bikeSteer*.42,10,dt);wheelMeshes.forEach(w=>w.rotation.x+=bikeVelocity*dt*2.5);
          player.visible=true;player.position.set(motorcycle.position.x,.12,motorcycle.position.z);player.rotation.y=motorcycle.rotation.y;
          torso.position.y=1.23;torso.rotation.x=-.2-THREE.MathUtils.clamp(Math.abs(bikeVelocity)*.004,0,.11);torso.rotation.z=THREE.MathUtils.damp(torso.rotation.z,-bikeSteer*.13,7,dt);head.position.y=2.04;head.rotation.z=THREE.MathUtils.damp(head.rotation.z,-bikeSteer*.055,6,dt);legs.forEach((leg,i)=>{leg.rotation.x=.82;leg.rotation.z=i===0?-.16:.16;});arms.forEach((arm,i)=>{arm.rotation.x=-.62;arm.rotation.z=i===0?.2:-.2;});
          dx=Math.sin(motorcycle.rotation.y)*bikeVelocity*dt;dz=Math.cos(motorcycle.rotation.y)*bikeVelocity*dt;
        }else{
          carVelocity=THREE.MathUtils.damp(carVelocity,targetSpeed,keys.brake?9:1.65,dt);if(keys.brake)carVelocity=THREE.MathUtils.damp(carVelocity,0,10,dt);
          carSteer=THREE.MathUtils.damp(carSteer,side,5.5,dt);driveCar.rotation.y+=carSteer*dt*Math.min(1,Math.abs(carVelocity)*.12)*(carVelocity<0?-1:1);
          const cx=driveCar.position.x+Math.sin(driveCar.rotation.y)*carVelocity*dt,cz=driveCar.position.z+Math.cos(driveCar.rotation.y)*carVelocity*dt;
          const hit=blockers.some(([x,z,w,d])=>Math.abs(cx-x)<w/2+1.35&&Math.abs(cz-z)<d/2+2.2);
          if(!hit){driveCar.position.x=THREE.MathUtils.clamp(cx,-1320,1320);driveCar.position.z=THREE.MathUtils.clamp(cz,-1320,1320);}
          driveCar.rotation.z=THREE.MathUtils.damp(driveCar.rotation.z,THREE.MathUtils.clamp(-carSteer*carVelocity*.0025,-.055,.055),5,dt);
          driveCar.userData.wheels?.forEach(w=>w.rotation.x+=carVelocity*dt*2.2);
          player.position.set(driveCar.position.x,0,driveCar.position.z);player.rotation.y=driveCar.rotation.y;
          dx=Math.sin(driveCar.rotation.y)*carVelocity*dt;dz=Math.cos(driveCar.rotation.y)*carVelocity*dt;
        }
      }else{
        const nx=player.position.x+dx,nz=player.position.z+dz;
        const blocked=blockers.some(([x,z,w,d])=>Math.abs(nx-x)<w/2+.65&&Math.abs(nz-z)<d/2+.65);
        if(!blocked){player.position.x=THREE.MathUtils.clamp(nx,-1320,1320);player.position.z=THREE.MathUtils.clamp(nz,-1320,1320);}
        if(moving)player.rotation.y=Math.atan2(dx,dz);
      }
      if(missionDestination){const md=Math.hypot(player.position.x-missionDestination.x,player.position.z-missionDestination.z);markerRing.rotation.z+=dt*.8;markerBeam.material.opacity=.35+Math.sin(now*.004)*.13;if(md<16){missionDestination=null;missionMarker.visible=false;window.dispatchEvent(new Event('game-mission-arrived'));}}
      if(!drivingRef.current){
        if(keys.jump&&isGrounded){keys.jump=false;isGrounded=false;jumpVelocity=7.4;}
        if(!isGrounded){jumpVelocity-=19*dt;player.position.y=Math.max(0,player.position.y+jumpVelocity*dt);if(player.position.y===0){jumpVelocity=0;isGrounded=true;}}
      }else{keys.jump=false;jumpVelocity=0;isGrounded=true;}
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
      traffic.forEach(t=>{const axis=t.axis||'z',key=axis==='x'?'x':'z';let target=t.speed;if(axis==='z'&&Math.abs(Math.abs(t.mesh.position.x)-5.1)<.8){const stopZ=t.direction>0?-9:9,remaining=(stopZ-t.mesh.position.z)*t.direction;if(remaining>=0&&remaining<13){if(signalPhase===0)target=0;else if(signalPhase===1&&remaining<8)target=t.speed*.42;}}t.currentSpeed=THREE.MathUtils.damp(t.currentSpeed??t.speed,target,signalPhase===0?7:3,dt);t.mesh.position[key]+=t.direction*t.currentSpeed*dt;t.mesh.userData.wheels?.forEach(w=>w.rotation.x+=t.direction*t.currentSpeed*dt*2.2);if(t.mesh.position[key]>t.max)t.mesh.position[key]=t.min;if(t.mesh.position[key]<t.min)t.mesh.position[key]=t.max;});
      pedestrians.forEach((p,index)=>{
        let walking=true,panicking=false;
        const threat=window.__artyNpcThreat;
        const threatActive=!!threat&&now<threat.until;
        const threatX=threatActive?threat.x:player.position.x,threatZ=threatActive?threat.z:player.position.z;
        const threatDx=p.mesh.position.x-threatX,threatDz=p.mesh.position.z-threatZ;
        const threatGap=Math.hypot(threatDx,threatDz);
        // Civilians react to nearby gunfire/dispatch: look first, then flee while keeping separation.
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
        const nearPlayer=playerGap<8&&!drivingRef.current;
        const desiredLook=panicking?Math.atan2(threatX-p.mesh.position.x,threatZ-p.mesh.position.z)-p.mesh.rotation.y:nearPlayer?Math.atan2(player.position.x-p.mesh.position.x,player.position.z-p.mesh.position.z)-p.mesh.rotation.y:0;
        p.lookPhase=THREE.MathUtils.damp(p.lookPhase||0,desiredLook,panicking?7:nearPlayer?3.5:2,dt);
        if(p.head)p.head.rotation.y=THREE.MathUtils.damp(p.head.rotation.y,THREE.MathUtils.clamp(p.lookPhase,-.85,.85),5,dt);
        if(p.torso){p.torso.rotation.z=THREE.MathUtils.damp(p.torso.rotation.z,panicking?Math.sin(now*.012+p.phase)*.055:nearPlayer?Math.sin(now*.003+p.phase)*.025:0,3,dt);p.torso.rotation.x=walking?Math.sin(p.phase*3)*.035:0;}
        p.legs.forEach((leg,i)=>leg.rotation.x=walking?Math.sin(p.phase*(panicking?5.8:3)+i*Math.PI)*(panicking?.62:.32):0);
        p.arms.forEach((arm,i)=>{arm.rotation.x=walking?-Math.sin(p.phase*(panicking?5.8:3)+i*Math.PI)*(panicking?.56:.24):Math.sin(now*.0012+i)*.015;arm.rotation.z=panicking?(i===0?-.28:.28):0;});
      });
      cameraTarget.set(player.position.x,drivingRef.current?1.8:1.5,player.position.z);
      const distance=builderTopDown?builderCameraHeight:7.8, horizontal=builderTopDown?0:Math.cos(pitch)*distance;
      const cameraYaw=yaw;
      const desired=builderTopDown?new THREE.Vector3(cameraTarget.x+builderPanOffset.x,cameraTarget.y+distance,cameraTarget.z+builderPanOffset.y+.01):new THREE.Vector3(cameraTarget.x-Math.sin(cameraYaw)*horizontal,cameraTarget.y+2.2+Math.sin(pitch)*distance,cameraTarget.z-Math.cos(cameraYaw)*horizontal);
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
    animate();
    return ()=>{cancelAnimationFrame(frame);if(ro)ro.disconnect();else window.removeEventListener('resize',onResize);window.removeEventListener('game-weather-change',onWeatherChange);window.removeEventListener('game-start-mission',onStartMission);window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);window.removeEventListener('game-camera-drag',onCameraDrag);window.removeEventListener('game-toggle-vehicle',onToggleVehicle);window.removeEventListener('game-change-outfit',onOutfitChange);window.removeEventListener('game-change-character',onCharacterChange);window.removeEventListener('game-avatar-customize',onAvatarCustomize);host.removeEventListener('pointerdown',onBuilderDown);host.removeEventListener('pointermove',onBuilderMove);host.removeEventListener('pointerup',onBuilderUp);host.removeEventListener('pointercancel',onBuilderUp);host.removeEventListener('contextmenu',onBuilderContextMenu);host.removeEventListener('wheel',onBuilderWheel);window.removeEventListener('game-builder-mode',onBuilderMode);window.removeEventListener('game-builder-view',onBuilderView);window.removeEventListener('game-builder-reset-view',onBuilderResetView);window.removeEventListener('game-builder-select',onBuilderSelect);window.removeEventListener('game-builder-transform',onBuilderTransform);window.removeEventListener('game-builder-clear',onBuilderClear);window.removeEventListener('game-builder-export',onBuilderExport);window.removeEventListener('game-builder-import',onBuilderImport);window.removeEventListener('game-graphics-change',onGraphicsChange);renderer.domElement.removeEventListener('webglcontextlost',onContextLost,false);renderer.domElement.removeEventListener('webglcontextrestored',onContextRestored,false);document.removeEventListener('visibilitychange',onVisibilityResume);window.removeEventListener('pageshow',onVisibilityResume);if(contextLostPanel&&host.contains(contextLostPanel))host.removeChild(contextLostPanel);renderer.dispose();if(host.contains(renderer.domElement))host.removeChild(renderer.domElement);};
  },[]);

  useEffect(()=>{const onVehicleState=e=>{const active=!!e.detail?.driving;drivingRef.current=active;setDriving(active);if(active){setAutoWalking(false);window.dispatchEvent(new Event('game-stop-walk'));}setHint(active?'กำลังขับรถ • ใช้ปุ่มเลี้ยวซ้าย/ขวา':'ลงจากรถแล้ว');};window.addEventListener('game-vehicle-state',onVehicleState);return()=>window.removeEventListener('game-vehicle-state',onVehicleState);},[]);
  useEffect(()=>{const onRagdoll=()=>setAutoWalking(false);window.addEventListener('game-player-ragdoll',onRagdoll);return()=>window.removeEventListener('game-player-ragdoll',onRagdoll);},[]);
  const toggleVehicle=()=>window.dispatchEvent(new Event('game-toggle-vehicle'));
  const spawnAdminVehicle=kind=>{window.dispatchEvent(new CustomEvent('game-admin-spawn-vehicle',{detail:{kind}}));setNotice('กำลังโหลดโมเดลยานพาหนะและสร้างรถด้านหน้าตัวละคร...');};
  useEffect(()=>{const onSpawn=e=>setNotice(e.detail?.ok?'เสกรถ '+e.detail.label+' สำเร็จแล้ว':(e.detail?.message||'เสกรถไม่สำเร็จ'));const onInteraction=e=>{if(e.detail?.message)setHint(e.detail.message);};window.addEventListener('game-vehicle-spawned',onSpawn);window.addEventListener('game-vehicle-interaction',onInteraction);return()=>{window.removeEventListener('game-vehicle-spawned',onSpawn);window.removeEventListener('game-vehicle-interaction',onInteraction);};},[]);
  // Pointer capture keeps each mobile control active during multi-touch gestures.
  const emitFreshInput=(key,down)=>window.dispatchEvent(new CustomEvent('game-fresh-input',{detail:{key,down}}));
  const emitFreshAction=(action,down=true)=>window.dispatchEvent(new CustomEvent('game-fresh-action',{detail:{action,down}}));
  const pressAction=(action,e)=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);emitFreshAction(action,true);};
  const releaseAction=(action,e)=>{e.preventDefault();e.stopPropagation();emitFreshAction(action,false);};
  const tapAction=action=>emitFreshAction(action,true);
  const pressMove=(key,e)=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);input.current[key]=true;emitFreshInput(({forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',sprint:'ShiftLeft',gas:'KeyW',brake:'KeyS',reverse:'KeyR',jump:'Space'})[key]||key,true);};
  const updateAnalog=e=>{const r=e.currentTarget.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/(r.width*.38),dy=(e.clientY-r.top-r.height/2)/(r.height*.38),len=Math.hypot(dx,dy),k=len>1?1/len:1,x=dx*k,y=dy*k;setAnalogStick({x,y});window.dispatchEvent(new CustomEvent('game-analog-move',{detail:{x,y}}));};
  const startAnalog=e=>{e.preventDefault();e.stopPropagation();analogPointer.current=e.pointerId;e.currentTarget.setPointerCapture?.(e.pointerId);updateAnalog(e);};
  const moveAnalog=e=>{if(analogPointer.current!==e.pointerId)return;e.preventDefault();updateAnalog(e);};
  const stopAnalog=e=>{if(analogPointer.current!==null&&e.pointerId!==undefined&&analogPointer.current!==e.pointerId)return;analogPointer.current=null;setAnalogStick({x:0,y:0});window.dispatchEvent(new CustomEvent('game-analog-move',{detail:{x:0,y:0}}));};
  const chooseWeapon=id=>{setSelectedWeapon(id);setWeaponWheelOpen(false);window.dispatchEvent(new CustomEvent('game-weapon-change',{detail:{weapon:id}}));};
  const releaseMove=(key,e)=>{e.preventDefault();e.stopPropagation();input.current[key]=false;emitFreshInput(({forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',sprint:'ShiftLeft',gas:'KeyW',brake:'KeyS',jump:'Space'})[key]||key,false);};
  const startAutoWalk=()=>{if(drivingRef.current)return;setAutoWalking(true);window.dispatchEvent(new Event('game-auto-walk'));setHint('กำลังเดินอัตโนมัติ • หมุนกล้องเพื่อเปลี่ยนทิศทาง');};
  const stopAutoWalk=()=>{setAutoWalking(false);window.dispatchEvent(new Event('game-stop-walk'));setHint('หยุดเดินแล้ว');};
  const pressRun=e=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture?.(e.pointerId);setSpeed(true);window.dispatchEvent(new CustomEvent('game-fresh-run',{detail:{down:true}}));};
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

  const startLook=e=>{if(builderModeRef.current)return;const touchMode=window.matchMedia('(pointer:coarse)').matches||window.innerWidth<900;if(touchMode&&e.clientX<window.innerWidth*0.46)return;if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});if(screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});cameraDrag.current={active:true,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture?.(e.pointerId);};
  const moveLook=e=>{if(builderModeRef.current)return;if(!cameraDrag.current.active)return;const dx=e.clientX-cameraDrag.current.x,dy=e.clientY-cameraDrag.current.y;cameraDrag.current.x=e.clientX;cameraDrag.current.y=e.clientY;window.dispatchEvent(new CustomEvent('game-camera-drag',{detail:{dx,dy}}));};
  const stopLook=()=>{cameraDrag.current.active=false;};

  return <main className="game-shell">
    <div className="game-view" ref={mountRef} onPointerDown={e=>{startLook(e);if(e.pointerType==="mouse"&&e.button===0)emitFreshAction("fire",true);}} onPointerMove={moveLook} onPointerUp={e=>{stopLook();if(e.pointerType==="mouse")emitFreshAction("fire",false);}} onPointerCancel={e=>{stopLook();if(e.pointerType==="mouse")emitFreshAction("fire",false);}}/>
    <div className="gta-top-right">
      <button className="weapon-hud weapon-hud-icon-only" onClick={()=>setWeaponWheelOpen(v=>!v)} aria-label={"เลือกอาวุธ: "+activeWeapon.name} title={activeWeapon.name}>
        <WeaponGlyph type={activeWeapon.icon}/>
        <small>{activeWeapon.id==='unarmed'?'FIST':activeWeapon.id==='bat'?'MELEE':'WEAPON'}</small>
      </button>
      <div className="gta-wanted-stack"><div className="gta-wanted-stars" aria-label={"ระดับการไล่ล่า "+wantedState.level+" ดาว"}>{Array.from({length:5},(_,i)=><i key={i} className={i<wantedState.level?"wanted-lit":""}>★</i>)}</div>{wantedState.level>0&&<small className="wanted-status">{wantedState.escaped?"SEARCH AREA • ESCAPED":"POLICE SEARCHING"}</small>}</div>
      <button className="gta-menu-trigger" aria-label="เปิดเมนูเกม" onClick={()=>setPanel(panel?'':'main')}>☰</button>
    </div>
    <button className="minimap" type="button" aria-label="เปิดแผนที่เมือง" onClick={()=>setPanel("map")}>
      <div className="map-health-edge" aria-label="พลังชีวิต"><i style={{width:'100%'}}/></div>
      <div className="map-armor-edge" aria-label="เกราะ"><i style={{height:'50%'}}/></div>
      <DistrictMiniMap position={playerMapPosition} wantedState={wantedState}/>
       {wantedState.level>0&&wantedState.zone&&<div className="wanted-map-zone" style={{left:((wantedState.zone.x+1300)/2600*100)+"%",top:((wantedState.zone.z+1300)/2600*100)+"%",width:(wantedState.zone.radius*2/2600*100)+"%",height:(wantedState.zone.radius*2/2600*100)+"%"}}/>}
       {wantedState.police.map((p,i)=><i key={i} className="police-map-blip" style={{left:((p.x+1300)/2600*100)+"%",top:((p.z+1300)/2600*100)+"%"}} title="ตำรวจ"/>) }
      <i className="map-player" id="map-player" style={{left:Math.max(4,Math.min(96,(playerMapPosition.x+1000)/2000*100))+'%',top:Math.max(4,Math.min(96,(playerMapPosition.z+950)/2400*100))+'%',transform:'translate(-50%,-50%) rotate('+(playerMapPosition.yaw*180/Math.PI+180)+'deg)'}}>▲</i>
      <b>N</b><small>KEHA DISTRICT</small>
    </button>
    {driving&&<div className="gta-speed-readout"><b id="live-speed">0</b><small>KM/H</small></div>}
    <div className="mobile-controls gta-controls">
      <div className="direction-pad">
        <div className="analog-pad" onPointerDown={startAnalog} onPointerMove={moveAnalog} onPointerUp={stopAnalog} onPointerCancel={stopAnalog} onLostPointerCapture={stopAnalog} aria-label="Move: ลากนิ้วตามทิศที่ต้องการเดิน">
          <div className="analog-ring"><i className="analog-knob" style={{transform:`translate(calc(-50% + ${analogStick.x*34}px),calc(-50% + ${analogStick.y*34}px))`}}/></div><small>MOVE</small>
        </div>
      </div>
      <div className="action-zone">
        {driving?<><button className="action-btn brake" onPointerDown={e=>pressMove('brake',e)} onPointerUp={e=>releaseMove('brake',e)} onPointerCancel={e=>releaseMove('brake',e)}>▼<small>BRAKE</small></button><button className="action-btn reverse" onPointerDown={e=>pressMove('reverse',e)} onPointerUp={e=>releaseMove('reverse',e)} onPointerCancel={e=>releaseMove('reverse',e)}>R<small>REV</small></button><button className="action-btn throttle" onPointerDown={e=>pressMove('gas',e)} onPointerUp={e=>releaseMove('gas',e)} onPointerCancel={e=>releaseMove('gas',e)}>▲<small>GAS</small></button><button className="action-btn interact" onClick={toggleVehicle}>E<small>EXIT</small></button></>:<>
          <button className="action-btn gta-action-fire" aria-label="ยิง / โจมตี" onPointerDown={e=>pressAction(activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'punch':'fire',e)} onPointerUp={e=>releaseAction(activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'punch':'fire',e)} onPointerCancel={e=>releaseAction(activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'punch':'fire',e)} onLostPointerCapture={e=>releaseAction(activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'punch':'fire',e)}><span>{activeWeapon.id==='unarmed'?<WeaponGlyph type="fist"/>:activeWeapon.id==='bat'?<WeaponGlyph type="bat"/>:<WeaponGlyph type={activeWeapon.icon}/>}</span><small>{activeWeapon.id==='unarmed'||activeWeapon.id==='bat'?'ATTACK':'FIRE'}</small></button>
          <button className="action-btn gta-action-jump" aria-label="กระโดด" onPointerDown={e=>pressAction('jump',e)} onPointerUp={e=>releaseAction('jump',e)} onPointerCancel={e=>releaseAction('jump',e)} onLostPointerCapture={e=>releaseAction('jump',e)}><span>↑</span><small>JUMP</small></button>
          <button className="action-btn gta-action-crouch" aria-label="นั่งยอง" onPointerDown={e=>pressAction('crouch',e)} onPointerUp={e=>releaseAction('crouch',e)} onPointerCancel={e=>releaseAction('crouch',e)} onLostPointerCapture={e=>releaseAction('crouch',e)}><span>⌄</span><small>CROUCH</small></button>
          <button className="action-btn gta-action-punch" aria-label="ต่อย" onPointerDown={e=>pressAction('punch',e)} onPointerUp={e=>releaseAction('punch',e)} onPointerCancel={e=>releaseAction('punch',e)} onLostPointerCapture={e=>releaseAction('punch',e)}><span><WeaponGlyph type="fist"/></span><small>PUNCH</small></button>
          <button className="action-btn interact gta-enter-btn" onClick={toggleVehicle}>E<small>ENTER</small></button>
        </>}
      </div>
    </div>
    {weaponWheelOpen&&!driving&&<div className="weapon-wheel-backdrop" onClick={()=>setWeaponWheelOpen(false)}><section className="weapon-wheel" onClick={e=>e.stopPropagation()}><div className="weapon-wheel-center"><b>{activeWeapon.name.toUpperCase()}</b><small>{activeWeapon.id==='unarmed'?'UNARMED':'SIDEARM / WEAPON'}</small></div>{weaponCatalog.map((w,i)=><button key={w.id} className={'weapon-slot weapon-slot-'+i+(selectedWeapon===w.id?' selected':'')} onClick={()=>chooseWeapon(w.id)}><b className="weapon-wheel-model"><WeaponGlyph type={w.icon}/></b><small>{w.name}</small>{w.id!=='unarmed'&&<em>{w.ammo}</em>}</button>)}<button className="weapon-wheel-close" onClick={()=>setWeaponWheelOpen(false)}>✕</button></section></div>}
    {panel && <section className={`game-panel ${panel==='builder'?'builder-panel':''} ${panel==='builder'&&builderTopDown?'builder-topdown':''} ${panel==='map'?'gta-map-panel':''}`}>
      <header><div><small>{panel==='map'?'ARTY WORLD • CITY NAVIGATION':'ARTY WORLD CRIME ONLINE'}</small><h2>{({main:'เมนูเมือง',missions:'ภารกิจ',map:'แผนที่เมือง',graphics:'ตั้งค่ากราฟิก',jobs:'ระบบอาชีพ',wallet:'กระเป๋าเงิน',home:'บ้านและอสังหาริมทรัพย์',wardrobe:'แต่งตัวละคร',online:'Multiplayer',animations:'CC0 • ANIMATION LIBRARY',builder:'SOURCE ENGINE • WORLD EDITOR',time:'ควบคุมเวลาแอดมิน','admin-vehicles':'เสกรถและยานพาหนะ'})[panel]||'เมนูเกม'}</h2></div><button onClick={()=>setPanel('')}>✕</button></header>
      {panel==='time' && isGameAdmin && <div className="panel-content"><div className="info-card"><b>🕒 ควบคุมเวลาโลก (Admin)</b><p>เลือกเวลาในเมืองและหยุดนาฬิกาไว้ตามต้องการ หรือกลับไปให้เวลาเดินอัตโนมัติ</p><label>เวลาในเกม</label><input type="time" value={String(Math.floor(adminClock.hours)).padStart(2,'0')+':'+String(Math.floor((adminClock.hours%1)*60)).padStart(2,'0')} onChange={e=>{const [h,m]=e.target.value.split(':').map(Number);const next={enabled:true,hours:h+m/60};setAdminClock(next);window.__artyAdminClock=next;}}/><div className="panel-grid"><button onClick={()=>{const next={enabled:true,hours:6};setAdminClock(next);window.__artyAdminClock=next;setNotice('ตั้งเวลาเป็น 06:00 น.');}}>🌅 เช้า 06:00</button><button onClick={()=>{const next={enabled:true,hours:12};setAdminClock(next);window.__artyAdminClock=next;setNotice('ตั้งเวลาเป็น 12:00 น.');}}>☀️ กลางวัน 12:00</button><button onClick={()=>{const next={enabled:true,hours:18};setAdminClock(next);window.__artyAdminClock=next;setNotice('ตั้งเวลาเป็น 18:00 น.');}}>🌇 เย็น 18:00</button><button onClick={()=>{const next={enabled:true,hours:21};setAdminClock(next);window.__artyAdminClock=next;setNotice('ตั้งเวลาเป็น 21:00 น.');}}>🌙 กลางคืน 21:00</button><button onClick={()=>{const next={enabled:false,hours:12};setAdminClock(next);window.__artyAdminClock=next;setNotice('เปิดเวลาเดินอัตโนมัติแล้ว');}}>▶ เวลาอัตโนมัติ</button></div><small>สถานะ: {adminClock.enabled?'หยุดเวลาไว้ตามเวลาที่เลือก':'เวลาเดินอัตโนมัติ'} • สิทธิ์แอดมินอ้างอิง role ในโปรไฟล์เกมปัจจุบัน</small></div></div>}
      {panel==='map' && <div className="panel-content map-panel-content">
        <div className="map-toolbar gta-map-toolbar"><div><b>KEHA BANG PHLI • SAN PHRAPHANAKHON</b><small>แผนที่เมือง • แสดงถนน ซอย อาคาร และสถานที่จากพิกัดโลกเดียวกับเกม</small></div><span className="map-live-pill">● LIVE GPS</span></div>
        <DistrictPlanMap position={playerMapPosition}/>
        <div className="gta-map-footer"><span>▲ ผู้เล่น</span><span>▰ ถนนหลัก</span><span>━ ถนนซอย</span><span>⌂ บ้าน</span><span>✚ โรงพยาบาล</span><span>▣ ร้านค้า</span><span>✦ ตำรวจ</span></div>
      </div>}
      {panel==='animations' && <div className="panel-content animation-library-panel">
        <div className="info-card"><b>🎭 คลังท่าทางจาก CC0 ภายนอก</b><p>โหลดท่าทางจาก KinemIQ Free Game Animations (CC0-1.0) และแปลงให้เข้ากับโครงกระดูกตัวละครในเกม</p><small>โหลดและเข้ากันได้แล้ว {animationLibrary.length} ท่า • ใช้คลิปจากคลังภายนอก</small></div>
        <label className="animation-select-label">เลือกท่าทาง ({animationLibrary.length} รายการ)</label>
        <select className="animation-select" value={selectedAnimation} onChange={e=>setSelectedAnimation(e.target.value)}>{animationLibrary.map(item=><option key={item.key} value={item.key}>{item.name} • {Number(item.duration||0).toFixed(1)}s</option>)}</select>
        <div className="panel-grid"><button disabled={!animationLibrary.length||!selectedAnimation} onClick={playSelectedAnimation}>▶ เล่นท่าทางที่เลือก</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-play-animation',{detail:{key:'idle',once:false}}))}>ยืนปกติ</button></div>
        {!animationLibrary.length&&<small>กำลังโหลดคลังท่าทางจากไฟล์ CC0 หรือยังไม่พบคลิปที่เข้ากับตัวละคร</small>}
      </div>}
      {panel==='graphics' && <div className="panel-content graphics-settings"><div className="info-card"><b>🎮 กราฟิกแบบปรับตามกำลังเครื่อง</b><p>อุปกรณ์: RAM โดยประมาณ {navigator.deviceMemory||'ไม่เปิดเผย'} GB • การตั้งค่า Auto จะเลือกคุณภาพตามข้อมูลที่เบราว์เซอร์รายงาน ซึ่งอาจไม่ตรงกับ RAM จริง</p></div><div className="panel-grid">{[['auto','⚙️','อัตโนมัติ'],['low','📱','Low • ประหยัดพลังงาน'],['balanced','🏙️','Balanced • ภาพคมชัด'],['high','✨','Ultra • Upscale ภาพสูงสุด']].map(([mode,icon,label])=><button key={mode} className={graphicsMode===mode?'selected':''} onClick={()=>setGraphicsMode(mode)}><b>{icon}</b>{label}{graphicsMode===mode?' ✓':''}</button>)}</div><div className="info-card"><b>ระบบ Adaptive Quality</b><p>ปรับความละเอียดเรนเดอร์แบบ High-DPI, Anti-aliasing, เงาความละเอียดสูง, HDRI และการกรองพื้นผิว PBR ตามกำลัง GPU • มือถือสเปกเริ่มต้นจะลดรายละเอียดบางส่วนอัตโนมัติเพื่อป้องกันเกมค้าง</p><small>โหมดปัจจุบัน: {graphicsMode==='auto'?'Auto':graphicsMode.toUpperCase()}</small></div></div>}
      {panel==='main' && <div className="panel-grid">{[['missions','📋','ภารกิจ'],['jobs','💼','อาชีพ'],['wallet','💰','กระเป๋าเงิน'],['home','🏠','บ้าน'],['wardrobe','👕','แต่งตัว'],['online','🌐','ออนไลน์'],['builder','🏗️','สร้างเมือง'],['admin-vehicles','🚘','เสกรถ']].map(([id,ico,label])=><button key={id} onClick={()=>setPanel(id)}><b>{ico}</b>{label}</button>)}{isGameAdmin&&<button onClick={()=>setPanel('time')}><b>🕒</b>ควบคุมเวลาแอดมิน</button>}<button onClick={()=>{const next=!rainMode;setRainMode(next);window.dispatchEvent(new CustomEvent('game-weather-change',{detail:{rain:next}}));setNotice(next?'เริ่มมีฝนตกในเมืองแล้ว':'ฝนหยุดตกแล้ว');}}><b>🌦️</b>{rainMode?'หยุดฝน':'เริ่มฝนตก'}</button></div>}
      {panel==='admin-vehicles'&&<div className="panel-content"><div className="info-card"><b>🚘 VEHICLE SPAWNER</b><p>เลือกรถหรือมอเตอร์ไซค์จากโมเดล 3D จริง เพื่อสร้างใกล้ตำแหน่งตัวละคร แล้วกด E เพื่อขึ้นขับได้</p></div><div className="admin-vehicle-grid">{[['sedan','🚗','รถเก๋ง PBR'],['pickup','🛻','รถกระบะ PBR'],['police','🚓','รถตำรวจ PBR'],['motorcycle','🏍️','มอเตอร์ไซค์ PBR'],['taxi','🚕','แท็กซี่'],['suv','🚙','รถ SUV'],['delivery','🚐','รถส่งของ'],['kenneySedan','🚘','รถเก๋งสำรอง'],['kenneyPolice','🚔','รถตำรวจสำรอง']].map(([kind,icon,label])=><button key={kind} onClick={()=>spawnAdminVehicle(kind)}><b>{icon}</b><span>{label}</span></button>)}</div><small>โมเดล Mint PBR และโมเดล CC0 Kenney ที่บันเดิลอยู่ในเกม</small></div>}
      {panel==='missions' && <div className="panel-content"><div className="info-card"><b>📦 ส่งพัสดุไปโรงพยาบาลสยามเบย์</b><p>เดินทางไปยัง Siam Bay General Hospital (สัญลักษณ์สีทอง) รับ ฿750 + 100 XP เมื่อเข้าใกล้จุดส่งของ</p><button disabled={!!activeMission} onClick={()=>startMission('ส่งพัสดุไปโรงพยาบาลสยามเบย์',-520,630)}>{activeMission?'กำลังทำภารกิจ':'รับภารกิจ'}</button></div><div className="info-card"><b>🚕 รับ–ส่งผู้โดยสารที่ Grand Siam Mall</b><p>ขับรถไปยังลานหน้า Grand Siam Mall แล้วรับรางวัลเมื่อถึงพื้นที่</p><button disabled={!!activeMission} onClick={()=>startMission('รับ–ส่งผู้โดยสารที่ Grand Siam Mall',420,-330)}>รับภารกิจ</button></div>{activeMission&&<div className="active-task"><b>กำลังทำ: {activeMission}</b><p>เดินทางไปยังวงแหวนสีทองเพื่อจบภารกิจโดยอัตโนมัติ</p></div>}<small>สำเร็จแล้ว {profile.completed} ภารกิจ</small></div>}
      {panel==='jobs' && <div className="panel-grid">{[['🚓','ตำรวจ'],['🚕','คนขับแท็กซี่'],['🛵','ส่งอาหาร'],['🔧','ช่างซ่อมรถ'],['📦','พนักงานส่งพัสดุ'],['🧑‍🍳','พ่อค้าแม่ค้า']].map(([ico,name])=><button key={name} className={profile.job===name?'selected':''} onClick={()=>chooseJob(name)}><b>{ico}</b>{name}{profile.job===name?' ✓':''}</button>)}</div>}
      {panel==='wallet' && <div className="panel-content"><div className="money-card"><small>ยอดเงินในเกม</small><strong>฿ {profile.cash.toLocaleString('th-TH')}</strong><span>ระดับ {profile.level} • {profile.xp} XP</span></div><p>เงินและความคืบหน้าบันทึกไว้ในอุปกรณ์นี้</p><small>ระบบชำระเงินจริงและการซื้อขายระหว่างผู้เล่นยังไม่เปิดใช้งาน</small></div>}
      {panel==='home' && <div className="panel-grid">{[['🏠','อพาร์ตเมนต์เมืองสยามเบย์',1500],['🏡','บ้านชั้นเดียว',12000],['🏢','ห้องชุดใจกลางเมือง',8000]].map(([ico,name,cost])=><button key={name} onClick={()=>buyHome(name,cost)}><b>{ico}</b>{name}<small>฿{cost.toLocaleString('th-TH')}</small></button>)}</div>}
      {panel==='wardrobe' && <div className="panel-content"><b>ชุดตัวละคร</b><div className="panel-grid">{[['👕','ชุดพลเมือง',0x315f78],['👮','ชุดตำรวจ',0x263f75],['🧑‍🔧','ชุดช่าง',0xc17a2c],['🧥','ชุดสตรีท',0x542d70],['🧢','ชุดนักกีฬา',0x2f805e],['🦺','ชุดกู้ภัย',0xc44b32]].map(([ico,name,color])=><button key={name} className={profile.outfit===name?'selected':''} onClick={()=>chooseOutfit(name,color)}><b>{ico}</b>{name}</button>)}</div><b>โมเดลตัวละคร 3D จริง (CC0)</b><div className="panel-grid character-model-grid">{[['casual-walker','🧍','พลเมือง'],['hiker','🥾','นักเดินทาง'],['road-worker','🦺','เจ้าหน้าที่'],['dog-walker','🐕','สตรีท'],['cyclist','🚴','นักกีฬา'],['pit-crew','🧰','ช่างทีมแข่ง']].map(([id,icon,label])=><button key={id} className={(profile.characterAsset||'tevy/people/casual-walker-lod0.glb')===`tevy/people/${id}-lod0.glb`?'selected':''} onClick={()=>chooseCharacterAsset(`tevy/people/${id}-lod0.glb`)}><b>{icon}</b>{label}</button>)}</div><small>เลือกโมเดล rigged ที่มีโครงกระดูกและแอนิเมชันจริง • ปรับสีผิว สีผม และชุดได้ด้านล่าง</small><b>โทนสีผิว</b><div className="color-swatches">{[[0xc98f6d,'ธรรมชาติ'],[0x8d5b43,'แทน'],[0xe0b18d,'สว่าง'],[0x684331,'เข้ม']].map(([c,n])=><button key={n} title={n} style={{background:'#'+c.toString(16)}} onClick={()=>chooseCharacterColor('skinColor',c)}/>)}</div><b>สีผม</b><div className="color-swatches">{[[0x211b19,'ดำ'],[0x68452c,'น้ำตาล'],[0xb58a45,'ทอง'],[0x8a3545,'แดงไวน์'],[0x293d65,'น้ำเงิน']].map(([c,n])=><button key={n} title={n} style={{background:'#'+c.toString(16)}} onClick={()=>chooseCharacterColor('hairColor',c)}/>)}</div><b>ทรงผมและใบหน้า</b><div className="panel-grid"><button className={(profile.avatarParts?.hair||'mint-swept')==='mint-swept'?'selected':''} onClick={()=>chooseAvatarPart('hair','mint-swept')}>💠 ผมปัดเป๋สีฟ้ามิ้นต์</button><button className={profile.avatarParts?.hair==='black'?'selected':''} onClick={()=>chooseAvatarPart('hair','black')}>ผมสีดำ</button><button className={profile.avatarParts?.hair==='none'?'selected':''} onClick={()=>chooseAvatarPart('hair','none')}>ไม่ใส่ทรงผมเสริม</button><button className={profile.avatarParts?.beard!==false?'selected':''} onClick={()=>chooseAvatarPart('beard',!(profile.avatarParts?.beard!==false))}>หนวดเครา</button><button className={profile.avatarParts?.hat?'selected':''} onClick={()=>chooseAvatarPart('hat',!profile.avatarParts?.hat)}>🧢 หมวก</button></div><b>เสื้อผ้าและอุปกรณ์สวมใส่</b><div className="panel-grid"><button className={(profile.avatarParts?.jacket||'black')==='black'?'selected':''} onClick={()=>chooseAvatarPart('jacket','black')}>🧥 แจ็คเก็ตดำ</button><button className={profile.avatarParts?.jacket==='navy'?'selected':''} onClick={()=>chooseAvatarPart('jacket','navy')}>แจ็คเก็ตกรมท่า</button><button className={profile.avatarParts?.shirt==='black'?'selected':''} onClick={()=>chooseAvatarPart('shirt',profile.avatarParts?.shirt==='black'?'white':'black')}>เสื้อยืดขาว/ดำ</button><button className={profile.avatarParts?.pants==='denim'?'selected':''} onClick={()=>chooseAvatarPart('pants',profile.avatarParts?.pants==='denim'?'green':'denim')}>กางเกงเขียว/ยีนส์</button><button className={profile.avatarParts?.shoes==='black'?'selected':''} onClick={()=>chooseAvatarPart('shoes',profile.avatarParts?.shoes==='black'?'white':'black')}>รองเท้าขาว/ดำ</button><button className={profile.avatarParts?.backpack!==false?'selected':''} onClick={()=>chooseAvatarPart('backpack',!(profile.avatarParts?.backpack!==false))}>🎒 กระเป๋าเป้</button><button className={profile.avatarParts?.watch!==false?'selected':''} onClick={()=>chooseAvatarPart('watch',!(profile.avatarParts?.watch!==false))}>⌚ นาฬิกา</button><button className={profile.avatarParts?.chain!==false?'selected':''} onClick={()=>chooseAvatarPart('chain',!(profile.avatarParts?.chain!==false))}>สร้อยเลส</button><button className={profile.avatarParts?.ring!==false?'selected':''} onClick={()=>chooseAvatarPart('ring',!(profile.avatarParts?.ring!==false))}>💍 แหวน</button><button className={profile.avatarParts?.tattoo!==false?'selected':''} onClick={()=>chooseAvatarPart('tattoo',!(profile.avatarParts?.tattoo!==false))}>รอยสัก Old School</button></div><div className="free-color-customizers"><label>สีผมอิสระ<input aria-label="เลือกสีผม" type="color" value={'#'+Number(profile.hairColor??0x211b19).toString(16).padStart(6,'0')} onChange={e=>chooseCharacterColor('hairColor',parseInt(e.target.value.slice(1),16))}/></label><label>สีเสื้อผ้าอิสระ<input aria-label="เลือกสีเสื้อผ้า" type="color" value={'#'+Number(profile.outfitColor??0x315f78).toString(16).padStart(6,'0')} onChange={e=>chooseCharacterColor('outfitColor',parseInt(e.target.value.slice(1),16))}/></label><label>สีผิวอิสระ<input aria-label="เลือกสีผิว" type="color" value={'#'+Number(profile.skinColor??0xc98f6d).toString(16).padStart(6,'0')} onChange={e=>chooseCharacterColor('skinColor',parseInt(e.target.value.slice(1),16))}/></label></div></div>}
      {panel==='builder' && <div className="panel-content builder-content">
        <div className="builder-dock-head"><div><b>🛠️ SOURCE ENGINE • WORLD EDITOR</b><small>เลือกวัตถุเดิม แล้วลากแกน X / Y / Z เพื่อย้ายอย่างแม่นยำ • หมุนและปรับขนาดได้</small></div><button className="builder-dock-close" aria-label="ปิดหน้าสร้างเมือง" onClick={()=>setPanel('')}>✕</button></div><div className="builder-selection-help"><b>SOURCE-STYLE XYZ EDITOR</b><span>เลือกอาคารเดิม บ้านไทย ตึก ร้านค้า ถนน ฟุตบาท ต้นไม้ เสาไฟ และสิ่งตกแต่ง • ใช้ลูกศร X สีแดง / Y สีเขียว / Z สีน้ำเงิน เพื่อย้ายตามแกน • ลากวัตถุเพื่อย้ายบนพื้น • หมุน 360° • ปรับขนาด • ทำสำเนา • ลบเฉพาะชิ้นที่เลือก</span></div>
        <div className="builder-warning">แผนที่ที่แก้ไขบันทึกในอุปกรณ์นี้ • ปุ่มล้างจะลบเฉพาะสิ่งที่สร้างเพิ่ม ไม่ลบเมืองต้นฉบับ</div>
        <div className="builder-categories">{[["all","ทั้งหมด"],["road","ถนน/โครงสร้าง"],["home","ที่อยู่อาศัย"],["business","ร้านค้า/ตลาด"],["streetlife","ร้านริมทาง"],["civic","บริการเมือง"],["industry","อุตสาหกรรม"],["green","สวน/กีฬา"]].map(([key,label])=><button key={key} className={builderCategory===key?"selected":""} onClick={()=>setBuilderCategory(key)}>{label}</button>)}</div>
        <div className="builder-catalog">{[
          ['road','ถนนเมือง','ROAD • 18×8'],['sidewalk','ฟุตบาท/ทางเท้า','SIDEWALK • 18×3.2'],['speedbump','ลูกระนาด','SPEED TABLE • 8.2×0.72'],['bridge','สะพานข้ามคลอง','BRIDGE • 18×34'],['plaza','ลานเมือง','PLAZA • 18×18'],['parking','ลานจอดรถ','PARKING • 20×18'],['water','บ่อน้ำ/แหล่งน้ำ','WATER • 24×18'],
          ['townhouse','ตึกแถวไทย','SHOPHOUSE • 9×13'],['apartment','อพาร์ตเมนต์','RESIDENTIAL • 18×14'],['tower','อาคารสำนักงาน','TOWER • 24×20'],
          ['shop','ร้านค้าชุมชน','SHOP • 10×9'],['seven','ร้านสะดวกซื้อ 24 ชม.','CONVENIENCE • 22×16'],['bigc','ไฮเปอร์มาร์เก็ต','HYPERMARKET • 42×30'],['lotus','ซูเปอร์มาร์เก็ต','SUPERMARKET • 34×26'],
          ['goldshop','ร้านทอง','GOLD • 10×9'],['phone','ร้านซ่อมมือถือ','PHONE • 9×8'],['laundry','ร้านซักอบรีด 24 ชม.','LAUNDRY • 12×9'],['restaurant','ร้านอาหาร','FOOD • 14×12'],
          ['clothing','ร้านขายเสื้อผ้า','FASHION • 16×13'],['barber','ร้านตัดผม','BARBER • 12×11'],['gunshop','ร้านขายอาวุธ (ฉากเกม)','SPECIALTY • 14×12'],['freshmarket','ตลาดสด','FRESH MARKET • 32×28'],['foodcart','รถพ่วงขายอาหาร','STREET CART • 4.8×3.8'],
          ['factory','โรงงาน','FACTORY • 38×30'],['warehouse','คลังสินค้า','WAREHOUSE • 30×24'],['gasstation','ปั๊มน้ำมัน','SERVICE • 26×22'],['autoshop','อู่ซ่อมรถ','AUTO SERVICE • 28×22'],['spraybooth','ศูนย์พ่นสีรถ','PAINT BOOTH • 30×24'],['dealer','โชว์รูมรถ','CAR DEALER • 34×26'],['carwash','ศูนย์ล้างรถ','CAR WASH • 28×22'],
          ['hospital','โรงพยาบาล','HOSPITAL • 30×24'],['police','สถานีตำรวจ','POLICE • 22×18'],['school','โรงเรียน','SCHOOL • 34×30'],
          ['park','สวนสาธารณะ','GREEN • 22×20'],['grass','แปลงหญ้า 3 มิติ','GRASS • 12×12'],['shrub','พุ่มไม้ประดับ','SHRUB • 3D'],['playground','สนามเด็กเล่น','PLAYGROUND • 18×15'],['sport','สนามกีฬา','SPORT • 38×26'],['sportsfield','สนามกีฬา/อัฒจันทร์','STADIUM • 38×28'],['pool','สระว่ายน้ำ','POOL • 22×12'],['tree','ต้นไม้ 3 มิติ','TREE • 3D FOLIAGE'],
          ['canal','คลอง/แหล่งน้ำ','WATER • 40×16'],['streetlight','เสาไฟถนน','LIGHT • 1×1'],['fence','รั้วชุมชน','FENCE • 12×1']
        ].filter(([type])=>builderCategory==='all'||(builderCategory==='road'&&['road','sidewalk','speedbump','bridge','plaza','parking','water','canal','streetlight','fence'].includes(type))||(builderCategory==='home'&&['townhouse','apartment','tower'].includes(type))||(builderCategory==='business'&&['shop','seven','bigc','lotus','goldshop','phone','laundry','restaurant','clothing','barber','gunshop','freshmarket','gasstation','dealer'].includes(type))||(builderCategory==='streetlife'&&['foodcart','restaurant','freshmarket'].includes(type))||(builderCategory==='civic'&&['hospital','police','school'].includes(type))||(builderCategory==='industry'&&['factory','warehouse','autoshop','spraybooth','carwash'].includes(type))||(builderCategory==='green'&&['park','grass','shrub','playground','sport','sportsfield','pool','tree'].includes(type))).map(([type,label,meta])=><button key={type} className={builderType===type?'selected':''} onClick={()=>{setBuilderType(type);window.dispatchEvent(new CustomEvent('game-builder-select',{detail:{type}}));}}><span className="builder-thumb"><BuilderThumbnail type={type}/></span><span className="builder-card-copy"><b>{label}</b><small>{meta}</small></span></button>)}</div><div className="builder-inspector" aria-live="polite">
          <b>{builderSelection?builderSelection.label:'ยังไม่ได้เลือกวัตถุ'}</b>
          {builderSelection?<><small>OBJECT INSPECTOR • แก้ค่าตำแหน่งและสเกลได้โดยตรง</small><div className="builder-numeric-grid">
            {['x','y','z'].map(axis=><label key={axis}>{axis.toUpperCase()} (m)<input type="number" step="0.5" value={Number(builderSelection[axis]).toFixed(1)} onChange={e=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setPosition',axis,value:e.target.value}}))}/></label>)}
            <label>ROTATION (°)<input type="number" step="1" value={(builderSelection.rotation*180/Math.PI).toFixed(0)} onChange={e=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setRotation',value:e.target.value}}))}/></label>
            <label>SCALE (×)<input type="number" min="0.25" max="8" step="0.05" value={builderSelection.scale.toFixed(2)} onChange={e=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'setScale',value:e.target.value}}))}/></label>
          </div></>:<small>แตะโมเดลเดิมในฉากเพื่อเปิดเครื่องมือแกน XYZ และแก้ค่าตัวเลขได้</small>}
        </div><div className="builder-tools"><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'rotate',delta:-Math.PI/12}}))}>↺ หมุนซ้าย 15°</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'rotate',delta:Math.PI/12}}))}>↻ หมุนขวา 15°</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'rotate90'}}))}>⤾ หมุน 90°</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'scale',delta:.1}}))}>＋ ขยาย</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'scale',delta:-.1}}))}>－ ย่อ</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'raise'}}))}>⬆️ ยกสูง 1 ม.</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'lower'}}))}>⬇️ ลดต่ำ 1 ม.</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'duplicate'}}))}>▣ ทำสำเนาอาคาร</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'reset'}}))}>⟲ รีเซ็ตขนาด/มุม</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'deselect'}}))}>ยกเลิกเลือก</button><button className={builderTopDown?'selected':''} onClick={()=>{setBuilderTopDown(true);window.dispatchEvent(new CustomEvent('game-builder-view',{detail:{topDown:true}}));}}>🗺️ มุมมองแผนที่</button><button className={!builderTopDown?'selected':''} onClick={()=>{setBuilderTopDown(false);window.dispatchEvent(new CustomEvent('game-builder-view',{detail:{topDown:false}}));}}>🎮 มุมมอง 3D</button><button onClick={()=>window.dispatchEvent(new Event('game-builder-reset-view'))}>🎯 จัดกึ่งกลางแผนที่</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-transform',{detail:{action:'delete'}}))}>🗑️ ลบที่เลือก</button><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-export'))}>⬇️ ส่งออกแผนที่</button><label className='builder-import'>⬆️ นำเข้าแผนที่<input type='file' accept='application/json,.json' style={{display:'none'}} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());window.dispatchEvent(new CustomEvent('game-builder-import',{detail:data}));}catch{setHint('ไฟล์แผนที่ไม่ถูกต้อง');}e.target.value='';}}/></label><button onClick={()=>window.dispatchEvent(new CustomEvent('game-builder-clear'))}>ล้างสิ่งก่อสร้างที่วาง</button></div><small>แตะวัตถุที่วางไว้เพื่อเลือก แล้วลากเพื่อย้าย • บันทึกใน Local Storage ของอุปกรณ์นี้</small></div>}
      {panel==='online' && <div className="panel-content"><div className="info-card"><b>🌐 ห้องออนไลน์ — เตรียมระบบ</b><p>ตอนนี้เกมยังเป็นโหมดผู้เล่นคนเดียว ข้อมูลตัวละครและระบบเกมบันทึกในเครื่อง ยังไม่มีเซิร์ฟเวอร์ Multiplayer ที่เชื่อมผู้เล่นจริง</p><span className="connection-state">● LOCAL MODE</span></div><p>ขั้นตอนถัดไป: เชื่อมบัญชีผู้เล่น ห้องเกม ตำแหน่งเรียลไทม์ และระบบป้องกันโกงบนเซิร์ฟเวอร์</p></div>}
      {notice&&<div className="game-notice">{notice}<button onClick={()=>setNotice('')}>ตกลง</button></div>}
    </section>}

  </main>;
}

createRoot(document.getElementById('root')).render(<Game />);
