import * as THREE from 'three';

// Map V1 foliage uses the project's locally bundled CC0 GLB models.
// Static tree meshes are combined into per-district InstancedMesh batches;
// simplified proxies are only used for the far LOD band.
const MODEL_SPECS = [
  { file: 'mint/palm-tree.glb', height: 8.5, kind: 'palm' },
  { file: 'quaternius/tree-1.glb', height: 10, kind: 'broadleaf' },
  { file: 'quaternius/tree-3.glb', height: 9, kind: 'broadleaf' },
  { file: 'quaternius/bush-1.glb', height: 2, kind: 'shrub' },
  { file: 'quaternius/bush-2.glb', height: 2.4, kind: 'shrub' }
];

const CHUNK_SIZE = 320;
const NEAR_DISTANCE = 430;
const FAR_DISTANCE = 1120;

function makePlacements() {
  const placements = [];
  const add = (file, x, z, rotation, scale = 1) => {
    const spec = MODEL_SPECS.find(item => item.file === file);
    if (!spec) return;
    placements.push({
      file, x, z, rotation: rotation || 0, scale,
      height: spec.height, kind: spec.kind
    });
  };

  // Existing park and central residential-tree positions are retained.
  for (const z of [-82, 42, 166, 290, 414, 538]) {
    add('mint/palm-tree.glb', -19, z, 0);
    add('mint/palm-tree.glb', 19, z + 54, Math.PI);
  }
  for (const [x, z] of [
    [-150, 55], [150, 155], [-150, 255], [150, 355],
    [-150, 455], [150, 555], [-75, 345], [75, 345]
  ]) {
    add('quaternius/tree-1.glb', x, z, 0);
    add('quaternius/tree-3.glb', x + 12, z + 12, 0);
  }

  // Tropical greenbelt around the industrial fringe, away from warehouse plots.
  for (const z of [-780, -620, -460, -300]) {
    add('quaternius/tree-1.glb', -850, z, 0, 0.96);
    add('quaternius/tree-3.glb', 850, z + 35, Math.PI, 0.92);
  }

  // Canal-side shade trees are placed on the bank strips, not in the road lanes.
  for (const x of [-700, -520, -340, -160, 160, 340, 520, 700]) {
    add('quaternius/tree-3.glb', x, -218, (x % 2) ? Math.PI : 0, 0.9);
    add('quaternius/tree-1.glb', x, 704, (x % 2) ? 0 : Math.PI, 0.92);
  }

  // Residential-soi edge trees and shrubs.
  for (const z of [120, 300, 480, 660]) {
    add('mint/palm-tree.glb', -790, z, 0, 0.96);
    add('mint/palm-tree.glb', 790, z + 24, Math.PI, 0.94);
  }
  for (const [i, point] of [
    [-790, 130], [-790, 310], [-790, 490], [790, 150], [790, 330],
    [790, 510], [700, 850], [790, 940], [880, 1030], [950, 1080]
  ].entries()) {
    add(i % 2 ? 'quaternius/bush-2.glb' : 'quaternius/bush-1.glb',
      point[0], point[1], (i % 4) * Math.PI / 2);
  }

  // Southern community, sports area and outer neighbourhood.
  for (const x of [-520, -350, -170, 170, 350, 520]) {
    add('quaternius/tree-1.glb', x, 890, (x % 2) ? Math.PI : 0, 0.95);
  }
  for (const x of [-520, -350, -170, 170, 350]) {
    add('quaternius/tree-1.glb', x, 1215, (x % 2) ? Math.PI : 0, 0.95);
  }
  for (const x of [-660, -480, -300, -120, 120, 300, 480, 660]) {
    add('mint/palm-tree.glb', x, 760, Math.PI / 2, 0.94);
  }

  return placements;
}

function getChunkKey(x, z) {
  return Math.floor(x / CHUNK_SIZE) + ',' + Math.floor(z / CHUNK_SIZE);
}

function getChunkCentre(key) {
  const parts = key.split(',').map(Number);
  return {
    x: (parts[0] + 0.5) * CHUNK_SIZE,
    z: (parts[1] + 0.5) * CHUNK_SIZE
  };
}

function buildTemplate(source, targetHeight) {
  if (!source) return null;
  source.updateMatrixWorld(true);
  const rootInverse = source.matrixWorld.clone().invert();
  const parts = [];
  const localBounds = new THREE.Box3();

  source.traverse(node => {
    if (!node.isMesh || !node.geometry) return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    const relative = rootInverse.clone().multiply(node.matrixWorld);
    localBounds.union(node.geometry.boundingBox.clone().applyMatrix4(relative));
    parts.push({ node, relative });
  });

  if (!parts.length || localBounds.isEmpty()) return null;
  const size = localBounds.getSize(new THREE.Vector3());
  const modelHeight = Math.max(size.y, size.x, size.z, 0.001);
  const scale = targetHeight / modelHeight;
  const centre = localBounds.getCenter(new THREE.Vector3());
  const fit = new THREE.Matrix4()
    .makeScale(scale, scale, scale)
    .multiply(new THREE.Matrix4().makeTranslation(-centre.x, -localBounds.min.y, -centre.z));

  return {
    parts: parts.map(part => ({
      geometry: part.node.geometry,
      material: part.node.material,
      name: part.node.name || 'mesh',
      localMatrix: fit.clone().multiply(part.relative)
    }))
  };
}

function makePlacementMatrix(placement) {
  const position = new THREE.Vector3(placement.x, 0, placement.z);
  const rotation = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0), placement.rotation
  );
  const scale = new THREE.Vector3(placement.scale, placement.scale, placement.scale);
  return new THREE.Matrix4().compose(position, rotation, scale);
}

function addFarLod(chunk, placements, geometries, materials) {
  const trees = placements.filter(item => item.kind !== 'shrub');
  const shrubs = placements.filter(item => item.kind === 'shrub');
  const trunkGeometry = new THREE.CylinderGeometry(0.10, 0.17, 1, 6);
  const canopyGeometry = new THREE.IcosahedronGeometry(1, 0);
  const trunkMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 1, vertexColors: true, flatShading: true
  });
  const canopyMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.96, vertexColors: true, flatShading: true
  });
  geometries.push(trunkGeometry, canopyGeometry);
  materials.push(trunkMaterial, canopyMaterial);

  if (trees.length) {
    const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, trees.length);
    const canopies = new THREE.InstancedMesh(canopyGeometry, canopyMaterial, trees.length);
    const dummy = new THREE.Object3D();
    trees.forEach((item, index) => {
      const height = item.height * item.scale;
      dummy.position.set(item.x, height * 0.34, item.z);
      dummy.rotation.set(0, item.rotation, 0);
      dummy.scale.set(height * 0.13, height * 0.68, height * 0.13);
      dummy.updateMatrix();
      trunks.setMatrixAt(index, dummy.matrix);
      trunks.setColorAt(index, new THREE.Color(0x75543b));

      dummy.position.set(item.x, height * 0.73, item.z);
      dummy.scale.set(height * 0.24, height * 0.25, height * 0.24);
      dummy.updateMatrix();
      canopies.setMatrixAt(index, dummy.matrix);
      canopies.setColorAt(index, new THREE.Color(item.kind === 'palm' ? 0x42794a : 0x4c8547));
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    trunks.name = 'Map V1 far LOD tree trunks';
    canopies.name = 'Map V1 far LOD tree crowns';
    chunk.farGroup.add(trunks, canopies);
  }

  if (shrubs.length) {
    const shrubGeometry = new THREE.DodecahedronGeometry(1, 0);
    const shrubMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 1, vertexColors: true, flatShading: true
    });
    geometries.push(shrubGeometry);
    materials.push(shrubMaterial);
    const mesh = new THREE.InstancedMesh(shrubGeometry, shrubMaterial, shrubs.length);
    const dummy = new THREE.Object3D();
    shrubs.forEach((item, index) => {
      const size = item.height * item.scale;
      dummy.position.set(item.x, size * 0.42, item.z);
      dummy.rotation.set(0, item.rotation, 0);
      dummy.scale.set(size * 0.48, size * 0.43, size * 0.48);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, new THREE.Color(index % 2 ? 0x58864b : 0x6b934e));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.name = 'Map V1 far LOD shrubs';
    chunk.farGroup.add(mesh);
  }

  chunk.farGroup.traverse(node => {
    if (node.isMesh) {
      node.castShadow = false;
      node.receiveShadow = false;
      node.frustumCulled = true;
      node.userData = { decorative: true, worldSolid: false, mapVersion: 'V1' };
    }
  });
}

export async function createKhehaBangphliMapV1({ scene, mobile = false, loadModel }) {
  if (!scene || typeof loadModel !== 'function') {
    return { stats: {}, update() {}, dispose() {} };
  }

  const placements = makePlacements();
  const geometries = [];
  const materials = [];
  const chunks = new Map();
  const templates = new Map();
  let disposed = false;

  const loadedModels = await Promise.all(MODEL_SPECS.map(async spec => ({
    spec,
    source: await loadModel(spec.file)
  })));
  if (disposed) return { stats: {}, update() {}, dispose() {} };

  for (const entry of loadedModels) {
    if (entry.source) {
      templates.set(entry.spec.file, buildTemplate(entry.source, entry.spec.height));
    }
  }

  const getChunk = placement => {
    const key = getChunkKey(placement.x, placement.z);
    if (!chunks.has(key)) {
      const nearGroup = new THREE.Group();
      const farGroup = new THREE.Group();
      const centre = getChunkCentre(key);
      nearGroup.name = 'Kheha Bang Phli Map V1 near LOD chunk ' + key;
      farGroup.name = 'Kheha Bang Phli Map V1 far LOD chunk ' + key;
      nearGroup.position.set(0, 0, 0);
      farGroup.position.set(0, 0, 0);
      nearGroup.userData = { decorative: true, worldSolid: false, districtCentre: centre, mapVersion: 'V1' };
      farGroup.userData = { decorative: true, worldSolid: false, districtCentre: centre, mapVersion: 'V1' };
      scene.add(nearGroup, farGroup);
      chunks.set(key, {
        key, centre, nearGroup, farGroup,
        buckets: new Map(), placements: []
      });
    }
    return chunks.get(key);
  };

  placements.forEach(placement => {
    const chunk = getChunk(placement);
    chunk.placements.push(placement);
    const template = templates.get(placement.file);
    if (!template) return;
    const rootMatrix = makePlacementMatrix(placement);
    template.parts.forEach((part, partIndex) => {
      const bucketKey = placement.file + '|' + partIndex;
      if (!chunk.buckets.has(bucketKey)) {
        chunk.buckets.set(bucketKey, {
          geometry: part.geometry,
          material: part.material,
          name: part.name,
          matrices: []
        });
      }
      chunk.buckets.get(bucketKey).matrices.push(
        rootMatrix.clone().multiply(part.localMatrix)
      );
    });
  });

  let importedInstances = 0;
  let nearBatches = 0;
  let farBatches = 0;
  for (const chunk of chunks.values()) {
    for (const bucket of chunk.buckets.values()) {
      if (!bucket.matrices.length) continue;
      const mesh = new THREE.InstancedMesh(
        bucket.geometry, bucket.material, bucket.matrices.length
      );
      mesh.name = 'Map V1 GLB instanced foliage • ' + bucket.name;
      bucket.matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = !mobile;
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;
      mesh.userData = {
        decorative: true, worldSolid: false, mapVersion: 'V1',
        assetBacked: true, instanceCount: bucket.matrices.length
      };
      mesh.computeBoundingSphere();
      chunk.nearGroup.add(mesh);
      importedInstances += bucket.matrices.length;
      nearBatches++;
    }

    addFarLod(chunk, chunk.placements, geometries, materials);
    farBatches += chunk.farGroup.children.length;
  }

  const stats = {
    version: 'Kheha Bang Phli Map V1',
    treeAndShrubInstances: placements.length,
    importedGlbInstances: importedInstances,
    importedGlbAssets: Array.from(templates.keys()),
    missingGlbAssets: MODEL_SPECS.filter(spec => !templates.has(spec.file)).map(spec => spec.file),
    chunks: chunks.size,
    nearInstancedBatches: nearBatches,
    farLodBatches: farBatches,
    chunkSizeMeters: CHUNK_SIZE,
    nearDistanceMeters: NEAR_DISTANCE,
    farDistanceMeters: FAR_DISTANCE,
    mobileOptimized: mobile
  };

  let lastPlayerX = NaN;
  let lastPlayerZ = NaN;
  function update(playerPosition) {
    if (disposed || !playerPosition) return;
    const x = Number(playerPosition.x) || 0;
    const z = Number(playerPosition.z) || 0;
    if (Math.hypot(x - lastPlayerX, z - lastPlayerZ) < 28) return;
    lastPlayerX = x;
    lastPlayerZ = z;

    for (const chunk of chunks.values()) {
      const distance = Math.hypot(x - chunk.centre.x, z - chunk.centre.z);
      chunk.nearGroup.visible = distance <= NEAR_DISTANCE;
      chunk.farGroup.visible = distance > NEAR_DISTANCE && distance <= FAR_DISTANCE;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const chunk of chunks.values()) {
      scene.remove(chunk.nearGroup);
      scene.remove(chunk.farGroup);
      chunk.nearGroup.clear();
      chunk.farGroup.clear();
    }
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    chunks.clear();
    templates.clear();
  }

  update({ x: -9, z: 18 });
  if (typeof window !== 'undefined') {
    window.__artyKhehaMapV1Stats = stats;
    window.dispatchEvent(new CustomEvent('game-kheha-map-v1-ready', { detail: stats }));
  }
  console.info('[ArtyWorld] Kheha Bang Phli Map V1:', stats);
  return { stats, update, dispose };
}
