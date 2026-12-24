/**
 * The puzzles of the dungeon floors that are more than a lever and a gate: what a pull does, and the flags that follow from it.
 * Pure. A map names its puzzles (`puzzles`, `panes`, `apples`); what they open are ordinary `gates` over the flags set here.
 */
import type { Lever, NoonMap } from '../data/maps';

type XY = [number, number];
export type Puzzle =
  /** light from a slit in the wall at x, y, turned by every mirror on the map; each tile it falls on sets `<id>_<x>_<y>` */
  | { kind: 'beam'; id: string; x: number; y: number; dir: XY }
  /** these have to be sounded in this order; a wrong one hushes them all */
  | { kind: 'order'; done: string; order: string[]; by?: string; tell: string }
  /** each turns itself over, and those named with it; all lit opens the way */
  | { kind: 'lamps'; done: string; near: Record<string, string[]>; by?: string; tell: string }
  /** open buds add up to a level, which sets `<id>_<level>` */
  | { kind: 'sum'; id: string; buds: Record<string, number> };
/** A floor of thin panes, each of which breaks once it is stepped off. Every one of them has to be walked on in one go. */
export interface Panes { done: string; cells: XY[]; start: XY }
/** Hollows in the floor, and the apples that roll until something stops them and fill a hollow they come to. `reset`: a lever that puts them back. */
export interface Rolls { done: string; hollows: XY[]; apples: XY[]; reset: string }

const cellFlag = (id: string, x: number, y: number) => `${id}_${x}_${y}`;
const mirrorsOf = (m: Pick<NoonMap, 'levers'>) => (m.levers ?? []).filter((l) => l.as === 'mirror');
/** Whether a mirror stands like a \, not like a /. */
const tipped = (l: Lever, on: { has(f: string): boolean }) => on.has(l.flag) !== !!l.over;
const bounce = ([dx, dy]: XY, over: boolean): XY => (over ? [dy, dx] : [-dy || 0, -dx || 0]);
const clear = (rows: string[], x: number, y: number) => rows[y]?.[x] === ' ' || rows[y]?.[x] === '.';

type BeamMap = Pick<NoonMap, 'rows' | 'levers'>;
type Beam = Extract<Puzzle, { kind: 'beam' }>;
/** The tiles a beam falls on, in order. */
export function shine(m: BeamMap, b: Beam, on: Set<string>): XY[] {
  const mirrors = new Map(mirrorsOf(m).map((l) => [`${l.x},${l.y}`, tipped(l, on)]));
  const out: XY[] = [];
  const seen = new Set<string>();
  let [x, y, d] = [b.x, b.y, b.dir];
  for (;;) {
    x += d[0];
    y += d[1];
    const mirror = mirrors.get(`${x},${y}`);
    if (mirror !== undefined) d = bounce(d, mirror);
    else if (!clear(m.rows, x, y)) return out;
    else out.push([x, y]);
    const k = `${x},${y},${d}`;
    if (seen.has(k)) return out;
    seen.add(k);
  }
}
/** Every tile that beam could fall on, however the mirrors stand: `gates` over the gaps, and the flag for each tile. */
export function beamTiles(m: BeamMap, beams: Beam[]) {
  const mirrors = new Set(mirrorsOf(m).map((l) => `${l.x},${l.y}`));
  const lit = beams.flatMap((b) => {
    const todo: [number, number, XY][] = [[b.x, b.y, b.dir]];
    const seen = new Set<string>();
    const tiles = new Map<string, { x: number; y: number; flag: string }>();
    while (todo.length) {
      const [x0, y0, d] = todo.pop()!;
      const [x, y] = [x0 + d[0], y0 + d[1]];
      const mirror = mirrors.has(`${x},${y}`);
      if (seen.has(`${x},${y},${d}`) || (!mirror && !clear(m.rows, x, y))) continue;
      seen.add(`${x},${y},${d}`);
      if (mirror) todo.push([x, y, bounce(d, true)], [x, y, bounce(d, false)]);
      else {
        tiles.set(`${x},${y}`, { x, y, flag: cellFlag(b.id, x, y) });
        todo.push([x, y, d]);
      }
    }
    return [...tiles.values()];
  });
  return { lit, gates: lit.filter((t) => m.rows[t.y][t.x] === ' ').map((t) => ({ ...t, to: '.' })) };
}

/** The flags as they should be on this map: what follows from its levers is worked out again, and whatever was half done is undone. */
export function settle(m: NoonMap, flags: string[]): string[] {
  const on = new Set(flags);
  const drop = (id: string) => on.forEach((f) => f.startsWith(`${id}_`) && on.delete(f));
  for (const p of m.puzzles ?? []) {
    if (p.kind === 'beam') {
      drop(p.id);
      for (const [x, y] of shine(m, p, on)) on.add(cellFlag(p.id, x, y));
    } else if (p.kind === 'sum') {
      drop(p.id);
      on.add(`${p.id}_${level(p.buds, on)}`);
    } else {
      if (p.by && on.has(p.by)) on.add(p.done);
      if (on.has(p.done)) for (const f of p.kind === 'order' ? p.order : Object.keys(p.near)) on.add(f);
    }
  }
  for (const p of m.panes ?? []) drop(p.done);
  for (const r of m.rolls ?? []) {
    drop(r.done);
    if (on.has(r.done)) r.hollows.forEach(([x, y]) => on.add(cellFlag(r.done, x, y)));
  }
  return [...on];
}
export const level = (buds: Record<string, number>, on: { has(f: string): boolean }) => Object.entries(buds).reduce((n, [f, k]) => n + (on.has(f) ? k : 0), 0);

/** A pull: the flags after it, what to say about it, and whether that was the last of it (`done`) or a mistake (`wrong`). */
export function turn(m: NoonMap, flags: string[], flag: string): { flags: string[]; tell?: string; is?: 'done' | 'wrong' } {
  const on = new Set(flags);
  const flip = (f: string) => on.delete(f) || on.add(f);
  const p = m.puzzles?.find((q) => (q.kind === 'order' ? q.order.includes(flag) : q.kind === 'lamps' ? flag in q.near : q.kind === 'sum' && flag in q.buds));
  if (p?.kind === 'order' || p?.kind === 'lamps') {
    if (on.has(p.done)) return { flags };
    let is: 'done' | 'wrong' | undefined;
    if (p.kind === 'order') {
      if (on.has(flag)) return { flags };
      if (p.order.find((f) => !on.has(f)) !== flag) {
        is = 'wrong';
        for (const f of p.order) on.delete(f);
      }
      if (is !== 'wrong' || flag === p.order[0]) on.add(flag);
      if (on.has(p.order.at(-1)!)) is = 'done';
    } else {
      for (const f of [flag, ...p.near[flag]]) flip(f);
      if (Object.keys(p.near).every((f) => on.has(f))) is = 'done';
    }
    if (is === 'done') on.add(p.done);
    return { flags: [...on], is, tell: is === 'done' ? p.tell : undefined };
  }
  flip(flag);
  return { flags: settle(m, [...on]), tell: p?.kind === 'sum' ? `The sap stands at ${level(p.buds, on)}.` : undefined };
}

export const paneAt = (m: NoonMap, on: { has(f: string): boolean }, x: number, y: number) => m.panes?.find((p) => !on.has(p.done) && p.cells.some(([a, b]) => a === x && b === y));
export const cracked = (p: Panes, on: { has(f: string): boolean }, x: number, y: number) => on.has(cellFlag(p.done, x, y));
/**
 * One step from tile to tile, for floors of panes. `done`: every pane was walked on. `fall`: nowhere left to step. `mended`:
 * the party walked off with some of them unbroken, and they are whole again.
 */
export function tread(m: NoonMap, flags: string[], from: XY, to: XY, open: (x: number, y: number) => boolean): { flags: string[]; is?: 'cracks' | 'done' | 'fall' | 'mended'; room?: Panes } {
  const on = new Set(flags);
  const p = paneAt(m, on, ...from);
  if (!p) return { flags };
  on.add(cellFlag(p.done, ...from));
  const mend = () => p.cells.forEach(([x, y]) => on.delete(cellFlag(p.done, x, y)));
  const left = p.cells.filter(([x, y]) => !cracked(p, on, x, y));
  let is: 'cracks' | 'done' | 'fall' | 'mended' = 'cracks';
  if (paneAt(m, on, ...to) !== p) {
    is = left.length ? 'mended' : 'done';
    mend();
    if (is === 'done') on.add(p.done);
  } else if (![[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => open(to[0] + dx, to[1] + dy) && !cracked(p, on, to[0] + dx, to[1] + dy))) {
    is = 'fall';
    mend();
  }
  return { flags: [...on], is, room: p };
}

/** Where an apple comes to rest when it is pushed that way, and whether it drops into a hollow there. */
export function roll(r: Rolls, on: { has(f: string): boolean }, from: XY, [dx, dy]: XY, free: (x: number, y: number) => boolean): { to: XY; into?: string } {
  let [x, y] = from;
  for (;;) {
    const [nx, ny] = [x + dx, y + dy];
    if (r.hollows.some(([a, b]) => a === nx && b === ny) && !on.has(cellFlag(r.done, nx, ny))) return { to: [nx, ny], into: cellFlag(r.done, nx, ny) };
    if (!free(nx, ny)) return { to: [x, y] };
    [x, y] = [nx, ny];
  }
}
export const filled = (r: Rolls, on: { has(f: string): boolean }) => r.hollows.every(([x, y]) => on.has(cellFlag(r.done, x, y)));
/** The apples of rooms that aren't done yet, as people are put on a map: solid, and used by walking up to them. */
export const applesOf = (m: NoonMap, on: { has(f: string): boolean }) => (m.rolls ?? []).filter((r) => !on.has(r.done)).flatMap((rolls) => rolls.apples.map(([x, y], i) => ({ id: `${rolls.done}_apple${i}`, x, y, look: 'nw_apple', dir: 'down' as const, talk: '', rolls })));
/** Whether these flags are of a game saved here before the map had its mirrors or its buds: those leave a mark as soon as the party comes in. */
export const strange = (m: NoonMap, flags: string[]) => !!m.puzzles?.some((p) => 'id' in p && !flags.some((f) => f.startsWith(`${p.id}_`)));
/** Where a loaded game goes on: a floor half crossed or a room half solved is begun again from its near side. */
export function afresh(m: NoonMap, st: { x: number; y: number; flags: string[] }) {
  const flags = settle(m, st.flags);
  const pane = paneAt(m, new Set(flags), st.x, st.y);
  const [x, y] = pane ? pane.start : m.rolls?.some((r) => !flags.includes(r.done)) ? m.wayIn! : [st.x, st.y];
  return { x, y, flags };
}
/** Hollows as gates: ground once an apple lies in them. */
export const hollowGates = (rolls: Rolls[]) => rolls.flatMap((r) => r.hollows.map(([x, y]) => ({ x, y, flag: cellFlag(r.done, x, y), to: '.' })));

/** How the pieces of a map's puzzles are drawn just now: what stands on a tile, or lies on it. Each look has its own picture for each name. */
export function pieces(m: NoonMap, flags: string[]): Map<string, { base?: string; obj?: string; solid?: boolean }> {
  const on = new Set(flags);
  const out = new Map<string, { base?: string; obj?: string; solid?: boolean }>();
  for (const t of m.lit ?? []) if (on.has(t.flag)) out.set(`${t.x},${t.y}`, { base: m.span });
  for (const l of m.levers ?? []) {
    const lit = on.has(l.flag) ? 'On' : '';
    if (l.as) out.set(`${l.x},${l.y}`, { obj: l.as === 'mirror' ? `turner${tipped(l, on) ? 'B' : 'A'}` : l.as === 'rope' ? 'rope' : `${l.as}${l.n ?? ''}${lit}` });
  }
  for (const p of m.puzzles ?? []) if (p.kind === 'beam') out.set(`${p.x},${p.y}`, { obj: 'slit' });
  for (const n of m.notes ?? []) out.set(`${n.x},${n.y}`, { obj: n.n ? `post${n.n}` : 'tablet' });
  // the panes themselves are laid over the drop by whoever walks on them
  for (const p of m.panes ?? []) for (const [x, y] of p.cells) out.set(`${x},${y}`, { base: 'gap' });
  return out;
}
