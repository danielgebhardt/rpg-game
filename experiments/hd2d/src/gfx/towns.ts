/**
 * How each town builds: one function per place turns a house on the map (its roof and wall tiles) into that town's kind of
 * house. The tiles stay what they were: walls end where they did, doors stay where they are, and whatever leans on a wall
 * keeps within the wall's own tile.
 */
import * as THREE from 'three';
import type { House } from './build';
import type { V3 } from './geo';
import { hash2, smooth, vnoise } from './noise';
import { bush, flat, limb, roof, tuft, W, type Ctx3 } from './props';
import {
  body, cat, climb, clothM, cube, door3, doorLamp, face, frontGable, hipRoof, lampM, lanterns, LEANERS, litGlass, measure, outline, pennant, perched, PLAIN, quiet, shell, shield, shopSign, slab, stack, tint, washing, window3,
  type Hs, type LeanerName,
} from './townkit';

/** things along the wall between the doors: `every` is how many bays in ten get one */
function lean(q: Hs, z: number, names: LeanerName[], every = 6) {
  const free = q.bays.filter((b) => b.y < q.y + 1 && Math.abs(b.x - q.door) > 0.9);
  const r = q.r;
  const start = Math.floor(r() * names.length);
  let n = 0;
  for (const b of free) {
    if (r() * 10 >= every) continue;
    const name = names[(start + n++) % names.length];
    // tall things only where there's no window
    if (b.kind === 'window' && /nets|oars|spears|sled|ivy|redivy|shields|reeds|bottles/.test(name)) continue;
    quiet(q.g, () => LEANERS[name](q, b.x + (r() - 0.5) * 0.16, z, r));
  }
}
const wins = (q: Hs) => q.bays.filter((b) => b.kind === 'window');

// ------------------------------------------------------------------ Port Wyn: painted boards, silvered shakes, everything that floats

function wyn(q: Hs) {
  const { c, g, x0, x1, zb, zf, y, top, zc, i } = q;
  const [paint, trim, shut, tiles] = [
    [0xf4efe2, 0xffffff, 0x3e6f9c, 0xc47058],
    [0x9cc4cc, 0xffffff, 0xc8583c, 0x7aa0c4],
    [0xfaf8f2, 0xe8e4da, 0x4a7a72, 0x9298a4],
    [0xf0d08c, 0xffffff, 0x2e6a74, 0x74a09c],
  ][i % 4];
  body(q, W('t:fieldstone'), W('t:clap'), paint);
  const board = W('t:clap');
  const beam = W('t:beam');
  const shake = W('t:shake');
  tint(g, trim, () => {
    for (const x of [x0, x1]) g.box(board, x, y + 0.3, zf - 0.02, 0.14, top - y - 0.3, 0.14);
    g.box(board, q.cx, top - 0.14, zf + 0.02, x1 - x0, 0.14, 0.06);
  });
  for (const b of wins(q)) window3(c, b.x, b.y + 0.4, zf, { w: 0.52, h: 0.66, frame: board, frameHex: trim, shutter: shut, bars: [1, 2], flowers: i === 2 ? undefined : [0xf4f0e8, 0xe85850, 0x5a8ad0] });
  door3(c, q.door, y, zf, { hex: shut, m: board, frame: board, frameHex: trim, step: W('t:fieldstone'), shape: i === 2 ? 'point' : 'rect', h: i === 2 ? 1.5 : 1.3 });
  doorLamp(c, q.door + 0.66, y + 1.0, zf);
  const rise = 1.35;
  const spanZ: [number, number] = [zb - 0.3, zf + 0.38];
  tint(g, tiles, () => roof(g, shake, beam, x0 - 0.28, x1 + 0.28, ...spanZ, top - 0.06, rise, undefined));
  gableEnds(q, board, paint, rise);
  if (i === 2) {
    // the chapel: a bell turret with a tall green cap, a wave in its round window
    const tx = x0 + 0.95;
    const tz = zf - 0.62;
    tint(g, paint, () => g.box(board, tx, y + 0.3, tz, 1.34, 3.1, 1.3));
    tint(g, trim, () => {
      for (const s of [-1, 1]) g.box(board, tx + s * 0.63, y + 0.3, tz + 0.62, 0.12, 3.1, 0.12);
      g.box(board, tx, y + 3.38, tz, 1.5, 0.12, 1.46);
    });
    window3(c, tx, y + 0.76, tz + 0.65, { w: 0.42, h: 0.86, shape: 'point', frame: board, frameHex: trim, bars: [1, 2] });
    window3(c, tx, y + 1.92, tz + 0.65, { w: 0.5, shape: 'circle', frame: board, frameHex: trim, bars: [0, 1], sill: false, glass: flat(0x1c4a5a, c.night ? 0x60b0c8 : 0x3a88a0) });
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cube(g, trim, tx + dx * 0.5, y + 3.5, tz + dz * 0.5, 0.13, 0.75, 0.13);
    g.lathe(W('gold', { color: 0xe0b070 }), tx, y + 3.62, tz, [[0.24, 0], [0.2, 0.07], [0.13, 0.32], [0.04, 0.42]], 10);
    tint(g, 0x6ea89a, () => hipRoof(g, shake, beam, tx - 0.82, tx + 0.82, tz - 0.8, tz + 0.8, y + 4.25, 1.5, 0.8));
    limb(g, W('gold'), [tx, y + 5.7, tz], [tx, y + 6.2, tz], 0.03, 0.02, 5);
    slab(g, W('gold'), [[tx - 0.2, y + 6.12], [tx - 0.02, y + 5.98], [tx + 0.18, y + 6.0], [tx + 0.24, y + 6.16], [tx + 0.1, y + 6.1], [tx, y + 6.24]], tz - 0.02, tz + 0.02);
    lean(q, zf, ['pots', 'bench', 'pots'], 7);
    return;
  }
  // the loft leans out over the way in, gable to the street
  const wide = 2.3;
  const gx = Math.max(x0 + wide / 2 + 0.1, Math.min(x1 - wide / 2 - 0.1, q.door + (i % 2 ? 0.5 : -0.5)));
  const jz = zf + 0.36;
  tint(g, paint, () => {
    g.box(board, gx, top - 0.2, jz - 0.7, wide, 0.62, 1.4);
    face(g, board, [[gx - wide / 2, top + 0.42, jz], [gx + wide / 2, top + 0.42, jz], [gx, top + 1.56, jz]], [1, 0, 0]);
  });
  tint(g, trim, () => {
    g.box(board, gx, top - 0.24, jz, wide + 0.1, 0.1, 0.1);
    for (const s of [-1, 1]) g.box(board, gx + s * (wide / 2 - 0.04), top - 0.2, jz, 0.11, 0.66, 0.08);
  });
  tint(g, tiles, () => frontGable(g, shake, beam, gx, wide + 0.4, zc, jz + 0.12, top + 0.26, 1.42, board));
  tint(g, trim, () => {
    for (const s of [-1, 1]) limb(g, board, [gx + s * (wide / 2 + 0.16), top + 0.24, jz + 0.12], [gx, top + 1.64, jz + 0.12], 0.05, 0.05, 4);
  });
  for (const s of [-1, 1]) limb(g, beam, [gx + s * (wide / 2 - 0.1), top - 0.62, zf + 0.02], [gx + s * (wide / 2 - 0.1), top - 0.22, jz - 0.04], 0.045, 0.045, 4);
  window3(c, gx, top + 0.26, jz + 0.01, { w: 0.5, shape: 'circle', frame: board, frameHex: trim, bars: [1, 1], sill: false });
  if (i === 1) {
    // a hoist for the harbour's goods, and a striped awning over the windows
    g.box(beam, gx, top + 1.16, jz + 0.2, 0.09, 0.09, 0.6);
    cube(g, 0xb8a070, gx, top + 0.3, jz + 0.42, 0.03, 0.88, 0.03);
    g.box(W('lumberH'), gx, top + 0.02, jz + 0.42, 0.28, 0.28, 0.26);
    const m = clothM();
    for (let k = 0; k < 8; k++) tint(g, k % 2 ? 0xf6f0e4 : 0x3e6f9c, () => g.quad(m, [x0 + 0.55 + k * 0.28, y + 1.66, zf + 0.02], [x0 + 0.83 + k * 0.28, y + 1.66, zf + 0.02], [x0 + 0.83 + k * 0.28, y + 1.4, zf + 0.62], [x0 + 0.55 + k * 0.28, y + 1.4, zf + 0.62]));
    shopSign(c, q.door - 0.72, y + 1.0, zf, 0x2e5a80, 'fish');
  }
  if (i === 0) shopSign(c, q.door - 0.72, y + 1.0, zf, 0xc8583c, 'bed');
  if (i === 3) {
    // the harbourmaster's lookout: a glazed cupola and a mast of signal flags
    const lx = x1 - 1.3;
    tint(g, trim, () => g.box(board, lx, top + 0.95, zc, 0.96, 0.4, 0.96));
    g.box(litGlass(c), lx, top + 1.35, zc, 0.8, 0.5, 0.8);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1]]) cube(g, trim, lx + dx * 0.42, top + 1.35, zc + dz * 0.42, 0.08, 0.5, 0.08);
    tint(g, tiles, () => hipRoof(g, shake, beam, lx - 0.66, lx + 0.66, zc - 0.66, zc + 0.66, top + 1.88, 0.5, 0.66));
    const [mx, my] = [x0 + 0.8, top + rise];
    limb(g, beam, [mx, my - 0.2, zc], [mx, my + 1.9, zc], 0.045, 0.03, 5);
    [0xd84a3a, 0xf0d048, 0x3a6ab0, 0xf4f0e8].forEach((k, n) => tint(g, k, () => g.quad(clothM(), [mx + 0.04, my + 1.8 - n * 0.36, zc], [mx + 0.44, my + 1.74 - n * 0.36, zc], [mx + 0.44, my + 1.48 - n * 0.36, zc + 0.05], [mx + 0.04, my + 1.52 - n * 0.36, zc])));
  }
  stack(q, W('t:fieldstone'), i % 2 ? x0 + 0.7 : x1 - 0.7, zc - 0.4, top + 0.2, 1.7, 0.5, { pot: true });
  perched(c, x0 + 1.5 + i * 0.6, top + rise + 0.02, zc, 0xf4f4f0, 0x9aa4ac, 1, i % 2 ? 1 : -1);
  lean(q, zf, ['nets', 'barrel', 'oars', 'crates', 'basket'], 9);
}
/** the triangles under a roof whose ridge runs along the street */
function gableEnds(q: Hs, m: THREE.Material, hex: number, rise: number) {
  const { g, x0, x1, zb, zf, zc, top } = q;
  tint(g, hex, () => {
    const k = 0.86;
    face(g, m, [[x1, top - 0.06, zf], [x1, top - 0.06, zb], [x1, top + rise * k, zc]], [0, 0, -1]);
    face(g, m, [[x0, top - 0.06, zb], [x0, top - 0.06, zf], [x0, top + rise * k, zc]], [0, 0, 1]);
  });
}

// ------------------------------------------------------------------ Cinder Hamlet: black stone vaults under rusted plates

function cinder(q: Hs) {
  const { c, g, x0, x1, zb, zf, y, top: t0, zc, cx, i } = q;
  const top = t0 - 0.22;
  const stone = W('t:basalt');
  const iron = W('metal', { color: 0x5a4c48 });
  g.box(stone, cx, y - 0.3, zc, x1 - x0 + 0.24, 0.7, zf - zb + 0.24);
  g.box(stone, cx, y + 0.4, zc, x1 - x0, top - y - 0.4, zf - zb, { shade: (_x, yy) => (yy > top - 0.1 ? 0.8 : 0.9) });
  // leaning buttresses at the corners and between the bays
  const but = (x: number, w = 0.3) => {
    face(g, stone, [[x - w / 2, y, zf + 0.34], [x + w / 2, y, zf + 0.34], [x + w / 2, top - 0.1, zf + 0.04], [x - w / 2, top - 0.1, zf + 0.04]], [1, 0, 0]);
    face(g, stone, [[x + w / 2, y, zf + 0.34], [x + w / 2, y, zf], [x + w / 2, top - 0.1, zf]], [0, 0, -1], { shade: 0.8 });
    face(g, stone, [[x - w / 2, y, zf], [x - w / 2, y, zf + 0.34], [x - w / 2, top - 0.1, zf]], [0, 0, 1], { shade: 0.8 });
  };
  for (const b of q.bays) if (Math.abs(b.x + 0.5 - q.door) > 0.6 && b.x + 0.5 < x1 - 0.4 && b.kind !== 'door' && (Math.round(b.x) & 1)) but(b.x + 0.5, 0.24);
  but(x0 + 0.12);
  but(x1 - 0.12);
  const hot = flat(0x501808, c.night ? 0xff9040 : 0xf07830);
  for (const b of wins(q)) window3(c, b.x, b.y + 0.34, zf, { w: 0.44, h: 0.68, shape: 'round', frame: W('base', { color: 0x8a7a78 }), glass: hot, bars: [1, 1], sill: true });
  door3(c, q.door, y, zf, { shape: 'round', h: 1.4, w: 0.72, m: W('t:plates'), hex: 0xffffff, frame: W('base', { color: 0x8a7a78 }), step: stone });
  doorLamp(c, q.door + 0.68, y + 0.95, zf, { hex: 0xff8a40, m: flat(0x401000, 0xff8a38) });
  // the vault
  const rise = 1.12;
  const [z0, z1] = [zb - 0.12, zf + 0.26];
  const h = (_x: number, z: number) => top - 0.04 + rise * Math.sqrt(Math.max(0, 1 - ((2 * z - z0 - z1) / (z1 - z0)) ** 2));
  shell(g, W('t:plates'), x0 - 0.14, x1 + 0.14, z0, z1, [1, 14], h, { rim: 0.12, vy: 1.35, shade: (_x, z) => 0.82 + 0.3 * Math.max(0, 1 - Math.abs(z - zc)) });
  const N = Math.max(3, Math.round((x1 - x0) / 1.4));
  for (let k = 0; k <= N; k++) shell(g, iron, x0 - 0.16 + ((x1 - x0 + 0.2) * k) / N, x0 - 0.04 + ((x1 - x0 + 0.2) * k) / N, z0, z1, [1, 10], (x, z) => h(x, z) + 0.06, { rim: 0.1 });
  for (const s of [-1, 1]) {
    const x = s < 0 ? x0 : x1;
    const pts: V3[] = [...Array(9)].map((_, k) => {
      const z = s > 0 ? z1 - 0.1 + ((z0 - z1 + 0.2) * k) / 8 : z0 + 0.1 + ((z1 - z0 - 0.2) * k) / 8;
      return [x, h(x, z) - 0.05, z] as V3;
    });
    face(g, stone, [...pts].reverse().length ? (s > 0 ? [pts[0], ...pts.slice(1)] : pts) : pts, [0, 0, s > 0 ? -1 : 1]);
  }
  // heat glows through slits in the crown
  for (let k = 0; k < 3; k++) {
    const x = x0 + ((x1 - x0) * (k + 0.75)) / 3.5;
    const z = zc + 0.55;
    g.push(x, h(x, z) - 0.02, z, 0, 1, 0.42);
    g.box(iron, 0, 0, 0, 0.6, 0.1, 0.34);
    for (let j = 0; j < 3; j++) g.box(hot, -0.18 + j * 0.18, 0.09, 0, 0.09, 0.03, 0.22);
    g.pop();
    if (c.night) c.glow(x, h(x, z) + 0.15, z, 1.1, 0xff7030, 0.35);
  }
  const chim = (x: number, tall: number, w: number) => {
    g.box(stone, x, top + 0.4, zc - 0.3, w * 1.25, rise * 0.75, w * 1.2);
    stack(q, stone, x, zc - 0.3, top + 0.9, tall, w, { glow: 0xe05018 });
    g.box(iron, x, top + 0.9 + tall * 0.55, zc - 0.3, w * 1.1, 0.08, w * 1.05);
  };
  chim(i % 2 ? x1 - 0.8 : x0 + 0.8, i === 3 ? 1.9 : 1.25, i === 3 ? 0.74 : 0.54);
  if (i === 1) {
    // the long hall: a second stack, and a fire bowl over the door
    chim(x0 + 0.8, 1.25, 0.54);
    const [bx, by, bz] = [q.door, top + 0.28, zf + 0.22];
    g.lathe(iron, bx, by, bz, [[0.05, -0.16], [0.24, 0.02], [0.3, 0.14], [0.24, 0.12]], 10);
    cube(g, 0xf08030, bx, by + 0.12, bz, 0.26, 0.08, 0.26);
    g.lathe(flat(0x601800, 0xff9038), bx, by + 0.14, bz, [[0.16, 0], [0.1, 0.16], [0, 0.34]], 6);
    c.glow(bx, by + 0.3, bz, 2.0, 0xff8a38, 0.5);
    for (const s of [-1, 1]) {
      tint(g, 0x9a3020, () => g.quad(clothM(), [bx + s * 1.5 - 0.2, top - 0.02, zf + 0.12], [bx + s * 1.5 + 0.2, top - 0.02, zf + 0.12], [bx + s * 1.5 + 0.2, y + 0.75, zf + 0.12], [bx + s * 1.5 - 0.2, y + 0.75, zf + 0.12]));
      g.box(W('gold'), bx + s * 1.5, y + 1.24, zf + 0.13, 0.16, 0.16, 0.02);
    }
  }
  if (i === 0) shopSign(c, q.door - 0.74, y + 0.9, zf, 0x5a2a20, 'bed');
  if (i === 2) shopSign(c, q.door - 0.74, y + 0.9, zf, 0x5a2a20, 'pot');
  if (i === 3) shopSign(c, q.door - 0.74, y + 0.9, zf, 0x5a2a20, 'sword');
  lean(q, zf + 0.02, ['slag', 'barrel', 'crates', 'slag', 'broom'], 7);
}

// ------------------------------------------------------------------ Greyfen: low cob and deep thatch, hunched against the wind

function greyfen(q: Hs) {
  const { c, g, x0, x1, zb, zf, y, zc, cx, i } = q;
  const top = q.top - 0.12;
  g.box(W('t:fieldstone'), cx, y - 0.3, zc, x1 - x0 + 0.12, 1.0, zf - zb + 0.12);
  tint(g, [0xe8dcc8, 0xd8d0c4, 0xe4d4b4, 0xc8c4c0][i % 4], () => g.box(W('t:cob'), cx, y + 0.7, zc, x1 - x0, top - y - 0.7, zf - zb, { shade: (_x, yy) => (yy > top - 0.1 ? 0.66 : 1) }));
  const wood = W('t:beam');
  for (const b of wins(q)) window3(c, b.x, b.y + 0.44, zf, { w: 0.42, h: 0.46, frame: wood, bars: [1, 1], shutter: i % 2 ? 0x5a6a70 : 0x6a7a5a });
  door3(c, q.door, y, zf, { shape: 'round', h: 1.36, hex: [0x6a8088, 0x8a7a94, 0x7a8a6a, 0xa8886a][i % 4], frame: wood, step: W('t:fieldstone') });
  doorLamp(c, q.door + 0.64, y + 0.95, zf);
  // thatch: hipped, thick at the eaves, lifting over the way in like an eyebrow
  const [a, b, d, e] = [x0 - 0.42, x1 + 0.42, zb - 0.4, zf + 0.46];
  const half = (e - d) / 2;
  const rise = 1.62;
  const lift = (x: number, z: number) => 0.34 * Math.exp(-(((x - q.door) / 0.62) ** 2)) * smooth(zc, zf + 0.4, z);
  const h = (x: number, z: number) => {
    const u = Math.min(1, Math.min(z - d, e - z) / half);
    const w = Math.min(1, Math.min(x - a, b - x) / (half * 0.82));
    const k = Math.min(u, w);
    return top - 0.16 + rise * Math.sin(k * 1.42) + lift(x, z) + (vnoise(x * 2.1, z * 2.1, 7) - 0.5) * 0.1;
  };
  shell(g, W('t:thatch'), a, b, d, e, [Math.round((b - a) * 3), 14], h, { rim: 0.24, vy: 1.35, shade: (x, z, yy) => 0.78 + 0.24 * Math.min(1, (yy - top + 0.2) / 0.9) + 0.06 * vnoise(x, z, 3) });
  // the ridge, laid thick and stitched down with hazel
  const [r0, r1] = [a + half * 0.76, b - half * 0.76];
  shell(g, W('t:thatch', { color: 0xc8b8a0 }), r0, r1, zc - 0.46, zc + 0.46, [Math.round((r1 - r0) * 2), 4], (x, z) => h(x, zc) + 0.12 - Math.abs(z - zc) * 0.42 - ((Math.round(x * 4) & 1) ? 0.03 : 0), { rim: 0.1 });
  for (let x = r0 + 0.15; x < r1 - 0.2; x += 0.42) for (const s of [-1, 1]) limb(g, wood, [x, h(x, zc) + 0.0, zc + 0.44], [x + 0.21 * s + 0.21, h(x, zc) + 0.13, zc + 0.12], 0.018, 0.018, 3);
  stack(q, W('t:fieldstone'), i % 2 ? x0 + 1.0 : x1 - 1.0, zc - 0.25, top + 0.7, 1.55, 0.56, { crook: i % 2 ? 0.34 : -0.3 });
  if (i === 1) {
    // the reeve's hall: antlers over the door and a bell under a little thatch
    for (const s of [-1, 1]) {
      limb(g, W('linen'), [q.door, top - 0.02, zf + 0.5], [q.door + s * 0.32, top + 0.22, zf + 0.52], 0.03, 0.022, 4);
      limb(g, W('linen'), [q.door + s * 0.2, top + 0.12, zf + 0.51], [q.door + s * 0.2, top + 0.38, zf + 0.53], 0.022, 0.012, 4);
      limb(g, W('linen'), [q.door + s * 0.32, top + 0.22, zf + 0.52], [q.door + s * 0.38, top + 0.44, zf + 0.53], 0.022, 0.012, 4);
    }
    g.rock(W('linen'), q.door, top - 0.06, zf + 0.52, 0.07, 0.12, 0.05, 2, 0);
  }
  if (i === 0) shopSign(c, q.door - 0.66, y + 0.86, zf, 0x54485e, 'flame');
  if (i === 2) shopSign(c, q.door - 0.66, y + 0.86, zf, 0x5a6048, 'pot');
  perched(c, i % 2 ? r1 - 0.4 : r0 + 0.5, h(cx, zc) + 0.1, zc, 0x1e1c24, 0x2c2a36, 1.1, i % 2 ? -1 : 1);
  if (i % 2 === 0) perched(c, r0 + 0.95, h(cx, zc) + 0.1, zc, 0x1e1c24, 0x2c2a36, 1.0, -1);
  lean(q, zf, ['peat', 'reeds', 'mushrooms', 'barrel', 'broom'], 9);
}

// ------------------------------------------------------------------ Lanternrest: log houses under mossy eaves, a light at every corner

function lanternrest(q: Hs) {
  const { c, g, x0, x1, zb, zf, y, top, zc, cx, i } = q;
  const logs = W('t:logs');
  const bark = W('bark');
  g.box(W('t:fieldstone'), cx, y - 0.3, zc, x1 - x0 + 0.1, 0.62, zf - zb + 0.1);
  g.box(logs, cx, y + 0.3, zc, x1 - x0, top - y - 0.3, zf - zb, { shade: (_x, yy) => (yy > top - 0.1 ? 0.72 : 0.96), uvJ: i });
  // log ends crossing at the corners
  for (const x of [x0, x1])
    for (let k = 0; k < 4; k++) {
      g.push(x, y + 0.5 + k * 0.42, zf - 0.1, 0, 1, Math.PI / 2);
      g.lathe(bark, 0, 0, 0, [[0.1, 0], [0.1, 0.32]], 7);
      g.lathe(W('t:cord'), 0, 0.318, 0, [[0.1, 0], [0, 0.004]], 7, { uvW: 0.2 });
      g.pop();
    }
  for (const b of wins(q)) window3(c, b.x, b.y + 0.4, zf + 0.02, { w: 0.5, h: 0.6, shutter: 0x6a8a58, bars: [1, 1], flowers: [0xf0c848, 0xd87890, 0xf4f0e8] });
  door3(c, q.door, y, zf + 0.02, { shape: 'round', h: 1.4, hex: [0x8a9a58, 0xa86a40, 0x6a8aa0, 0xb08848, 0x9a5a48][i % 5], frame: W('timber'), step: W('t:fieldstone') });
  const m = W('t:mossroof');
  const trim = W('timberH');
  const big = q.h.x1 - q.h.x0 >= 7;
  const rise = big ? 1.75 : 1.55;
  if (i % 2 && !big) {
    // gable to the lane
    const w = x1 - x0;
    g.box(logs, cx, top - 0.02, zc, w - 0.5, 0.36, zf - zb - 0.1);
    frontGable(g, m, trim, cx, w + 0.8, zb - 0.25, zf + 0.44, top - 0.12, rise + 0.35, logs);
    face(g, logs, [[cx - w / 2 + 0.1, top, zf + 0.02], [cx + w / 2 - 0.1, top, zf + 0.02], [cx, top + rise * 0.95, zf + 0.02]], [1, 0, 0]);
    window3(c, cx, top + 0.42, zf + 0.04, { w: 0.46, shape: 'circle', bars: [1, 1], sill: false });
  } else {
    roof(g, m, trim, x0 - 0.36, x1 + 0.36, zb - 0.3, zf + 0.46, top - 0.12, rise, undefined);
    gableEnds(q, logs, 0xffffff, rise);
    // a dormer with its own little lamp
    const dx = big ? cx + (q.door > cx ? -1.2 : 1.2) : cx + (q.door > cx ? -0.8 : 0.8);
    g.box(logs, dx, top + 0.1, zf - 0.72, 0.86, 0.66, 1.0);
    frontGable(g, m, trim, dx, 1.3, zc, zf + 0.02, top + 0.66, 0.55, logs);
    window3(c, dx, top + 0.28, zf - 0.2, { w: 0.4, h: 0.46, shape: 'round', bars: [1, 1], sill: false });
  }
  // ferns, flowers and toadstools have moved in up there
  const slope = (x: number, k: number): V3 => (i % 2 && !big ? [cx + (x > cx ? 1 : -1) * k * (x1 - x0 + 0.8) * 0.5, top - 0.1 + (rise + 0.35) * (1 - k), zc + (x - cx) * 0.4] : [x, top - 0.1 + rise * (1 - k), zc + k * (zf + 0.46 - zc)]);
  for (let k = 0; k < 9; k++) {
    const p = slope(x0 + q.r() * (x1 - x0), 0.15 + q.r() * 0.7);
    const flatC: Ctx3 = { ...c, h: () => p[1] };
    tuft(flatC, k % 3 ? 'tuftA' : 'tuftF', p[0], p[2] + 0.06, 0.34, k, 0.9);
  }
  // lanterns under the eaves
  const n = big ? 4 : 3;
  for (let k = 0; k < n; k++) {
    const x = x0 + 0.1 + ((x1 - x0 - 0.2) * k) / (n - 1);
    if (Math.abs(x - q.door) < 0.45) continue;
    cube(g, 0x2e2620, x, top - 0.42, zf + 0.38, 0.02, 0.3, 0.02);
    g.lathe(lampM(), x, top - 0.66, zf + 0.38, [[0.05, 0], [0.09, 0.08], [0.085, 0.17], [0.04, 0.24]], 6);
    c.glow(x, top - 0.54, zf + 0.42, 1.2, 0xffa648, c.night ? 0.5 : 0.24);
  }
  doorLamp(c, q.door + 0.66, y + 0.95, zf + 0.02, { round: true });
  stack(q, W('t:fieldstone'), i % 2 ? x0 + 0.8 : x1 - 0.8, zc - 0.5, top + 0.4, rise + 0.3, 0.54);
  if (i === 1) {
    // the lamplighters' hall wears the biggest lantern in the forest
    const ly = top + rise;
    g.box(W('timber'), cx, ly - 0.2, zc, 0.7, 0.3, 0.7);
    g.lathe(lampM(), cx, ly + 0.1, zc, [[0.26, 0], [0.3, 0.2], [0.28, 0.5], [0.2, 0.6]], 8);
    for (let k = 0; k < 8; k++) {
      const w = (k / 8) * Math.PI * 2;
      cube(g, 0x4a3a28, cx + Math.cos(w) * 0.31, ly + 0.08, zc + Math.sin(w) * 0.31, 0.05, 0.62, 0.05);
    }
    tint(g, 0xb0c090, () => g.lathe(W('t:shake'), cx, ly + 0.68, zc, [[0.52, 0], [0.26, 0.28], [0, 0.72]], 8, { uvW: 2 }));
    c.glow(cx, ly + 0.4, zc + 0.3, 3.2, 0xffb04a, c.night ? 0.6 : 0.34);
    if (c.night) c.emit({ x: cx, y: ly + 0.6, z: zf + 0.4, color: 0xffb050, power: 9, range: 8, flicker: 0.08 });
  }
  const sign = (['bed', 'star', null, 'pot', 'sword'] as const)[i % 5];
  if (sign) shopSign(c, q.door - 0.72, y + 0.95, zf, 0x4a5a34, sign);
  lean(q, zf + 0.02, ['wood', 'mushrooms', 'pots', 'basket', 'mushrooms', 'bench', 'cat'], 9);
}

// ------------------------------------------------------------------ Hearthwick: tarred halls with two-tiered roofs, bowed under snow

function hearthwick(q: Hs) {
  const { c, g, x0, x1, zb, zf, y, zc, cx, i } = q;
  const top = q.top;
  const boards = W('t:boards');
  const trim = W('timberH');
  g.box(W('t:fieldstone', { color: 0xc8d0e0 }), cx, y - 0.3, zc, x1 - x0 + 0.18, 0.72, zf - zb + 0.18);
  g.box(boards, cx, y + 0.4, zc, x1 - x0, top - y - 0.4, zf - zb, { shade: (_x, yy) => (yy > top - 0.1 ? 0.75 : 1) });
  for (const x of [x0, x1]) {
    g.lathe(W('timber', { color: 0xd89a68 }), x, y, zf, [[0.12, 0], [0.1, 0.4], [0.12, 0.5], [0.09, top - y - 0.1]], 7);
  }
  // a painted band under the eaves
  cube(g, 0x9a3c30, cx, top - 0.26, zf + 0.03, x1 - x0, 0.12, 0.05);
  for (let x = x0 + 0.25; x < x1; x += 0.42) cube(g, 0xe0b050, x, top - 0.23, zf + 0.055, 0.12, 0.06, 0.02);
  for (const b of wins(q)) {
    window3(c, b.x, b.y + 0.42, zf, { w: 0.44, h: 0.54, bars: [1, 1], shutter: i % 2 ? 0x3e6a8a : 0xa8483c });
    shell(g, W('snow'), b.x - 0.36, b.x + 0.36, zf + 0.02, zf + 0.18, [4, 1], (x) => b.y + 0.36 + 0.05 * Math.cos((x - b.x) * 4), { rim: 0.05 });
  }
  door3(c, q.door, y, zf, { shape: 'round', h: 1.4, hex: 0xb87848, frame: W('timber', { color: 0xd89a68 }), step: W('t:fieldstone', { color: 0xc8d0e0 }) });
  doorLamp(c, q.door + 0.68, y + 0.95, zf);
  const rise = q.h.x1 - q.h.x0 >= 7 ? 2.1 : 1.85;
  // two tiers: a skirt all round, a dark band under the upper eaves, then the steep roof
  const [a, b] = [x0 - 0.36, x1 + 0.36];
  const deep = (zf - zb) / 2 + 0.44;
  const [z0, z1] = [zc - deep, zc + deep];
  const up = deep * 0.62;
  const low = (x: number, z: number) => top - 0.14 + Math.min(1, (deep - Math.abs(z - zc)) / (deep - up + 0.16), Math.min(x - a, b - x) / 0.5 + 0.35) * 0.5;
  const yu = top + 0.98;
  const high = (_x: number, z: number) => yu + (rise - 0.62) * (1 - Math.abs(z - zc) / up);
  const [ua, ub] = [a + 0.34, b - 0.34];
  const shake = W('t:shake');
  tint(g, 0xa07c66, () => {
    shell(g, shake, a, b, z0, z1, [Math.round((b - a) * 1.5), 8], low, { rim: 0.1 });
    shell(g, shake, ua, ub, zc - up, zc + up, [1, 8], high, { rim: 0.1 });
  });
  g.box(boards, cx, top + 0.2, zc, ub - ua - 0.36, 0.82, up * 2 - 0.3);
  for (let x = ua + 0.55; x < ub - 0.4; x += 0.62) g.box(litGlass(c), x, top + 0.6, zc + up - 0.13, 0.22, 0.2, 0.05);
  for (const s of [-1, 1]) {
    const x = s < 0 ? ua + 0.16 : ub - 0.16;
    const tri: V3[] = [[x, yu, zc + up * s], [x, yu, zc - up * s], [x, yu + rise - 0.66, zc]];
    face(g, boards, tri, [0, 0, -s]);
  }
  // snow lying thick, with a lip over the eaves
  const roofH = (x: number, z: number) => (Math.abs(z - zc) <= up ? high(x, z) : low(x, z));
  const cold = (x: number, z: number): [number, number, number] => {
    const k = vnoise(x * 1.3, z * 1.6, 23 + i) * 0.55 + vnoise(x * 3.1, z * 3.1, 24) * 0.25;
    return [1.04 - k * 0.3, 1.04 - k * 0.2, 1.04 - k * 0.06];
  };
  const lie = (x: number, z: number) => 0.09 + 0.17 * vnoise(x * 1.2, z * 1.2, 17 + i);
  shell(g, W('snow'), a - 0.05, b + 0.05, zc + up - 0.3, z1 + 0.1, [Math.round((b - a) * 2.4), 5], (x, z) => low(Math.max(a, Math.min(b, x)), Math.min(z, z1)) + lie(x, z) - smooth(z1 - 0.1, z1 + 0.1, z) * 0.1, { rim: 0.13, vy: 1.4, hue: cold });
  shell(g, W('snow'), a - 0.05, b + 0.05, z0, zc - up + 0.3, [6, 2], (x, z) => low(Math.max(a, Math.min(b, x)), z) + 0.14, { hue: cold });
  shell(g, W('snow'), ua - 0.05, ub + 0.05, zc - up - 0.04, zc + up + 0.1, [Math.round((ub - ua) * 2.4), 10], (x, z) => high(x, z) + lie(x + 7, z) + 0.04 - smooth(zc + up - 0.12, zc + up + 0.1, z) * 0.06, { rim: 0.14, vy: 1.6, hue: cold });
  // icicles
  for (let x = a + 0.2; x < b - 0.1; x += 0.17 + q.r() * 0.2) {
    const l = 0.1 + q.r() ** 2 * 0.34;
    const yy = roofH(x, z1) + 0.0;
    const k = 0.028;
    g.tri(g.buf(W('ice', { color: 0xe0f4ff })), [[x - k, yy, z1 + 0.05], [x, yy - l, z1 + 0.05], [x + k, yy, z1 + 0.05]], [0, 0.2, 1], [[0, 0], [0.05, 0.3], [0.1, 0]], [1.1, 1.3, 1.1]);
  }
  // crossed boards with carved heads where the gables meet
  const peak = yu + rise - 0.62;
  for (const x of [ua + 0.02, ub - 0.02])
    for (const s of [-1, 1]) {
      const p = (d: number): V3 => [x, peak + 0.1 + (d < 0 ? -d * 0.9 : -d * 1.1), zc - s * d];
      limb(g, trim, p(0.55), p(-0.38), 0.055, 0.045, 4);
      const e = p(-0.38);
      cube(g, 0xc88a50, x, e[1] - 0.02, e[2] + s * 0.08, 0.09, 0.12, 0.22);
      cube(g, 0xe0b050, x, e[1] + 0.08, e[2], 0.05, 0.1, 0.06);
    }
  const sm = i % 2 ? x0 + 1.4 : x1 - 1.4;
  g.box(trim, sm, peak - 0.2, zc, 0.7, 0.34, 0.5);
  tint(g, 0xa07c66, () => roof(g, shake, trim, sm - 0.5, sm + 0.5, zc - 0.42, zc + 0.42, peak + 0.24, 0.28));
  shell(g, W('snow'), sm - 0.5, sm + 0.5, zc - 0.4, zc + 0.4, [2, 4], (_x, z) => peak + 0.6 - Math.abs(z - zc) * 0.62, { rim: 0.05 });
  q.puff(sm, peak + 0.5, zc + 0.2);
  // drifts against the wall
  shell(g, W('snow'), x0 - 0.3, x1 + 0.3, zf - 0.02, zf + 0.36, [Math.round((x1 - x0) * 4), 3], (x, z) => y - 0.02 + (0.14 + 0.3 * vnoise(x * 1.4, i * 9, 51)) * Math.max(0, 1 - (z - zf) / 0.36) ** 1.5 * smooth(0.5, 0.95, Math.abs(x - q.door)), {});
  if (i === 1) for (const dx of [-2.1, -1.6, 1.65].filter((d) => Math.abs(cx + d - q.door) > 0.7)) shield(c, cx + dx - (q.door - cx) * 0.05, top - 0.52, zf + 0.07, 0.24, [0xa83a34, 0xd0a040, 0x3a5a8a][Math.round(Math.abs(dx) * 10) % 3]);
  const sign = (['bed', null, null, 'horn', 'sword'] as const)[i % 5];
  if (sign) shopSign(c, q.door - 0.74, y + 0.95, zf, 0x3a4a6a, sign);
  lean(q, zf + 0.04, ['wood', 'sled', 'barrel', 'wood', 'spears', 'shields'], 9);
}

// ------------------------------------------------------------------ Tidewell: white cubes, blue domes, roofs to live on

function tidewell(q: Hs) {
  const { c, g, x0, x1, zb, zf, y, top, zc, cx, i } = q;
  const wall = W('t:adobe');
  const hue = [0xfffaf0, 0xfff4e4, 0xfae8d8, 0xfffcf6, 0xf4eee0][i % 5];
  const sea = [0x3a86b8, 0x2e78b0, 0x3aa0a8, 0x4a7ac0, 0x3a90a0][i % 5];
  const wood = W('t:beam');
  body(q, W('stone', { color: 0xf0e4d0 }), wall, hue, 0.2);
  // parapet round a flat roof
  const lip = 0.34;
  tint(g, hue, () => {
    g.box(wall, cx, top, zf - 0.1, x1 - x0, lip, 0.2);
    g.box(wall, cx, top, zb + 0.1, x1 - x0, lip, 0.2);
    for (const x of [x0 + 0.1, x1 - 0.1]) g.box(wall, x, top, zc, 0.2, lip, zf - zb);
    for (const x of [x0 + 0.12, x1 - 0.12]) g.lathe(wall, x, top + lip - 0.02, zf - 0.12, [[0.16, 0], [0.12, 0.12], [0, 0.18]], 8);
  });
  tint(g, 0xe8d4b0, () => g.box(W('t:adobe'), cx, top - 0.02, zc, x1 - x0 - 0.3, 0.06, zf - zb - 0.3));
  // beam ends in a row
  for (let x = x0 + 0.4; x < x1 - 0.2; x += 0.62) g.box(wood, x, top - 0.24, zf + 0.1, 0.1, 0.1, 0.26);
  for (const b of wins(q)) {
    window3(c, b.x, b.y + 0.42, zf, { w: 0.42, h: 0.62, shape: 'round', frame: wall, frameHex: 0xe8e0d0, shutter: sea, bars: [1, 1], flowers: b.x < q.door ? [0xd84a90, 0xf078b0, 0xe85868] : undefined });
  }
  door3(c, q.door, y, zf, { shape: 'round', h: 1.42, hex: sea, m: W('t:clap'), frame: wall, frameHex: 0xe8e0d0, step: W('stone', { color: 0xf0e4d0 }) });
  doorLamp(c, q.door + 0.64, y + 0.95, zf, { round: true, hex: 0xffb868 });
  // a pergola over the way in, matted with palm
  for (const s of [-1, 1]) limb(g, wood, [q.door + s * 0.72, y + 1.0, zf + 0.02], [q.door + s * 0.72, y + 1.62, zf + 0.58], 0.035, 0.035, 4);
  for (let k = 0; k < 6; k++) tint(g, 0xe0cc90, () => g.box(W('t:thatch'), q.door - 0.72 + k * 0.288, y + 1.6 + (k % 2) * 0.02, zf + 0.34, 0.26, 0.05, 0.7));
  climb(g, q.door + (i % 2 ? 0.95 : -0.95), y + 0.9, zf, q.r, 'coral', 6);
  if (i === 1) {
    // the archivist's dome
    const d = 1.22;
    tint(g, hue, () => g.lathe(wall, cx, top, zc, [[d + 0.1, 0], [d + 0.1, 0.42], [d, 0.44], [d, 0.6]], 18, { uvW: 6 }));
    tint(g, 0x4a92c4, () => g.lathe(W('t:adobe'), cx, top + 0.56, zc, [0, 1, 2, 3, 4, 5, 6].map((k) => [d * Math.cos((k / 6) * 1.5) + 0.01, d * 0.95 * Math.sin((k / 6) * 1.5)] as [number, number]), 20, { uvW: 6 }));
    g.lathe(W('gold'), cx, top + 0.56 + d * 0.94, zc, [[0.1, 0], [0.05, 0.12], [0.1, 0.24], [0.02, 0.4], [0, 0.66]], 8);
    for (let k = 0; k < 5; k++) {
      const w = Math.PI * (0.2 + k * 0.15);
      cube(g, 0x2a5a80, cx + Math.cos(w) * (d + 0.08), top + 0.12, zc + Math.sin(w) * (d + 0.08), 0.16, 0.26, 0.08);
    }
  } else {
    // a room on the roof, and the life that goes on beside it
    const s = i % 2 ? 1 : -1;
    const rx = cx + s * ((x1 - x0) / 2 - 0.95);
    tint(g, hue, () => {
      g.box(wall, rx, top, zc - 0.25, 1.5, 0.98, 1.6);
      g.box(wall, rx, top + 0.98, zc + 0.48, 1.5, 0.14, 0.14);
      for (const k of [-1, 1]) g.box(wall, rx + k * 0.68, top + 0.98, zc - 0.25, 0.14, 0.14, 1.6);
    });
    if (i === 4) tint(g, 0x4a92c4, () => g.lathe(W('t:adobe'), rx, top + 1.0, zc - 0.25, [[0.6, 0], [0.55, 0.24], [0.36, 0.48], [0.12, 0.6], [0, 0.62]], 14, { uvW: 4 }));
    slab(g, flat(0x2a4a60), outline(rx, top + 0.04, 0.42, 0.72, 'round'), zc + 0.5, zc + 0.57);
    const [w0, w1] = s > 0 ? [x0 + 0.3, rx - 0.75] : [rx + 0.75, x1 - 0.3];
    if (i === 0 || i === 3) {
      limb(g, wood, [i ? w1 : w0, top, zc - 0.2], [i ? w1 : w0, top + 1.05, zc - 0.2], 0.03, 0.03, 4);
      washing(c, [w0, top + 1.0, zc - 0.2], [w1, top + 1.0, zc - 0.2], 5, [0xffffff, 0x4a90c0, 0xf0d890, 0xe88870]);
    } else {
      // a sunshade
      const sx = (w0 + w1) / 2;
      for (const [dx, dz] of [[-0.7, -0.55], [0.7, -0.55], [-0.7, 0.55], [0.7, 0.55]]) limb(g, wood, [sx + dx, top, zc + dz], [sx + dx, top + 0.95, zc + dz], 0.03, 0.03, 4);
      const m = clothM();
      for (let k = 0; k < 6; k++) tint(g, k % 2 ? 0xfaf4e8 : [0xe0a048, 0xd86a58][i % 2], () => g.quad(m, [sx - 0.84 + k * 0.28, top + 1.02, zc - 0.7], [sx - 0.56 + k * 0.28, top + 1.02, zc - 0.7], [sx - 0.56 + k * 0.28, top + 0.9, zc + 0.75], [sx - 0.84 + k * 0.28, top + 0.9, zc + 0.75]));
    }
    LEANERS.jars({ ...q, y: top + 0.02 }, s > 0 ? x0 + 0.45 : x1 - 0.45, zf - 0.6, q.r);
  }
  perched(c, x1 - 0.5, top + lip, zf - 0.1, 0xf8f8f4, 0xa8b4bc, 0.95, -1);
  const sign = (['bed', null, null, 'fish', 'sword'] as const)[i % 5];
  if (sign) shopSign(c, q.door - 0.78, y + 0.9, zf, sea, sign);
  lean(q, zf, ['jars', 'nets', 'basket', 'pots', 'oars', 'cat', 'jars'], 9);
}

// ------------------------------------------------------------------ Cullet: kiln brick, bottle ovens and roofs of leaded glass

const COLOURS = [0xf0a040, 0x40c8b8, 0xe87058, 0x70b8e8];
export const glassLamps = () => COLOURS.map((hex) => ({ hex, m: flat(new THREE.Color(hex).multiplyScalar(0.35).getHex(), new THREE.Color(hex).multiplyScalar(0.85).getHex()) }));

export function bottleKiln(c: Ctx3, x: number, z: number, y: number, r: number, h: number, puff?: (x: number, y: number, z: number) => void) {
  const { g } = c;
  const m = W('t:kilnbrick');
  g.lathe(m, x, y, z, [[r, 0], [r * 1.06, h * 0.14], [r * 0.98, h * 0.34], [r * 0.7, h * 0.56], [r * 0.42, h * 0.74], [r * 0.34, h * 0.94], [r * 0.42, h * 0.96], [r * 0.4, h]], 16, { uvW: Math.max(3, Math.round(r * 6)) });
  for (const k of [0.14, 0.42]) g.lathe(W('metal', { color: 0x6a5648 }), x, y + h * k, z, [[r * (k > 0.3 ? 0.93 : 1.07), 0], [r * (k > 0.3 ? 0.9 : 1.09), 0.09]], 16);
  g.lathe(flat(0x180c08, 0x903010), x, y + h - 0.02, z, [[r * 0.33, 0], [0, 0.01]], 10);
  c.glow(x, y + h + 0.1, z, r * 2.2, 0xff8040, c.night ? 0.5 : 0.25);
  puff?.(x, y + h + 0.1, z);
}

function cullet(q: Hs) {
  const { c, g, x0, x1, zb, zf, y, top, zc, cx, i } = q;
  const brick = W('t:kilnbrick');
  const brass = W('gold', { color: 0xb08850 });
  const hue = [0xffffff, 0xf0d8c0, 0xf4ecdc, 0xe8c8b0, 0xd8b8a8][i % 5];
  body(q, W('base', { color: 0xc8a890 }), brick, hue);
  for (let x = x0 + 0.2; x < x1; x += 0.4) cube(g, 0x9a6a50, x, top - 0.18, zf + 0.05, 0.2, 0.14, 0.12);
  cube(g, 0xa87860, cx, top - 0.05, zf + 0.06, x1 - x0 + 0.1, 0.1, 0.18);
  const lamps = glassLamps();
  let n = i;
  for (const b of wins(q)) {
    // bull's-eye panes in the town's own colours
    const l = lamps[n++ % 4];
    window3(c, b.x, b.y + 0.42, zf, { w: 0.6, shape: 'circle', frame: brass, glass: flat(new THREE.Color(l.hex).multiplyScalar(0.3).getHex(), new THREE.Color(l.hex).multiplyScalar(c.night ? 0.95 : 0.6).getHex()), bars: [1, 1], sill: false, glow: false });
    if (c.night) c.glow(b.x, b.y + 0.7, zf + 0.2, 1.5, l.hex, 0.3);
  }
  door3(c, q.door, y, zf, { shape: 'round', h: 1.42, w: 0.72, hex: [0x3a8a86, 0xb86a3a, 0xf0ece0, 0x4a7aa0, 0x8a5040][i % 5], frame: W('base', { color: 0xc8a890 }), step: W('base', { color: 0xc8a890 }) });
  doorLamp(c, q.door + 0.66, y + 0.95, zf, { round: true, m: lamps[i % 4].m, hex: lamps[i % 4].hex });
  const rise = 1.25;
  const kiln = i % 2 ? x0 + 1.0 : x1 - 1.0;
  if (i !== 2) bottleKiln(c, kiln, zc - 0.05, top - 0.3, i === 1 ? 1.15 : 0.92, i === 1 ? 3.9 : 3.1, (x, yy, z) => q.puff(x, yy, z));
  const [a, b] = i === 2 ? [x0 - 0.2, x1 + 0.2] : i % 2 ? [kiln + 0.75, x1 + 0.2] : [x0 - 0.2, kiln - 0.75];
  // the glass roof: lit from the work inside
  const glassy = W('t:panes', { emissive: c.night ? 0xd0a070 : 0x807060, glowMap: true });
  roof(g, glassy, brass, a, b, zb - 0.15, zf + 0.3, top + 0.04, rise);
  for (let x = a + 0.65; x < b - 0.3; x += 0.75) limb(g, brass, [x, top + 0.08, zf + 0.32], [x, top + rise + 0.06, zc + 0.07], 0.03, 0.03, 4);
  tint(g, hue, () => {
    const k = 0.9;
    face(g, brick, [[x1, top, zf], [x1, top, zb], [x1, top + rise * k, zc]], [0, 0, -1]);
    face(g, brick, [[x0, top, zb], [x0, top, zf], [x0, top + rise * k, zc]], [0, 0, 1]);
  });
  if (i === 2) {
    // the infirmary: a white dome of milk glass to let the light in
    g.lathe(brass, cx, top + rise - 0.3, zc, [[0.72, 0], [0.7, 0.2]], 16);
    g.lathe(flat(0x90a8a8, c.night ? 0x80a090 : 0x506868), cx, top + rise - 0.12, zc, [[0.66, 0], [0.6, 0.26], [0.4, 0.5], [0.14, 0.62], [0, 0.64]], 16);
    g.lathe(brass, cx, top + rise + 0.5, zc, [[0.08, 0], [0.03, 0.2], [0, 0.4]], 6);
    c.glow(cx, top + rise + 0.2, zc + 0.3, 2.4, 0xc0f0e0, 0.24);
  }
  const sign = (['bed', 'flame', null, 'bottle', 'sword'] as const)[i % 5];
  if (sign) shopSign(c, q.door - 0.76, y + 0.92, zf, 0x2e6a68, sign);
  lean(q, zf, ['cullet', 'bottles', 'crates', 'cullet', 'jars', 'cat'], 9);
}

// ------------------------------------------------------------------ Candlemere: tall slate gables, pointed windows, a candle on every sill

function candlemere(q: Hs) {
  const { c, g, x0, x1, zb, zf, y, top, zc, cx, i } = q;
  const stone = W('t:valestone');
  const slate = W('t:slates');
  const pale = W('base', { color: 0xc0b0b8 });
  const trim = W('timberH', { color: 0xa08078 });
  const hue = [0xf0e4dc, 0xffffff, 0xe0d8e8, 0xf0dcc8, 0xd8d0d8][i % 5];
  body(q, pale, stone, hue);
  for (const x of [x0 + 0.02, x1 - 0.02]) for (let k = 0; k < 5; k++) g.box(pale, x, y + 0.36 + k * 0.32, zf - 0.02, k % 2 ? 0.2 : 0.3, 0.3, 0.14);
  const candle = (x: number, yy: number, z: number) => {
    cube(g, 0xf0e8d4, x, yy, z, 0.05, 0.1, 0.05);
    g.box(flat(0x000000, 0xffd080), x, yy + 0.1, z, 0.035, 0.06, 0.035);
    c.glow(x, yy + 0.14, z + 0.04, 0.55, 0xffb050, c.night ? 0.55 : 0.4);
  };
  for (const b of wins(q)) {
    window3(c, b.x, b.y + 0.36, zf, { w: 0.46, h: 0.86, shape: 'point', frame: pale, bars: [1, 2] });
    candle(b.x - 0.16, b.y + 0.28, zf + 0.13);
    if (hash2(Math.floor(b.x), i, 3) > 0.4) candle(b.x + 0.18, b.y + 0.28, zf + 0.13);
  }
  door3(c, q.door, y, zf, { shape: 'point', h: 1.56, w: 0.7, hex: [0x8a4a3a, 0x5a4a78, 0x4a6a58, 0xa8703a, 0x4a4450][i % 5], frame: pale, step: pale });
  doorLamp(c, q.door + 0.66, y + 0.95, zf);
  const wide = q.h.x1 - q.h.x0 >= 7;
  const rise = 1.5;
  roof(g, slate, trim, x0 - 0.2, x1 + 0.2, zb - 0.25, zf + 0.3, top - 0.04, rise, undefined);
  gableEnds(q, stone, hue, rise);
  const gab = (x: number, w: number, hgt: number) => {
    const s = 1.12 * (w / 2);
    frontGable(g, slate, trim, x, w + 0.44, zc, zf + 0.34, top - 0.02, hgt, stone);
    tint(g, hue, () => face(g, stone, [[x - w / 2, top - 0.1, zf + 0.04], [x + w / 2, top - 0.1, zf + 0.04], [x, top + hgt * 0.92, zf + 0.04]], [1, 0, 0]));
    window3(c, x, top + 0.24, zf + 0.05, { w: 0.4, h: 0.72, shape: 'point', frame: pale, bars: [1, 1] });
    limb(g, W('gold', { color: 0xb09070 }), [x, top + hgt, zf + 0.3], [x, top + hgt + 0.5, zf + 0.3], 0.035, 0.01, 5);
    void s;
  };
  if (wide) {
    gab(x0 + 1.1, 1.9, 1.75);
    gab(x1 - 1.1, 1.9, 1.75);
    // the steward's clock turret
    const [tx, tz] = [cx, zc];
    tint(g, hue, () => g.box(stone, tx, top + 0.7, tz, 1.0, 1.75, 1.0));
    g.box(pale, tx, top + 2.42, tz, 1.16, 0.12, 1.16);
    hipRoof(g, slate, trim, tx - 0.68, tx + 0.68, tz - 0.68, tz + 0.68, top + 2.6, 1.5, 0.68);
    const cy = top + 1.92;
    slab(g, W('gold', { color: 0xc0a070 }), outline(tx, cy - 0.36, 0.72, 0, 'circle'), tz + 0.48, tz + 0.55);
    slab(g, flat(0xe8dcc0, 0x7a6840), outline(tx, cy - 0.29, 0.58, 0, 'circle'), tz + 0.5, tz + 0.57);
    limb(g, flat(0x201828), [tx, cy, tz + 0.59], [tx + 0.1, cy - 0.09, tz + 0.59], 0.022, 0.014, 4);
    limb(g, flat(0x201828), [tx, cy, tz + 0.59], [tx + 0.17, cy + 0.12, tz + 0.59], 0.018, 0.01, 4);
    limb(g, W('gold'), [tx, top + 4.05, tz], [tx, top + 4.7, tz], 0.03, 0.01, 5);
  } else gab(q.door > cx ? x0 + 1.15 : x1 - 1.15, 2.0, 1.95);
  const chx = wide ? cx + 1.75 : q.door > cx ? x1 - 0.7 : x0 + 0.7;
  tint(g, hue, () => g.box(stone, chx, top + 0.3, zc - 0.3, 0.72, 1.35, 0.5));
  for (const s of [-1, 1]) {
    g.push(chx + s * 0.18, top + 1.62, zc - 0.3, Math.PI / 4);
    g.box(W('brick', { color: 0xc89880 }), 0, 0, 0, 0.24, 0.8, 0.24);
    g.box(pale, 0, 0.78, 0, 0.32, 0.09, 0.32);
    g.pop();
  }
  q.puff(chx + 0.18, top + 2.5, zc - 0.3);
  perched(c, x0 + 0.3, top + rise + 0.02, zc, 0x1e1a22, 0x302a38, 1.05, 1);
  // vines gone red with the year
  for (const b of q.bays) if (b.kind === 'wall' && Math.abs(b.x - q.door) > 0.7 && q.r() < 0.7) climb(g, b.x, y + 0.25, zf, q.r, 'leafIvyR', 12);
  const sign = (['bed', null, null, 'pot', 'sword'] as const)[i % 5];
  if (sign) shopSign(c, q.door - 0.74, y + 1.0, zf, 0x4a3a58, sign);
  lean(q, zf, ['pumpkins', 'hay', 'pumpkins', 'barrel', 'cat', 'basket'], 8);
}

// ------------------------------------------------------------------ Lastlight: canvas, ropes, and lamplight showing through the cloth

function lastlight(q: Hs) {
  const { c, g, x0, x1, zb, zf, y, cx, i } = q;
  const cloth = W('t:weave', { emissive: 0x5a3418, glowMap: true });
  const wall = [0xc8a888, 0xb0a498, 0xd0b890, 0xa89c84][i % 4];
  const roofHex = [0xa83c40, 0x7a7c8c, 0xc89a58, 0x6a7a5c][i % 4];
  const stripe = [0xe8d4b0, 0xb8b4b0, 0xe8dcc0, 0xa8a888][i % 4];
  const w = x1 - x0;
  const top = y + 1.42;
  const pole = W('timber');
  const front = zf;
  tint(g, wall, () => {
    g.box(cloth, cx, y - 0.1, (zb + front) / 2, w - 0.1, top - y + 0.1, front - zb, { shade: (_x, yy) => (yy < y + 0.1 ? 0.6 : 0.95) });
  });
  for (let x = x0 + 0.05; x <= x1 + 0.01; x += (w - 0.1) / Math.round(w)) limb(g, pole, [x, y - 0.1, front + 0.02], [x, top, front + 0.02], 0.04, 0.04, 5);
  for (const b of wins(q)) {
    // a window flap rolled up
    slab(g, flat(0x503010, 0xe09040), outline(b.x, b.y + 0.36, 0.46, 0.42, 'rect'), front, front + 0.03);
    g.push(b.x - 0.28, b.y + 0.82, front + 0.05, 0, 1, 0, -Math.PI / 2);
    tint(g, stripe, () => g.lathe(W('t:weave'), 0, 0, 0, [[0.05, 0], [0.05, 0.56]], 6));
    g.pop();
    c.glow(b.x, b.y + 0.56, front + 0.12, 1.3, 0xffa048, 0.34);
  }
  // the roof sags between its poles
  const [a, b, d, e] = [x0 - 0.3, x1 + 0.3, zb - 0.3, front + 0.36];
  const zc = (d + e) / 2;
  const poles = i === 0 ? [x0 + 1.3, x1 - 1.3] : i === 2 ? [cx] : [];
  const rise = i === 0 ? 1.95 : i === 2 ? 2.2 : 1.45;
  const h = (x: number, z: number) => {
    if (!poles.length) {
      const k = 1 - Math.abs(z - zc) / ((e - d) / 2);
      return top - 0.1 + rise * (k * 0.62 + k * k * 0.38) - 0.13 * Math.sin((((x - a) / (b - a)) * 2 % 1) * Math.PI) * (0.4 + k);
    }
    const edge = Math.min(1, Math.min(Math.min(x - a, b - x), Math.min(z - d, e - z)) / 1.2);
    let v = 0;
    for (const p of poles) v = Math.max(v, Math.exp(-Math.hypot((x - p) * 0.95, z - zc) * 1.25));
    return top - 0.1 + 0.42 * edge + (rise - 0.42) * v;
  };
  const lin = (k: number) => {
    const t = new THREE.Color(k);
    return [t.r, t.g, t.b] as [number, number, number];
  };
  const [ra, rb] = [lin(roofHex), lin(stripe)];
  const n = Math.round((b - a) / 0.3);
  shell(g, cloth, a, b, d, e, [n, poles.length ? 18 : 12], h, { rim: 0.0, shade: (_x, _z, yy) => 0.86 + 0.16 * Math.min(1, (yy - top) / rise), hue: (x) => ((Math.floor(((x - a) / (b - a)) * n * 0.5 + 0.001) & 1) === 0 ? ra : i % 2 ? ra : rb) });
  // a scalloped hem
  for (let k = 0; k < n; k++) {
    const [xa, xb] = [a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n];
    tint(g, k % 2 ? stripe : roofHex, () => {
      const m = clothM();
      const [ya, yb] = [h(xa, e), h(xb, e)];
      g.quad(m, [xa, ya, e], [xb, yb, e], [xb - 0.03, yb - 0.2, e + 0.02], [xa + 0.03, ya - 0.2, e + 0.02], { shade: 0.88 });
    });
  }
  for (const p of poles) {
    const yy = h(p, zc);
    g.rock(W('gold'), p, yy + 0.05, zc, 0.09, 0.09, 0.09, 1, 0);
    pennant(c, p, yy, zc, 0.95, i === 0 ? 0xe0a83c : 0xb84a40, 0.85);
  }
  // guy ropes
  for (const [sx, px] of [[-1, a], [1, b]] as const) {
    limb(g, W('linen'), [px, h(px, e) - 0.02, e], [px + sx * 0.02, y - 0.05, e + 0.14], 0.014, 0.014, 3);
    g.box(pole, px + sx * 0.02, y - 0.1, e + 0.14, 0.05, 0.16, 0.05);
  }
  if (i === 1 || i === 3) {
    // patches, and a stovepipe
    for (let k = 0; k < 3; k++) {
      const px = x0 + 0.6 + k * (w - 1.2) * 0.45;
      const pz = zc + 0.5 + (k % 2) * 0.4;
      const [y0, y1] = [h(px, pz - 0.2), h(px, pz + 0.2)];
      tint(g, [0xb0906a, 0x8a6a70, 0xc0b088][k], () => g.quad(W('t:weave'), [px - 0.2, y0 + 0.02, pz - 0.2], [px + 0.2, y0 + 0.02, pz - 0.2], [px + 0.18, y1 + 0.02, pz + 0.2], [px - 0.2, y1 + 0.02, pz + 0.2]));
    }
    const px = i === 1 ? x1 - 0.7 : x0 + 0.7;
    g.lathe(W('metal', { color: 0x6a6068 }), px, top + 0.4, zc - 0.4, [[0.12, 0], [0.12, 1.5], [0.2, 1.5], [0.04, 1.72]], 9);
    q.puff(px, top + 2.1, zc - 0.4);
    if (i === 1) c.glow(px, top + 1.9, zc - 0.4, 1.3, 0xff7030, 0.4);
  }
  const lz = front + 0.12;
  lean(q, front, i === 1 ? ['crates', 'spears', 'barrel'] : ['sacks', 'crates', 'barrel', 'spears'], 10);
  void lz;
}

// ------------------------------------------------------------------ Vesperholt: a long dark front between two towers

function vesperholt(q: Hs) {
  const { c, g, x0, x1, zb, zf, y, top, zc, cx, h: hs } = q;
  const stone = W('t:valestone');
  const slate = W('t:slates');
  const pale = W('base', { color: 0xa898a8 });
  const trim = W('timberH', { color: 0x806870 });
  body(q, pale, stone, 0xd8ccd8, 0.5);
  g.box(pale, cx, y + 1.98, zf + 0.03, x1 - x0, 0.12, 0.12);
  g.box(pale, cx, top - 0.16, zf + 0.05, x1 - x0, 0.16, 0.18);
  const mid = 2.35;
  const towers = [x0 + 1.0, x1 - 1.0];
  const free = (x: number) => Math.abs(x - q.door) > mid * 0.62 && towers.every((t) => Math.abs(x - t) > 1.05);
  for (const b of wins(q)) if (free(b.x)) window3(c, b.x, b.y + 0.3, zf, { w: 0.48, h: 1.0, shape: 'point', frame: pale, bars: [1, 2] });
  // buttresses
  for (const b of q.bays) if (b.kind === 'wall' && b.y < y + 1 && free(b.x)) {
    g.box(pale, b.x, y, zf + 0.1, 0.3, 2.5, 0.26);
    g.box(pale, b.x, y + 2.5, zf + 0.06, 0.22, 0.6, 0.16);
    climb(g, b.x + 0.24, y + 0.2, zf + 0.06, q.r, 'leafIvyR', 14);
  }
  const rise = 1.9;
  roof(g, slate, trim, x0 - 0.1, x1 + 0.1, zb - 0.2, zf + 0.26, top - 0.02, rise, undefined);
  // the middle: a tall gable with the clock that stopped
  const w = mid;
  g.box(stone, q.door, y, zf - 0.5, w, top - y + 0.4, 1.3);
  for (const s of [-1, 1]) g.box(pale, q.door + s * w * 0.5, y, zf + 0.1, 0.22, top - y + 0.5, 0.24);
  frontGable(g, slate, trim, q.door, w + 0.5, zc, zf + 0.42, top + 0.36, 1.75, stone);
  face(g, stone, [[q.door - w / 2, top + 0.3, zf + 0.16], [q.door + w / 2, top + 0.3, zf + 0.16], [q.door, top + 1.98, zf + 0.16]], [1, 0, 0]);
  const cy = top + 0.35;
  slab(g, W('gold', { color: 0xc0a070 }), outline(q.door, cy - 0.46, 0.92, 0, 'circle'), zf + 0.15, zf + 0.22);
  slab(g, flat(0xe8dcc0, 0x7a6840), outline(q.door, cy - 0.38, 0.76, 0, 'circle'), zf + 0.17, zf + 0.24);
  limb(g, flat(0x201828), [q.door, cy, zf + 0.26], [q.door + 0.14, cy - 0.12, zf + 0.26], 0.028, 0.016, 4);
  limb(g, flat(0x201828), [q.door, cy, zf + 0.26], [q.door + 0.24, cy + 0.16, zf + 0.26], 0.022, 0.012, 4);
  for (const s of [-1, 1]) window3(c, q.door + s * 0.6, y + 2.15, zf + 0.15, { w: 0.4, h: 0.92, shape: 'point', frame: pale, bars: [1, 2] });
  window3(c, q.door, y + 2.15, zf + 0.15, { w: 0.4, h: 1.06, shape: 'point', frame: pale, bars: [1, 2] });
  door3(c, q.door, y, zf + 0.15, { shape: 'point', w: 0.84, h: 1.72, hex: 0x5a3a40, frame: pale, step: pale });
  for (const s of [-1, 1]) doorLamp(c, q.door + s * 0.78, y + 1.1, zf + 0.15, { light: s > 0 });
  // corner towers under witch-hat roofs
  for (const tx of towers) {
    const tz = zf - 0.72;
    g.lathe(stone, tx, y - 0.2, tz, [[1.06, 0], [1.0, 0.5], [0.94, top - y + 0.9], [1.1, top - y + 1.05], [1.1, top - y + 1.3]], 14, { uvW: 6 });
    g.lathe(slate, tx, top + 1.02, tz, [[1.3, 0], [0.86, 0.75], [0.34, 2.1], [0, 3.1]], 14, { uvW: 7 });
    limb(g, W('gold', { color: 0xb09070 }), [tx, top + 4.1, tz], [tx, top + 4.8, tz], 0.035, 0.01, 5);
    for (const yy of [0.72, 2.3, 3.75]) window3(c, tx, y + yy, tz + 1.0, { w: 0.42, h: 0.86, shape: 'point', frame: pale, bars: [1, 2] });
  }
  // dormers and stacks along the roof
  for (const s of [-1, 1])
    for (const dx of [3.0, 5.2]) {
      const x = q.door + s * dx;
      if (towers.some((t) => Math.abs(t - x) < 1.3)) continue;
      g.box(stone, x, top + 0.1, zf - 0.7, 0.86, 0.86, 0.9);
      frontGable(g, slate, trim, x, 1.24, zc, zf - 0.1, top + 0.92, 0.75, stone);
      window3(c, x, top + 0.24, zf - 0.24, { w: 0.4, h: 0.74, shape: 'point', frame: pale, bars: [1, 1], sill: false });
    }
  for (const x of [q.door - 4.1, q.door + 4.1, q.door - 1.9]) {
    g.box(stone, x, top + 0.8, zc - 0.4, 0.8, 2.0, 0.5);
    for (const s of [-1, 1]) g.box(W('brick', { color: 0xb08878 }), x + s * 0.2, top + 2.8, zc - 0.4, 0.24, 0.6, 0.24);
  }
  q.puff(q.door + 4.3, top + 3.5, zc - 0.4);
  perched(c, q.door + 2.6, top + rise + 0.02, zc, 0x1a161e, 0x2a2432, 1.2, -1);
  perched(c, q.door + 3.1, top + rise + 0.02, zc, 0x1a161e, 0x2a2432, 1.1, 1);
  void hs;
  void bush;
}

type Builder = (q: Hs) => void;
const BUILD: Record<string, { make: Builder; front?: number }> = {
  wyn: { make: wyn },
  cinder: { make: cinder },
  greyfen: { make: greyfen },
  lanternrest: { make: lanternrest },
  hearthwick: { make: hearthwick },
  tidewell: { make: tidewell },
  cullet: { make: cullet },
  candlemere: { make: candlemere },
  lastlight: { make: lastlight, front: 0.94 },
  manor_grounds: { make: vesperholt },
};
/** Builds a house the way this place does; false where it has no way of its own. */
export function townHouse(c: Ctx3, map: string, h: House, i: number, seed: number): boolean {
  const t = BUILD[map];
  if (!t) return false;
  t.make(measure(c, h, i, seed, { front: t.front }));
  return true;
}
void [cat, lanterns, PLAIN];
