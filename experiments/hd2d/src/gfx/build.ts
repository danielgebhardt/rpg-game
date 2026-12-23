/** Houses and walls. */
import * as THREE from 'three';
import type { HouseStyle, WallStyle } from './skin';
import type { Cell } from '../../core/world/legend';
import { clamp, fbm, hash2, rng, vnoise } from './noise';
import { mat, type Geo, type V3 } from './geo';
import { limb, roof, type Ctx3 } from './props';

const F = { fade: true } as const;
const W = (n: string, color?: number) => mat(n, { ...F, color });
const flat = (color: number, emissive?: number) => mat('flat', { color, emissive, fade: true });

export interface House {
  x0: number;
  x1: number;
  y0: number;
  /** first and last wall row */
  f0: number;
  f1: number;
  /** wall characters by column, last wall row */
  face: { x: number; kind: 'wall' | 'window' | 'door' }[];
  upper: { x: number; y: number; kind: 'wall' | 'window' | 'door' }[];
  style: string;
}

const isRoof = (c?: Cell) => !!c && /^(roofTop|roofTopB|slate|canvasTop|canvasTopB)$/.test(c.base);
const isFace = (c?: Cell) => !!c && /^(houseFace|window|vesperFace|vesperWindow|canvasFace|canvasLit)$/.test(c.base);

export function findHouses(cells: Cell[][]): House[] {
  const H = cells.length;
  const W2 = cells[0].length;
  const seen = new Set<number>();
  const out: House[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W2; x++) {
      if (seen.has(y * W2 + x) || !isRoof(cells[y][x])) continue;
      const base = cells[y][x].base;
      let x1 = x;
      while (isRoof(cells[y][x1 + 1]) && cells[y][x1 + 1].base === base) x1++;
      let y1 = y;
      while (cells[y1 + 1] && cells[y1 + 1].slice(x, x1 + 1).every((c) => c.base === base)) y1++;
      for (let j = y; j <= y1; j++) for (let i = x; i <= x1; i++) seen.add(j * W2 + i);
      let f1 = y1;
      while (cells[f1 + 1] && cells[f1 + 1].slice(x, x1 + 1).every(isFace)) f1++;
      const kind = (c: Cell) => (c.obj ? 'door' : /indow|Lit/.test(c.base) ? 'window' : 'wall') as 'wall';
      const face = f1 > y1 ? cells[f1].slice(x, x1 + 1).map((c, i) => ({ x: x + i, kind: kind(c) })) : [];
      const upper: House['upper'] = [];
      for (let j = y1 + 1; j < f1; j++) for (let i = x; i <= x1; i++) upper.push({ x: i, y: j, kind: kind(cells[j][i]) });
      out.push({ x0: x, x1: x1 + 1, y0: y, f0: y1 + 1, f1, face, upper, style: base });
    }
  return out;
}

export function house(c: Ctx3, h: House, seed: number, own: HouseStyle = {}) {
  const roofTex = h.style === 'roofTopB' ? (own.roofB ?? 'roofBlue') : h.style === 'slate' ? (own.roofSlate ?? 'roofSlate') : (own.roof ?? 'roofRed');
  const r = rng(seed * 31 + 7);
  // no lamp has burned here for a long time
  if (own.dark) c = { ...c, night: false };
  const lamp = own.dark ? 0x2c3850 : 0;
  const { g } = c;
  const storeys = Math.max(1, h.f1 - h.f0 + 1);
  const wallH = 0.35 + 1.62 * storeys;
  const zf = h.f1 + 0.62;
  const zb = h.y0 + 0.25;
  const x0 = h.x0 + 0.12;
  const x1 = h.x1 - 0.12;
  const y = Math.min(c.h(x0, zf), c.h(x1, zf)) - 0.05;
  const tent = h.style.startsWith('canvas');
  const wall = W(tent ? 'canvas' : h.style === 'slate' ? 'cryptFace' : (own.wall ?? 'plaster'));
  const beam = W(own.beam ?? 'timber');
  const beamH = W(own.beamH ?? 'timberH');
  const shade = (_x: number, yy: number) => (yy < y + 0.4 ? 0.72 : yy > y + wallH - 0.05 ? 0.78 : 1);
  g.box(W('base'), (x0 + x1) / 2, y, (zb + zf) / 2, x1 - x0 + 0.12, 0.36, zf - zb + 0.12);
  g.box(wall, (x0 + x1) / 2, y + 0.3, (zb + zf) / 2, x1 - x0, wallH - 0.3, zf - zb, { shade });
  const top = y + wallH;
  if (!tent) {
    // timber frame
    for (const x of [x0, x1]) g.box(beam, x, y + 0.3, zf, 0.16, wallH - 0.3, 0.16);
    for (const x of [x0, x1]) g.box(beam, x, y + 0.3, zb, 0.16, wallH - 0.3, 0.16);
    for (const yy of [0.34, wallH - 0.14, ...(storeys > 1 ? [0.3 + 1.62] : [])]) {
      g.box(beamH, (x0 + x1) / 2, y + yy, zf + 0.02, x1 - x0, 0.13, 0.09);
      for (const x of [x0 - 0.02, x1 + 0.02]) g.box(beam, x, y + yy, (zb + zf) / 2, 0.09, 0.13, zf - zb);
    }
    for (const x of [x0 - 0.02, x1 + 0.02]) g.box(beam, x, y + 0.3, (zb + zf) / 2, 0.09, wallH - 0.4, 0.13);
  }
  const door = h.face.find((f) => f.kind === 'door');
  const items = [...h.face.map((f) => ({ ...f, y: h.f1 })), ...h.upper];
  for (const f of items) {
    const cx = f.x + 0.5;
    const by = y + 0.36 + (h.f1 - f.y) * 1.62;
    if (f.kind === 'window') {
      const lit = lamp || (c.night ? 0xffb860 : 0xc88a48);
      g.box(beamH, cx, by + 0.42, zf + 0.03, 0.66, 0.74, 0.07);
      g.box(flat(0x503818, lit), cx, by + 0.49, zf + 0.045, 0.5, 0.6, 0.07);
      g.box(beam, cx, by + 0.49, zf + 0.06, 0.045, 0.6, 0.07);
      g.box(beamH, cx, by + 0.78, zf + 0.06, 0.5, 0.045, 0.07);
      // shutters and a flower box
      if (!tent) {
        const sc = W('lumber', h.style === 'roofTopB' ? 0x8ab0d8 : h.style === 'slate' ? 0xa8a0b8 : 0xb8d0a0);
        for (const s of [-1, 1]) g.box(sc, cx + s * 0.43, by + 0.44, zf + 0.05, 0.22, 0.7, 0.05);
        g.box(beamH, cx, by + 0.26, zf + 0.16, 0.72, 0.16, 0.2);
        for (let k = 0; k < 6; k++) {
          g.box(flat([0xd84848, 0xf0c040, 0xe878a0, 0xf4f0e8][Math.floor(r() * 4)]), cx - 0.28 + k * 0.112, by + 0.42 + r() * 0.08, zf + 0.15 + r() * 0.08, 0.09, 0.09, 0.09);
          g.box(flat(0x3e6a2c), cx - 0.3 + k * 0.118, by + 0.38, zf + 0.17, 0.1, 0.08, 0.12);
        }
      }
      if (c.night) c.glow(cx, by + 0.8, zf + 0.2, 1.7, 0xffa040, 0.4);
    } else if (f.kind === 'door') {
      g.box(flat(0x140c08), cx, y + 0.04, zf + 0.02, 0.8, 1.36, 0.06);
      g.box(W('lumber', 0xb08060), cx, y + 0.06, zf + 0.05, 0.66, 1.28, 0.05);
      for (const yy of [0.35, 1.0]) g.box(W('metal', 0x7a7068), cx, y + yy, zf + 0.08, 0.62, 0.06, 0.03);
      g.box(W('gold'), cx + 0.22, y + 0.66, zf + 0.1, 0.07, 0.07, 0.05);
      for (const s of [-1, 1]) g.box(beam, cx + s * 0.42, y + 0.02, zf + 0.06, 0.13, 1.44, 0.14);
      g.box(beamH, cx, y + 1.4, zf + 0.06, 0.98, 0.14, 0.16);
      g.box(W('stone'), cx, y - 0.02, zf + 0.24, 1.05, 0.12, 0.42);
      // a little porch roof and a lantern
      if (!tent) {
        const tex = W(roofTex);
        g.quad(tex, [cx - 0.68, y + 1.86, zf], [cx + 0.68, y + 1.86, zf], [cx + 0.68, y + 1.56, zf + 0.62], [cx - 0.68, y + 1.56, zf + 0.62]);
        g.box(beamH, cx, y + 1.49, zf + 0.6, 1.36, 0.07, 0.05);
        for (const s of [-1, 1]) limb(g, beam, [cx + s * 0.58, y + 1.12, zf + 0.04], [cx + s * 0.58, y + 1.52, zf + 0.5], 0.04, 0.04, 4);
        g.box(flat(0x402000, 0xffb450), cx + 0.62, y + 1.08, zf + 0.16, 0.12, 0.18, 0.12);
        g.box(W('metal', 0x4a4440), cx + 0.62, y + 1.26, zf + 0.16, 0.17, 0.04, 0.17);
        if (!lamp) c.glow(cx + 0.62, y + 1.16, zf + 0.2, 1.2, 0xffa648, c.night ? 0.6 : 0.3);
        if (c.night) c.emit({ x: cx + 0.5, y: y + 1.2, z: zf + 0.5, color: 0xffa850, power: 6, range: 6, flicker: 0.12 });
      }
    } else if (!tent) {
      if (r() < 0.55) {
        // a diagonal brace
        const s = r() < 0.5 ? 1 : -1;
        limb(g, beam, [cx - s * 0.42, by + 0.05, zf + 0.0], [cx + s * 0.42, by + 1.35, zf + 0.0], 0.07, 0.07, 4);
      } else if (r() < 0.5) ivy(g, cx, y + 0.3, zf + 0.06, r);
    }
  }
  if (door === undefined && !h.face.length) return;
  if (tent) {
    const m = W('canvas', h.style === 'canvasTopB' ? 0xd0a090 : 0xffffff);
    roof(g, m, W('lumberH'), x0 - 0.2, x1 + 0.2, zb - 0.1, zf + 0.3, top - 0.1, 1.2, wall);
    return;
  }
  const tex = W(roofTex);
  const rise = clamp((zf - zb) * 0.52, 1.1, 2.1);
  roof(g, tex, beamH, x0 - 0.32, x1 + 0.32, zb - 0.32, zf + 0.42, top - 0.08, rise, wall);
  // dormer window on wide houses
  const zc = (zb + zf) / 2;
  if (h.x1 - h.x0 >= 6) {
    const dx = x0 + (x1 - x0) * (door && door.x + 0.5 < (x0 + x1) / 2 ? 0.68 : 0.32);
    const dz = zf - 0.38;
    const dy = top + 0.12;
    g.box(wall, dx, dy, dz - 0.35, 0.9, 0.62, 0.95);
    g.box(flat(0x503818, lamp || (c.night ? 0xffb860 : 0xc88a48)), dx, dy + 0.14, dz + 0.1, 0.42, 0.42, 0.06);
    g.box(beam, dx, dy + 0.14, dz + 0.12, 0.05, 0.42, 0.06);
    for (const s of [-1, 1]) g.box(beam, dx + s * 0.45, dy, dz + 0.12, 0.1, 0.64, 0.08);
    // its own little gable, ridge running back into the roof
    const p = 0.62;
    for (const s of [-1, 1]) {
      const a: V3 = [dx, dy + 0.62 + 0.42, dz + 0.3];
      const b: V3 = [dx, dy + 0.62 + 0.42, dz - 1.2];
      const d: V3 = [dx + s * p, dy + 0.56, dz - 1.2];
      const e: V3 = [dx + s * p, dy + 0.56, dz + 0.3];
      if (s > 0) g.quad(tex, b, a, e, d, { n: [0.6, 0.8, 0] });
      else g.quad(tex, a, b, d, e, { n: [-0.6, 0.8, 0] });
    }
    const bf = g.buf(wall);
    g.tri(bf, [[dx, dy + 1.0, dz + 0.11], [dx - 0.5, dy + 0.6, dz + 0.11], [dx + 0.5, dy + 0.6, dz + 0.11]], [0, 0, 1], [[0.1, 0], [0, 0.1], [0.2, 0.1]], [0.9, 0.9, 0.9]);
  }
  // chimney with smoke
  const chx = r() < 0.5 ? x0 + 0.65 : x1 - 0.65;
  const chz = zc - 0.35;
  g.box(W('brick', 0xd8b8a0), chx, top, chz, 0.5, rise + 0.55, 0.46);
  g.box(W('base'), chx, top + rise + 0.5, chz, 0.62, 0.13, 0.58);
  g.box(flat(0x1a1412), chx, top + rise + 0.63, chz, 0.3, 0.03, 0.28);
  if (!lamp) (c as Ctx3 & { smoke?: [number, number, number][] }).smoke?.push([chx, top + rise + 0.75, chz]);
}

function ivy(g: Geo, x: number, y: number, z: number, r: () => number) {
  const m = mat('leafC', { cut: true, fade: true, wind: 'leaf' });
  for (let k = 0; k < 9; k++) {
    const s = 0.34 + r() * 0.22;
    const px = x + (r() - 0.5) * 0.7 * (1 - k / 14);
    const py = y + k * 0.13 + r() * 0.1;
    g.quad(m, [px - s / 2, py + s, z], [px + s / 2, py + s, z + 0.05], [px + s / 2, py, z + 0.06], [px - s / 2, py, z + 0.02], { full: true, n: [0, 0.3, 1], shade: 0.8 + r() * 0.3 });
  }
}

// ------------------------------------------------------------------ walls

export const WALL_STYLE: Record<string, WallStyle> = {
  caveFace: { side: 'caveFace', top: 'caveFace', rough: 0.34, high: 2.6 },
  brickFace: { side: 'brick', top: 'base', rough: 0, high: 1.9 },
  houseFace: { side: 'innerWall', top: 'timberH', rough: 0, high: 2.5, room: true },
  towerFace: { side: 'towerFace', top: 'towerFace', rough: 0.02, high: 2.5 },
  keepFace: { side: 'keepFace', top: 'keepFace', rough: 0.02, high: 2.7 },
  iceFace: { side: 'iceFace', top: 'snow', rough: 0.3, high: 2.6 },
  sunkenFace: { side: 'sunkenFace', top: 'sunkenFace', rough: 0.05, high: 2.6 },
  slagFace: { side: 'slagFace', top: 'slagFace', rough: 0.34, high: 2.6 },
  forgeFace: { side: 'forgeFace', top: 'forgeFace', rough: 0.02, high: 2.6 },
  mirrorFace: { side: 'mirrorFace', top: 'mirrorFace', rough: 0, high: 2.6 },
  glassFace: { side: 'panes', top: 'panes', rough: 0, high: 2.4 },
  manorFace: { side: 'manorFace', top: 'timberH', rough: 0, high: 2.8, room: true },
  cryptFace: { side: 'cryptFace', top: 'cryptFace', rough: 0.05, high: 2.5 },
  canvasFace: { side: 'canvas', top: 'lumberH', rough: 0, high: 2.0 },
  hollowFace: { side: 'hollowFace', top: 'hollow', rough: 0.3, high: 2.8 },
  dreamFace: { side: 'dreamFace', top: 'dreamFace', rough: 0.26, high: 2.5 },
  duskFace: { side: 'duskFace', top: 'duskFace', rough: 0.02, high: 2.9 },
};

const isWall = (b: string) => /^(brick|cave|tower|keep|ice|sunken|slag|forge|mirror|glass|manor|crypt|dusk|canvas|hollow|dream)(Top|Face)$/.test(b) || b === 'houseFace';

/** Raises every wall tile. Walls in front of a room are kept low, so the room stays in view. */
export function buildWalls(c: Ctx3, cells: Cell[][], open: (x: number, y: number) => boolean, faceName: string, own?: Partial<WallStyle>, cut = false) {
  const H = cells.length;
  const W2 = cells[0].length;
  const st = { ...(WALL_STYLE[faceName] ?? WALL_STYLE.brickFace), ...own };
  const pad = 5;
  const DEEP = -3.4;
  const wallAt = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= W2 || y >= H) return true;
    return isWall(cells[y][x].base) || cells[y][x].base === 'void';
  };
  const hc = new Map<number, number>();
  const key = (x: number, y: number) => (y + pad) * (W2 + pad * 2) + x + pad;
  // distance to the nearest open tile, and how far north it lies
  const height = (x: number, y: number) => {
    const k = key(x, y);
    const had = hc.get(k);
    if (had !== undefined) return had;
    let v = 0;
    if (wallAt(x, y) && !open(x, y)) {
      let north = 99;
      for (let d = 1; d <= 4; d++) {
        let hit = false;
        for (let a = 0; a <= (st.room ? 0 : 1); a++) if (!wallAt(x - a, y - d) || !wallAt(x + a, y - d) || open(x, y - d)) hit = true;
        if (hit) {
          north = d;
          break;
        }
      }
      if (st.room) v = north <= 4 ? 0.22 : st.high;
      else {
        const full = st.high + (st.rough ? (fbm(x * 0.4, y * 0.4, 2, 8) - 0.5) * 1.6 : 0);
        v = north >= 99 ? full * (cut ? 1.28 : 1) : Math.min(full, [0, 0.42, 0.95, 1.55, 2.2][north]);
      }
    }
    hc.set(k, v);
    return v;
  };
  const reach = (x: number, y: number) => {
    let d = 9;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (!wallAt(x + i, y + j)) d = Math.min(d, Math.max(Math.abs(i), Math.abs(j)));
    return d;
  };
  // cut out: only the rock round the rooms is there, and beyond it the drop
  const gone = (x: number, y: number) => cut && (x < -pad || y < -pad || x >= W2 + pad || y >= H + 2 || (wallAt(x, y) && !open(x, y) && reach(x, y) > (y < 0 || hash2(x, y, 4) < 0.6 ? 3 : 2)));
  const side = W(st.side);
  const top = W(st.top);
  const bs = c.g.buf(side);
  const bt = c.g.buf(top);
  const R = st.rough;
  // the same nudge for the same corner, whichever wall draws it
  const nudge = (p: V3): V3 => {
    if (!R) return p;
    const k = p[1] < 0.02 ? 0.5 : 1;
    const a = vnoise(p[0] * 1.7 + p[1] * 1.3, p[2] * 1.7 - p[1] * 0.9, 3) - 0.5;
    const b = vnoise(p[0] * 1.9 - p[1] * 1.1, p[2] * 1.5 + p[1] * 1.7, 5) - 0.5;
    const q = vnoise(p[0] * 2.3, p[2] * 2.3 + p[1], 7) - 0.5;
    return [p[0] + a * R * 1.7 * k, p[1] + (p[1] > 0.02 ? q * R * 1.5 : 0), p[2] + b * R * 1.7 * k];
  };
  const tri = (b: typeof bs, p: V3[], uv: [number, number][], s: number[]) => {
    const e1 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]];
    const e2 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
    c.g.tri(b, p, [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], uv, s);
  };
  const n = R > 0.1 ? 2 : 1;
  for (let y = -pad; y < H + 2; y++)
    for (let x = -pad; x < W2 + pad; x++) {
      const h = height(x, y);
      if (h <= 0 || gone(x, y)) continue;
      const far = reach(x, y);
      if (st.room && far > 1) continue;
      const dim = st.room ? 1 : far <= 1 ? 1 : far === 2 ? (cut ? 0.72 : 0.5) : cut ? 0.5 : 0.16;
      // top
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const q = (a: number, b: number): V3 => nudge([x + (i + a) / n, h, y + (j + b) / n]);
          const P = [q(0, 0), q(0, 1), q(1, 1), q(1, 0)];
          const uv = P.map((p) => [p[0] / bt.size[0], p[2] / bt.size[1]] as [number, number]);
          const s = (st.room ? 0.55 : 0.8) * dim;
          tri(bt, [P[0], P[1], P[2]], [uv[0], uv[1], uv[2]], [s, s, s]);
          tri(bt, [P[0], P[2], P[3]], [uv[0], uv[2], uv[3]], [s, s, s]);
        }
      // sides, down to whatever stands next door
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]] as const) {
        const lo = gone(x + dx, y + dy) ? DEEP : height(x + dx, y + dy);
        if (lo >= h - 0.01) continue;
        const a: [number, number] = dy === 1 ? [x, y + 1] : dy === -1 ? [x + 1, y] : dx === 1 ? [x + 1, y + 1] : [x, y];
        const b: [number, number] = dy === 1 ? [x + 1, y + 1] : dy === -1 ? [x, y] : dx === 1 ? [x + 1, y] : [x, y + 1];
        const rows = R > 0.1 ? Math.max(1, Math.round((h - lo) / 0.55)) : lo < 0 ? 3 : 1;
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < n; i++) {
            const q = (s: number, t: number): V3 => {
              const u = (i + s) / n;
              const yy = h + ((lo - h) * (j + t)) / rows;
              return nudge([a[0] + (b[0] - a[0]) * u, yy, a[1] + (b[1] - a[1]) * u]);
            };
            const P = [q(0, 0), q(0, 1), q(1, 1), q(1, 0)];
            const U = (p: V3): [number, number] => [(dx ? p[2] : p[0]) / bs.size[0], -p[1] / bs.size[1]];
            const S = (p: V3) => dim * (p[1] < 0 ? 0.5 * clamp(1 + p[1] / 3) : 0.5 + 0.5 * clamp(p[1] / 0.8)) * (p[1] > h - 0.1 ? 1.08 : 1);
            tri(bs, [P[0], P[1], P[2]], [U(P[0]), U(P[1]), U(P[2])], [S(P[0]), S(P[1]), S(P[2])]);
            tri(bs, [P[0], P[2], P[3]], [U(P[0]), U(P[2]), U(P[3])], [S(P[0]), S(P[2]), S(P[3])]);
          }
        // indoors: skirting, a rail and posts on the back wall
        if (st.room && lo === 0 && h > 1) {
          const m = W('timberH');
          const cx = (a[0] + b[0]) / 2 + dx * 0.03;
          const cz = (a[1] + b[1]) / 2 + dy * 0.03;
          const w = dy ? 1 : 0.07;
          const d = dy ? 0.07 : 1;
          c.g.box(m, cx, 0, cz, w, 0.2, d);
          c.g.box(m, cx, 1.0, cz, w, 0.08, d);
          c.g.box(m, cx, h - 0.16, cz, w, 0.16, d);
          c.g.box(W('lumber', 0xc0a080), cx, 0.2, cz, dy ? 1 : 0.03, 0.8, dy ? 0.03 : 1);
          if ((dy ? x : y) % 3 === 0) c.g.box(W('timber'), dy ? x : cx, 0, dy ? cz : y, 0.14, h, 0.14);
        }
      }
    }
  return { height };
}

/** Stalactite-free cave dressing: glowing mushrooms, moss and pebbles along the walls. */
export function glowcap(c: Ctx3, x: number, z: number, s: number, color: number, seed: number, light: boolean) {
  const y = c.h(x, z);
  const col = new THREE.Color(color);
  for (let k = 0; k < 3 + (seed % 3); k++) {
    const a = hash2(k, seed) * 6.28;
    const d = k ? 0.13 + hash2(k, seed, 2) * 0.16 : 0;
    const q = s * (k ? 0.45 + hash2(k, seed, 3) * 0.35 : 1);
    const px = x + Math.cos(a) * d;
    const pz = z + Math.sin(a) * d * 0.7;
    c.g.lathe(flat(0xa8c0b0, col.clone().multiplyScalar(0.12).getHex()), px, y, pz, [[0.05 * q, 0], [0.035 * q, 0.3 * q]], 6);
    c.g.lathe(flat(col.clone().multiplyScalar(0.5).getHex(), col.clone().multiplyScalar(0.5).getHex()), px, y + 0.27 * q, pz, [[0.16 * q, 0], [0.17 * q, 0.03 * q], [0.1 * q, 0.13 * q], [0, 0.17 * q]], 9);
  }
  c.glow(x, y + 0.25 * s, z, 1.7 * s, color, 0.3);
  if (light) c.emit({ x, y: y + 0.55, z: z + 0.15, color, power: 3.2, range: 5, flicker: 0.05 });
}
