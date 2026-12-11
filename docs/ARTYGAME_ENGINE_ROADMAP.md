# ArtyGame Engine — foundation and roadmap

ArtyGame Engine is being developed as a reusable, multi-project creation environment. The current game remains a Three.js/WebGL runtime; this foundation does not claim to replace Unity or Unreal or to provide their full feature set.

## Project format
- Versioned `arty-engine-project` document with independent `gameId`, scenes, asset registry and renderer settings.
- Asset records require a stable ID, type, URI and license/provenance. Importers must retain attribution and source metadata.
- Scene authoring is separated from runtime gameplay so future games can reuse the editor and asset pipeline.

## Editor direction
- React desktop-style workspace: hierarchy/outliner, asset browser, inspector, viewport, transform tools, undo/redo, snapping, grid and save/load.
- 2D city-plan mode and 3D scene mode share one scene graph. Roads are spline/segment entities with junction and collision metadata.
- Prefab catalog maps to reusable building/road/prop definitions; drag/drop placement must create editable scene entities, not screenshots.
- Import pipeline targets glTF/GLB, PBR textures, animation clips and supported map/terrain formats. External content is accepted only with compatible licenses and provenance.
- Runtime export packages scenes, assets, collision, navigation, lighting and game-specific scripts independently.

## Rendering roadmap
1. Stable WebGL baseline: PBR materials, tone mapping, fog, cascaded/local shadows where supported, instancing, texture budgets and device quality tiers.
2. World lighting: time-of-day controller, emissive windows/signage and pooled local lights; limit shadow-casting local lights by distance and quality tier.
3. Scene streaming: spatial cells, LOD, occlusion and asset bundles.
4. Advanced effects: volumetric-style fog, particles, decals, reflections and post-processing with mobile fallbacks.

## Current status
The existing in-game city builder and admin clock are the starting point. This commit adds a versioned project/asset schema and test coverage; it does not yet deliver the full standalone Unreal-style editor, 2D/3D editing workflow, road spline tool, or general-purpose game exporter.
