/**
 * Side-on battles in a 3D arena. The rules are the original's (core/game/battle.ts), resolved a round at a time;
 * this picks actions through the battle windows and plays back the events.
 */
import * as THREE from 'three';
import { ITEMS } from '../core/data/items';
import { ELEMENT_TINT, shiftTint, SKILLS, type Element } from '../core/data/skills';
import { MAPS } from '../core/data/maps';
import { currentMusic, playMusic, sfx } from '../core/game/audio';
import { artPartner, canAct, canUseSkill, rewards, runRound, startBattle, syncHeroes, takeStolen, tidePhase, type Action, type Battle, type Ev, type Status, type TidePhase, type Unit } from '../core/game/battle';
import { allOutActs } from '../core/game/allout';
import { mechBrace } from '../core/game/bossmech';
import { LABEL_MS, readMs } from '../core/game/readtime';
import { spForXp } from '../core/data/shards';
import { game } from '../core/game/session';
import { addItem, gainShardSp, gainXp, hasFlag, levelCap, setFlag } from '../core/game/state';
import { isNight } from '../core/game/night';
import { Anim, inOut, linear, outBack, outQuad } from './anim';
import { arena, CX, CZ, type Bg } from './arena';
import { TIDE } from './arenakit';
import { fighter, monster, type Pose } from './cast';
import { Fx, type V } from './fx';
import type { Diorama } from './gfx/diorama';
import { clamp, lerp } from './gfx/noise';
import { Sprite3D, STRETCH } from './gfx/sprite';
import { U } from './gfx/patch';
import type { Mood, Stage } from './gfx/stage';
import { greatOf, heavy, playArt } from './arts';
import { BattleUI } from './ui/battleui';
import type { UI } from './ui/ui';
import type { BattleReq, Result } from './world';

interface View {
  spr: Sprite3D;
  x: number;
  z: number;
  scale: number;
  tall: number;
  wide: number;
  dx: number;
  pose: Pose;
  poseAt: number;
  hold: number;
  gone: boolean;
  phase: number;
  aura?: number;
  sink: number;
  /** how high it hovers */
  air: number;
  /** on the way into a foe's jaws: 0 free, 1 gone, and where those jaws are */
  gulp: number;
  jaws?: V;
  /** squashed by a blow or a leap: 0 none */
  squash: number;
  keys: string[];
}
type Shown = { hp: number; mp: number; status: Status; inside?: boolean };

const FXC: Record<string, number> = { fire: 0xff7030, ice: 0x80e0ff, bolt: 0xffee60, holy: 0xfff0b0, dark: 0xa040ff, heal: 0x70ff9a, buff: 0xffc060, poison: 0xa050e0, sleep: 0x90a0ff, meteor: 0xffb050, smoke: 0xb0b0b8, steal: 0xffe080 };
/** how steeply the camera looks down */
const PITCH = 0.42;
/** bodies that never touch the ground, and how high they keep */
const FLYING: Record<string, number> = { bat: 0.42, pixie: 0.4, wisp: 0.42, harpy: 0.3, wraith: 0.2, eye: 0.34, imp: 0.18, livingdark: 0.1, magpie: 0.4, fallenspark: 0.3, codex: 0.24, lanternthief: 0.14 };
const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

export class BattleView {
  anim = new Anim();
  b!: Battle;
  private bui!: BattleUI;
  private shown: { hero: Shown[]; enemy: Shown[] } = { hero: [], enemy: [] };
  private heroes: View[] = [];
  private foes: View[] = [];
  private dio!: Diorama;
  private fx!: Fx;
  private auto: false | 'attack' | 'allout' = false;
  private lastActs: (Action | undefined)[] | null = null;
  private lastSkill: Record<string, string> = {};
  private active = -1;
  private labelUntil = 0;
  private phase: TidePhase = 'twilight';
  private baseMood!: Mood;
  private tideK = { dawn: 0, dusk: 0 };
  private cam = { x: 0, zoom: 1, pitch: PITCH, yaw: 0, gx: 0, gz: 1, gy: 0 };
  private hover?: { mesh: THREE.Mesh; v: View };
  private turn?: THREE.Mesh;
  on = false;
  /** test runs turn the clock up */
  speed = 1;

  constructor(private stage: Stage, private ui: UI) {}

  async fight(req: BattleReq): Promise<Result> {
    try {
      return await this.fightOn(req);
    } catch (e) {
      this.close(); // the world says that something broke; nothing of the fight may stay on screen
      throw e;
    }
  }

  private async fightOn(req: BattleReq): Promise<Result> {
    const st = game();
    const s = this.stage;
    this.anim.clear();
    this.auto = false;
    this.lastActs = null;
    this.labelUntil = 0;
    this.active = -1;
    this.phase = 'twilight';
    this.tideK = { dawn: 0, dusk: 0 };
    this.shown = { hero: [], enemy: [] };
    const b = (this.b = startBattle(st, req.troop, Math.random, { tide: req.tide, lights: req.lights }));
    this.towns = 0;
    const prev = currentMusic();
    playMusic(req.music ?? (b.boss ? 'boss' : 'battle'));
    this.dio = arena((req.lights ? 'cradle' : (req.bg ?? 'field')) as Bg, isNight(st), undefined, MAPS[st.map]);
    s.scene.add(this.dio.group);
    s.emitters = this.dio.emitters;
    this.baseMood = this.dio.mood;
    s.setMood(this.baseMood);
    this.fx = new Fx(s, this.anim);
    this.placeFoes();
    this.placeHeroes();
    this.syncShown();
    this.bui = new BattleUI(this.ui, b, { shown: () => this.shown });
    this.setPhase(tidePhase(b.tide), false);
    s.sharp = 4.2;
    s.soft = 9;
    s.shadowSpan = 9;
    U.uFadeR.value = 0;
    this.cam = { x: b.boss ? -1.2 : 0, zoom: b.boss ? 0.55 : 0.85, pitch: b.boss ? 0.2 : 0.34, yaw: b.boss ? 0.35 : -0.22, gx: 0, gz: 1, gy: 0 };
    this.on = true;
    this.frame(0);
    s.settle();
    const c0 = { ...this.cam };
    void this.anim.run(b.boss ? 1900 : 900, (k) => {
      this.cam.zoom = lerp(c0.zoom, 1, k);
      this.cam.pitch = lerp(c0.pitch, PITCH, k);
      this.cam.yaw = lerp(c0.yaw, 0, k);
      this.cam.x = lerp(c0.x, 0, k);
    }, inOut);
    await this.ui.fade(false, 260);
    const r = await this.run();
    await this.finish(r, req);
    await this.ui.fade(true, 320);
    this.close();
    if ((r !== 'lose' || req.loseOk) && prev) playMusic(prev);
    return r;
  }

  private close() {
    this.on = false;
    this.bui?.destroy();
    this.fx?.dispose();
    for (const v of [...this.heroes, ...this.foes]) v.spr.dispose();
    this.heroes = [];
    this.foes = [];
    this.turn = undefined;
    this.hover = undefined;
    this.dio?.dispose();
    this.anim.clear();
  }

  // ------------------------------------------------------------------ who stands where

  private portrait() {
    return this.stage.cssW / this.stage.cssH < 0.75;
  }

  private view(spr: Sprite3D, x: number, z: number, scale: number): View {
    spr.scale.setScalar(scale);
    this.stage.scene.add(spr);
    const sh = spr.sheet;
    return { spr, x, z, scale, tall: ((sh.fh - 2) / sh.ppu) * STRETCH * scale, wide: (sh.fw / sh.ppu) * scale, dx: 0, pose: 'idle', poseAt: 0, hold: -1, gone: false, phase: Math.random() * 9, sink: 0, air: 0, gulp: 0, squash: 0, keys: [] };
  }

  private placeFoes() {
    const es = this.b.enemies;
    const n = es.filter((e) => !e.reserve).length;
    const X = CX - 1.75;
    this.foes = es.map((e, i) => {
      const spr = new Sprite3D(monster(e.id, e.shift && shiftTint(e.shift.cycle[0])), { self: 0.2 });
      let x = X;
      let z = CZ - 0.3;
      if (n === 2) (x += i ? 0.95 : -0.95), (z += i ? 1.5 : -1.5);
      else if (n === 4) (x += (i % 2 ? 1.25 : -1.25) + (i > 1 ? 0.2 : -0.2)), (z += (i > 1 ? 2 : -1.6) + (i % 2) * 0.5);
      else if (n >= 3) (x += i === 1 ? 1.1 : i === 2 ? -1.05 : -1.0), (z += (i - 1) * 2.3);
      if (e.enemy?.boss && !e.enemy.twin && n < 4) (x = X), (z = CZ - 0.2);
      if (e.reserve) {
        const k = es.filter((o, j) => j < i && o.reserve).length;
        x = X + (k % 2 ? 1.6 : -1.6);
        z = CZ + 1.9 - (k >> 1) * 3.6;
      }
      if (!e.reserve && !e.enemy?.boss && n === 3 && es.some((o) => o.enemy?.mech?.ward)) (x = X + (i === 1 ? -1.7 : 1.7)), (z = CZ + 1.8);
      const boss = !!e.enemy?.boss;
      const w = spr.sheet.fw / spr.sheet.ppu;
      const h = (spr.sheet.fh / spr.sheet.ppu) * STRETCH;
      const scale = Math.min(0.74, (boss ? (n > 3 ? 2.55 : n > 1 && e.enemy?.twin ? 3.4 : 5) : n > 2 ? 2.5 : 3.1) / w, (boss ? 5.6 : 3.2) / h);
      // nobody stands half outside the picture
      const half = (w * scale) / 2;
      x = Math.max(x, CX - (z > CZ + 1 ? 3.55 : 3.75) + half * 0.92);
      // but a giant may: it reaches as far as the party
      const giant = e.enemy?.giant;
      const big = giant ? Math.min(6.6 / w, 7.4 / h) : scale;
      if (giant) (x = CX - 2.05), (z = CZ - 1.3);
      const v = this.view(spr, x, z, big);
      if (e.reserve) (spr.visible = false), (v.gone = true);
      v.air = FLYING[e.enemy?.art ?? ''] ?? 0;
      return v;
    });
  }

  private placeHeroes() {
    const hs = this.b.heroes;
    const step = hs.length > 3 ? 2.5 : 2.3;
    this.heroes = hs.map((h, i) => {
      const { sheet } = fighter(h.id);
      const spr = new Sprite3D(sheet, { self: 0.2, blob: 1.1 });
      const v = this.view(spr, CX + 2.6 + (i % 2) * 0.75, CZ + 0.35 - ((hs.length - 1) / 2) * step + i * step, 1.2);
      v.tall = 2.1;
      v.wide = 1.4;
      if (h.hp <= 0) v.pose = 'ko';
      return v;
    });
  }

  private at(side: Unit['side'], idx: number) {
    return side === 'hero' ? this.heroes[idx] : this.foes[idx];
  }
  private mid(v: View, k = 0.5): V {
    return { x: v.x + v.dx, y: v.tall * k + v.air, z: v.z + 0.12 };
  }

  // ------------------------------------------------------------------ every frame

  update(dt: number) {
    let ms = dt * 1000 * this.speed;
    // a hard blow holds the picture for a moment
    if (this.stop > 0) {
      this.stop -= ms;
      ms *= 0.06;
    }
    this.punch *= Math.exp(-ms / 130);
    this.anim.tick(ms);
    this.fx.tick(ms);
    this.frame(ms);
  }

  private frame(ms: number) {
    const t = this.anim.now;
    const s = this.stage;
    this.dio.tick(t / 1000);
    // camera: the fight sits between the Tide bar and the windows, swaying a little
    const port = this.portrait();
    s.camera.fov = port ? 34 : 28;
    const w = port ? 8.5 : 14;
    const tan = Math.tan((s.camera.fov * Math.PI) / 360);
    const k = 1 - Math.exp(-ms / 170);
    this.cam.gy = lerp(this.cam.gy, this.cam.gx, k);
    this.gzNow = lerp(this.gzNow, this.cam.gz, k);
    s.dist = (w / 2 / (tan * s.camera.aspect)) * this.cam.zoom * this.gzNow * (1 - this.punch);
    s.pitch = this.cam.pitch;
    s.yaw = this.cam.yaw + Math.sin(t / 5200) * 0.022;
    s.camera.updateProjectionMatrix();
    const per = s.cssH / (2 * s.dist * tan);
    const top = 84;
    const bot = this.bui?.panelTop() || s.cssH * 0.7;
    // the fight stands a little below the middle, so the place behind it is seen
    const off = (s.cssH / 2 - (top + (bot - top) * (port ? 0.57 : 0.55))) / per;
    s.lift = -off;
    s.target.set(CX + 0.35 + this.cam.x + this.cam.gy, 1.0, CZ);
    U.uFocus.value.set(CX, 1, CZ);
    // figures
    this.heroes.forEach((v, i) => {
      const { pose } = fighter(this.b.heroes[i].id);
      const [f0, n] = pose[v.pose];
      let f = 0;
      const e = t - v.poseAt;
      if (v.hold >= 0) f = Math.min(v.hold, n - 1);
      else if (v.pose === 'idle') f = Math.floor((t + i * 170) / 260) % n;
      else if (v.pose === 'ready') f = Math.floor(t / 300) % n;
      else if (v.pose === 'victory') f = Math.floor((t + i * 120) / 260) % n;
      else if (v.pose === 'attack') f = e < 120 ? 0 : e < 200 ? 1 : e < 300 ? 2 : 3;
      else if (v.pose === 'cast') f = e < 160 ? 0 : 1 + (Math.floor(e / 140) % (n - 1));
      v.spr.setFrame(f0 + Math.min(f, n - 1));
      const jump = v.pose === 'victory' ? Math.abs(Math.sin(t / 190 + i)) * 0.22 : 0;
      v.spr.visible = v.gulp < 1;
      if (v.gulp > 0 && v.jaws) {
        const k = v.gulp;
        v.spr.scale.setScalar(v.scale * (1 - 0.72 * k));
        v.spr.position.set(lerp(v.x, v.jaws.x, k), lerp(0, v.jaws.y, k) + Math.sin(k * Math.PI) * 1.1, lerp(v.z, v.jaws.z, k));
        return;
      }
      v.spr.scale.setScalar(v.scale);
      v.spr.position.set(v.x + v.dx, this.dio.height(v.x, v.z) + jump, v.z);
    });
    this.foes.forEach((v, i) => {
      if (v.gone) return;
      const e = this.b.enemies[i];
      const a = Math.sin(t / (620 + (i % 3) * 80) + v.phase) * 0.018;
      const charge = e.charging ? Math.sin(t / 45) * 0.02 : 0;
      const soft = e.enemy?.art === 'slime' ? 3.2 : 1;
      v.spr.scale.set(v.scale * (1 - a * 0.7 * soft + v.squash * 0.16), v.scale * (1 + a * soft - v.squash * 0.14) * (1 - v.sink), v.scale);
      v.spr.position.set(v.x + v.dx + charge, this.dio.height(v.x, v.z), v.z);
      if (v.air) v.spr.lift((v.air + Math.sin(t / 430 + v.phase * 3) * 0.12) * (1 - v.sink * 2.6));
      if (v.aura !== undefined && Math.random() < 0.3) this.fx.emit(1, { x: v.x, y: v.tall * 0.4, z: v.z - 0.1 }, v.aura, { spread: { x: v.wide * 0.45, y: v.tall * 0.4, z: 0.1 }, up: 0.8, v: 0.2, life: 900, size: 0.11, glow: 2.4 });
      if (e.charging && Math.random() < 0.5) this.fx.emit(1, this.mid(v, 0.4), 0xff6040, { spread: { x: v.wide * 0.6, y: v.tall * 0.5, z: 0.2 }, inward: 1.6, v: 0.1, life: 500, size: 0.1, glow: 2.6 });
    });
    if (this.hover) {
      const v = this.hover.v;
      this.hover.mesh.position.set(v.x + v.dx, 0.07, v.z + 0.05);
      v.spr.flash(0xffffff, 0.1 + 0.1 * Math.sin(t / 110));
    }
    if (this.turn && this.active >= 0) this.turn.position.set(this.heroes[this.active].x + this.heroes[this.active].dx, 0.06, this.heroes[this.active].z);
    this.placeIcons();
  }
  private gzNow = 1;
  /** ms left of a held picture, and how far the camera has been knocked in */
  private stop = 0;
  private punch = 0;

  private placeIcons() {
    if (!this.bui) return;
    const put = (side: Unit['side'], v: View, i: number) => {
      const key = `${side}${i}`;
      if (v.gone || !v.keys.length) return this.bui.icons(key, 0, 0, []);
      const p = this.stage.project(v.x + v.dx, v.tall * (side === 'hero' ? 1.02 : 1.0) + v.air + 0.12, v.z);
      this.bui.icons(key, clamp(p.x, 40, this.stage.cssW - 40), Math.max(96, p.y), v.keys, this.shown[side][i]?.status.doom || (side === 'enemy' ? this.b.enemies[i].m?.eyes : undefined) || undefined);
    };
    this.heroes.forEach((v, i) => put('hero', v, i));
    this.foes.forEach((v, i) => put('enemy', v, i));
  }

  private setPose(v: View, p: Pose, hold = -1) {
    v.pose = p;
    v.poseAt = this.anim.now;
    v.hold = hold;
  }
  private rest(i: number) {
    const hp = this.shown.hero[i]?.hp ?? this.b.heroes[i].hp;
    this.setPose(this.heroes[i], hp > 0 ? (this.active === i ? 'ready' : 'idle') : 'ko');
  }
  private slide(v: View, dx: number, ms: number) {
    const a = v.dx;
    return this.anim.run(ms, (k) => (v.dx = lerp(a, dx, k)), outQuad);
  }

  // ------------------------------------------------------------------ the Tide

  private async setPhase(p: TidePhase, announce: boolean) {
    this.phase = p;
    this.bui.setTide(this.b.tide, p, announce);
    const from = { ...this.tideK };
    const to = { dawn: p === 'dawn' ? 1 : 0, dusk: p === 'dusk' ? 1 : 0 };
    if (from.dawn === to.dawn && from.dusk === to.dusk) return;
    await this.anim.run(700, (k) => {
      this.tideK = { dawn: lerp(from.dawn, to.dawn, k), dusk: lerp(from.dusk, to.dusk, k) };
      this.light();
    });
  }

  /** The whole scene warms at Dawn and goes violet at Dusk. */
  private light() {
    const m = { ...this.baseMood };
    const mix = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
    const { dawn, dusk } = this.tideK;
    TIDE.value.set(dawn, dusk);
    // a dark place keeps its dark
    const f = new THREE.Color(m.fog);
    const lit = clamp((f.r + f.g + f.b) * 1.2, 0.12, 1);
    m.sun = mix(mix(m.sun, 0xffa848, dawn * 0.75), 0x8a58ff, dusk * 0.85);
    m.sky = mix(mix(m.sky, 0xffd0a0, dawn * 0.6), 0x5a3ab0, dusk * 0.75);
    m.sunPower *= 1 + dawn * 0.25 - dusk * 0.35;
    m.ambient *= 1 + dawn * 0.05 - dusk * 0.2;
    m.fog = mix(mix(m.fog, 0xffb870, dawn * 0.45 * lit), 0x2a1450, dusk * 0.7);
    m.back = mix(mix(m.back, 0xffb870, dawn * 0.35 * lit), 0x1a0c38, dusk * 0.7);
    m.bloom *= 1 + dawn * 0.35 + dusk * 0.15;
    m.vignette += dusk * 0.12;
    this.stage.setMood(m);
  }

  // ------------------------------------------------------------------ the fight

  private wait(ms: number) {
    return this.anim.wait(ms);
  }
  private read(text: string, long = false) {
    return this.bui.waitRead(readMs(text, long) / this.speed);
  }

  private async run(): Promise<Result> {
    const b = this.b;
    await this.wait(300);
    const names = b.enemies.filter((e) => !e.reserve).map((e) => e.enemy!.name);
    if (b.boss) this.bui.title(names, 2300 / this.speed);
    this.bui.message(b.boss ? '' : names.length > 1 ? 'Monsters appeared!' : `A ${names[0]} appeared!`);
    await this.wait(b.boss ? 2100 : 900);
    this.allIcons();
    for (const line of b.opening ?? []) {
      this.bui.message(line);
      await this.read(line, true);
    }
    this.bui.message('');
    const st = game();
    if (!hasFlag(st, 'tut_tide')) {
      setFlag(st, 'tut_tide');
      await this.ui.say('The bar at the top is the Dawn Tide. Attacks, fire and healing push it toward the sun; monsters drag it toward the moon.');
      await this.ui.say('At DAWN your party hits and heals harder. At DUSK the monsters do. Keep the light on your side!');
    }
    while (!b.over) {
      const acts = await this.chooseActions();
      this.syncShown();
      await this.play(runRound(b, st, acts));
      this.syncShown();
      this.bui.refresh();
      this.allIcons();
    }
    return b.over;
  }

  private syncShown() {
    const f = (u: Unit) => ({ hp: u.hp, mp: u.mp, status: { ...u.status }, inside: !!u.inside });
    this.shown = { hero: this.b.heroes.map(f), enemy: this.b.enemies.map(f) };
  }

  // choosing ----------------------------------------------------------

  private async chooseActions(): Promise<(Action | undefined)[]> {
    if (this.auto) return this.auto === 'allout' ? allOutActs(this.b, game()) : this.autoActs();
    const acts = await this.chooseEach();
    this.lastActs = acts;
    return acts;
  }
  private firstFoe() {
    return Math.max(0, this.b.enemies.findIndex((e) => e.hp > 0));
  }
  private autoActs(): (Action | undefined)[] {
    const t = this.firstFoe();
    return this.b.heroes.map((u) => (canAct(u) ? { kind: 'attack', target: t } : undefined));
  }
  /** Last round's actions again, fixed up where they no longer work. */
  private repeatActs(): (Action | undefined)[] {
    const st = game();
    const foe = this.firstFoe();
    const last = this.lastActs ?? [];
    const attack: Action = { kind: 'attack', target: foe };
    const fix = (t: number) => (this.b.enemies[t]?.hp > 0 ? t : foe);
    const acts: (Action | undefined)[] = this.b.heroes.map((u, i) => {
      if (!canAct(u)) return undefined;
      const a = last[i];
      if (!a) return attack;
      if (a.kind === 'attack') return { ...a, target: fix(a.target) };
      if (a.kind === 'skill') {
        const sk = SKILLS[a.skill];
        if (!canUseSkill(this.b, u, sk)) return attack;
        return sk.target === 'enemy' ? { ...a, target: fix(a.target) } : a;
      }
      if (a.kind === 'item') return (st.inv[a.item] ?? 0) > 0 ? a : attack;
      return a;
    });
    return acts.map((a, i) => {
      if (a?.kind !== 'assist') return a;
      const by = acts[a.by];
      return by?.kind === 'skill' && SKILLS[by.skill]?.pair ? a : canAct(this.b.heroes[i]) ? attack : undefined;
    });
  }
  private prevActor(i: number) {
    let j = i - 1;
    while (j >= 0 && !canAct(this.b.heroes[j])) j--;
    return j;
  }

  private async chooseEach(): Promise<(Action | undefined)[]> {
    const acts: (Action | undefined)[] = [];
    const hs = this.b.heroes;
    let i = 0;
    while (i < hs.length) {
      const u = hs[i];
      if (acts[i]?.kind === 'assist') {
        i++;
        continue;
      }
      if (!canAct(u)) {
        acts[i++] = undefined;
        continue;
      }
      const a = await this.chooseFor(i, this.prevActor(i) < 0);
      if (a === 'auto' || a === 'allout') {
        this.auto = a === 'auto' ? 'attack' : 'allout';
        this.setActive(-1);
        this.bui.autoStop(true, () => (this.auto = false));
        return a === 'allout' ? allOutActs(this.b, game()) : this.autoActs();
      }
      if (a === 'repeat') {
        this.setActive(-1);
        return this.repeatActs();
      }
      if (a === 'back') {
        let j = i - 1;
        while (j >= 0 && (!canAct(hs[j]) || acts[j]?.kind === 'assist')) j--;
        if (j >= 0) {
          i = j;
          acts.forEach((x, k) => {
            if (x?.kind === 'assist' && x.by === j) acts[k] = undefined;
          });
        }
        continue;
      }
      acts[i] = a;
      const art = a.kind === 'skill' ? SKILLS[a.skill] : undefined;
      const p = art?.pair ? artPartner(this.b, u, art) : null;
      if (p) {
        const had = acts[p.idx];
        if (had?.kind === 'skill' && SKILLS[had.skill]?.pair)
          acts.forEach((x, k) => {
            if (x?.kind === 'assist' && x.by === p.idx) acts[k] = { kind: 'defend' };
          });
        acts[p.idx] = { kind: 'assist', by: i };
      }
      i++;
    }
    this.setActive(-1);
    return acts;
  }

  private setActive(i: number) {
    const was = this.active;
    this.active = i;
    if (was >= 0 && was !== i) {
      void this.slide(this.heroes[was], 0, 130);
      this.rest(was);
    }
    if (this.turn) {
      this.fx.drop(this.turn);
      this.turn = undefined;
    }
    if (i >= 0) {
      if (was !== i) void this.slide(this.heroes[i], -0.55, 130);
      this.setPose(this.heroes[i], 'ready');
      this.turn = this.fx.card('mark', 1.7, 1.2, 0xffd070, true);
    }
    this.bui.refresh(i);
  }

  private bag() {
    const st = game();
    return Object.keys(st.inv).filter((id) => ITEMS[id]?.kind === 'use' && st.inv[id] > 0);
  }

  private async chooseFor(i: number, first: boolean): Promise<Action | 'back' | 'auto' | 'allout' | 'repeat'> {
    const u = this.b.heroes[i];
    this.setActive(i);
    for (;;) {
      const c = await this.bui.chooseCommand(i, { first, canBack: this.prevActor(i) >= 0, canRun: this.b.canRun, hasItems: this.bag().length > 0, hasRepeat: !!this.lastActs });
      if (c === 'back' || c === 'auto' || c === 'allout' || c === 'repeat') return c;
      if (c === 'defend') return { kind: 'defend' };
      if (c === 'run') return { kind: 'run' };
      if (c === 'attack') {
        const t = await this.pick('enemy');
        if (t === null) continue;
        return { kind: 'attack', target: t };
      }
      if (c === 'skill') {
        const id = await this.bui.chooseSkill(i, this.lastSkill[u.id]);
        if (!id) continue;
        this.lastSkill[u.id] = id;
        const t = await this.pick(SKILLS[id].target);
        if (t === null) continue;
        return { kind: 'skill', skill: id, target: t };
      }
      const id = await this.bui.chooseItem();
      if (!id) continue;
      const it = ITEMS[id];
      if (it.effect?.damage || it.effect?.escape) return { kind: 'item', item: id, target: 0 };
      const t = await this.pick(it.effect?.revive ? 'deadAlly' : 'ally');
      if (t === null) continue;
      return { kind: 'item', item: id, target: t };
    }
  }

  private async pick(kind: string): Promise<number | null> {
    if (kind !== 'enemy' && kind !== 'ally' && kind !== 'deadAlly') return 0;
    const side = kind === 'enemy' ? 'enemy' : 'hero';
    const units = side === 'enemy' ? this.b.enemies : this.b.heroes;
    const list = units.filter((u) => (kind === 'deadAlly' ? u.hp <= 0 : u.hp > 0 && !u.inside)).map((u) => u.idx);
    const views = side === 'enemy' ? this.foes : this.heroes;
    const hit = (x: number, y: number) => {
      let best = -1;
      let bd = 1e9;
      for (const i of list) {
        const v = views[i];
        const c = this.stage.project(v.x + v.dx, v.tall / 2, v.z);
        const e = this.stage.project(v.x + v.dx + v.wide / 2, v.tall, v.z);
        const d = Math.hypot((x - c.x) / Math.max(44, Math.abs(e.x - c.x)), (y - c.y) / Math.max(44, Math.abs(e.y - c.y)));
        if (d < bd) (bd = d), (best = i);
      }
      return bd < 1.7 ? best : -1;
    };
    const r = await this.bui.pickTarget(side, list, hit, (i) => {
      if (this.hover) {
        this.hover.v.spr.flash(0, 0);
        this.fx.drop(this.hover.mesh);
        this.hover = undefined;
      }
      if (i < 0) return;
      const v = views[i];
      this.hover = { v, mesh: this.fx.card('mark', Math.max(1.8, v.wide * 1.05), Math.max(1.3, v.wide * 0.6), side === 'enemy' ? 0xff6050 : 0x70ffa0, true) };
    });
    return r < 0 ? null : r;
  }

  // playing back -------------------------------------------------------

  private pop(side: Unit['side'], idx: number, text: string, color: number, sub?: string) {
    const v = this.at(side, idx);
    const m = this.mid(v, 0.62);
    const p = this.stage.project(m.x, m.y, m.z);
    this.bui.pop(p.x, p.y, text, hex(color), sub);
  }
  private set(side: Unit['side'], idx: number, o: Partial<Shown>) {
    const c = this.shown[side][idx];
    if (c) Object.assign(c, o);
    this.bui.refresh(this.active);
  }

  private async play(evs: Ev[]) {
    for (const e of evs) {
      switch (e.t) {
        case 'act':
          await this.act(e);
          break;
        case 'dmg':
          this.pop(e.side, e.idx, `${e.amount}`, e.crit ? 0xffe850 : 0xffffff, e.weak ? 'Weak!' : e.resist ? 'Resist' : e.crit ? 'Critical!' : undefined);
          this.hurt(e.side, e.idx, !!e.crit || !!e.weak);
          this.set(e.side, e.idx, { hp: e.hp });
          await this.wait(e.crit ? 420 : 300);
          break;
        case 'miss':
          this.pop(e.side, e.idx, 'Miss', 0xb8c4e0);
          sfx('miss');
          await this.wait(300);
          break;
        case 'heal':
          this.pop(e.side, e.idx, `${e.amount}`, 0x80ff9a);
          this.set(e.side, e.idx, { hp: e.hp });
          await this.wait(300);
          break;
        case 'mp':
          this.pop(e.side, e.idx, `${e.amount}`, 0x80c8ff);
          this.set(e.side, e.idx, { mp: e.mp });
          await this.wait(300);
          break;
        case 'spend':
          this.set(e.side, e.idx, { mp: e.mp });
          break;
        case 'ko':
          this.set(e.side, e.idx, { hp: 0 });
          await this.ko(e.side, e.idx);
          break;
        case 'revive':
          this.set('hero', e.idx, { hp: e.hp });
          this.rest(e.idx);
          this.pop('hero', e.idx, 'Revived', 0x80ff9a);
          this.icons('hero', e.idx);
          sfx('holy');
          this.fx.glow(this.mid(this.heroes[e.idx]), 0xffe8a0);
          await this.wait(450);
          break;
        case 'status': {
          const cur = this.shown[e.side][e.idx].status;
          if (e.status === 'cure') Object.assign(cur, { poison: false, sleep: 0, doom: 0 });
          else Object.assign(cur, { [e.status]: e.status === 'poison' || e.status === 'marked' ? e.on : (e.left ?? (e.on ? 1 : 0)) });
          this.icons(e.side, e.idx);
          this.bui.refresh();
          if (e.on && e.status !== 'cure') {
            const label: Record<string, string> = { poison: 'Poisoned', sleep: 'Asleep', atkUp: 'ATK up', defUp: 'Warded', frostUp: 'Frost Ward', doom: 'Doomed', bound: 'Chained', marked: 'Marked' };
            this.pop(e.side, e.idx, label[e.status] ?? '', 0xd8b0ff);
          } else if (e.status === 'cure') this.pop(e.side, e.idx, 'Cured', 0x80ff9a);
          await this.wait(320);
          break;
        }
        case 'msg':
        case 'fail':
          await this.labelRead();
          if (e.t === 'msg') this.turnFor(e.text);
          this.bui.message(e.text);
          await this.read(e.text, e.t === 'msg' && e.long);
          this.bui.message('');
          break;
        case 'tide': {
          const p = tidePhase(e.tide);
          if (p !== this.phase) {
            const tide = this.b.tide;
            this.b.tide = e.tide;
            void this.setPhase(p, true);
            this.b.tide = tide;
            await this.wait(260);
          } else this.bui.setTide(e.tide, p, false);
          break;
        }
        case 'join':
          await this.join(e.idx, e.hp);
          break;
        case 'guard':
          this.icons('enemy', e.idx);
          await this.wait(120);
          break;
        case 'look': {
          const v = this.foes[e.idx];
          const s = monster(this.b.enemies[e.idx].id, e.tint);
          if (v.spr.sheet === s) break;
          sfx('buff');
          v.spr.setSheet(s);
          this.fx.glow(this.mid(v), e.tint, v.wide * 1.6, 500);
          this.fx.emit(40, this.mid(v), e.tint, { spread: { x: v.wide * 0.4, y: v.tall * 0.4, z: 0.2 }, up: 1.2, life: 800, shape: 1, size: 0.2 });
          break;
        }
        case 'learn': {
          const v = this.foes[e.idx];
          v.aura = ELEMENT_TINT[e.element as Element];
          sfx('buff');
          this.fx.glow(this.mid(v), v.aura, v.wide * 1.6, 600);
          break;
        }
        case 'swallow':
          await this.swallow(e);
          break;
        case 'light':
          await this.lightTown();
          break;
        case 'escape':
          sfx('run');
          if (e.foe) {
            this.bui.message(e.foe);
            for (const v of this.foes) void this.slide(v, -8, 700);
            await this.wait(1200);
            break;
          }
          this.bui.message('Escaped!');
          for (const v of this.heroes) if (v.pose !== 'ko') void this.slide(v, 5, 520);
          await this.wait(600);
          break;
      }
    }
    await this.labelRead();
    this.bui.message('');
  }

  /** A hero is drawn into a foe's jaws, or thrown clear of them. */
  private async swallow(e: Extract<Ev, { t: 'swallow' }>) {
    const v = this.heroes[e.idx];
    const foe = this.foes[e.by];
    v.jaws = { ...this.mid(foe, 0.52), z: foe.z + 0.3 };
    sfx(e.on ? 'dark' : 'holy');
    this.stage.shake(0.14, 320);
    const at = v.jaws;
    if (e.on) {
      this.fx.emit(46, at, 0x9a48ff, { spread: { x: 1.8, y: 1.4, z: 0.4 }, inward: 2.8, v: 0.2, life: 560, size: 0.13, glow: 2.4, drag: 0.2 });
      await this.anim.run(460, (k) => (v.gulp = k * k), linear);
      await this.anim.run(150, (k) => (foe.squash = Math.sin(k * Math.PI)), linear);
    } else {
      this.rest(e.idx);
      this.fx.emit(40, at, 0xffe8b0, { v: 4, up: 1.2, life: 520, size: 0.12, glow: 3 });
      this.fx.glow(at, 0xffd890, 4, 420);
      await this.anim.run(400, (k) => (v.gulp = 1 - k), outQuad);
      void this.fx.quad('ring', { x: v.x, y: 0.08, z: v.z }, 2.6, 1.9, 0xffe0a0, 360, { flat: true });
    }
    v.gulp = e.on ? 1 : 0;
    this.shown.hero[e.idx].inside = e.on;
    this.icons('hero', e.idx);
    this.icons('enemy', e.by);
    this.bui.refresh(this.active);
  }

  /** towns whose lamps burn over the last battle so far */
  private towns = 0;
  /** Another town's lamps come on, far up round the rim of the dark, and the place grows a little warmer for it. */
  private async lightTown() {
    const n = this.towns++;
    const side = n % 2 ? 1 : -1;
    const k = Math.ceil(n / 2);
    const at = { x: CX + 0.6 + side * k * 0.92, y: 6.1 - k * k * 0.1, z: CZ - 5.4 };
    sfx('holy');
    const halo = this.fx.card('glow', 0.1, 0.1, 0xffb850);
    halo.position.set(at.x, at.y, at.z);
    // behind the foe, however big it is
    (halo.material as THREE.Material).depthTest = true;
    for (const [dx, dy] of [[-0.2, -0.04], [0, 0.07], [0.17, -0.02]]) {
      const lamp = this.fx.card('glow', 0.34, 0.34, 0xfff0c0);
      (lamp.material as THREE.Material).depthTest = true;
      lamp.position.set(at.x + dx, at.y + dy, at.z + 0.05);
    }
    this.fx.emit(24, at, 0xffd070, { spread: { x: 0.3, y: 0.2, z: 0.1 }, v: 0.7, life: 1100, size: 0.1, glow: 3 });
    this.fx.light({ x: CX, y: 3.4, z: CZ }, 0xffc870, 30, 900);
    const from = { ...this.baseMood };
    const mix = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
    const to = { ...from, sun: mix(from.sun, 0xffd090, 0.16), sky: mix(from.sky, 0xb890a0, 0.12), fog: mix(from.fog, 0x4a2c38, 0.12), back: mix(from.back, 0x3a2030, 0.1), ambient: from.ambient + 0.035, sunPower: from.sunPower + 0.07 };
    void this.anim.run(700, (q) => {
      halo.scale.setScalar(0.1 + 1.5 * q);
      this.baseMood = { ...to, sun: mix(from.sun, to.sun, q), sky: mix(from.sky, to.sky, q), ambient: lerp(from.ambient, to.ambient, q), sunPower: lerp(from.sunPower, to.sunPower, q) };
      this.light();
    }, outQuad);
    await this.wait(620);
  }

  private async labelRead() {
    const left = this.labelUntil - this.anim.now;
    this.labelUntil = 0;
    if (left > 0) await this.wait(left);
  }

  private async act(e: Extract<Ev, { t: 'act' }>) {
    const v = this.at(e.side, e.idx);
    await this.labelRead();
    this.bui.message(e.label ?? '');
    const boss = !!e.label && e.side === 'enemy' && this.b.boss;
    if (boss) this.labelUntil = this.anim.now + LABEL_MS;
    const weapon = ['attack', 'slash', 'bite', 'steal', 'poison'].includes(e.fx);
    // lean in on whoever is acting
    this.cam.gz = 0.93;
    this.cam.gx = e.side === 'hero' ? -0.15 : 0.15;
    if (e.side === 'hero') {
      if (weapon) {
        // a run-up, stopping short of the foe
        const f = this.foes[e.targets[0]?.idx ?? 0];
        const reach = e.targets[0]?.side === 'enemy' && f ? clamp(f.x + f.wide * 0.32 + 0.9 - v.x, -3.2, -0.6) : -0.6;
        this.setPose(v, 'attack', 0);
        await this.slide(v, reach, 190);
        this.setPose(v, 'attack');
        await this.wait(120);
      } else {
        this.setPose(v, e.fx === 'defend' ? 'ready' : 'cast');
        await this.slide(v, -0.6, 140);
        const g = greatOf(e.label);
        if (g && !this.auto) await this.cutIn(g.name, g.pair ? g.pair.map((id) => id) : [this.b.heroes[e.idx].id], !!g.pair);
        if (e.fx !== 'defend') await this.castGlow(v, FXC[e.fx] ?? 0xffffff);
      }
    } else {
      for (let k = 0; k < 2; k++) {
        v.spr.flash(0xffffff, 0.75);
        await this.wait(60);
        v.spr.flash(0, 0);
        await this.wait(60);
      }
      if (weapon) {
        // gathers itself, then springs
        await this.anim.run(120, (k) => ((v.squash = Math.sin(k * 1.57)), (v.dx = -0.28 * k)), outQuad);
        await this.anim.run(110, (k) => ((v.squash = 1 - 1.7 * k), (v.dx = -0.28 + 1.25 * k * k)), linear);
        void this.anim.run(220, (k) => (v.squash = -0.7 * (1 - k)));
      }
      else await this.castGlow(v, FXC[e.fx] ?? 0xffffff);
    }
    const great = e.side === 'hero' ? greatOf(e.label) : undefined;
    const wound = e.side === 'enemy' && this.wound(e.idx, e.label);
    const scene = { stage: this.stage, fx: this.fx, anim: this.anim, pts: e.targets.map((t) => this.mid(this.at(t.side, t.idx))), heroes: this.heroes.filter((h) => h.pose !== 'ko').map((h) => this.mid(h)) };
    if (great) {
      this.cam.gz = 1.06;
      this.cam.gx = 0;
      await playArt(great.id, scene);
    }
    if (wound) void heavy(scene, FXC[e.fx] ?? 0xff8060);
    if (e.fx === 'defend') sfx('buff');
    else await this.effect(e.fx, e.targets, e.side);
    void this.slide(v, 0, e.side === 'hero' ? 200 : 260).then(() => e.side === 'hero' && this.rest(e.idx));
    this.cam.gz = 1;
    this.cam.gx = 0;
    if (e.label && !boss) {
      await this.wait(120);
      this.bui.message('');
    }
  }

  /** whether this is the blow a boss has been winding up for (its own, or one of its phases') */
  private wound(idx: number, label: string) {
    const d = this.b.enemies[idx].enemy;
    return !!label && !!d && [d.charge, ...(d.phases ?? []).map((p) => p.charge)].some((c) => !!c && SKILLS[c.skill]?.name === label);
  }

  /** A boss passing into another phase throws it off in a burst. */
  private turnFor(text: string) {
    const i = this.b.enemies.findIndex((u) => u.enemy?.phases?.some((p) => p.text === text));
    const v = this.foes[i];
    if (!v || v.gone) return;
    sfx('encounter');
    this.stop = 90;
    this.punch = 0.07;
    this.stage.shake(0.2, 620);
    const at = this.mid(v);
    const c = v.aura ?? 0xff6a48;
    for (let k = 0; k < 3; k++) void this.wait(k * 120).then(() => this.fx.quad('ring', { ...at, y: 0.1 }, 7 + k * 2, 5 + k * 1.5, k % 2 ? 0xffe0b0 : c, 620, { flat: true }));
    this.fx.glow(at, c, v.wide * 1.5, 620);
    this.fx.emit(90, at, c, { spread: { x: v.wide * 0.35, y: v.tall * 0.35, z: 0.2 }, v: 4.5, up: 1, life: 800, size: 0.12, glow: 3, drag: 2 });
    void this.anim.run(620, (k) => v.spr.flash(0xffffff, 0.8 * (1 - k))).then(() => v.spr.flash(0, 0));
  }

  /** The heroes behind a great move, across the picture for a moment. */
  private async cutIn(name: string, ids: string[], pair: boolean) {
    sfx('buff');
    this.bui.message('');
    this.bui.cutIn(name, ids, pair, 1100 / this.speed);
    await this.wait(1000);
  }

  private async castGlow(v: View, color: number) {
    const at = { x: v.x + v.dx, y: 0.05, z: v.z };
    this.fx.emit(26, { ...at, y: 0.3 }, color, { spread: { x: 0.6, y: 0.2, z: 0.4 }, up: 2.6, v: 0.3, life: 520, size: 0.09, glow: 2.6 });
    this.fx.light(this.mid(v), color, 16, 420);
    await this.fx.quad('ring', { ...at, y: 0.08 }, 2.6, 1.9, color, 340, { flat: true });
  }

  /** for picture tools: plays an effect by itself */
  show(fx: string, targets: { side: Unit['side']; idx: number }[], from: Unit['side']) {
    const g = SKILLS[fx];
    if (g) return this.act({ t: 'act', side: from, idx: 0, label: g.name, fx: g.fx, targets: g.target === 'allies' ? this.heroes.map((_, idx) => ({ side: 'hero' as const, idx })) : targets });
    return this.effect(fx, targets, from);
  }

  private async effect(fx: string, targets: { side: Unit['side']; idx: number }[], from: Unit['side']) {
    const vs = targets.map((t) => this.at(t.side, t.idx));
    const pts = vs.map((v) => this.mid(v));
    const col = FXC[fx] ?? 0xffffff;
    const F = this.fx;
    const foot = (v: View) => ({ x: v.x + v.dx, y: 0.07, z: v.z });
    const size = (v: View) => clamp(v.wide * 0.8, 2, 4.4);
    switch (fx) {
      case 'attack':
      case 'slash':
        vs.forEach((v, i) => {
          const s = size(v) * 1.15;
          void F.quad('slash', { ...pts[i], z: pts[i].z + 0.4 }, s, s, fx === 'slash' ? 0xff9050 : 0x90c8ff, 260, { rot: 0.5, flip: from === 'enemy' });
          F.emit(16, pts[i], 0xffd890, { v: 3.4, g: 7, life: 420, size: 0.07, glow: 3 });
          F.light(pts[i], 0xffe0b0, 14, 200);
        });
        sfx(from === 'hero' ? 'hit' : 'enemyHit');
        if (from === 'enemy') this.stage.shake(0.07, 160);
        await this.wait(170);
        break;
      case 'bite':
        vs.forEach((_, i) => {
          void F.quad('bite', { ...pts[i], z: pts[i].z + 0.4 }, 2, 2, 0xffc0b0, 300);
          F.emit(10, pts[i], 0xff8070, { v: 2.6, g: 7, life: 400, size: 0.07, wait: 140 });
        });
        await this.wait(130);
        sfx('enemyHit');
        this.stage.shake(0.09, 180);
        await this.wait(120);
        break;
      case 'fire':
        sfx('fire');
        vs.forEach((v, i) => {
          const f = foot(v);
          for (let k = 0; k < 4; k++) F.emit(26, { ...f, y: 0.2 }, [0xffd060, 0xff8a30, 0xff5a20, 0xe03818][k], { spread: { x: size(v) * 0.32, y: 0.15, z: 0.3 }, up: 3.4 - k * 0.4, v: 0.7, life: 620, size: 0.2, shape: 0, glow: 1.5, wait: 240, drag: 0.8 });
          F.emit(10, { ...f, y: 1.2 }, 0x40302c, { spread: { x: 0.6, y: 0.4, z: 0.2 }, up: 1.4, life: 900, size: 0.6, shape: 2, glow: 0.5, wait: 320 });
          F.glow({ ...pts[i], y: pts[i].y * 0.7 }, col, size(v) * 1.2, 560);
          void F.quad('ring', f, size(v) * 1.6, size(v) * 1.1, col, 420, { flat: true });
        });
        this.stage.shake(0.05, 240);
        await this.wait(430);
        break;
      case 'ice': {
        sfx('ice');
        vs.forEach((v, i) => {
          const f = foot(v);
          for (let k = 0; k < 6; k++) {
            const x = f.x + (k - 2.5) * size(v) * 0.17;
            const z = f.z + ((k * 7) % 3) * 0.25 - 0.1;
            void F.shard({ x, y: 0.5, z }, 0.62 + (k % 3) * 0.14, 0xa0e8ff, 230 + k * 45, { x: x + 0.7, y: 5 + (k % 2), z }).then(() => {
              F.emit(9, { x, y: 0.4, z }, 0xc8f4ff, { v: 2.4, up: 1.4, g: 7, life: 520, size: 0.1, glow: 2.2 });
            });
          }
          F.glow(pts[i], col, size(v) * 1.5, 640);
          F.emit(16, { ...f, y: 0.2 }, 0xd8f4ff, { spread: { x: size(v) * 0.4, y: 0.1, z: 0.4 }, up: 0.4, life: 900, size: 0.5, shape: 2, glow: 0.7, wait: 400 });
        });
        await this.wait(520);
        break;
      }
      case 'bolt':
        sfx('bolt');
        this.ui.flash(0xfffce0, 110);
        vs.forEach((v, i) => {
          for (let k = 0; k < 3; k++) void F.quad('bolt', { x: pts[i].x + (k - 1) * 0.3, y: 3.6, z: pts[i].z + 0.3 }, 2.6, 7.4, k ? 0xffd040 : 0xa0d0ff, 300 + k * 60);
          F.glow({ ...pts[i], y: 0.6 }, 0xc0a050, size(v) * 1.5, 420);
          F.emit(30, { ...foot(v), y: 0.2 }, 0xfff080, { v: 4, up: 1.6, g: 8, life: 480, size: 0.07, glow: 4 });
        });
        this.stage.shake(0.12, 260);
        await this.wait(400);
        break;
      case 'holy':
        sfx('holy');
        vs.forEach((v, i) => {
          void F.quad('beam', { x: pts[i].x, y: 3.4, z: pts[i].z + 0.3 }, size(v) * 0.95, 7.6, 0xffe49a, 620);
          void F.quad('ring', foot(v), size(v) * 1.8, size(v) * 1.2, 0xffe8b0, 560, { flat: true });
          F.emit(34, { ...foot(v), y: 0.5 }, 0xfff0c0, { spread: { x: size(v) * 0.35, y: 0.5, z: 0.3 }, up: 2.4, v: 0.4, life: 900, size: 0.24, shape: 1, glow: 2.6, wait: 260 });
          F.light(pts[i], 0xfff0c0, 50, 640);
        });
        await this.wait(560);
        break;
      case 'dark':
        sfx('dark');
        vs.forEach((v, i) => {
          const s = size(v);
          F.emit(60, pts[i], 0x9a48ff, { spread: { x: s * 0.8, y: s * 0.6, z: 0.3 }, inward: 2.6, v: 0.2, life: 520, size: 0.13, glow: 2.4, wait: 200, drag: 0.2 });
          F.emit(12, pts[i], 0x100418, { spread: { x: s * 0.3, y: s * 0.3, z: 0.2 }, v: 0.4, life: 640, size: 0.9, shape: 2, glow: 0.4, wait: 200 });
          for (let k = 0; k < 3; k++) void this.wait(k * 110).then(() => F.quad('ring', { ...pts[i], z: pts[i].z + 0.3 }, s, s, 0x8a30ff, 360, { each: (m, q) => m.scale.setScalar(s * (1.5 - q * 1.2)) }));
          F.light(pts[i], 0x9040ff, 34, 640);
        });
        await this.wait(520);
        vs.forEach((_, i) => F.emit(26, pts[i], 0xc080ff, { v: 4, life: 380, size: 0.1, glow: 3 }));
        break;
      case 'meteor':
        sfx('bolt');
        for (let k = 0; k < 11; k++) {
          const p = pts[k % Math.max(1, pts.length)] ?? { x: CX - 1.7, y: 1, z: CZ };
          const to = { x: p.x + (Math.random() - 0.5) * 2, y: 0.4, z: p.z + (Math.random() - 0.3) * 1.2 };
          void this.wait(k * 60).then(async () => {
            const from3 = { x: to.x + 3.4, y: 7.5, z: to.z - 0.6 };
            void this.anim.run(260, (q) => F.emit(2, { x: lerp(from3.x, to.x, q * q), y: lerp(from3.y, to.y, q * q), z: to.z }, 0xff9040, { v: 0.5, life: 340, size: 0.2, glow: 3.4 }));
            await F.shard(to, 0.5, 0xffc070, 260, from3, 5);
            F.emit(16, to, 0xffb050, { v: 3.6, up: 1.6, g: 8, life: 460, size: 0.12, glow: 3.4 });
            F.glow(to, 0xffa040, 2.6, 300);
          });
        }
        this.stage.shake(0.16, 900);
        await this.wait(960);
        break;
      case 'heal':
      case 'item':
        sfx('heal');
        vs.forEach((v, i) => {
          const c = fx === 'item' ? 0xb0ffe0 : col;
          void F.quad('ring', foot(v), 2.4, 1.7, c, 520, { flat: true });
          F.emit(26, { ...foot(v), y: 0.3 }, c, { spread: { x: 0.55, y: 0.25, z: 0.3 }, up: 1.9, v: 0.25, life: 800, size: 0.2, shape: 1, glow: 2.2, wait: 220 });
          F.light(pts[i], c, 16, 560);
        });
        await this.wait(420);
        break;
      case 'buff':
        sfx('buff');
        vs.forEach((v, i) => {
          for (let k = 0; k < 3; k++) void this.wait(k * 90).then(() => F.quad('ring', foot(v), 1.9, 1.35, col, 460, { flat: true, each: (m, q) => (m.position.y = 0.1 + q * v.tall) }));
          F.light(pts[i], col, 14, 500);
          F.emit(14, { ...foot(v), y: 0.3 }, col, { spread: { x: 0.5, y: 0.2, z: 0.3 }, up: 2.2, life: 600, size: 0.09 });
        });
        await this.wait(440);
        break;
      case 'poison':
        sfx(from === 'hero' ? 'hit' : 'dark');
        vs.forEach((v, i) => {
          F.emit(22, pts[i], 0xb060f0, { spread: { x: size(v) * 0.3, y: 0.5, z: 0.2 }, up: 1.1, v: 0.5, life: 800, size: 0.2, shape: 3, glow: 1.6 });
          F.emit(8, pts[i], 0x60a040, { spread: { x: size(v) * 0.3, y: 0.4, z: 0.2 }, up: 0.6, life: 700, size: 0.7, shape: 2, glow: 0.5 });
        });
        await this.wait(330);
        break;
      case 'sleep':
        sfx('ice');
        targets.forEach((t, i) => {
          for (let k = 0; k < 3; k++) void this.wait(k * 150).then(() => this.pop(t.side, t.idx, 'z', 0xb0c0ff));
          F.emit(14, pts[i], 0x90a8ff, { spread: { x: 0.6, y: 0.5, z: 0.2 }, up: 0.6, v: 0.3, life: 900, size: 0.18, shape: 3 });
        });
        await this.wait(500);
        break;
      case 'steal':
        sfx('cursor');
        pts.forEach((p) => F.emit(16, p, 0xffd860, { v: 2, up: 2.4, g: 9, life: 640, size: 0.14, shape: 1, glow: 2.4 }));
        await this.wait(320);
        break;
      case 'smoke':
        sfx('run');
        for (const v of this.heroes) F.emit(12, this.mid(v, 0.3), 0xa8a8b0, { spread: { x: 0.6, y: 0.3, z: 0.4 }, up: 0.8, v: 0.8, life: 900, size: 0.9, shape: 2, glow: 0.7 });
        await this.wait(320);
        break;
    }
  }

  private hurt(side: Unit['side'], idx: number, big: boolean) {
    const v = this.at(side, idx);
    if (side === 'hero') {
      this.setPose(v, 'hurt');
      const a = v.dx;
      void this.anim.run(260, (k) => (v.dx = a + Math.sin(k * Math.PI) * 0.3)).then(() => this.rest(idx));
    } else {
      v.spr.flash(0xffffff, 0.85);
      const a = v.dx;
      void this.anim.run(220, (k) => {
        v.spr.flash(0xffffff, 0.85 * (1 - k * 1.6));
        v.dx = a - Math.sin(k * Math.PI * 3) * 0.13 * (1 - k);
        v.squash = Math.sin(k * Math.PI) * (big ? 0.9 : 0.45);
      }).then(() => (v.spr.flash(0, 0), (v.squash = 0)));
    }
    if (big) {
      this.stage.shake(0.13, 220);
      this.stop = 70;
      this.punch = 0.045;
      if (side === 'enemy') this.fx.emit(14, this.mid(v), 0xfff4d0, { v: 6, life: 260, size: 0.09, glow: 4, drag: 4 });
    }
  }

  private async ko(side: Unit['side'], idx: number) {
    const v = this.at(side, idx);
    this.set(side, idx, { status: {} as Status });
    v.keys = [];
    sfx('ko');
    if (side === 'hero') {
      this.setPose(v, 'ko');
      await this.wait(300);
      return;
    }
    const boss = !!this.b.enemies[idx].enemy?.boss;
    v.aura = undefined;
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
    this.fx.emit(boss ? 160 : 60, this.mid(v, 0.45), 0xff80a8, { spread: { x: v.wide * 0.38, y: v.tall * 0.38, z: 0.15 }, up: 1.5, v: 0.8, life: 900, size: 0.13, glow: 2.4, wait: 260 });
    this.fx.light(this.mid(v), 0xff6090, 26, 420);
    await this.anim.run(boss ? 700 : 400, (k) => {
      v.spr.flash(0xff4878, 0.3 + k * 0.7);
      v.spr.alpha(1 - k);
      v.sink = k * 0.35;
    });
    v.spr.visible = false;
    v.gone = true;
    this.bui.refresh();
  }

  private async join(idx: number, hp: number) {
    const v = this.foes[idx];
    v.gone = false;
    v.sink = 0;
    v.spr.flash(0, 0);
    v.spr.visible = true;
    this.set('enemy', idx, { hp });
    sfx('encounter');
    this.fx.glow({ x: v.x, y: 0.6, z: v.z }, 0xa060ff, 3, 420);
    await this.anim.run(340, (k) => {
      v.spr.alpha(Math.min(1, k));
      v.dx = -1.6 * (1 - k);
    }, outBack);
    v.dx = 0;
    v.spr.alpha(1);
    this.icons('enemy', idx);
  }

  // status badges -------------------------------------------------------

  private allIcons() {
    this.b.heroes.forEach((_, i) => this.icons('hero', i));
    this.b.enemies.forEach((_, i) => this.icons('enemy', i));
  }
  private icons(side: Unit['side'], idx: number) {
    const v = this.at(side, idx);
    const u = (side === 'hero' ? this.b.heroes : this.b.enemies)[idx];
    const s = this.shown[side][idx];
    v.keys = [];
    if ((s?.hp ?? u.hp) <= 0) {
      v.aura = undefined;
      return;
    }
    const st = s?.status ?? u.status;
    const keys: string[] = (['bound', 'marked', 'doom', 'poison', 'sleep', 'atkUp', 'frostUp', 'defUp'] as const).filter((k) => st[k] && !(k === 'defUp' && st.frostUp));
    if (u.charging || mechBrace(u)) keys.unshift('charge');
    if (u.stance) keys.unshift(u.stance === 'blades' ? 'blades' : 'mirror');
    if (u.shell) keys.unshift('shell');
    if (u.m?.barrier) keys.unshift('barrier');
    if (u.m?.rewind) keys.unshift('rewind');
    if (u.m?.echo) keys.unshift('echo');
    if (u.m?.eyes) keys.unshift('eyes');
    if (u.m?.gulp) keys.unshift('swallow');
    if (s?.inside) keys.splice(0, keys.length, 'inside');
    v.keys = keys;
  }

  // the end -------------------------------------------------------------

  private async finish(r: Result, req: BattleReq) {
    const st = game();
    const ui = this.ui;
    this.bui.autoStop(false);
    syncHeroes(this.b);
    if (r === 'win' && req.onward) {
      takeStolen().forEach((d) => addItem(st, d, 1));
      await this.wait(900);
    } else if (r === 'win') {
      playMusic('victory');
      this.heroes.forEach((v, i) => this.b.heroes[i].hp > 0 && this.setPose(v, 'victory'));
      this.cam.gx = 0.9;
      this.cam.gz = 0.72;
      const rw = rewards(this.b);
      st.gold += rw.gold;
      await ui.say(`Victory! The party gains ${rw.xp} XP and ${rw.gold} gold.`);
      const lv: string[] = [];
      for (const h of st.party) lv.push(...gainXp(h, rw.xp, levelCap(st)));
      for (const m of lv) {
        sfx('levelup');
        this.heroes.forEach((v, i) => this.b.heroes[i].hp > 0 && m.includes(this.b.heroes[i].name) && this.fx.emit(40, { x: v.x, y: 0.3, z: v.z }, 0xffe080, { spread: { x: 0.5, y: 0.2, z: 0.3 }, up: 3, life: 1000, size: 0.2, shape: 1 }));
        await ui.say(m);
      }
      for (const m of gainShardSp(st, spForXp(rw.xp))) {
        sfx('holy');
        await ui.say(m);
      }
      for (const d of [...rw.drops, ...takeStolen()]) {
        addItem(st, d, 1);
        await ui.say(`Found ${ITEMS[d].name}!`);
      }
    } else if (r === 'lose') {
      if (!req.loseOk) playMusic('gameover');
      await this.wait(600);
      if (!req.loseOk) await ui.say('The party has fallen...');
    } else takeStolen().forEach((d) => addItem(st, d, 1));
    if (r !== 'lose' || req.loseOk) for (const h of st.party) if (h.hp <= 0) h.hp = 1;
    this.cam.gx = 0;
    this.cam.gz = 1;
  }
}
