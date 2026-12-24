/**
 * Battles of The Long Noon in HD-2D. The strip along the top is the Dial: the turns to come, foes' and heroes' together,
 * sunny or shady. Rules live in src/noon/rules/battle.ts; this asks for each hero's move and shows the events.
 */
import * as THREE from 'three';
import { currentMusic, playMusic, sfx } from '../../hd2d/core/game/audio';
import { LABEL_MS, readMs } from '../../hd2d/core/game/readtime';
import { Anim, inOut, linear, outQuad } from '../../hd2d/src/anim';
import { Fx } from '../../hd2d/src/fx';
import type { Diorama } from '../../hd2d/src/gfx/diorama';
import { clamp, lerp } from '../../hd2d/src/gfx/noise';
import { U } from '../../hd2d/src/gfx/patch';
import { Sprite3D, STRETCH } from '../../hd2d/src/gfx/sprite';
import type { Mood, Stage } from '../../hd2d/src/gfx/stage';
import type { UI } from '../../hd2d/src/ui/ui';
import { showResults } from '../../hd2d/src/ui/results';
import { WOUND_TINT } from '../../../src/game/battle';
import type { StatusId } from '../../../src/noon/data/skills';
import { ITEMS } from '../../../src/noon/data/items';
import { aimedSkill, aims, foeOf, hurtLook, iconsOf, shownOf, type Shown } from '../../../src/noon/orders';
import { goodNews, type Pay } from '../../../src/noon/playing';
import { allOutAct, autoAct, autoShouldStop, repeatAct, standing, type AutoKind, type Standing } from '../../../src/noon/rules/auto';
import { act, canAct, current, duetsNow, faceOf, finish, startBattle, type Action, type Battle, type Ev, type Ref, type Side, type Unit } from '../../../src/noon/rules/battle';
import { lesson } from '../../../src/noon/lessons';
import { autoKept, keepAuto } from '../../../src/noon/session';
import { noonBattleSong } from '../../../src/noon/songs';
import type { NoonState } from '../../../src/noon/rules/state';
import { fighter, foeSheet, type Pose } from './cast';
import { FXC, playEffect, type Figure } from './effects';
import { arena, CX, CZ, type Ground } from './places';
import { DialUI } from './ui/dialui';

export type Result = 'win' | 'lose' | 'escape';
export interface DialReq {
  state: NoonState;
  troop: string;
  music?: string;
  /** the party came up on them unseen */
  edge?: boolean;
  ground: Ground;
  /** the light of the place the fight breaks out in */
  mood: Mood;
  /** hands out what winning pays, and says what changed */
  pay?: (b: Battle) => Pay;
}
interface View extends Figure {
  spr: Sprite3D;
  scale: number;
  pose: Pose;
  poseAt: number;
  hold: number;
  gone: boolean;
  phase: number;
  sink: number;
  keys: string[];
  /** the light its last turn left it in */
  foot?: THREE.Mesh;
  lit?: 'sun' | 'shade';
  /** how tall it has got to be, and is on its way to */
  size?: number;
  grow?: number;
  /** how much of a moon is showing */
  face?: number;
  /** how hurt it looks, how far it hangs its head, and how much faster it breathes */
  hurt: 0 | 1 | 2;
  droop: number;
  pant: number;
}
type Mode = null | { kind: AutoKind; /** how the party stood when it was switched on */ from: Standing } | { kind: 'repeat'; done: number[] };

const BLOWS = ['attack', 'slash', 'bite', 'steal', 'poison'];
/** How big something that stretches is drawn. */
const grown = (share: number) => 0.5 + share * 0.62;
const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

export class DialView {
  anim = new Anim();
  b!: Battle;
  fx!: Fx;
  heroes: View[] = [];
  foes: View[] = [];
  private dui!: DialUI;
  private shown: Record<Side, Shown[]> = { hero: [], foe: [] };
  private dio!: Diorama;
  private mode: Mode = null;
  private last: Record<number, Action> = {};
  private lastSkill: Record<number, string> = {};
  /** the last foe aimed at, to start there again */
  private lastFoe = -1;
  /** lines said about how turns work, in this battle */
  private taught = 0;
  private active = -1;
  private labelUntil = 0;
  private cam = { x: 0, zoom: 1, pitch: 0.46, yaw: 0, gx: 0, gz: 1, nx: 0, nz: 1 };
  private hover?: { mesh: THREE.Mesh; v: View };
  private turn?: THREE.Mesh;
  on = false;
  /** test runs turn the clock up */
  speed = 1;

  constructor(readonly stage: Stage, readonly ui: UI) {}

  async fight(req: DialReq): Promise<Result> {
    const s = this.stage;
    this.anim.clear();
    Object.assign(this, { mode: null, last: {}, lastSkill: {}, lastFoe: -1, taught: 0, active: -1, labelUntil: 0, morning: false });
    const b = (this.b = startBattle(req.state, req.troop, Math.random, req.edge));
    const before = currentMusic();
    playMusic(noonBattleSong(req.troop, b.boss, req.music));
    this.dio = arena(req.ground, req.mood);
    s.scene.add(this.dio.group);
    s.emitters = this.dio.emitters;
    s.setMood(this.dio.mood);
    this.fx = new Fx(s, this.anim);
    for (const h of req.state.party) this.calling[h.id] = h.main;
    this.place();
    for (const u of b.foes) if (u.foe!.wanes) {
      this.at(u).face = faceOf(u);
      this.tint(this.at(u));
    }
    for (const u of b.foes) if (u.foe!.stretches) {
      const v = this.at(u);
      v.size = v.grow = grown(0);
      v.tall *= v.size;
    }
    this.dui = new DialUI(this.ui, b, () => this.shown);
    this.sync();
    s.sharp = 4.2;
    s.soft = 9;
    s.shadowSpan = 9;
    U.uFadeR.value = 0;
    const from = b.boss ? { x: -1.2, zoom: 0.55, pitch: 0.2, yaw: 0.35 } : { x: 0, zoom: 0.85, pitch: 0.34, yaw: -0.22 };
    Object.assign(this.cam, from, { gx: 0, gz: 1, nx: 0, nz: 1 });
    this.on = true;
    this.frame(0);
    s.settle();
    void this.anim.run(b.boss ? 1900 : 900, (k) => Object.assign(this.cam, { zoom: lerp(from.zoom, 1, k), pitch: lerp(from.pitch, 0.46, k), yaw: lerp(from.yaw, 0, k), x: lerp(from.x, 0, k) }), inOut);
    await this.ui.fade(false, 260);
    await this.run(req);
    const r = b.over!;
    await this.end(r, req);
    await this.ui.fade(true, 320);
    this.on = false;
    this.dui.destroy();
    this.fx.dispose();
    for (const v of [...this.heroes, ...this.foes]) v.spr.dispose();
    this.heroes = [];
    this.foes = [];
    this.turn = this.hover = undefined;
    this.dio.dispose();
    this.anim.clear();
    if (r !== 'lose' && before) playMusic(before);
    return r;
  }

  // ------------------------------------------------------------------ the field

  private place() {
    const add = (spr: Sprite3D, x: number, z: number, scale: number): View => {
      spr.scale.setScalar(scale);
      this.stage.scene.add(spr);
      const sh = spr.sheet;
      return { spr, x, z, scale, tall: ((sh.fh - 2) / sh.ppu) * STRETCH * scale, wide: (sh.fw / sh.ppu) * scale, dx: 0, pose: 'idle', poseAt: 0, hold: -1, gone: false, phase: Math.random() * 9, sink: 0, keys: [], hurt: 0, droop: 0, pant: 0 };
    };
    const n = this.b.foes.length;
    this.foes = this.b.foes.map((e, i) => {
      const spr = new Sprite3D(foeSheet(e.id), { self: 0.2 });
      let x = CX - 1.75;
      let z = CZ - 0.3;
      if (n === 2) (x += i ? 0.95 : -0.95), (z += i ? 1.5 : -1.5);
      else if (n === 3) (x += i === 1 ? 0.95 : -0.6), (z += (i - 1) * 2.3);
      else if (n > 3) (x += (i % 2 ? 1.25 : -1.25) + (i > 1 ? 0.2 : -0.2)), (z += (i > 1 ? 2 : -1.6) + (i % 2) * 0.5);
      const boss = !!e.foe!.boss;
      const w = spr.sheet.fw / spr.sheet.ppu;
      const h = (spr.sheet.fh / spr.sheet.ppu) * STRETCH;
      return add(spr, x, z, Math.min(boss ? 1.5 : 1, (boss ? (n > 1 ? 3.4 : 5) : n > 2 ? 2 : 2.7) / w, (boss ? 5.2 : 2.9) / h));
    });
    const hs = this.b.heroes;
    const step = hs.length > 3 ? 2.35 : 2.2;
    this.heroes = hs.map((u, i) => {
      const spr = new Sprite3D(this.look(i).sheet, { self: 0.2, blob: 1.1 });
      const v = add(spr, CX + 2.45 + (i % 2) * 0.7, CZ + 0.35 - ((hs.length - 1) / 2) * step + i * step, 1.2);
      return Object.assign(v, { tall: 2.1, wide: 1.4, pose: u.hp > 0 ? 'idle' : 'ko' });
    });
  }
  private calling: Record<string, Parameters<typeof fighter>[1]> = {};
  private look(i: number) {
    const { id } = this.b.heroes[i];
    return fighter(id, this.calling[id]);
  }

  at(r: Ref): View {
    return (r.side === 'hero' ? this.heroes : this.foes)[r.idx];
  }
  mid(v: Figure, k = 0.5) {
    return { x: v.x + v.dx, y: v.tall * k, z: v.z + 0.12 };
  }

  // ------------------------------------------------------------------ every frame

  update(dt: number) {
    const ms = dt * 1000 * this.speed;
    this.anim.tick(ms);
    this.fx.tick(ms);
    this.frame(ms);
  }

  private frame(ms: number) {
    const t = this.anim.now;
    const s = this.stage;
    const c = this.cam;
    this.dio.tick(t / 1000);
    // the fight sits between the strip and the windows, swaying a little
    const port = s.cssW / s.cssH < 0.75;
    s.camera.fov = port ? 34 : 28;
    const tan = Math.tan((s.camera.fov * Math.PI) / 360);
    const k = 1 - Math.exp(-ms / 170);
    c.nx = lerp(c.nx, c.gx, k);
    c.nz = lerp(c.nz, c.gz, k);
    // on a short, wide screen the windows stand in the corners, and the fight has the whole height under the strip
    const low = s.cssH <= 560;
    const top = low ? 62 : 96;
    const foot = low ? s.cssH - 6 : this.dui?.panelTop() || s.cssH * 0.7;
    const byWidth = (port ? 8.5 : 14) / (2 * tan * s.camera.aspect);
    // on a wide screen the tallest foe has to fit under the strip with the nearest hero still in sight: up and down as the camera sees it
    const [cos, sin] = [Math.cos(c.pitch), Math.sin(c.pitch)];
    const head = Math.max(...this.foes.map((v) => v.tall * 1.05 * cos - (v.z - CZ) * sin));
    const feet = Math.min(...this.heroes.map((v) => -(v.z - CZ) * sin)) - 0.3;
    const high = port ? 7.5 : Math.max(7.5, head - feet);
    const byHeight = (high * s.cssH) / (foot - top) / (2 * tan);
    s.dist = Math.max(byWidth, byHeight) * c.zoom * c.nz;
    s.pitch = c.pitch;
    s.yaw = c.yaw + Math.sin(t / 5200) * 0.022;
    s.camera.updateProjectionMatrix();
    const per = s.cssH / (2 * s.dist * tan);
    s.lift = -(s.cssH / 2 - (top + foot) / 2) / per - (port ? 0 : 1.05 - Math.max(0, head - high / 2) / cos);
    s.target.set(CX + 0.35 + c.x + c.nx, 1.0, CZ);
    U.uFocus.value.set(CX, 1, CZ);
    this.heroes.forEach((v, i) => {
      const [f0, n] = this.look(i).pose[v.pose];
      const e = t - v.poseAt;
      let f = 0;
      if (v.hold >= 0) f = v.hold;
      else if (v.pose === 'idle') f = Math.floor((t + i * 170) / 260) % n;
      else if (v.pose === 'ready') f = Math.floor(t / 300) % n;
      else if (v.pose === 'victory') f = Math.floor((t + i * 120) / 260) % n;
      else if (v.pose === 'attack') f = e < 120 ? 0 : e < 200 ? 1 : e < 300 ? 2 : 3;
      else if (v.pose === 'cast') f = e < 160 ? 0 : 1 + (Math.floor(e / 140) % (n - 1));
      v.spr.setFrame(f0 + Math.min(f, n - 1));
      v.spr.position.set(v.x + v.dx, this.dio.height(v.x, v.z) + (v.pose === 'victory' ? Math.abs(Math.sin(t / 190 + i)) * 0.22 : 0), v.z);
    });
    this.foes.forEach((v, i) => {
      if (v.gone) return;
      const u = this.b.foes[i];
      v.grow = lerp(v.grow ?? v.size ?? 1, v.size ?? 1, 1 - Math.exp(-ms / 260));
      // a badly hurt foe droops, breathes hard and loses its color (its only sign of health)
      const w = hurtLook(this.shown.foe[i], u);
      if (w !== v.hurt) {
        v.hurt = w;
        this.tint(v);
      }
      v.droop += (w * 0.05 - v.droop) * 0.08;
      v.pant += w * 0.09;
      const a = Math.sin(t / (620 + (i % 3) * 80) + v.phase + v.pant) * 0.018 * (1 + w * 0.7);
      const charging = this.shown.foe[i].charging;
      v.spr.scale.set(v.scale * (1 - a * 0.7), v.scale * v.grow * (1 + a) * (1 - v.sink) * (1 - v.droop), v.scale);
      v.spr.position.set(v.x + v.dx + (charging ? Math.sin(t / 45) * 0.02 : 0), this.dio.height(v.x, v.z) + (u.foe!.lofty ? 0.25 + Math.sin(t / 700 + v.phase) * 0.1 : 0), v.z);
      if (charging && Math.random() < 0.5) this.fx.emit(1, this.mid(v, 0.4), 0xff6040, { spread: { x: v.wide * 0.6, y: v.tall * 0.5, z: 0.2 }, inward: 1.6, v: 0.1, life: 500, size: 0.1, glow: 2.6 });
    });
    for (const v of [...this.heroes, ...this.foes]) v.foot?.position.set(v.x + v.dx, 0.05, v.z + 0.04);
    if (this.hover) {
      const { v, mesh } = this.hover;
      mesh.position.set(v.x + v.dx, 0.07, v.z + 0.05);
      v.spr.flash(0xffffff, 0.1 + 0.1 * Math.sin(t / 110));
    }
    if (this.turn && this.active >= 0) this.turn.position.set(this.heroes[this.active].x + this.heroes[this.active].dx, 0.06, this.heroes[this.active].z);
    for (const side of ['hero', 'foe'] as const)
      (side === 'hero' ? this.heroes : this.foes).forEach((v, i) => {
        if (v.gone || !v.keys.length) return this.dui.icons(`${side}${i}`, 0, 0, []);
        const p = s.project(v.x + v.dx, v.tall * 1.01 + 0.12, v.z);
        this.dui.icons(`${side}${i}`, clamp(p.x, 40, s.cssW - 40), Math.max(110, p.y), v.keys);
      });
  }

  private setPose(v: View, pose: Pose, hold = -1) {
    Object.assign(v, { pose, poseAt: this.anim.now, hold });
  }
  private rest(i: number) {
    this.setPose(this.heroes[i], this.shown.hero[i].hp > 0 ? (this.active === i ? 'ready' : 'idle') : 'ko');
  }
  private slide(v: View, dx: number, ms: number) {
    const a = v.dx;
    return this.anim.run(ms, (k) => (v.dx = lerp(a, dx, k)), outQuad);
  }

  /** Catch what the player sees up with the battle. */
  private sync() {
    this.shown = { hero: this.b.heroes.map(shownOf), foe: this.b.foes.map(shownOf) };
    for (const u of [...this.b.heroes, ...this.b.foes]) {
      this.light(u, u.hp > 0 ? u.lit : undefined);
      this.icons(u);
    }
    this.dui.refresh(this.active);
    if (this.b.dawn !== undefined && this.b.turn >= this.b.dawn && !this.morning) {
      this.morning = true;
      this.ui.flash(0xffe0b0, 900);
      this.stage.setMood({ ...this.dio.mood, sun: 0xffc088, sunPower: 4, sunFrom: [0.8, 0.42, 0.4], sky: 0xb8a8e0, ground: 0xa87c60, fog: 0xffc8a0, back: 0xf0b090, ambient: 1.9, vignette: 0.3 });
    }
  }
  /** a night with an end to it has come to it */
  private morning = false;

  /** The light under someone's feet shows where their last turn left them, and the figure is lit to match. */
  private light(r: Ref, lit?: 'sun' | 'shade') {
    const v = this.at(r);
    if (v.lit === lit) return;
    v.lit = lit;
    if (v.foot) this.fx.drop(v.foot);
    v.foot = lit && this.fx.card(lit === 'sun' ? 'glow' : 'ring', Math.max(1.9, v.wide * 1.1), Math.max(1.3, v.wide * 0.7), lit === 'sun' ? 0xffc040 : 0x7048ff, true);
    this.tint(v);
  }
  /** The color of a figure: where it stands, how hurt a foe is, and for a moon how much of it is turned this way. */
  private tint(v: View) {
    const m = v.spr.mat.color.set(v.lit === 'shade' ? 0x9a90dc : 0xffffff);
    if (v.face !== undefined) m.multiply(new THREE.Color(0x3a3c78).lerp(new THREE.Color(0xffffff), v.face));
    if (v.hurt) m.multiply(new THREE.Color(WOUND_TINT[v.hurt]));
  }

  private icons(r: Ref) {
    this.at(r).keys = iconsOf(this.shown[r.side][r.idx]);
  }

  // ------------------------------------------------------------------ the fight

  wait(ms: number) {
    return this.anim.wait(ms);
  }

  private async run(req: DialReq) {
    const { b, dui } = this;
    await this.wait(300);
    dui.message(b.boss ? `${b.foes[0].name} stands in the way.` : req.edge ? 'You catch them unawares!' : `${b.foes[0].name.replace(/ [A-D]$/, '')}${b.foes.length > 1 ? ' and company' : ''}!`);
    await this.wait(b.boss ? 1500 : 900);
    dui.message('');
    const kept = autoKept(b);
    if (kept) this.setAuto(kept);
    while (!b.over) {
      const u = current(b);
      const mine = u.side === 'hero' && canAct(u);
      const a = mine ? await this.choose(u, req) : undefined;
      if (a && a.kind !== 'wait') this.last[u.idx] = a;
      if (a) this.lastFoe = foeOf(a) ?? this.lastFoe;
      await this.play(act(b, a));
      this.sync();
    }
    this.setMode(null);
  }

  private setMode(m: Mode) {
    this.mode = m;
    this.dui.autoStop(!!m, () => {
      this.mode = null;
      keepAuto(false);
    });
  }

  private setAuto(kind: AutoKind) {
    this.setMode({ kind, from: standing(this.b) });
    keepAuto(kind);
  }

  private setActive(i: number) {
    const was = this.active;
    this.active = i;
    if (was >= 0 && was !== i) {
      void this.slide(this.heroes[was], 0, 130);
      this.rest(was);
    }
    if (this.turn) this.fx.drop(this.turn);
    this.turn = undefined;
    if (i >= 0) {
      void this.slide(this.heroes[i], -0.55, 130);
      this.setPose(this.heroes[i], 'ready');
      this.turn = this.fx.card('mark', 1.7, 1.2, 0xffd070, true);
    }
    this.dui.refresh(i);
  }

  private async choose(u: Unit, req: DialReq): Promise<Action> {
    this.setActive(u.idx);
    this.dui.strip();
    const tip = req.pay && !this.mode ? lesson(req.state, this.b, u, this.taught) : undefined;
    if (tip) {
      this.taught++;
      await this.ui.say(tip);
    }
    const a = await this.pick(u);
    this.setActive(-1);
    return a;
  }

  private async pick(u: Unit): Promise<Action> {
    const { b, dui } = this;
    const m = this.mode;
    if (m && m.kind !== 'repeat' && autoShouldStop(b, m.from)) {
      this.setMode(null);
      keepAuto(false);
      sfx('bump');
      dui.message('Auto stopped: danger!');
      await this.wait(900);
      dui.message('');
    } else if (m) {
      await this.wait(120);
      // a tap during that moment turned it off
      if (this.mode === m) {
        if (m.kind === 'auto') return autoAct(b, u);
        if (m.kind === 'allout') return allOutAct(b, u);
        if (m.kind === 'repeat' && !m.done.includes(u.idx)) {
          m.done.push(u.idx);
          return repeatAct(b, u, this.last[u.idx]);
        }
        // everyone has had their go again
        this.setMode(null);
      }
    }
    for (;;) {
      const c = await dui.command(u, !!this.last[u.idx]);
      if (c === 'auto' || c === 'allout') {
        this.setAuto(c);
        return c === 'auto' ? autoAct(b, u) : allOutAct(b, u);
      }
      if (c === 'repeat') {
        this.setMode({ kind: 'repeat', done: [u.idx] });
        return repeatAct(b, u, this.last[u.idx]);
      }
      if (c === 'defend' || c === 'wait' || c === 'run') return { kind: c };
      if (c === 'attack') {
        const target = await this.target('foe', false, (t) => ({ kind: 'attack', target: t }));
        if (target !== null) return { kind: 'attack', target };
      } else if (c === 'skill' || c === 'duet') {
        const id = await dui.skill(u, this.lastSkill[u.idx], c === 'duet' ? duetsNow(b, u) : undefined);
        if (!id) continue;
        this.lastSkill[u.idx] = id;
        const one = aimedSkill(id);
        const target = one ? await this.target(one.side, one.down, (t) => ({ kind: 'skill', skill: id, target: t })) : u.idx;
        if (target !== null) return { kind: 'skill', skill: id, target };
      } else {
        const item = await dui.item();
        if (!item) continue;
        const target = await this.target('hero', ITEMS[item].target === 'deadAlly', (t) => ({ kind: 'item', item, target: t }));
        if (target !== null) return { kind: 'item', item, target };
      }
    }
  }

  /** Point at someone. The strip marks their turns, and shows what the skill would do to them. */
  private async target(side: Side, down: boolean, move: (target: number) => Action): Promise<number | null> {
    const views = side === 'foe' ? this.foes : this.heroes;
    const { list, start } = aims(this.b, side, down, this.lastFoe);
    // nobody to choose between
    if (list.length < 2) return list[0] ?? null;
    const hit = (x: number, y: number) => {
      let best = -1;
      let bd = 1.7;
      for (const i of list) {
        const v = views[i];
        const c = this.stage.project(v.x + v.dx, v.tall / 2, v.z);
        const e = this.stage.project(v.x + v.dx + v.wide / 2, v.tall, v.z);
        const d = Math.hypot((x - c.x) / Math.max(44, Math.abs(e.x - c.x)), (y - c.y) / Math.max(44, Math.abs(e.y - c.y)));
        if (d < bd) [bd, best] = [d, i];
      }
      return best;
    };
    const r = await this.dui.target(side, list, start, hit, (i) => {
      if (this.hover) {
        this.hover.v.spr.flash(0, 0);
        this.fx.drop(this.hover.mesh);
        this.hover = undefined;
      }
      if (i < 0) return this.dui.strip();
      const v = views[i];
      this.hover = { v, mesh: this.fx.card('mark', Math.max(1.8, v.wide * 1.05), Math.max(1.3, v.wide * 0.6), side === 'foe' ? 0xff6050 : 0x70ffa0, true) };
      this.dui.strip(move(i), [{ side, idx: i }]);
    });
    return r < 0 ? null : r;
  }

  // ------------------------------------------------------------------ showing what happened

  pop(r: Ref, text: string, color: number, sub?: string) {
    const m = this.mid(this.at(r), 0.62);
    const p = this.stage.project(m.x, m.y, m.z);
    this.dui.pop(p.x, p.y, text, hex(color), sub);
  }

  private async play(evs: Ev[]) {
    for (const e of evs) {
      const s = 'side' in e ? this.shown[e.side][e.idx] : (undefined as unknown as Shown);
      const show = (o: Partial<Shown>) => {
        Object.assign(s, o);
        this.dui.refresh(this.active);
      };
      switch (e.t) {
        case 'act':
          await this.playAct(e);
          break;
        case 'dmg':
          this.pop(e, `${e.amount}`, e.crit ? 0xffe850 : 0xffffff, e.crit ? 'Critical!' : e.weak ? 'Weak!' : e.resist ? 'Resist' : undefined);
          show({ hp: e.hp });
          this.hurt(e, !!e.crit || !!e.weak);
          await this.wait(e.crit ? 420 : 300);
          break;
        case 'miss':
          this.pop(e, 'Miss', 0xb8c4e0);
          sfx('miss');
          await this.wait(300);
          break;
        case 'heal':
          this.pop(e, `${e.amount}`, 0x80ff9a);
          show({ hp: e.hp });
          await this.wait(280);
          break;
        case 'shield':
          this.pop(e, e.amount > 0 ? `+${e.amount} shield` : 'Shielded', 0x90e0ff);
          show({ shield: e.shield });
          await this.wait(280);
          break;
        case 'mp':
          show({ mp: e.mp });
          if (!e.gain) break;
          this.pop(e, `${e.gain}`, 0x80c8ff);
          await this.wait(280);
          break;
        case 'ko':
          show({ hp: 0, shield: 0, status: {}, charging: false, guard: false });
          this.light(e);
          this.icons(e);
          await this.ko(e);
          break;
        case 'revive':
          show({ hp: e.hp });
          if (e.side === 'hero') this.rest(e.idx);
          this.pop(e, 'Revived', 0x80ff9a);
          this.fx.glow(this.mid(this.at(e)), 0xffe8a0);
          await this.wait(450);
          break;
        case 'status': {
          const st = { ...s.status };
          if (e.status === 'cure') for (const k of ['poison', 'sleep', 'slow'] as const) delete st[k];
          else if (e.on) st[e.status] = 1;
          else delete st[e.status];
          show({ status: st });
          this.icons(e);
          if (!e.on) break;
          this.pop(e, ({ poison: 'Poisoned', sleep: 'Asleep', slow: 'Slowed', atkUp: 'ATK up', defUp: 'Warded', bound: 'Tied', marked: 'Marked', cure: 'Cured' } as Record<StatusId | 'cure', string>)[e.status], e.status === 'cure' ? 0x80ff9a : 0xd8b0ff);
          await this.wait(260);
          break;
        }
        case 'push':
          this.pop(e, e.later ? 'Later' : 'Sooner', e.later ? 0xffb070 : 0x90e0ff);
          await this.wait(200);
          break;
        case 'light':
          this.light(e, e.lit);
          break;
        case 'face':
          this.at(e).face = e.share;
          this.tint(this.at(e));
          await this.wait(240);
          break;
        case 'size': {
          // the whole of it has to fit under the strip, so it starts out small
          const v = this.at(e);
          const was = v.size ?? 1;
          v.size = grown(e.share);
          v.tall *= v.size / was;
          await this.wait(180);
          break;
        }
        case 'owed':
          show({ owed: e.amount });
          if (e.amount) this.pop(e, 'Later!', 0x90b8ff);
          await this.wait(200);
          break;
        case 'doze':
          show({ asleep: e.on });
          this.icons(e);
          if (!e.on) this.stage.shake(0.12, 260);
          await this.wait(240);
          break;
        case 'charge':
          show({ charging: e.on });
          this.icons(e);
          if (e.on) sfx('buff');
          break;
        case 'dial':
          this.dui.strip(undefined, [], true);
          await this.wait(110);
          break;
        case 'msg':
          await this.labelRead();
          this.dui.message(e.text);
          await this.dui.waitRead(readMs(e.text, true) / this.speed);
          this.dui.message('');
          break;
        case 'escape':
          sfx('run');
          for (const v of this.heroes) if (v.pose !== 'ko') void this.slide(v, 5, 520);
          await this.wait(600);
          break;
      }
    }
    await this.labelRead();
    this.dui.message('');
  }

  private async labelRead() {
    const left = this.labelUntil - this.anim.now;
    this.labelUntil = 0;
    if (left > 0) await this.wait(left);
  }

  private async playAct(e: Extract<Ev, { t: 'act' }>) {
    const v = this.at(e);
    await this.labelRead();
    this.dui.message(e.label);
    if (e.fx === 'defend') {
      this.shown[e.side][e.idx].guard = true;
      this.icons(e);
      sfx('buff');
      await this.wait(300);
      return this.dui.message('');
    }
    const boss = !!e.label && e.side === 'foe' && this.b.boss;
    if (boss) this.labelUntil = this.anim.now + LABEL_MS;
    const blow = BLOWS.includes(e.fx);
    const mate = e.with && this.at(e.with);
    if (mate) void this.join(mate, e.with!, blow, e.targets[0]);
    this.cam.gz = 0.93;
    this.cam.gx = e.side === 'hero' ? -0.15 : 0.15;
    if (e.side === 'hero') {
      if (blow) {
        // a run-up, stopping short of the foe
        const to = e.targets[0];
        const f = to?.side === 'foe' ? this.foes[to.idx] : undefined;
        this.setPose(v, 'attack', 0);
        await this.slide(v, f ? clamp(f.x + f.wide * 0.32 + 0.9 - v.x, -3.2, -0.6) : -0.6, 190);
        this.setPose(v, 'attack');
        await this.wait(120);
      } else {
        this.setPose(v, 'cast');
        await this.slide(v, -0.6, 140);
        await this.castGlow(v, FXC[e.fx] ?? 0xffffff);
      }
    } else {
      for (let k = 0; k < 2; k++) {
        v.spr.flash(0xffffff, 0.75);
        await this.wait(60);
        v.spr.flash(0, 0);
        await this.wait(60);
      }
      if (blow) await this.anim.run(150, (k) => (v.dx = -0.25 * Math.sin(k * Math.PI) + 0.7 * k * k), linear);
      else await this.castGlow(v, FXC[e.fx] ?? 0xffffff);
    }
    await playEffect(this, e.fx, e.targets, e.side);
    void this.slide(v, 0, e.side === 'hero' ? 200 : 260).then(() => e.side === 'hero' && this.on && this.rest(e.idx));
    this.cam.gz = 1;
    this.cam.gx = 0;
    if (e.label && !boss) {
      await this.wait(e.side === 'foe' ? 320 : 120);
      this.dui.message('');
    }
  }

  /** The other half of a duet: runs in, or casts, a beat behind. */
  private async join(v: View, r: Ref, blow: boolean, to?: Ref) {
    void this.fx.quad('ring', { x: v.x + v.dx, y: 0.08, z: v.z }, 2.6, 1.9, 0xffe090, 420, { flat: true });
    await this.wait(90);
    const f = to?.side === 'foe' ? this.foes[to.idx] : undefined;
    this.setPose(v, blow ? 'attack' : 'cast', blow ? 0 : -1);
    await this.slide(v, blow && f ? clamp(f.x + f.wide * 0.32 + 1.3 - v.x, -3.2, -0.6) : -0.6, 200);
    if (blow) this.setPose(v, 'attack');
    await this.wait(520);
    await this.slide(v, 0, 220);
    if (this.on) this.rest(r.idx);
  }

  private async castGlow(v: View, color: number) {
    const at = { x: v.x + v.dx, y: 0.05, z: v.z };
    this.fx.emit(26, { ...at, y: 0.3 }, color, { spread: { x: 0.6, y: 0.2, z: 0.4 }, up: 2.6, v: 0.3, life: 520, size: 0.09, glow: 2.6 });
    this.fx.light(this.mid(v), color, 16, 420);
    await this.fx.quad('ring', { ...at, y: 0.08 }, 2.6, 1.9, color, 340, { flat: true });
  }

  private hurt(r: Ref, big: boolean) {
    const v = this.at(r);
    const a = v.dx;
    if (r.side === 'hero') {
      this.setPose(v, 'hurt');
      void this.anim.run(260, (k) => (v.dx = a + Math.sin(k * Math.PI) * 0.3)).then(() => this.on && this.rest(r.idx));
    } else {
      void this.anim.run(220, (k) => {
        v.spr.flash(0xffffff, 0.85 * (1 - k));
        v.dx = a - Math.sin(k * Math.PI * 3) * 0.13 * (1 - k);
      }).then(() => v.spr.flash(0, 0));
    }
    if (big) this.stage.shake(0.13, 220);
  }

  private async ko(r: Ref) {
    const v = this.at(r);
    sfx('ko');
    if (r.side === 'hero') {
      this.setPose(v, 'ko');
      return this.wait(300);
    }
    const boss = !!this.b.foes[r.idx].foe!.boss;
    if (boss) {
      // a boss breaks apart slowly
      for (let k = 0; k < 6; k++) {
        const p = { x: v.x + (Math.random() - 0.5) * v.wide * 0.7, y: v.tall * (0.2 + Math.random() * 0.6), z: v.z + 0.2 };
        this.fx.glow(p, 0xffc890, 2.4, 300);
        this.fx.emit(18, p, 0xffd8a0, { v: 3, life: 500, size: 0.12, glow: 3 });
        v.spr.flash(0xffffff, k % 2 ? 0.1 : 0.6);
        this.stage.shake(0.08, 160);
        await this.wait(170);
      }
      this.ui.flash(0xffffff, 300);
    }
    this.fx.emit(boss ? 160 : 60, this.mid(v, 0.45), 0xffd070, { spread: { x: v.wide * 0.38, y: v.tall * 0.38, z: 0.15 }, up: 1.5, v: 0.8, life: 900, size: 0.13, glow: 2.4, wait: 260 });
    this.fx.light(this.mid(v), 0xffa040, 26, 420);
    await this.anim.run(boss ? 700 : 400, (k) => {
      v.spr.flash(0xffa040, 0.3 + k * 0.7);
      v.spr.alpha(1 - k);
      v.sink = k * 0.35;
    });
    v.spr.visible = false;
    v.gone = true;
  }

  // ------------------------------------------------------------------ the end

  private async end(r: Result, req: DialReq) {
    finish(this.b, req.state);
    this.dui.endStrip();
    if (r === 'win') {
      playMusic('victory');
      this.heroes.forEach((v, i) => this.b.heroes[i].hp > 0 && this.setPose(v, 'victory'));
      this.cam.gx = 0.9;
      this.cam.gz = 0.72;
      const p = req.pay?.(this.b);
      if (!p) return this.ui.say('Victory!');
      if (goodNews(p)) sfx('levelup');
      this.heroes.forEach((v, i) => p.heroes[i].up && this.fx.emit(40, { x: v.x, y: 0.3, z: v.z }, 0xffe080, { spread: { x: 0.5, y: 0.2, z: 0.3 }, up: 3, life: 1000, size: 0.2, shape: 1 }));
      await showResults(this.ui, p, (id) => id);
    } else if (r === 'lose') {
      playMusic('gameover');
      await this.wait(500);
      await this.ui.say('The party has fallen...');
    }
  }
}
