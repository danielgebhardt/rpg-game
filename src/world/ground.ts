/** Puts a party back on its feet when the map it was saved on has been redrawn since. Both games, no drawing. */
import type { MapDef } from '../data/maps';
import { cellAt } from './legend';

type Place = Pick<MapDef, 'kind' | 'rows' | 'theme' | 'gates' | 'chests' | 'objects' | 'warps' | 'exit' | 'name' | 'zones'>;
const SIDES = [[0, 1], [0, -1], [1, 0], [-1, 0]];

/** Where someone saved at (x, y) stands now: there, or if that has become a wall, on the nearest open tile with a way out. */
export function footing(m: Place, x: number, y: number, flags: string[]): { x: number; y: number } {
  const f = new Set(flags);
  const at = (p: { x: number; y: number }[] | undefined, x: number, y: number) => !!p?.some((o) => o.x === x && o.y === y);
  const known = new Map<string, boolean>();
  const solid = (x: number, y: number) => {
    const k = `${x},${y}`;
    if (!known.has(k)) known.set(k, !m.rows[y]?.[x] || !!cellAt(m as MapDef, x, y, f).solid);
    return known.get(k)!;
  };
  if (!solid(x, y)) return { x, y };
  const open = (x: number, y: number) => !solid(x, y) && !at(m.chests, x, y) && !at(m.objects, x, y);
  const out = (x: number, y: number) => at(m.warps, x, y) || (!!m.exit && (m.rows[y][x] === 'X' || !m.rows[y + 1] || !y || !x || !m.rows[y][x + 1]));
  /** walking from here, is there a way off the map? */
  const free = (sx: number, sy: number) => {
    const seen = new Set([`${sx},${sy}`]);
    for (const k of seen) {
      const [cx, cy] = k.split(',').map(Number);
      if (out(cx, cy)) return true;
      for (const [dx, dy] of SIDES) if (open(cx + dx, cy + dy)) seen.add(`${cx + dx},${cy + dy}`);
    }
    return false;
  };
  const near = m.rows.flatMap((r, py) => [...r].map((_, px) => ({ x: px, y: py, d: Math.abs(px - x) + Math.abs(py - y) })))
    // not onto a door, which would open at the first step back
    .filter((p) => open(p.x, p.y) && !at(m.warps, p.x, p.y) && m.rows[p.y][p.x] !== 'X')
    .sort((a, b) => a.d - b.d);
  const to = near.find((p) => free(p.x, p.y)) ?? near[0];
  return to ? { x: to.x, y: to.y } : { x, y };
}
