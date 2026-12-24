import { describe, expect, it } from 'vitest';
import { MAPS, type MapDef } from '../src/data/maps';
import { setGame, game } from '../src/game/session';
import { newGame } from '../src/game/state';
import { NOON_MAPS } from '../src/noon/data/world';
import { newGame as newNoon } from '../src/noon/rules/state';
import { noon, setNoon } from '../src/noon/session';
import { footing } from '../src/world/ground';
import { cellAt } from '../src/world/legend';

/** A map may be redrawn between two versions: a party saved where a wall is now has to be able to walk on. */
describe('a save on a tile that has become a wall', () => {
  const all: [string, MapDef][] = [...Object.entries(MAPS), ...(Object.entries(NOON_MAPS) as unknown as [string, MapDef][])];
  it('stands on open ground, and an open tile stays as it is', () => {
    const none = new Set<string>();
    for (const [id, m] of all) {
      const map = m.rows.map((r, y) => [...r].map((_, x) => !!cellAt(m, x, y, none).solid));
      const solid = (x: number, y: number) => map[y]?.[x] ?? true;
      // a few walls of each map are enough
      const tiles = m.rows.flatMap((r, y) => [...r].map((_, x) => ({ x, y })));
      const walls = tiles.filter((p) => solid(p.x, p.y));
      for (const p of walls.filter((_, i) => i % Math.ceil(walls.length / 3) === 0)) {
        const to = footing(m, p.x, p.y, []);
        expect(solid(to.x, to.y), `${id} ${p.x},${p.y}`).toBe(false);
        expect([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => !solid(to.x + dx, to.y + dy)), `${id} ${to.x},${to.y} can take a step`).toBe(true);
      }
      const open = tiles.find((p) => !solid(p.x, p.y))!;
      expect(footing(m, open.x, open.y, [])).toEqual(open);
    }
  }, 20000);
  it('is put right when either game is opened', () => {
    setGame({ ...newGame(), map: 'brindle', x: 0, y: 0 });
    expect(cellAt(MAPS.brindle, game().x, game().y, new Set()).solid).toBeFalsy();
    setNoon({ ...newNoon(), map: 'portwyn', x: 0, y: 0 });
    expect(cellAt(NOON_MAPS.portwyn as unknown as MapDef, noon().x, noon().y, new Set()).solid).toBeFalsy();
  });
});
