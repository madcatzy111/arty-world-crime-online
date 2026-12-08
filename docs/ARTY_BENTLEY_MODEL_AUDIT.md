# Arty Bentley hero model audit

Audited asset: `public/assets/models/characters/ArtyBentley_Hero_Complete_Animations.glb`

## Verified GLB structure

- GLB 2.0; 715,792 bytes.
- One glTF mesh with 10 material primitives.
- One humanoid skin with 24 joints.
- All 10 primitives expose `JOINTS_0` and `WEIGHTS_0`, so the asset is a weighted/skinned character rather than a static prop.
- Seven embedded animation clips:
  - `Arty_Idle` (4 channels)
  - `Arty_Walk` (10 channels)
  - `Arty_Run` (7 channels)
  - `Arty_Jump` (5 channels)
  - `Arty_Crouch` (7 channels)
  - `Arty_Aim` (5 channels)
  - `Arty_Ride` (7 channels)

## Verified limitations

- No primitive has a `TEXCOORD_0` UV attribute.
- No embedded images or base-color, normal, roughness, or ambient-occlusion texture maps are present.
- The seven clips do not include dedicated punch, kick, cover/block, or baseball-bat swing clips.
- The current geometry/material payload therefore does **not** meet a high-detail sculpted/photorealistic character standard, despite having a usable weighted rig.

## Runtime surface improvement

The character material pass now applies conservative material tuning by surface class (skin, fabric, hair, eyes, and gold) and a subtle world-space roughness variation. This is a shader-level presentation improvement only; it does not add geometry, UVs, texture maps, or new animation data.

## Next asset requirements

A true HD replacement must be authored as a new sculpted humanoid GLB with:
1. Continuous anatomical body topology and detailed face, hands, ears, fingers, and feet.
2. Proper UV unwrap and 2K/4K PBR maps: base color, tangent-space normal, roughness, and ambient occlusion.
3. Separate, well-shaped hair and clothing geometry with jacket seams/folds, inner shirt, fitted trousers, footwear, and the mint side-swept hairstyle.
4. A humanoid skeleton with validated skin weights and consistent bone naming.
5. Dedicated, tested clips for idle, walk, run, jump takeoff/air/land, crouch, punch, kick, guard/cover, baseball-bat swing, aim, and motorcycle riding.

Run `node scripts/validate-arty-avatar.mjs` to audit the current GLB. The script deliberately distinguishes runtime-rig readiness from HD texture readiness.
