# Dawnshard, painted 2D (experiment)

The same game (story, data and rules imported from `../../src` as they are) with a new look: painted, high resolution 2D,
PixiJS 8 with our own shaders. Portrait phone, touch. Its own save keys (`vite.config.ts` renames them).

## Folders
- `art/` Python that models, renders (Blender's `bpy`, Cycles) and paints the art. `/opt/paint/v/bin/python` has bpy etc. Output is committed in `public/art/`.
- `src/engine/` renderer: atlas loading, the lit quad batch, ground shader, post effects, rigs.
- `src/world/` exploring. `src/battle/` battles. `src/ui/` HTML/CSS overlay (dialogue, menus, HUD, title). `src/main.ts` boot and scene switching.

## Units and views
- 1 unit = 1 tile width. On screen a map tile is 1 wide x 0.75 high (camera looks down 48.6 deg: ground y is x0.75, height is x0.66).
  World screen position of tile (x,y): X = x, Y = y*0.75; an object standing on tile (x,y) has its feet at X = x+0.5, Y = (y+0.6)*0.75.
- Phone view: about 9 tiles across in portrait (world map 10). Art is made at S px per unit (field `s` of each sprite), normally 128 (rigs in battle 256).
- Characters are about 1.5 units tall in the world.

## Asset files (public/art)
Atlas `<name>.json`:
```
{ "pages": [ { "c": "<name>-0.webp", "n": "<name>-0n.webp", "w": 2048, "h": 2048 } ],
  "sprites": { "tree_0": { "p": 0, "x":, "y":, "w":, "h":, "ax":, "ay":, "s": 128 } , ... },
  "rigs": { "kael": { "views": { "front": { "parts": [ ... ] }, "back": ..., "side": ... } } } }
```
- `x,y,w,h`: rect in the page. `ax,ay`: anchor in px from the rect's top left (feet / base centre; may lie outside the rect). `s`: px per unit.
- `c`: colour, straight alpha, with soft baked shading (ambient occlusion and gentle light from the upper left). `n`: R,G = view-space normal x (right), y (up)
  as v*0.5+0.5, B = glow (emissive, 0..1). z is rebuilt. No alpha in `n`.
- Upload both as non-premultiplied data and premultiply in the shader, or premultiply on upload; no dark or light fringes.
- Rig part: `{ "name": "armL", "sprite": "kael/side/armL", "parent": "torso" | null, "px":, "py":, "bend"?: 0..1 }`, listed back to front.
  Part sprites have their anchor at the rig's origin (feet centre), so every part drawn at the origin unrotated gives the rest pose.
  `px,py` = pivot in units from the origin, y DOWN (so usually negative). A part moves with its parent, then rotates/scales about its own pivot.
  `bend`: drawn as a strip of ~6 segments that curls progressively away from its pivot (capes, tails, hair, tentacles).
- People's parts: `cape?, armB, legB, legF, torso, head, armF, weapon?` for `side` (B = far, F = near; facing RIGHT) and
  `legL, legR, armL, armR, torso, head, cape?` for `front`/`back` (L/R as seen on screen). `hair?`, `robe?` (skirt over the legs) may exist. Left = side mirrored.
- Monster rigs have one view `battle` (facing RIGHT, toward the party) and may give per-part idle motion:
  `"idle": [ { "part": "wingL", "kind": "rot"|"x"|"y"|"sx"|"sy"|"bend", "amp": , "hz": , "ph": } ]` (rot/bend in radians, x/y in units). `size`: height in units.
- Monsters are one atlas per art: `mon-<enemy id>` if it exists, otherwise `mon-<EnemyDef.art>` tinted toward `EnemyDef.tint`, otherwise a fallback blob.
- `people.json` rigs: every key of LOOKS (src/art/chars.ts). Heroes also `heroes.json` (same rigs at 256 px/unit with weapons, used in battle and dialogue).
- `portraits.json` sprites `kael`, `lyra`, ... (bust, about 512 px high), shown in dialogue where there is one for the speaker.

Environment atlases, loaded per map: `outdoor`, `cave`, `interior`, `worldmap`, later one per theme (`snow`, `ash`, ...). Sprite names follow
`src/world/legend.ts` object names with variants `_0.._n`: `tree_0..`, `pine_0..`, `bush_0..`, `rock_0..`, `well`, `lamp`, `crate`, `barrel`, `counter`, `sign`,
`chest`, `chestOpen`, `crystal`, `pedestal`, `fence` (`fence_h`, `fence_v`, `fence_post`), `boat`...
Extra decoration (not in the legend, scattered by the engine): `tuft_0..` (grass), `flower_0..`, `reed_0..`, `pebble_0..`, `mushglow_0..`, `fern_0..`.
Houses: `house_<r|R>_<w>_<face row>` e.g. `house_r_5_hwhDh` in the theme's atlas: anchor = the middle of the bottom edge of the face row
(footprint w wide; it covers the roof rows and the face row). Cave walls: `cliff_0..5` (rock faces about 1.4 units wide, 1.7 high, anchor bottom centre, meant to overlap)
and `boulder_`, `stalag_`. Indoor walls: `wall_<n>` one unit wide, seamless side by side, 1.9 high.

Ground textures `ground.json`: `{ "cell": 512, "cols": 4, "units": 4, "page": {c,n}, "slots": { "grass": 0, "grass2": 1, "flowers":2, "path": 3, "sand": 4, ... } }`:
seamless cells, each covering 4x4 tiles (ground plane, squashed to 0.75 on screen by the shader), each cell with an 8 px wrapped gutter all round inside its 512.
In `ground` `n`, B = height (0..1) for height-blended edges.

Battle backdrops `bg-<battleBg>.json`: `{ "w":1440, "h":1800, "horizon": <y px>, "layers": [ { "img": "bg-field-0.webp", "depth": 0..1, "y": 0, "add"?: true } ] }` back to front; depth 0 = far, 1 = the ground, >1 = foreground
(drawn over the fighters, blurred). Each layer is drawn centred, w px wide = 1.25 screen widths, so there is room for parallax.
`title.json` is the same format for the title screen (h 2400).

Every missing asset must have a fallback, so the game always runs: log it once (`window.__missing` Set) and draw something plain and soft.

## How a place is drawn (src/world, src/engine/ground.ts)
- `world/regions.ts` picks a map's art set: `cliff_<set>_n`, `stalag_<set>_n`, `deco_<set>_n` in `rock-<set>` (caves), `wallstone_<set>_n` (0, 1 plain; 2, 3 special), `deco_<set>_n`
  in `stone-<set>` (towers, keeps), `wall_<set>_n` (1 = a window) and furniture in `rooms-<set>`. A plain name in these atlases beats the general one. Missing sets fall back to `cave`/`interior` art, tinted.
- Rooms are seen cut open with the country of their town dim and blurred round them (`outdoorsOf`). Built walls show at most their depth in tiles, so their tops stay in sight.
- The ground that stands still is painted once into a wrapping cache of 3x3 tile patches as they come into view (`Ground.prepare`); every frame only adds light, clouds and moving water.
  Only the `ground.json` cells a map uses go to the graphics chip. `LEVEL` in ground.ts caps how bright each ground is, whatever its painting; light has a soft shoulder (`tone` in painter.ts).
- `npx tsx e2e/grounds.ts` checks every ground of the main game's legend has a texture. `engine/quality.ts` lowers sharpness on slow phones.

## Art tools (art/)
`sdf.py` clay modelling, `studio.py` Blender meshes, light and render, `brush.py` painting and packing (`pack(name, sprites, rigs, extra=)`), `rigs.py` jointed figures,
`trees.py` an example. Run with `/opt/paint/v/bin/python <file>.py`, `THREADS=1` or 2. Light always comes from the upper left; keep `light()` as is unless a subject needs it.
Look: rich saturated storybook colours, violet-blue shadows, warm lights, chunky readable silhouettes, visible brushwork, no outlines beyond the painted edge.
