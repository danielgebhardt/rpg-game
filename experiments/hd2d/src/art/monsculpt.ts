/**
 * A tiny sculpting tool for detailed pixel monsters. Shapes (balls, limbs, plates) are pressed into a height map,
 * each with a material; `render` then lights the relief from the top left with cast shadows, occlusion, texture and a
 * cool back light, and maps the result onto short hue-shifted colour ramps, so it reads as pixel art and not as a 3D render.
 * x runs right, y down, z toward the viewer, all in sprite pixels.
 */
import { PixelCanvas, mix, type RGB } from '../../core/engine/pixel';

export type Tex = 'smooth' | 'skin' | 'fur' | 'scale' | 'feather' | 'moss' | 'stone' | 'membrane' | 'metal' | 'cloth' | 'goo' | 'wood' | 'bone';
export interface Mat {
  ramp: RGB[];
  tex: Tex;
  /** strength of the surface pattern, 1 = usual */
  bump?: number;
  /** size of the pattern in pixels */
  size?: number;
  gloss?: number;
  /** 0..1: how much of the shadow others cast on it shows (faces under fringes stay readable) */
  shade?: number;
  /** its own light: pixels go into the glow layer too */
  glow?: number;
}
export type P2 = [number, number];
/** x, y, z, radius */
export type P4 = [number, number, number, number];

const EMPTY = -1e6;
const LX = -0.5;
const LY = -0.62;
const LZ = 0.6;

export function toHsl(c: RGB): [number, number, number] {
  const r = ((c >> 16) & 255) / 255;
  const g = ((c >> 8) & 255) / 255;
  const b = (c & 255) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  if (d < 1e-4) return [250, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
export function fromHsl(h: number, s: number, l: number): RGB {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return (f(0) << 16) | (f(8) << 8) | f(4);
}
/** Turns a hue part of the way toward another, the short way round. */
const toward = (h: number, to: number, t: number) => h + (((to - h + 540) % 360) - 180) * t;

/** Seven tones around a colour: shadows lean to violet blue, lights to warm yellow. `range` widens the contrast. */
export function ramp(base: RGB, range = 1): RGB[] {
  const [h, s, l] = toHsl(base);
  const out: RGB[] = [];
  for (let i = 0; i < 7; i++) {
    const t = (i - 3.6) / 3.6;
    if (t < 0) out.push(fromHsl(toward(h, 262, -t * 0.3), Math.max(s, 0.1) * (1 + t * 0.12), l * (1 + t * 0.8 * range)));
    else out.push(fromHsl(toward(h, 56, t * 0.35), s * (1 - t * 0.15), l + (Math.min(0.97, l + 0.36) - l) * t * 1.35 * range));
  }
  return out;
}

const hash = (x: number, y: number) => {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export { hash };
export function noise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + hash(xi + 1, yi + 1)) * u * v;
}

/** Overlapping rounded tongues (scales, feathers) laid along +u: tone offset at a point. */
function tongues(u: number, v: number, s: number, long: number) {
  const L = s * long;
  const r0 = Math.floor(u / L) - 1;
  let prev = -99;
  for (let r = r0; r < r0 + 3; r++) {
    const c = v / s + (r & 1) * 0.5;
    const dv = (c - Math.floor(c) - 0.5) * 2;
    const tip = (r + 1) * L + L * 0.6 * Math.sqrt(Math.max(0, 1 - dv * dv));
    if (u < tip) {
      const under = u - prev;
      let t = (hash(Math.floor(c), r) - 0.5) * 0.12;
      if (under < 1.6) t -= 0.26;
      else if (tip - u < 1.3) t += 0.13;
      if (Math.abs(dv) < 1.4 / s) t += long > 1.4 ? 0.07 : 0.03;
      return t;
    }
    prev = tip;
  }
  return 0;
}

/** A canvas whose drawing coordinates start at (ox, oy), to match a sculpture with a margin. */
export class PadCanvas extends PixelCanvas {
  ox = 0;
  oy = 0;
  override px(x: number, y: number, c: RGB, a = 255) {
    super.px(x + this.ox, y + this.oy, c, a);
  }
  override get(x: number, y: number) {
    return super.get(Math.floor(x) + this.ox, Math.floor(y) + this.oy);
  }
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

export class Sculpt {
  readonly w: number;
  readonly h: number;
  z: Float32Array;
  private mat: Uint8Array;
  private dir: Float32Array;
  private mats: Mat[] = [];
  /** `pad` moves the drawing right and down (whole pixels), so shapes may start at negative coordinates */
  constructor(w: number, h: number, private pad: P2 = [0, 0]) {
    this.w = w;
    this.h = h;
    this.z = new Float32Array(w * h).fill(EMPTY);
    this.mat = new Uint8Array(w * h);
    this.dir = new Float32Array(w * h);
  }
  private id(m: Mat) {
    let i = this.mats.indexOf(m);
    if (i < 0) i = this.mats.push(m) - 1;
    return i;
  }
  private put(x: number, y: number, z: number, m: number, d: number) {
    const i = y * this.w + x;
    if (z > this.z[i]) {
      this.z[i] = z;
      this.mat[i] = m;
      this.dir[i] = d;
    }
  }

  /** An ellipsoid centred at (cx, cy, cz), turned by `rot` radians; `dir` is the way its fur or scales lie. */
  ball(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, m: Mat, dir = Math.PI / 2, rot = 0) {
    const k = this.id(m);
    cx += this.pad[0];
    cy += this.pad[1];
    const R = Math.max(rx, ry);
    const co = Math.cos(rot);
    const si = Math.sin(rot);
    for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(this.h - 1, Math.ceil(cy + R)); y++)
      for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(this.w - 1, Math.ceil(cx + R)); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const u = (dx * co + dy * si) / rx;
        const v = (dy * co - dx * si) / ry;
        const q = 1 - u * u - v * v;
        if (q > 0) this.put(x, y, cz + rz * Math.sqrt(q), k, dir);
      }
  }

  /** A tapering limb through the points, as a smooth curve; patterns lie along it. `flat` squashes it toward the page. */
  limb(pts: P4[], m: Mat, o: { flat?: number; straight?: boolean; dir?: number } = {}) {
    const k = this.id(m);
    const flat = o.flat ?? 1;
    pts = pts.map(([x, y, z, r]) => [x + this.pad[0], y + this.pad[1], z, r]);
    const line: P4[] = [];
    if (o.straight || pts.length < 3) line.push(...pts);
    else
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
        for (let s = 0; s < 6; s++) {
          const t = s / 6;
          line.push([0, 1, 2, 3].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)) as P4);
        }
        if (i === pts.length - 2) line.push(pts[i + 1]);
      }
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, ay, az, ar] = line[i];
      const [bx, by, bz, br] = line[i + 1];
      const R = Math.max(ar, br);
      const vx = bx - ax;
      const vy = by - ay;
      const L = vx * vx + vy * vy || 1e-6;
      const dir = o.dir ?? Math.atan2(vy, vx);
      for (let y = Math.max(0, Math.floor(Math.min(ay, by) - R)); y <= Math.min(this.h - 1, Math.ceil(Math.max(ay, by) + R)); y++)
        for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - R)); x <= Math.min(this.w - 1, Math.ceil(Math.max(ax, bx) + R)); x++) {
          const px = x + 0.5 - ax;
          const py = y + 0.5 - ay;
          const t = Math.max(0, Math.min(1, (px * vx + py * vy) / L));
          const dx = px - vx * t;
          const dy = py - vy * t;
          const r = Math.max(0.55, ar + (br - ar) * t);
          const q = r * r - dx * dx - dy * dy;
          if (q > 0) this.put(x, y, az + (bz - az) * t + Math.sqrt(q) * flat, k, dir);
        }
    }
  }

  /** A flat piece with a rounded rim (wings, armour, cloth). `slope` tips it: z per pixel in x and y. */
  plate(pts: P2[], z: number, m: Mat, o: { bevel?: number; bulge?: number; slope?: P2; dir?: number } = {}) {
    const k = this.id(m);
    pts = pts.map(([x, y]) => [x + this.pad[0], y + this.pad[1]]);
    const bevel = o.bevel ?? 2;
    const bulge = o.bulge ?? 2;
    const [sx, sy] = o.slope ?? [0, 0];
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const n = pts.length;
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(this.h - 1, Math.ceil(Math.max(...ys))); y++)
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(this.w - 1, Math.ceil(Math.max(...xs))); x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        let inside = false;
        let d2 = 1e9;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const [ax, ay] = pts[i];
          const [bx, by] = pts[j];
          if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
          const vx = bx - ax;
          const vy = by - ay;
          const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1e-6)));
          const dx = px - ax - vx * t;
          const dy = py - ay - vy * t;
          d2 = Math.min(d2, dx * dx + dy * dy);
        }
        if (!inside) continue;
        const t = Math.min(1, Math.sqrt(d2) / bevel);
        this.put(x, y, z + bulge * Math.sqrt(t * (2 - t)) + sx * (px - xs[0]) + sy * (py - ys[0]), k, o.dir ?? Math.PI / 2);
      }
  }

  /** Presses a groove (or, negative, a ridge) into what is there. */
  groove(pts: P2[], depth: number, r = 1.5) {
    pts = pts.map(([x, y]) => [x + this.pad[0], y + this.pad[1]]);
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay));
      for (let s = 0; s < n; s++) {
        const cx = ax + ((bx - ax) * s) / n;
        const cy = ay + ((by - ay) * s) / n;
        for (let y = Math.floor(cy - r); y <= cy + r; y++)
          for (let x = Math.floor(cx - r); x <= cx + r; x++) {
            if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
            const j = y * this.w + x;
            const f = 1 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
            if (f > 0 && this.z[j] > EMPTY) this.z[j] -= (depth * f) / Math.max(1, r);
          }
      }
    }
  }

  solid(x: number, y: number) {
    return this.at(x + this.pad[0], y + this.pad[1]);
  }
  private at(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.z[y * this.w + x] > EMPTY;
  }
  height(x: number, y: number) {
    return this.solid(x, y) ? this.z[(y + this.pad[1]) * this.w + x + this.pad[0]] : EMPTY;
  }

  /** Rounds off where shapes of one body meet. */
  soften(passes = 2, limit = 5) {
    const { w, h } = this;
    for (let p = 0; p < passes; p++) {
      const src = this.z.slice();
      for (let y = 1; y < h - 1; y++)
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          const c = src[i];
          if (c === EMPTY) continue;
          let s = c * 2;
          let n = 2;
          for (const j of [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1])
            if (Math.abs(src[j] - c) < limit && this.mat[j] === this.mat[i]) {
              s += src[j];
              n++;
            }
          this.z[i] = s / n;
        }
    }
  }

  /** Lights the sculpture. `glow` collects the pixels of glowing materials. */
  render(o: { glow?: PadCanvas; rim?: RGB; ink?: number; contrast?: number } = {}): PadCanvas {
    const { w, h, z, mat, mats } = this;
    const out = new PadCanvas(w, h);
    const rimCol = o.rim ?? 0xa8c4ff;
    // occlusion: how far a point sits below its surroundings (box blur through running sums)
    const R = 7;
    const sum = new Float32Array((w + 1) * (h + 1));
    const cnt = new Float32Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) {
      let s = 0;
      let c = 0;
      for (let x = 0; x < w; x++) {
        const v = z[y * w + x];
        if (v > EMPTY) {
          s += v;
          c++;
        }
        const k = (y + 1) * (w + 1) + x + 1;
        sum[k] = sum[k - w - 1] + s;
        cnt[k] = cnt[k - w - 1] + c;
      }
    }
    const at = (x: number, y: number, c: number) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return EMPTY;
      const v = z[y * w + x];
      return Math.abs(v - c) < 5 ? v : EMPTY;
    };
    const steps = [2, 4, 7, 11, 16, 22];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const c = z[i];
        if (c === EMPTY) continue;
        const m = mats[mat[i]];
        const l = at(x - 1, y, c);
        const r = at(x + 1, y, c);
        const u = at(x, y - 1, c);
        const d = at(x, y + 1, c);
        // at a silhouette the surface turns away: carry the slope on
        let gx = l > EMPTY && r > EMPTY ? (r - l) / 2 : l > EMPTY ? (c - l) * 1.6 : r > EMPTY ? (r - c) * 1.6 : 0;
        let gy = u > EMPTY && d > EMPTY ? (d - u) / 2 : u > EMPTY ? (c - u) * 1.6 : d > EMPTY ? (d - c) * 1.6 : 0;
        const b = m.bump ?? 1;
        let add = 0;
        const sz = m.size ?? 5;
        const co = Math.cos(this.dir[i]);
        const si = Math.sin(this.dir[i]);
        const pu = x * co + y * si;
        const pv = y * co - x * si;
        switch (m.tex) {
          case 'fur': {
            const wob = noise(x * 0.09, y * 0.09) * 5;
            const n1 = noise(pu * 0.16, (pv + wob) * 0.62) - 0.5;
            const n2 = noise(pu * 0.3 + 40, (pv + wob) * 1.1) - 0.5;
            add = (n1 * 0.42 + n2 * 0.26) * b;
            break;
          }
          case 'skin': {
            const n1 = noise(x * 0.22, y * 0.22) - 0.5;
            const n2 = noise(x * 0.6 + 9, y * 0.6) - 0.5;
            add = (n1 * 0.16 + n2 * 0.12) * b;
            break;
          }
          case 'moss': {
            // cushions of moss: soft lumps, each speckled with leaf tips
            const n1 = noise(x * 0.24, y * 0.3) - 0.5;
            const e = noise(x * 0.24 + 0.3, y * 0.3 + 0.42) - 0.5;
            const n2 = hash(x, y);
            add = (n1 * 0.22 + (n1 - e) * 0.5 + (n2 > 0.8 ? 0.17 : n2 < 0.2 ? -0.15 : 0)) * b;
            break;
          }
          case 'stone': {
            const n1 = noise(x * 0.13, y * 0.13) - 0.5;
            const e = noise(x * 0.13 + 0.16, y * 0.13 + 0.2) - 0.5;
            const crack = Math.abs(noise(x * 0.07 + 30, y * 0.09) - 0.5) < 0.018 ? -0.3 : 0;
            add = (n1 * 0.2 + (n1 - e) * 1.1 + (hash(x, y) - 0.5) * 0.13 + crack) * b;
            break;
          }
          case 'metal': {
            const n1 = noise(x * 0.18, y * 0.18) - 0.5;
            add = (n1 * 0.16 + (hash(x >> 1, y) > 0.93 ? -0.12 : 0)) * b;
            break;
          }
          case 'cloth':
            add = Math.sin(pv * (6.283 / sz) + noise(x * 0.06, y * 0.06) * 5) * 0.16 * b + (((x + y) & 1) - 0.5) * 0.03;
            break;
          case 'wood':
            add = (noise(pu * 0.06, pv * 0.8) - 0.5) * 0.45 * b;
            break;
          case 'bone':
            add = (noise(x * 0.3, y * 0.3) - 0.5) * 0.14 * b;
            break;
          case 'membrane':
            add = (noise(pu * 0.05, pv * 0.35) - 0.5) * 0.22 * b;
            break;
          case 'scale':
            add = tongues(pu, pv, sz, 1) * b;
            break;
          case 'feather':
            add = tongues(pu + (noise(x * 0.055, y * 0.055) - 0.5) * sz * 2.6, pv, sz, 1.9) * b;
            break;
          case 'goo':
            break;
          case 'smooth':
            break;
        }
        gx *= 0.9;
        gy *= 0.9;
        const len = Math.sqrt(gx * gx + gy * gy + 1);
        const nx = -gx / len;
        const ny = -gy / len;
        const nz = 1 / len;
        const dot = nx * LX + ny * LY + nz * LZ;
        // shadow cast by whatever stands between here and the light
        let sh = 0;
        for (const s of steps) {
          const sx = Math.round(x - 0.63 * s);
          const sy = Math.round(y - 0.78 * s);
          if (sx < 0 || sy < 0) break;
          const over = z[sy * w + sx] - (c + 0.76 * s + 1.5);
          if (over > 0) sh = Math.max(sh, Math.min(1, over / 3) * (1 - s / 40));
        }
        const x0 = Math.max(0, x - R);
        const x1 = Math.min(w, x + R + 1);
        const y0 = Math.max(0, y - R) * (w + 1);
        const y1 = Math.min(h, y + R + 1) * (w + 1);
        const avg = (sum[y1 + x1] - sum[y0 + x1] - sum[y1 + x0] + sum[y0 + x0]) / (cnt[y1 + x1] - cnt[y0 + x1] - cnt[y1 + x0] + cnt[y0 + x0]);
        const ao = Math.max(0, Math.min(1, (avg - c - 0.5) / 9));
        let t: number;
        if (m.tex === 'goo') {
          // light passes through: brightest low down on the far side from the lamp, dark at the rim
          const thru = Math.max(0, nx * 0.55 + ny * 0.5) * (1 - Math.abs(y / h - 0.72) * 0.9);
          t = 0.22 + Math.max(0, dot) * 0.42 + thru * 0.95 + (nz < 0.4 ? -0.12 : 0) - (y / h) * 0.1;
        } else {
          const diff = Math.max(0, dot * 0.86 + 0.14);
          t = 0.1 + diff * 0.78 * (1 - sh * 0.62 * (m.shade ?? 1)) - ao * 0.34 * (m.shade ?? 1);
          t += add;
        }
        t += (0.35 - y / h) * 0.12;
        t = 0.5 + (t - 0.5) * (o.contrast ?? 1.08);
        if (m.glow) t = Math.max(t, m.glow + add);
        const gl = m.gloss ?? (m.tex === 'metal' ? 0.5 : 0);
        if (gl && sh < 0.5) {
          // the half-way vector between lamp and eye
          const hv = nx * -0.28 + ny * -0.35 + nz * 0.894;
          const sp = Math.pow(Math.max(0, hv), m.tex === 'metal' ? 14 : 40);
          t += sp * gl * 0.75;
        }
        // a contact line where something nearer overlaps this
        let line = 0;
        for (const j of [x > 0 ? i - 1 : i, x < w - 1 ? i + 1 : i, y > 0 ? i - w : i, y < h - 1 ? i + w : i]) if (z[j] - c > 3) line = Math.max(line, Math.min(1, (z[j] - c) / 7));
        t -= line * 0.3;
        const n = m.ramp.length;
        const q = Math.max(0, Math.min(n - 1, Math.round(t * (n - 1) + BAYER[(y & 3) * 4 + (x & 3)] * 0.55)));
        let col = m.ramp[q];
        // cool light from behind on the right edge
        const rim = Math.max(0, nx * 0.92 - ny * 0.25 - 0.45) * (1 - nz) * (1 - line);
        if (rim > 0.1 && m.tex !== 'goo') col = mix(col, rimCol, Math.min(0.42, rim * 0.95));
        out.px(x, y, col);
        if (m.glow && o.glow) o.glow.px(x, y, col);
      }
    // stray hairs along the edge of fur, moss and feathers
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (z[i] === EMPTY) continue;
        const m = mats[mat[i]];
        if (m.tex !== 'fur' && m.tex !== 'moss') continue;
        if (z[i - 1] > EMPTY && z[i + 1] > EMPTY && z[i - w] > EMPTY && z[i + w] > EMPTY) continue;
        const k = hash(x * 7, y * 3);
        if (k > 0.42) continue;
        const c = out.get(x, y)!;
        const co = Math.cos(this.dir[i]);
        const si = Math.sin(this.dir[i]);
        const L = m.tex === 'moss' ? 1 : 1 + Math.floor(k * 9);
        for (let s = 1; s <= L; s++) {
          const px = Math.round(x + co * s);
          const py = Math.round(y + si * s);
          if (px > 0 && py > 0 && px < w - 1 && py < h - 1 && !this.at(px, py)) out.px(px, py, c);
        }
      }
    if (o.ink !== 0) inkOutline(out, o.ink ?? 0.72);
    for (const c of [out, o.glow]) if (c) [c.ox, c.oy] = this.pad;
    return out;
  }
}

/** A one-pixel outline in a dark, violet-leaning version of the colour it borders. */
export function inkOutline(p: PixelCanvas, dark = 0.72) {
  const src = p.data.slice();
  const a = (x: number, y: number) => (x < 0 || y < 0 || x >= p.w || y >= p.h ? 0 : src[(y * p.w + x) * 4 + 3]);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (a(x, y)) continue;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        if (a(x + dx, y + dy) < 200) continue;
        const i = ((y + dy) * p.w + x + dx) * 4;
        p.px(x, y, mix((src[i] << 16) | (src[i + 1] << 8) | src[i + 2], 0x120a20, dark));
        break;
      }
    }
}

/** A wet eyeball painted over the finished sprite: iris ring, pupil, shadow of the lid and a catch light. */
export function eyeball(p: PixelCanvas, cx: number, cy: number, r: number, iris: RGB, o: { pupil?: 'round' | 'slit' | 'bar'; white?: RGB; glow?: PixelCanvas; look?: P2; ry?: number; /** where the lid leaves it bare */ open?: (x: number, y: number) => boolean } = {}) {
  const ry = o.ry ?? r;
  const [lx, ly] = o.look ?? [0, 0];
  const ir = ramp(iris);
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const u = (x + 0.5 - cx) / r;
      const v = (y + 0.5 - cy) / ry;
      const d = Math.hypot(u, v);
      if (d > 1 || (o.open && !o.open(x, y))) continue;
      const iu = u - lx;
      const iv = v - ly;
      const id = Math.hypot(iu, iv);
      let c: RGB;
      if (o.white !== undefined && id > 0.62) c = mix(o.white, 0x503848, Math.max(0, -v * 0.5 + (d - 0.6)));
      else c = ir[Math.max(1, Math.min(6, Math.round(3.4 + iv * 2.6 + (hash(Math.round(Math.atan2(iv, iu) * 5), 3) - 0.5) * 1.6 - (id > (o.white !== undefined ? 0.5 : 0.85) ? 2 : 0))))];
      const pup = o.pupil === 'slit' ? Math.abs(iu) < 0.2 * (1 - Math.abs(iv) * 0.8) : o.pupil === 'bar' ? Math.abs(iv) < 0.22 && Math.abs(iu) < 0.62 : id < 0.34;
      if (pup) c = 0x0c0812;
      if (v < -0.72) c = mix(c, 0x100818, 0.55);
      p.px(x, y, c);
      if (o.glow && !pup) o.glow.px(x, y, c);
    }
  const s = Math.max(1, Math.round(r / 3.5));
  if (r < 9) p.rect(Math.round(cx - r * 0.45), Math.round(cy - ry * 0.55), s, s, 0xffffff);
  if (r > 5) p.px(Math.round(cx + r * 0.35), Math.round(cy + ry * 0.4), mix(iris, 0xffffff, 0.7));
}
