#!/bin/bash
# Builds the playable web version into build/ (Godot 4.8 with its web export templates must be installed).
# BUILD=dir puts it somewhere else (several people can build at once: it takes turns).
#   tools/build.sh          everything   |   tools/build.sh pck   only the game's own files (fast)
set -e
cd "$(dirname "$0")/.."
OUT=${BUILD:-build}
exec 9>/tmp/godot-build.lock; flock 9
node core/build.mjs
node tools/pack.mjs
mkdir -p $OUT; OUT=$(realpath $OUT)
touch $OUT/.gdignore
if [ "$1" != pck ] || [ ! -f $OUT/index.wasm ]; then
  godot --headless --path game --import >/tmp/godot-import.log 2>&1 || true
  godot --headless --path game --export-release Web $OUT/index.html 2>&1 | grep -iE "error|warning" | grep -v "ObjectDB\|resources still in use" || true
else
  godot --headless --path game --import >/tmp/godot-import.log 2>&1 || true
  godot --headless --path game --export-pack Web $OUT/index.pck 2>&1 | grep -iE "error" | grep -v "ObjectDB\|resources still in use" || true
fi
cp game/core.js game/art.json web/net.js $OUT/
for d in game/art/*/; do k=$(basename $d); mkdir -p $OUT/art/$k; cp -u $d*.webp $OUT/art/$k/; done; rm -f $OUT/art/*/art_*
du -sh $OUT
