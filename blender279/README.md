# ARTY River · 2027

Run `python3 blender279/build.py --textures` from the project root for the four original 2048 px Poly Haven images. Open BangPhli16.py in Blender 2.79b and run Alt+P. Use Panel279.py for Cycles lighting and UV baking. Save a copy of the new scene. Set BP_NIGHT=1 for luminous signs.

On Linux x86-64 run npm install and npm run build with Python 3, curl, tar, g++ and Blender's OpenGL/X11 dependencies. Set BLENDER279 to a local 2.79b executable or the builder downloads the checksum-pinned archive. Run node server.mjs with Node 24 for multiplayer. For separate hosts set VITE_CITY_WS at build time and CITY_ORIGIN at server startup. Pages serves the static client only.

The core uses the two gzipped survey parts in MapData, joined in order. See SOURCES.txt for attribution. The outer four districts, market street, transit and expressways are fictional. The client uses original geometry with streamed depth tiles and material textures. The optional Cycles bake is a separate workflow. Test stops 0 through 8 with ?city=2027&stop=1. Use ?city=classic to opt into the previous world.
