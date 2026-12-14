import * as THREE from 'three';

// Optional streamed city layer generated from the Blender 2.79 Bang Phli scene.
// The GLB files are kept outside the main bundle because the complete scene is
// too large for a mobile-first web build. Copy them to public/assets/models/bangphli/.
const TILE_DEFINITIONS = [
  { key: 'southwest', file: 'bangphli_southwest.glb', minX: -4000, minZ: -4000, maxX: 0, maxZ: 0 },
  { key: 'southeast', file: 'bangphli_southeast.glb', minX: 0, minZ: -4000, maxX: 4000, maxZ: 0 },
  { key: 'northwest', file: 'bangphli_northwest.glb', minX: -4000, minZ: 0, maxX: 0, maxZ: 4000 },
  { key: 'northeast', file: 'bangphli_northeast.glb', minX: 0, minZ: 0, maxX: 4000, maxZ: 4000 }
];

function cloneStaticModel(source) {
  const root = source.clone(true);
  root.traverse(object => {
    if (!object.isMesh) return;
    object.frustumCulled = true;
    object.castShadow = false;
    object.receiveShadow = true;
    if (object.material) {
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material) continue;
        material.side = THREE.FrontSide;
        material.needsUpdate = true;
      }
    }
  });
  return root;
}

export function createBangPhliGeoTiles({ scene, loadModel, mobile = false } = {}) {
  const tiles = TILE_DEFINITIONS.map(definition => ({ ...definition, root: null, loading: false, lastSeen: 0 }));
  let disposed = false;
  let serial = 0;
  let lastPosition = new THREE.Vector3(Infinity, 0, Infinity);

  const tileContains = (tile, x, z) => x >= tile.minX && x < tile.maxX && z >= tile.minZ && z < tile.maxZ;
  const distanceToTile = (tile, x, z) => {
    const dx = x < tile.minX ? tile.minX - x : x > tile.maxX ? x - tile.maxX : 0;
    const dz = z < tile.minZ ? tile.minZ - z : z > tile.maxZ ? z - tile.maxZ : 0;
    return Math.hypot(dx, dz);
  };

  async function ensureTile(tile) {
    if (disposed || tile.loading || tile.root) return;
    tile.loading = true;
    try {
      const source = await loadModel(`bangphli/${tile.file}`);
      if (!source || disposed) return;
      const root = cloneStaticModel(source);
      root.name = `BangPhliGeo_${tile.key}`;
      root.userData.streamedCityTile = tile.key;
      scene.add(root);
      tile.root = root;
    } catch (error) {
      console.warn('[ArtyWorld] Bang Phli tile unavailable:', tile.file, error);
    } finally {
      tile.loading = false;
    }
  }

  function update(position) {
    if (disposed || !position) return;
    const moved = Math.hypot(position.x - lastPosition.x, position.z - lastPosition.z);
    if (moved < (mobile ? 18 : 8)) return;
    lastPosition.set(position.x, 0, position.z);
    serial += 1;

    const current = tiles.find(tile => tileContains(tile, position.x, position.z));
    // Keep the current tile and its nearest neighbour warm. This prevents a
    // visible pop at quadrant borders while limiting mobile memory use.
    const ranked = tiles
      .map(tile => ({ tile, distance: distanceToTile(tile, position.x, position.z) }))
      .sort((a, b) => a.distance - b.distance);
    const keepCount = mobile ? 2 : 3;
    for (let i = 0; i < ranked.length; i += 1) {
      const entry = ranked[i];
      const shouldKeep = entry.tile === current || i < keepCount;
      if (shouldKeep) {
        entry.tile.lastSeen = serial;
        void ensureTile(entry.tile);
        if (entry.tile.root) entry.tile.root.visible = true;
      } else if (entry.tile.root) {
        entry.tile.root.visible = false;
      }
    }
  }

  function dispose() {
    disposed = true;
    for (const tile of tiles) {
      if (!tile.root) continue;
      scene.remove(tile.root);
      tile.root.traverse(object => {
        if (!object.isMesh) return;
        object.geometry?.dispose?.();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) material?.dispose?.();
      });
      tile.root = null;
    }
  }

  return {
    update,
    dispose,
    stats: () => ({ loaded: tiles.filter(tile => tile.root).map(tile => tile.key), loading: tiles.filter(tile => tile.loading).map(tile => tile.key) })
  };
}

