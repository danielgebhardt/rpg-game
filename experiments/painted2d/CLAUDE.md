# Painted 2D experiment: notes for Claude

Read `DESIGN.md` first (renderer, units, asset files, art tools), then `src/engine/api.ts`. The game's story, data and rules come from `../../src`
through `@game/...`; never change them from here, never touch its save keys. Original art only: never copy an existing game's look or characters.
Battle lines never tell how to beat a boss (see the main CLAUDE.md).

- Serve: `npx vite --port 5199` (one server is usually already running; check before starting another). `npx tsc --noEmit -p .`, `npm run build`.
- Look: `npx tsx e2e/shot.ts out.png "map=wyn&x=5&y=11" 1.5 2` (also `battle=t3&bg=tower&party=kael,lyra&lv=9&tide=60`), several jobs separated by `--`;
  `npx tsx e2e/tour.ts <dir> <map regex> [spots]` = one small picture per map (all 147 take about 100 s). Pictures go to `shots/` (not committed).
- Test: `e2e/play.ts`, `e2e/battle.ts`, `e2e/chapter1.ts`, `e2e/allmaps.ts`, `e2e/sail.ts`, `e2e/walkround.ts` (tapped walks go round people), `e2e/starts.ts` (the title's
  Chapters list, `src/chapters.ts`). `e2e/story.ts 2 3 [--shots]` plays the main game's own `e2e/chapterN.ts` here through an adapter (`e2e/storylib.ts`); three at a time, about 3 minutes. Missing art shows in `window.__missing`.
- Art: `/opt/paint/v/bin/python art/<file>.py [names]` with `THREADS=1`. (If it isn't there: python 3.13 venv with bpy, scipy, scikit-image, opencv-python-headless, numba, openexr.)
  Render caches live in /tmp (`paintcache`, `bdcache`, `mon-cache`, `people-cache`). Always look at a contact sheet of what you made.
- Rendering is in software here and the machine has 4 cores: keep picture runs few and short.
- Every map draws with 2 draw calls; keep it so (batch, atlas pages of 2048, few atlases per map). Phones have little texture memory.
