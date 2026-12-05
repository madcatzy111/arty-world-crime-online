# High-detail GLB model slots

Place licensed glTF 2.0 binary models (.glb) in this folder using these exact names:

- `player.glb` — humanoid character, recommended 1.6–2.1 m tall, with skeletal walk/idle/run animations.
- `sedan.glb` — sedan or pickup vehicle, forward direction should be local +Z or -Z; the runtime normalizes its horizontal length to about 4.45 m.
- `motorcycle.glb` — motorcycle, runtime normalizes its horizontal length to about 2.25 m.

The game checks for these files at runtime. If a file is absent or cannot load, the procedural fallback model remains active. Animated GLB clips are played when available.

## Asset requirements

- Use glTF 2.0 / GLB with embedded textures.
- Prefer PBR metallic-roughness materials, normal maps, and optimized texture sizes.
- Character models should include a humanoid skeleton and animation clips named Idle, Walk, or Run where possible.
- Keep each asset optimized for mobile; use LODs or reasonable mesh/texture budgets.
- Only add assets that you own or are licensed to redistribute. Record creator, source URL, and license in a separate attribution file before committing.

Do not commit copyrighted commercial game rips or assets without redistribution permission.
