# Arty World Crime Online

[เคหะบางพลี Riverline • วิธีเปิดเกมและเซิร์ฟเวอร์ RP / DM](docs/RIVERLINE.md)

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


## Artygame Engine and city simulation

The left-side gameplay HUD includes a live district minimap, health/armour edge meters and a weapon artwork card. Mobile steering uses the bundled MIT-licensed NippleJS library; it is not loaded from a runtime CDN.

The Artygame Engine world editor includes a GLB prefab catalogue, road drawing, top-down placement, drag movement, XYZ transforms, rotation, scale, duplication, deletion and local JSON import/export. Instanced CC0 GLB buildings now synchronize their visible mesh transforms with the editable building footprints, including saved transforms and deletion. Opening the editor reveals the streamed east/west district chunks so existing buildings can be selected across the expanded city.

The east/west neighbourhood expansion uses Mint and Kenney CC0 GLB architecture with embedded materials preserved. Pedestrians are bundled Tevy GLB variants with route-following, idle pauses and walk-cycle resumption. Thai amber street lamps follow the day/night cycle; dusk/night environment fill and camera exposure are reduced to retain road-surface texture.

Vehicle proportions remain based on real-world target lengths (sedan/taxi/delivery 5.25 m, police 5.35 m, pickup 5.9 m, SUV 5.3 m, motorcycle 2.4 m) with a modestly wider body fit for the 1.84 m player character. Touch steering now uses a dead-zone/expo response curve for easier low-angle turning.

The east/west outer avenues are traversable: player and vehicle X bounds now reach ±1,200 m, matching the expanded street grid and the full-map/minimap coordinate projection.


## ArtyWorld Thailand City Expansion

The build now bundles additional Mint CC0 GLB assets for shopping malls, a department store, fast-food restaurant, elevated metro station, blue metro train carriage, Thai tuk-tuk, city transit bus, bus-stop shelters, double-arm street lamps and flyover bridge assets. They are downloaded into the game asset folder and validated as GLB 2.0 before packaging; gameplay does not request those models from a third-party runtime CDN.

The expanded city includes an elevated metro viaduct with three moving blue GLB train carriages, a GLB station, eight GLB bus shelters and batch-rendered warm/cool facade-window instances on external GLB buildings. The city-building editor retains window and architecture transforms together.

The admin money tool is a local test-profile adjustment only. It is not a server-authoritative balance mutation or online economy system. Shared cloud map editing, multiplayer NPC synchronization and authoritative permission enforcement remain separate server-side milestones.


## Gameplay HUD and City Admin Dashboard

The gameplay HUD keeps a left-side district minimap, health/armour meters on its edge and the upper-right weapon artwork card. Secondary stamina/survival/cash widgets are hidden for a cleaner reference-inspired presentation.

The pause menu has been replaced with a compact city dashboard and a dedicated Admin navigation row. Admin pages include vehicle GLB spawning (including the Thai Tuk Tuk and city bus), weapon spawning, local test-cash adjustment, weather selection (clear/rain/storm with lightning), time control and the Artygame Engine city editor. Test cash remains client-side profile data; it is not a server-authoritative online balance.

The city transit bundle also includes the Mint CC0 Bus Station GLB (2.2 MB, 19,824 triangles, with three embedded textures). The elevated metro line uses instanced sleepers and supports to limit draw calls on mobile.


## December 2026 city illumination pass
- Expanded warm amber city-light distribution across the north/south and east/west residential, retail and civic districts.
- Every imported PBR GLB building mesh identified as window/glass/glazing receives warm emissive window lighting, including dusk/night intensity updates.
- Increased ambient and hemisphere fill light while retaining asphalt/concrete texture detail.
- Added warm point-light pools to the real double-arm street-lamp GLB assets; mobile mode uses a reduced light count.
- The elevated metro line, stations, train carriages, bus shelters, bridges and street-prop GLB pipeline remains bundled locally.
