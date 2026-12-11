import * as THREE from 'three';

/**
 * Kheha Bang Phli V2: additive environment art.
 * Existing roads, lots, buildings, traffic, collision, editor, and player systems
 * remain authoritative in freshWorld.js. This module adds non-colliding detail only.
 */
export function createKhehaBangphliVisualUpgrade({ scene, mobile, asphalt, renderer }) {
  if (!scene) return { stats: {}, update() {}, dispose() {} };

  // Preserve the existing asphalt map and bump texture. Only cool its base tint
  // so the dark road reads as midnight blue under the existing night lighting.
  if (asphalt && asphalt.color) {
    asphalt.color.setHex(0x96a9cc);
    asphalt.needsUpdate = true;
  }

  const ownedTextures = [];
  const ownedGeometries = [];
  const ownedMaterials = [];
  let disposed = false;

  // Seeded texture detail keeps the texture pack visually stable between launches.
  let seed = 0x4b484250;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  function ownMaterial(material) {
    ownedMaterials.push(material);
    return material;
  }

  function ownGeometry(geometry) {
    ownedGeometries.push(geometry);
    return geometry;
  }

  function canvasTexture(canvas, repeatX, repeatY) {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX || 1, repeatY || 1);
    texture.anisotropy = Math.min(
      renderer && renderer.capabilities ? renderer.capabilities.getMaxAnisotropy() : 4,
      mobile ? 4 : 12
    );
    ownedTextures.push(texture);
    return texture;
  }

  // Fine gravel / compacted-earth shoulder texture for the retention ponds.
  const earthCanvas = document.createElement('canvas');
  earthCanvas.width = 512;
  earthCanvas.height = 512;
  const earthCtx = earthCanvas.getContext('2d');
  earthCtx.fillStyle = '#777666';
  earthCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < (mobile ? 1700 : 6000); i++) {
    const shade = 78 + Math.floor(random() * 82);
    const alpha = 0.06 + random() * 0.18;
    earthCtx.fillStyle = 'rgba(' + shade + ',' + shade + ',' + Math.max(55, shade - 12) + ',' + alpha + ')';
    const size = 0.7 + random() * 3.5;
    earthCtx.beginPath();
    earthCtx.ellipse(
      random() * 512,
      random() * 512,
      size * 1.4,
      size,
      random() * Math.PI,
      0,
      Math.PI * 2
    );
    earthCtx.fill();
  }
  for (let i = 0; i < 34; i++) {
    const x = random() * 512;
    earthCtx.strokeStyle = 'rgba(43,54,44,0.13)';
    earthCtx.lineWidth = 1 + random() * 2;
    earthCtx.beginPath();
    earthCtx.moveTo(x, 0);
    earthCtx.lineTo(x + (random() - 0.5) * 24, 512);
    earthCtx.stroke();
  }
  const earthTexture = canvasTexture(earthCanvas, 2, 2);

  // Restrained deep-teal pond water with fine ripples; animated through texture offsets.
  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = 512;
  waterCanvas.height = 256;
  const waterCtx = waterCanvas.getContext('2d');
  const waterGradient = waterCtx.createLinearGradient(0, 0, 0, 256);
  waterGradient.addColorStop(0, '#24596c');
  waterGradient.addColorStop(0.48, '#387b89');
  waterGradient.addColorStop(1, '#193f52');
  waterCtx.fillStyle = waterGradient;
  waterCtx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 300; i++) {
    const x = random() * 512;
    const y = random() * 256;
    const length = 6 + random() * 64;
    waterCtx.strokeStyle = i % 5 === 0
      ? 'rgba(190,224,219,0.25)'
      : 'rgba(5,36,49,0.22)';
    waterCtx.lineWidth = 0.45 + random() * 1.15;
    waterCtx.beginPath();
    waterCtx.moveTo(x, y);
    waterCtx.quadraticCurveTo(
      x + length * 0.5,
      y - 1.4 - random() * 2.5,
      x + length,
      y + (random() - 0.5) * 2
    );
    waterCtx.stroke();
  }
  const waterTexture = canvasTexture(waterCanvas, 3.2, 1.6);

  const bankMaterial = ownMaterial(new THREE.MeshStandardMaterial({
    map: earthTexture,
    color: 0xffffff,
    roughness: 0.98,
    metalness: 0
  }));
  const waterMaterial = ownMaterial(new THREE.MeshPhysicalMaterial({
    map: waterTexture,
    color: 0xa8c4ce,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.42,
    clearcoatRoughness: 0.2,
    side: THREE.DoubleSide
  }));
  const shorelineMaterial = ownMaterial(new THREE.LineBasicMaterial({
    color: 0x9aafa2,
    transparent: true,
    opacity: 0.55
  }));

  function makeGroundPolygon(points) {
    const shape = new THREE.Shape();
    points.forEach((point, index) => {
      const x = point[0];
      const y = -point[1];
      if (index === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();
    const geometry = ownGeometry(new THREE.ShapeGeometry(shape, 12));
    geometry.rotateX(-Math.PI / 2);
    return geometry;
  }

  // These are broad game-scale retention-pond silhouettes based on the aerial reference,
  // deliberately placed on the western green / drainage edges, away from road lanes.
  const ponds = [
    {
      id: 'industrial-west-retention-pond',
      label: 'บ่อน้ำขอบเขตโรงงานฝั่งตะวันตก',
      outer: [
        [-1080, -1090], [-1064, -1172], [-1010, -1232], [-920, -1260],
        [-828, -1244], [-765, -1194], [-746, -1120], [-790, -1052],
        [-880, -1020], [-982, -1038]
      ],
      inner: [
        [-1050, -1094], [-1034, -1163], [-982, -1210], [-918, -1230],
        [-843, -1216], [-792, -1174], [-774, -1118], [-812, -1077],
        [-885, -1048], [-968, -1060]
      ]
    },
    {
      id: 'community-west-retention-pond',
      label: 'บ่อน้ำชุมชนฝั่งตะวันตกตอนใต้',
      outer: [
        [-1045, 875], [-1028, 950], [-978, 1010], [-890, 1040],
        [-798, 1027], [-730, 987], [-710, 926], [-756, 875],
        [-850, 845], [-958, 850]
      ],
      inner: [
        [-1017, 887], [-1004, 950], [-958, 990], [-887, 1016],
        [-812, 1005], [-758, 976], [-738, 932], [-778, 897],
        [-852, 870], [-947, 873]
      ]
    }
  ];

  const reeds = [];
  const reedGeometry = ownGeometry(new THREE.ConeGeometry(0.055, 0.8, 5));
  const reedMaterial = ownMaterial(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    vertexColors: true
  }));
  const shoreLines = [];

  ponds.forEach((pond) => {
    const bank = new THREE.Mesh(makeGroundPolygon(pond.outer), bankMaterial);
    bank.name = 'Kheha Bang Phli V2 • ' + pond.label + ' • textured bank';
    bank.position.y = -0.019;
    bank.receiveShadow = true;
    bank.userData = {
      district: 'Kheha Bang Phli',
      visualPack: 'V2',
      decorative: true,
      worldSolid: false
    };
    scene.add(bank);

    const water = new THREE.Mesh(makeGroundPolygon(pond.inner), waterMaterial);
    water.name = 'Kheha Bang Phli V2 • ' + pond.label + ' • water';
    water.position.y = -0.008;
    water.receiveShadow = true;
    water.userData = {
      district: 'Kheha Bang Phli',
      visualPack: 'V2',
      animatedWater: true,
      decorative: true,
      worldSolid: false
    };
    scene.add(water);

    const points = pond.inner.map((point) => new THREE.Vector3(point[0], -0.003, point[1]));
    const lineGeometry = ownGeometry(new THREE.BufferGeometry().setFromPoints(points));
    const line = new THREE.LineLoop(lineGeometry, shorelineMaterial);
    line.name = 'Kheha Bang Phli V2 • ' + pond.label + ' • shoreline';
    line.userData = { decorative: true, worldSolid: false };
    scene.add(line);
    shoreLines.push(line);

    const edgePoints = [];
    for (let edge = 0; edge < pond.outer.length; edge++) {
      const a = pond.outer[edge];
      const b = pond.outer[(edge + 1) % pond.outer.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const length = Math.hypot(dx, dz);
      const steps = Math.max(1, Math.floor(length / (mobile ? 42 : 28)));
      for (let step = 0; step < steps; step++) {
        if ((edge + step) % 3 === 1) continue;
        const t = (step + 0.5) / steps;
        edgePoints.push([
          a[0] + dx * t + (random() - 0.5) * 2,
          a[1] + dz * t + (random() - 0.5) * 2
        ]);
      }
    }

    const instances = new THREE.InstancedMesh(reedGeometry, reedMaterial, edgePoints.length);
    const dummy = new THREE.Object3D();
    edgePoints.forEach((point, index) => {
      const height = 0.45 + random() * 0.55;
      dummy.position.set(point[0], height * 0.45, point[1]);
      dummy.rotation.set(0, random() * Math.PI * 2, (random() - 0.5) * 0.1);
      dummy.scale.set(0.8 + random() * 0.4, height, 0.8 + random() * 0.4);
      dummy.updateMatrix();
      instances.setMatrixAt(index, dummy.matrix);
      instances.setColorAt(index, new THREE.Color([0x466d3c, 0x638849, 0x829c53, 0x385e36][index % 4]));
    });
    instances.instanceMatrix.needsUpdate = true;
    if (instances.instanceColor) instances.instanceColor.needsUpdate = true;
    instances.name = 'Kheha Bang Phli V2 • ' + pond.label + ' • instanced reeds';
    instances.castShadow = !mobile;
    instances.receiveShadow = true;
    instances.userData = { decorative: true, worldSolid: false, visualPack: 'V2' };
    scene.add(instances);
    reeds.push(instances);
  });

  // Raised reflective studs mark the approaches to existing canal crossings.
  // They are decorative and do not create any extra collision or bridge deck geometry.
  const bridgeXs = [-720, -540, -360, -180, 0, 180, 360, 540, 720];
  const bridgeZs = [-245, 735];
  const reflectorGeometry = ownGeometry(new THREE.BoxGeometry(0.28, 0.19, 0.13));
  const reflectorMaterial = ownMaterial(new THREE.MeshStandardMaterial({
    color: 0xe6d69a,
    emissive: 0x493b1b,
    emissiveIntensity: 0.32,
    roughness: 0.48,
    metalness: 0.15
  }));
  const reflectorCount = bridgeXs.length * bridgeZs.length * 4;
  const reflectors = new THREE.InstancedMesh(reflectorGeometry, reflectorMaterial, reflectorCount);
  const dummy = new THREE.Object3D();
  let reflectorIndex = 0;
  bridgeXs.forEach((x) => {
    bridgeZs.forEach((z) => {
      [-1, 1].forEach((sideX) => {
        [-1, 1].forEach((sideZ) => {
          dummy.position.set(x + sideX * 6.35, 0.91, z + sideZ * 16.7);
          dummy.rotation.set(0, sideX < 0 ? 0 : Math.PI, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          reflectors.setMatrixAt(reflectorIndex++, dummy.matrix);
        });
      });
    });
  });
  reflectors.count = reflectorIndex;
  reflectors.instanceMatrix.needsUpdate = true;
  reflectors.name = 'Kheha Bang Phli V2 • canal bridge reflectors';
  reflectors.userData = { decorative: true, worldSolid: false, visualPack: 'V2' };
  reflectors.castShadow = false;
  reflectors.receiveShadow = true;
  scene.add(reflectors);

  // District guide sign: a visual landmark that leaves the roads and traffic lanes open.
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 256;
  const signCtx = signCanvas.getContext('2d');
  const signGradient = signCtx.createLinearGradient(0, 0, 0, 256);
  signGradient.addColorStop(0, '#21485d');
  signGradient.addColorStop(1, '#102b3c');
  signCtx.fillStyle = signGradient;
  signCtx.fillRect(0, 0, 1024, 256);
  signCtx.strokeStyle = '#e8c66c';
  signCtx.lineWidth = 10;
  signCtx.strokeRect(9, 9, 1006, 238);
  signCtx.textAlign = 'center';
  signCtx.textBaseline = 'middle';
  signCtx.fillStyle = '#fff8e6';
  signCtx.font = 'bold 78px sans-serif';
  signCtx.fillText('เคหะบางพลี', 512, 94);
  signCtx.font = 'bold 38px sans-serif';
  signCtx.fillText('KHEHA BANG PHLI • RESIDENTIAL DISTRICT', 512, 180);
  const signTexture = canvasTexture(signCanvas, 1, 1);
  const signMetal = ownMaterial(new THREE.MeshStandardMaterial({
    color: 0x59666b,
    roughness: 0.72,
    metalness: 0.28
  }));
  const signFaceMaterial = ownMaterial(new THREE.MeshBasicMaterial({
    map: signTexture,
    side: THREE.DoubleSide
  }));
  const signGroup = new THREE.Group();
  signGroup.name = 'Kheha Bang Phli V2 • district guide sign';
  [-2.75, 2.75].forEach((x) => {
    const post = new THREE.Mesh(
      ownGeometry(new THREE.CylinderGeometry(0.075, 0.11, 3.8, 8)),
      signMetal
    );
    post.position.set(x, 1.9, 0);
    post.castShadow = true;
    signGroup.add(post);
  });
  const signBacking = new THREE.Mesh(
    ownGeometry(new THREE.BoxGeometry(6.4, 1.58, 0.16)),
    ownMaterial(new THREE.MeshStandardMaterial({
      color: 0x142b37,
      roughness: 0.55,
      metalness: 0.24
    }))
  );
  signBacking.position.set(0, 3.15, 0);
  signBacking.castShadow = true;
  signGroup.add(signBacking);
  const signFace = new THREE.Mesh(ownGeometry(new THREE.PlaneGeometry(6.15, 1.36)), signFaceMaterial);
  signFace.position.set(0, 3.15, 0.091);
  signGroup.add(signFace);
  signGroup.position.set(-760, 0, 770);
  signGroup.rotation.y = Math.PI / 2;
  signGroup.userData = {
    district: 'Kheha Bang Phli',
    visualPack: 'V2',
    assetRole: 'wayfinding',
    editorSelectable: true,
    editorKind: 'sign',
    editorLabel: 'ป้ายทางเข้าเคหะบางพลี',
    editorKey: 'kheha-v2:wayfinding:west-gate',
    worldSolid: false
  };
  scene.add(signGroup);

  scene.userData.khehaBangphli = {
    visualPack: 'V2',
    source: 'User-supplied aerial district layout and night gameplay reference',
    preserveExistingWorld: true,
    ponds: ponds.map((pond) => ({ id: pond.id, label: pond.label })),
    bridges: bridgeXs.length * bridgeZs.length
  };
  if (typeof window !== 'undefined') {
    window.__artyKhehaBangphliVisualPack = {
      version: 'V2',
      preserveExistingWorld: true,
      sourceReferences: [
        'Aerial Kheha Bang Phli image uploaded 2026-12-12',
        'Night third-person gameplay image uploaded 2026-12-12'
      ],
      disableWithQuery: '?khehaV2=0'
    };
  }

  const stats = {
    retentionPonds: ponds.length,
    instancedReeds: reeds.reduce((sum, item) => sum + item.count, 0),
    bridgeReflectors: reflectorIndex,
    wayfindingSigns: 1,
    mobileOptimized: Boolean(mobile)
  };

  return {
    stats,
    update(dt) {
      const delta = Math.max(0, Number(dt) || 0);
      waterTexture.offset.x = (waterTexture.offset.x + delta * 0.004) % 1;
      waterTexture.offset.y = (waterTexture.offset.y + delta * 0.0006) % 1;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      ownedTextures.forEach((texture) => texture.dispose());
      ownedGeometries.forEach((geometry) => geometry.dispose());
      ownedMaterials.forEach((material) => material.dispose());
    }
  };
}
