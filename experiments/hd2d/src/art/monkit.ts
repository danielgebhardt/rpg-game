/** Shared pieces for the later chapters' monsters: crystals, boulders, gowns, chains, flames, embers and glowing eyes. */
import { PixelCanvas, darken, mix, rng, type RGB } from '../../core/engine/pixel';
import type { Drawn } from './mon1';
import { PadCanvas, Sculpt, hash, noise, ramp, type Mat, type P2, type P4, type Tex } from './monsculpt';

export const INK = 0x120a18;
export const mat = (c: RGB, tex: Tex, o: Partial<Mat> & { range?: number } = {}): Mat => ({ ramp: ramp(c, o.range ?? 1.15), tex, ...o });
export const glass = (c: RGB, o: Partial<Mat> = {}): Mat => ({ ramp: ramp(c, 1.45), tex: 'smooth', gloss: 1.1, ...o });
export const GOLD = (c: RGB = 0xd8a038): Mat => ({ ramp: ramp(c, 1.4), tex: 'metal', gloss: 0.8, bump: 0.6 });
const VOID: Mat = { ramp: [0x05030a, 0x07050e, 0x0a0714, 0x0e0a1a, 0x120d20, 0x161026, 0x1a142c], tex: 'smooth' };
export { VOID };

export class Kit {
  readonly s: Sculpt;
  readonly glow: PadCanvas;
  p!: PadCanvas;
  readonly w: number;
  readonly h: number;
  readonly pad: P2;
  private R: () => number;
  /** a drawing area with a little air round it, so no horn or toe is cut off; `out` trims the empty rows again */
  constructor(w: number, h: number, pad: P2 = [2, 2]) {
    this.R = rng(w * 7 + h);
    [w, h, pad] = [w + 10, h + 14, [pad[0] + 5, pad[1] + 9]];
    [this.w, this.h, this.pad] = [w, h, pad];
    this.s = new Sculpt(w, h, pad);
    this.glow = new PadCanvas(w, h);
    [this.glow.ox, this.glow.oy] = pad;
  }
  rnd = () => this.R();

  L(m: Mat, pts: P4[], o: { flat?: number; straight?: boolean; dir?: number } = {}) {
    this.s.limb(pts, m, o);
  }
  B(m: Mat, x: number, y: number, z: number, rx: number, ry = rx, rz = Math.min(rx, ry), dir = 1.57, rot = 0) {
    this.s.ball(x, y, z, rx, ry, rz, m, dir, rot);
  }
  P(m: Mat, z: number, pts: P2[], bevel = 3, bulge = bevel * 0.8, o: { slope?: P2; dir?: number } = {}) {
    this.s.plate(pts, z, m, { bevel, bulge, ...o });
  }
  /** a horn, claw or tooth */
  S(m: Mat, x: number, y: number, z: number, r: number, tx: number, ty: number, bend = 0) {
    this.s.limb([[x, y, z, r], [(x + tx) / 2 + (ty - y) * bend, (y + ty) / 2 - (tx - x) * bend, z + 0.5, r * 0.68], [tx, ty, z, 0.5]], m);
  }
  /** both sides of a body: f(-1) then f(1) */
  both(f: (d: -1 | 1) => void) {
    f(-1);
    f(1);
  }

  /** A pointed crystal in two long facets and a cut tip. */
  shard(m: Mat, x: number, y: number, z: number, w: number, tx: number, ty: number, k = 0.75) {
    const L = Math.hypot(tx - x, ty - y) || 1;
    const ux = (tx - x) / L;
    const uy = (ty - y) / L;
    // across, pointing right-ish
    let [ax, ay] = [-uy, ux];
    if (ax < 0) [ax, ay] = [-ax, -ay];
    const at = (t: number, s: number): P2 => [x + ux * L * t + ax * s * w, y + uy * L * t + ay * s * w];
    const r = 0.3;
    const o = { bevel: 1.1, bulge: 0.7 };
    this.s.plate([at(0, -0.8), at(0.66, -1), at(1, 0), at(0.62, -r), at(0, -r)], z, m, { ...o, slope: [ax * k, ay * k] });
    this.s.plate([at(0, -r), at(0.62, -r), at(1, 0), at(0.58, 0.45), at(0, 0.45)], z + w * k * 0.7, m, { ...o, slope: [ax * k * 0.12, ay * k * 0.12] });
    this.s.plate([at(0, 0.45), at(0.58, 0.45), at(1, 0), at(0.7, 1), at(0, 0.8)], z + w * k * 0.75, m, { ...o, slope: [-ax * k * 1.3, -ay * k * 1.3] });
  }
  /** A cut stone seen from the front: a table and a ring of facets. */
  gem(m: Mat, x: number, y: number, z: number, rx: number, ry = rx, n = 8, k = 0.8, turn = 0.2) {
    const at = (i: number, q: number): P2 => [x + Math.cos((i / n) * 6.283 + turn) * rx * q, y + Math.sin((i / n) * 6.283 + turn) * ry * q];
    const table: P2[] = [];
    for (let i = 0; i < n; i++) {
      table.push(at(i, 0.52));
      const a = ((i + 0.5) / n) * 6.283 + turn;
      this.s.plate([at(i, 1), at(i + 1, 1), at(i + 1, 0.5), at(i, 0.5)], z, m, { bevel: 1, bulge: 0.5, slope: [-Math.cos(a) * k, -Math.sin(a) * k] });
    }
    this.s.plate(table, z + Math.min(rx, ry) * 0.48 * k, m, { bevel: 1, bulge: 0.6 });
  }
  /** A lumpy boulder with worn facets. */
  block(m: Mat, x: number, y: number, z: number, rx: number, ry: number, turn = 0) {
    const pts: P2[] = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + turn;
      const c = Math.cos(a);
      const d = Math.sin(a);
      const q = ((0.88 + this.R() * 0.24) / Math.max(Math.abs(c), Math.abs(d)) ** 0.55) * 0.92;
      pts.push([x + c * rx * q, y + d * ry * q]);
    }
    const r = Math.min(rx, ry);
    this.s.plate(pts, z, m, { bevel: r * 0.62, bulge: r * 0.6, slope: [-0.06, -0.08] });
    for (let k = 0; k < 3; k++) this.s.groove([[x + (this.R() - 0.5) * rx * 1.5, y - ry * 0.8], [x + (this.R() - 0.5) * rx, y], [x + (this.R() - 0.5) * rx * 1.6, y + ry * 0.8]], 2.2, 1.6);
  }
  /** A long skirt in deep folds, from a waist to a ragged or even hem. */
  gown(m: Mat, x: number, y0: number, y1: number, w0: number, w1: number, z = 0, n = 7, ragged = 0, lean = 0) {
    this.s.plate([[x - w0, y0], [x + w0, y0], [x + w1 * 0.55 + lean * 0.5, (y0 + y1) / 2], [x + w1 * 0.92 + lean, y1 - 4 - ragged], [x - w1 * 0.92 + lean, y1 - 4 - ragged], [x - w1 * 0.55 + lean * 0.5, (y0 + y1) / 2]], z - 4, m, { bevel: w0, bulge: w0 * 0.6 });
    for (let i = 0; i < n; i++) {
      const f = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
      const r = (w1 / n) * 0.95;
      const e = y1 - r * 0.7 - Math.abs(f) * 3 - this.R() * ragged;
      const front = (1 - Math.abs(f)) * 5;
      const wob = (this.R() - 0.5) * r * 0.8;
      this.s.limb([[x + f * w0 * 0.8, y0 + 2, z + front * 0.6, r * 0.5], [x + f * w1 * 0.5 + lean * 0.4 + wob, (y0 + y1) / 2, z + front, r * 0.85], [x + f * w1 * 0.92 + lean, e, z + front + 2, ragged ? r * 0.55 : r]], m, { flat: 0.9 });
    }
  }
  chain(m: Mat, pts: P4[], r = 2.6) {
    let n = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const c = Math.max(1, Math.round(L / (r * 1.5)));
      const rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let k = 0; k < c; k++, n++) {
        const t = k / c;
        this.s.ball(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, r, n % 2 ? r * 0.38 : r * 0.78, r * 0.7, m, 0, rot);
      }
    }
  }
  /** a ring of metal: mirror frame, keyring, halo */
  ring(m: Mat, x: number, y: number, z: number, rx: number, ry: number, r: number, a0 = 0, a1 = 6.284) {
    const pts: P4[] = [];
    const n = Math.max(8, Math.round(rx / 2));
    for (let i = 0; i <= n; i++) pts.push([x + Math.cos(a0 + ((a1 - a0) * i) / n) * rx, y + Math.sin(a0 + ((a1 - a0) * i) / n) * ry, z, r]);
    this.s.limb(pts, m, { straight: true });
  }
  /** A hand with curled fingers; `a` points the way they reach. */
  hand(m: Mat, x: number, y: number, z: number, r: number, a: number, o: { claw?: Mat; len?: number; n?: number; spread?: number; thumb?: number } = {}) {
    const len = o.len ?? 2.4;
    const n = o.n ?? 4;
    this.s.ball(x, y, z, r * 1.15, r * 1.05, r, m);
    for (let k = 0; k < n; k++) {
      const b = a + (k - (n - 1) / 2) * (o.spread ?? 0.35);
      const l = r * len * (k === 0 || k === n - 1 ? 0.85 : 1);
      const p1: P2 = [x + Math.cos(b) * l * 0.55, y + Math.sin(b) * l * 0.55];
      const p2: P2 = [x + Math.cos(b + 0.2) * l, y + Math.sin(b + 0.2) * l];
      this.s.limb([[x + Math.cos(b) * r * 0.5, y + Math.sin(b) * r * 0.5, z + 2, r * 0.4], [p1[0], p1[1], z + 3.5, r * 0.36], [p2[0], p2[1], z + 3, r * 0.26]], m);
      if (o.claw) this.S(o.claw, p2[0], p2[1], z + 3.4, r * 0.3, p2[0] + Math.cos(b + 0.3) * r * 1.1, p2[1] + Math.sin(b + 0.3) * r * 1.1, 0.1);
    }
    if (o.thumb) this.s.limb([[x, y, z + 3, r * 0.45], [x + Math.cos(a + o.thumb) * r * 1.6, y + Math.sin(a + o.thumb) * r * 1.6, z + 4, r * 0.3]], m);
  }

  // painting, after the light ---------------------------------------------

  render(o: { rim?: RGB; contrast?: number; soften?: number; limit?: number; ink?: number } = {}) {
    if (o.soften !== 0) this.s.soften(o.soften ?? 1, o.limit ?? 3);
    this.p = this.s.render({ glow: this.glow, contrast: 1.14, ...o });
    return this.p;
  }
  on(x: number, y: number) {
    return this.p.get(Math.floor(x), Math.floor(y)) !== null;
  }
  /** paint in the picture and the glow */
  lit(x: number, y: number, c: RGB) {
    this.p.px(Math.round(x), Math.round(y), c);
    this.glow.px(Math.round(x), Math.round(y), c);
  }
  /** a burning eye: dark socket, coloured fire, white heart */
  eye(x: number, y: number, rx: number, ry: number, c: RGB, tilt = 0, socket = 1.5) {
    for (let j = -Math.ceil(ry + socket); j <= ry + socket; j++)
      for (let i = -Math.ceil(rx + socket); i <= rx + socket; i++) {
        const jj = j - i * tilt;
        const d = Math.hypot(i / (rx + socket), jj / (ry + socket));
        if (d > 1) continue;
        const e = Math.hypot(i / rx, jj / ry);
        if (e > 1) this.p.px(Math.round(x + i), Math.round(y + j), INK);
        else this.lit(x + i, y + j, e < 0.45 ? mix(c, 0xffffff, 0.75) : e < 0.75 ? c : darken(c, 0.3));
      }
  }
  /** molten or magic cracks */
  ember(pts: P2[], hot: RGB, wide = 1) {
    const run = (c: RGB, th: number, g: boolean) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[i + 1];
        const n = Math.ceil(Math.hypot(bx - ax, by - ay));
        for (let k = 0; k <= n; k++) {
          const x = Math.round(ax + ((bx - ax) * k) / n + (hash(k, i) - 0.5) * 1.6 - th / 2);
          const y = Math.round(ay + ((by - ay) * k) / n + (hash(i, k) - 0.5) * 1.6 - th / 2);
          for (let v = 0; v < th; v++) for (let u = 0; u < th; u++) if (this.on(x + u, y + v)) g ? this.lit(x + u, y + v, c) : this.p.px(x + u, y + v, c);
        }
      }
    };
    run(darken(hot, 0.6), wide + 2, false);
    run(hot, wide + 1, true);
    run(mix(hot, 0xfff4b0, 0.7), wide, true);
  }
  /** A tongue of fire standing on (x, y). */
  flame(x: number, y: number, w: number, h: number, hot: RGB, lean = 0, seed = 0) {
    for (let j = 0; j <= h; j++)
      for (let i = -Math.ceil(w * 1.2); i <= w * 1.2; i++) {
        const v = j / h;
        const wid = w * (v < 0.25 ? 0.7 + v * 1.2 : 1.1 - v) * (0.75 + noise(j * 0.13 + seed * 9, seed * 5) * 0.55);
        const d = Math.abs(i - lean * v * v - Math.sin(v * 5 + seed) * w * 0.16) / Math.max(0.6, wid) + (noise(i * 0.3 + seed * 7, j * 0.2) - 0.5) * 0.5 + v * 0.25;
        if (d > 1) continue;
        const c = d < 0.34 ? mix(hot, 0xfff8d0, 0.85) : d < 0.6 ? mix(hot, 0xffe890, 0.5) : d < 0.85 ? hot : darken(hot, 0.32);
        this.lit(x + i, y - j, c);
      }
  }
  /** sparks or motes in the air round the figure */
  motes(n: number, cols: RGB[], y1 = this.h, big = 0.3) {
    for (let i = 0; i < n; i++) {
      const x = Math.floor(this.R() * (this.w - 6)) + 2 - this.pad[0];
      const y = Math.floor(this.R() * (y1 - 6)) + 2 - this.pad[1];
      if (this.on(x, y) || this.on(x + 3, y) || this.on(x - 3, y)) continue;
      const c = cols[Math.floor(this.R() * cols.length)];
      this.lit(x, y, c);
      if (this.R() < big) this.lit(x + 1, y, c), this.lit(x, y + 1, c), this.lit(x + 1, y + 1, c);
    }
  }
  /** soft light painted over what is there, from a lamp at (x, y) */
  wash(x: number, y: number, r: number, c: RGB, a = 0.6) {
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        const d = Math.hypot(i, j) / r;
        const X = Math.round(x + i);
        const Y = Math.round(y + j);
        if (d >= 1 || !this.on(X, Y)) continue;
        const q = a * (1 - d) ** 1.5;
        const lv = Math.floor(q * 6 + hash(X, Y) * 0.8) / 6;
        const o = this.p.get(X, Y)!;
        const add = (sh: number) => Math.min(255, ((o >> sh) & 255) + ((c >> sh) & 255) * lv * (0.35 + ((o >> sh) & 255) / 255));
        this.p.px(X, Y, (Math.round(add(16)) << 16) | (Math.round(add(8)) << 8) | Math.round(add(0)));
      }
  }
  /** cloth that ends in mist */
  mist(y0: number, y1: number, k = 0.6) {
    for (let y = y0; y < y1; y++) for (let x = -this.pad[0]; x < this.w - this.pad[0]; x++) if (this.on(x, y) && hash(x, y) < ((y - y0) / (y1 - y0)) * k) this.p.clear(x + this.pad[0], y + this.pad[1]);
  }
  /** the dark open shape of a mouth */
  hole(pts: P2[], c: RGB = 0x1a0612) {
    this.p.poly(pts, c);
  }
  /** recolour lit pixels inside a shape, keeping their shading */
  dye(x: number, y: number, rx: number, ry: number, c: RGB, a = 0.6) {
    for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) {
      if ((i / rx) ** 2 + (j / ry) ** 2 > 1) continue;
      const o = this.p.get(Math.round(x + i), Math.round(y + j));
      if (o !== null) this.p.px(Math.round(x + i), Math.round(y + j), mix(o, c, a));
    }
  }
  /** put a spot of the glow layer out again */
  unglow(x: number, y: number) {
    this.glow.clear(Math.floor(x) + this.pad[0], Math.floor(y) + this.pad[1]);
  }
  /** the finished picture, cut to its rows; `air` rows stay below the feet of things that fly */
  out(air = 0): Drawn {
    const full = (y: number) => {
      let n = 0;
      for (let x = 0; x < this.w; x++) if (this.p.data[(y * this.w + x) * 4 + 3]) n++;
      return n > 4;
    };
    let y0 = 0;
    let y1 = this.h - 1;
    while (y0 < y1 && !full(y0)) y0++;
    while (y1 > y0 && !full(y1)) y1--;
    y0 = Math.max(0, y0 - 4);
    const cut = (c: PixelCanvas) => {
      const o = new PixelCanvas(this.w, y1 - y0 + 1 + air);
      o.data.set(c.data.subarray(y0 * this.w * 4, (y1 + 1) * this.w * 4));
      return o;
    };
    return { canvas: cut(this.p), glow: cut(this.glow) };
  }
}
