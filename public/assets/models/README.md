# High-detail GLB model slots

Place licensed glTF 2.0 binary models (.glb) in this folder using these exact names:

- `player.glb` — optional override only. The current default player is `procedural-arty-hero`, an articulated Three.js character built at runtime to match the Arty reference outfit. It has procedural idle breathing, walk/run, crouch and combat poses; no `player.glb` file is currently bundled.
- `sedan.glb` — sedan or pickup vehicle, forward direction should be local +Z or -Z; the runtime normalizes its horizontal length to about 4.45 m.
- `motorcycle.glb` — motorcycle, runtime normalizes its horizontal length to about 2.25 m.
- `pickup.glb` — Thai-style pickup truck, runtime normalizes its horizontal length to about 5.25 m.
- `police-car.glb` — generic unbranded police vehicle, runtime normalizes its horizontal length to about 4.85 m.
- `pedestrian.glb` — humanoid NPC, recommended 2.12 m tall, with Idle / Walk skeletal animation clips.

The game checks for these files at runtime. If a file is absent or cannot load, the procedural fallback model remains active. Animated GLB clips are played when available.

## Asset requirements

- Use glTF 2.0 / GLB with embedded textures.
- Prefer PBR metallic-roughness materials, normal maps, and optimized texture sizes.
- Character models should include a humanoid skeleton and animation clips named Idle, Walk, or Run where possible.
- Keep each asset optimized for mobile; use LODs or reasonable mesh/texture budgets.
- Only add assets that you own or are licensed to redistribute. Record creator, source URL, and license in a separate attribution file before committing.

Do not commit copyrighted commercial game rips or assets without redistribution permission.

## Mobile asset delivery

The runtime now applies device-aware asset handling when these GLBs are present:

- Downscales embedded material textures to a 512 px maximum on low-memory phones, 768 px on other phones, and 2048 px on desktop.
- Limits mobile anisotropic filtering, disables per-mesh shadow casting on phones, and enables frustum culling.
- Applies distance-based detail visibility to small mesh parts so distant vehicles and characters do not draw every tiny component.
- Keeps the existing procedural scene models visible until a valid GLB has loaded.

See `asset-manifest.json` for target dimensions and quality profiles.

**Important:** the model slots are still empty until licensed GLB files are supplied. The runtime optimizations make those assets phone-friendly; they do not manufacture photorealistic source models or replace missing GLBs. Keep mobile models lightweight (ideally under 8 MB each, 20–60k triangles for vehicles, 15–35k for characters, and 1–2K textures on desktop source files).

## Arty Bentley playable hero GLB

The playable character uses this bundled rigged model:

`public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb`

The saved profile value is relative to `public/assets/models/`:

`characters/ArtyBentley_Hero_Complete_Animations.glb`

The game loader loads this exact file, validates that it contains a weighted `SkinnedMesh` with a humanoid skeleton, and keeps the procedural hero visible if loading or validation fails.

Verified binary metadata: one weighted SkinnedMesh, one 24-joint skin, 10 weighted mesh primitives, 10 materials, and seven native animation clips: `Arty_Idle`, `Arty_Walk`, `Arty_Run`, `Arty_Jump`, `Arty_Crouch`, `Arty_Aim`, and `Arty_Ride`.

**Important:** the similarly named root-level file `ArtyBentley_Hero_Complete_Animations.glb` is a static mesh with no skin or animation clips. It is retained as a separate source asset and must not be used as the playable runtime hero until it has been rigged and validated.
 
## Default Arty Bentley player

The default player asset is the bundled rigged GLB at `characters/ArtyBentley_Hero_Complete_Animations.glb` relative to `public/assets/models/`. The runtime loads this asset directly and falls back to the procedural hero if the GLB fails validation or loading.
