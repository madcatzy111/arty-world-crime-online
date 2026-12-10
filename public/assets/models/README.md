# Arty World Crime model assets

## Playable Arty V4 hero

The runtime hero is generated during the GitHub Actions build at:

`public/assets/models/characters/ArtyBentley_V4_Rigged.glb`

The build script `scripts/rig-arty-v4-mesh.mjs` combines the uploaded static mesh
`public/assets/models/ArtyBentley_Hero_Complete_Animations.glb` with the existing Arty humanoid skeleton and animation library from
`public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb`.

The uploaded mesh has 4,188 vertices, 5,400 triangles, UV coordinates and an embedded base-color texture. The build script transforms the source mesh into the rig's character-space height range, generates vertex normals and normalized four-bone skin weights for the 24-joint Arty skeleton. CI also checks the generated mesh bounds so a centered source mesh cannot silently ship misaligned with the skeleton. It preserves the seven original clips:
`Arty_Idle`, `Arty_Walk`, `Arty_Run`, `Arty_Jump`, `Arty_Crouch`, `Arty_Aim`, and `Arty_Ride`.

The generated rig transfer is an automated nearest-bone weighting pass. It is validated structurally in CI, but final in-game deformation still needs visual testing for shoulders, elbows, hips, knees and feet. The source GLB is retained unchanged. The original rigged source file is also retained unchanged.

The source mesh currently has a base-color texture and UVs but no normal map; this build generates vertex normals, not a PBR normal texture. Do not describe the result as a fully high-poly/PBR-final character until a visual review and texture pass are complete.
