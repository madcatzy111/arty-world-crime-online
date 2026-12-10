# Asset and Animation Intake Policy

This project may use third-party game assets only when the exact downloaded item has a documented license that permits embedding it in this game.

## Existing bundled assets

Keep the current records in `ASSET-CREDITS.md`, `ASSET_CREDITS.md`, `models/SOURCES.md` and the project asset register. Do not remove source/license evidence when replacing an asset.

## Approved source candidates

| Content | Candidate source | Intake rule |
|---|---|---|
| Road, sidewalk, concrete, asphalt, grass and wall PBR maps | Poly Haven — https://polyhaven.com/ | CC0 assets; keep the asset page URL and downloaded resolution in the register. |
| PBR materials and HDRIs | ambientCG — https://ambientcg.com/ | CC0 assets; retain the exact asset ID and source URL. |
| Modular props, vegetation and environment models | Kenney — https://kenney.nl/assets | Verify the individual pack page and preserve its license file. |
| Environment, vehicle and character packs | Quaternius — https://quaternius.com/ | Check the exact pack license; some packs have pack-specific terms. |
| Humanoid animation clips | Mixamo — https://www.mixamo.com/ | Use downloaded clips only as embedded game content under Adobe's applicable Mixamo terms; do not publish or sell the raw animation files separately. |
| Community NPCs, weapons and props | OpenGameArt / Sketchfab / itch.io | Per-item review only. Accept CC0 or licenses that explicitly allow this project's intended distribution; reject NC, unclear, or incompatible licenses. |

## GTA / commercial game mod policy

Do not extract or redistribute GTA San Andreas, GTA IV, GTA V, or other commercial-game models, textures, audio, weapon meshes, character meshes, or animation files unless the rights holder or the individual mod author has explicitly granted permission for this use and redistribution. A mod being downloadable for a game does not by itself grant permission to reuse its contents in a different game.

Use GTA titles as visual and gameplay references only. Recreate the desired style with independently licensed assets and original materials.

## Required record for every imported asset

- Exact asset name and in-game role.
- Local project path and original download URL.
- Author / creator and license identifier.
- Evidence of commercial-use and redistribution rights.
- Required attribution text, if any.
- Import date, format, texture resolution and any modifications made.

## Runtime and performance rules

- Prefer GLB/glTF with embedded or locally bundled textures.
- Use 1K–2K texture maps for ordinary city props; reserve 2K–4K for hero buildings and close-up vehicles when the device tier supports it.
- Generate mipmaps and use compressed GPU texture formats in production builds where supported.
- Use LODs, instancing and distance-based streaming for repeated vegetation, street props and NPCs.
- Keep PC high-quality settings separate from mobile settings.
- Never make gameplay depend on a third-party asset host being online.

## Animation retargeting rules

- Keep the target character's mesh, materials, clothing, hair and accessories.
- Retarget only compatible skeleton motion; do not import the source character mesh or its accessories.
- Normalize root motion, forward axis, scale and foot contact before enabling a clip.
- Test walk, run, hands-up, enter/exit vehicle and driving clips on each target rig.
- Keep the source license and clip name beside the bundled animation file.
