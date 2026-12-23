/** Spell and weapon effects: particles, shapes that live for a moment, and the lights they throw on the scene. */
import type { Light, Painter } from '../engine/api';
import { prop } from './props';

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

/** drops what has run its course, in place */
function keep(list: { t: number; life: number }[]) {
  let n = 0;
  for (let i = 0; i < list.length; i++) if (list[i].t < list[i].life) list[n++] = list[i];
  list.length = n;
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
    if (this.ps.length > 340) return;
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
    keep(this.ps);
    for (const s of this.shapes) s.t += dt;
    keep(this.shapes);
    for (const f of this.flares) f.t += dt;
    keep(this.flares);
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

  /** lightning: a trunk that strikes again and again, with forks */
  bolt(x: number, y: number, color: number, delay = 0) {
    const k = this.k;
    type Pt2 = [number, number];
    const crooked = (ax: number, ay: number, bx: number, by: number, n: number, amp: number) => {
      const pts: Pt2[] = [];
      for (let i = 0; i <= n; i++) {
        const v = i / n;
        const off = i && i < n ? rnd(-amp, amp) * k : 0;
        pts.push([ax + (bx - ax) * v + off, ay + (by - ay) * v + (i && i < n ? rnd(-6, 6) * k : 0)]);
      }
      return pts;
    };
    const make = () => {
      const trunk = crooked(x + rnd(-70, 70) * k, -30, x, y, 13, 17);
      const forks = [3, 5, 7, 9].map((i) => {
        const [fx, fy] = trunk[i];
        const side = Math.random() < 0.5 ? -1 : 1;
        return crooked(fx, fy, fx + side * rnd(36, 90) * k, fy + rnd(40, 110) * k, 5, 9);
      });
      return { trunk, forks };
    };
    let now = make();
    let last = -1;
    const line = (p: Painter, pts: Pt2[], w: number, a: number) => {
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = this.cam(...pts[i - 1]);
        const [x1, y1] = this.cam(...pts[i]);
        const ex = (x1 - x0) * 0.32;
        const ey = (y1 - y0) * 0.32;
        const f = w * (1 - (0.4 * i) / pts.length);
        beam(p, x0 - ex, y0 - ey, x1 + ex, y1 + ey, f * 4.6, color, a * 0.42);
        beam(p, x0 - ex, y0 - ey, x1 + ex, y1 + ey, f, 0xffffff, a);
      }
    };
    this.shape(0.46, (p, u) => {
      const st = Math.floor(u * 5);
      if (st !== last) {
        last = st;
        now = make();
      }
      const a = (1 - u) ** 0.6 * (st % 2 ? 0.55 : 1);
      line(p, now.trunk, 8 * k, a);
      for (const f of now.forks) line(p, f, 4 * k, a * 0.8);
      const [gx, gy] = this.cam(x, y);
      p.glow(gx, gy, 70 * k, color, a * 0.8, { sy: 0.35 });
    }, delay);
    this.light(x, y, 340, color, 3.4, 0.5, delay);
    this.flash(x, y - 20 * k, 80, color, 0.35, 0.8, delay);
  }

  /** a ring of ice crystals that burst out of the ground round something, stand, and shatter */
  crystals(x: number, y: number, r: number, h: number, delay = 0) {
    const k = this.k;
    const life = 1.05;
    const n = 9;
    const cs = Array.from({ length: n }, (_, i) => {
      const v = (i / (n - 1)) * 2 - 1;
      return { x: v * r * 0.95 + rnd(-4, 4) * k, y: rnd(-3, 3) * k + (i % 2 ? 7 : -5) * k, h: h * (1.02 - Math.abs(v) * 0.42) * rnd(0.72, 1.05), w: rnd(0.24, 0.32), rot: v * 0.5 + rnd(-0.07, 0.07), d: Math.abs(v) * 0.1 + rnd(0, 0.03) };
    }).sort((a, b) => a.y - b.y);
    this.shape(life, (p, u) => {
      const t = u * life;
      const out = t > 0.72 ? 1 - (t - 0.72) / (life - 0.72) : 1;
      const [gx, gy] = this.cam(x, y);
      p.glow(gx, gy, r * 1.7, 0x58b8ff, 0.55 * out, { sy: 0.4 });
      for (const c of cs) {
        const e = Math.min(1, Math.max(0, (t - c.d) / 0.13));
        if (e <= 0) continue;
        const up = e < 1 ? 1 - (1 - e) ** 2 : 1 + 0.05 * Math.exp(-(t - c.d) * 14);
        prop(p, 'ice', gx + c.x, gy + c.y, c.h * c.w, c.h * up, c.rot, { alpha: 0.94 * out });
      }
    }, delay);
    for (const c of cs) {
      const top = c.h * 0.6;
      for (let i = 0; i < 4; i++) this.put('spark', x + c.x + Math.sin(c.rot) * top, y - rnd(0.2, 1) * top, { t: -delay - 0.72 - rnd(0, 0.08), vx: rnd(-110, 110) * k, vy: rnd(-150, 20) * k, g: 300 * k, size: rnd(5, 11), color: 0xc8f2ff, life: rnd(0.35, 0.7) });
      if (Math.random() < 0.6) this.put('smoke', x + c.x, y, { t: -delay - c.d, vx: c.x * 0.8, vy: -14 * k, size: rnd(36, 58), grow: 0.9, color: 0xbfe8ff, a: 0.3, life: 0.9 });
    }
    for (let i = 0; i < 10; i++) this.put('snow', x + rnd(-1.2, 1.2) * r, y - rnd(0.2, 1.3) * h, { t: -delay - rnd(0.05, 0.4), vx: rnd(-12, 12), vy: rnd(10, 34) * k, size: rnd(4, 8), color: 0xf0fbff, life: rnd(0.6, 1.1), vr: 2 });
  }

  /** tongues of flame standing on the ground at y, with embers and smoke */
  fire(x: number, y: number, r: number, h: number, delay = 0, life = 0.95) {
    const k = this.k;
    const ts = Array.from({ length: 9 }, (_, i) => {
      const v = (i / 8) * 2 - 1 + rnd(-0.12, 0.12);
      return { x: v * r * 0.85, y: rnd(-7, 8) * k, h: h * (1.1 - Math.abs(v) * 0.55) * rnd(0.6, 1.2), w: r * rnd(0.6, 1.05), p: rnd(0, 6), q: rnd(11, 17), lean: -v * 0.16, d: Math.abs(v) * 0.09 };
    });
    this.shape(life, (p, u) => {
      const t = u * life;
      const [gx, gy] = this.cam(x, y);
      const end = u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1;
      p.glow(gx, gy - h * 0.35, r * 2.1, 0xff6a18, 0.5 * end);
      for (const [size, tint, alpha, add] of [[1.08, 0xd03a08, 0.5, false], [0.86, 0xff6a10, 0.72, false], [0.58, 0xffb030, 0.8, false], [0.36, 0xffe89a, 0.7, true]] as const)
        for (const f of ts) {
          const e = Math.min(1, Math.max(0, (t - f.d) / 0.16));
          if (e <= 0) continue;
          const fl = 0.86 + 0.16 * Math.sin(t * f.q + f.p) + 0.08 * Math.sin(t * 31 + f.p * 3);
          const hh = f.h * e * fl * (0.35 + 0.65 * end) * size;
          prop(p, 'flame', gx + f.x, gy + f.y - (1 - size) * f.w * 0.2, f.w * size * (0.6 + 0.4 * end), hh, f.lean + 0.13 * Math.sin(t * 9 + f.p), { tint, alpha: alpha * Math.min(1, end * 1.5), add });
        }
    }, delay);
    for (let i = 0; i < 18; i++) this.put('spark', x + rnd(-0.8, 0.8) * r, y - rnd(0, 0.6) * h, { t: -delay - rnd(0.05, 0.6), vx: rnd(-50, 50) * k, vy: -rnd(110, 280) * k, drag: 1.3, size: rnd(4, 9), color: 0xffd070, color2: 0xff4010, life: rnd(0.5, 1.1) });
    for (let i = 0; i < 6; i++) this.put('smoke', x + rnd(-0.5, 0.5) * r, y - h * 0.8, { t: -delay - 0.25 - rnd(0, 0.4), vx: rnd(-14, 14), vy: -rnd(40, 80) * k, size: rnd(40, 70), grow: 0.9, color: 0x2a1a22, a: 0.34, life: 0.9, add: false });
    this.light(x, y - h * 0.4, 330, 0xff7a2a, 3, life, delay);
  }

  /** a puff of dust where feet push off or a weight comes down */
  dust(x: number, y: number, n = 6, color = 0xcdbfa8, wide = 1) {
    const k = this.k;
    for (let i = 0; i < n; i++) this.put('smoke', x + rnd(-14, 14) * k * wide, y - rnd(0, 5) * k, { vx: rnd(-46, 46) * k * wide, vy: -rnd(6, 26) * k, drag: 2.2, size: rnd(20, 38), grow: 0.9, color, a: 0.36, add: false, life: rnd(0.35, 0.65) });
  }
}
