import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinnedModel } from 'three/addons/utils/SkeletonUtils.js';

/**
 * ARTYWORLD CRIME V8.8
 * A self-contained, streamed metropolitan district built from the existing verified
 * GLB library. It intentionally lives outside the legacy map builder so the new city
 * can be iterated without destabilising player/vehicle physics.
 */
const capturedScenes = new Set();
const originalSceneAdd = THREE.Scene.prototype.add;
THREE.Scene.prototype.add = function patchedSceneAdd(...objects) {
  capturedScenes.add(this);
  return originalSceneAdd.apply(this, objects);
};

const BASE = import.meta.env.BASE_URL || './';
const MODEL_ROOT = `${BASE}assets/models/`;
const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 900;
const loader = new GLTFLoader();
const cache = new Map();
const state = {
  built: false,
  scene: null,
  player: { x: 1840, z: -56 },
  metroGroup: null,
  northGroup: null,
  mixers: [],
  walkers: [],
  traffic: [],
  clock: new THREE.Clock(),
  raf: 0
};

const material = (color, roughness = 0.85, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra });

function box(parent, w, h, d, mat, x, y, z, cast = false) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast && !mobile;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, radiusTop, radiusBottom, height, mat, x, y, z, segments = 12) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    mat
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = !mobile;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeTextPlane(text, subtitle, width = 18, height = 3.6, background = '#174b66') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#f1d482';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 74px system-ui, sans-serif';
  ctx.fillText(text, canvas.width / 2, 105);
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 190);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, transparent: true })
  );
  plane.userData.disposeTexture = texture;
  return plane;
}

function loadGLB(file) {
  if (!cache.has(file)) {
    cache.set(file, loader.loadAsync(`${MODEL_ROOT}${file}`).catch(error => {
      console.warn('[ArtyWorld V8.8] GLB unavailable:', file, error);
      return null;
    }));
  }
  return cache.get(file);
}

function fittedClone(gltf, target, fitLongest = false) {
  const source = gltf?.scene;
  if (!source) return null;
  const hasSkin = (() => {
    let result = false;
    source.traverse(node => { if (node.isSkinnedMesh) result = true; });
    return result;
  })();
  const model = hasSkin ? cloneSkinnedModel(source) : source.clone(true);
  model.updateMatrixWorld(true);
  const before = new THREE.Box3().setFromObject(model);
  if (before.isEmpty()) return model;
  const size = before.getSize(new THREE.Vector3());
  const basis = fitLongest ? Math.max(size.x, size.y, size.z) : Math.max(size.y, 0.001);
  model.scale.setScalar(target / basis);
  model.updateMatrixWorld(true);
  const after = new THREE.Box3().setFromObject(model);
  const center = after.getCenter(new THREE.Vector3());
  model.position.set(-center.x, -after.min.y, -center.z);
  model.traverse(node => {
    if (!node.isMesh) return;
    node.castShadow = !mobile;
    node.receiveShadow = true;
    for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
      if (mat?.map) mat.map.colorSpace = THREE.SRGBColorSpace;
    }
  });
  return model;
}

async function placeGLB(parent, spec) {
  const gltf = await loadGLB(spec.file);
  if (!gltf || !parent.parent) return null;
  const model = fittedClone(gltf, spec.height, !!spec.fitLongest);
  if (!model) return null;
  model.position.x += spec.x;
  model.position.z += spec.z;
  model.rotation.y = spec.rotation || 0;
  model.name = spec.label || spec.file;
  model.userData.cityV88 = true;
  model.userData.worldSolid = spec.solid !== false;
  model.userData.editorSelectable = true;
  model.userData.editorKind = spec.kind || 'building';
  model.userData.editorLabel = spec.label || 'อาคารเมือง V8.8';
  model.userData.editorKey = `v88:${spec.file}:${spec.x}:${spec.z}`;
  parent.add(model);
  if (model.userData.worldSolid) {
    window.dispatchEvent(new CustomEvent('game-world-collider-register', { detail: { object: model } }));
  }
  window.dispatchEvent(new CustomEvent('game-builder-register', { detail: { object: model } }));
  return { model, gltf };
}

function makeRoad(parent, x, z, width, depth, roadMat, lineMat, axis = 'x') {
  box(parent, width, 0.22, depth, roadMat, x, -0.13, z);
  const length = axis === 'x' ? width : depth;
  for (let n = -length / 2 + 12; n < length / 2 - 6; n += 22) {
    if (axis === 'x') box(parent, 8, 0.035, 0.16, lineMat, x + n, 0.025, z);
    else box(parent, 0.16, 0.035, 8, lineMat, x, 0.025, z + n);
  }
}

function addStreetLight(parent, x, z, rotation = 0) {
  const poleMat = material(0x4b5961, 0.52, { metalness: 0.55 });
  const lampMat = material(0xffd59a, 0.34, {
    emissive: 0xff9d45,
    emissiveIntensity: 0.7
  });
  const group = new THREE.Group();
  cylinder(group, 0.075, 0.12, 6.2, poleMat, 0, 3.1, 0, 9);
  box(group, 1.15, 0.1, 0.1, poleMat, 0.48, 6.05, 0);
  box(group, 0.5, 0.16, 0.32, lampMat, 1.0, 5.98, 0);
  group.position.set(x, 0, z);
  group.rotation.y = rotation;
  group.userData.worldSolid = false;
  parent.add(group);
}

function addTree(parent, x, z, scale = 1) {
  const trunk = material(0x69513d, 0.95);
  const leaf = material(0x3f6f45, 0.92);
  const group = new THREE.Group();
  cylinder(group, 0.14, 0.22, 2.9, trunk, 0, 1.45, 0, 8);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 1), leaf);
  crown.position.y = 3.45;
  crown.scale.set(1.05, 1.3, 1.05);
  crown.castShadow = !mobile;
  group.add(crown);
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  parent.add(group);
}

function buildMetroDetails(scene) {
  const group = new THREE.Group();
  group.name = 'V8.8 metropolitan street-life pass';
  scene.add(group);
  state.metroGroup = group;

  const concrete = material(0x92948d, 0.93);
  const dark = material(0x26323a, 0.78);
  const white = material(0xe8e7df, 0.8);
  const yellow = material(0xe2bd4e, 0.75);
  const planter = material(0x7f817a, 0.94);

  // A readable public plaza immediately beside the new player spawn.
  box(group, 150, 0.16, 116, concrete, 1815, 0.02, 28);
  for (const z of [-22, 18, 58]) {
    for (const x of [1750, 1785, 1820, 1855, 1890]) {
      box(group, 2.3, 0.035, 0.15, white, x, 0.13, z);
    }
  }
  for (const [x, z] of [[1745,-14],[1888,-14],[1745,67],[1888,67]]) {
    box(group, 2.8, 0.48, 2.8, planter, x, 0.29, z);
    addTree(group, x, z, 0.88);
  }
  const fountainWater = material(0x55b8d4, 0.18, {
    transparent: true,
    opacity: 0.76,
    metalness: 0.14,
    roughness: 0.12
  });
  cylinder(group, 7.2, 7.8, 0.6, dark, 1815, 0.3, 28, 28);
  cylinder(group, 6.6, 6.6, 0.18, fountainWater, 1815, 0.66, 28, 28);
  cylinder(group, 0.8, 1.15, 3.1, dark, 1815, 1.7, 28, 18);

  for (let x = 1510; x <= 2690; x += 92) {
    addStreetLight(group, x, -52, Math.PI);
    addStreetLight(group, x, -104, 0);
  }
  for (let x = 1530; x <= 2670; x += 70) {
    if (Math.abs(x - 1815) < 100) continue;
    addTree(group, x, -48, 0.72);
    addTree(group, x, -108, 0.72);
  }

  // Three clear zebra crossings reinforce the denser downtown road hierarchy.
  for (const centre of [1700, 2100, 2500]) {
    for (let stripe = -4; stripe <= 4; stripe++) {
      box(group, 0.65, 0.04, 13, white, centre + stripe * 1.25, 0.035, -78);
    }
    box(group, 18, 0.04, 0.18, yellow, centre, 0.04, -96);
    box(group, 18, 0.04, 0.18, yellow, centre, 0.04, -60);
  }

  const sign = makeTextPlane('เคหะมหานคร', 'LIVING CITY • OPEN WORLD', 22, 4.8, '#183f59');
  sign.position.set(1815, 7.2, 79);
  group.add(sign);
}

async function buildNorthDistrict(scene) {
  const group = new THREE.Group();
  group.name = 'V8.8 north civic, cultural and canal district';
  scene.add(group);
  state.northGroup = group;

  const asphalt = material(0x3f4649, 0.97);
  const line = material(0xe7e5d8, 0.72);
  const concrete = material(0x9a9b93, 0.93);
  const water = material(0x4d9cb6, 0.12, {
    transparent: true,
    opacity: 0.75,
    metalness: 0.17,
    roughness: 0.16
  });
  const green = material(0x5f7953, 1);

  // Connected avenue from the original southern estate into a new civic centre.
  makeRoad(group, 0, 2290, 26, 1880, asphalt, line, 'z');
  for (const z of [1750, 2200, 2650, 3100]) {
    makeRoad(group, 0, z, 2500, 18, asphalt, line, 'x');
  }
  makeRoad(group, -1000, 2425, 14, 1350, asphalt, line, 'z');
  makeRoad(group, 1000, 2425, 14, 1350, asphalt, line, 'z');

  // Sidewalks and a central civic park.
  for (const side of [-1, 1]) {
    box(group, 4.2, 0.14, 1840, concrete, side * 16, 0.02, 2290);
    for (const z of [1750, 2200, 2650, 3100]) {
      box(group, 2470, 0.14, 3.6, concrete, 0, 0.02, z + side * 12.5);
    }
  }
  box(group, 330, 0.18, 260, concrete, 0, 0.03, 2425);
  box(group, 300, 0.12, 225, green, 0, 0.13, 2425);
  for (const [x, z] of [[-130,2330],[-65,2330],[65,2330],[130,2330],[-130,2520],[-65,2520],[65,2520],[130,2520]]) {
    addTree(group, x, z, 1.05);
  }
  for (const [x, z] of [[-150,2308],[150,2308],[-150,2542],[150,2542]]) addStreetLight(group, x, z);

  // Khlong Arty: visible Thai canal with two road bridges and a pedestrian bridge.
  box(group, 1060, 0.32, 35, water, -670, -0.18, 2810);
  box(group, 1060, 0.32, 35, water, 670, -0.18, 2810);
  for (const side of [-1, 1]) {
    box(group, 2440, 0.62, 2.5, concrete, 0, -0.02, 2810 + side * 19);
  }
  box(group, 34, 0.42, 48, concrete, 0, 0.06, 2810);
  for (const side of [-1, 1]) box(group, 0.42, 1.1, 48, concrete, side * 16.5, 0.68, 2810);

  const specs = [
    { file:'mint/modern-shopping-mall.glb', x:-700, z:1960, height:25, label:'ห้างเคหะมหานคร', kind:'mall' },
    { file:'mint/department-store.glb', x:-350, z:1960, height:18, label:'ศูนย์การค้าเมืองเหนือ', kind:'department' },
    { file:'mint/bus-station.glb', x:350, z:1960, height:8, label:'สถานีขนส่งเมืองเหนือ', kind:'busStation' },
    { file:'mint/modern-gas-station.glb', x:760, z:1960, height:8, label:'สถานีบริการน้ำมัน', kind:'gasStation' },
    { file:'mint/police-station-building.glb', x:-760, z:2425, height:10, label:'สถานีตำรวจเมืองเหนือ', kind:'police' },
    { file:'mint/modern-school-building.glb', x:-440, z:2425, height:12, label:'โรงเรียนเคหะมหานคร', kind:'school' },
    { file:'mint/hospital-building.glb', x:440, z:2425, height:16, label:'โรงพยาบาลเคหะมหานคร', kind:'hospital' },
    { file:'mint/modern-apartment-building.glb', x:760, z:2425, height:28, label:'อพาร์ตเมนต์เมืองเหนือ', kind:'apartment' },
    { file:'mint/open-air-street-market.glb', x:-700, z:3000, height:5, label:'ตลาดริมน้ำ', kind:'market' },
    { file:'mint/fast-food-restaurant.glb', x:-350, z:3000, height:9, label:'ศูนย์อาหาร', kind:'fastFood' },
    { file:'mint/thai-stilt-house.glb', x:350, z:3000, height:10, label:'ศูนย์วัฒนธรรมไทย', kind:'civic' },
    { file:'mint/modern-apartment-building.glb', x:760, z:3000, height:31, label:'คอนโดริมคลอง', kind:'apartment' },
    { file:'tevy/city/track-footbridge-lod1.glb', x:0, z:2200, height:38, fitLongest:true, label:'สะพานลอยคนเดิน', kind:'bridge', solid:false },
    { file:'tevy/city/steel-truss-bridge-lod1.glb', x:-600, z:2810, height:44, fitLongest:true, rotation:Math.PI/2, label:'สะพานคลองตะวันตก', kind:'bridge', solid:false },
    { file:'tevy/city/steel-truss-bridge-lod1.glb', x:600, z:2810, height:44, fitLongest:true, rotation:Math.PI/2, label:'สะพานคลองตะวันออก', kind:'bridge', solid:false },
    { file:'tevy/city/concrete-overpass-lod1.glb', x:0, z:1750, height:45, fitLongest:true, rotation:Math.PI/2, label:'สะพานข้ามแยก', kind:'bridge', solid:false }
  ];
  await Promise.all(specs.map(spec => placeGLB(group, spec)));

  // Temple-inspired landmark: the main hall is a real GLB; the chedi is a light procedural accent.
  const temple = await placeGLB(group, {
    file:'mint/thai-stilt-house.glb', x:0, z:3000, height:12,
    label:'วัดและศูนย์วัฒนธรรมเมืองเหนือ', kind:'temple'
  });
  if (temple) {
    const white = material(0xf0eee2, 0.72);
    const gold = material(0xd8aa37, 0.5, { metalness: 0.28 });
    cylinder(group, 3.8, 5.2, 2.2, white, 0, 1.1, 3030, 24);
    cylinder(group, 2.6, 3.8, 5.4, white, 0, 4.9, 3030, 24);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.2, 7.4, 24), gold);
    spire.position.set(0, 11.3, 3030);
    spire.castShadow = !mobile;
    group.add(spire);
  }

  for (let z = 1630; z <= 3200; z += 90) {
    addStreetLight(group, -18, z, Math.PI);
    addStreetLight(group, 18, z, 0);
  }
  for (const z of [1750, 2200, 2650, 3100]) {
    for (let x = -1180; x <= 1180; x += 135) {
      if (Math.abs(x) < 55) continue;
      addTree(group, x, z + 14, 0.76);
    }
  }

  const districtSign = makeTextPlane('เมืองเหนือเคหะบางพลี', 'CIVIC • CULTURE • CANAL', 26, 5.4, '#27543d');
  districtSign.position.set(0, 7.5, 1535);
  group.add(districtSign);

  await spawnPedestrians(group);
  await spawnTraffic(group);
  window.dispatchEvent(new CustomEvent('game-city-v88-ready', {
    detail: { buildings: specs.length + 1, pedestrians: state.walkers.length, traffic: state.traffic.length }
  }));
}

async function spawnPedestrians(parent) {
  const models = ['casual-walker','hiker','road-worker','dog-walker','pit-crew'];
  const count = mobile ? 6 : 12;
  const jobs = [];
  for (let i = 0; i < count; i++) {
    const slug = models[i % models.length];
    jobs.push((async () => {
      const gltf = await loadGLB(`tevy/people/${slug}-lod1.glb`);
      if (!gltf || !parent.parent) return;
      const model = fittedClone(gltf, 1.82, false);
      if (!model) return;
      const lane = i % 2 ? 1 : -1;
      const startZ = 1660 + (i % 6) * 250;
      const startX = lane * (36 + (i % 3) * 8);
      model.position.x += startX;
      model.position.z += startZ;
      model.rotation.y = lane > 0 ? Math.PI : 0;
      model.userData.worldSolid = false;
      parent.add(model);
      let mixer = null;
      if (gltf.animations?.length) {
        const clip = gltf.animations.find(a => /walk|locomotion|move/i.test(a.name)) || gltf.animations[0];
        mixer = new THREE.AnimationMixer(model);
        mixer.clipAction(clip).play();
        state.mixers.push(mixer);
      }
      state.walkers.push({ model, mixer, a: startZ - 80, b: startZ + 160, dir: 1, speed: 0.72 + (i % 4) * 0.08 });
    })());
  }
  await Promise.all(jobs);
}

async function spawnTraffic(parent) {
  const files = ['mint/sedan.glb','mint/pickup.glb','mint/police-car.glb','mint/thai-tuk-tuk.glb'];
  const count = mobile ? 4 : 8;
  const route = [
    new THREE.Vector3(-960, 0, 1760), new THREE.Vector3(960, 0, 1760),
    new THREE.Vector3(960, 0, 3090), new THREE.Vector3(-960, 0, 3090)
  ];
  const jobs = [];
  for (let i = 0; i < count; i++) {
    jobs.push((async () => {
      const file = files[i % files.length];
      const gltf = await loadGLB(file);
      if (!gltf || !parent.parent) return;
      const model = fittedClone(gltf, file.includes('tuk-tuk') ? 3.4 : file.includes('pickup') ? 5.9 : 5.25, true);
      if (!model) return;
      model.userData.driveable = false;
      model.userData.worldSolid = false;
      parent.add(model);
      state.traffic.push({ model, route, segment: i % 4, t: (i / count) % 1, speed: 8 + (i % 3) });
    })());
  }
  await Promise.all(jobs);
}

function updateTraffic(entry, dt) {
  const from = entry.route[entry.segment];
  const to = entry.route[(entry.segment + 1) % entry.route.length];
  const length = from.distanceTo(to) || 1;
  entry.t += entry.speed * dt / length;
  if (entry.t >= 1) {
    entry.t -= 1;
    entry.segment = (entry.segment + 1) % entry.route.length;
  }
  const a = entry.route[entry.segment];
  const b = entry.route[(entry.segment + 1) % entry.route.length];
  entry.model.position.lerpVectors(a, b, entry.t);
  entry.model.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
}

function updateVisibility() {
  const metroDistance = Math.hypot(state.player.x - 2050, state.player.z + 78);
  const northDistance = Math.hypot(state.player.x, state.player.z - 2425);
  if (state.metroGroup) state.metroGroup.visible = metroDistance < (mobile ? 1050 : 1800);
  if (state.northGroup) state.northGroup.visible = northDistance < (mobile ? 950 : 2100);
}

function animate() {
  state.raf = requestAnimationFrame(animate);
  if (document.hidden) return;
  const dt = Math.min(0.05, state.clock.getDelta());
  updateVisibility();
  if (!state.northGroup?.visible) return;
  for (const mixer of state.mixers) mixer.update(dt);
  for (const walker of state.walkers) {
    walker.model.position.z += walker.dir * walker.speed * dt;
    if (walker.model.position.z > walker.b) { walker.dir = -1; walker.model.rotation.y = Math.PI; }
    else if (walker.model.position.z < walker.a) { walker.dir = 1; walker.model.rotation.y = 0; }
  }
  for (const traffic of state.traffic) updateTraffic(traffic, dt);
}

async function build() {
  if (state.built) return;
  const scene = [...capturedScenes].sort((a, b) => b.children.length - a.children.length)[0];
  if (!scene) return;
  state.built = true;
  state.scene = scene;
  THREE.Scene.prototype.add = originalSceneAdd;
  buildMetroDetails(scene);
  await buildNorthDistrict(scene);
  updateVisibility();
  animate();
  console.info('[ArtyWorld V8.8] Living metropolitan districts ready');
}

window.addEventListener('game-map-position', event => {
  const d = event.detail || {};
  state.player.x = Number(d.x) || 0;
  state.player.z = Number(d.z) || 0;
});
window.addEventListener('game-open-world-districts-ready', () => setTimeout(build, 0), { once: true });
window.addEventListener('beforeunload', () => cancelAnimationFrame(state.raf), { once: true });
setTimeout(() => { if (!state.built) void build(); }, 9000);
