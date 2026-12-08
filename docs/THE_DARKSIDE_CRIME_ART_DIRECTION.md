# The Darkside Crime — Khaha Bangphil City
## Visual identity and hero-character production brief

This brief establishes original art direction for the game's rebrand. It is inspired by the energy of illustrated open-world crime-game cover art, but must use an original wordmark, typography, layout, characters, props, and compositions. Do not reproduce another game's logo, exact typeface treatment, cover composition, UI icons, or copyrighted artwork.

## World identity
- Setting: Khaha Bangphil housing estate / Kheha Bang Phli, Samut Prakan, Thailand. This is not Bangkok.
- Build the city from verified local visual references: housing blocks, local roads and junctions, shop rows, markets, utility poles and overhead cables, canals, roadside food stalls, Thai road signs, tropical planting, and local commercial frontages.
- Convert real place references into a stylized comic-book illustration language while preserving recognizable local geography and Thai details.
- In-game world remains a real-time 3D HD environment with PBR materials; cover art is a separate illustrated marketing treatment.

## Logo / title
Primary title: **THE DARKSIDE CRIME**
Subtitle: **KHAHA BANGPHIL CITY**
Create a custom condensed, heavy, forward-leaning display wordmark with hand-cut edges and subtle ink/print distress. Use a distinct local palette: charcoal/black, warm ivory, electric magenta, mint-cyan accents, and a small Thai-flag red/white/blue accent. The subtitle may use a contrasting handwritten sign-painter style. Keep title readable at mobile-cover scale.

## Character roster and cover-art direction
Do not print character names or name labels on the cover.
- Arty Bentley: hero; swept mint-blue hair, black jacket, white shirt, dark olive cargo trousers, white sneakers, gold accessories and tattoos. Confident pose with a Zippo lighter and a lit cigarette; a handgun may be held in a cinematic, non-firing pose.
- Alice Lee: supporting character; distinctive polished modern look, confident supporting pose.
- Tommy Bahama: older underworld boss, dark tailored streetwear, cigar/cigarette-smoking pose.
- John Literally: arms dealer, practical streetwear, guarded pose.
- Santos Cambiaron: rival gang boss, imposing stance with a rifle slung safely across his shoulder, muzzle kept away from people.
- Kerstin Wong: blonde woman in an elegant cocktail dress, posed outside a neon cocktail lounge.
- Ken Robert Lee: Arty's close friend, relaxed but alert streetwear pose.
- Police cast: Thai-inspired officers, patrol cars and a police helicopter in a pursuit vignette. Avoid copying real police insignia.

## Cover-art composition
Use an original ensemble poster composition: Arty is the central foreground hero; the other named cast members form a balanced supporting arc; the lower scene shows a Thai suburban street, convenience-store frontage, traffic, patrol cars and a helicopter searchlight. Include recognizable Khaha Bang Phli sign/landmark cues only when supported by real reference photos. No screenshots, logos, vehicles, characters, or assets from other games.

## GLB hero-character acceptance criteria
Target file: `public/assets/models/player.glb`
- One complete, game-ready humanoid character, approximately 1.75–1.9 m tall; correct proportions and clean silhouette.
- Skinned mesh with a real humanoid skeleton and properly weighted deformation at shoulders, elbows, wrists, fingers, hips, knees, ankles, neck and spine.
- Separate material slots/meshes for hair, jacket, shirt, trousers, shoes and accessories so outfit variants can be supported.
- PBR metallic-roughness materials; embedded textures; 2K maximum hero textures for mobile profile, with optimized LODs where practical.
- Neutral A-pose or T-pose, centered origin, meters, facing +Z, applied transforms, no floating geometry, no hidden placeholder mannequin.
- Animation clips: Idle, Walk, Run, Sprint, Jump, Land, Crouch, DrawWeapon, Aim, Fire, Reload, Holster, UseZippo, SmokeIdle, EnterVehicle, ExitVehicle, Drive.
- The Zippo and cigarette should be separate attachable props with hand/socket attachment points. Weapons must use separate attachable props and not be fused into the body mesh.
- Validate GLB in a viewer and in the actual Three.js loader; verify skeleton, skin weights, animation clips, materials, scale, bounds, load time, and mobile memory before replacing the procedural fallback.
- Do not mark the GLB complete until the binary file is committed and runtime-tested.

## Implementation guardrails
- Keep procedural player fallback until the GLB has passed validation.
- Do not silently rename or remove existing game systems.
- Do not claim a GLB has been produced from a concept image; image generation is not a rigging/export pipeline.
- Obtain commercial-use rights for any generated or sourced mesh and textures before shipping.


## Runtime integration status — 2026-12-08
- The Three.js runtime requests `public/assets/models/tevy/people/arty-hero-lod0.glb`, which the existing build workflow creates from a CC0 Tevy rigged humanoid base.
- The loader validates that the GLB contains a real `SkinnedMesh` with a non-empty skeleton before hiding the existing procedural character.
- If the file is missing, invalid, or not rigged, the procedural player remains visible; city, traffic, vehicle controls, survival, inventory, and wanted systems are not replaced.
- Animation clips are mapped by name for locomotion, crouch, jump, riding, weapon draw/aim/fire/reload/holster, melee, Zippo, and smoking. Existing gameplay events are bridged to these clips when matching clips exist.
- The CC0 base GLB is generated during the existing build workflow, not committed as a binary in Git. The concept turnaround is a visual modeling reference, not a mesh or a rigged export. A custom high-quality Arty Bentley sculpt/GLB is still pending and must be created/exported and tested before the final custom-character milestone can be marked complete.
