/** Runs the battle, title and windows without the world (used by battle.ts and shots.ts; not part of the build). */
import { ENEMIES, TROOPS } from '@game/data/enemies';
import { ITEMS } from '@game/data/items';
import { SHARDS } from '@game/data/shards';
import { MAPS } from '@game/data/maps';
import { runRound } from '@game/game/battle';
import { SKILLS } from '@game/data/skills';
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
/** ?step: time only moves when a test calls H.step */
const manual = new URLSearchParams(location.search).has('step');
const loop = () => {
  requestAnimationFrame(loop);
  const now = performance.now();
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  tick(dt);
};
const tick = (dt: number) => {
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
if (!manual) loop();
const party = (level: number, ids = ['kael', 'lyra']) => {
  const st = state.newGame();
  st.party = ids.map((id) => state.newHero(id, level));
  setGame(st);
  return st;
};
/** a chapter 8 party with every item, shard, bond and open quest */
const rich = () => {
  const st = party(34, ['kael', 'lyra', 'tobin', 'vex']);
  st.gold = 128450;
  st.playtime = 98765;
  st.map = 'candlemere' in MAPS ? 'candlemere' : 'brindle';
  st.flags.push('tut_tide', 'visited:brindle', 'visited:wyn', ...'met_elder beat_mossback shard1 pass_open met_odile bridge_fixed vex_joined beat_stormwing shard2 chapter2_done ship_ready cinder_met met_marra beat_pyreclaw chapter3_done chapter4_done chapter5_done chapter6_done chapter7_done ch8_start vale_seen candle_met met_ansel manor_open cat_quest glass_quest keepers_quest mason_quest grotto_quest barrow_quest'.split(' '));
  for (const id of Object.keys(ITEMS)) st.inv[id] = ITEMS[id].kind === 'use' ? 9 : 1;
  st.party.forEach((h, i) => {
    h.heart = i !== 1;
    for (const slot of ['weapon', 'armor', 'accessory'] as const) {
      const best = Object.keys(ITEMS).filter((k) => ITEMS[k].kind === slot && state.canEquip(h.id, k)).sort((a, b) => ITEMS[b].price - ITEMS[a].price)[Math.min(2, i)];
      if (best) state.equip(st, h, slot, best);
    }
  });
  Object.keys(SHARDS).forEach((id, i) => {
    if (i < 4) state.attune(st, id, st.party[i].id);
  });
  for (const h of st.party) if (h.attuned) h.attuned.sp = 520;
  state.raiseShards(st);
  for (const h of st.party) if (h.attuned) h.attuned.sp = 900;
  state.healAll(st);
  st.party[1].hp = 40;
  st.party[2].poison = true;
  return st;
};
const H = {
  rich,
  ENEMIES, MAPS, SKILLS, TROOPS, runRound, game, setGame, state, ui, assets, painter, party,
  result: null as string | null,
  frames: () => frames,
  scene: () => scene,
  /** moves the clock by hand, letting the scene's promises run between steps */
  async step(sec: number, dt = 1 / 30) {
    for (let t = sec; t > 1e-4; t -= dt) {
      tick(Math.min(dt, t));
      for (let i = 0; i < 12; i++) await Promise.resolve();
    }
  },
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
    const s = createTitle(assets, (m) => (H.result = String(m)));
    await s.ready;
    scene = s;
  },
  clear() {
    scene?.destroy?.();
    scene = null;
  },
};
(window as unknown as { H: typeof H }).H = H;
