/** Boot, the frame loop, and which scene is showing. */
import { MAPS, type Dir } from '@game/data/maps';
import { ENEMIES } from '@game/data/enemies';
import { pauseAudioWhenHidden, unlockAudio } from '@game/game/audio';
import { applySettings, game, setGame } from '@game/game/session';
import { chapterStart } from './chapters';
import { loadGame, newGame, newHero, healAll, type Slot } from '@game/game/state';
import type { Scene } from './engine/api';
import { assets } from './engine/assets';
import { curtain } from './engine/loading';
import { PixiPainter } from './engine/painter';
import { Quality } from './engine/quality';
import { stubBattle, stubTitle, type BattleOpts, type CreateBattle, type CreateTitle } from './stubs';
import { ui } from './ui/index';
import { World, type Result } from './world/world';

const mods = import.meta.glob<Record<string, unknown>>('./{battle,title}/index.ts');
const createBattle = async () => ((await mods['./battle/index.ts']?.())?.createBattle as CreateBattle | undefined) ?? stubBattle;
const createTitle = async () => ((await mods['./title/index.ts']?.())?.createTitle as CreateTitle | undefined) ?? stubTitle;

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('view') as HTMLCanvasElement;
const painter = new PixiPainter(canvas);
/** ?step: time only moves when a test calls frameOnce */
const manual = q.has('step');

let scene: Scene | null = null;
let world: World | null = null;
/** picture sharpness: device px per CSS px, lowered when frames run slow */
const top = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
const quality = new Quality(q.has('res') ? Number(q.get('res')) : top, q.has('res') ? Number(q.get('res')) : top);

const size = () => [Math.max(200, window.innerWidth), Math.max(200, window.innerHeight)] as const;

function show(s: Scene | null) {
  scene = s;
  quality.rest();
}

async function toTitle() {
  world?.destroy();
  world = null;
  ui.hud(false);
  const make = await createTitle();
  const t = make(assets, (mode) => {
    const at = typeof mode === 'number' ? chapterStart(mode) : null;
    if (at) setGame(at.st);
    else if (mode === 'new') setGame(newGame());
    else setGame(loadGame(mode as Slot) ?? loadGame() ?? newGame());
    t.destroy?.();
    toWorld(mode === 'new' || mode === 1, at?.then);
  });
  await curtain('Dawnshard', t.ready, 0);
  show(t);
}

function toWorld(intro = false, then?: string) {
  world?.destroy();
  world = new World(painter, { battle, title: () => void toTitle() }, { intro, then });
  show(world);
}

async function battle(o: BattleOpts): Promise<Result> {
  const make = await createBattle();
  return new Promise((resolve) => {
    const b = make(assets, o, (r) => {
      b.destroy?.();
      show(world);
      resolve(r);
    });
    void curtain('To arms', b.ready, 500).then(() => show(b));
  });
}

let last = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const ms = now - last;
  last = now;
  if (document.hidden) return quality.rest();
  tick(Math.min(0.05, ms / 1000));
  if (quality.frame(ms)) resize();
}
function tick(dt: number) {
  painter.time += dt;
  scene?.frame(painter, dt);
}
function resize() {
  const [w, h] = size();
  painter.resize(w, h, quality.res);
  scene?.resize?.();
}

async function boot() {
  const [w, h] = size();
  await painter.init(w, h, quality.res);
  window.addEventListener('resize', resize);
  window.addEventListener('pointerdown', unlockAudio, { capture: true });
  window.addEventListener('keydown', unlockAudio, { capture: true });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  pauseAudioWhenHidden();
  applySettings();
  const hooks = {
    maps: MAPS, restart: () => toWorld(), game, newHero, healAll, painter, assets, ui,
    world: () => world,
    scene: () => scene,
    chapter: (n: number) => {
      const at = chapterStart(n);
      setGame(at.st);
      toWorld(n === 1, at.then);
    },
    /** jump anywhere */
    warp: (map: string, x: number, y: number, dir: Dir = 'down') => world?.warp(map, x, y, dir),
    battle: (troop: string, bg = 'field') => battle({ troop, bg }),
    /** steps the clock by hand (?step), `n` frames of `dt` seconds, drawing the last one only */
    frameOnce: (dt = 1 / 30) => tick(dt),
  };
  (window as unknown as { __p2d: typeof hooks }).__p2d = hooks;

  const map = q.get('map');
  const troop = q.get('battle');
  if (map || troop) {
    const st = newGame();
    const lv = Number(q.get('lv') ?? 3);
    st.party = (q.get('party') ?? 'kael,lyra').split(',').map((id) => newHero(id, lv));
    st.flags.push('tut_tide', 'met_elder', ...(q.get('flags')?.split(',') ?? []));
    setGame(st);
    if (map) {
      const m = MAPS[map];
      const spot = m && startOf(map);
      Object.assign(st, { map, x: Number(q.get('x') ?? spot?.x ?? 1), y: Number(q.get('y') ?? spot?.y ?? 1), dir: (q.get('dir') as Dir) ?? 'down' });
      toWorld();
    }
    if (troop) void battle({ troop, bg: q.get('bg') ?? (ENEMIES[troop] ? 'field' : 'field'), tide: q.has('tide') ? Number(q.get('tide')) : undefined }).then(() => (world ? show(world) : toWorld()));
  } else await toTitle();
  document.getElementById('boot')?.remove();
  if (!manual) requestAnimationFrame(frame);
}

/** a spot the party can arrive at on a map */
function startOf(id: string) {
  for (const m of Object.values(MAPS)) {
    for (const w of m.warps) if (w.to === id) return { x: w.tx, y: w.ty };
    if (m.exit?.to === id) return { x: m.exit.tx, y: m.exit.ty };
  }
  return { x: 1, y: 1 };
}

void boot();
