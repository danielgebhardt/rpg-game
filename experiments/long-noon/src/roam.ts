/**
 * Walking about in HD-2D: the rules of src/noon/scenes/RoamScene.ts (tap to walk, thumb stick, foes out in the open that
 * give chase, levers, shadow bridges) driving lit 3D dioramas. Battles, story and menus live elsewhere.
 */
import * as THREE from 'three';
import { playMusic, sfx, unlockAudio } from '../../hd2d/core/game/audio';
import { setGame, settings, updateSettings } from '../../hd2d/core/game/session';
import type { GameState } from '../../hd2d/core/game/state';
import { findPath } from '../../hd2d/core/world/path';
import { Anim, inOut, linear, outQuad } from '../../hd2d/src/anim';
import { pool } from '../../hd2d/src/gfx/air';
import { discard, type Diorama } from '../../hd2d/src/gfx/diorama';
import { clamp, lerp } from '../../hd2d/src/gfx/noise';
import { U } from '../../hd2d/src/gfx/patch';
import { Sprite3D } from '../../hd2d/src/gfx/sprite';
import type { Stage } from '../../hd2d/src/gfx/stage';
import { Joystick } from '../../hd2d/src/ui/hud';
import { Minimap, type MapMark } from '../../hd2d/src/ui/minimap';
import type { UI } from '../../hd2d/src/ui/ui';
import type { Dir } from '../../../src/data/maps';
import { FOES, TROOPS } from '../../../src/noon/data/foes';
import type { FoeSpot, NoonMap } from '../../../src/noon/data/maps';
import { NOON_MAPS } from '../../../src/noon/data/world';
import { outclassed, pay, playScene, takeChest } from '../../../src/noon/playing';
import { startBattle } from '../../../src/noon/rules/battle';
import { has, set } from '../../../src/noon/rules/state';
import { autosaveNews } from '../../../src/noon/save';
import { noon, remember } from '../../../src/noon/session';
import type { Ctx } from '../../../src/noon/story/ctx';
import { boardCalls, boardsOf } from '../../../src/noon/story/boards';
import { SCRIPTS } from '../../../src/noon/story/scripts';
import { talksFor } from '../../../src/noon/story/talks';
import { foeSheet, person, WALK } from './cast';
import { makeChest, OPEN, type Chest } from './chest';
import type { DialReq, Result } from './dial';
import { moodOf } from './moods';
import { scene, spans, type Ground } from './places';
import { Hud } from './ui/hud';
import { campMenu, fieldMenu, shop } from './ui/menus';
import { rollCredits } from './ui/credits';

const STEP = 175;
const D: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const DIRS = Object.keys(D) as Dir[];
const CYCLE = [2, 3, 4, 5];
type P = { x: number; y: number };

interface Walker extends P {
  spr: Sprite3D;
  /** where it is drawn, in tiles */
  px: number;
  py: number;
  dir: Dir;
  /** distance walked, for the feet */
  gait: number;
  moving: boolean;
  lag: number;
  foe?: boolean;
  /** hangs in the air */
  lofty?: boolean;
  /** how far off the ground */
  air?: number;
  scale: number;
}
interface Person extends Walker { def: NoonMap['npcs'][number]; home: P; next: number }
interface Beast extends Walker { spot: FoeSpot; next: number; chasing: boolean; stunned: number; gone: boolean }

export class Roam {
  anim = new Anim();
  map!: NoonMap;
  dio!: Diorama;
  me!: Walker;
  private band: Walker[] = [];
  private trail: (P & { dir: Dir })[] = [];
  people: Person[] = [];
  beasts: Beast[] = [];
  private chests = new Map<string, Chest>();
  private span?: THREE.Group;
  path: P[] = [];
  goal: P | null = null;
  /** where the last tap was meant to lead: a place, or somebody who may walk off meanwhile */
  private aim: (P & { who?: Person; tries: number }) | null = null;
  busy = false;
  active = false;
  private keys = new Set<string>();
  private joy: { id: number; ox: number; oy: number; on: boolean; dir: Dir | null } | null = null;
  private joyUi: Joystick;
  private marker: THREE.Mesh;
  hud: Hud;
  mini: Minimap;
  private hudOff = 0;
  private builtFor = '';
  private cam = { x: 0, z: 0, zoom: 1 };
  /** counts maps entered: a script begun on another map no longer decides who may move */
  private visit = 0;

  constructor(public stage: Stage, public ui: UI, private onBattle: (b: DialReq) => Promise<Result>, private onLost: () => void, private onTitle: () => void) {
    this.joyUi = new Joystick(ui);
    this.hud = new Hud(ui, () => void this.menu());
    this.mini = new Minimap(ui);
    this.marker = pool(0, 0, 0, 1.5, 1.2, 0xffe8a0, 1.1);
    this.marker.visible = false;
    stage.scene.add(this.marker);
    this.input();
    document.addEventListener('visibilitychange', () => document.hidden && this.free() && !this.me.moving && this.keepGame());
  }

  // ------------------------------------------------------------------ entering a map

  /** Sets up the map the save says the party is on. */
  async enter() {
    const st = noon();
    this.active = true;
    this.visit++;
    Object.assign(this, { busy: false, path: [], goal: null, aim: null, joy: null, hudOff: 0, trail: [] });
    this.joyUi.hide();
    this.map = NOON_MAPS[st.map];
    this.clear();
    this.anim.clear();
    // the corner map keeps what has been seen in "the" game's save: let that be this one's
    setGame({ seen: (st.seen ??= {}) } as unknown as GameState);
    this.makeScene();
    for (const def of this.map.npcs) this.people.push({ ...this.walker(person(def.look), def.x, def.y, def.dir ?? 'down'), def, home: { x: def.x, y: def.y }, next: 1000 + Math.random() * 2500 });
    for (const spot of this.map.foes ?? []) this.beasts.push(this.beast(spot));
    for (const c of this.map.chests) {
      const q = makeChest(has(st, `chest:${c.id}`));
      q.group.position.set(c.x + 0.5, this.dio.height(c.x + 0.5, c.y + 0.5), c.y + 0.5);
      this.stage.scene.add(q.group);
      this.chests.set(c.id, q);
    }
    this.headStart();
    this.me = this.walker(person(st.party[0].id), st.x, st.y, st.dir);
    this.refresh();
    this.snapCam();
    this.stage.settle();
    playMusic(this.map.music);
    const first = !has(st, 'started');
    if (!first) {
      this.keepGame();
      void this.ui.fade(false, 420);
      this.ui.place(this.map.name.split(':')[0]);
    }
    const script = st.then ?? (first ? 'intro' : this.map.arrive?.find((a) => (!a.unless || !has(st, a.unless)) && (!a.if || has(st, a.if)))?.script);
    if (script) void this.run(script);
  }

  /** Just arrived: foes near the way in give the party a moment before they move. */
  private headStart() {
    for (const b of this.beasts) b.stunned = Math.max(b.stunned, this.anim.now + 1000);
  }

  leaveStage() {
    this.active = false;
    this.anim.clear();
    this.hud.setShown(false);
    this.hud.update();
    this.mini.setShown(false);
    this.dio?.dispose();
    if (this.span) discard(this.span);
    this.clear();
  }

  private clear() {
    for (const w of [this.me, ...this.band, ...this.people, ...this.beasts]) w?.spr.dispose();
    for (const c of this.chests.values()) discard(c.group);
    this.chests.clear();
    this.band = [];
    this.people = [];
    this.beasts = [];
    this.marker.visible = false;
  }

  private flagKey() {
    const st = noon();
    // lamps that are lit at dusk
    const hours = this.map.skin === 'dusk' ? ['hr_evening', 'hr_night'] : [];
    return [this.map.id, ...hours, ...(this.map.gates ?? []).map((g) => g.flag), ...(this.map.levers ?? []).map((l) => l.flag), ...(this.map.objects ?? []).map((o) => o.emptyIf ?? '')].map((f, i) => (i ? (f && has(st, f) ? 1 : 0) : f)).join('');
  }

  private makeScene() {
    const old = this.dio;
    const st = noon();
    this.dio = scene(this.map, st.flags);
    this.builtFor = this.flagKey();
    for (const b of boardsOf(this.map)) this.dio.boards.push({ ...b, ...this.dio.call(b.x, b.y, 2.1) });
    this.stage.scene.add(this.dio.group);
    old?.dispose();
    if (this.span) discard(this.span);
    this.span = spans(this.map, this.dio);
    if (this.span) this.stage.scene.add(this.span);
    this.mini.enter(this.map as never, this.dio.cells);
    this.stage.emitters = this.dio.emitters;
    this.light();
    this.makeCamera();
  }

  private light() {
    this.dio.mood = moodOf(this.map, noon().flags);
    this.stage.setMood(this.dio.mood);
  }

  // ------------------------------------------------------------------ figures

  private walker(sheet: ReturnType<typeof person>, x: number, y: number, dir: Dir, o: { foe?: boolean; lofty?: boolean; scale?: number } = {}): Walker {
    const spr = new Sprite3D(sheet, { blob: o.foe ? (sheet.fw / sheet.ppu) * 0.9 : 0.95, self: o.foe ? 0.2 : 0.17 });
    if (o.foe && sheet.glow) spr.mat.emissiveIntensity = 0.5;
    this.stage.scene.add(spr);
    const w: Walker = { spr, x, y, px: x, py: y, dir, gait: 0, moving: false, lag: Math.random() * 9, foe: o.foe, lofty: o.lofty, scale: o.scale ?? 1 };
    this.place(w);
    return w;
  }

  private beast(spot: FoeSpot): Beast {
    const id = TROOPS[spot.troop][0];
    const sheet = foeSheet(id, true);
    // those that roam are about as big as the party; those that wait to be met stand three tiles wide
    const w = sheet.fw / sheet.ppu;
    const h = sheet.fh / sheet.ppu;
    const scale = Math.min(spot.still ? 3.1 / w : 1.5 / w, (spot.still ? 3.6 : 1.7) / h);
    return { ...this.walker(sheet, spot.x, spot.y, 'down', { foe: true, lofty: !!FOES[id].lofty, scale }), spot, next: 600 + Math.random() * 1200, chasing: false, stunned: 0, gone: false };
  }

  private place(w: Walker) {
    const x = w.px + 0.5;
    // feet a little below the middle of the tile, so people overlap what is behind them
    const z = w.py + 0.68;
    w.spr.position.set(x, this.dio.height(x, z) + (w.air ?? 0), z);
    if (w.foe) {
      const t = this.anim.now;
      const k = 1 + Math.sin(t / 480 + w.lag) * 0.02;
      const hop = w.moving ? Math.abs(Math.sin(w.gait * Math.PI)) * 0.14 : 0;
      w.spr.position.y += w.lofty ? 0.35 + Math.sin(t / 700 + w.lag) * 0.1 : hop;
      w.spr.scale.set(w.scale * (2 - k), w.scale * k, w.scale);
      w.spr.setFrame(0, w.dir === 'left');
      return;
    }
    const idle = Math.floor(this.anim.now / 560 + w.lag) % 2;
    w.spr.setFrame(WALK[w.dir] + (w.moving ? CYCLE[Math.floor(w.gait * 2 + 0.5) % 4] : idle), w.dir === 'left');
  }

  private async slide(w: Walker, ms: number) {
    const [x0, y0, g0] = [w.px, w.py, w.gait];
    w.moving = true;
    await this.anim.run(ms, (k) => {
      w.px = lerp(x0, w.x, k);
      w.py = lerp(y0, w.y, k);
      w.gait = g0 + k;
    }, linear);
    w.moving = false;
  }

  /** Redraws whatever flags may have changed: gates, people, foes, the light, the party. */
  refresh() {
    const st = noon();
    if (this.builtFor !== this.flagKey()) this.makeScene();
    else this.light();
    const on = (o: { showIf?: string; hideIf?: string }) => (!o.showIf || has(st, o.showIf)) && (!o.hideIf || !has(st, o.hideIf));
    const talk = talksFor(st).length > 0;
    for (const f of this.dio.fires) f.o.visible = talk;
    for (const b of this.dio.boards) b.o.visible = boardCalls(st, b.board);
    for (const n of this.people) n.spr.visible = on(n.def);
    for (const b of this.beasts) b.spr.visible = on(b.spot) && !b.gone;
    this.me.spr.setSheet(person(st.party[0].id), 0.95);
    const want = st.party.slice(1);
    while (this.band.length > want.length) this.band.pop()!.spr.dispose();
    want.forEach((h, i) => {
      const at = this.trail[i] ?? this.me;
      if (!this.band[i]) this.band[i] = this.walker(person(h.id), at.x, at.y, at.dir);
      else this.band[i].spr.setSheet(person(h.id), 0.95);
      Object.assign(this.band[i], { x: at.x, y: at.y, dir: at.dir, px: at.x, py: at.y });
    });
    this.hideStacked();
  }

  /** Followers still standing on the leader's tile stay out of sight. */
  private hideStacked() {
    const near = (a: Walker, b: Walker) => Math.abs(a.px - b.px) + Math.abs(a.py - b.py) < 0.35;
    this.band.forEach((f, i) => (f.spr.visible = !near(f, this.me) && !this.band.slice(0, i).some((q) => near(f, q))));
  }

  // ------------------------------------------------------------------ what is where

  private cell = (x: number, y: number) => this.dio.cells[y]?.[x];
  private personAt = (x: number, y: number) => this.people.find((n) => n.spr.visible && n.x === x && n.y === y);
  private beastAt = (x: number, y: number) => this.beasts.find((b) => b.spr.visible && b.x === x && b.y === y);
  /** A still foe takes up the tiles either side of it too. */
  private stillAt = (x: number, y: number) => this.beasts.find((b) => b.spot.still && b.spr.visible && Math.abs(b.x - x) <= 1 && (b.y === y || b.y - 1 === y));
  private thingAt = (x: number, y: number) => this.map.objects?.find((o) => o.x === x && o.y === y && !(o.emptyIf && has(noon(), o.emptyIf)));
  private leverAt = (x: number, y: number) => this.map.levers?.find((l) => l.x === x && l.y === y);
  private rideAt = (x: number, y: number) => this.map.rides?.find((r) => r.x === x && r.y === y);
  private chestAt = (x: number, y: number) => this.map.chests.find((c) => c.x === x && c.y === y);
  private warpAt = (x: number, y: number) => this.map.warps.find((w) => w.x === x && w.y === y && (!w.showIf || has(noon(), w.showIf)));
  private open = (x: number, y: number) => {
    const c = this.cell(x, y);
    return !!c && !c.solid && !this.chestAt(x, y) && !this.thingAt(x, y) && !this.stillAt(x, y);
  };
  private walkable = (x: number, y: number) => this.open(x, y) && !this.personAt(x, y);
  private crowd = (x: number, y: number) => [this.me, ...this.band].some((w) => w.x === x && w.y === y);
  private usable = (x: number, y: number) => !!(this.personAt(x, y) || this.stillAt(x, y) || this.chestAt(x, y) || this.thingAt(x, y) || this.leverAt(x, y) || this.rideAt(x, y) || this.dio.signs.has(`${x},${y}`));

  // ------------------------------------------------------------------ input

  private free = () => this.active && !this.ui.busy && !this.busy;

  private stop() {
    this.path = [];
    this.goal = null;
    this.aim = null;
    this.marker.visible = false;
  }

  private input() {
    const el = this.stage.renderer.domElement;
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      unlockAudio();
      this.keys.add(e.key.toLowerCase());
      if (!this.free() || e.repeat) return;
      if (['z', 'Z', 'Enter', ' '].includes(e.key)) void this.interact();
      if (['x', 'escape', 'm'].includes(e.key.toLowerCase())) void this.menu();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
    const fingers = new Map<number, [number, number]>();
    let pinch: { d: number; view: number } | null = null;
    const spread = () => {
      const [a, b] = [...fingers.values()];
      return Math.max(40, Math.hypot(a[0] - b[0], a[1] - b[1]));
    };
    const view = (v: number) => updateSettings({ view: Math.round(clamp(v, 0.75, 1.6) * 100) / 100 });
    el.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      unlockAudio();
      if (!this.free()) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      el.setPointerCapture?.(e.pointerId);
      if (fingers.size === 2) {
        // a second finger: pinch the view instead of walking
        this.joy = null;
        this.joyUi.hide();
        this.stop();
        pinch = { d: spread(), view: settings().view ?? 1 };
      } else if (!pinch) this.joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, on: false, dir: null };
    });
    el.addEventListener('pointermove', (e) => {
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch) {
        if (fingers.size === 2) view((pinch.view * pinch.d) / spread());
        return;
      }
      const j = this.joy;
      if (!j || e.pointerId !== j.id) return;
      const dx = e.clientX - j.ox;
      const dy = e.clientY - j.oy;
      const d = Math.hypot(dx, dy);
      if (!j.on && d > 16) {
        j.on = true;
        this.stop();
        this.joyUi.show(j.ox, j.oy);
      }
      if (!j.on) return;
      this.joyUi.move(e.clientX, e.clientY);
      j.dir = d < 12 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    });
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      const pinched = !!pinch;
      if (!fingers.size) pinch = null;
      const j = this.joy;
      if (!j || e.pointerId !== j.id) return;
      this.joy = null;
      this.joyUi.hide();
      if (pinched || j.on || e.type === 'pointercancel' || !this.free()) return;
      this.tapScreen(e.clientX, e.clientY);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => this.active && view((settings().view ?? 1) * (1 + Math.sign(e.deltaY) * 0.06)), { passive: true });
  }

  /** A tap picks the person, foe or chest it lands on (they stand up from their tile), otherwise the ground there. */
  private tapScreen(cx: number, cy: number) {
    let best: P | null = null;
    let bz = -1e9;
    const test = (at: THREE.Vector3, w: number, tall: number, tile: P) => {
      const a = this.stage.project(at.x, at.y, at.z);
      const b = this.stage.project(at.x, at.y + tall, at.z);
      const r = this.stage.project(at.x + w / 2, at.y, at.z);
      if (Math.abs(cx - a.x) >= Math.abs(r.x - a.x) + 6 || cy >= a.y + 6 || cy <= b.y - 4 || at.z <= bz) return;
      bz = at.z;
      best = { x: tile.x, y: tile.y };
    };
    for (const n of this.people) if (n.spr.visible) test(n.spr.position, 0.7, 1.7, n);
    for (const b of this.beasts) if (b.spr.visible) test(b.spr.position, (b.spr.sheet.fw / b.spr.sheet.ppu) * b.scale * 0.8, (b.spr.sheet.fh / b.spr.sheet.ppu) * b.scale * 1.1, b);
    for (const c of this.map.chests) test(new THREE.Vector3(c.x + 0.5, 0, c.y + 0.7), 0.8, 0.6, c);
    if (!best) {
      const p = this.stage.pick(cx, cy, 0);
      best = { x: Math.floor(p.x), y: Math.floor(p.z) };
    }
    this.tap(best.x, best.y);
  }

  tap(tx: number, ty: number) {
    this.aim = null;
    if (this.plan(tx, ty)) this.aim = { x: tx, y: ty, who: this.personAt(tx, ty), tries: 0 };
  }
  /** Someone is in the way, or whoever was tapped has walked off: find another way there. */
  private again(): boolean {
    const a = this.aim;
    if (!a || a.tries++ > 12) return false;
    if (a.who) Object.assign(a, { x: a.who.x, y: a.who.y });
    return this.plan(a.x, a.y);
  }

  /** Sets off toward a tile. False when there is no way, or nothing to walk. */
  private plan(tx: number, ty: number): boolean {
    const me = this.me;
    if (tx === me.x && ty === me.y) {
      void this.interact();
      return false;
    }
    const use = this.usable(tx, ty);
    const wall = (d: Dir) => this.cell(tx + D[d][0], ty + D[d][1])?.obj === 'counter';
    let goals: P[] = [{ x: tx, y: ty }];
    if (use || !this.walkable(tx, ty)) {
      // up to whatever was tapped; across the counter for a shopkeeper; any side of a big foe
      const still = this.stillAt(tx, ty);
      const round = still ? [-1, 0, 1].flatMap((i) => [{ x: still.x + i, y: still.y + 1 }, { x: still.x + i, y: still.y - 2 }]).concat([{ x: still.x - 2, y: still.y }, { x: still.x + 2, y: still.y }]) : DIRS.map((d) => ({ x: tx + D[d][0], y: ty + D[d][1] }));
      goals = [...round, ...DIRS.filter(wall).map((d) => ({ x: tx + D[d][0] * 2, y: ty + D[d][1] * 2 }))].filter((g) => this.walkable(g.x, g.y) || (g.x === me.x && g.y === me.y));
    }
    let best: P[] | null = null;
    const around = (x: number, y: number) => this.walkable(x, y) && ((x === tx && y === ty) || !this.warpAt(x, y));
    // people who wander can be squeezed past, but only when there is no way round them
    const past = (x: number, y: number) => this.walkable(x, y) || (!!this.personAt(x, y)?.def.wander && this.open(x, y));
    for (const ok of [around, this.walkable, past]) {
      for (const g of goals) {
        const p = findPath(me, g, ok, this.map.rows[0].length, this.map.rows.length, 6000);
        if (p && (!best || p.length < best.length)) best = p;
      }
      if (best) break;
    }
    if (!best) {
      sfx('bump');
      return false;
    }
    this.path = best;
    this.goal = use ? { x: tx, y: ty } : null;
    const end = best.at(-1) ?? me;
    this.marker.position.set(end.x + 0.5, this.dio.height(end.x + 0.5, end.y + 0.5) + 0.06, end.y + 0.6);
    this.marker.visible = best.length > 0;
    return true;
  }

  private toward(x: number, y: number): Dir {
    const dx = x - this.me.x;
    const dy = y - this.me.y;
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }

  // ------------------------------------------------------------------ camera

  private get inside() {
    return this.map.kind === 'interior' && !this.map.sea;
  }
  private viewW() {
    const k = this.map.kind === 'town' || this.map.sea ? 1.07 : this.inside ? 0.94 : 1.22;
    return (this.stage.cssW / this.stage.cssH < 0.75 ? 9.6 : 15) * k * (settings().view ?? 1);
  }
  private camGoal() {
    const W = this.map.rows[0].length;
    const H = this.map.rows.length;
    const p = this.me;
    // keep small rooms centred, and don't show too much beyond the sides of a map
    const half = this.viewW() / 2;
    const pad = 1.5;
    return { x: W + pad * 2 <= half * 2 ? W / 2 : clamp(p.px + 0.5, half - pad, W - half + pad), z: this.inside && H < 13 ? lerp(H / 2 + 0.5, p.py + 0.5, 0.25) : p.py + 0.5 };
  }
  private snapCam() {
    Object.assign(this.cam, this.camGoal());
    this.syncCam();
  }
  private syncCam() {
    const s = this.stage;
    const port = s.cssW / s.cssH < 0.75;
    const v = settings().view ?? 1;
    s.camera.fov = port ? 46 : 32;
    const tan = Math.tan((s.camera.fov * Math.PI) / 360);
    s.dist = Math.min((this.viewW() / 2 / (tan * s.camera.aspect)) * this.cam.zoom, 44);
    const far = Math.max(1, v * (this.map.kind === 'town' ? 1.05 : this.inside ? 1 : 1.12));
    s.sharp = 3.6 * far;
    s.shadowSpan = 13 * far;
    s.camera.updateProjectionMatrix();
    s.target.set(this.cam.x, 0.5, this.cam.z);
    s.lift = port ? 0.7 : 0.4;
    U.uFocus.value.set(this.me.px + 0.5, 0.9, this.me.py + 0.6);
    s.lamp.position.set(this.me.px + 0.85, 3.1, this.me.py + 1.7);
    s.lamp.distance = 13 * Math.max(1, v);
  }
  private makeCamera() {
    const s = this.stage;
    s.pitch = this.inside ? 0.78 : this.map.kind === 'town' || this.map.sea ? 0.68 : 0.8;
    s.soft = 12;
    s.blur = 1;
    s.yaw = 0;
    U.uFadeR.value = 1.5;
  }

  // ------------------------------------------------------------------ every frame

  update(dt: number) {
    this.anim.tick(dt * 1000);
    const g = this.camGoal();
    const k = 1 - Math.exp(-dt * 9);
    this.cam.x = lerp(this.cam.x, g.x, k);
    this.cam.z = lerp(this.cam.z, g.z, k);
    this.syncCam();
    this.dio.tick(this.anim.now / 1000);
    if (this.free()) {
      this.wander();
      this.prowl();
    }
    for (const w of [this.me, ...this.band, ...this.people, ...this.beasts]) if (w.spr.visible || w === this.me || !('def' in w || 'spot' in w)) this.place(w);
    this.hideStacked();
    const shown = !this.hudOff;
    this.hud.setShown(shown);
    this.hud.update();
    this.mini.setShown(shown && settings().minimap !== false);
    this.mini.update(this.me.px, this.me.py, this.me.dir, () => this.marks(), this.anim.now);
    if (this.free() && !this.me.moving) this.walk();
  }

  private walk() {
    const key = (...n: string[]) => n.some((x) => this.keys.has(x));
    let dir: Dir | null = this.joy?.on ? this.joy.dir : null;
    if (key('arrowup', 'w')) dir = 'up';
    else if (key('arrowdown', 's')) dir = 'down';
    else if (key('arrowleft', 'a')) dir = 'left';
    else if (key('arrowright', 'd')) dir = 'right';
    if (dir) {
      this.stop();
      this.step(dir);
    } else if (this.path.length) {
      const who = this.aim?.who;
      if (who && (who.x !== this.aim!.x || who.y !== this.aim!.y) && !this.again()) return this.stop();
      const n = this.path[0];
      if (!n) return;
      const block = this.personAt(n.x, n.y);
      if (block?.moving) return;
      if (block && !this.again()) return this.stop();
      const next = this.path.shift();
      if (!next) return;
      const still = this.personAt(next.x, next.y);
      if (still) this.swap(still);
      if (!this.step(this.toward(next.x, next.y))) this.stop();
      if (!this.path.length) this.marker.visible = false;
    } else if (this.goal) {
      const who = this.aim?.who;
      if (who?.moving) return;
      if (who && (who.x !== this.aim!.x || who.y !== this.aim!.y) && this.again()) return;
      const to = this.goal;
      this.goal = null;
      this.me.dir = this.toward(to.x, to.y);
      void this.interact();
    }
  }

  /** What the corner map points out. */
  private marks(): MapMark[] {
    const st = noon();
    const out: MapMark[] = this.map.warps.filter((w) => !w.showIf || has(st, w.showIf)).map((w) => ({ x: w.x, y: w.y, kind: 'exit' }));
    for (const e of this.dio.exits) out.push({ ...e.cells[e.cells.length >> 1], kind: 'exit' });
    // fires always, boards while something waits there
    for (const o of this.map.objects ?? []) if (o.script === 'campfire') out.push({ x: o.x, y: o.y, kind: 'fire' });
    for (const b of boardsOf(this.map)) if (boardCalls(st, b.board)) out.push({ x: b.x, y: b.y, kind: 'board' });
    // a town keeps its hidden chests to itself
    if (this.map.kind !== 'town' || this.map.wild) for (const c of this.map.chests) if (!has(st, `chest:${c.id}`)) out.push({ x: c.x, y: c.y, kind: 'chest' });
    for (const n of this.people) if (n.spr.visible) out.push({ x: n.x, y: n.y, kind: 'person' });
    for (const b of this.beasts) if (b.spr.visible) out.push({ x: b.x, y: b.y, kind: 'foe' });
    return out;
  }

  /** Changes places with somebody who stands in the only way through. */
  private swap(n: Person) {
    n.dir = this.toward(n.x, n.y);
    n.x = this.me.x;
    n.y = this.me.y;
    void this.slide(n, STEP);
  }

  private step(dir: Dir): boolean {
    const me = this.me;
    me.dir = dir;
    const x = me.x + D[dir][0];
    const y = me.y + D[dir][1];
    const b = this.beastAt(x, y);
    if (b && !b.spot.still) {
      void this.meet(b, !b.chasing);
      return true;
    }
    if (!this.walkable(x, y)) return false;
    this.trail.unshift({ x: me.x, y: me.y, dir });
    this.trail.length = Math.min(4, this.trail.length);
    me.x = x;
    me.y = y;
    const visit = this.visit;
    void this.slide(me, STEP).then(() => {
      if (visit !== this.visit) return;
      Object.assign(noon(), { x: me.x, y: me.y, dir: me.dir });
      void this.arrived();
    });
    this.band.forEach((w, i) => {
      const t = this.trail[i];
      if (!t || (t.x === w.x && t.y === w.y)) return;
      w.dir = t.x > w.x ? 'right' : t.x < w.x ? 'left' : t.y > w.y ? 'down' : 'up';
      w.x = t.x;
      w.y = t.y;
      void this.slide(w, STEP);
    });
    return true;
  }

  private async arrived() {
    const st = noon();
    const { x, y, dir } = this.me;
    const w = this.warpAt(x, y);
    const out = this.map.rows[y][x] === 'X' && this.map.exit;
    if (w || out) {
      this.stop();
      sfx('door');
      return w ? this.warp(w.to, w.tx, w.ty, w.dir ?? dir) : this.warp(this.map.exit!.to, this.map.exit!.tx, this.map.exit!.ty, 'down');
    }
    const t = this.map.triggers.find((q) => q.x === x && q.y === y && (!q.unless || !has(st, q.unless)) && (!q.if || has(st, q.if)));
    if (t) {
      this.stop();
      // Try again puts the party back on the tile it came from
      await this.run(t.script, this.trail[0]);
    }
  }

  private wander() {
    const now = this.anim.now;
    for (const n of this.people) {
      if (!n.def.wander || !n.spr.visible || n.moving || now < n.next) continue;
      n.next = now + 1400 + Math.random() * 2600;
      n.dir = DIRS[Math.floor(Math.random() * 4)];
      const x = n.x + D[n.dir][0];
      const y = n.y + D[n.dir][1];
      if (Math.abs(x - n.home.x) > 2 || Math.abs(y - n.home.y) > 2 || !this.walkable(x, y) || this.crowd(x, y) || this.path.some((p) => p.x === x && p.y === y)) continue;
      n.x = x;
      n.y = y;
      void this.slide(n, STEP * 1.5);
    }
  }

  /** Foes: wander near home, turn and chase when they see the party, give up when it gets away. */
  private prowl() {
    if ((window as unknown as { __noEnc?: boolean }).__noEnc) return;
    const now = this.anim.now;
    for (const b of this.beasts) {
      if (b.spot.still || !b.spr.visible || b.moving || now < b.next || now < b.stunned) continue;
      const dx = this.me.x - b.x;
      const dy = this.me.y - b.y;
      const far = Math.abs(dx) + Math.abs(dy);
      const facing = D[b.dir][0] * dx + D[b.dir][1] * dy > 0;
      const sees = !outclassed(b.spot.troop) && (b.chasing ? far <= 6 : far <= 4 && (facing || far <= 1));
      const was = b.chasing;
      b.chasing = sees;
      if (sees && !was) {
        // a moment to see it coming
        this.exclaim(b);
        b.next = now + 420;
        continue;
      }
      let tries: Dir[];
      if (sees) {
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
        if (x === this.me.x && y === this.me.y) {
          if (this.me.moving) break;
          if (sees) void this.meet(b, false);
          return;
        }
        const roam = (b.spot.roam ?? 2) + (sees ? 4 : 0);
        if (Math.abs(x - b.spot.x) > roam || Math.abs(y - b.spot.y) > roam) continue;
        // never onto a door, a shadow that may vanish, or each other
        if (!this.walkable(x, y) || this.beastAt(x, y) || this.warpAt(x, y) || this.map.gates?.some((g) => g.x === x && g.y === y) || this.map.rows[y][x] === 'X') continue;
        b.x = x;
        b.y = y;
        void this.slide(b, sees ? 260 : 390);
        break;
      }
    }
  }

  private exclaim(b: Beast) {
    sfx('cursor');
    const e = document.createElement('div');
    e.className = 'exclaim';
    e.textContent = '!';
    this.ui.root.prepend(e);
    void this.anim.run(620, () => {
      const p = this.stage.project(b.spr.position.x, b.spr.position.y + (b.spr.sheet.fh / b.spr.sheet.ppu) * b.scale * 1.25, b.spr.position.z);
      e.style.transform = `translate(${p.x}px, ${p.y}px)`;
    }).then(() => e.remove());
  }

  /** The party and a foe touch. `edge`: it hadn't noticed. */
  private async meet(b: Beast, edge: boolean) {
    if (this.busy) return;
    this.stop();
    this.busy = true;
    try {
      if (outclassed(b.spot.troop)) {
        // far beneath the party: over before it starts, and it still pays
        b.gone = true;
        sfx('hit');
        void this.anim.run(300, (k) => {
          b.spr.alpha(1 - k);
          b.spr.flash(0xffffff, 0.8 * (1 - k));
          b.py -= 0.02;
        }).then(() => (b.spr.visible = false));
        const r = pay(startBattle(noon(), b.spot.troop));
        this.ui.toast([`${r.xp} XP  ${r.gold} gold`, ...r.lines].join('\n'));
        await this.anim.wait(310);
        await this.beaten(b);
        return;
      }
      remember();
      const r = await this.fight(b.spot.troop, { edge });
      if (r === 'win') {
        b.gone = true;
        await this.beaten(b);
      } else if (r === 'escape') {
        b.stunned = this.anim.now + 4000;
        b.chasing = false;
      }
    } finally {
      this.busy = false;
    }
  }

  private async beaten(b: Beast) {
    if (b.spot.flag) set(noon(), b.spot.flag);
    this.refresh();
    const then = b.spot.then;
    noon().then = then;
    this.keepGame();
    if (then) await this.play(then);
  }

  // ------------------------------------------------------------------ battles

  private ground(): Ground {
    const m = this.map;
    return { bg: m.night && this.me.x >= m.night.x ? 'night' : (m.bg ?? (m.sea ? 'sea' : m.kind === 'cave' || m.kind === 'tower' ? m.kind : 'coast')), skin: m.skin, theme: m.theme };
  }

  private async fight(troop: string, o: { edge?: boolean; music?: string } = {}): Promise<Result> {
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
    this.anim.clear();
    this.hud.setShown(false);
    this.hud.update();
    this.mini.setShown(false);
    this.hide(true);
    this.cam.zoom = 1;
    s.yaw = 0;
    s.soft = soft;
    const r = await this.onBattle({ state: noon(), troop, edge: o.edge, music: o.music, ground: this.ground(), mood: this.dio.mood, pay });
    if (r === 'lose') {
      this.onLost();
      // the story stops here
      return new Promise(() => {});
    }
    // a step cut short by the fight ends where it was going
    for (const w of [this.me, ...this.band, ...this.people, ...this.beasts]) Object.assign(w, { px: w.x, py: w.y, moving: false });
    this.hide(false);
    this.active = true;
    s.emitters = this.dio.emitters;
    this.refresh();
    this.makeCamera();
    this.snapCam();
    s.settle();
    playMusic(this.map.music);
    void this.ui.fade(false, 320);
    return r;
  }

  /** Puts the whole map out of sight during a battle. */
  private hide(on: boolean) {
    this.dio.group.visible = !on;
    if (this.span) this.span.visible = !on;
    this.marker.visible = false;
    for (const w of [this.me, ...this.band, ...this.people, ...this.beasts]) w.spr.visible = !on;
    for (const c of this.chests.values()) c.group.visible = !on;
  }

  // ------------------------------------------------------------------ doing things

  private async interact() {
    if (!this.free() || this.me.moving) return;
    const st = noon();
    const [dx, dy] = D[this.me.dir];
    let x = this.me.x + dx;
    let y = this.me.y + dy;
    if (this.cell(x, y)?.obj === 'counter') {
      x += dx;
      y += dy;
    }
    const n = this.personAt(x, y);
    if (n) {
      n.dir = ({ up: 'down', down: 'up', left: 'right', right: 'left' } as const)[this.me.dir];
      return this.run(n.def.talk);
    }
    const still = this.stillAt(x, y);
    if (still) return this.run(still.spot.still!);
    const chest = this.chestAt(x, y);
    if (chest) return this.openChest(chest);
    const lever = this.leverAt(x, y);
    if (lever) {
      set(st, lever.flag, !has(st, lever.flag));
      sfx('door');
      this.stage.shake(0.08, 180);
      this.refresh();
      return this.run('leverFirst');
    }
    const kite = this.rideAt(x, y);
    if (kite) return this.fly(kite);
    const sign = this.dio.signs.get(`${x},${y}`);
    if (sign) return this.tell(`The sign points ${{ up: 'north', down: 'south', left: 'west', right: 'east' }[sign.dir]}: ${NOON_MAPS[sign.to].name}.`);
    const o = this.thingAt(x, y);
    if (o) return this.run(o.script);
  }

  /** Holds on to a kite, and is let go of wherever the wind was going. */
  private async fly(kite: NonNullable<NoonMap['rides']>[number]) {
    const to = has(noon(), kite.flag) ? kite.on : kite.off;
    if (!to) return this.tell('The string goes tight, and hums. There is nothing but sky that way.');
    this.busy = true;
    const visit = this.visit;
    const me = this.me;
    const [x0, y0] = [me.px, me.py];
    me.dir = this.toward(to[0], to[1]);
    sfx('run');
    [me.x, me.y] = to;
    me.moving = true;
    await this.anim.run(900, (k) => {
      me.px = x0 + (to[0] - x0) * k;
      me.py = y0 + (to[1] - y0) * k;
      me.air = Math.sin(k * Math.PI) * 2.2;
      // the others hold on behind, out of sight
      for (const w of this.band) Object.assign(w, { px: me.px, py: me.py });
    });
    if (visit !== this.visit) return;
    me.moving = false;
    me.air = 0;
    this.trail.length = 0;
    for (const w of this.band) Object.assign(w, { x: me.x, y: me.y, px: me.x, py: me.y });
    Object.assign(noon(), { x: me.x, y: me.y, dir: me.dir });
    this.busy = false;
    this.headStart();
    this.keepGame();
    const b = this.beastAt(me.x, me.y);
    if (b && !b.spot.still) void this.meet(b, false);
  }

  private async openChest(chest: NoonMap['chests'][number]) {
    const found = takeChest(chest);
    if (!found) return this.tell('It\'s empty.');
    this.keepGame();
    sfx('chest');
    this.busy = true;
    const { lid } = this.chests.get(chest.id)!;
    const e = { x: chest.x + 0.5, y: 1, z: chest.y + 0.6, color: 0xffd070, power: 8, range: 5, w: 1 };
    this.dio.emitters.push(e);
    await this.anim.run(380, (k) => (lid.rotation.x = OPEN * k), outQuad);
    await this.tell(found);
    this.dio.emitters.splice(this.dio.emitters.indexOf(e), 1);
  }

  /** One line of text, holding everything else still. */
  private async tell(text: string) {
    this.busy = true;
    await this.ui.say(text);
    this.busy = false;
  }

  /** Autosave if there is anything new. Says so, once, when the device won't take it. */
  private keepGame() {
    if (autosaveNews(noon()) || this.warned) return;
    this.warned = true;
    this.ui.toast('Autosave failed: this device has no room left.', 3000);
  }
  private warned = false;

  /** `from`: where Try again puts the party, if not where it stands */
  async run(id: string, from?: P) {
    if (!SCRIPTS[id]) return;
    this.busy = true;
    const visit = this.visit;
    try {
      await this.play(id, from);
    } finally {
      if (visit === this.visit) this.busy = false;
    }
  }
  private play(id: string, from?: P) {
    const visit = this.visit;
    return playScene(id, this.ctx(), { here: () => visit === this.visit, keep: () => this.keepGame(), from });
  }

  async warp(map: string, x: number, y: number, dir: Dir, then?: string): Promise<void> {
    this.busy = true;
    await this.ui.fade(true, 240);
    Object.assign(noon(), { map, x, y, dir, then, fought: undefined });
    // give the curtain a frame to close before the heavy work
    await new Promise((r) => setTimeout(r, 30));
    void this.enter();
    // whatever was running stops here: what comes next is the `then` script or the new map's arrival
    return new Promise(() => {});
  }

  private async covered<R>(f: () => Promise<R>): Promise<R> {
    this.hudOff++;
    try {
      return await f();
    } finally {
      this.hudOff--;
    }
  }

  private ctx(): Ctx {
    const ui = this.ui;
    return {
      st: noon(),
      say: (t, who) => ui.say(t, who),
      ask: (t, who) => ui.ask(t, who),
      choose: (o, title) => ui.choose(o, { title }),
      shop: (id) => this.covered(() => shop(ui, id)),
      camp: (talks) => this.covered(() => campMenu(ui, talks, () => ui.fade(true, 500), () => ui.fade(false, 500), () => this.quit())),
      battle: (t, o) => this.fight(t, o),
      refresh: () => this.refresh(),
      warp: (m, x, y, d, then) => this.warp(m, x, y, d, then),
      fadeOut: (ms = 300) => ui.fade(true, ms),
      fadeIn: (ms = 300) => ui.fade(false, ms),
      wait: (ms) => this.anim.wait(ms),
      music: playMusic,
      sfx: (n) => sfx(n as Parameters<typeof sfx>[0]),
      toast: (s) => ui.toast(s),
      shake: () => this.stage.shake(0.16, 420),
      credits: () => this.covered(() => rollCredits(ui)),
      flash: (c = 0xffffff) => ui.flash(c, 420),
    };
  }

  /** To the title from the middle of a scene, which stops there. */
  private quit(): Promise<never> {
    this.hudOff = 0;
    this.onTitle();
    return new Promise(() => {});
  }

  async menu() {
    if (!this.free() || this.me.moving) return;
    this.stop();
    this.busy = true;
    try {
      const r = await this.covered(() => fieldMenu(this.ui, this.map.name));
      if (r === 'title') return this.onTitle();
      if (r) {
        sfx('door');
        return void (await this.warp(r.map, r.x, r.y, r.dir));
      }
    } finally {
      this.busy = false;
      if (this.active) this.refresh();
    }
    if (this.active) this.keepGame();
  }
}
