/** Answers to The Long Noon's puzzles, found by trying everything. For the tests, and for the browser checks that play a chapter. SPOILERS. */
import type { NoonMap } from '../src/noon/data/maps';
import { filled, roll, settle, turn, type Panes, type Puzzle, type Rolls } from '../src/noon/rules/puzzle';
import { stand } from './noonwalk';

export type XY = [number, number];
const D: XY[] = [[0, 1], [0, -1], [1, 0], [-1, 0]];

/** Which lamps to touch, the fewest there can be. */
export function lampsPath(m: NoonMap, p: Extract<Puzzle, { kind: 'lamps' }>, from: string[] = []): string[] {
  const all = Object.keys(p.near);
  const seen = new Map<string, string[]>([[from.join(), []]]);
  const todo = [from];
  for (const f of todo) for (const l of all) {
    const r = turn(m, f, l);
    const path = [...seen.get(f.join())!, l];
    if (r.is === 'done') return path;
    const n = r.flags.sort();
    if (seen.has(n.join())) continue;
    seen.set(n.join(), path);
    todo.push(n);
  }
  throw new Error(`${p.done} can't be lit`);
}

/** A walk over every pane, from the near side to the far one, and how many ways there are to get it wrong. */
export function panesPath(p: Panes): { path: XY[]; dead: number } {
  const on = new Set(p.cells.map((c) => c.join()));
  const up = Math.min(...p.cells.map((c) => c[1]));
  const low = Math.max(...p.cells.map((c) => c[1]));
  let found: XY[] | undefined;
  let dead = 0;
  const path: XY[] = [];
  const go = (x: number, y: number) => {
    if (found) return;
    on.delete(`${x},${y}`);
    path.push([x, y]);
    if (!on.size && y === up) found = [...path];
    const next = D.map(([a, b]): XY => [x + a, y + b]).filter((c) => on.has(c.join()));
    if (!next.length && on.size) dead++;
    for (const c of next) go(...c);
    path.pop();
    on.add(`${x},${y}`);
  };
  for (const [x, y] of p.cells) if (y === low) go(x, y);
  if (!found) throw new Error(`${p.done} can't be crossed`);
  return { path: found, dead };
}

/** The fewest pushes that fill a room's hollows (where to stand, which apple to push), and whether the rope was ever out of reach. */
export function rollsPath(m: NoonMap, r: Rolls): { pushes: { at: XY; apple: XY }[]; cut: boolean } {
  const rope = m.levers!.find((l) => l.flag === r.reset)!;
  const from: XY = [rope.x - 1, rope.y];
  const before = settle(m, m.rolls!.slice(0, m.rolls!.indexOf(r)).map((q) => q.done));
  type S = { apples: string[]; in: string[]; at: XY; pushes: { at: XY; apple: XY }[] };
  const todo: S[] = [{ apples: r.apples.map((a) => a.join()), in: [], at: from, pushes: [] }];
  const seen = new Set<string>();
  let best: S['pushes'] | undefined;
  let cut = false;
  for (const s of todo) {
    const f = new Set([...before, ...s.in]);
    const free = (x: number, y: number) => stand(m, x, y, f) && !s.apples.includes(`${x},${y}`);
    const near = new Set([s.at.join()]);
    for (const k of near) for (const [a, b] of D) {
      const [x, y] = k.split(',').map(Number);
      if (Math.abs(y + b - rope.y) < 12 && free(x + a, y + b)) near.add(`${x + a},${y + b}`);
    }
    const k = `${s.apples.join(' ')}|${s.in.join(' ')}|${[...near].sort()[0]}`;
    if (seen.has(k)) continue;
    seen.add(k);
    if (!near.has(from.join())) cut = true;
    if (filled(r, f)) {
      best ??= s.pushes;
      continue;
    }
    for (const a of s.apples) for (const [dx, dy] of D) {
      const [x, y] = a.split(',').map(Number);
      const at: XY = [x - dx, y - dy];
      if (!near.has(at.join())) continue;
      const go = roll(r, f, [x, y], [dx, dy], (p, q) => '. '.includes(m.rows[q][p]) && free(p, q));
      if (go.to.join() === a) continue;
      todo.push({ apples: s.apples.map((q) => (q === a ? (go.into ? '' : go.to.join()) : q)).filter(Boolean).sort(), in: go.into ? [...s.in, go.into].sort() : s.in, at, pushes: [...s.pushes, { at, apple: [x, y] }] });
    }
  }
  if (!best) throw new Error(`${r.done} can't be filled`);
  return { pushes: best, cut };
}
