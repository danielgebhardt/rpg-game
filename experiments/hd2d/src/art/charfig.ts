/**
 * A small figure painter for the character sprites. Parts are painted back to front as shaded shapes; each pixel
 * keeps its material and its tone (0 darkest .. 5 highlight), so later parts can darken what they overlap, and
 * colours and tinted outlines are only worked out at the end.
 */
import { PixelCanvas, mix, type RGB } from '../../core/engine/pixel';

export type Ramp = RGB[];

function toHsl(c: RGB): [number, number, number] {
  const r = ((c >> 16) & 255) / 255;
  const g = ((c >> 8) & 255) / 255;
  const b = (c & 255) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function fromHsl(h: number, s: number, l: number): RGB {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hh = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const [r, g, b] = hh < 1 ? [c, x, 0] : hh < 2 ? [x, c, 0] : hh < 3 ? [0, c, x] : hh < 4 ? [0, x, c] : hh < 5 ? [x, 0, c] : [c, 0, x];
  const m = l - c / 2;
  const q = (v: number) => Math.max(0, Math.min(255, Math.round((v + m) * 255)));
  return (q(r) << 16) | (q(g) << 8) | q(b);
}

/** Turn hue a toward b by up to `by` degrees, the short way round. */
function toward(a: number, b: number, by: number) {
  const d = ((b - a + 540) % 360) - 180;
  return a + Math.sign(d) * Math.min(Math.abs(d), by);
}

const ramps = new Map<string, Ramp>();
/** Six tones of a colour: shadows lean violet and richer, lights lean warm. `skin` keeps shadows rosy. */
export function ramp(c: RGB, kind: 'cloth' | 'skin' | 'metal' = 'cloth'): Ramp {
  const k = `${c}${kind}`;
  const have = ramps.get(k);
  if (have) return have;
  const [h, s, l] = toHsl(c);
  const cold = kind === 'skin' ? 352 : 262;
  const hot = kind === 'metal' ? 210 : 48;
  const lo = Math.max(l, 0.1);
  const t = (dl: number, ds: number, dh: number, to: number) => fromHsl(s < 0.04 && to === cold ? cold : toward(h, to, dh), Math.max(0, Math.min(1, s < 0.04 ? 0.07 : s * ds)), Math.max(0.03, Math.min(0.97, dl)));
  if (kind === 'skin') {
    // skin: shadows go rosy and stay soft instead of turning orange
    const r: Ramp = [mix(c, 0x3a1830, 0.78), mix(c, 0x7a3048, 0.6), mix(c, 0xa84a50, 0.34), c, mix(c, 0xfff0dc, 0.38), mix(c, 0xfffaf0, 0.65)];
    ramps.set(k, r);
    return r;
  }
  const spread = kind === 'metal' ? 1.25 : 1;
  const r: Ramp = [
    t(lo * 0.3, 1.0, 34, cold),
    t(lo * 0.5, 1.02, 24, cold),
    t(lo * (1 - 0.25 * spread), 1.02, 12, cold),
    c,
    t(l + (1 - l) * 0.2 * spread, 1.0, 9, hot),
    t(l + (1 - l) * 0.45 * spread, 0.98, 14, hot),
  ];
  ramps.set(k, r);
  return r;
}

type Hit = [nx: number, ny: number] | null;
export type Shape = { box: [number, number, number, number]; at: (x: number, y: number) => Hit };
export type Pt = [number, number];

export const ell = (cx: number, cy: number, rx: number, ry: number): Shape => ({
  box: [cx - rx, cy - ry, cx + rx, cy + ry],
  at: (x, y) => {
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    return nx * nx + ny * ny <= 1 ? [nx, ny] : null;
  },
});

/** A limb: a tapered capsule. */
export const cap = (x0: number, y0: number, r0: number, x1: number, y1: number, r1: number): Shape => {
  const m = Math.max(r0, r1);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len2 = dx * dx + dy * dy || 1;
  return {
    box: [Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m],
    at: (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2));
      const r = r0 + (r1 - r0) * t;
      const ox = (x - x0 - dx * t) / r;
      const oy = (y - y0 - dy * t) / r;
      return ox * ox + oy * oy <= 1 ? [ox, oy] : null;
    },
  };
};

/** A polygon shaded like a rounded volume across its width; `ny` tilts the whole surface up or down. */
export const poly = (pts: Pt[], round = 0.85, ny = 0): Shape => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const cross = (y: number) => {
    const out: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= y && by > y) || (by <= y && ay > y)) out.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
    return out.sort((a, b) => a - b);
  };
  return {
    box: [Math.min(...xs), y0, Math.max(...xs), y1],
    at: (x, y) => {
      const c = cross(y);
      for (let i = 0; i + 1 < c.length; i += 2)
        if (x >= c[i] && x < c[i + 1]) {
          const w = c[i + 1] - c[i];
          const u = w > 0 ? ((x - c[i]) / w) * 2 - 1 : 0;
          return [u * round, ny + ((y - y0) / Math.max(1, y1 - y0) - 0.35) * 0.3];
        }
      return null;
    },
  };
};

export interface PaintOpts {
  /** changes the tone at a pixel (folds, strands) */
  fold?: (x: number, y: number) => number;
  /** overall tone change (a limb further from the viewer) */
  d?: number;
  /** highest tone this material reaches */
  max?: number;
  /** no dark seam where this part ends over another, and no shade under it */
  soft?: boolean;
  /** paint only where this holds */
  clip?: (x: number, y: number) => boolean;
}

export class Fig {
  readonly w: number;
  readonly h: number;
  private mat: (Ramp | null)[];
  private tone: Int8Array;
  private raw: (RGB | null)[];
  /** semi-transparent light painted over the finished figure */
  private glow: { x: number; y: number; c: RGB; a: number }[] = [];
  /** where the light comes from, sideways: -1 = the left */
  lightX: number;

  constructor(w: number, h: number, lightX = -1) {
    this.w = w;
    this.h = h;
    this.mat = new Array(w * h).fill(null);
    this.raw = new Array(w * h).fill(null);
    this.tone = new Int8Array(w * h);
    this.lightX = lightX;
  }

  private solid(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && (this.mat[y * this.w + x] !== null || this.raw[y * this.w + x] !== null);
  }

  paint(s: Shape, r: Ramp, o: PaintOpts = {}) {
    const [bx0, by0, bx1, by1] = s.box;
    const X0 = Math.max(0, Math.floor(bx0));
    const Y0 = Math.max(0, Math.floor(by0));
    const X1 = Math.min(this.w - 1, Math.ceil(bx1));
    const Y1 = Math.min(this.h - 1, Math.ceil(by1));
    const mask = new Set<number>();
    const tones: [number, number][] = [];
    for (let y = Y0; y <= Y1; y++)
      for (let x = X0; x <= X1; x++) {
        if (o.clip && !o.clip(x, y)) continue;
        const n = s.at(x + 0.5, y + 0.5);
        if (!n) continue;
        const nz = Math.sqrt(Math.max(0, 1 - n[0] * n[0] - n[1] * n[1]));
        const v = n[0] * 0.52 * this.lightX - n[1] * 0.62 + nz * 0.59;
        let t = v > 0.93 ? 5 : v > 0.74 ? 4 : v > 0.36 ? 3 : v > 0.0 ? 2 : 1;
        t += (o.d ?? 0) + (o.fold ? o.fold(x, y) : 0);
        t = Math.max(1, Math.min(o.max ?? 4, Math.round(t)));
        const i = y * this.w + x;
        mask.add(i);
        tones.push([i, t]);
      }
    if (!o.soft) {
      // a seam on the shaded side where this part lies over another
      const side = this.lightX < 0 ? 1 : -1;
      for (const e of tones) {
        const x = e[0] % this.w;
        const y = (e[0] / this.w) | 0;
        const right = !mask.has(e[0] + side) && this.solid(x + side, y);
        const below = !mask.has(e[0] + this.w) && this.solid(x, y + 1);
        if (right || below) e[1] = Math.max(0, e[1] - 2);
      }
      // and shade on whatever is just under it
      for (const e of tones) {
        const b = e[0] + this.w;
        if (b < this.mat.length && !mask.has(b) && this.mat[b]) this.tone[b] = Math.max(1, this.tone[b] - 1);
      }
    }
    for (const [i, t] of tones) {
      this.mat[i] = r;
      this.raw[i] = null;
      this.tone[i] = t;
    }
  }

  /** One pixel in a tone of a material. */
  dot(x: number, y: number, r: Ramp, t: number) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    this.mat[i] = r;
    this.raw[i] = null;
    this.tone[i] = t;
  }

  /** One pixel in an exact colour (eyes, metal glints). */
  px(x: number, y: number, c: RGB) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.raw[y * this.w + x] = c;
  }

  /** Lighten or darken what is already there. */
  shift(x: number, y: number, d: number) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (this.mat[i]) this.tone[i] = Math.max(0, Math.min(5, this.tone[i] + d));
  }

  line(x0: number, y0: number, x1: number, y1: number, r: Ramp, t: number) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) this.dot(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r, t);
  }

  light(x: number, y: number, c: RGB, a: number) {
    this.glow.push({ x: Math.floor(x), y: Math.floor(y), c, a });
  }

  /** A soft round light. */
  halo(cx: number, cy: number, r: number, c: RGB, a: number) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
        if (d < 1) this.light(x, y, c, a * (d < 0.35 ? 1 : d < 0.65 ? 0.6 : 0.28));
      }
  }

  render(): PixelCanvas {
    const p = new PixelCanvas(this.w, this.h);
    for (let i = 0; i < this.mat.length; i++) {
      const c = this.raw[i] ?? (this.mat[i] ? this.mat[i]![this.tone[i]] : null);
      if (c !== null) p.px(i % this.w, (i / this.w) | 0, c);
    }
    // a dark outline tinted by what it goes round, lighter on the lit side
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.solid(x, y)) continue;
        for (const [dx, dy] of [[0, -1], [-this.lightX * -1, 0], [this.lightX * -1, 0], [0, 1]] as Pt[]) {
          if (!this.solid(x + dx, y + dy)) continue;
          const j = (y + dy) * this.w + x + dx;
          const base = this.mat[j] ? this.mat[j]![0] : (this.raw[j] as RGB);
          p.px(x, y, mix(base, 0x1c1228, 0.28));
          break;
        }
      }
    for (const g of this.glow) {
      if (!p.inside(g.x, g.y)) continue;
      const under = p.get(g.x, g.y);
      if (under === null) p.px(g.x, g.y, g.c, Math.round(255 * g.a));
      else p.px(g.x, g.y, mix(under, g.c, g.a));
    }
    return p;
  }
}
