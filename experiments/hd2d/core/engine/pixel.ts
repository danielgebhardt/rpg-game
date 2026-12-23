/**
 * A tiny software pixel canvas used to draw every sprite and tile in code.
 * Colours are 0xRRGGBB numbers; 0 alpha = transparent (stored separately).
 * Pure TS (no DOM) so the same art can be rasterised in Node (app icons) and in the browser.
 */

export type RGB = number;

export class PixelCanvas {
  readonly w: number;
  readonly h: number;
  /** RGBA bytes */
  readonly data: Uint8ClampedArray;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  inside(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  px(x: number, y: number, c: RGB, a = 255) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (!this.inside(x, y)) return;
    const i = (y * this.w + x) * 4;
    if (a < 255 && this.data[i + 3] > 0) {
      const t = a / 255;
      this.data[i] = this.data[i] * (1 - t) + ((c >> 16) & 255) * t;
      this.data[i + 1] = this.data[i + 1] * (1 - t) + ((c >> 8) & 255) * t;
      this.data[i + 2] = this.data[i + 2] * (1 - t) + (c & 255) * t;
      this.data[i + 3] = Math.max(this.data[i + 3], a);
      return;
    }
    this.data[i] = (c >> 16) & 255;
    this.data[i + 1] = (c >> 8) & 255;
    this.data[i + 2] = c & 255;
    this.data[i + 3] = a;
  }

  get(x: number, y: number): RGB | null {
    if (!this.inside(x, y)) return null;
    const i = (y * this.w + x) * 4;
    if (this.data[i + 3] === 0) return null;
    return (this.data[i] << 16) | (this.data[i + 1] << 8) | this.data[i + 2];
  }

  clear(x: number, y: number) {
    if (!this.inside(x, y)) return;
    this.data[(y * this.w + x) * 4 + 3] = 0;
  }

  fill(c: RGB) {
    this.rect(0, 0, this.w, this.h, c);
  }

  rect(x: number, y: number, w: number, h: number, c: RGB) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.px(i, j, c);
  }

  /** Filled ellipse; `shade` gives each pixel a colour from its normalised position (-1..1). */
  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB | ((nx: number, ny: number) => RGB)) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) this.px(x, y, typeof c === 'function' ? c(nx, ny) : c);
      }
    }
  }

  /** Filled polygon (even-odd), points in pixel coordinates. */
  poly(pts: [number, number][], c: RGB | ((x: number, y: number) => RGB)) {
    const ys = pts.map((p) => p[1]);
    const y0 = Math.floor(Math.min(...ys));
    const y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y <= y1; y++) {
      const sy = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) {
          this.px(x, y, typeof c === 'function' ? c(x, y) : c);
        }
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, c: RGB, thick = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      if (thick <= 1) this.px(Math.round(x), Math.round(y), c);
      else this.rect(Math.round(x - thick / 2), Math.round(y - thick / 2), thick, thick, c);
    }
  }

  /** Draw a sprite from text rows, where each character maps to a colour (or is transparent). */
  pattern(x: number, y: number, rows: string[], pal: Record<string, RGB>) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        const c = pal[ch];
        if (c !== undefined) this.px(x + i, y + j, c);
      }
    });
  }

  /** Dark outline around every opaque pixel (4-neighbourhood), drawn into transparent pixels. */
  outline(c: RGB = 0x14101e, diagonal = false) {
    const solid = new Uint8Array(this.w * this.h);
    for (let i = 0; i < this.w * this.h; i++) solid[i] = this.data[i * 4 + 3] > 0 ? 1 : 0;
    const at = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && solid[y * this.w + x] === 1;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (solid[y * this.w + x]) continue;
        let n = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
        if (!n && diagonal) n = at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1) || at(x + 1, y + 1);
        if (n) this.px(x, y, c);
      }
    }
  }

  /** Copy another canvas in (opaque pixels only). */
  blit(src: PixelCanvas, dx: number, dy: number, flipX = false) {
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const i = (y * src.w + x) * 4;
        if (src.data[i + 3] === 0) continue;
        const c = (src.data[i] << 16) | (src.data[i + 1] << 8) | src.data[i + 2];
        this.px(dx + (flipX ? src.w - 1 - x : x), dy + y, c, src.data[i + 3]);
      }
    }
  }

  /** Replace every pixel of colour `from` with `to`. */
  recolor(map: Map<RGB, RGB>) {
    for (let i = 0; i < this.w * this.h; i++) {
      if (this.data[i * 4 + 3] === 0) continue;
      const c = (this.data[i * 4] << 16) | (this.data[i * 4 + 1] << 8) | this.data[i * 4 + 2];
      const t = map.get(c);
      if (t !== undefined) {
        this.data[i * 4] = (t >> 16) & 255;
        this.data[i * 4 + 1] = (t >> 8) & 255;
        this.data[i * 4 + 2] = t & 255;
      }
    }
  }
}

/** Mix two colours, t = 0 gives a, 1 gives b. */
export function mix(a: RGB, b: RGB, t: number): RGB {
  const r = ((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t;
  const g = ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t;
  const bl = (a & 255) * (1 - t) + (b & 255) * t;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
}

export const lighten = (c: RGB, t: number) => mix(c, 0xffffff, t);
export const darken = (c: RGB, t: number) => mix(c, 0x000000, t);

/** Three-tone shading from a normalised position, light from the top left. */
export function shade3(base: RGB, hi = 0.3, lo = 0.35) {
  return (nx: number, ny: number) => {
    const d = nx * 0.6 + ny * 0.8;
    if (d < -0.55) return lighten(base, hi);
    if (d > 0.45) return darken(base, lo);
    return base;
  };
}

/** Deterministic PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
