import { expect, test } from 'vitest';
import { MAPS } from '../src/data/maps';
import { cellAt, roomName, sideDoors } from '../src/world/legend';

const doors = (id: string, ...flags: string[]) => sideDoors(MAPS[id], new Set(flags));

test('the Lamp Store door is marked from the start, by name', () => {
  expect(doors('dk2')).toEqual([{ x: 28, y: 10, to: 'dk2s' }]);
  expect(roomName(MAPS.dk2s)).toBe('Lamp Store');
});

test('a barred door is marked only once the way to it opens', () => {
  expect(doors('manor_upper')).toEqual([]);
  expect(doors('manor_upper', 'nursery_open').map((d) => d.to)).toEqual(['manor_nursery']);
});

test('every door on a dark dungeon floor gets a mark once its gates are open; stairs, towns and rooms get none', () => {
  for (const m of Object.values(MAPS)) {
    const open = new Set((m.gates ?? []).map((g) => g.flag));
    const found = sideDoors(m, open);
    const inDungeon = m.dark && !['world', 'town', 'interior'].includes(m.kind);
    const want = inDungeon ? m.warps.filter((w) => ['arch', 'door'].includes(cellAt(m, w.x, w.y, open).obj ?? '')) : [];
    expect(found.map((d) => d.to), m.id).toEqual(want.map((w) => w.to));
  }
});
