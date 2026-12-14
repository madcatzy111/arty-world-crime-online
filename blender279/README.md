# ARTY One Bang Phli · 2027

Run `python3 blender279/build.py --textures` from the project root for the four original 2048 px Poly Haven images. Open BangPhli16.py in Blender 2.79b and run Alt+P. Use Panel279.py for Cycles lighting and UV baking. Save a copy of the new scene. Set BP_NIGHT=1 for luminous signs.

On Linux x86-64 run npm install and npm run build with Python 3, curl, tar, g++ and Blender's OpenGL/X11 dependencies. Set BLENDER279 to a local 2.79b executable or the builder downloads the checksum-pinned archive. Run node server.mjs with Node 24 for multiplayer. For separate hosts set VITE_CITY_WS at build time and CITY_ORIGIN at server startup. Pages serves the static client only.

One fictional 16 km city with a continuous street network, a canal and one rail loop. The survey files from the previous edition are unused. The game streams nearby geometry from the same scene. The web runtime supplies animated skinned pedestrians separately. The Blender scene contains no pedestrian stand-ins. The game starts near (64, 8) in Blender metres.
