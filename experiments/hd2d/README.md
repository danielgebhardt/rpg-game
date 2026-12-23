# Dawnshard in HD-2D

A look experiment: the game rebuilt with [Three.js](https://threejs.org) as pixel-art figures in lit 3D dioramas.
Published at `/rpg-game/experiments/hd2d/` by `scripts/experiments.ts`.

- `core/` is a copy of the main game's story, data and rules (`src/data`, `src/game`, `src/world`) as of 2026-12-22, with its own
  save keys (`ds-hd2d.*`). Nothing here reads or writes the main game's saves, and there is no service worker.
- `src/gfx/` turns a map into a scene: ground and water, houses, walls, trees and props, weather, and the renderer (shadows, depth of
  field, bloom, colour grade). `src/art/` draws the figures and monsters. `src/ui/` is the HTML interface.
- `src/world.ts` is exploring, `src/battle.ts` fights (`src/arena.ts` the places they happen, `src/fx.ts` the magic), `src/title.ts` the title.
- `npm run dev`, `npm run build`. `npx tsx tools/shot.ts <dir> brindle:12:16@name ...` photographs any map, title or battle
  from the built page; `npx tsx tools/ch<N>.ts` (ch1 to ch9c) play each chapter through its main story steps.
- `src/chapters.ts` holds the ready-made party for each chapter behind the title's Chapters button (`tools/starts.ts` checks them).

## Credits

All art is drawn in code and all sound is synthesised, as in the main game. Outside parts, all from npm:

- Three.js, MIT licence, © three.js authors
- Cinzel by Natanael Gama, SIL Open Font License 1.1 (via Fontsource)
- Alegreya Sans by Juan Pablo del Peral, SIL Open Font License 1.1 (via Fontsource)
