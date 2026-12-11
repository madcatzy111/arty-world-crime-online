# Arty World Crime Online — HD Preview Safety

This isolated preview is based on the selected `5b1d4d2b` Pages build. It does not modify `main`, the protected `e7da7b52` reference, or the source branch.

## Character and animation
- Keep the uploaded Arty Bentley GLB as the visible hero and preserve its authored skeleton.
- Generate missing punch, hook, kick, guard and hit clips against the existing Arty bones; do not replace the character mesh or skeleton.
- CI validates the uploaded GLB bone names, generated animation tracks and AnimationMixer playback.
- Vega-style timing and full-body poses are an approximation on Arty's own rig unless the original Vega clip files are supplied and verified compatible.

## Texture loading and surfaces
- GLTF loading uses Three.js' stock GLTFLoader with bounded retry and timeout. Do not override its internal Android image/texture handlers.
- Missing or invalid GLTF texture slots are removed individually; material color and PBR scalar fallbacks remain.
- AmbientCG 1K JPG color, OpenGL normal and roughness maps are optional local CC0 upgrades for road, grass, concrete and paving.
- Optional surface maps are decoded through the safe canvas texture path. Missing, malformed or timed-out maps leave procedural materials active and must not block first render.

## Graphics and performance
- Preserve the current procedural world, road markings, grass blades, trees, shrubs and imported environment models.
- Use device-aware quality limits and adaptive rendering; high-resolution shadows must not be forced on low-memory phones.
- CI build checks do not replace real Android/iOS GPU, frame-time, thermal and long-session testing. WebGL cannot guarantee parity with a native AAA engine on every device.
