# Third-party 3D asset credits

The following optional environment models are loaded as GLB files from the Quaternius Showcase repository. The corresponding upstream Quaternius packs are identified as **CC0-1.0** in that repository's model license register. The assets are used as game scene content, not redistributed as a standalone model pack.

| In-game use | Model file | Upstream pack | License evidence |
|---|---|---|---|
| Tropical trees | `Tree1.glb`, `Tree3.glb` | Simple Nature Pack | CC0-1.0 |
| Street lights | `Streetlight_Double.glb` | Modular Streets Pack | CC0-1.0 |
| Traffic signals | `TrafficLight.glb` | Modular Streets Pack | CC0-1.0 |
| Distant city buildings | `Building2_Large.glb` | Buildings Pack 1 (directory mapping in upstream register) | CC0-1.0 |

**Model source:** https://github.com/trebeljahr/quaternius-showcase/tree/main/public/glb

**Per-model license register:** https://github.com/trebeljahr/quaternius-showcase/blob/main/LICENSES.md

**License:** Creative Commons CC0 1.0 Universal. The upstream license register lists the legacy Simple Nature, Modular Streets, and Buildings Pack assets (the upstream repository maps its `buildings_pack_2` model directory to the `buildings_pack_1` pack id) as CC0-1.0. Re-check the upstream register before changing model sources or shipping a materially different pack.

**Attribution (optional):** 3D models by Quaternius. CC0-1.0.

The build workflow downloads these GLB files into `public/assets/models/quaternius/` for each build. The game loads the bundled local copies, so the props do not require a live third-party request at play time. The source archive and this credit record remain available for license review.
