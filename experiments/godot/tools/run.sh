#!/bin/bash
# Build the changed files, play a script of commands, and lay the pictures side by side: tools/run.sh name "commands" pic1 pic2 ...
cd "$(dirname "$0")/.."; n=$1; c=$2; shift 2
[ -z "$NOBUILD" ] && tools/build.sh pck | grep -iE "error|warn" ; node tools/shot.mjs /tmp/$n "$c" $SHOT 2>&1 | grep -vE "Godot Engine|OpenGL API|Build config|404 \(Not"
python3 /tmp/sheet.py /tmp/$n/sheet.png $(for p in "$@"; do echo /tmp/$n/$p.png; done)
