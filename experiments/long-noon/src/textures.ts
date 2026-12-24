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

// ------------------------------------------------------------------ the back of the world, and the Moon
definePix('n:heath', () => grassy([0x26383a, 0x324a48, 0x405c56, 0x507068, 0x648678], [0x507068, 0x7a9a88, 0x9ab4a0, 0x6a6a8a], 281, 7000));
definePix('n:heath2', () => grassy([0x2c3a3e, 0x3a4c50, 0x4a5e5e, 0x607670], [0x7a8a90, 0x8a7a9a, 0xa8b0b0], 282, 8000));
definePix('n:nightsand', () => sandy([0x5e6478, 0x747a8c, 0x8a90a0, 0xa2a6b2, 0xbcbec6], 283, 0.4));
definePix('n:coaltrail', () => dirt([0x4a4650, 0x5c5862, 0x706a72, 0x847e84, 0x9a9498], [0xb4aeb0, 0x403c48], 284, 0.2));
definePix('n:tarwash', () => plaster([0x3a4458, 0x485468, 0x58667a, 0x687890, 0x7c8ca4], 285));
definePix('n:roofSlate', () => shingles([0x181c2c, 0x262c40, 0x363e56, 0x48526c, 0x5c6884, 0x788498], 286));
definePix('n:tuftHeath', () => tufts(24, 8, [0x2c443c, 0x3e5a4c, 0x54745e, 0x6e9076, 0x94b094], 287, [[0xc8c0f0, 0xffffff, 0x54508a], [0x8a7ac8, 0xb8a8f0, 0x3a3060]]));
definePix('n:tiderock', () => rocky([0x12282e, 0x1c3a40, 0x2a5054, 0x3c6a6a, 0x588a84, 0x88b4a6], 288, 2.4, 6));
definePix('n:tidefloor', () => {
  // wet slabs, with weed in the joints
  const p = blocks([0x223e42, 0x34565a, 0x446c6e, 0x568282, 0x6c9a96, 0x90b8ae], 289, 64, 64, 1.3);
  for (let i = 0; i < p.height.length; i++) if (p.height[i] < 0.2) for (let k = 0; k < 3; k++) p.rgb[i * 3 + k] *= [0.6, 1, 0.7][k];
  return p;
});
/** powder, and the rings where things have landed in it */
definePix('n:moondust', () => paint(256, 256, 1.5, (x, y) => {
  let v = 0.55 + (fbm(x / 32, y / 32, 4, 290, 8) - 0.5) * 0.5;
  for (let i = 0; i < 26; i++) {
    const r = 5 + hash2(i, 3, 291) ** 2 * 24;
    const dx = Math.abs(((x - hash2(i, 1, 291) * 256 + 384) % 256) - 128);
    const dy = Math.abs(((y - hash2(i, 2, 291) * 256 + 384) % 256) - 128);
    const d = Math.hypot(dx, dy) / r;
    if (d < 0.8) v -= 0.2 * (1 - d * 0.5);
    else if (d < 1.12) v += 0.22;
  }
  return [pick([0x7c80a4, 0x989cbc, 0xb2b6d0, 0xcccfe2, 0xe4e6f2, 0xfbfbff], v, x, y), v];
}));
definePix('n:moonrock', () => rocky([0x6c7098, 0x8a8eb2, 0xa8acca, 0xc6cae0, 0xe2e4f2, 0xffffff], 292, 2.2, 6));
hard('n:starry', () => paint(256, 256, 0, (x, y) => {
  const r = hash2(x, y, 293);
  if (r > 0.9965) return [r > 0.9988 ? 0xffffff : 0xffe8b0, 0];
  const n = fbm(x / 64, y / 64, 4, 294, 4);
  return [r > 0.991 ? 0x8890e0 : pick([0x04040e, 0x080a1c, 0x10122c, 0x1a1a40, 0x2a2456], n * 1.15 - 0.15, x, y), 0];
}));
hard('n:moonbeam', () => paint(256, 256, 0.2, (x, y) => {
  const v = fbm(x / 4, y / 64, 3, 295, 64);
  return [pick([0x8898f0, 0xa8b8ff, 0xc8d4ff, 0xe8eeff, 0xffffff], v * 1.2, x, y), v];
}));

// ------------------------------------------------------------------ the Noon Palace, and Meridian House
hard('n:inlay', () => carpet([0xd8c69c, 0xe8dab4, 0xf4eacc, 0xfcf6e0], [0xc08a28, 0xdcaa40, 0xf4cc68], 261));
hard('n:goldtile', () => blocks([0x8a5c1c, 0xb07c28, 0xcc9836, 0xe2b44c, 0xf2ce6e, 0xfce69c], 262, 32, 32, 1));
hard('n:palacetop', () => blocks([0x9c8450, 0xbca468, 0xd0b87c, 0xdec890, 0xead8a8, 0xf6eac8], 264, 32, 32, 0.7));
hard('n:palace', () => blocks([0xa88644, 0xd4bc84, 0xe4d2a2, 0xf0e4c0, 0xfaf2d8, 0xffffff], 263, 64, 64, 1.2));

// ------------------------------------------------------------------ the top of the sky
/** the world, from as high up as there is: blue, then haze, then very small fields and a coast */
hard('n:below', () => paint(512, 512, 0, (x, y) => {
  const land = fbm(x / 64, y / 64, 5, 296, 8);
  const haze = fbm(x / 48, y / 26, 4, 297, 10.66);
  if (haze > 0.62) return [pick([0xa8cce8, 0xc4def0, 0xdcecf6], (haze - 0.62) * 4, x, y), 0];
  if (land > 0.56) return [pick([0x8cb8a8, 0x98c0a0, 0xa8c89c, 0xb4cc9c], fbm(x / 8, y / 8, 2, 298, 64), x, y), 0];
  return [land > 0.54 ? 0xc0d8d0 : pick([0x5a9cd4, 0x68a8dc, 0x78b4e2, 0x88bee6], land * 1.3 + haze * 0.3, x, y), 0];
}));
definePix('n:cloud', () => paint(256, 256, 0.8, (x, y) => {
  const v = fbm(x / 32, y / 32, 4, 299, 8);
  return [pick([0xb4bcd8, 0xc6cce2, 0xd8dcec, 0xe6e8f2, 0xf2f2f6, 0xfcfaf6], v * 1.3 - 0.08, x, y), v];
}));
definePix('n:cloud2', () => paint(256, 256, 0.9, (x, y) => {
  const v = fbm(x / 24, y / 24, 4, 300, 10.66);
  return [pick([0xa4aed0, 0xb8c0dc, 0xccd2e6, 0xdee2f0, 0xf0f0f6], v * 1.25 - 0.08, x, y), v];
}));
definePix('n:cloudpath', () => paint(256, 256, 0.6, (x, y) => {
  // trodden flat, by people looking for their hats
  const v = fbm(x / 32, y / 16, 4, 301, 16);
  return [pick([0xd0b48c, 0xdcc49c, 0xe8d4b0, 0xf0e2c6, 0xf8eedc], v * 1.2, x, y), v];
}));
/** a roof of umbrellas: ribs, and a new color every panel */
hard('n:brollyroof', () => paint(128, 128, 1.2, (x, y) => {
  const c = Math.floor(x / 32) + Math.floor(y / 32) * 3;
  const u = (x % 32) / 32;
  const sag = 0.35 + Math.sin(u * Math.PI) * 0.5 - ((y % 32) / 32) * 0.22;
  if (x % 32 < 1 || y % 32 < 1) return [0x4a3c48, 1];
  const ramps = [[0x8a2c34, 0xc04848, 0xe07068], [0x2c5a8a, 0x4484b8, 0x74b0d8], [0xa87420, 0xdca83c, 0xf4d070], [0x3a7048, 0x58a064, 0x8cc88c], [0x6a4484, 0x9468b0, 0xbc98d4], [0xb0a48c, 0xdcd4c0, 0xf8f4e8]];
  return [pick(ramps[c % 6], sag, x, y), sag];
}));

// ------------------------------------------------------------------ the way down
definePix('n:latemeadow', () => grassy([0x4a5420, 0x66682a, 0x847c34, 0xa09040, 0xb8a44e, 0xccb860], [0x7a7a30, 0xc0a848, 0xe8c870, 0x9a8a3c, 0xb87a48], 311, 7500));
definePix('n:sunroad', () => paint(256, 256, 0.7, (x, y) => {
  // worn quite smooth, and it never altogether goes out
  const v = fbm(x / 64, y / 12, 4, 312, 4);
  return [pick([0xb87a34, 0xcc9040, 0xdca650, 0xecbe68, 0xf8d88c, 0xfff0b8], v * 1.25 - 0.05, x, y), v];
}));
definePix('n:goldsand', () => sandy([0xb88a58, 0xcca06a, 0xdcb47c, 0xe8c890, 0xf4dcac], 313, 0.4));
definePix('n:plumwash', () => plaster([0x6a5470, 0x7c6482, 0x8e7494, 0xa088a4, 0xb49cb4], 314));
const DYES = [[0xe8a030, 0xf8c860], [0xd85038, 0xf08058], [0x8a48a8, 0xb878d0]];
/** boards that have had a hundred years of evenings spilled on them */
hard('n:stainfloor', () => {
  const p = planks([0x4a3a38, 0x64504a, 0x7c665c, 0x94806e, 0xac9a84], 315, 32, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const v = fbm(x / 32, y / 32, 3, 316, 8);
    if (v < 0.58) continue;
    const c = DYES[Math.floor(fbm(x / 64, y / 64, 2, 317, 4) * 6) % 3][v > 0.66 ? 1 : 0];
    const i = (y * 256 + x) * 3;
    for (let k = 0; k < 3; k++) p.rgb[i + k] = p.rgb[i + k] * 0.42 + ((c >> (16 - k * 8)) & 255) * 0.58;
  }
  return p;
});
hard('n:stainwall', () => blocks([0x3c2c34, 0x5a4248, 0x74585a, 0x8c7068, 0xa88c7c, 0xc4aa94], 318, 64, 32, 1.4));
hard('n:dyelake', () => paint(256, 256, 0.2, (x, y) => {
  const v = fbm(x / 64, y / 32, 4, 319, 4);
  const band = Math.abs(((v * 6) % 2) - 1);
  return [pick([0x32123c, 0x4c1c4a, 0x702a50, 0x983c4c, 0xc05840, 0xdc8840], v * 1.3 - 0.2 + band * 0.12, x, y), 0];
}));
hard('n:dye', () => paint(256, 256, 0.6, (x, y) => {
  const v = fbm(x / 16, y / 64, 4, 320, 16);
  return [pick([0xb83c30, 0xd85838, 0xf07c40, 0xf8a850, 0xffd880], v * 1.3 - 0.08, x, y), v];
}));
hard('n:sunboards', () => planks([0x5a3c28, 0x78543a, 0x946c4a, 0xac845e, 0xc49c74], 321, 32, 128));
hard('n:sunpapertop', () => paint(64, 64, 0, () => [0x3a2a3c, 0]));
/** wallpaper with little suns on */
hard('n:sunpaper', () => paint(64, 64, 0.2, (x, y) => {
  if (y > 54) return [y < 57 ? 0xf0d8a8 : 0x8a5c40, 0.4];
  for (const [a, b] of [[16, 13], [48, 40]]) {
    const d = Math.hypot(x - a, y - b);
    if (d < 5) return [d < 3.4 ? 0xffe890 : 0xf0b848, 0.3];
    if (d < 9 && Math.abs(((Math.atan2(y - b, x - a) / 0.7854 + 8.5) % 1) - 0.5) < 0.18) return [0xe0a840, 0.2];
  }
  return [x % 32 < 16 ? 0xb8788c : 0xac6c82, 0];
}));
hard('n:suncarpet', () => carpet([0x8a2c3c, 0xa03848, 0xb84858, 0xcc5c68], [0xd89838, 0xf0b848, 0xffe088], 322));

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
/** A lump of cloud. */
export function puff(c: Pick<Ctx3, 'g'>, x: number, y: number, z: number, r: number, dark = false) {
  const p: [number, number][] = [];
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI; p.push([Math.sin(a) * r, -Math.cos(a) * r * 0.78]); }
  c.g.lathe(mat(dark ? 'n:cloud2' : 'n:cloud'), x, y, z, p, 12);
}

/** Which way things blow. */
const WIND: Record<string, [number, number]> = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };
const KITES = [0xe04840, 0xf0b030, 0x40a0d0, 0x60b060, 0xc060b0];

/** A kite on a post, pulling. */
function kite(c: Ctx3, a: At, to: string) {
  const y = c.h(a.x, a.z);
  const [dx, dz] = WIND[to];
  const cloth = mat('linen', { color: KITES[Math.floor(hash2(a.tx, a.ty, 5) * 5)] });
  const pale = mat('linen', { color: 0xfff4dc });
  c.g.lathe(W('lumber'), a.x, y, a.z, [[0.11, 0], [0.08, 0.1], [0.07, 0.95], [0.12, 1], [0, 1.06]], 8);
  c.g.lathe(W('linen'), a.x, y + 0.7, a.z, [[0.1, 0], [0.14, 0.07], [0.1, 0.14]], 8);
  const [kx, ky, kz] = [a.x + dx * 1.15, y + 2.15 + (dz < 0 ? 0.35 : 0), a.z + dz * 0.95];
  limb(c.g, W('linen'), [a.x, y + 0.8, a.z], [kx, ky, kz], 0.016, 0.016, 3);
  // the diamond, tipped the way that it is going
  const [t, l, r, b]: V3[] = [[kx + dx * 0.42, ky + 0.5, kz + dz * 0.42], [kx - 0.42 * (dz ? 1 : 0.55), ky + 0.08, kz + (dx ? 0.36 : 0.05)], [kx + 0.42 * (dz ? 1 : 0.55), ky + 0.08, kz - (dx ? 0.36 : -0.05)], [kx - dx * 0.5, ky - 0.5, kz - dz * 0.3]];
  c.g.quad(cloth, t, r, b, l, { n: [0, 0.5, 0.8] });
  c.g.quad(cloth, l, b, r, t, { n: [0, 0.5, -0.8] });
  limb(c.g, W('lumberH'), t, b, 0.022, 0.022, 4);
  limb(c.g, W('lumberH'), l, r, 0.022, 0.022, 4);
  // its tail streams out behind
  let from: V3 = b;
  for (let k = 1; k <= 5; k++) {
    const next: V3 = [b[0] - dx * 0.05 * k + Math.sin(k * 1.9) * 0.09, b[1] - k * 0.16, b[2] - dz * 0.04 * k + 0.02];
    limb(c.g, W('linen'), from, next, 0.012, 0.012, 3);
    c.g.box(k % 2 ? pale : cloth, next[0], next[1], next[2], 0.17, 0.05, 0.05);
    from = next;
  }
}

/** A weather vane on a turntable, with a brass wheel to swing it round by. */
function vane(c: Ctx3, a: At, to: string) {
  const y = c.h(a.x, a.z);
  const [dx, dz] = WIND[to];
  const iron = W('metal', { color: 0x5a6480 });
  const brass = W('metal', { color: 0xf0bc48 });
  c.g.lathe(W('n:marble'), a.x, y, a.z, [[0.42, 0], [0.42, 0.16], [0.34, 0.2]], 12);
  c.g.lathe(iron, a.x, y + 0.18, a.z, [[0.1, 0], [0.05, 0.14], [0.045, 1.75], [0, 1.8]], 8);
  c.g.lathe(brass, a.x, y + 0.72, a.z, [[0.3, 0], [0.36, 0.03], [0.3, 0.08], [0.24, 0.04], [0.3, 0]], 14);
  for (let k = 0; k < 3; k++) limb(c.g, brass, [a.x - Math.cos(k * 1.047) * 0.3, y + 0.76, a.z - Math.sin(k * 1.047) * 0.3], [a.x + Math.cos(k * 1.047) * 0.3, y + 0.76, a.z + Math.sin(k * 1.047) * 0.3], 0.02, 0.02, 4);
  const at = (d: number, s: number, up = 0): V3 => [a.x + dx * d - dz * s, y + 1.72 + up, a.z + dz * d + dx * s];
  limb(c.g, brass, at(-0.6, 0), at(0.66, 0), 0.035, 0.035, 6);
  // the head lies flat, to be read from above; the tail stands up as well
  c.g.quad(brass, at(0.95, 0, 0.03), at(0.5, 0.26, 0.03), at(0.6, 0, 0.03), at(0.5, -0.26, 0.03), { n: [0, 1, 0.2] });
  c.g.quad(brass, at(-0.32, 0, 0.03), at(-0.48, 0.2, 0.03), at(-0.8, 0.2, 0.03), at(-0.64, 0, 0.03), { n: [0, 1, 0.2] });
  c.g.quad(brass, at(-0.32, 0, 0.03), at(-0.64, 0, 0.03), at(-0.8, -0.2, 0.03), at(-0.48, -0.2, 0.03), { n: [0, 1, 0.2] });
  c.glow(a.x, y + 1.7, a.z + 0.2, 1.8, 0xffe8a0, 0.22);
}

type Prop = (c: Ctx3, a: At) => void;
function shoreLamp(c: Ctx3, a: At, lit: boolean) {
  const y = c.h(a.x, a.z);
  const iron = W('metal', { color: 0x4a5068 });
  c.g.lathe(W('stone'), a.x, y, a.z, [[0.34, 0], [0.3, 0.2], [0.2, 0.22]], 10);
  c.g.lathe(iron, a.x, y + 0.2, a.z, [[0.09, 0], [0.06, 0.2], [0.05, 1.5], [0.2, 1.56], [0.2, 1.62]], 8);
  c.g.lathe(mat('flat', { color: lit ? 0xffd070 : 0x3a4058, emissive: lit ? 0xffb040 : 0 }), a.x, y + 1.82, a.z, [[0.15, 0], [0.18, 0.2], [0.13, 0.36]], 8);
  c.g.lathe(iron, a.x, y + 2.18, a.z, [[0.24, 0], [0.12, 0.14], [0.03, 0.2], [0, 0.32]], 8);
  if (!lit) return;
  c.glow(a.x, y + 2, a.z + 0.1, 3.4, 0xffb050, 0.6);
  c.emit({ x: a.x, y: y + 2, z: a.z + 0.3, color: 0xffb050, power: 18, range: 11, flicker: 0.1 });
}
function turner(c: Ctx3, a: At, way: 1 | -1) {
  const y = c.h(a.x, a.z);
  const gilt = W('metal', { color: 0xe8b840 });
  c.g.lathe(W('metal', { color: 0x5a6a80 }), a.x, y, a.z, [[0.46, 0], [0.46, 0.1], [0.36, 0.14], [0.1, 0.16], [0.08, 0.3], [0, 0.3]], 16);
  c.g.push(a.x, y + 0.26, a.z, (way * Math.PI) / 4);
  c.g.box(gilt, 0, 0, 0, 1.06, 0.92, 0.1);
  c.g.box(mat('flat', { color: 0xe8fbff, emissive: 0x5a98a8 }), 0, 0.07, 0, 0.92, 0.78, 0.13);
  c.g.pop();
  c.glow(a.x, y + 0.75, a.z + 0.2, 1.5, 0xd0f4ff, 0.3);
}
function chime(c: Ctx3, a: At, on: boolean) {
  const y = c.h(a.x, a.z);
  for (const s of [-1, 1]) c.g.box(W('timber'), a.x + s * 0.4, y, a.z, 0.1, 1.5, 0.1);
  c.g.box(W('timberH'), a.x, y + 1.44, a.z, 1, 0.1, 0.12);
  c.g.lathe(mat('flat', { color: on ? 0xd8fff4 : 0x6aa8b0, emissive: on ? 0x58e0d0 : 0x10343c }), a.x, y + 0.6, a.z + 0.02, [[0.32, 0], [0.26, 0.16], [0.2, 0.5], [0.08, 0.7], [0.04, 0.86], [0, 0.86]], 14);
  c.glow(a.x, y + 0.9, a.z + 0.2, on ? 2.6 : 1.1, 0x80f0e0, on ? 0.55 : 0.2);
}
function comb(c: Ctx3, a: At, on: boolean) {
  const y = c.h(a.x, a.z);
  c.g.lathe(W('flat', { color: 0xb87828 }), a.x, y, a.z, [[0.5, 0], [0.5, 0.42], [0.38, 0.46], [0.38, 0.34]], 6);
  c.g.lathe(mat('flat', { color: on ? 0xfff0a0 : 0x4a2c10, emissive: on ? 0xffa820 : 0x000000 }), a.x, y + 0.2, a.z, [[0.38, 0], [0.38, on ? 0.24 : 0.1], [0, on ? 0.34 : 0.1]], 6);
  if (on) c.glow(a.x, y + 0.6, a.z + 0.1, 2.4, 0xffc040, 0.55);
}
function bud(c: Ctx3, a: At, n: number, on: boolean) {
  const y = c.h(a.x, a.z);
  const green = mat('flat', { color: 0x5a8a30 });
  limb(c.g, green, [a.x, y, a.z], [a.x, y + 0.5, a.z], 0.09, 0.06, 7);
  const petal = mat('flat', { color: on ? 0xffb8d0 : 0xb05a80, emissive: on ? 0x902850 : 0x000000 });
  // as many petals as it lets the sap up by, spread when it is open
  for (let i = 0; i < n; i++) {
    const at = (i / n) * Math.PI * 2 + Math.PI / 2;
    const r = on ? 0.36 : 0.2;
    c.g.rock(petal, a.x + Math.cos(at) * r, y + (on ? 0.62 : 0.72), a.z + Math.sin(at) * r, 0.17, on ? 0.08 : 0.26, 0.17, i + 3, 2);
  }
  c.g.rock(mat('flat', { color: 0xffe070, emissive: on ? 0xc08010 : 0x000000 }), a.x, y + 0.62, a.z, 0.13, 0.12, 0.13, 9, 2);
  if (on) c.glow(a.x, y + 0.7, a.z + 0.1, 2, 0xffa0c8, 0.4);
}
/** Notches, to be counted from across a gap: rows of three. */
function post(c: Ctx3, a: At, n: number) {
  const y = c.h(a.x, a.z);
  c.g.box(W('timber'), a.x, y, a.z, 0.8, 1.3, 0.24);
  const cut = mat('flat', { color: 0xfff0a8, emissive: 0xe0a030 });
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 3);
    const wide = Math.min(3, n - row * 3);
    c.g.box(cut, a.x + ((i % 3) - (wide - 1) / 2) * 0.22, y + 1.02 - row * 0.32, a.z + 0.13, 0.13, 0.2, 0.04);
  }
}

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
  /** something solid that is built elsewhere */
  'n:none': () => {},
  /** a folding chair, looking out to sea */
  'n:chair': (c, a) => {
    const y = c.h(a.x, a.z);
    const cloth = mat('linen', { color: [0xd86858, 0x58a0c0, 0xe0b050, 0x78a868][Math.floor(hash2(a.x, a.z, 9) * 4)] });
    for (const s of [-1, 1]) {
      limb(c.g, W('lumber'), [a.x - 0.24, y, a.z + s * 0.24], [a.x + 0.22, y + 0.46, a.z + s * 0.24], 0.028, 0.028, 4);
      limb(c.g, W('lumber'), [a.x + 0.24, y, a.z + s * 0.24], [a.x - 0.34, y + 1, a.z + s * 0.24], 0.028, 0.028, 4);
    }
    c.g.box(cloth, a.x, y + 0.42, a.z, 0.44, 0.05, 0.46);
    c.g.push(a.x - 0.28, y + 0.6, a.z, 0, 1, 0, 0.5);
    c.g.box(cloth, 0, 0, 0, 0.05, 0.4, 0.46);
    c.g.pop();
  },
  /** a shore lamp on an iron post, with nothing in it */
  'n:deadlamp': (c, a) => shoreLamp(c, a, false),
  'n:shorelamp': (c, a) => shoreLamp(c, a, true),
  /** a ladder of rope, going up out of sight */
  'n:ropeladder': (c, a) => {
    const y = c.h(a.x, a.z);
    for (const s of [-1, 1]) limb(c.g, W('linen'), [a.x + s * 0.26, y, a.z + 0.1], [a.x + s * 0.2, y + 5, a.z - 1], 0.035, 0.03, 5);
    for (let k = 0; k < 13; k++) c.g.box(W('lumberH'), a.x, y + 0.24 + k * 0.38, a.z + 0.06 - k * 0.083, 0.56, 0.07, 0.1);
    c.glow(a.x, y + 1.2, a.z + 0.1, 2.4, 0xb8c8ff, 0.35);
  },
  /** a bronze bell as tall as a door, green with it */
  'n:tidebell': (c, a) => {
    const y = c.h(a.x, a.z);
    for (const s of [-1, 1]) c.g.box(W('timber'), a.x + s * 0.46, y, a.z - 0.1, 0.12, 1.75, 0.14);
    c.g.box(W('timberH'), a.x, y + 1.7, a.z - 0.1, 1.2, 0.16, 0.18);
    const m = W('metal', { color: 0x58b898 });
    c.g.lathe(m, a.x, y + 0.36, a.z - 0.1, [[0.42, 0], [0.44, 0.08], [0.34, 0.2], [0.27, 0.6], [0.2, 0.9], [0.1, 1.04], [0, 1.08]], 14);
    c.g.lathe(W('metal', { color: 0xc89a48 }), a.x, y + 0.5, a.z - 0.1, [[0.4, 0], [0.4, 0.06]], 14);
    c.g.lathe(W('metal', { color: 0x6a5a48 }), a.x, y + 0.2, a.z - 0.1, [[0.02, 0], [0.09, 0.06], [0.06, 0.16], [0.02, 0.3]], 8);
    limb(c.g, W('linen'), [a.x + 0.3, y + 1.6, a.z + 0.08], [a.x + 0.34, y + 0.5, a.z + 0.2], 0.022, 0.03, 4);
    c.glow(a.x, y + 0.9, a.z + 0.2, 2, 0x68f0d0, 0.3);
    c.emit({ x: a.x, y: y + 1, z: a.z + 0.5, color: 0x60e8d0, power: 7, range: 6, flicker: 0.04 });
  },
  /** a silver winch with four handles */
  'n:winch': (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('metal', { color: 0xd8dcf4 });
    const brass = W('metal', { color: 0xe8c068 });
    c.g.lathe(W('n:moonrock'), a.x, y, a.z, [[0.42, 0], [0.42, 0.14], [0.34, 0.18]], 12);
    c.g.lathe(m, a.x, y + 0.16, a.z, [[0.2, 0], [0.14, 0.2], [0.16, 0.5], [0.25, 0.56], [0.25, 0.7], [0, 0.72]], 12);
    for (let k = 0; k < 4; k++) {
      const an = k * 1.571 + 0.5;
      limb(c.g, brass, [a.x, y + 0.78, a.z], [a.x + Math.cos(an) * 0.52, y + 0.84, a.z + Math.sin(an) * 0.4], 0.035, 0.03, 6);
      c.g.lathe(brass, a.x + Math.cos(an) * 0.52, y + 0.8, a.z + Math.sin(an) * 0.4, [[0.05, 0], [0.07, 0.06], [0, 0.14]], 7);
    }
    c.glow(a.x, y + 0.9, a.z + 0.2, 2, 0xc0d0ff, 0.35);
    c.emit({ x: a.x, y: y + 1.2, z: a.z + 0.4, color: 0xc0d0ff, power: 8, range: 6, flicker: 0.02 });
  },
  /** the great key: a wheel in the wall, and a brass bow to turn it by */
  'n:gear': (c, a) => {
    const y = c.h(a.x, a.z);
    const brass = W('metal', { color: 0xe0b050 });
    c.g.push(a.x, y + 1.7, a.z - 0.2, 0, 1, Math.PI / 2);
    c.g.lathe(W('metal', { color: 0xc8ccec }), 0, 0, 0, [[0, -0.2], [1.5, -0.2], [1.5, 0.1], [1.2, 0.14], [0.5, 0.14], [0, 0.2]], 20);
    for (let k = 0; k < 14; k++) c.g.box(W('metal', { color: 0xc8ccec }), Math.cos(k * 0.4488) * 1.58, -0.2, Math.sin(k * 0.4488) * 1.58, 0.28, 0.28, 0.28);
    c.g.lathe(brass, 0, 0.1, 0, [[0.2, 0], [0.16, 0.7], [0, 0.72]], 10);
    c.g.pop();
    for (const s of [-1, 1]) {
      c.g.push(a.x + s * 0.42, y + 1.7, a.z + 0.62, 0, 1, Math.PI / 2);
      c.g.lathe(brass, 0, -0.06, 0, [[0.2, 0], [0.4, 0], [0.4, 0.13], [0.2, 0.13], [0.2, 0]], 14);
      c.g.pop();
    }
    c.glow(a.x, y + 1.7, a.z + 0.8, 4, 0xffd890, 0.3);
    c.emit({ x: a.x, y: y + 2, z: a.z + 1.2, color: 0xffe0a0, power: 14, range: 9, flicker: 0.02 });
  },
  ...Object.fromEntries(Object.keys(WIND).flatMap((w) => [[`n:kite${w}`, (c: Ctx3, a: At) => kite(c, a, w)], [`n:vane${w}`, (c: Ctx3, a: At) => vane(c, a, w)]])),
  'n:puff': (c, a) => {
    const y = c.h(a.x, a.z);
    puff(c, a.x - 0.22, y + 0.22, a.z, 0.34, true);
    puff(c, a.x + 0.2, y + 0.26, a.z + 0.06, 0.38);
    puff(c, a.x, y + 0.5, a.z - 0.06, 0.3);
  },
  /** a hat stand that has done very well for itself */
  'n:hattree': (c, a) => {
    const y = c.h(a.x, a.z);
    const wood = W('lumber');
    c.g.lathe(wood, a.x, y, a.z, [[0.3, 0], [0.12, 0.12], [0.075, 0.3], [0.065, 2.3], [0.1, 2.36], [0, 2.46]], 8);
    const HATS = [0x3a3448, 0xd8b868, 0xb84848, 0x4a78a8, 0x5a8a58, 0xf0e8d8, 0x8a5a9a];
    for (let k = 0; k < 8; k++) {
      const an = k * 2.4 + a.seed;
      const h = k === 7 ? 2.42 : 1.05 + k * 0.19;
      const far = k === 7 ? 0 : 0.62 - k * 0.04;
      const [x, z] = [a.x + Math.cos(an) * far, a.z + Math.sin(an) * far * 0.8];
      if (far) limb(c.g, wood, [a.x, y + h - 0.22, a.z], [x, y + h, z], 0.035, 0.025, 4);
      const m = W('linen', { color: HATS[Math.floor(hash2(k, a.seed, 3) * 7)] });
      const tall = 0.14 + hash2(k, a.seed, 4) * 0.24;
      const r = 0.17 + hash2(k, a.seed, 6) * 0.05;
      c.g.lathe(m, x, y + h, z, [[r * 1.9, 0], [r * 1.85, 0.03], [r, 0.05], [r * 0.95, tall], [0, tall + 0.04]], 10);
      c.g.lathe(W('linen', { color: 0x2c2430 }), x, y + h + 0.05, z, [[r * 1.04, 0], [r * 1.02, 0.06]], 10);
    }
  },
  // ---------------------------------------------------------------- the pieces of puzzles (rules/puzzle.ts)
  /** a mirror on a turntable, standing like a / or like a \ as seen from above */
  'n:turnerA': (c, a) => turner(c, a, 1),
  'n:turnerB': (c, a) => turner(c, a, -1),
  /** where a beam comes in: a slit in the wall */
  'n:slit': (c, a) => {
    const lit = mat('flat', { color: 0xfff4c0, emissive: 0xffd870 });
    c.g.box(lit, a.x, 0.1, a.z, 1.06, 0.9, 0.5);
    c.g.box(W('metal', { color: 0xe8b840 }), a.x, 0.04, a.z, 1.1, 0.08, 0.7);
    c.g.box(W('metal', { color: 0xe8b840 }), a.x, 1, a.z, 1.1, 0.1, 0.7);
    c.glow(a.x, 0.6, a.z, 2.6, 0xffe080, 0.6);
  },
  /** a glass bell on a hook */
  'n:chime': (c, a) => chime(c, a, false),
  'n:chimeOn': (c, a) => chime(c, a, true),
  /** a cell of comb, dark or full of light */
  'n:comb': (c, a) => comb(c, a, false),
  'n:combOn': (c, a) => comb(c, a, true),
  ...Object.fromEntries([1, 2, 3, 5].flatMap((n) => [[`n:bud${n}`, (c: Ctx3, a: At) => bud(c, a, n, false)], [`n:bud${n}On`, (c: Ctx3, a: At) => bud(c, a, n, true)]])),
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [`n:post${n}`, (c: Ctx3, a: At) => post(c, a, n)])),
  /** a rope over a pulley */
  'n:rope': (c, a) => {
    const y = c.h(a.x, a.z);
    for (const s of [-1, 1]) c.g.box(W('timber'), a.x + s * 0.34, y, a.z, 0.12, 1.5, 0.12);
    c.g.box(W('timberH'), a.x, y + 1.42, a.z, 0.9, 0.12, 0.16);
    limb(c.g, W('linen', { color: 0xe8c880 }), [a.x + 0.05, y + 1.44, a.z + 0.1], [a.x + 0.08, y + 0.4, a.z + 0.16], 0.05, 0.05, 6);
    c.g.lathe(W('linen', { color: 0xd84838 }), a.x + 0.08, y + 0.22, a.z + 0.16, [[0.06, 0], [0.13, 0.1], [0.05, 0.24]], 8);
  },
  /** a stone with something written on it */
  'n:tablet': (c, a) => {
    const y = c.h(a.x, a.z);
    c.g.box(W('n:limewash', { color: 0xd8d0b8 }), a.x, y, a.z, 0.74, 0.92, 0.24);
    for (let i = 0; i < 4; i++) c.g.box(mat('flat', { color: 0x4a4038 }), a.x - (i % 2) * 0.05, y + 0.72 - i * 0.15, a.z + 0.13, 0.5 - (i % 2) * 0.1, 0.05, 0.02);
  },
  /** a gong in a gilt frame */
  'n:gong': (c, a) => {
    const y = c.h(a.x, a.z);
    const gilt = W('metal', { color: 0xf0c050 });
    for (const s of [-1, 1]) c.g.lathe(gilt, a.x + s * 0.5, y, a.z, [[0.16, 0], [0.08, 0.1], [0.05, 0.2], [0.05, 1.75], [0.1, 1.8], [0, 1.95]], 8);
    c.g.box(gilt, a.x, y + 1.66, a.z, 1.1, 0.09, 0.09);
    for (const s of [-1, 1]) limb(c.g, W('linen', { color: 0xb03040 }), [a.x + s * 0.24, y + 1.68, a.z], [a.x + s * 0.2, y + 1.3, a.z + 0.04], 0.018, 0.018, 4);
    c.g.push(a.x, y + 0.92, a.z + 0.04, 0, 1, Math.PI / 2);
    c.g.lathe(W('metal', { color: 0xd89838 }), 0, 0, 0, [[0.46, -0.05], [0.47, 0.03], [0.38, 0.06], [0.16, 0.06], [0.12, 0.12], [0, 0.14]], 20);
    c.g.pop();
    c.g.lathe(W('linen', { color: 0xb03040 }), a.x + 0.66, y + 0.6, a.z + 0.16, [[0.03, 0], [0.03, 0.4], [0.1, 0.44], [0.1, 0.58], [0, 0.62]], 8);
    c.glow(a.x, y + 0.95, a.z + 0.25, 2, 0xffe090, 0.3);
  },
  /** a gentleman of the court, as seen by somebody who has only ever looked down on him: the hat is faultless */
  'n:courtier': (c, a) => {
    const y = c.h(a.x, a.z);
    const v = Math.floor(hash2(a.tx, a.ty, 4) * 3);
    const coat = W('linen', { color: [0xc03848, 0x3458a8, 0x7a3c90][v] });
    const gilt = W('metal', { color: 0xf4c850 });
    c.g.lathe(coat, a.x, y, a.z, [[0.38, 0], [0.34, 0.3], [0.22, 0.72], [0.27, 1.02], [0.2, 1.16], [0.1, 1.2]], 12);
    c.g.lathe(gilt, a.x, y, a.z, [[0.4, 0], [0.39, 0.07]], 12);
    c.g.lathe(gilt, a.x, y + 0.72, a.z, [[0.24, 0], [0.24, 0.07]], 12);
    c.g.lathe(W('linen'), a.x, y + 1.14, a.z, [[0.1, 0], [0.27, 0.05], [0.24, 0.11], [0.08, 0.12]], 12);
    for (const s of [-1, 1]) limb(c.g, coat, [a.x + s * 0.24, y + 1.06, a.z], [a.x + s * 0.12, y + 0.8, a.z + 0.3], 0.085, 0.07, 6);
    // and then nothing, and then the hat
    c.g.lathe(coat, a.x, y + 1.5, a.z, [[0.5, 0.02], [0.52, 0.06], [0.24, 0.09], [0.22, 0.3], [0, 0.34]], 14);
    c.g.lathe(gilt, a.x, y + 1.59, a.z, [[0.25, 0], [0.24, 0.08]], 14);
    limb(c.g, W('linen'), [a.x + 0.2, y + 1.66, a.z], [a.x + 0.5, y + 2.1, a.z - 0.1], 0.07, 0.02, 5);
  },
  /** the top of a table, with the tops of things on it, and nothing whatever underneath */
  'n:tabletop': (c, a) => {
    const y = c.h(a.x, a.z);
    c.g.box(W('linen'), a.x, y + 0.7, a.z, 1, 0.05, 0.9);
    c.g.box(W('metal', { color: 0xf0c050 }), a.x, y + 0.66, a.z, 1.02, 0.04, 0.92);
    c.g.lathe(W('metal', { color: 0xf0c050 }), a.x - 0.2, y + 0.75, a.z + 0.1, [[0.2, 0], [0.24, 0.03], [0, 0.04]], 12);
    c.g.lathe(mat('flat', { color: 0xc88038 }), a.x - 0.2, y + 0.78, a.z + 0.1, [[0.16, 0], [0.12, 0.08], [0, 0.11]], 8);
    c.g.lathe(mat('flat', { color: 0xd04838 }), a.x + 0.28, y + 0.75, a.z - 0.1, [[0.1, 0], [0.08, 0.07], [0, 0.09]], 8);
  },
  /** a brass wheel on a pipe: whoever turns it had better stand back */
  'n:valve': (c, a) => {
    const y = c.h(a.x, a.z);
    const iron = W('metal', { color: 0x8a5a48 });
    const brass = W('metal', { color: 0xf0b848 });
    c.g.lathe(iron, a.x, y, a.z, [[0.32, 0], [0.32, 0.1], [0.17, 0.14], [0.17, 0.62], [0.24, 0.66], [0.24, 0.8], [0.12, 0.84], [0.06, 1.12]], 12);
    c.g.push(a.x, y + 1.1, a.z + 0.1, 0, 1, Math.PI / 2.6);
    c.g.lathe(brass, 0, 0, 0, [[0.34, 0], [0.42, 0.04], [0.34, 0.1], [0.28, 0.05], [0.34, 0]], 16);
    for (let k = 0; k < 3; k++) limb(c.g, brass, [Math.cos(k * 1.047) * -0.32, 0.05, Math.sin(k * 1.047) * -0.32], [Math.cos(k * 1.047) * 0.32, 0.05, Math.sin(k * 1.047) * 0.32], 0.035, 0.035, 5);
    c.g.pop();
    c.glow(a.x, y + 1.1, a.z + 0.2, 2, 0xffc070, 0.3);
    c.emit({ x: a.x, y: y + 1.3, z: a.z + 0.5, color: 0xffb060, power: 8, range: 6, flicker: 0.03 });
  },
  /** the main one, that feeds the sky */
  'n:mainvalve': (c, a) => {
    const y = c.h(a.x, a.z);
    const iron = W('metal', { color: 0x8a5a48 });
    c.g.lathe(iron, a.x, y, a.z, [[0.62, 0], [0.62, 0.3], [0.44, 0.36], [0.44, 5.5]], 14);
    for (const h of [1.1, 2.6, 4]) c.g.lathe(W('metal', { color: 0xf0b848 }), a.x, y + h, a.z, [[0.46, 0], [0.56, 0.04], [0.56, 0.2], [0.46, 0.24]], 14);
    c.glow(a.x, y + 1.6, a.z + 0.6, 4, 0xff9858, 0.35);
    c.emit({ x: a.x, y: y + 2, z: a.z + 1.2, color: 0xff9858, power: 16, range: 10, flicker: 0.05 });
  },
  /** a vat with an evening in it */
  'n:vat': (c, a) => {
    const y = c.h(a.x, a.z);
    const [d, l] = DYES[Math.floor(hash2(a.tx, a.ty, 7) * 3)];
    c.g.lathe(W('lumber'), a.x, y, a.z, [[0.4, 0], [0.48, 0.7], [0.48, 0.92], [0.4, 0.92], [0.38, 0.8]], 14);
    for (const h of [0.16, 0.66]) c.g.lathe(W('metal'), a.x, y + h, a.z, [[0.43 + h * 0.08, 0], [0.45 + h * 0.08, 0.09]], 14);
    c.g.lathe(mat('flat', { color: d, emissive: d }), a.x, y + 0.82, a.z, [[0.4, 0], [0.2, 0.03], [0, 0.03]], 14);
    c.glow(a.x, y + 1, a.z + 0.1, 1.9, l, 0.35);
  },
  'n:dyebarrel': (c, a) => {
    const y = c.h(a.x, a.z);
    const [d] = DYES[Math.floor(hash2(a.tx, a.ty, 8) * 3)];
    c.g.lathe(W('lumber'), a.x, y, a.z, [[0.26, 0], [0.34, 0.36], [0.27, 0.74], [0, 0.74]], 12);
    c.g.lathe(mat('flat', { color: d }), a.x, y + 0.5, a.z, [[0.322, 0], [0.285, 0.17], [0.272, 0.25], [0, 0.262]], 12);
    for (let k = 0; k < 5; k++) c.g.box(mat('flat', { color: d }), a.x + Math.cos(k * 1.3) * 0.31, y + 0.3 + hash2(k, a.tx, 3) * 0.1, a.z + Math.sin(k * 1.3) * 0.31, 0.07, 0.26, 0.07);
  },
  /** furniture, under a dust sheet: it might be anything */
  'n:sheeted': (c, a) => {
    const y = c.h(a.x, a.z);
    const m = W('linen', { color: 0xe8e0e8 });
    const h = 0.5 + hash2(a.tx, a.ty, 9) * 0.55;
    c.g.box(m, a.x, y + 0.06, a.z - 0.06, 0.78, h, 0.62);
    c.g.lathe(m, a.x + (hash2(a.tx, a.ty, 10) - 0.5) * 0.3, y + h, a.z - 0.06, [[0.3, 0], [0.24, 0.14], [0.1, 0.24], [0, 0.26]], 8);
    for (let k = 0; k < 6; k++) c.g.lathe(m, a.x - 0.36 + k * 0.145, y, a.z + 0.24, [[0.1, 0], [0.07, 0.3], [0.03, h]], 5, { shade: k % 2 ? 0.86 : 1 });
  },
  /** a lamp on a tall stand, with a shade: turn it and it lights another room as well */
  'n:roomlamp': (c, a) => {
    const y = c.h(a.x, a.z);
    const brass = W('metal', { color: 0xe8b850 });
    c.g.lathe(brass, a.x, y, a.z, [[0.26, 0], [0.24, 0.06], [0.05, 0.12], [0.04, 1.3]], 10);
    c.g.lathe(mat('linen', { color: 0xffe0a0, emissive: 0xa86820 }), a.x, y + 1.18, a.z, [[0.36, 0], [0.18, 0.42], [0.16, 0.42]], 12);
    limb(c.g, brass, [a.x + 0.16, y + 1.24, a.z + 0.12], [a.x + 0.17, y + 0.92, a.z + 0.14], 0.012, 0.03, 4);
    c.glow(a.x, y + 1.35, a.z + 0.2, 3, 0xffc870, 0.5);
    c.emit({ x: a.x, y: y + 1.5, z: a.z + 0.4, color: 0xffc070, power: 17, range: 9, flicker: 0.04 });
  },
  /** a doorway with the dark standing in it, shoulder to shoulder */
  'n:darkness': (c, a) => {
    const y = c.h(a.x, a.z);
    const m = mat('flat', { color: 0x07050f });
    c.g.box(m, a.x, y, a.z, 1, 2, 0.9);
    for (let k = 0; k < 4; k++) c.g.lathe(m, a.x - 0.4 + k * 0.27, y, a.z + 0.42 + (k % 2) * 0.06, [[0.2, 0], [0.17, 1.2], [0.1, 1.9], [0, 2.1]], 7);
    if (hash2(a.tx, a.ty, 11) < 0.75) for (const s of [-1, 1]) c.g.box(mat('flat', { color: 0xd8d0ff, emissive: 0x8078c0 }), a.x + s * 0.09, y + 1.05 + hash2(a.tx, a.ty, 12) * 0.5, a.z + 0.62, 0.06, 0.08, 0.03);
  },
  /** a front door, with a mat, and a very great many bottles of milk */
  'n:frontdoor': (c, a) => {
    const y = c.h(a.x, a.z);
    const gilt = W('metal', { color: 0xf0c050 });
    c.g.box(W('n:gilt'), a.x, y, a.z + 0.42, 1.24, 2.2, 0.12);
    c.g.box(W('lumber', { color: 0x9ac0e8 }), a.x, y, a.z + 0.48, 0.94, 2, 0.08);
    c.g.push(a.x, y + 1.42, a.z + 0.54, 0, 1, Math.PI / 2);
    c.g.lathe(gilt, 0, 0, 0, [[0, 0], [0.15, 0], [0.15, 0.04], [0, 0.08]], 12);
    c.g.pop();
    c.g.box(gilt, a.x, y + 0.86, a.z + 0.53, 0.34, 0.09, 0.03);
    c.g.box(W('linen', { color: 0xa87848 }), a.x, y + 0.02, a.z + 0.86, 0.9, 0.05, 0.5);
    for (let k = 0; k < 26; k++) {
      const s = k % 2 ? 1 : -1;
      c.g.lathe(W('linen', { color: 0xfffdf4 }), a.x + s * (0.66 + (k % 5) * 0.17), y, a.z + 0.66 + Math.floor(k / 10) * 0.17, [[0.06, 0], [0.06, 0.18], [0.03, 0.25], [0.035, 0.3], [0, 0.3]], 6);
    }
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
