# Arty Bentley HD humanoid production specification

## Goal

Replace the temporary Tevy-derived player with an original, human-proportioned, high-detail Arty Bentley hero GLB. A licensed detailed humanoid is being used as a staged runtime base while the custom Arty Bentley sculpt is completed. It is not considered the final art-approved hero until every gate below passes. A matching skeleton name count or a successful Vite build is not proof of visual quality.

## Character art direction

- Adult male, believable human anatomy and proportions; athletic build with subtle chest, abdominal, arm and leg definition rather than exaggerated bodybuilder anatomy.
- Natural face with shaped jaw, cheekbones, ears, eyelids, brows, nose, lips and teeth; realistic hands with separated fingers and thumbs; anatomically plausible feet.
- Mint-blue side-swept hairstyle with separate hair mesh/material.
- Black jacket with rolled sleeves, white inner shirt, dark trousers and practical shoes.
- Gold wristwatch, chain/bracelet and rings as separate attachable/accessory meshes.
- Clean topology and smooth deformation around shoulders, elbows, wrists, hips, knees, ankles, neck and face. No blocky/voxel/low-poly mannequin forms.
- PBR materials: base color, normal, roughness/metallic as appropriate; UVs on every visible surface. Skin uses a restrained roughness/SSS-friendly material setup; eyes and hair must not look like flat plastic.
- Deliver a source project (Blender or equivalent) as well as optimized GLB, with attribution/license for every external component.

## Rig and export contract

- glTF 2.0 binary GLB, meters, consistent forward axis, applied object transforms.
- Humanoid deform rig with pelvis/hips, spine chain, chest, neck, head, clavicles, upper/lower arms, hands, fingers, thighs, calves and feet; optional facial bones/blend shapes.
- Skin weights normalized, no missing influences, no detached accessories, no visible candy-wrapper twisting.
- Preserve rest pose, bind matrices and bone hierarchy in every animation export. Root motion policy must be explicit; player locomotion root translation remains controlled by game physics.
- Include LOD0 for close player view and at least one reduced LOD for distance/mobile. Keep materials and texture memory within mobile budgets.

## Animation clip set

Core locomotion:
- Arty_Idle_Breathing, Arty_Idle_LookAround, Arty_Walk, Arty_Walk_Backward, Arty_Jog, Arty_Run, Arty_Sprint, Arty_Start_Stop, Arty_Turn_Left, Arty_Turn_Right.
- Arty_Jump_Start, Arty_Jump_Loop, Arty_Jump_Land, Arty_Fall, Arty_GetUp_Front, Arty_GetUp_Back.
- Arty_Crouch_Idle, Arty_Crouch_Walk, Arty_Cover_Enter, Arty_Cover_Idle, Arty_Cover_Exit.

Interaction and combat:
- Arty_Draw_Pistol, Arty_Aim_Pistol, Arty_Fire_Pistol, Arty_Reload_Pistol, Arty_Holster_Pistol.
- Equivalent rifle/shotgun aim, fire, reload and carry poses where available.
- Arty_Punch_Jab, Arty_Punch_Hook, Arty_Kick, Arty_Block, Arty_Hit_Reaction_Front, Arty_Hit_Reaction_Back, Arty_Hit_Reaction_Left, Arty_Hit_Reaction_Right.
- Arty_Use_Phone, Arty_Pickup_Item, Arty_Open_Door, Arty_Sit, Arty_Stand.

Vehicles:
- Arty_Mount_Motorcycle, Arty_Ride_Motorcycle_Idle, Arty_Ride_Motorcycle, Arty_Dismount_Motorcycle.
- Arty_Enter_Car, Arty_Drive_Car, Arty_Steer_Left, Arty_Steer_Right, Arty_Exit_Car, Arty_Crash_Eject.

Each clip must be an authored animation, not just a renamed clip or procedural event hook. Weapon/vehicle hand contacts and foot placement must be checked against the actual props. Blend locomotion by speed and state; use upper-body additive layers for aiming/reloading where the rig supports them.

## Acceptance gates before runtime replacement

1. Visual review: front/side/back close-ups; face, hands, outfit and accessories are human-like and coherent.
2. GLB audit: valid GLB 2.0, UVs, weighted skinned meshes, humanoid hierarchy, PBR maps and sensible mesh/material counts.
3. Rig validation: rest/bind pose, bone orientation, parent chains, weights and accessory attachment checked; do not rely on joint-name overlap alone.
4. Animation validation: each required clip exists, has channels on expected bones and correct duration; preview walk/run/jump/aim/ride and transitions on this exact rig.
5. Runtime test: player scale, ground contact, locomotion blend, camera, weapon grip, motorcycle rider pose, mobile memory and load fallback.
6. Only after all gates pass should the custom GLB become the default player asset.

## Current candidate status (2026-12-08)

- Innerscene Sam is now the staged player runtime base on branch `artyworld-hero-hd-surface-pass`; its source is CC0 and CI verified a 21.9 MB GLB, 12 meshes, 13 materials, 91,610 estimated triangles, one 56-joint skin, 14 weighted primitives, 10 UV primitives, 8 base-color textures, 3 normal textures and seven embedded clips (Idle_Standing, Walk_Relaxed, Walk_Brisk, Jog, Run, Walk_Carry, Sit_Stand).
- Runtime styling applies the mint hair silhouette, black outerwear palette, dark trousers, light shoes and gold accessories on the Sam skeleton. Native idle/walk/run clips are preferred for exact-skeleton motion; external CC0 clips fill actions that the base does not contain.
- The separate Mint pedestrian GLB is not suitable as a player rig: its audit found one mesh, 19,204 estimated triangles, no skin, no weighted primitives and no clips. It remains an environment/NPC candidate only.
- Sam is a staged integration base, not a newly sculpted Arty Bentley final model. The face/outfit still need visual review; the seven native clips do not satisfy the full combat, weapon and vehicle animation list.
- CI success confirms packaging and static validation only. It does not replace visual review, runtime deformation tests, mobile performance checks or authored missing animation clips.
