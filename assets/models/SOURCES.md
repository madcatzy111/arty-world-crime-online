# External model sources and licensing

This project may use third-party models only when their licence permits redistribution in a public game repository and deployment to the game's CDN.

## Approved / candidate sources

| Asset | Source | Licence | Integration status |
|---|---|---|---|
| Thai stilt house | https://mint.gg/free-3d-models/thai-stilt-house | CC0 1.0 Universal | Automated download in GitHub Actions; included in web build when workflow succeeds |
| Police car | https://mint.gg/free-3d-models/black-and-white-police-car | CC0 1.0 Universal | Automated download in GitHub Actions; runtime slot wired |
| Pedestrian character | https://mint.gg/free-3d-models/walking-pedestrian-man | CC0 1.0 Universal | Automated download in GitHub Actions; runtime clip detection with procedural fallback |
| Sedan | https://mint.gg/free-3d-models/black-sedan-car | CC0 1.0 Universal | Automated download in GitHub Actions; runtime traffic replacement wired |\n| Pickup | https://mint.gg/free-3d-models/blue-pickup-truck | CC0 1.0 Universal | Automated download in GitHub Actions; runtime traffic replacement wired |\n| Motorcycle | https://mint.gg/free-3d-models/adventure-touring-motorcycle | CC0 1.0 Universal | Automated download in GitHub Actions; player vehicle replacement wired |\n| Storefront row | https://mint.gg/free-3d-models/downtown-storefront-row | CC0 1.0 Universal | Automated download in GitHub Actions; Kheha commercial strip runtime slot wired |\n| Supermarket / apartment / palm tree | https://mint.gg/free-3d-models | CC0 1.0 Universal | Automated download in GitHub Actions; city dressing runtime slots wired |

## Thai stilt house

The Mint model page describes a 2.9 MB binary glTF 2.0 model with embedded textures, 19,598 triangles, and CC0 1.0 licensing. The game runtime slot is:

- File: `public/assets/models/thai-stilt-house.glb`
- Expected source dimensions: approximately 1.41 × 1.92 × 1.44 m
- Runtime target height: 8.2 m
- Runtime placement: three-house village extension near the Kheha-inspired district

The runtime does not hotlink the Mint download server. The GitHub Actions build downloads the verified GLB into the build workspace before Vite packages the game, so the deployed game serves the asset from its own origin.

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

The current automated build uses Mint's CC0 Downtown Storefront Row as the bundled commercial strip asset under this runtime filename. The procedural buildings remain as fallbacks.
