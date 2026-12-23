/** The Long Noon's own ground, walls, roofs, leaves and trees, painted in code for the 3D maps. */
import { PROPS, TREES, W, card, limb, type Ctx3, type At } from '../../hd2d/src/gfx/props';
import { mat, type V3 } from '../../hd2d/src/gfx/geo';
import { HARD } from '../../hd2d/src/gfx/ground';
import { fbm, hash2 } from '../../hd2d/src/gfx/noise';
import { blocks, carpet, definePix, dirt, grassy, leafCluster, paint, pick, plaster, planks, rocky, sandy, shingles, tufts } from '../../hd2d/src/gfx/tex';

const hard = (name: string, f: Parameters<typeof definePix>[1]) => {
  definePix(name, f);
  HARD.add(name);
};

// ------------------------------------------------------------------ the gaps, and what lies across them
hard('n:gap', () => paint(64, 64, 0, (x, y) => [pick([0x020206, 0x05050c, 0x080812], fbm(x / 16, y / 16, 2, 3, 4), x, y), 0]));
hard('n:shade', () => paint(256, 256, 0.2, (x, y) => {
  const v = fbm(x / 32, y / 32, 4, 61, 8);
  return [pick([0x120a30, 0x1c1244, 0x2c1e5c, 0x443278, 0x6c58a8, 0xa89ae0], Math.abs(((v * 5) % 2) - 1) * 0.55 + v * 0.5 - 0.1, x, y), v];
}));
hard('n:beam', () => paint(256, 256, 0.2, (x, y) => {
  const v = fbm(x / 4, y / 64, 3, 62, 64);
  return [pick([0xe8b040, 0xf8cc60, 0xffe08c, 0xfff2bc, 0xffffff], v * 1.2, x, y), v];
}));
hard('n:leaf', () => paint(256, 256, 1, (x, y) => {
  // one enormous leaf: a rib down the middle of every tile, veins running off it
  const u = x % 32;
  const vein = (y + Math.abs(u - 16)) % 12;
  const v = fbm(x / 16, y / 16, 3, 63, 16);
  if (Math.abs(u - 16) < 2) return [0xb8d060, 0.9];
  return [vein < 1 ? 0x9cc048 : pick([0x3a5e18, 0x4e7820, 0x64902a, 0x7ca838], v * 1.2, x, y), 0.4 + v * 0.2];
}));

// ------------------------------------------------------------------ Solenne: white walls, gold roofs
const MARBLE = [0xa89878, 0xcabb98, 0xdccfae, 0xeae0c4, 0xf6eed8, 0xfffaec];
hard('n:marble', () => blocks(MARBLE, 201, 32, 32, 0.8));
hard('n:marble2', () => blocks([0x9c8a64, 0xc0ae84, 0xd4c398, 0xe4d6b0, 0xf0e6c8, 0xfaf3dd], 202, 64, 64, 0.8));
hard('n:goldpave', () => blocks([0x9a6c28, 0xc08c3c, 0xd4a450, 0xe4bc68, 0xf0d084, 0xf8e2a4], 203, 32, 16, 1));
definePix('n:soil', () => dirt([0x3a2818, 0x4c3420, 0x5e422a, 0x705034], [0x5a7a34, 0x6c9040, 0x4a662c], 204, 0.5));
definePix('n:roofGold', () => shingles([0x6a4210, 0x9a6418, 0xc48822, 0xe0a630, 0xf2c24c, 0xfcdc80], 205));
definePix('n:roofGold2', () => shingles([0x5a3410, 0x844e18, 0xa86c20, 0xc4882c, 0xdca444, 0xf0c470], 206));
definePix('n:limewash', () => plaster([0xd8ccb0, 0xe8dec6, 0xf4ecd8, 0xfcf6e8, 0xffffff], 207));
definePix('n:gilt', () => blocks([0xa87a34, 0xc4964a, 0xd6aa5a, 0xe2ba6c, 0xeccc84, 0xf8e4ac], 208, 64, 16, 0.6));
definePix('n:ashlar', () => blocks([0xb09868, 0xd0bc8c, 0xe0d0a4, 0xecdfba, 0xf6edd0, 0xfff8e4], 209, 64, 32, 1.3));

// ------------------------------------------------------------------ the Glass Flats
definePix('n:salt', () => {
  const p = sandy([0x9c9a94, 0xb8b2a4, 0xcec8b8, 0xded9ca, 0xece8dc], 211, 0.35);
  // cracks in wide plates
  const q = rocky([0, 1], 212, 1, 7);
  for (let i = 0; i < p.height.length; i++) if (q.height[i] < 0.17) for (let k = 0; k < 3; k++) p.rgb[i * 3 + k] *= 0.72 + k * 0.05;
  return p;
});
definePix('n:saltroad', () => dirt([0x9a8a6c, 0xae9e7e, 0xc0b092, 0xd0c2a4, 0xded2b8], [0xb8dcd4, 0xd8f0ea], 213, 0.1));
definePix('n:glassand', () => sandy([0x4a9890, 0x64b0a8, 0x84c8be, 0xa8dcd2, 0xd0f2ea], 214, 0.3));
hard('n:river', () => {
  const p = rocky([0x1c5a68, 0x2a7482, 0x3c909a, 0x58acb2, 0x84ccca, 0xbceee6], 215, 0.5, 5);
  return p;
});
hard('n:glasstile', () => blocks([0x3c6468, 0x5a8a8c, 0x74a4a4, 0x90bcba, 0xb0d4d0, 0xd4ece8], 216, 32, 32, 0.8));
definePix('n:glassrock', () => rocky([0x12303c, 0x1e4854, 0x2e646e, 0x44848a, 0x6cb0ae, 0xb0e8de], 217, 2.4, 6));
hard('n:glassbrick', () => blocks([0x24505a, 0x3c747c, 0x549098, 0x74acb0, 0x98c8c8, 0xc4e6e2], 218, 32, 32, 1.6));
definePix('n:cavefloor', () => rocky([0x2a4a54, 0x3a606a, 0x4c767e, 0x608c92, 0x7aa6a8], 219, 1, 8));
definePix('n:adobe', () => plaster([0xb88c62, 0xcaa078, 0xdab48c, 0xe8c8a2, 0xf4dcbc], 220));
definePix('n:roofTerra', () => shingles([0x5a2c1c, 0x7e4028, 0xa05838, 0xbc7048, 0xd48c60, 0xe8a87c], 221));
definePix('n:leafCrystal', () => leafCluster(48, [0x1c6a70, 0x3a9498, 0x5cb8b6, 0x88dcd4, 0xb8f4ea, 0xf0fffc], 222, 34, 6, 3));
definePix('n:tuftSalt', () => tufts(24, 8, [0x5a6a44, 0x7a8a58, 0x9aa870, 0xb8c288, 0xd4dcaa], 223));

// ------------------------------------------------------------------ the Tall Orchard
definePix('n:meadow', () => grassy([0x4a5a1c, 0x667226, 0x868830, 0xa29e3a, 0xbab44a, 0xd0c866], [0x5a7224, 0x8a9a34, 0xe4d870, 0xf0e890, 0xb8a03c], 231, 7500));
definePix('n:meadow2', () => grassy([0x4c5018, 0x626820, 0x7a8028, 0x949632, 0xaaac3e, 0xc0c050], [0x626820, 0xc0c050, 0xe8dc78, 0xa8b838], 232, 8000));
definePix('n:trail', () => dirt([0x5e4022, 0x74522e, 0x8a643a, 0xa07848, 0xb68c5a], [0xc8a068, 0x9c7a48], 233, 0.12));
definePix('n:trunk', () => paint(256, 256, 2.4, (x, y) => {
  const n = fbm(x / 8, y / 64, 4, 234, 32);
  const c = Math.abs(((n * 7 + x / 32) % 1) - 0.5) * 2;
  return [pick([0x2c1c0e, 0x442c16, 0x5e4020, 0x78542c, 0x926c3c, 0xac864e], c * 0.55 + n * 0.45, x, y), c];
}));
definePix('n:barktop', () => paint(256, 256, 1.4, (x, y) => {
  const v = fbm(x / 32, y / 32, 4, 242, 8);
  return [pick([0x3c2814, 0x54381c, 0x6c4a26, 0x7e6a34, 0x6e8434], v * 1.25 - 0.1, x, y), v];
}));
definePix('n:hedgetop', () => grassy([0x2a4014, 0x3a561a, 0x4c6e22, 0x62882c, 0x7aa238], [0x3a561a, 0x7aa238, 0x98bc48], 235, 9000));
hard('n:heartwood', () => planks([0x5a3a1c, 0x7c5428, 0x986c36, 0xb28446, 0xc89c5a], 236, 32, 256));
hard('n:comb', () => paint(256, 256, 1.6, (x, y) => {
  // hexagons, some of them full
  const w = 32;
  const h = 32;
  const row = Math.floor(y / (h * 0.5));
  const at = (cx: number, cy: number) => Math.max(Math.abs(x - cx) / (w / 2), (Math.abs(y - cy) / (h / 2)) * 0.9 + (Math.abs(x - cx) / (w / 2)) * 0.5);
  let best = 9;
  let id = 0;
  for (let r = row - 1; r <= row + 2; r++) for (let c = -1; c <= 256 / (w * 1.5) + 1; c++) {
    const cx = c * w * 1.6 + (r & 1 ? w * 0.8 : 0);
    const d = at(cx, r * h * 0.5);
    if (d < best) [best, id] = [d, hash2(c, ((r % 16) + 16) % 16, 237)];
  }
  if (best > 0.72) return [pick([0xa87420, 0xc89030, 0xe4b04c], 1 - (best - 0.72) * 2, x, y), 0.9];
  return id < 0.4 ? [pick([0xc87810, 0xe8981c, 0xffbc3c, 0xffe080], 0.5 - (y % 16) / 40 + id, x, y), 0.45] : [pick([0x4a2c0c, 0x643e12, 0x80521a], id, x, y), 0.1];
}));
definePix('n:roofBark', () => shingles([0x38260e, 0x523a18, 0x6c5024, 0x866632, 0xa07e42, 0xb89858], 238));
definePix('n:wicker', () => paint(64, 64, 1.4, (x, y) => {
  const a = Math.floor(x / 8) + Math.floor(y / 4);
  const v = a % 2 ? (y % 4) / 4 : (x % 8) / 8;
  return [pick([0x7a5428, 0x9c7038, 0xbc8e4c, 0xd4aa66, 0xe8c484], 0.25 + v * 0.7, x, y), v];
}));
definePix('n:leafApple', () => leafCluster(48, [0x3a4c14, 0x52681c, 0x6c8426, 0x88a032, 0xa8bc44, 0xccd86a], 239));
definePix('n:tuftHay', () => tufts(24, 8, [0x7a7024, 0x988c30, 0xb8aa40, 0xd4c656, 0xeae078, 0xfaf4a8], 240));
definePix('n:tuftPoppy', () => tufts(24, 8, [0x6a7024, 0x848c30, 0xa0aa40, 0xc0c656, 0xdce078], 241, [[0xd83a28, 0xf87050, 0x3a1810], [0xe88028, 0xffb050, 0x6a3a18], [0xe8d8c0, 0xffffff, 0xe0a030], [0xd83a28, 0xf87050, 0x3a1810]]));

// ------------------------------------------------------------------ the Undershade
definePix('n:moss', () => grassy([0x161e38, 0x1e2a48, 0x28385a, 0x34486e, 0x425a82], [0x28385a, 0x4a6a8c, 0x5a86a0, 0x6a5a9a], 251, 6000));
definePix('n:duskpath', () => dirt([0x342c4c, 0x443a60, 0x544874, 0x645888, 0x786c9c], [0x8a80b0, 0x9c94c4], 252, 0.2));
definePix('n:shaderock', () => rocky([0x0a0c1c, 0x12162c, 0x1c2240, 0x283058, 0x3a4474, 0x545e94], 253, 2.6, 7));
hard('n:nadirbrick', () => blocks([0x14122a, 0x221f42, 0x302c5a, 0x403b74, 0x565094, 0x7e78bc], 258, 64, 32, 1.6));
hard('n:nadirtop', () => blocks([0x0c0a1c, 0x161430, 0x201d42, 0x2c2856], 259, 64, 64, 1));
hard('n:nadirtile', () => blocks([0x1c1a38, 0x2c294e, 0x3a3664, 0x4a457a, 0x5e5892, 0x867eb8], 260, 32, 32, 0.9));
hard('n:duskwood', () => planks([0x2a2444, 0x3a325a, 0x4a4070, 0x5c5086, 0x70649c], 265, 32, 128));
definePix('n:hedgeface', () => paint(128, 128, 2, (x, y) => {
  // small leaves in clumps, darker toward the ground
  const v = fbm(x / 5, y / 4, 2, 271, 26) * 0.6 + fbm(x / 22, y / 26, 2, 272, 6) * 0.5;
  return [pick([0x14281a, 0x1e3a20, 0x2c5228, 0x3e6a2e, 0x568638, 0x78a648], v * 1.05 - (y / 128) * 0.12, x, y), v];
}));
definePix('n:gravel', () => sandy([0xa08858, 0xbca470, 0xd0b884, 0xdec898, 0xecdcb4], 274, 0.3));
hard('n:nightboards', () => planks([0x1c1a34, 0x2a2648, 0x38325a, 0x48406c, 0x5a5080, 0x7a6c9c], 273, 32, 128));
/** nursery wallpaper: a moon and some stars, over and over */
hard('n:nightpaper', () => paint(64, 64, 0.2, (x, y) => {
  const base = x % 16 < 7 ? 0x2c3164 : 0x262a58;
  if (y > 57) return [y === 58 ? 0x6a609a : 0x4a4272, 0];
  for (const [a, b] of [[12, 14], [44, 46]]) if (Math.hypot(x - a, y - b) < 5.4 && Math.hypot(x - a - 3, y - b + 1) > 4.6) return [0xc8c4e8, 0];
  for (const [a, b] of [[40, 10], [54, 24], [26, 32], [8, 44], [24, 56], [58, 50]]) {
    const d = Math.abs(x - a) + Math.abs(y - b);
    if (d < 2) return [d ? 0x8a88c0 : 0xf0e8c0, 0];
  }
  return [base, 0];
}));
definePix('n:roofPlum', () => shingles([0x20102e, 0x321c46, 0x482a60, 0x5e3a7a, 0x785094, 0x966cb0], 254));
definePix('n:duskwash', () => plaster([0x48466c, 0x585680, 0x6a6894, 0x7e7ca8, 0x9492ba], 255));
definePix('n:leafCap', () => leafCluster(48, [0x34184e, 0x4c266c, 0x68388c, 0x8450a8, 0xa470c4, 0xcc9ce4], 256, 80, 6, 4));
definePix('n:tuftGlow', () => tufts(24, 8, [0x1c3450, 0x28506c, 0x3a7488, 0x54a0a8, 0x80d4cc, 0xb8f8ec], 257));

// ------------------------------------------------------------------ the Noon Palace, and Meridian House
hard('n:inlay', () => carpet([0xd8c69c, 0xe8dab4, 0xf4eacc, 0xfcf6e0], [0xc08a28, 0xdcaa40, 0xf4cc68], 261));
hard('n:goldtile', () => blocks([0x8a5c1c, 0xb07c28, 0xcc9836, 0xe2b44c, 0xf2ce6e, 0xfce69c], 262, 32, 32, 1));
hard('n:palacetop', () => blocks([0x9c8450, 0xbca468, 0xd0b87c, 0xdec890, 0xead8a8, 0xf6eac8], 264, 32, 32, 0.7));
hard('n:palace', () => blocks([0xa88644, 0xd4bc84, 0xe4d2a2, 0xf0e4c0, 0xfaf2d8, 0xffffff], 263, 64, 64, 1.2));

Object.assign(TREES, {
  'n:apple': { leaf: ['n:leafApple', 'n:leafApple', 'leafB'], bark: 'bark', kind: 'round' },
  'n:cypress': { leaf: ['hedge'], bark: 'bark', kind: 'pine' },
  'n:crystaltree': { leaf: ['n:leafCrystal'], bark: 'barkPale', kind: 'round' },
  'n:cap': { leaf: ['n:leafCap'], bark: 'barkPale', kind: 'round' },
});

/** A ball of leaves with oranges in it. */
export function ball(c: Pick<Ctx3, 'g'>, x: number, y: number, z: number, r: number, leaf: string, seed: number, fruit?: number) {
  const m = W(leaf, { cut: true, wind: 'leaf' });
  for (let k = 0; k < 20; k++) {
    const v = 1 - ((k + 0.5) / 20) * 2;
    const rr = Math.sqrt(1 - v * v);
    const a = k * 2.39996 + seed;
    const n: V3 = [Math.cos(a) * rr, v, Math.sin(a) * rr];
    card(c.g, m, x + n[0] * r * 0.6, y + n[1] * r * 0.6, z + n[2] * r * 0.55, r * 1.15, hash2(k, seed, 1) * 6.28, 0.4 + v * 0.4, [n[0] * 0.8, 0.4 + v * 0.6, 0.3 + n[2] * 0.7], 0.72 + 0.32 * v);
    if (fruit !== undefined && k % 3 === 0 && n[2] > -0.2) c.g.box(mat('flat', { color: fruit }), x + n[0] * r * 0.95, y + n[1] * r * 0.9, z + n[2] * r * 0.95, 0.1, 0.1, 0.1);
  }
}
type Prop = (c: Ctx3, a: At) => void;
const props: Record<string, Prop> = {
  /** clipped to a ball, in a pot */
  'n:topiary': (c, a) => {
    const y = c.h(a.x, a.z);
    c.g.lathe(W('clay'), a.x, y, a.z, [[0.2, 0], [0.3, 0.34], [0.34, 0.36], [0.34, 0.44], [0.26, 0.44]], 10);
    c.g.lathe(W('bark'), a.x, y + 0.4, a.z, [[0.05, 0], [0.045, 0.6]], 6);
    ball(c, a.x, y + 1.35, a.z, 0.52, 'hedge', a.seed, 0xf89028);
  },
  'n:hedge': (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('hedge', { cut: true });
    c.g.box(W('n:hedgetop'), a.x, y, a.z, 0.86, 0.66, 0.6, { shade: 0.62 });
    for (let k = 0; k < 14; k++) card(c.g, m, a.x + (hash2(k, a.seed, 1) - 0.5) * 0.8, y + 0.2 + hash2(k, a.seed, 2) * 0.52, a.z + 0.3 + hash2(k, a.seed, 4) * 0.04, 0.36, hash2(k, a.seed, 3) * 6, 0.2, [0, 0.5, 0.8], 0.9);
    for (let k = 0; k < 8; k++) card(c.g, m, a.x + (hash2(k, a.seed, 5) - 0.5) * 0.8, y + 0.68, a.z + (hash2(k, a.seed, 6) - 0.5) * 0.5, 0.4, hash2(k, a.seed, 7) * 6, 1.1, [0, 1, 0.3], 1.05);
  },
  /** spikes of melted sand */
  'n:spikes': (c, a) => {
    const y = c.h(a.x, a.z);
    const m = mat('glass', { gloss: true, fade: true, color: 0xb8e8e4 });
    for (let k = 0; k < 6; k++) {
      const an = hash2(k, a.seed, 1) * 6.28;
      const h = 0.6 + hash2(k, a.seed, 2) * (k ? 0.9 : 1.7);
      c.g.push(a.x + Math.cos(an) * 0.24, y - 0.05, a.z + Math.sin(an) * 0.16, an, 1, 0, -Math.cos(an) * 0.22);
      c.g.lathe(m, 0, 0, 0, [[0.13, 0], [0.16, h * 0.25], [0, h]], 5, { shade: 0.95 });
      c.g.pop();
    }
    c.glow(a.x, y + 0.7, a.z + 0.2, 1.6, 0x90f0e8, 0.12);
  },
  'n:saltbush': (c, a) => {
    const y = c.h(a.x, a.z);
    for (let k = 0; k < 11; k++) {
      const an = (k / 11) * 6.28;
      limb(c.g, W('barkPale'), [a.x, y, a.z], [a.x + Math.cos(an) * 0.34, y + 0.35 + hash2(k, a.seed, 1) * 0.35, a.z + Math.sin(an) * 0.22], 0.025, 0.01, 3);
    }
    ball(c, a.x, y + 0.34, a.z, 0.34, 'leafMoor', a.seed);
  },
  /** grass taller than anyone */
  'n:tallgrass': (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('n:tuftHay', { cut: true, wind: 'tuft' });
    for (let k = 0; k < 7; k++) {
      const x = a.x + (hash2(k, a.seed, 1) - 0.5) * 0.8;
      const z = a.z + (hash2(k, a.seed, 2) - 0.5) * 0.6;
      const h = 0.9 + hash2(k, a.seed, 3) * 0.7;
      const i = Math.floor(hash2(k, a.seed, 4) * 8);
      const s = m && 0.42;
      c.g.quad(m, [x - s, y + h, z - 0.1], [x + s, y + h, z - 0.1], [x + s, y, z], [x - s, y, z], { uv: [i * 0.75, 0, 0.75, 0.75], n: [0, 0.8, 0.5], shade: (_x, yy) => 0.55 + ((yy - y) / h) * 0.5 });
    }
  },
  /** a mast with its sail furled */
  'n:mast': (c, a) => {
    const y = c.h(a.x, a.z);
    c.g.lathe(W('lumber'), a.x, y, a.z, [[0.24, 0], [0.2, 0.3], [0.17, 0.3], [0.13, 6]], 9);
    c.g.lathe(W('metal'), a.x, y + 0.5, a.z, [[0.2, 0], [0.2, 0.1]], 9);
    c.g.box(W('timberH'), a.x, y + 3.2, a.z + 0.16, 4.4, 0.13, 0.13);
    for (let k = -5; k <= 5; k++) {
      c.g.push(a.x + k * 0.38 - 0.2, y + 3.12, a.z + 0.2, 0, 1, 0, -Math.PI / 2);
      c.g.lathe(W('linen'), 0, 0, 0, [[0.13, 0], [0.2, 0.18], [0.13, 0.36]], 7);
      c.g.pop();
    }
    for (const s of [-1, 1]) limb(c.g, W('leather'), [a.x + s * 0.1, y + 5.4, a.z], [a.x + s * 2.4, y, a.z + 0.3], 0.018, 0.018, 3);
  },
  /** resin, run down and set with the light still in it */
  'n:amber': (c, a) => {
    const y = c.h(a.x, a.z);
    const m = mat('glass', { gloss: true, fade: true, color: 0xffb040, emissive: 0x8a4408 });
    for (const [dx, dz, r, h] of [[0, 0, 0.27, 0.95], [-0.26, 0.08, 0.17, 0.5], [0.25, 0.1, 0.2, 0.62]]) c.g.lathe(m, a.x + dx, y, a.z + dz, [[r * 1.15, 0], [r, h * 0.3], [r * 0.85, h * 0.7], [r * 0.4, h * 0.95], [0, h]], 8);
    c.glow(a.x, y + 0.6, a.z, 3.4, 0xffa838, 0.4);
    c.emit({ x: a.x, y: y + 0.9, z: a.z + 0.3, color: 0xffb050, power: 15, range: 10, flicker: 0.06 });
  },
  /** a tuft-capped mushroom, waist high */
  'n:shroom': (c, a) => {
    const y = c.h(a.x, a.z);
    [[-0.22, 0.4, 0.2], [0.14, 0.7, 0.3], [0.32, 0.32, 0.16]].forEach(([dx, h, r], k) => {
      c.g.lathe(W('barkPale'), a.x + dx, y, a.z + k * 0.08, [[r * 0.3, 0], [r * 0.22, h]], 6);
      c.g.lathe(mat('flat', { color: 0x2a7a80, emissive: 0x2a8a90, fade: true }), a.x + dx, y + h, a.z + k * 0.08, [[r, 0], [r * 0.8, r * 0.5], [0, r * 0.8]], 9);
    });
    c.glow(a.x, y + 0.7, a.z + 0.2, 1.8, 0x60f0e0, 0.3);
  },
};
Object.assign(PROPS, props);
