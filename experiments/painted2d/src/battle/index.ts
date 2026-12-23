/**
 * Turn-based battles, seen from the side: monsters on the left, the party on the right. The rules are the main game's
 * (src/game/battle.ts); this scene picks actions and plays the events back on a painted, lit stage.
 */
import { heroArts, skillFor } from '@game/data/bonds';
import { ITEMS } from '@game/data/items';
import { spForXp } from '@game/data/shards';
import { skillFacts } from '@game/data/skillinfo';
import { ELEMENT_TINT, shiftTint, SKILLS, type Element } from '@game/data/skills';
import { allOutActs } from '@game/game/allout';
import { currentMusic, playMusic, sfx } from '@game/game/audio';
import { artPartner, canAct, canUseSkill, rewards, runRound, skillCost, startBattle, syncHeroes, takeStolen, tidePhase, type Action, type Battle, type Ev, type TidePhase, type Unit } from '@game/game/battle';
import { mechBrace } from '@game/game/bossmech';
import { LABEL_MS, readMs } from '@game/game/readtime';
import { game } from '@game/game/session';
import { addItem, gainShardSp, gainXp, hasFlag, heroSkills, setFlag } from '@game/game/state';
import type { Assets, Painter, Scene } from '../engine/api';
import { assets as store } from '../engine/assets';
import { drawRig, loadMonster, monsterPose, personPose, place, rigView, type Action as Anim } from '../engine/rig';
import { ui } from '../ui';
import { airOf, ambience, envOf, loadBackdrop, type Backdrop } from './backdrop';
import { beam, Fx, mix, rnd } from './fx';
import { FX_COLOR, fxOn, isMagic, type FxHost, type Pt } from './fxon';
import { marksBehind, marksFront, wardThread, type Marked } from './marks';
import { loadProps } from './props';
import { Hud, statusKeys, type Shown } from './hud';
import { EASE, Timeline } from './timeline';

export type BattleResult = 'win' | 'lose' | 'escape';
export interface BattleOpts {
  troop: string;
  bg: string;
  music?: string;
  /** where the Dawn Tide starts */
  tide?: number;
  /** a story fight meant to be lost: no game-over music, everyone gets back up */
  loseOk?: boolean;
}

interface Actor {
  side: Unit['side'];
  idx: number;
  rig: string;
  view: string;
  /** where its feet stand, in field px; ox, oy move it over the ground */
  x: number;
  y: number;
  /** px per unit */
  unit: number;
  /** height and half width, px */
  h: number;
  r: number;
  ox: number;
  oy: number;
  sx: number;
  sy: number;
  alpha: number;
  flash: number;
  flashColor: number;
  tint?: number;
  anim: Anim;
  /** when the animation began and how long it runs, ms; 0 = goes round */
  at: number;
  dur: number;
  /** stay in the last frame */
  hold: boolean;
  seed: number;
  /** the light of the element it has learned to resist */
  aura?: number;
  /** the light of its weak spot, while that moves about */
  hue?: number;
  /** what it is under, as its badges say */
  mark: Marked;
  /** picked out as a target */
  lit: boolean;
}

const STATUS_WORD: Record<string, string> = { poison: 'Poisoned', sleep: 'Asleep', atkUp: 'Attack up', defUp: 'Warded', frostUp: 'Frost Ward', doom: 'Doomed', bound: 'Chained', marked: 'Marked' };

export function createBattle(assets: Assets, opts: BattleOpts, done: (r: BattleResult) => void): Scene & { ready: Promise<void> } {
  return new BattleScene(assets, opts, done);
}

class BattleScene implements Scene {
  readonly ready: Promise<void>;
  private b: Battle;
  private tl = new Timeline();
  /** how far a spell has darkened the place */
  private dim = 0;
  private fx = new Fx();
  private hud: Hud;
  private bd!: Backdrop;
  private actors: { hero: Actor[]; enemy: Actor[] } = { hero: [], enemy: [] };
  /** HP, MP and statuses as the player has seen them: a round is resolved up front, then played back event by event */
  private shown: { hero: Shown[]; enemy: Shown[] } = { hero: [], enemy: [] };
  private W = window.innerWidth;
  private H = window.innerHeight;
  /** height of the field */
  private F = 0;
  private cam = { x: 0, y: 0, z: 1 };
  private view = { fade: 1, white: 0, lean: 0 };
  private whiteColor = 0xffffff;
  private jolt = { px: 0, until: 0, ms: 1 };
  private frozen = 0;
  private moteDue = { due: 0 };
  private started = false;
  private dead = false;
  private auto: false | 'attack' | 'allout' = false;
  private lastActs: (Action | undefined)[] | null = null;
  private lastSkill: Record<string, string> = {};
  private labelUntil = 0;
  private phase: TidePhase = 'twilight';
  private prevMusic = currentMusic();
  private active = -1;
  private tapField: ((x: number, y: number) => void) | null = null;
  private air;
  private host: FxHost;

  constructor(assets: Assets, private o: BattleOpts, private done: (r: BattleResult) => void) {
    this.b = startBattle(game(), o.troop, Math.random, { tide: o.tide });
    this.air = airOf(o.bg);
    ui.hud(false);
    this.hud = new Hud(this.b.heroes);
    this.phase = tidePhase(this.b.tide);
    this.view.lean = this.leanOf(this.b.tide);
    this.hud.setTide(this.b.tide, this.phase, false);
    this.fx.cam = (x, y) => this.toScreen(x, y);
    this.host = {
      fx: this.fx,
      tl: this.tl,
      shake: (px, ms) => this.shake(px, ms),
      whiten: (c, a, ms) => {
        this.whiteColor = c;
        this.view.white = a;
        void this.tl.to(this.view, { white: 0 }, ms, EASE.out);
      },
      hold: (ms) => (this.frozen = ms / 1000),
      pop: (x, y, text, cls) => this.hud.pop(...this.toScreen(x, y), text, cls),
    };
    this.syncShown();
    this.hud.party(this.b.heroes, this.shown.hero, -1);
    this.hud.rest('');
    this.ready = this.load(assets);
    window.addEventListener('pointerdown', this.onDown);
    window.addEventListener('keydown', this.onKey);
    playMusic(o.music ?? (this.b.boss ? 'boss' : 'battle'));
    ((window as unknown as { __p2d?: Record<string, unknown> }).__p2d ??= {}).battle = this;
  }

  private onDown = (e: PointerEvent) => {
    if (this.auto && !(e.target as HTMLElement | null)?.closest?.('.btn')) this.stopAuto();
    if (this.tapField && !(e.target as HTMLElement | null)?.closest?.('.foot, .menu')) this.tapField(e.clientX, e.clientY);
  };
  private onKey = () => this.auto && this.stopAuto();
  private stopAuto() {
    this.auto = false;
    this.hud.message('Auto off');
    this.hud.rest('');
  }

  private async load(assets: Assets) {
    const ids = [...new Set(this.b.enemies.map((e) => e.id))];
    await Promise.all([assets.atlas('heroes').then((ok) => ok || assets.atlas('people')), loadProps(assets)]);
    const [bd, ...mons] = await Promise.all([loadBackdrop(assets, `bg-${this.o.bg}`, this.air), ...ids.map((id) => loadMonster(id))]);
    this.bd = bd;
    const rigs = new Map(ids.map((id, i) => [id, mons[i]]));
    this.actors.enemy = this.b.enemies.map((u, i) => {
      const m = rigs.get(u.id)!;
      const a = this.actor('enemy', i, m.name, 'battle');
      a.tint = u.shift ? strong(shiftTint(u.shift.cycle[0])) : m.tint;
      a.hue = u.shift ? shiftTint(u.shift.cycle[0]) : undefined;
      a.h = m.size;
      a.alpha = u.reserve ? 0 : 1;
      return a;
    });
    this.actors.hero = this.b.heroes.map((u, i) => {
      const a = this.actor('hero', i, rigView(`heroes:${u.id}`, 'side') ? `heroes:${u.id}` : `people:${u.id}`, 'side');
      if (u.hp <= 0) this.play(a, 'ko', 1, true);
      return a;
    });
    this.layout();
  }

  private actor(side: Unit['side'], idx: number, rig: string, view: string): Actor {
    return { side, idx, rig, view, x: 0, y: 0, unit: 60, h: 1.5, r: 30, ox: 0, oy: 0, sx: 1, sy: 1, alpha: 1, flash: 0, flashColor: 0xffffff, anim: 'idle', at: 0, dur: 0, hold: false, seed: idx * 1.9 + (side === 'hero' ? 0.6 : 0), lit: false, mark: { x: 0, y: 0, h: 0, r: 0, k: 1, keys: [], shell: 0, barrier: 0 } };
  }

  // ------------------------------------------------------------------ layout

  resize() {
    this.layout();
  }

  /** The figure's extent at rest, in units (left, right, top). */
  private extent(a: Actor) {
    const v = rigView(a.rig, a.view);
    if (!v) return a.side === 'hero' ? { l: -0.35, r: 0.35, t: -1.5 } : { l: -0.55 * (a.h / 1.1), r: 0.55 * (a.h / 1.1), t: -a.h };
    const atlas = store.rig(a.rig)?.atlas;
    const e = { l: 0, r: 0, t: 0 };
    for (const q of v.parts) {
      if (q.name === 'weapon') continue;
      const f = store.frame(q.sprite.includes(':') ? q.sprite : `${atlas}:${q.sprite}`);
      e.l = Math.min(e.l, -f.ax / f.s);
      e.r = Math.max(e.r, (f.w - f.ax) / f.s);
      e.t = Math.min(e.t, -f.ay / f.s);
    }
    return e;
  }

  private layout() {
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    const { W, H } = this;
    this.F = Math.round(H - Math.min(H * 0.42, this.hud.footHeight() || 280));
    const F = this.F;
    // the stage never gets wider than a phone held upright would like
    const w = Math.min(W, F * 0.95);
    const cx = W / 2;
    this.fx.k = Math.max(0.8, Math.min(1.5, w / 390));
    const mid = F * 0.8;
    const es = this.b.enemies;
    const n = es.filter((e) => !e.reserve).length;
    const ax = cx - w * 0.19;
    this.actors.enemy.forEach((a, i) => {
      const u = es[i];
      const alone = !!u.enemy?.boss && !u.enemy.twin && n < 4;
      let x = ax;
      let y = mid;
      if (alone || n === 1) y = mid + F * 0.03;
      else if (n === 2) {
        x = ax + (i === 0 ? -w * 0.13 : w * 0.11);
        y = mid + (i === 0 ? -F * 0.09 : F * 0.09);
      } else if (n === 4) {
        x = ax + (i % 2 ? w * 0.13 : -w * 0.15) + (i > 1 ? 8 : -6);
        y = mid + (i > 1 ? F * 0.12 : -F * 0.08) + (i % 2) * 14;
      } else {
        x = ax + [-w * 0.15, w * 0.11, -w * 0.12][i % 3];
        y = mid + [-F * 0.14, 0, F * 0.12][i % 3];
      }
      if (u.reserve) {
        const k = es.filter((o, j) => j < i && o.reserve).length;
        x = ax + (k % 2 ? w * 0.2 : -w * 0.17);
        y = mid + F * 0.14 - (k >> 1) * F * 0.2;
      } else if (!u.enemy?.boss && n === 3 && es.some((o) => o.enemy?.mech?.ward)) {
        x = ax + (i === 1 ? -w * 0.2 : w * 0.22);
        y = mid + F * 0.12;
      }
      const e = this.extent(a);
      const depth = 0.82 + 0.32 * ((y - F * 0.6) / (F * 0.4));
      let unit = w * 0.215 * depth;
      if (alone) unit = Math.max(unit, (F * 0.36) / -e.t);
      unit = Math.min(unit, (w * (n === 1 || alone ? 0.58 : n === 2 ? 0.42 : 0.36)) / (e.r - e.l), (F * 0.5) / -e.t);
      Object.assign(a, { x: x - ((e.l + e.r) / 2) * unit, y, unit, h: -e.t * unit, r: ((e.r - e.l) / 2) * unit });
    });
    const hs = this.actors.hero;
    const step = Math.min(F * 0.145, (F * 0.46) / Math.max(1, hs.length));
    hs.forEach((a, i) => {
      const y = Math.min(mid + F * 0.07 - ((hs.length - 1) / 2) * step, F * 0.95 - (hs.length - 1) * step) + i * step;
      const depth = 0.86 + 0.26 * ((y - F * 0.6) / (F * 0.4));
      const unit = Math.min(w * 0.21, F * 0.142) * depth;
      const e = this.extent(a);
      Object.assign(a, { x: cx + w * ((hs.length > 2 ? 0.27 : 0.3) + (i % 2 ? 0.045 : -0.03) * (hs.length > 2 ? 2 : 1)), y, unit, h: Math.min(1.7, -e.t) * unit, r: 0.4 * unit });
    });
  }

  // ------------------------------------------------------------------ drawing

  private toScreen(x: number, y: number): [number, number] {
    const { W, F, cam } = this;
    const [jx, jy] = this.joltNow;
    return [(x - W / 2 - cam.x) * cam.z + W / 2 + jx, (y - F * 0.6 - cam.y) * cam.z + F * 0.6 + jy];
  }
  private joltNow: [number, number] = [0, 0];

  frame(p: Painter, dt: number) {
    if (!this.bd || this.dead) return;
    dt = Math.min(dt, 0.05);
    if (p.W !== this.W || p.H !== this.H) this.layout();
    const fast = (window as unknown as { __battleSpeed?: number }).__battleSpeed ?? 1;
    this.tl.speed = (this.auto ? 1.3 : 1) * fast;
    // a heavy blow holds everything still for an instant
    if (this.frozen > 0) this.frozen -= dt * fast;
    else {
      this.tl.update(dt);
      this.fx.update(dt * this.tl.speed);
    }
    if (!this.started) {
      this.started = true;
      void this.run().catch((e) => {
        if (!this.dead) throw e;
      });
    }
    const { W, F, cam, fx } = this;
    const T = p.time;
    const left = this.jolt.until - this.tl.now;
    const jk = left > 0 ? (this.jolt.px * left) / this.jolt.ms : 0;
    this.joltNow = [Math.sin(T * 91) * jk, Math.cos(T * 77) * jk * 0.8];
    ambience(fx, this.air, W, F, dt, this.moteDue);

    const env = envOf(this.air, this.view.lean);
    env.fade = this.view.fade;
    const lamps = (this.air.lamps ?? []).map(([x, y, r, color, k], i) => {
      const [sx, sy] = this.toScreen(x * W, y * F);
      return { x: sx, y: sy, r: r * fx.k, color, k: k * (0.9 + 0.1 * Math.sin(T * (5 + i) + i * 2)), z: 90 };
    });
    // spell lights first: only so many fit
    // indoors the party brings its own warm light
    if (this.air.indoor) {
      const [px, py] = this.toScreen(W * 0.74, F * 0.62);
      lamps.unshift({ x: px, y: py, r: W * 0.85, color: 0xffd9a8, k: 0.62 - 0.4 * Math.max(0, this.view.lean), z: 130 });
      // and at Dusk a cold light picks the foes out of the dark
      const dusk = Math.max(0, -this.view.lean);
      const [ex, ey] = this.toScreen(W * 0.3, F * 0.6);
      if (dusk > 0.02) lamps.unshift({ x: ex, y: ey, r: W * 0.8, color: 0xc8ccff, k: 0.75 * dusk, z: 150 });
    }
    // several lights at once share their strength, and the place darkens round a bright spell
    const spells = fx.lights((x, y) => this.toScreen(x, y));
    const sum = spells.reduce((n, l) => n + l.k, 0);
    for (const l of spells) l.k *= 0.42 / Math.max(1, sum / 3.2);
    this.dim += (Math.min(1, sum / 2.2) * 0.5 - this.dim) * Math.min(1, dt * 9);
    env.ambientK *= 1 - this.dim;
    env.sunK *= 1 - this.dim;
    env.bloom -= this.dim * 0.5;
    env.lights = [...spells, ...lamps].slice(0, 12);
    p.begin(env);

    // scenery, the far layers moving least
    const bd = this.bd;
    const drift = Math.sin(T * 0.17) * W * 0.018;
    const k = Math.max((W * 1.25) / bd.w, (F * 1.12) / bd.h, (F * 0.62) / (bd.h - bd.horizon));
    // the Tide tints the whole place: honey at Dawn, violet at Dusk
    const ln = this.view.lean;
    const glaze = mix(mix(this.air.glaze ?? 0xffffff, ln > 0 ? 0xffdca0 : 0x6a58b8, Math.abs(ln) * (ln > 0 ? 0.4 : 0.62)), 0x3a2c5c, this.dim * 0.75);
    const layer = (l: Backdrop['layers'][number]) => {
      const z = 1 + (cam.z - 1) * (0.25 + 0.75 * l.depth);
      // what stands in front is spread to the sides, where it frames the fight instead of hiding it
      const w = bd.w * k * z * (l.depth > 1 ? Math.max(1, 2.3 - 0.35 * Math.max(0, W / F - 0.7)) : 1);
      const top = F * 0.46 - bd.horizon * k + l.y * k;
      const y = (top - F * 0.6 - cam.y * l.depth) * z + F * 0.6 + this.joltNow[1] * l.depth;
      const x = W / 2 - w / 2 - (cam.x + drift) * l.depth * z + this.joltNow[0] * l.depth;
      p.image(l.key, x, y, w, l.h * k * z, { lit: l.depth ? 0.55 : 0.3, tint: glaze, add: l.add, alpha: l.add ? (this.air.glaze ? 0.34 : this.air.indoor ? 0.6 : 0.5) : 1 });
    };
    for (const l of bd.layers) if (l.depth <= 1) layer(l);
    // the ground sinks into the dark behind the commands
    const low = Math.round(F * 0.9);
    const step = Math.max(2, Math.round((F * 0.2) / 32));
    for (let i = 0; i < 32; i++) p.rect(-W * 0.2, low + i * step, W * 1.4, step, 0x0b0820, (((i + 1) / 32) ** 2) * (3 - (2 * (i + 1)) / 32));
    p.rect(-W * 0.2, low + 32 * step, W * 1.4, this.H, 0x0b0820, 1);
    const { lean } = this.view;
    if (lean > 0.02) this.rays(p, T, lean);

    const all = [...this.actors.enemy, ...this.actors.hero].filter((a) => a.alpha > 0.01).sort((a, b) => a.y + a.oy - b.y - b.oy);
    for (const a of all) {
      const [x, y] = this.toScreen(a.x + a.ox, a.y + a.oy);
      p.shadow(x, y - 1, a.r * 1.2 * cam.z, a.r * 0.32 * cam.z, 0.42 * a.alpha);
      p.shadow(x, y - 1, a.r * 0.72 * cam.z, a.r * 0.17 * cam.z, 0.5 * a.alpha);
    }
    for (const a of all) this.drawActor(p, a, T);
    if (lean < -0.02)
      for (let i = 0; i < 5; i++) p.glow(W * ((i * 0.27 + T * 0.012) % 1.3) - W * 0.1, F * (0.7 + 0.08 * Math.sin(i * 2 + T * 0.3)), W * 0.42, 0x5a34c0, -lean * 0.16, { sy: 0.3 });
    fx.draw(p, (x, y) => this.toScreen(x, y));
    if (!this.air.open) for (const l of bd.layers) if (l.depth > 1) layer(l);
    if (this.view.white > 0.01) p.rect(0, 0, W, this.H, this.whiteColor, this.view.white);
    p.end();
  }

  /** Shafts of gold from the upper left while the Tide is at Dawn. */
  private rays(p: Painter, T: number, k: number) {
    const { W, F } = this;
    for (let i = 0; i < 5; i++) {
      const a = (this.air.indoor ? 0.1 : 0.09) * k * (0.7 + 0.3 * Math.sin(T * 0.6 + i * 1.7));
      p.sprite('#shaft', W * (0.02 + i * 0.2), F * 0.36, 1, { rot: -0.42 - i * 0.035, sx: (W * (0.16 + (i % 2) * 0.12)) / 128, sy: (F * 1.05) / 256, tint: 0xffd684, alpha: a, add: true, lit: 0 });
    }
    p.glow(0, 0, W * 0.9, 0xffc860, (this.air.indoor ? 0.16 : 0.12) * k);
  }

  private drawActor(p: Painter, a: Actor, T: number) {
    const now = this.tl.now;
    let t = 0;
    if (a.dur > 0) {
      t = (now - a.at) / a.dur;
      if (t >= 1 && !a.hold) {
        a.anim = 'idle';
        a.dur = 0;
      }
    }
    const { cam } = this;
    const [x, y] = this.toScreen(a.x + a.ox, a.y + a.oy);
    const u = a.unit * cam.z;
    const time = now / 1000;
    const loop = a.dur === 0;
    const pose = a.side === 'hero' ? personPose(a.anim, loop ? (a.anim === 'walk' ? time * 2.6 : time) : Math.min(1, t), 'side', a.seed) : monsterPose(rigView(a.rig, a.view), time, a.seed, a.anim, Math.min(1, t));
    const m = place(x, y, u, { flip: a.side === 'hero', sx: a.sx, sy: a.sy });
    if (a.side === 'hero' && a.anim === 'idle' && this.b.heroes[a.idx].id === 'lyra') pose.weapon = { rot: 0.34 }; // her staff clear of her face
    const mk = a.mark;
    if (mk.keys.length) {
      Object.assign(mk, { x, y, h: a.h * cam.z, r: a.r * cam.z, k: this.fx.k * cam.z });
      marksBehind(p, mk, T);
    }
    // wrapped in a colour: what it has learned, where it is weak, or a wind-up about to land
    const windup = mk.keys.includes('charge');
    const halo = windup && Math.sin(T * 3.5) > 0 ? 0xff5a1c : (a.aura ?? a.hue ?? (windup ? 0xff5a1c : undefined));
    if (halo !== undefined) {
      const g = (a.aura !== undefined || windup ? 0.85 : 0.6) * (0.85 + 0.15 * Math.sin(T * (windup ? 7 : 2.6))) * a.alpha;
      p.glow(x, y - a.h * 0.5 * cam.z, Math.max(a.r, a.h * 0.5) * 1.7 * cam.z, halo, g * 0.8);
      p.glow(x, y, a.r * 2 * cam.z, halo, g, { sy: 0.3 });
      const wide = 1 + 0.05 + 0.012 * Math.sin(T * 3);
      drawRig(p, a.rig, a.view, place(x, y + a.h * cam.z * 0.02, u, { flip: a.side === 'hero', sx: a.sx * wide, sy: a.sy * wide }), pose, { alpha: Math.min(1, g * 1.1), flash: 1, flashColor: halo, lit: 0, blur: 3 });
    }
    const winding = windup ? 0.1 + 0.12 * Math.sin(T * 7) : 0;
    const pulse = a.lit ? 0.18 + 0.14 * Math.sin(T * 7) : 0;
    const flash = Math.max(a.flash, pulse, winding);
    if (a.lit) p.sprite('#ring', x, y, 1, { sx: (a.r * 1.5) / 100, sy: (a.r * 0.42) / 100, tint: 0xffe2a0, alpha: 0.75 + 0.25 * Math.sin(T * 7), add: true, lit: 0 });
    const asleep = this.shown[a.side][a.idx]?.status.sleep;
    drawRig(p, a.rig, a.view, m, pose, { alpha: a.alpha, tint: asleep ? mix(a.tint ?? 0xffffff, 0x7088ff, 0.35) : a.tint, flash, flashColor: a.flash >= Math.max(pulse, winding) ? a.flashColor : pulse ? 0xffe8b0 : 0xff7030 });
    if (mk.keys.length) {
      if (mk.keys.includes('echo')) for (const s of [-1, 1]) drawRig(p, a.rig, a.view, place(x + s * (7 + 4 * Math.sin(T * 2.5)) * this.fx.k, y, u, { sx: a.sx, sy: a.sy }), pose, { alpha: 0.22 * a.alpha, tint: 0xc890ff, flash: 0.4, flashColor: 0xb070ff });
      marksFront(p, mk, T);
    }
    if (a.side === 'enemy' && this.b.enemies[a.idx].m?.def.ward)
      this.actors.enemy.forEach((o, i) => {
        if (o === a || o.alpha < 0.5 || this.shownHp('enemy', i) <= 0) return;
        const [ox, oy] = this.toScreen(o.x + o.ox, o.y + o.oy - o.h * 0.55);
        wardThread(p, ox, oy, x, y - a.h * 0.5 * cam.z, T + i * 0.4, this.fx.k);
      });
    if (a === this.actors.hero[this.active]) {
      const py = y - a.h * cam.z - 14 + Math.sin(T * 5) * 3;
      p.dot('star', x, py, 16 * this.fx.k, 0xffe2a0, 1, { add: true });
      p.glow(x, y - 4, a.r * 1.7, 0xffd080, 0.35, { sy: 0.35 });
    }
    this.hud.tagAt(a.side + a.idx, x, Math.max(a.side === 'enemy' ? 150 : 60, y - a.h * cam.z - 8));
  }

  // ------------------------------------------------------------------ helpers

  private play(a: Actor, anim: Anim, ms = 0, hold = false) {
    Object.assign(a, { anim, at: this.tl.now, dur: ms, hold });
  }
  private view2(side: Unit['side'], idx: number) {
    return this.actors[side][idx];
  }
  private pt(a: Actor): Pt {
    return { x: a.x + a.ox, y: a.y + a.oy - a.h * 0.5, foot: a.y + a.oy, r: Math.max(a.r, 26 * this.fx.k), h: a.h };
  }
  private shake(px: number, ms: number) {
    this.jolt = { px: px * this.fx.k, until: this.tl.now + ms, ms };
  }
  private wait(ms: number) {
    return this.tl.wait(ms);
  }
  private shownHp(side: Unit['side'], idx: number) {
    return this.shown[side][idx].hp;
  }
  private syncShown() {
    const f = (us: Unit[]) => us.map((u) => ({ hp: u.hp, mp: u.mp, status: { ...u.status } }));
    this.shown = { hero: f(this.b.heroes), enemy: f(this.b.enemies) };
  }
  private refresh() {
    this.hud.party(this.b.heroes, this.shown.hero, this.active);
  }
  private foeNames() {
    const n = new Map<string, number>();
    this.b.enemies.forEach((e, i) => this.shownHp('enemy', i) > 0 && n.set(e.enemy!.name, (n.get(e.enemy!.name) ?? 0) + 1));
    return [...n].map(([k, c]) => (c > 1 ? `${k} \u00d7${c}` : k)).join(', ');
  }

  /** Leaves a message up long enough to read. A tap or key moves on, once it has been up for a moment. */
  private waitRead(text: string, long = false) {
    const from = this.tl.now;
    return new Promise<void>((resolve) => {
      let over = false;
      const end = () => {
        if (over) return;
        over = true;
        window.removeEventListener('pointerdown', skip);
        window.removeEventListener('keydown', skip);
        resolve();
      };
      const skip = () => this.tl.now - from > 250 && end();
      window.addEventListener('pointerdown', skip);
      window.addEventListener('keydown', skip);
      void this.wait(readMs(text, long)).then(end);
    });
  }
  private async labelRead() {
    const left = this.labelUntil - this.tl.now;
    this.labelUntil = 0;
    if (left > 0) await this.wait(left);
  }

  private tags(side: Unit['side'], idx: number) {
    const u = (side === 'hero' ? this.b.heroes : this.b.enemies)[idx];
    const s = this.shown[side][idx];
    const a = this.view2(side, idx);
    const id = side + idx;
    if (s.hp <= 0) {
      a.aura = a.hue = undefined;
      a.mark.keys = [];
      return this.hud.tag(id, [], s.status);
    }
    const keys = statusKeys(s.status);
    if (u.charging || mechBrace(u)) keys.unshift('charge');
    if (u.stance) keys.unshift(u.stance);
    if (u.shell) keys.unshift('shell');
    if (u.m?.barrier) keys.unshift('barrier');
    if (u.m?.rewind) keys.unshift('rewind');
    if (u.m?.echo) keys.unshift('echo');
    Object.assign(a.mark, { keys, shell: u.shell ?? 0, barrier: u.m?.barrier?.left ?? 0 });
    // a hero's lesser ailments stay on their card, so the party isn't buried under badges
    this.hud.tag(id, side === 'hero' ? keys.filter((k) => k === 'doom' || k === 'bound' || k === 'marked') : keys, s.status);
  }
  private allTags() {
    this.b.heroes.forEach((_, i) => this.tags('hero', i));
    this.b.enemies.forEach((_, i) => this.tags('enemy', i));
  }

  // ------------------------------------------------------------------ the fight

  private async run() {
    const { b, cam } = this;
    cam.z = 1.16;
    cam.x = -this.W * 0.1;
    void this.tl.to(this.view, { fade: 0 }, 420);
    if (!b.boss) void this.tl.to(cam, { z: 1, x: 0 }, 1100, EASE.out);
    this.actors.hero.forEach((a, i) => {
      if (this.b.heroes[i].hp <= 0) return;
      a.ox = this.W * 0.3;
      this.play(a, 'walk');
      void this.tl.to(a, { ox: 0 }, 520 + i * 90, EASE.out).then(() => a.anim === 'walk' && this.play(a, 'idle'));
    });
    await this.wait(350);
    const names = b.enemies.filter((e) => !e.reserve).map((e) => e.enemy!.name);
    if (b.boss) await this.entrance(b.enemies.findIndex((e) => e.enemy!.boss));
    else this.hud.message(names.length > 1 ? 'Monsters appeared!' : `A ${names[0]} appeared!`);
    await this.wait(b.boss ? 250 : 900);
    this.allTags();
    for (const line of b.opening ?? []) {
      this.hud.message(line);
      await this.waitRead(line, true);
    }
    this.hud.message('');
    await this.tideTutorial();
    while (!b.over && !this.dead) {
      const acts = await this.chooseActions();
      this.hud.rest(this.foeNames(), this.auto ? () => this.stopAuto() : undefined);
      this.syncShown();
      const evs = runRound(b, game(), acts);
      await this.playback(evs);
      this.syncShown();
      this.refresh();
      this.allTags();
    }
    if (!this.dead) await this.finish();
  }

  /** A boss comes on: its name across the picture, a slow push in, and a roar that shakes the ground. */
  private async entrance(idx: number) {
    const a = this.actors.enemy[idx];
    const twins = this.b.enemies.filter((e) => e.enemy!.twin && !e.reserve).map((e) => e.enemy!.name);
    const all = twins.length > 1 ? twins : [this.b.enemies[idx].enemy!.name];
    this.hud.banner(all.length > 2 ? this.b.enemies[idx].enemy!.name : all.join(' and '));
    Object.assign(this.cam, { x: (a.x - this.W / 2) * 0.35, z: 1.1 });
    void this.tl.to(this.cam, { x: (a.x - this.W / 2) * 0.55, y: -this.F * 0.02, z: 1.24 }, 1000, EASE.out);
    await this.wait(620);
    this.roar(idx);
    await this.wait(620);
    void this.tl.to(this.cam, { x: 0, y: 0, z: 1 }, 620, EASE.io);
    await this.wait(420);
  }

  /** The foe swells, the air rings and the ground shakes. */
  private roar(idx: number, color = 0xffe0b0) {
    const a = this.actors.enemy[idx];
    const q = this.pt(a);
    const k = this.fx.k;
    sfx('encounter');
    this.play(a, 'cast', 620);
    void this.tl.to(a, { sx: 1.07, sy: 1.07 }, 130, EASE.out).then(() => this.tl.to(a, { sx: 1, sy: 1 }, 460, EASE.io));
    for (let i = 0; i < 3; i++) this.fx.ring(q.x, q.y, 20, (a.h / k) * 1.25, color, 0.7, { delay: i * 0.1, alpha: 0.4 });
    this.fx.dust(q.x, q.foot, 12, 0xcdbfa8, 3);
    this.shake(8, 520);
  }

  /** The words of a boss's new phase, if that is what this message is. */
  private phaseOf(text: string) {
    return this.b.enemies.findIndex((e) => e.enemy?.phases?.some((p) => p.text === text));
  }

  private async tideTutorial() {
    const st = game();
    if (hasFlag(st, 'tut_tide')) return;
    setFlag(st, 'tut_tide');
    this.hud.teachTide(true);
    await ui.say('The bar at the top is the Dawn Tide. Attacks, fire and healing push it toward the sun; monsters drag it toward the moon.');
    await ui.say('At DAWN your party hits and heals harder. At DUSK the monsters do. Keep the light on your side!');
    this.hud.teachTide(false);
  }

  // ------------------------------------------------------------------ choosing

  private async chooseActions(): Promise<(Action | undefined)[]> {
    if (this.auto) return this.auto === 'allout' ? allOutActs(this.b, game()) : this.autoActs();
    const acts = await this.chooseEach();
    this.lastActs = acts;
    return acts;
  }
  private autoActs(): (Action | undefined)[] {
    const t = Math.max(0, this.b.enemies.findIndex((e) => e.hp > 0));
    return this.b.heroes.map((u) => (canAct(u) ? { kind: 'attack', target: t } : undefined));
  }

  /** Last round's actions again, fixed up where they no longer work. */
  private repeatActs(): (Action | undefined)[] {
    const st = game();
    const foe = Math.max(0, this.b.enemies.findIndex((e) => e.hp > 0));
    const last = this.lastActs ?? [];
    const acts: (Action | undefined)[] = this.b.heroes.map((u, i) => {
      if (!canAct(u)) return undefined;
      const a = last[i];
      const attack: Action = { kind: 'attack', target: foe };
      if (!a) return attack;
      const fixFoe = (t: number) => (this.b.enemies[t]?.hp > 0 ? t : foe);
      if (a.kind === 'attack') return { ...a, target: fixFoe(a.target) };
      if (a.kind === 'skill') {
        const sk = SKILLS[a.skill];
        if (!canUseSkill(this.b, u, sk)) return attack;
        return sk.target === 'enemy' ? { ...a, target: fixFoe(a.target) } : a;
      }
      if (a.kind === 'item') return (st.inv[a.item] ?? 0) > 0 ? a : attack;
      return a;
    });
    // a partner keeps assisting only if the Dawn Art they joined is still on
    return acts.map((a, i) => {
      if (a?.kind !== 'assist') return a;
      const by = acts[a.by];
      return by?.kind === 'skill' && SKILLS[by.skill]?.pair ? a : canAct(this.b.heroes[i]) ? { kind: 'attack', target: foe } : undefined;
    });
  }

  private async chooseEach(): Promise<(Action | undefined)[]> {
    const acts: (Action | undefined)[] = [];
    const hs = this.b.heroes;
    const prev = (i: number) => {
      let j = i - 1;
      while (j >= 0 && (!canAct(hs[j]) || acts[j]?.kind === 'assist')) j--;
      return j;
    };
    let i = 0;
    while (i < hs.length && !this.dead) {
      const u = hs[i];
      if (acts[i]?.kind === 'assist') {
        // joining a Dawn Art an earlier hero started
        i++;
        continue;
      }
      if (!canAct(u)) {
        acts[i] = undefined;
        i++;
        continue;
      }
      const before = prev(i);
      const a = await this.chooseFor(i, before);
      if (a === 'auto' || a === 'allout') {
        this.setActive(-1);
        this.auto = a === 'auto' ? 'attack' : 'allout';
        return a === 'allout' ? allOutActs(this.b, game()) : this.autoActs();
      }
      if (a === 'repeat') {
        this.setActive(-1);
        return this.repeatActs();
      }
      if (a === 'back') {
        if (before >= 0) {
          i = before;
          // undo the Dawn Art partner that hero had claimed
          acts.forEach((x, k) => {
            if (x?.kind === 'assist' && x.by === i) acts[k] = undefined;
          });
        }
        continue;
      }
      acts[i] = a;
      const art = a.kind === 'skill' ? SKILLS[a.skill] : undefined;
      const p = art?.pair ? artPartner(this.b, u, art) : undefined;
      if (p) {
        // an earlier choice of the partner's is replaced; a Dawn Art they started is cancelled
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
    const old = this.actors.hero[this.active];
    if (old && this.active !== i) void this.tl.to(old, { ox: 0 }, 140);
    this.active = i;
    this.refresh();
    if (i >= 0) void this.tl.to(this.actors.hero[i], { ox: -16 * this.fx.k }, 160, EASE.out);
  }

  private items() {
    const st = game();
    return Object.keys(st.inv).filter((id) => ITEMS[id]?.kind === 'use' && st.inv[id] > 0);
  }

  private async chooseFor(i: number, before: number): Promise<Action | 'back' | 'auto' | 'allout' | 'repeat'> {
    const u = this.b.heroes[i];
    const st = game();
    const first = before < 0;
    this.setActive(i);
    const maxH = this.H * 0.74;
    for (;;) {
      const pick = await this.hud.command({ canRun: this.b.canRun, items: this.items().length > 0, back: !first, first, repeat: !!this.lastActs });
      if (pick === -2) return 'auto';
      if (pick === -3) return 'allout';
      if (pick === -4) return 'repeat';
      if (pick < 0) {
        if (!first) return 'back';
        continue;
      }
      if (pick === 0) {
        const t = await this.pickFrom('enemy', false);
        if (t < 0) continue;
        return { kind: 'attack', target: t };
      }
      if (pick === 1) {
        const sk = [...heroSkills(u.hero!), ...heroArts(st, u.id)].map((id) => skillFor(st, id)).filter((s) => !s.fieldOnly);
        if (!sk.length) {
          ui.toast(`${u.name} has no skills yet.`);
          continue;
        }
        const r = await this.hud.menu(
          `${u.name}, ${u.mp} MP`,
          sk.map((s) => ({ label: s.name, right: s.tide ? (s.tide === 'dawn' ? 'Dawn' : 'Dusk') : `${skillCost(this.b, s, u)} MP`, disabled: !canUseSkill(this.b, u, s), color: s.tide ? '#ffe080' : undefined })),
          Math.max(0, sk.findIndex((s) => s.id === this.lastSkill[u.id])),
          maxH,
          (k) => [sk[k].desc, skillFacts(sk[k], u.id)],
          'Use',
        );
        if (r < 0) continue;
        const s = sk[r];
        this.lastSkill[u.id] = s.id;
        const t = s.target === 'enemy' ? await this.pickFrom('enemy', false) : s.target === 'ally' || s.target === 'deadAlly' ? await this.pickFrom('hero', s.target === 'deadAlly') : 0;
        if (t < 0) continue;
        return { kind: 'skill', skill: s.id, target: t };
      }
      if (pick === 2) {
        const ids = this.items();
        const r = await this.hud.menu('Items', ids.map((id) => ({ label: ITEMS[id].name, right: `\u00d7${st.inv[id]}` })), 0, maxH, (k) => [ITEMS[ids[k]].desc], 'Use');
        if (r < 0) continue;
        const it = ITEMS[ids[r]];
        if (it.effect?.damage || it.effect?.escape) return { kind: 'item', item: it.id, target: 0 };
        const t = await this.pickFrom('hero', !!it.effect?.revive);
        if (t < 0) continue;
        return { kind: 'item', item: it.id, target: t };
      }
      if (pick === 3) return { kind: 'defend' };
      return { kind: 'run' };
    }
  }

  /** Point at a fighter: tap it in the field, its name below, or a hero's card. */
  private async pickFrom(side: Unit['side'], fallen: boolean): Promise<number> {
    const us = side === 'enemy' ? this.b.enemies : this.b.heroes;
    const ids = us.filter((u) => (fallen ? u.hp <= 0 : u.hp > 0)).map((u) => u.idx);
    if (!ids.length) {
      sfx('bump');
      ui.toast('No one needs that.');
      return -1;
    }
    const as = this.actors[side];
    const mark = (k: number) => as.forEach((a, i) => (a.lit = i === ids[k]));
    let take: (k: number) => void = () => {};
    const choose = (k: number) => {
      sfx('confirm');
      // the tap's click must not reach the window that opens next
      setTimeout(() => take(k), 0);
      this.tapField = null;
    };
    this.tapField = (x, y) => {
      let best = -1;
      let bd = 1e9;
      ids.forEach((id, k) => {
        const a = as[id];
        const [sx, sy] = this.toScreen(a.x, a.y - a.h / 2);
        const d = Math.hypot(Math.max(0, Math.abs(x - sx) - a.r * 0.8), Math.max(0, Math.abs(y - sy) - a.h * 0.4));
        if (d < bd) [bd, best] = [d, k];
      });
      if (best >= 0 && bd < 46) choose(best);
    };
    if (side === 'hero') this.hud.onCard = (i) => (ids.includes(i) ? choose(ids.indexOf(i)) : sfx('bump'));
    const r = await this.hud.target(side === 'enemy' ? 'Choose a target' : 'Choose an ally', ids.map((i) => ({ label: us[i].name })), mark, (d) => (take = d));
    this.tapField = null;
    this.hud.onCard = null;
    as.forEach((a) => (a.lit = false));
    return r < 0 ? -1 : ids[r];
  }

  // ------------------------------------------------------------------ playback

  private pop(side: Unit['side'], idx: number, text: string, cls = '', sub = '') {
    const a = this.view2(side, idx);
    const [x, y] = this.toScreen(a.x + a.ox, a.y - Math.max(a.h * 0.7, 40));
    this.hud.pop(x + rnd(-6, 6), Math.max(110, y), text, cls, sub);
  }

  private async playback(evs: Ev[]) {
    for (const e of evs) {
      if (this.dead) return;
      switch (e.t) {
        case 'act':
          await this.act(e);
          break;
        case 'dmg':
          this.pop(e.side, e.idx, `${e.amount}`, e.crit ? 'crit' : e.resist ? 'res' : '', e.weak ? 'WEAK' : e.resist ? 'RESIST' : e.crit ? 'CRITICAL' : '');
          this.hurt(e.side, e.idx, !!e.crit || !!e.weak);
          this.shown[e.side][e.idx].hp = e.hp;
          this.refresh();
          await this.wait(e.crit ? 420 : 300);
          break;
        case 'miss':
          this.pop(e.side, e.idx, 'Miss', 'soft');
          sfx('miss');
          await this.wait(300);
          break;
        case 'heal':
          this.pop(e.side, e.idx, `${e.amount}`, 'heal');
          this.shown[e.side][e.idx].hp = e.hp;
          this.refresh();
          await this.wait(300);
          break;
        case 'mp':
          this.pop(e.side, e.idx, `${e.amount} MP`, 'mpc');
          this.shown[e.side][e.idx].mp = e.mp;
          this.refresh();
          await this.wait(300);
          break;
        case 'spend':
          this.shown[e.side][e.idx].mp = e.mp;
          this.refresh();
          break;
        case 'ko':
          this.shown[e.side][e.idx].hp = 0;
          this.shown[e.side][e.idx].status = {};
          await this.ko(e.side, e.idx);
          break;
        case 'revive': {
          const a = this.view2(e.side, e.idx);
          this.shown[e.side][e.idx].hp = e.hp;
          a.alpha = 1;
          this.play(a, 'idle');
          sfx('holy');
          const q = this.pt(a);
          this.fx.shaft(q.x, q.foot, 90, 0xffe9a8, 0.8, 0.9);
          this.fx.light(q.x, q.y, 260, 0xffe2a0, 2, 0.8);
          this.pop(e.side, e.idx, 'Revived', 'soft heal');
          this.tags(e.side, e.idx);
          this.refresh();
          await this.wait(450);
          break;
        }
        case 'status': {
          const cur = this.shown[e.side][e.idx].status;
          if (e.status === 'cure') Object.assign(cur, { poison: false, sleep: 0, doom: 0 });
          else Object.assign(cur, { [e.status]: e.status === 'poison' || e.status === 'marked' ? e.on : (e.left ?? (e.on ? 1 : 0)) });
          this.tags(e.side, e.idx);
          this.refresh();
          if (e.status === 'cure') this.pop(e.side, e.idx, 'Cured', 'soft heal');
          else if (e.on) this.pop(e.side, e.idx, STATUS_WORD[e.status] ?? '', 'soft');
          await this.wait(320);
          break;
        }
        case 'msg':
        case 'fail':
          await this.labelRead();
          {
            const boss = e.t === 'msg' && e.long ? this.phaseOf(e.text) : -1;
            if (boss >= 0) {
              const c = this.actors.enemy[boss].tint ?? 0xffd0a0;
              this.host.whiten(mix(c, 0xffffff, 0.4), 0.55, 420);
              this.focus(this.actors.enemy[boss].x, 1.13);
              this.fx.light(this.actors.enemy[boss].x, this.pt(this.actors.enemy[boss]).y, 380, c, 2.4, 1);
              this.roar(boss, c);
              void this.tl.to(this.cam, { x: 0, z: 1 }, 600, EASE.io, 700);
            }
          }
          this.hud.message(e.text);
          await this.waitRead(e.text, e.t === 'msg' && e.long);
          this.hud.message('');
          break;
        case 'tide': {
          const p = tidePhase(e.tide);
          const news = p !== this.phase;
          this.phase = p;
          this.hud.setTide(e.tide, p, news && p !== 'twilight');
          void this.tl.to(this.view, { lean: this.leanOf(e.tide) }, news ? 900 : 400);
          if (news && p !== 'twilight') {
            sfx(p === 'dawn' ? 'holy' : 'dark');
            this.whiteColor = p === 'dawn' ? 0xffd890 : 0x2a1060;
            this.view.white = 0.3;
            void this.tl.to(this.view, { white: 0 }, 700, EASE.out);
          }
          if (news) await this.wait(280);
          break;
        }
        case 'join':
          await this.joins(e.idx, e.hp);
          break;
        case 'guard':
          this.tags('enemy', e.idx);
          await this.wait(120);
          break;
        case 'look':
          this.recolour(e.idx, e.tint);
          break;
        case 'learn':
          this.learn(e.idx, e.element);
          break;
        case 'escape':
          sfx('run');
          if (e.foe) {
            this.hud.message(e.foe);
            for (const a of this.actors.enemy) void this.tl.to(a, { ox: -this.W * 0.6, alpha: 0 }, 700, EASE.in);
            await this.wait(1200);
            break;
          }
          this.hud.message('Escaped!');
          this.actors.hero.forEach((a, i) => {
            if (this.shownHp('hero', i) <= 0) return;
            this.play(a, 'walk');
            void this.tl.to(a, { ox: this.W * 0.5 }, 600, EASE.in);
          });
          await this.wait(650);
          break;
      }
    }
    await this.labelRead();
    this.hud.message('');
  }

  /** The Tide as light: nothing in the twilight, strong past either threshold. */
  private leanOf(v: number) {
    const m = Math.max(0, Math.min(1, (Math.abs(v) - 14) / 46));
    return Math.sign(v) * m * m * (3 - 2 * m);
  }

  private focus(x: number, z: number) {
    void this.tl.to(this.cam, { x: (x - this.W / 2) * 0.16, z }, 260, EASE.out);
  }

  private async act(e: Extract<Ev, { t: 'act' }>) {
    const a = this.view2(e.side, e.idx);
    const { fx, tl } = this;
    await this.labelRead();
    this.hud.message(e.label);
    const bossMove = !!e.label && e.side === 'enemy' && this.b.boss;
    if (bossMove) this.labelUntil = tl.now + LABEL_MS;
    const targets = e.targets.map((t) => this.view2(t.side, t.idx));
    const across = targets.some((t) => t.side !== e.side);
    const magic = isMagic(e.fx);
    const melee = across && !magic && e.fx !== 'smoke';
    const mid = targets.length ? targets.reduce((s, t) => s + t.x, 0) / targets.length : a.x;
    if (e.fx === 'defend') {
      this.play(a, 'defend', 450, true);
      sfx('buff');
      const q = this.pt(a);
      fx.ring(q.x, q.y, 20, 52, 0xa8c8ff, 0.5);
      void this.wait(1100).then(() => a.anim === 'defend' && this.play(a, 'idle'));
      await this.wait(240);
    } else if (e.side === 'hero') {
      const pair = Object.values(SKILLS).find((k) => k.pair && k.name === e.label)?.pair;
      if (pair) await this.together(e.idx, pair);
      if (melee && targets.length) {
        // run in, strike, and be on the way back while the numbers fly
        const near = targets.length > 1 ? mid + this.W * 0.16 : targets[0].x + targets[0].r + 20 * fx.k;
        this.play(a, 'walk');
        fx.dust(a.x, a.y, 5);
        this.focus(mid, 1.1);
        await tl.to(a, { ox: near - a.x, oy: (targets[0].y - a.y) * 0.45 }, 230, EASE.io);
        this.play(a, 'attack', 460);
        await this.wait(180);
        await fxOn(this.host, e.fx as 'attack', targets.map((t) => this.pt(t)), 'hero', this.pt(a));
        void this.wait(170).then(() => {
          if (a.anim !== 'ko') this.play(a, 'idle');
          return tl.to(a, { ox: 0, oy: 0 }, 260, EASE.io);
        });
      } else {
        void tl.to(a, { ox: -22 * fx.k }, 140);
        this.play(a, e.fx === 'item' ? 'item' : 'cast', 900);
        this.focus((a.x + mid) / 2, 1.05);
        const q = this.pt(a);
        this.gather(q, FX_COLOR[e.fx] ?? 0xffffff);
        await this.wait(330);
        await fxOn(this.host, e.fx, targets.map((t) => this.pt(t)), 'hero', q);
        void tl.to(a, { ox: 0 }, 200);
      }
    } else {
      a.flashColor = 0xfff0d8;
      a.flash = 0.35;
      void tl.to(a, { flash: 0 }, 220);
      if (melee && targets.length) {
        this.focus((a.x + mid) / 2, 1.07);
        this.play(a, 'attack', 560);
        // small ones run right up; big ones lean in with their weight
        const big = a.h > this.F * 0.27;
        const reach = Math.max(0, Math.min(this.W * (big ? 0.17 : 0.5), mid - targets[0].r - a.r * 0.8 - a.x));
        fx.dust(a.x, a.y, big ? 7 : 4, 0xcdbfa8, big ? 2 : 1);
        void tl.to(a, { ox: -12 * fx.k }, 120, EASE.out);
        void tl.to(a, { ox: reach, oy: targets.length > 1 || big ? 0 : (targets[0].y - a.y) * 0.7 }, 170, EASE.in, 130);
        await this.wait(300);
        if (big) {
          fx.dust(a.x + a.r * 0.6, a.y, 10, 0xcdbfa8, 2.4);
          this.shake(6, 200);
        }
        await fxOn(this.host, e.fx as 'attack', targets.map((t) => this.pt(t)), 'enemy', this.pt(a));
        void tl.to(a, { ox: 0, oy: 0 }, 300);
      } else {
        this.play(a, 'cast', 800);
        this.focus((a.x + mid) / 2, 1.05);
        const q = this.pt(a);
        this.gather(q, FX_COLOR[e.fx] ?? 0xffffff);
        await this.wait(320);
        await fxOn(this.host, e.fx, targets.map((t) => this.pt(t)), 'enemy', q);
      }
    }
    void tl.to(this.cam, { x: 0, z: 1 }, 520, EASE.io, 220);
    if (e.label && !bossMove) {
      await this.wait(120);
      this.hud.message('');
    }
  }

  /** A Dawn Art: both heroes step up, their light meets between them and the morning breaks over the field. */
  private async together(idx: number, pair: string[]) {
    const { fx, tl } = this;
    const by = this.actors.hero[idx];
    const other = this.b.heroes.find((h) => h.idx !== idx && pair.includes(h.id) && h.hp > 0);
    const mate = other && this.actors.hero[other.idx];
    if (!mate) return;
    sfx('holy');
    this.play(by, 'cast', 1500);
    this.play(mate, 'cast', 1500);
    void tl.to(mate, { ox: -22 * fx.k }, 140).then(() => tl.to(mate, { ox: 0 }, 260, EASE.io, 1250));
    this.gather(this.pt(mate), 0xffd480);
    const p = this.pt(by);
    const q = this.pt(mate);
    const x = (p.x + q.x) / 2 - 44 * fx.k;
    const y = (p.y + q.y) / 2 - 46 * fx.k;
    void tl.to(this.view, { lean: 1 }, 300);
    fx.shape(1.1, (pt, u) => {
      const a = Math.sin(Math.min(1, u * 1.05) * Math.PI) ** 0.7;
      const [cx, cy] = this.toScreen(x, y);
      for (const s of [p, q]) {
        const [sx, sy] = this.toScreen(s.x, s.y - s.h * 0.1);
        beam(pt, sx, sy, cx, cy, 22 * fx.k, 0xffc860, a * 0.8);
        beam(pt, sx, sy, cx, cy, 7 * fx.k, 0xffffff, a);
      }
      for (let i = 0; i < 12; i++) {
        const an = i * 0.5236 + u * 0.7;
        const l = (60 + 110 * u + (i % 2) * 40) * fx.k;
        beam(pt, cx, cy, cx + Math.cos(an) * l, cy + Math.sin(an) * l, 16 * fx.k, 0xffd98a, a * 0.55);
      }
      pt.glow(cx, cy, (36 + 40 * u) * fx.k, 0xffd080, a * 0.7);
      pt.dot('star', cx, cy, (60 + 50 * a) * fx.k, 0xfff0c0, a, { add: true, rot: u });
    });
    fx.ring(x, y, 10, 150, 0xffdf98, 0.8, { delay: 0.35, alpha: 0.6 });
    fx.light(x, y, 420, 0xffd080, 2.6, 1.2);
    await this.wait(560);
    this.host.whiten(0xffe8b8, 0.4, 420);
    void tl.to(this.view, { lean: this.leanOf(this.b.tide) }, 700, EASE.io, 900);
  }

  /** Light and motes drawn in around a caster. */
  private gather(q: Pt, col: number) {
    const { fx } = this;
    for (let i = 0; i < 14; i++) {
      const a = rnd(0, 6.28);
      const d = rnd(50, 95) * fx.k;
      fx.put('spark', q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, { t: -rnd(0, 0.14), vx: (-Math.cos(a) * d) / 0.34, vy: (-Math.sin(a) * d) / 0.34, size: rnd(6, 13), color: col, life: 0.34 });
    }
    fx.ring(q.x, q.foot, 16, 56, col, 0.6, { flat: 0.32 });
    fx.flash(q.x, q.y, 78, col, 0.6, 0.6);
    fx.light(q.x, q.y, 210, col, 1.7, 0.65);
  }

  private hurt(side: Unit['side'], idx: number, hard: boolean) {
    const a = this.view2(side, idx);
    if (this.shownHp(side, idx) <= 0 && a.anim === 'ko') return;
    a.flashColor = side === 'hero' ? 0xff6a5a : 0xffffff;
    a.flash = 0.75;
    void this.tl.to(a, { flash: 0 }, 210, EASE.out);
    this.play(a, 'hurt', hard ? 420 : 320);
    void this.tl.to(a, { sx: hard ? 0.86 : 0.93, sy: hard ? 1.1 : 1.05 }, 50).then(() => this.tl.to(a, { sx: 1, sy: 1 }, 260, EASE.back));
    if (hard) {
      this.shake(9, 220);
      this.frozen = 0.06;
    }
  }

  private async ko(side: Unit['side'], idx: number) {
    const a = this.view2(side, idx);
    sfx('ko');
    this.tags(side, idx);
    this.refresh();
    if (side === 'hero') {
      this.play(a, 'ko', 420, true);
      void this.tl.to(a, { ox: 0, oy: 0 }, 300);
      return this.wait(360);
    }
    const q = this.pt(a);
    const boss = !!this.b.enemies[idx].enemy?.boss;
    a.flashColor = boss ? 0xffe6c0 : 0xd9a0ff;
    void this.tl.to(a, { flash: boss ? 0.3 : 0.6 }, 120);
    if (boss) {
      this.focus(a.x, 1.14);
      this.play(a, 'hurt', 1500);
      // it comes apart in bursts of light
      for (let i = 0; i < 5; i++) {
        this.fx.flash(q.x + rnd(-1, 1) * a.r, q.y + rnd(-0.4, 0.4) * a.h, 60, 0xffe0b0, 0.4, 1, i * 0.12);
        this.fx.light(q.x, q.y, 300, 0xffd0a0, 1.6, 0.4, i * 0.12);
      }
      for (let i = 0; i < 9; i++) {
        const an = (i / 9) * 6.28 + rnd(-0.3, 0.3);
        const len = rnd(0.7, 1.25) * Math.max(a.h, 150 * this.fx.k);
        this.fx.shape(1 - i * 0.06, (p, u) => {
          const [x, y] = this.toScreen(q.x, q.y);
          const l = len * Math.min(1, u * 1.8);
          beam(p, x, y, x + Math.cos(an + u * 0.3) * l, y + Math.sin(an + u * 0.3) * l, 30 * this.fx.k * u, 0xffdf9a, 0.8 * (1 - u * u));
        }, i * 0.07);
      }
      this.shake(10, 900);
      await this.wait(560);
      void this.tl.to(a, { flash: 1 }, 110);
      await this.wait(110);
      this.host.whiten(0xfff0d8, 0.6, 500);
    }
    for (let i = 0; i < (boss ? 60 : 26); i++)
      this.fx.put(i % 3 ? 'spark' : 'smoke', q.x + rnd(-1, 1) * a.r * 0.8, q.y + rnd(-0.5, 0.5) * a.h, { t: -rnd(0, 0.25), vx: rnd(-30, 30), vy: -rnd(30, 150) * this.fx.k, size: i % 3 ? rnd(6, 14) : rnd(40, 80), color: i % 3 ? 0xf0c8ff : 0x6a3ca0, a: i % 3 ? 1 : 0.4, life: rnd(0.5, 1.1) });
    this.fx.light(q.x, q.y, 240, 0xc890ff, 1.8, 0.7);
    await this.tl.to(a, { alpha: 0, sy: 1.18, sx: 0.8 }, 420, EASE.in);
    a.sx = a.sy = 1;
    if (boss) void this.tl.to(this.cam, { x: 0, z: 1 }, 520);
    this.refresh();
  }

  /** A helper steps in, or a fallen twin gets back up. */
  private async joins(idx: number, hp: number) {
    const a = this.actors.enemy[idx];
    Object.assign(a, { ox: -60 * this.fx.k, oy: 0, alpha: 0, flash: 0.8, flashColor: 0xc8a0ff, sx: 1, sy: 1 });
    this.play(a, 'idle');
    this.shown.enemy[idx].hp = hp;
    sfx('encounter');
    const q = this.pt(a);
    this.fx.ring(a.x, q.foot, 10, 70, 0xc8a0ff, 0.6, { flat: 0.32 });
    await this.tl.to(a, { ox: 0, alpha: 1, flash: 0 }, 380, EASE.out);
    this.tags('enemy', idx);
    this.refresh();
  }

  /** A foe changes colour, in a burst of the new one. */
  private recolour(idx: number, tint: number) {
    const a = this.actors.enemy[idx];
    const t = strong(tint);
    if (a.tint === t) return;
    a.tint = t;
    a.hue = tint;
    const q = this.pt(a);
    sfx('buff');
    this.fx.flash(q.x, q.y, (a.r / this.fx.k) * 1.8, tint, 0.6, 1);
    this.fx.ring(q.x, q.y, 20, (a.r / this.fx.k) * 2, tint, 0.6);
    this.fx.sparks(q.x, q.y, 20, tint, { kind: 'star', speed: 150, size: 16, g: 0, spread: 30, life: 0.9 });
    this.fx.light(q.x, q.y, 300, tint, 2.4, 0.8);
  }

  private learn(idx: number, element: Element) {
    const a = this.actors.enemy[idx];
    a.aura = ELEMENT_TINT[element];
    const q = this.pt(a);
    sfx('buff');
    this.fx.flash(q.x, q.y, (a.r / this.fx.k) * 1.8, a.aura, 0.5, 0.9);
  }

  // ------------------------------------------------------------------ the end

  private async finish() {
    const st = game();
    syncHeroes(this.b);
    const r = this.b.over!;
    this.auto = false;
    this.hud.rest('');
    if (r === 'win') {
      playMusic('victory');
      this.actors.hero.forEach((a, i) => this.b.heroes[i].hp > 0 && this.play(a, 'victory'));
      void this.tl.to(this.cam, { x: this.W * 0.05, z: 1.12 }, 900);
      void this.tl.to(this.view, { lean: 0.8 }, 900);
      const rw = rewards(this.b);
      st.gold += rw.gold;
      await ui.say(`Victory! The party gains ${rw.xp} XP and ${rw.gold} gold.`);
      const lv: string[] = [];
      const up: Record<string, Actor> = {};
      for (const [i, h] of st.party.entries()) {
        const got = gainXp(h, rw.xp);
        for (const m of got) up[m] = this.actors.hero[i];
        lv.push(...got);
      }
      for (const m of lv) {
        if (up[m]) this.levelUp(up[m]);
        sfx('levelup');
        await ui.say(m);
      }
      for (const m of gainShardSp(st, spForXp(rw.xp))) {
        sfx('holy');
        await ui.say(m);
      }
      for (const d of [...rw.drops, ...takeStolen(this.b)]) {
        addItem(st, d, 1);
        await ui.say(`Found ${ITEMS[d].name}!`);
      }
    } else if (r === 'lose' && this.o.loseOk) await this.wait(600);
    else if (r === 'lose') {
      playMusic('gameover');
      await this.wait(600);
      await ui.say('The party has fallen...');
    } else takeStolen(this.b).forEach((d) => addItem(st, d, 1));
    // fainted heroes get back up with 1 HP after a won or fled battle
    if (r !== 'lose' || this.o.loseOk) for (const h of st.party) if (h.hp <= 0) h.hp = 1;
    await this.tl.to(this.view, { fade: 1 }, 300);
    if (r !== 'lose' && this.prevMusic) playMusic(this.prevMusic);
    this.destroy();
    this.done(r);
  }

  private levelUp(a: Actor) {
    const { fx } = this;
    const q = this.pt(a);
    fx.shaft(q.x, q.foot, 84, 0xffc860, 1.3, 0.8);
    for (let i = 0; i < 3; i++) fx.ring(q.x, q.foot, 26, 40, 0xffe09a, 0.9, { flat: 0.32, delay: i * 0.16, dy: -(q.h / fx.k) * 1.1 });
    for (let i = 0; i < 16; i++) fx.put(i % 3 ? 'spark' : 'star', q.x + rnd(-1, 1) * q.r, q.foot - rnd(0, 0.4) * q.h, { t: -rnd(0, 0.5), vy: -rnd(50, 140) * fx.k, size: rnd(7, 15), color: 0xffe6a0, life: rnd(0.7, 1.2), vr: 1 });
    fx.light(q.x, q.y, 260, 0xffd080, 2, 1.2);
  }

  destroy() {
    if (this.dead) return;
    this.dead = true;
    window.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('keydown', this.onKey);
    this.hud.destroy();
  }
}

/** A colour strong enough to read as a change, without blacking out the paint. */
function strong(c: number) {
  return mix(c, 0xffffff, 0.22);
}
