# 3D Asset Credits

## Realistic CC0 city models (Mint)

The following model listings identify the downloads as CC0 1.0 Universal. Mint's model pages describe GLB files with embedded textures. The build downloads selected files into the game bundle, so the player and scene do not fetch these models from Mint during gameplay.

| In-game role | Local file | Source |
|---|---|---|
| Player / pedestrians | `models/mint/pedestrian.glb` | https://mint.gg/free-3d-models/walking-pedestrian-man |
| Sedan traffic | `models/mint/sedan.glb` | https://mint.gg/free-3d-models/black-sedan-car |
| Shopfront row | `models/mint/storefront-row.glb` | https://mint.gg/free-3d-models/downtown-storefront-row |
| Supermarket | `models/mint/supermarket.glb` | https://mint.gg/free-3d-models/supermarket-building |
| Apartment tower | `models/mint/apartment.glb` | https://mint.gg/free-3d-models/apartment-tower-block |
| Thai stilt house | `models/mint/thai-stilt-house.glb` | https://mint.gg/free-3d-models/thai-stilt-house |
| Palm tree | `models/mint/palm-tree.glb` | https://mint.gg/free-3d-models/palm-tree |

**Licence:** CC0 1.0 Universal, as stated on the respective Mint model listings. Source records are retained for traceability even where attribution is not required.

## Kenney models

- Repository: https://github.com/Touhid-HZ/shooter-asset-library
- Catalog: https://touhid-hz.github.io/shooter-asset-library/
- Original creators named by the repository: Kenney (https://kenney.nl) and Quaternius (https://quaternius.com)
- The project retains selected Kenney city, road, nature, character and vehicle models as supplemental assets.

## Quaternius environment models

- Source: https://github.com/trebeljahr/quaternius-showcase/tree/main/public/glb
- Selected environment assets include trees, streetlights, traffic signals and distant buildings.
- Per-model licence register: https://github.com/trebeljahr/quaternius-showcase/blob/main/LICENSES.md

## Notes

- Asset files are used as scene content, not distributed as a standalone stock-model pack.
- The game loads locally bundled copies; gameplay does not depend on a live third-party asset host.
- Keep this file, `models/SOURCES.md` and `../../assets/asset-register.csv` with the project.
- Recheck the exact source and licence before adding or replacing third-party models.

## Spectral GT RS vehicle

- Model: Spectral GT RS game-ready GLB (`spectral_gt_rs_game_ready.glb`)
- Source: https://github.com/JaronKBragg7337/spectral-gt-rs
- Pinned asset source: https://raw.githubusercontent.com/JaronKBragg7337/spectral-gt-rs/34499c501908818a2b08e589a7aecf963343cee7/spectral_gt_rs_game_ready.glb
- GitHub Actions downloads and bundles the pinned GLB into `public/assets/models/spectral/spectral-gt-rs.glb`; gameplay loads the local copy, not a third-party runtime URL.
- Licence: CC0 1.0 Universal (public domain dedication, as stated by the source repository).
- Runtime integration: player sedan and ambient sedan traffic; the model includes a detailed cockpit, separate wheel parts and door/steering animation clips. The game binds the imported wheel nodes to speed-based rotation and imported door clips to the existing enter/exit interaction.

## Vinish.dev sport motorcycle

- Model: Sport Motorcycle GLB (`sport-motorcycle.glb`).
- Source: https://vinish.dev/free-3d-models/motorcycles
- Direct asset: https://models.vinish.dev/motorcycles/sport-motorcycle.glb
- Licence: Creative Commons Attribution 4.0 (CC BY 4.0). Credit: “Sport Motorcycle” by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0.
- Runtime integration: player motorcycle. The separate `Fork`, `Wheel_Front` and `Wheel_Rear` nodes are bound to the existing steering and wheel-rotation controls. If the external asset is unavailable, the procedural motorcycle remains as fallback.


## Player motorcycle (Vinish.dev)
- Model: Sport Motorcycle GLB, loaded from https://models.vinish.dev/motorcycles/sport-motorcycle.glb
- Source: https://vinish.dev/free-3d-models/motorcycles
- Licence: CC BY 4.0; retain creator attribution and licence notice when distributing.
- The model exposes `Wheel_Front`, `Wheel_Rear` and `Fork` nodes; the game keeps the existing wheel rotation and front-fork steering bindings.

## Detailed city trees
- Broadleaf: `models/quaternius/tree-1.glb` from https://github.com/trebeljahr/quaternius-showcase/tree/main/public/glb/simple_nature_pack
- Tropical palms: `models/mint/palm-tree.glb` from https://mint.gg/free-3d-models/palm-tree
- Licence: Quaternius CC0 (see the source repository's `LICENSES.md`) and Mint CC0 1.0 Universal.
- The build bundles both GLBs locally; the city instantiates the detailed meshes and retains the procedural canopy only as a load-failure fallback.

## Pickup and police traffic
- `models/mint/pickup.glb`: https://mint.gg/free-3d-models/blue-pickup-truck (CC0 1.0 Universal).
- `models/mint/police-car.glb`: https://mint.gg/free-3d-models/black-and-white-police-car (CC0 1.0 Universal).
- Both models are bundled locally by the GitHub Actions build and replace the corresponding traffic vehicle visuals when loaded.
