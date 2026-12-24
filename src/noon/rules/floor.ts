/** What stands where on a map, and how people, foes and a tapped walk move over it: the same in both looks. No drawing. */
import { sfx } from '../../game/audio';
import type { Dir } from '../../data/maps';
import type { Cell } from '../../world/legend';
import { findPath } from '../../world/path';
import type { FoeSpot, NoonMap } from '../data/maps';
import { outclassed } from '../playing';
import { noon } from '../session';
import { cracked, filled, paneAt, roll, settle, tread, turn, type Rolls } from './puzzle';
import { has, set } from './state';

export type P = { x: number; y: number };
export const D: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const DIRS = Object.keys(D) as Dir[];
const BEHIND: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

export interface Mover extends P { dir: Dir }
interface Shown extends Mover { spr: { visible: boolean }; moving: boolean; next: number }
/** `rolls`: no person, but an apple of that room. `hideIf` is then the hollow it lies in. */
export interface Stander extends Shown { def: NoonMap['npcs'][number] & { rolls?: Rolls }; home: P }
export interface Prowler extends Shown { spot: FoeSpot; chasing: boolean; stunned: number }

/** What a look has to know for its map to be walked on. */
export interface Walked<N extends Stander, B extends Prowler> {
  map: NoonMap;
  me: Mover;
  band: Mover[];
  people: N[];
  beasts: B[];
  /** what is left of the walk under way */
  path: P[];
  cell(x: number, y: number): Cell | undefined;
  signAt(x: number, y: number): unknown;
}

/** From one tile towards another. */
export const toward = (from: P, to: P): Dir => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
};
/** Where it is always night, unless it no longer is. */
export const nightX = (m: NoonMap, flags: string[]) => (['stop4', 'ch10_done'].some((f) => flags.includes(f)) ? undefined : m.night?.x);

export class Floor<N extends Stander, B extends Prowler> {
  constructor(private w: Walked<N, B>) {}

  personAt = (x: number, y: number) => this.w.people.find((n) => n.spr.visible && n.x === x && n.y === y);
  beastAt = (x: number, y: number) => this.w.beasts.find((b) => b.spr.visible && b.x === x && b.y === y);
  /** A still foe takes up the tiles either side of it too. */
  stillAt = (x: number, y: number) => this.w.beasts.find((b) => b.spot.still && b.spr.visible && Math.abs(b.x - x) <= 1 && (b.y === y || b.y - 1 === y));
  thingAt = (x: number, y: number) => this.w.map.objects?.find((o) => o.x === x && o.y === y && !(o.emptyIf && has(noon(), o.emptyIf)));
  rideAt = (x: number, y: number) => this.w.map.rides?.find((r) => r.x === x && r.y === y);
  leverAt = (x: number, y: number) => this.w.map.levers?.find((l) => l.x === x && l.y === y);
  noteAt = (x: number, y: number) => this.w.map.notes?.find((n) => n.x === x && n.y === y);
  chestAt = (x: number, y: number) => this.w.map.chests.find((c) => c.x === x && c.y === y);
  warpAt = (x: number, y: number) => this.w.map.warps.find((w) => w.x === x && w.y === y && (!w.showIf || has(noon(), w.showIf)));
  open = (x: number, y: number) => {
    const c = this.w.cell(x, y);
    return !!c && !c.solid && !this.chestAt(x, y) && !this.thingAt(x, y) && !this.noteAt(x, y) && !this.stillAt(x, y);
  };
  walkable = (x: number, y: number) => this.open(x, y) && !this.personAt(x, y);
  usable = (x: number, y: number) => !!(this.personAt(x, y) || this.stillAt(x, y) || this.chestAt(x, y) || this.thingAt(x, y) || this.leverAt(x, y) || this.rideAt(x, y) || this.noteAt(x, y) || this.w.signAt(x, y));

  /** The tile the party looks at: over the counter, if there is one. */
  ahead(): P {
    const { me } = this.w;
    const [dx, dy] = D[me.dir];
    const far = this.w.cell(me.x + dx, me.y + dy)?.obj === 'counter' ? 2 : 1;
    return { x: me.x + dx * far, y: me.y + dy * far };
  }

  /** The walk to what was tapped, and what to use at its end. Null when nothing leads there. */
  way(tx: number, ty: number): { path: P[]; goal: P | null } | null {
    const { map, me } = this.w;
    const use = this.usable(tx, ty);
    const wall = (d: Dir) => this.w.cell(tx + D[d][0], ty + D[d][1])?.obj === 'counter';
    let goals: P[] = [{ x: tx, y: ty }];
    if (use || !this.walkable(tx, ty)) {
      // up to whatever was tapped; across the counter for a shopkeeper; any side of a big foe
      const still = this.stillAt(tx, ty);
      const round = still ? [-1, 0, 1].flatMap((i) => [{ x: still.x + i, y: still.y + 1 }, { x: still.x + i, y: still.y - 2 }]).concat([{ x: still.x - 2, y: still.y }, { x: still.x + 2, y: still.y }]) : DIRS.map((d) => ({ x: tx + D[d][0], y: ty + D[d][1] }));
      goals = [...round, ...DIRS.filter(wall).map((d) => ({ x: tx + D[d][0] * 2, y: ty + D[d][1] * 2 }))].filter((g) => this.walkable(g.x, g.y) || (g.x === me.x && g.y === me.y));
    }
    const around = (x: number, y: number) => this.walkable(x, y) && ((x === tx && y === ty) || !this.warpAt(x, y));
    // people who wander can be squeezed past, but only when there is no way round them
    const past = (x: number, y: number) => this.walkable(x, y) || (!!this.personAt(x, y)?.def.wander && this.open(x, y));
    // a pane bears one step: only straight ahead, or the one that was tapped, never a way of the walk's own choosing
    const thin = (x: number, y: number) => {
      if (!map.panes || !paneAt(map, { has: (f) => has(noon(), f) }, x, y) || (x === tx && y === ty)) return false;
      const between = (a: number, b: number, c: number) => (a - b) * (c - b) <= 0;
      return !((me.x === tx && x === tx && between(me.y, y, ty)) || (me.y === ty && y === ty && between(me.x, x, tx)));
    };
    // an apple is pushed from the side that the party has chosen: walk there first, then tap it
    const apple = !!this.personAt(tx, ty)?.def.rolls;
    for (const may of [around, this.walkable, past]) {
      const ok = (x: number, y: number) => may(x, y) && !thin(x, y);
      let best: P[] | null = null;
      for (const g of goals) {
        const p = findPath(me, g, ok, map.rows[0].length, map.rows.length, 6000);
        if (p && (!best || p.length < best.length)) best = p;
      }
      if (best) return { path: best, goal: use && !(apple && best.length) ? { x: tx, y: ty } : null };
    }
    return null;
  }

  /** Someone who strolls about: true when it is time to look another way, and `to` if they take a step there. */
  stroll(n: N, now: number): { to?: P } | null {
    if (!n.def.wander || !n.spr.visible || n.moving || now < n.next) return null;
    n.next = now + 1400 + Math.random() * 2600;
    n.dir = DIRS[Math.floor(Math.random() * 4)];
    const x = n.x + D[n.dir][0];
    const y = n.y + D[n.dir][1];
    const taken = [this.w.me, ...this.w.band, ...this.w.path].some((p) => p.x === x && p.y === y);
    return Math.abs(x - n.home.x) > 2 || Math.abs(y - n.home.y) > 2 || !this.walkable(x, y) || taken ? {} : { to: { x, y } };
  }

  /** What a foe on the map does now: catches sight of the party, runs into it, takes a step, or only turns. */
  prowl(b: B, now: number, meMoving: boolean): 'sees' | 'meets' | 'turns' | { to: P; ms: number } | null {
    if (b.spot.still || !b.spr.visible || b.moving || now < b.next || now < b.stunned) return null;
    const { map, me } = this.w;
    const dx = me.x - b.x;
    const dy = me.y - b.y;
    const far = Math.abs(dx) + Math.abs(dy);
    const facing = D[b.dir][0] * dx + D[b.dir][1] * dy > 0;
    const was = b.chasing;
    b.chasing = !outclassed(b.spot.troop) && (was ? far <= 6 : far <= 4 && (facing || far <= 1));
    if (b.chasing && !was) {
      // a moment to see it coming
      b.next = now + 420;
      return 'sees';
    }
    let tries: Dir[];
    if (b.chasing) {
      const h: Dir = dx > 0 ? 'right' : 'left';
      const v: Dir = dy > 0 ? 'down' : 'up';
      tries = Math.abs(dx) > Math.abs(dy) ? [h, ...(dy ? [v] : [])] : [v, ...(dx ? [h] : [])];
      b.next = now + 60;
    } else {
      tries = [DIRS[Math.floor(Math.random() * 4)]];
      b.next = now + 700 + Math.random() * 1500;
    }
    for (const d of tries) {
      const x = b.x + D[d][0];
      const y = b.y + D[d][1];
      b.dir = d;
      if (x === me.x && y === me.y) return b.chasing && !meMoving ? 'meets' : 'turns';
      const roam = (b.spot.roam ?? 2) + (b.chasing ? 4 : 0);
      if (Math.abs(x - b.spot.x) > roam || Math.abs(y - b.spot.y) > roam) continue;
      // never onto a door, a shadow that may vanish, or each other
      if (!this.walkable(x, y) || this.beastAt(x, y) || this.warpAt(x, y) || map.gates?.some((g) => g.x === x && g.y === y) || map.rows[y][x] === 'X') continue;
      return { to: { x, y }, ms: b.chasing ? 255 : 385 };
    }
    return 'turns';
  }

  /** The door or way out the party stands on. */
  leaves(): { to: string; x: number; y: number; dir: Dir } | null {
    const { map, me } = this.w;
    const w = this.warpAt(me.x, me.y);
    if (w) return { to: w.to, x: w.tx, y: w.ty, dir: w.dir ?? me.dir };
    return map.rows[me.y][me.x] === 'X' && map.exit ? { to: map.exit.to, x: map.exit.tx, y: map.exit.ty, dir: 'down' } : null;
  }
  /** The scene that waits on the tile the party stands on. */
  trigger() {
    const st = noon();
    const { map, me } = this.w;
    return map.triggers.find((q) => q.x === me.x && q.y === me.y && (!q.unless || !has(st, q.unless)) && (!q.if || has(st, q.if)));
  }
  /** Which battleground belongs to where the party stands. */
  bg(): NonNullable<NoonMap['bg']> {
    const m = this.w.map;
    const line = nightX(m, noon().flags);
    if (line !== undefined && this.w.me.x >= line) return 'night';
    return m.bg ?? (m.sea ? 'sea' : m.kind === 'cave' || m.kind === 'tower' ? m.kind : 'coast');
  }
  /** A step from one tile to the next, over panes. Where the party is put back, if it had nowhere left to go. */
  tread(from: P): { is?: 'cracks' | 'done' | 'fall' | 'mended'; tell?: string; back?: P } {
    const { map, me } = this.w;
    if (!map.panes) return {};
    const st = noon();
    const r = tread(map, st.flags, [from.x, from.y], [me.x, me.y], this.walkable);
    st.flags = r.flags;
    if (r.is) sfx(({ cracks: 'step', done: 'chest', fall: 'hit', mended: 'door' } as const)[r.is]);
    const tell = { cracks: undefined, done: 'Every pane has been walked on. The floor sets hard.', fall: 'There is no pane left to step on. Back to the start.', mended: 'Some panes were missed. New ones slide into place.' };
    return { is: r.is, tell: r.is && tell[r.is], back: r.is === 'fall' ? { x: r.room!.start[0], y: r.room!.start[1] } : undefined };
  }
  /** How a pane looks just now, by its room's flags. */
  pane(p: NonNullable<NoonMap['panes']>[number], x: number, y: number): 'whole' | 'gone' | 'set' {
    const on = { has: (f: string) => has(noon(), f) };
    return on.has(p.done) ? 'set' : cracked(p, on, x, y) ? 'gone' : 'whole';
  }
  /** Pushes an apple the way the party faces. False when it won't move. `lands`: call once it has come to rest. */
  shove(n: N): { ms: number; lands: () => string | undefined } | false {
    const st = noon();
    const r = n.def.rolls!;
    const { map, me } = this.w;
    const free = (x: number, y: number) => (map.rows[y]?.[x] === '.' || map.rows[y]?.[x] === ' ') && this.walkable(x, y);
    const { to: [x, y], into } = roll(r, { has: (f) => has(st, f) }, [n.x, n.y], D[me.dir], free);
    const far = Math.abs(x - n.x) + Math.abs(y - n.y);
    if (!far) return false;
    Object.assign(n, { x, y });
    return {
      ms: 90 + far * 85,
      lands: () => {
        sfx(into ? 'chest' : 'hit');
        if (!into) return undefined;
        set(st, into);
        n.def.hideIf = into;
        if (!filled(r, { has: (f) => has(st, f) })) return undefined;
        set(st, r.done);
        return 'The way across is full.';
      },
    };
  }
  /** The rope of a room of apples: all of them back where they were. */
  rewind(flag: string): string {
    const st = noon();
    const r = this.w.map.rolls!.find((q) => q.reset === flag)!;
    if (has(st, r.done)) return 'Nothing is left to put back.';
    for (const [x, y] of r.hollows) set(st, `${r.done}_${x}_${y}`, false);
    for (const n of this.w.people) if (n.def.rolls === r) {
      Object.assign(n, n.home);
      n.def.hideIf = undefined;
    }
    sfx('door');
    return 'The apples are hauled back to where they were.';
  }
  /** Turns whoever is spoken to towards the party. */
  greet(n: N) {
    n.dir = BEHIND[this.w.me.dir];
  }
}

/** A pull on a lever, or on whatever else a puzzle has. What to say about it, if anything. */
export function pull(m: NoonMap, flag: string): string | undefined {
  const st = noon();
  const r = turn(m, st.flags, flag);
  st.flags = r.flags;
  sfx(r.is === 'done' ? 'chest' : r.is === 'wrong' ? 'bump' : 'door');
  return r.is === 'wrong' ? 'All of them go quiet.' : r.tell;
}
/** The party has come onto a map: its puzzles stand as its levers say. */
export function comeIn(m: NoonMap) {
  if (m.puzzles || m.panes || m.rolls) noon().flags = settle(m, noon().flags);
}
