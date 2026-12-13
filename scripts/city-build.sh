#!/bin/sh
set -eu
npm run build
git fetch --depth=1 origin refs/heads/preview-dist:refs/remotes/origin/preview-dist
git archive refs/remotes/origin/preview-dist assets/models assets/animations assets/textures > dist/city-assets.tar
tar -xf dist/city-assets.tar -C dist
rm dist/city-assets.tar
test -s dist/assets/models/tevy/people/arty-hero-lod0.glb

node scripts/arty-street.mjs
