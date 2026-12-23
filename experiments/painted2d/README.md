# Dawnshard, painted 2D

An experiment: the same game (story, maps, rules, music from `../../src`) in a painted, high-resolution 2D look.
PixiJS 8, our own lighting and ground shaders, jointed characters and monsters. Published at `/rpg-game/experiments/painted2d/`.
Its saves are its own (`dawnshard-painted2d.*`); it never reads or writes the main game's.

- `npm run dev`, `npm run build`. `DESIGN.md` explains the renderer, the asset files and the art tools.
- Tests: `e2e/chapter1.ts`, `e2e/play.ts`, `e2e/battle.ts`, `e2e/allmaps.ts`, `e2e/sail.ts`; pictures: `e2e/shot.ts`.
- Jump anywhere with `?map=cave1&x=7&y=20` or `?battle=boss_mossback&bg=cave`.

## Credits
All art is original: modelled in Python (`art/`), rendered with Blender's `bpy` and brush-painted by our own filter. No outside images or sounds.
Fonts: Cinzel, Alegreya, Alegreya Sans (SIL Open Font License 1.1, via Fontsource). PixiJS (MIT).
