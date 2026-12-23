import { describe, expect, it } from 'vitest';
import { TALKS, campfiresOf } from '../src/data/bonds';
import { MAPS } from '../src/data/maps';
import { cellAt } from '../src/world/legend';
import { Seen, type SeenStore } from '../src/world/seen';

const dungeon = Object.values(MAPS).find((m) => m.kind === 'tower' && m.rows.length > 14)!;

describe('what the party has seen of a map', () => {
  it('fills in as a dungeon is walked, and is there again from the save', () => {
    const store: SeenStore = {};
    const a = new Seen(dungeon, () => store);
    expect(a.has(3, 3)).toBe(false);
    expect(a.look(3, 3).length).toBeGreaterThan(40);
    expect(a.has(3, 3)).toBe(true);
    expect(a.has(3, 12)).toBe(false);
    expect(a.look(3, 3)).toEqual([]);
    const b = new Seen(dungeon, () => JSON.parse(JSON.stringify(store)) as SeenStore);
    for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) expect(b.has(x, y)).toBe(a.has(x, y));
  });

  it('knows towns, rooms and the field at once, and keeps nothing of them', () => {
    const store: SeenStore = {};
    for (const id of ['brindle', 'kael_house', 'world']) {
      const s = new Seen(MAPS[id], () => store);
      expect(s.has(s.W - 1, s.H - 1)).toBe(true);
      expect(s.look(1, 1)).toEqual([]);
    }
    expect(store).toEqual({});
  });
});

describe('campfires', () => {
  it('every campfire drawn on a map can be used, so each can show that a talk is waiting', () => {
    expect(TALKS.length).toBeGreaterThan(0);
    for (const m of Object.values(MAPS)) {
      const fires = campfiresOf(m).map((f) => `${f.x},${f.y}`);
      m.rows.forEach((r, y) => [...r].forEach((_, x) => cellAt(m, x, y, new Set()).obj === 'campfire' && expect(fires, m.id).toContain(`${x},${y}`)));
    }
  });
});
