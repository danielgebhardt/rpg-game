# Dawnshard in 3D (Babylon.js)

An experiment: the same story, maps and rules as the main game, drawn in full 3D. Published at `/rpg-game/experiments/babylon3d/`.

- `npm ci`, `npm run dev`, `npm run build` (writes `dist/`), `npm test`.
- `@game/*` is the main game's `src/`, used as it is (data, scripts, battle rules, audio). Nothing there is changed.
- Saves have their own names: `vite.config.ts` rewrites `dawnshard.` keys to `dawnshard-babylon3d.`, so the real saves are never touched.
- `src/world/`: places built from the ASCII maps (ground, walls, houses, objects). `src/world.ts`: walking, talking, story scripts.
- `src/battle.ts`, `src/arena.ts`, `src/fx.ts`: battles. `src/monsters.ts`, `src/actors*.ts`: everyone who moves. `src/ui/`: menus and dialogue.
- `?map=cave2&x=12&y=10&ch=1` opens one place. `tools/world-shot.mts` walks about and takes pictures.
- Models: see `CREDITS.md`.
