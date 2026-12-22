import { describe, expect, it } from 'vitest';
import { MAPS, type MapDef, type NpcDef } from '../src/data/maps';
import { bodyShape, mapBodies } from '../src/world/body';
import { cellAt } from '../src/world/legend';

/** Big monsters on the maps fill the tiles their sprite covers (Old Bellows could be walked through), without shutting anyone in. */
const key = (x: number, y: number) => `${x},${y}`;
const monsters = (m: MapDef) => m.npcs.filter((n) => typeof n.look === 'string' && n.look.startsWith('mon:'));
const OPEN = new Set(Object.values(MAPS).flatMap((m) => (m.gates ?? []).map((g) => g.flag)));

/** Every tile that can be walked to from any way in, with `shut` tiles closed. */
function walkable(m: MapDef, shut: Set<string>, flags: Set<string>) {
  const free = (x: number, y: number) => !!m.rows[y]?.[x] && !cellAt(m, x, y, flags).solid && !shut.has(key(x, y)) && !m.chests.some((c) => c.x === x && c.y === y);
  const todo = Object.values(MAPS).flatMap((o) => [...o.warps.filter((w) => w.to === m.id).map((w) => ({ x: w.tx, y: w.ty })), ...(o.exit?.to === m.id ? [{ x: o.exit.tx, y: o.exit.ty }] : [])]);
  const starts = todo.map((s) => key(s.x, s.y));
  const seen = new Set(starts);
  while (todo.length) {
    const p = todo.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = p.x + dx, y = p.y + dy;
      if (seen.has(key(x, y)) || !free(x, y)) continue;
      seen.add(key(x, y));
      todo.push({ x, y });
    }
  }
  return { seen, starts };
}

describe('monsters standing on the maps', () => {
  it('Old Bellows is as wide and tall as it looks', () => {
    const s = bodyShape('oldbellows');
    expect(new Set(s.map((c) => c.dx)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(s.map((c) => c.dy)).size).toBeGreaterThanOrEqual(2);
  });

  it('on the island it blocks the tiles it is drawn over', () => {
    const cells = mapBodies(MAPS.world, MAPS).get('oldbellows')!;
    expect(cells.length).toBeGreaterThanOrEqual(7);
  });

  for (const m of Object.values(MAPS)) {
    const mons = monsters(m);
    if (!mons.length) continue;
    it(`${m.id}: they cut off nothing that standing on one tile would not`, () => {
      const bodies = mapBodies(m, MAPS);
      const cells = (ns: NpcDef[]) => new Set(ns.flatMap((n) => bodies.get(n.id)!).map((c) => key(c.x, c.y)));
      for (const flags of [new Set<string>(), OPEN])
        for (const group of [...mons.map((n) => [n]), mons]) {
          const who = group.map((n) => n.id).join('+');
          const before = walkable(m, new Set(group.map((n) => key(n.x, n.y))), flags);
          const body = cells(group);
          const after = walkable(m, body, flags);
          for (const s of after.starts) expect(before.seen.has(s) && body.has(s) && !group.some((n) => key(n.x, n.y) === s), `${who} stands on the way in at ${s}`).toBe(false);
          expect([...before.seen].filter((c) => !after.seen.has(c) && !body.has(c)), `${who} cuts off`).toEqual([]);
          // whoever could be walked up to still can be
          const beside = (cs: { x: number; y: number }[], seen: Set<string>) => cs.some((c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has(key(c.x + dx, c.y + dy)) && !body.has(key(c.x + dx, c.y + dy))));
          for (const n of group) if (beside([n], before.seen)) expect(beside(bodies.get(n.id)!, after.seen), n.id).toBe(true);
        }
    });
  }
});
