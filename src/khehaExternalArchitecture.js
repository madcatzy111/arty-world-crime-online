import * as THREE from 'three';

/**
 * External CC0 architecture pack for Kheha Bang Phli.
 * Loads texture-bearing GLB building assets and batches their original mesh parts
 * into InstancedMesh chunks. No box-built building shells or low-poly proxies are created.
 */
export async function createKhehaExternalArchitecture({ scene, mobile = false, loadModel, lots = [] } = {}) {
  if (!scene || !loadModel || !lots.length) return { stats: { lots: 0 }, update() {}, dispose() {} };

  const library = {
    shop: [
      { file: 'mint/asian-shophouse-row.glb', height: 12.0 },
      { file: 'mint/townhouse-row.glb', height: 10.0 }
    ],
    commercial: [
      { file: 'kenney/buildings/k-city-commercial-building-a.glb', height: 13.5 },
      { file: 'kenney/buildings/k-city-commercial-building-b.glb', height: 14.0 },
      { file: 'kenney/buildings/k-city-commercial-building-c.glb', height: 12.5 },
      { file: 'kenney/buildings/k-city-commercial-building-d.glb', height: 15.0 },
      { file: 'kenney/buildings/k-city-commercial-building-e.glb', height: 13.0 },
      { file: 'kenney/buildings/k-city-commercial-building-f.glb', height: 14.5 },
      { file: 'kenney/buildings/k-city-commercial-building-g.glb', height: 12.0 },
      { file: 'kenney/buildings/k-city-commercial-building-h.glb', height: 15.5 },
      { file: 'kenney/buildings/k-city-commercial-building-i.glb', height: 13.5 },
      { file: 'kenney/buildings/k-city-commercial-building-j.glb', height: 14.0 }
    ],
    apartment: [{ file: 'mint/modern-apartment-building.glb', height: 21.0 }],
    tower: [{ file: 'mint/modern-apartment-building.glb', height: 26.0 }],
    house: [
      { file: 'mint/thai-stilt-house.glb', height: 9.2 },
      { file: 'mint/townhouse-row.glb', height: 9.6 }
    ],
    market: [{ file: 'mint/open-air-street-market.glb', height: 4.6 }],
    warehouse: [{ file: 'mint/industrial-metal-warehouse.glb', height: 11.5 }],
    factory: [{ file: 'mint/modern-factory-building.glb', height: 13.0 }],
    hospital: [{ file: 'mint/hospital-building.glb', height: 15.0 }],
    school: [{ file: 'mint/modern-school-building.glb', height: 12.0 }],
    gasStation: [{ file: 'mint/modern-gas-station.glb', height: 8.0 }],
    police: [{ file: 'mint/police-station-building.glb', height: 9.5 }],
    mall: [{ file: 'mint/modern-shopping-mall.glb', height: 25.0 }],
    department: [{ file: 'mint/department-store.glb', height: 18.0 }],
    fastFood: [{ file: 'mint/fast-food-restaurant.glb', height: 8.5 }],
    busStation: [{ file: 'mint/bus-station.glb', height: 7.0 }]
  };

  const chunkSize = 320;
  const viewDistance = mobile ? 300 : 560;
  const templates = new Map();
  const chunkBuckets = new Map();
  const collisionRoots = [];
  const ownedGeometries = new Set();
  const dummy = new THREE.Object3D();
  let disposed = false;
  let editorActive = false;
  let lastX = NaN, lastZ = NaN;

  const getTemplate = async (file) => {
    if (templates.has(file)) return templates.get(file);
    const promise = (async () => {
      const source = await loadModel(file);
      if (!source) return null;
      source.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(source);
      if (bounds.isEmpty()) return null;
      const size = bounds.getSize(new THREE.Vector3());
      if (size.y < 0.01) return null;
      const center = bounds.getCenter(new THREE.Vector3());
      const parts = [];
      source.traverse((node) => {
        if (!node.isMesh || node.isSkinnedMesh || node.morphTargetInfluences || !node.geometry) return;
        const geometry = node.geometry.clone();
        // Bake GLTF node transforms but preserve the original UVs and material maps.
        geometry.applyMatrix4(node.matrixWorld);
        geometry.translate(-center.x, -bounds.min.y, -center.z);
        ownedGeometries.add(geometry);
        const material = Array.isArray(node.material)
          ? node.material.map((m) => m)
          : (node.material || new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }));
        parts.push({ geometry, material });
      });
      if (!parts.length) return null;
      return { file, size, parts };
    })();
    templates.set(file, promise);
    return promise;
  };

  const selectAsset = (kind, index) => {
    const choices = library[kind] || library.shop;
    return choices[Math.abs(index) % choices.length];
  };

  // Fetch each distinct GLB once, then build real source-mesh instance batches per 320 m district tile.
  const chosenLots = [];
  const fileSet = [...new Set(lots.map((lot) => selectAsset(lot.kind, lot.index).file))];
  const loadedTemplates = await Promise.all(fileSet.map(getTemplate));
  if (disposed) return { stats: { lots: 0 }, update() {}, dispose() {} };

  for (const lot of lots) {
    const asset = selectAsset(lot.kind, lot.index);
    const template = await getTemplate(asset.file);
    if (!template) continue;
    const requestedHeight = Number.isFinite(lot.height) ? Math.max(5,Math.min(48,lot.height)) : asset.height;
    const scale = Math.min(requestedHeight / template.size.y, Number.isFinite(lot.height) ? 42 / Math.max(template.size.x,template.size.z,.01) : Infinity);
    const rotation = Number.isFinite(lot.rotation) ? lot.rotation : (lot.index % 2 ? Math.PI : 0);
    const cx = Math.floor(lot.x / chunkSize);
    const cz = Math.floor(lot.z / chunkSize);
    const chunkKey = cx + ':' + cz;
    if (!chunkBuckets.has(chunkKey)) {
      chunkBuckets.set(chunkKey, {
        key: chunkKey,
        centerX: (cx + 0.5) * chunkSize,
        centerZ: (cz + 0.5) * chunkSize,
        parts: new Map(),
        windowMatrices: { warm: [], cool: [] },
        lotCount: 0
      });
    }
    const chunk = chunkBuckets.get(chunkKey);
    chunk.lotCount++;
    const chosenLot = { ...lot, asset, template, scale, rotation, chunkKey, instanceRefs: [], windowRefs: [] };
    const fullWidth = template.size.x * scale, fullDepth = template.size.z * scale, fullHeight = template.size.y * scale;
    const halfWidth = Math.max(1.2, fullWidth * 0.43), halfDepth = Math.max(1.2, fullDepth * 0.43);
    const floors = Math.max(2, Math.min(9, Math.floor(fullHeight / 3.1)));
    const columnsX = Math.max(2, Math.min(8, Math.floor(fullWidth / 2.4)));
    const columnsZ = Math.max(2, Math.min(7, Math.floor(fullDepth / 2.4)));
    let windowNo = 0;
    const addWindow = (lx, ly, lz, angle) => {
      const groupName = ((Number(lot.index) + windowNo * 3) % 5) === 0 ? 'cool' : 'warm';
      const index = chunk.windowMatrices[groupName].length;
      const worldX = lot.x + lx * Math.cos(rotation) + lz * Math.sin(rotation);
      const worldZ = lot.z - lx * Math.sin(rotation) + lz * Math.cos(rotation);
      dummy.position.set(worldX, ly, worldZ);
      dummy.rotation.set(0, rotation + angle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      chunk.windowMatrices[groupName].push(dummy.matrix.clone());
      chosenLot.windowRefs.push({ groupName, index, local: [lx, ly, lz], angle });
      windowNo++;
    };
    for (let floor = 0; floor < floors; floor++) {
      const y = Math.max(1.55, Math.min(fullHeight - 1.0, 1.9 + floor * (fullHeight / floors)));
      for (let column = 0; column < columnsX; column++) {
        const x = -halfWidth + 1.25 + column * Math.max(1.5, (halfWidth * 2 - 2.5) / Math.max(1, columnsX - 1));
        addWindow(x, y, halfDepth, 0);
        addWindow(x, y, -halfDepth, Math.PI);
      }
      for (let column = 0; column < columnsZ; column++) {
        const z = -halfDepth + 1.2 + column * Math.max(1.4, (halfDepth * 2 - 2.4) / Math.max(1, columnsZ - 1));
        addWindow(halfWidth, y, z, Math.PI / 2);
        addWindow(-halfWidth, y, z, -Math.PI / 2);
      }
    }
    template.parts.forEach((part, partIndex) => {
      const partKey = asset.file + ':' + partIndex;
      if (!chunk.parts.has(partKey)) {
        chunk.parts.set(partKey, { file: asset.file, part, matrices: [] });
      }
      dummy.position.set(lot.x, 0, lot.z);
      dummy.rotation.set(0, rotation, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      const batch = chunk.parts.get(partKey);
      const instanceIndex = batch.matrices.length;
      batch.matrices.push(dummy.matrix.clone());
      chosenLot.instanceRefs.push({ partKey, instanceIndex });
    });
    chosenLots.push(chosenLot);
  }

  const chunkGroups = [];
  const chunkMeshMaps = new Map();
  const chunkWindowMeshes = new Map();
  const windowGeometry = new THREE.PlaneGeometry(0.82, 0.94);
  const windowMaterials = {
    warm: new THREE.MeshStandardMaterial({ color: 0xffd8a0, emissive: 0xffa94b, emissiveIntensity: 0.12, roughness: 0.42, side: THREE.DoubleSide }),
    cool: new THREE.MeshStandardMaterial({ color: 0xb7d8ff, emissive: 0x5b9fe3, emissiveIntensity: 0.08, roughness: 0.48, side: THREE.DoubleSide })
  };
  let meshBatches = 0;
  for (const chunk of chunkBuckets.values()) {
    const root = new THREE.Group();
    root.name = 'Kheha external architecture chunk ' + chunk.key;
    root.userData = {
      visualPack: 'Kheha External Architecture V1',
      districtChunk: chunk.key,
      buildingCount: chunk.lotCount,
      decorative: false
    };
    const meshesByPart = new Map();
    for (const [partKey, batch] of chunk.parts) {
      const mesh = new THREE.InstancedMesh(batch.part.geometry, batch.part.material, batch.matrices.length);
      mesh.name = 'External GLB architecture • ' + batch.file;
      mesh.count = batch.matrices.length;
      batch.matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = !mobile;
      mesh.receiveShadow = true;
      // The containing district chunk handles distance culling. Disabling per-batch
      // frustum culling keeps moved editor instances visible even after leaving their source lot.
      mesh.frustumCulled = false;
      mesh.userData = { externalAsset: batch.file, sourceTexturesPreserved: true };
      root.add(mesh);
      meshesByPart.set(partKey, mesh);
      meshBatches++;
    }
    scene.add(root);
    chunkGroups.push(chunk);
    chunk.root = root;
    chunkMeshMaps.set(chunk.key, meshesByPart);
    const windows = {};
    for (const groupName of ['warm', 'cool']) {
      const matrices = chunk.windowMatrices[groupName];
      if (!matrices.length) continue;
      const windowMesh = new THREE.InstancedMesh(windowGeometry, windowMaterials[groupName], matrices.length);
      windowMesh.name = 'Building facade window lights • ' + groupName;
      windowMesh.count = matrices.length;
      matrices.forEach((matrix, index) => windowMesh.setMatrixAt(index, matrix));
      windowMesh.instanceMatrix.needsUpdate = true;
      windowMesh.frustumCulled = false;
      windowMesh.castShadow = false;
      windowMesh.receiveShadow = false;
      root.add(windowMesh);
      windows[groupName] = windowMesh;
    }
    chunkWindowMeshes.set(chunk.key, windows);
  }

  // Invisible collision footprints match the downloaded model dimensions; GLB facade windows remain attached to their source parcel.
  chosenLots.forEach((lot) => {
    const { size } = lot.template;
    const root = new THREE.Group();
    root.name = 'External building collision • ' + lot.asset.file;
    root.position.set(lot.x, 0, lot.z);
    root.rotation.y = lot.rotation;
    root.userData = {
      worldSolid: true,
      externalArchitecture: true,
      editorSelectable: true,
      editorKind: lot.kind === 'commercial' ? 'shop' : lot.kind === 'warehouse' || lot.kind === 'factory' ? 'warehouse' : lot.kind,
      editorLabel: lot.landmarkLabel || (lot.kind === 'commercial' ? 'อาคารพาณิชย์ Kenney GLB (CC0)' :
        lot.kind === 'shop' ? 'อาคารแถวร้านค้า 3 มิติ' :
        lot.kind === 'house' ? 'บ้านพักอาศัย 3 มิติ' :
        lot.kind === 'apartment' || lot.kind === 'tower' ? 'อพาร์ตเมนต์ 3 มิติ' :
        lot.kind === 'hospital' ? 'โรงพยาบาล GLB' :
        lot.kind === 'school' ? 'โรงเรียน GLB' :
        lot.kind === 'gasStation' ? 'สถานีบริการน้ำมัน GLB' :
        lot.kind === 'police' ? 'สถานีตำรวจ GLB' :
        lot.kind === 'market' ? 'ตลาดชุมชน GLB' : 'อาคารอุตสาหกรรม 3 มิติ'),
      editorKey: 'external-building:' + lot.asset.file + ':' + lot.index + ':' + lot.x + ':' + lot.z,
      editorWidth: size.x * lot.scale,
      editorDepth: size.z * lot.scale,
      editorHeight: size.y * lot.scale,
      editorChunkKey: lot.chunkKey
    };
    const collider = new THREE.Mesh(
      new THREE.BoxGeometry(size.x * lot.scale, size.y * lot.scale, size.z * lot.scale),
      new THREE.MeshBasicMaterial({ visible: false, colorWrite: false, depthWrite: false })
    );
    collider.position.y = size.y * lot.scale * 0.5;
    collider.visible = false;
    root.add(collider);
    const instanceDummy = new THREE.Object3D();
    const windowRefs = (lot.windowRefs || []).map((ref) => ({ ...ref, mesh: chunkWindowMeshes.get(lot.chunkKey)?.[ref.groupName] })).filter((ref) => !!ref.mesh);
    const instanceRefs = (lot.instanceRefs || []).map((ref) => ({
      mesh: chunkMeshMaps.get(lot.chunkKey)?.get(ref.partKey),
      index: ref.instanceIndex
    })).filter((ref) => !!ref.mesh);
    root.userData.editorSync = () => {
      const changedMeshes = new Set();
      for (const ref of instanceRefs) {
        instanceDummy.position.copy(root.position);
        instanceDummy.rotation.copy(root.rotation);
        instanceDummy.scale.set(
          lot.scale * root.scale.x,
          lot.scale * root.scale.y,
          lot.scale * root.scale.z
        );
        instanceDummy.updateMatrix();
        ref.mesh.setMatrixAt(ref.index, instanceDummy.matrix);
        changedMeshes.add(ref.mesh);
      }
      root.updateMatrixWorld(true);
      for (const ref of windowRefs) {
        instanceDummy.position.set(ref.local[0], ref.local[1], ref.local[2]).applyMatrix4(root.matrixWorld);
        instanceDummy.rotation.set(0, root.rotation.y + ref.angle, 0);
        instanceDummy.scale.copy(root.scale);
        instanceDummy.updateMatrix();
        ref.mesh.setMatrixAt(ref.index, instanceDummy.matrix);
        changedMeshes.add(ref.mesh);
      }
      changedMeshes.forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
    };
    root.userData.editorRemove = () => {
      const changedMeshes = new Set();
      for (const ref of instanceRefs) {
        instanceDummy.position.set(root.position.x, -10000, root.position.z);
        instanceDummy.rotation.set(0, 0, 0);
        instanceDummy.scale.setScalar(0);
        instanceDummy.updateMatrix();
        ref.mesh.setMatrixAt(ref.index, instanceDummy.matrix);
        changedMeshes.add(ref.mesh);
      }
      for (const ref of windowRefs) {
        instanceDummy.position.set(root.position.x, -10000, root.position.z);
        instanceDummy.rotation.set(0, 0, 0);
        instanceDummy.scale.setScalar(0);
        instanceDummy.updateMatrix();
        ref.mesh.setMatrixAt(ref.index, instanceDummy.matrix);
        changedMeshes.add(ref.mesh);
      }
      changedMeshes.forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
    };
    root.userData.editorSync();
    scene.add(root);
    collisionRoots.push(root);
    window.dispatchEvent(new CustomEvent('game-world-collider-register', { detail: { object: root } }));
    window.dispatchEvent(new CustomEvent('game-builder-register', { detail: { object: root } }));
  });

  const updateLighting = (night = 0) => {
    const amount = Math.max(0, Math.min(1, Number(night) || 0));
    windowMaterials.warm.emissiveIntensity = 0.12 + amount * 1.35;
    windowMaterials.cool.emissiveIntensity = 0.08 + amount * 0.7;
  };

  const update = (position) => {
    if (disposed || !position) return;
    if (editorActive) {
      chunkGroups.forEach((chunk) => { chunk.root.visible = true; });
      return;
    }
    const dx = position.x - lastX, dz = position.z - lastZ;
    if (Number.isFinite(lastX) && dx * dx + dz * dz < 400) return;
    lastX = position.x; lastZ = position.z;
    const limitSq = viewDistance * viewDistance;
    chunkGroups.forEach((chunk) => {
      const x = position.x - chunk.centerX, z = position.z - chunk.centerZ;
      const editedBuildingNear = collisionRoots.some((building) => {
        if (building.userData.editorChunkKey !== chunk.key) return false;
        const bx = position.x - building.position.x, bz = position.z - building.position.z;
        return bx * bx + bz * bz <= limitSq;
      });
      chunk.root.visible = x * x + z * z <= limitSq || editedBuildingNear;
    });
  };
  update({ x: -9, z: 18 });
  const onBuilderMode = (event) => {
    if (disposed) return;
    editorActive = !!event.detail?.active;
    if (editorActive) {
      // Show every streamed district while the top-down Artygame Engine is open.
      chunkGroups.forEach((chunk) => { chunk.root.visible = true; });
    } else {
      const position = { x: Number.isFinite(lastX) ? lastX : -9, z: Number.isFinite(lastZ) ? lastZ : 18 };
      lastX = NaN;
      update(position);
    }
  };
  window.addEventListener('game-builder-mode', onBuilderMode);

  const stats = {
    source: 'Mint CC0 GLB architecture',
    placedBuildings: chosenLots.length,
    glbFiles: loadedTemplates.filter(Boolean).length,
    chunkSizeMeters: chunkSize,
    visibleDistanceMeters: viewDistance,
    instancedMeshBatches: meshBatches,
    sourceTextureMaterialsPreserved: true,
    collisionFootprints: collisionRoots.length,
    facadeWindowLights: chosenLots.reduce((sum, lot) => sum + (lot.windowRefs?.length || 0), 0),
    landmarkGLBTypes: [...new Set(chosenLots.map(lot => lot.asset.file).filter(file => /shopping-mall|department-store|fast-food|bus-station/.test(file)))]
  };
  window.__artyKhehaExternalArchitectureStats = stats;
  window.dispatchEvent(new CustomEvent('game-kheha-external-architecture-ready', { detail: stats }));
  console.info('[ArtyWorld] External GLB architecture loaded:', stats);

  return {
    stats,
    update,
    updateLighting,
    dispose() {
      if (disposed) return;
      disposed = true;
      window.removeEventListener('game-builder-mode', onBuilderMode);
      chunkGroups.forEach((chunk) => scene.remove(chunk.root));
      collisionRoots.forEach((root) => {
        if (root.parent) root.parent.remove(root);
        root.traverse((node) => {
          node.geometry?.dispose?.();
          if (node.material) for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
            if (material !== undefined && material.visible === false) material.dispose?.();
          }
        });
      });
      ownedGeometries.forEach((geometry) => geometry.dispose());
      windowGeometry.dispose();
      windowMaterials.warm.dispose();
      windowMaterials.cool.dispose();
      if (window.__artyKhehaExternalArchitectureStats === stats) delete window.__artyKhehaExternalArchitectureStats;
    }
  };
}
