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


## Thai open-world bridges and street-safety props — Tevy

The build downloads pinned glTF 2.0 binary LODs from Tevy's CC0 1.0 model library. Models are bundled locally; gameplay does not depend on Tevy's host.

| In-game role | Bundled model | Source | Licence |
|---|---|---|---|
| Canal road bridge | `tevy/city/steel-truss-bridge-lod1.glb` | https://tevy.dev/models/steel-truss-bridge | CC0 1.0 |
| Main-road overpass | `tevy/city/concrete-overpass-lod1.glb` | https://tevy.dev/models/concrete-overpass | CC0 1.0 |
| Public telephone booths | `tevy/city/telephone-booth-lod2.glb` | https://tevy.dev/models/telephone-booth | CC0 1.0 |
| Shop and civic-building fire extinguishers | `tevy/city/fire-extinguisher-lod2.glb` | https://tevy.dev/models/fire-extinguisher | CC0 1.0 |

Bridge models are visual GLB upgrades. Existing road and bridge decks remain the driveable surface so large model bounds do not block underpasses or canal approaches.


A dedicated pedestrian crossing is included as a separate asset:

- `tevy/city/track-footbridge-lod1.glb` — covered steel footbridge with stair towers; https://tevy.dev/models/track-footbridge — CC0 1.0.


## East / West Open World City Expansion

- Kenney City Commercial Buildings A–J: `kenney/buildings/k-city-commercial-building-a.glb` through `k-city-commercial-building-j.glb` — source: https://github.com/Touhid-HZ/shooter-asset-library — CC0 1.0. Used as varied commercial buildings in the new east and west districts.
- Existing Mint CC0 GLB architecture is reused for houses, shophouses, apartments, towers, hospitals, schools, police stations, fuel stations and markets. Source links are listed in the build workflow and asset manifest.
