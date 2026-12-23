/**
 * The ground of a map as cut paper: every kind of ground is a sheet of card with a wavy scissor-cut edge, cliffs and
 * cave walls are stacks of such sheets, rooms are little boxes, houses are folded card. Returns plain triangle
 * buffers (position, normal, colour; the colour's alpha is a pattern number) and a list of standing props to place.
 */
export interface TMap { id: string; kind: string; theme: string; w: number; h: number; dark: boolean; night?: boolean; base: string[]; obj: string[]; solid: string; exits: { dir: string; cells: { x: number; y: number }[] }[]; filler: { base: string; obj?: string } | null; warps?: { x: number; y: number }[]; chests?: { x: number; y: number }[]; npcs?: { x: number; y: number }[] }
export interface Prop { id: string; x: number; z: number; y?: number; s?: number; flip?: boolean; deco?: boolean; rot?: number; cx?: number; cy?: number }

/** pattern numbers the ground shader knows (drawn as print or embossing on the card) */
const P = { plain: 0, plank: 1, flag: 2, brick: 3, carpet: 4, shingle: 5, timber: 6, parquet: 7, rib: 8, glass: 9, cobble: 10, canvas: 11, tuft: 12, lit: 13, plankV: 14 };
type Mat = [number, number?];
const G: Record<string, Mat> = {
  grass: [0x86b85a, P.tuft], grass2: [0x79ad52, P.tuft], flowers: [0x92c262, P.tuft], path: [0xe0c48c], sand: [0xefd9a0], ash: [0x7d6a6c], forest: [0x5c9a4e, P.tuft],
  stone: [0x9a97a4, P.flag], stoneDark: [0x5d5673, P.flag], cave: [0x5f7f7c], wood: [0xc08a56, P.plank], carpet: [0xa8384a, P.carpet], void: [0x1a1424],
  moor: [0x8a8460, P.tuft], moor2: [0x7a7354, P.tuft], moorwood: [0x5e5a48, P.tuft], bog: [0x54604a], snow: [0xe6ecf4], snow2: [0xd2dcea], ice: [0xa9d4e6, P.glass], sunken: [0x4f8480, P.flag], sand2: [0xdcc48c],
  vale: [0xc79a4c, P.tuft], vale2: [0xb4853e, P.tuft], valeflowers: [0xcfa659, P.tuft], parquet: [0x8f5a3c, P.parquet], crypt: [0x5c647a, P.flag],
  kiln: [0xd0aa86], kiln2: [0xbd9270], glasswood: [0x8fb8b4], slag: [0x4c4048], forgeFloor: [0x7a5a50, P.flag], glassFloor: [0x9db8cc, P.glass], lamplit: [0xf2d48a, P.lit], duskFloor: [0x4a3f62, P.glass],
};
const LIQUID: Record<string, number> = { water: 0x3f8fc0, lava: 0xf0702a };
/** [top, front, height style]: 'rock' = stacked torn sheets, 'box' = built walls */
const WALL: Record<string, [number, number, 'rock' | 'box', number?]> = {
  cave: [0x2f5a62, 0x4d8a86, 'rock'], ice: [0x9cc4de, 0xd6ecf6, 'rock'], slag: [0x4a2c30, 0x8a4a3c, 'rock'],
  brick: [0x7b5a48, 0xe9d6b0, 'box', P.timber], tower: [0x7d86a0, 0xa9b0c4, 'box', P.brick], keep: [0x3e3456, 0x64557e, 'box', P.brick], sunken: [0x2f5f5e, 0x5d9a90, 'box', P.brick], glass: [0x7ea894, 0xcfe6d2, 'box', P.glass],
  manor: [0x4a2a34, 0x8a4650, 'box', P.rib], crypt: [0x3a4258, 0x6a7490, 'box', P.brick], forge: [0x4a2e2a, 0x8c5a48, 'box', P.brick], mirror: [0x5a7894, 0xb4d2e4, 'box', P.glass], dusk: [0x2c2240, 0x52447a, 'box', P.glass], canvas: [0x9a8458, 0xd8c69a, 'box', P.canvas],
};
const MOUNT: Record<string, number[]> = {
  mountain: [0x7a8a5e, 0x86806e, 0x948b80, 0xa9a29a, 0xc4c0bc], ashpeak: [0x5e4c50, 0x523f46, 0x47353f, 0x5a4048, 0x7a4a44], moorpeak: [0x6a6650, 0x625e58, 0x5a5660, 0x6a6672, 0x827e8c], glasspeak: [0xb0c4c4, 0x9cc0cc, 0x8cb8d0, 0xa8d0e0, 0xd0eaf0],
};
const ROOF: Record<string, number> = { roofTop: 0xc4523e, roofTopB: 0x4a78b8, slate: 0x55587a, canvasTop: 0xc9b27c, canvasTopB: 0x8a9a6a };
const HOUSE = new Set(['roofTop', 'roofTopB', 'slate', 'houseFace', 'window', 'vesperFace', 'vesperWindow', 'canvasTop', 'canvasTopB', 'canvasFace', 'canvasLit']);
const BRIDGE = new Set(['bridgeH', 'bridgeV', 'dock']);
const wallOf = (b: string) => (/(Top|Face)$/.test(b) && !HOUSE.has(b) ? b.replace(/(Top|Face)$/, '') : '').replace('house', 'brick');

const hash = (x: number, y: number, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x: number, y: number, s: number) => { const xi = Math.floor(x), yi = Math.floor(y), f = (t: number) => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi); return (hash(xi, yi, s) * (1 - u) + hash(xi + 1, yi, s) * u) * (1 - v) + (hash(xi, yi + 1, s) * (1 - u) + hash(xi + 1, yi + 1, s) * u) * v; };
const mixc = (a: number, b: number, k: number) => { const f = (s: number) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s; return f(16) | f(8) | f(0); };
const CREAM = 0xfff0d2;

class Buf {
  pos: number[] = []; nor: number[] = []; col: number[] = [];
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: number, p: number) {
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.col.push(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, (p + 0.5) / 32);
  }
  /** a,b,c,d in clockwise order seen from the side the normal points to (Godot's front faces) */
  quad(a: number[], b: number[], c: number[], d: number[], n: number[], col: number, p = 0) { for (const q of [a, b, c, a, c, d]) this.v(q[0], q[1], q[2], n[0], n[1], n[2], col, p); }
  tri(a: number[], b: number[], c: number[], n: number[], col: number, p = 0) { for (const q of [a, b, c]) this.v(q[0], q[1], q[2], n[0], n[1], n[2], col, p); }
  top(x0: number, z0: number, x1: number, z1: number, y: number, col: number, p = 0) { this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], col, p); }
  box(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, top: number, side: number, pTop = 0, pSide = 0, back = false) {
    this.top(x0, z0, x1, z1, y1, top, pTop);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1], [0, 0, 1], side, pSide);
    this.quad([x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0], [-1, 0, 0], mixc(side, 0x2a1838, 0.14), pSide);
    this.quad([x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1], [1, 0, 0], mixc(side, 0x2a1838, 0.14), pSide);
    if (back) this.quad([x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0], [0, 0, -1], side, pSide);
  }
}

/** One sheet of card: the region where the smoothed mask is above `iso`, at height y, `thick` deep. */
function sheet(b: Buf, mask: (x: number, y: number) => number, x0: number, y0: number, x1: number, y1: number, o: { iso?: number; amp?: number; freq?: number; seed?: number; y: number; thick: number; col: number; pat?: number; edge?: number; R?: number }) {
  const R = o.R ?? 5, W = (x1 - x0) * R, H = (y1 - y0) * R, iso = o.iso ?? 0.5, amp = o.amp ?? 0.16, fr = o.freq ?? 1.7, seed = o.seed ?? 1;
  const m = new Float32Array((x1 - x0 + 2) * (y1 - y0 + 2)), mw = x1 - x0 + 2;
  let any = false;
  for (let y = 0; y < y1 - y0 + 2; y++) for (let x = 0; x < mw; x++) { const v = mask(x0 + x - 1, y0 + y - 1); m[y * mw + x] = v; if (v) any = true; }
  if (!any) return;
  const f = new Float32Array((W + 1) * (H + 1));
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
    // tile centres sit at +0.5, so the half-way line of the blend runs along tile edges
    const u = i / R + 0.5, v = j / R + 0.5, xi = Math.floor(u), yi = Math.floor(v), a = u - xi, c = v - yi, k = yi * mw + xi;
    const e = m[k], g = m[k + 1], h = m[k + mw], q = m[k + mw + 1];
    let s = (e * (1 - a) + g * a) * (1 - c) + (h * (1 - a) + q * a) * c;
    if (amp && s > 0.02 && s < 0.98) s += (vnoise((x0 + i / R) * fr, (y0 + j / R) * fr, seed) - 0.5) * 2 * amp + (vnoise((x0 + i / R) * fr * 3, (y0 + j / R) * fr * 3, seed + 9) - 0.5) * amp * 0.7;
    f[j * (W + 1) + i] = s - iso;
  }
  const { y, col } = o, pat = o.pat ?? 0, edge = o.edge ?? mixc(col, CREAM, 0.6), low = y - o.thick;
  const X = (i: number) => x0 + i / R, Z = (j: number) => y0 + j / R;
  const full = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * (W + 1) + i, A = f[k], B = f[k + 1], C = f[k + W + 2], D = f[k + W + 1];
    const n = (A > 0 ? 1 : 0) + (B > 0 ? 1 : 0) + (C > 0 ? 1 : 0) + (D > 0 ? 1 : 0);
    if (!n) continue;
    if (n === 4) { full[j * W + i] = 1; continue; }
    const cs: [number, number, number][] = [[X(i), Z(j), A], [X(i + 1), Z(j), B], [X(i + 1), Z(j + 1), C], [X(i), Z(j + 1), D]];
    const poly: { x: number; z: number; cut: number }[] = [];
    for (let t = 0; t < 4; t++) {
      const p = cs[t], q = cs[(t + 1) % 4];
      if (p[2] > 0) poly.push({ x: p[0], z: p[1], cut: 0 });
      if (p[2] > 0 !== q[2] > 0) { const s = p[2] / (p[2] - q[2]); poly.push({ x: p[0] + (q[0] - p[0]) * s, z: p[1] + (q[1] - p[1]) * s, cut: p[2] > 0 ? 1 : 2 }); }
    }
    for (let t = 1; t + 1 < poly.length; t++) b.tri([poly[0].x, y, poly[0].z], [poly[t].x, y, poly[t].z], [poly[t + 1].x, y, poly[t + 1].z], [0, 1, 0], col, pat);
    if (o.thick > 0) for (let t = 0; t < poly.length; t++) {
      const p = poly[t], q = poly[(t + 1) % poly.length];
      if (p.cut !== 1 || q.cut !== 2) continue;
      // walking clockwise from above, outside is on the left of p -> q
      const dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz) || 1, nn = [dz / L, 0, -dx / L];
      b.quad([q.x, y, q.z], [p.x, y, p.z], [p.x, low, p.z], [q.x, low, q.z], nn, edge, 0);
    }
  }
  // whole cells: merged into long strips
  const seen = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (!full[j * W + i] || seen[j * W + i]) continue;
    let e = i; while (e < W && full[j * W + e] && !seen[j * W + e]) e++;
    let d = j + 1;
    for (; d < H; d++) { let ok = true; for (let t = i; t < e; t++) if (!full[d * W + t] || seen[d * W + t]) { ok = false; break; } if (!ok) break; }
    for (let q = j; q < d; q++) seen.fill(1, q * W + i, q * W + e);
    b.top(X(i), Z(j), X(e), Z(d), y, col, pat);
  }
}

export function terrain(m: TMap) {
  const b = new Buf();
  const props: Prop[] = [];
  const W = m.w, H = m.h, world = m.kind === 'world', room = m.kind === 'interior';
  const at = (x: number, y: number) => m.base[y * W + x];
  const E = room ? 0 : world ? 9 : 8;
  const fillB = m.filler?.base ?? (world ? 'water' : 'void');
  // a way out at the map's edge carries on into the scenery round it
  const exitOut = new Set<string>();
  for (const g of m.exits) for (const c of g.cells) exitOut.add(`${c.x},${c.y}`);
  const ext = (x: number, y: number): string => {
    if (x >= 0 && y >= 0 && x < W && y < H) return at(x, y);
    const ex = Math.max(0, Math.min(W - 1, x)), ey = Math.max(0, Math.min(H - 1, y)), e = at(ex, ey);
    if (world) return e;
    const side = (x < 0 || x >= W) !== (y < 0 || y >= H);
    if (side && (m.solid[ey * W + ex] !== '1' || LIQUID[e] || exitOut.has(`${ex},${ey}`)) && !HOUSE.has(e)) return e;
    return fillB;
  };
  const count: Record<string, number> = {};
  for (const k of m.base) if (G[k] && k !== 'path' && k !== 'void') count[k] = (count[k] ?? 0) + 1;
  let main = Object.keys(count).sort((p, q) => count[q] - count[p])[0] ?? 'grass';
  if (G[fillB] && fillB !== 'void' && m.kind === 'town') main = fillB;
  const under = (x: number, y: number) => { const k = ext(x, y); return HOUSE.has(k) || wallOf(k) || MOUNT[k] || BRIDGE.has(k) ? (BRIDGE.has(k) ? 'water' : main) : k; };
  const liquids = new Set<string>();
  for (let y = -E; y < H + E; y++) for (let x = -E; x < W + E; x++) { const k = ext(x, y); if (LIQUID[k]) liquids.add(k); }
  const isLiq = (x: number, y: number) => { const k = ext(x, y); return !!LIQUID[k] || (BRIDGE.has(k) && liquids.size > 0); };
  const X0 = -E, Y0 = -E, X1 = W + E, Y1 = H + E;
  const wet = liquids.size > 0;
  const mainCol = G[main][0], mainPat = G[main][1] ?? 0;

  if (room) {
    b.box(0, 0, W, H, -0.45, 0, mainCol, mixc(mainCol, CREAM, 0.5), mainPat, 0);
  } else if (!wet) {
    sheet(b, () => 1, X0, Y0, X1, Y1, { y: 0, thick: 0, amp: 0, col: mainCol, pat: mainPat, R: 1 });
  } else {
    const land = (x: number, y: number) => (isLiq(x, y) ? 0 : 1);
    const lava = liquids.has('lava') && !liquids.has('water');
    // two darker sheets under the shore, like a layered relief map
    sheet(b, land, X0, Y0, X1, Y1, { y: -0.2, thick: 0.12, iso: 0.2, amp: 0.12, seed: 5, col: lava ? 0x8a3a2a : 0x6fb6c8 });
    sheet(b, land, X0, Y0, X1, Y1, { y: -0.1, thick: 0.1, iso: 0.34, amp: 0.13, seed: 6, col: lava ? 0x5a2c2c : 0xe8d29a });
    sheet(b, land, X0, Y0, X1, Y1, { y: 0, thick: 0.1, amp: 0.13, seed: 7, col: mainCol, pat: mainPat });
  }
  // the other kinds of ground, one thin sheet each
  const kinds = new Set<string>();
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const k = under(x, y); if (G[k] && k !== main && k !== 'void') kinds.add(k); }
  const order = ['forest', 'moorwood', 'glasswood', 'grass2', 'moor2', 'snow2', 'sand2', 'kiln2', 'vale2', 'flowers', 'valeflowers', 'sand', 'ash', 'bog', 'path', 'carpet'];
  const ks = [...kinds].sort((p, q) => order.indexOf(p) - order.indexOf(q));
  ks.forEach((k, i) => {
    const y = 0.018 + i * 0.012, built = (G[k][1] ?? 0) >= 1 && G[k][1] !== P.tuft;
    // paths run on under bridges' ends and up to doors
    const isK = (x: number, yy: number) => (under(x, yy) === k || (k === 'path' && isDoor(x, yy)) ? 1 : 0);
    if (built) { for (let yy = Y0; yy < Y1; yy++) for (let x = X0; x < X1; x++) if (isK(x, yy)) b.box(x, yy, x + 1, yy + 1, 0, y, G[k][0], mixc(G[k][0], CREAM, 0.5), G[k][1]); }
    else sheet(b, isK, X0, Y0, X1, Y1, { y, thick: 0.05, seed: 20 + i, amp: k === 'path' ? 0.12 : 0.2, col: G[k][0], pat: G[k][1] ?? 0 });
  });
  function isDoor(x: number, y: number) { return x >= 0 && y >= 0 && x < W && y < H && /^(door|tentflap)$/.test(m.obj[y * W + x]); }

  // ---------------------------------------------------------------- walls
  const wallAt = (x: number, y: number) => wallOf(ext(x, y));
  /** how many wall tiles lie between this one and the floor to its north (what a tall wall here would hide) */
  const roomNorth = (x: number, y: number) => { let d = 1; while (d < 6 && (wallAt(x, y - d) || y - d < Y0)) d++; return d; };
  const wallKinds = new Set<string>();
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const w = wallAt(x, y); if (w && WALL[w]) wallKinds.add(w); }
  for (const w of wallKinds) {
    const [top, face, style, pat = 0] = WALL[w];
    if (style === 'rock') {
      const N = 6, step = 0.27;
      for (let k = 0; k < N; k++) {
        const h = (k + 1) * step, t = k / (N - 1);
        const mk = (x: number, y: number) => (wallAt(x, y) === w && roomNorth(x, y) - 0.45 >= h * 0.9 ? 1 : 0);
        sheet(b, mk, X0, Y0, X1, Y1, { y: h, thick: step, iso: 0.42 + t * 0.32, amp: 0.2, freq: 1.3 + k * 0.17, seed: 40 + k * 3, col: mixc(face, mixc(top, 0x140c24, t * 0.5), 0.25 + t * 0.75), edge: mixc(mixc(face, CREAM, 0.42), top, t * 0.45) });
      }
      continue;
    }
    const tall = room ? 1.75 : 1.7;
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
      if (wallAt(x, y) !== w) continue;
      const isFace = !wallAt(x, y + 1) && y + 1 < Y1 && ext(x, y + 1) !== 'void';
      const lowH = 0.34;
      b.box(x, y, x + 1, y + 1, 0, lowH, top, mixc(top, CREAM, 0.35));
      if (isFace) {
        const h = Math.min(tall, roomNorth(x, y) - 1 + 0.95);
        b.box(x, y + 0.62, x + 1, y + 1, 0, h, mixc(face, CREAM, 0.45), face, 0, pat);
        b.box(x, y + 0.98, x + 1, y + 1.03, 0, 0.14, mixc(top, CREAM, 0.2), mixc(top, CREAM, 0.12));
      }
    }
  }

  // ---------------------------------------------------------------- mountains (world map): relief-map layers
  for (const k of new Set(m.base.filter((q) => MOUNT[q]))) {
    const cs = MOUNT[k], big = (x: number, y: number) => ext(x, y) === k;
    const deep = (x: number, y: number) => { let d = 0; for (; d < 3; d++) for (let a = -d - 1; a <= d + 1; a++) for (let c = -d - 1; c <= d + 1; c++) if (!big(x + a, y + c)) return d; return d; };
    cs.forEach((c, i) => {
      const need = i < 2 ? 0 : i < 4 ? 1 : 2;
      sheet(b, (x, y) => (big(x, y) && deep(x, y) >= need ? 1 : 0), X0, Y0, X1, Y1, { y: 0.16 + i * 0.2, thick: 0.2, iso: 0.38 + (i % 2) * 0.24, amp: 0.22, seed: 70 + i, freq: 1.2, col: c, edge: mixc(c, CREAM, 0.5), R: 4 });
    });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!big(x, y) || hash(x, y, 3) > (deep(x, y) ? 0.42 : 0.5)) continue;
      const d = deep(x, y), id = k === 'mountain' ? `peak${1 + Math.floor(hash(x, y, 4) * 3)}` : k === 'ashpeak' ? 'peakash' : k === 'moorpeak' ? 'peakmoor' : 'peakglass';
      props.push({ id, x: x + 0.5 + (hash(x, y, 5) - 0.5) * 0.4, z: y + 0.62, y: d === 0 ? 0.3 : d === 1 ? 0.68 : 0.9, s: 0.72 + hash(x, y, 6) * 0.35, flip: hash(x, y, 7) < 0.5 });
    }
  }

  // ---------------------------------------------------------------- bridges and docks
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = at(x, y);
    if (!BRIDGE.has(k)) continue;
    const v = k === 'bridgeV', c = 0xb98354, r = 0x8a5a3a;
    b.box(x + (v ? 0.06 : 0), y + (v ? 0 : 0.06), x + (v ? 0.94 : 1), y + (v ? 1 : 0.94), -0.04, 0.07, c, mixc(c, CREAM, 0.35), v ? P.plank : P.plankV);
    if (k === 'dock') { b.box(x + 0.1, y + 0.8, x + 0.24, y + 0.94, -0.3, -0.03, r, r); continue; }
    if (v) for (const s of [0.02, 0.9]) b.box(x + s, y, x + s + 0.08, y + 1, 0.07, 0.24, mixc(r, CREAM, 0.3), r);
    else for (const s of [0.02, 0.9]) b.box(x, y + s, x + 1, y + s + 0.08, 0.07, 0.24, mixc(r, CREAM, 0.3), r);
  }

  // ---------------------------------------------------------------- houses: folded card
  const done = new Set<number>();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!HOUSE.has(at(x, y)) || done.has(y * W + x)) continue;
    let x1 = x, y1 = y;
    const tent = /^canvas/.test(at(x, y));
    const roofK = at(x, y);
    // a house: this stretch of roof (one colour) and the walls under it
    while (x1 + 1 < W && HOUSE.has(at(x1 + 1, y)) && (ROOF[at(x1 + 1, y)] === undefined || at(x1 + 1, y) === roofK) && !done.has(y * W + x1 + 1)) x1++;
    let walls = 0;
    while (y1 + 1 < H && HOUSE.has(at(x, y1 + 1)) && !(walls && ROOF[at(x, y1 + 1)] !== undefined)) { y1++; if (ROOF[at(x, y1)] === undefined) walls++; }
    if (ROOF[at(x, y)] === undefined) walls++;
    for (let j = y; j <= y1; j++) for (let i = x; i <= x1; i++) done.add(j * W + i);
    const seed = x * 7 + y * 13, a0 = x + 0.08, a1 = x1 + 0.92, zf = y1 + 0.42, zb = Math.min(zf - 1.2, y + 0.35);
    const hw = tent ? 0.75 : 1.18, dep = zf - zb, ridge = hw + Math.min(tent ? 1.15 : 1.05, 0.34 * dep + 0.3), zm = zb + dep * 0.5;
    const vesper = roofK === 'slate';
    const wc = tent ? 0xe2d3a8 : vesper ? 0x8d86a4 : [0xf2e2bd, 0xead2a8, 0xf0dccb, 0xe4dcc0][Math.floor(hash(x, y, 1) * 4)];
    const rc = ROOF[roofK] ?? ROOF.roofTop, pw = tent ? P.canvas : P.timber;
    b.box(a0, zb, a1, zf, 0, hw, wc, wc, 0, pw);
    if (!tent) b.box(a0 - 0.05, zf - 0.02, a1 + 0.05, zf + 0.05, 0, 0.16, 0xb0a8b0, 0x9a92a0, 0, P.cobble);
    // gable ends
    for (const [xx, nx] of [[a0, -1], [a1, 1]] as const) {
      const A = [xx, hw, zb], B = [xx, ridge, zm], C = [xx, hw, zf];
      if (nx < 0) b.tri(A, B, C, [-1, 0, 0], mixc(wc, 0x2a1838, 0.12), 0); else b.tri(C, B, A, [1, 0, 0], mixc(wc, 0x2a1838, 0.12), 0);
    }
    // two roof sheets, each a slab of card with a pale cut edge
    const o = 0.22, th = 0.07, sl = (ridge - hw) / (zf - zm), ye = hw - sl * o, L = Math.hypot(1, sl), nf = [0, 1 / L, sl / L], e = mixc(rc, CREAM, 0.6), pr = tent ? P.canvas : P.shingle;
    const r0 = a0 - o, r1 = a1 + o, zF = zf + o, zB = zb - o;
    b.quad([r0, ridge + th, zm], [r1, ridge + th, zm], [r1, ye + th, zF], [r0, ye + th, zF], nf, rc, pr);
    b.quad([r1, ridge + th, zm], [r0, ridge + th, zm], [r0, ye + th, zB], [r1, ye + th, zB], [0, 1 / L, -sl / L], mixc(rc, 0x2a1838, 0.15), pr);
    b.quad([r0, ye + th, zF], [r1, ye + th, zF], [r1, ye - 0.02, zF], [r0, ye - 0.02, zF], [0, 0, 1], e);
    for (const [xx, nx] of [[r0, -1], [r1, 1]] as const) for (const [za, zc] of [[zm, zF], [zB, zm]] as const) {
      const ya = za === zm ? ridge : ye, yc = zc === zm ? ridge : ye, q = [[xx, ya + th, za], [xx, yc + th, zc], [xx, yc - 0.03, zc], [xx, ya - 0.03, za]];
      if (nx < 0) b.quad(q[0], q[1], q[2], q[3], [-1, 0, 0], e); else b.quad(q[1], q[0], q[3], q[2], [1, 0, 0], e);
    }
    b.box(r0 - 0.02, zm - 0.07, r1 + 0.02, zm + 0.07, ridge + th - 0.02, ridge + th + 0.06, mixc(rc, CREAM, 0.25), e);
    if (!tent) {
      const cx = hash(seed, 2) < 0.5 ? a0 + 0.55 : a1 - 0.55;
      b.box(cx - 0.17, zm + 0.12, cx + 0.17, zm + 0.42, hw, ridge + 0.42, 0x6a5058, 0xa87868, 0, P.brick, true);
      b.box(cx - 0.22, zm + 0.07, cx + 0.22, zm + 0.47, ridge + 0.42, ridge + 0.5, 0x8a6a68, 0xd8b8a0, 0, 0, true);
      props.push({ id: '_smoke', x: cx, z: zm + 0.27, y: ridge + 0.55 });
    }
    // the front: doors and lit windows where the map has them
    const doors: number[] = [], wins: number[] = [];
    for (let i = x; i <= x1; i++) for (let j = y; j <= y1; j++) {
      const ob = m.obj[j * W + i];
      if (ob === 'door' || ob === 'tentflap') doors.push(i);
      if (/^(window|vesperWindow|canvasLit)$/.test(at(i, j)) && !wins.includes(i)) wins.push(i);
    }
    for (const i of doors) props.push({ id: tent ? 'tentflap' : 'door', x: i + 0.5, z: zf + 0.05, s: tent ? 0.7 : 0.92, cx: i, cy: y1 });
    for (const i of wins) if (!doors.includes(i)) props.push({ id: vesper ? 'winTall' : 'win', x: i + 0.5, z: zf + 0.04, y: 0.34, s: 0.9 });
  }

  // ---------------------------------------------------------------- standing things
  const occupied = new Set<string>();
  for (const l of [m.warps ?? [], m.chests ?? [], m.npcs ?? []]) for (const q of l) occupied.add(`${q.x},${q.y}`);
  const pick = (id: string, x: number, y: number) => {
    const r = hash(x, y, 11);
    if (id === 'tree') return r < 0.45 ? 'tree' : r < 0.72 ? 'tree2' : 'tree3';
    if (id === 'pine') return r < 0.6 ? 'pine' : 'pine2';
    return id;
  };
  const FLAT = new Set(['rails', 'railsH']);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = m.obj[y * W + x];
    if (!o || o === 'door' || o === 'tentflap') continue;
    const j = /^(tree|pine|bush|rock|gnarl|deadtree|snowpine|palm|goldtree|glasstree|glasspine|coral|drift)$/.test(o);
    props.push({ id: pick(o, x, y), x: x + 0.5 + (j ? (hash(x, y, 12) - 0.5) * 0.22 : 0), z: y + (FLAT.has(o) ? 1 : o === 'fence' || o === 'counter' ? 0.62 : 0.78) + (j ? (hash(x, y, 13) - 0.5) * 0.16 : 0), s: j ? 0.9 + hash(x, y, 14) * 0.24 : 1, flip: j && hash(x, y, 15) < 0.5, cx: x, cy: y, y: BRIDGE.has(at(x, y)) ? 0.07 : 0 });
  }
  // the woods round a town
  if (m.filler?.obj) for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    if ((x >= 0 && y >= 0 && x < W && y < H) || ext(x, y) !== fillB) continue;
    const far = Math.max(-x, x - W + 1, -y, y - H + 1);
    if (far > 1 && hash(x, y, 16) < 0.24) continue;
    props.push({ id: pick(m.filler.obj, x, y), x: x + 0.5 + (hash(x, y, 12) - 0.5) * 0.5, z: y + 0.78 + (hash(x, y, 13) - 0.5) * 0.4, s: 0.9 + hash(x, y, 14) * 0.32, flip: hash(x, y, 15) < 0.5 });
  }
  // small things scattered on open ground (never in the middle of a tile, where people walk)
  const DECO: Record<string, [string, number][]> = {
    grass: [['tuft1', 0.2], ['tuft2', 0.16], ['tuft3', 0.1], ['flower1', 0.05], ['flower3', 0.04]], grass2: [['tuft1', 0.6], ['tuft3', 0.5], ['fern', 0.15]], flowers: [['flower1', 0.7], ['flower2', 0.7], ['flower3', 0.6], ['flower4', 0.6]],
    forest: [['fern', 0.2], ['toadstool', 0.1]], cave: [['pebbles', 0.14], ['moss', 0.07], ['glowcap', 0.045], ['stalagmite', 0.02]], sand: [['shellbit', 0.08], ['pebbles', 0.05]], sand2: [['shellbit', 0.1], ['pebbles', 0.05]], path: [['pebbles', 0.05]],
    ash: [['ashbone', 0.06], ['cinder', 0.08], ['pebbles', 0.06]], moor: [['moortuft', 0.3], ['pebbles', 0.05]], moor2: [['moortuft', 0.5]], bog: [['reeds', 0.35]], snow: [['snowtuft', 0.14]], snow2: [['snowtuft', 0.2]], ice: [['icicle', 0.03]],
    sunken: [['seaweed', 0.12], ['shellbit', 0.06]], vale: [['valeleaf', 0.3], ['leafpile', 0.05]], vale2: [['valeleaf', 0.4]], valeflowers: [['flower2', 0.5], ['flower4', 0.6]], kiln: [['glassshard', 0.07], ['pebbles', 0.08]], kiln2: [['glassshard', 0.1]], slag: [['cinder', 0.12]], crypt: [['bonepile', 0.05], ['waxstub', 0.05]], duskFloor: [['glassshard', 0.03], ['waxstub', 0.02]], stoneDark: [['bonepile', 0.03]], stone: [['pebbles', 0.04]], glassFloor: [['glassshard', 0.06]],
  };
  const dm = world ? 0.7 : 1;
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const inside = x >= 0 && y >= 0 && x < W && y < H, k = ext(x, y);
    if (world && !inside) continue;
    if (HOUSE.has(k) || (inside && m.obj[y * W + x]) || occupied.has(`${x},${y}`)) continue;
    const l = DECO[k];
    // a lone tree here and there keeps the plains from being bare
    if (world && (k === 'grass' || k === 'grass2') && hash(x, y, 110) < 0.11) props.push({ id: hash(x, y, 111) < 0.3 ? 'wpine' : hash(x, y, 112) < 0.5 ? 'wtree1' : 'wtree2', x: x + (hash(x, y, 113) < 0.5 ? 0.12 : 0.88), z: y + 0.12, s: 0.42 + hash(x, y, 114) * 0.16, flip: hash(x, y, 115) < 0.5, deco: true });
    if (l) l.forEach(([id, p], i) => {
      if (hash(x, y, 20 + i) > p * dm) return;
      const c = Math.floor(hash(x, y, 30 + i) * 4), nearWall = (q: number) => 0.18 + hash(x, y, q + i) * 0.16;
      props.push({ id, x: x + (c & 1 ? 1 - nearWall(40) : nearWall(40)), z: y + (c & 2 ? 1 - nearWall(50) * 0.5 : nearWall(50) + 0.1), s: (0.7 + hash(x, y, 60 + i) * 0.45) * (world ? 0.7 : 1), flip: hash(x, y, 70 + i) < 0.5, deco: true });
    });
    // caves: mushrooms and stalagmites gather along the walls
    if (inside && k === 'cave' && wallAt(x, y - 1) && hash(x, y, 80) < 0.4) props.push({ id: hash(x, y, 81) < 0.45 ? 'glowcap' : hash(x, y, 82) < 0.6 ? 'stalagmite' : 'moss', x: x + 0.2 + hash(x, y, 83) * 0.6, z: y + 0.12, s: 0.8 + hash(x, y, 84) * 0.5, deco: true });
    if (world && inside && /^(forest|moorwood|glasswood)$/.test(k)) {
      const id = k === 'moorwood' ? 'wmoorwood' : k === 'glasswood' ? 'wglasswood' : hash(x, y, 90) < 0.35 ? 'wpine' : hash(x, y, 91) < 0.5 ? 'wtree1' : 'wtree2';
      props.push({ id, x: x + 0.5 + (hash(x, y, 92) - 0.5) * 0.3, z: y + 0.6 + (hash(x, y, 93) - 0.5) * 0.3, s: 0.62 + hash(x, y, 94) * 0.2, flip: hash(x, y, 95) < 0.5 });
    }
    // reeds along the water's edge
    if (inside && !world && G[k] && liquids.has('water') && isLiq(x, y + 1) === false && isLiq(x, y - 1) && hash(x, y, 96) < 0.35) props.push({ id: 'reeds', x: x + 0.2 + hash(x, y, 97) * 0.6, z: y + 0.1, s: 0.8, deco: true });
  }
  return { pos: new Float32Array(b.pos).buffer, nor: new Float32Array(b.nor).buffer, col: new Float32Array(b.col).buffer, props, water: wet ? (liquids.has('lava') && !liquids.has('water') ? 'lava' : 'water') : '', main, mainCol, ext: E, n: b.pos.length / 3 };
}
