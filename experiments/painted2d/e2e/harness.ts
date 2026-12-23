/** Runs the battle, title and windows without the world (used by battle.ts and shots.ts; not part of the build). */
import { TROOPS } from '@game/data/enemies';
import { game, setGame } from '@game/game/session';
import * as state from '@game/game/state';
import { createBattle } from '../src/battle';
import type { Scene } from '../src/engine/api';
import { fxOn } from '../src/battle/fxon';
import { assets } from '../src/engine/assets';
import { PixiPainter } from '../src/engine/painter';
import { createTitle } from '../src/title';
import { ui } from '../src/ui';

const painter = new PixiPainter(document.querySelector('canvas')!);
await painter.init(innerWidth, innerHeight, devicePixelRatio);
await ui.ready;
let scene: (Scene & { ready: Promise<void> }) | null = null;
let last = performance.now();
let frames = 0;
let failed: string | null = null;
const loop = () => {
  requestAnimationFrame(loop);
  const now = performance.now();
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  painter.time += dt;
  if (!scene || failed) return;
  try {
    scene.frame(painter, dt);
    frames++;
  } catch (e) {
    failed = String((e as Error).stack);
    console.error(failed);
  }
};
loop();
const party = (level: number, ids = ['kael', 'lyra']) => {
  const st = state.newGame();
  st.party = ids.map((id) => state.newHero(id, level));
  setGame(st);
  return st;
};
const H = {
  TROOPS, game, setGame, state, ui, assets, painter, party,
  result: null as string | null,
  frames: () => frames,
  async battle(troop: string, bg = 'forest', tide = 0) {
    failed = null;
    H.result = null;
    scene?.destroy?.();
    const s = createBattle(assets, { troop, bg, tide }, (r) => (H.result = String(r)));
    await s.ready;
    scene = s;
  },
  /** plays one effect on every foe */
  fx(kind: string) {
    const b = scene as unknown as { host: never; pt(a: unknown): never; actors: { hero: unknown[]; enemy: unknown[] } };
    void fxOn(b.host, kind as 'fire', b.actors.enemy.map((a) => b.pt(a)), 'hero', b.pt(b.actors.hero[1]));
  },
  async title() {
    scene?.destroy?.();
    const s = createTitle(assets, (m) => (H.result = m));
    await s.ready;
    scene = s;
  },
  clear() {
    scene?.destroy?.();
    scene = null;
  },
};
(window as unknown as { H: typeof H }).H = H;
