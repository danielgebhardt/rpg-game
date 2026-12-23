/** Exploring: the rules of the main game's WorldScene (steps, taps, doors, triggers, encounters), drawn by the Painter. */
import { ITEMS } from '@game/data/items';
import { ENEMIES, TROOPS } from '@game/data/enemies';
import { arrivalScript, type Dir, type MapDef, type NpcDef } from '@game/data/maps';
import { playMusic, sfx } from '@game/game/audio';
import { nightMusic, nightRedirect, nightTide, nightTroop, nightWash } from '@game/game/night';
import { SCRIPTS, type Ctx } from '@game/game/scripts';
import { game } from '@game/game/session';
import { addItem, autosave, hasFlag, setFlag } from '@game/game/state';
import { markVisited } from '@game/game/teleport';
import { mapBodies } from '@game/world/body';
import { areaName, type AreaExit, type ExitDir } from '@game/world/legend';
import { findWalk } from '@game/world/path';
import { LOOKS } from '@game/art/chars';
import type { DrawOpts, Env, Light, Mat, Pose, Scene } from '../engine/api';
import { assets } from '../engine/assets';
import { Ground, loadGround } from '../engine/ground';
import { curtain } from '../engine/loading';
import type { PixiPainter } from '../engine/painter';
import { drawRig, loadMonster, monsterPose, personPose, place, rigView, type MonRig } from '../engine/rig';
import { ui } from '../ui/index';
import { airOf, type Air } from './air';
import { allMaps, atlasesFor, buildTerrain, hash, TY, type Item, type Terrain } from './terrain';

export type Result = 'win' | 'lose' | 'escape';
/** what the world asks of main.ts */
export interface Host {
  battle(o: { troop: string; bg: MapDef['battleBg']; music?: string; tide?: number; loseOk?: boolean }): Promise<Result>;
  title(): void;
}

const STEP_MS = 185;
const DIRS: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const DIR_LIST: Dir[] = ['up', 'down', 'left', 'right'];
const VIEW: Record<Dir, string> = { down: 'front', up: 'back', left: 'side', right: 'side' };
/** a person's feet within a tile */
const FEET = 0.62;

interface Walker {
  look: string;
  hero: boolean;
  /** tile it stands on (or is walking to) and where it came from */
  x: number;
  y: number;
  fx: number;
  fy: number;
  /** 0..1 through the step, 1 = arrived */
  t: number;
  ms: number;
  dir: Dir;
  /** strides walked, and how much of the walk pose shows */
  phase: number;
  walk: number;
  seed: number;
  done?: () => void;
}
interface Npc extends Walker {
  def: NpcDef;
  mon: MonRig | null;
  homeX: number;
  homeY: number;
  next: number;
  body?: { x: number; y: number }[];
}
interface Mote { x: number; y: number; vx: number; vy: number; s: number; ph: number; life: number }

const lerpPose = (a: Pose, b: Pose, k: number): Pose => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const out: Pose = {};
  for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const p = a[n] ?? {};
    const q = b[n] ?? {};
    const m = (u: number | undefined, v: number | undefined, d: number) => (u ?? d) + ((v ?? d) - (u ?? d)) * k;
    out[n] = { rot: m(p.rot, q.rot, 0), x: m(p.x, q.x, 0), y: m(p.y, q.y, 0), sx: m(p.sx, q.sx, 1), sy: m(p.sy, q.sy, 1), bend: m(p.bend, q.bend, 0) };
  }
  return out;
};

export class World implements Scene {
  map!: MapDef;
  terrain!: Terrain;
  readonly ready: Promise<void>;
  private ground: Ground;
  private air!: Air;
  private night = false;
  private player!: Walker;
  private followers: Walker[] = [];
  private trail: { x: number; y: number; dir: Dir }[] = [];
  private npcs: Npc[] = [];
  private path: { x: number; y: number }[] = [];
  private pathGoal: { x: number; y: number } | null = null;
  /** Where the tapped walk may end, to plan it again when someone steps in the way. */
  private pathEnds: { x: number; y: number }[] = [];
  private wait: { since: number; next: number } | null = null;
  private shoreGoal: { x: number; y: number } | null = null;
  private marker: { x: number; y: number } | null = null;
  private busy = true;
  private enc = 20;
  private keys = new Set<string>();
  private joy: { id: number; ox: number; oy: number; x: number; y: number; active: boolean; dir: Dir | null; at: number } | null = null;
  private camX = 0;
  private camY = 0;
  private camSet = false;
  private zoom = 1;
  private unit = 43;
  /** the same before zooming into a fight */
  private base = 43;
  private lights: Light[] = [];
  private env: Env | null = null;
  private timers: { at: number; f: () => void }[] = [];
  private tweens: { t: number; ms: number; f: (k: number) => void; done: () => void }[] = [];
  private clock = 0;
  private fade = 1;
  private fadeColor = 0;
  private flashK = 0;
  private flashC = 0xffffff;
  private shakeK = 0;
  private motes: Mote[] = [];
  private ship: { fx: number; fy: number; flip: boolean } | null = null;
  private labels: { el: HTMLElement; a: AreaExit }[] = [];
  private labelBox: HTMLElement;
  private dead = false;
  private seen = 0;
  /** what gates looked like when the map was built */
  private gateKey = '';

  constructor(private p: PixiPainter, private host: Host, o: { intro?: boolean; then?: string } = {}) {
    this.ground = new Ground(p);
    this.labelBox = document.createElement('div');
    this.labelBox.className = 'area-labels';
    document.body.append(this.labelBox);
    this.listen();
    this.ready = this.enter(o);
  }

  // ------------------------------------------------------------------ time

  private after(ms: number) {
    return new Promise<void>((r) => this.timers.push({ at: this.clock + ms, f: r }));
  }
  private tween(ms: number, f: (k: number) => void) {
    return new Promise<void>((done) => this.tweens.push({ t: 0, ms, f, done }));
  }
  private fadeTo(v: number, ms = 300, color = 0) {
    const from = this.fade;
    this.fadeColor = color;
    return this.tween(ms, (k) => (this.fade = from + (v - from) * k));
  }

  // ------------------------------------------------------------------ entering a map

  private async enter(o: { intro?: boolean; then?: string } = {}) {
    this.busy = true;
    const st = game();
    const m = (this.map = allMaps[st.map]);
    this.path = [];
    this.pathGoal = this.shoreGoal = this.marker = this.joy = null;
    const want = atlasesFor(m);
    const st0 = m.npcs.filter((n) => this.shownNow(n));
    const [slots, mons] = await curtain(
      m.name,
      Promise.all([
        loadGround(),
        Promise.all(m.npcs.map((n) => (typeof n.look === 'string' && n.look.startsWith('mon:') && st0.includes(n) ? loadMonster(n.look.slice(4)) : null))),
        assets.atlas('people'),
        ...want.map((a) => assets.atlas(a)),
      ]),
    );
    if (this.dead) return;
    this.night = nightWash(st, m);
    this.air = airOf(m, this.night);
    this.env = null;
    this.slots = slots;
    // let go of the last place first: nothing here may lean on its pictures
    const keep = ['people', ...mons.flatMap((r) => (r ? [r.name.split(':')[0]] : []))];
    assets.trim([...keep, ...want]);
    assets.dropImages((k) => k.startsWith(`bg-${m.battleBg}/`));
    const gaps = (window as unknown as { __missing: Set<string> }).__missing;
    const had = new Set(gaps);
    this.build();
    // things this kind of place has no art for may be in another atlas
    for (const extra of ['outdoor', 'interior', 'cave']) {
      if (want.includes(extra) || !this.terrain.items.concat(this.terrain.flats).some((i) => !i.name.startsWith('#') && !assets.has(i.name))) continue;
      if (await assets.atlas(extra)) {
        for (const n of gaps) if (!had.has(n)) gaps.delete(n);
        this.build();
      }
      want.push(extra);
    }
    await this.ground.ready;
    if (this.dead) return;
    this.seen = assets.version;
    // what comes next, most likely first: a fight here, then the places the doors lead to
    const foes = [...new Set((m.zones ?? []).filter((z) => st.x >= z.x0 && st.x <= z.x1 && st.y >= z.y0 && st.y <= z.y1).flatMap((z) => z.troops).flatMap((t) => TROOPS[t] ?? []))];
    const next = [...new Set([...m.warps.map((w) => w.to), ...(m.exit ? [m.exit.to] : [])])].filter((id) => allMaps[id]).slice(0, 8);
    if (foes.length) void assets.prefetch(['heroes', `bg-${m.battleBg}`, ...foes.map((f) => `mon-${ENEMIES[f].art}`)]);
    void assets.prefetch([...new Set(next.flatMap((id) => atlasesFor(allMaps[id])))]);

    const bodies = mapBodies(m, allMaps);
    this.npcs = m.npcs.map((def, i) => ({
      ...this.walker(typeof def.look === 'string' ? def.look : 'man', def.x, def.y, def.dir ?? 'down'),
      def, mon: mons[i], homeX: def.x, homeY: def.y, next: this.clock + 1000 + Math.random() * 2000, body: bodies.get(def.id), seed: i * 1.7,
    }));
    this.player = this.walker(st.party[0].id, st.x, st.y, st.dir);
    this.player.hero = true;
    this.followers = [];
    this.trail = this.behind();
    this.ship = m.kind === 'world' && st.ship ? { fx: st.ship.x, fy: st.ship.y, flip: false } : null;
    if (!this.ship) st.sailing = false;
    this.refreshParty();
    this.enc = 14 + Math.floor(Math.random() * 16);
    this.camSet = false;
    this.motes = [];
    this.makeLabels();
    markVisited(st, m);
    playMusic(this.aboard() ? 'sea' : nightMusic(st, m));
    ui.hud(true);
    ui.setLocation(m.kind === 'world' ? '' : m.name);
    void this.fadeTo(0, 420);
    this.busy = false;
    if (o.intro) void this.runScript('intro');
    else {
      autosave(st);
      const script = o.then ?? arrivalScript(m, st.flags);
      if (script) void this.runScript(script);
    }
  }
  private slots: Record<string, number> = {};

  private build() {
    this.terrain = buildTerrain(this.map, game().flags, this.slots, this.night);
    this.ground.setMap(this.terrain.ground, this.terrain.look);
    this.gateKey = this.gates();
  }
  private gates() {
    const st = game();
    return [...(this.map.gates ?? []).map((g) => g.flag), ...(this.map.objects ?? []).flatMap((o) => (o.emptyIf ? [o.emptyIf] : [])), ...this.map.chests.map((c) => 'chest:' + c.id)].map((f) => (hasFlag(st, f) ? 1 : 0)).join('');
  }

  private walker(look: string, x: number, y: number, dir: Dir): Walker {
    return { look, hero: false, x, y, fx: x, fy: y, t: 1, ms: STEP_MS, dir, phase: 0, walk: 0, seed: (x * 3.1 + y * 1.7) % 6 };
  }

  /** where the others stand when the party arrives: in a line behind the leader, bending round whatever is in the way */
  private behind(): { x: number; y: number; dir: Dir }[] {
    const out: { x: number; y: number; dir: Dir }[] = [];
    const at = { x: this.player.x, y: this.player.y };
    let back = OPP[this.player.dir];
    const taken = new Set([`${at.x},${at.y}`]);
    while (out.length < 3) {
      const turns: Dir[] = back === 'up' || back === 'down' ? [back, 'left', 'right'] : [back, 'down', 'up'];
      const d = turns.find((q) => {
        const [x, y] = [at.x + DIRS[q][0], at.y + DIRS[q][1]];
        return !taken.has(`${x},${y}`) && !this.blocked(x, y) && !this.warpAt(x, y) && this.map.rows[y]?.[x] !== 'X';
      });
      if (!d) break;
      at.x += DIRS[d][0];
      at.y += DIRS[d][1];
      taken.add(`${at.x},${at.y}`);
      out.push({ ...at, dir: OPP[d] });
      back = d;
    }
    return out;
  }

  refreshParty() {
    const st = game();
    this.player.look = st.party[0].id;
    this.followers = st.party.slice(1, 4).map((h, i) => {
      const p = this.trail[i] ?? this.player;
      const f = this.followers[i]?.look === h.id ? this.followers[i] : this.walker(h.id, p.x, p.y, p.dir);
      f.hero = true;
      if (f.t >= 1) Object.assign(f, { x: p.x, y: p.y, fx: p.x, fy: p.y });
      f.seed = i * 2.1 + 1;
      return f;
    });
  }

  private makeLabels() {
    this.labelBox.replaceChildren();
    this.labels = this.terrain.areas.map((a) => {
      const el = document.createElement('div');
      el.textContent = this.beyond(a);
      this.labelBox.append(el);
      return { el, a };
    });
  }

  private beyond(a: AreaExit) {
    return areaName(allMaps[nightRedirect(game(), a.to)]);
  }

  // ------------------------------------------------------------------ rules

  private aboard() {
    return this.map.kind === 'world' && !!game().sailing && !!this.ship;
  }
  private isSea(x: number, y: number) {
    const c = this.terrain.cells[y]?.[x];
    return !!c && c.base === 'water' && !c.obj;
  }
  private shownNow(d: NpcDef) {
    const st = game();
    return (!d.showIf || hasFlag(st, d.showIf)) && (!d.hideIf || !hasFlag(st, d.hideIf));
  }
  private shown(n: Npc) {
    return this.shownNow(n.def);
  }
  private npcAt(x: number, y: number) {
    return this.npcs.find((n) => n.x === x && n.y === y && this.shown(n)) ?? this.npcs.find((n) => this.fills(n, x, y));
  }
  private strollerAt(x: number, y: number) {
    return this.npcs.find((n) => n.def.wander && n.x === x && n.y === y && this.shown(n));
  }
  private fills(n: Npc, x: number, y: number) {
    if (!n.body || !this.shown(n) || n.x !== n.def.x || n.y !== n.def.y) return false;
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
    const st = game();
    const c = this.terrain.cells[y]?.[x];
    if (this.aboard()) return !this.isSea(x, y) && (c?.solid ?? true);
    if (this.ship && st.ship?.x === x && st.ship.y === y) return false;
    return !c || c.solid || !!this.chestAt(x, y) || !!this.npcAt(x, y);
  }
  private passable = (x: number, y: number) => {
    if (this.aboard()) return this.isSea(x, y);
    const st = game();
    if (this.ship && st.ship?.x === x && st.ship.y === y) return true;
    const c = this.terrain.cells[y]?.[x];
    if (!c || c.solid || this.chestAt(x, y)) return false;
    const n = this.npcAt(x, y);
    return !n || !!n.def.wander;
  };

  // ------------------------------------------------------------------ input

  private off: (() => void)[] = [];
  private listen() {
    const on = <K extends keyof WindowEventMap>(t: EventTarget, k: K, f: (e: WindowEventMap[K]) => void) => {
      t.addEventListener(k, f as EventListener);
      this.off.push(() => t.removeEventListener(k, f as EventListener));
    };
    const cv = this.p.canvas;
    on(cv, 'pointerdown', (e) => {
      if (ui.busy || this.busy) return;
      this.joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, active: false, dir: null, at: this.clock };
    });
    on(window, 'pointermove', (e) => {
      const j = this.joy;
      if (!j || e.pointerId !== j.id) return;
      j.x = e.clientX;
      j.y = e.clientY;
      const dx = j.x - j.ox;
      const dy = j.y - j.oy;
      const d = Math.hypot(dx, dy);
      if (!j.active && d > 16) {
        j.active = true;
        this.stopWalk();
      }
      if (j.active) j.dir = d < 9 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    });
    const up = (e: PointerEvent, tap: boolean) => {
      const j = this.joy;
      if (!j || e.pointerId !== j.id) return;
      this.joy = null;
      if (tap && !j.active && !ui.busy && !this.busy) this.tap(e.clientX, e.clientY);
    };
    on(window, 'pointerup', (e) => up(e, true));
    on(window, 'pointercancel', (e) => up(e, false));
    on(window, 'keydown', (e) => {
      if (ui.busy || this.busy) return;
      this.keys.add(e.key.toLowerCase());
      if (e.repeat) return;
      if (/^(z|Z|Enter| )$/.test(e.key)) void this.interact();
      if (/^(x|X|Escape|m)$/.test(e.key)) void this.openMenu();
    });
    on(window, 'keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    on(window, 'blur', () => this.keys.clear());
    ui.onMenu = () => void this.openMenu();
  }

  private stopWalk() {
    this.path = [];
    this.wait = null;
    this.marker = this.pathGoal = this.shoreGoal = null;
  }

  private tap(sx: number, sy: number) {
    const u = this.unit;
    const tx = Math.floor((sx - this.p.W / 2) / u + this.camX);
    const ty = Math.floor(((sy - this.p.H / 2) / u + this.camY) / TY);
    // people and things stand taller than their tile: a tap on a head means the one below
    if (!this.interactable(tx, ty) && !this.passable(tx, ty)) for (const d of [1, 2]) if (this.interactable(tx, ty + d)) return this.tapAt(tx, ty + d);
    if (!this.interactable(tx, ty) && this.npcs.some((n) => n.x === tx && n.y === ty + 1 && this.shown(n))) return this.tapAt(tx, ty + 1);
    this.tapAt(tx, ty);
  }

  private tapAt(tx: number, ty: number) {
    const pl = this.player;
    const cells = this.terrain.cells;
    const moving = pl.t < 1;
    if (tx === pl.x && ty === pl.y) return void this.interact();
    const target = this.interactable(tx, ty);
    const dist = Math.abs(tx - pl.x) + Math.abs(ty - pl.y);
    this.shoreGoal = null;
    const shore = this.aboard() && !this.isSea(tx, ty) && !cells[ty]?.[tx]?.solid;
    if (shore && dist === 1 && !moving) return void this.tryStep(tx > pl.x ? 'right' : tx < pl.x ? 'left' : ty > pl.y ? 'down' : 'up');
    if (target && !moving && (dist === 1 || (dist === 2 && (tx === pl.x || ty === pl.y) && cells[(ty + pl.y) / 2]?.[(tx + pl.x) / 2]?.obj === 'counter'))) {
      this.faceToward(tx, ty);
      return void this.interact();
    }
    let goals = [{ x: tx, y: ty }];
    const stroller = this.strollerAt(tx, ty);
    if (stroller || !this.passable(tx, ty)) {
      const at = (k: number) => DIR_LIST.map((d) => ({ x: tx + DIRS[d][0] * k, y: ty + DIRS[d][1] * k, d }));
      goals = at(1).filter((g) => this.passable(g.x, g.y));
      const across = at(2).filter((g) => cells[ty + DIRS[g.d][1]]?.[tx + DIRS[g.d][0]]?.obj === 'counter' && this.passable(g.x, g.y));
      if (across.length && !stroller) goals = across;
      if (cells[ty]?.[tx]?.obj === 'counter') goals = [];
      const big = this.npcAt(tx, ty);
      if (big?.body) goals = big.body.flatMap((c) => Object.values(DIRS).map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy }))).filter((g) => this.passable(g.x, g.y));
    }
    const landings = new Map<string, { x: number; y: number }>();
    if (shore && !goals.length)
      for (const [dx, dy] of Object.values(DIRS)) {
        const land = { x: tx + dx, y: ty + dy };
        if (cells[land.y]?.[land.x]?.solid ?? true) continue;
        for (const [ex, ey] of Object.values(DIRS)) {
          const g = { x: land.x + ex, y: land.y + ey };
          if (!this.passable(g.x, g.y)) continue;
          goals.push(g);
          landings.set(`${g.x},${g.y}`, land);
        }
      }
    const start = { x: pl.x, y: pl.y };
    const best = this.walkTo(goals);
    if (!best) return sfx('bump');
    this.path = best;
    this.pathEnds = goals;
    this.wait = null;
    const last = best[best.length - 1] ?? start;
    const touch = this.npcAt(tx, ty)?.body?.find((c) => Math.abs(c.x - last.x) + Math.abs(c.y - last.y) === 1) ?? { x: tx, y: ty };
    this.pathGoal = target ? touch : null;
    if (shore) this.shoreGoal = landings.get(`${last.x},${last.y}`) ?? { x: tx, y: ty };
    this.marker = best.length ? last : null;
    if (!best.length && target) {
      this.faceToward(touch.x, touch.y);
      void this.interact();
    }
  }

  /** The way to the nearest of `goals`: round people, and round doors that weren't tapped. */
  private walkTo(goals: { x: number; y: number }[]) {
    const door = (x: number, y: number) => !!this.warpAt(x, y) && !(goals.length === 1 && goals[0].x === x && goals[0].y === y);
    const person = (x: number, y: number) => !!this.strollerAt(x, y);
    const { W, H } = this.terrain;
    return findWalk({ x: this.player.x, y: this.player.y }, goals, { open: this.passable, person, door }, W, H, this.map.kind === 'world' ? 600 : 1500);
  }

  /** Before each step of a tapped walk: goes round anyone now in the way. False while the only way is shut. */
  private wayClear() {
    if (this.path.some((p) => this.strollerAt(p.x, p.y)) && this.clock >= (this.wait?.next ?? 0)) {
      const p = this.walkTo(this.pathEnds);
      if (this.wait) this.wait.next = this.clock + 250;
      if (p) {
        this.path = p;
        this.marker = p[p.length - 1] ?? null;
      }
    }
    const next = this.path[0];
    const n = next && this.strollerAt(next.x, next.y);
    if (!n) {
      this.wait = null;
      return true;
    }
    this.wait ??= { since: this.clock, next: this.clock + 250 };
    if (n.t >= 1) this.stepAside(n);
    if (this.clock - this.wait.since > 4000) this.stopWalk();
    return false;
  }

  private onPath(x: number, y: number) {
    return this.path.some((p) => p.x === x && p.y === y);
  }
  /** Can someone strolling about step here? Never into a doorway, where they would shut it. */
  private roomFor(x: number, y: number) {
    return !this.blocked(x, y) && !this.warpAt(x, y) && ![this.player, ...this.followers].some((w) => w.x === x && w.y === y);
  }
  /** Out of the party's way if there is room beside it, otherwise further along it. */
  private stepAside(n: Npc) {
    const free = DIR_LIST.filter((d) => this.roomFor(n.x + DIRS[d][0], n.y + DIRS[d][1]));
    const d = free.find((d) => !this.onPath(n.x + DIRS[d][0], n.y + DIRS[d][1])) ?? free[0];
    if (!d) return;
    n.dir = d;
    this.step(n, n.x + DIRS[d][0], n.y + DIRS[d][1], STEP_MS * 1.4);
  }

  private interactable(x: number, y: number) {
    return !!(this.npcAt(x, y) || this.chestAt(x, y) || this.map.objects?.some((o) => o.x === x && o.y === y) || this.terrain.signs.has(`${x},${y}`) || this.terrain.cells[y]?.[x]?.obj === 'counter');
  }
  private faceToward(x: number, y: number) {
    const dx = x - this.player.x;
    const dy = y - this.player.y;
    this.player.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }

  // ------------------------------------------------------------------ walking

  private update(dt: number) {
    this.clock += dt * 1000;
    const due = this.timers.filter((t) => t.at <= this.clock);
    this.timers = this.timers.filter((t) => t.at > this.clock);
    for (const t of due) t.f();
    for (const w of [...this.tweens]) {
      w.t += dt * 1000;
      w.f(Math.min(1, w.t / w.ms));
      if (w.t >= w.ms) {
        this.tweens.splice(this.tweens.indexOf(w), 1);
        w.done();
      }
    }
    if (!this.player) return;
    game().playtime += dt;
    for (const w of [...this.npcs, ...this.followers]) this.advance(w, dt);
    let left = this.advance(this.player, dt);
    // keep walking without a hitch: spend what is left of this frame on the next step
    for (let i = 0; i < 3 && this.player.t >= 1; i++) {
      this.think();
      if (this.player.t >= 1) break;
      left = this.advance(this.player, left);
      for (const f of this.followers) if (f.t < 1 && left > 0) this.advance(f, 0);
    }
    this.wander();
  }

  /** moves a walker along its step; returns the time left over (s) */
  private advance(w: Walker, dt: number) {
    let over = 0;
    if (w.t < 1) {
      const need = ((1 - w.t) * w.ms) / 1000;
      over = Math.max(0, dt - need);
      w.t = Math.min(1, w.t + (dt * 1000) / w.ms);
      if (w.t > 0.9999) w.t = 1;
      w.phase += (Math.min(dt, need) * 1000) / w.ms / 2;
      w.walk = Math.min(1, w.walk + dt * 12);
      if (w.t >= 1) {
        w.fx = w.x;
        w.fy = w.y;
        const f = w.done;
        w.done = undefined;
        f?.();
      }
    } else {
      w.walk = Math.max(0, w.walk - dt * 9);
      if (!w.walk) w.phase = Math.round(w.phase * 2) / 2;
    }
    return over;
  }
  private pos(w: Walker): [number, number] {
    return [w.fx + (w.x - w.fx) * w.t + 0.5, (w.fy + (w.y - w.fy) * w.t + FEET) * TY];
  }

  private think() {
    if (this.busy || ui.busy) return;
    const k = (...n: string[]) => n.some((q) => this.keys.has(q));
    let dir: Dir | null = k('arrowup', 'w') ? 'up' : k('arrowdown', 's') ? 'down' : k('arrowleft', 'a') ? 'left' : k('arrowright', 'd') ? 'right' : null;
    if (this.joy?.active && this.joy.dir) dir = this.joy.dir;
    const pl = this.player;
    if (dir) {
      this.stopWalk();
      this.tryStep(dir);
      return;
    }
    if (this.path.length && !this.wayClear()) return;
    if (this.path.length) {
      const n = this.path.shift()!;
      if (!this.tryStep(n.x > pl.x ? 'right' : n.x < pl.x ? 'left' : n.y > pl.y ? 'down' : 'up')) this.path = [];
      if (!this.path.length) this.marker = null;
      return;
    }
    if (this.shoreGoal) {
      const g = this.shoreGoal;
      this.shoreGoal = null;
      if (Math.abs(g.x - pl.x) + Math.abs(g.y - pl.y) === 1) this.tryStep(g.x > pl.x ? 'right' : g.x < pl.x ? 'left' : g.y > pl.y ? 'down' : 'up');
      return;
    }
    if (this.pathGoal) {
      const g = this.pathGoal;
      this.pathGoal = null;
      const dx = g.x - pl.x;
      const dy = g.y - pl.y;
      const across = (Math.abs(dx) === 2 && dy === 0) || (Math.abs(dy) === 2 && dx === 0) ? this.terrain.cells[pl.y + dy / 2]?.[pl.x + dx / 2]?.obj === 'counter' : false;
      if (Math.abs(dx) + Math.abs(dy) === 1 || across) {
        this.faceToward(g.x, g.y);
        void this.interact();
      }
    }
  }

  private step(w: Walker, x: number, y: number, ms = STEP_MS, done?: () => void) {
    if (w.t < 1) {
      w.fx = w.x;
      w.fy = w.y;
    }
    w.x = x;
    w.y = y;
    w.t = 0;
    w.ms = ms;
    w.done = done;
  }

  private tryStep(dir: Dir): boolean {
    const pl = this.player;
    pl.dir = dir;
    const nx = pl.x + DIRS[dir][0];
    const ny = pl.y + DIRS[dir][1];
    if ((nx < 0 || ny < 0 || nx >= this.terrain.W || ny >= this.terrain.H) && this.map.exit) {
      void this.leave();
      return true;
    }
    if (this.blocked(nx, ny)) return false;
    const st = game();
    if (this.aboard()) {
      if (this.isSea(nx, ny)) {
        st.ship = { x: nx, y: ny };
        if (dir === 'left' || dir === 'right') this.ship!.flip = dir === 'left';
        for (const f of this.followers) Object.assign(f, { x: nx, y: ny, fx: nx, fy: ny, t: 1 });
        this.step(pl, nx, ny, STEP_MS * 0.85, () => Object.assign(st, { x: nx, y: ny, dir }));
        return true;
      }
      st.sailing = false;
      this.trail = [];
      for (const f of this.followers) Object.assign(f, { x: pl.x, y: pl.y, fx: pl.x, fy: pl.y, t: 1 });
      sfx('door');
      playMusic(nightMusic(st, this.map));
    }
    const boarding = !!this.ship && !!st.ship && !st.sailing && st.ship.x === nx && st.ship.y === ny;
    this.trail.unshift({ x: pl.x, y: pl.y, dir: pl.dir });
    this.trail.length = Math.min(this.trail.length, 4);
    this.step(pl, nx, ny, STEP_MS, () => {
      Object.assign(st, { x: pl.x, y: pl.y, dir: pl.dir });
      st.steps++;
      if (boarding) {
        st.sailing = true;
        this.stopWalk();
        sfx('confirm');
        playMusic('sea');
        return;
      }
      void this.arrived();
    });
    this.followers.forEach((f, i) => {
      const t = this.trail[i];
      if (!t || (t.x === f.x && t.y === f.y)) return;
      f.dir = t.x > f.x ? 'right' : t.x < f.x ? 'left' : t.y > f.y ? 'down' : 'up';
      this.step(f, t.x, t.y);
    });
    return true;
  }

  private wander() {
    if (this.busy || ui.busy) return;
    for (const n of this.npcs) {
      if (!n.def.wander || n.t < 1 || this.clock < n.next || !this.shown(n)) continue;
      // someone the party is walking up to waits for it
      if (this.pathGoal?.x === n.x && this.pathGoal.y === n.y) continue;
      n.next = this.clock + 1400 + Math.random() * 2600;
      const d = DIR_LIST[Math.floor(Math.random() * 4)];
      const x = n.x + DIRS[d][0];
      const y = n.y + DIRS[d][1];
      n.dir = d;
      if (Math.abs(x - n.homeX) > 2 || Math.abs(y - n.homeY) > 2 || !this.roomFor(x, y) || this.onPath(x, y)) continue;
      this.step(n, x, y, STEP_MS * 2);
    }
  }

  private async arrived() {
    const st = game();
    const m = this.map;
    const pl = this.player;
    const warp = this.warpAt(pl.x, pl.y);
    if (warp) {
      this.stopWalk();
      sfx('door');
      return this.warp(warp.to, warp.tx, warp.ty, warp.dir ?? pl.dir);
    }
    if (m.rows[pl.y][pl.x] === 'X' && m.exit) return this.leave();
    const trig = m.triggers.find((t) => t.x === pl.x && t.y === pl.y && (!t.unless || !hasFlag(st, t.unless)) && (!t.if || hasFlag(st, t.if)));
    if (trig) {
      this.stopWalk();
      return this.runScript(trig.script);
    }
    const cell = this.terrain.cells[pl.y][pl.x];
    const zone = m.zones?.find((z) => pl.x >= z.x0 && pl.x <= z.x1 && pl.y >= z.y0 && pl.y <= z.y1);
    if (zone && cell.enc > 0 && !(window as unknown as { __noEnc?: boolean }).__noEnc) {
      this.enc -= cell.enc;
      if (this.enc <= 0) {
        this.enc = 14 + Math.floor(Math.random() * 18);
        this.stopWalk();
        const r = await this.battle(nightTroop(st, m, zone.troops[Math.floor(Math.random() * zone.troops.length)]), undefined, nightTide(st));
        if (r === 'lose') await this.gameOver();
        else autosave(st);
      }
    }
  }

  private async leave() {
    const ex = this.map.exit!;
    this.stopWalk();
    sfx('door');
    await this.warp(ex.to, ex.tx, ex.ty, 'down');
  }

  async warp(to: string, x: number, y: number, dir: Dir = 'down', then?: string) {
    this.busy = true;
    await this.fadeTo(1, 240);
    Object.assign(game(), { map: nightRedirect(game(), to), x, y, dir });
    await this.enter({ then });
  }

  // ------------------------------------------------------------------ talking, chests, scripts

  private async interact() {
    const pl = this.player;
    if (this.busy || ui.busy || pl.t < 1) return;
    let tx = pl.x + DIRS[pl.dir][0];
    let ty = pl.y + DIRS[pl.dir][1];
    if (this.terrain.cells[ty]?.[tx]?.obj === 'counter') {
      tx += DIRS[pl.dir][0];
      ty += DIRS[pl.dir][1];
    }
    const npc = this.npcAt(tx, ty);
    if (npc) {
      if (!npc.mon) npc.dir = OPP[pl.dir];
      ui.speakerLook = npc.mon ? null : npc.look;
      await this.runScript(npc.def.talk);
      ui.speakerLook = null;
      return;
    }
    const chest = this.chestAt(tx, ty);
    if (chest) {
      const st = game();
      const key = 'chest:' + chest.id;
      this.busy = true;
      try {
        if (hasFlag(st, key)) return await ui.say('It\'s empty.');
        setFlag(st, key);
        this.build();
        this.sparkle(tx + 0.5, (ty + 0.4) * TY, 0xffd880);
        sfx('chest');
        if (chest.gold) {
          st.gold += chest.gold;
          await ui.say(`Found ${chest.gold} gold!`);
        } else if (chest.item) {
          addItem(st, chest.item, chest.count ?? 1);
          await ui.say(`Found ${chest.count && chest.count > 1 ? chest.count + ' x ' : ''}${ITEMS[chest.item].name}!`);
        }
      } finally {
        this.busy = false;
      }
      return;
    }
    const sign = this.terrain.signs.get(`${tx},${ty}`);
    if (sign) {
      const WAY: Record<ExitDir, string> = { up: 'north', down: 'south', left: 'west', right: 'east' };
      return ui.say(`The sign points ${WAY[sign.dir]}: ${this.beyond(sign)}.`);
    }
    const obj = this.map.objects?.find((o) => o.x === tx && o.y === ty);
    if (obj) {
      await this.runScript(obj.script);
      if (this.gates() !== this.gateKey) this.build();
    }
  }

  async runScript(id: string) {
    const f = SCRIPTS[id];
    if (!f) return;
    this.busy = true;
    try {
      await f(this.ctx());
    } finally {
      this.busy = false;
    }
  }

  ctx(): Ctx {
    const who = (id: string) => (id === 'player' ? this.player : this.npcs.find((n) => n.def.id === id));
    return {
      st: game(),
      say: (t, w) => ui.say(t, w || undefined),
      ask: (t, w) => ui.ask(t, w),
      choose: (o, title) => ui.choose(o, { title }),
      shop: (id, w) => ui.shop(id, w),
      inn: (price, w) =>
        ui.inn(price, w, async () => {
          await this.fadeTo(1, 500);
          sfx('inn');
          await this.after(1200);
          await this.fadeTo(0, 500);
        }),
      battle: async (troop, o) => {
        const r = await this.battle(troop, o?.music, o?.tide, o?.loseOk);
        if (r === 'lose' && !o?.loseOk) void this.gameOver();
        else this.busy = true;
        return r;
      },
      refresh: () => {
        this.refreshParty();
        // a monster that has just stepped onto the map brings its art with it
        for (const n of this.npcs) if (!n.mon && n.look.startsWith('mon:') && this.shown(n)) void loadMonster(n.look.slice(4)).then((r) => (n.mon = r));
        if (this.gates() !== this.gateKey) this.build();
      },
      fadeOut: (ms) => this.fadeTo(1, ms),
      fadeIn: (ms) => this.fadeTo(0, ms),
      wait: (ms) => this.after(ms),
      music: (n) => playMusic(n),
      sfx: (n) => sfx(n as Parameters<typeof sfx>[0]),
      toast: (s) => ui.toast(s),
      warp: (m, x, y, d, then) => this.warp(m, x, y, d ?? 'down', then),
      face: (id, d) => {
        const w = who(id);
        if (w) w.dir = d;
      },
      walk: async (id, steps) => {
        const n = who(id);
        if (!n) return;
        for (const d of steps) {
          n.dir = d;
          await new Promise<void>((r) => this.step(n, n.x + DIRS[d][0], n.y + DIRS[d][1], STEP_MS * 1.4, r));
        }
      },
      shake: () => void (this.shakeK = 1),
      flash: (c = 0xffffff) => {
        this.flashC = c;
        void this.tween(450, (k) => (this.flashK = (1 - k) * 0.85));
      },
      ending: async () => {
        await this.fadeTo(1, 1200);
        this.host.title();
      },
    };
  }

  async battle(troop: string, music?: string, tide?: number, loseOk?: boolean): Promise<Result> {
    this.busy = true;
    this.stopWalk();
    this.joy = null;
    this.keys.clear();
    sfx('encounter');
    this.flashC = 0xffffff;
    void this.tween(300, (k) => (this.flashK = Math.abs(Math.sin(k * Math.PI * 2)) * 0.7 * (1 - k)));
    void this.tween(520, (k) => (this.zoom = 1 + k * k * 0.9));
    await this.after(240);
    await this.fadeTo(1, 280);
    ui.hud(false);
    this.labelBox.style.display = 'none';
    const pl = this.player;
    const bg = this.map.zones?.find((z) => z.battleBg && pl.x >= z.x0 && pl.x <= z.x1 && pl.y >= z.y0 && pl.y <= z.y1)?.battleBg ?? this.map.battleBg;
    const r = await this.host.battle({ troop, bg, music, tide, loseOk });
    this.zoom = 1;
    this.labelBox.style.display = '';
    this.busy = false;
    if (r === 'lose' && !loseOk) return r;
    ui.hud(true);
    void this.fadeTo(0, 300);
    playMusic(this.aboard() ? 'sea' : nightMusic(game(), this.map));
    this.refreshParty();
    return r;
  }

  private async gameOver() {
    this.busy = true;
    this.fade = 1;
    await ui.say('Darkness closes in... but the dawn always comes back.');
    this.host.title();
  }

  async openMenu() {
    if (this.busy || ui.busy || !this.player || this.player.t < 1) return;
    this.stopWalk();
    this.busy = true;
    let w;
    try {
      w = (await ui.fieldMenu(this.map.name))?.warp;
    } finally {
      this.busy = false;
      this.refreshParty();
    }
    if (w) await this.warp(w.to, w.x, w.y, w.dir);
  }

  // ------------------------------------------------------------------ drawing

  private sparks: { x: number; y: number; vx: number; vy: number; t: number; c: number }[] = [];
  private sparkle(x: number, y: number, c: number) {
    for (let i = 0; i < 22; i++) this.sparks.push({ x, y, vx: (Math.random() - 0.5) * 2.2, vy: -0.8 - Math.random() * 1.8, t: 0, c });
  }

  private camera(dt: number) {
    const { W, H } = this.p;
    const world = this.map.kind === 'world';
    // a small room is shown whole
    const across = world ? 9.6 : this.map.kind === 'interior' && this.map.rows[0].length <= 12 ? Math.max(8, this.map.rows[0].length + 0.3) : 8.8;
    const u = Math.min(W / across, H / 8.4);
    this.base = u;
    this.unit = u * this.zoom;
    const [px, py0] = this.pos(this.player);
    const py = py0 - 0.4;
    const vw = W / u;
    const vh = H / u;
    const clamp = (v: number, size: number, view: number) => (size <= view ? size / 2 : Math.max(view / 2, Math.min(size - view / 2, v)));
    const x = clamp(px, this.terrain.W, vw);
    const y = clamp(py, this.terrain.H * TY, vh);
    if (!this.camSet) {
      this.camSet = true;
      this.camX = x;
      this.camY = y;
    }
    const k = 1 - Math.exp(-dt * 9);
    this.camX += (x - this.camX) * k;
    this.camY += (y - this.camY) * k;
    // zooming into a battle goes toward the party
    if (this.zoom > 1) {
      const z = 1 - 1 / this.zoom;
      this.camX += (px - this.camX) * z * 0.2;
      this.camY += (py - this.camY) * z * 0.2;
    }
  }

  frame(p: PixiPainter, dt: number) {
    this.update(dt);
    if (!this.terrain || !this.player || !this.air) {
      const e = airOf(allMaps.brindle, false).env;
      p.begin({ ...e, clear: 0, fade: 1, bloom: 0 });
      p.end();
      return;
    }
    if (this.seen !== assets.version) {
      this.seen = assets.version;
      this.build();
    }
    this.camera(dt);
    const t = p.time;
    const u = this.unit;
    const T = this.terrain;
    this.shakeK = Math.max(0, this.shakeK - dt * 2.6);
    const sh = this.shakeK * u * 0.14;
    const ox = p.W / 2 - this.camX * u + Math.sin(t * 71) * sh;
    const oy = p.H / 2 - this.camY * u + Math.cos(t * 83) * sh;
    const SX = (x: number) => ox + x * u;
    const SY = (y: number) => oy + y * u;
    const x0 = -ox / u;
    const x1 = (p.W - ox) / u;
    const y0 = -oy / u;
    const y1 = (p.H - oy) / u;
    const scale = this.map.kind === 'world' ? 0.8 : 1;

    // ---- lights
    const lights = this.lights;
    lights.length = 0;
    const [lx, ly] = this.pos(this.player);
    const [lc, lr, lk] = this.air.lantern;
    if (lk) lights.push({ x: SX(lx), y: SY(ly - 0.75), z: u * 1.15, r: lr * u * (1 + Math.sin(t * 7) * 0.012 + Math.sin(t * 13.7) * 0.01), color: lc, k: lk * (1 + Math.sin(t * 9.1) * 0.03) });
    const near = T.lamps.filter((l) => l.x + l.r > x0 && l.x - l.r < x1 && l.y + l.r > y0 && l.y - l.r < y1);
    const flick = (l: { flicker: number; ph: number }) => 1 + l.flicker * (Math.sin(t * 9 + l.ph) * 0.6 + Math.sin(t * 23 + l.ph * 2) * 0.4);
    const day = this.air.cast && !this.night ? 0.45 : 1;
    for (const l of near) lights.push({ x: SX(l.x), y: SY(l.y), z: l.r * u * 0.26, r: l.r * u, color: l.color, k: l.k * flick(l) * day });
    for (const g of T.exits) {
      if (this.map.kind === 'town' || this.map.kind === 'world') break;
      const c = g.cells[Math.floor(g.cells.length / 2)];
      const [dx, dy] = DIRS[g.dir];
      lights.push({ x: SX(c.x + 0.5 + dx * 0.9), y: SY((c.y + 0.5 + dy * 1.1) * TY), z: u, r: u * 3.6, color: T.cutaway ? 0xffc070 : 0xffe8b8, k: T.cutaway ? 0.5 : 0.7 });
    }
    const env = (this.env ??= { ...this.air.env, lights });
    env.fade = this.fade;
    env.fadeColor = this.fadeColor;
    this.ground.prepare((p.W / 2 - ox) / u, (p.H / 2 - oy) / u / TY, this.base);
    p.begin(env);

    // ---- the ground and what lies on it
    this.ground.draw((p.W / 2 - ox) / u, (p.H / 2 - oy) / u / TY, u);
    const vis = (i: Item, m = 0) => i.x + i.hw + m > x0 && i.x - i.hw - m < x1 && i.y > y0 && i.y - i.h - m < y1;
    for (const i of T.flats) if (vis(i, 0.6)) p.sprite(i.name, SX(i.x), SY(i.y), u * i.k, { tint: i.tint });
    if (this.marker) {
      const k = (t * 1.6) % 1;
      const [mx, my] = [SX(this.marker.x + 0.5), SY((this.marker.y + 0.5) * TY)];
      p.glow(mx, my, u * 0.6, 0xffe9a8, 0.35, { sy: TY });
      p.dot('ring', mx, my, u * (0.3 + k * 0.7), 0xfff0c0, (1 - k) * 0.7);
    }

    // ---- shadows
    const people = this.walkers();
    const cast = this.air.cast;
    // only the rows in sight (things are sorted by depth)
    const from = this.row(y0 - 1);
    const to = this.row(y1 + 4.5);
    const slant: [number, number] = [-0.62, 0.3];
    for (let q = from; q < to; q++) {
      const i = T.items[q];
      if (!vis(i, 1.4)) continue;
      if (i.foot) p.shadow(SX(i.x), SY(i.y - 0.02), i.foot * i.k * u * 1.15, i.foot * i.k * u * 0.62, cast ? 0.34 : 0.5);
      if (cast && i.cast) {
        const k = u * i.k;
        const m: Mat = [i.flip ? -k : k, 0, slant[0] * k * i.cast, slant[1] * k * i.cast, SX(i.x), SY(i.y - 0.03)];
        p.spriteM(i.name, m, { flash: 1, flashColor: 0x0c1230, alpha: cast, lit: 0, sway: (i.sway ?? 0) * 0.5, phase: i.ph });
      }
    }
    for (const w of people) {
      const [x, y] = this.pos(w);
      const big = (w as Npc).mon;
      const r = big ? big.size * 0.4 : 0.3 * scale;
      p.shadow(SX(x), SY(y), r * u * 1.15, r * u * 0.5, 0.5);
      if (cast && !big) this.person(w, [scale * u, 0, slant[0] * u * scale, slant[1] * u * scale, SX(x), SY(y)], { flash: 1, flashColor: 0x0c1230, alpha: cast, lit: 0 }, w.dir === 'left');
    }

    // ---- everything that stands, back to front
    const st = game();
    const list: { z: number; d: () => void }[] = [];
    for (const w of people) {
      const [x, y] = this.pos(w);
      const mon = (w as Npc).mon;
      if (mon) {
        const v = rigView(mon.name, 'battle');
        list.push({ z: y + 0.05, d: () => drawRig(p, mon.name, 'battle', place(SX(x), SY(y + 0.1), u), monsterPose(v, t, w.seed), { tint: mon.tint, lit: 1, flash: cast ? 0 : 0.16, flashColor: this.air.env.shadowTint }) });
      } else list.push({ z: y + (w === this.player ? 0.004 : 0), d: () => this.person(w, place(SX(x), SY(y), u * scale), {}, w.dir === 'left') });
    }
    if (this.ship && st.ship) {
      const [ax, ay] = this.aboard() ? this.pos(this.player) : [st.ship.x + 0.5, (st.ship.y + FEET) * TY];
      const s = assets.variants('ship')[0] ?? assets.variants('boat')[0] ?? 'ship';
      list.push({ z: ay, d: () => p.sprite(s, SX(ax), SY(ay + 0.1 + Math.sin(t * 1.7) * 0.02), u * 0.9, { flipX: this.ship!.flip, rot: Math.sin(t * 1.3) * 0.025 }) });
    }
    list.sort((a, b) => a.z - b.z);
    let n = 0;
    const o: DrawOpts & { sy?: number } = {};
    for (let q = from; q < to; q++) {
      const i = T.items[q];
      while (n < list.length && list[n].z <= i.z) list[n++].d();
      if (!vis(i)) continue;
      const k = u * i.k;
      o.tint = i.tint;
      o.sway = i.sway ? i.sway * (u / 43) * i.k : 0;
      o.phase = i.ph + i.x * 0.35;
      o.flipX = i.flip;
      o.sy = i.ky;
      o.flash = i.soft;
      o.flashColor = this.night ? 0x24403c : 0x6a9c44;
      o.blur = i.blur;
      o.cut = i.cut;
      o.lit = i.lit;
      p.sprite(i.name, SX(i.x), SY(i.y), k, o);
    }
    while (n < list.length) list[n++].d();

    // ---- light in the air
    for (const l of near) {
      if (!l.glow) continue;
      const k = flick(l) * l.glow * (cast && !this.night ? 0.5 : 1);
      p.glow(SX(l.x), SY(l.y), l.r * u * 0.36, l.color, 0.4 * k);
      p.glow(SX(l.x), SY(l.y), l.r * u * 0.9, l.color, 0.09 * k);
      if (l.flicker > 0.1) for (let i = 0; i < 4; i++) {
        const q = (t * 0.55 + i / 4 + l.ph) % 1;
        p.dot('spark', SX(l.x + Math.sin(l.ph * 5 + i * 2 + q * 5) * 0.14), SY(l.y - q * 0.9), u * 0.07 * (1 - q), 0xffc070, 1 - q);
      }
    }
    if (T.cutaway || T.windows.length) this.roomLight(p, SX, SY, u, t);
    this.markExits(p, SX, SY, u, t);
    this.beams(p, u, t);
    this.sparksDraw(p, SX, SY, u, dt);
    this.airborne(p, SX, SY, u, t, dt, [x0, y0, x1, y1]);
    this.foreground(p, u, t);
    if (this.joy?.active) {
      const j = this.joy;
      const dx = j.x - j.ox;
      const dy = j.y - j.oy;
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(d, 34);
      p.dot('ring', j.ox, j.oy, 104, 0xfff4d8, 0.28);
      p.glow(j.ox + (dx / d) * k, j.oy + (dy / d) * k, 30, 0xffe8b0, 0.6);
    }
    if (this.flashK > 0) p.rect(0, 0, p.W, p.H, this.flashC, Math.min(1, this.flashK));
    p.end();
    this.moveLabels(SX, SY, u);
  }

  private walkers(): (Walker | Npc)[] {
    const out: (Walker | Npc)[] = this.npcs.filter((n) => this.shown(n) && (n.mon || !n.look.startsWith('mon:')));
    if (!this.aboard()) for (const w of [...this.followers].reverse()) if (w.t < 1 || w.x !== this.player.x || w.y !== this.player.y) out.push(w);
    if (!this.aboard()) out.push(this.player);
    return out;
  }

  private person(w: Walker, m: Mat, o: Parameters<typeof drawRig>[5], flip: boolean) {
    const view = VIEW[w.dir];
    const pose = lerpPose(personPose('idle', this.p.time, view, w.seed), personPose('walk', w.phase, view, w.seed), w.walk);
    const mm: Mat = flip ? [-m[0], -m[1], m[2], m[3], m[4], m[5]] : m;
    const look = typeof (w as Npc).def?.look === 'object' ? ((w as Npc).def.look as (typeof LOOKS)[string]) : w.look;
    drawRig(this.p, `people:${w.look}`, view, mm, pose, { ...o, look });
  }

  /** the first thing drawn at depth y or later */
  private row(y: number) {
    const a = this.terrain.items;
    let lo = 0;
    let hi = a.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (a[m].z < y) lo = m + 1;
      else hi = m;
    }
    return lo;
  }

  /** evening light slanting in at the windows, and lamplight falling out on the grass */
  private roomLight(p: PixiPainter, SX: (v: number) => number, SY: (v: number) => number, u: number, t: number) {
    const T = this.terrain;
    for (const w of T.windows) {
      const k = 0.9 + 0.1 * Math.sin(t * 0.6 + w.x);
      p.glow(SX(w.x), SY(w.y), u * 0.75, 0xffe0a8, 0.3 * k);
      p.stamp('#shaft', SX(w.x - 0.42), SY(w.y + 1.35), u * 1.5, u * 3.3, { tint: 0xffd69a, alpha: 0.42 * k, add: true, rot: 0.3 });
      p.glow(SX(w.x - 0.85), SY(w.y + 2.5), u * 0.85, 0xffd090, 0.34 * k, { sy: 0.55, sx: 1.1 });
    }
    if (!T.cutaway) return;
    for (const x of [-0.7, T.W + 0.7]) for (const f of [0.42, 0.75]) p.glow(SX(x), SY(T.H * TY * f), u * 1.15, 0xffa850, 0.2, { sx: 0.75 });
    for (const g of T.exits) {
      const x = g.cells.reduce((a, c) => a + c.x, 0) / g.cells.length + 0.5;
      if (g.dir === 'down') for (const [d, r, a] of [[0.5, 1.5, 0.34], [1.6, 2.3, 0.2]]) p.glow(SX(x), SY((T.H + d) * TY), u * r, 0xffb868, a, { sx: 0.8 });
    }
  }

  private markExits(p: PixiPainter, SX: (v: number) => number, SY: (v: number) => number, u: number, t: number) {
    const inside = this.map.kind !== 'town';
    for (const g of this.terrain.exits) {
      const [dx, dy] = DIRS[g.dir];
      const cx = g.cells.reduce((a, c) => a + c.x, 0) / g.cells.length + 0.5;
      const cy = (g.cells.reduce((a, c) => a + c.y, 0) / g.cells.length + 0.5) * TY;
      const w = g.cells.length;
      const pulse = 0.8 + 0.2 * Math.sin(t * 2.6);
      p.glow(SX(cx + dx * 0.7), SY(cy + dy * 0.6), u * (0.9 + w * 0.35), 0xffe8b0, (inside ? (this.map.kind === 'cave' ? 0.22 : 0.2) : 0.3) * pulse, { sx: dx ? 0.8 : 1.2, sy: dy ? 0.8 : 1.1 });
      if (!this.terrain.cutaway) p.glow(SX(cx + dx * 1.8), SY(cy + dy * 1.5), u * (1.6 + w * 0.5), 0xfff0c8, (inside ? (this.map.kind === 'cave' ? 0.14 : 0.14) : 0.16) * pulse);
      // two chevrons drifting outward, dark-edged so they read on grass and on light alike
      const base = Math.atan2(dy, dx);
      for (const late of [0, 0.5]) {
        const k = (t * 0.6 + late) % 1;
        const ax = SX(cx + dx * (k * 0.9 - 0.35));
        const ay = SY(cy + dy * (k * 0.9 - 0.35));
        const al = Math.sin(k * Math.PI);
        for (const [c, len, wide, a0] of [[0x1a0e04, 0.8, 2.9, 0.8], [0xffd070, 0.7, 1.5, 1], [0xfffbe8, 0.62, 0.8, 1]] as const)
          for (const s of [1, -1]) {
            const a = base + Math.PI - s * 0.8;
            p.stamp('#streak', ax + Math.cos(a) * u * 0.24, ay + Math.sin(a) * u * 0.24, u * len, u * 0.16 * wide, { tint: c, alpha: al * a0, add: c !== 0x1a0e04, rot: a });
          }
      }
    }
  }

  private beams(p: PixiPainter, u: number, t: number) {
    const b = this.air.beams;
    if (!b) return;
    const W = p.W;
    const H = p.H;
    const drift = this.camX * u * 0.35;
    for (let i = 0; i < 5; i++) {
      const span = W * 1.6;
      const x = ((((i * span) / 5 + hash(i, 3) * 90 - drift) % span) + span) % span - W * 0.3;
      const a = b * (0.05 + 0.045 * Math.sin(t * 0.33 + i * 1.9)) * (this.map.kind === 'interior' ? 1.5 : 1);
      p.stamp('#shaft', x + H * 0.13, H * 0.36, W * (0.2 + hash(i, 5) * 0.24), H * 0.95, { tint: this.air.beamColor, alpha: Math.max(0, a), add: true, rot: 0.38 });
    }
  }

  private sparksDraw(p: PixiPainter, SX: (v: number) => number, SY: (v: number) => number, u: number, dt: number) {
    for (const s of this.sparks) {
      s.t += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += dt * 2.4;
      p.dot(s.t % 0.2 > 0.1 ? 'star' : 'spark', SX(s.x), SY(s.y), u * 0.26 * (1 - s.t / 1.1), s.c, 1 - s.t / 1.1);
    }
    this.sparks = this.sparks.filter((s) => s.t < 1.05);
  }

  private airborne(p: PixiPainter, SX: (v: number) => number, SY: (v: number) => number, u: number, t: number, dt: number, [x0, y0, x1, y1]: number[]) {
    const k = this.air.motes;
    if (k === 'none') return;
    const N = { pollen: 26, fireflies: 22, dust: 26, spores: 34, snow: 70, ash: 44, leaves: 18, bubbles: 24 }[k];
    const w = x1 - x0 + 2;
    const h = y1 - y0 + 2;
    while (this.motes.length < N) this.motes.push({ x: x0 + Math.random() * w, y: y0 + Math.random() * h, vx: Math.random() - 0.5, vy: Math.random() - 0.5, s: 0.5 + Math.random(), ph: Math.random() * 7, life: 0 });
    for (const m of this.motes) {
      m.life = Math.min(1, m.life + dt);
      const wind = Math.sin(t * 0.3 + m.ph) * 0.12;
      const [vx, vy] = {
        pollen: [0.16 + wind, -0.03 + Math.sin(t + m.ph) * 0.08], fireflies: [m.vx * 0.5 + Math.sin(t * 0.7 + m.ph) * 0.4, m.vy * 0.3 + Math.cos(t * 0.9 + m.ph) * 0.25], dust: [m.vx * 0.1, 0.04 + m.vy * 0.05],
        spores: [m.vx * 0.14 + wind * 0.6, -0.12 - m.s * 0.08], snow: [0.3 + wind * 2, 0.9 + m.s * 0.5], ash: [0.25 + wind * 2, -0.3 + m.vy * 0.5], leaves: [0.7 + wind * 3, 0.5 + Math.sin(t * 2 + m.ph) * 0.3], bubbles: [wind, -0.35 - m.s * 0.2],
      }[k];
      m.x += vx * dt;
      m.y += vy * dt;
      m.x = x0 - 1 + ((((m.x - x0 + 1) % w) + w) % w);
      m.y = y0 - 1 + ((((m.y - y0 + 1) % h) + h) % h);
      const X = SX(m.x);
      const Y = SY(m.y);
      // a room's dust stays in the room
      if (this.terrain.cutaway && (m.x < 0.3 || m.x > this.terrain.W - 0.3 || m.y < 0 || m.y > this.terrain.H * TY - 0.5)) continue;
      const tw = 0.5 + 0.5 * Math.sin(t * 2.2 + m.ph * 3);
      const z = u * m.s;
      if (k === 'pollen') p.dot('spark', X, Y, z * 0.12, 0xfff0c0, 0.5 * tw * m.life);
      else if (k === 'fireflies') (p.dot('spark', X, Y, z * 0.15, 0xe8ff90, tw ** 2 * m.life), p.glow(X, Y, z * 0.45, 0xa8f060, 0.3 * tw ** 2 * m.life));
      else if (k === 'dust') p.dot('spark', X, Y, z * 0.09, 0xffe8c0, 0.42 * tw * m.life);
      else if (k === 'spores') (p.dot('spark', X, Y, z * 0.12, 0x90ffd8, 0.7 * tw * m.life), p.glow(X, Y, z * 0.3, 0x40e0b0, 0.14 * tw * m.life));
      else if (k === 'snow') p.dot('snow', X, Y, z * 0.13, 0xffffff, 0.75 * m.life);
      else if (k === 'ash') p.dot(m.s > 1 ? 'spark' : 'snow', X, Y, z * 0.1, m.s > 1 ? 0xff9850 : 0xb0a0a0, 0.7 * tw * m.life);
      else if (k === 'leaves') p.dot('leaf', X, Y, z * 0.24, [0xe89030, 0xd06028, 0xf0c050][Math.floor(m.ph) % 3], 0.95 * m.life, { rot: t * 1.4 + m.ph, sx: Math.max(0.2, Math.abs(Math.sin(t * 2 + m.ph))) });
      else p.dot('ring', X, Y, z * 0.16, 0xa0ffe8, 0.4 * m.life);
    }
  }

  /** dark shapes out of focus close to the viewer, moving faster than the ground */
  private foreground(p: PixiPainter, u: number, t: number) {
    if (this.air.fg === 'none' || p.W > p.H) return;
    const W = p.W;
    const H = p.H;
    const px = ((this.camX - this.terrain.W / 2) * u * -0.22) % (W * 0.5);
    const py = Math.max(-40, Math.min(40, (this.camY - (this.terrain.H * TY) / 2) * u * -0.12));
    const leaf = this.air.fg === 'leaf';
    const sw = Math.sin(t * 0.8) * 0.02;
    const o = { tint: leaf ? (this.night ? 0x060c1c : 0x0c2014) : 0x05060e, alpha: leaf ? 0.8 : 0.9 };
    const c = Math.max(-30, Math.min(30, px * 0.25));
    if (leaf) {
      p.stamp('#fgleaf', W * 0.08 + c, H * 0.985 + py * 0.5 + 18, W * 0.72, W * 0.46, { ...o, rot: -0.72 + sw });
      p.stamp('#fgleaf', W * 0.98 + c, H * 0.99 + py * 0.5 + 26, W * 0.62, W * 0.42, { ...o, rot: -2.35 - sw });
    } else {
      p.stamp('#fgrock', W * 0.2 + c, H * 0.965 + 22, W * 0.9, W * 0.4, { ...o, rot: Math.PI });
      p.stamp('#fgrock', W * 0.86 + c, H * 0.975 + 26, W * 0.7, W * 0.4, { ...o, rot: Math.PI + 0.06, flipX: true });
    }
  }

  private moveLabels(SX: (v: number) => number, SY: (v: number) => number, u: number) {
    for (const { el, a } of this.labels) {
      const c = a.sign ?? a.cells[0];
      const x = SX(c.x + 0.5);
      const y = SY(c.y * TY - 0.55);
      const on = x > -60 && x < this.p.W + 60 && y > 0 && y < this.p.H && this.fade < 0.5 && !this.busy;
      el.style.opacity = on ? '1' : '0';
      const half = el.offsetWidth / 2 || 30;
      el.style.transform = `translate(${Math.round(Math.max(half + 6, Math.min(this.p.W - half - 6, x)))}px, ${Math.round(y)}px) translate(-50%, -100%)`;
    }
    void u;
  }

  destroy() {
    this.dead = true;
    for (const f of this.off) f();
    this.labelBox.remove();
    this.ground.destroy();
    ui.onMenu = null;
    ui.hud(false);
  }
}
