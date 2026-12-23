/** Spell and weapon effects: particles, shapes that live for a moment, and the lights they throw on the scene. */
import type { Light, Painter } from '../engine/api';

type Dot = Parameters<Painter['dot']>[0];
interface P {
  kind: Dot;
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  drag: number;
  size: number;
  grow: number;
  color: number;
  color2?: number;
  a: number;
  t: number;
  life: number;
  rot: number;
  vr: number;
  add: boolean;
  sx?: number;
}
interface Shape {
  t: number;
  life: number;
  draw(p: Painter, u: number): void;
}
interface Flare {
  x: number;
  y: number;
  r: number;
  color: number;
  k: number;
  t: number;
  life: number;
}

export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const TAU = Math.PI * 2;

export function mix(a: number, b: number, t: number) {
  const f = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s;
  return f(16) | f(8) | f(0);
}

/** A tapered line of light. */
export function beam(p: Painter, x0: number, y0: number, x1: number, y1: number, w: number, color: number, alpha: number, add = true) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  p.sprite('#streak', (x0 + x1) / 2, (y0 + y1) / 2, 1, { rot: Math.atan2(y1 - y0, x1 - x0), sx: len / 116, sy: w / 14, tint: color, alpha, add, lit: 0 });
}

export class Fx {
  private ps: P[] = [];
  private shapes: Shape[] = [];
  private flares: Flare[] = [];
  /** unit of size: 1 on a 390 px wide phone */
  constructor(public k = 1) {}

  get idle() {
    return !this.ps.length && !this.shapes.length;
  }

  put(kind: Dot, x: number, y: number, o: Partial<P> & { life: number; size: number; color: number }) {
    if (this.ps.length > 420) this.ps.shift();
    this.ps.push({ kind, x, y, vx: 0, vy: 0, g: 0, drag: 0, grow: 0, a: 1, t: 0, rot: 0, vr: 0, add: true, ...o });
  }
  shape(life: number, draw: Shape['draw'], delay = 0) {
    this.shapes.push({ t: -delay, life, draw });
  }
  light(x: number, y: number, r: number, color: number, k: number, life: number, delay = 0) {
    this.flares.push({ x, y, r: r * this.k, color, k, t: -delay, life });
  }

  update(dt: number) {
    for (const q of this.ps) {
      q.t += dt;
      if (q.t < 0) continue;
      q.vy += q.g * dt;
      const d = Math.exp(-q.drag * dt);
      q.vx *= d;
      q.vy *= d;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.rot += q.vr * dt;
    }
    this.ps = this.ps.filter((q) => q.t < q.life);
    for (const s of this.shapes) s.t += dt;
    this.shapes = this.shapes.filter((s) => s.t < s.life);
    for (const f of this.flares) f.t += dt;
    this.flares = this.flares.filter((f) => f.t < f.life);
  }

  lights(cam: (x: number, y: number) => [number, number]): Light[] {
    return this.flares.filter((f) => f.t >= 0).map((f) => {
      const u = f.t / f.life;
      const [x, y] = cam(f.x, f.y);
      const e = Math.min(1, u * 8) * (1 - u) ** 1.4 * (0.88 + 0.12 * Math.sin(f.t * 57));
      return { x, y, r: f.r, color: f.color, k: f.k * e, z: f.r * 0.3 };
    });
  }

  /** `cam` maps field coordinates to the screen. */
  draw(p: Painter, cam: (x: number, y: number) => [number, number]) {
    for (const s of this.shapes) if (s.t >= 0) s.draw(p, s.t / s.life);
    for (const q of this.ps) {
      if (q.t < 0) continue;
      const u = q.t / q.life;
      const [x, y] = cam(q.x, q.y);
      const a = q.a * Math.min(1, u * 9) * (u > 0.45 ? 1 - (u - 0.45) / 0.55 : 1);
      const size = Math.max(0.4, q.size * this.k * (1 + q.grow * u));
      p.dot(q.kind, x, y, size, q.color2 !== undefined ? mix(q.color, q.color2, u) : q.color, a, { rot: q.rot, add: q.add, sx: q.sx });
    }
  }

  // ------------------------------------------------------------------ building blocks

  sparks(x: number, y: number, n: number, color: number, o: { speed?: number; up?: number; size?: number; life?: number; spread?: number; kind?: Dot; g?: number } = {}) {
    const { speed = 130, up = 0, size = 9, life = 0.6, spread = 6, kind = 'spark', g = 160 } = o;
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU);
      const v = rnd(0.25, 1) * speed * this.k;
      this.put(kind, x + rnd(-spread, spread) * this.k, y + rnd(-spread, spread) * this.k, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - up * this.k, g: g * this.k, drag: 2.4, size: rnd(0.5, 1.2) * size, color, color2: mix(color, 0xffffff, 0.2), life: rnd(0.5, 1) * life, rot: a, vr: rnd(-3, 3) });
    }
  }
  ring(x: number, y: number, r0: number, r1: number, color: number, life: number, o: { flat?: number; alpha?: number; delay?: number; dy?: number } = {}) {
    const k = this.k;
    this.shape(life, (p, u) => {
      const e = 1 - (1 - u) ** 2.4;
      const r = (r0 + (r1 - r0) * e) * k;
      const [sx, sy] = this.cam(x, y + (o.dy ?? 0) * k * e);
      p.sprite('#ring', sx, sy, 1, { sx: r / 100, sy: (r * (o.flat ?? 1)) / 100, tint: color, alpha: (o.alpha ?? 0.9) * (1 - u) ** 1.2, add: true, lit: 0 });
    }, o.delay);
  }
  flash(x: number, y: number, r: number, color: number, life = 0.35, alpha = 0.9, delay = 0) {
    this.shape(life, (p, u) => {
      const [sx, sy] = this.cam(x, y);
      p.glow(sx, sy, r * this.k * (0.6 + u * 0.8), color, alpha * (1 - u) ** 1.6);
    }, delay);
  }
  shaft(x: number, y: number, w: number, color: number, life: number, alpha = 0.8, delay = 0) {
    this.shape(life, (p, u) => {
      const [sx, sy] = this.cam(x, y);
      const a = Math.sin(Math.min(1, u * 1.15) * Math.PI) * alpha;
      const h = sy + 40;
      const ww = w * this.k * (0.5 + 0.5 * Math.sin(Math.min(1, u * 2) * 1.57));
      p.sprite('#shaft', sx, sy - h / 2 + 24, 1, { sx: ww / 128, sy: h / 256, tint: color, alpha: a, add: true, lit: 0 });
      p.sprite('#shaft', sx, sy - h / 2 + 24, 1, { sx: (ww * 0.4) / 128, sy: h / 256, tint: 0xffffff, alpha: a * 0.8, add: true, lit: 0 });
      p.glow(sx, sy, ww * 0.95, color, a * 0.7, { sy: 0.4 });
    }, delay);
  }
  /** set each frame by the scene */
  cam: (x: number, y: number) => [number, number] = (x, y) => [x, y];

  /** A crescent of light swept through a target. */
  slash(x: number, y: number, dir: 1 | -1, color: number, size = 74, tilt = -0.5, delay = 0) {
    const k = this.k;
    this.shape(0.3, (p, u) => {
      const [cx, cy] = this.cam(x, y);
      const r = size * k;
      const head = Math.min(1, u * 2.6);
      const fade = u < 0.35 ? 1 : 1 - (u - 0.35) / 0.65;
      for (let i = 0; i < 22; i++) {
        const v = i / 21;
        if (v > head) break;
        const a = -1.35 + v * 2.7;
        const thick = Math.sin(v * Math.PI) ** 0.8 * (0.55 + 0.45 * (v / head));
        // an ellipse seen edge-on, tilted: the blade's path
        const ex = Math.cos(a) * r * 0.5 - r * 0.28;
        const ey = Math.sin(a) * r;
        const c = Math.cos(tilt);
        const s = Math.sin(tilt);
        const px = cx + dir * (ex * c - ey * s);
        const py = cy + ex * s + ey * c;
        const tx = -Math.sin(a) * 0.5;
        const ty = Math.cos(a);
        const rot = Math.atan2(tx * s + ty * c, dir * (tx * c - ty * s));
        p.sprite('#streak', px, py, 1, { rot, sx: (r * 0.36) / 116, sy: (thick * 20 * k) / 14, tint: color, alpha: 0.5 * fade, add: true, lit: 0 });
        p.sprite('#streak', px, py, 1, { rot, sx: (r * 0.3) / 116, sy: (thick * 7 * k) / 14, tint: 0xffffff, alpha: 0.85 * fade, add: true, lit: 0 });
      }
    }, delay);
    this.light(x, y, 150, color, 1.6, 0.25, delay);
  }

  bolt(x: number, y: number, color: number, delay = 0) {
    const k = this.k;
    const make = () => {
      const pts: [number, number][] = [];
      let px = x + rnd(-50, 50) * k;
      const n = 9;
      for (let i = 0; i <= n; i++) {
        const v = i / n;
        pts.push([px * (1 - v) + x * v + (i && i < n ? rnd(-20, 20) * k : 0), -30 + (y + 30 * k + 30) * v]);
        px += rnd(-10, 10) * k;
      }
      return pts;
    };
    let pts = make();
    let last = -1;
    this.shape(0.42, (p, u) => {
      const st = Math.floor(u * 5);
      if (st !== last) {
        last = st;
        pts = make();
      }
      const a = (1 - u) ** 0.7 * (st % 2 ? 0.65 : 1);
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = this.cam(...pts[i - 1]);
        const [x1, y1] = this.cam(...pts[i]);
        const ex = (x1 - x0) * 0.14;
        const ey = (y1 - y0) * 0.14;
        beam(p, x0 - ex, y0 - ey, x1 + ex, y1 + ey, 26 * k, color, a * 0.5);
        beam(p, x0 - ex, y0 - ey, x1 + ex, y1 + ey, 8 * k, 0xffffff, a);
        if (i % 3 === 1) beam(p, x1, y1, x1 + (i % 2 ? 40 : -46) * k, y1 + 30 * k, 7 * k, color, a * 0.7);
      }
    }, delay);
    this.light(x, y, 320, color, 3.4, 0.45, delay);
    this.flash(x, y, 90, color, 0.4, 1, delay);
  }

  /** ice spears that fall, stick and burst */
  icicle(x: number, y: number, len: number, delay: number) {
    const k = this.k;
    const lean = rnd(-0.16, 0.16);
    this.shape(0.75, (p, u) => {
      const fall = Math.min(1, u / 0.26) ** 2;
      const a = u < 0.62 ? 1 : 1 - (u - 0.62) / 0.38;
      const l = len * k;
      const [sx, sy] = this.cam(x + lean * (1 - fall) * 260 * k, y - (1 - fall) * 260 * k);
      const dx = -Math.sin(lean) * l;
      const dy = -Math.cos(lean) * l;
      beam(p, sx, sy, sx - dx * -1, sy + dy, 34 * k, 0x3a9cf0, a * 0.55);
      beam(p, sx, sy, sx - dx * -1, sy + dy, 20 * k, 0x9fe4ff, a, false);
      beam(p, sx - 2 * k, sy, sx - dx * -1 - 2 * k, sy + dy, 7 * k, 0xffffff, a);
    }, delay);
    for (let i = 0; i < 7; i++) this.put('spark', x + rnd(-6, 6), y - rnd(0, len * k), { t: -delay - 0.46, vx: rnd(-90, 90) * k, vy: rnd(-120, 10) * k, g: 260 * k, size: rnd(5, 11), color: 0xc8f2ff, life: rnd(0.3, 0.6) });
    this.put('smoke', x, y, { t: -delay - 0.18, vx: rnd(-20, 20), vy: -8, size: rnd(40, 60), grow: 0.8, color: 0xbfe8ff, a: 0.35, life: 0.8 });
  }

  fire(x: number, y: number, r: number, delay = 0, n = 26) {
    const k = this.k;
    // a solid body of flame under the glow, so fire stays orange over any ground
    for (let i = 0; i < n * 0.6; i++) this.put('smoke', x + rnd(-0.5, 0.5) * r * k, y + rnd(-0.1, 0.35) * r * k, { t: -delay - rnd(0, 0.25), vx: rnd(-14, 14), vy: -rnd(60, 150) * k, drag: 1, size: rnd(0.6, 1.05) * r, grow: -0.6, color: 0xff7a1c, color2: 0x9c1c08, a: 0.62, life: rnd(0.45, 0.75), rot: rnd(0, 6), vr: rnd(-3, 3), add: false });
    for (let i = 0; i < n; i++) {
      const w = rnd(-1, 1);
      this.put('smoke', x + w * r * 0.55 * k, y + rnd(-0.1, 0.35) * r * k, { t: -delay - rnd(0, 0.28), vx: -w * r * 0.5 * k + rnd(-12, 12), vy: -rnd(70, 190) * k * (1.1 - Math.abs(w) * 0.6), drag: 1, size: rnd(0.45, 0.95) * r, grow: -0.65, color: i % 3 ? 0xff9a30 : 0xffe08a, color2: 0xc02408, a: 0.75, life: rnd(0.4, 0.75), rot: rnd(0, 6), vr: rnd(-3, 3) });
    }
    for (let i = 0; i < n * 0.6; i++) this.put('spark', x + rnd(-0.5, 0.5) * r * k, y + rnd(-0.3, 0.3) * r * k, { t: -delay - rnd(0, 0.3), vx: rnd(-60, 60) * k, vy: -rnd(120, 300) * k, drag: 1.4, size: rnd(4, 9), color: 0xffd070, color2: 0xff4010, life: rnd(0.5, 1.1) });
    for (let i = 0; i < 5; i++) this.put('smoke', x + rnd(-0.4, 0.4) * r * k, y - r * 0.6 * k, { t: -delay - 0.3 - rnd(0, 0.2), vx: rnd(-14, 14), vy: -rnd(40, 80) * k, size: r * 0.7, grow: 0.8, color: 0x2a1a22, a: 0.32, life: 0.9, add: false });
    this.flash(x, y, r * 2, 0xff8030, 0.55, 0.85, delay);
    this.light(x, y - r * 0.3 * k, 330, 0xff8a3a, 3, 0.8, delay);
  }
}
