# Paper-cut art for the Godot Dawnshard

The whole game is a **pop-up storybook made of cut paper**: hand-cut coloured card, stacked in layers, lit by a
low warm lamp. Every person, monster, tree and house is a small paper puppet standing in a real 3D scene.
All art is original and written as SVG in code (`art/<kind>/*.mjs`). `node tools/render-art.mjs <ids> --sheet=/tmp/x.png`
renders it (grain, pale cut edges and shadows between sheets are added automatically) and makes a contact sheet to look at.

## File format
```js
export default {               // or an array of these
  id: 'slime',                 // monsters: the `art` name in art/enemies.json; props: the object name
  w: 190, h: 150,              // canvas, in units. 100 units = one map tile
  ground: 142,                 // y of the line where it touches the floor
  parts: (c) => [              // drawn in 3D, back to front by z (in tiles, between about -0.3 and 0.3)
    { name: 'body', z: 0, pivot: [95, 142], anim: 'squash', svg: `<path .../><path .../>` },
  ],
};
```
- **Every direct child of a part's svg is one sheet of paper** with its own shadow and cut edge. Things inside a `<g>` are
  printed on that one sheet (use it for eyes, small patterns, seams, freckles). Do not add your own drop shadows,
  outlines, blurs, gradients that fake 3D, or black cartoon outlines. Flat fills; form comes from stacking 2 to 5 sheets,
  each a bit smaller and lighter (or darker) than the one under it.
- `c.t(k)` is the monster's tint, lighter for k>0, darker for k<0 (-1..1): use it for the main body so one shape serves
  several monsters. `c.mix(a, b, k)`, `c.shade(col, k)`. Fixed colours are fine for eyes, teeth, cloth, metal.
- `parts` may also take `(c, id)`: `id` is the enemy's id, so an archetype can add a detail for one particular monster.
- `parent: 'body'`: this part moves with another part (a head on a body). `pivot` is the joint, in canvas units.
- `anim`: '' still, 'breathe' (slow swell), 'squash' (jelly), 'sway' (few degrees), 'tail' (bigger, slower swing), 'flap' (fast wing
  beat about the pivot), 'float' (bobs), 'look' (tiny drift), 'spin', 'flicker' (flame), 'jaw' (opens on attacks),
  'arm' (swings on attacks).
- `glow: 0..1`: this part gives off its own light (flames, crystals, magic eyes, lit windows).
- Monsters face **right** (the party stands on the right), in 3/4 or side view. 2 to 7 parts each.

## Look
- Storybook, elegant, a little eerie; bold readable silhouettes first (they are seen at 100 to 250 px on a phone), then two or three
  delightful details. Scissor-cut curves: smooth beziers with a few crisp corners; scalloped, notched and fringed edges.
- Colour: rich, slightly muted card colours. Shadows lean violet, lights lean warm cream. Avoid pure black and pure white:
  darkest ink is #231630, lightest is #fff8e8. Gold accents #e8b04a. Magic/dusk violet #7a4fc0, dawn gold #ffd27a.
- Never copy the look of a character or monster from an existing game, film or brand.
- Always look at the contact sheet (Read the png) and improve what reads badly. Typical faults: details too small, everything the same value,
  a floating limb, sheets with a gap between them, a shape that looks like an egg with eyes. A second pass is expected.
- Keep each svg path purposeful; helper functions for repeated things (feathers, scales, leaves) are welcome (seeded, never Math.random).
