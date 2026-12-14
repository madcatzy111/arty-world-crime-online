# Bang Phli Geo HD import

The game now contains an optional streamed loader for the Blender 2.79 Bang
Phli scene (`src/bangphliGeoTiles.js`). It keeps the procedural city as a safe
fallback, then loads the nearby static GLB quadrant as the player moves.

Place the generated files below the Vite public root:

```text
public/assets/models/bangphli/
  bangphli_southwest.glb
  bangphli_southeast.glb
  bangphli_northwest.glb
  bangphli_northeast.glb
```

The loader uses two tiles on mobile and three on desktop to avoid loading the
225 MB combined scene at once. If an asset is absent, it logs a warning and
the procedural map remains playable. To temporarily disable the streamed
layer before boot, set `window.__artyDisableBangPhliGeo = true`.

The GLBs are intentionally distributed separately from the Git repository;
the largest quadrant is over GitHub's regular 100 MB file limit. The supplied
Blender 2.79 source and ZIP remain the source of truth for rebuilding them.
