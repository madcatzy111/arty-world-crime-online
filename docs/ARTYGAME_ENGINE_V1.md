# Artygame Engine — standalone world editor (v1)

## What changed
- The Artygame Engine command now opens the separate `/engine.html` page. The gameplay HUD is not mounted on that page.
- The editor reuses the same Three.js world, local GLB loading pipeline, existing city generation, pedestrian controllers and `createWorldBuilder` placement system.
- The asset browser reads the exported `CATALOG` and `WORLD_BUILDER_GLB_PATHS` from `src/worldBuilder.js`. GLB-backed cards lazily generate actual model thumbnails through one shared WebGL renderer and cache each preview for the session; the selected GLB is also rendered in a larger preview viewport.
- Existing local save key `arty-world-builder-v3` is preserved. Save is available explicitly; JSON import/export remains supported.
- PBR surface tint, roughness and metalness overrides are stored per placed object. These are simple editor material overrides, not a full Substance/Unreal-style material graph.
- Landscape-first desktop/tablet layout uses a narrow left asset browser, wide central 3D view and right inspector.

## Existing hero / animation asset
The game already bundles `public/assets/models/ArtyBentley_Hero_Complete_Animations.glb` and uses it as the Arty Bentley player model. The asset manifest records a weighted SkinnedMesh, 24 joints and native clips for idle, walk, run, jump, crouch, aim and ride. This change does not claim to have authored a new skeleton or new clips; it keeps the existing clip pipeline and adds no unverified bone edits.

## Open model-authoring tools to evaluate
- AssetFurnace / Image-to-3D Lab: https://github.com/Bingeljell/image-to-3dlab — Apache-2.0 application code. Back-end model checkpoints and external assets retain their own licences; audit each selected backend before commercial distribution.
- TRELLIS Studio: https://github.com/yoslo59/TRELLIS-Studio — MIT Studio application; its dependencies, weights, motion models and asset sources retain their own terms.
- Tencent Hunyuan3D 2.1: https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1 — high-quality PBR generation, but distributed under Tencent Hunyuan 3D 2.1 Community License, not MIT. Review the territory and use restrictions before integrating.
- Stable Fast 3D: https://github.com/Stability-AI/stable-fast-3d — Stability AI Community License; commercial use has registration and revenue-threshold requirements.
- For rig correction and clip authoring, use Blender + Rigify/UniRig as an offline authoring stage, export GLB, validate weighted skin attributes and skeleton, then test each clip in Three.js AnimationMixer.

## Audio
A lightweight Web Audio layer synthesizes a filtered traffic ambience, footsteps and a vehicle engine tone. Audio begins only after a user gesture because browsers restrict autoplay. These are procedural placeholder sounds; replace or layer licensed recorded SFX in a later audio pass.

## Limits / next iteration
- Map edits remain local to the device until the user exports the JSON. No cloud synchronization or multiplayer editor service is introduced.
- Selected GLB is shown in the live preview. Catalog cards identify GLB-backed models; a build-time thumbnail atlas for every model is a later optimization.
- The editor does not yet contain a complete animation retargeting/weight-paint studio or direct arbitrary GLB file upload. Use the linked external authoring tools on a PC and bring validated GLBs into the bundled asset pipeline.
