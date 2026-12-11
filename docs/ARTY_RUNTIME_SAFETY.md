# Arty World Crime Online — Runtime Asset Safety

This change set is based on the protected e7da reference commit. It is isolated to the preview branch and must not be merged into the reference branch without explicit review.

## GLB loading
- Keep Three.js' stock GLTFLoader and its built-in image handling. Do not install a custom Android image-loader override.
- Retry transient GLB failures once and stop waiting after a bounded timeout.
- Validate that a parsed GLB has a scene and renderable meshes before attaching it.
- Remove only material texture slots whose decoded image is absent; preserve authored material color and PBR scalar values as fallback.
- Keep optional asset failures non-fatal and retain the existing procedural/local fallback.

## Surface textures
- AmbientCG surface maps are optional upgrades over locally generated asphalt, concrete, paving and grass materials.
- Each texture request has a bounded timeout and one retry. The runtime rejects a decoded texture with no valid image dimensions; if the image cannot be decoded or fetched, the procedural material remains active.
- CI bundles and verifies 1K JPG color, OpenGL normal and roughness maps for road, grass, concrete and paving from ambientCG (CC0) into the local Pages asset tree; archive filenames are validated before the maps are used.
- The runtime does not require a third-party texture host to render the city.

## Arty character and combat
- The uploaded Arty Bentley GLB remains the only visible player model and supplies the original skeleton.
- Punch, hook, kick, guard and hit clips are generated against that exact rig. No replacement mannequin or skeleton is introduced.
- CI checks the uploaded GLB's bone names, generated clip tracks and AnimationMixer playback before building.

## Environment and graphics
- Preserve the bundled CC0 Quaternius tree and bush GLBs, palm assets, instanced grass, and local PBR surface materials.
- Balanced graphics may enable compact real-time shadows on mid/high-tier mobile devices. Low-memory/low-core devices keep the lower-cost profile.
- Android/iOS gameplay, GPU memory pressure, visual contact shadows and long-session stability still require device testing; no software guard can guarantee recovery from every malformed asset or driver failure.
