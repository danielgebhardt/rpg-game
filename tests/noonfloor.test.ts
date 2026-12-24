/** What both looks of The Long Noon share: where a tapped walk leads, how foes on the map behave, and the notice boards. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TROOPS } from '../src/noon/data/foes';
import type { NoonMap } from '../src/noon/data/maps';
import { D, Floor, nightX, type Prowler, type Stander } from '../src/noon/rules/floor';
import { newGame, newHero } from '../src/noon/rules/state';
import { noon, setNoon } from '../src/noon/session';
import { board, night, type Bounty } from '../src/noon/story/kit';
import type { Ctx } from '../src/noon/story/ctx';
import { cellAt } from '../src/world/legend';

vi.mock('../src/game/audio', async (real) => ({ ...(await real<object>()), sfx: () => {} }));

const ROWS = ['############', '#..........#', '#.#######..#', '#..........#', '############'];
const setup = (o: { rows?: string[]; people?: Partial<Stander>[]; beasts?: Partial<Prowler>[] } = {}) => {
  const map = { id: 't', kind: 'cave', rows: o.rows ?? ROWS, npcs: [], warps: [{ x: 5, y: 1, to: 'x', tx: 1, ty: 1 }], chests: [{ id: 'c', x: 10, y: 3 }], triggers: [] } as unknown as NoonMap;
  const w = {
    map, me: { x: 1, y: 3, dir: 'right' as const }, band: [], path: [],
    people: (o.people ?? []).map((p) => ({ spr: { visible: true }, moving: false, next: 0, dir: 'down', def: { wander: true }, home: { x: p.x, y: p.y }, ...p })) as Stander[],
    beasts: (o.beasts ?? []).map((b) => ({ spr: { visible: true }, moving: false, next: 0, stunned: 0, chasing: false, dir: 'left', spot: { troop: Object.keys(TROOPS)[0], x: b.x, y: b.y }, ...b })) as Prowler[],
    cell: (x: number, y: number) => (ROWS[y]?.[x] ? cellAt(map as never, x, y, new Set()) : undefined),
    signAt: () => undefined,
  };
  return { w, floor: new Floor(w) };
};
beforeEach(() => setNoon(Object.assign(newGame(), { party: [newHero('maris', 1)] })));

describe('a tapped walk', () => {
  it('ends beside what is to be used, and names it', () => {
    const way = setup().floor.way(10, 3)!;
    expect(way.goal).toEqual({ x: 10, y: 3 });
    expect(way.path.at(-1)).toEqual({ x: 9, y: 3 });
  });
  it('goes round someone in the way, and through them only when there is no other', () => {
    // round by the top leads over a door, which comes before squeezing past
    const { floor } = setup({ people: [{ x: 5, y: 3 }] });
    expect(floor.way(8, 3)!.path.some((p) => p.y === 1)).toBe(true);
    const shut = setup({ people: [{ x: 5, y: 3 }, { x: 4, y: 1, def: { wander: false } as never }] });
    expect(shut.floor.way(8, 3)!.path.some((p) => p.x === 5 && p.y === 3)).toBe(true);
  });
  it('leads nowhere when somebody who never moves shuts both ways', () => {
    const still = { wander: false } as never;
    expect(setup({ people: [{ x: 5, y: 3, def: still }, { x: 4, y: 1, def: still }] }).floor.way(8, 3)).toBeNull();
  });
});

describe('foes on the map', () => {
  it('stop for a moment when they see the party, then come after it and run into it', () => {
    const { w, floor } = setup({ beasts: [{ x: 4, y: 3 }] });
    const [b] = w.beasts;
    expect(floor.prowl(b, 1000, false)).toBe('sees');
    expect(floor.prowl(b, 1100, false)).toBeNull();
    expect(floor.prowl(b, 1500, false)).toMatchObject({ to: { x: 3, y: 3 } });
    Object.assign(b, { x: 2, next: 0 });
    expect(floor.prowl(b, 2000, true)).toBe('turns');
    expect(floor.prowl(b, 3000, false)).toBe('meets');
  });
  it('take no notice from behind, when dazed, or when far beneath the party', () => {
    const { w, floor } = setup({ beasts: [{ x: 4, y: 3, dir: 'right' }, { x: 4, y: 3, stunned: 5000 }] });
    floor.prowl(w.beasts[0], 1000, false);
    expect(w.beasts[0].chasing).toBe(false);
    expect(floor.prowl(w.beasts[1], 1000, false)).toBeNull();
    noon().party = [newHero('maris', 40)];
    const weak = setup({ beasts: [{ x: 2, y: 3 }] });
    weak.floor.prowl(weak.w.beasts[0], 1000, false);
    expect(weak.w.beasts[0].chasing).toBe(false);
  });
  it('never stray far, onto a door or into a wall', () => {
    const { w, floor } = setup({ beasts: [{ x: 6, y: 1 }] });
    w.me = { x: 1, y: 3, dir: 'right' };
    const [b] = w.beasts;
    for (let t = 0; t < 400; t++) {
      const does = floor.prowl(b, t * 5000, false);
      if (!does || typeof does === 'string') continue;
      Object.assign(b, does.to);
      expect(ROWS[b.y][b.x]).toBe('.');
      expect(b.x).toBeGreaterThan(5);
      expect(Math.abs(b.x - 6)).toBeLessThanOrEqual(2);
    }
  });
});

it('people keep within two steps of home, and never step on the party', () => {
  const { w, floor } = setup({ people: [{ x: 3, y: 3 }] });
  w.me = { x: 2, y: 3, dir: 'right' };
  const [n] = w.people;
  for (let t = 1; t < 400; t++) {
    const go = floor.stroll(n, t * 5000);
    if (go?.to) Object.assign(n, go.to);
    expect(Math.abs(n.x - 3)).toBeLessThanOrEqual(2);
    expect(n.x).toBeGreaterThan(2);
  }
});

it('a battle has the night behind it only where it is still night', () => {
  const { w, floor } = setup();
  w.map.night = { x: 1 } as never;
  expect(floor.bg()).toBe('night');
  noon().flags.push('stop4');
  expect(floor.bg()).toBe('cave');
  expect(nightX(w.map, [])).toBe(1);
  expect(Object.keys(D)).toHaveLength(4);
});

describe('boards', () => {
  const LIST: Bounty[] = [
    { take: 'tA', beat: 'bA', paid: 'pA', name: 'A', notice: 'About A', gold: 100, glass: 2, charm: 'tinrooster' },
    { take: 'tB', beat: 'bB', paid: 'pB', name: 'B', notice: 'About B', gold: 50, glass: 1, after: 'later' },
  ];
  const ctx = (picks: number[]) => {
    const said: string[] = [];
    const lists: number[] = [];
    const c = { st: noon(), say: async (t: string) => void said.push(t), ask: async (t: string) => (said.push(t), true), choose: async (r: unknown[]) => (lists.push(r.length), picks.shift() ?? -1), sfx: () => {}, refresh: () => {}, fadeIn: async () => {}, fadeOut: async () => {} } as unknown as Ctx;
    return { c, said, lists };
  };
  const words = { title: 'T', purse: 'Look under the board.', empty: 'Nothing.' };
  it('hold what is open, and take a job once', async () => {
    const { c, said, lists } = ctx([0]);
    await board(c, LIST, words);
    expect(lists).toEqual([2]);
    expect(said).toEqual(['About A', '100 gold, sea glass and a charm. Take it on?']);
    expect(noon().flags).toContain('tA');
  });
  it('pay once, then say when they are empty', async () => {
    noon().flags.push('bA', 'bB', 'later');
    const gold = noon().gold;
    const { c, said } = ctx([]);
    await board(c, LIST, words);
    await board(c, LIST, words);
    expect(noon().gold).toBe(gold + 150);
    expect(noon().inv.seaglass).toBe(3);
    expect(noon().charms.tinrooster).toBe(1);
    expect(said[0]).toBe('A: done! Look under the board. Received 100 gold.');
    expect(said.at(-1)).toBe('Nothing.');
  });
  it('have room for other notices, and Leave it picks none of them', async () => {
    const pick = vi.fn(async () => {});
    await board(ctx([1]).c, LIST, { ...words, more: [{ name: 'Repairs', pick }] });
    expect(pick).toHaveBeenCalledOnce();
    await board(ctx([2]).c, LIST, { ...words, more: [{ name: 'Repairs', pick }] });
    expect(pick).toHaveBeenCalledOnce();
  });
  it('and a night in a bed heals everybody', async () => {
    noon().party[0].hp = 1;
    await night(ctx([]).c, 'Fine.');
    expect(noon().party[0].hp).toBeGreaterThan(10);
  });
});
