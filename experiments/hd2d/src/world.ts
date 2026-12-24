/**
 * Exploring: the rules of the original WorldScene (grid steps, tap to walk, joystick, people, chests, doors, story
 * triggers, random battles, the ship) driving 3D dioramas.
 */
import * as THREE from 'three';
import { ITEMS } from '../core/data/items';
import { MAPS, arrivalScript, type Dir, type MapDef, type NpcDef } from '../core/data/maps';
import { talksOpen } from '../core/data/bonds';
import { boardCalls } from '../core/data/bounties';
import { areaName, type ExitDir } from '../core/world/legend';
import { mapBodies } from '../core/world/body';
import { findPath } from '../core/world/path';
import type { Battle, Memory } from '../core/game/battle';
import { playMusic, sfx, unlockAudio } from '../core/game/audio';
import { SCRIPTS, type Ctx } from '../core/game/scripts';
import { game, remember, settings, updateSettings } from '../core/game/session';
import { resumable } from '../core/game/resume';
import { addItem, autosave, autosaveNews, hasFlag, isVisiting, setFlag } from '../core/game/state';
import { markVisited } from '../core/game/teleport';
import { brushAside, outclassed } from '../core/game/outclass';
import { isNight, nightMusic, nightRedirect, nightTroop, restTide } from '../core/game/night';
import { Anim, inOut, linear, outQuad } from './anim';
import { monster, person, WALK } from './cast';
import { Diorama, discard } from './gfx/diorama';
import { Geo, mat } from './gfx/geo';
import { limb } from './gfx/props';
import { pool } from './gfx/air';
import { clamp, lerp } from './gfx/noise';
import { Sprite3D } from './gfx/sprite';
import { U } from './gfx/patch';
import type { Stage } from './gfx/stage';
import { Hud, Joystick } from './ui/hud';
import { Minimap, type MapMark } from './ui/minimap';
import { openFieldMenu } from './ui/fieldmenu';
import { innFlow, shopFlow } from './ui/shop';
import { storyMenu, type UI } from './ui/ui';
import { warmAround } from './warm';

const STEP_MS = 185;
const DIRS: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const WALK_CYCLE = [2, 3, 4, 5];

interface Walker {
  spr: Sprite3D;
  x: number;
  y: number;
  /** where it is drawn, in tiles */
  px: number;
  py: number;
  dir: Dir;
  /** distance walked, for the feet */
  gait: number;
  moving: boolean;
  mon?: boolean;
  lag: number;
}
interface Npc extends Walker {
  def: NpcDef;
  homeX: number;
  homeY: number;
  next: number;
  body?: { x: number; y: number }[];
}

export type Result = 'win' | 'lose' | 'escape';
export interface BattleReq {
  troop: string;
  bg: MapDef['battleBg'];
  music?: string;
  tide?: number;
  loseOk?: boolean;
  /** the last battle: towns that light their lamps for the party */
  lights?: string[];
  /** the story goes straight on after a win: no fanfare, no XP or gold */
  onward?: boolean;
  /** no way out: Run and Smoke Balls don't work */
  noRun?: boolean;
  /** a fight the story means to be lost: over after this many rounds, with this line */
  ends?: Battle['ends'];
  /** a random fight on this map: it opens on the Tide the last one here ended on */
  roam?: string;
  /** a boss met again after the end, this much stronger, and the map it was fought on */
  memory?: Memory;
  at?: string;
  /** the win has been paid out, and can be saved: the card comes after */
  won?: () => void;
}

export class World {
  anim = new Anim();
  map!: MapDef;
  dio!: Diorama;
  private player!: Walker;
  private followers: Walker[] = [];
  private trail: { x: number; y: number; dir: Dir }[] = [];
  private npcs: Npc[] = [];
  private chests = new Map<string, { lid: THREE.Object3D; group: THREE.Object3D }>();
  private path: { x: number; y: number }[] = [];
  private goal: { x: number; y: number } | null = null;
  private shoreGoal: { x: number; y: number } | null = null;
  /** the tile last tapped, to find a new way there when someone walks into the old one */
  private heading: { x: number; y: number } | null = null;
  /** whoever the party is walking up to: they wait */
  private meeting: Npc | null = null;
  private pushed = 0;
  busy = false;
  private runs = 0;
  /** a script is running: the game isn't saved in the middle of one */
  private playing = false;
  /** the menu was asked for in the middle of a step: it opens when the step is done */
  private wantMenu = false;
  private warned = false;
  private enc = 20;
  private keys = new Set<string>();
  private joy: { id: number; ox: number; oy: number; on: boolean; dir: Dir | null } | null = null;
  private joyUi: Joystick;
  private marker: THREE.Mesh;
  hud: Hud;
  mini: Minimap;
  private hudOff = 0;
  private ship?: THREE.Group;
  private inside = false;
  active = false;
  private flagsAt = '';
  private cam = { x: 0, z: 0, zoom: 1 };
  private off: (() => void)[] = [];

  constructor(public stage: Stage, public ui: UI, private onBattle: (b: BattleReq) => Promise<Result>, private onGameOver: (broken?: boolean) => void, private onEnding: () => void, private onTitle: () => void) {
    document.addEventListener('visibilitychange', () => document.hidden && !this.playing && !this.player?.moving && this.keep());
    this.joyUi = new Joystick(ui);
    this.hud = new Hud(ui, () => void this.openMenu());
    this.mini = new Minimap(ui);
    this.showHud(false);
    this.marker = pool(0, 0, 0, 1.5, 1.2, 0xffe8a0, 1.1);
    this.marker.visible = false;
    this.input();
  }

  // ------------------------------------------------------------------ entering a map

  /** Set up the map the save says the party is on. */
  async enter(o: { intro?: boolean; then?: string } = {}) {
    const st = game();
    this.active = true;
    this.busy = false;
    this.playing = false;
    this.path = [];
    this.goal = this.shoreGoal = null;
    this.joy = null;
    this.joyUi.hide();
    this.hudOff = 0;
    this.build();
    markVisited(st, this.map);
    this.showHud(true);
    this.enc = 14 + Math.floor(Math.random() * 16);
    playMusic(this.aboard() ? 'sea' : nightMusic(st, this.map));
    this.snapCam();
    this.stage.settle();
    void this.ui.fade(false, 420);
    if (this.map.kind !== 'world') this.ui.place(this.map.name);
    warmAround(st);
    if (o.intro) void this.runScript('intro');
    else {
      // the save knows which scene comes now, so that Continue can play it if the app is closed before it is over
      if (o.then) st.then = o.then;
      if (st.then && !SCRIPTS[st.then]) st.then = undefined;
      if (!autosave(st)) this.cantSave();
      const s = st.then ?? arrivalScript(this.map, st.flags);
      if (s) void this.runScript(s);
    }
  }

  /** Autosave if there is anything new. */
  private keep() {
    if (this.active && !autosaveNews(game())) this.cantSave();
  }
  /** The same in the middle of a battle, while the map isn't active. */
  private keepWin() {
    if (!autosaveNews(game())) this.cantSave();
  }
  private cantSave() {
    if (this.warned || isVisiting()) return;
    this.warned = true;
    this.ui.toast('Autosave failed: this device has no room left.', 3000);
  }

  /** Something broke in a scene or a battle: say so and offer the saves, rather than leave a black or frozen screen. */
  private trouble(e: unknown) {
    console.error(e);
    this.runs++;
    this.active = false;
    this.onGameOver(true);
  }

  leaveStage() {
    this.active = false;
    this.anim.clear();
    this.showHud(false);
    this.dio?.dispose();
    this.clearPeople();
  }

  private clearPeople() {
    for (const w of [this.player, ...this.followers, ...this.npcs]) w?.spr.dispose();
    for (const c of this.chests.values()) discard(c.group);
    this.chests.clear();
    this.followers = [];
    this.npcs = [];
    if (this.ship) discard(this.ship);
    this.ship = undefined;
  }

  private build() {
    const st = game();
    this.dio?.dispose();
    this.clearPeople();
    this.anim.clear();
    this.map = MAPS[st.map];
    const m = this.map;
    this.makeScene();
    this.stage.scene.add(this.marker);
    this.marker.visible = false;
    // people and monsters
    const bodies = mapBodies(m, MAPS);
    for (const def of m.npcs) {
      const w = this.walker(def.look, def.x, def.y, def.dir ?? 'down');
      this.npcs.push({ ...w, def, homeX: def.x, homeY: def.y, next: 1000 + Math.random() * 2500, body: bodies.get(def.id) });
    }
    this.refreshNpcs();
    for (const c of m.chests) this.addChest(c.x, c.y, c.id, hasFlag(st, 'chest:' + c.id));
    this.trail = [];
    this.player = this.walker(st.party[0].id, st.x, st.y, st.dir);
    if (m.kind === 'world' && st.ship) this.addShip(st.ship.x, st.ship.y);
    else st.sailing = false;
    this.refreshParty();
  }

  private makeScene() {
    const st = game();
    const night = isNight(st);
    const flags = new Set(st.flags);
    this.dio = new Diorama(this.map, flags, night);
    this.flagsAt = this.gateKey();
    this.stage.scene.add(this.dio.group);
    this.mini.enter(this.map, this.dio.cells);
    this.stage.emitters = this.dio.emitters;
    this.stage.setMood(this.dio.mood);
    this.inside = this.map.kind === 'interior';
    this.makeCamera();
  }

  /** Flags that change how the map is built (gates opened, crystals taken). */
  private gateKey() {
    const st = game();
    return [...(this.map.gates ?? []).map((g) => g.flag), ...(this.map.objects ?? []).map((o) => o.emptyIf ?? ''), 'long_night', 'long_night_over'].map((f) => (f && hasFlag(st, f) ? 1 : 0)).join('');
  }

  private rebuild() {
    if (this.gateKey() === this.flagsAt) return;
    const old = this.dio;
    this.makeScene();
    old.dispose();
  }

  // ------------------------------------------------------------------ figures

  private walker(look: NpcDef['look'], x: number, y: number, dir: Dir): Walker {
    const mon = typeof look === 'string' && look.startsWith('mon:');
    const sheet = mon ? monster((look as string).slice(4), undefined, true) : person(typeof look === 'string' ? look : 'man');
    const spr = new Sprite3D(sheet, { blob: mon ? sheet.fw / sheet.ppu : 0.95, self: mon ? 0.2 : 0.17 });
    if (mon && sheet.glow) spr.mat.emissiveIntensity = 0.5; // bloom adds the rest; more washes the figure out in the dark
    this.stage.scene.add(spr);
    const w: Walker = { spr, x, y, px: x, py: y, dir, gait: 0, moving: false, mon, lag: Math.random() * 9 };
    if (this.map.kind === 'world' && !mon) spr.scale.setScalar(0.82);
    this.place(w);
    return w;
  }

  private place(w: Walker) {
    const x = w.px + 0.5;
    // feet a little below the middle of the tile, so people overlap what is behind them
    const z = w.py + 0.68;
    const small = this.map.kind === 'world' ? 0 : 0;
    w.spr.position.set(x, this.dio.height(x, z) + small, z);
    if (w.mon) {
      const k = 1 + Math.sin(this.anim.now / 480 + w.lag) * 0.018;
      w.spr.scale.set(2 - k, k, 1);
      return;
    }
    const idle = Math.floor(this.anim.now / 560 + w.lag) % 2;
    const f = w.moving ? WALK_CYCLE[Math.floor(w.gait * 2 + 0.5) % 4] : idle;
    w.spr.setFrame(WALK[w.dir] + f, w.dir === 'left');
  }

  private addChest(x: number, y: number, id: string, open: boolean) {
    const o = new THREE.Group();
    const g = new Geo();
    const wood = mat('lumberH');
    const trim = mat('gold');
    g.box(wood, 0, 0, 0, 0.7, 0.34, 0.46);
    for (const s of [-0.33, 0, 0.33]) g.box(trim, s, 0, 0, 0.07, 0.35, 0.48);
    g.box(mat('flat', { color: 0x1a0f0a }), 0, 0.33, 0, 0.6, 0.012, 0.36);
    g.build(o);
    const lid = new THREE.Group();
    const l = new Geo();
    l.push(-0.35, 0, 0.23, 0, 1, 0, -Math.PI / 2);
    l.lathe(wood, 0, 0, 0, [[0.23, 0], [0.23, 0.7]], 12);
    l.pop();
    l.box(wood, 0, -0.01, 0.23, 0.7, 0.1, 0.46);
    for (const s of [-0.33, 0, 0.33]) {
      l.push(s - 0.035, 0, 0.23, 0, 1, 0, -Math.PI / 2);
      l.lathe(trim, 0, 0, 0, [[0.242, 0], [0.242, 0.07]], 12);
      l.pop();
    }
    l.box(trim, 0, -0.08, 0.47, 0.13, 0.17, 0.04);
    l.build(lid);
    lid.scale.y = 0.85;
    lid.position.set(0, 0.35, -0.23);
    lid.rotation.x = open ? -1.7 : 0;
    o.add(lid);
    o.position.set(x + 0.5, this.dio.height(x + 0.5, y + 0.5), y + 0.5);
    this.stage.scene.add(o);
    this.chests.set(id, { lid, group: o });
  }

  private addShip(x: number, y: number) {
    const o = new THREE.Group();
    const g = new Geo();
    const w = mat('lumberH');
    g.push(0, 0, 0, 0, 1);
    for (const [hw, yy, h] of [[0.34, -0.12, 0.12], [0.46, 0, 0.12], [0.55, 0.12, 0.1]] as const) g.box(w, 0, yy, 0, hw * 2, h, 0.42 + yy);
    g.box(mat('lumber'), 0.6, 0.16, 0, 0.22, 0.12, 0.2);
    g.box(mat('timber'), -0.42, 0.2, 0, 0.28, 0.16, 0.42);
    limb(g, mat('timber'), [0.05, 0.1, 0], [0.05, 1.35, 0], 0.035, 0.025, 6);
    const sail = mat('linen', { double: true });
    g.quad(sail, [-0.02, 1.25, 0.01], [0.42, 1.05, 0.16], [0.46, 0.42, 0.2], [-0.02, 0.34, 0.01], { n: [0, 0.2, 1] });
    g.quad(sail, [-0.38, 0.95, 0.1], [0.0, 1.2, 0.01], [0.0, 0.42, 0.01], [-0.42, 0.42, 0.14], { n: [0, 0.2, 1] });
    g.box(mat('cloth'), 0.13, 1.3, 0, 0.18, 0.09, 0.01);
    g.pop();
    g.build(o);
    o.position.set(x + 0.5, -0.16, y + 0.5);
    this.stage.scene.add(o);
    this.ship = o;
  }

  refreshParty() {
    const st = game();
    this.player.spr.setSheet(person(st.party[0].id), 0.95);
    const want = st.party.slice(1, 4);
    while (this.followers.length > want.length) this.followers.pop()!.spr.dispose();
    want.forEach((h, i) => {
      if (!this.followers[i]) this.followers[i] = this.walker(h.id, this.player.x, this.player.y, this.player.dir);
      else this.followers[i].spr.setSheet(person(h.id), 0.95);
    });
    this.followers.forEach((f, i) => {
      const p = this.trail[i] ?? this.player;
      Object.assign(f, { x: p.x, y: p.y, dir: p.dir, px: p.x, py: p.y });
    });
    this.showParty();
  }

  /** Followers still standing on the leader's tile stay out of sight; at sea only the ship shows. */
  private showParty() {
    const sea = this.aboard();
    this.player.spr.visible = !sea;
    this.followers.forEach((f, i) => (f.spr.visible = !sea && (Math.abs(f.px - this.player.px) + Math.abs(f.py - this.player.py) > 0.35) && !this.followers.slice(0, i).some((q) => Math.abs(f.px - q.px) + Math.abs(f.py - q.py) < 0.3)));
  }

  refreshNpcs() {
    const st = game();
    for (const b of this.dio.boards) b.o.visible = boardCalls(st, b.board);
    const talk = talksOpen(st).length > 0;
    for (const f of this.dio.fires) f.o.visible = talk;
    for (const n of this.npcs) n.spr.visible = (!n.def.showIf || hasFlag(st, n.def.showIf)) && (!n.def.hideIf || !hasFlag(st, n.def.hideIf));
  }

  // ------------------------------------------------------------------ what is where

  private cell(x: number, y: number) {
    return this.dio.cells[y]?.[x];
  }
  private aboard() {
    return this.map.kind === 'world' && !!game().sailing && !!this.ship;
  }
  private isSea(x: number, y: number) {
    const c = this.cell(x, y);
    return !!c && c.base === 'water' && !c.obj;
  }
  private npcAt(x: number, y: number) {
    return this.npcs.find((n) => n.spr.visible && n.x === x && n.y === y) ?? this.npcs.find((n) => this.fills(n, x, y));
  }
  private fills(n: Npc, x: number, y: number) {
    if (!n.body || !n.spr.visible || n.x !== n.def.x || n.y !== n.def.y) return false;
    const on = (a: number, b: number) => n.body!.some((c) => c.x === a && c.y === b);
    return on(x, y) && !on(this.player.x, this.player.y);
  }
  private warpAt(x: number, y: number) {
    return this.map.warps.find((w) => w.x === x && w.y === y && (!w.showIf || hasFlag(game(), w.showIf)));
  }
  private chestAt(x: number, y: number) {
    return this.map.chests.find((c) => c.x === x && c.y === y);
  }
  private shipAt(x: number, y: number) {
    const s = game().ship;
    return !!this.ship && !!s && s.x === x && s.y === y;
  }
  private blocked(x: number, y: number) {
    if (this.aboard()) return !this.isSea(x, y) && (this.cell(x, y)?.solid ?? true);
    if (this.shipAt(x, y)) return false;
    const c = this.cell(x, y);
    return !c || c.solid || this.barred(x, y) || !!this.chestAt(x, y) || !!this.npcAt(x, y);
  }
  /** A door with something to say instead of a way in (Brindle under siege): knock on it, don't stand in it. */
  private barred(x: number, y: number) {
    return this.cell(x, y)?.obj === 'door' && !this.warpAt(x, y) && !!this.map.objects?.some((o) => o.x === x && o.y === y);
  }
  private passable = (x: number, y: number) => {
    if (this.aboard()) return this.isSea(x, y);
    if (this.shipAt(x, y)) return true;
    const c = this.cell(x, y);
    if (!c || c.solid || this.barred(x, y) || this.chestAt(x, y)) return false;
    const n = this.npcAt(x, y);
    return !n || !!n.def.wander;
  };
  private touchable(x: number, y: number) {
    return !!(this.npcAt(x, y) || this.chestAt(x, y) || this.map.objects?.some((o) => o.x === x && o.y === y) || this.dio.signs.has(`${x},${y}`) || this.cell(x, y)?.obj === 'counter');
  }

  // ------------------------------------------------------------------ input

  private input() {
    const el = this.stage.renderer.domElement;
    const on = <K extends keyof WindowEventMap>(t: EventTarget, k: K, f: (e: WindowEventMap[K]) => void) => {
      t.addEventListener(k, f as EventListener);
      this.off.push(() => t.removeEventListener(k, f as EventListener));
    };
    on(window, 'keydown', (e) => {
      if (!this.active) return;
      unlockAudio();
      this.keys.add(e.key.toLowerCase());
      if (this.ui.busy || this.busy || e.repeat) return;
      if (['z', 'Z', 'Enter', ' '].includes(e.key)) void this.interact();
      if (['x', 'escape', 'm'].includes(e.key.toLowerCase())) void this.openMenu();
    });
    on(window, 'keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    on(window, 'blur', () => this.keys.clear());
    const fingers = new Map<number, [number, number]>();
    let pinch: { d: number; view: number } | null = null;
    const spread = () => {
      const [a, b] = [...fingers.values()];
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    };
    on(el, 'pointerdown', (e) => {
      if (!this.active) return;
      unlockAudio();
      if (this.ui.busy || this.busy) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      el.setPointerCapture?.(e.pointerId);
      if (fingers.size === 2) {
        // a second finger: pinch the view instead of walking
        this.joy = null;
        this.joyUi.hide();
        this.stopWalk();
        pinch = { d: Math.max(40, spread()), view: settings().view ?? 1 };
        return;
      }
      if (pinch) return;
      this.joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, on: false, dir: null };
      el.setPointerCapture?.(e.pointerId);
    });
    on(el, 'pointermove', (e) => {
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch) {
        if (fingers.size === 2) updateSettings({ view: Math.round(clamp((pinch.view * pinch.d) / Math.max(40, spread()), 0.75, 1.6) * 100) / 100 });
        return;
      }
      const j = this.joy;
      if (!j || e.pointerId !== j.id) return;
      const dx = e.clientX - j.ox;
      const dy = e.clientY - j.oy;
      const d = Math.hypot(dx, dy);
      if (!j.on && d > 16) {
        j.on = true;
        this.stopWalk();
        this.joyUi.show(j.ox, j.oy);
      }
      if (!j.on) return;
      this.joyUi.move(e.clientX, e.clientY);
      j.dir = d < 12 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    });
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      if (!fingers.size) pinch = null;
      const j = this.joy;
      if (!j || e.pointerId !== j.id) return;
      this.joy = null;
      this.joyUi.hide();
      if (j.on || e.type === 'pointercancel' || !this.active || this.ui.busy || this.busy) return;
      this.tapScreen(e.clientX, e.clientY);
    };
    on(el, 'pointerup', up);
    on(el, 'pointercancel', up);
  }

  private stopWalk() {
    this.path = [];
    this.goal = this.shoreGoal = null;
    this.marker.visible = false;
  }

  /** A tap picks the person or chest it lands on (they stand up from their tile), otherwise the ground there. */
  private tapScreen(cx: number, cy: number) {
    let best: { x: number; y: number } | null = null;
    let bz = -1e9;
    const test = (x: number, y: number, z: number, w: number, h: number, tile: { x: number; y: number }) => {
      const a = this.stage.project(x, y, z);
      const b = this.stage.project(x, y + h, z);
      const r = this.stage.project(x + w / 2, y, z);
      if (Math.abs(cx - a.x) < Math.abs(r.x - a.x) + 6 && cy < a.y + 6 && cy > b.y - 4 && z > bz) {
        bz = z;
        best = tile;
      }
    };
    for (const n of this.npcs) if (n.spr.visible) test(n.spr.position.x, n.spr.position.y, n.spr.position.z, n.mon ? (n.spr.sheet.fw / n.spr.sheet.ppu) * 0.8 : 0.7, n.spr.tall * 0.95, { x: n.x, y: n.y });
    for (const b of this.dio.boards) test(b.x + 0.5, 0, b.y + 0.5, 1.3, 1.9, { x: b.x, y: b.y });
    for (const c of this.map.chests) test(c.x + 0.5, 0, c.y + 0.7, 0.8, 0.6, c);
    if (!best) {
      const p = this.stage.pick(cx, cy, 0);
      best = { x: Math.floor(p.x), y: Math.floor(p.z) };
    }
    this.tapAt(best.x, best.y);
  }

  /** Walk to a tile, or up to whatever stands on it and use it. */
  tapAt(tx: number, ty: number) {
    const pl = this.player;
    if (tx === pl.x && ty === pl.y) return void this.interact();
    const target = this.touchable(tx, ty);
    const dist = Math.abs(tx - pl.x) + Math.abs(ty - pl.y);
    this.shoreGoal = null;
    const toward = (x: number, y: number): Dir => (x > pl.x ? 'right' : x < pl.x ? 'left' : y > pl.y ? 'down' : 'up');
    const shore = this.aboard() && !this.isSea(tx, ty) && !this.cell(tx, ty)?.solid;
    if (shore && dist === 1 && !pl.moving) return void this.tryStep(toward(tx, ty));
    if (target && dist === 1 && !pl.moving) {
      pl.dir = toward(tx, ty);
      return void this.interact();
    }
    if (target && dist === 2 && (tx === pl.x || ty === pl.y) && !pl.moving && this.cell((tx + pl.x) / 2, (ty + pl.y) / 2)?.obj === 'counter') {
      this.faceTo(tx, ty);
      return void this.interact();
    }
    let goals = [{ x: tx, y: ty }];
    const all = Object.values(DIRS);
    if (!this.passable(tx, ty)) {
      goals = all.map(([dx, dy]) => ({ x: tx + dx, y: ty + dy })).filter((g) => this.passable(g.x, g.y));
      const across = all.filter(([dx, dy]) => this.cell(tx + dx, ty + dy)?.obj === 'counter').map(([dx, dy]) => ({ x: tx + dx * 2, y: ty + dy * 2 })).filter((g) => this.passable(g.x, g.y));
      if (across.length) goals = across;
      if (this.cell(tx, ty)?.obj === 'counter') goals = [];
      const big = this.npcAt(tx, ty);
      if (big?.body) goals = big.body.flatMap((c) => all.map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy }))).filter((g) => this.passable(g.x, g.y));
    }
    const landings = new Map<string, { x: number; y: number }>();
    if (shore && !goals.length)
      for (const [dx, dy] of all) {
        const land = { x: tx + dx, y: ty + dy };
        if (this.cell(land.x, land.y)?.solid ?? true) continue;
        for (const [ex, ey] of all) {
          const g = { x: land.x + ex, y: land.y + ey };
          if (!this.passable(g.x, g.y)) continue;
          goals.push(g);
          landings.set(`${g.x},${g.y}`, land);
        }
      }
    const start = { x: pl.x, y: pl.y };
    let best: { x: number; y: number }[] | null = null;
    const around = (x: number, y: number) => this.passable(x, y) && ((x === tx && y === ty) || !this.warpAt(x, y));
    // round the people first; only where someone fills the one way through, up to them (they step aside)
    const free = (x: number, y: number) => !this.npcAt(x, y);
    for (const ok of [(x: number, y: number) => around(x, y) && free(x, y), around, (x: number, y: number) => this.passable(x, y) && free(x, y), this.passable]) {
      for (const g of goals) {
        const p = findPath(start, g, ok, this.map.rows[0].length, this.map.rows.length, 400);
        if (p && (!best || p.length < best.length)) best = p;
      }
      if (best) break;
    }
    if (!best) return void sfx('bump');
    this.path = best;
    const last = best[best.length - 1] ?? start;
    const touch = this.npcAt(tx, ty)?.body?.find((c) => Math.abs(c.x - last.x) + Math.abs(c.y - last.y) === 1) ?? { x: tx, y: ty };
    this.goal = target ? touch : null;
    this.heading = { x: tx, y: ty };
    this.meeting = this.npcAt(tx, ty) ?? null;
    if (shore) this.shoreGoal = landings.get(`${last.x},${last.y}`) ?? { x: tx, y: ty };
    this.marker.position.set(last.x + 0.5, this.dio.height(last.x + 0.5, last.y + 0.5) + 0.06, last.y + 0.6);
    this.marker.visible = best.length > 0;
    if (!best.length && target) {
      this.faceTo(touch.x, touch.y);
      void this.interact();
    }
  }

  private faceTo(x: number, y: number) {
    const dx = x - this.player.x;
    const dy = y - this.player.y;
    this.player.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }

  // ------------------------------------------------------------------ every frame

  private camGoal() {
    const W = this.map.rows[0].length;
    const p = this.player;
    // keep small rooms centred, and don't show too much beyond the sides of a map
    const half = this.viewW() / 2;
    const pad = this.map.kind === 'world' ? 0 : 1.5;
    const x = W + pad * 2 <= half * 2 ? W / 2 : clamp(p.px + 0.5, half - pad, W - half + pad);
    const H = this.map.rows.length;
    return { x, z: this.inside && H < 13 ? lerp(H / 2 + 0.5, p.py + 0.5, 0.25) : p.py + 0.5 };
  }
  private viewW() {
    const k = this.map.kind === 'town' ? 1.07 : this.map.kind === 'world' || this.inside ? 1 : 1.22;
    return (this.stage.cssW / this.stage.cssH < 0.75 ? 9.6 : 15) * k * (settings().view ?? 1);
  }
  private snapCam() {
    const g = this.camGoal();
    this.cam.x = g.x;
    this.cam.z = g.z;
    this.syncCam();
  }
  private syncCam() {
    const s = this.stage;
    const world = this.map.kind === 'world';
    const w = this.viewW() * (world ? 0.92 : this.inside ? 0.94 : 1);
    const portrait = s.cssW / s.cssH < 0.75;
    s.camera.fov = portrait ? 46 : 32;
    const tan = Math.tan((s.camera.fov * Math.PI) / 360);
    s.dist = (w / 2 / (tan * s.camera.aspect)) * this.cam.zoom;
    s.dist = Math.min(s.dist, 44);
    const far = Math.max(1, (settings().view ?? 1) * (this.map.kind === 'town' ? 1.05 : world || this.inside ? 1 : 1.12));
    s.sharp = (world ? 3.4 : 3.6) * far;
    s.shadowSpan = (world ? 12 : 13) * far;
    s.camera.updateProjectionMatrix();
    const y = 0.5;
    s.target.set(this.cam.x, y, this.cam.z);
    s.lift = portrait ? 0.7 : 0.4;
    U.uFocus.value.set(this.player.px + 0.5, 0.9, this.player.py + 0.6);
    s.lamp.position.set(this.player.px + 0.85, 3.1, this.player.py + 1.7);
    s.lamp.distance = 13 * Math.max(1, settings().view ?? 1);
  }

  update(dt: number) {
    const ms = dt * 1000;
    this.anim.tick(ms);
    const g = this.camGoal();
    const k = 1 - Math.exp(-dt * 9);
    this.cam.x = lerp(this.cam.x, g.x, k);
    this.cam.z = lerp(this.cam.z, g.z, k);
    this.syncCam();
    this.dio.tick(this.anim.now / 1000);
    if (!this.busy && !this.ui.busy) this.wander();
    for (const w of [this.player, ...this.followers, ...this.npcs]) this.place(w);
    this.showParty();
    if (this.ship && !this.aboard()) this.ship.rotation.z = Math.sin(this.anim.now / 900) * 0.05;
    this.showHud(this.hudOff === 0);
    this.mini.update(this.player.px, this.player.py, this.player.dir, () => this.marks(), this.anim.now);
    this.hud.update();
    if (this.busy || this.ui.busy) return void (this.wantMenu = false);
    if (this.player.moving) return;
    if (this.wantMenu) return void this.openMenu();
    let dir: Dir | null = null;
    const key = (...n: string[]) => n.some((x) => this.keys.has(x));
    if (key('arrowup', 'w')) dir = 'up';
    else if (key('arrowdown', 's')) dir = 'down';
    else if (key('arrowleft', 'a')) dir = 'left';
    else if (key('arrowright', 'd')) dir = 'right';
    if (this.joy?.on && this.joy.dir) dir = this.joy.dir;
    const pl0 = this.player;
    if (dir) {
      this.stopWalk();
      const who = this.npcAt(pl0.x + DIRS[dir][0], pl0.y + DIRS[dir][1]);
      if (this.tryStep(dir) || !who) this.pushed = this.anim.now;
      else if (this.anim.now - this.pushed > 450) this.stepAside(who);
      return;
    }
    const pl = this.player;
    if (this.path.length) {
      const n = this.path.shift()!;
      const d: Dir = n.x > pl.x ? 'right' : n.x < pl.x ? 'left' : n.y > pl.y ? 'down' : 'up';
      const who = this.npcAt(n.x, n.y);
      if (who && this.heading) {
        // someone in the way: go round them, or wait for them to step aside
        const to = this.heading;
        this.path = [];
        this.marker.visible = false;
        // standing right on the spot the party was going to
        if (who.x === to.x && who.y === to.y && who !== this.meeting) return;
        this.tapAt(to.x, to.y);
        const next = this.path[0];
        const still = next && this.npcAt(next.x, next.y);
        if (still) this.stepAside(still);
        return;
      } else if (!this.tryStep(d)) this.path = [];
      if (!this.path.length) this.marker.visible = false;
      return;
    }
    if (this.shoreGoal) {
      const q = this.shoreGoal;
      this.shoreGoal = null;
      if (Math.abs(q.x - pl.x) + Math.abs(q.y - pl.y) === 1) this.tryStep(q.x > pl.x ? 'right' : q.x < pl.x ? 'left' : q.y > pl.y ? 'down' : 'up');
      return;
    }
    if (this.goal) {
      const q = this.goal;
      this.goal = null;
      const dx = q.x - pl.x;
      const dy = q.y - pl.y;
      const counter = ((Math.abs(dx) === 2 && !dy) || (Math.abs(dy) === 2 && !dx)) && this.cell(pl.x + dx / 2, pl.y + dy / 2)?.obj === 'counter';
      if (Math.abs(dx) + Math.abs(dy) === 1 || counter) {
        this.faceTo(q.x, q.y);
        void this.interact();
      }
    }
  }

  private showHud(on: boolean) {
    this.hud.setShown(on);
    this.mini.setShown(on && settings().minimap !== false);
  }

  /** What the corner map points out. */
  private marks(): MapMark[] {
    const st = game();
    const out: MapMark[] = [];
    const m = this.map;
    for (const w of m.warps) if (!w.showIf || hasFlag(st, w.showIf)) out.push({ x: w.x, y: w.y, kind: 'exit' });
    for (const e of this.dio.exits) {
      const c = e.cells[e.cells.length >> 1];
      out.push({ x: c.x, y: c.y, kind: 'exit' });
    }
    this.dio.cells.forEach((r, y) => r.forEach((c, x) => c.obj === 'campfire' && out.push({ x, y, kind: 'fire' })));
    for (const b of this.dio.boards) out.push({ x: b.x, y: b.y, kind: 'board' });
    // a town keeps its hidden chests to itself
    if (m.kind !== 'town') for (const c of m.chests) if (!hasFlag(st, 'chest:' + c.id)) out.push({ x: c.x, y: c.y, kind: 'chest' });
    for (const n of this.npcs) if (n.spr.visible) out.push({ x: n.x, y: n.y, kind: n.mon ? 'foe' : 'person' });
    return out;
  }

  private wander() {
    for (const n of this.npcs) {
      if (!n.def.wander || !n.spr.visible || n.moving || this.anim.now < n.next || (n === this.meeting && this.goal)) continue;
      n.next = this.anim.now + 1400 + Math.random() * 2600;
      const d = (Object.keys(DIRS) as Dir[])[Math.floor(Math.random() * 4)];
      const x = n.x + DIRS[d][0];
      const y = n.y + DIRS[d][1];
      n.dir = d;
      if (Math.abs(x - n.homeX) > 2 || Math.abs(y - n.homeY) > 2 || this.blocked(x, y) || (x === this.player.x && y === this.player.y) || this.followers.some((f) => f.x === x && f.y === y) || this.path.some((p) => p.x === x && p.y === y)) continue;
      n.x = x;
      n.y = y;
      void this.step(n, STEP_MS * 1.5);
    }
  }

  /** Asks a strolling villager to make room: to a free tile beside them, off the party's way, or past the party. */
  private stepAside(n: Npc) {
    if (!n.def.wander || n.moving) return;
    const pl = this.player;
    const free = (x: number, y: number) => !this.blocked(x, y) && !this.warpAt(x, y) && !(x === pl.x && y === pl.y);
    const spots = Object.values(DIRS).map(([dx, dy]) => ({ x: n.x + dx, y: n.y + dy })).filter((p) => free(p.x, p.y));
    const off = spots.find((p) => !this.path.some((q) => q.x === p.x && q.y === p.y) && p.x - n.x !== n.x - pl.x && p.y - n.y !== n.y - pl.y);
    const to = off ?? spots.find((p) => !this.path.some((q) => q.x === p.x && q.y === p.y)) ?? this.trail.find((p) => free(p.x, p.y)) ?? { x: pl.x, y: pl.y }; // else they change places
    n.dir = to.x > n.x ? 'right' : to.x < n.x ? 'left' : to.y > n.y ? 'down' : 'up';
    n.x = to.x;
    n.y = to.y;
    n.next = this.anim.now + 2500;
    void this.step(n);
  }

  private async step(w: Walker, ms = STEP_MS) {
    const [x0, y0, g0] = [w.px, w.py, w.gait];
    w.moving = true;
    await this.anim.run(ms, (k) => {
      w.px = lerp(x0, w.x, k);
      w.py = lerp(y0, w.y, k);
      w.gait = g0 + k;
    }, linear);
    w.moving = false;
  }

  private tryStep(dir: Dir): boolean {
    const pl = this.player;
    pl.dir = dir;
    const nx = pl.x + DIRS[dir][0];
    const ny = pl.y + DIRS[dir][1];
    const st = game();
    if ((nx < 0 || ny < 0 || nx >= this.map.rows[0].length || ny >= this.map.rows.length) && this.map.exit) {
      void this.leave();
      return true;
    }
    if (this.blocked(nx, ny)) return false;
    if (this.aboard()) {
      if (this.isSea(nx, ny)) {
        void this.sail(dir, nx, ny);
        return true;
      }
      st.sailing = false;
      this.trail = [];
      for (const f of this.followers) Object.assign(f, { x: pl.x, y: pl.y, px: pl.x, py: pl.y });
      this.showParty();
      sfx('door');
      playMusic(nightMusic(st, this.map));
    }
    const boarding = this.shipAt(nx, ny) && !st.sailing;
    this.trail.unshift({ x: pl.x, y: pl.y, dir: pl.dir });
    this.trail.length = Math.min(this.trail.length, 4);
    pl.x = nx;
    pl.y = ny;
    this.followers.forEach((f, i) => {
      const t = this.trail[i];
      if (!t) return;
      f.dir = t.x > f.x ? 'right' : t.x < f.x ? 'left' : t.y > f.y ? 'down' : t.y < f.y ? 'up' : f.dir;
      if (t.x === f.x && t.y === f.y) return;
      f.x = t.x;
      f.y = t.y;
      void this.step(f);
    });
    void this.step(pl).then(() => {
      Object.assign(st, { x: pl.x, y: pl.y, dir: pl.dir });
      st.steps++;
      if (boarding) {
        st.sailing = true;
        this.stopWalk();
        this.showParty();
        sfx('confirm');
        playMusic('sea');
        return;
      }
      void this.arrived();
    });
    return true;
  }

  private async sail(dir: Dir, nx: number, ny: number) {
    const pl = this.player;
    const st = game();
    pl.x = nx;
    pl.y = ny;
    st.ship = { x: nx, y: ny };
    const ship = this.ship!;
    if (dir === 'left' || dir === 'right') ship.scale.x = dir === 'left' ? -1 : 1;
    const [x0, z0] = [ship.position.x, ship.position.z];
    void this.anim.run(STEP_MS * 0.8, (k) => {
      ship.position.x = lerp(x0, nx + 0.5, k);
      ship.position.z = lerp(z0, ny + 0.5, k);
      ship.rotation.z = Math.sin(this.anim.now / 300) * 0.06;
    });
    await this.step(pl, STEP_MS * 0.8);
    Object.assign(st, { x: nx, y: ny, dir });
    for (const f of this.followers) Object.assign(f, { x: nx, y: ny, px: nx, py: ny });
  }

  private async arrived() {
    const st = game();
    const m = this.map;
    const pl = this.player;
    const w = this.warpAt(pl.x, pl.y);
    if (w) {
      this.stopWalk();
      sfx('door');
      return this.warp(w.to, w.tx, w.ty, w.dir ?? pl.dir);
    }
    if (m.rows[pl.y][pl.x] === 'X' && m.exit) {
      this.stopWalk();
      return this.leave();
    }
    const t = m.triggers.find((q) => q.x === pl.x && q.y === pl.y && (!q.unless || !hasFlag(st, q.unless)) && (!q.if || hasFlag(st, q.if)));
    if (t) {
      this.stopWalk();
      // Try again puts the party back on the tile it came from
      const from = this.trail[0];
      return this.runScript(t.script, from && !st.sailing ? { at: { x: from.x, y: from.y } } : { then: t.script });
    }
    if (m.kind === 'world' && (pl.x + pl.y) % 4 === 0) warmAround(st);
    const c = this.cell(pl.x, pl.y);
    const zone = m.zones?.find((z) => pl.x >= z.x0 && pl.x <= z.x1 && pl.y >= z.y0 && pl.y <= z.y1);
    if (zone && c.enc > 0 && !(window as unknown as { __noEnc?: boolean }).__noEnc) {
      this.enc -= c.enc;
      if (this.enc <= 0) {
        this.enc = 14 + Math.floor(Math.random() * 18);
        const troop = nightTroop(st, m, zone.troops[Math.floor(Math.random() * zone.troops.length)]);
        if (outclassed(st, troop)) {
          this.ui.toast(brushAside(st, troop), 2200);
          sfx('hit');
          return;
        }
        this.stopWalk();
        remember();
        try {
          const r = await this.battle(troop, { roam: m.id, won: () => this.keepWin() });
          if (r === 'lose') this.onGameOver();
          else this.keep();
        } catch (e) {
          this.trouble(e);
        }
      }
    }
  }

  private leave() {
    const e = this.map.exit!;
    sfx('door');
    return this.warp(e.to, e.tx, e.ty, 'down');
  }

  async warp(to: string, x: number, y: number, dir: Dir, then?: string) {
    this.busy = true;
    await this.ui.fade(true, 240);
    const st = game();
    Object.assign(st, { map: nightRedirect(st, to), x, y, dir, then });
    restTide(st, st.map);
    // give the curtain a frame to close before the heavy work
    await new Promise((r) => setTimeout(r, 30));
    await this.enter();
  }

  // ------------------------------------------------------------------ using things

  private async interact() {
    if (this.busy || this.ui.busy || this.player.moving) return;
    const pl = this.player;
    let tx = pl.x + DIRS[pl.dir][0];
    let ty = pl.y + DIRS[pl.dir][1];
    if (this.cell(tx, ty)?.obj === 'counter') {
      tx += DIRS[pl.dir][0];
      ty += DIRS[pl.dir][1];
    }
    const n = this.npcAt(tx, ty);
    if (n) {
      if (!n.mon) n.dir = ({ up: 'down', down: 'up', left: 'right', right: 'left' } as const)[pl.dir];
      return this.runScript(n.def.talk);
    }
    const ch = this.chestAt(tx, ty);
    if (ch) {
      const st = game();
      const key = 'chest:' + ch.id;
      if (hasFlag(st, key)) return this.ui.say("It's empty.");
      // it is the party's before the lid is up: closing the app now must not lose it
      setFlag(st, key);
      if (ch.gold) st.gold += ch.gold;
      else if (ch.item) addItem(st, ch.item, ch.count ?? 1);
      sfx('chest');
      this.busy = true;
      const c = this.chests.get(ch.id)!;
      const e = { x: tx + 0.5, y: 1, z: ty + 0.6, color: 0xffd070, power: 8, range: 5, w: 1 };
      this.dio.emitters.push(e);
      await this.anim.run(380, (k) => (c.lid.rotation.x = -1.7 * k), outQuad);
      this.busy = false;
      this.keep();
      if (ch.gold) await this.ui.say(`Found ${ch.gold} gold!`);
      else if (ch.item) {
        await this.ui.say(`Found ${ch.count && ch.count > 1 ? ch.count + ' x ' : ''}${ITEMS[ch.item].name}!`);
      }
      this.dio.emitters.splice(this.dio.emitters.indexOf(e), 1);
      return;
    }
    const sign = this.dio.signs.get(`${tx},${ty}`);
    if (sign) {
      const WAY: Record<ExitDir, string> = { up: 'north', down: 'south', left: 'west', right: 'east' };
      return this.ui.say(`The sign points ${WAY[sign.dir]}: ${areaName(MAPS[nightRedirect(game(), sign.to)])}.`);
    }
    const o = this.map.objects?.find((q) => q.x === tx && q.y === ty);
    if (o) {
      await this.runScript(o.script);
      if (this.active) this.rebuild();
    }
  }

  async runScript(id: string, again: Parameters<typeof remember>[0] = {}) {
    const f = SCRIPTS[id];
    if (!f) return;
    this.busy = true;
    const top = !this.playing;
    if (top) remember(again);
    this.playing = true;
    // a script that warps can start the next one: only the latest lets the party go at its end
    const run = ++this.runs;
    try {
      await f(top ? resumable(id, this.ctx(), () => this.keepWin()) : this.ctx());
    } catch (e) {
      if (run === this.runs) this.trouble(e);
      else console.error(e);
    }
    if (run !== this.runs) return;
    this.busy = this.playing = false;
    if (game().then === id) game().then = undefined;
    delete game().fought;
    this.keep();
  }

  private async withoutHud<T>(f: () => Promise<T>): Promise<T> {
    this.hudOff++;
    try {
      return await f();
    } finally {
      this.hudOff--;
    }
  }

  ctx(): Ctx {
    const ui = this.ui;
    return {
      st: game(),
      say: (t, who) => ui.say(t, who || undefined),
      ask: (t, who) => ui.ask(t, who),
      choose: (rows, title, o) => storyMenu(ui, rows, title, o),
      shop: (id, who) => this.withoutHud(() => shopFlow(ui, id, who)),
      inn: (price, who) =>
        innFlow(ui, price, who, async () => {
          await ui.fade(true, 500);
          sfx('inn');
          await this.anim.wait(1200);
          await ui.fade(false, 500);
        }),
      battle: async (troop, o) => {
        const r = await this.battle(troop, o);
        if (r === 'lose' && !o?.loseOk) {
          this.onGameOver();
          return new Promise(() => {});
        }
        this.busy = true;
        return r;
      },
      refresh: () => {
        this.rebuild();
        this.refreshNpcs();
        this.refreshParty();
      },
      fadeOut: (ms) => ui.fade(true, ms ?? 300),
      fadeIn: (ms) => ui.fade(false, ms ?? 300),
      wait: (ms) => this.anim.wait(ms),
      music: (n) => playMusic(n),
      sfx: (n) => sfx(n as Parameters<typeof sfx>[0]),
      toast: (s) => ui.toast(s),
      // a warp ends the script (as in the original): what comes next is the `then` script or the new map's arrival
      warp: async (m, x, y, d, then) => {
        await this.warp(m, x, y, d ?? 'down', then);
        return new Promise(() => {});
      },
      face: (id, d) => {
        const w = id === 'player' ? this.player : this.npcs.find((n) => n.def.id === id);
        if (w) w.dir = d;
      },
      walk: async (id, steps) => {
        const n = this.npcs.find((q) => q.def.id === id);
        if (!n) return;
        for (const d of steps) {
          n.dir = d;
          n.x += DIRS[d][0];
          n.y += DIRS[d][1];
          await this.step(n);
        }
      },
      shake: () => this.stage.shake(0.16, 420),
      flash: (c = 0xffffff) => ui.flash(c, 420),
      ending: async () => {
        await ui.fade(true, 1200);
        this.keep(); // closing the app during the credits doesn't undo the ending
        this.onEnding();
      },
    };
  }

  // ------------------------------------------------------------------ battles and the menu

  async battle(troop: string, o: Parameters<Ctx['battle']>[1] = {}): Promise<Result> {
    const { loseOk } = o;
    this.busy = true;
    sfx('encounter');
    this.ui.flash(0xffffff, 130);
    setTimeout(() => this.ui.flash(0xffffff, 160), 150);
    const s = this.stage;
    const soft = s.soft;
    const spin = Math.random() < 0.5 ? 1 : -1;
    void this.anim.run(520, (k) => {
      this.cam.zoom = 1 - 0.5 * k * k;
      s.yaw = spin * 0.35 * k * k;
      s.soft = soft * (1 - 0.8 * k);
    }, inOut);
    await this.anim.wait(330);
    await this.ui.fade(true, 200);
    this.active = false;
    this.showHud(false);
    const p = this.player;
    const zone = this.map.zones?.find((z) => z.battleBg && p.x >= z.x0 && p.x <= z.x1 && p.y >= z.y0 && p.y <= z.y1);
    this.hide(true);
    this.cam.zoom = 1;
    s.yaw = 0;
    s.soft = soft;
    const r = await this.onBattle({ troop, bg: o.at ? MAPS[o.at].battleBg : (zone?.battleBg ?? this.map.battleBg), ...o });
    if (r === 'lose' && !loseOk) return r;
    this.hide(false);
    this.active = true;
    this.busy = false;
    s.emitters = this.dio.emitters;
    s.setMood(this.dio.mood);
    this.makeCamera();
    this.refreshParty();
    this.snapCam();
    s.settle();
    playMusic(nightMusic(game(), this.map));
    void this.ui.fade(false, 320);
    return r;
  }

  private makeCamera() {
    const m = this.map;
    const s = this.stage;
    s.pitch = m.kind === 'world' ? 0.62 : m.kind === 'interior' ? 0.78 : m.kind === 'town' ? 0.68 : 0.8;
    s.sharp = m.kind === 'world' ? 3.4 : 3.6;
    s.soft = m.kind === 'world' ? 9 : 12;
    s.shadowSpan = m.kind === 'world' ? 12 : 13;
    s.blur = 1;
    s.skyBlur = m.kind === 'world' ? 0 : 1;
    s.yaw = 0;
    U.uFadeR.value = m.kind === 'world' ? 1.1 : 1.5;
  }

  /** Puts the whole map out of sight during a battle. */
  private hide(on: boolean) {
    this.dio.group.visible = !on;
    this.marker.visible = false;
    for (const w of [this.player, ...this.followers, ...this.npcs]) w.spr.visible = !on;
    for (const c of this.chests.values()) c.group.visible = !on;
    if (this.ship) this.ship.visible = !on;
    if (!on) this.refreshNpcs();
  }

  async openMenu() {
    if (!this.active || this.busy || this.ui.busy) return;
    this.stopWalk();
    this.wantMenu = this.player.moving;
    if (this.wantMenu) return;
    this.busy = true;
    let went: Awaited<ReturnType<typeof openFieldMenu>> = {};
    try {
      went = await this.withoutHud(() => openFieldMenu(this.ui, this.map.name));
    } finally {
      this.busy = false;
      this.refreshParty();
    }
    const { warp, title } = went;
    if (warp) return this.warp(warp.to, warp.x, warp.y, warp.dir);
    this.keep();
    if (title) {
      this.busy = true;
      this.onTitle();
    }
  }

  /** test hook */
  get at() {
    return { x: this.player.x, y: this.player.y, map: this.map.id, moving: this.player.moving, busy: this.busy };
  }
}
