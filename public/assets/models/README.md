# High-detail GLB model slots

Place licensed glTF 2.0 binary models (.glb) in this folder using these exact names:

- `characters/ArtyBentley_Hero_Complete_Animations.glb` — default playable Arty hero. It contains a weighted 24-joint humanoid rig and seven native clips. The root-level file with the same basename is a static, unrigged mesh and must not be used as the player.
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

**Important:** the build workflow downloads the licensed environment GLBs and animation library into the deployment artifact. The custom Arty hero GLB is already tracked in this repository. The runtime optimizations make these assets phone-friendly; they do not manufacture missing source models. Keep mobile models lightweight (ideally under 8 MB each, 20–60k triangles for vehicles, 15–35k for characters, and 1–2K textures on desktop source files).

## Custom Arty Bentley hero GLB (manual asset install)

The runtime loads the default rigged Arty hero from this path:

`public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb`

The matching saved profile value is relative to `public/assets/models/`:

`characters/ArtyBentley_Hero_Complete_Animations.glb`

Set `characterAsset` in the saved `arty-world-profile` object (or the in-game profile state) to that exact relative path. Do not include `public/`, `assets/models/`, or a leading slash in the profile value. The loader prepends the Vite base URL and `assets/models/` automatically.

Requirements: GLB 2.0, at least one weighted `SkinnedMesh`, `skinIndex` and `skinWeight` attributes, and a skeleton with at least 20 bones. Native animation clip names recognized by the Arty player are `Arty_Idle`, `Arty_Walk`, `Arty_Run`, `Arty_Jump`, `Arty_Crouch`, `Arty_Aim`, and `Arty_Ride`.

The GLB is bundled in the repository at this exact path. If loading or rig validation fails, the game keeps its procedural fallback visible rather than switching to the unrigged root-level model.


## Default Arty Bentley player

The saved profile defaults `characterAsset` to `characters/ArtyBentley_Hero_Complete_Animations.glb` relative to `public/assets/models/`. The loader validates a weighted `SkinnedMesh`, humanoid joint coverage and non-zero vertex skin weights before activation. The source hero GLB has seven native locomotion/pose clips and no authored UV maps. At runtime the game generates projection UVs where needed and applies procedural PBR base-colour, normal and roughness maps for skin, fabric, hair, eyes and gold details (including a metalness map for gold). The world also uses generated asphalt, grass, concrete and facade textures, plus locally bundled Mint and Quaternius environment models with embedded PBR maps.
