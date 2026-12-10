import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinnedModel } from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createWorldBuilder } from './worldBuilder.js';
import { addThaiTransitStops } from './thaiTransit.js';

/**
 * Fresh, asset-independent world foundation.
 * All primary geometry is procedural so the first frame never depends on GLB/network assets.
 */
export function createFreshWorld(host) {
  const PLAYER_GROUND_OFFSET = 0.025; // Keep the fitted avatar's feet just above the rendered road/terrain surface.
  const PHYSICS_GROUND_TOP = -0.04; // Matches the visible terrain plane at y=-0.04.
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bc8e6);
  scene.fog = new THREE.Fog(0xa8c9d8, 380, 2600);

  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 3200);
  // Conservative WebGL defaults on phones prevent GPU resets after the first frames.
  const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent) || window.matchMedia('(max-width: 760px)').matches;
  const deviceMemoryGB = navigator.deviceMemory || 4;
  const cpuThreads = navigator.hardwareConcurrency || 4;
  const mobilePerformanceTier = mobile && (deviceMemoryGB <= 4 || cpuThreads <= 4);
  const renderer = new THREE.WebGLRenderer({
    antialias: !mobile || !mobilePerformanceTier,
    alpha: false,
    powerPreference: mobile ? 'high-performance' : 'high-performance',
    precision: 'highp',
    stencil: false,
    depth: true,
    preserveDrawingBuffer: false
  });
  // Render at a real device-pixel scale instead of the previous sub-native 0.48–0.62 buffer.
  const graphicsProfiles={
    high:mobile?(mobilePerformanceTier?1.02:1.38):Math.min(window.devicePixelRatio||1,2.25),
    balanced:mobile?(mobilePerformanceTier?0.9:1.12):1.65,
    low:mobile?0.72:1.0,
    auto:mobile?(mobilePerformanceTier?0.88:1.18):1.8
  };
  let activeGraphicsMode=window.__artyGraphicsMode||'high';
  const getGraphicsPixelRatio=()=>Math.min(graphicsProfiles[activeGraphicsMode]||graphicsProfiles.high,mobile?1.45:2.5);
  renderer.setPixelRatio(getGraphicsPixelRatio());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07; // Slightly richer mid-tones while ACES protects sky and metal highlights.
  renderer.info.autoReset = true;
  renderer.sortObjects = true;
  // HDRI is loaded asynchronously so the first playable frame never waits for a network asset.
  const pmremGenerator=new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  let hdriEnvironmentTarget=null;
  let worldDisposed=false;
  const hdriUrl='https://threejs.org/examples/textures/equirectangular/venice_sunset_1k.hdr';
  scene.environmentIntensity=mobile?(mobilePerformanceTier?0.58:0.76):1.0;
  new RGBELoader().setDataType(THREE.HalfFloatType).load(hdriUrl,texture=>{
    if(worldDisposed){texture.dispose();return;}
    try{
      texture.mapping=THREE.EquirectangularReflectionMapping;
      hdriEnvironmentTarget=pmremGenerator.fromEquirectangular(texture);
      scene.environment=hdriEnvironmentTarget.texture;
      scene.environmentIntensity=mobile?(mobilePerformanceTier?0.58:0.76):1.0;
      scene.traverse(object=>{const materials=object.material?(Array.isArray(object.material)?object.material:[object.material]):[];for(const material of materials)if(material&&('envMapIntensity' in material)){material.envMapIntensity=mobile?0.62:1.0;material.needsUpdate=true;}});
      console.info('[ArtyWorld] HDRI environment ready:',hdriUrl);
    }catch(error){console.warn('[ArtyWorld] HDRI environment setup failed; procedural sky remains active.',error);}
    texture.dispose();
  },undefined,error=>console.warn('[ArtyWorld] HDRI unavailable; using procedural sky and PBR fallback.',error));
  // High-quality desktop shadows; phones retain baked/contact shadows to protect GPU memory.
  // Mid/high-tier phones receive a compact real shadow map; entry-level devices retain
  // the cheaper contact/baked shading path to avoid WebGL memory resets.
  renderer.shadowMap.enabled = !mobile || (!mobilePerformanceTier && activeGraphicsMode==='high');
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  if(getComputedStyle(host).position==='static')host.style.position='relative';

  // Tropical daylight sky dome, sun disc and layered volumetric-style cloud meshes.
  const skyDome=new THREE.Mesh(new THREE.SphereGeometry(1100,48,32),new THREE.MeshBasicMaterial({color:0x9bc9e8,side:THREE.BackSide,fog:false}));
  skyDome.userData.dynamic=true;scene.add(skyDome);
  const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(22,40,28),new THREE.MeshBasicMaterial({color:0xfff1c1,fog:false}));
  sunDisc.position.set(-360,260,-720);sunDisc.userData.dynamic=true;scene.add(sunDisc);
  const sunGlowCanvas=document.createElement('canvas');sunGlowCanvas.width=sunGlowCanvas.height=256;
  const sunGlowCtx=sunGlowCanvas.getContext('2d'),sunGradient=sunGlowCtx.createRadialGradient(128,128,8,128,128,126);
  sunGradient.addColorStop(0,'rgba(255,244,210,1)');sunGradient.addColorStop(.12,'rgba(255,222,169,.72)');sunGradient.addColorStop(.42,'rgba(255,194,133,.22)');sunGradient.addColorStop(1,'rgba(255,190,130,0)');
  sunGlowCtx.fillStyle=sunGradient;sunGlowCtx.fillRect(0,0,256,256);
  const sunGlowTexture=new THREE.CanvasTexture(sunGlowCanvas);sunGlowTexture.colorSpace=THREE.SRGBColorSpace;
  const sunGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:sunGlowTexture,color:0xffe0b2,transparent:true,opacity:.68,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
  sunGlow.scale.set(210,210,1);sunGlow.renderOrder=2;scene.add(sunGlow);
  const cloudMat=new THREE.MeshPhysicalMaterial({color:0xf5f7f6,roughness:1,metalness:0,transparent:true,opacity:.9,depthWrite:false,clearcoat:.04});
  const cloudShadeMat=new THREE.MeshStandardMaterial({color:0x9baab3,roughness:1,transparent:true,opacity:.24,depthWrite:false});
  const cloudGroups=[];
  const cloudGeo=new THREE.SphereGeometry(9,mobile?16:28,mobile?12:18);
  for(let i=0;i<(mobile?8:24);i++){
    const cloud=new THREE.Group();
    const puffCount=mobile?4:8;
    for(let p=0;p<puffCount;p++){
      const puff=new THREE.Mesh(cloudGeo,cloudMat);
      const width=1.25+(p%4)*.28;
      puff.scale.set(width,.48+(p%3)*.13,.78+(p%2)*.16);
      puff.position.set((p-(puffCount-1)/2)*6.4,(p%3)*1.45,Math.sin(p*1.4)*2.1);
      cloud.add(puff);
      if(p%2===0){
        const underside=new THREE.Mesh(cloudGeo,cloudShadeMat);
        underside.scale.set(width*.82,.23,.68);
        underside.position.set(puff.position.x,-1.65,puff.position.z+.35);
        cloud.add(underside);
      }
    }
    cloud.userData.dynamic=true;
    cloud.position.set(((i*137)%1100)-550,126+(i%5)*15,-240-((i*83)%850));
    cloud.userData.drift=.8+(i%5)*.19;cloud.userData.gustPhase=i*.73;
    scene.add(cloud);cloudGroups.push(cloud);
  }
  scene.add(new THREE.HemisphereLight(0xd9efff, 0x4c5544, 1.42));
  scene.add(new THREE.AmbientLight(0xfff4e7, 0.24));
  const sun = new THREE.DirectionalLight(0xffe5c1, 2.28);
  sun.position.set(-90, 150, -40);
  sun.castShadow = renderer.shadowMap.enabled;
  sun.shadow.mapSize.set(mobile ? (mobilePerformanceTier?512:1536) : activeGraphicsMode==='high'?4096:2048, mobile ? (mobilePerformanceTier?512:1536) : activeGraphicsMode==='high'?4096:2048);
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.035;
  sun.shadow.camera.left = -140;
  sun.shadow.camera.right = 140;
  sun.shadow.camera.top = 180;
  sun.shadow.camera.bottom = -180;
  scene.add(sun);
  // Cool moon illumination complements the daytime sun without allocating a second shadow map.
  const moonLight=new THREE.DirectionalLight(0x9fbbe8,0);
  moonLight.position.set(180,120,260);moonLight.castShadow=false;scene.add(moonLight);
  const moonDisc=new THREE.Mesh(new THREE.SphereGeometry(12,32,24),new THREE.MeshBasicMaterial({color:0xdce8ff,fog:false}));
  moonDisc.userData.dynamic=true;moonDisc.visible=false;scene.add(moonDisc);
  const skyDayColor=new THREE.Color(0x9bc9e8),skySunsetColor=new THREE.Color(0xd78d70),skyNightColor=new THREE.Color(0x101d35);
  const fogDayColor=new THREE.Color(0xa8c9d8),fogNightColor=new THREE.Color(0x18263b);
  const skyDomeMaterial=skyDome.material;
  const cityLightFixtures=[];
  const cityLightPositions=[[-720,-92],[-430,-92],[-120,-92],[220,-92],[560,-92],[820,-92],[-650,180],[-280,390],[160,590],[620,680]];
  for(let i=0;i<(mobile?5:cityLightPositions.length);i++){
    const [x,z]=cityLightPositions[i];const glow=new THREE.PointLight(0xffbd72,0,115,2);
    glow.position.set(x,8.2,z);scene.add(glow);cityLightFixtures.push(glow);
  }
  // Pink neon is primarily emissive geometry; only a few local lights are used to keep mobile GPU cost low.
  const cityNeonMaterials=[];
  const makeNeonMaterial=(color,intensity=2.6)=>{
    const material=new THREE.MeshStandardMaterial({color:0x241020,emissive:color,emissiveIntensity:intensity,roughness:0.34,metalness:0.16});
    cityNeonMaterials.push({material,intensity});return material;
  };
  const neonPinkMat=makeNeonMaterial(0xff36b7,2.7);
  const neonWindowPink=makeNeonMaterial(0xff6bc8,1.25);
  const neonWindowWarm=makeNeonMaterial(0xffc58c,0.82);
  const neonLightPositions=[[-202.5,245],[202.5,245],[382.5,345],[-382.5,545],[562.5,245],[247.5,445],[0,735],[540,735]];
  const neonLightFixtures=[];
  for(let i=0;i<(mobile?4:neonLightPositions.length);i++){
    const [x,z]=neonLightPositions[i],light=new THREE.PointLight(0xff39b9,0,48,2);
    light.position.set(x,5.2,z);scene.add(light);neonLightFixtures.push(light);
  }
  let worldElapsed=0,rainActive=false,lightningFlash=0;
  // Low-level urban ambience starts only after the player's first gesture (browser autoplay policy).
  let cityAudioContext=null,cityAmbienceNodes=[];
  const startCityAmbience=()=>{
    if(cityAudioContext||!(window.AudioContext||window.webkitAudioContext))return;
    try{
      const AudioCtor=window.AudioContext||window.webkitAudioContext;
      const audio=cityAudioContext=new AudioCtor();
      const master=audio.createGain();master.gain.value=.32;master.connect(audio.destination);
      const rumbleFilter=audio.createBiquadFilter();rumbleFilter.type='lowpass';rumbleFilter.frequency.value=185;rumbleFilter.Q.value=.55;rumbleFilter.connect(master);
      const noiseBuffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);
      const noiseData=noiseBuffer.getChannelData(0);
      for(let i=0;i<noiseData.length;i++)noiseData[i]=(Math.random()*2-1)*.42;
      const trafficNoise=audio.createBufferSource();trafficNoise.buffer=noiseBuffer;trafficNoise.loop=true;
      const noiseGain=audio.createGain();noiseGain.gain.value=.035;trafficNoise.connect(noiseGain);noiseGain.connect(rumbleFilter);trafficNoise.start();
      const engineOsc=audio.createOscillator();engineOsc.type='sawtooth';engineOsc.frequency.value=48;
      const engineGain=audio.createGain();engineGain.gain.value=.006;engineOsc.connect(engineGain);engineGain.connect(rumbleFilter);engineOsc.start();
      const distantTone=audio.createOscillator();distantTone.type='sine';distantTone.frequency.value=73;
      const toneGain=audio.createGain();toneGain.gain.value=.0025;distantTone.connect(toneGain);toneGain.connect(master);distantTone.start();
      cityAmbienceNodes=[master,rumbleFilter,trafficNoise,noiseGain,engineOsc,engineGain,distantTone,toneGain];
      audio.resume?.();
    }catch(error){console.warn('[ArtyWorld] City ambience unavailable:',error);cityAudioContext=null;cityAmbienceNodes=[];}
  };
  window.addEventListener('pointerdown',startCityAmbience,{once:true,passive:true});
  window.addEventListener('keydown',startCityAmbience,{once:true});

  const materialCache=new Map();
  const materialKeyValue=value=>{
    if(value&&typeof value==='object'){
      if(value.uuid)return 'uuid:'+value.uuid;
      if(value.isColor&&typeof value.getHex==='function')return 'color:'+value.getHex();
      if(Array.isArray(value))return value.map(materialKeyValue);
      return Object.keys(value).sort().map(key=>[key,materialKeyValue(value[key])]);
    }
    return value;
  };
  const mat=(color,roughness=0.88,extra={},cache=true)=>{
    if(!cache)return new THREE.MeshStandardMaterial({color,roughness,envMapIntensity:mobile?0.62:1.0,...extra});
    const key=JSON.stringify([materialKeyValue(color),roughness,materialKeyValue(extra)]);
    let material=materialCache.get(key);
    if(!material){material=new THREE.MeshStandardMaterial({color,roughness,envMapIntensity:mobile?0.62:1.0,...extra});materialCache.set(key,material);}
    return material;
  };
  // Compact tileable PBR micro-surfaces. These generated maps add real normal/roughness
  // response to the existing materials without downloading large textures at startup.
  const generatedSurfaceMaps=[];
  function makeMicroSurfaceMaps(seed,roughnessBase,normalStrength=1){
    const size=mobile?128:256,data=new Uint8Array(size*size*4),normalData=new Uint8Array(size*size*4);
    let state=(seed>>>0)||1;
    const random=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};
    const height=new Float32Array(size*size);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x/size,v=y/size;
      const broad=Math.sin(u*Math.PI*16+Math.sin(v*Math.PI*8)*.7)*.16+Math.cos(v*Math.PI*22+Math.sin(u*Math.PI*6)*.5)*.13;
      const grain=(random()-.5)*.52;
      const fleck=(random()>.986?(random()-.5)*.8:0);
      const h=.5+broad+grain+fleck;
      const i=y*size+x;height[i]=h;
      const rough=THREE.MathUtils.clamp(roughnessBase+(random()-.5)*.22+Math.abs(broad)*.12,.08,.99);
      const value=Math.round(rough*255);data[i*4]=data[i*4+1]=data[i*4+2]=value;data[i*4+3]=255;
    }
    const at=(x,y)=>height[((y+size)%size)*size+((x+size)%size)];
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const dx=(at(x+1,y)-at(x-1,y))*normalStrength,dy=(at(x,y+1)-at(x,y-1))*normalStrength;
      const nx=-dx,ny=-dy,nz=1,len=Math.hypot(nx,ny,nz)||1,i=(y*size+x)*4;
      normalData[i]=Math.round((nx/len*.5+.5)*255);
      normalData[i+1]=Math.round((ny/len*.5+.5)*255);
      normalData[i+2]=Math.round((nz/len*.5+.5)*255);normalData[i+3]=255;
    }
    const roughnessMap=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
    roughnessMap.colorSpace=THREE.NoColorSpace;roughnessMap.wrapS=roughnessMap.wrapT=THREE.RepeatWrapping;roughnessMap.generateMipmaps=true;roughnessMap.minFilter=THREE.LinearMipmapLinearFilter;roughnessMap.magFilter=THREE.LinearFilter;roughnessMap.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),mobile?4:12);roughnessMap.needsUpdate=true;
    const normalMap=new THREE.DataTexture(normalData,size,size,THREE.RGBAFormat);
    normalMap.colorSpace=THREE.NoColorSpace;normalMap.wrapS=normalMap.wrapT=THREE.RepeatWrapping;normalMap.generateMipmaps=true;normalMap.minFilter=THREE.LinearMipmapLinearFilter;normalMap.magFilter=THREE.LinearFilter;normalMap.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),mobile?4:12);normalMap.needsUpdate=true;
    generatedSurfaceMaps.push(roughnessMap,normalMap);
    return {roughnessMap,normalMap};
  }
  // These base materials receive unique canvas maps and must not be shared with cached variants.
  const asphalt = mat(0x30383d, 0.98, {}, false);
  const concrete = mat(0xb8b9b2, 0.96, {}, false);
  const grass = mat(0xffffff, 1, {}, false);
  const grassCanvas=document.createElement('canvas');grassCanvas.width=grassCanvas.height=1024;
  const grassCtx=grassCanvas.getContext('2d');grassCtx.scale(2,2);grassCtx.fillStyle='#557d3e';grassCtx.fillRect(0,0,512,512);
  for(let i=0;i<(mobile?3000:18000);i++){
    const shade=Math.floor(Math.random()*48);
    grassCtx.fillStyle='rgba('+Math.floor(45+shade*.55)+','+Math.floor(75+shade)+','+Math.floor(30+shade*.35)+','+(0.12+Math.random()*.22)+')';
    grassCtx.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*3,1+Math.random()*4);
  }
  for(let i=0;i<(mobile?180:900);i++){
    const x=Math.random()*512,y=Math.random()*512;
    grassCtx.strokeStyle=['rgba(154,174,86,.42)','rgba(38,83,34,.45)','rgba(190,177,105,.24)'][i%3];
    grassCtx.lineWidth=1+Math.random()*1.3;
    grassCtx.beginPath();grassCtx.moveTo(x,y);grassCtx.lineTo(x+(Math.random()-.5)*3,y-2-Math.random()*7);grassCtx.stroke();
  }
  const grassTexture=new THREE.CanvasTexture(grassCanvas);
  grassTexture.colorSpace=THREE.SRGBColorSpace;
  grassTexture.wrapS=grassTexture.wrapT=THREE.RepeatWrapping;
  grassTexture.repeat.set(90,110);
  grassTexture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(), mobile ? (mobilePerformanceTier?4:8) : 16);
  grass.map=grassTexture;
  const grassPbr=makeMicroSurfaceMaps(0x6a72,0.94,1.7);
  grass.roughnessMap=grassPbr.roughnessMap;grass.normalMap=grassPbr.normalMap;grass.normalScale.set(.22,.22);
  grass.color.setHex(0xffffff);
  const white = mat(0xf4f0dc, 0.7);
  const yellow = mat(0xf3c84e, 0.65);
  const glass = mat(0x7db5c9, 0.2, { metalness: 0.28 });
  const darkGlass = mat(0x203e50, 0.18, { metalness: 0.38 });
  const buildingMats = [0xd7c8ad,0xc7d3d1,0xd6d0c3,0xc6b9a4,0xabbfc0,0xe0d6c5].map(c => mat(c));
  const roofMats = [0x626c70,0x7d5143,0x4e6470].map(c => mat(c));
  const asphaltTextureCanvas = document.createElement('canvas');
  asphaltTextureCanvas.width = asphaltTextureCanvas.height = 2048;
  const asphaltCtx = asphaltTextureCanvas.getContext('2d');asphaltCtx.scale(2,2);
  asphaltCtx.fillStyle = '#343a3d';
  asphaltCtx.fillRect(0,0,1024,1024);
  for(let i=0;i<(mobile?5000:26000);i++){
    const n=90+Math.floor(Math.random()*90);
    asphaltCtx.fillStyle='rgba('+n+','+n+','+n+','+(Math.random()*0.16)+')';
    const x=Math.random()*1024,y=Math.random()*1024,s=0.5+Math.random()*2.2;
    asphaltCtx.fillRect(x,y,s,s);
  }
  for(let i=0;i<42;i++){
    const x=Math.random()*1024,y=Math.random()*1024;
    asphaltCtx.strokeStyle='rgba(18,22,24,0.2)';
    asphaltCtx.lineWidth=1+Math.random()*2;
    asphaltCtx.beginPath();asphaltCtx.moveTo(x,y);
    asphaltCtx.lineTo(x+(Math.random()-0.5)*100,y+Math.random()*46);
    asphaltCtx.stroke();
  }
  for(let i=0;i<115;i++){
    const x=Math.random()*1024,y=Math.random()*1024,r=3+Math.random()*16;
    const stain=asphaltCtx.createRadialGradient(x,y,0,x,y,r);
    stain.addColorStop(0,'rgba(13,18,20,0.22)');
    stain.addColorStop(0.62,'rgba(18,22,23,0.11)');
    stain.addColorStop(1,'rgba(18,22,23,0)');
    asphaltCtx.fillStyle=stain;asphaltCtx.beginPath();asphaltCtx.ellipse(x,y,r*1.8,r*.55,Math.random()*.25,0,Math.PI*2);asphaltCtx.fill();
  }
  for(let i=0;i<24;i++){
    const x=Math.random()*1024,y=Math.random()*1024;
    asphaltCtx.strokeStyle='rgba(13,18,20,0.12)';asphaltCtx.lineWidth=2+Math.random()*2;
    asphaltCtx.beginPath();asphaltCtx.moveTo(x,y);asphaltCtx.lineTo(x+(Math.random()-.5)*150,y+8+Math.random()*8);asphaltCtx.stroke();
  }
  // Fine branching cracks and repaired seams add close-up road wear without a heavy external texture download.
  for(let i=0;i<(mobile?7:24);i++){
    let x=Math.random()*1024,y=Math.random()*1024,angle=(Math.random()-.5)*Math.PI*.9;
    asphaltCtx.strokeStyle='rgba(10,14,16,0.48)';asphaltCtx.lineWidth=.7+Math.random()*1.2;asphaltCtx.beginPath();asphaltCtx.moveTo(x,y);
    const segments=4+Math.floor(Math.random()*8);
    for(let s=0;s<segments;s++){angle+=(Math.random()-.5)*.72;x+=Math.cos(angle)*(9+Math.random()*20);y+=Math.sin(angle)*(7+Math.random()*16);asphaltCtx.lineTo(x,y);}
    asphaltCtx.stroke();
    if(i%2===0){asphaltCtx.strokeStyle='rgba(135,139,137,0.16)';asphaltCtx.lineWidth=.65;asphaltCtx.beginPath();asphaltCtx.moveTo(x-5,y-4);asphaltCtx.lineTo(x+3,y+2);asphaltCtx.stroke();}
  }
  for(let i=0;i<(mobile?4:13);i++){
    const x=Math.random()*1024,y=Math.random()*1024,w=12+Math.random()*34,h=5+Math.random()*13;
    asphaltCtx.fillStyle='rgba(22,27,29,0.22)';asphaltCtx.beginPath();asphaltCtx.ellipse(x,y,w,h,Math.random()*.3,0,Math.PI*2);asphaltCtx.fill();
    asphaltCtx.strokeStyle='rgba(125,130,128,0.16)';asphaltCtx.lineWidth=1;asphaltCtx.stroke();
  }
  const asphaltTexture=new THREE.CanvasTexture(asphaltTextureCanvas);
  asphaltTexture.colorSpace=THREE.SRGBColorSpace;
  asphaltTexture.wrapS=asphaltTexture.wrapT=THREE.RepeatWrapping;
  asphaltTexture.repeat.set(2,72); // Repeat grain in world space so the long road never stretches into parallel bands.
  asphaltTexture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(), mobile ? (mobilePerformanceTier?4:8) : 16);
  asphalt.map=asphaltTexture;
  const asphaltPbr=makeMicroSurfaceMaps(0xa551,0.91,2.1);
  asphalt.roughnessMap=asphaltPbr.roughnessMap;asphalt.normalMap=asphaltPbr.normalMap;asphalt.normalScale.set(.42,.42);
  const asphaltReliefTexture=asphaltTexture.clone();
  asphaltReliefTexture.colorSpace=THREE.NoColorSpace;
  asphaltReliefTexture.needsUpdate=true;
  asphalt.bumpMap=asphaltReliefTexture;
  asphalt.bumpScale=0.022;
  asphalt.color.setHex(0xffffff);
  const concreteCanvas=document.createElement('canvas');
  concreteCanvas.width=concreteCanvas.height=1024;
  const concreteCtx=concreteCanvas.getContext('2d');concreteCtx.scale(2,2);
  concreteCtx.fillStyle='#aaa9a2';concreteCtx.fillRect(0,0,512,512);
  for(let i=0;i<(mobile?1800:9000);i++){
    const shade=100+Math.floor(Math.random()*75);
    concreteCtx.fillStyle='rgba('+shade+','+shade+','+shade+','+(Math.random()*0.12)+')';
    const x=Math.random()*512,y=Math.random()*512,s=0.5+Math.random()*2;
    concreteCtx.fillRect(x,y,s,s);
  }
  concreteCtx.strokeStyle='rgba(53,57,56,0.24)';concreteCtx.lineWidth=2;
  for(let x=0;x<=512;x+=128){concreteCtx.beginPath();concreteCtx.moveTo(x,0);concreteCtx.lineTo(x,512);concreteCtx.stroke();}
  for(let y=0;y<=512;y+=128){concreteCtx.beginPath();concreteCtx.moveTo(0,y);concreteCtx.lineTo(512,y);concreteCtx.stroke();}
  // Hairline fractures between sidewalk slabs; sparse on mobile to keep canvas generation inexpensive.
  for(let i=0;i<(mobile?5:18);i++){
    let x=Math.random()*512,y=Math.random()*512,angle=Math.random()*Math.PI*2;
    concreteCtx.strokeStyle='rgba(48,50,48,0.34)';concreteCtx.lineWidth=.6+Math.random()*.8;concreteCtx.beginPath();concreteCtx.moveTo(x,y);
    for(let s=0;s<3+Math.floor(Math.random()*5);s++){angle+=(Math.random()-.5)*.85;x+=Math.cos(angle)*(5+Math.random()*12);y+=Math.sin(angle)*(4+Math.random()*10);concreteCtx.lineTo(x,y);}
    concreteCtx.stroke();
  }
  const concreteTexture=new THREE.CanvasTexture(concreteCanvas);
  concreteTexture.colorSpace=THREE.SRGBColorSpace;
  concreteTexture.wrapS=concreteTexture.wrapT=THREE.RepeatWrapping;
  concreteTexture.repeat.set(1,10);
  concreteTexture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(), mobile ? (mobilePerformanceTier?4:8) : 16);
  concrete.map=concreteTexture;
  const concretePbr=makeMicroSurfaceMaps(0xc04c,0.96,1.55);
  concrete.roughnessMap=concretePbr.roughnessMap;concrete.normalMap=concretePbr.normalMap;concrete.normalScale.set(.28,.28);
  const concreteReliefTexture=concreteTexture.clone();concreteReliefTexture.colorSpace=THREE.NoColorSpace;concreteReliefTexture.needsUpdate=true;
  concrete.bumpMap=concreteReliefTexture;concrete.bumpScale=.035;
  concrete.color.setHex(0xffffff);
  const facadeTextureCache=new Map();
  function getFacadeTexture(variant=0){
    const key=variant%6;
    if(facadeTextureCache.has(key))return facadeTextureCache.get(key);
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=2048;
    const ctx=canvas.getContext('2d');ctx.scale(2,2);
    const palettes=[
      ['#aeb6b5','#d7d1c6'],['#9baeb7','#d2d8d6'],['#bcae9b','#e4d7c4'],
      ['#8d999c','#c5ccca'],['#b7b8b0','#e0ded5'],['#a58f80','#d2bba6']
    ];
    const colors=palettes[key];
    ctx.fillStyle=colors[0];ctx.fillRect(0,0,512,1024);
    for(let i=0;i<(mobile?2200:9000);i++){
      const v=Math.random()>0.5?255:25;
      ctx.fillStyle='rgba('+v+','+v+','+v+',0.035)';
      ctx.fillRect(Math.random()*512,Math.random()*1024,1+Math.random()*3,1+Math.random()*8);
    }
    const floors=8,cols=4,marginX=34,marginY=28,cellW=108,cellH=116;
    for(let f=0;f<floors;f++){
      const y=marginY+f*cellH;
      ctx.fillStyle=colors[1];ctx.fillRect(0,y+cellH-10,512,10);
      for(let c=0;c<cols;c++){
        const x=marginX+c*cellW;
        const grad=ctx.createLinearGradient(x,y,x+75,y+82);
        grad.addColorStop(0,'#17313e');grad.addColorStop(0.48,'#53717d');grad.addColorStop(1,'#192f3b');
        ctx.fillStyle=grad;ctx.fillRect(x,y+12,74,78);
        ctx.fillStyle='rgba(220,240,246,0.33)';ctx.fillRect(x+9,y+18,7,62);
        ctx.fillStyle='rgba(255,255,255,0.17)';ctx.fillRect(x+42,y+18,3,62);
        ctx.strokeStyle='#d1d0c7';ctx.lineWidth=5;ctx.strokeRect(x-3,y+9,80,84);
        ctx.fillStyle='rgba(28,39,44,0.42)';ctx.fillRect(x,y+82,74,9);
      }
    }
    ctx.fillStyle='rgba(54,65,68,0.18)';ctx.fillRect(0,0,20,1024);ctx.fillRect(492,0,20,1024);
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(), mobile ? (mobilePerformanceTier?4:8) : 16);
    facadeTextureCache.set(key,texture);
    return texture;
  }

  // Reuse box geometries for repeated road markings, curbs, furniture and building details.
  const boxGeometryCache=new Map();
  const getBoxGeometry=(w,h,d)=>{
    const key=w+'|'+h+'|'+d;
    let geometry=boxGeometryCache.get(key);
    if(!geometry){geometry=new THREE.BoxGeometry(w,h,d);boxGeometryCache.set(key,geometry);}
    return geometry;
  };
  const boxBatches=new Map();
  const boxMatrixDummy=new THREE.Object3D();
  let boxBatchesFlushed=false;
  const addBox = (w,h,d,material,x,y,z,parent=scene,cast=true) => {
    const geometry=getBoxGeometry(w,h,d);
    if(!boxBatchesFlushed&&!Array.isArray(material)){
      const key=parent.uuid+'|'+geometry.uuid+'|'+material.uuid+'|'+(cast?1:0);
      let batch=boxBatches.get(key);
      if(!batch){batch={parent,geometry,material,cast,matrices:[]};boxBatches.set(key,batch);}
      boxMatrixDummy.position.set(x,y,z);boxMatrixDummy.rotation.set(0,0,0);boxMatrixDummy.scale.set(1,1,1);boxMatrixDummy.updateMatrix();
      batch.matrices.push(boxMatrixDummy.matrix.clone());
      return null;
    }
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);mesh.castShadow=cast;mesh.receiveShadow=true;parent.add(mesh);
    return mesh;
  };
  const makeEditableMapGroup=(name,key,x=0,z=0,rotation=0)=>{
    const group=new THREE.Group();group.name=name;group.position.set(x,0,z);group.rotation.y=rotation;
    group.userData={editorSelectable:true,editorKind:'road',editorLabel:name,editorKey:'map:'+key,editorNoOverlap:true,worldSolid:false};
    scene.add(group);return group;
  };
  // Partition static geometry into local world cells so the camera can frustum-cull distant districts.
  // A single city-wide merged mesh defeats culling and submits the whole map every frame.
  const staticBatchCellSize=180;
  const staticBounds=new THREE.Box3();
  const staticCenter=new THREE.Vector3();
  function staticSpatialCell(object){
    staticBounds.setFromObject(object);
    staticBounds.getCenter(staticCenter);
    return Math.floor(staticCenter.x/staticBatchCellSize)+'|'+Math.floor(staticCenter.z/staticBatchCellSize);
  }
  // Merge the remaining static meshes by material and vertex layout after Instancing repeated boxes.
  // This is intentionally limited to non-transparent, non-animated and non-LOD-managed objects.
  function mergeStaticMeshes(){
    scene.updateMatrixWorld(true);
    const buckets=new Map();
    scene.traverse(object=>{
      if(!object.isMesh||object.isInstancedMesh||object.isSkinnedMesh||object.morphTargetInfluences)return;
      if(object.userData?.dynamic||object.userData?.lodManaged||object.userData?.groundCollider||object.userData?.staticBatch)return;
      if(!object.visible||object.renderOrder!==0||object.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender)return;
      const material=object.material,geometry=object.geometry;
      if(!material||Array.isArray(material)||(!material.isMeshStandardMaterial&&!material.isMeshBasicMaterial)||material.transparent||material.opacity<1||material.depthWrite===false)return;
      if(geometry?.morphAttributes&&Object.keys(geometry.morphAttributes).length)return;
      if(geometry?.drawRange&&(geometry.drawRange.start!==0||geometry.drawRange.count!==Infinity))return;
      let ancestor=object.parent,blocked=false;
      while(ancestor&&ancestor!==scene){
        if(ancestor.userData?.dynamic||ancestor.userData?.lodManaged||ancestor.userData?.editorSelectable||!ancestor.visible){blocked=true;break;}
        ancestor=ancestor.parent;
      }
      if(blocked)return;
      const attributes=Object.keys(geometry.attributes).sort().map(name=>{
        const a=geometry.attributes[name];
        return name+':'+a.itemSize+':'+a.normalized+':'+a.array.constructor.name;
      }).join(',');
      const key=material.uuid+'|'+attributes+'|'+(geometry.index?'indexed':'nonindexed')+'|'+staticSpatialCell(object);
      let bucket=buckets.get(key);
      if(!bucket){bucket={material,attributes,geometries:[],objects:[]};buckets.set(key,bucket);}
      const clone=geometry.clone();clone.applyMatrix4(object.matrixWorld);clone.clearGroups();
      bucket.geometries.push(clone);bucket.objects.push(object);
    });
    let mergedCount=0,sourceCount=0;
    for(const bucket of buckets.values()){
      if(bucket.geometries.length<2){for(const geometry of bucket.geometries)geometry.dispose();continue;}
      let merged=null;
      try{merged=mergeGeometries(bucket.geometries,false);}catch(error){console.warn('[ArtyWorld] Static merge skipped:',error);}
      for(const geometry of bucket.geometries)geometry.dispose();
      if(!merged)continue;
      merged.computeBoundingSphere();
      const mesh=new THREE.Mesh(merged,bucket.material);
      mesh.name='Merged static city geometry';mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=true;mesh.userData.staticBatch=true;
      scene.add(mesh);
      for(const object of bucket.objects)if(object.parent)object.parent.remove(object);
      mergedCount++;sourceCount+=bucket.objects.length;
    }
    return {batches:mergedCount,meshes:sourceCount};
  }
  // Batch static meshes across otherwise-static groups into shared instanced draw calls.
  // Dynamic actors, animated sky/clouds, LOD-managed buildings and imported models stay independent.
  function batchStaticMeshes(){
    scene.updateMatrixWorld(true);
    const buckets=new Map(),removeAfter=[];
    scene.traverse(object=>{
      if(!object.isMesh||object.isInstancedMesh||object.isSkinnedMesh||object.morphTargetInfluences)return;
      if(object.userData?.dynamic||object.userData?.lodManaged||object.userData?.groundCollider)return;
      if(!object.visible||object.renderOrder!==0||object.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender)return;
      const material=object.material;
      if(!material||Array.isArray(material)||(!material.isMeshStandardMaterial&&!material.isMeshBasicMaterial)||material.transparent||material.opacity<1||material.depthWrite===false)return;
      if(object.geometry?.morphAttributes&&Object.keys(object.geometry.morphAttributes).length)return;
      let ancestor=object.parent,blocked=false;
      while(ancestor&&ancestor!==scene){
        if(ancestor.userData?.dynamic||ancestor.userData?.lodManaged||ancestor.userData?.editorSelectable){blocked=true;break;}
        ancestor=ancestor.parent;
      }
      if(blocked)return;
      const key=object.geometry.uuid+'|'+material.uuid+'|'+object.renderOrder+'|'+staticSpatialCell(object);
      let bucket=buckets.get(key);
      if(!bucket){bucket={geometry:object.geometry,material,renderOrder:object.renderOrder,items:[]};buckets.set(key,bucket);}
      bucket.items.push({object,matrix:object.matrixWorld.clone()});
    });
    let batches=0,meshes=0;
    for(const bucket of buckets.values()){
      if(bucket.items.length<2)continue;
      const batch=new THREE.InstancedMesh(bucket.geometry,bucket.material,bucket.items.length);
      batch.name='Batched static city geometry';batch.count=bucket.items.length;
      batch.castShadow=false;batch.receiveShadow=false;batch.frustumCulled=true;batch.renderOrder=bucket.renderOrder;
      for(let i=0;i<bucket.items.length;i++){
        batch.setMatrixAt(i,bucket.items[i].matrix);
        removeAfter.push(bucket.items[i].object);
      }
      batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();
      scene.add(batch);batches++;meshes+=bucket.items.length;
    }
    for(const object of removeAfter)if(object.parent)object.parent.remove(object);
    return {batches,meshes};
  }
  function flushBoxBatches(){
    if(boxBatchesFlushed)return;
    boxBatchesFlushed=true;
    for(const batch of boxBatches.values()){
      if(batch.matrices.length===1){
        const mesh=new THREE.Mesh(batch.geometry,batch.material);
        batch.matrices[0].decompose(mesh.position,mesh.quaternion,mesh.scale);
        mesh.castShadow=batch.cast;mesh.receiveShadow=true;batch.parent.add(mesh);
        continue;
      }
      const mesh=new THREE.InstancedMesh(batch.geometry,batch.material,batch.matrices.length);
      mesh.name='Batched static city boxes';mesh.count=batch.matrices.length;
      mesh.castShadow=batch.cast;mesh.receiveShadow=true;
      for(let i=0;i<batch.matrices.length;i++)mesh.setMatrixAt(i,batch.matrices[i]);
      mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();batch.parent.add(mesh);
    }
    boxBatches.clear();
  }

  // Continuous terrain: a broad green ground plane beneath the whole playable district.
  // Its top surface is at y=-0.04; roads and segmented sidewalks sit slightly above it.
  // Canal and creek footprints are cut out of the terrain so the water sits below the banks,
  // rather than being hidden underneath one uninterrupted ground plane.
  const creekPoints=[[790,770],[825,815],[865,875],[910,950],[945,1020],[980,1085],[1020,1180]];
  const terrainShape=new THREE.Shape();
  terrainShape.moveTo(-1100,-1550);
  terrainShape.lineTo(1100,-1550);
  terrainShape.lineTo(1100,1050);
  terrainShape.lineTo(-1100,1050);
  terrainShape.closePath();
  function addTerrainWaterHole(worldPoints){
    const localPoints=worldPoints.map(([x,z])=>[x,-z]);
    let signedArea=0;
    for(let i=0;i<localPoints.length;i++){
      const a=localPoints[i],b=localPoints[(i+1)%localPoints.length];
      signedArea+=a[0]*b[1]-b[0]*a[1];
    }
    if(signedArea>0)localPoints.reverse();
    const hole=new THREE.Path();
    localPoints.forEach(([x,y],i)=>{if(i===0)hole.moveTo(x,y);else hole.lineTo(x,y);});
    hole.closePath();
    terrainShape.holes.push(hole);
  }
  for(const z of [-245,735])addTerrainWaterHole([[-760,z-19],[760,z-19],[760,z+19],[-760,z+19]]);
  // One continuous cut-out follows the full creek centreline; joined segment holes would overlap.
  const creekLeft=[],creekRight=[];
  for(let i=0;i<creekPoints.length;i++){
    const p=creekPoints[i],prev=creekPoints[Math.max(0,i-1)],next=creekPoints[Math.min(creekPoints.length-1,i+1)];
    const d1x=p[0]-prev[0],d1z=p[1]-prev[1],d2x=next[0]-p[0],d2z=next[1]-p[1];
    const l1=Math.hypot(d1x,d1z)||1,l2=Math.hypot(d2x,d2z)||1;
    let nx=-(d1z/l1+d2z/l2),nz=(d1x/l1+d2x/l2);
    const nLen=Math.hypot(nx,nz)||1;nx/=nLen;nz/=nLen;
    const scale=i===0||i===creekPoints.length-1?17:17/Math.max(0.65,Math.abs(nx*(-d1z/l1)+nz*(d1x/l1)));
    creekLeft.push([p[0]+nx*scale,p[1]+nz*scale]);
    creekRight.push([p[0]-nx*scale,p[1]-nz*scale]);
  }
  addTerrainWaterHole([...creekLeft,...creekRight.reverse()]);
  addTerrainWaterHole([[745,1082],[835,1082],[835,1158],[745,1158]]);
  const terrainGeometry=new THREE.ShapeGeometry(terrainShape,2);
  const terrainPositions=terrainGeometry.attributes.position;
  const terrainUvs=terrainGeometry.attributes.uv;
  for(let i=0;i<terrainPositions.count;i++){
    terrainUvs.setXY(i,(terrainPositions.getX(i)+1100)/2200,(terrainPositions.getY(i)+1550)/2600);
  }
  terrainUvs.needsUpdate=true;
  const terrain = new THREE.Mesh(
    terrainGeometry,
    new THREE.MeshStandardMaterial({ color: 0x6f984d, roughness: 1, metalness: 0 })
  );
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.set(0, -0.04, 0);
  terrain.receiveShadow = true;
  terrain.userData.groundCollider = true;
  terrain.material.map=grassTexture;
  terrain.material.color.setHex(0xffffff);
  terrain.material.map.repeat.set(220,260);
  scene.add(terrain);

  // Dense 3D grass blades with a shared wind shader; instancing keeps draw calls low.
  const grassWindMaterials=[];
  function addGrassPatch(centerX,centerZ,width,depth,count){
    const vertices=[],indices=[];
    const bladeHeight=.34,bladeWidth=.048;
    vertices.push(-bladeWidth/2,0,0,bladeWidth/2,0,0,bladeWidth*.22,bladeHeight*.62,.035,0,bladeHeight,.07);
    indices.push(0,1,2,2,1,3);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    if(count<=0){geometry.dispose();return;}
    const bladeMat=new THREE.MeshStandardMaterial({color:0x7da34f,roughness:.96,side:THREE.DoubleSide});
    bladeMat.onBeforeCompile=shader=>{
      shader.uniforms.uGrassTime={value:0};
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float uGrassTime;');
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        float bladeWeight=clamp(position.y/.34,0.0,1.0);
        float windPhase=uGrassTime*1.55+instanceMatrix[3].x*.047+instanceMatrix[3].z*.039;
        float gust=sin(uGrassTime*.42+instanceMatrix[3].x*.009+instanceMatrix[3].z*.012)*.38+.72;
        transformed.x+=sin(windPhase)*bladeWeight*.17*gust;
        transformed.z+=cos(windPhase*.73)*bladeWeight*.095*gust;`);
      bladeMat.userData.windUniforms=shader.uniforms;
    };
    bladeMat.customProgramCacheKey=()=> 'arty-grass-wind-v2';
    grassWindMaterials.push(bladeMat);
    const mesh=new THREE.InstancedMesh(geometry,bladeMat,count);
    const dummy=new THREE.Object3D();
    const colors=[0x638c43,0x7da34f,0x91a957,0x547d3c,0xa0ad5a,0x73954a];
    for(let i=0;i<count;i++){
      dummy.position.set(centerX+(Math.random()-.5)*width,-.015,centerZ+(Math.random()-.5)*depth);
      dummy.rotation.set((Math.random()-.5)*.2,Math.random()*Math.PI*2,0);
      const scale=.62+Math.random()*1.48;dummy.scale.set(scale,scale,scale);
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,new THREE.Color(colors[i%colors.length]));
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.receiveShadow=true;mesh.castShadow=false;mesh.frustumCulled=false;scene.add(mesh);
  }
  const grassPatches=[[-110,40,145,180,2200],[110,120,145,220,2200],[-105,420,150,250,1800],[105,510,150,260,1800]];
  for(const patch of grassPatches)addGrassPatch(...patch.slice(0,4),mobile?420:patch[4]);

  // Khaha Bang Phli reference layout: Route 1006 runs east-west above the housing estate.
  // Route 3268 enters diagonally from the south-west and joins 1006 near the industrial edge.
  const roadMark=mat(0xe7e6d8,0.72),yellowLine=mat(0xe3c34d,0.72);
  // Route 1006 is the left-to-right, four-lane arterial shown in the satellite references:
  // two lanes in each direction, a double centre line and clear outer edge markings.
  const arterial1006=makeEditableMapGroup('ถนนสายหลัก 1006','arterial-1006');
  addBox(1820,0.24,34,asphalt,0,-0.12,-78,arterial1006,false);
  for(const z of [-94,-62])addBox(1600,0.035,0.28,roadMark,0,0.025,z,arterial1006,false);
  for(const z of [-78.58,-77.42])addBox(1600,0.035,0.22,yellowLine,0,0.03,z,arterial1006,false);
  for(const z of [-86.5,-69.5]){
    for(let x=-790;x<800;x+=15){
      if(Math.abs(x+203)>42)addBox(7.2,0.028,0.18,roadMark,x,0.025,z,arterial1006,false);
    }
  }
  // A proper zebra crossing and stop bars mark the Route 3268 / Route 1006 junction.
  // The crossing is kept inside the arterial footprint and does not cover the side streets.
  const crosswalkMat=mat(0xf0eee4,0.82);
  for(const centerX of [-203,-120,120]){
    for(let x=centerX-26;x<=centerX+26;x+=4)addBox(2.05,0.045,29,crosswalkMat,x,0.035,-78,arterial1006,false);
    for(const x of [centerX-34,centerX+34])addBox(1.25,0.045,31,roadMark,x,0.04,-78,arterial1006,false);
  }
  // The four main-junction signal heads use the bundled traffic-light GLB models below.
  // Route 3268 is the diagonal connector joining the arterial; its path is kept clear of sidewalks.
  function addDiagonalRoad(x1,z1,x2,z2,width,material,y=-0.12){
    const dx=x2-x1,dz=z2-z1,length=Math.hypot(dx,dz);
    const group=makeEditableMapGroup('ถนนเชื่อมต่อ 3268','arterial-3268',(x1+x2)/2,(z1+z2)/2,Math.atan2(dx,dz));
    group.position.y=y;
    addBox(width,0.22,length,material,0,0,0,group,false);
    scene.add(group);
    return {group,angle:group.rotation.y,length};
  }
  // Route 3268 is now an outer arterial, offset west of the built-up plan.
  // Short access links reconnect it to Route 1006 and the residential edge without cutting through lots.
  const route3268=addDiagonalRoad(-980,1250,-820,-260,28,asphalt);
  for(let z=-245;z<1240;z+=22){
    const t=(1250-z)/1510,x=-980+160*t;
    const g=new THREE.Group();
    g.position.set(x,0.018,z);
    g.rotation.y=route3268.angle;
    addBox(0.18,0.025,9,yellowLine,0,0,0,g,false);
    scene.add(g);
  }
  // Short feeder roads meet the eastern shoulder and enter the urban grid at separate junctions.
  for(const z of [95,295,495,695]){
    const routeX=-980+160*((1250-z)/1510),startX=routeX+14,endX=-750;
    const width=endX-startX,centerX=(startX+endX)/2;
    const link=makeEditableMapGroup('ทางเชื่อมถนน 3268 เข้าเมือง','route-3268-link-'+z,centerX,z);
    addBox(width,0.2,10,asphalt,0,-0.13,0,link,false);
    for(let x=startX+12;x<endX;x+=18)addBox(2.8,0.025,0.12,roadMark,x-centerX,0.005,0,link,false);
  }
  const route3268At1006=-980+160*((1250-(-78))/1510);
  const route3268MainLink=makeEditableMapGroup('ทางเชื่อมถนน 3268 กับถนน 1006','route-3268-link-1006',route3268At1006,-78,route3268.angle);
  addBox(34,0.2,18,asphalt,0,-0.13,0,route3268MainLink,false);
  // Route 3268 is a continuous, level road laid directly over the canal corridors.
  // The water remains in the canal bed but is fully covered beneath the carriageway;
  // no raised bridge deck, steep ramps, or vertical road step is left at either crossing.
  for(const bridgeCrossZ of [-245,735]){
    const bridgeCrossX=-980+160*((1250-bridgeCrossZ)/1510);
    const roadOverlay=makeEditableMapGroup('ถนน 3268 ทับแนวคลอง','route-3268-canal-road-'+bridgeCrossZ,bridgeCrossX,bridgeCrossZ,route3268.angle);
    roadOverlay.position.y=0;
    // Match the surrounding arterial road surface height exactly (top at y=-0.03).
    addBox(31,0.2,58,asphalt,0,-0.13,0,roadOverlay,false);
    addBox(.22,.025,56,roadMark,-14.6,-0.005,0,roadOverlay,false);
    addBox(.22,.025,56,roadMark,14.6,-0.005,0,roadOverlay,false);
    for(let z=-24;z<=24;z+=8)addBox(.16,.025,3,yellowLine,0,-0.005,z,roadOverlay,false);
  }
  // Every primary access road and residential street is now an independently editable map object.
  for(const z of [-145,-205]){
    const road=makeEditableMapGroup('ถนนเขตอุตสาหกรรม','industrial-road-'+z,0,z);
    addBox(1500,0.2,10,asphalt,0,-0.13,0,road,false);
  }
  for(const x of [-150,-75,0,75,150]){
    const road=makeEditableMapGroup('ถนนบริการโรงงาน','factory-access-'+x,x,-160);
    addBox(10,0.2,135,asphalt,0,-0.13,0,road,false);
  }
  // The residential street grid follows the long north-south blocks in the satellite images.
  const soiXs=[-120,-60,0,60,120],soiZs=[-5,95,195,295,395,495,595,695];
  for(const x of soiXs){
    const road=makeEditableMapGroup('ถนนซอยแนวตั้ง','soi-vertical-'+x,x,345);
    addBox(9,0.2,760,asphalt,0,-0.13,0,road,false);
  }
  for(const z of soiZs){
    const road=makeEditableMapGroup('ถนนซอยแนวนอน','soi-horizontal-'+z,0,z);
    addBox(1500,0.2,9,asphalt,0,-0.13,0,road,false);
    for(let x=-745;x<750;x+=18)addBox(2.6,0.025,0.12,roadMark,x,0.005,0,road,false);
  }

  // Utility poles, cross-arms, insulators and overhead cables along the arterial,
  // industrial access streets and every residential soi.
  const utilityMetal=mat(0x485158,0.58,{metalness:0.42});
  const utilityConcrete=mat(0x858982,0.92);
  const utilityWire=mat(0x252d31,0.52,{metalness:0.62});
  const utilityLampMat=mat(0xffe9b5,0.42,{emissive:0xffc66b,emissiveIntensity:0.72});
  function addPowerPole(x,z,rotation=0,lampDirection=null){
    const pole=new THREE.Group();
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.23,9.2,9),utilityConcrete);
    shaft.position.y=4.6;shaft.castShadow=true;pole.add(shaft);
    const cross=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.13,0.16),utilityMetal);
    cross.position.set(0,8.35,0);pole.add(cross);
    for(const px of [-0.78,0,0.78]){
      const insulator=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.095,0.42,8),mat(0xd9ded8,0.42));
      insulator.position.set(px,8.62,0);pole.add(insulator);
    }
    const transformer=new THREE.Mesh(new THREE.BoxGeometry(0.72,0.82,0.72),utilityMetal);
    transformer.position.set(0.38,7.1,0.34);pole.add(transformer);
    if(lampDirection){
      const [worldDx,worldDz]=lampDirection;
      const dx=worldDx*Math.cos(rotation)-worldDz*Math.sin(rotation),dz=worldDx*Math.sin(rotation)+worldDz*Math.cos(rotation);
      const arm=new THREE.Mesh(new THREE.BoxGeometry(1.65,0.12,0.12),utilityMetal);
      arm.position.set(dx*.72,7.18,dz*.72);arm.rotation.y=Math.atan2(-dz,dx);pole.add(arm);
      const head=new THREE.Mesh(new THREE.BoxGeometry(0.72,0.2,0.42),utilityLampMat);
      head.position.set(dx*1.42,7.1,dz*1.42);head.rotation.y=Math.atan2(-dz,dx);pole.add(head);
    }
    pole.position.set(x,0,z);pole.rotation.y=rotation;
    pole.userData={editorSelectable:true,editorKind:'streetlight',editorLabel:'เสาไฟฟ้าและสายสื่อสาร',editorKey:'map:utility-pole:'+x+':'+z,editorNoOverlap:true,worldSolid:true};
    scene.add(pole);
  }
  // Main arterial poles are generated once along both road verges below.
  // Industrial north-south access roads: poles stay on the west verge, outside asphalt.
  const industrialPoleRows=[];
  for(const x of [-150,-75,0,75,150]){
    for(let z=-205;z<=-145;z+=30){const p={x:x-8,z};addPowerPole(p.x,p.z,0,[1,0]);industrialPoleRows.push(p);}
  }
  // Industrial east-west access roads use a separate verge row.
  for(const z of [-145,-205])for(let x=-700;x<=700;x+=105){const p={x,z:z-8};addPowerPole(p.x,p.z,Math.PI/2,[0,1]);industrialPoleRows.push(p);}
  for(const x of soiXs){
    for(let z=-15;z<=700;z+=90){addPowerPole(x-8,z,0,[1,0]);}
  }
  // Smaller low-voltage poles along east-west neighbourhood roads, extended across the full city grid.
  for(const z of soiZs){
    for(let x=-700;x<=700;x+=102){addPowerPole(x,z-8,Math.PI/2,[0,1]);}
  }
  // Extend the arterial utility corridor to the full playable city width.
  for(let x=-680;x<=760;x+=80){addPowerPole(x,-99,Math.PI/2,[0,1]);addPowerPole(x,-57,Math.PI/2,[0,-1]);}
  // Shared coordinates for expanded residential sois; initialized before cables and poles use them.
  const expansionSoiX=[];
  for(let x=-720;x<=720;x+=45)if(Math.abs(x)>140)expansionSoiX.push(x);
  // Add poles to every expanded residential soi so no outer neighbourhood is left without services.
  for(const x of expansionSoiX){
    for(let z=35;z<=665;z+=105)addPowerPole(x-8,z,0,[1,0]);
  }
  // The expanded soi coordinate list is shared by utility poles, cables and road geometry.
  // It must exist before any of those systems iterate over it.
  // Realistic sagging overhead service cables between pole spans. Each span is split into
  // short Catmull-Rom curves so the lines droop gently and never become a rigid flat grid.
  const utilityCableVertices=[];
  function addCableSpan(a,b,count=3){
    for(let wire=0;wire<count;wire++){
      const side=(wire-1)*0.62,baseY=8.78-wire*0.22;
      const spanDx=b.x-a.x,spanDz=b.z-a.z,spanLength=Math.hypot(spanDx,spanDz)||1;
      const normalX=spanDz/spanLength,normalZ=-spanDx/spanLength;
      const x1=a.x+normalX*side,z1=a.z+normalZ*side,x2=b.x+normalX*side,z2=b.z+normalZ*side;
      const dx=x2-x1,dz=z2-z1;
      const length=Math.hypot(dx,dz)||1;
      const sag=0.82;
      const points=[];
      for(let segment=0;segment<=6;segment++){
        const t=segment/6;
        points.push(new THREE.Vector3(
          x1+dx*t,
          baseY-sag*4*t*(1-t),
          z1+dz*t
        ));
      }
      for(let segment=0;segment<6;segment++){
        utilityCableVertices.push(
          points[segment].x,points[segment].y,points[segment].z,
          points[segment+1].x,points[segment+1].y,points[segment+1].z
        );
      }
    }
  }
  // Parallel cable bundles follow each east-west residential street and each north-south soi.
  for(const z of soiZs)for(let x=-700;x<700;x+=102)addCableSpan({x,z:z-8},{x:x+102,z:z-8},3);
  for(const x of expansionSoiX)for(let z=35;z<665;z+=105)addCableSpan({x:x-8,z},{x:x-8,z:z+105},3);
  for(const x of soiXs)for(let z=-15;z<700;z+=90)addCableSpan({x:x-8,z},{x:x-8,z:z+90},3);
  // Service-road cable runs follow their own pole rows, not a free-floating grid.
  for(const x of [-150,-75,0,75,150])for(let z=-205;z<-145;z+=30)addCableSpan({x:x-8,z},{x:x-8,z:z+30},3);
  for(const z of [-145,-205])for(let x=-700;x<700;x+=105)addCableSpan({x,z:z-8},{x:x+105,z:z-8},3);
  // Route 3268 poles and cables follow the diagonal road's true perpendicular verge.
  const diagonalPolePoints=[];
  const diagonalLength=route3268.length;
  const diagonalNormalX=1510/diagonalLength,diagonalNormalZ=735/diagonalLength;
  for(let distance=0;distance<=diagonalLength;distance+=92){
    const t=distance/diagonalLength,cx=-850+735*t,cz=1250-1510*t;
    const point={x:cx+diagonalNormalX*15.5,z:cz+diagonalNormalZ*15.5};
    addPowerPole(point.x,point.z,route3268.angle,[-diagonalNormalX,-diagonalNormalZ]);diagonalPolePoints.push(point);
  }
  for(let i=0;i<diagonalPolePoints.length-1;i++)addCableSpan(diagonalPolePoints[i],diagonalPolePoints[i+1],3);
  // Route 1006 overhead lines continue beyond the central junction through the full arterial.
  for(let x=-680;x<760;x+=80){
    addCableSpan({x,z:-99},{x:x+80,z:-99},4);
    addCableSpan({x,z:-57},{x:x+80,z:-57},4);
  }
  // One GPU draw call for the complete overhead cable network keeps the city performant on phones.
  const utilityCableGeometry=new THREE.BufferGeometry();
  utilityCableGeometry.setAttribute('position',new THREE.Float32BufferAttribute(utilityCableVertices,3));
  const utilityCableMesh=new THREE.LineSegments(utilityCableGeometry,new THREE.LineBasicMaterial({color:0x252d31}));
  utilityCableMesh.frustumCulled=false;
  scene.add(utilityCableMesh);
  // Real recessed canals with moving surface texture and visible concrete embankments.
  const waterCanvas=document.createElement('canvas');waterCanvas.width=512;waterCanvas.height=256;
  const waterCtx=waterCanvas.getContext('2d');
  const waterGradient=waterCtx.createLinearGradient(0,0,0,256);
  waterGradient.addColorStop(0,'#286f80');waterGradient.addColorStop(0.5,'#398a98');waterGradient.addColorStop(1,'#1c596d');
  waterCtx.fillStyle=waterGradient;waterCtx.fillRect(0,0,512,256);
  for(let i=0;i<520;i++){
    const x=Math.random()*512,y=Math.random()*256,w=8+Math.random()*62;
    waterCtx.strokeStyle=i%4===0?'rgba(193,229,220,0.24)':'rgba(7,55,68,0.22)';
    waterCtx.lineWidth=0.6+Math.random()*1.2;
    waterCtx.beginPath();waterCtx.moveTo(x,y);waterCtx.quadraticCurveTo(x+w*.5,y-2-Math.random()*3,x+w,y+(Math.random()-.5)*3);waterCtx.stroke();
  }
  const waterTexture=new THREE.CanvasTexture(waterCanvas);
  waterTexture.colorSpace=THREE.SRGBColorSpace;
  waterTexture.wrapS=waterTexture.wrapT=THREE.RepeatWrapping;
  waterTexture.repeat.set(42,1);
  waterTexture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(), mobile ? (mobilePerformanceTier?2:4) : 8);
  const canalMat=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.16,metalness:.16,clearcoat:.92,clearcoatRoughness:.08,reflectivity:.62});
  canalMat.map=waterTexture;
  for(const z of [-245,735]){
    addBox(1500,0.55,30,canalMat,0,-0.48,z,scene,false);
    for(const side of [-1,1]){
      addBox(1500,0.48,2.4,concrete,0,-0.22,z+side*16,scene,false);
      addBox(1500,0.62,1.2,mat(0x71826a,1),0,-0.05,z+side*18.3,scene,false);
    }
  }
  // Khlong Bang Pu south of Kheha Bang Phli: pedestrian canal walks, safety rails and pink guide lighting.
  // Walkway segments stop at each bridge approach so no path geometry overlaps bridge decks.
  const canalWalkMat=mat(0x777f7d,0.92),canalRailMat=mat(0x46545a,0.62,{metalness:0.48});
  const canalBridgeXs=[-720,-625,-540,-360,-180,0,180,360,540,720];
  for(let i=0;i<canalBridgeXs.length-1;i++){
    const start=canalBridgeXs[i]+10,end=canalBridgeXs[i+1]-10,mid=(start+end)/2,length=end-start;
    for(const side of [-1,1]){
      const bankZ=735+side*22.2;
      addBox(length,0.16,3.6,canalWalkMat,mid,0.015,bankZ,scene,false);
      addBox(length,0.12,0.12,neonPinkMat,mid,0.16,735+side*24.1,scene,false);
      addBox(length,0.16,0.16,canalRailMat,mid,0.82,735+side*25.3,scene,false);
      for(let x=start+12;x<end;x+=30){
        addBox(0.14,0.82,0.14,canalRailMat,x,0.42,735+side*25.3,scene,false);
      }
    }
  }
  // Low bollard lamps illuminate the canal edge without placing bright point lights at every bridge.
  const canalBollardMat=makeNeonMaterial(0xff73ca,1.6);
  for(const x of [-630,-450,-270,-90,90,270,450,630]){
    for(const side of [-1,1]){
      const bollard=new THREE.Group();
      const post=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.12,0.9,10),canalRailMat);
      post.position.y=0.45;bollard.add(post);
      const cap=new THREE.Mesh(new THREE.SphereGeometry(0.14,12,8),canalBollardMat);
      cap.position.y=0.94;bollard.add(cap);
      bollard.position.set(x,0,735+side*23.5);scene.add(bollard);
    }
  }
  // Concrete crossings over the north and south canals connect the estate's sois.
  const bridgeDeck=mat(0x777d7c,0.9),bridgeRail=mat(0x59666a,0.72,{metalness:0.22});
  for(const x of [-720,-540,-360,-180,0,180,360,540,720]){
    for(const z of [-245,735]){
      addBox(13,0.48,38,bridgeDeck,x,-0.02,z,scene,false);
      for(const side of [-1,1]){
        addBox(0.32,1.05,38,bridgeRail,x+side*6.15,0.68,z,scene,false);
        for(let p=-16;p<=16;p+=8)addBox(0.42,0.62,0.42,bridgeRail,x+side*6.15,0.38,z+p,scene,false);
      }
      addBox(1.2,0.04,24,roadMark,x,0.23,z,scene,false);
    }
  }
  // Small bridge warning signs at the canal approaches.
  for(const x of [-540,0,540]){
    makeThaiSign(x,-265,'สะพานข้ามคลอง','โปรดใช้ความระมัดระวัง',0);
    makeThaiSign(x,755,'สะพานข้ามคลอง','โปรดใช้ความระมัดระวัง',Math.PI);
  }
  // Small public park/school recreation ground in the residential grid.
  // Shared tree-shadow resources must be initialized before any early park/greenbelt calls to makeTree().
  const foliageShadowCanvas=document.createElement('canvas');foliageShadowCanvas.width=128;foliageShadowCanvas.height=128;
  const foliageShadowCtx=foliageShadowCanvas.getContext('2d');
  const foliageGradient=foliageShadowCtx.createRadialGradient(64,64,8,64,64,62);
  foliageGradient.addColorStop(0,'rgba(14,20,14,0.36)');foliageGradient.addColorStop(.55,'rgba(14,20,14,0.18)');foliageGradient.addColorStop(1,'rgba(14,20,14,0)');
  foliageShadowCtx.fillStyle=foliageGradient;foliageShadowCtx.fillRect(0,0,128,128);
  const foliageShadowTexture=new THREE.CanvasTexture(foliageShadowCanvas);
  const foliageShadowMaterial=new THREE.MeshBasicMaterial({map:foliageShadowTexture,transparent:true,opacity:.78,depthWrite:false,toneMapped:false});
  const foliageShadowGeometry=new THREE.CircleGeometry(1,20);

  const parkMat=mat(0x719a50,1);
  addBox(38,0.12,48,parkMat,-89,-0.13,345,scene,false);
  // Park trees are created after shared tree LOD resources and makeTree() are initialized.
  const courtMat=mat(0x577d9b,0.85);
  addBox(17,0.08,25,courtMat,-89,-0.03,345,scene,false);
  for(const z of [333,357])addBox(17,0.04,0.16,white,-89,0.02,z,scene,false);
  // Grounded park furniture: timber benches and lidded bins fit inside the existing park parcel.
  const parkBenchWood=mat(0x805638,0.94),parkBenchMetal=mat(0x303a3d,0.72,{metalness:0.48});
  for(const x of [-103,-75]){
    const bench=new THREE.Group();
    addBox(2.35,0.14,0.58,parkBenchWood,0,0.62,0,bench,false);
    addBox(2.35,0.12,0.16,parkBenchWood,0,1.05,-0.2,bench,false);
    addBox(2.35,0.12,0.16,parkBenchWood,0,0.86,-0.2,bench,false);
    for(const side of [-1,1]){
      addBox(0.12,0.58,0.12,parkBenchMetal,side*0.94,0.3,0,bench,false);
      addBox(0.12,0.72,0.12,parkBenchMetal,side*0.94,0.83,-0.2,bench,false);
    }
    bench.position.set(x,0,345);scene.add(bench);
  }
  const parkBinBody=mat(0x496b68,0.86),parkBinLid=mat(0x303f40,0.74,{metalness:0.22});
  for(const [x,z] of [[-104,325],[-74,325],[-104,365],[-74,365]]){
    const bin=new THREE.Group();
    addBox(0.72,0.95,0.68,parkBinBody,0,0.48,0,bin,false);
    addBox(0.82,0.12,0.76,parkBinLid,0,1.02,0,bin,false);
    addBox(0.34,0.08,0.05,parkBinLid,0,0.73,0.35,bin,false);
    bin.position.set(x,0,z);scene.add(bin);
  }
  // Market plaza and school campus markers use real ground footprints, not road space.
  addBox(34,0.12,26,concrete,88,-0.1,245,scene,false);
  addBox(32,0.1,34,concrete,-88,-0.1,545,scene,false);

  // Keep detailed building draw calls local to the player; distant blocks stream into view as the player moves.
  const distanceManagedBuildings=[];
  const worldSolidObjects=new Set(),worldCollisionBoxes=[];
  let collisionRefreshTimer=0;
  // Rapier character controller supplements the existing collision fallback and is initialized off the critical startup path.
  let rapierWorld=null,rapierController=null,rapierPlayerBody=null,rapierPlayerCollider=null,rapierStaticBodies=[],rapierStaticColliderSignature=null,rapierReady=false,rapierLastPosition=null;
  const syncRapierStaticColliders=()=>{
    if(!rapierWorld||!rapierReady)return;
    // Avoid destroying and recreating every fixed body when a collision-cache refresh
    // produces the same bounds. This prevents needless physics-world churn on phones.
    const signature=worldCollisionBoxes.map(({bounds:b})=>[
      b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z
    ].map(value=>Math.round(value*100)/100).join(',')).join(';');
    if(signature===rapierStaticColliderSignature)return;
    for(const body of rapierStaticBodies)rapierWorld.removeRigidBody(body);
    rapierStaticBodies=[];
    for(const item of worldCollisionBoxes){
      const b=item.bounds;
      const sx=(b.max.x-b.min.x)/2,sy=(b.max.y-b.min.y)/2,sz=(b.max.z-b.min.z)/2;
      if(sx<0.08||sy<0.08||sz<0.08||sx>90||sy>45||sz>90)continue;
      const body=rapierWorld.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation((b.min.x+b.max.x)/2,(b.min.y+b.max.y)/2,(b.min.z+b.max.z)/2));
      rapierWorld.createCollider(RAPIER.ColliderDesc.cuboid(sx,sy,sz).setFriction(0.82),body);
      rapierStaticBodies.push(body);
    }
    rapierStaticColliderSignature=signature;
  };
  const initializeRapierPhysics=async()=>{
    try{
      await RAPIER.init();
      if(worldDisposed)return;
      rapierWorld=new RAPIER.World({x:0,y:-9.81,z:0});
      rapierWorld.timestep=1/60;
      const ground=rapierWorld.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0,PHYSICS_GROUND_TOP-0.5,0));
      rapierWorld.createCollider(RAPIER.ColliderDesc.cuboid(1200,0.5,1500).setFriction(0.9),ground);
      rapierPlayerBody=rapierWorld.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(player.position.x,PLAYER_GROUND_OFFSET+0.825,player.position.z));
      rapierPlayerCollider=rapierWorld.createCollider(RAPIER.ColliderDesc.capsule(0.55,0.32).setFriction(0.0),rapierPlayerBody);
      rapierController=rapierWorld.createCharacterController(0.025);
      rapierController.setSlideEnabled(true);
      rapierController.setMaxSlopeClimbAngle(Math.PI/4);
      rapierController.setMinSlopeSlideAngle(Math.PI/4);
      rapierController.setApplyImpulsesToDynamicBodies(true);
      rapierLastPosition={x:player.position.x,z:player.position.z};
      rapierReady=true;
      syncRapierStaticColliders();
      window.__artyPhysics={engine:'Rapier3D',ready:true,version:'0.17',controller:'capsule'};
      console.info('[ArtyWorld] Rapier3D character physics ready');
    }catch(error){
      rapierReady=false;
      window.__artyPhysics={engine:'Rapier3D',ready:false,fallback:'legacy collision'};
      console.warn('[ArtyWorld] Rapier3D initialization failed; legacy collision remains active.',error);
    }
  };
  const registerWorldSolid=object=>{if(object?.userData?.worldSolid){worldSolidObjects.add(object);collisionRefreshTimer=1;}};
  window.addEventListener('game-world-collider-register',event=>registerWorldSolid(event.detail?.object));
  function rebuildWorldCollisionCache(){
    scene.updateMatrixWorld(true);worldCollisionBoxes.length=0;
    for(const root of worldSolidObjects){
      if(!root.parent)continue;
      const addCollider=object=>{
        const bounds=new THREE.Box3().setFromObject(object);
        if(bounds.isEmpty()||bounds.max.y-bounds.min.y<1.25||bounds.max.y<0.45)return;
        worldCollisionBoxes.push({object,bounds});
      };
      if(root.userData.walkIn)root.traverse(node=>{if(node.isMesh&&node.userData.worldCollisionWall)addCollider(node);});
      else addCollider(root);
    }
    collisionRefreshTimer=1.0;
    syncRapierStaticColliders();
  }
  function resolveWorldCollision(object,previousX,previousZ,radius=0.58){
    let x=object.position.x,z=object.position.z,collided=false;
    for(const collider of worldCollisionBoxes){
      const b=collider.bounds;
      if(b.max.y<object.position.y+0.25||b.min.y>object.position.y+2.15)continue;
      const minX=b.min.x-radius,maxX=b.max.x+radius,minZ=b.min.z-radius,maxZ=b.max.z+radius;
      if(x<=minX||x>=maxX||z<=minZ||z>=maxZ)continue;
      const previousOutsideX=previousX<=minX||previousX>=maxX;
      const previousOutsideZ=previousZ<=minZ||previousZ>=maxZ;
      if(previousOutsideX)x=previousX;
      else if(previousOutsideZ)z=previousZ;
      else{
        const distances=[{v:Math.abs(x-minX),axis:'x',value:minX},{v:Math.abs(maxX-x),axis:'x',value:maxX},{v:Math.abs(z-minZ),axis:'z',value:minZ},{v:Math.abs(maxZ-z),axis:'z',value:maxZ}].sort((a,b)=>a.v-b.v);
        if(distances[0].axis==='x')x=distances[0].value+(x<=(minX+maxX)/2?-.015:.015);
        else z=distances[0].value+(z<=(minZ+maxZ)/2?-.015:.015);
      }
      collided=true;
    }
    object.position.x=x;object.position.z=z;
    return collided;
  }
  const buildingDetailDistance=mobile?150:240;
  const buildingProxyDistance=mobile?520:760;
  // The first frame starts with nearby detail and distant one-mesh building silhouettes only.
  const initialSpawnX=-9,initialSpawnZ=18;
  const isWithinInitialView=(x,z,limit)=>((x-initialSpawnX)**2+(z-initialSpawnZ)**2)<=limit*limit;
  function makeBuilding(x,z,kind,index) {
    const group=new THREE.Group();
    group.name='World building '+kind+' '+index;
    group.userData.worldSolid=true;registerWorldSolid(group);
    group.userData.editorSelectable=true;group.userData.editorKind=kind;group.userData.editorLabel=kind==='shop'?'อาคารพาณิชย์':kind==='tower'?'อาคารสูง':kind==='apartment'?'อพาร์ตเมนต์':'บ้านพัก';group.userData.editorKey='city-building:'+kind+':'+index+':'+x+':'+z;
    const isShop=kind==='shop';
    const floors=kind==='tower'?10+index%3:kind==='apartment'?5+index%3:isShop?2:3;
    const width=kind==='tower'?26:kind==='apartment'?21:19+(index%2)*2;
    const depth=kind==='tower'?23:kind==='apartment'?19:18;
    const floorHeight=3.15;
    const height=floors*floorHeight;
    const facadePbr=makeMicroSurfaceMaps(0xfa00+index,0.88,1.25);
    const facade=new THREE.MeshStandardMaterial({map:getFacadeTexture(index),roughness:0.9,metalness:0.03,roughnessMap:facadePbr.roughnessMap,normalMap:facadePbr.normalMap,normalScale:new THREE.Vector2(.18,.18)});
    const facadeBody=new THREE.Mesh(new RoundedBoxGeometry(width,height,depth,3,0.14),facade);
    facadeBody.position.y=height/2;facadeBody.castShadow=true;facadeBody.receiveShadow=true;group.add(facadeBody);
    addBox(width+0.8,0.45,depth+0.8,roofMats[index%roofMats.length],0,height+0.22,0,group,true);
    addBox(width+0.3,0.38,0.38,buildingMats[index%buildingMats.length],0,0.24,depth/2+0.16,group,false);
    // Pink neon corner rails and roofline make the night skyline readable without relying on heavy bloom.
    addBox(0.14,height-0.7,0.09,neonPinkMat,-width/2+0.18,height/2,depth/2+0.12,group,false);
    addBox(0.14,height-0.7,0.09,neonPinkMat,width/2-0.18,height/2,depth/2+0.12,group,false);
    addBox(width-0.36,0.09,0.09,neonPinkMat,0,height-0.28,depth/2+0.12,group,false);
    // Deep window frames, balconies, air-conditioners and roof equipment add real depth.
    const columns=kind==='tower'?5:4;
    for(let f=0;f<floors;f++){
      const y=1.75+f*floorHeight;
      for(let c=0;c<columns;c++){
        const wx=-width/2+(c+0.5)*width/columns;
        const litWindow=(f*columns+c+index)%5===0;
        if(litWindow){
          addBox(width/columns*0.58,1.08,0.055,(f+c)%2?neonWindowPink:neonWindowWarm,wx,y,depth/2+0.105,group,false);
        }
        if(kind!=='shop'&&f>0&&c%2===0){
          addBox(width/columns*0.72,0.12,0.72,darkGlass,wx,y-0.93,depth/2+0.28,group,false);
          addBox(width/columns*0.72,0.72,0.08,mat(0x87969a,0.52,{metalness:0.38}),wx,y-0.53,depth/2+0.58,group,false);
        }
        if((f+c+index)%3===0){
          addBox(0.72,0.48,0.52,mat(0xd5d6cf,0.72),wx+width/columns*0.25,y-0.72,depth/2+0.35,group,false);
          addBox(0.56,0.08,0.42,mat(0x626e73,0.75),wx+width/columns*0.25,y-0.47,depth/2+0.36,group,false);
        }
      }
    }
    // Rooftop water tank and service structures make the skyline less repetitive.
    const tank=new THREE.Mesh(new THREE.CylinderGeometry(0.82,0.82,1.8,14),mat(0x526b78,0.55,{metalness:0.22}));
    tank.position.set(width*0.25,height+1.15,0);tank.castShadow=true;group.add(tank);
    addBox(2.1,0.18,2.1,mat(0x5c6263),width*0.25,height+0.22,0,group,false);
    if(isShop){
      const signCanvas=document.createElement('canvas');signCanvas.width=768;signCanvas.height=180;
      const ctx=signCanvas.getContext('2d');
      const signColors=['#12647b','#a94335','#285b43','#8d5a28'];
      ctx.fillStyle=signColors[index%signColors.length];ctx.fillRect(0,0,768,180);
      ctx.fillStyle='#fff7e8';ctx.font='bold 58px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(index%2?'MINIMART • COFFEE':'ตลาดชุมชน • SHOP',384,88);
      const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(width*0.78,1.55),new THREE.MeshBasicMaterial({map:signTexture,side:THREE.DoubleSide}));
      sign.position.set(0,3.9,depth/2+0.34);group.add(sign);
      addBox(width*0.86,0.22,1.15,mat(index%2?0x2d7d93:0xb45a3f,0.56),0,2.65,depth/2+0.58,group,false);
      addBox(width*0.82,0.09,0.1,neonPinkMat,0,4.72,depth/2+0.45,group,false);
      addBox(width*0.64,2.25,0.16,darkGlass,0,1.18,depth/2+0.18,group,false);
      addBox(width*0.58,1.82,0.045,neonWindowWarm,0,1.2,depth/2+0.27,group,false);
      addBox(0.12,2.3,0.2,mat(0xddd8ca),0,1.18,depth/2+0.3,group,false);
    }else{
      for(let f=0;f<Math.min(floors,5);f++){
        const y=1.5+f*floorHeight;
        addBox(0.14,1.9,0.18,mat(0xe1ded5),-width/2+0.3,y,depth/2+0.18,group,false);
        addBox(0.14,1.9,0.18,mat(0xe1ded5),width/2-0.3,y,depth/2+0.18,group,false);
      }
    }
    group.position.set(x,0,z);
    group.userData.editorWidth=width;group.userData.editorDepth=depth;group.userData.editorHeight=height;
    // Far buildings retain a single textured silhouette; full facade details stream in near the player.
    const proxy=new THREE.Mesh(getBoxGeometry(width,height,depth),facade);
    proxy.position.set(x,height/2,z);proxy.castShadow=false;proxy.receiveShadow=false;
    const detailVisible=isWithinInitialView(x,z,buildingDetailDistance);
    group.visible=detailVisible;
    proxy.visible=!detailVisible&&isWithinInitialView(x,z,buildingProxyDistance);
    group.userData.lodManaged=true;proxy.userData.lodManaged=true;
    proxy.name=group.name+' proxy';proxy.userData.editorSelectable=true;proxy.userData.editorProxy=true;proxy.userData.editorRoot=group;
    group.userData.editorProxy=proxy;
    distanceManagedBuildings.push({detail:group,proxy,x,z,detailDistance:buildingDetailDistance,proxyDistance:buildingProxyDistance});
    scene.add(group);scene.add(proxy);
    return group;
  }

  // Planned city parcels: building footprints are centered inside blocks, never on roads.
  let buildingIndex=0;
  const residentialLots=[];
  for(const z of [45,145,245,345,445,545,645]){
    for(const x of [-90,-30,30,90]){
      const kind=(buildingIndex%11===0)?'tower':(buildingIndex%4===0?'apartment':'shop');
      residentialLots.push([x,z,kind,buildingIndex++]);
    }
  }
  // Reserve the chosen central blocks for paired, higher-detail imported Thai homes.
  const detailedInfillLots=new Set(['-90:45','-90:145','-30:245','30:345','90:445','90:545','-30:645']);
  // Leave imported GLB landmark parcels clear so no duplicate procedural buildings overlap them.
  const importedLots=new Set(['-30:45','30:145','-30:445','30:545','90:145','-90:445','-90:245','90:245','-90:345','30:245','90:345','-90:545','30:645','90:645','-30:545','30:445','-30:345','-90:645']);
  for(const [x,z,kind,index] of residentialLots)if(!importedLots.has(x+':'+z)&&!detailedInfillLots.has(x+':'+z)){
    makeBuilding(x,z,kind,index);
    if(index%5!==1)makeBuilding(x,z+24,'apartment',buildingIndex++);
  }
  // Dense outer-city infill: add continuous residential and mixed-use blocks between every
  // second pair of sois, while reserving imported landmarks, retail anchors and public facilities.
  const outerPbrLots=[
    ['mint/apartment.glb',-652.5,245,8.2,0],['mint/storefront-row.glb',-562.5,445,7.8,Math.PI],
    ['mint/apartment.glb',-472.5,645,18,0],['mint/storefront-row.glb',-382.5,45,8.8,Math.PI],
    ['mint/apartment.glb',-292.5,245,8.2,0],['mint/storefront-row.glb',-652.5,545,8.8,Math.PI],
    ['mint/apartment.glb',-562.5,45,18,0],['mint/apartment.glb',-472.5,345,7.8,Math.PI],
    ['mint/apartment.glb',-382.5,645,8.2,0],['mint/apartment.glb',-292.5,445,18,Math.PI],
    ['mint/apartment.glb',292.5,145,8.2,Math.PI],['mint/storefront-row.glb',382.5,245,8.8,0],
    ['mint/storefront-row.glb',472.5,545,7.8,Math.PI],['mint/apartment.glb',562.5,645,18,0],
    ['mint/apartment.glb',652.5,345,8.2,Math.PI],['mint/apartment.glb',292.5,445,18,0],
    ['mint/apartment.glb',382.5,645,8.2,Math.PI],['mint/apartment.glb',472.5,145,7.8,0],
    ['mint/storefront-row.glb',562.5,245,8.8,Math.PI],['mint/storefront-row.glb',652.5,545,7.8,0]
  ];
  const outerReservedSites=[
    [-705.8,35,30],[-599.2,135,30],[-435.8,235,30],[-329.2,335,30],[-165.8,435,30],
    [165.8,535,30],[329.2,635,30],[435.8,35,30],[599.2,135,30],[705.8,235,30],
    ...outerPbrLots.map(([,x,z])=>[x,z,28]),
    [202.5,245,42],[382.5,345,45],[-382.5,545,45],[247.5,145,28],[292.5,145,28],
    [247.5,445,28],[292.5,445,28],[562.5,245,38],[-562.5,345,38],[-607.5,145,38],
    [472.5,45,25],[517.5,45,25],[562.5,45,25],[652.5,245,12],[607.5,245,28],
    [472.5,345,25],[517.5,345,25],[562.5,345,25],[607.5,445,28],[-517.5,545,30],[150,645,24]
  ];
  const outerBlockXs=[-697.5,-607.5,-517.5,-427.5,-337.5,-247.5,247.5,337.5,427.5,517.5,607.5,697.5];
  for(let row=0;row<7;row++)for(let col=0;col<outerBlockXs.length;col++){
    const x=outerBlockXs[col],z=45+row*100;
    if(outerReservedSites.some(([rx,rz,r])=>Math.hypot(x-rx,z-rz)<r))continue;
    const pattern=(row*3+col)%9;
    const kind=pattern===0?'shop':pattern===4?'apartment':pattern===7?'tower':'apartment';
    makeBuilding(x,z,kind,buildingIndex++);
    // Fill both sides of each outer-city parcel instead of leaving two thirds of the blocks empty.
    if(!outerReservedSites.some(([rx,rz,r])=>Math.hypot(x-rx,z+23-rz)<r)){
      makeBuilding(x,z+23,pattern%2?'apartment':'shop',buildingIndex++);
    }
  }
  // Southern Bang Pu extension: a connected mixed-use neighbourhood beyond the canal.
  // Streets are laid out first; every building footprint is set well inside its block.
  const southRoadXs=[-540,-360,-180,0,180,360,540];
  const southRoadZs=[850,980,1110,1240,1370];
  const southRoadLength=520;
  const southSidewalkMat=concrete;
  for(const x of southRoadXs){
    const road=makeEditableMapGroup('ถนนชุมชนฝั่งใต้คลอง','south-grid-vertical-'+x,x,1110);
    addBox(9,0.22,southRoadLength,asphalt,0,-0.13,0,road,false);
    for(const side of [-1,1]){
      const walk=makeEditableMapGroup('ฟุตบาทชุมชนฝั่งใต้คลอง','south-walk-v-'+x+'-'+side,x+side*7.35,1110);
      addBox(2.35,0.14,southRoadLength-4,southSidewalkMat,0,0.02,0,walk,false);
    }
  }
  for(const z of southRoadZs){
    const road=makeEditableMapGroup('ถนนแนวนอนชุมชนฝั่งใต้คลอง','south-grid-horizontal-'+z,0,z);
    addBox(1080,0.22,9,asphalt,0,-0.13,0,road,false);
    for(const side of [-1,1]){
      const walk=makeEditableMapGroup('ฟุตบาทชุมชนฝั่งใต้คลอง','south-walk-h-'+z+'-'+side,0,z+side*7.35);
      addBox(1076,0.14,2.35,southSidewalkMat,0,0.02,0,walk,false);
    }
    for(let x=-520;x<=520;x+=180){
      for(let stripe=-3;stripe<=3;stripe++){
        addBox(1.35,0.035,9,roadMark,x+stripe*2,0.025,z,scene,false);
      }
    }
  }
  // Replace selected southern parcels with full PBR GLB architecture rather than repeating box shells.
  const southPbrLots=[];
  // Four grounded buildings per block turn the previously open land into a lived-in district.
  const southBlockXs=[-450,-270,-90,90,270,450];
  const southBlockZs=[915,1045,1175,1305];
  for(let row=0;row<southBlockZs.length;row++){
    for(let col=0;col<southBlockXs.length;col++){
      // Reserve the south-east block for the new community stadium landmark.
      if(row===3&&col===5)continue;
      const cx=southBlockXs[col],cz=southBlockZs[row];
      const lot=(row*7+col*3)%12;
      const kinds=lot===0?'shop':lot===5?'apartment':lot===9?'tower':'house';
      const lotKinds=[kinds,lot%4===1?'shop':'apartment',lot%6===2?'apartment':'shop',lot%8===3?'shop':'apartment'];
      const spots=[[-42,-28],[42,-28],[-42,28],[42,28]];
      for(let n=0;n<spots.length;n++){
        const [ox,oz]=spots[n],x=cx+ox,z=cz+oz;
        if((row*11+col*3+n)%7===0){southPbrLots.push([x,z]);continue;}
        makeBuilding(x,z,lotKinds[n],buildingIndex++);
      }
    }
  }
  // Roadside streetlights follow the new grid at regular intervals, clear of the footpaths.
  const southLampMat=mat(0xffdf9b,0.38,{emissive:0xffb85d,emissiveIntensity:1.05});
  const southLampMetal=mat(0x465158,0.56,{metalness:0.48});
  for(const x of southRoadXs){
    for(let z=890;z<=1330;z+=110){
      const pole=new THREE.Group();
      pole.name='เสาไฟถนนชุมชนฝั่งใต้คลอง';
      pole.position.set(x+9.4,0,z);
      pole.userData={editorSelectable:true,editorKind:'streetlight',editorLabel:'เสาไฟถนนชุมชน',editorKey:'south-streetlight:'+x+':'+z,editorNoOverlap:true,worldSolid:false};
      const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,6.8,10),southLampMetal);
      shaft.position.y=3.4;shaft.castShadow=!mobile;pole.add(shaft);
      const arm=new THREE.Mesh(new THREE.BoxGeometry(1.35,.1,.1),southLampMetal);
      arm.position.set(.56,6.55,0);pole.add(arm);
      const head=new THREE.Mesh(new THREE.BoxGeometry(.62,.16,.34),southLampMat);
      head.position.set(1.12,6.45,0);pole.add(head);
      scene.add(pole);
    }
  }

  // Industrial estate buildings are the bundled detailed GLB assets placed below.

  // Reuse shared geometry and batch all city trees into a handful of instanced draw calls.
  const treeBarkMat=mat(0x62422e,0.96),treeBranchMat=mat(0x674830,0.94),treeTopMat=mat(0x407e43,0.95);
  const treeLeafMaterial=mat(0xffffff,0.94);
  const treeLeafColors=[0x2e673c,0x397b43,0x4a8a4a,0x5b9552,0x326d3b];
  const treeTrunkGeometry=new THREE.CylinderGeometry(0.22,0.38,5.1,mobile?12:18);
  const treeBranchGeometry=new THREE.CylinderGeometry(0.07,0.15,2.1,mobile?8:12);
  const treeLeafGeometry=new THREE.SphereGeometry(1,mobile?14:22,mobile?10:16);
  const treeTopGeometry=new THREE.SphereGeometry(1,mobile?16:24,mobile?12:18);
  const treeInstances={shadow:[],trunk:[],branch:[],leaf:[],top:[]};
  const treeDummy=new THREE.Object3D();
  function recordTreeInstance(bucket,x,y,z,rx,ry,rz,sx,sy,sz,color=null){
    treeDummy.position.set(x,y,z);treeDummy.rotation.set(rx,ry,rz);treeDummy.scale.set(sx,sy,sz);treeDummy.updateMatrix();
    treeInstances[bucket].push({matrix:treeDummy.matrix.clone(),color});
  }
  function makeTree(x,z,scale=1){
    const s=scale;
    recordTreeInstance('shadow',x,-0.018,z,-Math.PI/2,0,0,4.6*s,3.9*s,1);
    recordTreeInstance('trunk',x,2.55*s,z,0,0,0,s,s,s);
    for(let i=0;i<(mobile?2:4);i++){
      const angle=i*Math.PI/2+0.25;
      recordTreeInstance('branch',x+Math.cos(angle)*0.78*s,4.35*s,z+Math.sin(angle)*0.78*s,Math.sin(angle)*0.48,0,-Math.cos(angle)*0.48,s,s,s);
    }
    const leafCount=mobile?8:12;
    for(let i=0;i<leafCount;i++){
      const angle=i*Math.PI*2/leafCount,radius=(0.9+(i%3)*0.42)*s,leafRadius=(1.5+(i%2)*0.24)*s;
      recordTreeInstance('leaf',x+Math.cos(angle)*radius,5.5*s+(i%3)*0.32*s,z+Math.sin(angle)*radius,0,0,0,leafRadius*1.18,leafRadius*0.76,leafRadius*0.96,treeLeafColors[i%treeLeafColors.length]);
    }
    recordTreeInstance('top',x,6.3*s,z,0,0,0,1.55*1.18*s,1.55*0.86*s,1.55*1.1*s);
    return null;
  }
  function flushTreeInstances(){
    const addBatch=(name,geometry,material,items)=>{
      if(!items.length)return;
      const batch=new THREE.InstancedMesh(geometry,material,items.length);
      batch.name=name;batch.count=items.length;batch.castShadow=false;batch.receiveShadow=false;batch.frustumCulled=false;
      for(let i=0;i<items.length;i++){
        batch.setMatrixAt(i,items[i].matrix);
        if(items[i].color!==null)batch.setColorAt(i,new THREE.Color(items[i].color));
      }
      batch.instanceMatrix.needsUpdate=true;
      if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
      batch.computeBoundingSphere();scene.add(batch);
    };
    addBatch('City tree contact shadows',foliageShadowGeometry,foliageShadowMaterial,treeInstances.shadow);
    addBatch('City tree trunks',treeTrunkGeometry,treeBarkMat,treeInstances.trunk);
    addBatch('City tree branches',treeBranchGeometry,treeBranchMat,treeInstances.branch);
    addBatch('City tree foliage',treeLeafGeometry,treeLeafMaterial,treeInstances.leaf);
    addBatch('City tree crowns',treeTopGeometry,treeTopMat,treeInstances.top);
  }

  for(let x=-102;x<=-76;x+=13)makeTree(x,330,0.68);

  // Build the expanded residential roads as separate editable street objects, not anonymous static slabs.
  for(const x of expansionSoiX){
    const road=makeEditableMapGroup('ถนนซอยชุมชนรอบนอก','outer-soi-'+x,x,345);
    addBox(9,0.2,760,asphalt,0,-0.13,0,road,false);
  }
  // Sidewalks are built as separate block-length segments. Each segment ends before
  // the cross-street pavement, so no footpath slab covers an intersection or road lane.
  const districtRoadXs=[...new Set([...soiXs,...expansionSoiX])].sort((a,b)=>a-b);
  const sidewalkMat=concrete;
  const arterialSidewalkMat=mat(0xc4c5bf,.93);
  // Wider, lighter paved pedestrian paths on the two arterial roads.
  for(const z of [-97.2,-58.8]){
    const path=makeEditableMapGroup('ฟุตบาทถนน 1006','sidewalk-1006-'+z,0,0);
    addBox(1600,0.12,2.4,arterialSidewalkMat,0,0.015,z,path,false);
    addBox(1600,0.16,0.22,concrete,0,0.04,z+(z< -78?1.38:-1.38),path,false);
  }
  // Route 3268 gets continuous side paths parallel to the diagonal carriageway.
  for(const side of [-1,1]){
    const nx=diagonalNormalX*side,nz=diagonalNormalZ*side;
    const path=makeEditableMapGroup('ฟุตบาทถนน 3268','sidewalk-3268-'+side,(-850-115)/2+nx*14.2,(1250-260)/2+nz*14.2,route3268.angle);
    path.position.y=0.015;
    addBox(2.2,0.12,route3268.length-8,arterialSidewalkMat,0,0,0,path,false);
  }
  const sidewalkRoadOffset=5.75,sidewalkWidth=2.1,sidewalkY=0.015,sidewalkThickness=0.12;
  const verticalWalkSegments=[],horizontalWalkSegments=[];
  // Trim each footpath before the corner-return area. The extra clearance prevents
  // perpendicular sidewalk slabs from overlapping and keeps every slab outside asphalt.
  const sidewalkCornerClearance=sidewalkWidth/2+0.35;
  for(const x of districtRoadXs){
    for(let i=0;i<soiZs.length-1;i++){
      const start=soiZs[i]+5.8+sidewalkCornerClearance;
      const end=soiZs[i+1]-5.8-sidewalkCornerClearance;
      if(end-start<4)continue;
      for(const side of [-1,1]){
        const walkX=x+side*sidewalkRoadOffset;
        if(Math.abs(walkX-x)<4.5+sidewalkWidth/2)continue;
        verticalWalkSegments.push({x:walkX,z:(start+end)/2,length:end-start});
      }
    }
  }
  for(const z of soiZs){
    for(let i=0;i<districtRoadXs.length-1;i++){
      const start=districtRoadXs[i]+5.8+sidewalkCornerClearance;
      const end=districtRoadXs[i+1]-5.8-sidewalkCornerClearance;
      if(end-start<4)continue;
      for(const side of [-1,1]){
        const walkZ=z+side*sidewalkRoadOffset;
        if(Math.abs(walkZ-z)<4.5+sidewalkWidth/2)continue;
        horizontalWalkSegments.push({x:(start+end)/2,z:walkZ,length:end-start});
      }
    }
  }
  // Painted curb stones along neighbourhood footpaths: six common city palettes.
  const curbPalettes=[[0xc94b43,0xf0eee6],[0xe0bd42,0xf0eee6],[0xc94b43,0x242a2c],[0xe0bd42,0x242a2c],[0xf0eee6,0x242a2c],[0xf0eee6,0x929896]];
  const curbInstances=curbPalettes.map(()=>[[],[]]);
  const curbDummy=new THREE.Object3D();
  const collectCurb=(axis,segment)=>{
    const vertical=axis==='vertical',side=Math.sign(vertical?segment.x:segment.z)||1;
    const roadEdge=vertical?segment.x-side*1.03:segment.z-side*1.03;
    const length=segment.length,count=Math.max(1,Math.floor(length/2));
    const style=Math.abs(Math.floor((segment.x+segment.z)/90))%curbPalettes.length;
    for(let i=0;i<count;i++){
      const along=-length/2+(i+.5)*(length/count);
      curbDummy.position.set(vertical?roadEdge:segment.x+along,0.15,vertical?segment.z+along:roadEdge);
      curbDummy.rotation.set(0,vertical?0:Math.PI/2,0);curbDummy.scale.set(1,1,1);curbDummy.updateMatrix();
      curbInstances[style][i%2].push(curbDummy.matrix.clone());
    }
  };
  verticalWalkSegments.forEach(segment=>collectCurb('vertical',segment));
  horizontalWalkSegments.forEach(segment=>collectCurb('horizontal',segment));
  // Tapered curb ramps at selected pedestrian crossings; the wheelbase can roll up smoothly.
  const curbRampMat=mat(0xaeb0aa,.94);
  const addCurbRamp=(x,z,axis)=>{const ramp=new THREE.Mesh(new THREE.BoxGeometry(axis==='x'?2.8:.95,.12,axis==='x'?.95:2.8),curbRampMat);ramp.position.set(x,.055,z);ramp.rotation.y=axis==='x'?0:Math.PI/2;ramp.receiveShadow=true;scene.add(ramp);};
  for(const x of districtRoadXs)for(const z of [95,295,495,695]){addCurbRamp(x-6.2,z,'x');addCurbRamp(x+6.2,z,'x');}
  for(const z of soiZs)for(const x of districtRoadXs){addCurbRamp(x,z-6.2,'z');addCurbRamp(x,z+6.2,'z');}
  curbPalettes.forEach((palette,style)=>palette.forEach((color,band)=>{
    const matrices=curbInstances[style][band];if(!matrices.length)return;
    const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.2,0.28,2),mat(color,0.86),matrices.length);
    mesh.name='Painted curb stones '+style+'-'+band;
    matrices.forEach((matrix,index)=>mesh.setMatrixAt(index,matrix));
    mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=false;mesh.receiveShadow=true;scene.add(mesh);
  }));
  // Keep sidewalks instanced for mobile performance, but split them into editable city blocks.
  // Admin Building can now select/move/rotate an individual block of footpaths instead of
  // dragging the entire city's sidewalk network as one object.
  const sidewalkCellSize=180,sidewalkBuckets=new Map(),sidewalkDummy=new THREE.Object3D();
  const collectSidewalk=(axis,segments)=>{
    for(const segment of segments){
      const cx=Math.floor(segment.x/sidewalkCellSize),cz=Math.floor(segment.z/sidewalkCellSize);
      const key=axis+':'+cx+':'+cz;
      if(!sidewalkBuckets.has(key))sidewalkBuckets.set(key,{axis,cx,cz,segments:[]});
      sidewalkBuckets.get(key).segments.push(segment);
    }
  };
  collectSidewalk('vertical',verticalWalkSegments);
  collectSidewalk('horizontal',horizontalWalkSegments);
  for(const bucket of sidewalkBuckets.values()){
    const centerX=(bucket.cx+.5)*sidewalkCellSize,centerZ=(bucket.cz+.5)*sidewalkCellSize;
    const root=new THREE.Group();
    root.name='ฟุตบาทเมือง '+(bucket.axis==='vertical'?'แนวตั้ง':'แนวนอน')+' '+bucket.cx+','+bucket.cz;
    root.position.set(centerX,0,centerZ);
    root.userData={editorSelectable:true,editorKind:'road',editorLabel:'ฟุตบาท '+(bucket.axis==='vertical'?'แนวตั้ง':'แนวนอน')+' บล็อก '+bucket.cx+','+bucket.cz,editorKey:'map:sidewalk:'+bucket.axis+':'+bucket.cx+':'+bucket.cz,editorNoOverlap:true,worldSolid:false};
    const geometry=bucket.axis==='vertical'?new THREE.BoxGeometry(sidewalkWidth,sidewalkThickness,1):new THREE.BoxGeometry(1,sidewalkThickness,sidewalkWidth);
    const mesh=new THREE.InstancedMesh(geometry,sidewalkMat,bucket.segments.length);
    mesh.name=root.name+' • slabs';
    bucket.segments.forEach((segment,i)=>{
      sidewalkDummy.position.set(segment.x-centerX,sidewalkY,segment.z-centerZ);
      sidewalkDummy.scale.set(bucket.axis==='vertical'?1:segment.length,1,bucket.axis==='vertical'?segment.length:1);
      sidewalkDummy.updateMatrix();mesh.setMatrixAt(i,sidewalkDummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=false;mesh.receiveShadow=true;root.add(mesh);scene.add(root);
  }
  // Industrial access streets also receive continuous poured-concrete sidewalks.
  // Keep each path outside the asphalt edge and split by street so Admin Building can edit it.
  const industrialSidewalkMat=sidewalkMat;
  for(const z of [-145,-205]){
    for(const side of [-1,1]){
      const path=makeEditableMapGroup('ฟุตบาทปูนถนนเขตอุตสาหกรรม','industrial-sidewalk-'+z+'-'+side,0,z+side*7.15);
      addBox(1488,0.14,2.25,industrialSidewalkMat,0,0.015,0,path,false);
    }
  }
  for(const x of [-150,-75,0,75,150]){
    for(const side of [-1,1]){
      const path=makeEditableMapGroup('ฟุตบาทปูนถนนบริการโรงงาน','factory-sidewalk-'+x+'-'+side,x+side*7.15,-160);
      addBox(128,0.14,2.25,industrialSidewalkMat,0,0.015,0,path,false);
    }
  }

  // Raised rubber speed tables are individually selectable so admins can reposition/remove them.
  const speedBumpMat=mat(0xd9d4c5,.78),speedBumpDark=mat(0x33383b,.8);
  const addEditableSpeedBump=(x,z,vertical=false)=>{
    const key='speed-bump:'+Math.round(x*10)+':'+Math.round(z*10);
    const group=makeEditableMapGroup('เนินชะลอความเร็ว',key,x,0);
    group.position.z=z;
    if(vertical){
      addBox(.72,.12,8.2,speedBumpMat,0,.045,0,group,false);
      for(let stripe=-3;stripe<=3;stripe+=2)addBox(.74,.015,.72,speedBumpDark,0,.112,stripe,group,false);
    }else{
      addBox(8.2,.12,.72,speedBumpMat,0,.045,0,group,false);
      for(let stripe=-3;stripe<=3;stripe+=2)addBox(.72,.015,.74,speedBumpDark,stripe,.112,0,group,false);
    }
  };
  for(const x of districtRoadXs){
    if(Math.abs(x)<150)continue;
    for(const z of [45,245,445,645])addEditableSpeedBump(x,z,false);
  }
  for(const z of [95,295,495,695]){
    for(const x of [-652.5,-472.5,-292.5,292.5,472.5,652.5])addEditableSpeedBump(x,z,true);
  }
  // Surface-height sampler: the raised sidewalk slabs are walkable/drivable surfaces.
  // Cars climb the 12cm curb with a damped suspension response instead of clipping through it.
  const sidewalkSurfaceHeight=0.075;
  const getDriveSurfaceHeight=(x,z)=>{
    for(const segment of verticalWalkSegments){if(Math.abs(x-segment.x)<=sidewalkWidth*.5&&Math.abs(z-segment.z)<=segment.length*.5)return sidewalkSurfaceHeight;}
    for(const segment of horizontalWalkSegments){if(Math.abs(z-segment.z)<=sidewalkWidth*.5&&Math.abs(x-segment.x)<=segment.length*.5)return sidewalkSurfaceHeight;}
    return 0;
  };
  // Street infrastructure details keep the road and footpath from reading as flat planes.
  const drainMetal=mat(0x343b3e,.72,{metalness:.62});
  const drainGeometry=new THREE.BoxGeometry(1.25,.035,.42);
  const drainInstances=new THREE.InstancedMesh(drainGeometry,drainMetal,mobile?72:180);
  drainInstances.name='Roadside stormwater drain grates';
  const drainDummy=new THREE.Object3D();let drainCount=0;
  for(const x of districtRoadXs){for(const z of [95,295,495,695]){for(const side of [-1,1]){if(drainCount>=drainInstances.count)break;drainDummy.position.set(x+side*5.15,.012,z+4.2);drainDummy.rotation.set(0,0,0);drainDummy.updateMatrix();drainInstances.setMatrixAt(drainCount++,drainDummy.matrix);}}}
  drainInstances.count=drainCount;drainInstances.instanceMatrix.needsUpdate=true;drainInstances.receiveShadow=true;scene.add(drainInstances);
  const manholeMat=mat(0x555d60,.76,{metalness:.58});
  const manholeGeo=new THREE.CylinderGeometry(.58,.58,.055,20);
  const manholeCount=mobile?18:44,manholes=new THREE.InstancedMesh(manholeGeo,manholeMat,manholeCount);manholes.name='Sewer inspection covers';
  for(let i=0;i<manholeCount;i++){const x=-680+(i*173)%1360,z=65+(i*97)%620;drainDummy.position.set(x,.012,z);drainDummy.rotation.set(0,0,0);drainDummy.scale.set(1,1,1);drainDummy.updateMatrix();manholes.setMatrixAt(i,drainDummy.matrix);}manholes.instanceMatrix.needsUpdate=true;scene.add(manholes);
  const roadWetMaterial=new THREE.MeshPhysicalMaterial({color:0x82949a,roughness:.075,metalness:.24,clearcoat:1,clearcoatRoughness:.035,envMapIntensity:1.35,transparent:true,opacity:.46,depthWrite:false,side:THREE.DoubleSide});
  const makeWetPatchGeometry=(seed)=>{
    const points=[],segments=18;
    for(let i=0;i<segments;i++){
      const a=i/segments*Math.PI*2;
      const wobble=.82+Math.sin(a*3+seed)*.09+Math.cos(a*5-seed*.7)*.07;
      points.push(new THREE.Vector2(Math.cos(a)*wobble,Math.sin(a)*wobble));
    }
    const shape=new THREE.Shape(points),geometry=new THREE.ShapeGeometry(shape,2);
    return geometry;
  };
  const roadWetGeometries=Array.from({length:6},(_,i)=>makeWetPatchGeometry(i*.91));
  const addRoadWetPatch=(x,z,rx,rz,y)=>{
    const geometry=roadWetGeometries[Math.floor(Math.abs(x+z))%roadWetGeometries.length];
    const patch=new THREE.Mesh(geometry,roadWetMaterial);
    patch.rotation.x=-Math.PI/2;patch.position.set(x,y,z);patch.scale.set(rx,rz,1);
    patch.renderOrder=1;patch.receiveShadow=false;scene.add(patch);
  };
  // Small reflective patches and worn tire zones break up the uniform asphalt on Route 1006.
  for(const x of [-700,-575,-425,-315,-70,55,305,465,625,735])for(const z of [-88,-68])addRoadWetPatch(x,z,1.5+(Math.abs(x)%3)*.35,2.4+(Math.abs(x)%4)*.35,.008);
  // Light wear on selected residential roads, away from the main junction and crossings.
  for(const z of [95,295,495,695])for(const x of [-585,-360,360,585])addRoadWetPatch(x,z,1.1,2.4,-.021);
  for(const x of [-585,-360,360,585])for(const z of [45,245,445,645])addRoadWetPatch(x,z,1.05,2.0,-.021);
  // Dense rows of low-rise Thai houses and shop-houses, batched for mobile performance.
  // Reserve complete parcels for civic and commercial landmarks. These are deliberately
  // placed between the 45m street grid so large footprints do not cover roads or homes.
  const amenityParcels=[
    {x:202.5,z:245,rx:19,rz:23},                 // 7-Eleven
    {x:382.5,z:345,rx:27,rz:34},                 // Big C
    {x:-382.5,z:545,rx:27,rz:34},                // Lotus's
    {x:247.5,z:145,rx:15,rz:35},{x:292.5,z:145,rx:15,rz:35},
    {x:247.5,z:445,rx:15,rz:35},{x:292.5,z:445,rx:15,rz:35},
    {x:562.5,z:245,rx:25,rz:29},                 // fresh market
    {x:-562.5,z:345,rx:23,rz:25},                // police station
    {x:-607.5,z:145,rx:24,rz:28},                // playground
    {x:-607.5,z:545,rx:27,rz:36},                // sports complex + pool
    {x:652.5,z:345,rx:24,rz:29},                 // taxi / songthaew terminal
    // Additional neighbourhood commercial/civic parcels distributed across the full grid.
    {x:-202.5,z:245,rx:20,rz:24},{x:562.5,z:545,rx:20,rz:24},
    {x:-562.5,z:645,rx:20,rz:24},{x:382.5,z:145,rx:20,rz:24},
    {x:-382.5,z:245,rx:26,rz:30},{x:562.5,z:645,rx:26,rz:30},
    {x:202.5,z:545,rx:26,rz:30},{x:-382.5,z:145,rx:26,rz:30},
    {x:-247.5,z:145,rx:15,rz:35},{x:-292.5,z:145,rx:15,rz:35},
    {x:-247.5,z:445,rx:15,rz:35},{x:-292.5,z:445,rx:15,rz:35},
    {x:427.5,z:245,rx:15,rz:35},{x:472.5,z:245,rx:15,rz:35},
    {x:427.5,z:545,rx:15,rz:35},{x:472.5,z:545,rx:15,rz:35},
    {x:-202.5,z:545,rx:25,rz:29},{x:562.5,z:145,rx:25,rz:29},
    {x:-652.5,z:345,rx:25,rz:29},
    {x:-652.5,z:645,rx:23,rz:25},{x:652.5,z:545,rx:23,rz:25},
    {x:-652.5,z:245,rx:24,rz:28},{x:652.5,z:145,rx:24,rz:28},
    {x:202.5,z:645,rx:24,rz:28},
    {x:652.5,z:245,rx:24,rz:29},{x:-652.5,z:545,rx:24,rz:29}
  ];
  const importedResidentialPlots=new Set([
    '-705.8:35','-599.2:135','-435.8:235','-329.2:335','-165.8:435',
    '165.8:535','329.2:635','435.8:35','599.2:135','705.8:235'
  ]);
  const housePlots=[];
  for(const x of expansionSoiX)for(const side of [-1,1])for(let block=-5;block<695;block+=100)for(const offset of [18,40,62,82]){
    const z=block+offset,px=x+side*14.2;
    if(amenityParcels.some(p=>Math.abs(px-p.x)<p.rx&&Math.abs(z-p.z)<p.rz))continue;
    if(importedResidentialPlots.has(px.toFixed(1)+':'+z))continue;
    const shop=Math.abs(x)%180===0&&(offset===18||offset===62)&&(block+5)%200===0;
    housePlots.push({x:px,z,side,shop});
  }
  // Procedural Thai neighbourhood surface atlas: subtle weathering, plaster grain and
  // repeating fired-clay roof courses. Canvas textures are shared by all instanced homes.
  const makeHouseSurface=(kind)=>{
    const canvas=document.createElement('canvas');const atlasScale=!mobile&&activeGraphicsMode==='high'?2:1;canvas.width=canvas.height=512*atlasScale;
    const ctx=canvas.getContext('2d');if(atlasScale>1)ctx.scale(atlasScale,atlasScale);
    if(kind==='wall'){
      ctx.fillStyle='#d5d0c4';ctx.fillRect(0,0,512,512);
      for(let i=0;i<2200;i++){
        const x=(i*73)%512,y=(i*139)%512,a=.025+((i*17)%30)/1000;
        ctx.fillStyle=i%3?'rgba(72,69,60,'+a+')':'rgba(255,255,255,'+a+')';
        ctx.fillRect(x,y,1+(i%3),1+(i%2));
      }
      for(let y=126;y<512;y+=128){ctx.fillStyle='rgba(92,83,69,.10)';ctx.fillRect(0,y,512,2);}
      for(let x=42;x<512;x+=96){ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(x,0,2,512);}
    }else{
      ctx.fillStyle='#e1d4c4';ctx.fillRect(0,0,512,512);
      for(let y=0;y<512;y+=32){
        const offset=(Math.floor(y/32)%2)*32;
        for(let x=-32;x<544;x+=64){
          const px=x+offset;
          ctx.fillStyle='rgba(80,54,43,.24)';ctx.fillRect(px,y+1,61,2);
          ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(px+2,y+4,58,1);
          ctx.fillStyle='rgba(70,48,39,.12)';ctx.fillRect(px+60,y,2,30);
        }
      }
      for(let i=0;i<800;i++){ctx.fillStyle='rgba(65,48,40,'+(.015+(i%7)*.003)+')';ctx.fillRect((i*97)%512,(i*53)%512,2,1);}
    }
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(kind==='wall'?1.6:2.4,kind==='wall'?1.1:2.8);
    tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),mobile?4:12);
    return tex;
  };
  const houseWallMaterial=mat(0xd2c2a6,0.94);houseWallMaterial.map=makeHouseSurface('wall');
  houseWallMaterial.normalScale.set(.18,.18);
  const houseRoofMaterial=mat(0x858b88,0.9);houseRoofMaterial.map=makeHouseSurface('wall');
  const houseBodyMesh=new THREE.InstancedMesh(new RoundedBoxGeometry(14,5.4,20,2,0.12),houseWallMaterial,housePlots.length);
  const houseRoofMesh=new THREE.InstancedMesh(new RoundedBoxGeometry(15,0.8,21,2,0.1),houseRoofMaterial,housePlots.length);
  const houseWindowMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.18,1.35,1.55),darkGlass,housePlots.length*2);
  const houseDoorMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.2,2.1,1.5),mat(0x76523b,0.88),housePlots.length);
  const houseAcMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.82,0.62,1.18),mat(0xd2d7d4,0.72),housePlots.length);
  const houseAcVentMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.08,0.34,0.78),mat(0x778287,0.82),housePlots.length);
  const rooftopTankCount=Math.ceil(housePlots.length/3);
  const houseTankMesh=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.58,0.58,0.9,12),mat(0x657b83,0.55,{metalness:0.12}),rooftopTankCount);
  const houseTankBaseMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1.45,0.14,1.45),mat(0x777f80,0.88),rooftopTankCount);
  // Modern urban low-rise blocks: flat concrete roofs, deep shop-house awnings,
  // small side balconies and visible metal railings. Traditional pitched Thai roofs are removed.
  const houseRoofWingMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(7.5,0.34,21.4),houseRoofMaterial,housePlots.length*2);
  const houseRoofRidgeMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.48,0.38,21.6),houseRoofMaterial,housePlots.length);
  const houseAwningMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1.75,0.16,9.4),mat(0xffffff,0.68),housePlots.length);
  const houseBalconyDeckMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1.45,0.14,8.8),mat(0xffffff,0.72),housePlots.length);
  const houseBalconyRailMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.12,0.82,8.8),mat(0xffffff,0.48,{metalness:0.42}),housePlots.length);
  // Everyday Thai neighbourhood detail: small laundry lines on a portion of balconies.
  // Instanced geometry keeps the added domestic street life inexpensive on mobile GPUs.
  const laundryPlots=housePlots.filter((p,i)=>i%4===0);
  const laundryLineMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.055,0.045,5.2),mat(0x626d70,0.62,{metalness:0.48}),laundryPlots.length);
  const laundryClothPalette=[0xe9e2d1,0x4779a8,0xc45a4e,0x6c9a6a,0xd5b45c,0x8b6d98];
  const laundryClothMaterials=laundryClothPalette.map(color=>mat(color,0.94));
  const laundryClothMeshes=laundryClothMaterials.map(material=>new THREE.InstancedMesh(new THREE.BoxGeometry(0.68,0.86,0.055),material,laundryPlots.length*3));
  const shopPlotCount=housePlots.filter(p=>p.shop).length;
  const shopSignCanvas=document.createElement('canvas');shopSignCanvas.width=768;shopSignCanvas.height=160;
  const shopSignCtx=shopSignCanvas.getContext('2d');
  shopSignCtx.fillStyle='#f4e6bd';shopSignCtx.fillRect(0,0,768,160);
  shopSignCtx.fillStyle='#153e49';shopSignCtx.fillRect(0,0,768,13);shopSignCtx.fillRect(0,147,768,13);
  shopSignCtx.font='bold 62px sans-serif';shopSignCtx.textAlign='center';shopSignCtx.textBaseline='middle';
  shopSignCtx.fillStyle='#173b43';shopSignCtx.fillText('ร้านค้า  •  อาหาร  •  ของชำ',384,82);
  const shopSignTexture=new THREE.CanvasTexture(shopSignCanvas);shopSignTexture.colorSpace=THREE.SRGBColorSpace;
  shopSignTexture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),mobile?4:12);
  const shopSignMaterial=mat(0xffffff,0.58,{map:shopSignTexture,emissive:0x33291b,emissiveMap:shopSignTexture,emissiveIntensity:0.18});
  const shopSignMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.18,0.82,7.2),shopSignMaterial,shopPlotCount);
  const shopShutterMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.12,2.15,4.8),mat(0x8d999a,0.78,{metalness:0.28}),shopPlotCount);
  const houseDummy=new THREE.Object3D(),wallPalette=[0xd6c6ac,0xc5c8bd,0xe0d4c0,0xbfc8c2,0xd1b8a0,0xc9c1b1],roofPalette=[0x8f5547,0x666d70,0x9a704a,0x6b7473,0x7b5145];
  let windowIndex=0,tankIndex=0,roofWingIndex=0,shopIndex=0;
  let laundryLineIndex=0,laundryClothIndex=0;
  housePlots.forEach((p,i)=>{
    houseDummy.position.set(p.x,2.7,p.z);houseDummy.rotation.set(0,0,0);houseDummy.scale.set(1,1,1);houseDummy.updateMatrix();
    houseBodyMesh.setMatrixAt(i,houseDummy.matrix);houseBodyMesh.setColorAt(i,new THREE.Color(p.shop?0xd3b98d:wallPalette[i%wallPalette.length]));
    houseDummy.position.set(p.x,5.75,p.z);houseDummy.updateMatrix();houseRoofMesh.setMatrixAt(i,houseDummy.matrix);
    const roofColor=p.shop?(i%2?0x477a86:0x9a5544):roofPalette[i%roofPalette.length];
    houseRoofMesh.setColorAt(i,new THREE.Color(roofColor));
    // Two sloped roof planes form a recognisable gable instead of a flat slab.
    for(const side of [-1,1]){
      houseDummy.position.set(p.x+side*3.15,5.98,p.z);houseDummy.rotation.set(0,0,side===-1?0.22:-0.22);houseDummy.scale.set(1,1,1);houseDummy.updateMatrix();
      houseRoofWingMesh.setMatrixAt(roofWingIndex,houseDummy.matrix);houseRoofWingMesh.setColorAt(roofWingIndex,new THREE.Color(roofColor));roofWingIndex++;
    }
    houseDummy.position.set(p.x,6.72,p.z);houseDummy.rotation.set(0,0,0);houseDummy.updateMatrix();houseRoofRidgeMesh.setMatrixAt(i,houseDummy.matrix);houseRoofRidgeMesh.setColorAt(i,new THREE.Color(roofColor));
    // Deep awnings and balcony decks are attached to the side-facing shop-house frontage.
    houseDummy.position.set(p.x-p.side*7.9,4.15,p.z);houseDummy.rotation.set(0,0,0);houseDummy.updateMatrix();houseAwningMesh.setMatrixAt(i,houseDummy.matrix);houseAwningMesh.setColorAt(i,new THREE.Color(p.shop?(i%2?0x2c6f83:0xb95a43):0xb4a18a));
    houseDummy.position.set(p.x-p.side*7.9,2.75,p.z);houseDummy.updateMatrix();houseBalconyDeckMesh.setMatrixAt(i,houseDummy.matrix);
    houseDummy.position.set(p.x-p.side*8.58,3.18,p.z);houseDummy.updateMatrix();houseBalconyRailMesh.setMatrixAt(i,houseDummy.matrix);
    if(p.shop){
      houseDummy.position.set(p.x-p.side*7.16,4.72,p.z);houseDummy.updateMatrix();shopSignMesh.setMatrixAt(shopIndex,houseDummy.matrix);
      houseDummy.position.set(p.x-p.side*7.17,1.55,p.z+1.1);houseDummy.updateMatrix();shopShutterMesh.setMatrixAt(shopIndex,houseDummy.matrix);
      shopIndex++;
    }
    for(const dz of [-5.2,5.2]){houseDummy.position.set(p.x-p.side*7.08,3.25,p.z+dz);houseDummy.rotation.set(0,0,0);houseDummy.updateMatrix();houseWindowMesh.setMatrixAt(windowIndex++,houseDummy.matrix);}
    houseDummy.position.set(p.x-p.side*7.09,1.45,p.z);houseDummy.updateMatrix();houseDoorMesh.setMatrixAt(i,houseDummy.matrix);
    // Outdoor compressor mounted to the side wall, with a visible front cooling grille.
    houseDummy.position.set(p.x-p.side*7.42,4.2,p.z+5.7);houseDummy.rotation.set(0,0,0);houseDummy.scale.set(1,1,1);houseDummy.updateMatrix();
    houseAcMesh.setMatrixAt(i,houseDummy.matrix);
    houseDummy.position.set(p.x-p.side*7.85,4.2,p.z+5.7);houseDummy.updateMatrix();
    houseAcVentMesh.setMatrixAt(i,houseDummy.matrix);
    if(i%3===0){
      houseDummy.position.set(p.x+3.7,6.24,p.z-4.2);houseDummy.scale.set(1,1,1);houseDummy.rotation.set(0,0,0);houseDummy.updateMatrix();
      houseTankBaseMesh.setMatrixAt(tankIndex,houseDummy.matrix);
      houseDummy.position.set(p.x+3.7,6.76,p.z-4.2);houseDummy.updateMatrix();
      houseTankMesh.setMatrixAt(tankIndex++,houseDummy.matrix);
    }
    if(i%4===0){
      // A thin clothesline and three varied garments sit just outside the balcony rail.
      houseDummy.position.set(p.x-p.side*8.72,4.05,p.z);houseDummy.rotation.set(0,0,0);houseDummy.scale.set(1,1,1);houseDummy.updateMatrix();
      laundryLineMesh.setMatrixAt(laundryLineIndex,houseDummy.matrix);
      for(let garment=0;garment<3;garment++){
        houseDummy.position.set(p.x-p.side*8.74,3.53,p.z+(garment-1)*1.55);
        houseDummy.rotation.set(0,0,(garment-1)*0.025);houseDummy.scale.set(1,1,1);houseDummy.updateMatrix();
        const paletteIndex=(i+garment*2)%laundryClothMeshes.length;
        laundryClothMeshes[paletteIndex].setMatrixAt(laundryClothIndex,houseDummy.matrix);
      }
      laundryLineIndex++;laundryClothIndex++;
    }
  });
  // Keep legacy gable buffers allocated for compatibility, but do not render pitched roofs.
  houseRoofWingMesh.count=0;houseRoofRidgeMesh.count=0;
  [houseBodyMesh,houseRoofMesh,houseAwningMesh,houseBalconyDeckMesh,houseBalconyRailMesh,laundryLineMesh,...laundryClothMeshes,shopSignMesh,shopShutterMesh,houseWindowMesh,houseDoorMesh,houseAcMesh,houseAcVentMesh,houseTankMesh,houseTankBaseMesh].forEach(m=>{m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.castShadow=!mobile;m.receiveShadow=true;scene.add(m);});

  // Living Thai streetscape pass: warm occupied windows, pink shopfront neon,
  // practical porch lamps and small roadside food carts. Instancing keeps the
  // added neighbourhood detail inexpensive on mobile GPUs.
  const warmHomeGlow=makeNeonMaterial(0xffbd78,1.18);
  const shopPinkGlow=makeNeonMaterial(0xff45bd,2.25);
  const homeWindowPlots=housePlots.filter((p,i)=>i%3!==1);
  const homeWindowMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.075,.82,1.18),warmHomeGlow,homeWindowPlots.length*2);
  const shopNeonPlots=housePlots.filter(p=>p.shop);
  const shopNeonMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.08,.13,6.6),shopPinkGlow,Math.max(1,shopNeonPlots.length));
  const porchLampMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,.24,.32),warmHomeGlow,homeWindowPlots.length);
  let homeWindowIndex=0;
  homeWindowPlots.forEach((p,i)=>{
    for(const dz of [-5.2,5.2]){
      houseDummy.position.set(p.x-p.side*7.13,3.35,p.z+dz);
      houseDummy.rotation.set(0,p.side>0?Math.PI/2:-Math.PI/2,0);
      houseDummy.scale.set(1,1,1);houseDummy.updateMatrix();
      homeWindowMesh.setMatrixAt(homeWindowIndex++,houseDummy.matrix);
    }
    houseDummy.position.set(p.x-p.side*7.2,4.68,p.z-5.8);
    houseDummy.rotation.set(0,p.side>0?Math.PI/2:-Math.PI/2,0);
    houseDummy.scale.set(1,1,1);houseDummy.updateMatrix();
    porchLampMesh.setMatrixAt(i,houseDummy.matrix);
  });
  shopNeonPlots.forEach((p,i)=>{
    houseDummy.position.set(p.x-p.side*7.3,4.92,p.z);
    houseDummy.rotation.set(0,p.side>0?Math.PI/2:-Math.PI/2,0);
    houseDummy.updateMatrix();shopNeonMesh.setMatrixAt(i,houseDummy.matrix);
  });
  [homeWindowMesh,shopNeonMesh,porchLampMesh].forEach(mesh=>{
    mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=false;mesh.receiveShadow=false;scene.add(mesh);
  });
  // Food sidecars are placed on widened pedestrian aprons, not in vehicle lanes.
  const foodCartMetal=mat(0x4b565a,.52,{metalness:.58});
  const foodCartBody=mat(0xe7e0d1,.72,{metalness:.08});
  const foodCartGlass=mat(0x9bc8ce,.2,{metalness:.12,transparent:true,opacity:.58});
  const foodCartCanopies=[mat(0xc94b43,.74),mat(0x2d7891,.72),mat(0xe0b44f,.72)];
  const foodCartWheel=mat(0x242a2d,.9);
  const foodCartPositions=[[-142,312],[-142,452],[142,192],[142,592],[-322,312],[322,512],[-502,112],[502,412],[-682,612],[682,212]];
  for(let i=0;i<foodCartPositions.length;i++){
    const [x,z]=foodCartPositions[i],cart=new THREE.Group();
    cart.name='รถพ่วงข้างขายอาหารไทย '+(i+1);
    cart.userData={editorSelectable:true,editorKind:'foodcart',editorLabel:'รถพ่วงข้างขายอาหาร',editorKey:'street-food-cart:'+i,worldSolid:false};
    const body=new THREE.Mesh(new THREE.BoxGeometry(2.15,.82,1.25),foodCartBody);body.position.y=1.05;body.castShadow=!mobile;cart.add(body);
    const counter=new THREE.Mesh(new THREE.BoxGeometry(2.3,.12,1.42),foodCartMetal);counter.position.y=1.52;cart.add(counter);
    const canopy=new THREE.Mesh(new THREE.BoxGeometry(2.45,.12,1.58),foodCartCanopies[i%foodCartCanopies.length]);canopy.position.y=2.42;cart.add(canopy);
    for(const dx of [-.98,.98])for(const dz of [-.52,.52]){
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.86,8),foodCartMetal);leg.position.set(dx,1.98,dz);cart.add(leg);
    }
    const glass=new THREE.Mesh(new THREE.BoxGeometry(1.82,.56,.055),foodCartGlass);glass.position.set(0,1.9,.62);cart.add(glass);
    for(let k=0;k<3;k++){
      const tray=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.06,16),mat([0xd6a04d,0x9b5437,0x6e9a53][k],.88));
      tray.position.set(-.62+k*.62,1.63,.15);cart.add(tray);
    }
    for(const dx of [-.82,.82]){
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.14,18),foodCartWheel);
      wheel.rotation.z=Math.PI/2;wheel.position.set(dx,.32,-.72);cart.add(wheel);
    }
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(.085,10,8),warmHomeGlow);lamp.position.set(0,2.18,.72);cart.add(lamp);
    cart.position.set(x,0,z);cart.rotation.y=(i%2?Math.PI:0);scene.add(cart);
  }


  // North industrial expansion: connected service streets extend the playable city beyond the original estate.
  for(const z of [-650,-780,-910]){
    addBox(1500,0.22,12,asphalt,0,-0.13,z,scene,false);
    for(let x=-735;x<=735;x+=18)addBox(2.8,0.025,0.14,roadMark,x,0.012,z,scene,false);
  }
  for(const x of [-600,-300,0,300,600]){
    addBox(10,0.22,270,asphalt,x,-0.13,-780,scene,false);
    for(let z=-900;z<=-660;z+=20)addBox(0.14,0.025,3.2,roadMark,x,0.012,z,scene,false);
  }
  const northIndustrialLots=[[-450,-715],[-150,-715],[150,-715],[-450,-845],[-150,-845],[150,-845]];
  //  // Large warehouses and factories run in ordered rows above Route 1006, with service roads.
  for(const z of [-275,-300,-420,-490,-590])addBox(1500,0.2,9,asphalt,0,-0.13,z,scene,false);
  for(let x=-700;x<=700;x+=230)addBox(9,0.2,540,asphalt,x,-0.13,-370,scene,false);
  const warehousePlots=[];
  const warehouseRoadXs=[-700,-470,-240,-10,220,450,680];
  for(const z of [-175,-370,-535])for(let x=-690;x<=690;x+=115){
    const blockedByServiceRoad=warehouseRoadXs.some(roadX=>Math.abs(x-roadX)<41);
    const onRoute3268Segment=z>=-260&&z<=1250;
    const diagonalHighwayX=-115-735*((z+260)/1510);
    const blockedByRoute3268=onRoute3268Segment&&Math.abs(x-diagonalHighwayX)<48;
    if(!blockedByServiceRoad&&!blockedByRoute3268)warehousePlots.push({x,z});
  }
  const warehouseBodyMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(68,13,45),mat(0xb7b9ae,0.94),warehousePlots.length);
  const warehouseRoofMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(70,0.9,47),mat(0x747d7c,0.88),warehousePlots.length);
  const warehouseDoorMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(8,5.4,0.2),mat(0x596b73,0.72),warehousePlots.length*2);
  const warehouseSkylightMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(2,0.35,34),mat(0xb4d0d0,0.36,{metalness:0.18}),warehousePlots.length*3);
  let doorIndex=0,skyIndex=0;
  warehousePlots.forEach((p,i)=>{
    houseDummy.position.set(p.x,6.5,p.z);houseDummy.updateMatrix();warehouseBodyMesh.setMatrixAt(i,houseDummy.matrix);
    warehouseBodyMesh.setColorAt(i,new THREE.Color([0xb9bcb2,0xc4c3b6,0xb7c4c0,0xd1c8b6][i%4]));
    houseDummy.position.set(p.x,13.45,p.z);houseDummy.updateMatrix();warehouseRoofMesh.setMatrixAt(i,houseDummy.matrix);
    warehouseRoofMesh.setColorAt(i,new THREE.Color([0x697478,0x7b817d,0x5e6f75][i%3]));
    for(const dx of [-18,18]){houseDummy.position.set(p.x+dx,3.4,p.z+22.62);houseDummy.updateMatrix();warehouseDoorMesh.setMatrixAt(doorIndex++,houseDummy.matrix);}
    for(const dx of [-22,0,22]){houseDummy.position.set(p.x+dx,14.1,p.z);houseDummy.updateMatrix();warehouseSkylightMesh.setMatrixAt(skyIndex++,houseDummy.matrix);}
  });
  [warehouseBodyMesh,warehouseRoofMesh,warehouseDoorMesh,warehouseSkylightMesh].forEach(m=>{m.instanceMatrix.needsUpdate=true;m.castShadow=!mobile;m.receiveShadow=true;scene.add(m);});

  // A fenced, active construction site gives the northern expansion a recognisable Thai city-growth edge.
  const constructionX=450,constructionZ=-845;
  const constructionGround=mat(0x9b8b70,0.98),constructionConcrete=mat(0x9da5a3,0.9),constructionSteel=mat(0x65747a,0.62,{metalness:0.58});
  addBox(76,0.18,58,constructionGround,constructionX,-0.015,constructionZ,scene,false);
  addBox(54,0.35,38,constructionConcrete,constructionX,0.18,constructionZ,scene,false);
  for(const y of [3.2,6.5]){
    addBox(40,0.35,28,constructionConcrete,constructionX,y,constructionZ,scene,false);
    for(const dx of [-18,-6,6,18])for(const dz of [-12,0,12])
      addBox(0.42,y,0.42,constructionSteel,constructionX+dx,y/2,constructionZ+dz,scene,false);
    for(const dx of [-18,-6,6,18])addBox(0.34,0.34,28,constructionSteel,constructionX+dx,y+0.25,constructionZ,scene,false);
  }
  addBox(0.85,20,0.85,mat(0xe0a928,0.56),constructionX+27,10,constructionZ-17,scene,false);
  addBox(32,0.62,0.62,mat(0xe0a928,0.56),constructionX+12,20.2,constructionZ-17,scene,false);
  addBox(8,1.1,1.4,mat(0x50585b,0.78),constructionX-7,19.9,constructionZ-17,scene,false);
  addBox(0.16,7,0.16,constructionSteel,constructionX+23,16.7,constructionZ-17,scene,false);
  addBox(0.16,0.18,0.16,mat(0xe0a928,0.56),constructionX+23,13.2,constructionZ-17,scene,false);
  for(const x of [constructionX-37,constructionX+37])for(const z of [constructionZ-28,constructionZ+28])
    addBox(0.22,2.2,0.22,constructionSteel,x,1.1,z,scene,false);
  for(const z of [constructionZ-28,constructionZ+28])addBox(74,1.8,0.12,constructionSteel,constructionX,0.9,z,scene,false);
  for(const x of [constructionX-37,constructionX+37])addBox(0.12,1.8,56,constructionSteel,x,0.9,constructionZ,scene,false);
  for(let i=0;i<8;i++)addBox(3.2,0.72,0.45,mat(i%2?0xf0e7d4:0xd84a36,0.72),constructionX-25+i*7,0.48,constructionZ+29,scene,false);
  addBox(10,2.8,3.2,mat(0x3d7787,0.72),constructionX-27,1.4,constructionZ+18,scene,false);
  for(let i=0;i<4;i++)addBox(5.5,0.55,1.2,mat(0x8a765b,0.94),constructionX+18,0.32+i*0.58,constructionZ+18,scene,false);

  // South of Khlong Bang Pu: logistics sheds, wide service roads and an open wetland belt.
  const southSheds=[];
  for(const z of [850,1010])for(let x=-610;x<=610;x+=135)southSheds.push({x,z});
  const southShedMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(72,10,48),mat(0xc2c1b4,0.95),southSheds.length);
  const southRoofMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(74,0.8,50),mat(0x697a7c,0.88),southSheds.length);
  southSheds.forEach((p,i)=>{houseDummy.position.set(p.x,5,p.z);houseDummy.updateMatrix();southShedMesh.setMatrixAt(i,houseDummy.matrix);southShedMesh.setColorAt(i,new THREE.Color(i%2?0xc6c5b9:0xb9c1bc));houseDummy.position.set(p.x,10.4,p.z);houseDummy.updateMatrix();southRoofMesh.setMatrixAt(i,houseDummy.matrix);});
  [southShedMesh,southRoofMesh].forEach(m=>{m.instanceMatrix.needsUpdate=true;m.castShadow=!mobile;scene.add(m);});
  for(const z of [800,930,1090]){
    const road=makeEditableMapGroup('ถนนบริการฝั่งใต้คลอง','south-service-road-'+z,0,z);
    addBox(1450,0.2,9,asphalt,0,-0.13,0,road,false);
    for(const side of [-1,1]){
      const walkZ=z+side*6.8;
      if(z===800){
        const walk=makeEditableMapGroup('ฟุตบาทปูนถนนบริการใต้คลอง','south-service-walk-'+z+'-'+side,0,walkZ);
        addBox(1438,0.14,2.25,sidewalkMat,0,0.02,0,walk,false);
      }else{
        let segmentStart=-720;
        for(const crossingX of southRoadXs){
          const segmentEnd=crossingX-12;
          if(segmentEnd-segmentStart>8){
            const mid=(segmentStart+segmentEnd)/2,length=segmentEnd-segmentStart;
            const walk=makeEditableMapGroup('ฟุตบาทปูนถนนบริการใต้คลอง','south-service-walk-'+z+'-'+side+'-'+Math.round(mid),mid,walkZ);
            addBox(length,0.14,2.25,sidewalkMat,0,0.02,0,walk,false);
          }
          segmentStart=crossingX+12;
        }
        if(720-segmentStart>8){
          const mid=(segmentStart+720)/2,length=720-segmentStart;
          const walk=makeEditableMapGroup('ฟุตบาทปูนถนนบริการใต้คลอง','south-service-walk-'+z+'-'+side+'-end',mid,walkZ);
          addBox(length,0.14,2.25,sidewalkMat,0,0.02,0,walk,false);
        }
      }
    }
  }
  for(let i=0;i<creekPoints.length-1;i++){
    const a=creekPoints[i],b=creekPoints[i+1],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx),channel=new THREE.Group();
    channel.position.set((a[0]+b[0])/2,-0.45,(a[1]+b[1])/2);channel.rotation.y=angle;
    addBox(length,0.5,28,canalMat,0,0,0,channel,false);
    for(const side of [-1,1])addBox(length,0.46,2.2,concrete,0,0.15,side*15.1,channel,false);
    scene.add(channel);
  }
  // Preserve the open marsh grass around the creek; never place a solid ground slab above its water.
  addBox(90,0.24,76,canalMat,790,-0.44,1120,scene,false);
  for(let i=0;i<10;i++)makeTree(735+(i%5)*48,815+Math.floor(i/5)*150,0.55);
  // Sparse tree rows mark main residential lanes while keeping the compact street grid readable.
  for(const x of expansionSoiX){if(Math.abs(x)%180===0)for(let z=80;z<680;z+=300)makeTree(x+9,z,0.5);}

  // Restore the street-tree canopy; alternate sides to leave entrances and bus stops clear.
  for(let z=-220;z<710;z+=72){
    if(z>-70&&z<710){makeTree(-126,z+28,0.82);makeTree(126,z+62,0.86);}
    else {makeTree(-175,z,0.9);makeTree(175,z+34,0.92);}
  }
  // Tree rows along the arterial frontage, kept clear of intersections.
  for(let x=-230;x<240;x+=58){makeTree(x,-101,0.72);makeTree(x,-55,0.72);}
  // Native shrub clusters add mid-height greenery along canal edges and the outer city verge.
  const shrubPositions=[];
  const bridgeXs=[-720,-540,-360,-180,0,180,360,540,720];
  for(let x=-700;x<=700;x+=30){
    if(bridgeXs.some(bridgeX=>Math.abs(x-bridgeX)<18))continue;
    shrubPositions.push([x,-266],[x,772]);
  }
  for(let z=90;z<=690;z+=60){shrubPositions.push([-795,z],[795,z+24]);}
  const shrubGeometry=new THREE.IcosahedronGeometry(1,1);
  const shrubMaterial=new THREE.MeshStandardMaterial({color:0x4d8047,roughness:.98});
  const shrubMesh=new THREE.InstancedMesh(shrubGeometry,shrubMaterial,shrubPositions.length);
  const shrubDummy=new THREE.Object3D();
  const shrubPalette=[0x3f7541,0x518848,0x668e4b,0x376b3c,0x779954];
  shrubPositions.forEach(([x,z],i)=>{
    shrubDummy.position.set(x,.55,z);shrubDummy.rotation.y=(i%7)*.74;
    const scale=.72+(i%4)*.1;shrubDummy.scale.set(1.35*scale,.68*scale,1.08*scale);shrubDummy.updateMatrix();
    shrubMesh.setMatrixAt(i,shrubDummy.matrix);shrubMesh.setColorAt(i,new THREE.Color(shrubPalette[i%shrubPalette.length]));
  });
  shrubMesh.instanceMatrix.needsUpdate=true;if(shrubMesh.instanceColor)shrubMesh.instanceColor.needsUpdate=true;
  shrubMesh.castShadow=!mobile;shrubMesh.receiveShadow=true;scene.add(shrubMesh);
  // Add grounded transit shelters and public street furniture after the road/sidewalk network exists.
  addThaiTransitStops(scene,THREE,mobile);

  // Additional perimeter trees fill the edge greenbelts without blocking roads or building lots.
  for(let z=80;z<=680;z+=120){makeTree(-865,z,.68);makeTree(865,z+35,.68);}

  // Load bundled GLB models downloaded by the GitHub Actions build.
  // Local assets keep the world independent from third-party runtime hosts.
  let modelLoadActive = true;
  const modelLoader = new GLTFLoader();
  const modelRoot = import.meta.env.BASE_URL + 'assets/models/';
  const modelCache = new Map();
  const modelAnimations=new Map();
  let playerAnimationManifestPromise=null;
  const playerAnimationGltfCache=new Map();
  let playerAnimationLoadToken=0;
  async function loadModel(file) {
    if (modelCache.has(file)) return modelCache.get(file);
    const promise = modelLoader.loadAsync(modelRoot + file).then(gltf => {
      modelAnimations.set(file,gltf.animations||[]);
      return gltf.scene;
    }).catch(error => {
      console.warn('Optional local GLB model failed:', file, error);
      return null;
    });
    modelCache.set(file, promise);
    return promise;
  }
  // Shared soft contact shadow anchors imported GLB assets to the terrain.
  const contactShadowCanvas=document.createElement('canvas');
  contactShadowCanvas.width=contactShadowCanvas.height=128;
  const contactShadowCtx=contactShadowCanvas.getContext('2d');
  const contactGradient=contactShadowCtx.createRadialGradient(64,64,5,64,64,62);
  contactGradient.addColorStop(0,'rgba(0,0,0,0.42)');
  contactGradient.addColorStop(0.42,'rgba(0,0,0,0.22)');
  contactGradient.addColorStop(1,'rgba(0,0,0,0)');
  contactShadowCtx.fillStyle=contactGradient;contactShadowCtx.fillRect(0,0,128,128);
  const contactShadowTexture=new THREE.CanvasTexture(contactShadowCanvas);
  const contactShadowMaterial=new THREE.MeshBasicMaterial({map:contactShadowTexture,transparent:true,opacity:mobile?0.30:0.48,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
  function fitModel(source, targetHeight, fitLongest = false) {
    const object = cloneSkinnedModel(source);
    object.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(object);
    const size = bounds.getSize(new THREE.Vector3());
    const modelHeight = fitLongest ? Math.max(size.x, size.y, size.z) : (size.y || Math.max(size.x, size.y, size.z) || 1);
    object.scale.setScalar(targetHeight / modelHeight);
    object.updateMatrixWorld(true);
    const fitted = new THREE.Box3().setFromObject(object);
    const center = fitted.getCenter(new THREE.Vector3());
    // Normalize the root pivot to the bottom-centre of the real model bounds.
    object.position.set(-center.x, -fitted.min.y, -center.z);
    object.traverse(node => {
      if (node.isMesh) {
        node.castShadow = renderer.shadowMap.enabled;
        node.receiveShadow = true;
      }
    });
    const shadowWidth=THREE.MathUtils.clamp(size.x*0.92,1.4,18);
    const shadowDepth=THREE.MathUtils.clamp(size.z*0.92,1.4,18);
    const contactShadow=new THREE.Mesh(new THREE.PlaneGeometry(shadowWidth,shadowDepth),contactShadowMaterial);
    contactShadow.rotation.x=-Math.PI/2;
    contactShadow.position.y=0.012;
    contactShadow.renderOrder=1;
    contactShadow.userData.contactShadow=true;
    object.add(contactShadow);
    return object;
  }
  const distanceManagedModels=[];
  const npcControllers=[];
  const npcAimRaycaster=new THREE.Raycaster();
  const npcAimScreenCenter=new THREE.Vector2(0,0);
  const driveableVehicles=[];
  let activeVehicle=null;
  let vehicleSpeed=0,vehicleLateralSpeed=0,vehicleSurfaceY=0,vehicleSurfaceVelocity=0,lastVehicleCollisionAt=0;
  let vehicleDoorMotion=null;
  const animateVehicleDoors=(vehicle,opening,closeAfterOpen=true)=>{
    const parts=vehicle?.userData?.doorParts||[];
    if(!parts.length)return;
    vehicleDoorMotion={vehicle,opening,closeAfterOpen,parts:parts.map(part=>({node:part.node,base:part.base,target:part.base+(part.side<0?-1:1)*(opening?0.82:0)}))};
  };
  const onToggleVehicle=()=>{
    autoWalkActive=false;
    if(activeVehicle){
      const exited=activeVehicle;
      animateVehicleDoors(exited,true,false);
      player.position.copy(exited.position);
      player.position.x+=Math.cos(exited.rotation.y)*2.2;
      player.position.z-=Math.sin(exited.rotation.y)*2.2;
      player.position.y=PLAYER_GROUND_OFFSET;
      const wasMotorcycle=/motorcycle/i.test(exited.userData?.vehicleType||exited.userData?.vehicleLabel||'');
      if(wasMotorcycle)resetMotorcycleRiderPose();
      activeVehicle=null;vehicleSpeed=0;vehicleLateralSpeed=0;
      window.dispatchEvent(new CustomEvent('game-vehicle-door',{detail:{action:'open',vehicle:exited.userData?.vehicleLabel||'รถยนต์'}}));
      // Keep the third-person camera aligned with the direction the player exits.
      yaw=playerYaw;
      player.visible=true;
      if(wasMotorcycle){player.rotation.x=0;player.rotation.z=0;avatarArms.forEach(arm=>arm.rotation.set(0,0,0));avatarLegs.forEach(leg=>leg.rotation.set(0,0,0));if(playerMixer)setPlayerAction('idle',false,.12);}
      window.dispatchEvent(new CustomEvent('game-vehicle-state',{detail:{driving:false}}));
      return;
    }
    let nearest=null,nearestDistance=14;
    for(const vehicle of driveableVehicles){
      if(!vehicle?.visible||vehicle.userData?.driveable===false)continue;
      const d=Math.hypot(vehicle.position.x-player.position.x,vehicle.position.z-player.position.z);
      if(d<nearestDistance){nearest=vehicle;nearestDistance=d;}
    }
    if(nearest){activeVehicle=nearest;vehicleSpeed=0;vehicleLateralSpeed=0;yaw=nearest.rotation.y;playerYaw=nearest.rotation.y;const ridingMotorcycle=/motorcycle/i.test(nearest.userData?.vehicleType||nearest.userData?.vehicleLabel||'');player.visible=ridingMotorcycle;if(ridingMotorcycle){riderPoseActive=true;if(playerMixer)setPlayerAction(playerActions.drive?'drive':'idle',false,.16);else{activePlayerAction=null;activePlayerActionName='motorcycle';}player.position.copy(nearest.position);player.position.y=-.02;}animateVehicleDoors(nearest,true);
      // Vehicle theft/startle response: nearby pedestrians scatter when the player takes a parked vehicle.
      for(const npc of npcControllers){
        if(npc.inVehicle||npc.ragdollTimer>0)continue;
        const dx=npc.model.position.x-nearest.position.x,dz=npc.model.position.z-nearest.position.z,distance=Math.hypot(dx,dz);
        if(distance<18){
          npc.panicTimer=Math.max(npc.panicTimer,5.2);
          const len=Math.max(.01,distance);
          npc.fleeTarget=new THREE.Vector3(npc.model.position.x+dx/len*24,0,npc.model.position.z+dz/len*24);
          if(npc.vehicleEscapeState==='approach'&&npc.vehicleEscapeCar){npc.vehicleEscapeCar.userData.npcReservedBy=null;npc.vehicleEscapeCar=null;npc.vehicleEscapeState='';}
        }
      }
      window.dispatchEvent(new CustomEvent('game-vehicle-door',{detail:{action:'enter',vehicle:nearest.userData?.vehicleLabel||'รถยนต์'}}));window.dispatchEvent(new CustomEvent('game-vehicle-state',{detail:{driving:true,vehicle:nearest.userData?.vehicleLabel||'รถยนต์'}}));}
    else window.dispatchEvent(new CustomEvent('game-vehicle-interaction',{detail:{nearby:false,message:'ไม่พบรถในระยะ 14 เมตร กรุณาเดินเข้าใกล้รถก่อนกด E'}}));
  };
  window.addEventListener('game-toggle-vehicle',onToggleVehicle);
  const adminVehicleCatalog={
    sedan:{file:'mint/sedan.glb',height:4.7,label:'รถเก๋ง'},
    pickup:{file:'mint/pickup.glb',height:5.3,label:'รถกระบะ'},
    police:{file:'mint/police-car.glb',height:4.9,label:'รถตำรวจ'},
    motorcycle:{file:'mint/motorcycle.glb',height:2.25,label:'มอเตอร์ไซค์'},
    streetMotorcycle:{file:'mint/blue-street-motorbike.glb',height:1.91,label:'มอเตอร์ไซค์ไทยสตรีท'},
    bicycle:{file:'mint/city-bicycle.glb',height:1.9,label:'จักรยาน'}
    taxi:{file:'kenney/vehicles/k-car-taxi.glb',height:4.7,label:'รถแท็กซี่'},
    suv:{file:'kenney/vehicles/k-car-suv.glb',height:4.8,label:'รถ SUV'},
    delivery:{file:'kenney/vehicles/k-car-delivery.glb',height:4.7,label:'รถส่งของ'},
    kenneySedan:{file:'kenney/vehicles/k-car-sedan.glb',height:4.1,label:'รถเก๋งสำรอง'},
    kenneyPolice:{file:'kenney/vehicles/k-car-police.glb',height:4.1,label:'รถตำรวจสำรอง'},
    streetMotorcycle:{file:'mint/blue-street-motorbike.glb',height:1.91,label:'มอเตอร์ไซค์ไทยสตรีท'},
    bicycle:{file:'mint/city-bicycle.glb',height:1.9,label:'จักรยาน'}
  };
  const onAdminSpawnVehicle=async event=>{
    // Vehicle spawning is available from the main vehicle menu for all local players.
    const kind=String(event.detail?.kind||'sedan'),spec=adminVehicleCatalog[kind];
    if(!spec)return;
    const heading=playerYaw,spawnX=THREE.MathUtils.clamp(player.position.x+Math.sin(heading)*13,-960,960),spawnZ=THREE.MathUtils.clamp(player.position.z+Math.cos(heading)*13,-930,1430);
    try{
      const vehicle=await addImportedModel(spec.file,spawnX,spawnZ,spec.height,heading,true);
      if(!vehicle){window.dispatchEvent(new CustomEvent('game-vehicle-spawned',{detail:{ok:false,message:'โหลดโมเดลรถไม่สำเร็จ: '+spec.label}}));return;}
      vehicle.visible=true;vehicle.userData.maxViewDistance=1800;vehicle.userData.driveable=true;vehicle.userData.vehicleLabel=spec.label;vehicle.userData.vehicleType=kind;vehicle.userData.adminSpawned=true;
      if(!driveableVehicles.includes(vehicle))driveableVehicles.push(vehicle);
      window.dispatchEvent(new CustomEvent('game-vehicle-spawned',{detail:{ok:true,label:spec.label,x:spawnX,z:spawnZ}}));
    }catch(error){
      console.warn('[ArtyWorld] Admin vehicle spawn failed:',error);
      window.dispatchEvent(new CustomEvent('game-vehicle-spawned',{detail:{ok:false,message:'เกิดข้อผิดพลาดในการโหลดรถ'}}));
    }
  };
  window.addEventListener('game-admin-spawn-vehicle',onAdminSpawnVehicle);
  const npcRagdollEuler=new THREE.Euler(),npcRagdollQuat=new THREE.Quaternion();
  function startNpcRagdoll(npc,impulseX=0,impulseZ=0){
    if(npc.ragdollTimer>0||npc.ragdollRecover>0||!npc.ragdollBones.length)return;
    npc.ragdollTimer=1.2;npc.ragdollRecover=0;npc.mixer?.stopAllAction();
    npc.ragdollRootVelocity.set(impulseX*.16,impulseZ*.16);
    npc.ragdollRootRotation.set((Math.random()-.5)*.55,(Math.random()-.5)*.55);
    for(const bone of npc.ragdollBones){
      const side=/left|\.l\b|_l\b/.test(bone.name)?-1:1;
      bone.velocity.set((Math.random()-.5)*5,side*(1.5+Math.random()*2.4),(Math.random()-.5)*5);
    }
  }
  function updateNpcRagdoll(npc,dt){
    if(npc.ragdollTimer<=0&&npc.ragdollRecover<=0)return false;
    if(npc.ragdollTimer>0){npc.ragdollTimer-=dt;if(npc.ragdollTimer<=0)npc.ragdollRecover=.95;}
    const recovering=npc.ragdollTimer<=0;
    for(const bone of npc.ragdollBones){
      const stiffness=recovering?25:bone.stiffness,damping=recovering?8:4.6;
      bone.velocity.add(new THREE.Vector3(-bone.offset.x*stiffness-bone.velocity.x*damping,-bone.offset.y*stiffness-bone.velocity.y*damping,-bone.offset.z*stiffness-bone.velocity.z*damping).multiplyScalar(dt));
      bone.offset.addScaledVector(bone.velocity,dt);
      bone.offset.x=THREE.MathUtils.clamp(bone.offset.x,-bone.limit,bone.limit);
      bone.offset.y=THREE.MathUtils.clamp(bone.offset.y,-bone.limit,bone.limit);
      bone.offset.z=THREE.MathUtils.clamp(bone.offset.z,-bone.limit,bone.limit);
      bone.node.quaternion.copy(bone.base).multiply(npcRagdollQuat.setFromEuler(npcRagdollEuler.set(bone.offset.x,bone.offset.y,bone.offset.z,'XYZ')));
    }
    npc.ragdollRootVelocity.multiplyScalar(Math.exp(-3.6*dt));
    npc.model.position.x+=npc.ragdollRootVelocity.x*dt;npc.model.position.z+=npc.ragdollRootVelocity.y*dt;
    const rootStiffness=recovering?24:10,rootDamping=recovering?8:4.4;
    npc.ragdollRootRotation.x+=(-npc.ragdollRootRotation.x*rootStiffness-npc.model.rotation.z*rootDamping)*dt;
    npc.ragdollRootRotation.y+=(-npc.ragdollRootRotation.y*rootStiffness-npc.model.rotation.x*rootDamping)*dt;
    npc.model.rotation.z=npc.ragdollRootRotation.x;npc.model.rotation.x=npc.ragdollRootRotation.y;
    if(recovering){npc.ragdollRecover=Math.max(0,npc.ragdollRecover-dt);if(npc.ragdollRecover===0){
      for(const bone of npc.ragdollBones){bone.offset.set(0,0,0);bone.velocity.set(0,0,0);bone.node.quaternion.copy(bone.base);}
      npc.model.rotation.x=0;npc.model.rotation.z=0;npc.ragdollRootRotation.set(0,0);npc.ragdollRootVelocity.set(0,0);
      npc.walkAction?.reset().play();
    }}
    return true;
  }
  function attachNpcController(model,file,x,z,index){
    const clips=modelAnimations.get(file)||[];
    let mixer=clips.length?new THREE.AnimationMixer(model):null;
    let walkAction=null,runAction=null,handsUpAction=null,idleAction=null,enterVehicleAction=null;
    if(mixer){
      const findClip=pattern=>clips.find(v=>pattern.test(v.name));
      const walkClip=findClip(/walk|walking|locomotion|move/i);
      const runClip=findClip(/run|sprint|panic|flee/i);
      const handsClip=findClip(/hands.?up|surrender|give.?up|hands.?raised/i);
      const idleClip=findClip(/idle|stand|breath/i);
      const enterClip=findClip(/enter.*(vehicle|car)|((vehicle|car).*enter)|get.?in/i);
      if(walkClip)walkAction=mixer.clipAction(walkClip);
      if(runClip)runAction=mixer.clipAction(runClip);
      if(handsClip)handsUpAction=mixer.clipAction(handsClip);
      if(idleClip)idleAction=mixer.clipAction(idleClip);
      if(enterClip)enterVehicleAction=mixer.clipAction(enterClip);
      if(walkAction)walkAction.play();
      else {mixer.stopAllAction();mixer=null;}
    }
    const bones=[],ragdollBones=[];
    model.traverse(node=>{
      if(node.isBone){
        const name=(node.name||'').toLowerCase();
        const limb=/upper.?leg|lower.?leg|thigh|calf|shin|upper.?arm|lower.?arm|forearm|arm|leg|foot/i.test(name);
        if(limb)bones.push({bone:node,base:node.rotation.clone(),phase:/left|\.l\b|_l\b/.test(name)?0:Math.PI});
        if(/hips|pelvis|spine|chest|neck|head|arm|forearm|hand|shoulder|leg|thigh|calf|shin|foot/i.test(name))ragdollBones.push({node,name,base:node.quaternion.clone(),offset:new THREE.Vector3(),velocity:new THREE.Vector3(),stiffness:/hips|pelvis|spine/i.test(name)?12:18,limit:/hips|pelvis|spine/i.test(name)?.62:1.05});
      }
    });
    const sign=index%2?1:-1;
    npcControllers.push({
      model,mixer,walkAction,runAction,handsUpAction,idleAction,enterVehicleAction,activeAction:walkAction,bones,ragdollBones,ragdollTimer:0,ragdollRecover:0,
      aimed:false,panicTimer:0,fleeTarget:null,vehicleEscapeCar:null,vehicleEscapeState:'',vehicleEnterTimer:0,inVehicle:false,escapeDistance:0,
      ragdollRootVelocity:new THREE.Vector2(),ragdollRootRotation:new THREE.Vector2(),
      phase:index*1.7,speed:0.72+(index%4)*0.12,currentSpeed:0,
      homeX:x,homeZ:z,routineSlot:-1,routineActivity:'home',routineSide:sign,routineIndex:index,
      points:[new THREE.Vector3(x,0,z),new THREE.Vector3(x+sign*0.8,0,z+7),new THREE.Vector3(x+sign*0.8,0,z+14),new THREE.Vector3(x,0,z+21)],
      point:0,wait:0,baseY:model.position.y
    });
  }

  // Build the navigation graph once at world initialization; never allocate it per frame.
// Road-centreline network mirrors the actual procedural street layout below.
// NPC getaway drivers score candidate corridors against these asphalt segments,
// rather than treating every clear patch of grass or sidewalk as a drivable route.
const roadNavSegments=[];
const addRoadNavSegment=(x1,z1,x2,z2,halfWidth)=>{
  const dx=x2-x1,dz=z2-z1,length=Math.hypot(dx,dz);
  if(length<1)return;
  roadNavSegments.push({x1,z1,dx,dz,lengthSq:length*length,tx:dx/length,tz:dz/length,halfWidth});
};
addRoadNavSegment(-910,-78,910,-78,16.5); // Route 1006
addRoadNavSegment(-980,1250,-820,-260,13.5); // Route 3268
for(const z of [-145,-205])addRoadNavSegment(-750,z,750,z,5.2);
for(const x of [-150,-75,0,75,150])addRoadNavSegment(x,-227,x,-92,5.2);
// Dense warehouse/service grid north of the arterial.
for(const z of [-275,-300,-420,-490,-590])addRoadNavSegment(-750,z,750,z,4.5);
for(const x of [-700,-470,-240,-10,220,450,680])addRoadNavSegment(x,-640,x,-100,4.5);
for(const z of [-650,-780,-910])addRoadNavSegment(-750,z,750,z,6.0);
for(const x of [-600,-300,0,300,600])addRoadNavSegment(x,-915,x,-645,5.0);
// Original residential grid and expanded outer-city sois.
for(const x of [-120,-60,0,60,120,...expansionSoiX])addRoadNavSegment(x,-35,x,725,4.45);
for(const z of [-5,95,195,295,395,495,595,695])addRoadNavSegment(-750,z,750,z,4.45);
for(const z of [95,295,495,695]){
  const routeX=-980+160*((1250-z)/1510);
  addRoadNavSegment(routeX+14,z,-750,z,5.0);
}
// Southern district street grid plus the long east-west service roads.
for(const x of [-540,-360,-180,0,180,360,540])addRoadNavSegment(x,850,x,1370,4.45);
for(const z of [850,980,1110,1240,1370])addRoadNavSegment(-540,z,540,z,4.45);
for(const z of [800,930,1090])addRoadNavSegment(-725,z,725,z,4.5);
const scoreRoadCorridor=(x,z,heading)=>{
  const vx=Math.sin(heading),vz=Math.cos(heading);
  let nearestDistance=Infinity,alignment=0,roadWidth=0;
  for(const segment of roadNavSegments){
    const t=THREE.MathUtils.clamp(((x-segment.x1)*segment.dx+(z-segment.z1)*segment.dz)/segment.lengthSq,0,1);
    const px=segment.x1+segment.dx*t,pz=segment.z1+segment.dz*t;
    const distance=Math.hypot(x-px,z-pz);
    if(distance<nearestDistance){
      nearestDistance=distance;
      alignment=Math.abs(vx*segment.tx+vz*segment.tz);
      roadWidth=segment.halfWidth;
    }
  }
  if(nearestDistance>roadWidth+12)return -10-nearestDistance*.35;
  return 7+alignment*3.2-Math.max(0,nearestDistance-roadWidth*.58)*1.65;
};

  const artyHeroPbrTextureCache=new Map();
  const createArtyHeroPbrTextures=(profile)=>{
    if(artyHeroPbrTextureCache.has(profile))return artyHeroPbrTextureCache.get(profile);
    const size=mobile?(mobilePerformanceTier?512:1024):(activeGraphicsMode==='high'?2048:1024);
    const palette={skin:'#bd866a',fabric:'#171b20',hair:'#56d9d0',gold:'#c99b3c',eye:'#293b49',light:'#d8d7cf'};
    const base=document.createElement('canvas');base.width=base.height=size;
    const ctx=base.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle=palette[profile]||palette.fabric;ctx.fillRect(0,0,size,size);
    const image=ctx.getImageData(0,0,size,size),pixels=image.data;
    let seed=profile.split('').reduce((n,c)=>n+c.charCodeAt(0),97);
    const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<pixels.length;i+=4){const noise=(random()-.5)*(profile==='skin'?15:profile==='fabric'?20:profile==='hair'?24:12);pixels[i]=THREE.MathUtils.clamp(pixels[i]+noise,0,255);pixels[i+1]=THREE.MathUtils.clamp(pixels[i+1]+noise,0,255);pixels[i+2]=THREE.MathUtils.clamp(pixels[i+2]+noise,0,255);}
    ctx.putImageData(image,0,0);
    if(profile==='fabric'||profile==='hair'){
      ctx.globalAlpha=profile==='hair'?.30:.19;ctx.strokeStyle=profile==='hair'?'#c5fff6':'#89939a';ctx.lineWidth=profile==='hair'?Math.max(1,size/420):Math.max(1,size/700);
      for(let i=-size;i<size*2;i+=profile==='hair'?Math.max(5,size/105):Math.max(4,size/170)){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+size*.32,size);ctx.stroke();}
      if(profile==='fabric'){
        ctx.globalAlpha=.14;ctx.strokeStyle='#d7dce0';ctx.lineWidth=Math.max(1,size/1050);
        for(let y=0;y<size;y+=Math.max(3,size/260)){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(size,y+size*.018);ctx.stroke();}
        ctx.globalAlpha=.075;ctx.strokeStyle='#05080b';ctx.lineWidth=Math.max(1,size/850);
        for(let x=0;x<size;x+=Math.max(4,size/190)){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x-size*.025,size);ctx.stroke();}
      }
      ctx.globalAlpha=1;
    }else if(profile==='skin'){
      ctx.fillStyle='rgba(88,47,35,.13)';for(let i=0;i<size*size/280;i++){const x=random()*size,y=random()*size,r=.35+random()*1.05;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle='rgba(255,224,198,.14)';for(let i=0;i<size*size/1450;i++){const x=random()*size,y=random()*size;ctx.fillRect(x,y,Math.max(1,size/900),Math.max(1,size/900));}
      ctx.globalAlpha=.12;ctx.strokeStyle='#805442';ctx.lineWidth=Math.max(1,size/900);for(let y=size*.12;y<size;y+=size*.19){ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(size*.3,y-size*.025,size*.7,y+size*.025,size,y);ctx.stroke();}ctx.globalAlpha=1;
    }else if(profile==='gold'){
      const gradient=ctx.createLinearGradient(0,0,size,size);gradient.addColorStop(0,'rgba(255,236,160,.42)');gradient.addColorStop(.48,'rgba(255,255,255,.04)');gradient.addColorStop(1,'rgba(78,47,10,.28)');ctx.fillStyle=gradient;ctx.fillRect(0,0,size,size);
    }
    const normal=document.createElement('canvas');normal.width=normal.height=size;
    const nctx=normal.getContext('2d');nctx.fillStyle='rgb(128,128,255)';nctx.fillRect(0,0,size,size);
    nctx.globalAlpha=profile==='fabric'?.24:profile==='hair'?.18:profile==='skin'?.14:.11;nctx.strokeStyle='rgb(155,105,255)';nctx.lineWidth=1;
    const normalStep=profile==='fabric'?Math.max(3,size/420):profile==='hair'?Math.max(4,size/300):Math.max(8,size/180);
    for(let i=0;i<size;i+=normalStep){nctx.beginPath();nctx.moveTo(i,0);nctx.lineTo(i+size*(profile==='hair'?.035:.12),size);nctx.stroke();}
    if(profile==='fabric'){nctx.globalAlpha=.12;nctx.strokeStyle='rgb(105,155,255)';for(let y=0;y<size;y+=normalStep){nctx.beginPath();nctx.moveTo(0,y);nctx.lineTo(size,y);nctx.stroke();}}
    nctx.globalAlpha=1;
    const rough=document.createElement('canvas');rough.width=rough.height=size;
    const rctx=rough.getContext('2d');rctx.fillStyle=profile==='gold'?'rgb(58,58,58)':profile==='skin'?'rgb(174,174,174)':profile==='hair'?'rgb(112,112,112)':'rgb(205,205,205)';rctx.fillRect(0,0,size,size);
    const roughData=rctx.getImageData(0,0,size,size),rp=roughData.data;
    for(let i=0;i<rp.length;i+=4){const v=(random()-.5)*(profile==='fabric'?28:16);rp[i]=rp[i+1]=rp[i+2]=THREE.MathUtils.clamp(rp[i]+v,0,255);}
    rctx.putImageData(roughData,0,0);
    const makeTexture=(canvas,colorSpace=false)=>{const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(2,2);texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),mobile?4:12);texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;if(colorSpace)texture.colorSpace=THREE.SRGBColorSpace;return texture;};
    const result={map:makeTexture(base,true),normalMap:makeTexture(normal),roughnessMap:makeTexture(rough)};
    if(profile==='gold'){const metal=document.createElement('canvas');metal.width=metal.height=size;const mctx=metal.getContext('2d');mctx.fillStyle='rgb(235,235,235)';mctx.fillRect(0,0,size,size);result.metalnessMap=makeTexture(metal);}
    artyHeroPbrTextureCache.set(profile,result);return result;
  };
  const ensureArtyHeroUv=mesh=>{
    if(!mesh?.geometry)return false;
    if(mesh.geometry.getAttribute('uv'))return false;
    const geometry=mesh.geometry.clone();geometry.computeBoundingBox();
    const box=geometry.boundingBox,pos=geometry.getAttribute('position');
    if(!pos||!box){geometry.dispose();return false;}
    const normal=geometry.getAttribute('normal');if(!normal)geometry.computeVertexNormals();
    const normals=geometry.getAttribute('normal'),size=new THREE.Vector3();box.getSize(size);
    const uv=new Float32Array(pos.count*2);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),nx=Math.abs(normals?.getX(i)||0),ny=Math.abs(normals?.getY(i)||0),nz=Math.abs(normals?.getZ(i)||0);
      let u,v,du,dv;
      if(ny>=nx&&ny>=nz){u=x;v=z;du=size.x;dv=size.z;}
      else if(nx>=ny&&nx>=nz){u=z;v=y;du=size.z;dv=size.y;}
      else{u=x;v=y;du=size.x;dv=size.y;}
      uv[i*2]=(u-(ny>=nx&&ny>=nz?box.min.x:nx>=ny&&nx>=nz?box.min.z:box.min.x))/Math.max(.001,du);
      uv[i*2+1]=(v-(ny>=nx&&ny>=nz?box.min.z:nx>=ny&&nx>=nz?box.min.y:box.min.y))/Math.max(.001,dv);
    }
    geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.computeBoundingSphere();
    mesh.geometry=geometry;return true;
  };
  function styleImportedModel(object,file) {
    const path=file.toLowerCase();
    const isMintAsset=path.startsWith('mint/');
    const isTevyAsset=path.startsWith('tevy/people/');
    const isSamHero=path==='ArtyBentley_Hero_Complete_Animations.glb';
    const isArtyHero=path.includes('artybentley_hero_complete_animations');
    const preservePbr=isMintAsset||isTevyAsset||isSamHero||isArtyHero;
    let palette;
    if(path.includes('/buildings/') || path.includes('house-')) palette=[0xd8c7aa,0xc7d3d1,0xe2d5c0,0xb9c8c8,0xd5c1a9,0xc6b7a5];
    else if(path.includes('/nature/') || path.includes('bush-')) palette=[0x397b3b,0x4f9146,0x286b38,0x6b5135];
    else if(path.includes('/vehicles/')) {
      if(path.includes('taxi')) palette=[0xe7b92e,0xf2ca48,0x292d32,0x31566a];
      else if(path.includes('police')) palette=[0xe8e9e5,0x244d7d,0x252b31,0x31566a];
      else if(path.includes('delivery')) palette=[0xe5e5dc,0xc43b32,0x292d32,0x31566a];
      else if(path.includes('suv')) palette=[0x244d7d,0x303a43,0x292d32,0x31566a];
      else palette=[0xc43b32,0x8f2928,0x292d32,0x31566a];
    }
    else if(path.includes('/characters/')) palette=[0x24558c,0xb64c35,0x3b7952,0xd0a16b,0x393a42,0xdec09b];
    else if(isMintAsset) palette=[0xc9bca8];
    else palette=[0x777777];

    let index=0;
    object.traverse(node=>{
      if(!node.isMesh)return;
      const sourceMaterials=Array.isArray(node.material)?node.material:[node.material];
      const styled=sourceMaterials.map(source=>{
        const material=source?source.clone():new THREE.MeshStandardMaterial({color:palette[index%palette.length],roughness:0.82});
        if(!material.color)material.color=new THREE.Color(0xffffff);
        const label=((node.name||'')+' '+(source?.name||'')).toLowerCase();
        if(isArtyHero||isSamHero){
          // Generate runtime UVs and PBR maps only where the source GLB lacks them.
          // This keeps the original weighted skeleton and existing authored textures intact.
          const generatedUv=ensureArtyHeroUv(node);
          const profile=/skin|face|hand|arm/.test(label)?'skin':/gold|chain|watch|ring/.test(label)?'gold':/hair|mint/.test(label)?'hair':/eye/.test(label)?'eye':/shirt|jacket|cloth|fabric|pants|shoe|boot/.test(label)?'fabric':'fabric';
          if(generatedUv||!material.map){
            const maps=createArtyHeroPbrTextures(profile);
            if(!material.map)material.map=maps.map;
            if(!material.normalMap)material.normalMap=maps.normalMap;
            if(!material.roughnessMap)material.roughnessMap=maps.roughnessMap;
            if(profile==='gold'&&!material.metalnessMap)material.metalnessMap=maps.metalnessMap;
            material.normalScale.set(profile==='fabric'?.46:profile==='hair'?.28:profile==='skin'?.16:.22,profile==='fabric'?.46:profile==='hair'?.28:profile==='skin'?.16:.22);
          }
          if(isArtyHero){
          // Character surfaces are solid opaque layers. The torso coverage mask below removes the
          // source skin shell under the jacket instead of letting overlapping anatomy show through.
          material.transparent=false;material.opacity=1;material.depthWrite=true;material.alphaTest=0;material.side=THREE.FrontSide;
          // Hero GLB currently has a weighted rig; retain subtle world-space micro-roughness response.
          // Add a restrained world-space micro-roughness response without inventing texture maps.
          let surfaceProfile='fabric',grain=0.12,frequency=132;
          if(/skin|face|hand/.test(label)){
            surfaceProfile='skin';grain=0.075;frequency=92;
            material.color?.setRGB?.(.78,.55,.43);
            if('metalness' in material)material.metalness=0;
            if('roughness' in material)material.roughness=.68;
            if('envMapIntensity' in material)material.envMapIntensity=mobile?.62:.88;
          }else if(/gold/.test(label)){
            surfaceProfile='gold';grain=.045;frequency=145;
            if('metalness' in material)material.metalness=.86;
            if('roughness' in material)material.roughness=.23;
            if('envMapIntensity' in material)material.envMapIntensity=mobile?.8:1.18;
          }else if(/hair|mint/.test(label)){
            surfaceProfile='hair';grain=.065;frequency=165;
            if('metalness' in material)material.metalness=0;
            if('roughness' in material)material.roughness=.43;
          }else if(/eye/.test(label)){
            surfaceProfile='eye';grain=.025;frequency=180;
            if('metalness' in material)material.metalness=0;
            if('roughness' in material)material.roughness=.24;
          }else{
            if('metalness' in material)material.metalness=0;
            if('roughness' in material)material.roughness=/pants|shoe|boot/.test(label)?.78:/black|jacket/.test(label)?.68:.74;
          }
          if(!material.userData.artyMicroSurface){
            const profile=surfaceProfile,amplitude=grain,scale=frequency;
            material.onBeforeCompile=shader=>{
              shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vArtyWorldPosition;\n'+(profile==='skin'?'varying vec3 vArtyLocalPosition;':''));
              shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(profile==='skin'?'vArtyLocalPosition=transformed;':''));
              shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvArtyWorldPosition = (modelMatrix * vec4(transformed,1.0)).xyz;');
              shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vArtyWorldPosition;\n'+(profile==='skin'?'varying vec3 vArtyLocalPosition;':'')+'\nfloat artySurfaceNoise(vec3 p){vec3 cell=floor(p);return fract(sin(dot(cell,vec3(127.1,311.7,74.7)))*43758.5453);}');
              if(profile==='skin')shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n// The source skin shell runs underneath the jacket. Hide only the covered central torso so it cannot show through the outfit.\nif(abs(vArtyLocalPosition.x)<0.19 && vArtyLocalPosition.y>0.83 && vArtyLocalPosition.y<1.59) discard;');
              shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nfloat artyGrain=artySurfaceNoise(vArtyWorldPosition*'+scale.toFixed(1)+');\nroughnessFactor=clamp(roughnessFactor+(artyGrain-0.5)*'+amplitude.toFixed(3)+',0.08,1.0);');
            };
            material.customProgramCacheKey=()=> 'arty-hero-micro-surface-v1-'+profile+'-'+amplitude+'-'+scale;
            material.userData.artyMicroSurface=true;
            material.userData.artySurfaceProfile=profile;
          }
          }
        }

        // Preserve original PBR base colors and all embedded maps on Mint, Sam and Tevy CC0 models.
        // Kenney's neutral meshes receive category colors, with vertex colors disabled on characters
        // so a white vertex-color channel cannot wash out the material palette.
        if(!preservePbr) {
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
          material.color.setHex(color);
          if(path.includes('/characters/') && node.geometry?.getAttribute('color')) material.vertexColors=false;
          if('roughness' in material && !/glass|window|windshield/.test(label)) material.roughness=Math.max(material.roughness||0.5,0.58);
        } else {
          // Keep supplied PBR maps, but avoid mirror-like plastic on outdoor assets.
          if(!isArtyHero){
            if('roughness' in material) {
              if(/glass|window|windshield/.test(label)) material.roughness=Math.min(material.roughness??0.34,0.34);
              else if(/metal|chrome|rim/.test(label)) material.roughness=Math.max(material.roughness??0.48,0.28);
              else material.roughness=Math.max(material.roughness??0.72,0.52);
            }
            if('metalness' in material) material.metalness=THREE.MathUtils.clamp(material.metalness??0,0,0.72);
          }
        }
        // Keep every imported asset sharp at oblique viewing angles and preserve
        // the correct color-space treatment for embedded GLB texture maps.
        const textureSlots=['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap','bumpMap'];
        const anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),mobile?(mobilePerformanceTier?4:8):16);
        for(const slot of textureSlots){
          const texture=material[slot];
          if(!texture?.isTexture)continue;
          texture.anisotropy=Math.max(texture.anisotropy||1,anisotropy);
          texture.generateMipmaps=true;
          texture.minFilter=THREE.LinearMipmapLinearFilter;
          texture.magFilter=THREE.LinearFilter;
          if(slot==='map'||slot==='emissiveMap')texture.colorSpace=THREE.SRGBColorSpace;
          texture.needsUpdate=true;
        }
        const isVehicleAsset=path.includes('/vehicles/')||/motorcycle|motorbike|bicycle/.test(path)||path.includes('mint/sedan')||path.includes('mint/pickup');
        if(isVehicleAsset){
          if(/window|glass|windshield|lens/.test(label)){
            if('roughness' in material)material.roughness=Math.min(material.roughness??.24,.22);
            if('envMapIntensity' in material)material.envMapIntensity=mobile?.72:1.15;
          }else if(/tire|rubber|wheel.?well/.test(label)){
            if('roughness' in material)material.roughness=Math.max(material.roughness??.9,.88);
            if('metalness' in material)material.metalness=0;
          }else if(/chrome|metal|rim|exhaust|disc|brake/.test(label)){
            if('roughness' in material)material.roughness=Math.min(material.roughness??.3,.3);
            if('metalness' in material)material.metalness=Math.max(material.metalness??.55,.58);
          }else if(/body|paint|fairing|tank|bonnet|hood|fender|door|bumper/.test(label)){
            if('roughness' in material)material.roughness=THREE.MathUtils.clamp(material.roughness??.36,.24,.46);
            if('metalness' in material)material.metalness=THREE.MathUtils.clamp(material.metalness??.12,0,.28);
            if('envMapIntensity' in material)material.envMapIntensity=mobile?.78:1.22;
          }
        }
        material.needsUpdate=true;
        return material;
      });
      node.material=Array.isArray(node.material)?styled:styled[0];
      node.castShadow=renderer.shadowMap.enabled;
      node.receiveShadow=true;
    });
  }

  function addThaiVehicleLivery(model,file,bounds){
    const path=file.toLowerCase(),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    if(!path.includes('taxi')&&!path.includes('police')&&!/motorcycle|motorbike|bicycle/.test(path))return;
    const detail=new THREE.Group();detail.name='THAI_VEHICLE_LIVERY';detail.userData.dynamic=false;
    const box=(w,h,d,material,x,y,z)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=false;mesh.receiveShadow=true;detail.add(mesh);return mesh;};
    const decal=(label,sub,color)=>{
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;const ctx=canvas.getContext('2d');
      ctx.fillStyle=color;ctx.fillRect(0,0,512,192);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='bold 72px sans-serif';ctx.fillText(label,256,72);ctx.font='bold 34px sans-serif';ctx.fillText(sub,256,143);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),mobile?4:8);
      return new THREE.MeshBasicMaterial({map:texture,transparent:false,side:THREE.DoubleSide});
    };
    const roofY=bounds.max.y-center.y-.06;
    if(path.includes('taxi')){
      const taxiGreen=new THREE.MeshStandardMaterial({color:0x168b55,roughness:.48,metalness:.08});
      const taxiYellow=new THREE.MeshStandardMaterial({color:0xffd43b,roughness:.46,metalness:.06});
      box(size.x*.74,.075,size.z*.84,taxiGreen,0,roofY*.46,0);
      for(const side of [-1,1]){
        box(.018,.12,size.z*.72,taxiYellow,side*size.x*.49,bounds.min.y*.18,0);
        const sign=new THREE.Mesh(new THREE.PlaneGeometry(size.z*.34,.15),decal('แท็กซี่ไทย','TAXI METER','#168b55'));
        sign.position.set(side*(size.x*.505),bounds.min.y*.18+.08,0);sign.rotation.y=side>0?Math.PI/2:-Math.PI/2;detail.add(sign);
      }
      const roofBase=box(size.x*.2,.09,size.z*.12,taxiYellow,0,roofY+.08,0);
      const roofFace=new THREE.Mesh(new THREE.PlaneGeometry(size.x*.18,.12),decal('TAXI','แท็กซี่','#168b55'));
      roofFace.position.set(0,roofY+.13,size.z*.061);detail.add(roofFace);
      model.userData.thaiLivery='green-yellow-meter-taxi';
    }else if(path.includes('police')){
      const black=new THREE.MeshStandardMaterial({color:0x17232d,roughness:.55});
      const white=new THREE.MeshStandardMaterial({color:0xe9eceb,roughness:.68});
      const red=new THREE.MeshStandardMaterial({color:0xff3038,emissive:0x7e080e,emissiveIntensity:.65,roughness:.28});
      const blue=new THREE.MeshStandardMaterial({color:0x2d79ff,emissive:0x0b2e9b,emissiveIntensity:.72,roughness:.28});
      for(const side of [-1,1]){
        box(.022,.22,size.z*.36,black,side*size.x*.505,bounds.min.y*.18,0);
        const badge=new THREE.Mesh(new THREE.PlaneGeometry(size.z*.23,.17),decal('ตำรวจ','POLICE THAILAND','#152e50'));
        badge.position.set(side*(size.x*.518),bounds.min.y*.18+.04,0);badge.rotation.y=side>0?Math.PI/2:-Math.PI/2;detail.add(badge);
      }
      const barY=roofY+.05;
      box(size.x*.34,.09,.22,black,0,barY,0);
      box(size.x*.15,.12,.2,red,-size.x*.085,barY+.08,0);
      box(size.x*.15,.12,.2,blue,size.x*.085,barY+.08,0);
      model.userData.thaiLivery='thai-police-patrol';
    }else if(/motorcycle|motorbike/.test(path)){
      // Orange rear carrier and small taxi vest marker make motorcycles recognizable
      // as common Thai street bikes without changing the underlying licensed mesh.
      const orange=new THREE.MeshStandardMaterial({color:0xf28a18,roughness:.72});
      box(size.x*.48,.08,size.z*.2,orange,0,bounds.min.y+size.y*.34,-size.z*.24);
      model.userData.thaiLivery='thai-street-motorcycle';
    }
    model.add(detail);
  }

  function addImportedModel(file,x,z,height,rotation=0,fitLongest=false) {
    return loadModel(file).then(source => {
      if (!source || !modelLoadActive) return null;
      const model=fitModel(source,height,fitLongest);
      styleImportedModel(model,file);
      const localVehicleBounds=new THREE.Box3().setFromObject(model);
      addThaiVehicleLivery(model,file,localVehicleBounds);
      model.position.x=x;
      model.position.z=z;
      model.rotation.y=rotation;
      const doorParts=[];
      model.traverse(node=>{if(node.isMesh&&/door|porte|tuer|puerta/i.test(node.name||'')){const side=/left|_l\b|\.l\b/i.test(node.name||'')?-1:1;doorParts.push({node,base:node.rotation.y,side});}});
      model.userData.doorParts=doorParts;
      const path=file.toLowerCase();
      const isEditableBuilding=/house|building|storefront|supermarket|apartment|warehouse|factory|thai-stilt/i.test(path)&&!/pedestrian|character|vehicle|car-|motorcycle|palm|tree/i.test(path);
      const isEditableStreetProp=/traffic.?light|streetlight|street.?lamp|bench|bus.?stop|bridge|fence|market.?stall|food.?cart/i.test(path)&&!/character|vehicle/i.test(path);
      const isEditableNature=/palm|tree|bush|nature/i.test(path)&&!/pedestrian|character|vehicle/i.test(path);
      if(isEditableBuilding||isEditableStreetProp||isEditableNature){
        model.userData.walkIn=isEditableBuilding&&/storefront-row|supermarket|thai-stilt-house|apartment/.test(path);
        if(model.userData.walkIn)model.traverse(node=>{if(node.isMesh)node.userData.worldCollisionWall=true;});
        model.userData.worldSolid=isEditableBuilding||(/traffic.?light|streetlight|street.?lamp|fence|bridge/i.test(path)&&!isEditableNature);
        if(model.userData.worldSolid)registerWorldSolid(model);
        const kind=isEditableBuilding?(/apartment/i.test(path)?'apartment':/supermarket/i.test(path)?'bigc':/warehouse|factory/i.test(path)?'warehouse':/house|thai-stilt/i.test(path)?'house':'shop'):isEditableNature?'tree':/traffic.?light/i.test(path)?'trafficlight':/streetlight|street.?lamp/i.test(path)?'streetlight':/bridge/i.test(path)?'bridge':/fence/i.test(path)?'fence':'street';
        model.userData.editorSelectable=true;model.userData.editorKind=kind;
        model.userData.editorLabel=isEditableNature?'ต้นไม้/พุ่มไม้ 3 มิติ':isEditableBuilding?(kind==='bigc'?'อาคารซูเปอร์มาร์เก็ต':kind==='apartment'?'อพาร์ตเมนต์':kind==='warehouse'?'คลังสินค้า':kind==='house'?'บ้านไทย':'อาคารพาณิชย์'):kind==='trafficlight'?'ไฟจราจร':kind==='streetlight'?'เสาไฟถนน':kind==='bridge'?'สะพาน':'สิ่งตกแต่งถนน';
        model.userData.editorKey='imported:'+file+':'+x+':'+z;
        model.userData.editorNoOverlap=!isEditableBuilding;
        const modelBounds=new THREE.Box3().setFromObject(model),modelSize=modelBounds.getSize(new THREE.Vector3());
        model.userData.editorWidth=modelSize.x;model.userData.editorDepth=modelSize.z;model.userData.editorHeight=modelSize.y;
      }
      model.userData.lodManaged=true;
      model.userData.maxViewDistance=path.includes('pedestrian') || path.includes('/characters/') || path.startsWith('tevy/people/') ? (mobile?130:190) :
        path.includes('palm') || path.includes('/nature/') ? (mobile?175:230) :
        path.includes('/vehicles/') || path.includes('sedan') || path.includes('pickup') || /motorcycle|motorbike|bicycle/.test(path) || path.includes('police-car') ? (mobile?700:1100) : (mobile ? 210 : 300);
      const maxViewDistance=model.userData.maxViewDistance;
      model.visible=isWithinInitialView(x,z,maxViewDistance);
      distanceManagedModels.push(model);
      scene.add(model);
      if(isEditableBuilding||isEditableStreetProp||isEditableNature)window.dispatchEvent(new CustomEvent('game-builder-register',{detail:{object:model}}));
      if(path.includes('pedestrian')||path.includes('/characters/')||path.startsWith('tevy/people/'))attachNpcController(model,file,x,z,npcControllers.length);
      if(path.includes('/vehicles/')||path.includes('mint/sedan')||path.includes('mint/pickup')||/mint\/(motorcycle|blue-street-motorbike|city-bicycle|police-car|auto-rickshaw)/.test(path)){model.userData.driveable=true;model.userData.vehicleType=/motorcycle|motorbike|bicycle/.test(path)?'motorcycle':path.includes('pickup')?'pickup':path.includes('police')?'police':path.includes('taxi')?'taxi':path.includes('delivery')?'delivery':'car';model.userData.vehicleLabel=path.includes('city-bicycle')?'จักรยาน':path.includes('blue-street-motorbike')?'มอเตอร์ไซค์ไทยสตรีท':path.includes('motorcycle')||path.includes('motorbike')?'มอเตอร์ไซค์':path.includes('pickup')?'รถกระบะ':path.includes('police')?'รถตำรวจ':path.includes('taxi')?'รถแท็กซี่':path.includes('delivery')?'รถส่งของ':'รถยนต์';driveableVehicles.push(model);}
      console.info('[ArtyWorld] GLB model added:',file,'at',x,z);
      return model;
    }).catch(error => {
      console.warn('[ArtyWorld] GLB model could not be added:',file,error);
      return null;
    });
  }

  let playerMixer=null,playerActions=Object.create(null),activePlayerAction=null,activePlayerActionName='idle';
  let jumpVelocity=0,jumpHeight=0,isGrounded=true,punchCooldown=0,jumpAnimationElapsed=0,landingCooldown=0,fireCooldown=0,reloadCooldown=0;
  // Lightweight articulated ragdoll: each avatar bone is driven by a damped angular
  // joint with limits, impact impulses and a controlled recovery to the animation pose.
  let ragdollBones=[],ragdollActive=false,ragdollTimer=0,ragdollRecover=0,ragdollFallDirection=1;
  // Procedural motorcycle pose for the actual player avatar skeleton.
  let riderPoseBones=[],weaponPoseBones=[],riderPoseActive=false;
  const riderPoseEuler=new THREE.Euler(),riderPoseQuat=new THREE.Quaternion();
  const resetMotorcycleRiderPose=()=>{for(const item of riderPoseBones)item.node.quaternion.copy(item.base);riderPoseActive=false;};
  const applyMotorcycleRiderPose=()=>{if(!riderPoseActive)return;for(const item of riderPoseBones)item.node.quaternion.copy(item.base).multiply(riderPoseQuat.setFromEuler(riderPoseEuler.set(item.pose.x,item.pose.y,item.pose.z,'XYZ')));if(fallbackAvatarGroup.visible){avatarArms.forEach((arm,i)=>{arm.rotation.x=-.88;arm.rotation.z=i===0?-.08:.08;});avatarLegs.forEach((leg,i)=>{leg.rotation.x=-.82;leg.rotation.z=i===0?-.2:.2;});}};
  const ragdollRootVelocity=new THREE.Vector2(),ragdollRootRotation=new THREE.Vector2();
  const ragdollEuler=new THREE.Euler(),ragdollQuat=new THREE.Quaternion();
  function preparePlayerRagdoll(avatar){
    ragdollBones=[];riderPoseBones=[];weaponPoseBones=[];
    avatar.traverse(node=>{
      if(node.isBone){
        const name=(node.name||'').toLowerCase(),side=/left|\.l\b|_l\b/.test(name)?-1:1;let pose=null;
        if(/spine|chest|torso/.test(name))pose={x:-.16,y:0,z:0};
        else if(/upper.?arm|armupper|shoulder|leftarm|rightarm/.test(name)&&!/forearm|lower/.test(name))pose={x:-.92,y:0,z:side*.1};
        else if(/forearm|lower.?arm|arm.?lower/.test(name))pose={x:-.72,y:0,z:side*.08};
        else if(/hand|wrist/.test(name))pose={x:-.22,y:0,z:0};
        else if(/upper.?leg|thigh|upleg/.test(name))pose={x:-1.02,y:side*.04,z:side*.22};
        else if(/lower.?leg|calf|shin|leg.?lower/.test(name))pose={x:1.28,y:0,z:side*.06};
        else if(/foot|ankle/.test(name))pose={x:-.18,y:0,z:0};
        if(pose)riderPoseBones.push({node,base:node.quaternion.clone(),pose});
      const isLeft=/left|\.l\b|_l\b/.test(name);
      const armSegment=/upper.?arm|armupper|shoulder|leftarm|rightarm/.test(name)&&!/forearm|lower/.test(name)?'upper':/forearm|lower.?arm|arm.?lower/.test(name)?'forearm':/hand|wrist/.test(name)?'hand':null;
      if(armSegment)weaponPoseBones.push({node,base:node.quaternion.clone(),side:isLeft?'left':'right',segment:armSegment});
      }
      if(!node.isBone)return;
      const name=(node.name||'').toLowerCase();
      if(!/hips|pelvis|spine|chest|neck|head|arm|forearm|hand|shoulder|leg|thigh|calf|shin|foot/i.test(name))return;
      const isRoot=/hips|pelvis|spine/i.test(name);
      ragdollBones.push({node,name,base:node.quaternion.clone(),offset:new THREE.Vector3(),velocity:new THREE.Vector3(),stiffness:isRoot?13:18,limit:isRoot?.62:1.05});
    });
  }
  const updateRiggedWeaponPose=dt=>{
    if(!activePlayerAvatar||!weaponPoseBones.length||ragdollActive||ragdollRecover>0)return;
    const active=!activeVehicle&&activeWeaponId!=='unarmed'&&(keys.ActionAim||['aim','shoot','shootDual','shootMilitary','reload','draw'].includes(activePlayerActionName));
    const dual=activeFireStyle==='dual';
    const blend=active?(keys.ActionAim||activePlayerActionName==='aim'?1:.82):0;
    const q=new THREE.Quaternion(),e=new THREE.Euler();
    for(const item of weaponPoseBones){
      let x=0,y=0,z=0;
      if(active){
        if(item.segment==='upper'){x=item.side==='right'?-0.88:-0.78;z=item.side==='right'?.22:-.2;}
        else if(item.segment==='forearm'){x=item.side==='right'?-.76:-.66;z=item.side==='right'?.14:-.1;}
        else{x=-.16;z=item.side==='right'?.04:-.04;}
        if(dual&&item.side==='left'){x+=.08;z-=.04;}
        if(!dual&&item.side==='left'&&item.segment==='upper'){x+=.28;z-=.18;}
      }
      q.setFromEuler(e.set(x*blend,y*blend,z*blend,'XYZ'));
      const target=item.base.clone().multiply(q);
      item.node.quaternion.slerp(target,1-Math.exp(-Math.max(0,dt)*13));
    }
  };
  function startPlayerRagdoll(impulseX=0,impulseZ=0,cause='damage'){
    if(ragdollActive||ragdollRecover>0||!ragdollBones.length||activeVehicle)return;
    autoWalkActive=false;
    const impact=new THREE.Vector2(Number(impulseX)||0,Number(impulseZ)||0);
    const impactStrength=THREE.MathUtils.clamp(impact.length()/12,0,1);
    const facingX=Math.sin(playerYaw),facingZ=Math.cos(playerYaw);
    const forwardImpact=impact.x*facingX+impact.y*facingZ;
    const sideImpact=impact.x*facingZ-impact.y*facingX;
    const crash=/crash|collision|eject/i.test(String(cause));
    // A push from behind tips the hero forward; a frontal impact tips them backward.
    const fallSign=Math.abs(forwardImpact)>.15?Math.sign(forwardImpact):((Math.random()>.5)?1:-1);
    ragdollFallDirection=fallSign;
    ragdollActive=true;ragdollTimer=crash?1.85:1.45;ragdollRecover=0;
    playerMixer?.stopAllAction();activePlayerAction=null;activePlayerActionName='ragdoll';
    ragdollRootVelocity.set(impact.y*.075,-impact.x*.075);
    ragdollRootRotation.set(fallSign*(.42+impactStrength*.48),(sideImpact*.018)+((Math.random()-.5)*.16));
    for(const bone of ragdollBones){
      const side=/left|\.l\b|_l\b/.test(bone.name)?-1:1;
      const name=bone.name||'';
      const arm=/arm|hand|shoulder/i.test(name),leg=/leg|thigh|calf|shin|foot/i.test(name);
      const brace=arm?(1.8+impactStrength*1.4):leg?(1.0+impactStrength*.9):(.8+impactStrength*.7);
      bone.velocity.set((Math.random()-.5)*2.6+impact.x*.018,side*brace,(Math.random()-.5)*2.6+impact.y*.018);
      if(/spine|chest|hips|pelvis/i.test(name))bone.velocity.x+=fallSign*(.55+impactStrength*.8);
    }
    isGrounded=true;jumpVelocity=0;jumpHeight=0;playerVelocity.set(impact.x*.12,0,impact.y*.12);
    window.dispatchEvent(new CustomEvent('game-player-ragdoll',{detail:{active:true,cause:String(cause),direction:fallSign>0?'forward':'backward',impact:impactStrength}}));
  }
  function updatePlayerRagdoll(dt){
    if(!ragdollActive&&ragdollRecover<=0)return false;
    if(ragdollActive){ragdollTimer-=dt;if(ragdollTimer<=0){ragdollActive=false;ragdollRecover=.9;const recoveryAction=ragdollFallDirection>0&&playerActions.getUpFront?'getUpFront':ragdollFallDirection<0&&playerActions.getUpBack?'getUpBack':'getUp';if(playerActions[recoveryAction])setPlayerAction(recoveryAction,true,.12);}}
    const recovering=!ragdollActive;
    for(const bone of ragdollBones){
      const stiffness=recovering?27:bone.stiffness;
      const damping=recovering?8.5:4.8;
      bone.velocity.x+=(-bone.offset.x*stiffness-bone.velocity.x*damping)*dt;
      bone.velocity.y+=(-bone.offset.y*stiffness-bone.velocity.y*damping)*dt;
      bone.velocity.z+=(-bone.offset.z*stiffness-bone.velocity.z*damping)*dt;
      bone.offset.addScaledVector(bone.velocity,dt);
      bone.offset.x=THREE.MathUtils.clamp(bone.offset.x,-bone.limit,bone.limit);
      bone.offset.y=THREE.MathUtils.clamp(bone.offset.y,-bone.limit,bone.limit);
      bone.offset.z=THREE.MathUtils.clamp(bone.offset.z,-bone.limit,bone.limit);
      bone.node.quaternion.copy(bone.base).multiply(ragdollQuat.setFromEuler(ragdollEuler.set(bone.offset.x,bone.offset.y,bone.offset.z,'XYZ')));
    }
    ragdollRootVelocity.x+=(-ragdollRootRotation.x*11-ragdollRootVelocity.x*5.2)*dt;
    ragdollRootVelocity.y+=(-ragdollRootRotation.y*11-ragdollRootVelocity.y*5.2)*dt;
    ragdollRootRotation.addScaledVector(ragdollRootVelocity,dt);
    if(recovering){
      ragdollRecover=Math.max(0,ragdollRecover-dt);
      if(ragdollRecover===0){
        for(const bone of ragdollBones){bone.offset.set(0,0,0);bone.velocity.set(0,0,0);bone.node.quaternion.copy(bone.base);}
        ragdollRootRotation.set(0,0);ragdollRootVelocity.set(0,0);
        activePlayerAction=null;activePlayerActionName='idle';setPlayerAction('idle',false,.3);
        window.dispatchEvent(new CustomEvent('game-player-ragdoll',{detail:{active:false}}));
      }
    }
    return true;
  }
  // Player injury presentation: lightweight, event-driven wound marks and blood droplets.
  // Gameplay systems can dispatch game-player-damage with {bodyPart, severity, impulseX, impulseZ, cause}.
  const playerWoundMaterials={
    blood:new THREE.MeshStandardMaterial({color:0x3b080d,roughness:.94,metalness:0}),
    fabric:new THREE.MeshStandardMaterial({color:0x211719,roughness:.98,metalness:0})
  };
  const playerBloodDrops=[];
  const playerWoundBonePattern={
    head:/head|neck/i, chest:/chest|spine|torso/i, leftArm:/left.*(arm|hand)|arm.*left|hand_l/i,
    rightArm:/right.*(arm|hand)|arm.*right|hand_r/i, leftLeg:/left.*(leg|thigh|calf)|leg.*left/i,
    rightLeg:/right.*(leg|thigh|calf)|leg.*right/i
  };
  function clearPlayerWounds(){
    if(!activePlayerAvatar)return;
    const wounds=activePlayerAvatar.userData.artyWounds||[];
    for(const item of wounds){item.parent?.remove(item);item.geometry?.dispose?.();}
    activePlayerAvatar.userData.artyWounds=[];
    for(const drop of playerBloodDrops){scene.remove(drop.mesh);drop.mesh.geometry?.dispose?.();}
    playerBloodDrops.length=0;
    window.dispatchEvent(new CustomEvent('game-player-wounds-cleared'));
  }
  function addPlayerWound(bodyPart='chest',severity=.5){
    if(!activePlayerAvatar)return;
    const pattern=playerWoundBonePattern[bodyPart]||playerWoundBonePattern.chest;
    let target=null;activePlayerAvatar.traverse(node=>{if(!target&&node.isBone&&pattern.test(node.name||''))target=node;});
    if(!target){target=activePlayerAvatar;}
    const radius=THREE.MathUtils.clamp(.018+severity*.022,.018,.042);
    const mark=new THREE.Mesh(new THREE.SphereGeometry(radius,10,8),playerWoundMaterials.blood);
    mark.name='ArtyPlayerWoundMark';mark.position.set((Math.random()-.5)*.08,.035+(Math.random()-.5)*.08,.045);
    mark.scale.set(1,.72,.28);mark.renderOrder=5;target.add(mark);
    const wounds=activePlayerAvatar.userData.artyWounds||(activePlayerAvatar.userData.artyWounds=[]);
    wounds.push(mark);
    while(wounds.length>12){const old=wounds.shift();old.parent?.remove(old);old.geometry?.dispose?.();}
    // Short-lived droplets are stylized game VFX, not persistent terrain blood decals.
    for(let i=0;i<Math.min(5,Math.ceil(severity*6));i++){
      const drop=new THREE.Mesh(new THREE.SphereGeometry(.012+Math.random()*.012,7,6),playerWoundMaterials.blood);
      drop.position.copy(player.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3((Math.random()-.5)*.32,.65+Math.random()*.8,(Math.random()-.5)*.32));
      scene.add(drop);playerBloodDrops.push({mesh:drop,life:1.2+Math.random()*.8,velocity:new THREE.Vector3((Math.random()-.5)*1.4,.7+Math.random()*1.2,(Math.random()-.5)*1.4)});
    }
  }
  window.addEventListener('game-player-damage',event=>{
    const detail=event.detail||{},severity=THREE.MathUtils.clamp(Number(detail.severity)||.35,0,1);
    const bodyPart=String(detail.bodyPart||'chest');
    const current=window.__artyPlayerVitals||{health:100,maxHealth:100};
    const maxHealth=Math.max(1,Number(current.maxHealth)||100);
    const currentHealth=Number.isFinite(Number(current.health))?Number(current.health):maxHealth;
    const health=THREE.MathUtils.clamp(currentHealth-Math.max(1,severity*28),0,maxHealth);
    window.__artyPlayerVitals={...current,health,maxHealth,lastHitBodyPart:bodyPart,lastDamageCause:String(detail.cause||'unknown')};
    addPlayerWound(bodyPart,severity);
    if(health<=0||severity>=.82){
      startPlayerRagdoll(Number(detail.impulseX)||0,Number(detail.impulseZ)||0,String(detail.cause||'damage'));
      window.dispatchEvent(new CustomEvent('game-player-knocked-down',{detail:{bodyPart,cause:detail.cause||'damage',health}}));
    }else if(!activeVehicle){
      const hitAction=bodyPart==='head'&&playerActions.hitReactHead?'hitReactHead':/Arm/.test(bodyPart)&&playerActions.hitReactArm?'hitReactArm':/Leg/.test(bodyPart)&&playerActions.hitReactLeg?'hitReactLeg':'hitReact';
      if(playerActions[hitAction])setPlayerAction(hitAction,true,.06);
      window.dispatchEvent(new CustomEvent('game-player-hit-react',{detail:{bodyPart,severity,health}}));
    }
    window.dispatchEvent(new CustomEvent('game-player-vitals',{detail:window.__artyPlayerVitals}));
  });
  window.addEventListener('game-player-heal',event=>{
    const detail=event.detail||{},current=window.__artyPlayerVitals||{health:100,maxHealth:100};
    const maxHealth=Math.max(1,Number(current.maxHealth)||100);
    window.__artyPlayerVitals={...current,health:maxHealth,maxHealth,lastTreatment:String(detail.treatment||'first-aid')};
    clearPlayerWounds();
    window.dispatchEvent(new CustomEvent('game-player-vitals',{detail:window.__artyPlayerVitals}));
  });
  const normalizeBoneName=value=>String(value||'').toLowerCase().replace(/mixamorig|armature|skeleton|rig/g,'').replace(/upleg/g,'upperleg').replace(/loleg/g,'lowerleg').replace(/[^a-z0-9]/g,'');
  function retargetPlayerClip(sourceClip,sourceRoot,targetRoot,actionName){
    const targetBones=new Map();
    targetRoot.traverse(node=>{if(node.isBone){targetBones.set(normalizeBoneName(node.name),node.name);}});
    const tracks=[];
    for(const track of sourceClip.tracks){
      const match=track.name.match(/^(.*)\.(quaternion|position|scale)$/);
      if(!match)continue;
      const path=match[1],property=match[2];
      const bracket=path.match(/\[([^\]]+)\]$/);
      const sourceBone=(bracket?bracket[1]:path.split(/[|/]/).pop()).replace(/^.*:/,'');
      const targetName=targetBones.get(normalizeBoneName(sourceBone));
      if(!targetName)continue;
      // Retarget local rotations only. Source translations can overwrite the target rig's
      // different bone offsets, and source scales can squash the target mesh. The game
      // controller owns world motion, while Tevy keeps its own bind-pose bone positions.
      if(property!=='quaternion')continue;
      const cloned=track.clone();cloned.name=targetName+'.quaternion';tracks.push(cloned);
    }
    if(tracks.length<6){
      console.warn('[ArtyWorld] Animation skeleton mismatch:',actionName,'matched',tracks.length,'tracks');
      return null;
    }
    return new THREE.AnimationClip(actionName,sourceClip.duration,tracks);
  }
  function setPlayerAction(name,oneShot=false,fade=0.16){
    if(!playerMixer)return;
    const action=playerActions[name]||playerActions.idle||playerActions.walk;
    if(!action)return;
    if(activePlayerAction===action){
      if(oneShot){action.reset();action.enabled=true;action.clampWhenFinished=true;action.setLoop(THREE.LoopOnce,1);action.fadeIn(fade).play();}
      return;
    }
    const previous=activePlayerAction;
    action.reset();action.enabled=true;action.clampWhenFinished=oneShot;
    action.setLoop(oneShot?THREE.LoopOnce:THREE.LoopRepeat,oneShot?1:Infinity);
    action.fadeIn(fade).play();
    if(previous&&previous!==action)previous.crossFadeTo(action,fade,true);
    activePlayerAction=action;activePlayerActionName=name;
  }
  const onGamePlayAnimation=e=>{
    const key=String(e.detail?.key||'');
    if(!key||!playerActions[key])return;
    setPlayerAction(key,e.detail?.once!==false,0.18);
  };
  window.addEventListener('game-play-animation',onGamePlayAnimation);
  // Inventory/interaction systems can toggle a carried-object locomotion pose.
  let playerCarryActive=false;
  const onPlayerCarryState=e=>{playerCarryActive=Boolean(e.detail?.active);};
  window.addEventListener('game-player-carry',onPlayerCarryState);
  async function loadPlayerAnimationSet(avatar){
    const token=++playerAnimationLoadToken;
    // Start the authored hero's own animation clips immediately. The optional CC0
    // library can take several seconds to download/retarget; never leave the player
    // frozen in the GLB bind pose (arms-out/T-pose) while that work is happening.
    const nativeClipsAtStart=modelAnimations.get(activePlayerAvatarFile)||[];
    const bootstrapMixer=new THREE.AnimationMixer(avatar);
    const bootstrapActions=Object.create(null);
    const bindBootstrap=(key,pattern)=>{
      const clip=nativeClipsAtStart.find(item=>pattern.test(item.name||''));
      if(clip&&clip.duration>0&&clip.tracks?.length)bootstrapActions[key]=bootstrapMixer.clipAction(clip);
    };
    bindBootstrap('idle',/^arty[_ -]?idle$/i);
    bindBootstrap('walk',/^arty[_ -]?walk$/i);
    bindBootstrap('run',/^arty[_ -]?run$/i);
    bindBootstrap('jump',/^arty[_ -]?jump$/i);
    bindBootstrap('crouch',/^arty[_ -]?crouch$/i);
    bindBootstrap('aim',/^arty[_ -]?aim$/i);
    bindBootstrap('drive',/^arty[_ -]?ride$/i);
    if(bootstrapActions.idle&&bootstrapActions.walk){
      playerMixer?.stopAllAction();
      playerMixer=bootstrapMixer;playerMixerRoot=avatar;playerActions=bootstrapActions;
      activePlayerAction=null;activePlayerActionName='idle';
      setPlayerAction('idle',false,0);
      console.info('[ArtyWorld] Native Arty Bentley locomotion started immediately:',Object.keys(bootstrapActions).join(', '));
    }else{
      console.warn('[ArtyWorld] Authored hero clips missing or empty; native bind-pose safeguard required.',nativeClipsAtStart.map(clip=>({name:clip.name,duration:clip.duration,tracks:clip.tracks?.length})));
    }
    try{
      if(!playerAnimationManifestPromise){
        playerAnimationManifestPromise=(async()=>{
          const response=await fetch(import.meta.env.BASE_URL+'assets/animations/manifest.json',{cache:'force-cache'});
          if(!response.ok)throw new Error('Animation manifest HTTP '+response.status);
          return response.json();
        })();
      }
      const manifest=await playerAnimationManifestPromise;
      const files=manifest.files||[];
      const mixer=new THREE.AnimationMixer(avatar);
      const actions=Object.create(null),libraryEntries=[];
      let cursor=0;
      const workers=Array.from({length:mobile?2:3},async()=>{
        while(cursor<files.length){
          const file=files[cursor++];
          if(!file?.file)continue;
          try{
            if(!playerAnimationGltfCache.has(file.file)){
              playerAnimationGltfCache.set(file.file,modelLoader.loadAsync(import.meta.env.BASE_URL+'assets/animations/cc0/'+file.file).then(gltf=>{
                // Retargeting needs only source bone names. Keep a tiny bone-only hierarchy in memory
                // and release the source animation GLB's render meshes/materials immediately.
                const root=new THREE.Group();
                gltf.scene.traverse(node=>{
                  if(node.isBone&&(!node.parent||!node.parent.isBone))root.add(node.clone(true));
                  if(node.isMesh){
                    node.geometry?.dispose();
                    for(const material of Array.isArray(node.material)?node.material:[node.material]){
                      if(material?.map)material.map.dispose();if(material?.normalMap)material.normalMap.dispose();
                      material?.dispose?.();
                    }
                  }
                });
                return {root,animations:gltf.animations||[]};
              }));
            }
            const gltf=await playerAnimationGltfCache.get(file.file);
            for(const sourceClip of (gltf.animations||[])){
              const label=sourceClip.name||file.name||'motion';
              const key='library_'+String(label).toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
              const clip=retargetPlayerClip(sourceClip,gltf.root,avatar,key);
              if(!clip)continue;
              actions[key]=mixer.clipAction(clip);
              libraryEntries.push({name:label,key,duration:sourceClip.duration,retargetedRotationTracks:clip.tracks.length});
            }
          }catch(error){console.warn('[ArtyWorld] Skipped CC0 animation:',file.name,error);}
        }
      });
      await Promise.all(workers);
      if(token!==playerAnimationLoadToken||avatar!==activePlayerAvatar){mixer.stopAllAction();mixer.uncacheRoot(avatar);return;}
      const findAction=(patterns,exclude=[])=>{
        // Respect pattern priority first, then manifest order. Exclusions stop a broad
        // "walk" match from accidentally binding a backward, crouched or strafing clip.
        for(const pattern of patterns){
          const entry=libraryEntries.find(item=>pattern.test(item.name)&&!exclude.some(block=>block.test(item.name)));
          if(entry)return actions[entry.key];
        }
        return null;
      };
      actions.idle=findAction([/idle.*relax/i,/idle/i],[/look.?around|sit|sleep/i]);
      actions.walk=findAction([/walk.*relaxed/i,/walk.*forward/i,/forward.*walk/i,/walk/i],[/backward|backpedal|crouch|strafe|side.?step|run|sprint|brisk|carry/i]);
      // Preserve distinct locomotion variants instead of collapsing every pace into walk/run.
      actions.walkBrisk=findAction([/walk.*brisk/i,/brisk.*walk/i],[/backward|strafe|crouch/i]);
      actions.jog=findAction([/^jog$/i,/jog.*forward/i,/forward.*jog/i],[/backward|strafe/i]);
      actions.walkCarry=findAction([/walk.*carry/i,/carry.*walk/i],[/backward|strafe/i]);
      actions.sitStand=findAction([/sit.*stand/i,/stand.*sit/i,/sit.?to.?stand/i]);
      actions.run=findAction([/run.*jog/i,/run.*forward/i,/jog.*forward/i,/sprint/i,/^run$/i,/run/i],[/run.*back|backward|strafe/i]);
      actions.sprint=findAction([/run.*sprint/i,/sprint/i],[/backward|strafe/i]);
      actions.jumpTakeoff=findAction([/jump.*take.?off/i,/jump.*start/i]);
      actions.jumpAir=findAction([/jump.*air/i,/fall/i]);
      actions.jumpLand=findAction([/jump.*land/i,/landing/i]);
      actions.jump=findAction([/jump/i]);
      actions.punch=findAction([/punch/i,/jab/i,/hook/i,/cross/i]);
      actions.batSwing=findAction([/baseball.*swing/i,/bat.*swing/i,/swing.*bat/i,/club.*swing/i]);
      actions.cover=findAction([/cover.*idle/i,/idle.*cover/i,/block/i,/guard/i,/defend/i]);
      actions.coverWalk=findAction([/cover.*walk/i,/walk.*cover/i,/cover.*move/i,/move.*cover/i]);
      actions.coverAim=findAction([/cover.*aim/i,/aim.*cover/i,/crouch.*aim/i]);
      actions.crouch=findAction([/idle.*crouch/i,/crouch.*idle/i]);
      actions.crouchWalk=findAction([/walk.*crouch/i,/crouch.*walk/i]);
      actions.crouchTurnLeft=findAction([/crouch.*turn.*left/i,/crouch.*rotate.*left/i,/crouch.*left/i]);
      actions.crouchTurnRight=findAction([/crouch.*turn.*right/i,/crouch.*rotate.*right/i,/crouch.*right/i]);
      actions.walkBackward=findAction([/walk.*backward/i,/backpedal/i,/walk.*back/i]);
      actions.strafeLeft=findAction([/strafe.*left/i,/side.*step.*left/i]);
      actions.strafeRight=findAction([/strafe.*right/i,/side.*step.*right/i]);
      actions.turnLeft=findAction([/turn.*left/i,/rotate.*left/i]);
      actions.turnRight=findAction([/turn.*right/i,/rotate.*right/i]);
      actions.hitReact=findAction([/hit.*react/i,/take.*damage/i,/flinch/i]);
      actions.hitReactHead=findAction([/head.*hit|hit.*head/i,/head.*flinch/i]);
      actions.hitReactArm=findAction([/arm.*hit|hit.*arm/i,/arm.*flinch/i]);
      actions.hitReactLeg=findAction([/leg.*hit|hit.*leg/i,/leg.*flinch/i]);
      actions.getUpFront=findAction([/get.*up.*front/i,/front.*get.*up/i,/prone.*front.*stand/i]);
      actions.getUpBack=findAction([/get.*up.*back/i,/back.*get.*up/i,/prone.*back.*stand/i]);
      actions.getUp=findAction([/get.*up/i,/stand.*up/i,/recover.*stand/i]);
      actions.interact=findAction([/interact/i,/use.*object/i,/pickup/i]);
      actions.sit=findAction([/sit.*idle/i,/sitting/i]);
      actions.drive=findAction([/drive.*idle/i,/driving/i,/motorcycle.*idle/i]);
      actions.aim=findAction([/aim.*pistol/i,/aim.*rifle/i,/aim.*weapon/i,/aim/i]);
      actions.shoot=findAction([/shoot.*pistol/i,/shoot.*rifle/i,/fire.*weapon/i,/shoot/i]);
      actions.shootMilitary=findAction([/military.*shoot/i,/rifle.*combat.*fire/i,/combat.*shoot/i]);
      actions.shootDual=findAction([/dual.*wield.*shoot/i,/dual.*pistol/i,/akimbo.*shoot/i]);
      actions.punchBoxing=findAction([/boxing.*punch/i,/box.*punch/i,/jab.*cross/i]);
      actions.kick=findAction([/kick/i,/front.*kick/i]);
      actions.taekwondoKick=findAction([/taekwondo/i,/roundhouse.*kick/i,/martial.*kick/i]);
      actions.punchLeft=findAction([/left.*jab/i,/jab.*left/i,/left.*punch/i,/punch.*left/i])||actions.punchBoxing||actions.punch;
      actions.punchRight=findAction([/right.*cross/i,/cross.*right/i,/right.*punch/i,/punch.*right/i])||actions.punchBoxing||actions.punch;
      actions.uppercut=findAction([/upper.?cut/i,/uppercut/i])||actions.punchBoxing||actions.punch;
      actions.elbow=findAction([/elbow/i,/elbow.*strike/i])||actions.punch;
      actions.meleeCombo=findAction([/melee.*combo/i,/combo.*attack/i,/combat.*combo/i,/boxing.*combo/i])||actions.punchBoxing||actions.punch;
      actions.kickFront=findAction([/front.*kick/i,/kick.*front/i])||actions.kick;
      actions.kickRoundhouse=findAction([/round.?house/i,/roundhouse.*kick/i,/turning.*kick/i])||actions.taekwondoKick||actions.kick;
      actions.kickSide=findAction([/side.*kick/i,/kick.*side/i])||actions.kick;
      actions.block=findAction([/block/i,/guard/i,/defend/i])||actions.cover;
      actions.dodgeLeft=findAction([/dodge.*left/i,/evade.*left/i,/roll.*left/i]);
      actions.dodgeRight=findAction([/dodge.*right/i,/evade.*right/i,/roll.*right/i]);
      actions.weaponJam=findAction([/weapon.*jam/i,/clear.*jam/i,/malfunction/i])||actions.reload;
      actions.weaponJamClear=findAction([/clear.*malfunction/i,/clear.*jam/i,/tap.*rack/i,/reload.*pistol/i])||actions.reload;
      actions.reloadFast=findAction([/fast.*reload/i,/quick.*reload/i,/reload.*speed/i])||actions.reload;
      actions.drawFast=findAction([/quick.*draw/i,/fast.*draw/i,/draw.*weapon/i])||actions.draw;
      actions.meleeWeaponSwing=findAction([/sword.*slash/i,/melee.*swing/i,/knife.*slash/i,/weapon.*swing/i])||actions.batSwing||actions.punch;
      // Keep combat input responsive when a specific clip is absent from the downloaded library.
      actions.punch=actions.punch||actions.punchBoxing||actions.punchLeft||actions.punchRight||actions.meleeCombo;
      actions.kick=actions.kick||actions.kickFront||actions.kickRoundhouse||actions.kickSide;
      actions.shoot=actions.shoot||actions.shootMilitary||actions.shootDual||actions.aim;
      actions.reload=actions.reload||actions.reloadFast||actions.draw;
      actions.draw=actions.draw||actions.aim;
      actions.holster=actions.holster||actions.idle;
      actions.throwObject=findAction([/throw.*object/i,/throw.*grenade/i,/overhand.*throw/i,/throw/i]);
      actions.reload=findAction([/reload.*pistol/i,/reload.*rifle/i,/reload.*weapon/i,/reload/i]);
      actions.draw=findAction([/draw.*weapon/i,/equip.*weapon/i,/weapon.*draw/i]);
      actions.holster=findAction([/holster.*weapon/i,/stow.*weapon/i,/weapon.*holster/i]);
      actions.drop=findAction([/drop.*weapon/i,/throw.*weapon/i,/weapon.*drop/i]);
      actions.crouchTurnLeft=findAction([/crouch.*turn.*left/i,/crouch.*rotate.*left/i]);
      actions.crouchTurnRight=findAction([/crouch.*turn.*right/i,/crouch.*rotate.*right/i]);
      // Prefer animations embedded in the active hero GLB for its core locomotion.
      // These clips share the exact skeleton and avoid retarget drift; external CC0
      // clips remain available to fill combat and traversal actions not shipped natively.
      const nativeClips=modelAnimations.get(activePlayerAvatarFile)||[];
      const nativeAction=pattern=>nativeClips.find(clip=>pattern.test(clip.name||''));
      const bindNative=(key,pattern)=>{
        const clip=nativeAction(pattern);
        if(!clip)return actions[key]||null;
        actions[key]=mixer.clipAction(clip);
        libraryEntries.push({name:clip.name||key,key:'native_'+key,duration:clip.duration});
        return actions[key];
      };
      bindNative('idle',/arty[_ -]?idle|idle/i);
      bindNative('walk',/arty[_ -]?walk|walk/i);
      // Keep the staged Sam's additional authored locomotion clips independently
      // addressable so gameplay can select a natural pace/carry transition.
      bindNative('walkBrisk',/walk[_ -]?brisk|brisk[_ -]?walk/i);
      bindNative('jog',/^jog$|jog[_ -]?forward|forward[_ -]?jog/i);
      bindNative('walkCarry',/walk[_ -]?carry|carry[_ -]?walk/i);
      bindNative('sitStand',/sit[_ -]?stand|stand[_ -]?sit|sit[_ -]?to[_ -]?stand/i);
      bindNative('run',/arty[_ -]?run|^run$|run[_ -]?forward/i);
      bindNative('jump',/arty[_ -]?jump|jump/i);
      bindNative('crouch',/arty[_ -]?crouch|crouch/i);
      bindNative('aim',/arty[_ -]?aim|aim/i);
      bindNative('drive',/arty[_ -]?ride|arty[_ -]?drive|motorcycle|ride|drive/i);
      if(!actions.walk)actions.walk=actions.idle||mixer.clipAction(new THREE.AnimationClip('walk',0,[]));
      if(!actions.run)actions.run=actions.walk;
      if(!actions.sprint)actions.sprint=actions.run;
      if(!actions.jump&&!actions.jumpTakeoff)actions.jump=actions.jumpAir||actions.jumpLand;
      if(!actions.idle)actions.idle=mixer.clipAction(new THREE.AnimationClip('idle',0,[]));
      const previousMixer=playerMixer;
      previousMixer?.stopAllAction();
      playerMixer=mixer;playerMixerRoot=avatar;playerActions=actions;activePlayerAction=null;activePlayerActionName='idle';
      const combatKeys=['punch','punchBoxing','punchLeft','punchRight','uppercut','elbow','meleeCombo','kick','kickFront','kickRoundhouse','kickSide','taekwondoKick','block','cover','dodgeLeft','dodgeRight','batSwing','meleeWeaponSwing','aim','shoot','shootMilitary','shootDual','reload','reloadFast','draw','drawFast','holster','drop','throwObject','weaponJam','weaponJamClear'];
      window.__artyCombatAnimationCatalog=combatKeys.map(key=>({key,available:Boolean(actions[key]),clip:actions[key]?.getClip?.().name||null,duration:actions[key]?.getClip?.().duration||0}));
      window.dispatchEvent(new CustomEvent('game-combat-animation-catalog-ready',{detail:{avatarFile:activePlayerAvatarFile,available:window.__artyCombatAnimationCatalog.filter(item=>item.available),missing:window.__artyCombatAnimationCatalog.filter(item=>!item.available)}}));
      window.__artyAnimationLibrary=libraryEntries;
      window.__artyAnimationDiagnostics={
        avatarFile:activePlayerAvatarFile,
        retargetMode:'native-active-hero-clips-plus-local-quaternion-retargeting',
        importedClipCount:libraryEntries.length,
        clips:libraryEntries.map(({name,key,duration,retargetedRotationTracks})=>({name,key,duration,retargetedRotationTracks:retargetedRotationTracks||null})),
        availableActions:Object.keys(actions).filter(key=>Boolean(actions[key])).sort(),
        nativeLocomotionActions:['idle','walk','walkBrisk','jog','walkCarry','run','sitStand'].filter(key=>Boolean(actions[key])&&libraryEntries.some(entry=>entry.key==='native_'+key)),
        missingCoreActions:['idle','walk','run','jump','crouch','aim','drive'].filter(key=>!actions[key])
      };
      window.dispatchEvent(new CustomEvent('game-animation-library-ready',{detail:{items:libraryEntries,diagnostics:window.__artyAnimationDiagnostics}}));
      if(riderPoseActive){mixer.stopAllAction();activePlayerAction=null;activePlayerActionName='motorcycle';}else setPlayerAction('idle',false,0.12);
      console.info('[ArtyWorld] Rigged Sam hero + native/CC0 animation set loaded:',Object.keys(playerActions).join(', '));
    }catch(error){
      if(token!==playerAnimationLoadToken)return;
      playerMixer=null;playerActions=Object.create(null);activePlayerAction=null;activePlayerActionName='idle';
      console.warn('[ArtyWorld] CC0 animation set unavailable; using native Sam hero clips:',error);
      const nativeClips=modelAnimations.get(activePlayerAvatarFile)||[];
      const mixer=new THREE.AnimationMixer(avatar);
      const bindFallback=(key,pattern)=>{
        const clip=nativeClips.find(item=>pattern.test(item.name||''));
        if(clip)playerActions[key]=mixer.clipAction(clip);
      };
      bindFallback('idle',/arty[_ -]?idle|idle/i);
      bindFallback('walk',/arty[_ -]?walk|walk/i);
      bindFallback('run',/arty[_ -]?run|run/i);
      bindFallback('jump',/arty[_ -]?jump|jump/i);
      bindFallback('crouch',/arty[_ -]?crouch|crouch/i);
      bindFallback('aim',/arty[_ -]?aim|aim/i);
      bindFallback('drive',/arty[_ -]?ride|arty[_ -]?drive|motorcycle|ride|drive/i);
      if(!playerActions.idle)playerActions.idle=mixer.clipAction(new THREE.AnimationClip('idle',0,[]));
      if(!playerActions.walk)playerActions.walk=playerActions.idle;
      if(!playerActions.run)playerActions.run=playerActions.walk;
      if(!playerActions.sprint)playerActions.sprint=playerActions.run;
      if(!playerActions.jump)playerActions.jump=playerActions.idle;
      playerMixer=mixer;playerMixerRoot=avatar;
      if(riderPoseActive){activePlayerAction=null;activePlayerActionName='motorcycle';}
      else setPlayerAction('idle',false,.12);
      console.info('[ArtyWorld] Native Sam hero animation clips active:',Object.keys(playerActions).join(', '));
    }
  }
  async function populateImportedModels() {
    // Honor a saved custom character asset on first boot. Place custom GLBs under
    // public/assets/models/ and store their relative path in profile.characterAsset.
    // Load the staged rigged Sam human hero as the default playable avatar.
    const heroFile=window.__artyProfile?.characterAsset||'ArtyBentley_Hero_Complete_Animations.glb';
    const heroReady=await setPlayerAvatar(heroFile,window.__artyProfile||{});
    if(!heroReady)fallbackAvatarGroup.visible=true;
    if (!modelLoadActive) return;

    // City props stream in after the player is visible.
    const buildings = [
      ['mint/storefront-row.glb',-155,-105,8.8,0],
      ['mint/storefront-row.glb',-75,-105,8.8,0],
      ['mint/storefront-row.glb',5,-105,8.8,0],
      ['mint/storefront-row.glb',85,-105,8.8,0],
      ['mint/storefront-row.glb',165,-105,8.8,0],
      ['mint/storefront-row.glb',-155,-49,8.8,Math.PI],
      ['mint/storefront-row.glb',-75,-49,8.8,Math.PI],
      ['mint/storefront-row.glb',5,-49,8.8,Math.PI],
      ['mint/storefront-row.glb',85,-49,8.8,Math.PI],
      ['mint/storefront-row.glb',165,-49,8.8,Math.PI],
      ['mint/supermarket.glb',-88,245,12,Math.PI/2],
      ['mint/apartment.glb',90,145,28,0],
      ['mint/apartment.glb',-90,445,28,Math.PI],
      ['mint/apartment.glb',-30,45,8.2,0],
      ['mint/apartment.glb',30,145,8.2,Math.PI],
      ['mint/apartment.glb',-30,445,8.2,0],
      ['mint/apartment.glb',30,545,8.2,Math.PI],
      ['mint/apartment.glb',-90,95,8.2,Math.PI/2],
      ['mint/apartment.glb',90,295,8.2,-Math.PI/2],
      // Replace more box-built parcels with bundled PBR GLB architecture.
      ['mint/apartment.glb',-90,345,28,0],
      ['mint/apartment.glb',30,245,8.2,0],
      ['mint/storefront-row.glb',90,345,8.8,Math.PI],
      ['mint/apartment.glb',-90,545,8.2,Math.PI],
      ['mint/apartment.glb',30,645,18,0],
      ['mint/storefront-row.glb',90,645,8.8,0],
      ['mint/apartment.glb',-30,545,8.2,0],
      ['mint/apartment.glb',30,445,18,Math.PI],
      ['mint/storefront-row.glb',-30,345,8.8,Math.PI],
      ['mint/apartment.glb',-90,645,8.2,0],
      // Two distinct CC0 house models fill reserved residential parcels for less repetition.
      ['mint/storefront-row.glb',-90,245,7.8,Math.PI],
      ['mint/apartment.glb',90,245,7.8,0],
      // Replace seven empty-looking central lawn parcels with paired high-detail Thai homes.
      ['mint/apartment.glb',-105,45,8.2,0],['mint/apartment.glb',-75,45,8.2,Math.PI],
      ['mint/apartment.glb',-105,145,18,0],['mint/apartment.glb',-75,145,8.2,Math.PI],
      ['mint/apartment.glb',-45,245,8.2,0],['mint/storefront-row.glb',-15,245,7.8,Math.PI],
      ['mint/apartment.glb',15,345,8.2,0],['mint/apartment.glb',45,345,18,Math.PI],
      ['mint/apartment.glb',75,445,8.2,0],['mint/storefront-row.glb',105,445,7.8,Math.PI],
      ['mint/apartment.glb',75,545,18,0],['mint/apartment.glb',105,545,8.2,Math.PI],
      ['mint/apartment.glb',-45,645,8.2,0],['mint/apartment.glb',-15,645,8.2,Math.PI],
      // High-detail Thai homes are distributed across outer sois to replace isolated empty lawn plots.
      ['mint/apartment.glb',-705.8,35,8.2,0],
      ['mint/apartment.glb',-599.2,135,8.2,Math.PI],
      ['mint/apartment.glb',-435.8,235,8.2,0],
      ['mint/apartment.glb',-329.2,335,8.2,Math.PI],
      ['mint/apartment.glb',-165.8,435,8.2,0],
      ['mint/apartment.glb',165.8,535,8.2,Math.PI],
      ['mint/apartment.glb',329.2,635,8.2,0],
      ['mint/apartment.glb',435.8,35,8.2,Math.PI],
      ['mint/apartment.glb',599.2,135,8.2,0],
      ['mint/apartment.glb',705.8,235,8.2,Math.PI],
      ...outerPbrLots,
      ...southPbrLots.map(([x,z],i)=>[i%4===0?'mint/apartment.glb':i%3===0?'mint/storefront-row.glb':'mint/apartment.glb',x,z,i%4===0?18:i%3===0?8.8:8.2,(Math.round(x/90)+Math.round(z/130))%2?Math.PI:0]),
      ...northIndustrialLots.map(([x,z],i)=>['quaternius/building-large.glb',x,z,16,i%2?Math.PI:0]),
      ['mint/apartment.glb',450,-715,28,Math.PI],
    ];
    await Promise.all(buildings.map(args=>addImportedModel(...args)));
    if (!modelLoadActive) return;

    const roads = []; // The procedural road is the single surface of truth; avoid stacked GLB road meshes and z-fighting.
    await Promise.all(roads.map(args=>addImportedModel(...args)));
    if (!modelLoadActive) return;

    const trees = [];
    for (const z of [-82,42,166,290,414,538]) {
      trees.push(['mint/palm-tree.glb',-19,z,8.5,0]);
      trees.push(['mint/palm-tree.glb',19,z+54,8.5,Math.PI]);
    }
    // Full 3D broadleaf tree assets fill the park and residential sois.
    for(const [x,z] of [[-150,55],[150,155],[-150,255],[150,355],[-150,455],[150,555],[-75,345],[75,345]]){
      trees.push(['quaternius/tree-1.glb',x,z,10,0]);
      trees.push(['quaternius/tree-3.glb',x+12,z+12,9,0]);
    }
    // Add varied 3D shrubs along the outer greenbelt and creek margins, away from roads and plots.
    for(const [i,p] of [[-790,130],[-790,310],[-790,490],[790,150],[790,330],[790,510],[700,850],[790,940],[880,1030],[950,1080]].entries()){
      trees.push([i%2?'quaternius/bush-2.glb':'quaternius/bush-1.glb',p[0],p[1],i%2?2.4:2.0,(i%4)*Math.PI/2]);
    }
    // Full-size palms and broadleaf trees make the southern neighborhood and stadium feel planted, not bare.
    for(const [x,z] of [[-520,890],[-350,890],[-170,890],[170,890],[350,890],[520,890],[-520,1215],[-350,1215],[-170,1215],[170,1215],[350,1215]]){
      trees.push(['quaternius/tree-1.glb',x,z,9.5,(x%2)?Math.PI:0]);
    }
    for(const x of [-660,-480,-300,-120,120,300,480,660])trees.push(['mint/palm-tree.glb',x,760,8.5,Math.PI/2]);
    await Promise.all(trees.map(args=>addImportedModel(...args)));
    if (!modelLoadActive) return;

    const streetFurniture=[
      // Traffic signals are grouped at the Route 1006 / Route 3268 junction only.
      ['quaternius/traffic-light.glb',-249,-101,4.5,0],
      ['quaternius/traffic-light.glb',-157,-101,4.5,Math.PI],
      ['quaternius/traffic-light.glb',-249,-55,4.5,Math.PI/2],
      ['quaternius/traffic-light.glb',-157,-55,4.5,-Math.PI/2],
      // Additional signal heads control the main residential intersections on Route 1006.
      ['quaternius/traffic-light.glb',-128,-101,4.5,0],
      ['quaternius/traffic-light.glb',-112,-101,4.5,Math.PI],
      ['quaternius/traffic-light.glb',-128,-55,4.5,Math.PI/2],
      ['quaternius/traffic-light.glb',-112,-55,4.5,-Math.PI/2],
      ['quaternius/traffic-light.glb',112,-101,4.5,0],
      ['quaternius/traffic-light.glb',128,-101,4.5,Math.PI],
      ['quaternius/traffic-light.glb',112,-55,4.5,Math.PI/2],
      ['quaternius/traffic-light.glb',128,-55,4.5,-Math.PI/2],
      // Pedestrian-scale lamps mark the outer greenbelt paths without narrowing sidewalks.
      ['quaternius/streetlight-single.glb',-810,210,6.4,0],
      ['quaternius/streetlight-single.glb',-810,430,6.4,0],
      ['quaternius/streetlight-single.glb',810,230,6.4,Math.PI],
      ['quaternius/streetlight-single.glb',810,450,6.4,Math.PI]
    ];
    await Promise.all(streetFurniture.map(args=>addImportedModel(...args)));
    if (!modelLoadActive) return;

    const people = [
      ['tevy/people/casual-walker-lod1.glb',-128,-48,1.82,Math.PI/2],
      ['tevy/people/hiker-lod1.glb',128,-28,1.82,-Math.PI/2],
      ['tevy/people/dog-walker-lod1.glb',-54,45,1.82,0],
      ['tevy/people/cyclist-lod1.glb',54,145,1.82,Math.PI],
      ['tevy/people/road-worker-lod1.glb',-54,245,1.82,Math.PI/2],
      ['tevy/people/pit-crew-lod1.glb',54,445,1.82,-Math.PI/2],
      ['tevy/people/hiker-lod1.glb',-114,545,1.82,0],
      ['tevy/people/casual-walker-lod1.glb',114,645,1.82,Math.PI],
      ['tevy/people/dog-walker-lod1.glb',-126,165,1.82,Math.PI/2],
      ['tevy/people/cyclist-lod1.glb',126,265,1.82,-Math.PI/2],
      ['tevy/people/road-worker-lod1.glb',-66,365,1.82,Math.PI/2],
      ['tevy/people/pit-crew-lod1.glb',66,465,1.82,-Math.PI/2],
      ['tevy/people/casual-walker-lod1.glb',-126,565,1.82,Math.PI/2],
      ['tevy/people/hiker-lod1.glb',126,665,1.82,-Math.PI/2],
      ['tevy/people/dog-walker-lod1.glb',-66,85,1.82,Math.PI/2],
      ['tevy/people/cyclist-lod1.glb',66,585,1.82,-Math.PI/2],
      ['tevy/people/road-worker-lod1.glb',-492,915,1.82,0],
      ['tevy/people/pit-crew-lod1.glb',-312,1045,1.82,Math.PI/2],
      ['tevy/people/casual-walker-lod1.glb',-132,1175,1.82,Math.PI],
      ['tevy/people/hiker-lod1.glb',228,915,1.82,-Math.PI/2],
      ['tevy/people/dog-walker-lod1.glb',408,1175,1.82,0],
      ['tevy/people/road-worker-lod1.glb',408,1280,1.82,Math.PI],
      // Extra residents animate along the established residential footpaths.
      // Keep the mobile population increase small to protect frame time.
      ['tevy/people/casual-walker-lod1.glb',-126,-185,1.82,Math.PI/2],
      ['tevy/people/hiker-lod1.glb',126,-155,1.82,-Math.PI/2],
      ['tevy/people/dog-walker-lod1.glb',-126,315,1.82,Math.PI/2],
      ['tevy/people/cyclist-lod1.glb',126,345,1.82,-Math.PI/2],
      ['tevy/people/casual-walker-lod1.glb',-126,735,1.82,Math.PI/2],
      ['tevy/people/hiker-lod1.glb',126,755,1.82,-Math.PI/2],
      ['tevy/people/dog-walker-lod1.glb',-306,515,1.82,Math.PI/2],
      ['tevy/people/casual-walker-lod1.glb',306,545,1.82,-Math.PI/2]
    ];
    const activePeople=people.slice(0,mobile?26:people.length);
    await Promise.all(activePeople.map(args=>addImportedModel(...args)));
    if (!modelLoadActive) return;

    const vehicles = [
      // Correct real-world vehicle lengths: 4.7 m sedan, 4.9 m patrol car, 5.3 m pickup.
      ['mint/sedan.glb',-145,-84,4.7,Math.PI/2,true],
      ['mint/sedan.glb',95,-72,4.7,-Math.PI/2,true],
      ['mint/sedan.glb',-13,18,4.7,Math.PI/2,true],
      ['mint/police-car.glb',145,-84,4.9,-Math.PI/2,true],
      ['mint/sedan.glb',-90,395,4.7,Math.PI/2,true],
      ['mint/pickup.glb',90,595,5.3,-Math.PI/2,true],
      ['mint/pickup.glb',-30,195,5.3,Math.PI/2,true],
      ['mint/motorcycle.glb',30,295,2.25,-Math.PI/2,true],
      ['mint/blue-street-motorbike.glb',-620,295,1.91,Math.PI/2,true],
      ['mint/city-bicycle.glb',-620,315,1.9,Math.PI/2,true],
      ['mint/police-car.glb',30,495,4.9,Math.PI/2,true],
      // Supplementary taxis, SUVs and delivery traffic are loaded from the verified CC0 vehicle pack.
      ['kenney/vehicles/k-car-taxi.glb',-430,295,4.7,Math.PI/2,true],
      ['kenney/vehicles/k-car-suv.glb',430,495,4.8,-Math.PI/2,true],
      ['kenney/vehicles/k-car-delivery.glb',-430,695,4.7,Math.PI/2,true],
      // Parked PBR vehicles give the new stadium car park and southern shops believable street life.
      ['mint/sedan.glb',430,1340,4.45,Math.PI/2,true],
      ['mint/pickup.glb',470,1340,5.1,-Math.PI/2,true],
      ['mint/motorcycle.glb',405,1345,2.1,Math.PI/2,true],
      ['mint/motorcycle.glb',495,1345,2.1,-Math.PI/2,true],
      ['mint/sedan.glb',630,270,4.45,Math.PI/2,true],
      ['mint/motorcycle.glb',630,285,2.1,Math.PI/2,true],
      // Keep the immediate player area on full PBR Mint vehicles, not brightly tinted low-detail stand-ins.
      ['mint/sedan.glb',-34,58,4.45,Math.PI/2,true],
      ['mint/pickup.glb',0,68,5.1,-Math.PI/2,true],
      ['mint/police-car.glb',34,58,4.45,Math.PI/2,true],
      ['mint/sedan.glb',-34,88,4.45,-Math.PI/2,true],
      ['mint/pickup.glb',34,88,5.1,Math.PI/2,true]
    ];
    await Promise.all(vehicles.map(args=>addImportedModel(...args)));

    // Player avatar is already visible; the environment continues streaming around it.
  }
  // Everyday Bang Phli landmarks and street life. All footprints sit on reserved
  // parcels between the existing sois; no new geometry is placed on the road lanes.
  function makeSignTexture(label,bg,fg='#ffffff',sub=''){
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=220;
    const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,220);
    ctx.fillStyle=fg;ctx.font='bold 78px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(label,384,94);if(sub){ctx.font='bold 30px sans-serif';ctx.fillText(sub,384,174);}
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
  }
  function makeCitySign(x,y,z,w,h,label,bg,fg='#ffffff',sub=''){
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:makeSignTexture(label,bg,fg,sub),side:THREE.DoubleSide}));
    plane.position.set(x,y,z);scene.add(plane);return plane;
  }
  // Give the small corner shops in residential rows real street-facing shopfronts.
  for(const p of housePlots){
    if(!p.shop)continue;
    const frontX=p.x-p.side*7.18;
    const fascia=new THREE.Mesh(new THREE.BoxGeometry(12.8,0.42,0.5),mat([0x2875a5,0xb88a2e,0x278b91,0xa34d3d][Math.abs(Math.round(p.x))%4],0.42));
    fascia.position.set(frontX,5.15,p.z);scene.add(fascia);
    addBox(5.8,2.4,0.16,darkGlass,frontX,2.0,p.z,scene,false);
    addBox(0.16,2.5,0.2,mat(0xe1ddd1,0.65),frontX,2.0,p.z,scene,false);
    addBox(13.5,0.18,2.2,mat(0x9c7951,0.62),frontX,4.55,p.z,scene,false);
  }
  function makeRetailAnchor(x,z,w,d,label,brandColor,subtitle,accent){
    // Realistic low-rise Thai big-box / convenience storefront with a paved forecourt.
    const isSeven=label==='7-ELEVEN',isBigC=label==='BIG C';
    const wallHeight=isSeven?6.5:8.2,roofY=wallHeight+0.25,front=z+d/2;
    addBox(w+3,0.24,d+6,concrete,x,-0.02,z,scene,false);
    addBox(w,wallHeight,d,mat(0xe8e6dd,0.94),x,wallHeight/2,z,scene,true);
    addBox(w+1.2,0.72,d+1.2,mat(0x515c61,0.82),x,roofY,z,scene,false);
    // Continuous glazed shopfront split into display windows and a central automatic entrance.
    addBox(w*0.78,3.05,0.18,darkGlass,x,2.05,front+0.12,scene,false);
    for(let i=0;i<7;i++)addBox(0.14,3.18,0.25,mat(0xd8ddd8,0.7),x-w*0.39+i*w*0.13,2.05,front+0.26,scene,false);
    addBox(w*0.15,2.55,0.12,mat(0x9bc5ca,0.48),x,1.85,front+0.34,scene,false);
    addBox(0.12,2.55,0.18,mat(0xe4e8e4,0.65),x,1.85,front+0.43,scene,false);
    // Brand fascia and layered colour bands, aligned to the roofline rather than floating above it.
    addBox(w+0.2,1.05,0.48,mat(brandColor,0.35),x,wallHeight-0.55,front+0.22,scene,false);
    if(isSeven){
      addBox(w+0.3,0.24,0.52,mat(0xe62d38,0.32),x,wallHeight-0.05,front+0.25,scene,false);
      addBox(w+0.3,0.24,0.52,mat(0x087b45,0.32),x,wallHeight-1.1,front+0.25,scene,false);
      addBox(w*0.52,0.32,0.35,mat(0xf4f0df,0.25),x,wallHeight-0.56,front+0.53,scene,false);
    }else if(isBigC){
      addBox(w+0.3,0.28,0.52,mat(0x145da0,0.32),x,wallHeight-0.05,front+0.25,scene,false);
      addBox(w+0.3,0.28,0.52,mat(0xe6b92f,0.32),x,wallHeight-1.08,front+0.25,scene,false);
    }else{
      addBox(w+0.3,0.25,0.52,mat(0x48a84b,0.32),x,wallHeight-0.05,front+0.25,scene,false);
      addBox(w+0.3,0.25,0.52,mat(0x9c267e,0.32),x,wallHeight-1.08,front+0.25,scene,false);
    }
    makeCitySign(x,wallHeight-0.55,front+0.58,w*0.78,0.78,label,brandColor,'#ffffff',subtitle);
    // Side wall service doors, rear loading apron and a projecting entrance canopy.
    addBox(w*0.25,3.5,0.2,mat(0x899493,0.82),x-w*0.28,1.8,z-d/2-0.14,scene,false);
    addBox(w*0.36,0.32,5.8,mat(0x687578,0.78),x,wallHeight-0.35,front+2.1,scene,false);
    for(const dx of [-w*0.42,w*0.42])addBox(0.24,wallHeight*0.75,0.24,mat(0xc5c8c1,0.78),x+dx,wallHeight*0.38,z,scene,false);
    // Roof-mounted HVAC units and a small delivery/loading detail.
    for(let i=0;i<2;i++)addBox(2.4,0.8,2.0,mat(0x9ba3a0,0.82),x-w*0.22+i*w*0.44,wallHeight+0.85,z-d*0.2,scene,false);
    addBox(w*0.32,0.22,5.2,mat(0x777f80,0.8),x,0.14,z-d/2-3.2,scene,false);
  }
  function makeModelRetailAnchor(x,z,w,d,label,brandColor,subtitle,kind='shop'){
    // A raised, drained forecourt ties the imported structure into the sidewalk rather than
    // leaving a floating GLB on the terrain.
    addBox(w+1,0.2,d+6,concrete,x,-0.02,z,scene,false);
    addBox(w+1.4,0.12,0.34,mat(0x777d79,0.94),x,0.06,z+d/2+2.5,scene,false);
    const file=kind==='supermarket'?'mint/supermarket.glb':'mint/storefront-row.glb';
    const height=kind==='supermarket'?12:7.8;
    addImportedModel(file,x,z,height,0).then(model=>{
      if(!model)return;
      model.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
      const horizontalFit=Math.min(w/Math.max(size.x,0.01),d/Math.max(size.z,0.01));
      model.scale.x*=horizontalFit;model.scale.z*=horizontalFit;model.updateMatrixWorld(true);
      const fitted=new THREE.Box3().setFromObject(model),front=fitted.max.z+0.24;
      const facadeWidth=Math.min(w*0.9,Math.max(8,size.x*horizontalFit*.92));
      const fasciaY=Math.max(3.8,fitted.max.y-1.1);
      const trim=mat(brandColor,0.42,{metalness:0.12});
      const glass=mat(0x31566a,0.22,{metalness:0.28,transparent:true,opacity:0.82});
      const dark=mat(0x252c30,0.72);
      // Deep fascia, layered brand strip, recessed glazing and entrance doors.
      addBox(facadeWidth,0.78,0.42,trim,x,fasciaY,front,scene,false);
      addBox(facadeWidth,0.11,0.46,mat(0xf2eee0,0.48),x,fasciaY-0.48,front+0.025,scene,false);
      addBox(facadeWidth*0.88,0.075,0.12,neonPinkMat,x,fasciaY-0.57,front+0.12,scene,false);
      makeCitySign(x,fasciaY,front+0.24,Math.min(facadeWidth*.84,Math.max(7,size.x*horizontalFit*.78)),0.72,label,brandColor,'#ffffff',subtitle);
      // Distinctive real-world brand colour blocking, rendered as physical fascia trims.
      if(label==='7-ELEVEN'){
        const stripeW=facadeWidth*.86;
        addBox(stripeW,0.09,0.16,mat(0xe43a32,0.42),x,fasciaY+0.34,front+0.25,scene,false);
        addBox(stripeW,0.09,0.16,mat(0xf28b28,0.42),x,fasciaY+0.23,front+0.25,scene,false);
        addBox(stripeW,0.09,0.16,mat(0x087b45,0.42),x,fasciaY+0.12,front+0.25,scene,false);
      }else if(label==='BIG C'){
        const logo=new THREE.Mesh(new THREE.CircleGeometry(0.72,32),mat(0xe43b32,0.32));
        logo.position.set(x-facadeWidth*.34,fasciaY,front+0.28);scene.add(logo);
      }else if(label.startsWith('Lotus')){
        addBox(facadeWidth*.82,0.1,0.16,mat(0x7e2a8b,0.42),x,fasciaY+0.34,front+0.25,scene,false);
        addBox(facadeWidth*.82,0.1,0.16,mat(0x72a84a,0.42),x,fasciaY+0.22,front+0.25,scene,false);
      }
      const windowY=Math.max(1.75,fasciaY*.43),windowW=facadeWidth*.72;
      addBox(windowW,Math.max(1.25,fasciaY*.48),0.12,glass,x,windowY,front+0.10,scene,false);
      addBox(Math.max(1.2,windowW*.12),Math.max(1.3,fasciaY*.5),0.18,dark,x,windowY,front+0.19,scene,false);
      addBox(Math.max(1.1,windowW*.18),Math.max(1.45,fasciaY*.54),0.2,mat(0x26343a,0.3,{metalness:0.18}),x,Math.max(1.65,fasciaY*.35),front+0.22,scene,false);
      // Awnings, drain pipes, wall-mounted AC condensers, meter boxes and entrance bollards.
      const awningY=Math.max(2.9,fasciaY*.64);
      addBox(facadeWidth*.92,0.16,1.65,mat(brandColor,0.58),x,awningY,front+0.78,scene,false);
      addBox(0.16,Math.max(2.4,fasciaY*.72),0.16,mat(0xb4b8b2,0.78),x-facadeWidth*.48,fasciaY*.38,front-0.12,scene,false);
      for(const side of [-1,1]){
        addBox(1.35,0.72,0.82,mat(0xd4d7d2,0.72),x+side*facadeWidth*.38,fasciaY*.72,front-0.42,scene,false);
        addBox(0.62,0.9,0.42,mat(0x9da6a4,0.76),x+side*facadeWidth*.48,1.15,front+0.25,scene,false);
        addBox(0.18,0.95,0.18,mat(0x7a8583,0.62,{metalness:0.35}),x+side*facadeWidth*.31,0.58,front+1.35,scene,false);
      }
      if(kind==='supermarket'){
        // Supermarket forecourt: covered trolley bay, glazed double doors, loading/service detail.
        addBox(facadeWidth*.42,0.16,3.2,mat(0xbac3c0,0.52,{metalness:0.25}),x,Math.max(3.2,fasciaY*.58),front+2.1,scene,false);
        for(let i=-1;i<=1;i++)addBox(0.12,1.25,0.12,mat(0x626e70,0.55,{metalness:0.45}),x+i*1.35,0.64,front+1.1,scene,false);
        for(let i=0;i<3;i++){
          const cart=new THREE.Group();
          const steel=mat(0x9aa6a6,0.38,{metalness:0.72});
          addBox(0.72,0.08,0.78,steel,x-facadeWidth*.28+i*0.82,0.55,front+2.15,cart,false);
          for(const wx of [-0.28,0.28])for(const wz of [-0.28,0.28]){
            const wheel=new THREE.Mesh(new THREE.TorusGeometry(0.09,0.035,6,10),dark);
            wheel.position.set(x-facadeWidth*.28+i*0.82+wx,0.12,front+2.15+wz);cart.add(wheel);
          }
          scene.add(cart);
        }
        addBox(2.8,0.22,1.8,mat(0x9da5a3,0.72),x+facadeWidth*.32,fasciaY+0.85,z-d*.22,scene,false);
      }
    });
  }
  function makeShopUnit(x,z,label,color){
    // Reuse the detailed, textured CC0 storefront GLB for Thai gold, repair and laundry shops.
    makeModelRetailAnchor(x,z,24,24,label,color,label==='ซักอบรีด 24 ชม.'?'OPEN 24 HOURS':'COMMUNITY SHOP','shop');
  }
  function makeMotorcycle(x,z,rotation=0,color=0x252a2e){
    const g=new THREE.Group(),rubber=mat(0x17191b,0.98),metal=mat(0x858e91,0.62,{metalness:0.55});
    for(const wz of [-1.25,1.25]){
      const wheel=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.12,8,14),rubber);wheel.rotation.y=Math.PI/2;wheel.position.set(0,0.48,wz);g.add(wheel);
    }
    addBox(0.68,0.52,1.35,mat(color,0.48,{metalness:0.2}),0,1.05,0,g,false);
    addBox(0.54,0.34,0.65,mat(0x252b30,0.55),0,1.46,-0.12,g,false);
    addBox(1.0,0.08,0.12,metal,0,1.68,0.72,g,false);
    addBox(0.5,0.12,0.55,mat(0x34383a),0,1.42,-0.82,g,false);
    g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);return g;
  }
  function makeSidecarVendor(x,z,label,color,rotation=0){
    const g=new THREE.Group(),cartMat=mat(color,0.55),wheelMat=mat(0x1b1d1f,0.98);
    // A small recessed paved lay-by keeps the cart's footprint defined and off the walking line.
    addBox(4.8,0.08,3.8,mat(0xb8b9b2,0.96),0,-0.035,0,g,false);
    addBox(2.5,1.15,1.75,cartMat,0,1.15,0,g,false);
    addBox(2.35,0.14,1.62,mat(0xddd6c5),0,1.8,0,g,false);
    addBox(2.85,0.18,2.05,mat(0xe7d7ae),0,3.1,0,g,false);
    for(const px of [-0.95,0.95]){const wheel=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.13,8,14),wheelMat);wheel.rotation.y=Math.PI/2;wheel.position.set(px,0.52,-0.3);g.add(wheel);}
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.2,0.62),new THREE.MeshBasicMaterial({map:makeSignTexture(label,'#3c5547','#fff7df'),side:THREE.DoubleSide}));
    sign.position.set(0,2.35,0.9);g.add(sign);
    // Street-food counter details: stainless trays, bowls, condiment jars and a textured menu panel.
    const stainless=mat(0xb9c4c3,0.34,{metalness:0.62});
    const foodColors=[0xd58a32,0x6d9c43,0xc74c35,0xe6c66b,0x9a5b37];
    for(let i=0;i<3;i++){
      const tray=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.38,0.09,20),stainless);
      tray.position.set(-0.68+i*0.68,1.92,0.12);g.add(tray);
      const food=new THREE.Mesh(new THREE.SphereGeometry(0.22,14,10),mat(foodColors[i],0.78));
      food.scale.set(1,0.42,1);food.position.set(-0.68+i*0.68,2.04,0.12);g.add(food);
    }
    for(let i=0;i<2;i++){
      const bowl=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.12,0.22,16),mat(i?0xe5e1d4:0xd7a34b,0.5,{metalness:i?0.05:0.18}));
      bowl.position.set(-0.38+i*0.76,2.02,-0.42);g.add(bowl);
    }
    const menu=new THREE.Mesh(new THREE.PlaneGeometry(0.92,0.58),new THREE.MeshBasicMaterial({map:makeSignTexture('เมนู  •  MENU','#263b3b','#fff0ce'),side:THREE.DoubleSide}));
    menu.position.set(0,2.48,-0.89);menu.rotation.y=Math.PI;g.add(menu);
    // Segmented market canopy and support posts read as a real roadside stall, not a single low-poly cone.
    const canopyMat=mat(0xd7a34b,0.72);
    const umbrella=new THREE.Mesh(new THREE.ConeGeometry(1.75,0.72,20,2),canopyMat);umbrella.position.y=3.55;g.add(umbrella);
    const canopyHub=new THREE.Mesh(new THREE.SphereGeometry(0.12,12,8),stainless);canopyHub.position.y=3.88;g.add(canopyHub);
    for(const px of [-1.18,1.18])for(const pz of [-0.92,0.92]){
      const post=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.045,2.45,8),stainless);
      post.position.set(px,1.35,pz);g.add(post);
    }
    const warmLamp=new THREE.Mesh(new THREE.SphereGeometry(0.12,12,8),new THREE.MeshStandardMaterial({color:0xffd48a,emissive:0xff9c35,emissiveIntensity:0.8,roughness:0.4}));
    warmLamp.position.set(0,2.78,-0.48);g.add(warmLamp);
    g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);return g;
  }

  // 7-Eleven, Big C and Lotus's use detailed imported PBR storefront models with branded fascia.
  makeModelRetailAnchor(202.5,245,29,34,'7-ELEVEN',0x087b45,'OPEN 24 HOURS','shop');
  makeModelRetailAnchor(382.5,345,30,58,'BIG C',0xe6b92f,'SUPERCENTER','supermarket');
  makeModelRetailAnchor(-382.5,545,30,58,'Lotus’s',0x9c267e,'GO FRESH','supermarket');

  // Neighbourhood gold shops, phone repair and 24-hour laundromats.
  makeShopUnit(247.5,145,'ร้านทอง',0xb88a2e);
  makeShopUnit(292.5,145,'ซ่อมมือถือ',0x2875a5);
  makeShopUnit(247.5,445,'ซักอบรีด 24 ชม.',0x278b91);
  makeShopUnit(292.5,445,'ร้านทอง',0xb88a2e);
  // Small forecourt parking is clearly marked beside the three retail anchors.
  function makeParkingBay(x,z,count,spacing=3.4){
    addBox(count*spacing+3,0.08,10,mat(0x4a5154,0.9),x,-0.01,z,scene,false);
    for(let i=0;i<=count;i++)addBox(0.12,0.035,9,roadMark,x-count*spacing/2+i*spacing,0.045,z,scene,false);
    for(let i=0;i<count;i++)makeMotorcycle(x-count*spacing/2+(i+0.5)*spacing,z,0,(i%3===0)?0x234f75:0x292d31);
  }
  // Keep the 7-Eleven entrance apron clear; place motorcycles in a side bay instead of across the doors.
  makeParkingBay(202.5,215,5,3.2);
  makeParkingBay(382.5,382,7,3.5);
  makeParkingBay(-382.5,582,7,3.5);
  // Fresh market: a covered central aisle with individual produce/meat stalls and awnings.
  addBox(30,0.2,54,concrete,562.5,-0.02,245,scene,false);
  addBox(30,0.45,50,mat(0x59656a,0.82),562.5,5.8,245,scene,false);
  for(const x of [552.5,562.5,572.5])addBox(0.35,5.6,0.35,mat(0x626c70,0.75),x,2.8,245,scene,false);
  for(let row=0;row<2;row++)for(let i=0;i<3;i++){
    const sx=552.5+i*10,sz=232+row*26;
    addBox(7.5,1.8,7.5,mat([0x9b7045,0x8c9e63,0xb65e50,0xd1ae64][i],0.82),sx,0.95,sz,scene,false);
    addBox(8,0.2,8,mat([0xc94e43,0x4e9a67,0xe1c45b,0x4d7fa1][i],0.55),sx,2.1,sz,scene,false);
    addBox(8.2,0.2,8.2,mat(0xddd1b7,0.88),sx,4.25,sz,scene,false);
  }
  makeCitySign(562.5,6.5,272,30,2.2,'ตลาดสดชุมชน','#a13d32','#fff4dc','FRESH MARKET');
  // Police station with a forecourt, blue fascia and a parked patrol motorcycle.
  addBox(30,0.2,44,concrete,-562.5,-0.03,345,scene,false);
  addBox(30,8,28,mat(0xe1e3df,0.9),-562.5,4,345,scene,true);
  addBox(31,0.8,29,mat(0x315f83,0.6),-562.5,7.8,345,scene,false);
  addBox(28,0.7,0.35,mat(0x244e75),-562.5,6.8,359.2,scene,false);
  makeCitySign(-562.5,8.6,359.55,24,2.1,'สถานีตำรวจ','#174b79','#ffffff','POLICE STATION');
  addBox(8,3.2,0.2,darkGlass,-562.5,2.1,359.35,scene,false);
  makeMotorcycle(-549,329,Math.PI,0x1f4f86);
  // Children's playground: fenced soft ground, colourful slides, swings and climbing frame.
  addBox(30,0.18,50,mat(0x6d9b55,0.96),-607.5,-0.02,145,scene,false);
  for(const x of [-622,-593])for(const z of [122,168])addBox(0.22,1.3,0.22,mat(0xe4e1d5),x,0.65,z,scene,false);
  for(const z of [122,168])addBox(30,0.12,0.12,mat(0xe4e1d5),-607.5,1.1,z,scene,false);
  addBox(1.2,3.5,0.7,mat(0xe45c46),-617,1.75,143,scene,false);
  addBox(4.5,0.25,0.7,mat(0xe8c34f),-615,3.35,143,scene,false);
  addBox(3.8,0.18,2.1,mat(0x3984ad),-599,0.55,146,scene,false);
  for(const x of [-620,-613])addBox(0.14,3.2,0.14,mat(0x48545a),x,1.6,158,scene,false);
  addBox(7,0.12,0.12,mat(0x48545a),-616.5,3.15,158,scene,false);
  for(const x of [-620,-613]){const swing=new THREE.Mesh(new THREE.BoxGeometry(0.12,1.7,0.12),mat(0xc2c5c5));swing.position.set(x,2.25,158);scene.add(swing);}
  // Community sports ground with football pitch, basketball court and a proper swimming pool.
  addBox(30,0.2,68,mat(0x4e8a50,0.96),-607.5,-0.03,545,scene,false);
  addBox(24,0.12,42,mat(0x397c4b,0.92),-612.5,0.08,540,scene,false);
  for(const z of [519,561])addBox(24,0.04,0.18,white,-612.5,0.17,z,scene,false);
  addBox(14,0.14,26,mat(0x4c83a2,0.82),-601,0.08,560,scene,false);
  for(const x of [-608,-594])addBox(0.16,0.18,26,white,x,0.2,560,scene,false);
  addBox(15,0.5,18,mat(0xd7dedb,0.78),-607.5,0.18,568,scene,false);
  addBox(12,0.35,14,mat(0x2996c0,0.36,{metalness:0.12}),-607.5,0.48,568,scene,false);
  for(const x of [-616,-599])for(const z of [560,576])addBox(0.22,1.5,0.22,mat(0xe4e1d5),x,0.75,z,scene,false);
  makeCitySign(-607.5,7.1,578,30,1.8,'สนามกีฬาและสระว่ายน้ำ','#236b45','#ffffff','COMMUNITY SPORTS');
  // Taxi and songthaew waiting area: covered passenger shelter, marked bays and local vehicles.
  addBox(30,0.18,52,concrete,652.5,-0.03,345,scene,false);
  addBox(30,0.35,11,mat(0x4d626a,0.82),652.5,4.1,332,scene,false);
  for(const x of [642,663])addBox(0.35,4,0.35,mat(0x687477),x,2,332,scene,false);
  for(let i=0;i<4;i++)addBox(0.14,0.04,13,roadMark,638+i*9,0.08,361,scene,false);
  makeCitySign(652.5,5.1,338,29,2.1,'แท็กซี่ • สองแถว','#d7a62c','#222b31','TAXI / SONGTHAEW');
  // Local songthaew pickup and taxi queue parked inside the terminal lay-by.
  function makeSongthaew(x,z){
    const g=new THREE.Group();
    addBox(2.7,1.0,4.8,mat(0x2d7d91,0.5,{metalness:0.12}),0,1.0,0,g,false);
    addBox(2.45,0.65,2.9,mat(0x343b3e,0.6),0,1.85,-0.1,g,false);
    addBox(2.55,0.18,3.2,mat(0xe5e4dc,0.55),0,2.35,-0.1,g,false);
    for(const side of [-1,1])for(const wz of [-0.9,0,0.9])addBox(0.12,0.8,0.12,mat(0xb8c0c0,0.6),side*1.18,1.75,wz,g,false);
    addBox(0.9,0.15,0.9,mat(0x24282b),0,1.65,-1.65,g,false);
    g.position.set(x,0,z);g.rotation.y=Math.PI/2;scene.add(g);return g;
  }
  const terminalTaxi=makeCar(640,352,0xe3bd38);terminalTaxi.rotation.y=Math.PI/2;
  makeSongthaew(661,352);
  // A few sidecar vendors occupy paved market lay-bys, never the live carriageway.
  makeSidecarVendor(607.5,258,'ลูกชิ้นทอด','#b44d32',Math.PI/2);
  makeSidecarVendor(607.5,268,'ผลไม้สด','#4d8d4e',Math.PI/2);
  makeSidecarVendor(547.5,278,'กาแฟ • เครื่องดื่ม','#4d718e',Math.PI/2);
  makeSidecarVendor(202.5,278,'อาหารตามสั่ง','#b87537',Math.PI/2);
  // Extra orderly motorbike bays at busy shopfronts and the transit stop.
  makeParkingBay(247.5,172,4,3.2);
  makeParkingBay(292.5,472,4,3.2);
  makeParkingBay(652.5,380,6,3.2);

  // Additional 24-hour convenience stores and regional retail anchors spread through the housing estate.
  makeModelRetailAnchor(-202.5,245,27,32,'7-ELEVEN',0x087b45,'OPEN 24 HOURS','shop');
  makeModelRetailAnchor(562.5,545,27,32,'7-ELEVEN',0x087b45,'OPEN 24 HOURS','shop');
  makeModelRetailAnchor(-562.5,645,27,32,'7-ELEVEN',0x087b45,'OPEN 24 HOURS','shop');
  makeModelRetailAnchor(382.5,145,27,32,'7-ELEVEN',0x087b45,'OPEN 24 HOURS','shop');
  makeModelRetailAnchor(-382.5,245,30,48,'BIG C',0xe6b92f,'MINI / MARKET','supermarket');
  makeModelRetailAnchor(562.5,645,30,48,'BIG C',0xe6b92f,'MINI / MARKET','supermarket');
  makeModelRetailAnchor(202.5,545,30,48,'Lotus’s',0x9c267e,'GO FRESH','supermarket');
  makeModelRetailAnchor(-382.5,145,30,48,'Lotus’s',0x9c267e,'GO FRESH','supermarket');

  // Repeated neighbourhood gold, phone-repair and 24-hour laundry shop-houses.
  for(const [x,z,label,color] of [
    [-247.5,145,'ร้านทอง',0xb88a2e],[-292.5,145,'ซ่อมมือถือ',0x2875a5],
    [-247.5,445,'ซักอบรีด 24 ชม.',0x278b91],[-292.5,445,'ร้านทอง',0xb88a2e],
    [427.5,245,'ร้านทอง',0xb88a2e],[472.5,245,'ซ่อมมือถือ',0x2875a5],
    [427.5,545,'ซักอบรีด 24 ชม.',0x278b91],[472.5,545,'ร้านทอง',0xb88a2e]
  ])makeShopUnit(x,z,label,color);

  // Covered fresh markets at three additional neighbourhood centres.
  function makeNeighbourhoodMarket(x,z){
    addBox(29,0.2,42,concrete,x,-0.02,z,scene,false);
    addBox(31,0.42,38,mat(0x59656a,0.82),x,5.4,z,scene,false);
    for(const dx of [-14,0,14])addBox(0.32,5.2,0.32,mat(0x626c70,0.75),x+dx,2.6,z,scene,false);
    const produce=[0x9b7045,0x8c9e63,0xb65e50,0xd1ae64];
    for(let row=0;row<2;row++)for(let i=0;i<3;i++){
      const sx=x-10+i*10,sz=z-10+row*20;
      addBox(8,1.6,7,mat(produce[(i+row)%produce.length],0.82),sx,0.85,sz,scene,false);
      addBox(8.2,0.2,7.2,mat([0xc94e43,0x4e9a67,0xe1c45b][i],0.55),sx,1.8,sz,scene,false);
      addBox(8.4,0.18,7.4,mat(0xddd1b7,0.88),sx,3.6,sz,scene,false);
    }
    makeCitySign(x,6.2,z+22,29,1.9,'ตลาดสดชุมชน','#a13d32','#fff4dc','FRESH MARKET');
  }
  makeNeighbourhoodMarket(-202.5,545);
  makeNeighbourhoodMarket(562.5,145);
  makeNeighbourhoodMarket(-652.5,345);

  // Small police service posts for neighbourhood coverage; the main police station remains intact.
  function makePolicePost(x,z){
    addBox(24,0.18,25,concrete,x,-0.02,z,scene,false);
    addBox(20,6.2,18,mat(0xe1e3df,0.9),x,3.1,z,scene,true);
    addBox(21,0.65,0.35,mat(0x315f83,0.6),x,5.5,z+9.2,scene,false);
    addBox(8,2.7,0.18,darkGlass,x,1.7,z+9.35,scene,false);
    makeCitySign(x,6.8,z+9.7,19,1.7,'ป้อมตำรวจ','#174b79','#ffffff','POLICE POST');
    makeMotorcycle(x+8,z-5,Math.PI,0x1f4f86);
  }
  makePolicePost(-652.5,645);
  makePolicePost(652.5,545);

  // Extra pocket playgrounds only; do not duplicate the single full sports ground and swimming pool.
  function makePocketPlayground(x,z){
    addBox(30,0.16,38,mat(0x79a95a,0.96),x,-0.02,z,scene,false);
    for(const dx of [-13,13])for(const dz of [-16,16])addBox(0.18,1.15,0.18,mat(0xe4e1d5),x+dx,0.58,z+dz,scene,false);
    addBox(1.1,2.8,0.65,mat(0xe45c46),x-7,1.4,z-3,scene,false);
    addBox(4.2,0.22,0.7,mat(0xe8c34f),x-5,2.7,z-3,scene,false);
    addBox(3.8,0.18,2.1,mat(0x3984ad),x+7,0.5,z+5,scene,false);
    for(const dx of [-3,3])addBox(0.14,2.7,0.14,mat(0x48545a),x+dx,1.35,z+12,scene,false);
    addBox(6,0.12,0.12,mat(0x48545a),x,2.65,z+12,scene,false);
    makeCitySign(x,4.8,z+19,23,1.45,'สนามเด็กเล่น','#397b43','#ffffff','PLAYGROUND');
  }
  makePocketPlayground(-652.5,245);
  makePocketPlayground(652.5,145);
  makePocketPlayground(202.5,645);

  // More taxi / songthaew stops, with separate marked waiting bays and passenger shelters.
  function makeNeighbourhoodTaxiStop(x,z){
    addBox(30,0.16,38,concrete,x,-0.03,z,scene,false);
    addBox(26,0.3,9,mat(0x4d626a,0.82),x,3.5,z-11,scene,false);
    for(const dx of [-11,11])addBox(0.3,3.4,0.3,mat(0x687477),x+dx,1.7,z-11,scene,false);
    for(let i=0;i<3;i++)addBox(0.14,0.04,10,roadMark,x-8+i*8,0.08,z+10,scene,false);
    makeCitySign(x,4.8,z-5,26,1.8,'แท็กซี่ • สองแถว','#d7a62c','#222b31','TAXI / SONGTHAEW');
    const taxi=makeCar(x-7,z+1,0xe3bd38);taxi.rotation.y=Math.PI/2;
    makeSongthaew(x+8,z+1);
  }
  makeNeighbourhoodTaxiStop(652.5,245);
  makeNeighbourhoodTaxiStop(-652.5,545);

  // Sidecar food carts along paved lay-bys beside local footpaths, not on the asphalt lanes.
  for(const [x,z,label,color] of [
    [-202.5,278,'ลูกชิ้นทอด','#b44d32'],[-202.5,268,'ผลไม้สด','#4d8d4e'],
    [-157.5,278,'เครื่องดื่ม','#4d718e'],[427.5,278,'อาหารตามสั่ง','#b87537'],
    [457.5,578,'ลูกชิ้นทอด','#b44d32'],[457.5,568,'ผลไม้สด','#4d8d4e'],
    [-562.5,478,'กาแฟ • เครื่องดื่ม','#4d718e'],[-562.5,468,'ของทอด','#b87537'],
    [547.5,178,'อาหารตามสั่ง','#b87537'],[547.5,168,'ผลไม้สด','#4d8d4e'],
    [202.5,578,'ลูกชิ้นทอด','#b44d32'],[202.5,568,'เครื่องดื่ม','#4d8d4e']
  ])makeSidecarVendor(x,z,label,color,Math.PI/2);

  // Marked motorcycle parking clusters beside the added shops, markets and transit bays.
  // Distributed motorcycle bays are offset to the sides of shopfronts and terminal shelters.
  // This leaves automatic doors, vendor lay-bys and pedestrian approaches unobstructed.
  for(const [x,z,count] of [
    [-157.5,269,6],[607.5,569,6],[-517.5,669,6],[427.5,169,6],
    [-337.5,278,6],[247.5,578,6],[427.5,215,5],[517.5,572,5],
    [-607.5,378,5],[697.5,278,5]
  ])makeParkingBay(x,z,count,3.1);

  // Roadside LED lamps are integrated into the correctly aligned utility poles above.
  // Small urban details: planted median islands and pedestrian refuge points at selected junctions.
  const medianGrass=mat(0x668d48,1);
  for(const x of [-540,-360,-180,180,360,540]){
    addBox(3.2,0.18,18,medianGrass,x,-0.01,-78,scene,false);
      for(const dz of [-6,0,6])makeTree(x,-78+dz,0.22);
  }

  // Upload all city tree geometry as instanced batches after the final tree placement.
  flushTreeInstances();
  // Three-dimensional grass blades add real silhouette and contact shading to canal banks and green verges.
  const grassBladePositions=[];
  const bridgeClearanceXs=[-720,-540,-360,-180,0,180,360,540,720];
  for(let x=-710;x<=710;x+=5.5){
    if(bridgeClearanceXs.some(bx=>Math.abs(x-bx)<20))continue;
    grassBladePositions.push([x,0,704+(Math.sin(x*.071)*1.8)],[x,0,766+(Math.cos(x*.063)*1.8)]);
  }
  for(let z=875;z<=1360;z+=18){grassBladePositions.push([-555,0,z],[555,0,z]);}
  const grassBladeGeometry=new THREE.BufferGeometry();
  grassBladeGeometry.setAttribute('position',new THREE.Float32BufferAttribute([
    -.075,0,0,.075,0,0,-.018,.78,.045,
    -.075,0,0,-.018,.78,.045,-.018,.78,-.045,
    -.075,0,0,-.018,.78,-.045,.075,0,0
  ],3));
  grassBladeGeometry.computeVertexNormals();
  const grassBladeMaterial=new THREE.MeshStandardMaterial({color:0x6b9d45,roughness:1,side:THREE.DoubleSide,vertexColors:false});
  const grassBladeMesh=new THREE.InstancedMesh(grassBladeGeometry,grassBladeMaterial,grassBladePositions.length*3);
  const grassBladeDummy=new THREE.Object3D();
  let grassBladeIndex=0;
  for(let i=0;i<grassBladePositions.length;i++){
    const [x,y,z]=grassBladePositions[i];
    for(let blade=0;blade<3;blade++){
      grassBladeDummy.position.set(x+(blade-1)*.1,y,z+(blade%2)*.12);
      grassBladeDummy.rotation.set(0,(i*1.71+blade*2.1),0);
      const scale=.65+((i*7+blade*3)%9)*.055;
      grassBladeDummy.scale.set(scale,scale,scale);grassBladeDummy.updateMatrix();
      grassBladeMesh.setMatrixAt(grassBladeIndex,grassBladeDummy.matrix);
      grassBladeMesh.setColorAt(grassBladeIndex,new THREE.Color([0x4f8438,0x659b42,0x83a94e,0x3d7336][(i+blade)%4]));
      grassBladeIndex++;
    }
  }
  grassBladeMesh.count=grassBladeIndex;grassBladeMesh.instanceMatrix.needsUpdate=true;
  if(grassBladeMesh.instanceColor)grassBladeMesh.instanceColor.needsUpdate=true;
  grassBladeMesh.castShadow=!mobile;grassBladeMesh.receiveShadow=true;grassBladeMesh.frustumCulled=false;scene.add(grassBladeMesh);

  // Neighbourhood roads use simple priority markings; traffic lights are reserved for the main arterial junction.
  function makeStreetBench(x,z,rotation=0){
    const g=new THREE.Group(),wood=mat(0x8b6647,0.82),metal=mat(0x343d42,0.55,{metalness:0.55});
    addBox(2.2,0.14,0.55,wood,0,0.72,0,g,false);
    for(let i=0;i<3;i++)addBox(2.2,0.12,0.55,wood,0,1.05+i*0.13,0,g,false);
    for(const sx of [-0.78,0.78]){
      addBox(0.12,0.76,0.12,metal,sx,0.38,0,g,false);
      addBox(0.12,0.85,0.12,metal,sx,0.8,-0.2,g,false);
    }
    g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);
  }
  for(const z of [42,126,216,300,390,474,564,654]){
    makeStreetBench(-18.2,z,Math.PI/2);
    makeStreetBench(18.2,z+24,-Math.PI/2);
  }

  // Thai neighbourhood street furniture: covered waste bins, planting tubs and readable local wayfinding.
  const binBodyMat=mat(0x27734f,0.82),binLidMat=mat(0x1c2928,0.68),binRimMat=mat(0xadb8b5,0.48,{metalness:0.42});
  function makeStreetBin(x,z,rotation=0,bodyMaterial=binBodyMat){
    const g=new THREE.Group();
    addBox(0.58,0.76,0.58,bodyMaterial,0,0.48,0,g,false);
    addBox(0.66,0.09,0.66,binLidMat,0,0.91,0,g,false);
    addBox(0.34,0.08,0.035,binRimMat,0,0.96,0.31,g,false);
    addBox(0.28,0.035,0.04,mat(0xe5e9e6,0.72),0,0.72,0.305,g,false);
    for(const sx of [-0.2,0.2])for(const sz of [-0.2,0.2])addBox(0.08,0.12,0.08,binRimMat,sx,0.06,sz,g,false);
    g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);return g;
  }
  const recyclingBinMat=mat(0x286c9a,0.82);
  const wayfindingCanvas=document.createElement('canvas');wayfindingCanvas.width=512;wayfindingCanvas.height=256;
  const wayfindingCtx=wayfindingCanvas.getContext('2d');
  wayfindingCtx.fillStyle='#173d58';wayfindingCtx.fillRect(0,0,512,256);
  wayfindingCtx.strokeStyle='#f5d56c';wayfindingCtx.lineWidth=12;wayfindingCtx.strokeRect(9,9,494,238);
  wayfindingCtx.fillStyle='#fff';wayfindingCtx.font='bold 54px sans-serif';wayfindingCtx.textAlign='center';
  wayfindingCtx.fillText('ป้ายชุมชน',256,100);
  wayfindingCtx.font='bold 36px sans-serif';wayfindingCtx.fillText('ชุมชนเคหะบางพลี',256,165);
  wayfindingCtx.font='28px sans-serif';wayfindingCtx.fillText('รถสองแถว • ตลาด • สถานี',256,215);
  const wayfindingTexture=new THREE.CanvasTexture(wayfindingCanvas);
  wayfindingTexture.colorSpace=THREE.SRGBColorSpace;
  const wayfindingMaterial=new THREE.MeshStandardMaterial({map:wayfindingTexture,roughness:0.78});
  function makeCommunitySign(x,z,rotation=0){
    const g=new THREE.Group(),postMat=mat(0x59666b,0.62,{metalness:0.38});
    const post=new THREE.Mesh(new THREE.CylinderGeometry(0.065,0.085,2.25,8),postMat);
    post.position.y=1.12;g.add(post);
    addBox(1.7,0.86,0.12,wayfindingMaterial,0,2.02,0,g,false);
    addBox(1.78,0.08,0.16,binRimMat,0,2.48,0,g,false);
    g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);return g;
  }
  for(const z of [42,126,216,300,390,474,564,654]){
    makeStreetBin(-21.2,z+3,0,z%2?recyclingBinMat:binBodyMat);
    makeStreetBin(21.2,z+27,Math.PI/2,z%2?binBodyMat:recyclingBinMat);
  }
  for(const [x,z,rot] of [[-23,78,Math.PI/2],[23,246,-Math.PI/2],[-23,438,Math.PI/2],[23,606,-Math.PI/2]]){
    makeCommunitySign(x,z,rot);
  }

  // MMO-RPG city service points: physical kiosks/pumps plus proximity interactions.
  const rpgActivityPoints=[
    {id:'atm-kheha',type:'atm',label:'ตู้ ATM',actionLabel:'ATM',x:218,z:245,color:0x48c9e8},
    {id:'gas-bangphli',type:'gas',label:'ปั๊มน้ำมัน',actionLabel:'FUEL',x:650,z:45,color:0xffc34e},
    {id:'store-kheha',type:'store',label:'ร้านสะดวกซื้อ',actionLabel:'SHOP',x:202.5,z:245,color:0x6bdc91},
    {id:'dealer-city',type:'dealer',label:'โชว์รูมรถยนต์',actionLabel:'DEALER',x:50,z:145,color:0x70b7ff},
    {id:'gunshop-city',type:'gunshop',label:'ร้านอุปกรณ์และอาวุธ',actionLabel:'SHOP',x:-50,z:345,color:0xff776c},
    {id:'clothing-city',type:'clothing',label:'ร้านเสื้อผ้า',actionLabel:'CLOTHES',x:-382.5,z:545,color:0xe78cce},
    {id:'gym-city',type:'gym',label:'สนามออกกำลังกาย',actionLabel:'GYM',x:450,z:1305,color:0xa8e66b},
    {id:'phone-city',type:'phone',label:'ตู้โทรศัพท์สาธารณะ',actionLabel:'CALL',x:220,z:360,color:0x65d6df},
    {id:'home-city',type:'home',label:'บ้านพัก / ห้องเช่า',actionLabel:'REST',x:-150,z:845,color:0xf4d38a}
  ];
  const rpgActivityMarkers=[];
  for(const point of rpgActivityPoints){
    const marker=new THREE.Group();marker.position.set(point.x,.12,point.z);marker.userData.activityId=point.id;
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.35,.075,8,28),new THREE.MeshBasicMaterial({color:point.color,transparent:true,opacity:.78}));
    ring.rotation.x=Math.PI/2;marker.add(ring);
    const beacon=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,1.5,8),new THREE.MeshBasicMaterial({color:point.color,transparent:true,opacity:.22}));
    beacon.position.y=.85;marker.add(beacon);
    const dot=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),new THREE.MeshBasicMaterial({color:0xffffff}));
    dot.position.y=1.65;marker.add(dot);marker.userData.ring=ring;marker.userData.beacon=beacon;
    scene.add(marker);rpgActivityMarkers.push(marker);
  }
  const atmBodyMat=mat(0x1d536e,.46,{metalness:.22}),atmScreenMat=mat(0x72d8e9,.28,{emissive:0x176477,emissiveIntensity:.45});
  function makeAtmKiosk(x,z){
    const g=new THREE.Group();addBox(.92,1.95,.62,atmBodyMat,0,.98,0,g,false);
    addBox(.62,.52,.045,atmScreenMat,0,1.42,.335,g,false);
    addBox(.58,.08,.05,mat(0x202c32,.5),0,.94,.34,g,false);
    addBox(.3,.08,.04,mat(0xe2c66b,.42,{metalness:.25}),0,.72,.35,g,false);
    g.position.set(x,0,z);scene.add(g);return g;
  }
  function makeFuelPump(x,z,rotation=0){
    const g=new THREE.Group(),pumpWhite=mat(0xe8e8df,.55),pumpRed=mat(0xc93d35,.48),screen=mat(0x253b46,.25,{emissive:0x183b49,emissiveIntensity:.45}),hose=mat(0x252a2c,.72);
    addBox(.86,1.75,.68,pumpWhite,0,.88,0,g,false);addBox(.68,.38,.055,screen,0,1.34,.36,g,false);
    addBox(.66,.18,.055,pumpRed,0,1.61,.36,g,false);
    const hoseCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(.42,1.45,.18),new THREE.Vector3(.72,1.36,.15),new THREE.Vector3(.82,.75,.1),new THREE.Vector3(.55,.58,.1)]);
    const hoseMesh=new THREE.Mesh(new THREE.TubeGeometry(hoseCurve,14,.035,6,false),hose);g.add(hoseMesh);
    addBox(.14,.36,.12,mat(0x394348,.5),.55,.55,.1,g,false);
    g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);return g;
  }
  makeAtmKiosk(218,248);
  makeFuelPump(650,41,-Math.PI/2);makeFuelPump(650,47,-Math.PI/2);

  // Parked vehicles establish scale and a recognisable street scene.
  function makeCar(x,z,color) {
    const g=new THREE.Group();g.userData.dynamic=true;
    addBox(2.5,0.85,4.8,mat(color,0.48,{metalness:0.25}),0,0.9,0,g);
    addBox(2.0,0.8,2.4,glass,0,1.65,-0.15,g);
    const headlamp=mat(0xfff1c5,0.28,{emissive:0xffe5a0,emissiveIntensity:0.35});
    const taillamp=mat(0xc52c25,0.3,{emissive:0x7d100d,emissiveIntensity:0.22});
    for(const side of [-1,1]){
      addBox(0.42,0.2,0.12,headlamp,side*0.82,1.05,2.38,g,false);
      addBox(0.42,0.2,0.12,taillamp,side*0.82,1.05,-2.38,g,false);
    }
    for(const wx of [-1.22,1.22]) for(const wz of [-1.55,1.55]) {
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(0.43,0.43,0.22,20),mat(0x171b20));
      wheel.rotation.z=Math.PI/2;wheel.position.set(wx,0.48,wz);g.add(wheel);
    }
    g.position.set(x,0,z);scene.add(g);return g;
  }
  makeCar(-15,35,0xe1e6e8); makeCar(15,94,0xc74b3c); makeCar(-15,220,0x3675a2); makeCar(15,355,0xd9bd57);

  // Ambient traffic follows the four marked lanes on Route 1006.
  // These are lightweight local cars, independent of the player's drivable vehicles.
  const ambientTraffic=[];
  const trafficLanes=[
    {z:-90.7,dir:1,speed:12.5,colors:[0xe5e8e7,0x3475a8,0xc74b3c]},
    {z:-82.2,dir:1,speed:16,colors:[0xd9bd57,0x68777b,0xe1e6e8]},
    {z:-73.8,dir:-1,speed:13.5,colors:[0x3675a2,0xe1e6e8,0xc74b3c]},
    {z:-65.3,dir:-1,speed:15.5,colors:[0xc9c5bb,0x3475a8,0x68777b]}
  ];
  trafficLanes.forEach((lane,laneIndex)=>{
    for(let i=0;i<4;i++){
      const x=lane.dir>0?-720+i*470:720-i*470;
      const car=makeCar(x,lane.z,lane.colors[i%lane.colors.length]);
      car.rotation.y=lane.dir>0?Math.PI/2:-Math.PI/2;
      const speed=lane.speed+(i%2)*1.2;
      ambientTraffic.push({car,dir:lane.dir,speed,currentSpeed:speed});
    }
  });

  // Neighbourhood traffic: a small, mobile-safe stream travels both directions
  // along selected residential sois. Vehicles stay inside their marked lanes.
  const neighbourhoodTrafficLanes=[
    {x:-510,dir:1,colors:[0xe5e8e7,0xc74b3c]},
    {x:-510,dir:-1,colors:[0x3475a8,0xd9bd57]},
    {x:-240,dir:1,colors:[0x68777b,0xe1e6e8]},
    {x:-240,dir:-1,colors:[0xc74b3c,0x3675a2]},
    {x:240,dir:1,colors:[0xd9bd57,0xe5e8e7]},
    {x:240,dir:-1,colors:[0x3475a8,0x68777b]},
    {x:510,dir:1,colors:[0xc74b3c,0xe1e6e8]},
    {x:510,dir:-1,colors:[0x3675a2,0xd9bd57]}
  ];
  for(const lane of neighbourhoodTrafficLanes){
    const z=lane.dir>0?-520:520;
    const car=makeCar(lane.x+(lane.dir>0?-2.65:2.65),z,lane.colors[0]);
    car.rotation.y=lane.dir>0?0:Math.PI;
    const speed=7.5+(Math.abs(lane.x)%3)*0.35;
    ambientTraffic.push({car,dir:lane.dir,speed,currentSpeed:speed,axis:'z',laneX:car.position.x});
  }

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
  makeThaiSign(0,-112,'ถนน 1006','ทางหลวงสายหลัก • บางพลี',0);
  makeThaiSign(-145,20,'ถนน 3268','ทางเชื่อมเขตเคหะบางพลี',route3268.angle);
  makeThaiSign(0,330,'เคหะบางพลี','ตลาดชุมชน • ร้านค้า • ที่อยู่อาศัย',Math.PI);
  makeThaiSign(-40,490,'เมืองใหม่บางพลี 2','เขตชุมชนและสถานศึกษา',Math.PI/2);
  makeThaiSign(40,610,'เมืองใหม่บางพลี 6','เชื่อมต่อบางเสาธง',-Math.PI/2);

  // Detailed articulated hero fallback. This is a complete visible human model, not a capsule placeholder.
  const player = new THREE.Group();player.userData.dynamic=true;
  const fallbackAvatarGroup=new THREE.Group();fallbackAvatarGroup.visible=false;fallbackAvatarGroup.scale.setScalar(1.075);fallbackAvatarGroup.name='ARTY_CUSTOM_HERO_REFERENCE_MODEL';player.add(fallbackAvatarGroup);
  const avatarClothMat=new THREE.MeshStandardMaterial({color:0x171b20,roughness:.72,metalness:.08});
  const avatarSkinMat=new THREE.MeshStandardMaterial({color:0xc98f6d,roughness:.78});
  const avatarHairMat=new THREE.MeshStandardMaterial({color:0x75e6d0,roughness:.36,metalness:.04});
  const avatarPantsMat=new THREE.MeshStandardMaterial({color:0x3b432c,roughness:.9});
  const avatarShoeMat=new THREE.MeshStandardMaterial({color:0xf0f0eb,roughness:.58});
  const avatarGoldMat=new THREE.MeshStandardMaterial({color:0xd9ad48,metalness:.9,roughness:.2});
  const avatarDetailMat=new THREE.MeshStandardMaterial({color:0x303a43,metalness:.48,roughness:.42});
  const avatarShirtMat=new THREE.MeshStandardMaterial({color:0xe9e9e2,roughness:.88});
  const avatarTattooMat=new THREE.MeshStandardMaterial({color:0x29383c,roughness:.92,transparent:true,opacity:.82});
  const avatarSoleMat=new THREE.MeshStandardMaterial({color:0xf4f3ed,roughness:.8});
  const avatarBackpackMat=new THREE.MeshStandardMaterial({color:0x171b1d,roughness:.84});
  const avatarStitchMat=new THREE.MeshStandardMaterial({color:0x596064,roughness:.75});
  const avatarEyeMat=new THREE.MeshStandardMaterial({color:0xf1eee8,roughness:.5});
  const avatarPupilMat=new THREE.MeshStandardMaterial({color:0x211b18,roughness:.45});
  const avatarLipMat=new THREE.MeshStandardMaterial({color:0x754c46,roughness:.86});
  const heroMesh=(geo,material,parent,x,y,z)=>{const mesh=new THREE.Mesh(geo,material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;};
  const torso=new THREE.Group();torso.position.y=1.05;fallbackAvatarGroup.add(torso);
  // Layered anatomical base under the outfit: chest, rib cage, waist and pelvis.
  const ribCage=heroMesh(new THREE.SphereGeometry(.31,28,22),avatarShirtMat,torso,0,.39,.025);ribCage.scale.set(1.16,.82,.72);
  for(const side of [-1,1]){
    const pectoral=heroMesh(new THREE.SphereGeometry(.19,24,18),avatarShirtMat,torso,side*.155,.43,.145);pectoral.scale.set(1.05,.66,.42);
    const oblique=heroMesh(new THREE.CapsuleGeometry(.065,.23,7,14),avatarShirtMat,torso,side*.245,.16,.105);oblique.rotation.z=side*.16;
    const deltoid=heroMesh(new THREE.SphereGeometry(.145,22,18),avatarShirtMat,torso,side*.345,.49,.005);deltoid.scale.set(1,.92,.88);
  }
  const abdomen=heroMesh(new THREE.CapsuleGeometry(.205,.31,8,18),avatarShirtMat,torso,0,.105,.09);abdomen.scale.set(1,.95,.68);
  const pelvis=heroMesh(new THREE.SphereGeometry(.27,24,18),avatarPantsMat,torso,0,-.035,0);pelvis.scale.set(1.12,.5,.76);
  const trapezius=heroMesh(new THREE.CapsuleGeometry(.105,.22,7,16),avatarShirtMat,torso,0,.61,-.005);trapezius.rotation.z=Math.PI/2;trapezius.scale.set(1.1,.9,.9);
  heroMesh(new THREE.CapsuleGeometry(.34,.42,8,20),avatarClothMat,torso,0,.29,0);
  heroMesh(new THREE.BoxGeometry(.76,.12,.42),avatarClothMat,torso,0,.43,0);
  heroMesh(new THREE.BoxGeometry(.055,.62,.018),avatarDetailMat,torso,0,.28,.213);
  heroMesh(new THREE.BoxGeometry(.12,.28,.018),avatarDetailMat,torso,-.2,.2,.215);
  heroMesh(new THREE.BoxGeometry(.12,.28,.018),avatarDetailMat,torso,.2,.2,.215);
  // Custom reference outfit: white tee under a fitted black bomber jacket.
  const tee=heroMesh(new RoundedBoxGeometry(.34,.57,.055,4,.035),avatarShirtMat,torso,0,.29,.205);tee.name='ArtyHeroWhiteTee';
  const jacketLeft=heroMesh(new RoundedBoxGeometry(.245,.66,.075,4,.045),avatarClothMat,torso,-.19,.29,.235);jacketLeft.rotation.z=-.035;
  const jacketRight=heroMesh(new RoundedBoxGeometry(.245,.66,.075,4,.045),avatarClothMat,torso,.19,.29,.235);jacketRight.rotation.z=.035;
  heroMesh(new THREE.BoxGeometry(.018,.58,.012),avatarGoldMat,torso,0,.29,.278);
  // Tailored bomber collar, shoulder yoke and ribbed hem.
  const collarL=heroMesh(new RoundedBoxGeometry(.13,.17,.07,3,.025),avatarClothMat,torso,-.105,.59,.19);collarL.rotation.z=-.32;
  const collarR=heroMesh(new RoundedBoxGeometry(.13,.17,.07,3,.025),avatarClothMat,torso,.105,.59,.19);collarR.rotation.z=.32;
  heroMesh(new THREE.BoxGeometry(.58,.035,.025),avatarStitchMat,torso,0,-.035,.24);
  heroMesh(new THREE.BoxGeometry(.68,.025,.025),avatarStitchMat,torso,0,.58,-.015);
  for(const side of [-1,1]){
    const pocket=heroMesh(new RoundedBoxGeometry(.13,.19,.025,3,.018),avatarDetailMat,torso,side*.22,.13,.284);pocket.rotation.z=side*.08;
    heroMesh(new THREE.BoxGeometry(.14,.018,.018),avatarStitchMat,torso,side*.22,.235,.298);
    const strap=heroMesh(new RoundedBoxGeometry(.075,.78,.045,4,.025),avatarBackpackMat,torso,side*.31,.31,-.035);strap.rotation.z=side*.16;
    heroMesh(new THREE.BoxGeometry(.09,.035,.035),avatarGoldMat,torso,side*.31,.48,.0);
  }
  const backpack=heroMesh(new RoundedBoxGeometry(.48,.66,.19,5,.055),avatarBackpackMat,torso,0,.27,-.285);backpack.name='ArtyHeroBackpack';
  heroMesh(new RoundedBoxGeometry(.32,.13,.025,3,.02),avatarDetailMat,torso,0,.06,-.39);
  // A subtle raised collar, seams and shoulder yoke make the jacket read as clothing rather than a block.
  const neck=heroMesh(new THREE.CylinderGeometry(.105,.12,.16,14),avatarSkinMat,fallbackAvatarGroup,0,1.78,0);
  const headGroup=new THREE.Group();headGroup.position.set(0,1.98,0);fallbackAvatarGroup.add(headGroup);
  const faceShell=heroMesh(new THREE.SphereGeometry(.235,40,32),avatarSkinMat,headGroup,0,0,0);faceShell.scale.set(.91,1.08,.91);
  // Sculpted facial planes: jaw, cheek volume, ears and a softer nose bridge.
  const jaw=heroMesh(new THREE.SphereGeometry(.16,28,20),avatarSkinMat,headGroup,0,-.105,.045);jaw.scale.set(1.12,.62,.88);
  for(const side of [-1,1]){
    const ear=heroMesh(new THREE.SphereGeometry(.052,18,14),avatarSkinMat,headGroup,side*.218,-.005,0);ear.scale.set(.62,1.18,.72);
    const cheek=heroMesh(new THREE.SphereGeometry(.075,20,16),avatarSkinMat,headGroup,side*.13,-.055,.145);cheek.scale.set(1,.72,.55);
  }
  heroMesh(new THREE.SphereGeometry(.238,32,24,0,Math.PI*2,0,Math.PI*.56),avatarHairMat,headGroup,0,.095,-.015);
  const fringe=heroMesh(new THREE.SphereGeometry(.18,20,14),avatarHairMat,headGroup,-.095,.12,.12);fringe.scale.set(1.25,.48,.82);fringe.rotation.z=-.26;
  const swept=heroMesh(new THREE.SphereGeometry(.13,24,16),avatarHairMat,headGroup,.12,.18,-.035);swept.scale.set(1.35,.5,.7);swept.rotation.z=.28;
  // Layered tapered locks create a sculpted side-swept mint hairstyle silhouette.
  for(let strand=0;strand<4;strand++){
    const lock=heroMesh(new THREE.SphereGeometry(.105,20,14),avatarHairMat,headGroup,-.16+strand*.085,.16+strand*.018,.095-strand*.012);
    lock.scale.set(.52,1.45,.58);lock.rotation.z=-.38+strand*.13;lock.rotation.x=-.18;
  }
  heroMesh(new THREE.SphereGeometry(.025,10,8),avatarDetailMat,headGroup,-.085,-.015,.205);
  heroMesh(new THREE.SphereGeometry(.025,10,8),avatarDetailMat,headGroup,.085,-.015,.205);
  // Face details, eyebrows, nose, lips and stubble give the hero a recognizable adult face.
  heroMesh(new THREE.SphereGeometry(.038,14,10),avatarEyeMat,headGroup,-.082,.018,.205);
  heroMesh(new THREE.SphereGeometry(.038,14,10),avatarEyeMat,headGroup,.082,.018,.205);
  heroMesh(new THREE.SphereGeometry(.018,12,8),avatarPupilMat,headGroup,-.082,.018,.237);
  heroMesh(new THREE.SphereGeometry(.018,12,8),avatarPupilMat,headGroup,.082,.018,.237);
  const browL=heroMesh(new THREE.BoxGeometry(.09,.018,.025),avatarHairMat,headGroup,-.083,.077,.208);browL.rotation.z=-.08;
  const browR=heroMesh(new THREE.BoxGeometry(.09,.018,.025),avatarHairMat,headGroup,.083,.077,.208);browR.rotation.z=.08;
  const nose=heroMesh(new THREE.ConeGeometry(.035,.095,10),avatarSkinMat,headGroup,0,-.025,.24);nose.rotation.x=-Math.PI/2;
  heroMesh(new THREE.BoxGeometry(.09,.018,.018),avatarLipMat,headGroup,0,-.095,.217);
  const stubble=heroMesh(new THREE.SphereGeometry(.13,18,10,0,Math.PI,0,Math.PI*.48),avatarDetailMat,headGroup,0,-.12,.07);stubble.scale.set(1,.62,.72);
  // Swept-back mint hair with layered locks, rather than a single green cap.
  const avatarArms=[],avatarLegs=[],avatarForearms=[],avatarShins=[],avatarShoes=[];
  for(const side of [-1,1]){
    const shoulder=new THREE.Group();shoulder.position.set(side*.43,1.48,0);fallbackAvatarGroup.add(shoulder);avatarArms.push(shoulder);
    const shoulderCap=heroMesh(new THREE.SphereGeometry(.16,24,18),avatarClothMat,shoulder,0,0,0);shoulderCap.scale.set(1.08,1.02,.98);
    const upperArm=heroMesh(new THREE.CapsuleGeometry(.115,.34,8,20),avatarClothMat,shoulder,0,-.22,0);upperArm.scale.set(1.12,1,.98);
    const sleeveCap=heroMesh(new THREE.SphereGeometry(.12,20,16),avatarClothMat,shoulder,0,-.06,.012);sleeveCap.scale.set(1.12,.68,1.02);
    const elbow=new THREE.Group();elbow.position.set(0,-.43,.005);shoulder.add(elbow);avatarForearms.push(elbow);
    const forearm=heroMesh(new THREE.CapsuleGeometry(.095,.31,8,18),avatarSkinMat,elbow,0,-.18,0);forearm.scale.set(1.08,1,.98);
    const forearmVolume=heroMesh(new THREE.SphereGeometry(.092,20,16),avatarSkinMat,elbow,0,-.24,.018);forearmVolume.scale.set(.92,1.55,.92);
    const rolledCuff=heroMesh(new THREE.CylinderGeometry(.108,.108,.075,18),avatarClothMat,elbow,0,-.015,0);rolledCuff.rotation.z=0;
    heroMesh(new THREE.SphereGeometry(.09,14,10),avatarSkinMat,elbow,0,-.39,.01);
    // Individually modeled fingers and thumbs follow the wrist pivot for grip poses.
    for(let finger=0;finger<4;finger++){
      const fx=(finger-1.5)*.038, length=.105-Math.abs(finger-1.5)*.009;
      const digit=heroMesh(new THREE.CapsuleGeometry(.018,length*.42,5,10),avatarSkinMat,elbow,fx,-.455-length*.25,.045);
      digit.rotation.z=(1.5-finger)*.035;
      heroMesh(new THREE.SphereGeometry(.018,10,8),avatarSkinMat,elbow,fx,-.455-length*.49,.045);
      heroMesh(new THREE.SphereGeometry(.019,10,8),avatarSkinMat,elbow,fx,-.43,.045);
    }
    const thumb=heroMesh(new THREE.CapsuleGeometry(.02,.075,5,10),avatarSkinMat,elbow,-.09,-.425,.012);thumb.rotation.z=-.72;
    heroMesh(new THREE.SphereGeometry(.021,10,8),avatarSkinMat,elbow,-.12,-.45,.038);
    // Fine tattoo bands and linework are attached to the exposed forearms.
    for(let mark=0;mark<4;mark++){
      const tattoo=heroMesh(new THREE.TorusGeometry(.098-mark*.008,.004,5,22),avatarTattooMat,elbow,0,-.13-mark*.055,.002);tattoo.rotation.x=Math.PI/2;
    }
    const handRing=heroMesh(new THREE.TorusGeometry(.028,.006,5,16),avatarGoldMat,elbow,.045,-.385,.02);handRing.rotation.x=Math.PI/2;
    const leg=new THREE.Group();leg.position.set(side*.205,1.0,0);fallbackAvatarGroup.add(leg);avatarLegs.push(leg);
    heroMesh(new THREE.CapsuleGeometry(.145,.36,7,16),avatarPantsMat,leg,0,-.22,0);
    const knee=new THREE.Group();knee.position.set(0,-.43,0);leg.add(knee);avatarShins.push(knee);
    heroMesh(new THREE.CapsuleGeometry(.115,.34,8,18),avatarPantsMat,knee,0,-.19,0);
    const shinPanel=heroMesh(new RoundedBoxGeometry(.17,.28,.025,4,.02),avatarDetailMat,knee,0,-.19,.103);shinPanel.rotation.z=side*.025;
    heroMesh(new THREE.BoxGeometry(.13,.012,.012),avatarStitchMat,knee,0,-.08,.12);
    const cargo=heroMesh(new RoundedBoxGeometry(.23,.24,.07,3,.025),avatarPantsMat,leg,side*.13,-.25,.105);cargo.rotation.z=side*.04;
    heroMesh(new THREE.BoxGeometry(.18,.018,.012),avatarStitchMat,leg,side*.13,-.17,.145);
    const shoe=heroMesh(new RoundedBoxGeometry(.27,.15,.43,5,.045),avatarShoeMat,knee,0,-.39,.075);avatarShoes.push(shoe);
    heroMesh(new RoundedBoxGeometry(.275,.035,.44,4,.012),avatarSoleMat,knee,0,-.46,.075);
    heroMesh(new RoundedBoxGeometry(.19,.055,.018,3,.008),avatarDetailMat,knee,0,-.36,.295);
    for(let lace=0;lace<4;lace++)heroMesh(new THREE.BoxGeometry(.09,.009,.012),avatarStitchMat,knee,0,-.35+lace*.022,.272);
  }
  // Gold watch, bracelet and rings are attached to the moving wrist/hand pivots.
  const watch=heroMesh(new THREE.TorusGeometry(.102,.018,8,24),avatarGoldMat,avatarForearms[1],0,-.33,0);watch.rotation.x=Math.PI/2;
  const watchFace=heroMesh(new THREE.BoxGeometry(.085,.055,.022),avatarGoldMat,avatarForearms[1],0,-.33,.095);watchFace.rotation.z=.08;
  const necklace=new THREE.Group();necklace.name='ArtyHeroGoldChain';torso.add(necklace);
  const chainArc=heroMesh(new THREE.TorusGeometry(.205,.012,7,48,Math.PI),avatarGoldMat,necklace,0,.57,.145);chainArc.rotation.x=Math.PI;
  for(let link=0;link<13;link++){const a=Math.PI+(Math.PI*link/12);const bead=heroMesh(new THREE.SphereGeometry(.012,8,6),avatarGoldMat,necklace,Math.cos(a)*.205,.57+Math.sin(a)*.205,.15);}
  // Small neck tattoo visible above the white shirt collar.
  heroMesh(new THREE.TorusGeometry(.065,.008,5,18),avatarTattooMat,fallbackAvatarGroup,0,1.79,.095).rotation.x=Math.PI/2;
  const wristChain=heroMesh(new THREE.TorusGeometry(.098,.009,6,24),avatarGoldMat,avatarForearms[0],0,-.32,0);wristChain.rotation.x=Math.PI/2;
  heroMesh(new THREE.TorusGeometry(.045,.009,7,20),avatarGoldMat,avatarForearms[1],.035,-.39,.015).rotation.x=Math.PI/2;
  const avatarCap=new THREE.Group();
  const capCrown=new THREE.Mesh(new THREE.CylinderGeometry(.25,.29,.2,16),avatarClothMat);capCrown.position.y=2.28;avatarCap.add(capCrown);
  const capBrim=new THREE.Mesh(new THREE.BoxGeometry(.58,.045,.34),avatarClothMat);capBrim.position.set(0,2.2,.16);avatarCap.add(capBrim);avatarCap.visible=false;fallbackAvatarGroup.add(avatarCap);
  const avatarBadge=new THREE.Mesh(new THREE.BoxGeometry(.2,.24,.035),mat(0xe7c86a,.45,.35));avatarBadge.position.set(0,1.45,.47);avatarBadge.visible=false;fallbackAvatarGroup.add(avatarBadge);
  const avatarVest=new THREE.Mesh(new THREE.BoxGeometry(.72,.72,.52),mat(0xd7a52e,.72));avatarVest.position.set(0,1.1,.015);avatarVest.visible=false;fallbackAvatarGroup.add(avatarVest);
  const applyAvatarProfile=profile=>{
    const data=profile||{};
    const outfit=String(data.outfit||'ชุดพลเมือง');
    const referenceStreetLook=/ชุดพลเมือง|ชุดสตรีท|civilian|street/i.test(outfit);
    // Keep the supplied reference look as the real default; old saved green outfit
    // colors must not repaint the whole hero when no alternate outfit was selected.
    if(referenceStreetLook){
      avatarClothMat.color.setHex(0x111518);
      avatarHairMat.color.setHex(0x75e6d0);
      avatarPantsMat.color.setHex(0x3b432c);
      avatarShoeMat.color.setHex(0xf0f0eb);
      avatarShirtMat.color.setHex(0xe9e9e2);
    }else{
      if(data.outfitColor!==undefined&&data.outfitColor!==null&&Number.isFinite(Number(data.outfitColor)))avatarClothMat.color.setHex(Number(data.outfitColor));
      else avatarClothMat.color.setHex(0x111518);
      if(Number.isFinite(Number(data.hairColor)))avatarHairMat.color.setHex(Number(data.hairColor));
      avatarPantsMat.color.setHex(/ตำรวจ/.test(outfit)?0x202f4a:/นักกีฬา/.test(outfit)?0x244c39:/กู้ภัย/.test(outfit)?0x30343a:0x3b432c);
      avatarShoeMat.color.setHex(/ตำรวจ|กู้ภัย/.test(outfit)?0x20252b:0xf0f0eb);
    }
    if(Number.isFinite(Number(data.skinColor)))avatarSkinMat.color.setHex(Number(data.skinColor));
    avatarCap.visible=/ตำรวจ|นักกีฬา|กู้ภัย/.test(outfit);
    avatarBadge.visible=/ตำรวจ|กู้ภัย/.test(outfit);
    avatarVest.visible=/กู้ภัย|ช่าง/.test(outfit);
  };
  const playerOutfitAssets={
    'ชุดพลเมือง':'ArtyBentley_Hero_Complete_Animations.glb',
    'ชุดตำรวจ':'ArtyBentley_Hero_Complete_Animations.glb',
    'ชุดช่าง':'ArtyBentley_Hero_Complete_Animations.glb',
    'ชุดสตรีท':'ArtyBentley_Hero_Complete_Animations.glb',
    'ชุดนักกีฬา':'ArtyBentley_Hero_Complete_Animations.glb',
    'ชุดกู้ภัย':'ArtyBentley_Hero_Complete_Animations.glb'
  };
  let wantedLevel=0,wantedHeat=0,wantedZone=null,wantedElapsed=0,escapedElapsed=0,wantedPoliceBlips=[],wantedWorldRing=null,lastCrimeAt=0;
  const wantedRingMaterial=new THREE.MeshBasicMaterial({color:0xff2525,transparent:true,opacity:.18,depthWrite:false,side:THREE.DoubleSide});
  const wantedRingEdgeMaterial=new THREE.MeshBasicMaterial({color:0xff3838,transparent:true,opacity:.86,depthWrite:false});
  const createWantedVisuals=()=>{
    if(wantedWorldRing)return;
    const disk=new THREE.Mesh(new THREE.CircleGeometry(1,80),wantedRingMaterial);disk.rotation.x=-Math.PI/2;disk.position.y=.045;disk.renderOrder=3;scene.add(disk);
    const edge=new THREE.Mesh(new THREE.RingGeometry(.992,1.008,80),wantedRingEdgeMaterial);edge.rotation.x=-Math.PI/2;edge.position.y=.055;edge.renderOrder=4;scene.add(edge);
    wantedWorldRing={disk,edge};
  };
  const policeBlipPositions=()=>{
    if(!wantedZone)return [];
    const count=Math.min(5,2+wantedLevel),t=performance.now()*.00016;
    return Array.from({length:count},(_,i)=>{const a=t+i*Math.PI*2/count;const r=wantedZone.radius*(.68+.09*Math.sin(t*2+i));return{x:wantedZone.x+Math.cos(a)*r,z:wantedZone.z+Math.sin(a)*r,heading:a+Math.PI/2};});
  };
  const emitWantedState=escaped=>window.dispatchEvent(new CustomEvent('game-wanted-state',{detail:{level:wantedLevel,heat:wantedHeat,zone:wantedZone,police:policeBlipPositions(),escaped,disguise:Number(window.__artyDisguise?.score)||0}}));
  const raiseWanted=(reason='weapon-discharge')=>{
    const now=performance.now();lastCrimeAt=now;escapedElapsed=0;
    const previousLevel=wantedLevel;
    // Crimes accumulate heat; a single warning shot does not instantly create a full wanted star.
    const severity=reason==='weapon-discharge'?5:reason==='assault'?12:reason==='police-vehicle-collision'?100:20;
    wantedHeat=Math.min(600,wantedHeat+severity);
    wantedLevel=Math.min(6,Math.floor(wantedHeat/100));
    if(wantedLevel>0){
      if(!wantedZone)wantedZone={x:player.position.x,z:player.position.z,radius:175};
      wantedZone.radius=175+(wantedLevel-1)*72;
      wantedZone.radius=Math.max(175,wantedZone.radius);
      createWantedVisuals();
    }
    wantedElapsed=0;
    emitWantedState(false);
    if(wantedLevel>previousLevel){
      window.dispatchEvent(new CustomEvent('game-police-dispatch',{detail:{level:wantedLevel,reason,zone:{...wantedZone},heat:wantedHeat}}));
    }
  };
  const updateWanted=(dt)=>{
    if(wantedLevel<=0||!wantedZone){
      if(wantedHeat>0&&performance.now()-lastCrimeAt>7000){
        wantedHeat=Math.max(0,wantedHeat-dt*4.2);
        if(wantedHeat<=0)wantedHeat=0;
      }
      if(Math.floor(performance.now()/300)%2===0)emitWantedState(false);
      return;
    }
    const distance=Math.hypot(player.position.x-wantedZone.x,player.position.z-wantedZone.z);
    const outside=distance>wantedZone.radius;
    const quiet=performance.now()-lastCrimeAt>9500;
    if(outside&&quiet)escapedElapsed+=dt;else escapedElapsed=0;
    const escaped=escapedElapsed>4.5;
    if(escaped&&wantedElapsed<=0){
      const disguiseScore=THREE.MathUtils.clamp(Number(window.__artyDisguise?.score)||0,0,100);
      wantedHeat=Math.max(0,wantedHeat-28*(1+disguiseScore/100*1.8));
      const nextLevel=Math.min(6,Math.floor(wantedHeat/100));
      if(nextLevel!==wantedLevel){
        wantedLevel=nextLevel;
        if(wantedLevel>0&&wantedZone)wantedZone.radius=175+(wantedLevel-1)*72;
        window.dispatchEvent(new CustomEvent('game-police-dispatch',{detail:{level:wantedLevel,reason:'search-cooling',zone:wantedZone?{...wantedZone}:null,heat:wantedHeat}}));
      }
      escapedElapsed=0;wantedElapsed=3.8;
      if(wantedLevel===0){wantedZone=null;wantedHeat=0;if(wantedWorldRing){scene.remove(wantedWorldRing.disk,wantedWorldRing.edge);wantedWorldRing=null;}emitWantedState(true);return;}
    }
    wantedElapsed=Math.max(0,wantedElapsed-dt);
    if(wantedWorldRing&&wantedZone){wantedWorldRing.disk.position.set(wantedZone.x,.045,wantedZone.z);wantedWorldRing.edge.position.set(wantedZone.x,.055,wantedZone.z);wantedWorldRing.disk.scale.setScalar(wantedZone.radius);wantedWorldRing.edge.scale.setScalar(wantedZone.radius);}
    if(Math.floor(performance.now()/300)%2===0)emitWantedState(escaped);
  };
let activePlayerAvatar=null,activePlayerAvatarFile='',playerAvatarLoadToken=0,playerMixerRoot=null,activeWeaponId='unarmed',equippedWeaponVisual=null,equippedOffhandVisual=null,activeFireStyle='normal',activeMeleeStyle='normal',activeKickStyle='normal',kickCooldown=0,weaponVisualToken=0;
  const artyWeaponSaved=(()=>{try{return JSON.parse(localStorage.getItem('arty-world-weapon-progress-v1')||'{}')||{};}catch{return {};}})();
  const artyWeaponMastery=window.__artyWeaponMastery||(window.__artyWeaponMastery={reload:0,handling:0,accuracy:0,oneHand:0,twoHand:0,stability:0,weaponXP:{},...(artyWeaponSaved.mastery||{})});
  const artyWeaponBuilds=window.__artyWeaponBuilds||(window.__artyWeaponBuilds=artyWeaponSaved.builds||{});
  const saveArtyWeaponProgress=()=>{try{localStorage.setItem('arty-world-weapon-progress-v1',JSON.stringify({mastery:artyWeaponMastery,builds:artyWeaponBuilds}));}catch(error){console.warn('[ArtyWorld] Weapon progress could not be saved:',error);}};
  const artyWeaponStats=id=>{
    const build=artyWeaponBuilds[id]||{},mastery=Number(artyWeaponMastery.weaponXP?.[id]||0);
    const skill=(key)=>THREE.MathUtils.clamp(Number(artyWeaponMastery[key]||0)/100,0,1);
    const baseCapacity=({colt:7,deagle:7,eagle:7,glock17:17,revolver38:6,uzi:25,mini_uzi:20,mp5:30,ak47:30,m4a1:30,m16:30,shotgun:8,combat_shotgun:8,sniper:5})[id]||12;
    return {capacity:Math.max(1,Math.round((baseCapacity+Number(build.extraCapacity||0))*(1+skill('handling')*.12))),
      damage:Math.max(.5,1+Number(build.damageLevel||0)*.08+mastery/2500),
      reloadMultiplier:1-skill('reload')*.35,
      drawMultiplier:1-skill('handling')*.3,
      accuracy:THREE.MathUtils.clamp(.12-skill('accuracy')*.085-skill('stability')*.025-(build.scope? .018:0),.008,.12),
      recoil:Math.max(.22,1-skill('stability')*.58-skill('twoHand')*.18-(activeFireStyle==='dual'?skill('oneHand')*.12:0)),
      scope:!!build.scope,build};
  };
  const awardWeaponPractice=(id,kind)=>{
    if(!id||id==='unarmed')return;
    artyWeaponMastery.weaponXP=artyWeaponMastery.weaponXP||{};
    artyWeaponMastery.weaponXP[id]=Math.min(10000,Number(artyWeaponMastery.weaponXP[id]||0)+1);
    const gain=kind==='reload'?'reload':kind==='draw'?'handling':kind==='fire'?'accuracy':null;
    if(gain)artyWeaponMastery[gain]=THREE.MathUtils.clamp(Number(artyWeaponMastery[gain]||0)+(gain==='reload'?.28:gain==='handling'?.22:.2),0,100);
    if(kind==='fire'&&activeFireStyle==='dual')artyWeaponMastery.oneHand=THREE.MathUtils.clamp(Number(artyWeaponMastery.oneHand||0)+.16,0,100);
    if(kind==='fire'&&activeFireStyle!=='dual')artyWeaponMastery.twoHand=THREE.MathUtils.clamp(Number(artyWeaponMastery.twoHand||0)+.16,0,100);
    if(kind==='fire')artyWeaponMastery.stability=THREE.MathUtils.clamp(Number(artyWeaponMastery.stability||0)+.12,0,100);
    saveArtyWeaponProgress();
  };
  const publishWeaponProgress=(id,kind)=>{
    const state=artyWeaponStats(id);
    window.__artyWeaponRuntime={weapon:id,kind,...state,mastery:{...artyWeaponMastery},timestamp:Date.now()};
    window.dispatchEvent(new CustomEvent('game-weapon-runtime-stats',{detail:window.__artyWeaponRuntime}));
  };
  const onWeaponCustomization=e=>{
    const d=e.detail||{},id=String(d.weapon||activeWeaponId||'unarmed');
    if(id==='unarmed')return;
    const prior=artyWeaponBuilds[id]||{};
    artyWeaponBuilds[id]={...prior,...d.upgrades,scope:d.upgrades?.scope??prior.scope,optic:d.upgrades?.optic??prior.optic,grip:d.upgrades?.grip??prior.grip,barrel:d.upgrades?.barrel??prior.barrel,stock:d.upgrades?.stock??prior.stock,magazine:d.upgrades?.magazine??prior.magazine};
    if(id===activeWeaponId)equipWeaponVisual(id);
    saveArtyWeaponProgress();publishWeaponProgress(id,'customization');
  };
  const onWeaponMastery=e=>{
    const d=e.detail||{},key=String(d.skill||''),allowed=['reload','handling','accuracy','oneHand','twoHand','stability'];
    if(!allowed.includes(key))return;
    artyWeaponMastery[key]=THREE.MathUtils.clamp(Number(d.value??(artyWeaponMastery[key]||0)),0,100);
    if(d.weapon){artyWeaponMastery.weaponXP=artyWeaponMastery.weaponXP||{};artyWeaponMastery.weaponXP[d.weapon]=Math.max(0,Number(d.xp??(artyWeaponMastery.weaponXP[d.weapon]||0)));}
    saveArtyWeaponProgress();publishWeaponProgress(activeWeaponId,'mastery');
  };
  window.addEventListener('game-weapon-customize',onWeaponCustomization);
  window.addEventListener('game-weapon-mastery',onWeaponMastery);
  const equipWeaponVisual=id=>{
    if(!activePlayerAvatar)return;
    const weaponToken=++weaponVisualToken;
    if(equippedOffhandVisual){equippedOffhandVisual.parent?.remove(equippedOffhandVisual);equippedOffhandVisual=null;}
    if(equippedWeaponVisual){equippedWeaponVisual.parent?.remove(equippedWeaponVisual);equippedWeaponVisual.traverse(n=>{n.geometry?.dispose?.();if(n.material){(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>m.dispose?.());}});equippedWeaponVisual=null;}
    if(!id||id==='unarmed')return;
    const group=new THREE.Group();group.name='ArtyEquippedWeapon_'+id;
    const dark=new THREE.MeshStandardMaterial({color:0x20262b,metalness:.72,roughness:.32});
    const steel=new THREE.MeshStandardMaterial({color:0x89949a,metalness:.88,roughness:.24});
    const grip=new THREE.MeshStandardMaterial({color:0x35302b,metalness:.12,roughness:.78});
    const wood=new THREE.MeshStandardMaterial({color:0x875a35,metalness:.08,roughness:.72});
    const part=(geometry,material,x,y,z)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;};
    // Distinct, non-functional game-prop silhouettes. Each item is a separate 3D mesh
    // assembly with its own proportions and visible parts (not a generic gun placeholder).
    const cyl=(r1,r2,len,material,x,y,z,segments=16)=>{const m=part(new THREE.CylinderGeometry(r1,r2,len,segments),material,x,y,z);m.rotation.x=Math.PI/2;return m;};
    const box=(sx,sy,sz,material,x,y,z)=>part(new THREE.BoxGeometry(sx,sy,sz),material,x,y,z);
    const blade=(length,width,material)=>{const shape=new THREE.Shape();shape.moveTo(-width*.16,-length*.5);shape.lineTo(width*.16,-length*.5);shape.lineTo(width*.5,length*.36);shape.lineTo(0,length*.5);shape.lineTo(-width*.5,length*.36);shape.closePath();const geo=new THREE.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.006,bevelThickness:.006});return part(geo,material,0,0,0);};
    if(id==='bat'||id==='plank'){
      const barrel=part(new THREE.CylinderGeometry(.052,.028,.88,20),wood,0,0,0);barrel.rotation.x=Math.PI/2;
      const gripMesh=part(new THREE.CylinderGeometry(.026,.026,.2,14),grip,0,0,-.52);gripMesh.rotation.x=Math.PI/2;
      if(id==='bat')part(new THREE.TorusGeometry(.034,.008,6,16),steel,0,0,-.39);
    }else if(id==='folding_chair'){
      const frame=new THREE.MeshStandardMaterial({color:0x68747a,metalness:.78,roughness:.32});
      box(.42,.055,.42,wood,0,.02,0);box(.42,.42,.055,wood,0,.25,-.18);
      for(const x of [-.17,.17])for(const z of [-.16,.16]){const leg=part(new THREE.CylinderGeometry(.012,.016,.52,8),frame,x,-.24,z);leg.rotation.z=x*.55;}
      box(.04,.48,.035,frame,-.18,.02,-.17);box(.04,.48,.035,frame,.18,.02,-.17);
    }else if(id==='bottle'){
      const glass=new THREE.MeshPhysicalMaterial({color:0x477b61,roughness:.16,metalness:.05,transmission:.35,transparent:true,opacity:.88});
      part(new THREE.CylinderGeometry(.075,.095,.27,16),glass,0,0,0);
      part(new THREE.CylinderGeometry(.032,.042,.1,12),glass,0,.18,0);
      part(new THREE.CylinderGeometry(.035,.035,.035,12),grip,0,.245,0);
    }else if(id==='rock'){
      const stone=new THREE.MeshStandardMaterial({color:0x777b77,roughness:.95});
      const rock=part(new THREE.DodecahedronGeometry(.16,1),stone,0,0,0);rock.scale.set(1.15,.78,.92);
    }else if(id==='knife'||id==='katana'||id==='samurai_sword'){
      const isSamuraiSword=id==='katana'||id==='samurai_sword';
      const len=isSamuraiSword?1.02:.48,wid=isSamuraiSword?.095:.13;
      const b=blade(len,wid,steel);b.rotation.x=-Math.PI/2;b.position.z=.02;
      const h=cyl(.035,.035,isSamuraiSword?.24:.17,grip,0,0,-len*.53);h.position.z=-len*.53;
      box(isSamuraiSword?.18:.16,.025,.035,steel,0,0,-len*.42);
      if(isSamuraiSword){
        // Distinct wrapped handle and circular guard for the samurai-style game prop.
        part(new THREE.TorusGeometry(.085,.012,8,20),steel,0,0,-len*.42);
        for(let n=0;n<7;n++)box(.07,.012,.014,n%2?grip:wood,0,-.045+n*.014,-len*.55);
      }
    }else if(id==='knuckles'){
      for(let n=0;n<4;n++)part(new THREE.TorusGeometry(.045,.018,8,18),steel,-.12+n*.08,.025,0);
      box(.38,.08,.045,steel,0,-.055,0);
    }else if(id==='grenade'||id==='flashbang'||id==='molotov'||id==='bottle_bomb'){
      if(id==='molotov'||id==='bottle_bomb'){
        part(new THREE.CylinderGeometry(.09,.13,.36,18),new THREE.MeshStandardMaterial({color:0x5b8750,roughness:.45}),0,0,0);
        part(new THREE.CylinderGeometry(.035,.045,.13,12),grip,0,.22,0);
        part(new THREE.CylinderGeometry(.045,.045,.045,12),wood,0,.3,0);
        const rag=part(new THREE.ConeGeometry(.045,.16,10),new THREE.MeshStandardMaterial({color:0xc66a29,roughness:.8}),0,.39,0);rag.rotation.z=Math.PI;
      }else{
        const matBody=id==='grenade'?new THREE.MeshStandardMaterial({color:0x52634a,roughness:.82}):new THREE.MeshStandardMaterial({color:0x9ca9ad,metalness:.62,roughness:.34});
        part(new THREE.SphereGeometry(.115,16,12),matBody,0,0,0);
        for(let n=-2;n<=2;n++)box(.205,.018,.018,matBody,0,n*.035,0);
        box(.075,.09,.07,steel,0,.14,0);box(.055,.13,.055,grip,0,.23,0);
      }
    }else{
      const pistol=['colt','glock17','revolver38','eagle','deagle'].includes(id);
      const smg=['uzi','mp5','mini_uzi'].includes(id);
      const shotgun=['shotgun','combat_shotgun'].includes(id);
      const sniper=id==='sniper',launcher=id==='rpg',heavy=id==='minigun';
      const rifle=['ak47','m4a1','m16'].includes(id);
      const length=launcher?1.12:heavy?1.02:sniper?1.08:shotgun?.88:rifle?.92:smg?(id==='mini_uzi'?.46:.58):(id==='deagle'?.49:.43);
      const bodyMat=id==='ak47'?wood:dark;
      box(length,.13,.14,bodyMat,0,0,0);
      if(pistol){
        box(id==='deagle'?.39:.34,.105,.105,id==='deagle'?steel:dark,.035,.035,0);
        box(.14,.22,.105,id==='colt'?steel:dark,-.04,-.13,0).rotation.z=-.16;
        if(id==='deagle'){box(.27,.13,.12,steel,.02,.085,0);box(.045,.035,.13,dark,.18,.11,0);box(.07,.025,.045,steel,.12,.14,0);}
        box(.035,.17,.04,grip,.035,-.145,.015);
        cyl(.018,.018,id==='revolver38'?.18:.24,steel,.22,.045,0,12);
        if(id==='revolver38'){
          part(new THREE.CylinderGeometry(.075,.075,.13,12),steel,.02,.01,-.035);
          for(let n=0;n<6;n++){const a=n*Math.PI/3;part(new THREE.CircleGeometry(.014,10),dark,.02+Math.cos(a)*.045,.01+Math.sin(a)*.045,.04);}
        }else{
          box(.075,.16,.075,grip,-.015,-.17,.02);
          box(.13,.025,.055,steel,.07,.105,0);
        }
        box(.11,.025,.04,steel,.23,.08,0);
      }else if(launcher){
        cyl(.09,.09,1.02,steel,.04,.02,0,20);box(.22,.16,.18,grip,-.27,-.13,0);box(.12,.16,.16,dark,.26,-.08,0);cyl(.12,.12,.12,dark,.57,.02,0,20);
      }else if(heavy){
        box(.34,.19,.18,dark,-.25,-.02,0);box(.22,.22,.16,grip,-.18,-.18,0);
        for(let n=0;n<6;n++){const a=n*Math.PI/3;const m=part(new THREE.CylinderGeometry(.022,.022,.72,10),steel,.25+Math.cos(a)*.065,.02+Math.sin(a)*.065,0);m.rotation.x=Math.PI/2;}
        box(.18,.08,.12,dark,-.43,.02,0);
      }else{
        const barrelLen=sniper?.82:shotgun?.7:rifle?.65:smg?.34:.48;
        cyl(.022,.022,barrelLen,steel,length*.5,.015,0,14);
        box(.18,.18,.13,grip,-.13,-.13,0).rotation.z=-.12;
        if(sniper){box(.34,.08,.09,dark,.04,.14,0);cyl(.045,.045,.22,steel,.04,.23,0,12);box(.13,.13,.12,grip,-.39,0,0);}
        else if(shotgun){cyl(.045,.045,.68,wood,.08,-.105,.055);box(.12,.08,.12,grip,-.32,-.03,0);if(id==='combat_shotgun')box(.12,.2,.08,dark,.12,-.19,0);}
        else if(smg){box(.11,.21,.09,grip,.03,-.17,0);box(.16,.06,.12,dark,-.25,.05,0);if(id==='uzi'||id==='mini_uzi')box(.08,.22,.07,dark,.08,-.2,.035);}
        else{
          box(.25,.12,.14,id==='ak47'?wood:grip,-.35,-.015,0);
          box(.12,.24,.1,dark,-.02,-.19,.02);
          box(.22,.16,.12,grip,.02,.0,.08);
          box(.16,.025,.08,steel,.05,.105,0);
          if(id==='m16'||id==='m4a1')box(.28,.07,.12,dark,.12,.095,0);
          if(id==='ak47')box(.16,.14,.12,wood,-.02,-.18,0);
        }
      }
      box(.055,.04,.05,steel,-.04,.1,.02);
    }
    group.scale.setScalar(['bat','plank','folding_chair'].includes(id)?.82:.72);
    // Resolve hand bones across Mixamo, MakeHuman and common GLTF naming styles.
    // Exact-name lookups are fastest; normalized traversal is the safe fallback.
    const resolveHandBone=side=>{
      const exact=side==='right'
        ?['mixamorig:RightHand','RightHand','hand_r','Hand_R','rightHand','Hand.R']
        :['mixamorig:LeftHand','LeftHand','hand_l','Hand_L','leftHand','Hand.L'];
      for(const name of exact){const found=activePlayerAvatar.getObjectByName(name);if(found?.isBone)return found;}
      let match=null;
      activePlayerAvatar.traverse(node=>{
        if(match||!node.isBone)return;
        const name=String(node.name||'').toLowerCase().replace(/[^a-z0-9]/g,'');
        const isHand=/hand/.test(name)&&!/(thumb|index|middle|ring|pinky|finger)/.test(name);
        const isSide=side==='right'?/(right|r$|mixamorig.*righthand)/.test(name):/(left|l$|mixamorig.*lefthand)/.test(name);
        if(isHand&&isSide)match=node;
      });
      return match;
    };
    const hand=resolveHandBone('right');
    const target=hand||activePlayerAvatar;
    target.add(group);
    group.position.set(hand?.isBone?0:-.27,hand?.isBone?0:1.0,hand?.isBone?0:.16);
    group.rotation.set(0,Math.PI,Math.PI/2);
    equippedWeaponVisual=group;
    group.userData.handAttachment=hand?'right-hand-bone':'avatar-root-fallback';
    const twoHandWeaponIds=['uzi','mini_uzi','mp5','ak47','m4a1','m16','shotgun','combat_shotgun','sniper','rpg','minigun'];
    const dualPistolIds=['colt','glock17','revolver38','eagle','deagle'];
    const publishAttachmentState=(visual,offhand)=>{
      const needsSupportHand=twoHandWeaponIds.includes(id);
      const leftHand=(activeFireStyle==='dual'||needsSupportHand)?resolveHandBone('left'):null;
      const offhandIsAttached=!!(offhand?.parent&&leftHand&&offhand.parent===leftHand);
      const state={
        weapon:id,
        weaponClass:needsSupportHand?'two-hand-support':(dualPistolIds.includes(id)?'one-hand-pistol':'other'),
        style:activeFireStyle,
        mainHand:hand?.isBone?'right-hand-bone':'avatar-root-fallback',
        mainHandBone:hand?.name||null,
        supportHand:needsSupportHand?(leftHand?'left-hand-bone-available':'left-hand-bone-unavailable'):'not-required',
        supportHandBone:needsSupportHand?(leftHand?.name||null):null,
        supportHandAttached:false,
        supportHandStatus:needsSupportHand?(leftHand?'awaiting-authored-grip-transform':'missing-left-hand-bone'):'not-required',
        offhand:offhandIsAttached?'left-hand-bone':(activeFireStyle==='dual'?'left-hand-unavailable':'not-required'),
        offhandBone:leftHand?.name||null,
        offhandAttached:offhandIsAttached,
        model:visual?.name||group.name,
        timestamp:Date.now()
      };
      window.__artyWeaponAttachmentDiagnostics=state;
      window.dispatchEvent(new CustomEvent('game-weapon-attachment-ready',{detail:state}));
    };
    const attachDualVisual=visual=>{
      // Remove the previous offhand before replacing the placeholder with the final GLB.
      if(equippedOffhandVisual){
        equippedOffhandVisual.parent?.remove(equippedOffhandVisual);
        equippedOffhandVisual=null;
      }
      if(activeFireStyle!=='dual'||!dualPistolIds.includes(id)){
        publishAttachmentState(visual,null);
        return;
      }
      const left=resolveHandBone('left');
      if(left){
        equippedOffhandVisual=visual.clone(true);
        equippedOffhandVisual.name='ArtyDualWieldOffhand_'+id;
        left.add(equippedOffhandVisual);
        equippedOffhandVisual.position.set(0,0,0);
        equippedOffhandVisual.rotation.set(0,Math.PI,-Math.PI/2);
      }
      publishAttachmentState(visual,equippedOffhandVisual);
    };
    const applyWeaponAttachmentMeshes=(root,weaponId)=>{
      const build=artyWeaponBuilds[weaponId]||{};
      if(build.scope||build.optic){
        const optic=new THREE.Group();optic.name='ArtyWeaponOptic_'+weaponId;
        const body=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.19,12),dark);body.rotation.x=Math.PI/2;optic.add(body);
        const lens=new THREE.Mesh(new THREE.CircleGeometry(.031,16),new THREE.MeshBasicMaterial({color:0x65b9d9,transparent:true,opacity:.72,metalness:.2}));
        lens.position.z=-.096;optic.add(lens);
        const mount=new THREE.Mesh(new THREE.BoxGeometry(.11,.035,.055),steel);mount.position.y=-.045;optic.add(mount);
        optic.position.set(0,.105,-.035);root.add(optic);
      }
      if(build.grip){
        const gripAddon=new THREE.Mesh(new THREE.BoxGeometry(.07,.12,.075),grip);gripAddon.name='ArtyWeaponGrip_'+weaponId;gripAddon.position.set(0,-.08,.08);root.add(gripAddon);
      }
      if(build.barrel){
        const barrelAddon=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.14,10),steel);barrelAddon.name='ArtyWeaponBarrel_'+weaponId;barrelAddon.rotation.x=Math.PI/2;barrelAddon.position.z=-.25;root.add(barrelAddon);
      }
      root.userData.artyWeaponBuild={...build};
    };
    attachDualVisual(group);
    applyWeaponAttachmentMeshes(group,id);
    // Prefer real CC0 GLB assets when a matching model exists; the custom mesh above
    // remains a safe immediate fallback for unsupported variants such as Molotov/katana.
    const weaponAssetById={
      colt:'pistol.glb',glock17:'pistol.glb',eagle:'pistol.glb',deagle:'pistol.glb',revolver38:'revolver.glb',
      uzi:'uzi.glb',mini_uzi:'uzi-long.glb',mp5:'submachinegun.glb',
      ak47:'assault-rifle-a.glb',m4a1:'assault-rifle-b.glb',m16:'assault-rifle-a.glb',
      shotgun:'shotgun.glb',combat_shotgun:'combat-shotgun.glb',sniper:'sniper-rifle.glb',
      rpg:'rocket-launcher.glb',grenade:'grenade.glb',flashbang:'flashbang.glb',knife:'knife.glb',
      minigun:'machinegun.glb'
    };
    const assetFile=weaponAssetById[id];
    if(assetFile)loadModel('weapons/'+assetFile).then(asset=>{
      if(!asset||weaponToken!==weaponVisualToken||activeWeaponId!==id)return;
      const visual=cloneSkinnedModel(asset);visual.name='ArtyCC0Weapon_'+id;
      const bounds=new THREE.Box3().setFromObject(visual),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      const targetLength=['ak47','m4a1','m16','shotgun','combat_shotgun','sniper','rpg','minigun'].includes(id)?.78:.48;
      const factor=targetLength/Math.max(size.x,size.y,size.z,.001);
      visual.scale.setScalar(factor);visual.position.copy(center).multiplyScalar(-factor);
      visual.rotation.set(0,Math.PI,Math.PI/2);
      target.remove(group);group.traverse(n=>{n.geometry?.dispose?.();if(n.material)(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>m.dispose?.());});
      target.add(visual);visual.position.add(new THREE.Vector3(hand?.isBone?0:-.27,hand?.isBone?0:1.0,hand?.isBone?0:.16));
      equippedWeaponVisual=visual;attachDualVisual(visual);applyWeaponAttachmentMeshes(visual,id);
    }).catch(error=>console.warn('[ArtyWorld] Optional CC0 weapon model unavailable:',assetFile,error));
  };
  // Cosmetic-only weapon presentation: short-lived flash, smoke, casing, magazine and impact particles.
  // These are game VFX meshes; they do not simulate real firearm internals or ballistic behavior.
  const artyWeaponFx=[];
  const addWeaponFx=(mesh,life,velocity=new THREE.Vector3())=>{
    mesh.userData.artyFxLife=life;mesh.userData.artyFxMax=life;mesh.userData.artyFxVelocity=velocity;
    scene.add(mesh);artyWeaponFx.push(mesh);return mesh;
  };
  const updateArtyWeaponFx=dt=>{
    for(let i=artyWeaponFx.length-1;i>=0;i--){
      const mesh=artyWeaponFx[i];mesh.userData.artyFxLife-=dt;
      mesh.position.addScaledVector(mesh.userData.artyFxVelocity,dt);
      mesh.userData.artyFxVelocity.y-=.9*dt;
      mesh.rotation.x+=dt*3.2;mesh.rotation.y+=dt*2.1;
      const t=THREE.MathUtils.clamp(mesh.userData.artyFxLife/mesh.userData.artyFxMax,0,1);
      if(mesh.material){mesh.material.transparent=true;mesh.material.opacity=t;}
      if(mesh.userData.artyFxLife<=0){
        if(mesh.userData.artyFxExplode){const landing=mesh.userData.artyFxLanding?.clone()||mesh.position.clone();spawnWeaponExplosionFx(landing);}
        if(mesh.userData.artyFxExpand){const scale=1+(1-t)*2.8;mesh.scale.setScalar(scale);}
        scene.remove(mesh);mesh.geometry?.dispose?.();mesh.material?.dispose?.();artyWeaponFx.splice(i,1);
      }
    }
  };
  const spawnWeaponMuzzleFx=weapon=>{
    const origin=player.position.clone();origin.y+=1.32;
    const forward=new THREE.Vector3(Math.sin(playerYaw),0,Math.cos(playerYaw));
    origin.addScaledVector(forward,.72);
    const flash=new THREE.Mesh(new THREE.SphereGeometry(.095,10,8),new THREE.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:.95}));
    flash.position.copy(origin);flash.scale.set(1.7,.65,.65);addWeaponFx(flash,.075,forward.clone().multiplyScalar(.25));
    const smokeMat=new THREE.MeshBasicMaterial({color:0x777d82,transparent:true,opacity:.24,depthWrite:false});
    for(let n=0;n<3;n++){
      const puff=new THREE.Mesh(new THREE.SphereGeometry(.045+n*.012,8,7),smokeMat.clone());
      puff.position.copy(origin).add(new THREE.Vector3((Math.random()-.5)*.1,.02+n*.025,(Math.random()-.5)*.1));
      addWeaponFx(puff,.42+n*.1,forward.clone().multiplyScalar(.16).add(new THREE.Vector3((Math.random()-.5)*.18,.18+Math.random()*.1,(Math.random()-.5)*.18)));
    }
    const casing=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.045,8),new THREE.MeshStandardMaterial({color:0xc99a45,metalness:.82,roughness:.28}));
    casing.position.copy(origin).add(new THREE.Vector3(.13,.015,0));casing.rotation.z=Math.PI/2;
    addWeaponFx(casing,.9,new THREE.Vector3(.65+Math.random()*.25,.9+Math.random()*.3,-.18));
  };
  const spawnWeaponReloadFx=weapon=>{
    const handgun=['colt','deagle','eagle','glock17'].includes(weapon);
    const revolver=weapon==='revolver38';
    const smg=['uzi','mini_uzi','mp5'].includes(weapon);
    const rifle=['ak47','m4a1','m16','sniper','minigun'].includes(weapon);
    const shotgun=['shotgun','combat_shotgun'].includes(weapon);
    const dimensions=handgun?[.065,.145,.045]:smg?[.085,.205,.055]:rifle?[.095,.245,.065]:shotgun?[.07,.27,.07]:[.075,.19,.055];
    const magGeometry=revolver?new THREE.CylinderGeometry(.052,.052,.045,12):new THREE.BoxGeometry(...dimensions);
    const magMaterial=new THREE.MeshStandardMaterial({color:weapon==='ak47'?0x514331:0x252b30,metalness:.48,roughness:.5});
    const mag=new THREE.Mesh(magGeometry,magMaterial);
    mag.position.copy(player.position);mag.position.y+=.92;mag.position.x+=Math.cos(playerYaw)*.2;
    if(weapon==='ak47')mag.rotation.z=-.28;
    else if(shotgun)mag.rotation.z=.12;
    else mag.rotation.z=-.18;
    addWeaponFx(mag,.62,new THREE.Vector3(.08,-.42,.04));
    const feedPart=new THREE.Mesh(new THREE.BoxGeometry(.045,.018,.035),new THREE.MeshStandardMaterial({color:0xb5b9bb,metalness:.8,roughness:.28}));
    feedPart.position.copy(player.position);feedPart.y+=1.05;addWeaponFx(feedPart,.22,new THREE.Vector3(0,.06,0));
    window.dispatchEvent(new CustomEvent('game-weapon-magazine-visual',{detail:{weapon,magazineStyle:revolver?'revolver-cylinder':shotgun?'shotgun-shells':handgun?'pistol-magazine':smg?'smg-magazine':rifle?'rifle-magazine':'weapon-magazine',cosmeticOnly:true}}));
  };
  const spawnWeaponImpactFx=(point,normal,kind='concrete')=>{
    const tint=kind==='glass'?0xa9e7f4:kind==='metal'?0xffc46b:kind==='road'||kind==='concrete'?0xb5a99a:0x9caa91;
    for(let n=0;n<(kind==='glass'?7:5);n++){
      const shard=new THREE.Mesh(new THREE.TetrahedronGeometry(kind==='glass'?.025:.018,0),new THREE.MeshBasicMaterial({color:tint,transparent:true,opacity:.9}));
      shard.position.copy(point);addWeaponFx(shard,.35+Math.random()*.25,normal.clone().multiplyScalar(.5+Math.random()*.7).add(new THREE.Vector3((Math.random()-.5)*.7,.25+Math.random()*.45,(Math.random()-.5)*.7)));
    }
    const dust=new THREE.Mesh(new THREE.SphereGeometry(.07,8,7),new THREE.MeshBasicMaterial({color:kind==='glass'?0xc9f4ff:0x888078,transparent:true,opacity:.3,depthWrite:false}));
    dust.position.copy(point);dust.scale.set(1,.35,1);addWeaponFx(dust,.5,normal.clone().multiplyScalar(.12).add(new THREE.Vector3(0,.1,0)));
    window.dispatchEvent(new CustomEvent('game-weapon-impact-fx',{detail:{surface:kind,position:point.toArray(),normal:normal.toArray()}}));
  };
  const spawnWeaponExplosionFx=position=>{
    const core=new THREE.Mesh(new THREE.SphereGeometry(.18,12,10),new THREE.MeshBasicMaterial({color:0xffa34d,transparent:true,opacity:.8}));
    core.position.copy(position);core.userData.artyFxExpand=true;addWeaponFx(core,.32,new THREE.Vector3(0,.18,0));
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.24,.025,6,18),new THREE.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:.8}));
    ring.position.copy(position);ring.rotation.x=Math.PI/2;ring.userData.artyFxExpand=true;addWeaponFx(ring,.42,new THREE.Vector3(0,.08,0));
    for(let n=0;n<9;n++){
      const smoke=new THREE.Mesh(new THREE.SphereGeometry(.11+Math.random()*.07,8,7),new THREE.MeshBasicMaterial({color:0x55595c,transparent:true,opacity:.42,depthWrite:false}));
      smoke.position.copy(position).add(new THREE.Vector3((Math.random()-.5)*.35,.12+Math.random()*.22,(Math.random()-.5)*.35));
      addWeaponFx(smoke,1.5+Math.random()*.7,new THREE.Vector3((Math.random()-.5)*.3,.42+Math.random()*.3,(Math.random()-.5)*.3));
    }
    for(let n=0;n<12;n++){
      const spark=new THREE.Mesh(new THREE.SphereGeometry(.018,6,5),new THREE.MeshBasicMaterial({color:0xffb15c}));
      spark.position.copy(position);addWeaponFx(spark,.3+Math.random()*.2,new THREE.Vector3((Math.random()-.5)*2,.3+Math.random()*1.4,(Math.random()-.5)*2));
    }
    window.dispatchEvent(new CustomEvent('game-weapon-explosion-fx',{detail:{position:position.toArray(),smoke:true,cosmeticOnly:true}}));
  };
  const spawnWeaponThrowFx=weapon=>{
    const direction=new THREE.Vector3(Math.sin(playerYaw),0,Math.cos(playerYaw));
    const prop=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),new THREE.MeshStandardMaterial({color:weapon==='molotov'||weapon==='bottle'?'#477b61':'#59624e',metalness:.25,roughness:.55}));
    const landing=player.position.clone().addScaledVector(direction,3.2);landing.y+=.12;
    prop.position.copy(player.position);prop.position.y+=1.1;
    prop.userData.artyFxLife=.58;prop.userData.artyFxMax=.58;prop.userData.artyFxVelocity=direction.clone().multiplyScalar(4.2).add(new THREE.Vector3(0,2.1,0));prop.userData.artyFxLanding=landing;prop.userData.artyFxExplode=true;
    scene.add(prop);artyWeaponFx.push(prop);
  };
  const traceWeaponImpactFx=(spread=.06)=>{
    const aimSpread=keys.ActionAim?spread*.38:spread;
    const yawOffset=(Math.random()-.5)*aimSpread;
    const pitchOffset=(Math.random()-.5)*aimSpread*.65;
    const direction=new THREE.Vector3(Math.sin(playerYaw+yawOffset),pitchOffset,Math.cos(playerYaw+yawOffset)).normalize();
    const origin=player.position.clone();origin.y+=1.35;origin.addScaledVector(direction,.35);
    const ray=new THREE.Raycaster(origin,direction,0,65);
    const hits=ray.intersectObjects(scene.children,true);
    const hit=hits.find(item=>item.object?.isMesh&&!activePlayerAvatar?.getObjectById(item.object.id)&&!player.getObjectById(item.object.id));
    if(!hit)return;
    const node=hit.object,name=((node.name||'')+' '+(Array.isArray(node.material)?node.material.map(m=>m?.name||'').join(' '):node.material?.name||'')).toLowerCase();
    const surface=/glass|window/.test(name)?'glass':/metal|steel|iron/.test(name)?'metal':/road|asphalt|street/.test(name)?'road':/concrete|cement|wall|brick|stone/.test(name)?'concrete':'surface';
    spawnWeaponImpactFx(hit.point,hit.face?.normal?.clone().transformDirection(node.matrixWorld)||new THREE.Vector3(0,1,0),surface);
  };
  const applyImportedAvatarProfile=(avatar,profile={})=>{
    if(!avatar||!profile)return;
    avatar.traverse(node=>{
      if(!node.isMesh)return;
      const materials=Array.isArray(node.material)?node.material:[node.material];
      for(const material of materials){
        if(!material?.color)continue;
        const label=((node.name||'')+' '+(material.name||'')).toLowerCase();
        if(/skin|face|hand|body_skin|head_skin/.test(label)){
          if(Number.isFinite(Number(profile.skinColor)))material.color.setHex(Number(profile.skinColor));
        }else if(/hair|brow|mint/.test(label)){
          if(Number.isFinite(Number(profile.hairColor)))material.color.setHex(Number(profile.hairColor));
        }else if(!/eye|teeth|mouth|glass|lens|gold|pants|trouser|shoe|sole|black|white/.test(label)&&Number.isFinite(Number(profile.outfitColor))){
          // Generic material names are common in CC0 exports: tint all non-skin outfit meshes.
          material.color.setHex(Number(profile.outfitColor));
        }
        material.needsUpdate=true;
      }
    });
  };
  // Fine wearable details follow the actual skeleton, so tattoos and jewelry stay attached
  // during locomotion, aiming and motorcycle riding rather than floating beside the rig.
  const applyRiggedAvatarDetails=avatar=>{
    if(!avatar||avatar.userData.artyDetailLayer)return;
    const layer=new THREE.Group();layer.name='ArtyAvatarDetailLayer';avatar.add(layer);
    const bones=[];avatar.traverse(node=>{if(node.isBone)bones.push(node);});
    const findBone=pattern=>bones.find(node=>pattern.test((node.name||'').toLowerCase()));
    const head=findBone(/head|headtop/),neck=findBone(/neck/),chest=findBone(/chest|spine2|upperchest/),spine=findBone(/spine1|spine|hips|pelvis/);
    const leftUpper=findBone(/left.*(upperarm|arm)|upperarm_l|armupper_l/),rightUpper=findBone(/right.*(upperarm|arm)|upperarm_r|armupper_r/);
    const gold=new THREE.MeshStandardMaterial({color:0xd6b15d,metalness:.94,roughness:.2});
    const ink=new THREE.MeshStandardMaterial({color:0x233b40,roughness:.9,transparent:true,opacity:.8,depthWrite:false});
    const vein=new THREE.MeshStandardMaterial({color:0x98645f,roughness:.88,transparent:true,opacity:.48,depthWrite:false});
    const hairMat=new THREE.MeshPhysicalMaterial({color:0x58c6bd,roughness:.34,metalness:.02,clearcoat:.28,clearcoatRoughness:.3});
    const hairLight=new THREE.MeshStandardMaterial({color:0x83ddd1,roughness:.4});
    const jacketMat=new THREE.MeshStandardMaterial({color:0x111518,roughness:.76});
    const trimMat=new THREE.MeshStandardMaterial({color:0x323a3d,roughness:.62,metalness:.12});
    // Give named source materials a coherent custom hero palette while preserving their PBR maps.
    avatar.traverse(node=>{
      if(!node.isMesh)return;
      const mats=Array.isArray(node.material)?node.material:[node.material];
      for(const material of mats){
        if(!material?.color)continue;
        const label=((node.name||'')+' '+(material.name||'')).toLowerCase();
        if(/hair|hairstyle|headhair|fine scalp roots/.test(label)){material.color.setHex(0x58c6bd);if('roughness' in material)material.roughness=.38;}
        else if(/jacket|coat|outerwear|hoodie|original top/.test(label)){material.color.setHex(0x111518);if('roughness' in material)material.roughness=.78;}
        else if(/undershirt|t.?shirt|tee/.test(label)){material.color.setHex(0xe8e8e2);}
        else if(/trouser|pants|cargo|original bottom/.test(label)){material.color.setHex(0x24282c);}
        else if(/sneaker|shoe|trainer|shoes01/.test(label)){material.color.setHex(0xe9e9e4);}
        else if(/accessory body/.test(label)){material.color.setHex(0x171b1d);}
        else if(/skin|face|hand|body_skin|head_skin/.test(label)){
          if('roughness' in material)material.roughness=.68;
          if('metalness' in material)material.metalness=0;
          if('envMapIntensity' in material)material.envMapIntensity=mobile?.55:.78;
          if(material.normalMap&&material.normalScale)material.normalScale.set(.72,.72);
        }else if(/eye|iris|cornea/.test(label)){
          if('roughness' in material)material.roughness=.2;
          if('metalness' in material)material.metalness=0;
        }else if(/hair|hairstyle|headhair/.test(label)){
          if('roughness' in material)material.roughness=.34;
          if('metalness' in material)material.metalness=0;
          if('envMapIntensity' in material)material.envMapIntensity=mobile?.48:.72;
        }else if(/jacket|coat|outerwear|hoodie|trouser|pants|cargo/.test(label)){
          if('roughness' in material)material.roughness=Math.max(material.roughness??.76,.76);
          if('metalness' in material)material.metalness=0;
          if(material.normalMap&&material.normalScale)material.normalScale.set(1,1);
        }
        if(material.aoMap&&'aoMapIntensity' in material)material.aoMapIntensity=1.12;
      }
    });
    // Keep the authored Arty Bentley hairstyle when the GLB already contains hair meshes;
    // only add the procedural fallback hairstyle to rigs that genuinely have no hair asset.
    let hasAuthoredHair=false;
    avatar.traverse(node=>{if(node.isMesh){const mats=Array.isArray(node.material)?node.material:[node.material];const label=((node.name||'')+' '+mats.map(material=>material?.name||'').join(' ')).toLowerCase();if(/hair|mint/.test(label))hasAuthoredHair=true;}});
    if(head&&!hasAuthoredHair){
      const cap=new THREE.Mesh(new THREE.SphereGeometry(.108,24,16,0,Math.PI*2,0,Math.PI*.68),hairMat);
      cap.name='ArtyMintHairCap';cap.position.set(0,.035,0);cap.scale.set(1.12,.9,1.02);cap.castShadow=true;head.add(cap);
      const locks=[
        [[-.075,.075,.005],[-.035,.12,.018],[.025,.118,.025],[.075,.082,.018]],
        [[-.045,.105,.025],[.005,.145,.035],[.065,.13,.026],[.105,.075,.005]],
        [[-.095,.055,.012],[-.055,.092,.03],[.005,.11,.035],[.055,.095,.025]],
        [[-.025,.12,-.025],[.025,.15,-.018],[.075,.12,-.02],[.12,.055,-.025]]
      ];
      for(let i=0;i<locks.length;i++){
        const curve=new THREE.CatmullRomCurve3(locks[i].map(p=>new THREE.Vector3(...p)));
        const strand=new THREE.Mesh(new THREE.TubeGeometry(curve,20,.012-i*.0013,7,false),i%2?hairLight:hairMat);
        strand.name='ArtySweptHairStrand';strand.castShadow=true;head.add(strand);
      }
    }
    // Rolled-sleeve jacket seams and a fine zipper add readable close-up clothing detail.
    if(chest){
      const zipper=new THREE.Mesh(new THREE.BoxGeometry(.004,.17,.004),trimMat);
      zipper.position.set(0,-.005,.087);chest.add(zipper);
      for(const side of [-1,1]){
        const lapel=new THREE.Mesh(new THREE.BoxGeometry(.035,.13,.009),jacketMat);
        lapel.position.set(side*.035,.025,.084);lapel.rotation.z=side*.22;chest.add(lapel);
        const stitch=new THREE.Mesh(new THREE.BoxGeometry(.002,.105,.002),new THREE.MeshStandardMaterial({color:0x697174,roughness:.9}));
        stitch.position.set(side*.052,.02,.09);stitch.rotation.z=side*.22;chest.add(stitch);
      }
    }
    // Compact backpack sits behind the torso, with raised seams and shoulder straps.
    if(spine){
      const pack=new THREE.Group();pack.name='ArtyBlackBackpack';
      const shell=new THREE.Mesh(new THREE.BoxGeometry(.19,.23,.085),jacketMat);shell.position.set(0,-.005,-.105);pack.add(shell);
      const pocket=new THREE.Mesh(new THREE.BoxGeometry(.145,.075,.012),trimMat);pocket.position.set(0,-.065,-.057);pack.add(pocket);
      for(const side of [-1,1]){
        const strap=new THREE.Mesh(new THREE.BoxGeometry(.025,.19,.018),trimMat);
        strap.position.set(side*.075,.04,-.035);strap.rotation.z=side*.13;pack.add(strap);
      }
      spine.add(pack);
    }
    const addCuff=(bone,watch=false)=>{
      if(!bone)return;
      const cuff=new THREE.Mesh(new THREE.TorusGeometry(.052,.008,8,28),gold);
      cuff.rotation.x=Math.PI/2;cuff.position.set(0,0,0);bone.add(cuff);
      if(watch){
        const body=new THREE.Mesh(new THREE.BoxGeometry(.064,.052,.018),gold);
        body.position.set(0,.006,.052);bone.add(body);
        const dial=new THREE.Mesh(new THREE.CircleGeometry(.019,24),new THREE.MeshBasicMaterial({color:0x17232a}));
        dial.position.set(0,.006,.062);bone.add(dial);
        const hand=new THREE.Mesh(new THREE.BoxGeometry(.002,.014,.002),new THREE.MeshBasicMaterial({color:0xe6d4a6}));
        hand.position.set(0,.012,.064);bone.add(hand);
      }
    };
    const leftWrist=findBone(/left.*(hand|wrist)|hand.*left|wrist.*l|hand_l/);
    const rightWrist=findBone(/right.*(hand|wrist)|hand.*right|wrist.*r|hand_r/);
    addCuff(leftWrist,true);addCuff(rightWrist,false);
    const forearms=[findBone(/left.*forearm|forearm.*left|lowerarm_l|arm_lower_l/),findBone(/right.*forearm|forearm.*right|lowerarm_r|arm_lower_r/)].filter(Boolean);
    forearms.forEach((bone,index)=>{
      const decal=new THREE.Group();decal.name='ArtyForearmTattooAndVeins';bone.add(decal);
      const curve=new THREE.CatmullRomCurve3([
        new THREE.Vector3(-.032,-.082,.024),new THREE.Vector3(.02,-.052,.035),
        new THREE.Vector3(-.022,-.012,.042),new THREE.Vector3(.03,.025,.038),
        new THREE.Vector3(-.014,.061,.032),new THREE.Vector3(.022,.087,.02)
      ]);
      decal.add(new THREE.Mesh(new THREE.TubeGeometry(curve,32,.0045,6,false),ink));
      const branches=[
        [[.018,-.045,.035],[.045,-.018,.03],[.026,.008,.041]],
        [[-.02,.005,.04],[-.048,.028,.028],[-.035,.052,.03]],
        [[.025,.03,.035],[.052,.05,.025],[.04,.073,.022]]
      ];
      for(const points of branches){
        const branch=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
        decal.add(new THREE.Mesh(new THREE.TubeGeometry(branch,12,.0028,5,false),ink));
      }
      const veinCurve=new THREE.CatmullRomCurve3([
        new THREE.Vector3(.036,-.09,.018),new THREE.Vector3(.015,-.04,.031),
        new THREE.Vector3(-.006,.008,.038),new THREE.Vector3(.014,.052,.032),new THREE.Vector3(.028,.09,.018)
      ]);
      decal.add(new THREE.Mesh(new THREE.TubeGeometry(veinCurve,28,.0022,5,false),vein));
      const veinBranch=new THREE.CatmullRomCurve3([
        new THREE.Vector3(-.006,.008,.038),new THREE.Vector3(-.032,.027,.029),new THREE.Vector3(-.045,.045,.02)
      ]);
      decal.add(new THREE.Mesh(new THREE.TubeGeometry(veinBranch,12,.0015,4,false),vein));
      const arc=new THREE.Mesh(new THREE.TorusGeometry(.029,.0038,6,24,Math.PI*1.7),ink);
      arc.position.set(0,.018,.035);arc.rotation.z=index?.7:-.7;decal.add(arc);
    });
    // Small upper-arm ink bands and a neck tattoo stay parented to the animated rig.
    for(const [bone,index] of [[leftUpper,0],[rightUpper,1]]){
      if(!bone)continue;
      const line=new THREE.Mesh(new THREE.TorusGeometry(.055,.0038,5,24,Math.PI*1.45),ink);
      line.position.set(0,-.015,.015);line.rotation.x=Math.PI/2;bone.add(line);
      const motif=new THREE.Mesh(new THREE.TorusGeometry(.021,.003,5,18,Math.PI*1.8),ink);
      motif.position.set(index?-.012:.012,.035,.027);motif.rotation.z=index?.8:-.8;bone.add(motif);
    }
    if(neck){
      const neckInk=new THREE.Mesh(new THREE.TorusGeometry(.038,.0035,5,24,Math.PI*1.3),ink);
      neckInk.rotation.x=Math.PI/2;neckInk.position.set(0,.005,.02);neck.add(neckInk);
    }
    const chain=new THREE.Mesh(new THREE.TorusGeometry(.105,.006,7,40),gold);
    chain.rotation.x=Math.PI/2;chain.position.set(0,.035,.06);
    (chest||layer).add(chain);
    const pendant=new THREE.Mesh(new THREE.OctahedronGeometry(.018,1),gold);
    pendant.position.set(0,-.045,.12);(chest||layer).add(pendant);
    const ringBone=rightWrist;
    if(ringBone){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.014,.003,6,18),gold);
      ring.position.set(.018,-.025,.04);ring.rotation.x=Math.PI/2;ringBone.add(ring);
    }
    // Extra close-up tailoring: shoulder panels, zipper teeth, belt hardware and cargo pockets.
    // All pieces are parented to the same animated joints, never positioned as world-space props.
    const stitchMat=new THREE.MeshStandardMaterial({color:0x788184,roughness:.92});
    const darkLeather=new THREE.MeshStandardMaterial({color:0x171b1d,roughness:.72});
    const silver=new THREE.MeshStandardMaterial({color:0xb7c0c2,metalness:.82,roughness:.28});
    const hips=findBone(/hips|pelvis/);
    if(chest){
      for(const side of [-1,1]){
        const shoulder=new THREE.Mesh(new THREE.BoxGeometry(.075,.018,.055),trimMat);
        shoulder.position.set(side*.105,.065,.012);shoulder.rotation.z=side*-.16;chest.add(shoulder);
        for(let k=0;k<4;k++){
          const tooth=new THREE.Mesh(new THREE.BoxGeometry(.004,.006,.004),silver);
          tooth.position.set(0,.068-k*.013,.093);chest.add(tooth);
        }
        const seam=new THREE.Mesh(new THREE.BoxGeometry(.002,.095,.002),stitchMat);
        seam.position.set(side*.09,-.015,.073);seam.rotation.z=side*.12;chest.add(seam);
      }
      for(const side of [-1,1]){
        const snap=new THREE.Mesh(new THREE.SphereGeometry(.006,8,6),silver);
        snap.position.set(side*.045,-.045,.091);chest.add(snap);
      }
    }
    if(hips){
      const belt=new THREE.Mesh(new THREE.TorusGeometry(.105,.009,7,36),darkLeather);
      belt.rotation.x=Math.PI/2;belt.position.set(0,-.025,0);hips.add(belt);
      const buckle=new THREE.Mesh(new THREE.BoxGeometry(.035,.027,.009),gold);
      buckle.position.set(0,-.025,.105);hips.add(buckle);
      const buckleInset=new THREE.Mesh(new THREE.BoxGeometry(.019,.014,.003),darkLeather);
      buckleInset.position.set(0,-.025,.111);hips.add(buckleInset);
      for(const side of [-1,1]){
        const pocket=new THREE.Group();pocket.name='ArtyCargoPocket';
        const body=new THREE.Mesh(new THREE.BoxGeometry(.075,.082,.018),jacketMat);
        const flap=new THREE.Mesh(new THREE.BoxGeometry(.079,.022,.022),trimMat);
        flap.position.y=.052;pocket.add(body,flap);
        const button=new THREE.Mesh(new THREE.SphereGeometry(.006,8,6),silver);
        button.position.set(0,.052,.013);pocket.add(button);
        pocket.position.set(side*.105,-.11,.055);pocket.rotation.z=side*-.08;hips.add(pocket);
      }
    }
    // More swept fringe layers give the mint hairstyle a fuller silhouette in close camera shots.
    if(head){
      const fringe=[
        [[-.105,.035,.055],[-.075,.085,.085],[-.015,.105,.09],[.045,.085,.075]],
        [[-.075,.015,.072],[-.035,.065,.105],[.035,.078,.105],[.09,.045,.07]],
        [[-.025,.075,-.055],[.025,.105,-.065],[.085,.075,-.055],[.12,.025,-.035]],
        [[-.11,.005,-.025],[-.085,.055,-.06],[-.035,.08,-.075],[.025,.06,-.07]]
      ];
      fringe.forEach((points,index)=>{
        const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
        const strand=new THREE.Mesh(new THREE.TubeGeometry(curve,24,.009,7,false),index%2?hairLight:hairMat);
        strand.name='ArtyMintLayeredFringe';strand.castShadow=true;head.add(strand);
      });
    }
    // Fine rolled-sleeve bands and cuff stitching emphasize the exposed forearms.
    forearms.forEach(bone=>{
      const band=new THREE.Mesh(new THREE.TorusGeometry(.047,.006,7,28),jacketMat);
      band.rotation.x=Math.PI/2;band.position.y=.085;bone.add(band);
      const piping=new THREE.Mesh(new THREE.TorusGeometry(.047,.0018,5,28),stitchMat);
      piping.rotation.x=Math.PI/2;piping.position.y=.078;bone.add(piping);
    });
    avatar.userData.artyDetailLayer=layer;
  };
  async function setPlayerAvatar(file,profile=window.__artyProfile||{}){
    const token=++playerAvatarLoadToken;
    if(!file)file=profile.characterAsset||playerOutfitAssets[profile.outfit]||'procedural-arty-hero';
    if(file==='mint/pedestrian.glb')file='procedural-arty-hero';
    // Always prefer the custom Arty hero built to match the supplied mint-haired jacket reference.
    // This prevents the unrelated green Mint pedestrian from silently replacing the player.
    // Never use the block-built Roblox-like placeholder as the playable hero.
    // Every wardrobe preset keeps the same weighted, textured Sam human rig.
    if(file==='procedural-arty-hero'||file==='mint/pedestrian.glb'||file==='tevy/people/arty-hero-lod0.glb')file='ArtyBentley_Hero_Complete_Animations.glb';
    if(file===activePlayerAvatarFile&&activePlayerAvatar){applyImportedAvatarProfile(activePlayerAvatar,profile);return true;}
    const source=await loadModel(file);
    if(!modelLoadActive||token!==playerAvatarLoadToken)return false;
    if(!source){fallbackAvatarGroup.visible=false;console.error('[ArtyWorld] Human hero GLB failed to load; blocky fallback intentionally suppressed.',file);return false;}
    const avatar=fitModel(source,2.02);
    // A real player character must contain a weighted SkinnedMesh and a usable
    // humanoid-sized skeleton. Static GLBs and rigid prop meshes are not avatars.
    let riggedMeshCount=0,largestSkeleton=0,hasSkinWeights=false;
    avatar.traverse(node=>{
      if(!node.isSkinnedMesh||!node.skeleton)return;
      const bones=node.skeleton.bones?.length||0;
      if(bones>largestSkeleton)largestSkeleton=bones;
      const attrs=node.geometry?.attributes||{};
      if(bones>=20&&attrs.skinIndex&&attrs.skinWeight){
        riggedMeshCount++;
        hasSkinWeights=true;
      }
    });
    if(!riggedMeshCount||!hasSkinWeights){
      console.warn('[ArtyWorld] Rejected player GLB: expected weighted SkinnedMesh with at least 20 bones.',file,{riggedMeshCount,largestSkeleton});
      avatar.traverse(node=>{
        if(node.isMesh){
          for(const material of Array.isArray(node.material)?node.material:[node.material])material?.dispose?.();
          node.geometry?.dispose?.();
        }
      });
      if(!activePlayerAvatar)fallbackAvatarGroup.visible=false;
      return false;
    }
    styleImportedModel(avatar,file);
    applyImportedAvatarProfile(avatar,profile);
    applyRiggedAvatarDetails(avatar);
    // Save natural leg alignment to suppress extreme split-leg jump poses.
    avatar.traverse(node=>{if(node.isBone&&/(left|right).*(upperleg|thigh|lowerleg|calf)/i.test(node.name||''))node.userData.artyJumpNeutralQuaternion=node.quaternion.clone();});
    if(activePlayerAvatar){
      player.remove(activePlayerAvatar);
      if(playerMixer){playerMixer.stopAllAction();if(playerMixerRoot)playerMixer.uncacheRoot(playerMixerRoot);}
      playerMixer=null;playerActions=Object.create(null);playerMixerRoot=null;activePlayerAction=null;activePlayerActionName='idle';
      activePlayerAvatar.traverse(node=>{if(node.isMesh){for(const material of Array.isArray(node.material)?node.material:[node.material])material?.dispose?.();if(node.userData.contactShadow)node.geometry?.dispose?.();}});
    }
    avatar.userData.artyBaseY=avatar.position.y;
    avatar.userData.artyBaseScaleY=avatar.scale.y;
    avatar.updateMatrixWorld(true);
    const avatarBounds=new THREE.Box3().setFromObject(avatar),avatarSize=avatarBounds.getSize(new THREE.Vector3());
    avatar.userData.artyHumanDimensions={height:avatarSize.y,width:avatarSize.x,depth:avatarSize.z};
    console.info('[ArtyWorld] Player avatar dimensions (meters after fit):',avatar.userData.artyHumanDimensions);
    if(avatarSize.y<1.65||avatarSize.y>2.08||avatarSize.x<.34||avatarSize.x>.92)console.warn('[ArtyWorld] Avatar proportions need visual review against city scale:',avatar.userData.artyHumanDimensions);
    player.add(avatar);
    activePlayerAvatar=avatar;activePlayerAvatarFile=file;playerMixerRoot=avatar;equipWeaponVisual(activeWeaponId);
    fallbackAvatarGroup.visible=false;
    preparePlayerRagdoll(avatar);
    void loadPlayerAnimationSet(avatar);
    console.info('[ArtyWorld] Active rigged CC0 Sam hero runtime avatar:',file,{riggedMeshCount,largestSkeleton});
    return true;
  }
  const onAvatarOutfit=e=>{
    const profile={...(window.__artyProfile||{}),outfit:e.detail?.outfit||window.__artyProfile?.outfit,outfitColor:e.detail?.color??e.detail?.outfitColor??window.__artyProfile?.outfitColor};
    applyAvatarProfile(profile);
    void setPlayerAvatar(playerOutfitAssets[profile.outfit],profile);
  };
  const onAvatarCharacter=e=>{
    const profile={...(window.__artyProfile||{}),...(e.detail||{})};
    applyAvatarProfile(profile);applyImportedAvatarProfile(activePlayerAvatar,profile);
  };
  const onAvatarProfile=e=>{
    const profile=e.detail||window.__artyProfile||{};
    applyAvatarProfile(profile);applyImportedAvatarProfile(activePlayerAvatar,profile);
    const file=profile.characterAsset==='mint/pedestrian.glb'?'ArtyBentley_Hero_Complete_Animations.glb':(profile.characterAsset||'ArtyBentley_Hero_Complete_Animations.glb');
    if(file!==activePlayerAvatarFile)void setPlayerAvatar(file,profile);
  };
  window.addEventListener('game-change-outfit',onAvatarOutfit);window.addEventListener('game-change-character',onAvatarCharacter);window.addEventListener('game-profile-change',onAvatarProfile);
  applyAvatarProfile(window.__artyProfile||{});
  player.position.set(-9,PLAYER_GROUND_OFFSET,18);scene.add(player);
  // Start streaming only after the real player group, fallback group and wardrobe state exist.
  populateImportedModels();

  void initializeRapierPhysics();
  let yaw=0, playerYaw=0, pitch=0.035, speed=0, frame=0;
  const keys = Object.create(null);
  const weaponPickups=[],thrownProps=[];
  const spawnWeaponPickup=(weapon,ammo=0,spawnPosition=null)=>{
    const id=String(weapon||'');if(!id)return;
    const root=new THREE.Group();root.name='ArtyWorldWeaponPickup_'+id;
    const metal=new THREE.MeshStandardMaterial({color:0x64727a,metalness:.72,roughness:.34});
    const wood=new THREE.MeshStandardMaterial({color:0x875b36,roughness:.78});
    const glow=new THREE.MeshStandardMaterial({color:0xc6d89a,emissive:0x536d2b,emissiveIntensity:.45,roughness:.4});
    const long=['ak47','m4a1','m16','shotgun','combat_shotgun','sniper','rpg','minigun','bat','katana','plank','folding_chair'].includes(id);
    const body=new THREE.Mesh(new THREE.BoxGeometry(long?.62:.34,.075,.095),id==='bat'||id==='plank'?wood:metal);body.castShadow=true;root.add(body);
    const grip=new THREE.Mesh(new THREE.BoxGeometry(.13,.13,.13),wood);grip.position.set(-.12,-.045,0);root.add(grip);
    if(id==='folding_chair'){
      body.visible=false;grip.visible=false;
      const seat=new THREE.Mesh(new THREE.BoxGeometry(.42,.045,.4),wood);seat.position.y=.13;seat.castShadow=true;root.add(seat);
      const back=new THREE.Mesh(new THREE.BoxGeometry(.42,.38,.045),wood);back.position.set(0,.34,-.17);back.castShadow=true;root.add(back);
      for(const x of [-.17,.17])for(const z of [-.15,.15]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.012,.016,.34,8),metal);leg.position.set(x,-.04,z);leg.castShadow=true;root.add(leg);}
      for(const x of [-.19,.19]){const support=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,.52,8),metal);support.position.set(x,.12,-.12);support.rotation.z=x*.6;root.add(support);}
    }else if(id==='bottle'){
      body.visible=false;grip.visible=false;
      const glass=new THREE.MeshPhysicalMaterial({color:0x477b61,roughness:.18,transparent:true,opacity:.86});
      const bottle=new THREE.Mesh(new THREE.CylinderGeometry(.065,.085,.25,14),glass);bottle.rotation.z=Math.PI/2;bottle.castShadow=true;root.add(bottle);
      const neck=new THREE.Mesh(new THREE.CylinderGeometry(.027,.035,.1,12),glass);neck.rotation.z=Math.PI/2;neck.position.x=.16;root.add(neck);
    }else if(id==='rock'){
      body.visible=false;grip.visible=false;
      const stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.14,1),new THREE.MeshStandardMaterial({color:0x777b77,roughness:.96}));stone.scale.set(1.2,.8,.95);stone.castShadow=true;root.add(stone);
    }else if(id==='plank'){
      body.scale.set(1.5,.55,.75);body.material=wood;grip.visible=false;
    }
    const marker=new THREE.Mesh(new THREE.TorusGeometry(.32,.025,6,24),glow);marker.rotation.x=Math.PI/2;marker.position.y=-.12;root.add(marker);
    root.position.copy(spawnPosition||new THREE.Vector3(player.position.x+.8,player.position.y+.14,player.position.z+.5));root.rotation.y=player.rotation.y;scene.add(root);
    const record={id,ammo:Number(ammo)||0,mesh:root,created:performance.now()};weaponPickups.push(record);
    const assetMap={colt:'pistol.glb',glock17:'pistol.glb',eagle:'pistol.glb',revolver38:'revolver.glb',uzi:'uzi.glb',mini_uzi:'uzi-long.glb',mp5:'submachinegun.glb',ak47:'assault-rifle-a.glb',m4a1:'assault-rifle-b.glb',m16:'assault-rifle-a.glb',shotgun:'shotgun.glb',combat_shotgun:'combat-shotgun.glb',sniper:'sniper-rifle.glb',rpg:'rocket-launcher.glb',grenade:'grenade.glb',flashbang:'flashbang.glb',knife:'knife.glb',minigun:'machinegun.glb'};
    const asset=assetMap[id];if(asset)loadModel('weapons/'+asset).then(model=>{if(!root.parent)return;const visual=cloneSkinnedModel(model);const box=new THREE.Box3().setFromObject(visual),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());visual.scale.setScalar(.55/Math.max(size.x,size.y,size.z,.001));visual.position.copy(center).multiplyScalar(-visual.scale.x);root.add(visual);body.visible=false;grip.visible=false;}).catch(()=>{});
    return record;
  };
  const removeWeaponPickup=record=>{scene.remove(record.mesh);record.mesh.traverse(n=>{if(n.geometry)n.geometry.dispose();if(n.material)n.material.dispose?.();});const i=weaponPickups.indexOf(record);if(i>=0)weaponPickups.splice(i,1);};
  const onDropWeapon=e=>{const d=e.detail||{};spawnWeaponPickup(d.weapon,d.ammo);};
  const onEnemyWeaponDrop=e=>{const d=e.detail||{};spawnWeaponPickup(d.weapon,d.ammo);};
  const onAdminSpawnWeapon=e=>{
    const d=e.detail||{},profile=window.__artyProfile||{};
    if(!(profile.role==='admin'||profile.isAdmin===true)){window.dispatchEvent(new CustomEvent('game-admin-weapon-spawned',{detail:{ok:false,message:'ต้องใช้สิทธิ์แอดมินเพื่อสร้างอาวุธ'}}));return;}
    const id=String(d.weapon||''),allowed=new Set(['knife','bat','folding_chair','plank','bottle','rock','katana','knuckles','colt','glock17','revolver38','uzi','mp5','mini_uzi','ak47','m4a1','m16','shotgun','combat_shotgun','sniper','rpg','grenade','flashbang','molotov','eagle','minigun']);
    if(!allowed.has(id)){window.dispatchEvent(new CustomEvent('game-admin-weapon-spawned',{detail:{ok:false,message:'ไม่พบอาวุธในคลังโมเดล'}}));return;}
    const forward=new THREE.Vector3(Math.sin(playerYaw),0,Math.cos(playerYaw));
    const point=player.position.clone().add(forward.multiplyScalar(2.15));point.y=.14;
    const ammo=Number.isFinite(Number(d.ammo))?Math.max(0,Number(d.ammo)):(['knife','bat','folding_chair','plank','katana','knuckles'].includes(id)?0:30);
    spawnWeaponPickup(id,ammo,point);
    window.dispatchEvent(new CustomEvent('game-admin-weapon-spawned',{detail:{ok:true,weapon:id,ammo}}));
  };
  const onPlayerThrow=e=>{
    const id=String(e.detail?.weapon||'bottle'),material=new THREE.MeshStandardMaterial({color:id==='rock'?0x777b77:id==='molotov'||id==='bottle'?0x477b61:0x65734c,roughness:.68,metalness:.12});
    const geometry=id==='rock'?new THREE.DodecahedronGeometry(.14,1):id==='bottle'||id==='molotov'?new THREE.CylinderGeometry(.065,.085,.25,12):new THREE.SphereGeometry(.13,14,12);
    const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=true;mesh.position.set(player.position.x,player.position.y+1.35,player.position.z);scene.add(mesh);
    const dir=new THREE.Vector3(Math.sin(playerYaw),.22,Math.cos(playerYaw));const velocity=dir.multiplyScalar(id==='rock'?10:8);thrownProps.push({mesh,velocity,life:5,id});
  };
  window.addEventListener('game-drop-weapon',onDropWeapon);
  window.addEventListener('game-enemy-weapon-drop',onEnemyWeaponDrop);
  window.addEventListener('game-admin-spawn-weapon',onAdminSpawnWeapon);
  window.addEventListener('game-player-throw',onPlayerThrow);
  // Nearby everyday objects can be picked up as improvised weapons with E.
  spawnWeaponPickup('folding_chair',0,new THREE.Vector3(player.position.x+2,.14,player.position.z+1));
  spawnWeaponPickup('bottle',1,new THREE.Vector3(player.position.x+2.8,.14,player.position.z+1.1));
  spawnWeaponPickup('plank',0,new THREE.Vector3(player.position.x+3.5,.14,player.position.z+1.2));
  spawnWeaponPickup('rock',1,new THREE.Vector3(player.position.x+4.2,.14,player.position.z+1.3));
  const tryPickupWeapon=()=>{
    const pickup=weaponPickups.reduce((best,item)=>{const d=Math.hypot(player.position.x-item.mesh.position.x,player.position.z-item.mesh.position.z);return d<2.8&&(!best||d<best.distance)?{item,distance:d}:best;},null);
    if(!pickup){window.dispatchEvent(new Event('game-pickup-none'));return false;}
    const inv=window.__artyWeaponInventory||{},capacity=inv.bag?8:4;
    if((inv.items||[]).includes(pickup.item.id)){window.dispatchEvent(new CustomEvent('game-weapon-pickup-blocked',{detail:{reason:'duplicate'}}));return true;}
    if((inv.items||[]).length>=capacity){window.dispatchEvent(new CustomEvent('game-weapon-pickup-blocked',{detail:{reason:'full'}}));return true;}
    const item=pickup.item;removeWeaponPickup(item);window.dispatchEvent(new CustomEvent('game-weapon-pickup',{detail:{weapon:item.id,ammo:item.ammo}}));return true;
  };
  window.addEventListener('game-pickup-nearest',tryPickupWeapon);
  const onKeyDown=e=>{if((e.code==='KeyE'||String(e.key||'').toLowerCase()==='e')&&!e.repeat){
    if(tryPickupWeapon()){e.preventDefault();e.stopImmediatePropagation?.();return;}
    onToggleVehicle();e.preventDefault();e.stopImmediatePropagation?.();return;}keys[e.code]=true;if(e.code==='KeyF')keys.ActionPunch=true;if(e.code==='KeyQ')keys.ActionCover=true;if(e.code==='KeyC')keys.ActionCrouch=true;if(e.code==='KeyR')keys.ActionReload=true;if(e.code==='Mouse0')keys.ActionFire=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();};
  const onKeyUp=e=>{keys[e.code]=false;if(e.code==='KeyQ')keys.ActionCover=false;if(e.code==='KeyC')keys.ActionCrouch=false;if(e.code==='KeyR')keys.ActionReload=false;if(e.code==='Mouse0')keys.ActionFire=false;};
  const onFreshAction=e=>{
    const {action,down=true}=e.detail||{};
    if(action==='jump'){keys.Space=!!down;return;}
    if(action==='fire'){keys.ActionFire=!!down;return;}
    if(action==='punch'){keys.ActionPunch=!!down;return;}
    if(action==='kick'){keys.ActionKick=!!down;return;}
    if(action==='cover'){keys.ActionCover=!!down;return;}
    if(action==='crouch'){keys.ActionCrouch=!!down;}
  };
  const onFreshInput=e=>{const {key,down}=e.detail||{};if(key)keys[key]=!!down;};
  let autoWalkActive=false,analogMoveX=0,analogMoveY=0;
  const onAnalogMove=e=>{const d=e.detail||{};analogMoveX=THREE.MathUtils.clamp(Number(d.x)||0,-1,1);analogMoveY=THREE.MathUtils.clamp(Number(d.y)||0,-1,1);if(Math.hypot(analogMoveX,analogMoveY)>.06)autoWalkActive=false;};
  const onFreshRun=e=>{keys.ShiftLeft=!!e.detail?.down;};
  const onAutoWalk=()=>{if(activeVehicle)return;autoWalkActive=true;};
  const onStopWalk=()=>{autoWalkActive=false;analogMoveX=0;analogMoveY=0;playerVelocity.set(0,0,0);speed=0;if(!activeVehicle&&!ragdollActive)setPlayerAction('idle',false,.12);};
  const onFreshRelease=()=>{for(const k of Object.keys(keys))keys[k]=false;autoWalkActive=false;analogMoveX=0;analogMoveY=0;playerVelocity.set(0,0,0);speed=0;};
  window.addEventListener('game-analog-move',onAnalogMove);
  window.addEventListener('game-fresh-input',onFreshInput);
  window.addEventListener('game-auto-walk',onAutoWalk);
  window.addEventListener('game-stop-walk',onStopWalk);
  window.addEventListener('game-fresh-run',onFreshRun);
  window.addEventListener('game-fresh-action',onFreshAction);
  const onGameWeaponChange=e=>{const savedStyle=window.__artyCombatStyle||{};activeFireStyle=savedStyle.fire||activeFireStyle;activeMeleeStyle=savedStyle.melee||activeMeleeStyle;activeKickStyle=savedStyle.kick||activeKickStyle;activeWeaponId=String(e.detail?.weapon||'unarmed');awardWeaponPractice(activeWeaponId,'draw');publishWeaponProgress(activeWeaponId,'draw');equipWeaponVisual(activeWeaponId);if(activeWeaponId!=='unarmed'&&!activeVehicle)setPlayerAction('draw',true,.1);else if(activeWeaponId==='unarmed')setPlayerAction('holster',true,.1);};
  const onCombatStyle=e=>{const d=e.detail||{};activeFireStyle=d.fire||'normal';activeMeleeStyle=d.melee||'normal';activeKickStyle=d.kick||'normal';if(activePlayerAvatar&&activeWeaponId!=='unarmed')equipWeaponVisual(activeWeaponId);};
  window.addEventListener('game-combat-style',onCombatStyle);
  window.addEventListener('game-weapon-change',onGameWeaponChange);

  window.addEventListener('game-fresh-release',onFreshRelease);
  window.addEventListener('keydown',onKeyDown);
  window.addEventListener('keyup',onKeyUp);
  const onCameraDrag=e=>{const dx=Number(e.detail?.dx)||0,dy=Number(e.detail?.dy)||0;if(Math.abs(dx)+Math.abs(dy)<0.01)return;yaw+=dx*0.0048;pitch=THREE.MathUtils.clamp(pitch-dy*0.0028,-0.16,0.42);window.dispatchEvent(new CustomEvent('game-camera-heading',{detail:{yaw,direction:Math.abs(dx)<0.35?'none':dx>0?'right':'left'}}));};
  window.addEventListener('game-camera-drag',onCameraDrag);

  const worldBuilder=createWorldBuilder({scene,camera,renderer,host,player});
  const trafficSignalControllers=[];
  scene.traverse(object=>{if(object.userData?.trafficSignalBulbs?.length===3)trafficSignalControllers.push(object);});

  // Flush repeated boxes first, then batch the remaining static city props across parent groups.
  flushBoxBatches();
  const staticBatchStats=batchStaticMeshes();
  const mergedStaticStats=mergeStaticMeshes();
  console.info('[ArtyWorld] Static scene batches:',staticBatchStats.batches,'from',staticBatchStats.meshes,'meshes; merged',mergedStaticStats.batches,'groups from',mergedStaticStats.meshes,'meshes');

  const clock=new THREE.Clock();
  const rainCount=mobile?120:1000;
  const rainPositions=new Float32Array(rainCount*2*3);
  for(let i=0;i<rainCount;i++){
    const k=i*6,x=(Math.random()-.5)*72,z=(Math.random()-.5)*72,y=2+Math.random()*30;
    rainPositions[k]=x;rainPositions[k+1]=y;rainPositions[k+2]=z;
    rainPositions[k+3]=x-.12;rainPositions[k+4]=y-.85;rainPositions[k+5]=z-.08;
  }
  const rainGeometry=new THREE.BufferGeometry();rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
  const rainMaterial=new THREE.LineBasicMaterial({color:0xb9d9ec,transparent:true,opacity:.42,depthWrite:false});
  const rainLines=new THREE.LineSegments(rainGeometry,rainMaterial);rainLines.visible=false;rainLines.frustumCulled=false;scene.add(rainLines);
  const onWeatherChange=e=>{rainActive=!!e.detail?.rain;rainLines.visible=rainActive;scene.fog.near=rainActive?180:380;scene.fog.far=rainActive?1320:2600;};
  window.addEventListener('game-weather-change',onWeatherChange);
  const resize=()=>{
    const w=Math.max(1,host.clientWidth||window.innerWidth),h=Math.max(1,host.clientHeight||window.innerHeight);
    camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);
  };
  const onGraphicsChange=e=>{
    activeGraphicsMode=e.detail?.mode||'high';
    renderer.setPixelRatio(getGraphicsPixelRatio());
    renderer.shadowMap.enabled=activeGraphicsMode!=='low'&&(!mobile||(!mobilePerformanceTier&&activeGraphicsMode==='high'));
    sun.castShadow=renderer.shadowMap.enabled;
    const shadowSize=mobile?(mobilePerformanceTier?512:1536):activeGraphicsMode==='high'?4096:activeGraphicsMode==='balanced'?2048:1024;
    sun.shadow.mapSize.set(shadowSize,shadowSize);
    renderer.shadowMap.needsUpdate=true;
    resize();
  };
  window.addEventListener('game-graphics-change',onGraphicsChange);
  resize();
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;
  if(observer)observer.observe(host);else window.addEventListener('resize',resize);

  let raf=0,mapUpdateElapsed=0;
  let contextLost=false;
  let runtimePanel=null;
  let lastRenderStats={calls:0,triangles:0,geometries:0,textures:0};
  let gpuLimits={maxTextureSize:'unknown',maxRenderbufferSize:'unknown'};
  try{const gl=renderer.getContext();gpuLimits={maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE),maxRenderbufferSize:gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)};}catch{}
  const showRuntimePanel=message=>{
    if(!runtimePanel){runtimePanel=document.createElement('div');runtimePanel.style.cssText='position:absolute;z-index:9999;inset:12px 12px auto 12px;padding:14px;border:1px solid #ffb45c;border-radius:12px;background:rgba(12,18,25,.96);color:#fff;font:14px/1.55 sans-serif;white-space:pre-wrap;pointer-events:auto';host.appendChild(runtimePanel);}
    runtimePanel.textContent=message;
  };
  const onContextLost=event=>{
    event.preventDefault();contextLost=true;cancelAnimationFrame(raf);
    showRuntimePanel('ระบบกราฟิก 3D ของอุปกรณ์หยุดทำงาน (WebGL context lost)\nกำลังรอให้เบราว์เซอร์กู้คืนกราฟิก กรุณาอย่าปิดหน้าเกม\n\nรายละเอียดสำหรับทีมพัฒนา\nDevice: '+(mobile?'mobile':'desktop')+' | DPR: '+renderer.getPixelRatio()+' | Canvas: '+renderer.domElement.width+'x'+renderer.domElement.height+'\nDraw calls: '+lastRenderStats.calls+' | Triangles: '+lastRenderStats.triangles+'\nGeometries: '+lastRenderStats.geometries+' | Textures: '+lastRenderStats.textures+'\nGPU max texture: '+gpuLimits.maxTextureSize+' | max buffer: '+gpuLimits.maxRenderbufferSize);
  };
  const onContextRestored=()=>{
    try{contextLost=false;renderer.resetState();resize();if(runtimePanel&&runtimePanel.parentNode)runtimePanel.parentNode.removeChild(runtimePanel);runtimePanel=null;raf=requestAnimationFrame(animate);}
    catch(error){showRuntimePanel('กู้คืนกราฟิกไม่สำเร็จ: '+String(error?.message||error));}
  };
  renderer.domElement.addEventListener('webglcontextlost',onContextLost,false);
  renderer.domElement.addEventListener('webglcontextrestored',onContextRestored,false);
  const direction=new THREE.Vector3();
  const playerVelocity=new THREE.Vector3();
  let walkPhase=0;
  const cameraOffset=new THREE.Vector3();
  const lookAt=new THREE.Vector3();
  let nearbyRpgActivityId=null,rpgActivityScanElapsed=0;
  const animate=()=>{
    if(contextLost)return;
    raf=requestAnimationFrame(animate);
    try{
    if(renderer.getContext().isContextLost()){onContextLost({preventDefault:()=>{}});return;}
    const dt=Math.min(clock.getDelta(),0.04);
    for(let i=thrownProps.length-1;i>=0;i--){const p=thrownProps[i];p.life-=dt;p.velocity.y-=9.8*dt;p.mesh.position.addScaledVector(p.velocity,dt);p.mesh.rotation.x+=dt*5;p.mesh.rotation.z+=dt*3;if(p.mesh.position.y<.12){p.mesh.position.y=.12;p.velocity.y=Math.abs(p.velocity.y)*.22;p.velocity.x*=.62;p.velocity.z*=.62;}if(p.life<=0){scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();thrownProps.splice(i,1);}}
    worldElapsed+=dt;
    // Staggered three-phase traffic lights: green, amber, red.
    for(let i=0;i<trafficSignalControllers.length;i++){
      const bulbs=trafficSignalControllers[i].userData.trafficSignalBulbs;
      const phase=(worldElapsed+i*3.1)%14;
      const active=phase<6?2:phase<8?1:0;
      for(let j=0;j<3;j++)bulbs[j].emissiveIntensity=j===active?1.65:.035;
    }
    const adminTime=window.__artyAdminClock;
    const gameHours=adminTime?.enabled?THREE.MathUtils.clamp(Number(adminTime.hours)||12,0,23.99):(8+worldElapsed/60)%24;
    const sunAngle=(gameHours-6)/12*Math.PI;
    const daylight=THREE.MathUtils.smoothstep(Math.sin(sunAngle),-0.12,0.28);
    const night=1-daylight;
    const twilight=Math.max(0,1-Math.min(Math.abs(gameHours-6),Math.abs(gameHours-18))/2.4);
    const skyColor=new THREE.Color().copy(skyNightColor).lerp(skyDayColor,daylight).lerp(skySunsetColor,twilight*.48);
    scene.background.copy(skyColor);skyDomeMaterial.color.copy(skyColor);
    scene.fog.color.copy(fogNightColor).lerp(fogDayColor,daylight);
    sun.intensity=.1+daylight*2.05;sun.color.set(daylight>.25?0xfff0d9:0x9dbbdf);
    sun.position.set(Math.cos(sunAngle)*420,Math.sin(sunAngle)*360,-260);
    const moonDirection=sun.position.clone().multiplyScalar(-1);moonDirection.y=Math.max(85,Math.abs(moonDirection.y));
    moonLight.position.copy(moonDirection);moonLight.intensity=night*.28;
    moonDisc.position.copy(moonDirection).multiplyScalar(1.72);moonDisc.visible=night>.28;
    sunDisc.position.copy(sun.position).multiplyScalar(1.75);sunDisc.visible=daylight>.08;
    sunDisc.material.color.set(twilight>.1?0xffa56e:0xfff1c1);
    sunGlow.material.color.set(twilight>.1?0xffa56e:0xffe7c2);
    const hemisphere=scene.children.find(o=>o.isHemisphereLight);if(hemisphere)hemisphere.intensity=.24+daylight*1.35;
    const ambient=scene.children.find(o=>o.isAmbientLight);if(ambient)ambient.intensity=.2+daylight*.34;
    utilityLampMat.emissiveIntensity=.12+night*2.25;
    for(const entry of cityNeonMaterials)entry.material.emissiveIntensity=entry.intensity*(.12+night*1.12);
    for(let i=0;i<cityLightFixtures.length;i++)cityLightFixtures[i].intensity=night*(rainActive ? 0.72 : 1.35);
    for(let i=0;i<neonLightFixtures.length;i++)neonLightFixtures[i].intensity=night*(rainActive?0.82:1.45);
    cloudMat.color.set(rainActive?0x8997a3:0xf2f6f4);cloudMat.opacity=rainActive ? 0.9 : 0.82;
    if(rainActive){
      rainLines.position.set(player.position.x,0,player.position.z);
      const attr=rainGeometry.attributes.position;const a=attr.array;
      for(let i=0;i<rainCount;i++){
        const k=i*6;a[k+1]-=dt*25;a[k]-=dt*2.4;a[k+4]=a[k+1]-.85;a[k+3]=a[k]-.12;
        if(a[k+1]<.4){a[k]= (Math.random()-.5)*72;a[k+1]=20+Math.random()*16;a[k+2]=(Math.random()-.5)*72;a[k+3]=a[k]-.12;a[k+4]=a[k+1]-.85;a[k+5]=a[k+2]-.08;}
      }
      attr.needsUpdate=true;
    }
    waterTexture.offset.x=(waterTexture.offset.x+dt*0.006)%1;
    for(const cloud of cloudGroups){
      const gust=1+Math.sin(worldElapsed*.24+cloud.userData.gustPhase)*.22;
      cloud.position.x+=cloud.userData.drift*gust*dt;
      cloud.position.y+=Math.sin(worldElapsed*.12+cloud.userData.gustPhase)*.002;
      cloud.rotation.z=Math.sin(worldElapsed*.08+cloud.userData.gustPhase)*.012;
      if(cloud.position.x>565)cloud.position.x=-565;
    }
    sunGlow.position.copy(sunDisc.position);sunGlow.visible=sunDisc.visible;
    sunGlow.material.opacity=daylight>.12?.24+daylight*.46:0;
    for(const material of grassWindMaterials){
      const wind=material.userData.windUniforms?.uGrassTime;
      if(wind)wind.value=worldElapsed;
    }
    for(const traffic of ambientTraffic){
      let blocked=false;
      const along=traffic.axis==='z'?'z':'x';
      const across=traffic.axis==='z'?'x':'z';
      const trafficAlong=traffic.car.position[along];
      if(!activeVehicle){
        const playerAhead=(player.position[along]-trafficAlong)*traffic.dir;
        if(playerAhead>0&&playerAhead<19&&Math.abs(player.position[across]-traffic.car.position[across])<2.6)blocked=true;
      }
      if(!blocked){
        for(const npc of npcControllers){
          const ahead=(npc.model.position[along]-trafficAlong)*traffic.dir;
          if(ahead>0&&ahead<12&&Math.abs(npc.model.position[across]-traffic.car.position[across])<2.1){blocked=true;break;}
        }
      }
      const gunfireThreat=!activeVehicle&&keys.ActionFire&&activeWeaponId!=='unarmed'&&Math.hypot(traffic.car.position.x-player.position.x,traffic.car.position.z-player.position.z)<55;
      traffic.panicTimer=gunfireThreat?Math.max(traffic.panicTimer||0,2.2):Math.max(0,(traffic.panicTimer||0)-dt);
      const targetTrafficSpeed=blocked?0:traffic.speed*(traffic.panicTimer>0?1.75:1);
      traffic.currentSpeed=THREE.MathUtils.damp(traffic.currentSpeed,targetTrafficSpeed,blocked?5.2:traffic.panicTimer>0?3.8:1.15,dt);
      traffic.car.position[along]+=traffic.dir*traffic.currentSpeed*dt;
      const limit=traffic.axis==='z'?760:820;
      if(traffic.dir>0&&traffic.car.position[along]>limit)traffic.car.position[along]=-limit;
      else if(traffic.dir<0&&traffic.car.position[along]<-limit)traffic.car.position[along]=limit;
    }
    // On foot the WALK command keeps moving forward; camera orbit selects the travel heading.
    // STOP immediately zeros velocity. Vehicles retain independent left/right steering buttons.
    const keyboardForward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);
    // On foot: one auto-walk command follows the orbit-camera heading. The camera is the steering control.
    // In vehicles: separate held left/right buttons steer; GAS/BRAKE/REV remain independent.
    const forwardInput=activeVehicle?THREE.MathUtils.clamp(keyboardForward,-1,1):autoWalkActive?1:THREE.MathUtils.clamp(keyboardForward,-1,1);
    const keyboardTurn=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
    const turn=activeVehicle?THREE.MathUtils.clamp(keyboardTurn+analogMoveX,-1,1):0;
    const forward=forwardInput;
    const isCrouching=!!keys.ActionCrouch,isCovering=!!keys.ActionCover;
    const sprinting=!!(keys.ShiftLeft||keys.ShiftRight);
    const survivalMoveMultiplier=THREE.MathUtils.clamp(Number(window.__artySurvival?.movementMultiplier)||1,.55,1);
    const moveSpeed=(isCrouching?1.9:isCovering?1.5:sprinting?8.6:5.4)*survivalMoveMultiplier;
    if(collisionRefreshTimer>0)collisionRefreshTimer-=dt;
    else rebuildWorldCollisionCache();
    if((ragdollActive||ragdollRecover>0)&&!activeVehicle){
      playerVelocity.set(0,0,0);speed=0;
    }else if(activeVehicle){
      const brakeHeld=!!(keys.Space||keys.KeyS);
      const reverseRequested=!!(keys.KeyR||keys.ArrowDown);
      const handbrake=!!keys.Space;
      const isBicycle=activeVehicle.userData?.vehicleLabel==='จักรยาน';
      const maxForward=isBicycle?6.2:11.5; // Bicycles use a slower pedal-powered urban pace.
      const previousVehicleX=activeVehicle.position.x,previousVehicleZ=activeVehicle.position.z;
      const previousSpeed=vehicleSpeed;
      const wantsForward=forward>0.05;
      const changingToReverse=reverseRequested&&vehicleSpeed>0.35;
      const changingToForward=wantsForward&&vehicleSpeed<-.35;
      const targetSpeed=handbrake||brakeHeld?0:reverseRequested?(changingToReverse?0:-2.65):wantsForward?(changingToForward?0:maxForward):0;
      const accel=handbrake?38:brakeHeld?22:reverseRequested?(changingToReverse?17:3.6):wantsForward?(changingToForward?17:4.8):2.4;
      vehicleSpeed=THREE.MathUtils.damp(vehicleSpeed,targetSpeed,accel,dt);
      if(Math.abs(vehicleSpeed)<0.08)vehicleSpeed=0;
      const speedFactor=THREE.MathUtils.clamp(Math.abs(vehicleSpeed)/18,0,1);
      const isMotorcycle=/motorcycle/i.test(activeVehicle.userData?.vehicleType||'');
      const steering=turn*(isMotorcycle?1.12:0.78)*(0.2+0.8*speedFactor);
      activeVehicle.rotation.y+=steering*dt;
      const carForward=new THREE.Vector3(Math.sin(activeVehicle.rotation.y),0,Math.cos(activeVehicle.rotation.y));
      const carRight=new THREE.Vector3(Math.cos(activeVehicle.rotation.y),0,-Math.sin(activeVehicle.rotation.y));
      vehicleLateralSpeed=THREE.MathUtils.damp(vehicleLateralSpeed,turn*Math.abs(vehicleSpeed)*.035,4.4,dt);
      activeVehicle.position.addScaledVector(carForward,vehicleSpeed*dt);
      activeVehicle.position.addScaledVector(carRight,vehicleLateralSpeed*dt);
      activeVehicle.position.x=THREE.MathUtils.clamp(activeVehicle.position.x,-980,980);
      activeVehicle.position.z=THREE.MathUtils.clamp(activeVehicle.position.z,-950,1450);
      const previousSurfaceY=vehicleSurfaceY;
      const targetSurfaceY=getDriveSurfaceHeight(activeVehicle.position.x,activeVehicle.position.z);
      const surfaceAcceleration=(targetSurfaceY-vehicleSurfaceY)*42-vehicleSurfaceVelocity*11;
      vehicleSurfaceVelocity+=surfaceAcceleration*dt;vehicleSurfaceY+=vehicleSurfaceVelocity*dt;
      vehicleSurfaceY=THREE.MathUtils.clamp(vehicleSurfaceY,-.015,.15);
      activeVehicle.position.y=vehicleSurfaceY;
      const curbStep=Math.abs(targetSurfaceY-previousSurfaceY);
      const vehicleHit=resolveWorldCollision(activeVehicle,previousVehicleX,previousVehicleZ,1.65);
      let trafficImpact=null;
      if(!vehicleHit&&Math.abs(vehicleSpeed)>.55){for(const other of driveableVehicles){if(!other||other===activeVehicle||!other.visible)continue;const dx=activeVehicle.position.x-other.position.x,dz=activeVehicle.position.z-other.position.z;const gap=(activeVehicle.userData.vehicleType==='motorcycle'?1.45:2.45)+(other.userData.vehicleType==='motorcycle'?1.1:1.9);if(Math.hypot(dx,dz)<gap){trafficImpact=other;other.position.x-=dx*.04;other.position.z-=dz*.04;break;}}}
      if(vehicleHit||trafficImpact){const impact=Math.abs(vehicleSpeed),impactDirection=Math.sign(vehicleSpeed)||1;const crashVehicle=activeVehicle;const crashForward=new THREE.Vector3(Math.sin(crashVehicle.rotation.y),0,Math.cos(crashVehicle.rotation.y)).multiplyScalar(impactDirection);vehicleSpeed=impact>5?-Math.sign(vehicleSpeed)*Math.min(1.1,impact*.12):0;vehicleLateralSpeed*=.18;crashVehicle.position.x=previousVehicleX;crashVehicle.position.z=previousVehicleZ;if(trafficImpact&&/police/i.test(String(trafficImpact.userData.vehicleType||trafficImpact.userData.vehicleLabel||''))&&performance.now()-lastVehicleCollisionAt>1800){lastVehicleCollisionAt=performance.now();wantedHeat=0;raiseWanted('police-vehicle-collision');}if(impact>=6.4){const wasMotorcycle=/motorcycle/i.test(crashVehicle.userData?.vehicleType||crashVehicle.userData?.vehicleLabel||'');player.position.copy(crashVehicle.position);player.position.x+=crashForward.x*.72;player.position.z+=crashForward.z*.72;player.position.y=-.1;playerYaw=crashVehicle.rotation.y;if(wasMotorcycle)resetMotorcycleRiderPose();riderPoseActive=false;player.visible=true;activeVehicle=null;vehicleSpeed=0;vehicleLateralSpeed=0;speed=0;autoWalkActive=false;window.dispatchEvent(new CustomEvent('game-player-damage',{detail:{bodyPart:'chest',severity:THREE.MathUtils.clamp(impact/12,.82,1),impulseX:crashForward.x*impact,impulseZ:crashForward.z*impact,cause:wasMotorcycle?'motorcycle-crash':'car-crash'}}));window.dispatchEvent(new CustomEvent('game-player-vehicle-ejected',{detail:{vehicleType:wasMotorcycle?'motorcycle':'car',impactSpeed:impact,collision:trafficImpact?'vehicle':'world',direction:{x:crashForward.x,z:crashForward.z}}}));window.dispatchEvent(new CustomEvent('game-vehicle-state',{detail:{driving:false,crashed:true}}));}}
      if(activeVehicle){
        const longitudinalAccel=(vehicleSpeed-previousSpeed)/Math.max(dt,.001);
        activeVehicle.rotation.z=THREE.MathUtils.damp(activeVehicle.rotation.z,-turn*speedFactor*(isMotorcycle?.24:.075),isMotorcycle?5.8:4.2,dt);
        activeVehicle.rotation.x=THREE.MathUtils.damp(activeVehicle.rotation.x,-longitudinalAccel*.0028+(vehicleSurfaceVelocity*.035),3.5,dt);
        if(curbStep>.035&&Math.abs(vehicleSpeed)>1.4)activeVehicle.rotation.z+=THREE.MathUtils.clamp(vehicleSurfaceVelocity*.018,-.035,.035);
        const ridingMotorcycle=/motorcycle/i.test(activeVehicle.userData?.vehicleType||activeVehicle.userData?.vehicleLabel||'');
        player.visible=ridingMotorcycle;
        player.position.copy(activeVehicle.position);player.position.y=vehicleSurfaceY+(ridingMotorcycle?-.02:PLAYER_GROUND_OFFSET);
        playerYaw=activeVehicle.rotation.y;
        // Keep orbit yaw independent of vehicle heading so the player can look around the car through a full 360 degrees.
        speed=THREE.MathUtils.damp(speed,Math.abs(vehicleSpeed),4.5,dt);playerVelocity.set(0,0,0);
      }else{
        // The rider was ejected during this frame; keep the player detached and let ragdoll own the pose.
        player.visible=true;
        speed=0;playerVelocity.set(0,0,0);
      }
    }else{
      // Camera-relative movement: signed stick X/Y always means left/right/forward/back
      // from the camera's current view. Avatar faces the travel vector instead of spinning in place.
      const stickMagnitude=Math.hypot(analogMoveX,analogMoveY),hasStickInput=stickMagnitude>.055;
      const keyboardStrafe=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
      const localStrafe=autoWalkActive?0:hasStickInput?analogMoveX:keyboardStrafe;
      const localForward=autoWalkActive?1:hasStickInput?-analogMoveY:forwardInput;
      let moveX=Math.sin(yaw)*localForward+Math.cos(yaw)*localStrafe;
      let moveZ=Math.cos(yaw)*localForward-Math.sin(yaw)*localStrafe;
      const inputLength=Math.hypot(moveX,moveZ);
      if(inputLength>1){moveX/=inputLength;moveZ/=inputLength;}
      const previousPlayerX=player.position.x,previousPlayerZ=player.position.z;
      if(inputLength>0.045){
        const targetHeading=Math.atan2(moveX,moveZ);
        const headingDelta=THREE.MathUtils.euclideanModulo(targetHeading-playerYaw+Math.PI,Math.PI*2)-Math.PI;
        playerYaw+=headingDelta*(1-Math.exp(-8.5*dt));
      }
      direction.set(moveX,0,moveZ);
      const analogMagnitude=THREE.MathUtils.clamp(inputLength,0,1);
      const targetVelocity=direction.multiplyScalar(moveSpeed*analogMagnitude);
      const response=inputLength>0.001?9.5:7.2;
      playerVelocity.lerp(targetVelocity,1-Math.exp(-response*dt));
      if(inputLength<=0.001&&playerVelocity.lengthSq()<0.0025)playerVelocity.set(0,0,0);
      player.position.addScaledVector(playerVelocity,dt);
      const impactX=playerVelocity.x,impactZ=playerVelocity.z,impactSpeed=playerVelocity.length();
      const hitBuilding=resolveWorldCollision(player,previousPlayerX,previousPlayerZ,.58);
      if(hitBuilding){playerVelocity.multiplyScalar(.12);if(impactSpeed>6.4)startPlayerRagdoll(-impactX,-impactZ);}
      speed=Math.hypot(playerVelocity.x,playerVelocity.z);
    }
    // Jump uses the imported take-off/air/landing clips while the controller retains world movement.
    landingCooldown=Math.max(0,landingCooldown-dt);
    if(!activeVehicle&&!ragdollActive&&ragdollRecover<=0&&keys.Space&&isGrounded&&!isCrouching&&!isCovering){
      keys.Space=false;isGrounded=false;jumpVelocity=7.25;jumpAnimationElapsed=0;
      setPlayerAction(playerActions.jumpTakeoff?'jumpTakeoff':'jump',true,0.08);
    }
    if(!isGrounded){
      jumpAnimationElapsed+=dt;
      if(jumpAnimationElapsed>0.16&&playerActions.jumpAir&&activePlayerActionName!=='jumpAir')setPlayerAction('jumpAir',false,0.1);
      jumpVelocity-=19.5*dt;jumpHeight=Math.max(0,jumpHeight+jumpVelocity*dt);
      if(jumpHeight<=0){
        isGrounded=true;jumpVelocity=0;
        if(playerActions.jumpLand){setPlayerAction('jumpLand',true,0.08);landingCooldown=Math.max(0.3,playerActions.jumpLand.getClip().duration||0.45);}
        else setPlayerAction('idle',false,0.12);
      }
    }
    // Ground-following safety: preserve a natural foot contact point on every frame.
    const ragdollPoseActive=updatePlayerRagdoll(dt);
    if(activeVehicle){
      const mountedMotorcycle=/motorcycle/i.test(activeVehicle.userData?.vehicleType||activeVehicle.userData?.vehicleLabel||'');
      // Keep the rider attached to the vehicle's suspension height; ground-following
      // must not overwrite the seat position after the vehicle controller updates it.
      player.position.y=vehicleSurfaceY+(mountedMotorcycle?-.02:PLAYER_GROUND_OFFSET);
    }else{
      player.position.y=PLAYER_GROUND_OFFSET+jumpHeight-(ragdollActive?0.24:0);
    }
    player.position.x=THREE.MathUtils.clamp(player.position.x,-980,980);
    player.position.z=THREE.MathUtils.clamp(player.position.z,-950,1450);
    player.rotation.y=playerYaw;
    mapUpdateElapsed+=dt;
    if(mapUpdateElapsed>=0.12){mapUpdateElapsed=0;window.dispatchEvent(new CustomEvent('game-map-position',{detail:{x:player.position.x,z:player.position.z,yaw:playerYaw}}));}
    rpgActivityScanElapsed+=dt;
    if(rpgActivityScanElapsed>=.22){
      rpgActivityScanElapsed=0;
      let nearest=null,nearestDistance=7.2;
      if(!activeVehicle)for(const point of rpgActivityPoints){const distance=Math.hypot(player.position.x-point.x,player.position.z-point.z);if(distance<nearestDistance){nearest=point;nearestDistance=distance;}}
      const nextId=nearest?.id||null;
      if(nextId!==nearbyRpgActivityId){
        nearbyRpgActivityId=nextId;
        window.dispatchEvent(new CustomEvent('game-rpg-nearby',{detail:nearest?{...nearest,distance:nearestDistance}:{activity:null}}));
      }
    }
    for(let i=0;i<rpgActivityMarkers.length;i++){
      const marker=rpgActivityMarkers[i],pulse=1+Math.sin(worldElapsed*2.3+i*.7)*.09;
      marker.scale.setScalar(pulse);marker.userData.ring.material.opacity=.56+Math.sin(worldElapsed*2+i)*.2;
      marker.userData.beacon.material.opacity=.12+Math.max(0,Math.sin(worldElapsed*2+i))*.16;
    }
    const ridingMotorcycle=!!activeVehicle&&/motorcycle/i.test(activeVehicle.userData?.vehicleType||activeVehicle.userData?.vehicleLabel||'');
    const gaitAmount=!activeVehicle?THREE.MathUtils.smoothstep(speed,0.18,4.8):0;
    const movementLean=THREE.MathUtils.clamp(turn,-1,1)*Math.min(speed/5,1)*.065;
    if(ragdollPoseActive){
      player.rotation.x=ragdollRootRotation.x;
      player.rotation.z=ragdollRootRotation.y;
    }else{
      player.rotation.z=THREE.MathUtils.damp(player.rotation.z,ridingMotorcycle?-turn*THREE.MathUtils.clamp(Math.abs(vehicleSpeed)/15,0,1)*.16:-movementLean,8,dt);
      player.rotation.x=THREE.MathUtils.damp(player.rotation.x,ridingMotorcycle?-.13:0,7,dt);
    }
    const isWalking=gaitAmount>0.03;
    const isCrouchWalking=isCrouching&&isWalking;
    const isCoverWalking=isCovering&&isWalking;
    walkPhase+=dt*(speed>5.5?10.2:isCrouching?4.8:isCovering?4.2:7.2)*THREE.MathUtils.clamp(speed/3.2,0,1.45);
    updateWanted(dt);
    fireCooldown=Math.max(0,fireCooldown-dt);reloadCooldown=Math.max(0,reloadCooldown-dt);updateArtyWeaponFx(dt);
    if(keys.ActionReload&&reloadCooldown<=0&&!activeVehicle&&activeWeaponId!=='unarmed'){
      keys.ActionReload=false;setPlayerAction('reload',true,.08);spawnWeaponReloadFx(activeWeaponId);{const stats=artyWeaponStats(activeWeaponId);reloadCooldown=Math.max(.45,(playerActions.reload?.getClip().duration||1.25)*stats.reloadMultiplier);awardWeaponPractice(activeWeaponId,'reload');publishWeaponProgress(activeWeaponId,'reload');}
    }
    if(keys.ActionDrop&&!activeVehicle&&activeWeaponId!=='unarmed'){
      keys.ActionDrop=false;setPlayerAction('drop',true,.08);window.dispatchEvent(new CustomEvent('game-weapon-dropped',{detail:{weapon:activeWeaponId}}));activeWeaponId='unarmed';window.dispatchEvent(new CustomEvent('game-weapon-hud',{detail:{weapon:activeWeaponId}}));
    }
    if(keys.ActionFire&&fireCooldown<=0&&!activeVehicle&&activeWeaponId!=='unarmed'&&!keys.ActionReload){
      const inventory=window.__artyWeaponInventory;
      const hasTrackedAmmo=inventory?.items?.includes(activeWeaponId);
      const remaining=hasTrackedAmmo?Number(inventory.ammo?.[activeWeaponId]||0):Infinity;
      keys.ActionFire=false;
      if(remaining<=0){window.dispatchEvent(new CustomEvent('game-weapon-empty',{detail:{weapon:activeWeaponId}}));}
      else{const throwable=['grenade','flashbang','molotov','bottle','rock'].includes(activeWeaponId);const shootPose=throwable?(playerActions.throw?'throw':'shoot'):activeFireStyle==='dual'&&playerActions.shootDual?'shootDual':activeFireStyle==='military'&&playerActions.shootMilitary?'shootMilitary':'shoot';setPlayerAction(shootPose,true,.045);if(!throwable){const stats=artyWeaponStats(activeWeaponId);spawnWeaponMuzzleFx(activeWeaponId);traceWeaponImpactFx(stats.accuracy);player.rotation.x=THREE.MathUtils.clamp(player.rotation.x-stats.recoil*.012,-.08,.08);awardWeaponPractice(activeWeaponId,'fire');publishWeaponProgress(activeWeaponId,'fire');}else spawnWeaponThrowFx(activeWeaponId);fireCooldown=throwable?.65:Math.max(.12,.24*artyWeaponStats(activeWeaponId).drawMultiplier);window.dispatchEvent(new CustomEvent('game-combat-progress',{detail:{kind:'fire',weapon:activeWeaponId,amount:1}}));window.dispatchEvent(new CustomEvent('game-player-fire',{detail:{weapon:activeWeaponId,style:activeFireStyle,position:player.position.toArray(),yaw:playerYaw}}));if(throwable)window.dispatchEvent(new CustomEvent('game-player-throw',{detail:{weapon:activeWeaponId}}));raiseWanted('weapon-discharge');}
    }
    if(keys.ActionAim&&!activeVehicle&&activeWeaponId!=='unarmed'&&playerActions.aim&&activePlayerActionName!=='shoot'&&activePlayerActionName!=='reload')setPlayerAction('aim',false,.12);
    if(keys.ActionAim&&artyWeaponStats(activeWeaponId).scope){camera.fov=THREE.MathUtils.damp(camera.fov,42,9,dt);camera.updateProjectionMatrix();}else if(Math.abs(camera.fov-62)>.1){camera.fov=THREE.MathUtils.damp(camera.fov,62,7,dt);camera.updateProjectionMatrix();}
    punchCooldown=Math.max(0,punchCooldown-dt);
    kickCooldown=Math.max(0,kickCooldown-dt);
    if(keys.ActionKick&&kickCooldown<=0&&!activeVehicle&&!ragdollActive&&ragdollRecover<=0){keys.ActionKick=false;const kickChoices=activeKickStyle==='taekwondo'?['taekwondoKick','kickRoundhouse','kickSide','kickFront']:['kickFront','kick','kickSide','kickRoundhouse'];const kickPose=kickChoices.find((key,index)=>playerActions[key]&&((Math.floor(performance.now()/1000)+index)%2===0))||kickChoices.find(key=>playerActions[key])||'punch';setPlayerAction(kickPose,true,.07);window.dispatchEvent(new CustomEvent('game-combat-progress',{detail:{kind:'kick',style:kickPose,amount:1}}));kickCooldown=Math.max(.7,playerActions[kickPose]?.getClip().duration||.85);}
    if(keys.ActionPunch&&punchCooldown<=0&&!activeVehicle&&!ragdollActive&&ragdollRecover<=0){
      keys.ActionPunch=false;
      const punchChoices=activeMeleeStyle==='boxing'?['punchLeft','punchRight','uppercut','elbow','punchBoxing','meleeCombo']:['punch','punchLeft','punchRight','elbow','meleeCombo'];
      const punchPose=activeWeaponId==='bat'&&playerActions.batSwing?'batSwing':activeWeaponId==='katana'||activeWeaponId==='knife'? 'meleeWeaponSwing':punchChoices.find((key,index)=>playerActions[key]&&((Math.floor(performance.now()/700)+index)%3===0))||punchChoices.find(key=>playerActions[key])||'punch';
      setPlayerAction(punchPose,true,0.07);
      window.dispatchEvent(new CustomEvent('game-combat-progress',{detail:{kind:'melee',amount:1}}));
      punchCooldown=Math.max(0.58,playerActions[punchPose]?.getClip().duration||playerActions.punch?.getClip().duration||0.72);
    }
    if(playerMixer&&!ragdollActive&&ragdollRecover<=0){
      if(ridingMotorcycle&&activeVehicle){
        setPlayerAction(playerActions.drive?'drive':'idle',false,.18);
      }else if(isGrounded){
        if(landingCooldown>0&&activePlayerActionName==='jumpLand'){}
        else if((punchCooldown>0&&/^(punch|punchBoxing|punchLeft|punchRight|uppercut|elbow|meleeCombo|meleeWeaponSwing|batSwing)$/.test(activePlayerActionName))||(kickCooldown>0&&/^(kick|kickFront|kickRoundhouse|kickSide|taekwondoKick)$/.test(activePlayerActionName))){}
        else if(reloadCooldown>0&&activePlayerActionName==='reload'){}
        else if(fireCooldown>0&&activePlayerActionName==='shoot'){}
        else if(isCovering&&keys.ActionAim&&playerActions.coverAim)setPlayerAction('coverAim',false,.1);
        else if(isCovering)setPlayerAction(isCoverWalking?(playerActions.coverWalk?'coverWalk':'walk'):'cover');
        else if(keys.ActionAim&&playerActions.aim)setPlayerAction('aim');
        else if(isCrouching&&Math.abs(analogMoveX)>.24&&playerActions[analogMoveX<0?'crouchTurnLeft':'crouchTurnRight'])setPlayerAction(analogMoveX<0?'crouchTurnLeft':'crouchTurnRight');
        else if(isCrouching)setPlayerAction(isCrouchWalking&&playerActions.crouchWalk?'crouchWalk':isCrouchWalking?'walk':'crouch');
        else if(isWalking){
        const locomotion=playerCarryActive&&playerActions.walkCarry?'walkCarry':forwardInput<-.1&&playerActions.walkBackward?'walkBackward':speed>5.5?'run':speed>4.2&&playerActions.jog?'jog':speed>3.2&&playerActions.walkBrisk?'walkBrisk':'walk';
        setPlayerAction(locomotion,false,.14);
      }
        else setPlayerAction('idle');
      }
      playerMixer.update(dt);
      // Keep thighs and calves close to their authored neutral alignment in mid-air.
      if(!isGrounded&&activePlayerAvatar){activePlayerAvatar.traverse(node=>{const neutral=node.userData?.artyJumpNeutralQuaternion;if(node.isBone&&neutral)node.quaternion.slerp(neutral,.62);});}
      updateRiggedWeaponPose(dt);
      if(activePlayerActionName==='walk'&&activePlayerAction)activePlayerAction.timeScale=THREE.MathUtils.clamp(speed/(isCoverWalking?2.2:isCrouchWalking?2.5:3.1),isCoverWalking?0.48:isCrouchWalking?0.5:0.72,isCoverWalking?0.72:isCrouchWalking?0.82:1.25);
      if((activePlayerActionName==='run'||activePlayerActionName==='sprint')&&activePlayerAction)activePlayerAction.timeScale=THREE.MathUtils.clamp(speed/7.5,0.82,1.35);
      if(activePlayerActionName==='crouch'&&activePlayerAction)activePlayerAction.timeScale=0.92;
      if(activePlayerActionName==='crouchWalk'&&activePlayerAction)activePlayerAction.timeScale=THREE.MathUtils.clamp(speed/2.1,0.68,1.05);
      if(activePlayerActionName==='cover'&&activePlayerAction)activePlayerAction.timeScale=0.9;
      if(activePlayerActionName==='coverWalk'&&activePlayerAction)activePlayerAction.timeScale=THREE.MathUtils.clamp(speed/2.0,0.62,1.0);
    }
    // Mint pedestrian is a high-detail static PBR mesh; add subtle whole-body locomotion
    // until a custom weighted version of this exact hero is exported with a skeleton.
    if(activePlayerAvatar&&activePlayerAvatarFile==='mint/pedestrian.glb'&&!activeVehicle){
      const moving=THREE.MathUtils.smoothstep(speed,.18,4.8);
      const bob=Math.abs(Math.sin(walkPhase*2))*.035*moving;
      activePlayerAvatar.position.y=(activePlayerAvatar.userData.artyBaseY||0)+bob;
      activePlayerAvatar.rotation.z=THREE.MathUtils.damp(activePlayerAvatar.rotation.z,-movementLean*.7,8,dt);
      activePlayerAvatar.rotation.x=THREE.MathUtils.damp(activePlayerAvatar.rotation.x,moving?-.025:0,7,dt);
      const breath=1+Math.sin(worldElapsed*2.2)*.002;
      activePlayerAvatar.scale.y=activePlayerAvatar.userData.artyBaseScaleY?activePlayerAvatar.userData.artyBaseScaleY*breath:activePlayerAvatar.scale.y;
    }
    if(fallbackAvatarGroup.visible&&!riderPoseActive&&!ragdollActive&&ragdollRecover<=0){
      const gaitBlend=THREE.MathUtils.damp(fallbackAvatarGroup.userData.gaitBlend||0,gaitAmount,10,dt);
      fallbackAvatarGroup.userData.gaitBlend=gaitBlend;
      const crouchBlend=isCrouching?.38:1;
      const gaitWeight=gaitBlend*crouchBlend;
      let pelvisBob=0;
      for(let i=0;i<2;i++){
        const phase=walkPhase+(i===0?0:Math.PI);
        const stride=Math.sin(phase),lift=Math.max(0,Math.cos(phase));
        const swing=stride*.48*gaitWeight,kneeFlex=lift*.72*gaitWeight;
        avatarLegs[i].rotation.x=swing;
        avatarLegs[i].rotation.z=(i===0?-.012:.012)+stride*.018*gaitWeight;
        avatarShins[i].rotation.x=-kneeFlex;
        avatarShoes[i].rotation.x=-lift*.16*gaitWeight-swing*.12;
        const idleSway=1-gaitBlend;
        avatarArms[i].rotation.x=-swing*.66+Math.sin(worldElapsed*1.35+i*.7)*.018*idleSway;
        avatarArms[i].rotation.z=(i===0?-.045:.045)+Math.sin(phase+Math.PI/2)*.035*gaitWeight+Math.sin(worldElapsed*1.1+i)*.012*idleSway;
        avatarForearms[i].rotation.x=-.16+Math.max(0,Math.sin(phase+Math.PI))*.24*gaitWeight+Math.sin(worldElapsed*1.6+i)*.012*idleSway;
        avatarForearms[i].rotation.z=(i===0?-.018:.018)+Math.sin(phase)*.025*gaitWeight;
        pelvisBob+=lift*.009*gaitWeight;
      }
      // Procedural two-hand weapon stance: blend the shoulders, elbows and wrists into an aiming pose.
      const weaponPose=!activeVehicle&&activeWeaponId!=='unarmed'&&(keys.ActionAim||['aim','shoot','shootDual','shootMilitary','reload'].includes(activePlayerActionName));
      if(weaponPose){
        const poseBlend=keys.ActionAim||activePlayerActionName==='aim'?1:.82;
        avatarArms[0].rotation.x=THREE.MathUtils.lerp(avatarArms[0].rotation.x,-1.08,poseBlend);
        avatarArms[0].rotation.z=THREE.MathUtils.lerp(avatarArms[0].rotation.z,-.22,poseBlend);
        avatarForearms[0].rotation.x=THREE.MathUtils.lerp(avatarForearms[0].rotation.x,-.72,poseBlend);
        avatarForearms[0].rotation.z=THREE.MathUtils.lerp(avatarForearms[0].rotation.z,-.12,poseBlend);
        avatarArms[1].rotation.x=THREE.MathUtils.lerp(avatarArms[1].rotation.x,-.94,poseBlend);
        avatarArms[1].rotation.z=THREE.MathUtils.lerp(avatarArms[1].rotation.z,.34,poseBlend);
        avatarForearms[1].rotation.x=THREE.MathUtils.lerp(avatarForearms[1].rotation.x,-.88,poseBlend);
        avatarForearms[1].rotation.z=THREE.MathUtils.lerp(avatarForearms[1].rotation.z,.18,poseBlend);
        torso.rotation.x=THREE.MathUtils.damp(torso.rotation.x,-.075,8,dt);
      }
      const breathing=1+Math.sin(worldElapsed*2.05)*.004*(1-gaitBlend);
      torso.scale.y=breathing;torso.position.y=1.05+pelvisBob;
      torso.rotation.x=THREE.MathUtils.damp(torso.rotation.x,isWalking?-.045:Math.sin(worldElapsed*1.2)*.006,7,dt);
      torso.rotation.y=THREE.MathUtils.damp(torso.rotation.y,Math.sin(walkPhase*.5)*.018*gaitWeight+Math.sin(worldElapsed*.72)*.012*(1-gaitBlend),5,dt);
      torso.rotation.z=THREE.MathUtils.damp(torso.rotation.z,-movementLean*.45+Math.sin(walkPhase)*.012*gaitWeight,7,dt);
      headGroup.rotation.x=THREE.MathUtils.damp(headGroup.rotation.x,isWalking?-.022:Math.sin(worldElapsed*1.7)*.004,6,dt);
      headGroup.rotation.y=THREE.MathUtils.damp(headGroup.rotation.y,Math.sin(worldElapsed*.55)*.018*(1-gaitBlend),5,dt);
      headGroup.rotation.z=THREE.MathUtils.damp(headGroup.rotation.z,Math.sin(walkPhase*.5)*.012*gaitWeight,5,dt);
    }
    if(riderPoseActive)applyMotorcycleRiderPose();
    // Small, weighted footfall bounce; jump height is owned by the jump controller above.
    if(!activeVehicle&&player.children.length&&isGrounded)player.position.y=PLAYER_GROUND_OFFSET+(ragdollActive?-.24:0)+(isWalking?Math.abs(Math.sin(walkPhase*2))*0.018*gaitAmount:0);
    // Advance short-lived blood droplets with gravity and ground fade.
    for(let i=playerBloodDrops.length-1;i>=0;i--){
      const item=playerBloodDrops[i];item.life-=dt;item.velocity.y-=7.8*dt;item.mesh.position.addScaledVector(item.velocity,dt);
      if(item.mesh.position.y<.035){item.mesh.position.y=.035;item.velocity.set(0,0,0);}
      item.mesh.material=playerWoundMaterials.blood;
      item.mesh.scale.setScalar(THREE.MathUtils.clamp(item.life/.35,0,1));
      if(item.life<=0){scene.remove(item.mesh);item.mesh.geometry?.dispose?.();playerBloodDrops.splice(i,1);}
    }
    // Orbit camera yaw is deliberately not coupled to the vehicle/player heading.
    cameraOffset.set(Math.sin(yaw)*(activeVehicle?7.4:5.05),activeVehicle?3.25:2.55+pitch*1.55,-Math.cos(yaw)*(activeVehicle?7.4:5.05));
    if(vehicleDoorMotion){
      let settled=true;
      for(const part of vehicleDoorMotion.parts){part.node.rotation.y=THREE.MathUtils.damp(part.node.rotation.y,part.target,9,dt);if(Math.abs(part.node.rotation.y-part.target)>.025)settled=false;}
      if(settled){const motion=vehicleDoorMotion;if(motion.opening&&motion.closeAfterOpen&&motion.vehicle===activeVehicle){motion.opening=false;for(const part of motion.parts)part.target=part.base;window.dispatchEvent(new CustomEvent('game-vehicle-door',{detail:{action:'close'}}));}else vehicleDoorMotion=null;}
    }
    camera.position.copy(player.position).add(cameraOffset);
    lookAt.copy(player.position).add(new THREE.Vector3(0,1.36,0));
    lookAt.x+=Math.sin(yaw)*2.05;lookAt.z+=Math.cos(yaw)*2.05;
    camera.lookAt(lookAt);
    worldBuilder.update();
    // Aim detection uses the center camera ray; NPCs only react when the player is actually aiming a weapon at them.
    const weaponAiming=!activeVehicle&&activeWeaponId!=='unarmed'&&!!keys.ActionAim;
    if(weaponAiming)npcAimRaycaster.setFromCamera(npcAimScreenCenter,camera);
    // Pedestrians use articulated ragdoll on hard vehicle impacts, then recover into their walk cycle.
    for(const npc of npcControllers){
      if(activeVehicle&&Math.abs(vehicleSpeed)>3.2&&npc.ragdollTimer<=0&&npc.ragdollRecover<=0){
        const dx=npc.model.position.x-activeVehicle.position.x,dz=npc.model.position.z-activeVehicle.position.z;
        if(dx*dx+dz*dz<7.2){const sign=vehicleSpeed>=0?1:-1;startNpcRagdoll(npc,Math.cos(activeVehicle.rotation.y)*sign*vehicleSpeed,Math.sin(activeVehicle.rotation.y)*sign*vehicleSpeed);}
      }
      if(updateNpcRagdoll(npc,dt))continue;
      if(npc.inVehicle&&npc.vehicleEscapeCar){
        const car=npc.vehicleEscapeCar;
        // Keep the NPC animated while seated and blend the rig into a two-hand steering pose.
        if(npc.mixer)npc.mixer.update(dt);
        for(const item of npc.bones){
          const name=(item.bone.name||'').toLowerCase();
          const side=/left|\.l\b|_l\b/.test(name)?-1:1;
          if(/upper.?arm|shoulder/i.test(name)){
            item.bone.rotation.x=THREE.MathUtils.damp(item.bone.rotation.x,item.base.x-.72,8,dt);
            item.bone.rotation.z=THREE.MathUtils.damp(item.bone.rotation.z,item.base.z+side*.42,8,dt);
          }else if(/lower.?arm|forearm/i.test(name)){
            item.bone.rotation.x=THREE.MathUtils.damp(item.bone.rotation.x,item.base.x-1.02,8,dt);
            item.bone.rotation.z=THREE.MathUtils.damp(item.bone.rotation.z,item.base.z-side*.12,8,dt);
          }
        }
        // Score several forward corridors instead of randomly alternating left/right.
        // This gives a stable, smooth avoidance path around buildings and nearby vehicles.
        const laneBlocked=(heading,distance)=>{
          const px=car.position.x+Math.sin(heading)*distance,pz=car.position.z+Math.cos(heading)*distance;
          for(const collider of worldCollisionBoxes){
            const b=collider.bounds;
            if(b.max.y<car.position.y+.25||b.min.y>car.position.y+2.15)continue;
            if(px>b.min.x-1.65&&px<b.max.x+1.65&&pz>b.min.z-1.65&&pz<b.max.z+1.65)return true;
          }
          for(const other of driveableVehicles){
            if(!other||other===car||!other.visible)continue;
            const dx=px-other.position.x,dz=pz-other.position.z;
            if(dx*dx+dz*dz<16)return true;
          }
          return false;
        };
        const offsets=[-1.05,-.72,-.4,-.2,0,.2,.4,.72,1.05];
        let bestOffset=0,bestScore=-Infinity,bestClearance=0;
        const priorSteer=npc.escapeSteer||0;
        const awayX=car.position.x-player.position.x,awayZ=car.position.z-player.position.z;
        const awayLength=Math.max(.01,Math.hypot(awayX,awayZ));
        for(const offset of offsets){
          const candidate=car.rotation.y+offset;
          let clearance=0,blocked=false,roadScore=0,awayScore=0;
          for(const distance of [3.8,6.8,10.2]){
            if(laneBlocked(candidate,distance)){blocked=true;break;}
            clearance+=distance;
            const sampleX=car.position.x+Math.sin(candidate)*distance;
            const sampleZ=car.position.z+Math.cos(candidate)*distance;
            roadScore+=scoreRoadCorridor(sampleX,sampleZ,candidate);
            awayScore+=(Math.sin(candidate)*awayX+Math.cos(candidate)*awayZ)/awayLength;
          }
          // Prefer connected asphalt, forward progress away from the threat, and smooth steering.
          const score=(blocked?-100:clearance)+roadScore*1.15+awayScore*2.2-Math.abs(offset)*3.2-Math.abs(offset-priorSteer)*1.7;
          if(score>bestScore){bestScore=score;bestOffset=offset;bestClearance=clearance;}
        }
        const hasRoute=bestScore>-50;
        const desiredSteer=hasRoute?bestOffset:0;
        npc.escapeSteer=THREE.MathUtils.damp(priorSteer,desiredSteer,hasRoute?2.8:1.4,dt);
        npc.escapeHeading??=car.rotation.y;
        npc.escapeHeading+=npc.escapeSteer*1.25*dt;
        const angleDelta=Math.atan2(Math.sin(npc.escapeHeading-car.rotation.y),Math.cos(npc.escapeHeading-car.rotation.y));
        car.rotation.y+=angleDelta*(1-Math.exp(-2.4*dt));
        npc.escapeBlockedTime=hasRoute?0:(npc.escapeBlockedTime||0)+dt;
        // Brake when boxed in; reverse briefly if no forward corridor opens.
        const reversing=!hasRoute&&npc.escapeBlockedTime>2.2;
        const desiredSpeed=hasRoute?(bestClearance>=18?12.5:8.2):(reversing?-3.2:0);
        npc.escapeSpeed=THREE.MathUtils.damp(npc.escapeSpeed||0,desiredSpeed,hasRoute?2.0:3.4,dt);
        const escapeSpeed=npc.escapeSpeed;
        const previousX=car.position.x,previousZ=car.position.z;
        const movementHeading=escapeSpeed<0?car.rotation.y+Math.PI:car.rotation.y;
        car.position.x+=Math.sin(movementHeading)*escapeSpeed*dt;
        car.position.z+=Math.cos(movementHeading)*escapeSpeed*dt;
        const hit=resolveWorldCollision(car,previousX,previousZ,1.55);
        if(hit){
          car.position.x=previousX;car.position.z=previousZ;
          npc.escapeSpeed=0;
          npc.escapeBlockedTime=(npc.escapeBlockedTime||0)+dt;
        }
        npc.escapeDistance+=Math.abs(escapeSpeed)*dt;
        if(npc.escapeDistance>145){
          car.visible=false;car.userData.hiddenAfterNpcEscape=true;car.userData.npcReservedBy=null;
          npc.model.visible=false;npc.model.removeFromParent();npc.inVehicle=false;
          npc.vehicleEscapeCar=null;npc.vehicleEscapeState='';npc.escapeDistance=0;
        }
        continue;
      }
      if(npc.vehicleEscapeState==='entering'&&npc.vehicleEscapeCar){
        npc.vehicleEnterTimer-=dt;
        if(npc.mixer&&npc.enterVehicleAction&&npc.activeAction!==npc.enterVehicleAction){npc.activeAction?.fadeOut?.(.12);npc.enterVehicleAction.reset().fadeIn(.12).play();npc.activeAction=npc.enterVehicleAction;}
        if(npc.vehicleEnterTimer<=0){
          const car=npc.vehicleEscapeCar;
          // Keep the pedestrian visible as a seated passenger/driver, parented to the vehicle so it follows every turn and acceleration.
          car.attach(npc.model);
          npc.model.position.set(-0.36,0.58,0.02);
          npc.model.rotation.set(0,0,0);
          npc.model.visible=true;npc.model.userData.hiddenByVehicle=false;
          npc.inVehicle=true;npc.vehicleEscapeState='driving';npc.escapeDistance=0;
          if(npc.enterVehicleAction&&npc.activeAction===npc.enterVehicleAction){npc.enterVehicleAction.fadeOut?.(.12);npc.activeAction=null;}
          if(npc.idleAction){npc.idleAction.reset().fadeIn(.15).play();npc.activeAction=npc.idleAction;}
          animateVehicleDoors(car,false,false);
        }
        continue;
      }
      const toNpc=npc.model.position.clone().add(new THREE.Vector3(0,1.05,0)).sub(camera.position);
      const alongAim=weaponAiming?toNpc.dot(npcAimRaycaster.ray.direction):-1;
      const lateralAim=weaponAiming&&alongAim>0?toNpc.clone().addScaledVector(npcAimRaycaster.ray.direction,-alongAim).length():Infinity;
      npc.aimed=weaponAiming&&alongAim<34&&alongAim>0&&lateralAim<Math.max(1.15,npc.model.userData.aimRadius||1.35);
      const playerDistance=Math.hypot(npc.model.position.x-player.position.x,npc.model.position.z-player.position.z);
      if(keys.ActionFire&&activeWeaponId!=='unarmed'&&playerDistance<42&&!npc.aimed){
        npc.panicTimer=Math.max(npc.panicTimer,4.5);
        const dx=npc.model.position.x-player.position.x,dz=npc.model.position.z-player.position.z,len=Math.max(.01,Math.hypot(dx,dz));
        npc.fleeTarget=new THREE.Vector3(npc.model.position.x+dx/len*28,0,npc.model.position.z+dz/len*28);
        if(!npc.vehicleEscapeCar){
          let escapeCar=null,escapeDistance=25;
          for(const candidate of driveableVehicles){
            if(!candidate?.visible||candidate===activeVehicle||candidate.userData?.npcReservedBy||!candidate.userData?.doorParts?.length)continue;
            const d=Math.hypot(candidate.position.x-npc.model.position.x,candidate.position.z-npc.model.position.z);
            if(d<escapeDistance){escapeCar=candidate;escapeDistance=d;}
          }
          if(escapeCar){npc.vehicleEscapeCar=escapeCar;npc.vehicleEscapeState='approach';escapeCar.userData.npcReservedBy=npc;const yaw=escapeCar.rotation.y;npc.fleeTarget=new THREE.Vector3(escapeCar.position.x+Math.cos(yaw)*2.05,0,escapeCar.position.z-Math.sin(yaw)*2.05);}
        }
      }
      if(npc.aimed){npc.panicTimer=0;npc.fleeTarget=null;if(npc.vehicleEscapeState==='approach'&&npc.vehicleEscapeCar){npc.vehicleEscapeCar.userData.npcReservedBy=null;npc.vehicleEscapeCar=null;npc.vehicleEscapeState='';}}
      else npc.panicTimer=Math.max(0,npc.panicTimer-dt);
      const desiredNpcAction=npc.aimed?(npc.handsUpAction||npc.idleAction):npc.panicTimer>0?(npc.runAction||npc.walkAction):npc.wait>0?(npc.idleAction||npc.walkAction):npc.walkAction;
      if(npc.mixer&&desiredNpcAction&&npc.activeAction!==desiredNpcAction){
        npc.activeAction?.fadeOut?.(.18);desiredNpcAction.reset().fadeIn(.18).play();npc.activeAction=desiredNpcAction;
      }
      // Keep footstep/limb cycles synchronized with actual eased movement speed.
      npc.phase+=dt*npc.currentSpeed*5.2;
      if(npc.mixer){npc.mixer.update(dt);if(npc.activeAction)npc.activeAction.timeScale=npc.aimed?1:npc.panicTimer>0?1.22:1;}
      // Apply a lightweight upper-arm surrender pose after the clip mixer so it also works when no hands-up clip exists.
      if(npc.aimed&&npc.mixer){for(const item of npc.bones){const name=(item.bone.name||'').toLowerCase();if(/upper.?arm|shoulder/i.test(name)){const side=/left|\.l\b|_l\b/.test(name)?-1:1;item.bone.rotation.z=item.base.z+side*1.28;item.bone.rotation.x=item.base.x-.28;}}}
      if(!npc.mixer&&npc.bones.length){
        for(const item of npc.bones){
          const name=(item.bone.name||'').toLowerCase();
          const arm=/upper.?arm|shoulder/i.test(name);
          if(npc.aimed&&arm){const side=/left|\.l\b|_l\b/.test(name)?-1:1;item.bone.rotation.z=item.base.z+side*1.28;item.bone.rotation.x=item.base.x-.28;}
          else if(arm){item.bone.rotation.z=THREE.MathUtils.damp(item.bone.rotation.z,item.base.z,8,dt);item.bone.rotation.x=THREE.MathUtils.damp(item.bone.rotation.x,item.base.x,8,dt);}
          else {const swing=Math.sin(npc.phase+(item.phase||0))*(/arm|forearm/i.test(name)?0.34:0.48);item.bone.rotation.x=item.base.x+(npc.aimed?0:swing);}
        }
      }
      // Daily civilian schedules: commute, errands, recreation and returning home.
      // Each pedestrian keeps a small local route so the behavior remains cheap on mobile.
      if(npc.panicTimer<=0&&!npc.aimed&&!npc.inVehicle&&npc.vehicleEscapeState!=='approach'){
        const slot=gameHours<5?0:gameHours<9?1:gameHours<16?2:gameHours<20?3:4;
        if(npc.routineSlot!==slot){
          npc.routineSlot=slot;
          const hx=npc.homeX,hz=npc.homeZ,side=npc.routineSide||1,variant=npc.routineIndex%4;
          const activity=slot===0?'พักผ่อนที่บ้าน':slot===1?'เดินทางไปทำงาน':slot===2?'ออกไปซื้อของและทำธุระ':slot===3?'พักผ่อนที่สวนและพื้นที่สาธารณะ':'เดินทางกลับบ้าน';
          npc.routineActivity=activity;
          const routes=[
            [[0,1],[side*.8,2],[side*.3,1],[-side*.4,.5]],
            [[0,7],[side*4,12],[side*4,19],[side,25]],
            [[side*7,5],[side*11,11],[side*7,17],[0,21]],
            [[-side*6,6],[-side*11,12],[-side*7,18],[0,22]],
            [[0,8],[-side*4,13],[-side*2,6],[0,1]]
          ];
          const route=routes[slot];
          npc.points=route.map(([ox,oz],i)=>new THREE.Vector3(hx+ox+(variant%2?1.1:0),0,hz+oz+(variant===3&&i===1?1.4:0)));
          npc.point=0;npc.wait=slot===0?1.8:slot===2?1.25:slot===3?2.1:.35;
        }
      }
      const target=npc.aimed?npc.model.position:npc.panicTimer>0&&npc.fleeTarget?npc.fleeTarget:npc.points[npc.point];
      const dx=target.x-npc.model.position.x,dz=target.z-npc.model.position.z;
      const distance=Math.hypot(dx,dz);
      if(npc.aimed){npc.currentSpeed=THREE.MathUtils.damp(npc.currentSpeed,0,7,dt);if(npc.mixer&&npc.activeAction)npc.activeAction.timeScale=1;}
      else if((npc.panicTimer>0||npc.vehicleEscapeState==='approach')&&npc.fleeTarget){
        npc.currentSpeed=THREE.MathUtils.damp(npc.currentSpeed,npc.vehicleEscapeState==='approach'?npc.speed*1.7:npc.speed*2.65,4.5,dt);
        const step=Math.min(distance,npc.currentSpeed*dt);if(distance>.01){npc.model.position.x+=dx/distance*step;npc.model.position.z+=dz/distance*step;}
        if(npc.vehicleEscapeState==='approach'&&distance<1.35&&npc.vehicleEscapeCar){animateVehicleDoors(npc.vehicleEscapeCar,true,false);npc.vehicleEscapeState='entering';npc.vehicleEnterTimer=.78;npc.currentSpeed=0;continue;}
        const desiredYaw=Math.atan2(dx,dz),yawDelta=Math.atan2(Math.sin(desiredYaw-npc.model.rotation.y),Math.cos(desiredYaw-npc.model.rotation.y));npc.model.rotation.y+=yawDelta*(1-Math.exp(-10*dt));npc.model.position.y=npc.baseY+Math.abs(Math.sin(npc.phase*1.45))*.035;
      }
      else if(distance<0.45){npc.point=(npc.point+1)%npc.points.length;const pause=(npc.routineSlot===2||npc.routineSlot===3)?1.8:0.9;npc.wait=pause+(npc.point%3)*0.35;}
      else if(npc.wait>0){npc.wait-=dt;npc.currentSpeed=THREE.MathUtils.damp(npc.currentSpeed,0,5,dt);}
      else{
        // Pedestrians ease into turns and naturally slow as they approach a waypoint.
        const approachFactor=THREE.MathUtils.clamp(distance/1.8,0.22,1);
        const targetSpeed=npc.speed*approachFactor;
        npc.currentSpeed=THREE.MathUtils.damp(npc.currentSpeed,targetSpeed,3.2,dt);
        const step=Math.min(distance,npc.currentSpeed*dt);
        npc.model.position.x+=dx/distance*step;
        npc.model.position.z+=dz/distance*step;
        // Ease the body toward the walking direction instead of snapping at each waypoint.
        const desiredYaw=Math.atan2(dx,dz);
        const yawDelta=Math.atan2(Math.sin(desiredYaw-npc.model.rotation.y),Math.cos(desiredYaw-npc.model.rotation.y));
        npc.model.rotation.y+=yawDelta*(1-Math.exp(-8*dt));
        npc.model.position.y=npc.baseY+Math.abs(Math.sin(npc.phase))*0.025;
        if(npc.mixer){const animationRate=THREE.MathUtils.clamp(npc.currentSpeed/Math.max(npc.speed,0.01),0,1.2);npc.mixer.timeScale=1;if(npc.activeAction)npc.activeAction.timeScale=animationRate;}
        else if(npc.bones.length){for(const item of npc.bones){const limbName=(item.bone.name||'').toLowerCase(),arm=/arm|forearm/i.test(limbName),swing=Math.sin(npc.phase+(item.phase||0))*(arm?0.34:0.58)*THREE.MathUtils.clamp(npc.currentSpeed/Math.max(npc.speed,0.01),0,1);item.bone.rotation.x=item.base.x+(arm?-swing:swing);}}
      }
    }
    // Distance-based visibility limits detailed GLB draw calls on mobile devices.
    frame+=dt;
    if(frame>=0.35) {
      frame=0;
      const limits=new Map();
      for(const building of distanceManagedBuildings) {
        const dx=building.detail.position.x-player.position.x,dz=building.detail.position.z-player.position.z,distSq=dx*dx+dz*dz;
        building.proxy.position.set(building.detail.position.x,building.detail.position.y+(building.detail.userData.editorHeight||0)*building.detail.scale.y/2,building.detail.position.z);
        building.proxy.rotation.y=building.detail.rotation.y;building.proxy.scale.copy(building.detail.scale);
        let detailSq=limits.get(building.detailDistance);
        if(!detailSq){detailSq=building.detailDistance*building.detailDistance;limits.set(building.detailDistance,detailSq);}
        let proxySq=limits.get(building.proxyDistance);
        if(!proxySq){proxySq=building.proxyDistance*building.proxyDistance;limits.set(building.proxyDistance,proxySq);}
        const showDetail=distSq<=detailSq;
        building.detail.visible=showDetail;
        building.proxy.visible=!showDetail&&distSq<=proxySq;
      }
      for(const model of distanceManagedModels) {
        const limit=model.userData.maxViewDistance||300;
        let limitSq=limits.get(limit);
        if(!limitSq){limitSq=limit*limit;limits.set(limit,limitSq);}
        const dx=model.position.x-player.position.x;
        const dz=model.position.z-player.position.z;
        model.visible=!model.userData.hiddenByVehicle&&!model.userData.hiddenAfterNpcEscape&&(dx*dx+dz*dz)<=limitSq;
      }
    }
    if(rapierReady&&rapierWorld&&rapierController&&rapierPlayerBody&&rapierPlayerCollider){
      if(activeVehicle||ragdollActive){
        // Keep the kinematic capsule aligned while the avatar is hidden in a vehicle
        // or temporarily ragdolled, so exiting either state cannot snap back to an old pose.
        rapierPlayerBody.setNextKinematicTranslation({x:player.position.x,y:PLAYER_GROUND_OFFSET+0.825,z:player.position.z});
        rapierWorld.step();
        rapierLastPosition={x:player.position.x,z:player.position.z};
      }else{
        const previous=rapierLastPosition||{x:player.position.x,z:player.position.z};
        const desired=new RAPIER.Vector3(player.position.x-previous.x,0,player.position.z-previous.z);
        rapierController.computeColliderMovement(rapierPlayerCollider,desired);
        const movement=rapierController.computedMovement();
        rapierPlayerBody.setNextKinematicTranslation({x:previous.x+movement.x,y:PLAYER_GROUND_OFFSET+0.825,z:previous.z+movement.z});
        rapierWorld.step();
        const physicsPosition=rapierPlayerBody.translation();
        player.position.x=physicsPosition.x;player.position.z=physicsPosition.z;
        rapierLastPosition={x:physicsPosition.x,z:physicsPosition.z};
      }
    }
    renderer.render(scene,camera);
    lastRenderStats={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};
    }catch(error){
      cancelAnimationFrame(raf);
      showRuntimePanel('เกมหยุดระหว่างประมวลผลฉาก 3D: '+String(error?.message||error)+'\n'+String(error?.stack||'').slice(0,1800)+'\n\nDraw calls: '+lastRenderStats.calls+' | Triangles: '+lastRenderStats.triangles+' | Geometries: '+lastRenderStats.geometries+' | Textures: '+lastRenderStats.textures+'\nกรุณาถ่ายภาพหน้าจอนี้ส่งกลับมาเพื่อตรวจสอบ');
    }
  };
  animate();

  return ()=>{
    worldDisposed=true;
    if(rapierWorld){try{rapierWorld.free();}catch{}}
    if(hdriEnvironmentTarget)hdriEnvironmentTarget.dispose();
    pmremGenerator.dispose();
    cancelAnimationFrame(raf);
    worldBuilder.dispose();
    renderer.domElement.removeEventListener('webglcontextlost',onContextLost,false);
    renderer.domElement.removeEventListener('webglcontextrestored',onContextRestored,false);
    if(runtimePanel&&runtimePanel.parentNode)runtimePanel.parentNode.removeChild(runtimePanel);
    modelLoadActive = false;
    window.removeEventListener('keydown',onKeyDown);
    window.removeEventListener('keyup',onKeyUp);
    window.removeEventListener('game-camera-drag',onCameraDrag);
    window.removeEventListener('game-toggle-vehicle',onToggleVehicle);
    window.removeEventListener('game-admin-spawn-vehicle',onAdminSpawnVehicle);
    window.removeEventListener('game-admin-spawn-weapon',onAdminSpawnWeapon);
    window.removeEventListener('game-analog-move',onAnalogMove);
    window.removeEventListener('game-fresh-input',onFreshInput);
    window.removeEventListener('game-auto-walk',onAutoWalk);
    window.removeEventListener('game-stop-walk',onStopWalk);
    window.removeEventListener('game-fresh-run',onFreshRun);
    window.removeEventListener('game-fresh-action',onFreshAction);window.removeEventListener('game-weapon-change',onGameWeaponChange);
    window.removeEventListener('game-fresh-release',onFreshRelease);window.removeEventListener('game-change-outfit',onAvatarOutfit);window.removeEventListener('game-change-character',onAvatarCharacter);window.removeEventListener('game-profile-change',onAvatarProfile);
    window.removeEventListener('game-play-animation',onGamePlayAnimation);
    window.removeEventListener('pointerdown',startCityAmbience);
    window.removeEventListener('keydown',startCityAmbience);
    if(cityAudioContext){try{cityAmbienceNodes.forEach(node=>{try{node.stop?.();}catch{}try{node.disconnect?.();}catch{}});cityAudioContext.close?.();}catch{}cityAudioContext=null;cityAmbienceNodes=[];}
    window.removeEventListener('game-weather-change',onWeatherChange);
    window.dispatchEvent(new CustomEvent('game-rpg-nearby',{detail:{activity:null}}));
    window.removeEventListener('game-graphics-change',onGraphicsChange);
    if(observer)observer.disconnect();else window.removeEventListener('resize',resize);
    const disposedGeometries=new Set(),disposedMaterials=new Set();
    scene.traverse(o=>{
      if(o.geometry&&!disposedGeometries.has(o.geometry)){disposedGeometries.add(o.geometry);o.geometry.dispose();}
      if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])if(!disposedMaterials.has(m)){disposedMaterials.add(m);m.dispose();}
    });
    waterTexture.dispose();
    contactShadowTexture.dispose();
    asphaltReliefTexture.dispose();
    for(const texture of generatedSurfaceMaps)texture.dispose();
    foliageShadowTexture.dispose();
    rainGeometry.dispose();rainMaterial.dispose();
    renderer.dispose();
    if(renderer.domElement.parentNode===host)host.removeChild(renderer.domElement);
  };
}
