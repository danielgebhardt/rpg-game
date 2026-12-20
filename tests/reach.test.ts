import { describe, expect, it } from 'vitest';
import { MAPS, type MapDef } from '../src/data/maps';
import { cellAt, exitGroups } from '../src/world/legend';

/**
 * Nothing on a dungeon floor may wall off part of the route: every stair or warp, every place you
 * arrive, every marked way out and every chest or lever must be reachable from every other, with all
 * gates open, without walking through a stair tile (crates, carts, chests and campfires count as solid; NPCs don't, bosses step aside).
 */
const key = (x: number, y: number) => `${x},${y}`;

function solidAt(m: MapDef, x: number, y: number, open: Set<string>): boolean {
  if (cellAt(m, x, y, open).solid) return true;
  if (m.chests.some((c) => c.x === x && c.y === y)) return true;
  return !!m.objects?.some((o) => o.x === x && o.y === y && !m.gates?.some((g) => g.x === x && g.y === y));
}

function reachable(m: MapDef, from: { x: number; y: number }, open: Set<string>): Set<string> {
  const seen = new Set([key(from.x, from.y)]);
  const todo = [from];
  while (todo.length) {
    const p = todo.pop()!;
    // stepping onto stairs or a warp takes you off the floor, so you can't walk through one
    if (m.warps.some((w) => w.x === p.x && w.y === p.y) && !(p.x === from.x && p.y === from.y)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = p.x + dx, y = p.y + dy;
      if (seen.has(key(x, y)) || solidAt(m, x, y, open)) continue;
      seen.add(key(x, y));
      todo.push({ x, y });
    }
  }
  return seen;
}

const near = (s: Set<string>, x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => s.has(key(x + dx, y + dy)));

describe('dungeon floors have no walled-off route', () => {
  const maps = Object.values(MAPS).filter((m) => m.kind !== 'world' && m.kind !== 'town' && m.kind !== 'interior');
  const arrivals = (id: string) =>
    Object.values(MAPS).flatMap((o) => o.warps.filter((w) => w.to === id).map((w) => ({ x: w.tx, y: w.ty, from: o.id })));

  for (const m of maps) {
    it(m.id, () => {
      const open = new Set((m.gates ?? []).map((g) => g.flag));
      const starts = arrivals(m.id);
      if (!starts.length) return;
      for (const s of starts) {
        expect(solidAt(m, s.x, s.y, open), `${m.id}: arrival from ${s.from} at ${s.x},${s.y} is solid`).toBe(false);
        const r = reachable(m, s, open);
        for (const w of m.warps) expect(r.has(key(w.x, w.y)), `${m.id}: warp to ${w.to} at ${w.x},${w.y} from ${s.from}`).toBe(true);
        for (const o of starts) expect(r.has(key(o.x, o.y)), `${m.id}: arrival from ${o.from} at ${o.x},${o.y}`).toBe(true);
        for (const c of exitGroups(m, new Set()).flatMap((g) => g.cells)) expect(r.has(key(c.x, c.y)), `${m.id}: exit ${c.x},${c.y}`).toBe(true);
        for (const c of m.chests) expect(near(r, c.x, c.y), `${m.id}: chest ${c.id}`).toBe(true);
        for (const o of m.objects ?? []) expect(near(r, o.x, o.y), `${m.id}: ${o.script} at ${o.x},${o.y}`).toBe(true);
      }
    });
  }
});
