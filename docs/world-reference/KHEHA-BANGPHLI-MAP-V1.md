# ArtyWorld Crime — Kheha Bang Phli Map V1

## Version reset

Map V1 is the new environment-art baseline and numbering starts at 1. It is an additive map layer: the existing playable world, character, vehicles, Rapier collision, roads, editor, HUD, weather, and the previous V2/V3/V4 visual systems remain available. No legacy gameplay systems are deleted.

## City layout

The world is represented as one continuous game-scale city inspired by Kheha Bang Phli and the surrounding Samut Prakan suburban / industrial landscape. The existing coordinate convention is retained: X is east/west and Z is north/south; north is negative Z.

- Industrial and warehouse district: north of Route 1006, approximately Z -175 to -900.
- Route 1006: east-west arterial near Z -78.
- Route 3268: diagonal arterial connector on the western side.
- Main residential grid: approximately X -720 to +720 and Z 0 to 695.
- Canal corridors: around Z -245 and Z 735, with existing crossings and bank paths.
- Southern community extension: approximately Z 850 to 1370.
- Green edges, retention ponds, parks and sports spaces connect the districts rather than leaving the map as isolated building blocks.

The aerial references guide district relationships and scale. They are not used as runtime satellite textures. Exact cadastral boundaries, surveyed building footprints and GIS terrain are not claimed.

## Visual target

A high-quality real-time 3D look inspired by modern Unreal / Unity open-world presentation, implemented with Three.js:

- PBR GLB architecture and foliage, with source textures/material maps preserved.
- Tropical trees, palms and shrubs placed around park strips, canal banks and residential greenbelts.
- Midnight-blue road material, marked lanes, curbs, concrete sidewalks, drainage details and weathered surfaces.
- Thai shopfronts with varied market awnings, support posts, planters, apartments, warehouses, rooftop tanks, HVAC units, antennas, utility poles, overhead wires, bridges and neighbourhood signs.
- Deep teal water, visible banks, restrained reflections and warm shop / street lighting.
- The camera, minimap and third-person gameplay remain in the existing runtime.

Three.js is the renderer; this is not an Unreal Engine runtime or an automatic conversion to Unity. The target is a similar PBR art direction within browser / mobile hardware limits.

## Map V1 foliage implementation

Source file: `src/khehaBangphliMapV1.js`

- Uses the project's locally bundled Mint and Quaternius GLB trees and shrubs.
- Retains real GLB geometry and materials for the near LOD.
- Batches repeated static tree parts into per-320-metre district `InstancedMesh` groups.
- Uses a compact proxy LOD for the far band, with visibility changed by player distance.
- Does not register trees as collision solids; they are decorative and cannot block player movement.
- Asset loading reuses the existing GLTFLoader cache and the build workflow's local asset bundle. No third-party asset host is required during gameplay.
- Missing GLBs are reported in the map diagnostics and far LOD proxies remain available.

Runtime diagnostic: `window.__artyKhehaMapV1Stats` and the `game-kheha-map-v1-ready` event.

## Performance rules

- Instancing for repeated static foliage and props.
- District chunks rather than one draw object per tree.
- Distance LOD: GLB near band up to 430 m; far proxy band from 430 m to 1120 m.
- Frustum culling remains enabled.
- Foliage does not cast real-time shadows on mobile; baked / ambient PBR shading remains.
- Existing adaptive graphics tier and device-aware render scale are preserved.
- Do not increase texture resolution, shadow-map size or NPC count without testing a real low-memory Android phone.

## Asset integrity

The build workflow downloads and validates CC0 GLB assets, then verifies that required model files exist in the web build. Source URLs and licence records remain in `public/assets/models/SOURCES.md` and `public/assets/ASSET-CREDITS.md`. Do not add ripped commercial-game assets or models with unclear redistribution rights.

## V1.1 ground-material pass

- Asphalt keeps its existing high-resolution colour and bump detail and now uses the same greyscale relief in its roughness channel.
- Concrete keeps its slab/grain texture and now varies roughness with the surface pattern.
- Grass and the continuous terrain reuse the existing grass texture for subtle bump and roughness response.
- The new material maps are disposed with the world; no additional network textures or GLB downloads are required.
- This is a lightweight detail pass, not a claim of scanned photogrammetry or a full terrain displacement system.

## Next map stages

1. V1: district foundation, real GLB foliage, chunked instancing and near/far LOD.
2. V1.1: asphalt, concrete and terrain material response using bump and roughness maps.
3. V1.2: additional licensed Thai building variants, rooftops, fences, gates, signs and market frontage.
4. V1.3: canal bridges, embankments, water treatment, reeds and vegetation clusters.
5. V1.4: profile draw calls, triangles, texture memory and FPS on target Android devices before increasing density.


## V1.2 building frontage and rooftop pass

- Shop buildings now have varied market-colour awnings, slim canopy ribs, support posts and paired street planters to make the ground floor read as a usable neighbourhood frontage.
- Building roofs receive compact HVAC/service units and selected antenna masts with crossbars; the existing water tanks remain in place.
- Repeated small details use the existing cached box geometry and static mesh batching path; they do not create new network requests or change building footprints/colliders.
- This is a procedural art pass using the existing building system, not a replacement with survey-accurate scanned architecture.


## V1.3 signature city redesign

- Added a bilingual entrance gateway across Route 1006, with illuminated teal/gold pylons and a full-span identity beam.
- Reworked the central grid junction at (0, 295) into a landmark clock-tower roundabout with a circular traffic lane, stone apron and zebra crossings.
- Added a raised landscaped median and eight instanced tropical palms to give Route 1006 the profile of a planted city boulevard.
- Added a large open-sided gable-roof canal market hall at (270, 795), with ten coloured vendor stalls, bilingual fascia and warm eave lighting.
- The new pack is additive and can be disabled for diagnostics with `?khehaV5=0`. It does not alter player spawn, existing building placement, vehicles, road collision or Rapier physics.

## Preview publishing correction

- The Cloudflare Pages preview is fed from the `preview-dist` branch. The main-branch build workflow now publishes `source/dist` to that branch on every successful main push so the preview host receives the current build rather than a stale snapshot.
