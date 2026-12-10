# External model sources and licensing

Third-party models are bundled only when their published licence permits redistribution in the public game repository and deployment with the game.

## Realistic CC0 city set — active runtime assets

Mint's model listings state that the models below are CC0 1.0 Universal. Their GLB downloads include embedded textures, so the game loads them from its own deployment rather than requesting models from a third-party host while playing.

| In-game role | Local GLB | Source page | Licence | Runtime use |
|---|---|---|---|---|
| Player and pedestrians | `mint/pedestrian.glb` | https://mint.gg/free-3d-models/walking-pedestrian-man | CC0 1.0 Universal | Player hero model and pedestrian crowd |
| Sedan traffic | `mint/sedan.glb` | https://mint.gg/free-3d-models/black-sedan-car | CC0 1.0 Universal | Parked city traffic |
| Commercial frontage | `mint/storefront-row.glb` | https://mint.gg/free-3d-models/downtown-storefront-row | CC0 1.0 Universal | Kheha Bang Phli shop rows |
| Supermarket | `mint/supermarket.glb` | https://mint.gg/free-3d-models/supermarket-building | CC0 1.0 Universal | Commercial district landmark |
| Apartment tower | `mint/apartment.glb` | https://mint.gg/free-3d-models/apartment-tower-block | CC0 1.0 Universal | City skyline |
| Thai stilt house | `mint/thai-stilt-house.glb` | https://mint.gg/free-3d-models/thai-stilt-house | CC0 1.0 Universal | Residential edge of the Kheha-inspired district |
| Palm tree | `mint/palm-tree.glb` | https://mint.gg/free-3d-models/palm-tree | CC0 1.0 Universal | Tropical roadside greenery |

The build workflow downloads these seven exact GLB files into `public/assets/models/mint/`, checks the GLB binary header and a minimum file size, and verifies they are present in the built web artifact.

## Kenney models — supplementary traffic and background assets

- Source repository: https://github.com/Touhid-HZ/shooter-asset-library
- Model catalog: https://touhid-hz.github.io/shooter-asset-library/
- The curated Kenney city, road, nature, mini-character, blocky-character and car models remain available as supplementary/background assets.
- Source repository licence and included pack information: https://github.com/Touhid-HZ/shooter-asset-library/blob/main/LICENSE

## Quaternius environment assets

- Source repository: https://github.com/trebeljahr/quaternius-showcase/tree/main/public/glb
- The workflow bundles selected tree, streetlight, traffic-signal and building GLBs from the source showcase.
- Per-model licence register: https://github.com/trebeljahr/quaternius-showcase/blob/main/LICENSES.md

## Asset handling rules

- Keep source pages, download locations and licence details in `assets/asset-register.csv`.
- Preserve embedded PBR maps for the realistic Mint assets. Do not apply the flat category tint used by older neutral assets.
- Keep procedural fallbacks for optional models and test the final models in the deployed scene.
- Review scale, orientation, material appearance, texture resolution, topology, animation clips and mobile load cost before materially expanding the asset set.
- These are environment/game assets, not a standalone stock-model download pack.


## Additional CC0 city-detail assets

The build also bundles Quaternius CC0-1.0 models for two residential house variants (`buildings_pack_2/House1.glb`, `House2.glb`), two low shrubs (`simple_nature_pack/Bush1.glb`, `Bush2.glb`), and a pedestrian-path lamp (`street_pack/Streetlight_Single.glb`). These are used only in reserved residential plots and outer greenbelt locations; road lanes and sidewalk corridors remain clear.


## Branded Thai retail frontage and expanded vehicle set

The 7-Eleven, Big C and Lotus's landmarks use the licensed CC0 Mint storefront/supermarket GLBs as the architectural base. Their in-game brand fascia, colour bands, glazing, canopy, air-conditioning condensers, service meters, bollards, trolley bay and forecourt details are authored in the game source. These are custom in-game recreations for recognizable locations; they are not official brand-supplied 3D building files.

The build also bundles and verifies the Kenney CC0 vehicle set: sedan, taxi, police car, SUV and delivery van. Mint CC0 PBR models provide the higher-detail sedan, pickup, police car and motorcycle. All models are downloaded into the local build artifact so gameplay does not depend on third-party model hosts.


## Photoreal city-detail props — Poly Haven (CC0-1.0)

The isolated city-detail pass adds five realistic, PBR-textured environment props through the Poly Haven public asset API. Build-time downloads are pinned by the model file metadata and MD5 hashes in `public/assets/models/polyhaven/manifest.json`; the game does not fetch model files from a third-party host at runtime.

| In-game role | Asset | Creator | Source | Licence |
|---|---|---|---|---|
| Sidewalk waste bins | Metal Trash Can | GurJas Studios | https://polyhaven.com/a/metal_trash_can | CC0-1.0 |
| Industrial yard drums | Barrel 01 | Jorge Camacho | https://polyhaven.com/a/Barrel_01 | CC0-1.0 |
| Service-yard generator | Portable Generator | James Ray Cock | https://polyhaven.com/a/portable_generator | CC0-1.0 |
| Shopfront / apartment planters | Potted Plant 01 | Rico Cilliers | https://polyhaven.com/a/potted_plant_01 | CC0-1.0 |
| Workshop service prop | Metal Tool Chest | Yann Kervran; John Hutcheson | https://polyhaven.com/a/metal_tool_chest | CC0-1.0 |

Models are loaded as additive scene dressing, normalized to measured in-game heights, and passed through the existing PBR material normalization, mobile texture budget, frustum culling and distance-based detail handling. Placements are restricted to reserved sidewalk and service-yard areas; they do not replace the frozen map, vehicle lanes, HUD, controls or gameplay systems.

Poly Haven's model assets are CC0. The public API asks projects that use it to identify Poly Haven as an asset source; the downloadable manifest and attribution file are bundled with the game. See https://polyhaven.com/license and https://polyhaven.com/our-api.
