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

## Custom Arty Bentley hero GLB (manual asset install)

The runtime accepts a custom rigged player GLB at this path:

`public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb`

The matching saved profile value is relative to `public/assets/models/`:

`characters/ArtyBentley_Hero_Complete_Animations.glb`

Set `characterAsset` in the saved `arty-world-profile` object (or the in-game profile state) to that exact relative path. Do not include `public/`, `assets/models/`, or a leading slash in the profile value. The loader prepends the Vite base URL and `assets/models/` automatically.

Requirements: GLB 2.0, at least one weighted `SkinnedMesh`, `skinIndex` and `skinWeight` attributes, and a skeleton with at least 20 bones. Native animation clip names recognized by the Arty player are `Arty_Idle`, `Arty_Walk`, `Arty_Run`, `Arty_Jump`, `Arty_Crouch`, `Arty_Aim`, and `Arty_Ride`.

The file is not bundled in this repository yet. The procedural hero remains the startup fallback until the binary GLB is added to this exact path and the game is rebuilt.


## Default Arty Bentley player

The game branch includes `characters/ArtyBentley_Hero_Complete_Animations.glb` as the default player asset. The file is stored at `public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb`. The saved profile defaults `characterAsset` to this path relative to `public/assets/models/`. The loader accepts only a weighted `SkinnedMesh` with `skinIndex`, `skinWeight`, and a skeleton containing at least 20 bones; if validation or loading fails, the procedural fallback remains visible.


## Active playable Arty Bentley hero

The playable player model loads the original rigged GLB uploaded in PR #147:

`public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb`

This is a weighted humanoid character with 24 joints, 10 material primitives and seven native clips: `Arty_Idle`, `Arty_Walk`, `Arty_Run`, `Arty_Jump`, `Arty_Crouch`, `Arty_Aim`, and `Arty_Ride`. The runtime and asset manifest point directly to this file. Existing saved profiles that selected the generated V4 mesh are migrated to this original rigged character.

The separate generated file `characters/ArtyBentley_V4_Rigged.glb` is retained as a build artifact for comparison and validation; it is not the active player model. Final in-game deformation and visual appearance still require review on desktop and mobile.
