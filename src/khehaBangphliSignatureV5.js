import * as THREE from 'three';

/**
 * Kheha Bang Phli signature district V5.
 * A deliberately visible city-identity pass: a clock-plaza roundabout,
 * an arterial gateway, a palm boulevard median and a canal-side market hall.
 * It is geometry/textures only, uses instancing for repeated elements, and
 * leaves the existing road, building, vehicle and physics systems intact.
 */
export function createKhehaBangphliSignatureV5({ scene, mobile = false } = {}) {
  if (!scene) return { stats: {}, dispose() {} };

  const geometries = [];
  const materials = [];
  const textures = [];
  let disposed = false;
  const keepGeo = (g) => (geometries.push(g), g);
  const keepMat = (m) => (materials.push(m), m);
  const keepTex = (t) => (textures.push(t), t);
  const makeMat = (color, roughness = 0.8, extra = {}) =>
    keepMat(new THREE.MeshStandardMaterial({ color, roughness, ...extra }));
  const add = (geometry, material, name, position, rotation = null) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(position[0], position[1], position[2]);
    if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    mesh.castShadow = !mobile;
    mesh.receiveShadow = true;
    mesh.userData = { visualPack: 'Kheha Bang Phli Signature V5', decorative: true, worldSolid: false };
    scene.add(mesh);
    return mesh;
  };
  const makeSignTexture = (title, subtitle, accent = '#e8bf65') => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 1024, 256);
    grad.addColorStop(0, '#102f3c'); grad.addColorStop(0.52, '#174c59'); grad.addColorStop(1, '#102b39');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = accent; ctx.lineWidth = 12; ctx.strokeRect(18, 18, 988, 220);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff8e8'; ctx.font = 'bold 78px sans-serif'; ctx.fillText(title, 512, 100);
    ctx.fillStyle = accent; ctx.font = 'bold 34px sans-serif'; ctx.fillText(subtitle, 512, 188);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return keepTex(tex);
  };
  const signMat = (title, subtitle, accent) => keepMat(new THREE.MeshBasicMaterial({
    map: makeSignTexture(title, subtitle, accent), side: THREE.DoubleSide, toneMapped: false
  }));

  // 1) Main arterial entrance gateway, visible from both directions along Route 1006.
  const gateSteel = makeMat(0x233a43, 0.42, { metalness: 0.62 });
  const gateGold = makeMat(0xd1a84d, 0.34, { metalness: 0.58 });
  const gateTeal = makeMat(0x176578, 0.4, { metalness: 0.25 });
  const gateNeon = keepMat(new THREE.MeshStandardMaterial({
    color: 0xfff0cd, emissive: 0x63d9e7, emissiveIntensity: 1.7, roughness: 0.3
  }));
  const gateZ = -78;
  for (const side of [-1, 1]) {
    const z = gateZ + side * 22.5;
    add(keepGeo(new THREE.BoxGeometry(4.4, 12.6, 4.2)), gateTeal,
      'Kheha Gateway • monumental pylon', [0, 6.3, z]);
    add(keepGeo(new THREE.BoxGeometry(5.0, 0.52, 4.8)), gateGold,
      'Kheha Gateway • pylon crown', [0, 12.82, z]);
    add(keepGeo(new THREE.BoxGeometry(3.0, 8.4, 0.28)), gateSteel,
      'Kheha Gateway • dark inset', [side * 0.06, 6.45, z + side * 2.14]);
    add(keepGeo(new THREE.BoxGeometry(0.16, 9.8, 0.18)), gateNeon,
      'Kheha Gateway • luminous edge', [-1.82, 6.2, z + side * 2.32]);
    add(keepGeo(new THREE.BoxGeometry(0.16, 9.8, 0.18)), gateNeon,
      'Kheha Gateway • luminous edge', [1.82, 6.2, z + side * 2.32]);
  }
  add(keepGeo(new THREE.BoxGeometry(3.0, 0.95, 48)), gateSteel,
    'Kheha Gateway • overhead bridge beam', [0, 13.05, gateZ]);
  add(keepGeo(new THREE.BoxGeometry(2.0, 0.24, 44)), gateGold,
    'Kheha Gateway • gold canopy line', [0, 13.66, gateZ]);
  const gateFace = signMat('เคหะบางพลี', 'KHEHA BANG PHLI • SAMUT PRAKAN', '#e8c46f');
  for (const side of [-1, 1]) {
    add(keepGeo(new THREE.PlaneGeometry(29, 2.7)), gateFace,
      'Kheha Gateway • bilingual identity sign',
      [side * 1.56, 11.0, gateZ], [0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0]);
  }

  // 2) A roundabout replaces the visual monotony of the central four-way grid junction.
  const cx = 0, cz = 295;
  const asphalt = makeMat(0x303a3e, 0.96);
  const paleStone = makeMat(0xc7c5b9, 0.92);
  const darkStone = makeMat(0x667477, 0.88);
  const islandGreen = makeMat(0x477d4b, 0.96);
  const gold = makeMat(0xd7b35c, 0.34, { metalness: 0.58 });
  const ivory = makeMat(0xf1ead9, 0.55);
  const ringGeo = keepGeo(new THREE.RingGeometry(5.9, 11.7, 80));
  ringGeo.rotateX(-Math.PI / 2);
  add(ringGeo, asphalt, 'Clock Plaza • circular traffic lane', [cx, 0.018, cz]);
  const apronGeo = keepGeo(new THREE.RingGeometry(11.72, 14.5, 80));
  apronGeo.rotateX(-Math.PI / 2);
  add(apronGeo, paleStone, 'Clock Plaza • stone apron', [cx, 0.025, cz]);
  const centerGeo = keepGeo(new THREE.CircleGeometry(5.72, 64));
  centerGeo.rotateX(-Math.PI / 2);
  add(centerGeo, islandGreen, 'Clock Plaza • planted central island', [cx, 0.07, cz]);
  const curb = add(keepGeo(new THREE.TorusGeometry(5.74, 0.28, 10, 72)), ivory,
    'Clock Plaza • raised circular curb', [cx, 0.3, cz], [Math.PI / 2, 0, 0]);
  curb.castShadow = !mobile;
  // Concentric paver bands make the island and lane readable at street level.
  const paverGeo = keepGeo(new THREE.RingGeometry(9.9, 10.12, 80));
  paverGeo.rotateX(-Math.PI / 2);
  add(paverGeo, ivory, 'Clock Plaza • outer paver inlay', [cx, 0.06, cz]);
  const innerPaverGeo = keepGeo(new THREE.RingGeometry(6.9, 7.08, 80));
  innerPaverGeo.rotateX(-Math.PI / 2);
  add(innerPaverGeo, gold, 'Clock Plaza • gold lane inlay', [cx, 0.065, cz]);

  // Four crossing approaches: zebra bands are instanced in one draw call.
  const crossGeo = keepGeo(new THREE.BoxGeometry(8.6, 0.045, 0.58));
  const crossMat = makeMat(0xe8e7df, 0.9);
  const crossCount = 24;
  const crossings = new THREE.InstancedMesh(crossGeo, crossMat, crossCount);
  crossings.name = 'Clock Plaza • zebra crossings';
  const dummy = new THREE.Object3D();
  let ci = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      dummy.position.set(cx, 0.04, cz + side * (13.2 + i * 0.9));
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      crossings.setMatrixAt(ci++, dummy.matrix);
      dummy.position.set(cx + side * (13.2 + i * 0.9), 0.04, cz);
      dummy.rotation.set(0, Math.PI / 2, 0); dummy.updateMatrix();
      crossings.setMatrixAt(ci++, dummy.matrix);
    }
  }
  crossings.castShadow = false; crossings.receiveShadow = true;
  crossings.userData = { visualPack: 'Kheha Bang Phli Signature V5', decorative: true, worldSolid: false };
  scene.add(crossings);

  // The signature clock tower is deliberately tall, colourful and visible from the spawn street.
  const podium = makeMat(0xd5d2c4, 0.88);
  add(keepGeo(new THREE.CylinderGeometry(3.55, 4.25, 0.72, 16)), podium,
    'Clock Plaza • monument podium', [cx, 0.5, cz]);
  add(keepGeo(new THREE.CylinderGeometry(1.18, 1.72, 7.8, 12)), gateTeal,
    'Clock Plaza • landmark shaft', [cx, 4.65, cz]);
  add(keepGeo(new THREE.CylinderGeometry(2.05, 1.35, 0.72, 12)), gold,
    'Clock Plaza • crown collar', [cx, 8.75, cz]);
  add(keepGeo(new THREE.BoxGeometry(5.4, 3.9, 1.18)), gateTeal,
    'Clock Plaza • clock housing', [cx, 10.65, cz]);
  const clockFaceCanvas = document.createElement('canvas');
  clockFaceCanvas.width = 512; clockFaceCanvas.height = 512;
  const clockCtx = clockFaceCanvas.getContext('2d');
  clockCtx.fillStyle = '#f4ebd5'; clockCtx.fillRect(0, 0, 512, 512);
  clockCtx.strokeStyle = '#c99d48'; clockCtx.lineWidth = 20; clockCtx.beginPath(); clockCtx.arc(256, 256, 228, 0, Math.PI * 2); clockCtx.stroke();
  clockCtx.strokeStyle = '#2b5660'; clockCtx.lineWidth = 8;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    clockCtx.beginPath(); clockCtx.moveTo(256 + Math.sin(a) * 182, 256 - Math.cos(a) * 182);
    clockCtx.lineTo(256 + Math.sin(a) * 208, 256 - Math.cos(a) * 208); clockCtx.stroke();
  }
  clockCtx.fillStyle = '#173f4b'; clockCtx.beginPath(); clockCtx.arc(256, 256, 18, 0, Math.PI * 2); clockCtx.fill();
  clockCtx.strokeStyle = '#173f4b'; clockCtx.lineWidth = 13; clockCtx.lineCap = 'round';
  clockCtx.beginPath(); clockCtx.moveTo(256, 256); clockCtx.lineTo(256, 125); clockCtx.moveTo(256, 256); clockCtx.lineTo(348, 286); clockCtx.stroke();
  const clockTex = keepTex(new THREE.CanvasTexture(clockFaceCanvas));
  clockTex.colorSpace = THREE.SRGBColorSpace;
  const clockFaceMat = keepMat(new THREE.MeshBasicMaterial({ map: clockTex, side: THREE.DoubleSide }));
  add(keepGeo(new THREE.PlaneGeometry(3.35, 3.35)), clockFaceMat,
    'Clock Plaza • clock face front', [cx, 10.7, cz + 0.61]);
  add(keepGeo(new THREE.PlaneGeometry(3.35, 3.35)), clockFaceMat,
    'Clock Plaza • clock face rear', [cx, 10.7, cz - 0.61], [0, Math.PI, 0]);
  add(keepGeo(new THREE.ConeGeometry(0.72, 2.4, 8)), gold,
    'Clock Plaza • spire', [cx, 13.25, cz]);
  const plazaNameMat = signMat('หอนาฬิกาเคหะบางพลี', 'CLOCK TOWER • TOWN CENTRE', '#e9c77a');
  add(keepGeo(new THREE.PlaneGeometry(11.8, 2.1)), plazaNameMat,
    'Clock Plaza • identity panel', [cx, 2.15, cz + 3.5]);
  add(keepGeo(new THREE.PlaneGeometry(11.8, 2.1)), plazaNameMat,
    'Clock Plaza • identity panel rear', [cx, 2.15, cz - 3.5], [0, Math.PI, 0]);

  // Small, bold tropical planting on the boulevard median. Both parts are instanced.
  const medianSections = [];
  for (const start of [-770, -650, -530, -410, 330, 450, 570, 690]) medianSections.push(start);
  const medianGeo = keepGeo(new THREE.BoxGeometry(94, 0.42, 2.5));
  const medianMat = makeMat(0x789078, 0.95);
  const medians = new THREE.InstancedMesh(medianGeo, medianMat, medianSections.length);
  medians.name = 'Route 1006 • raised green boulevard median';
  medianSections.forEach((start, i) => {
    dummy.position.set(start + 47, 0.16, -78); dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1); dummy.updateMatrix(); medians.setMatrixAt(i, dummy.matrix);
  });
  medians.castShadow = false; medians.receiveShadow = true;
  medians.userData = { visualPack: 'Kheha Bang Phli Signature V5', decorative: true, worldSolid: false };
  scene.add(medians);

  // Low-poly palms with hand-built leaf fans (no external asset request).
  const palmTrunkGeo = keepGeo(new THREE.CylinderGeometry(0.24, 0.42, 7.7, mobile ? 7 : 10));
  const palmLeafPositions = [];
  const palmLeafIndices = [];
  for (let f = 0; f < 9; f++) {
    const angle = f * Math.PI * 2 / 9;
    const dx = Math.sin(angle), dz = Math.cos(angle);
    const sx = dz, sz = -dx;
    const offset = palmLeafPositions.length / 3;
    for (let seg = 0; seg <= 10; seg++) {
      const t = seg / 10;
      const px = dx * t * 4.65;
      const py = 7.65 - t * 1.25 - t * t * 1.45;
      const pz = dz * t * 4.65;
      const half = (0.04 + Math.sin(Math.PI * t) * 0.28) * (1 - t * 0.35);
      palmLeafPositions.push(px - sx * half, py, pz - sz * half);
      palmLeafPositions.push(px + sx * half, py - 0.045, pz + sz * half);
      if (seg < 10) {
        const a = offset + seg * 2;
        palmLeafIndices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
  }
  const palmLeafGeo = keepGeo(new THREE.BufferGeometry());
  palmLeafGeo.setAttribute('position', new THREE.Float32BufferAttribute(palmLeafPositions, 3));
  palmLeafGeo.setIndex(palmLeafIndices);
  palmLeafGeo.computeVertexNormals();
  const palmTrunkMat = makeMat(0x755337, 0.95);
  const palmLeafMat = keepMat(new THREE.MeshStandardMaterial({ color: 0x4f8b48, roughness: 0.96, side: THREE.DoubleSide }));
  const palmXs = [-700, -580, -460, -340, 340, 460, 580, 700];
  const palmTrunks = new THREE.InstancedMesh(palmTrunkGeo, palmTrunkMat, palmXs.length);
  const palmCrowns = new THREE.InstancedMesh(palmLeafGeo, palmLeafMat, palmXs.length);
  palmTrunks.name = 'Route 1006 • median palm trunks';
  palmCrowns.name = 'Route 1006 • median palm crowns';
  palmXs.forEach((x, i) => {
    dummy.position.set(x, 3.85, -78); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    palmTrunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 0, -78); dummy.updateMatrix(); palmCrowns.setMatrixAt(i, dummy.matrix);
    const leafColor = new THREE.Color(i % 2 ? 0x3d783d : 0x5b984d);
    palmCrowns.setColorAt(i, leafColor);
  });
  [palmTrunks, palmCrowns].forEach(mesh => {
    mesh.castShadow = !mobile; mesh.receiveShadow = true;
    mesh.userData = { visualPack: 'Kheha Bang Phli Signature V5', decorative: true, worldSolid: false };
    scene.add(mesh);
  });

  // 3) Canal Night Market: a genuinely new open-sided Thai market hall, not another box shop.
  const mx = 270, mz = 795;
  const marketConcrete = makeMat(0xbab9ad, 0.94);
  const marketSteel = makeMat(0x46565d, 0.52, { metalness: 0.58 });
  const roofRed = makeMat(0x9f493b, 0.58, { metalness: 0.18 });
  const roofCream = makeMat(0xe0c99d, 0.72);
  const marketGlow = keepMat(new THREE.MeshStandardMaterial({
    color: 0xffe4ad, emissive: 0xffa84c, emissiveIntensity: 1.15, roughness: 0.42
  }));
  add(keepGeo(new THREE.BoxGeometry(56, 0.34, 34)), marketConcrete,
    'Canal Market • raised forecourt', [mx, 0.02, mz]);
  add(keepGeo(new THREE.BoxGeometry(52, 0.22, 30)), paleStone,
    'Canal Market • market floor', [mx, 0.3, mz]);
  // The open-sided gable roof uses two large sloped planes and a continuous ridge.
  add(keepGeo(new THREE.BoxGeometry(54, 0.5, 18.4)), roofRed,
    'Canal Market • south roof plane', [mx, 10.3, mz - 7.1], [-0.34, 0, 0]);
  add(keepGeo(new THREE.BoxGeometry(54, 0.5, 18.4)), roofRed,
    'Canal Market • north roof plane', [mx, 10.3, mz + 7.1], [0.34, 0, 0]);
  add(keepGeo(new THREE.BoxGeometry(54, 0.42, 0.8)), gateGold,
    'Canal Market • ridge cap', [mx, 13.4, mz]);
  // Decorative gable fascia, deep eaves and the front canopy are clearly visible from the canal path.
  for (const side of [-1, 1]) {
    add(keepGeo(new THREE.BoxGeometry(54.6, 0.48, 0.55)), roofCream,
      'Canal Market • eave fascia', [mx, 8.65, mz + side * 15.1]);
  }
  const columnGeo = keepGeo(new THREE.CylinderGeometry(0.28, 0.38, 8.2, 10));
  const columns = new THREE.InstancedMesh(columnGeo, marketSteel, 12);
  columns.name = 'Canal Market • steel columns';
  let col = 0;
  for (const xSide of [-1, 0, 1]) for (const zSide of [-1, 1]) {
    for (const offset of (xSide === 0 ? [-13, 13] : [0])) {
      dummy.position.set(mx + xSide * 21, 4.1, mz + zSide * offset);
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      columns.setMatrixAt(col++, dummy.matrix);
    }
  }
  columns.count = col; columns.castShadow = !mobile; columns.receiveShadow = true;
  columns.userData = { visualPack: 'Kheha Bang Phli Signature V5', decorative: true, worldSolid: false };
  scene.add(columns);

  // Ten bright market stalls in two long rows. Different canopies make the building read as a market.
  const stallCounterGeo = keepGeo(new THREE.BoxGeometry(4.5, 1.05, 3.25));
  const stallRoofGeo = keepGeo(new THREE.BoxGeometry(5.2, 0.26, 4.05));
  const stallFrameGeo = keepGeo(new THREE.BoxGeometry(0.12, 2.25, 0.12));
  const stallBaseMat = makeMat(0x8a6745, 0.88);
  const stallRoofMat = keepMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 }));
  const stalls = new THREE.InstancedMesh(stallCounterGeo, stallBaseMat, 10);
  const stallRoofs = new THREE.InstancedMesh(stallRoofGeo, stallRoofMat, 10);
  const stallFrames = new THREE.InstancedMesh(stallFrameGeo, marketSteel, 40);
  stalls.name = 'Canal Market • vendor counters';
  stallRoofs.name = 'Canal Market • colourful vendor canopies';
  stallFrames.name = 'Canal Market • canopy supports';
  const stallColors = [0xc85345, 0x3d8b76, 0xe0b74e, 0x477fa3, 0x9a638b];
  let frameIndex = 0;
  for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) {
    const x = mx - 18 + i * 9, z = mz + (row ? 7.2 : -7.2);
    dummy.position.set(x, 0.98, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    stalls.setMatrixAt(row * 5 + i, dummy.matrix);
    stallRoofs.setColorAt(row * 5 + i, new THREE.Color(stallColors[(i + row * 2) % stallColors.length]));
    dummy.position.set(x, 3.55, z); dummy.updateMatrix(); stallRoofs.setMatrixAt(row * 5 + i, dummy.matrix);
    for (const sx of [-2.35, 2.35]) for (const sz of [-1.8, 1.8]) {
      dummy.position.set(x + sx, 2.35, z + sz); dummy.updateMatrix();
      stallFrames.setMatrixAt(frameIndex++, dummy.matrix);
    }
  }
  stallFrames.count = frameIndex;
  [stalls, stallRoofs, stallFrames].forEach(mesh => {
    mesh.castShadow = !mobile; mesh.receiveShadow = true;
    mesh.userData = { visualPack: 'Kheha Bang Phli Signature V5', decorative: true, worldSolid: false };
    scene.add(mesh);
  });
  const marketSign = signMat('ตลาดริมคลอง', 'CANAL NIGHT MARKET • KHEHA BANG PHLI', '#edc56f');
  for (const side of [-1, 1]) {
    add(keepGeo(new THREE.PlaneGeometry(27, 3.0)), marketSign,
      'Canal Market • bilingual gable sign',
      [mx, 7.15, mz + side * 15.45], [0, side < 0 ? Math.PI : 0, 0]);
  }
  // Warm light bars under the eaves and a short row of globe lamps establish a night-time silhouette.
  for (const side of [-1, 1]) {
    add(keepGeo(new THREE.BoxGeometry(46, 0.12, 0.12)), marketGlow,
      'Canal Market • warm eave lighting', [mx, 7.9, mz + side * 14.7]);
  }
  const bulbGeo = keepGeo(new THREE.SphereGeometry(0.16, mobile ? 7 : 10, mobile ? 6 : 8));
  const bulbCount = mobile ? 12 : 20;
  const bulbs = new THREE.InstancedMesh(bulbGeo, marketGlow, bulbCount);
  bulbs.name = 'Canal Market • warm hanging bulbs';
  for (let i = 0; i < bulbCount; i++) {
    const t = i / (bulbCount - 1);
    dummy.position.set(mx - 21 + t * 42, 7.5 - Math.sin(t * Math.PI) * 0.72, mz);
    dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  }
  bulbs.castShadow = false; bulbs.userData = { visualPack: 'Kheha Bang Phli Signature V5', decorative: true, worldSolid: false };
  scene.add(bulbs);

  const stats = {
    arterialGatewayPylons: 2,
    roundabout: 'Clock Plaza at 0,295',
    zebraCrossingBars: crossCount,
    clockTowerHeight: 14.5,
    boulevardMedianSections: medianSections.length,
    medianPalms: palmXs.length,
    canalMarketHall: '56m x 34m open-sided gable hall at 270,795',
    marketVendorStalls: 10,
    instancedDrawGroups: 8
  };
  window.__artyKhehaSignatureV5Stats = stats;
  window.dispatchEvent(new CustomEvent('game-kheha-signature-v5-ready', { detail: stats }));

  return {
    stats,
    dispose() {
      if (disposed) return;
      disposed = true;
      geometries.forEach(g => g.dispose());
      materials.forEach(m => m.dispose());
      textures.forEach(t => t.dispose());
      if (window.__artyKhehaSignatureV5Stats === stats) delete window.__artyKhehaSignatureV5Stats;
    }
  };
}
