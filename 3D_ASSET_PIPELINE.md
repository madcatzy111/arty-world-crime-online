# Arty World Crime Online — 3D Asset Pipeline

## Runtime targets
- Engine: Three.js / WebGL, with the existing Godot Web export kept separate.
- Primary target: Android landscape, adaptive quality for browser-reported 2–8 GB device-memory classes.
- Runtime model format: GLB (glTF 2.0). Use PBR metallic-roughness materials.
- Do not commit generated assets until the model license permits commercial game use and the file has been checked for size, topology, textures, pivots, and scale.

## Asset folders and supported filenames
Place optimized GLB files in `public/assets/models/`:
- `player.glb` — player character, approximately 2.1 m tall; optional walk/idle/run animation.
- `sedan.glb` — sedan vehicle, approximately 4.45 m long.
- `motorcycle.glb` — motorcycle, approximately 2.25 m long.
- Future packs: `pickup.glb`, `taxi.glb`, `police-car.glb`, `delivery-bike.glb`, `pedestrian-01.glb`, `shopfront-thai.glb`, `townhouse-thai.glb`, `apartment-thai.glb`, `market-thai.glb`, `palm-tree.glb`.

The current runtime has optional GLB loading for the player, sedan traffic, and motorcycle. Procedural geometry remains the fallback when a file is absent. Adding a filename to this list does not make it active until a matching loader hook is implemented.

## Modeling and export targets
- Create a high-detail source mesh, then bake detail into normal/roughness/AO maps for the real-time game mesh.
- Keep silhouette-critical parts modeled; bake small bolts, seams, stitching, and surface grain into textures.
- Prefer clean quad topology for deforming characters and vehicles; static architecture can use optimized triangulated meshes.
- Supply LOD0 / LOD1 / LOD2 variants for hero assets. Keep a single GLB under control; split very large environments into streamed district chunks.
- Apply transforms, set a sensible origin/pivot, and use meters. Characters should face +Z (or be corrected during import).
- PBR maps: Base Color (sRGB), Normal (linear), Roughness (linear), Metallic (linear), optional AO and Emissive.
- Use 1K textures for ordinary mobile props, 2K only for close-up hero assets, and avoid 4K textures on mobile.
- Use GLB with embedded textures for web delivery. Compress geometry with Meshopt or Draco only after verifying the deployed Three.js loader configuration supports that compression.
- Keep animation clips named clearly: Idle, Walk, Run, Drive, Turn, Brake.

## Mobile quality budgets (starting targets, profile-dependent)
- 2 GB class: low render scale, no real-time shadow maps, 512 px texture cap, low NPC/traffic density.
- 3–4 GB class: balanced render scale, limited shadows, 512–768 px texture cap, moderate density.
- 6–8 GB class: higher render scale, selective shadows, up to 2K hero textures, increased density.
- Use frustum culling, distance culling, LODs, instancing, and district-based loading. Never assume reported browser deviceMemory equals the phone's physical RAM.
- Treat FPS goals as device-dependent; profile on real target phones before raising budgets.

## Suggested Meshy / Tripo prompt style
"Create a realistic, game-ready [asset] for a contemporary Thai suburban city in Samut Prakan, Southeast Asia. PBR physically based materials, believable real-world proportions, clean optimized topology, baked fine surface detail, no text, no logos, no watermark, centered origin, correct scale in meters, export as GLB. Provide a high-detail source and mobile-optimized LOD variants."

For Thai buildings, specify practical local details such as awnings, shopfront shutters, tiled roofs, balcony rails, utility meters, air-conditioning units, drainage, and weathered tropical concrete. Avoid copying protected logos or exact branded vehicle designs.

## Validation checklist before importing
1. Confirm license and commercial-use rights.
2. Open the GLB in a viewer and inspect normals, UVs, materials, scale, and pivot.
3. Check triangle count and texture dimensions.
4. Verify mobile load time and memory use.
5. Test animation and collision separately; render geometry alone does not create gameplay collision.
6. Keep procedural fallback until the replacement is tested in the deployed game.
