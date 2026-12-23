#!/bin/bash
# Copies the finished build to prebuilt/, which the repository's deploy puts at /rpg-game/experiments/godot/.
set -e
cd "$(dirname "$0")/.."
[ -n "$1" ] || tools/build.sh
rm -rf prebuilt; mkdir prebuilt
cp -r build/. prebuilt/; rm -f prebuilt/.gdignore prebuilt/index.png
touch prebuilt/.nojekyll
du -sh prebuilt
