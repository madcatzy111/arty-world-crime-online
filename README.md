# Arty World Crime Online

A standalone Thailand-inspired open-world TPS roleplay game. This project is independent from ArtyStorePOS and is not a minigame.

## Product direction
- Third-person camera with free 360-degree orbit
- Realistic-stylized hybrid 2.5D/3D visuals: ACES tone mapping, higher-resolution shadows, textured asphalt/concrete, facade details, street lamps, market stalls, sky and cloud dressing
- Detailed third-person avatar with facial features, clothing layers, backpack and animated limbs
- Expanded 1.5 km x 1.5 km continuous-feeling Thailand-inspired prototype map
- Kheha Bang Phli residential district inspired by Samut Prakan, with apartment blocks, shophouses, park, market, canal-side community and industrial outskirts
- Ring road and connected road grid linking districts
- Mobile landscape controls and desktop keyboard/mouse support
- Future systems: multiplayer, roleplay jobs, vehicles, missions, housing, economy and separate deathmatch arenas

## Tech
- React + Vite
- Three.js
- Capacitor (planned for Android packaging)

## Development
```bash
npm install
npm run dev
```

Current gameplay milestone: 0.6.2. Motorcycle interaction now requires the player to be within 5 world units; dismount places the player beside the motorcycle. Build 0.6.1 web artifact completed successfully. Added a player-controlled motorcycle prototype with throttle, steering, wheel rotation, collision checks and a USE mount/dismount toggle. Mobile driving controls now show dedicated GAS and BRAKE buttons while riding. This remains a local gameplay prototype; vehicle physics, animations, sound, traffic AI and multiplayer replication are not complete. Generated buildings now register collision footprints so the player cannot walk through apartment blocks, shophouses, warehouses and other structures. Traffic and pedestrians remain local visual prototypes; online synchronization and full AI are future milestones. Added low-poly ambient traffic vehicles and pedestrian prototypes in the Kheha Bang Phli district. These are local visual simulations only; online multiplayer traffic synchronization and full NPC AI are future milestones. This is a procedural visual prototype using Three.js geometry and generated surface textures; it is not yet a finished photorealistic asset pack. The first milestone is a playable single-player TPS foundation. MMO networking, persistence, vehicles and combat are planned milestones, not represented as complete in this prototype.


## Live Preview

Cloudflare Pages preview project: https://arty-world-crime-online.pages.dev


## Preview publishing
The main-branch build also publishes the compiled `dist` files to the `preview-dist` branch for the standalone preview host.
