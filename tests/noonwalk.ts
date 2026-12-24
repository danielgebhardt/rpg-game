/** Walks The Long Noon's maps on paper: where the party can get to, and how. Used by the map tests and the play-through. */
import type { NoonMap } from '../src/noon/data/maps';
import { NOON_MAPS } from '../src/noon/data/world';
import { paneAt, settle } from '../src/noon/rules/puzzle';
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
  if (m.notes?.some((n) => n.x === x && n.y === y)) return false;
  if (m.objects?.some((o) => o.x === x && o.y === y && !(o.emptyIf && f.has(o.emptyIf)))) return false;
  if (m.npcs.some((n) => n.x === x && n.y === y && !n.wander && on(n, f))) return false;
  return !m.foes?.some((b) => b.still && on(b, f) && Math.abs(b.x - x) <= 1 && (b.y === y || b.y - 1 === y));
}

/** Scripts that walk the party back a few steps, and where to. */
const TURNS_BACK: Record<string, { x: number; y: number }> = { notYet: { x: 22, y: 3 }, notYet2: { x: 6, y: 14 }, notYet3: { x: 30, y: 7 } };

/**
 * What using this tile, or standing on it, does to the levers' flags. A puzzle with one answer (bells, lamps, panes, apples) counts
 * as solved once it is touched: that it can be solved is shown by itself, in noonpuzzles.test.ts, and trying every state of it here would take for ever.
 */
function use(m: NoonMap, story: string[], l: string[], x: number, y: number): string[] | undefined {
  const lever = m.levers?.find((q) => q.x === x && q.y === y);
  const add = (f: string) => (l.includes(f) || story.includes(f) ? undefined : [...l, f].sort());
  const room = m.panes?.find((p) => p.cells.some(([a, b]) => a === x && b === y)) ?? m.rolls?.find((r) => r.apples.some(([a, b]) => a === x && b === y));
  if (room) return add(room.done);
  if (!lever || lever.as === 'rope') return undefined;
  const p = m.puzzles?.find((q) => (q.kind === 'order' && q.order.includes(lever.flag)) || (q.kind === 'lamps' && lever.flag in q.near));
  if (p && 'done' in p) return add(p.done);
  return l.includes(lever.flag) ? l.filter((q) => q !== lever.flag) : [...l, lever.flag].sort();
}

/** Every place the party can get to with these story flags, pulling levers as it likes, on these maps only (each lever anywhere doubles the walk). `leave`: a puzzle that stays as it is. */
export function explore(story: string[], from: { map: string; x: number; y: number; l?: string[] } = { map: 'pw_home', x: 7, y: 5 }, until?: string, within?: string[], leave?: string) {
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
  const known = new Map<string, Set<string>>();
  /** the flags on a map with these levers pulled */
  const flagsOn = (m: NoonMap, l: string[]) => {
    if (!m.puzzles && !m.panes && !m.rolls) return new Set([...story, ...l]);
    const k = `${m.id}:${l.join('+')}`;
    let f = known.get(k);
    if (!f) known.set(k, (f = new Set(settle(m, [...story, ...l]))));
    return f;
  };
  for (const [k, s] of seen) {
    if (until && touched.has(until)) break;
    const m = NOON_MAPS[s.map];
    const f = flagsOn(m, s.l);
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
      // (panes are crossed by solving their room, never by a walk over a few of them)
      if (stand(m, x, y, f) && !paneAt(m, f, x, y)) go(s.map, x, y, s.l);
      if (m.rows[y]?.[x] && tile(m, x, y, f).obj === 'counter') {
        x += dx;
        y += dy;
      }
      if (!touched.has(`${s.map}:${x},${y}`)) touched.set(`${s.map}:${x},${y}`, k);
      const kite = m.rides?.find((r) => r.x === x && r.y === y);
      const land = kite && (f.has(kite.flag) ? kite.on : kite.off);
      if (land) go(s.map, land[0], land[1], s.l);
      const l = use(m, story, s.l, x, y);
      if (!l || (leave && l.includes(leave) && !s.l.includes(leave))) continue;
      if (!stand(m, s.x, s.y, flagsOn(m, l))) crushed.push(k);
      go(s.map, s.x, s.y, l);
    }
  }
  // which of those places can still get back to the start
  // (what is solved stays solved)
  const solved = new Set(Object.values(NOON_MAPS).flatMap((m) => [...(m.puzzles ?? []), ...(m.panes ?? []), ...(m.rolls ?? [])].flatMap((p) => ('done' in p ? p.done : []))));
  const home = new Set([start, ...away]);
  for (const [k, s] of seen) if (s.map === first.map && s.x === first.x && s.y === first.y && s.l.every((f) => first.l.includes(f) || solved.has(f))) home.add(k);
  for (const k of home) for (const p of back.get(k) ?? []) home.add(p);
  return { seen, touched, crushed, stuck: [...seen.keys()].filter((k) => !home.has(k)) };
}

/** The steps to stand beside something: each place on the way, levers pulled as needed. */
export function route(story: string[], from: Place, map: string, x: number, y: number, leave?: string): Place[] {
  const to = `${map}:${x},${y}`;
  // on the map that the party is on, if it can: a walk over the floors beside it as well takes in every state of their levers
  let r = explore(story, from, to, from.map === map ? [map] : undefined, leave);
  if (!r.touched.has(to)) r = explore(story, from, to, undefined, leave);
  let k = r.touched.get(to);
  if (!k) throw new Error(`no way to ${map} ${x},${y}`);
  const out: Place[] = [];
  for (; k; k = r.seen.get(k)!.from) out.unshift(r.seen.get(k)!);
  return out;
}
