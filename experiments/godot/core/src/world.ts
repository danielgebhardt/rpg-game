/**
 * Exploring, without a screen: a port of src/game/scenes/WorldScene.ts. Grid movement, tap-to-walk, the trail of
 * followers, wandering NPCs, the ship, chests, signs, triggers, encounters, arrival scenes, and the Ctx that story
 * scripts talk to. One World per map entered; a warp makes the next one, and the old one's scripts fall silent.
 */
import { ITEMS } from '../../../../src/data/items';
import { MAPS, arrivalScript, type Dir, type MapDef, type NpcDef } from '../../../../src/data/maps';
import { areaExits, areaName, cellAt, exitGroups, fillerFor, type AreaExit, type Cell, type ExitDir, type ExitGroup } from '../../../../src/world/legend';
import { mapBodies } from '../../../../src/world/body';
import { findPath } from '../../../../src/world/path';
import { playMusic, sfx as play } from '../../../../src/game/audio';
import { SCRIPTS, type Ctx } from '../../../../src/game/scripts';
import { game } from '../../../../src/game/session';
import { addItem, autosave, hasFlag, healAll, setFlag } from '../../../../src/game/state';
import { markVisited } from '../../../../src/game/teleport';
import { nightMusic, nightRedirect, nightTide, nightTroop, nightWash } from '../../../../src/game/night';
import { after, clock, emit, lag, request, sleep } from './channel';
import { Fight } from './fight';
import { lookId, speakerLook } from './looks';
import { partyKey, partyView } from './party';
import { S } from './session';

export const STEP_MS = 165;
const DIRS: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const ALL = ['up', 'down', 'left', 'right'] as Dir[];
const WAY: Record<ExitDir, string> = { up: 'north', down: 'south', left: 'west', right: 'east' };
const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

interface Walker {
  k: string;
  x: number;
  y: number;
  dir: Dir;
}
interface Npc extends Walker {
  def: NpcDef;
  homeX: number;
  homeY: number;
  nextWander: number;
  moving: boolean;
  visible: boolean;
  body?: { x: number; y: number }[];
}
type Pt = { x: number; y: number };

export const sfx = (name: string) => {
  play(name as Parameters<typeof play>[0]);
  emit({ t: 'sfx', name });
};
const never = new Promise<never>(() => {});
const toward = (dx: number, dy: number): Dir => (dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up');

export interface Enter {
  intro?: boolean;
  then?: string;
}

export class World {
  map: MapDef;
  /** the rules' view of the map */
  cells: Cell[][] = [];
  /** what is drawn: base and object names, row by row */
  private base: string[] = [];
  private obj: string[] = [];
  private solid: string[] = [];
  private W: number;
  private H: number;
  player!: Walker;
  private followers: Walker[] = [];
  private trail: { x: number; y: number; dir: Dir }[] = [];
  npcs: Npc[] = [];
  private exits: ExitGroup[] = [];
  private areas: AreaExit[] = [];
  private signs = new Map<string, AreaExit>();
  moving = false;
  private endStep: (() => void) | null = null;
  path: Pt[] = [];
  private pathGoal: Pt | null = null;
  /** whoever the tap was on: they may have walked on by the time the party gets there */
  private chase: Npc | null = null;
  /** when somebody first stood in a gap with no way round (0: nobody does) */
  private stuck = 0;
  private shoreGoal: Pt | null = null;
  private marked = false;
  private hold: Dir | null = null;
  /** a script, a warp or a battle has the floor */
  private locked = 0;
  /** dialogue is up */
  private talking = 0;
  private dead = false;
  private encCounter = 14 + Math.floor(Math.random() * 16);
  private hud = '';
  private walkerKey = '';
  private ship = false;

  constructor(enter: Enter = {}) {
    S.world = this;
    const st = game();
    this.map = MAPS[st.map];
    this.W = this.map.rows[0].length;
    this.H = this.map.rows.length;
    this.build();
    markVisited(st, this.map);
    playMusic(this.aboard() ? 'sea' : nightMusic(st, this.map));
    this.hud = partyKey();
    this.walkerKey = JSON.stringify(this.walkers());
    emit({ t: 'map', map: this.view(), ...(enter.intro ? { intro: true } : {}) });
    const shown = request<null>({ t: 'fade', out: false, ms: 300 });
    let script: string | null = 'intro';
    if (!enter.intro) {
      autosave(st);
      script = enter.then ?? arrivalScript(this.map, st.flags);
    }
    if (script) {
      this.locked++;
      void shown.then(() => {
        this.locked--;
        if (!this.dead) void this.runScript(script!);
      });
    }
  }

  get busy() {
    return this.locked > 0 || this.talking > 0 || S.menu || !!S.fight;
  }
  kill() {
    this.dead = true;
  }

  // ------------------------------------------------------------------ the map

  private build() {
    const st = game();
    const m = this.map;
    const flags = new Set(st.flags);
    for (let y = 0; y < this.H; y++) this.cells.push(Array.from({ length: this.W }, (_, x) => cellAt(m, x, y, flags)));
    this.areas = areaExits(m, flags);
    this.exits = [...exitGroups(m, flags), ...this.areas];
    for (const a of this.areas)
      if (a.sign) {
        this.cells[a.sign.y][a.sign.x].obj = 'sign';
        this.signs.set(`${a.sign.x},${a.sign.y}`, a);
      }
    for (const o of m.objects ?? []) if (o.emptyIf && o.emptyTile && hasFlag(st, o.emptyIf)) this.cells[o.y][o.x].obj = o.emptyTile;
    for (const row of this.cells)
      for (const c of row) {
        this.base.push(c.base);
        this.obj.push(c.obj ?? '');
        this.solid.push(c.solid ? '1' : '0');
      }
    // the floor runs on through the wall beyond an 'X' gap (only to look at: it stays solid)
    for (const g of this.exits)
      for (const c of g.cells) {
        if (m.rows[c.y][c.x] !== 'X') continue;
        const [dx, dy] = DIRS[g.dir];
        for (let x = c.x + dx, y = c.y + dy; x >= 0 && y >= 0 && x < this.W && y < this.H; x += dx, y += dy) this.base[y * this.W + x] = this.cells[c.y][c.x].base;
      }
    const bodies = mapBodies(m, MAPS);
    this.npcs = m.npcs.map((def) => ({ k: `n:${def.id}`, x: def.x, y: def.y, dir: def.dir ?? 'down', def, homeX: def.x, homeY: def.y, nextWander: clock() + 1000 + Math.random() * 2000, moving: false, visible: this.shows(def), body: bodies.get(def.id) }));
    this.player = { k: 'p0', x: st.x, y: st.y, dir: st.dir };
    this.ship = m.kind === 'world' && !!st.ship;
    if (!this.ship) st.sailing = false;
    this.lineUp();
  }

  view() {
    const st = game();
    const m = this.map;
    return {
      id: m.id ?? st.map,
      name: m.name,
      kind: m.kind,
      theme: m.theme ?? '',
      w: this.W,
      h: this.H,
      dark: !!m.dark,
      night: nightWash(st, m),
      bg: this.bg(),
      music: nightMusic(st, m),
      rows: m.rows,
      base: this.base,
      obj: this.obj,
      solid: this.solid.join(''),
      chests: m.chests.map((c) => ({ id: c.id, x: c.x, y: c.y, open: hasFlag(st, 'chest:' + c.id) })),
      gates: (m.gates ?? []).map((g) => ({ x: g.x, y: g.y })),
      npcs: this.npcViews(),
      walkers: this.walkers(),
      exits: this.exits.map((g) => {
        const a = this.areas.find((x) => x === g);
        return a ? { dir: a.dir, cells: a.cells, to: a.to, label: this.beyond(a), ...(a.sign ? { sign: a.sign } : {}) } : { dir: g.dir, cells: g.cells, ...(m.exit ? { to: m.exit.to } : {}) };
      }),
      warps: m.warps.filter((w) => !w.showIf || hasFlag(st, w.showIf)).map((w) => ({ x: w.x, y: w.y, to: w.to })),
      filler: fillerFor(m.kind, m.theme),
      ...(this.ship ? { ship: { ...st.ship } } : {}),
      party: partyView(),
      title: m.kind === 'world' ? '' : m.name,
    };
  }

  npcViews() {
    return this.npcs.map((n) => {
      const look = lookId(n.def.look);
      return {
        id: n.def.id,
        k: n.k,
        x: n.x,
        y: n.y,
        dir: n.dir,
        look,
        ...(typeof n.def.look === 'string' ? {} : { looks: n.def.look }),
        ...(look.startsWith('mon:') ? { mon: look.slice(4) } : {}),
        visible: n.visible,
        ...(n.body ? { body: n.body } : {}),
      };
    });
  }

  private walkers() {
    const visible = !this.aboard();
    const look = game().party.map((h) => h.id);
    return [this.player, ...this.followers].map((w, i) => ({ k: w.k, look: look[i], x: w.x, y: w.y, dir: w.dir, visible }));
  }

  private beyond(a: AreaExit) {
    return areaName(MAPS[nightRedirect(game(), a.to)]);
  }

  private bg() {
    const { x, y } = this.player;
    return this.map.zones?.find((z) => z.battleBg && x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1)?.battleBg ?? this.map.battleBg;
  }

  /** Tell Godot about tiles that no longer look as they did. */
  private showCells(at: Pt[], obj?: string) {
    const cells = at.flatMap(({ x, y }) => {
      const i = y * this.W + x;
      const c = this.cells[y][x];
      const o = obj ?? c.obj ?? '';
      if (this.base[i] === c.base && this.obj[i] === o && this.solid[i] === (c.solid ? '1' : '0')) return [];
      this.base[i] = c.base;
      this.obj[i] = o;
      this.solid[i] = c.solid ? '1' : '0';
      return [{ x, y, base: c.base, obj: o, solid: c.solid }];
    });
    if (cells.length) emit({ t: 'cells', cells });
  }

  private shows = (d: NpcDef) => (!d.showIf || hasFlag(game(), d.showIf)) && (!d.hideIf || !hasFlag(game(), d.hideIf));

  /** Gates, people and the party after a script changed something. */
  refresh() {
    if (this.dead) return;
    const flags = new Set(game().flags);
    const gates = this.map.gates ?? [];
    for (const g of gates) this.cells[g.y][g.x] = cellAt(this.map, g.x, g.y, flags);
    this.showCells(gates);
    let changed = false;
    for (const n of this.npcs) {
      const v = this.shows(n.def);
      if (v !== n.visible) changed = true;
      n.visible = v;
    }
    if (changed) emit({ t: 'npcs', npcs: this.npcViews() });
    // a script may have just lent the ship, or moved it (chapter 7's island)
    const st = game();
    const ship = this.map.kind === 'world' && !!st.ship;
    if (ship && !st.sailing) emit({ t: 'move', who: [{ k: 'ship', x: st.ship!.x, y: st.ship!.y, dir: 'right' }], ms: 0 });
    this.ship = ship;
    this.refreshParty();
  }

  /** Followers stand in the trail, or on the leader. */
  private lineUp() {
    const n = Math.min(game().party.length, 4) - 1;
    this.followers = Array.from({ length: n }, (_, i) => {
      const p = this.trail[i] ?? { x: this.player.x, y: this.player.y, dir: this.player.dir };
      return { k: `p${i + 1}`, x: p.x, y: p.y, dir: p.dir };
    });
  }

  refreshParty() {
    if (this.dead) return;
    this.lineUp();
    this.showWalkers();
    this.syncHud();
  }

  private showWalkers() {
    const who = this.walkers();
    const key = JSON.stringify(who.map((w) => [w.k, w.look, w.visible]));
    if (key === this.walkerKey) return;
    this.walkerKey = key;
    emit({ t: 'walkers', who });
  }

  syncHud() {
    if (S.fight) return;
    const k = partyKey();
    if (k === this.hud) return;
    this.hud = k;
    emit({ t: 'party', party: partyView() });
  }

  // ------------------------------------------------------------------ what is where

  private aboard() {
    return this.map.kind === 'world' && !!game().sailing && this.ship;
  }
  private isSea(x: number, y: number) {
    const c = this.cells[y]?.[x];
    return !!c && c.base === 'water' && !c.obj;
  }
  private shipAt(x: number, y: number) {
    const s = game().ship;
    return this.ship && !!s && s.x === x && s.y === y;
  }
  private npcAt(x: number, y: number) {
    return this.npcs.find((n) => n.visible && n.x === x && n.y === y) ?? this.npcs.find((n) => this.fills(n, x, y));
  }
  /** Does a big monster cover this tile? (Not if the party already stands in it, so that it can walk out.) */
  private fills(n: Npc, x: number, y: number) {
    if (!n.body || !n.visible || n.x !== n.def.x || n.y !== n.def.y) return false;
    const on = (px: number, py: number) => n.body!.some((c) => c.x === px && c.y === py);
    return on(x, y) && !on(this.player.x, this.player.y);
  }
  private warpAt(x: number, y: number) {
    return this.map.warps.find((w) => w.x === x && w.y === y && (!w.showIf || hasFlag(game(), w.showIf)));
  }
  private chestAt(x: number, y: number) {
    return this.map.chests.find((c) => c.x === x && c.y === y);
  }
  private blocked(x: number, y: number) {
    if (this.aboard()) return !this.isSea(x, y) && (this.cells[y]?.[x]?.solid ?? true);
    if (this.shipAt(x, y)) return false;
    const c = this.cells[y]?.[x];
    return !c || c.solid || !!this.chestAt(x, y) || !!this.npcAt(x, y);
  }
  /** Walkable for pathfinding: ignores wandering NPCs (they move), avoids still ones. */
  passable = (x: number, y: number) => {
    if (this.aboard()) return this.isSea(x, y);
    if (this.shipAt(x, y)) return true;
    const c = this.cells[y]?.[x];
    if (!c || c.solid || this.chestAt(x, y)) return false;
    const n = this.npcAt(x, y);
    return !n || !!n.def.wander;
  };
  private interactableAt(x: number, y: number) {
    return !!(this.npcAt(x, y) || this.chestAt(x, y) || this.map.objects?.some((o) => o.x === x && o.y === y) || this.signs.has(`${x},${y}`) || this.cells[y]?.[x]?.obj === 'counter');
  }

  // ------------------------------------------------------------------ input

  private mark(p: Pt | null) {
    if (p) emit({ t: 'path', x: p.x, y: p.y });
    else if (this.marked) emit({ t: 'path' });
    this.marked = !!p;
  }
  private halt() {
    this.path = [];
    this.pathGoal = null;
    this.shoreGoal = null;
    this.mark(null);
  }

  setHold(dir: Dir | null) {
    this.hold = dir && DIRS[dir] ? dir : null;
    if (this.hold && !this.busy) this.halt();
  }

  /** Finish the step in progress now, so a menu can open straight away. */
  settle() {
    this.halt();
    this.endStep?.();
    return !this.busy && !this.dead;
  }

  tap(tx: number, ty: number) {
    if (this.busy || this.dead) return false;
    const pl = this.player;
    if (tx === pl.x && ty === pl.y) {
      if (!this.moving) void this.interact();
      return true;
    }
    const target = this.interactableAt(tx, ty);
    const dist = Math.abs(tx - pl.x) + Math.abs(ty - pl.y);
    this.shoreGoal = null;
    // at sea, tapping walkable shore sails next to it and lands
    const shore = this.aboard() && !this.isSea(tx, ty) && !this.cells[ty]?.[tx]?.solid && !!this.cells[ty]?.[tx];
    if (shore && dist === 1 && !this.moving) return this.tryStep(toward(tx - pl.x, ty - pl.y));
    const across = dist === 2 && (tx === pl.x || ty === pl.y) && this.cells[(ty + pl.y) / 2]?.[(tx + pl.x) / 2]?.obj === 'counter';
    if (target && (dist === 1 || across) && !this.moving) {
      this.face(pl, toward(tx - pl.x, ty - pl.y));
      void this.interact();
      return true;
    }
    // walk there (to a neighbouring tile if the tap was on something solid)
    let goals: Pt[] = [{ x: tx, y: ty }];
    const near = (n: number) => ALL.map((d) => ({ x: tx + DIRS[d][0] * n, y: ty + DIRS[d][1] * n }));
    if (!this.passable(tx, ty)) {
      const ok = (g: Pt) => this.passable(g.x, g.y);
      goals = near(1).filter(ok);
      // shopkeepers: talk across the counter from the customer's side
      const over = near(1).flatMap((g, i) => (this.cells[g.y]?.[g.x]?.obj === 'counter' ? [near(2)[i]] : [])).filter(ok);
      if (over.length) goals = over;
      if (this.cells[ty]?.[tx]?.obj === 'counter') goals = [];
      // a big monster can be tapped anywhere on its body: walk up to its nearest side
      const big = this.npcAt(tx, ty);
      if (big?.body) goals = big.body.flatMap((c) => Object.values(DIRS).map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy }))).filter(ok);
    }
    // at sea, a tap further inland lands on the shore beside it
    const landings = new Map<string, Pt>();
    if (shore && !goals.length)
      for (const land of near(1)) {
        if (this.cells[land.y]?.[land.x]?.solid ?? true) continue;
        for (const [ex, ey] of Object.values(DIRS)) {
          const g = { x: land.x + ex, y: land.y + ey };
          if (!this.passable(g.x, g.y)) continue;
          goals.push(g);
          landings.set(`${g.x},${g.y}`, land);
        }
      }
    const start = { x: pl.x, y: pl.y };
    let best: Pt[] | null = null;
    // walk around doors on the way, unless that is where the tap was or there is no other way
    const around = (x: number, y: number) => this.passable(x, y) && ((x === tx && y === ty) || !this.warpAt(x, y));
    // people in the way are an obstacle like any other; only when they leave no way through does the path cross one (they may move on)
    const free = (x: number, y: number) => around(x, y) && !this.npcAt(x, y);
    for (const ok of [free, around, this.passable]) {
      for (const g of goals) {
        const p = findPath(start, g, ok, this.W, this.H, 2500); // the phone game stops at 400, but shows less of the map
        if (p && (!best || p.length < best.length)) best = p;
      }
      if (best) break;
    }
    if (!best) {
      sfx('bump');
      return false;
    }
    this.path = best;
    const last = best[best.length - 1] ?? start;
    const touch = this.npcAt(tx, ty)?.body?.find((c) => Math.abs(c.x - last.x) + Math.abs(c.y - last.y) === 1) ?? { x: tx, y: ty };
    this.pathGoal = target ? touch : null;
    this.chase = target ? (this.npcAt(tx, ty) ?? null) : null;
    this.stuck = 0;
    if (shore) this.shoreGoal = landings.get(`${last.x},${last.y}`) ?? { x: tx, y: ty };
    this.mark(best.length ? last : null);
    return true;
  }

  private face(w: Walker, d: Dir) {
    if (w.dir === d) return;
    w.dir = d;
    emit({ t: 'face', k: w.k, dir: d });
  }

  // ------------------------------------------------------------------ time

  /** What WorldScene.update does each frame, once the clock has moved. */
  update() {
    if (this.dead) return;
    this.wander();
    this.syncHud();
    if (this.busy || this.moving) return;
    if (this.hold) {
      this.halt();
      this.tryStep(this.hold);
      return;
    }
    const pl = this.player;
    if (this.path.length) {
      const end = this.path[this.path.length - 1];
      let next = this.path[0];
      if (this.npcAt(next.x, next.y)) {
        // somebody wandered into the way: go round them, or wait a little for them to move on
        const round = findPath({ x: pl.x, y: pl.y }, end, (x, y) => this.passable(x, y) && !this.npcAt(x, y), this.W, this.H, 2500);
        if (round?.length) {
          this.path = round;
          next = round[0];
        } else {
          if (this.path.length === 1 && !this.pathGoal) return this.halt(); // they stand on the very spot
          this.stuck ||= clock();
          if (clock() - this.stuck < 4000) return;
          return this.halt();
        }
      }
      this.stuck = 0;
      this.path.shift();
      const goes = this.tryStep(toward(next.x - pl.x, next.y - pl.y));
      if (!goes) this.halt();
      if (!this.path.length) this.mark(null);
      return;
    }
    if (this.shoreGoal) {
      const g = this.shoreGoal;
      this.shoreGoal = null;
      if (Math.abs(g.x - pl.x) + Math.abs(g.y - pl.y) === 1) this.tryStep(toward(g.x - pl.x, g.y - pl.y));
      return;
    }
    if (this.pathGoal) {
      const g = this.pathGoal;
      this.pathGoal = null;
      const who = this.chase;
      this.chase = null;
      if (who && !who.body && (who.x !== g.x || who.y !== g.y) && this.npcAt(who.x, who.y) === who) {
        this.tap(who.x, who.y); // they have moved on: after them
        return;
      }
      const dx = g.x - pl.x;
      const dy = g.y - pl.y;
      const over = ((Math.abs(dx) === 2 && dy === 0) || (Math.abs(dy) === 2 && dx === 0)) && this.cells[pl.y + dy / 2]?.[pl.x + dx / 2]?.obj === 'counter';
      if (Math.abs(dx) + Math.abs(dy) === 1 || over) {
        this.face(pl, toward(dx, dy));
        void this.interact();
      }
    }
  }

  private wander() {
    if (this.busy) return;
    const now = clock();
    for (const n of this.npcs) {
      if (!n.def.wander || !n.visible || n.moving || now < n.nextWander) continue;
      n.nextWander = now + 1400 + Math.random() * 2600;
      const d = ALL[Math.floor(Math.random() * 4)];
      const x = n.x + DIRS[d][0];
      const y = n.y + DIRS[d][1];
      const free =
        Math.abs(x - n.homeX) <= 2 && Math.abs(y - n.homeY) <= 2 && !this.blocked(x, y) && !(x === this.player.x && y === this.player.y) && !this.followers.some((f) => f.x === x && f.y === y) && !this.path.some((p) => p.x === x && p.y === y);
      if (!free) {
        this.face(n, d);
        continue;
      }
      n.dir = d;
      n.x = x;
      n.y = y;
      n.moving = true;
      const ms = STEP_MS * 1.4;
      emit({ t: 'move', who: [{ k: n.k, x, y, dir: d }], ms });
      after(ms, () => (n.moving = false));
    }
  }

  // ------------------------------------------------------------------ walking

  /** Send a step; `done` runs when it ends, and the next one follows on without a gap. */
  private step(who: (Walker & { hop?: boolean })[], done: () => void) {
    this.moving = true;
    emit({ t: 'move', who: who.map((w) => ({ k: w.k, x: w.x, y: w.y, dir: w.dir, ...(w.hop ? { hop: true } : {}) })), ms: Math.max(1, STEP_MS - lag()) });
    const end = () => {
      if (this.endStep !== end) return;
      this.endStep = null;
      this.moving = false;
      if (this.dead) return;
      done();
      this.update();
    };
    this.endStep = end;
    after(STEP_MS, end);
  }

  private tryStep(dir: Dir): boolean {
    const pl = this.player;
    const st = game();
    const nx = pl.x + DIRS[dir][0];
    const ny = pl.y + DIRS[dir][1];
    // stepping off the edge of a town leaves it
    if ((nx < 0 || ny < 0 || nx >= this.W || ny >= this.H) && this.map.exit) {
      this.face(pl, dir);
      void this.leave();
      return true;
    }
    if (this.blocked(nx, ny)) {
      this.face(pl, dir);
      return false;
    }
    let landing = false;
    if (this.aboard()) {
      if (this.isSea(nx, ny)) return this.sail(dir, nx, ny);
      // stepping onto the shore: the ship stays moored where it is, the party walks off it
      st.sailing = false;
      landing = true;
      this.trail = [];
      this.lineUp();
      this.showWalkers();
      sfx('door');
      playMusic(nightMusic(st, this.map));
    }
    const boarding = !st.sailing && this.shipAt(nx, ny);
    this.trail.unshift({ x: pl.x, y: pl.y, dir: pl.dir });
    this.trail.length = Math.min(this.trail.length, 4);
    pl.dir = dir;
    pl.x = nx;
    pl.y = ny;
    const who: (Walker & { hop?: boolean })[] = [{ ...pl, hop: boarding || landing }];
    this.followers.forEach((f, i) => {
      const t = this.trail[i];
      if (!t) return;
      if (t.x !== f.x || t.y !== f.y) f.dir = toward(t.x - f.x, t.y - f.y);
      f.x = t.x;
      f.y = t.y;
      who.push({ ...f });
    });
    this.step(who, () => {
      st.x = pl.x;
      st.y = pl.y;
      st.dir = pl.dir;
      st.steps++;
      if (boarding) {
        st.sailing = true;
        this.halt();
        this.refreshParty();
        sfx('confirm');
        playMusic('sea');
        return;
      }
      void this.arrived();
    });
    return true;
  }

  /** One step at sea: the ship and the (hidden) party move together; no monsters on the water. */
  private sail(dir: Dir, x: number, y: number) {
    const st = game();
    const all = [this.player, ...this.followers];
    for (const w of all) Object.assign(w, { x, y, dir });
    st.ship = { x, y };
    this.step([{ k: 'ship', x, y, dir }, ...all], () => {
      st.x = x;
      st.y = y;
      st.dir = dir;
    });
    return true;
  }

  private async arrived() {
    const st = game();
    const m = this.map;
    const pl = this.player;
    const warp = this.warpAt(pl.x, pl.y);
    if (warp) {
      this.halt();
      sfx('door');
      await this.warp(warp.to, warp.tx, warp.ty, warp.dir ?? pl.dir);
      return;
    }
    if (m.rows[pl.y][pl.x] === 'X' && m.exit) {
      await this.leave();
      return;
    }
    const trig = m.triggers.find((t) => t.x === pl.x && t.y === pl.y && (!t.unless || !hasFlag(st, t.unless)) && (!t.if || hasFlag(st, t.if)));
    if (trig) {
      this.halt();
      await this.runScript(trig.script);
      return;
    }
    const cell = this.cells[pl.y][pl.x];
    const zone = m.zones?.find((z) => pl.x >= z.x0 && pl.x <= z.x1 && pl.y >= z.y0 && pl.y <= z.y1);
    if (zone && cell.enc > 0 && !S.noEnc) {
      this.encCounter -= cell.enc;
      if (this.encCounter <= 0) {
        this.encCounter = 14 + Math.floor(Math.random() * 18);
        this.halt();
        const troop = nightTroop(st, m, zone.troops[Math.floor(Math.random() * zone.troops.length)]);
        await this.fight(troop, { tide: nightTide(st) });
        autosave(game());
      }
    }
  }

  private async leave() {
    const ex = this.map.exit!;
    this.halt();
    sfx('door');
    await this.warp(ex.to, ex.tx, ex.ty, 'down');
  }

  /** Off to another map. The script that asked runs to its end on this one; the next map opens on the next tick. */
  async warp(to: string, x: number, y: number, dir: Dir, then?: string) {
    if (this.dead) return never;
    this.locked++; // for good: this world is on its way out
    await this.fade(true, 220);
    const st = game();
    st.map = nightRedirect(st, to);
    st.x = x;
    st.y = y;
    st.dir = dir;
    after(0, () => {
      this.dead = true;
      new World({ then });
    });
  }

  private fade(out: boolean, ms = 300): Promise<void> {
    return this.dead ? never : request<void>({ t: 'fade', out, ms });
  }

  // ------------------------------------------------------------------ talking and touching

  private async wait<T>(f: () => Promise<T>): Promise<T> {
    if (this.dead) return never;
    this.talking++;
    try {
      const r = await f();
      return this.dead ? await never : r;
    } finally {
      this.talking--;
    }
  }
  private who(name: string | undefined, npc?: Npc) {
    const look = speakerLook(name, this.map, npc?.def);
    return { ...(name ? { who: name } : {}), ...(look ? { look } : {}) };
  }
  private say = (text: string, who?: string, npc?: Npc) => this.wait(() => request<void>({ t: 'say', text, ...this.who(who || undefined, npc) }));
  private ask = (text: string, who?: string, npc?: Npc) => this.wait(async () => !!(await request<unknown>({ t: 'ask', text, ...this.who(who || undefined, npc) })));

  act() {
    if (this.busy || this.moving || this.dead) return false;
    void this.interact();
    return true;
  }

  private async interact() {
    if (this.busy || this.moving) return;
    const pl = this.player;
    const [dx, dy] = DIRS[pl.dir];
    let tx = pl.x + dx;
    let ty = pl.y + dy;
    if (this.cells[ty]?.[tx]?.obj === 'counter') {
      tx += dx;
      ty += dy;
    }
    const st = game();
    const npc = this.npcAt(tx, ty);
    if (npc) {
      if (!lookId(npc.def.look).startsWith('mon:')) this.face(npc, OPPOSITE[pl.dir]);
      await this.runScript(npc.def.talk, npc);
      return;
    }
    const chest = this.chestAt(tx, ty);
    if (chest) {
      const key = 'chest:' + chest.id;
      if (hasFlag(st, key)) {
        await this.say("It's empty.");
        return;
      }
      setFlag(st, key);
      this.showCells([{ x: tx, y: ty }], 'chestOpen');
      sfx('chest');
      const n = chest.count ?? 1;
      if (chest.gold) st.gold += chest.gold;
      else if (chest.item) addItem(st, chest.item, n);
      const got = chest.gold ? `${chest.gold} gold` : chest.item ? `${n > 1 ? n + ' x ' : ''}${ITEMS[chest.item].name}` : '';
      if (got) await this.say(`Found ${got}!`);
      return;
    }
    const sign = this.signs.get(`${tx},${ty}`);
    if (sign) {
      await this.say(`The sign points ${WAY[sign.dir]}: ${this.beyond(sign)}.`);
      return;
    }
    const obj = this.map.objects?.find((o) => o.x === tx && o.y === ty);
    if (obj) {
      await this.runScript(obj.script);
      // a taken object (the shard's crystal) leaves its empty tile behind
      if (!this.dead && obj.emptyIf && obj.emptyTile && hasFlag(game(), obj.emptyIf)) {
        this.cells[ty][tx].obj = obj.emptyTile;
        this.showCells([{ x: tx, y: ty }]);
      }
    }
  }

  async runScript(id: string, npc?: Npc) {
    const f = SCRIPTS[id];
    if (!f || this.dead) return;
    this.locked++;
    try {
      await f(this.ctx(npc));
    } catch (e) {
      // a broken script must not leave the party frozen
      emit({ t: 'error', text: `script ${id}: ${(e as Error)?.stack ?? e}` });
    } finally {
      this.locked--;
    }
  }

  ctx(npc?: Npc): Ctx {
    return {
      st: game(),
      say: (t, who) => this.say(t, who, npc),
      ask: (t, who) => this.ask(t, who, npc),
      choose: (options, title) => this.wait(async () => Number((await request<number | null>({ t: 'choose', options: options.map((o) => (typeof o === 'string' ? o : `${o.label}  ${o.right ?? ''}`)), ...(title ? { title } : {}) })) ?? -1)),
      shop: async (shop, who) => {
        await this.wait(() => request<void>({ t: 'shop', shop, ...this.who(who, npc) }));
        await this.say('Come again!', who, npc);
      },
      inn: (price, who) => this.inn(price, who, npc),
      battle: (troop, o) => this.fight(troop, o ?? {}),
      refresh: () => this.refresh(),
      fadeOut: (ms) => this.fade(true, ms),
      fadeIn: (ms) => this.fade(false, ms),
      wait: (ms) => sleep(ms),
      music: (n) => playMusic(n),
      sfx: (n) => sfx(n),
      toast: (text) => emit({ t: 'toast', text }),
      warp: (m, x, y, d, then) => this.warp(m, x, y, d ?? 'down', then),
      face: (id, d) => {
        const w = id === 'player' ? this.player : this.npcs.find((n) => n.def.id === id);
        if (w && !this.dead) this.face(w, d);
      },
      walk: async (id, steps) => {
        const n = this.npcs.find((x) => x.def.id === id);
        if (!n) return;
        for (const d of steps) {
          n.dir = d;
          n.x += DIRS[d][0];
          n.y += DIRS[d][1];
          emit({ t: 'move', who: [{ k: n.k, x: n.x, y: n.y, dir: d }], ms: STEP_MS });
          await sleep(STEP_MS);
        }
      },
      shake: () => emit({ t: 'shake' }),
      flash: (color = 0xffffff) => emit({ t: 'flash', color }),
      ending: async () => {
        await this.fade(true, 1200);
        toTitle(true);
      },
    };
  }

  private async inn(price: number, who: string, npc?: Npc) {
    const st = game();
    const say = (t: string) => this.say(t, who, npc);
    if (!(await this.ask(`Welcome, travellers! A warm bed is ${price} gold a night per party. Would you like to rest?`, who, npc))) return say('Safe travels, then.');
    if (st.gold < price) return say("Oh dear, you're a little short. Come back when you have the coin.");
    st.gold -= price;
    await this.fade(true, 500);
    sfx('inn');
    await sleep(1200);
    await this.fade(false, 500);
    healAll(st);
    return say('Good morning! You all look much better. Take care out there.');
  }

  // ------------------------------------------------------------------ battle

  /** A fight, from the first flash to the world fading back in. A loss that isn't part of the story never returns. */
  async fight(troop: string, o: { music?: string; tide?: number; loseOk?: boolean } = {}): Promise<'win' | 'lose' | 'escape'> {
    if (this.dead) return never;
    this.locked++;
    try {
      sfx('encounter');
      const f = new Fight(troop, o);
      S.fight = f;
      const music = o.music ?? (f.b.boss ? 'boss' : 'battle');
      const before = f.prevMusic;
      playMusic(music);
      await request<null>({ t: 'battle', b: f.view(true), bg: this.bg(), music, ...(o.loseOk ? { loseOk: true } : {}) });
      const r = f.settle();
      S.fight = null;
      if (r === 'lose' && !o.loseOk) {
        void gameOver();
        return await never;
      }
      if (r !== 'lose' && before) playMusic(before);
      else playMusic(nightMusic(game(), this.map));
      this.refreshParty();
      void this.fade(false, 250);
      return r;
    } finally {
      this.locked--;
    }
  }
}

export function toTitle(ending = false) {
  S.world?.kill();
  S.world = null;
  S.fight = null;
  S.menu = false;
  playMusic('title');
  emit({ t: 'title', ...(ending ? { ending: true } : {}) });
}

/** set by main.ts: load the last manual save after a game over */
export const hooks: { load: () => boolean } = { load: () => false };

async function gameOver() {
  S.world?.kill();
  S.world = null;
  playMusic('gameover');
  const r = await request<unknown>({ t: 'gameover' });
  if (r === 'load' && hooks.load()) return;
  toTitle();
}
