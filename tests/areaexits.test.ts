import { describe, expect, it } from 'vitest';
import { MAPS, type MapDef } from '../src/data/maps';
import { areaExits, areaName, cellAt, exitGroups } from '../src/world/legend';
import { nightRedirect } from '../src/game/night';
import { newGame } from '../src/game/state';

/** Ways from a village or outdoor map into the next area must be marked and signposted: Daniel couldn't find
 * Thornveil Wood, whose only way in was an unmarked road off the edge of Lanternrest. */
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const outdoors = Object.values(MAPS).filter((m) => m.kind === 'town');
const allFlags = (m: MapDef) => new Set([...(m.gates ?? []).map((g) => g.flag), ...m.warps.flatMap((w) => w.showIf ?? [])]);
const onEdge = (m: MapDef, x: number, y: number) => x === 0 || y === 0 || x === m.rows[0].length - 1 || y === m.rows.length - 1;

/** Everywhere the party can walk from where it arrives, everything open, with the signs in place. */
function floor(m: MapDef, flags: Set<string>) {
  const signs = new Set(areaExits(m, flags).flatMap((a) => (a.sign ? [`${a.sign.x},${a.sign.y}`] : [])));
  const seen = new Set(Object.values(MAPS).flatMap((o) => [...o.warps, ...(o.exit ? [o.exit] : [])]).filter((w) => w.to === m.id).map((w) => `${w.tx},${w.ty}`));
  const todo = [...seen];
  while (todo.length) {
    const [x, y] = todo.pop()!.split(',').map(Number);
    if (m.warps.some((w) => w.x === x && w.y === y)) continue;
    for (const [dx, dy] of STEPS) {
      const k = `${x + dx},${y + dy}`;
      if (seen.has(k) || signs.has(k) || cellAt(m, x + dx, y + dy, flags).solid || m.chests.some((c) => c.x === x + dx && c.y === y + dy)) continue;
      seen.add(k);
      todo.push(k);
    }
  }
  return seen;
}

describe('ways into a neighbouring area', () => {
  it('finds the ones Daniel missed, and leaves house doors and the road to the world map alone', () => {
    const none = new Set<string>();
    expect(areaExits(MAPS.lanternrest, none)).toEqual([{ dir: 'left', to: 'thornveil', cells: [{ x: 0, y: 9 }], sign: { x: 0, y: 8 } }]);
    expect(areaExits(MAPS.hearthwick, none).map((a) => a.to)).toEqual(['frostmarch']);
    expect(areaExits(MAPS.tidewell, none).map((a) => a.to)).toEqual(['saltmere']);
    expect(areaExits(MAPS.brindle, none)).toEqual([]);
    expect(areaExits(MAPS.world, none)).toEqual([]);
  });

  for (const m of outdoors)
    it(`${m.id}: every one is marked, and its sign can be read and blocks nothing`, () => {
      const flags = allFlags(m);
      const areas = areaExits(m, flags);
      const cells = new Set([...areas, ...exitGroups(m, flags)].flatMap((a) => a.cells).map((c) => `${c.x},${c.y}`));
      for (const w of m.warps) if (onEdge(m, w.x, w.y)) expect(cells.has(`${w.x},${w.y}`), `way to ${w.to}`).toBe(true);
      const free = floor(m, flags);
      for (const a of areas) {
        expect(a.sign, `sign to ${a.to}`).toBeDefined();
        const { x, y } = a.sign!;
        // a post only ever replaces something that was solid already
        for (const f of [new Set<string>(), flags]) expect(cellAt(m, x, y, f).solid, `sign to ${a.to}`).toBe(true);
        expect(STEPS.some(([dx, dy]) => free.has(`${x + dx},${y + dy}`) && !m.warps.some((w) => w.x === x + dx && w.y === y + dy)), `sign to ${a.to} can be read`).toBe(true);
        for (const c of a.cells) expect(free.has(`${c.x},${c.y}`), `way to ${a.to} can be reached`).toBe(true);
        expect(areaName(MAPS[a.to]).length).toBeLessThanOrEqual(24);
      }
    });
});

describe('Thornveil Wood on the world map', () => {
  const world = MAPS.world;
  const spot = world.warps.find((w) => w.to === 'thornveil')!;
  it('appears once the party has been there', () => {
    expect(spot.showIf).toBe('thornveil_seen');
    expect(cellAt(world, spot.x, spot.y, new Set()).obj).toBeUndefined();
    expect(cellAt(world, spot.x, spot.y, new Set(['thornveil_seen'])).obj).toBe('woodIcon');
  });
  it('can be walked into and out of again, beside its icon', () => {
    const seen = new Set(['thornveil_seen']);
    const back = MAPS.thornveil.warps.find((w) => w.to === 'world')!;
    expect([back.tx, back.ty]).toEqual([spot.x, spot.y + 1]);
    expect(cellAt(world, back.tx, back.ty, seen).solid).toBe(false);
    expect(cellAt(MAPS.thornveil, spot.tx, spot.ty, seen).solid).toBe(false);
    expect([spot.tx, spot.ty]).toEqual([back.x, back.y - 1]);
  });
  it('is out of reach of the split party in chapter 6', () => {
    for (const start of ['frostmarch', 'tidewell']) {
      const seen = new Set([start]);
      for (const id of seen) for (const to of [...MAPS[id].warps.map((w) => w.to), ...(MAPS[id].exit ? [MAPS[id].exit!.to] : [])]) seen.add(to);
      expect(seen.has('thornveil') || seen.has('world'), start).toBe(false);
    }
  });
  it('its west road leads to the siege until Sable falls, then to the freed Brindle', () => {
    const st = newGame();
    st.flags.push('ch5_start');
    expect(nightRedirect(st, 'brindle_siege')).toBe('brindle_siege');
    st.flags.push('beat_sable');
    expect(nightRedirect(st, 'brindle_siege')).toBe('brindle');
    const w = MAPS.thornveil.warps.find((w) => w.to === 'brindle_siege')!;
    expect(cellAt(MAPS.brindle, w.tx, w.ty, new Set()).solid).toBe(false);
  });
});
