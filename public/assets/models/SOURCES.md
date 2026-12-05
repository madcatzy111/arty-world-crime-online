# External model sources and licensing

This project may use third-party models only when their licence permits redistribution in a public game repository and deployment to the game's CDN.

## Approved / candidate sources

| Asset | Source | Licence | Integration status |
|---|---|---|---|
| Thai stilt house | https://mint.gg/free-3d-models/thai-stilt-house | CC0 1.0 Universal | Runtime slot added; GLB still needs to be downloaded and committed |
| Police car | https://vibegamer.io/assets/free-glb-models | CC0 1.0; Kenney Car Kit source | Candidate only; download original/redistributable GLB and verify orientation |
| Pedestrian characters | https://vibegamer.io/assets/free-glb-models | CC0 1.0; Kenney Mini Characters source | Candidate only; confirm skeleton/animation compatibility |
| General vehicle pack | https://kenney-assets.itch.io/car-kit | CC0 1.0 Universal | Candidate source pack; choose suitable sedan/pickup GLBs |

## Thai stilt house

The Mint model page describes a 2.9 MB binary glTF 2.0 model with embedded textures, 19,598 triangles, and CC0 1.0 licensing. The game runtime slot is:

- File: `public/assets/models/thai-stilt-house.glb`
- Expected source dimensions: approximately 1.41 × 1.92 × 1.44 m
- Runtime target height: 8.2 m
- Runtime placement: three-house village extension near the Kheha-inspired district

The runtime does not hotlink the Mint download server. Download the GLB from the source page and add it to this folder under the exact filename above. This avoids dependency on a third-party CDN and keeps the game deployable offline after its assets have loaded.

## Important

- A source listing is not the same as an imported game asset.
- Do not download models from commercial games or redistribute assets unless the licence explicitly allows it.
- Keep the original creator/source and licence details when importing any new asset.
- Review scale, forward direction, origin, materials, texture sizes and animation clips before release.
- CC0 assets can be modified and redistributed; attribution is optional, but this project keeps source records for traceability.

## Modern commercial shophouse

- Source page: https://factory.railisland.com/model/proc-building-commercial-modern/
- Licence: CC0
- Source dimensions: 8.6 × 9.6 × 11.0 m
- Geometry: 1,690 triangles, 8 materials
- Runtime filename: `public/assets/models/thai-shophouse.glb`
- Runtime target height: 11 m
- Placement: three-unit commercial strip in the Kheha-inspired extension

The source page offers a downloadable GLB and configurable facade/storey variants. Download the GLB and save it using the exact runtime filename. This integration currently adds an optional model strip; the existing procedural buildings remain active as fallbacks.
