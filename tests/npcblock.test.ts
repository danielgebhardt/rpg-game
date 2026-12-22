import { describe, expect, it } from 'vitest';
import { MAPS, type MapDef } from '../src/data/maps';
import { cellAt } from '../src/world/legend';

/** People stand still too: in towns and rooms, nobody may stand where they shut the party off from a chest, a door or
 * someone to talk to. (Monsters on the map are fought and go; shopkeepers are talked to across their counter.) */
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Everywhere the party can walk from the map's entrances, with every gate open and the given people in the way. */
function floor(m: MapDef, people: MapDef['npcs']): Set<string> {
  const open = new Set((m.gates ?? []).map((g) => g.flag));
  const solid = (x: number, y: number) =>
    x < 0 || y < 0 || y >= m.rows.length || x >= m.rows[0].length ||
    cellAt(m, x, y, open).solid ||
    m.chests.some((c) => c.x === x && c.y === y) ||
    people.some((n) => n.x === x && n.y === y);
  const starts = Object.values(MAPS).flatMap((o) => [
    ...o.warps.filter((w) => w.to === m.id).map((w) => [w.tx, w.ty]),
    ...(o.exit?.to === m.id ? [[o.exit.tx, o.exit.ty]] : []),
  ]);
  const seen = new Set(starts.filter(([x, y]) => !solid(x, y)).map(([x, y]) => `${x},${y}`));
  const todo = [...seen];
  while (todo.length) {
    const [x, y] = todo.pop()!.split(',').map(Number);
    for (const [dx, dy] of STEPS) {
      const k = `${x + dx},${y + dy}`;
      if (seen.has(k) || solid(x + dx, y + dy)) continue;
      seen.add(k);
      todo.push(k);
    }
  }
  return seen;
}

describe('people never block the way', () => {
  for (const m of Object.values(MAPS).filter((x) => x.kind === 'interior' || x.kind === 'town')) {
    it(m.id, () => {
      const free = floor(m, []);
      const near = (s: Set<string>, x: number, y: number) => STEPS.some(([dx, dy]) => s.has(`${x + dx},${y + dy}`));
      const people = m.npcs.filter((n) => !String(n.look).startsWith('mon:'));
      const met = floor(m, people);
      const open = new Set((m.gates ?? []).map((g) => g.flag));
      const overCounter = (x: number, y: number) => STEPS.some(([dx, dy]) => cellAt(m, x + dx, y + dy, open).obj === 'counter' && met.has(`${x + 2 * dx},${y + 2 * dy}`));
      const lost = [
        ...m.chests.filter((c) => near(free, c.x, c.y) && !near(met, c.x, c.y)).map((c) => `chest ${c.id}`),
        ...people.filter((n) => near(free, n.x, n.y) && !near(met, n.x, n.y) && !overCounter(n.x, n.y)).map((n) => `person ${n.id}`),
        ...m.warps.filter((w) => free.has(`${w.x},${w.y}`) && !met.has(`${w.x},${w.y}`)).map((w) => `way to ${w.to}`),
      ];
      expect(lost).toEqual([]);
    });
  }
});
