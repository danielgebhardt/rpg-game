import { describe, expect, it } from 'vitest';
import { MAPS, type MapDef } from '../src/data/maps';
import { cellAt, exitGroups } from '../src/world/legend';

const none = new Set<string>();

describe('exitGroups (the marked ways out of dungeons and rooms)', () => {
  it('finds the gap in the bottom wall of a room as one group leading down', () => {
    const g = exitGroups(MAPS.kael_house, none);
    expect(g).toEqual([{ dir: 'down', cells: [{ x: 4, y: 7 }, { x: 5, y: 7 }] }]);
  });

  it('finds the gap at the bottom of Mosslight Cave', () => {
    expect(exitGroups(MAPS.cave1, none)).toEqual([{ dir: 'down', cells: [{ x: 7, y: 22 }, { x: 8, y: 22 }] }]);
  });

  it('finds an open map edge (walking off the edge leaves)', () => {
    const m: MapDef = { ...MAPS.cave1, rows: ['#####', '#...#', '#...#', '#...#', '##.##'] };
    expect(exitGroups(m, none)).toEqual([{ dir: 'down', cells: [{ x: 2, y: 4 }] }]);
  });

  it('marks nothing in towns, on the world map, or on floors without an exit', () => {
    expect(exitGroups(MAPS.world, none)).toEqual([]);
    expect(exitGroups(MAPS.brindle, none)).toEqual([]);
    expect(exitGroups(MAPS.cave2, none)).toEqual([]);
  });

  it('every dungeon and room with an exit has at least one marked way out, on walkable ground', () => {
    const withExit = Object.values(MAPS).filter((m: MapDef) => m.exit && m.kind !== 'world' && m.kind !== 'town');
    expect(withExit.length).toBeGreaterThan(10);
    for (const m of withExit) {
      const g = exitGroups(m, none);
      expect(g.length, m.id).toBeGreaterThan(0);
      for (const c of g.flatMap((g) => g.cells)) expect(cellAt(m, c.x, c.y, none).solid, `${m.id} ${c.x},${c.y}`).toBe(false);
    }
  });

  it('an X gap leads toward the nearest edge', () => {
    const m: MapDef = { ...MAPS.kael_house, rows: ['####', 'X..#', '#..#', '####'] };
    expect(exitGroups(m, none)).toEqual([{ dir: 'left', cells: [{ x: 0, y: 1 }] }]);
  });
});
