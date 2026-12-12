# ArtyWorld Crime Online — Kheha Bang Phli V3

## Goal
Add Thai residential utility infrastructure and roadside drainage to the V2 city while preserving existing game systems and the supplied visual references.

## V3 additions
- Instanced utility poles, crossarms and ceramic insulators.
- Selected transformer boxes and sagging overhead cable spans.
- Roadside concrete drainage troughs with repeated steel grates.
- Four bilingual Kheha Bang Phli residential-soi guide signs.
- A small group of safety bollards at the southern service corner.

## Placement and performance
- Follows the southern road grid (vertical roads X = -540 to 540; horizontal roads Z = 850 to 1370).
- New objects are visual-only; no Rapier colliders, road meshes, traffic lanes or pedestrian paths are added.
- Repeated infrastructure uses InstancedMesh; cables are a small set of tube meshes with shadows disabled.
- Loaded after static batching. Disable V3 with query parameter ?khehaV3=0; V2 can independently be disabled with ?khehaV2=0.

## Preservation
Original city, imported GLB buildings, roads, water, vehicles, traffic, pedestrians, physics, character animations, World Builder, HUD, mobile controls and V2 are retained.

## References
Owner-supplied aerial Kheha Bang Phli layout image and night third-person gameplay image (12 December 2026). This is a game-scale interpretation, not cadastral/GIS survey data.
