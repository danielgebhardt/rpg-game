/** Walks The Long Noon's maps on paper: where the party can get to, and how. Used by the map tests and the play-through. */
import type { NoonMap } from '../src/noon/data/maps';
import { NOON_MAPS } from '../src/noon/data/world';
import { holds } from '../src/noon/rules/state';
import { cellAt } from '../src/world/legend';

export interface Place { map: string; x: number; y: number; l: string[]; from?: string }
const D = [[0, 1], [0, -1], [1, 0], [-1, 0]];
export const on = (o: { showIf?: string; hideIf?: string }, f: Set<string>) => (!o.showIf || holds(o.showIf, (x) => f.has(x))) && (!o.hideIf || !holds(o.hideIf, (x) => f.has(x)));

/** What a tile is, remembered: only a gate over it can change that, and walks ask about the same tiles very often. */
const tiles = new Map<NoonMap, Map<string, { solid: boolean; obj?: string }>>();
function tile(m: NoonMap, x: number, y: number, f: Set<string>) {
  let mine = tiles.get(m);
  if (!mine) tiles.set(m, (mine = new Map()));
  const gates = m.gates?.filter((g) => g.x === x && g.y === y);
  const k = `${x},${y},${gates?.map((g) => (f.has(g.flag) ? 1 : 0)).join('')}`;
  let c = mine.get(k);
  if (!c) mine.set(k, (c = cellAt(m, x, y, f)));
  return c;
}

/** May the party stand here? The same rules as RoamScene, with people who wander taken as out of the way. */
export function stand(m: NoonMap, x: number, y: number, f: Set<string>) {
  if (!m.rows[y]?.[x] || tile(m, x, y, f).solid) return false;
  if (m.chests.some((c) => c.x === x && c.y === y)) return false;
  if (m.objects?.some((o) => o.x === x && o.y === y && !(o.emptyIf && f.has(o.emptyIf)))) return false;
  if (m.npcs.some((n) => n.x === x && n.y === y && !n.wander && on(n, f))) return false;
  return !m.foes?.some((b) => b.still && on(b, f) && Math.abs(b.x - x) <= 1 && (b.y === y || b.y - 1 === y));
}

/** Scripts that walk the party back a few steps, and where to. */
const TURNS_BACK: Record<string, { x: number; y: number }> = { notYet: { x: 22, y: 3 }, notYet2: { x: 6, y: 14 }, notYet3: { x: 30, y: 7 } };

/** Every place the party can get to with these story flags, pulling levers as it likes, on these maps only (each lever anywhere doubles the walk). */
export function explore(story: string[], from: { map: string; x: number; y: number; l?: string[] } = { map: 'pw_home', x: 7, y: 5 }, until?: string, within?: string[]) {
  const key = (m: string, x: number, y: number, l: string[]) => `${m},${x},${y},${l.join('+')}`;
  const seen = new Map<string, Place>();
  const back = new Map<string, string[]>();
  const touched = new Map<string, string>();
  const crushed: string[] = [];
  /** ways off the maps being walked */
  const away: string[] = [];
  const first: Place = { ...from, l: from.l ?? [] };
  const start = key(first.map, first.x, first.y, first.l);
  seen.set(start, first);
  for (const [k, s] of seen) {
    if (until && touched.has(until)) break;
    const m = NOON_MAPS[s.map];
    const f = new Set([...story, ...s.l]);
    const go = (map: string, x: number, y: number, l: string[]) => {
      const n = key(map, x, y, l);
      if (!seen.has(n)) seen.set(n, { map, x, y, l, from: k });
      back.set(n, [...(back.get(n) ?? []), k]);
    };
    const warp = m.warps.find((w) => w.x === s.x && w.y === s.y && (!w.showIf || f.has(w.showIf)));
    if (warp) {
      if (within && !within.includes(warp.to)) {
        away.push(k);
        continue;
      }
      go(warp.to, warp.tx, warp.ty, s.l);
      continue;
    }
    if (m.rows[s.y][s.x] === 'X' && m.exit) {
      if (within && !within.includes(m.exit.to)) {
        away.push(k);
        continue;
      }
      go(m.exit.to, m.exit.tx, m.exit.ty, s.l);
      continue;
    }
    // a trigger that turns the party back
    const no = m.triggers.find((q) => TURNS_BACK[q.script] && q.x === s.x && q.y === s.y && !f.has(q.unless!));
    if (no) {
      go(s.map, TURNS_BACK[no.script].x, TURNS_BACK[no.script].y, s.l);
      continue;
    }
    for (const [dx, dy] of D) {
      let x = s.x + dx;
      let y = s.y + dy;
      if (stand(m, x, y, f)) go(s.map, x, y, s.l);
      if (m.rows[y]?.[x] && tile(m, x, y, f).obj === 'counter') {
        x += dx;
        y += dy;
      }
      if (!touched.has(`${s.map}:${x},${y}`)) touched.set(`${s.map}:${x},${y}`, k);
      const kite = m.rides?.find((r) => r.x === x && r.y === y);
      const land = kite && (f.has(kite.flag) ? kite.on : kite.off);
      if (land) go(s.map, land[0], land[1], s.l);
      const lever = m.levers?.find((l) => l.x === x && l.y === y);
      if (!lever) continue;
      const l = s.l.includes(lever.flag) ? s.l.filter((q) => q !== lever.flag) : [...s.l, lever.flag].sort();
      if (!stand(m, s.x, s.y, new Set([...story, ...l]))) crushed.push(k);
      go(s.map, s.x, s.y, l);
    }
  }
  // which of those places can still get back to the start
  const home = new Set([start, ...away]);
  for (const k of home) for (const p of back.get(k) ?? []) home.add(p);
  return { seen, touched, crushed, stuck: [...seen.keys()].filter((k) => !home.has(k)) };
}

/** The steps to stand beside something: each place on the way, levers pulled as needed. */
export function route(story: string[], from: Place, map: string, x: number, y: number): Place[] {
  const r = explore(story, from, `${map}:${x},${y}`);
  let k = r.touched.get(`${map}:${x},${y}`);
  if (!k) throw new Error(`no way to ${map} ${x},${y}`);
  const out: Place[] = [];
  for (; k; k = r.seen.get(k)!.from) out.unshift(r.seen.get(k)!);
  return out;
}
