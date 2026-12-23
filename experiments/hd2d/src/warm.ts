/**
 * Getting ready for where the party may go next. While a map is being walked, a worker draws the battle ground, the monsters
 * and the maps behind the nearest doors; entering one then finds its pictures waiting. Nothing depends on it: whatever has
 * not arrived in time is drawn on the spot, as before.
 */
import { MAPS, type MapDef } from '../core/data/maps';
import { TROOPS } from '../core/data/enemies';
import { isNight, nightTroop } from '../core/game/night';
import type { GameState } from '../core/game/state';
import { giveSheet, hasSheet, monsterKey } from './cast';
import { giveTexture, type TexBytes } from './gfx/geo';
import { giveGround, type Painted } from './gfx/ground';
import type { RawSheet } from './gfx/sprite';
import { givePix, type Pix } from './gfx/tex';

export type Job = { kind: 'map'; map: string; flags: string[]; night: boolean } | { kind: 'arena'; bg: string; map: string; night: boolean } | { kind: 'foe'; id: string };
export interface Warm {
  tex?: [string, TexBytes];
  pix?: [string, Pix];
  sheet?: [string, RawSheet];
  ground?: Painted;
}

let worker: Worker | null | undefined;
const asked = new Set<string>();
/** maps whose ground is worth keeping: this one and those next to it */
const wanted = new Set<string>();
/** how much has come back, for the checks */
export const warmed = { tex: 0, pix: 0, sheet: 0, ground: 0 };

function start(): Worker | null {
  try {
    const w = new Worker(new URL('./warm.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<Warm>) => {
      const m = e.data;
      if (m.tex) giveTexture(...m.tex), warmed.tex++;
      if (m.pix) givePix(...m.pix), warmed.pix++;
      if (m.sheet) giveSheet(...m.sheet), warmed.sheet++;
      if (m.ground) giveGround(m.ground, wanted), warmed.ground++;
    };
    w.onerror = () => (worker = null);
    return w;
  } catch {
    return null;
  }
}

const mapJob = (st: GameState, id: string): Job => ({ kind: 'map', map: id, flags: [...st.flags], night: isNight(st) });
/** Each is asked for once: a gate opened since changes little, and is painted over on entering. */
const once = (jobs: Job[]) =>
  jobs.filter((j) => {
    const k = j.kind === 'foe' ? `f:${j.id}` : j.kind === 'arena' ? `a:${j.bg}:${j.map}:${j.night}` : `m:${j.map}:${j.night}`;
    if (asked.has(k) || (j.kind === 'foe' && hasSheet(monsterKey(j.id)))) return false;
    asked.add(k);
    return true;
  });

/** Look around from where the party stands. */
export function warmAround(st: GameState) {
  if (worker === undefined) worker = start();
  const m: MapDef | undefined = MAPS[st.map];
  if (!worker || !m) return;
  const jobs: Job[] = [];
  const zone = m.zones?.find((z) => st.x >= z.x0 && st.x <= z.x1 && st.y >= z.y0 && st.y <= z.y1);
  if (zone) {
    jobs.push({ kind: 'arena', bg: zone.battleBg ?? m.battleBg ?? 'field', map: m.id, night: isNight(st) });
    const foes = new Set(zone.troops.flatMap((t) => [0, 0.3, 0.5, 0.7, 0.99].flatMap((r) => TROOPS[nightTroop(st, m, t, () => r)] ?? [])));
    for (const id of foes) jobs.push({ kind: 'foe', id });
  }
  const near = [...m.warps].sort((a, b) => Math.hypot(a.x - st.x, a.y - st.y) - Math.hypot(b.x - st.x, b.y - st.y)).map((w) => w.to);
  if (m.exit) near.push(m.exit.to);
  for (const id of [...new Set(near)].slice(0, 5)) if (MAPS[id] && id !== m.id) jobs.push(mapJob(st, id));
  wanted.clear();
  for (const j of jobs) wanted.add(j.kind === 'map' ? j.map : j.kind === 'arena' ? `arena_${j.bg}` : '');
  wanted.add(m.id);
  const todo = once(jobs);
  if (todo.length) worker.postMessage(todo);
}

/** On the title screen: the map a save would open on. */
export function warmMap(st: GameState) {
  if (worker === undefined) worker = start();
  wanted.add(st.map);
  const todo = MAPS[st.map] ? once([mapJob(st, st.map)]) : [];
  if (worker && todo.length) worker.postMessage(todo);
}
