# ArtyWorld Crime Online — Kheha Bang Phli V2

## User reference images

This reference record is based on the two images supplied by the project owner on 12 December 2026.

1. Aerial Kheha Bang Phli reference: establishes the broad relationship between industrial warehouses, a dense residential grid, arterial roads, canals, ponds, bridges, green edges and sports areas.
2. Night third-person gameplay reference: establishes the target game presentation — rear-follow camera, dark navy asphalt, yellow centre markings, white edge markings, paved sidewalks, dense urban façades, shop lighting, deep blue night sky and compact HUD/minimap.

The aerial image is a layout reference, not a satellite texture for runtime rendering. Survey-grade property boundaries, building footprints and GIS coordinates have not been imported. The current implementation is a game-scale interpretation of the reference.

## Coordinate convention and current districts

The existing game uses X for east/west and Z for north/south; north is negative Z.

- Route 1006 arterial: east/west, around Z = -78.
- Route 3268: diagonal arterial connector on the west side.
- Industrial / warehouse district: north of Route 1006, approximately Z = -175 to -900.
- Main residential grid: approximately X = -720 to +720 and Z = 0 to 695.
- Canal corridors: around Z = -245 and Z = 735, with existing concrete crossings and bank paths.
- Southern community extension: approximately Z = 850 to 1370.
- V2 retention ponds: western industrial edge and western southern-community edge, outside the existing central road lanes.

## Target graphic style

Use the night gameplay screenshot as the main visual target:

- Keep the existing third-person camera and character movement.
- Use dark midnight-blue road surfaces while preserving road-grain and bump textures.
- Retain yellow centre lines, white lane/edge markings, sidewalks and curb stones.
- Keep the current stylized 3D/PBR building façades and GLB assets, with warm shop lighting and street lamps against a deep blue night sky.
- Give ponds and canals deep teal water, restrained reflections and visible earth/concrete edges.
- Use signs, poles, cables, bridge details and vegetation as city dressing without blocking traffic paths.
- Preserve the existing minimap, player status, inventory and mobile controls.

## Additive V2 implementation

- A new isolated module, src/khehaBangphliVisualUpgrade.js, adds two procedural retention ponds, textured banks, animated water ripples, instanced reeds, reflective studs at the existing canal bridges and one district guide sign.
- The asphalt base tint is cooled toward midnight blue; the original generated asphalt colour map and bump texture remain attached.
- The game clock starts at approximately 21:17 so the first view matches the supplied night reference. The current admin clock override still takes precedence.
- V2 is on by default and can be disabled using the query parameter ?khehaV2=0.

## Preservation contract

The following existing game systems are retained:

- React HUD, menus, mobile controls and game shell in src/main.jsx and src/style.css.
- Main 3D world, terrain, asphalt/concrete/grass textures, existing road and sidewalk network, buildings, collisions, Rapier physics, character movement, vehicle controls, traffic and pedestrian simulations, weather, day/night cycle, editor, GLB loading and animation logic in src/freshWorld.js.
- Placement and editing catalogue in src/worldBuilder.js.
- Transit-stop dressing in src/thaiTransit.js.
- All current GLB files and animation references, including the Arty Bentley hero models.
- Existing legacy renderer fallback, still available through ?legacyworld=1.

The untouched main branch remains the rollback baseline while this visual pass is built and checked on its own feature branch.

## Next asset-pack stages

The repo already contains procedural geometry and the first imported model set. The next passes should replace repeated or generic pieces with authored Blender GLB modules: Thai shophouse façade variants, industrial sheds with corrugated metal roofs, concrete drain modules, utility pole junctions, overhead cable bundles, road signs, direction boards, tropical roadside tree variants and separate asphalt / concrete / grass / water PBR texture sets. Keep source and licence records beside all imported assets in public/assets/models/SOURCES.md.
