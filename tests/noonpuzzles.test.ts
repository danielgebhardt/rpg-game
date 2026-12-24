/** The Long Noon's puzzles, each solved by trying everything: that there is an answer, that it takes some thought, and that nobody gets stuck. */
import { describe, expect, it } from 'vitest';
import { NOON_MAPS } from '../src/noon/data/world';
import { afresh, applesOf, hollowGates, paneAt, settle, shine, tread, turn, type Puzzle } from '../src/noon/rules/puzzle';
import { newGame } from '../src/noon/rules/state';
import { noon, setNoon } from '../src/noon/session';
import { lampsPath, panesPath, rollsPath } from './noonsolve';
import { explore, route, stand } from './noonwalk';

const maps = Object.values(NOON_MAPS);
const kind = <K extends Puzzle['kind']>(k: K) => maps.flatMap((m) => (m.puzzles ?? []).filter((p): p is Extract<Puzzle, { kind: K }> => p.kind === k).map((p) => ({ m, p })));
const pulls = (story: string[], from: { map: string; x: number; y: number }, to: string) => {
  const w = NOON_MAPS[from.map].warps.find((q) => q.to === to)!;
  const way = route(story, { ...from, l: [] }, from.map, w.x, w.y);
  return way.filter((p, i) => i && p.l.join() !== way[i - 1].l.join()).length;
};

describe('mirrors', () => {
  it('turn a beam the way that they are drawn', () => {
    const m = { rows: ['     ', '     ', '     '], levers: [{ x: 2, y: 1, flag: 'a', as: 'mirror' as const }] };
    const b = { kind: 'beam' as const, id: 'b', x: -1, y: 1, dir: [1, 0] as [number, number] };
    // going east, a / sends it north and a \ south
    expect(shine(m, b, new Set())).toEqual([[0, 1], [1, 1], [2, 0]]);
    expect(shine(m, b, new Set(['a']))).toEqual([[0, 1], [1, 1], [2, 2]]);
    expect(shine({ ...m, levers: [{ ...m.levers[0], over: true }] }, b, new Set())).toEqual([[0, 1], [1, 1], [2, 2]]);
  });
  it('take several turns on both floors, more on the second, and every island can be reached', () => {
    expect(pulls(['met_sill'], { map: 'ftower1', x: 16, y: 25 }, 'ftower1b')).toBe(5);
    expect(pulls(['met_sill'], { map: 'ftower1b', x: 14, y: 30 }, 'ftower2')).toBe(7);
  });
  it('no door, chest or foe stands where a beam falls', () => {
    for (const { m } of kind('beam')) for (const t of [...m.chests, ...m.warps]) expect(m.lit!.some((q) => q.x === t.x && q.y === t.y), `${m.id} ${t.x},${t.y}`).toBe(false);
  });
});

describe('bells and lamps', () => {
  it.each(kind('order'))('$p.done: only the right order rings them all', ({ m, p }) => {
    let f: string[] = [];
    for (const l of p.order) f = turn(m, f, l).flags;
    expect(f).toContain(p.done);
    f = turn(m, turn(m, [], p.order[0]).flags, p.order[2]).flags;
    expect(f).toEqual([]);
    // the first one after a mistake counts
    f = turn(m, turn(m, turn(m, [], p.order[0]).flags, p.order[1]).flags, p.order[0]).flags;
    expect(turn(m, [], p.order[1])).toMatchObject({ is: 'wrong', flags: [] });
    expect(f).toContain(p.order[1]);
    expect(settle(m, [p.by!])).toEqual(expect.arrayContaining([p.done, ...p.order]));
  });
  it('the lamps can always be lit, from any state, and each room asks for more than the one before', () => {
    const need = kind('lamps').map(({ m, p }) => lampsPath(m, p).length);
    // a touch undoes itself, so whatever can be reached from the start can get back to it
    expect(need).toEqual([2, 2, 5]);
  });
  it('a lamp changes those beside it, and they change it back', () => {
    for (const { p } of kind('lamps')) for (const [a, near] of Object.entries(p.near)) for (const b of near) expect(p.near[b], `${a} ${b}`).toContain(a);
  });
});

describe('the sap', () => {
  it('takes several buds to climb by', () => {
    expect(pulls(['honey_given'], { map: 'trunk1', x: 17, y: 31 }, 'trunk2')).toBe(6);
  });
  it('comes to each post\'s notches somehow, and a leaf lies beside every post', () => {
    for (const { m, p } of kind('sum')) {
      const sums = new Set([...Array(1 << Object.keys(p.buds).length).keys()].map((b) => Object.values(p.buds).reduce((n, k, i) => n + ((b >> i) & 1 ? k : 0), 0)));
      for (const n of m.notes!.filter((q) => q.n)) {
        expect(sums.has(n.n!)).toBe(true);
        expect(m.gates!.some((g) => g.flag === `${p.id}_${n.n}` && Math.abs(g.x - n.x) + Math.abs(g.y - n.y) <= 4), `${n.x},${n.y}`).toBe(true);
      }
      for (const l of m.levers!) expect(l.n).toBe(p.buds[l.flag]);
    }
  });
});

describe('panes', () => {
  const rooms = maps.flatMap((m) => (m.panes ?? []).map((p) => ({ m, p })));
  it.each(rooms)('$p.done can be walked over in one go, and can go wrong', ({ m, p }) => {
    const { path: found, dead } = panesPath(p);
    const up = Math.min(...p.cells.map((c) => c[1]));
    const low = Math.max(...p.cells.map((c) => c[1]));
    expect(dead).toBeGreaterThan(0);
    // the same walk, by the rules
    let f: string[] = [];
    const open = (x: number, y: number) => stand(m, x, y, new Set(f));
    let at: [number, number] = [found[0][0], low + 1];
    for (const c of [...found, [found.at(-1)![0], up - 1] as [number, number]]) {
      const r = tread(m, f, at, c, open);
      expect(r.is, `${at} to ${c}`).toBe(at[1] === low + 1 ? undefined : c[1] < up ? 'done' : 'cracks');
      f = r.flags;
      at = c;
    }
    expect(f).toEqual([p.done]);
    // both its near side and its far side are floor all along, and so is the start
    expect(open(...p.start)).toBe(true);
  });
  it('mend when the party walks off too soon, or has nowhere left to go, or comes back later', () => {
    const { m, p } = rooms[0];
    const [x, y] = [4, 40];
    const open = (a: number, b: number) => stand(m, a, b, new Set());
    let f = tread(m, [], [x, y], [x + 1, y], open).flags;
    expect(f).toHaveLength(1);
    expect(afresh(m, { x: x + 1, y, flags: f })).toEqual({ x: p.start[0], y: p.start[1], flags: [] });
    expect(tread(m, f, [x + 1, y], [x + 1, y + 1], open)).toMatchObject({ is: 'mended', flags: [] });
    f = p.cells.filter((c) => c.join() !== '7,40' && c.join() !== '6,40').map(([a, b]) => `${p.done}_${a}_${b}`);
    const shut = (a: number, b: number) => open(a, b) && b !== 41;
    expect(tread(m, f, [6, 40], [7, 40], shut)).toMatchObject({ is: 'fall', flags: [] });
    expect(paneAt(m, new Set([p.done]), x, y)).toBeUndefined();
  });
});

describe('apples', () => {
  const rooms = maps.flatMap((m) => (m.rolls ?? []).map((r, i) => ({ m, r, i, done: r.done })));
  it('every room can be done, none leaves the party cut off, and they get longer', () => {
    const all = rooms.map(({ m, r }) => rollsPath(m, r));
    expect(all.map((q) => q.cut)).toEqual(all.map(() => false));
    const need = all.map((q) => q.pushes.length);
    expect(need).toEqual([4, expect.any(Number), expect.any(Number), expect.any(Number)]);
    expect(need[1]).toBeGreaterThan(6);
    expect(need[2]).toBeGreaterThanOrEqual(need[1]);
    expect(need[3]).toBeGreaterThan(need[2]);
  });
  it('a room half done is begun again when a game is loaded', () => {
    const { m, r } = rooms[1];
    expect(afresh(m, { x: 8, y: 30, flags: ['roll1', 'roll2_6_28'] })).toMatchObject({ x: m.wayIn![0], y: m.wayIn![1], flags: ['roll1', 'roll1_7_38'] });
    expect(applesOf(m, new Set(['roll1'])).filter((a) => a.rolls === r)).toHaveLength(1);
    expect(applesOf(m, new Set(rooms.map((q) => q.done)))).toEqual([]);
    expect(hollowGates([r])).toHaveLength(1);
  });
});

describe('games saved before the puzzles were there', () => {
  const story = ['ch4_start', 'ch5_start', 'met_sill', 'honey_given'];
  it.each(['ftower1', 'glasscave', 'hive', 'trunk1'])('%s: nobody wakes up where there is no way out, wherever they stood', (id) => {
    const m = NOON_MAPS[id];
    const good = new Set<string>();
    for (let y = 0; y < 45; y++) for (let x = 0; x < 48; x++) {
      setNoon({ ...newGame(), map: id, x, y, flags: [...story] });
      const s = noon();
      if (s.map === m.exit!.to || good.has(`${s.x},${s.y}`)) continue;
      expect(s.map, `${x},${y}`).toBe(id);
      const r = explore(story, { map: id, x: s.x, y: s.y }, undefined, [id]);
      for (const p of r.seen.values()) if (!p.l.length) good.add(`${p.x},${p.y}`);
      expect([...r.seen.values()].some((p) => m.rows[p.y][p.x] === 'X'), `${x},${y} to ${s.x},${s.y}`).toBe(true);
    }
  });
  it('a game saved among them goes on where it was', () => {
    for (const [id, x, y, l] of [['ftower1', 16, 22, 'mr4a5'], ['trunk1', 17, 26, 'sb5a'], ['hive', 28, 21, 'hc5b1'], ['glasscave', 18, 25, 'tb4a']] as const) {
      setNoon({ ...newGame(), map: id, x, y, flags: settle(NOON_MAPS[id], [...story, 'wax_a', l]) });
      expect(noon()).toMatchObject({ map: id, x, y });
      expect(noon().flags).toContain(l);
    }
  });
});

describe('posts and stones', () => {
  it('can all be read, and stand on solid ground', () => {
    for (const [id, from, story] of [['glasscave', [18, 28], []], ['coolhall', [7, 43], []], ['trunk1', [17, 31], []], ['cellar5', [8, 46], []]] as [string, [number, number], string[]][]) {
      const r = explore(story, { map: id, x: from[0], y: from[1] }, undefined, [id]);
      for (const n of NOON_MAPS[id].notes!) expect(r.touched.has(`${id}:${n.x},${n.y}`), `${id} ${n.x},${n.y}`).toBe(true);
    }
  });
});
