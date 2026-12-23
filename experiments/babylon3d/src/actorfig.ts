/**
 * One living figure (`Fig`): a skinned model or a hand-built one, its clips blended by our own clock, plus motion added on top
 * (hover, lunge, recoil, falling over) for models that lack a clip, and the colour effects every actor shares.
 */
import { B, hex, scene, shadows } from './engine';
import { clamp, clock, ease, onTick } from './clock';
import type { Clone } from './models';
import type { Act, Actor } from './types';

// Babylon would run clips on the wall clock; run them on game time, so they pause, speed up and step with everything else.
scene.animationsEnabled = false;
onTick((dt) => {
  scene.animationsEnabled = true;
  (scene as unknown as { _animate(ms: number): void })._animate(dt);
  scene.animationsEnabled = false;
});

export const LOOPS = new Set<Act>(['idle', 'walk', 'run', 'defend', 'ready', 'dead', 'sleep']);
/** motions the figure can do as a whole, without a clip */
export type Motion = 'lunge' | 'hop' | 'recoil' | 'fall' | 'rise' | 'spin' | 'nod' | 'back' | 'crouch' | 'cheer';
export interface ActDef {
  clip?: string;
  speed?: number;
  /** when the blow lands, 0..1 */
  hit?: number;
  motion?: Motion;
  ms?: number;
  /** use only this share of the clip */
  to?: number;
  from?: number;
}
export type ActMap = Partial<Record<Act, ActDef>>;

const MOTION_MS: Record<Motion, number> = { lunge: 620, hop: 620, recoil: 420, fall: 900, rise: 950, spin: 700, nod: 700, back: 420, crouch: 300, cheer: 900 };
const WANT: Record<Act, Motion | undefined> = {
  idle: undefined, walk: undefined, run: undefined, ready: undefined, sleep: undefined, dead: undefined,
  attack: 'lunge', attack2: 'spin', cast: 'rise', castLong: 'rise', item: 'nod', defend: 'crouch', hurt: 'recoil', die: 'fall', cheer: 'cheer', talk: 'nod', interact: 'nod', dodge: 'back',
};

export interface FigOpts {
  clone?: Clone;
  /** everything drawn that belongs to it: skinned meshes and attached bits */
  meshes: B.Mesh[];
  mats: Set<B.StandardMaterial>;
  body: B.TransformNode;
  acts: ActMap;
  height: number;
  radius: number;
  hover?: number;
  /** rim light colour */
  rim?: number;
  rimPower?: number;
  /** idle motion of hand-built figures; t in seconds, act = what it is doing, k = progress of a one-shot act (0..1) */
  tick?: (t: number, act: Act, k: number, dt: number) => void;
  paint?: (tint?: number) => void;
  /** glide without steps: bob more */
  floaty?: boolean;
  onDispose?: () => void;
}

interface Playing {
  g: B.AnimationGroup;
  w: number;
}

export class Fig implements Actor {
  root = new B.TransformNode('actor', scene);
  /** leans, falls and hops; between root and body */
  tilt = new B.TransformNode('tilt', scene);
  height: number;
  radius: number;
  flying: boolean;
  act: Act = 'idle';
  meshes: B.Mesh[];
  private t = 0;
  private dur = 0;
  private hold = false;
  private motion?: Motion;
  private cur?: Playing;
  private old: Playing[] = [];
  private blend = 1;
  private blendMs = 1;
  private done?: () => void;
  private off: () => void;
  private from = 0;
  private to = 0;
  private turnK = 1;
  private turnMs = 1;
  private phase = Math.random() * 10;
  private base = new Map<B.StandardMaterial, B.Color3>();
  private flashC: B.Color3 | null = null;
  private flashA = 0;
  private down = 0;
  private gone = false;
  private solid = 1;
  private started = false;
  private o: FigOpts;

  constructor(o: FigOpts) {
    this.o = o;
    this.meshes = o.meshes;
    this.height = o.height;
    this.radius = o.radius;
    this.flying = (o.hover ?? 0) > 0;
    this.root.rotationQuaternion = null;
    this.tilt.parent = this.root;
    o.body.parent = this.tilt;
    for (const g of o.clone?.anims.values() ?? []) g.stop();
    const rim = hex(o.rim ?? 0xbfd8ff).scale((o.rimPower ?? 0.32) * 0.75);
    for (const m of o.mats) {
      this.base.set(m, m.emissiveColor.clone());
      if (m.disableLighting) continue;
      const f = new B.FresnelParameters({ bias: 0.22, power: 1.6, leftColor: rim.add(m.emissiveColor), rightColor: m.emissiveColor.clone() });
      m.emissiveFresnelParameters = f;
      (f as unknown as { rim: B.Color3 }).rim = rim;
      m.emissiveColor = B.Color3.White();
    }
    this.off = onTick((dt) => this.tick(dt));
    void this.play('idle', { blendMs: 0 });
    // don't let a crowd breathe in step
    const g = this.cur?.g;
    if (g) g.goToFrame(g.from + (g.to - g.from) * ((this.phase * 0.37) % 1), true);
    this.tick(0);
  }

  private def(act: Act): ActDef {
    const d = this.o.acts[act];
    if (d) return d;
    if (act === 'ready') return this.def('idle');
    if (act === 'run') return { ...this.def('walk'), speed: 1.6 };
    if (act === 'sleep') return { ...this.def('idle'), speed: 0.35 };
    if (act === 'castLong') return this.o.acts.cast ?? { motion: 'rise' };
    if (act === 'attack2') return this.o.acts.attack ?? { motion: 'spin' };
    return { ...(LOOPS.has(act) ? this.o.acts.idle : {}), motion: WANT[act] };
  }

  timing(act: Act) {
    if (LOOPS.has(act)) return { ms: 800, hit: 0.5 };
    const d = this.def(act);
    const g = d.clip ? this.o.clone?.anims.get(d.clip) : undefined;
    const ms = g && !d.ms ? (this.len(g) * ((d.to ?? 1) - (d.from ?? 0))) / (d.speed ?? 1) : (d.ms ?? (d.motion ? MOTION_MS[d.motion] : 700));
    return { ms, hit: d.hit ?? (act === 'cast' || act === 'castLong' ? 0.55 : 0.45) };
  }
  private len(g: B.AnimationGroup) {
    const fps = g.targetedAnimations[0]?.animation.framePerSecond ?? 60;
    return ((g.to - g.from) / fps) * 1000;
  }

  play(act: Act, o: { speed?: number; hold?: boolean; blendMs?: number } = {}): Promise<void> {
    if (this.gone) return Promise.resolve();
    const loop = LOOPS.has(act);
    if (loop && act === this.act && !this.done && !o.speed && this.started) return Promise.resolve();
    const d = this.def(act);
    this.started = true;
    if (act !== 'die' && act !== 'dead') for (const r of this.riders) void r.play(act, o);
    this.done?.();
    this.done = undefined;
    const wasDown = this.act === 'die' || this.act === 'dead' || this.act === 'sleep';
    this.act = act;
    this.t = 0;
    this.motion = d.motion;
    this.hold = !!o.hold || act === 'die';
    const sp = o.speed ?? 1;
    this.dur = Math.max(1, this.timing(act).ms / sp);
    const g = d.clip ? this.o.clone?.anims.get(d.clip) : this.o.clone && this.o.acts.idle?.clip ? this.o.clone.anims.get(this.o.acts.idle.clip) : undefined;
    this.blendMs = Math.max(1, o.blendMs ?? (wasDown ? 260 : loop ? 180 : 90));
    if (g) this.swap(g, loop || !d.clip, (d.clip ? (d.speed ?? 1) : 1) * sp, d, act);
    if (act === 'dead' && !d.clip) this.down = 1;
    if (loop) return Promise.resolve();
    return new Promise((r) => (this.done = r));
  }

  private swap(g: B.AnimationGroup, loop: boolean, speed: number, d: ActDef, act: Act) {
    if (this.cur?.g === g && loop && this.def(act).clip) {
      g.speedRatio = speed;
      if (g.isPlaying) return;
    }
    this.old = this.old.filter((p) => p.g !== g);
    if (this.cur && this.cur.g !== g) this.old.push(this.cur);
    g.stop();
    const span = g.to - g.from;
    const a = g.from + span * (d.from ?? 0);
    g.start(loop, speed, a, g.from + span * (d.to ?? 1));
    const first = !this.cur;
    this.cur = { g, w: 1 };
    this.blend = first || this.old.length === 0 ? 1 : 0;
    g.setWeightForAllAnimatables(this.blend || 0.001);
  }

  private back() {
    const f = this.done;
    this.done = undefined;
    if (!this.hold) void this.play('idle', { blendMs: 200 });
    f?.();
  }

  private tick(dt: number) {
    if (this.gone || !this.root.isEnabled(false)) return;
    this.t += dt;
    // clip blending
    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt / this.blendMs);
      const k = ease.inOut(this.blend);
      this.cur!.g.setWeightForAllAnimatables(Math.max(0.001, k));
      for (const p of this.old) p.g.setWeightForAllAnimatables(p.w * (1 - k));
      if (this.blend >= 1) {
        for (const p of this.old) p.g.stop();
        this.old = [];
      }
    }
    if (this.turnK < 1) {
      this.turnK = Math.min(1, this.turnK + dt / this.turnMs);
      this.root.rotation.y = this.from + (this.to - this.from) * ease.inOut(this.turnK);
    }
    const loop = LOOPS.has(this.act);
    const k = loop ? 0 : clamp(this.t / this.dur, 0, 1);
    this.pose(k, dt);
    this.o.tick?.(clock.now / 1000 + this.phase, this.act, k, dt / 1000);
    if (!loop) {
      const left = this.dur - this.t;
      if (this.hold && left < 34 && this.cur && this.def(this.act).clip) this.cur.g.speedRatio = 0.0001;
      // leave a clip just before its last frame, so it never stops dead
      if (this.done && left <= (this.hold ? 0 : 60)) this.back();
    }
  }

  /** the whole-body motion on top of the clip */
  private pose(k: number, dt: number) {
    const t = clock.now / 1000 + this.phase;
    const tl = this.tilt;
    const h = this.height;
    let x = 0;
    let y = this.o.hover ?? 0;
    let z = 0;
    let rx = 0;
    let ry = 0;
    let rz = 0;
    let s = 1;
    if (this.flying) y += Math.sin(t * 2.1) * 0.05 * (this.o.floaty ? 1.6 : 1) * Math.min(1.6, h);
    const bell = Math.sin(Math.PI * k);
    switch (this.motion) {
      case 'lunge':
        if (k < 0.3) { z = -0.12 * ease.out(k / 0.3); rx = -0.18 * ease.out(k / 0.3); }
        else { const q = (k - 0.3) / 0.7; const p = q < 0.25 ? ease.out(q / 0.25) : 1 - ease.inOut((q - 0.25) / 0.75); z = -0.12 * (1 - q) + 0.42 * p; rx = 0.32 * p; }
        z *= Math.max(0.8, h * 0.7);
        break;
      case 'hop': y += bell * 0.35 * h; z = bell * 0.2; break;
      case 'recoil': { const p = Math.sin(Math.PI * Math.sqrt(k)); z = -0.16 * p * h; rx = -0.22 * p; x = Math.sin(k * 40) * 0.03 * (1 - k); break; }
      case 'rise': y += ease.inOut(clamp(k * 2.4, 0, 1)) * (1 - ease.in(clamp(k * 3 - 2, 0, 1))) * 0.18 * h; rx = -0.16 * bell; s = 1 + 0.05 * bell; break;
      case 'spin': ry = ease.inOut(k) * Math.PI * 2; z = bell * 0.3 * h; break;
      case 'nod': rx = 0.12 * Math.sin(k * Math.PI * 2) ; break;
      case 'back': z = -bell * 0.5; break;
      case 'crouch': s = 0.94; rx = -0.06; break;
      case 'cheer': y += Math.abs(Math.sin(k * Math.PI * 2)) * 0.22 * h; break;
      default:
    }
    const dying = this.motion === 'fall';
    const down = dying ? ease.in(k) : this.act === 'dead' && !this.o.acts.dead?.clip ? 1 : 0;
    this.down += (down - this.down) * (down > this.down ? 1 : Math.min(1, dt / 160));
    if (this.down > 0.001) {
      y *= 1 - this.down;
      rz = this.down * 1.35;
      y += this.down * this.radius * 0.35;
    }
    tl.position.set(x, y, z);
    tl.rotation.set(rx, ry, rz);
    tl.scaling.setAll(s);
  }

  turn(yaw: number, ms = 0) {
    const a = this.root.rotation.y;
    let d = (yaw - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    this.from = a;
    this.to = a + d;
    if (ms <= 0) {
      this.turnK = 1;
      this.root.rotation.y = a + d;
    } else {
      this.turnK = 0;
      this.turnMs = ms;
    }
  }

  flash(color: B.Color3 | null, amount = 0.7) {
    this.flashC = amount > 0 ? color : null;
    this.flashA = color ? amount : 0;
    this.glow();
    for (const r of this.riders) r.flash(color, amount);
  }
  private glow() {
    const add = this.flashC ? this.flashC.scale(this.flashA) : B.Color3.Black();
    for (const [m, base] of this.base) {
      const f = m.emissiveFresnelParameters as (B.FresnelParameters & { rim?: B.Color3 }) | undefined;
      if (f?.rim) {
        f.leftColor = f.rim.add(base).add(add);
        f.rightColor = base.add(add);
      } else m.emissiveColor = base.add(add);
    }
  }
  /** for builders: a glowing part changed its own light */
  setGlow(m: B.StandardMaterial, c: B.Color3) {
    this.base.set(m, c.clone());
    this.glow();
  }

  /** adds motion and recolouring to a finished person */
  extend(tick: FigOpts['tick'], paint: FigOpts['paint']) {
    if (tick) this.o.tick = tick;
    this.o.paint = paint;
  }
  /** Sits this one on another's back: it follows the mount and does what the mount does. */
  asRider(mount: Fig, y: number, z: number) {
    this.root.parent = mount.tilt;
    this.root.position.set(0, y, z);
    this.o.acts = { ...this.o.acts, idle: { clip: 'Sit_Chair_Idle' }, walk: { clip: 'Sit_Chair_Idle' }, run: { clip: 'Sit_Chair_Idle' }, ready: { clip: 'Sit_Chair_Idle' } };
    this.act = 'die';
    void this.play('idle', { blendMs: 1 });
    mount.riders.push(this);
    mount.meshes.push(...this.meshes);
    mount.height = Math.max(mount.height, y + this.height * 0.8);
  }
  riders: Fig[] = [];

  recolor(tint?: number) {
    this.o.paint?.(tint);
  }

  fade(v: number) {
    this.solid = clamp(v, 0, 1);
    const on = this.solid > 0.01;
    for (const r of this.riders) r.fade(v);
    for (const m of this.meshes) {
      m.visibility = this.solid;
      m.isVisible = on;
    }
    for (const m of this.o.mats) m.needDepthPrePass = this.solid < 0.99;
  }

  setVisible(v: boolean) {
    this.root.setEnabled(v);
  }

  dispose() {
    if (this.gone) return;
    this.gone = true;
    this.off();
    const f = this.done;
    this.done = undefined;
    for (const m of this.meshes) shadows.removeShadowCaster(m, false);
    for (const r of this.riders) r.dispose();
    this.o.onDispose?.();
    this.o.clone?.dispose();
    this.root.dispose(false, false);
    for (const m of this.o.mats) m.dispose(false, false);
    f?.();
  }
}
