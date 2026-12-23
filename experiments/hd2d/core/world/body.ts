/**
 * How much of the map a monster standing on it takes up. Its sprite is centred on its tile and rises above it, so
 * a big one covers several tiles; all of those stop the party and can be tapped, not just the one at its feet.
 */
import { monsterArt } from '../art/monsters';
import type { MapDef } from '../data/maps';
import { ENEMIES } from '../data/enemies';
import { cellAt, exitGroups } from './legend';

const T = 16;
/** share of a tile the sprite has to fill before the tile counts as part of the body */
const FILL = 0.5;
const shapes = new Map<string, { dx: number; dy: number }[]>();

/** Tiles covered by a monster's sprite, relative to the tile it stands on (which always counts). */
export function bodyShape(id: string): { dx: number; dy: number }[] {
  let s = shapes.get(id);
  if (s) return s;
  const e = ENEMIES[id];
  const art = monsterArt(e.art, e.tint ?? 0x888888);
  const left = T / 2 - Math.floor(art.w / 2);
  const count = new Map<string, number>();
  for (let y = 0; y < art.h; y++)
    for (let x = 0; x < art.w; x++) {
      if (art.get(x, y) === null) continue;
      const k = `${Math.floor((left + x) / T)},${Math.floor((T - art.h + y) / T)}`;
      count.set(k, (count.get(k) ?? 0) + 1);
    }
  s = [{ dx: 0, dy: 0 }];
  for (const [k, n] of count) {
    const [dx, dy] = k.split(',').map(Number);
    if ((dx || dy) && n >= T * T * FILL) s.push({ dx, dy });
  }
  shapes.set(id, s);
  return s;
}

/**
 * The tiles each monster on a map fills, by NPC id. Doors, chests, levers, trigger tiles, ways out and places the party
 * arrives at stay clear, and a tile is left open where filling it would cut one part of the map off from another.
 */
export function mapBodies(map: MapDef, maps: Record<string, MapDef>): Map<string, { x: number; y: number }[]> {
  const out = new Map<string, { x: number; y: number }[]>();
  const mons = map.npcs.filter((n) => typeof n.look === 'string' && n.look.startsWith('mon:'));
  if (!mons.length) return out;
  const key = (x: number, y: number) => `${x},${y}`;
  const clear = new Set<string>();
  const none = new Set<string>();
  const open = new Set((map.gates ?? []).map((g) => g.flag));
  for (const o of [...map.warps, ...map.chests, ...(map.objects ?? []), ...map.triggers, ...map.npcs, ...[none, open].flatMap((f) => exitGroups(map, f)).flatMap((g) => g.cells)]) clear.add(key(o.x, o.y));
  for (const m of Object.values(maps)) {
    for (const w of m.warps) if (w.to === map.id) clear.add(key(w.tx, w.ty));
    if (m.exit?.to === map.id) clear.add(key(m.exit.tx, m.exit.ty));
  }
  const H = map.rows.length;
  const W = map.rows[0].length;
  const chests = new Set(map.chests.map((c) => key(c.x, c.y)));
  // with every gate shut and with every gate open: a tile must be safe to fill either way
  const floors = [none, open].map((f) => map.rows.map((r, y) => [...r].map((_, x) => !cellAt(map, x, y, f).solid && !chests.has(key(x, y)))));
  for (const n of mons) for (const fl of floors) fl[n.y][n.x] = false;
  const around = (x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: x + dx, y: y + dy }));

  /** Can everything beside this tile still get to everything else beside it without it? */
  const safe = (fl: boolean[][], x: number, y: number) => {
    if (!fl[y][x]) return true;
    const sides = around(x, y).filter((c) => fl[c.y]?.[c.x]);
    if (sides.length < 2) return sides.length === 1;
    const want = new Set(sides.map((c) => key(c.x, c.y)));
    const seen = new Set([key(x, y), key(sides[0].x, sides[0].y)]);
    const todo = [sides[0]];
    want.delete(key(sides[0].x, sides[0].y));
    while (todo.length && want.size) {
      const c = todo.pop()!;
      for (const d of around(c.x, c.y)) {
        const k = key(d.x, d.y);
        if (seen.has(k) || !fl[d.y]?.[d.x]) continue;
        seen.add(k);
        want.delete(k);
        todo.push(d);
      }
    }
    return !want.size;
  };

  for (const n of mons) {
    const cells = [{ x: n.x, y: n.y }];
    const rest = bodyShape((n.look as string).slice(4)).slice(1).sort((a, b) => Math.abs(a.dx) + Math.abs(a.dy) - Math.abs(b.dx) - Math.abs(b.dy));
    for (const { dx, dy } of rest) {
      const x = n.x + dx;
      const y = n.y + dy;
      if (x < 0 || y < 0 || x >= W || y >= H || clear.has(key(x, y)) || !floors.every((fl) => safe(fl, x, y))) continue;
      for (const fl of floors) fl[y][x] = false;
      cells.push({ x, y });
    }
    out.set(n.id, cells);
  }
  return out;
}
