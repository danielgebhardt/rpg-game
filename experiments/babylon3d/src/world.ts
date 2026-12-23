/**
 * Exploring in 3D: towns, the world map and dungeons. The rules (grid steps, tap-to-walk, warps, triggers, encounters, the ship) follow
 * the main game's WorldScene; the maps, scripts and pathfinding are the main game's own.
 */
import { ITEMS } from '@game/data/items';
import { MAPS, arrivalScript, type Dir, type MapDef, type NpcDef } from '@game/data/maps';
import { playMusic, sfx, unlockAudio } from '@game/game/audio';
import { nightMusic, nightRedirect, nightTide, nightTroop, nightWash } from '@game/game/night';
import { SCRIPTS, type Ctx } from '@game/game/scripts';
import { game, settings } from '@game/game/session';
import { addItem, autosave, hasFlag, setFlag } from '@game/game/state';
import { markVisited } from '@game/game/teleport';
import { mapBodies } from '@game/world/body';
import { areaName, type AreaExit, type ExitDir } from '@game/world/legend';
import { findWalk } from '@game/world/path';
import { actors } from './actors';
import { runBattle } from './battle';
import { clamp, clock, lerp, onTick, wait } from './clock';
import { B, camera, focus, hex, isTall, lamps, pullBack, scene, setMood, shake, toGround, toScreen, V, warmUp, type Lamp } from './engine';
import { clearFx, puff } from './fx';
import { clone, ownMaterials } from './models';
import { YAW, type Actor } from './types';
import { Hud } from './ui/hud';
import { openMenu } from './ui/menu';
import { innFlow, shopFlow } from './ui/shop';
import { ui } from './ui/ui';
import { DIRS } from './world/dirs';
import { stage } from './world/kit';
import { Place } from './world/place';
import { hole } from './world/placemat';

const STEP_MS = 175;
const ALL = ['up', 'down', 'left', 'right'] as Dir[];
const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
interface At {
  x: number;
  y: number;
}
interface Walker extends At {
  a: Actor;
  dir: Dir;
  /** where its step began */
  fx: number;
  fy: number;
  act: string;
}
interface Npc extends Walker {
  def: NpcDef;
  home: At;
  next: number;
  /** 0..1 through its own step, or -1 standing */
  t: number;
  done?: () => void;
  shown: boolean;
  body?: At[];
}
export interface StartAt {
  map?: string;
  x?: number;
  y?: number;
  dir?: Dir;
  intro?: boolean;
  then?: string;
}
const ZOOM_KEY = 'dawnshard-babylon3d.zoom';
const noEnc = () => !!(window as unknown as { __noEnc?: boolean }).__noEnc;

export class World {
  hud = new Hud();
  map!: MapDef;
  place!: Place;
  busy = false;
  /** set while a map is being built */
  loading = false;
  onGameOver: () => void = () => {};
  onTitle: (ending: boolean) => void = () => {};
  private root = new B.TransformNode('world', scene);
  private party: Walker[] = [];
  private trail: (At & { dir: Dir })[] = [];
  npcs: Npc[] = [];
  private moving = false;
  private t = 0;
  private path: At[] = [];
  private ends: At[] = [];
  private wait: { since: number; next: number } | null = null;
  /** the stroller a tap was on */
  private prey?: Npc;
  private goal: At | null = null;
  private shore: At | null = null;
  /** a tap or key too many at the end of a talk must not start it again */
  private quiet = 0;
  private enc = 20;
  private keys = new Set<string>();
  private joy: { id: number; ox: number; oy: number; on: boolean; dir: Dir | null } | null = null;
  private lantern: Lamp | null = null;
  private ship: { root: B.TransformNode; dispose(): void } | null = null;
  private shipAt = V();
  private marker: B.Mesh;
  private arrows: { m: B.Mesh; dir: ExitDir; x: number; z: number }[] = [];
  private cam = V();
  private camSnap = true;
  private arrowMat: B.StandardMaterial;
  private live = false;
  /** 1 = as designed, more = further away; pinch or the mouse wheel, kept between visits */
  private zoom = 1;
  private wantZoom = 1;
  private pinch: { d: number; z: number } | null = null;
  private fingers = new Map<number, { x: number; y: number }>();
  /** counts scripts begun: one that has handed over to another must not let go of the controls */
  private scriptNo = 0;

  constructor() {
    this.arrowMat = new B.StandardMaterial('arrow', scene);
    this.arrowMat.disableLighting = true;
    this.arrowMat.emissiveColor = hex(0xffd860);
    this.arrowMat.backFaceCulling = false;
    this.marker = B.MeshBuilder.CreateTorus('marker', { diameter: 0.62, thickness: 0.07, tessellation: 28 }, scene);
    this.marker.scaling.y = 0.25;
    const mm = this.arrowMat.clone('marker');
    mm.alpha = 0.85;
    this.marker.material = mm;
    this.marker.parent = this.root;
    this.marker.isPickable = false;
    this.marker.setEnabled(false);
    this.hud.onMenu = () => void this.openMenu();
    onTick((dt) => this.live && this.update(dt));
    this.input();
  }

  get player() {
    return this.party[0];
  }

  // ------------------------------------------------------------------ entering a map

  async start(d: StartAt = {}) {
    const st = game();
    if (d.map) Object.assign(st, { map: d.map, x: d.x ?? st.x, y: d.y ?? st.y, dir: d.dir ?? st.dir });
    this.scriptNo++;
    this.loading = true;
    this.live = false;
    this.busy = true;
    this.stopWalking();
    this.moving = false;
    this.joy = null;
    this.hud.joy(false);
    await this.load();
    this.live = true;
    this.enc = 14 + Math.floor(Math.random() * 16);
    this.hud.setParty(settings().partyBar !== false);
    this.hud.setShown(true);
    this.camSnap = true;
    this.fanOut();
    this.refreshParty();
    this.update(0);
    // let the new shaders compile behind the curtain
    await Promise.race([scene.whenReadyAsync(), new Promise((r) => setTimeout(r, 6000))]);
    warmUp();
    this.loading = false;
    this.busy = false;
    void ui.fade(false, 350);
    markVisited(st, this.map);
    if (this.map.kind !== 'world' && !d.intro) ui.banner(this.map.name);
    if (d.intro) void this.runScript('intro');
    else {
      autosave(st);
      const s = d.then ?? arrivalScript(this.map, st.flags);
      if (s) void this.runScript(s);
    }
  }

  /** The others come in behind the leader (or beside, where there is no room), not all on one tile. */
  private fanOut() {
    if (this.aboard()) return;
    const pl = this.player;
    const [dx, dy] = DIRS[pl.dir];
    const used = [{ x: pl.x, y: pl.y }];
    let from: At = pl;
    this.trail = [];
    for (const w of this.party.slice(1)) {
      const at = [[-dx, -dy], [dy, dx], [-dy, -dx]].map(([x, y]) => ({ x: from.x + x, y: from.y + y })).find((c) => !this.blocked(c.x, c.y) && !this.warpAt(c.x, c.y) && !used.some((u) => u.x === c.x && u.y === c.y));
      if (!at) break;
      Object.assign(w, { x: at.x, y: at.y, fx: at.x, fy: at.y });
      this.face(w, from.x > at.x ? 'right' : from.x < at.x ? 'left' : from.y > at.y ? 'down' : 'up');
      this.trail.push({ ...at, dir: w.dir });
      used.push(at);
      from = at;
    }
  }

  private async load() {
    const st = game();
    this.clear();
    const m = (this.map = MAPS[st.map]);
    const night = nightWash(st, m);
    const place = (this.place = new Place(m, new Set(st.flags), night));
    place.root.parent = this.root;
    setMood(place.style.mood);
    const bodies = mapBodies(m, MAPS);
    const [, heroes, npcs] = await Promise.all([
      place.build(),
      Promise.all(st.party.map((h) => actors.hero(h.id))),
      Promise.all(m.npcs.map((n) => actors.npc(n.look).catch((e) => (console.error('npc', n.id, e), null)))),
      m.kind === 'world' && st.ship ? this.makeShip() : null,
    ]);
    this.partyIds = st.party.map((h) => h.id);
    this.party = heroes.map((a) => this.walker(a, st.x, st.y, st.dir));
    m.npcs.forEach((def, i) => {
      const a = npcs[i];
      if (!a) return;
      this.npcs.push({ ...this.walker(a, def.x, def.y, def.dir ?? 'down'), def, home: { x: def.x, y: def.y }, next: clock.now + 1000 + Math.random() * 2500, t: -1, shown: true, body: bodies.get(def.id) });
    });
    if (m.kind !== 'world' || !st.ship) st.sailing = false;
    this.refreshNpcs();
    if (place.style.lantern) {
      const l = place.style.lantern;
      this.lantern = { pos: V(), color: hex(l.color), power: l.power, range: l.range, flicker: 0.04 };
      lamps.add(this.lantern);
    }
    for (const g of place.exits) this.arrows.push(this.arrow(g.dir, g.cells));
    playMusic(this.aboard() ? 'sea' : nightMusic(st, m));
  }

  private clear() {
    for (const w of [...this.party, ...this.npcs]) w.a.dispose();
    this.party = [];
    this.npcs = [];
    this.trail = [];
    if (this.lantern) lamps.delete(this.lantern);
    this.lantern = null;
    this.ship?.dispose();
    this.ship = null;
    for (const a of this.arrows) a.m.dispose();
    this.arrows = [];
    this.hud.clearPlates();
    this.hud.hint(null);
    this.place?.dispose();
    clearFx();
  }

  private walker(a: Actor, x: number, y: number, dir: Dir): Walker {
    a.root.parent = this.root;
    a.root.position.set(x, 0, -y);
    a.turn(YAW[dir]);
    void a.play('idle');
    return { a, x, y, dir, fx: x, fy: y, act: 'idle' };
  }

  private async makeShip() {
    const c = await clone('sh_Sail_ship');
    // its white sails and hull burn out in the noon sun
    for (const m of ownMaterials(c).values()) m.diffuseColor = m.diffuseColor.multiply(new B.Color3(0.66, 0.6, 0.54));
    const holder = new B.TransformNode('ship', scene);
    c.root.parent = holder;
    c.root.scaling.setAll(0.42);
    holder.parent = this.root;
    this.ship = { root: holder, dispose: () => { c.dispose(); holder.dispose(); } };
    const s = game().ship!;
    this.shipAt.set(s.x, 0, -s.y);
  }

  /** A bobbing arrow at a way out, with light spilling in. */
  private arrow(dir: ExitDir, cells: At[]) {
    const [dx, dy] = DIRS[dir];
    const m = new B.Mesh('arrow', scene);
    const d = new B.VertexData();
    d.positions = [-0.26, 0, -0.1, 0, 0, 0.2, 0.26, 0, -0.1, 0.26, 0, -0.24, 0, 0, 0.06, -0.26, 0, -0.24];
    d.indices = [0, 1, 4, 0, 4, 5, 1, 2, 3, 1, 3, 4];
    d.normals = Array.from({ length: 18 }, (_, i) => (i % 3 === 1 ? 1 : 0));
    d.applyToMesh(m);
    m.material = this.arrowMat;
    m.parent = this.root;
    m.isPickable = false;
    m.rotation.y = YAW[dir];
    const x = cells.reduce((a, c) => a + c.x, 0) / cells.length;
    const y = cells.reduce((a, c) => a + c.y, 0) / cells.length;
    return { m, dir, x: x + dx * 0.15, z: -(y + dy * 0.15) };
  }

  // ------------------------------------------------------------------ what is where

  private cell(x: number, y: number) {
    return this.place.cells[y]?.[x];
  }
  private aboard() {
    return this.map.kind === 'world' && !!game().sailing && !!this.ship;
  }
  private isSea(x: number, y: number) {
    const c = this.cell(x, y);
    return !!c && c.base === 'water' && !c.obj;
  }
  private npcAt(x: number, y: number) {
    return this.npcs.find((n) => n.shown && n.x === x && n.y === y) ?? this.npcs.find((n) => this.fills(n, x, y));
  }
  private fills(n: Npc, x: number, y: number) {
    if (!n.body || !n.shown || n.x !== n.def.x || n.y !== n.def.y) return false;
    const on = (a: number, b: number) => n.body!.some((c) => c.x === a && c.y === b);
    return on(x, y) && !on(this.player.x, this.player.y);
  }
  private warpAt(x: number, y: number) {
    return this.map.warps.find((w) => w.x === x && w.y === y && (!w.showIf || hasFlag(game(), w.showIf)));
  }
  private chestAt(x: number, y: number) {
    return this.map.chests.find((c) => c.x === x && c.y === y);
  }
  private shipHere(x: number, y: number) {
    const s = game().ship;
    return !!this.ship && !!s && s.x === x && s.y === y;
  }
  private blocked(x: number, y: number) {
    if (this.aboard()) return !this.isSea(x, y) && (this.cell(x, y)?.solid ?? true);
    if (this.shipHere(x, y)) return false;
    const c = this.cell(x, y);
    return !c || c.solid || !!this.chestAt(x, y) || !!this.npcAt(x, y);
  }
  private passable = (x: number, y: number) => {
    if (this.aboard()) return this.isSea(x, y);
    if (this.shipHere(x, y)) return true;
    const c = this.cell(x, y);
    if (!c || c.solid || this.chestAt(x, y)) return false;
    const n = this.npcAt(x, y);
    return !n || !!n.def.wander;
  };
  private interactable(x: number, y: number) {
    return !!(this.npcAt(x, y) || this.chestAt(x, y) || this.map.objects?.some((o) => o.x === x && o.y === y) || this.place.signs.has(`${x},${y}`) || this.cell(x, y)?.obj === 'counter');
  }
  private toward(x: number, y: number): Dir {
    const dx = x - this.player.x, dy = y - this.player.y;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }
  private face(w: Walker, d: Dir, ms = 130) {
    w.dir = d;
    w.a.turn(YAW[d], ms);
  }

  // ------------------------------------------------------------------ input

  private input() {
    const view = document.getElementById('view')!;
    const KEY: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
    window.addEventListener('keydown', (e) => {
      unlockAudio();
      if (!this.live || this.loading) return;
      const d = KEY[e.key];
      if (d) this.keys.add(d);
      if (e.repeat || e.defaultPrevented || ui.busy || this.busy || performance.now() < this.quiet) return;
      if (['z', 'Z', 'Enter', ' '].includes(e.key)) {
        // the key that acts must not also skip the first line of what it opens
        e.preventDefault();
        setTimeout(() => void this.interact());
      }
      if (['x', 'X', 'Escape', 'm'].includes(e.key)) setTimeout(() => void this.openMenu());
    });
    window.addEventListener('keyup', (e) => this.keys.delete(KEY[e.key]));
    window.addEventListener('blur', () => this.keys.clear());
    const setZoom = (z: number) => {
      this.wantZoom = clamp(z, 0.7, 2);
      try {
        localStorage.setItem(ZOOM_KEY, this.wantZoom.toFixed(2));
      } catch {
        /* storage blocked */
      }
    };
    try {
      this.zoom = this.wantZoom = clamp(Number(localStorage.getItem(ZOOM_KEY)) || 1, 0.7, 2);
    } catch {
      /* storage blocked */
    }
    const spread = () => {
      const [a, b] = [...this.fingers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const lift = (e: PointerEvent) => {
      this.fingers.delete(e.pointerId);
      if (this.fingers.size < 2) this.pinch = null;
    };
    view.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (this.live && !ui.busy) setZoom(this.wantZoom * Math.exp(e.deltaY * 0.0012));
    }, { passive: false });
    window.addEventListener('pointermove', (e) => {
      if (!this.fingers.has(e.pointerId)) return;
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pinch) setZoom((this.pinch.z * this.pinch.d) / Math.max(20, spread()));
    });
    window.addEventListener('pointerup', lift);
    window.addEventListener('pointercancel', lift);
    view.addEventListener('pointerdown', (e) => {
      unlockAudio();
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.fingers.size === 2 && this.live && !ui.busy) {
        // a second finger: no more walking, the two of them set the distance
        this.pinch = { d: spread(), z: this.wantZoom };
        this.joy = null;
        this.hud.joy(false);
        return;
      }
      if (this.fingers.size > 1) return;
      if (!this.live || ui.busy || this.busy) return;
      this.joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, on: false, dir: null };
    });
    window.addEventListener('pointermove', (e) => {
      const j = this.joy;
      if (!j || e.pointerId !== j.id) return;
      const dx = e.clientX - j.ox, dy = e.clientY - j.oy;
      const d = Math.hypot(dx, dy);
      if (!j.on && d > 16) {
        j.on = true;
        this.stopWalking();
      }
      if (!j.on) return;
      j.dir = d < 12 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      this.hud.joy(true, j.ox, j.oy, dx, dy);
    });
    const up = (e: PointerEvent) => {
      const j = this.joy;
      if (!j || e.pointerId !== j.id) return;
      this.joy = null;
      this.hud.joy(false);
      if (j.on || e.type === 'pointercancel' || !this.live || ui.busy || this.busy || performance.now() < this.quiet) return;
      const p = toGround(e.clientX, e.clientY, 0);
      if (p) this.tapTile(...this.pickTile(e.clientX, e.clientY, p));
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  /** The tile meant by a tap: people and tall things are tapped on their bodies, above the tile their feet are on. */
  private pickTile(sx: number, sy: number, p: B.Vector3): [number, number] {
    const x = Math.round(p.x), y = Math.round(-p.z);
    let best: Npc | null = null;
    let bd = 1e9;
    for (const n of this.npcs) {
      if (!n.shown) continue;
      const q = n.a.root.position;
      const mid = toScreen(V(q.x, n.a.height * 0.5, q.z));
      const top = toScreen(V(q.x, n.a.height, q.z));
      const r = Math.max(24, Math.abs(top.y - mid.y) * 1.1);
      const d = Math.hypot(mid.x - sx, mid.y - sy);
      if (d < r && d < bd) {
        bd = d;
        best = n;
      }
    }
    if (best && !this.interactable(x, y)) return [best.x, best.y];
    return [x, y];
  }

  private stopWalking() {
    this.path = [];
    this.goal = null;
    this.prey = undefined;
    this.wait = null;
    this.shore = null;
    this.marker?.setEnabled(false);
  }

  tapTile(tx: number, ty: number): void {
    const pl = this.player;
    if (!this.live || !pl) return;
    if (tx === pl.x && ty === pl.y) return void this.interact();
    // a tap on a counter means whoever is behind it
    if (this.cell(tx, ty)?.obj === 'counter') {
      const behind = [0, -1, 1, -2, 2].flatMap((d) => [this.npcAt(tx + d, ty - 1), this.npcAt(tx + d, ty + 1), this.npcAt(tx - 1, ty + d), this.npcAt(tx + 1, ty + d)]).find((n) => n && !n.def.wander && n.shown);
      if (behind) return this.tapTile(behind.x, behind.y);
    }
    const target = this.interactable(tx, ty);
    const dist = Math.abs(tx - pl.x) + Math.abs(ty - pl.y);
    this.shore = null;
    const land = this.aboard() && !this.isSea(tx, ty) && !(this.cell(tx, ty)?.solid ?? true);
    if (land && dist === 1 && !this.moving) return void this.step(this.toward(tx, ty));
    const over = dist === 2 && (tx === pl.x || ty === pl.y) && this.cell((tx + pl.x) / 2, (ty + pl.y) / 2)?.obj === 'counter';
    if (target && (dist === 1 || over) && !this.moving) {
      this.face(pl, this.toward(tx, ty));
      return void this.interact();
    }
    const sides = (x: number, y: number) => ALL.map((d) => ({ x: x + DIRS[d][0], y: y + DIRS[d][1] })).filter((g) => this.passable(g.x, g.y));
    let goals: At[] = [{ x: tx, y: ty }];
    const stroller = this.strollerAt(tx, ty);
    if (stroller || !this.passable(tx, ty)) {
      goals = sides(tx, ty);
      const across = ALL.filter((d) => this.cell(tx + DIRS[d][0], ty + DIRS[d][1])?.obj === 'counter').map((d) => ({ x: tx + DIRS[d][0] * 2, y: ty + DIRS[d][1] * 2 })).filter((g) => this.passable(g.x, g.y));
      if (across.length) goals = across;
      if (this.cell(tx, ty)?.obj === 'counter') goals = [];
      const big = this.npcAt(tx, ty);
      if (big?.body) goals = big.body.flatMap((c) => sides(c.x, c.y));
      if (!this.cell(tx, ty)) goals = [];
    }
    const landings = new Map<string, At>();
    // a tap past the edge of the map, or on the road where it runs off, leaves by the nearest way out
    const W = this.place.W, H = this.place.H;
    const edge = (x: number, y: number): At | null => (y === H - 1 ? { x, y: H } : y === 0 ? { x, y: -1 } : x === 0 ? { x: -1, y } : x === W - 1 ? { x: W, y } : null);
    const road = !this.warpAt(tx, ty) && edge(tx, ty) && this.cell(tx, ty)?.base === 'path';
    if (this.map.exit && !target && (!this.cell(tx, ty) || road)) {
      let near = 7;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const out = edge(x, y);
        const d = Math.hypot(x - tx, y - ty);
        if (!out || d >= near || !this.passable(x, y) || this.warpAt(x, y)) continue;
        near = d;
        goals = [{ x, y }];
        landings.clear();
        landings.set(`${x},${y}`, out);
      }
    }
    if (land && !goals.length)
      for (const [dx, dy] of Object.values(DIRS)) {
        const l = { x: tx + dx, y: ty + dy };
        if (this.cell(l.x, l.y)?.solid ?? true) continue;
        for (const g of sides(l.x, l.y)) {
          goals.push(g);
          landings.set(`${g.x},${g.y}`, l);
        }
      }
    const best = this.walkTo(goals);
    if (!best) return void sfx('bump');
    this.path = best;
    this.ends = goals;
    this.wait = null;
    this.prey = target ? stroller : undefined;
    const last = best[best.length - 1] ?? pl;
    const touch = this.npcAt(tx, ty)?.body?.find((c) => Math.abs(c.x - last.x) + Math.abs(c.y - last.y) === 1) ?? { x: tx, y: ty };
    this.goal = target ? touch : null;
    this.shore = landings.get(`${last.x},${last.y}`) ?? (land ? { x: tx, y: ty } : null);
    this.marker.position.set(last.x, 0.05, -last.y);
    this.marker.setEnabled(best.length > 0);
    if (!best.length && target) {
      this.face(pl, this.toward(touch.x, touch.y));
      void this.interact();
    }
  }

  /** Someone who strolls about, standing or stepping here. They can move, so a walk goes round them but may wait for them. */
  private strollerAt(x: number, y: number) {
    const n = this.npcAt(x, y);
    return n?.def.wander ? n : undefined;
  }
  private walkTo(goals: At[]) {
    const pl = this.player;
    const door = (x: number, y: number) => !!this.warpAt(x, y) && !(goals.length === 1 && goals[0].x === x && goals[0].y === y);
    return findWalk({ x: pl.x, y: pl.y }, goals, { open: this.passable, person: (x, y) => !!this.strollerAt(x, y), door }, this.place.W, this.place.H, 1500);
  }
  /** Before each step of a tapped walk: goes round anyone now in the way. False while the only way is shut. */
  private wayClear(): boolean {
    const now = clock.now;
    if (this.path.some((p) => this.strollerAt(p.x, p.y)) && now >= (this.wait?.next ?? 0)) {
      const p = this.walkTo(this.ends);
      if (this.wait) this.wait.next = now + 250;
      if (p) {
        this.path = p;
        const end = p[p.length - 1] ?? this.player;
        this.marker.position.set(end.x, 0.05, -end.y);
      }
    }
    const next = this.path[0];
    const n = next && this.strollerAt(next.x, next.y);
    if (!n) {
      this.wait = null;
      return true;
    }
    this.wait ??= { since: now, next: now + 250 };
    if (n.t < 0) {
      // they step aside if there is room beside the path, otherwise along it
      const free = ALL.filter((d) => this.roomFor(n.x + DIRS[d][0], n.y + DIRS[d][1]));
      const d = free.find((q) => !this.path.some((p) => p.x === n.x + DIRS[q][0] && p.y === n.y + DIRS[q][1])) ?? free[0];
      if (d) void this.npcStep(n, d);
    }
    if (now - this.wait.since > 4000) this.stopWalking();
    return false;
  }
  /** Can someone strolling about step here? Never into a doorway, where they would shut it. */
  private roomFor(x: number, y: number) {
    return !this.blocked(x, y) && !this.warpAt(x, y) && !this.party.some((w) => w.x === x && w.y === y);
  }

  // ------------------------------------------------------------------ every frame

  private update(dt: number) {
    if (!this.live || !this.player) return;
    game().playtime += dt / 1000;
    let left = dt;
    for (let i = 0; i < 4; i++) {
      if (this.moving) {
        this.t += left / (this.aboard() ? STEP_MS * 0.8 : STEP_MS);
        if (this.t < 1) break;
        left = (this.t - 1) * STEP_MS;
        this.t = 1;
        this.pose();
        this.moving = false;
        this.arrived();
        if (!this.live) return;
      }
      if (this.busy || ui.busy || !this.decide()) break;
    }
    this.pose();
    this.wander(dt);
    this.look(dt);
    this.hud.update();
    this.marks();
  }

  /** Picks the next step from keys, the stick or the path; true if one began. */
  private decide(): boolean {
    let dir: Dir | null = this.joy?.on ? this.joy.dir : null;
    if (this.keys.size) dir = [...this.keys].pop() as Dir;
    if (dir) {
      this.stopWalking();
      return this.step(dir);
    }
    const pl = this.player;
    if (this.path.length) {
      if (!this.wayClear() || !this.path.length) return false;
      const n = this.path.shift()!;
      const ok = this.step(n.x > pl.x ? 'right' : n.x < pl.x ? 'left' : n.y > pl.y ? 'down' : 'up');
      if (!ok) this.path = [];
      if (!this.path.length) this.marker.setEnabled(false);
      return ok;
    }
    if (this.shore) {
      const g = this.shore;
      this.shore = null;
      return Math.abs(g.x - pl.x) + Math.abs(g.y - pl.y) === 1 && this.step(this.toward(g.x, g.y));
    }
    if (this.goal) {
      const g = this.goal;
      const prey = this.prey;
      this.goal = null;
      this.prey = undefined;
      // whoever was tapped has strolled on: after them
      if (prey && (prey.x !== g.x || prey.y !== g.y)) {
        this.tapTile(prey.x, prey.y);
        return false;
      }
      const dx = g.x - pl.x, dy = g.y - pl.y;
      const over = (Math.abs(dx) === 2 && !dy) || (Math.abs(dy) === 2 && !dx) ? this.cell(pl.x + dx / 2, pl.y + dy / 2)?.obj === 'counter' : false;
      if (Math.abs(dx) + Math.abs(dy) === 1 || over) {
        this.face(pl, this.toward(g.x, g.y));
        void this.interact();
      }
    }
    return false;
  }

  /** Puts the party (or the ship) where the current step has got to. */
  private pose() {
    const aboard = this.aboard();
    const go = this.moving && !aboard;
    this.party.forEach((w) => {
      const k = this.moving ? this.t : 1;
      w.a.root.position.x = lerp(w.fx, w.x, k);
      w.a.root.position.z = -lerp(w.fy, w.y, k);
      const walks = go && (w.fx !== w.x || w.fy !== w.y);
      this.act(w, walks ? 'run' : 'idle');
    });
    if (this.ship) {
      const s = game().ship!;
      const p = this.player.a.root.position;
      if (aboard) this.shipAt.copyFrom(p);
      else this.shipAt.set(s.x, 0, -s.y);
      const r = this.ship.root;
      r.position.set(this.shipAt.x, -0.1 + Math.sin(clock.now / 600) * 0.03, this.shipAt.z);
      const want = aboard ? YAW[this.player.dir] : (r.rotation.y || Math.PI / 2);
      let d = want - r.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      r.rotation.y += d * 0.15;
      r.rotation.z = Math.sin(clock.now / 800) * 0.05;
    }
  }
  private act(w: Walker, act: 'run' | 'walk' | 'idle') {
    if (w.act === act) return;
    w.act = act;
    void w.a.play(act, { blendMs: act === 'idle' ? 130 : 80, speed: act === 'run' ? 1.05 : 1 });
  }

  private wander(dt: number) {
    for (const n of this.npcs) {
      if (n.t >= 0) {
        n.t = Math.min(1, n.t + dt / (STEP_MS * 2.4));
        n.a.root.position.x = lerp(n.fx, n.x, n.t);
        n.a.root.position.z = -lerp(n.fy, n.y, n.t);
        if (n.t >= 1) {
          n.t = -1;
          this.act(n, 'idle');
          const f = n.done;
          n.done = undefined;
          f?.();
        }
        continue;
      }
      if (this.busy || ui.busy || !n.def.wander || !n.shown || clock.now < n.next) continue;
      n.next = clock.now + 1600 + Math.random() * 3000;
      const d = ALL[Math.floor(Math.random() * 4)];
      const x = n.x + DIRS[d][0], y = n.y + DIRS[d][1];
      this.face(n, d, 220);
      if (Math.abs(x - n.home.x) > 2 || Math.abs(y - n.home.y) > 2 || !this.roomFor(x, y) || this.path.some((p) => p.x === x && p.y === y)) continue;
      this.npcStep(n, d);
    }
  }
  private npcStep(n: Npc, d: Dir): Promise<void> {
    this.face(n, d, 150);
    n.fx = n.x;
    n.fy = n.y;
    n.x += DIRS[d][0];
    n.y += DIRS[d][1];
    n.t = 0;
    this.act(n, 'walk');
    return new Promise((r) => (n.done = r));
  }

  /** The camera, the see-through opening, the lantern and the arrows. */
  private look(dt: number) {
    const p = this.player.a.root.position;
    const tall = isTall();
    const world = this.map.kind === 'world';
    const aspect = camera.getEngine().getAspectRatio(camera);
    const fov = tall ? 0.72 : 0.5;
    const indoor = this.map.kind === 'interior';
    const wide = (world ? 11 : indoor ? 8.6 : this.map.id === 'dk4n' ? 10.8 : 8.8) * this.zoom;
    const high = (world ? 13 : indoor ? 9.4 : 10) * this.zoom;
    // no further out than there is land around a town to look at
    const z = Math.min(this.wantZoom, this.map.kind === 'town' ? 1.5 : 2);
    this.zoom = Math.abs(z - this.zoom) < 0.002 ? z : lerp(this.zoom, z, 1 - Math.exp(-dt / 70));
    const D = tall ? wide / (2 * Math.tan(fov / 2) * aspect) : high / (2 * Math.tan(fov / 2));
    const pitch = world ? 0.9 : indoor ? 0.86 : 0.78;
    // stay over the map: the view may run a little past its edges
    const halfW = Math.tan(fov / 2) * D * aspect;
    const W = this.place.W, H = this.place.H;
    const over = this.map.kind === 'town' ? 1.6 : world ? 2 : 0.6;
    const fit = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi));
    const tx = fit(p.x, halfW - 0.5 - over, W - 0.5 - halfW + over);
    const halfH = (Math.tan(fov / 2) * D) / Math.sin(pitch);
    const tz = -fit(-p.z, halfH * (tall ? 0.52 : 0.7) - 0.5 - over, H - 0.5 - halfH * (tall ? 0.55 : 0.7) + over);
    pullBack(this.zoom, D * (1 - 1 / this.zoom));
    if (this.camSnap) this.cam.set(tx, 0, tz);
    this.camSnap = false;
    const k = 1 - Math.exp(-dt / 140);
    this.cam.x = lerp(this.cam.x, tx, k);
    this.cam.z = lerp(this.cam.z, tz, k);
    camera.fov = fov;
    // the party stands a little above the middle on a phone, clear of the dialogue
    const lift = tall ? -0.6 : 0.2;
    camera.position.set(this.cam.x, 0.5 + Math.sin(pitch) * D, this.cam.z + lift - Math.cos(pitch) * D);
    camera.rotation.set(pitch, 0, 0);
    focus.set(this.cam.x, 0, this.cam.z + (tall ? 1.5 : 1));
    hole.x = p.x;
    hole.y = 0.72;
    hole.z = p.z;
    hole.r = this.aboard() ? 0 : world ? 0.9 : 1.15;
    if (this.lantern) this.lantern.pos.set(p.x, 1.9, p.z - 0.5);
    const b = Math.sin(clock.now / 260) * 0.12;
    for (const a of this.arrows) {
      const [dx, dy] = DIRS[a.dir];
      a.m.position.set(a.x + dx * b, 0.14, a.z - dy * b);
    }
    if (this.marker.isEnabled()) this.marker.scaling.x = this.marker.scaling.z = 1 + Math.sin(clock.now / 150) * 0.09;
  }

  /** Name plates over the ways out, and 'Talk' over whoever is in front. */
  private marks() {
    for (const [i, a] of this.place.areas.entries()) {
      const at = a.sign ?? a.cells[0];
      const s = toScreen(V(at.x, 1.25, -at.y));
      const on = s.ok && s.x > -40 && s.x < innerWidth + 40 && s.y > 40 && s.y < innerHeight + 20;
      this.hud.plate('a' + i, on ? this.beyond(a) : null, clamp(s.x, 60, innerWidth - 60), s.y);
    }
    let text: string | null = null;
    let at: B.Vector3 | null = null;
    if (!this.busy && !ui.busy && !this.moving && !this.path.length && !this.aboard()) {
      const pl = this.player;
      let x = pl.x + DIRS[pl.dir][0], y = pl.y + DIRS[pl.dir][1];
      if (this.cell(x, y)?.obj === 'counter') { x += DIRS[pl.dir][0]; y += DIRS[pl.dir][1]; }
      const n = this.npcAt(x, y);
      const ch = this.chestAt(x, y);
      if (n) {
        const foe = typeof n.def.look === 'string' && n.def.look.startsWith('mon:');
        text = foe ? '!' : 'Talk';
        at = V(n.a.root.position.x, n.a.height + 0.25, n.a.root.position.z);
      } else if (ch && !hasFlag(game(), 'chest:' + ch.id)) { text = 'Open'; at = V(x, 0.9, -y); }
      else if (this.place.signs.has(`${x},${y}`)) { text = 'Read'; at = V(x, 1.2, -y); }
      else if (this.map.objects?.some((o) => o.x === x && o.y === y && !(o.emptyIf && hasFlag(game(), o.emptyIf)))) { text = 'Look'; at = V(x, 1.7, -y); }
    }
    if (text && at) {
      const s = toScreen(at);
      this.hud.hint(text, s.x, s.y);
    } else this.hud.hint(null);
  }

  // ------------------------------------------------------------------ steps

  private step(dir: Dir): boolean {
    const pl = this.player;
    if (pl.dir !== dir) this.face(pl, dir);
    const nx = pl.x + DIRS[dir][0], ny = pl.y + DIRS[dir][1];
    if ((nx < 0 || ny < 0 || nx >= this.place.W || ny >= this.place.H) && this.map.exit) {
      void this.leave();
      return false;
    }
    if (this.blocked(nx, ny)) return false;
    const st = game();
    const sail = this.aboard() && this.isSea(nx, ny);
    if (this.aboard() && !sail) {
      // ashore: the ship stays where it is
      st.sailing = false;
      this.trail = [];
      for (const w of this.party.slice(1)) Object.assign(w, { x: pl.x, y: pl.y });
      this.refreshParty();
      sfx('door');
      playMusic(nightMusic(st, this.map));
    }
    if (!sail) {
      this.trail.unshift({ x: pl.x, y: pl.y, dir: pl.dir });
      this.trail.length = Math.min(this.trail.length, 4);
    }
    for (const w of this.party) Object.assign(w, { fx: w.x, fy: w.y });
    pl.x = nx;
    pl.y = ny;
    this.party.slice(1).forEach((f, i) => {
      const t = sail ? pl : this.trail[i];
      if (!t) return;
      if (!sail && (t.x !== f.x || t.y !== f.y)) this.face(f, t.x > f.x ? 'right' : t.x < f.x ? 'left' : t.y > f.y ? 'down' : 'up', 160);
      f.x = t.x;
      f.y = t.y;
    });
    if (sail) st.ship = { x: nx, y: ny };
    this.moving = true;
    this.t = 0;
    return true;
  }

  private arrived() {
    const st = game();
    const m = this.map;
    const pl = this.player;
    Object.assign(st, { x: pl.x, y: pl.y, dir: pl.dir });
    if (this.aboard()) return;
    st.steps++;
    if (this.shipHere(pl.x, pl.y)) {
      st.sailing = true;
      this.stopWalking();
      this.refreshParty();
      sfx('confirm');
      playMusic('sea');
      return;
    }
    const warp = this.warpAt(pl.x, pl.y);
    if (warp) {
      this.stopWalking();
      sfx('door');
      void this.warp(warp.to, warp.tx, warp.ty, warp.dir ?? pl.dir);
      return;
    }
    if (m.rows[pl.y][pl.x] === 'X' && m.exit) return void this.leave();
    const trig = m.triggers.find((t) => t.x === pl.x && t.y === pl.y && (!t.unless || !hasFlag(st, t.unless)) && (!t.if || hasFlag(st, t.if)));
    if (trig) {
      this.stopWalking();
      void this.runScript(trig.script);
      return;
    }
    const zone = m.zones?.find((z) => pl.x >= z.x0 && pl.x <= z.x1 && pl.y >= z.y0 && pl.y <= z.y1);
    const e = this.cell(pl.x, pl.y)!.enc;
    if (!zone || e <= 0 || noEnc()) return;
    this.enc -= e;
    if (this.enc > 0) return;
    this.enc = 14 + Math.floor(Math.random() * 18);
    this.stopWalking();
    const troop = nightTroop(st, m, zone.troops[Math.floor(Math.random() * zone.troops.length)]);
    void this.battle(troop, undefined, nightTide(st)).then((r) => (r === 'lose' ? this.gameOver() : autosave(game())));
  }

  private async leave() {
    const ex = this.map.exit!;
    this.stopWalking();
    sfx('door');
    await this.warp(ex.to, ex.tx, ex.ty, 'down');
  }

  async warp(to: string, x: number, y: number, dir: Dir, then?: string) {
    this.busy = true;
    await ui.fade(true, 220);
    const st = game();
    await this.start({ map: nightRedirect(st, to), x, y, dir, then });
  }

  // ------------------------------------------------------------------ talking and looking

  async interact() {
    if (this.busy || ui.busy || this.moving || !this.live || this.aboard()) return;
    const pl = this.player;
    let x = pl.x + DIRS[pl.dir][0], y = pl.y + DIRS[pl.dir][1];
    if (this.cell(x, y)?.obj === 'counter') {
      x += DIRS[pl.dir][0];
      y += DIRS[pl.dir][1];
    }
    const npc = this.npcAt(x, y);
    if (npc) {
      if (!(typeof npc.def.look === 'string' && npc.def.look.startsWith('mon:'))) {
        this.face(npc, OPPOSITE[pl.dir], 200);
        void npc.a.play('talk');
      }
      await this.runScript(npc.def.talk);
      return;
    }
    const chest = this.chestAt(x, y);
    if (chest) {
      const st = game();
      const k = 'chest:' + chest.id;
      if (hasFlag(st, k)) return void (await this.tell("It's empty."));
      setFlag(st, k);
      void pl.a.play('interact');
      sfx('chest');
      await this.place.refresh(new Set(st.flags));
      for (let i = 0; i < 14; i++) puff({ pos: V(x, 0.5, -y), vel: V(Math.random() * 1.6 - 0.8, 1.2 + Math.random() * 1.6, Math.random() * 1.2 - 0.6), gravity: 2.4, life: 900, size: 0.14, size1: 0.03, color: 0xffe090, tex: 'star', power: 1.6 });
      if (chest.gold) {
        st.gold += chest.gold;
        await this.tell(`Found ${chest.gold} gold!`);
      } else if (chest.item) {
        addItem(st, chest.item, chest.count ?? 1);
        await this.tell(`Found ${chest.count && chest.count > 1 ? chest.count + ' x ' : ''}${ITEMS[chest.item].name}!`);
      }
      return;
    }
    const sign = this.place.signs.get(`${x},${y}`);
    if (sign) {
      const way: Record<ExitDir, string> = { up: 'north', down: 'south', left: 'west', right: 'east' };
      return void (await this.tell(`The sign points ${way[sign.dir]}: ${this.beyond(sign)}.`));
    }
    const obj = this.map.objects?.find((o) => o.x === x && o.y === y);
    if (obj) await this.runScript(obj.script);
  }

  /** A line that is no script's (a chest, a sign); the tap that closes it must not open it again. */
  private async tell(text: string) {
    await ui.say(text);
    this.quiet = performance.now() + 260;
  }

  private beyond(a: AreaExit) {
    return areaName(MAPS[nightRedirect(game(), a.to)]);
  }

  async runScript(id: string) {
    const f = SCRIPTS[id];
    if (!f) return;
    this.busy = true;
    const no = ++this.scriptNo;
    try {
      await f(this.ctx());
    } catch (e) {
      console.error('script', id, e);
    } finally {
      // a script that warped has handed over to the new map
      if (no === this.scriptNo) this.busy = false;
      this.quiet = performance.now() + 260;
    }
    if (no === this.scriptNo && this.live) await this.refresh();
  }

  /** Shows what a script changed: gates, taken things, who is here, who is in the party. */
  private async refresh() {
    const st = game();
    this.refreshNpcs();
    this.refreshParty();
    if (this.party.length !== st.party.length || this.party.some((_, i) => this.partyIds[i] !== st.party[i].id)) await this.rebuildParty();
    const flags = new Set(st.flags);
    const place = this.place;
    if (await place.refresh(flags)) return;
    // the land itself changed: build the place anew beside the old one, then swap
    const next = new Place(this.map, flags, nightWash(st, this.map));
    next.root.setEnabled(false);
    next.root.parent = this.root;
    await next.build();
    if (this.place !== place) return next.dispose();
    next.root.setEnabled(true);
    this.place = next;
    place.dispose();
  }
  private partyIds: string[] = [];
  private async rebuildParty() {
    const st = game();
    const ids = st.party.map((h) => h.id);
    this.partyIds = ids;
    const fresh = await Promise.all(ids.map((id) => actors.hero(id)));
    const old = this.party;
    const lead = old[0];
    this.party = fresh.map((a, i) => {
      const p = i ? (this.trail[i - 1] ?? { x: lead.x, y: lead.y, dir: lead.dir }) : { x: lead.x, y: lead.y, dir: lead.dir };
      return this.walker(a, p.x, p.y, p.dir);
    });
    for (const w of old) w.a.dispose();
    this.refreshParty();
  }

  refreshNpcs() {
    const st = game();
    for (const n of this.npcs) {
      n.shown = (!n.def.showIf || hasFlag(st, n.def.showIf)) && (!n.def.hideIf || !hasFlag(st, n.def.hideIf));
      n.a.setVisible(n.shown);
    }
  }
  refreshParty() {
    const show = !this.aboard();
    for (const w of this.party) w.a.setVisible(show);
  }

  ctx(): Ctx {
    return {
      st: game(),
      say: (t, who) => ui.say(t, who || undefined),
      ask: (t, who) => ui.ask(t, who),
      choose: (o, title) => ui.choose(o, { title }),
      shop: (id, who) => this.hidden(() => shopFlow(id, who)),
      inn: (price, who) =>
        innFlow(price, who, async () => {
          await ui.fade(true, 500);
          sfx('inn');
          await wait(1200);
          await ui.fade(false, 500);
        }),
      battle: async (troop, o) => {
        const r = await this.battle(troop, o?.music, o?.tide, o?.loseOk);
        if (r === 'lose' && !o?.loseOk) {
          this.gameOver();
          // the story stops here
          return new Promise<never>(() => {});
        }
        this.busy = true;
        return r;
      },
      refresh: () => void this.refresh(),
      fadeOut: (ms) => ui.fade(true, ms),
      fadeIn: (ms) => ui.fade(false, ms),
      wait: (ms) => wait(ms),
      music: (n) => playMusic(n),
      sfx: (n) => sfx(n as Parameters<typeof sfx>[0]),
      toast: (s) => ui.toast(s),
      warp: (m, x, y, d, then) => this.warp(m, x, y, d ?? 'down', then),
      face: (id, d) => {
        const w = id === 'player' ? this.player : this.npcs.find((n) => n.def.id === id);
        if (w) this.face(w, d, 200);
      },
      walk: async (id, steps) => {
        const n = this.npcs.find((x) => x.def.id === id);
        if (n) for (const d of steps) await this.npcStep(n, d);
      },
      shake: () => shake(0.14, 420),
      flash: (c) => flash(c),
      ending: async () => {
        await ui.fade(true, 1200);
        this.stop();
        this.onTitle(true);
      },
    };
  }

  private async hidden<T>(f: () => Promise<T>): Promise<T> {
    this.hud.setShown(false);
    try {
      return await f();
    } finally {
      this.hud.setShown(true);
    }
  }

  // ------------------------------------------------------------------ battles, menu, leaving

  /** The backdrop for a fight on the world map: whatever country the party stands in. */
  private worldBg(): MapDef['battleBg'] {
    const { x, y } = this.player, n: Record<string, number> = {};
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const c = this.place.cells[y + j]?.[x + i];
      if (!c) continue;
      for (const k of [c.base, c.obj && /tree|pine|forest|wood/.test(c.obj) ? 'wood' : '']) if (k) n[k.replace(/\d$/, '')] = (n[k.replace(/\d$/, '')] ?? 0) + 1;
    }
    const of = (...k: string[]) => k.reduce((a, b) => a + (n[b] ?? 0), 0);
    if (of('ash', 'ashpeak', 'lava') > 5) return 'ash';
    if (of('moor', 'moorwood', 'moorpeak') > 5) return 'moor';
    if (of('snow', 'ice') > 5) return 'snow';
    if (of('kiln') > 5) return 'kiln';
    if (of('vale') > 5) return 'vale';
    return of('wood', 'forest') > 7 ? 'forest' : 'field';
  }

  async battle(troop: string, music?: string, tide?: number, loseOk?: boolean) {
    this.busy = true;
    sfx('encounter');
    document.querySelectorAll('.banner').forEach((e) => e.remove());
    const pl = this.player;
    const bg = this.map.zones?.find((z) => z.battleBg && pl.x >= z.x0 && pl.x <= z.x1 && pl.y >= z.y0 && pl.y <= z.y1)?.battleBg ?? (this.map.kind === 'world' ? this.worldBg() : this.map.theme === 'ice' ? 'ice' : this.map.battleBg);
    this.live = false;
    this.hud.setShown(false);
    this.root.setEnabled(false);
    stage.on = false;
    this.place.show(false);
    if (this.lantern) lamps.delete(this.lantern);
    const r = await runBattle({ troop, bg, night: this.place.night || (hasFlag(game(), 'long_night') && (bg === 'tower' || bg === 'forest' || bg === 'snow')), music, tide, loseOk });
    if (r === 'lose' && !loseOk) return r;
    this.root.setEnabled(true);
    stage.on = true;
    this.place.show(true);
    if (this.lantern) lamps.add(this.lantern);
    setMood(this.place.style.mood);
    this.hud.setShown(true);
    this.camSnap = true;
    this.live = true;
    this.refreshNpcs();
    this.refreshParty();
    this.update(0);
    playMusic(nightMusic(game(), this.map));
    this.busy = false;
    return r;
  }

  private gameOver() {
    this.stop();
    this.onGameOver();
  }

  /** Puts the world away (title screen, game over). */
  stop() {
    this.live = false;
    this.busy = false;
    this.moving = false;
    stage.on = true;
    this.root.setEnabled(true);
    this.hud.setShown(false);
    if (this.place) this.clear();
  }

  async openMenu() {
    if (this.busy || ui.busy || !this.live) return;
    this.stopWalking();
    this.busy = true;
    this.hud.setShown(false);
    let r: Awaited<ReturnType<typeof openMenu>> | undefined;
    try {
      r = await openMenu(this.map.name);
    } finally {
      this.busy = false;
      this.hud.setShown(true);
      this.hud.setParty(settings().partyBar !== false);
      this.refreshParty();
    }
    if (r?.title) {
      this.busy = true;
      await ui.fade(true, 400);
      this.stop();
      this.onTitle(false);
    } else if (r?.warp) await this.warp(r.warp.to, r.warp.x, r.warp.y, r.warp.dir);
  }
}

/** A flash of colour over the whole picture. */
function flash(c = 0xffffff) {
  const d = document.createElement('div');
  d.style.cssText = `position:fixed;inset:0;pointer-events:none;background:#${c.toString(16).padStart(6, '0')};opacity:.85;transition:opacity .45s`;
  document.getElementById('ui')!.append(d);
  requestAnimationFrame(() => requestAnimationFrame(() => (d.style.opacity = '0')));
  setTimeout(() => d.remove(), 600);
}
