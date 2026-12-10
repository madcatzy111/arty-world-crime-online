# Arty World Crime model assets

## Playable Arty V4 hero

The runtime hero is generated during the GitHub Actions build at:

`public/assets/models/characters/ArtyBentley_V4_Rigged.glb`

The build script `scripts/rig-arty-v4-mesh.mjs` combines the uploaded static mesh
`public/assets/models/ArtyBentley_Hero_Complete_Animations.glb` with the existing Arty humanoid skeleton and animation library from
`public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb`.

The uploaded mesh has 4,188 vertices, 5,400 triangles, UV coordinates and an embedded base-color texture. The build script transforms the source mesh into the rig's character-space height range, generates vertex normals and normalized four-bone skin weights for the 24-joint Arty skeleton. CI also checks the generated mesh bounds so a centered source mesh cannot silently ship misaligned with the skeleton. It preserves the seven original clips:
`Arty_Idle`, `Arty_Walk`, `Arty_Run`, `Arty_Jump`, `Arty_Crouch`, `Arty_Aim`, and `Arty_Ride`.

The generated rig transfer is an automated nearest-bone weighting pass. It is validated structurally in CI, but final in-game deformation still needs visual testing for shoulders, elbows, hips, knees and feet. The source GLB is retained unchanged. The original rigged source file is also retained unchanged.

The source mesh currently has a base-color texture and UVs but no normal map; this build generates vertex normals, not a PBR normal texture. Do not describe the result as a fully high-poly/PBR-final character until a visual review and texture pass are complete.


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
