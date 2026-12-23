# Dawnshard, the paper edition (Godot 4.8)

One of four experiments that rebuild Dawnshard with a different look. This one is a pop-up storybook: every map is a spread of
cut paper standing up from the page in real 3D, people and monsters are jointed paper puppets, and battles are fought on a little
paper stage. Play it at `/rpg-game/experiments/godot/`. It keeps its own saves (`godot.` keys) and never touches the main game's.

## How it is put together
- `core/`: the original game's rules, data, story and songs (imported from `../../src`, never changed) bundled without a screen into
  `game/core.js`. Godot asks and answers in JSON: see `core/README.md`. Later changes to the main game's rules come in with a rebuild.
- `art/`: every picture as code (SVG shapes in `.mjs`); `art/README.md` is the style guide. `tools/render-art.mjs` cuts them out of
  "paper" with Chromium into `game/art/` (textures and part lists).
- `game/`: the Godot project. `scripts/world.gd` maps, `battle.gd` + `battle_ui.gd` battles, `puppet.gd` paper people, `ui.gd` speech
  and choices, `menu.gd`, `shop.gd`, `title*.gd`, `main.gd` the event loop and touch. `shell.html` is the loading page.
- `prebuilt/`: the finished web export, published as it is.

## Building
Godot 4.8 with its web export templates, Node 24, `npm ci` in the repository's root.
- `tools/build.sh` (everything) or `tools/build.sh pck` (scripts and rules only, about 10 s) writes `build/`.
- `node core/test.mjs` plays the rules without a screen; `node core/terrain-test.mjs` cuts the ground of every map.
- `node tools/shot.mjs out/ "wait 3; shot a; ..."` plays the build in a phone-sized Chromium and takes pictures.
- `tools/publish.sh` builds and copies to `prebuilt/`.
The web export has no threads, so it needs no special headers.

## Credits
- Engine: Godot Engine 4.8, MIT licence, (c) Juan Linietsky, Ariel Manzur and contributors (godotengine.org/license).
- Fonts: Alegreya by Juan Pablo del Peral (Huerta Tipografica) and Almendra by Ana Sanfelippo, both SIL Open Font License 1.1
  (texts in `game/fonts/`).
- All pictures, music and sounds are original and made in code.
