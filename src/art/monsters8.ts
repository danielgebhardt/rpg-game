/**
 * Chapter 8 monster sprites. Story characters and named bosses each have a shape of their own here, shared
 * with no other monster; only the scarecrow and the dust maid are ordinary foes.
 */
import { PixelCanvas, darken, lighten, mix, rng, shade3, type RGB } from '../engine/pixel';

const INK = 0x16101c;

function glow(p: PixelCanvas, x: number, y: number, c: RGB, w = 2) {
  p.rect(x, y, w, 1, c);
  p.px(x, y, lighten(c, 0.6));
}

/** A candle: wax stub and flame. */
function candle(p: PixelCanvas, x: number, y: number, flame: RGB, h = 5) {
  p.rect(x, y, 2, h, 0xe8e0c8);
  p.ellipse(x + 1, y - 2, 1.4, 2.4, flame);
  p.px(x, y - 2, lighten(flame, 0.7));
}

export const ART8: Record<string, (t: RGB) => PixelCanvas> = {
  // Madam Wray, the housekeeper who never stopped keeping house: high collar, bun, keys, a candelabrum
  wray(t) {
    const p = new PixelCanvas(54, 64);
    p.ellipse(25, 62, 17, 2, 0x100818);
    // bell skirt, trailing away into mist at the hem
    p.poly([[18, 30], [32, 30], [43, 61], [36, 57], [30, 62], [24, 57], [17, 62], [12, 57], [7, 61]], (x, y) => mix(x < 24 ? lighten(t, 0.1) : darken(t, 0.25), 0x8aa0b8, Math.max(0, (y - 48) / 30)));
    // white apron
    p.poly([[21, 31], [29, 31], [32, 54], [18, 54]], (x) => (x < 25 ? 0xd8dce8 : 0xb0b4c8));
    p.line(21, 40, 30, 40, 0x9a9eb4);
    // bodice with a row of jet buttons
    p.poly([[17, 17], [33, 17], [31, 31], [19, 31]], (x) => (x < 23 ? lighten(t, 0.18) : darken(t, 0.2)));
    for (let y = 19; y < 30; y += 3) p.px(25, y, 0x0c0810);
    // puffed sleeves and thin arms
    p.ellipse(15, 20, 4, 4, shade3(t, 0.3, 0.3));
    p.ellipse(35, 20, 4, 4, shade3(darken(t, 0.1), 0.3, 0.3));
    p.line(14, 23, 11, 34, darken(t, 0.15), 3);
    p.line(36, 23, 43, 27, darken(t, 0.25), 3);
    p.rect(9, 34, 4, 3, 0xc8d0dc);
    p.rect(42, 25, 3, 3, 0xc8d0dc);
    // ring of keys
    p.ellipse(11, 40, 3, 3, 0xd0a840);
    p.ellipse(11, 40, 1.7, 1.7, darken(t, 0.3));
    for (const x of [8, 11, 14]) p.line(x, 43, x, 47, 0xe8c860);
    // stern grey face, hair scraped into a bun, high lace collar
    p.rect(22, 15, 7, 3, 0xe0e4ee);
    p.ellipse(25, 10, 5, 6, 0xb8c4d0);
    p.ellipse(25, 5.5, 5.5, 3.5, 0x4a4a5a);
    p.ellipse(25, 1.8, 2.8, 2.2, 0x5a5a6c);
    glow(p, 21, 10, 0x90f0ff);
    glow(p, 26, 10, 0x90f0ff);
    p.rect(23, 14, 4, 1, 0x4a3a4a);
    // the candelabrum she carries, three cold blue flames
    p.line(44, 27, 44, 14, 0xc8a040, 2);
    p.line(39, 16, 49, 16, 0xc8a040, 2);
    candle(p, 38, 11, 0x70c0ff);
    candle(p, 43, 8, 0x70c0ff, 6);
    candle(p, 48, 11, 0x70c0ff);
    p.outline(INK);
    return p;
  },
  // the Painted Duet: Lord Vesper steps out of his frame, all gilt and brushstrokes
  paintedlord(t) {
    const p = new PixelCanvas(42, 60);
    // the gilt frame behind him
    p.rect(3, 0, 36, 52, 0x8a6424);
    p.rect(4, 1, 34, 50, 0xc89838);
    p.rect(7, 4, 28, 44, 0x2a2018);
    for (const [x, y] of [[3, 0], [36, 0], [3, 49], [36, 49]]) p.ellipse(x + 1.5, y + 1.5, 2.5, 2.5, 0xe8c058);
    const r = rng(8);
    for (let i = 0; i < 40; i++) {
      const x = 8 + Math.floor(r() * 24);
      const y = 5 + Math.floor(r() * 40);
      p.rect(x, y, 3, 1, mix(0x3a2c22, t, r() * 0.35));
    }
    // legs step over the sill
    p.rect(15, 42, 5, 15, 0x2a2430);
    p.rect(23, 42, 5, 13, 0x1e1a26);
    p.rect(13, 56, 7, 3, 0x120e16);
    p.rect(23, 54, 7, 3, 0x120e16);
    // frock coat, long tails, gold braid
    p.poly([[12, 18], [30, 18], [34, 46], [26, 44], [21, 36], [16, 44], [8, 46]], (x) => (x < 20 ? lighten(t, 0.15) : darken(t, 0.2)));
    p.poly([[18, 18], [24, 18], [21, 33]], 0xe8e0d0);
    p.line(17, 19, 20, 34, 0xe0b848);
    p.line(25, 19, 22, 34, 0xe0b848);
    p.rect(20, 20, 3, 3, 0xb02838);
    p.line(11, 21, 7, 33, lighten(t, 0.05), 4);
    p.line(31, 21, 35, 30, darken(t, 0.25), 4);
    // cane-sword held out
    p.line(36, 31, 40, 52, 0xd8dde8);
    p.rect(35, 29, 3, 3, 0xe0b848);
    // a handsome face, half the paint run off it
    p.ellipse(21, 11, 5, 6, 0xe8d0b8);
    p.poly([[21, 6], [26, 7], [26, 14], [23, 18]], 0xa89888);
    p.line(24, 14, 24, 21, 0xa89888);
    p.ellipse(21, 6.5, 6, 3, 0x3a2418);
    p.rect(15, 6, 2, 8, 0x3a2418);
    p.rect(18, 10, 2, 1, INK);
    p.px(23, 10, 0xffd860);
    p.rect(18, 14, 5, 1, 0x3a2418);
    p.outline(INK);
    return p;
  },
  // and Lady Vesper, with a fan of palette knives and a dress that drips
  paintedlady(t) {
    const p = new PixelCanvas(44, 60);
    p.ellipse(22, 27, 20, 27, 0x8a6424);
    p.ellipse(22, 27, 19, 26, 0xc89838);
    p.ellipse(22, 27, 16, 23, 0x261c20);
    const r = rng(5);
    for (let i = 0; i < 36; i++) p.rect(9 + Math.floor(r() * 24), 8 + Math.floor(r() * 36), 3, 1, mix(0x33262a, t, r() * 0.35));
    // the wide gown, wet paint running off the hem
    p.poly([[17, 28], [27, 28], [40, 54], [4, 54]], (x) => (x < 20 ? lighten(t, 0.18) : darken(t, 0.12)));
    for (const [x, h] of [[7, 4], [13, 6], [19, 3], [26, 6], [32, 4], [37, 5]]) p.rect(x, 53, 3, h, x < 20 ? lighten(t, 0.1) : darken(t, 0.2));
    for (let i = 0; i < 4; i++) p.line(19 - i * 4, 34 + i * 5, 25 + i * 4, 34 + i * 5, lighten(t, 0.4));
    p.poly([[15, 18], [29, 18], [27, 29], [17, 29]], (x) => (x < 21 ? lighten(t, 0.12) : darken(t, 0.2)));
    p.rect(17, 17, 10, 2, 0xe8d0b8);
    p.px(22, 19, 0xffe080);
    p.line(14, 20, 9, 28, 0xe8d0b8, 2);
    p.line(30, 20, 35, 25, 0xc8b098, 2);
    // the fan of knives
    for (const [x, y] of [[31, 14], [35, 13], [39, 15], [41, 19], [42, 23]]) p.line(36, 25, x, y, 0xd8dde8);
    p.ellipse(36, 25, 1.5, 1.5, 0xe0b848);
    // face, piled hair, one eye painted out
    p.ellipse(22, 11, 4.5, 5.5, 0xf0d8c4);
    p.ellipse(22, 5, 7, 4.5, 0x7a2a2a);
    p.ellipse(22, 1.5, 4, 2.5, 0x8a3434);
    p.rect(16, 6, 2, 9, 0x7a2a2a);
    p.rect(26, 6, 2, 9, 0x5a1c1e);
    p.rect(19, 11, 2, 1, INK);
    p.rect(23, 10, 4, 3, 0x261c20);
    p.line(25, 12, 25, 18, 0x261c20);
    p.rect(21, 14, 3, 1, 0xb02838);
    p.outline(INK);
    return p;
  },
  // the Inkbound Codex: a huge chained book, a mouth of pages, an eye on its spine, ink arms
  codex(t) {
    const p = new PixelCanvas(64, 56);
    p.ellipse(32, 54, 20, 2, 0x100818);
    // arms of ink
    for (const s of [-1, 1]) {
      p.line(32 + s * 20, 34, 32 + s * 29, 26, 0x1a1828, 4);
      p.line(32 + s * 29, 26, 32 + s * 27, 14, 0x1a1828, 3);
      p.line(32 + s * 27, 14, 32 + s * 23, 9, 0x2a2840, 2);
      p.line(32 + s * 27, 14, 32 + s * 30, 8, 0x2a2840, 2);
      p.line(32 + s * 10, 44, 32 + s * 14, 53, 0x1a1828, 4);
    }
    // covers, open like jaws
    p.poly([[31, 42], [6, 36], [9, 5], [31, 13]], (x) => mix(t, darken(t, 0.35), (x - 6) / 30));
    p.poly([[33, 42], [58, 36], [55, 5], [33, 13]], (x) => mix(darken(t, 0.45), t, (x - 33) / 30));
    // pages, stained with the colour of the mood it is in
    p.poly([[31, 40], [10, 34], [12, 9], [31, 16]], (x) => mix(x % 5 === 0 ? 0xc0b490 : 0xe8dcb8, t, 0.5));
    p.poly([[33, 40], [54, 34], [52, 9], [33, 16]], (x) => mix(x % 5 === 0 ? 0xa89c7c : 0xd0c4a0, t, 0.5));
    for (let i = 0; i < 6; i++) {
      p.line(14, 14 + i * 4, 27, 18 + i * 4, 0x4a4058);
      p.line(37, 18 + i * 4, 50, 14 + i * 4, 0x4a4058);
    }
    // teeth of torn paper down the gutter
    for (let i = 0; i < 6; i++) {
      p.poly([[27, 17 + i * 4], [32, 19 + i * 4], [27, 21 + i * 4]], 0xfff8e0);
      p.poly([[37, 17 + i * 4], [32, 19 + i * 4], [37, 21 + i * 4]], 0xf0e8d0);
    }
    p.rect(31, 14, 2, 28, 0x120c1a);
    // two eyes written on the pages
    for (const [x, c] of [[20, 0x60e0ff], [44, 0x60e0ff]] as const) {
      p.ellipse(x, 22, 5, 3.5, 0x1a1428);
      p.ellipse(x, 22, 2.2, 2.6, c);
      p.px(x, 22, INK);
    }
    // broken chain and clasp
    for (let i = 0; i < 6; i++) p.ellipse(8 + i * 3, 40 + (i % 2) * 2, 1.8, 1.4, 0x9a9aa8);
    p.rect(55, 18, 5, 7, 0xc8a040);
    p.px(57, 21, INK);
    p.outline(INK);
    return p;
  },
  // Morvane's Shadow: his outline with nothing inside it but night, and something's teeth in the hem
  morvaneshadow(t) {
    const p = new PixelCanvas(70, 74);
    const deep = 0x0c0614;
    // the great shape rising behind: a wyrm's head and wings, only just there
    for (const s of [-1, 1]) p.poly([[35, 26], [35 + s * 33, 4], [35 + s * 30, 22], [35 + s * 34, 34], [35 + s * 22, 38]], mix(deep, t, 0.45));
    p.ellipse(35, 11, 13, 9, mix(deep, t, 0.55));
    p.poly([[23, 8], [18, -1], [29, 5]], mix(deep, t, 0.7));
    p.poly([[47, 8], [52, -1], [41, 5]], mix(deep, t, 0.7));
    glow(p, 26, 9, 0xb060ff, 4);
    glow(p, 41, 9, 0xb060ff, 4);
    // cloak, tattering into the floor
    p.poly([[35, 22], [51, 40], [62, 72], [54, 67], [47, 73], [40, 67], [33, 73], [26, 67], [18, 73], [8, 71], [19, 40]], (x, y) => mix(mix(t, deep, 0.35), deep, Math.min(1, (y - 20) / 40 + (x > 35 ? 0.2 : 0))));
    // teeth along the hem
    for (let x = 14; x < 56; x += 6) p.poly([[x, 62], [x + 2, 67], [x + 4, 62]], 0x8a70b8);
    // hood and the one human thing left: half a pale face
    p.ellipse(35, 27, 8.5, 9, mix(t, deep, 0.2));
    p.ellipse(35, 29, 5.5, 6.5, deep);
    p.poly([[30, 24], [35, 23], [35, 35], [32, 34]], 0xb8b0d0);
    p.rect(31, 28, 2, 1, 0x5a4a78);
    glow(p, 37, 28, 0xff3070, 3);
    p.rect(32, 32, 3, 1, 0x7a6a90);
    // a keeper's lantern hanging from one hand, a blade of glass in the other
    p.line(22, 41, 13, 50, mix(t, deep, 0.4), 4);
    p.line(12, 50, 12, 54, 0x9a8a4a);
    p.rect(9, 54, 7, 8, 0x6a5a2a);
    p.rect(10, 55, 5, 6, 0x9040e0);
    p.px(12, 58, 0xf0c0ff);
    p.line(48, 41, 56, 46, mix(t, deep, 0.4), 4);
    p.poly([[55, 47], [69, 18], [59, 48]], (x) => (x < 62 ? 0x7a60b0 : 0xc0a8f0));
    for (const [x, y] of [[4, 44], [64, 54], [8, 30], [61, 10], [16, 20]]) p.px(x, y, 0xc080ff);
    p.outline(0x2a1440);
    return p;
  },
  // Briarheart: a rosebush that swallowed a glasshouse stove, a red heart glowing in its ribs of thorn
  briarheart(t) {
    const p = new PixelCanvas(60, 62);
    p.ellipse(30, 60, 24, 2, 0x100818);
    // root legs
    for (const [x0, x1] of [[20, 8], [26, 21], [34, 40], [40, 53]]) {
      p.line(x0, 44, x1, 58, darken(t, 0.45), 4);
      p.px(x1, 59, darken(t, 0.6));
    }
    // whips
    p.line(14, 26, 4, 14, darken(t, 0.2), 3);
    p.line(4, 14, 9, 3, darken(t, 0.1), 2);
    p.line(46, 26, 56, 16, darken(t, 0.3), 3);
    p.line(56, 16, 52, 4, darken(t, 0.2), 2);
    // the bush
    p.ellipse(30, 31, 19, 17, shade3(t, 0.2, 0.45));
    p.ellipse(17, 24, 8, 8, shade3(t, 0.25, 0.4));
    p.ellipse(43, 24, 8, 8, shade3(darken(t, 0.1), 0.25, 0.4));
    p.ellipse(30, 15, 11, 10, shade3(lighten(t, 0.05), 0.25, 0.4));
    // ribs of thorn, heart behind them
    p.ellipse(30, 35, 9, 10, 0x1a0c10);
    p.ellipse(28, 33, 4, 4, 0xff4050);
    p.ellipse(33, 33, 4, 4, 0xe02840);
    p.poly([[24, 35], [37, 35], [30.5, 43]], 0xe02840);
    p.px(27, 31, 0xffc0c0);
    for (const x of [23, 27, 33, 37]) p.line(x, 26, x + (x < 30 ? 1 : -1), 44, darken(t, 0.5));
    // thorns
    for (const [x, y] of [[10, 22], [8, 30], [12, 38], [50, 22], [52, 31], [48, 40], [21, 8], [39, 8]]) p.poly([[x - 2, y], [x + (x < 30 ? -4 : 4), y - 3], [x + 2, y - 2]], 0xd8c8a0);
    // black-red roses
    for (const [x, y, r] of [[18, 20, 4], [42, 19, 4.5], [24, 9, 3.5], [37, 11, 3], [9, 4, 3], [52, 5, 3], [15, 43, 3], [45, 45, 3]]) {
      p.ellipse(x, y, r, r, 0x9a1830);
      p.ellipse(x, y, r * 0.55, r * 0.55, 0xd03850);
      p.px(x, y, 0x4a0818);
    }
    glow(p, 25, 16, 0xffe060, 3);
    glow(p, 33, 16, 0xffe060, 3);
    p.outline(INK);
    return p;
  },
  // the First Keeper: a crowned skeleton-king on a floating throne of bells, a gold dawn-disc behind
  firstkeeper(t) {
    const p = new PixelCanvas(68, 72);
    p.ellipse(34, 70, 20, 2, 0x100818);
    // dawn disc with broken rays
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      if (i === 2 || i === 7) continue;
      p.line(34 + Math.cos(a) * 21, 23 + Math.sin(a) * 21, 34 + Math.cos(a) * 28, 23 + Math.sin(a) * 28, 0xe8b840, 2);
    }
    p.ellipse(34, 23, 21, 21, 0x9a7420);
    p.ellipse(34, 23, 19, 19, shade3(0xd8a838, 0.3, 0.3));
    p.ellipse(34, 23, 15, 15, 0x4a3810);
    // robes of office
    p.poly([[23, 28], [45, 28], [54, 66], [44, 62], [34, 67], [24, 62], [14, 66]], (x) => (x < 32 ? lighten(t, 0.15) : darken(t, 0.2)));
    p.poly([[30, 28], [38, 28], [40, 64], [28, 64]], 0xe8dcc0);
    for (let y = 34; y < 60; y += 7) p.ellipse(34, y, 2, 2, 0xd8a030);
    p.ellipse(21, 30, 6, 4, shade3(0xd8a838, 0.3, 0.35));
    p.ellipse(47, 30, 6, 4, shade3(0xb88828, 0.3, 0.35));
    // bone arms: a great handbell in one hand, a staff with a sun in the other
    p.line(18, 33, 11, 43, 0xe0d8c0, 2);
    p.poly([[7, 45], [15, 45], [19, 57], [3, 57]], (x) => (x < 11 ? 0xe8b840 : 0xa87c20));
    p.rect(9, 42, 4, 3, 0x7a5a18);
    p.ellipse(11, 58, 2, 2, 0x5a4210);
    p.line(50, 33, 57, 40, 0xe0d8c0, 2);
    p.line(58, 66, 58, 18, 0x8a6a3a, 2);
    p.ellipse(58, 14, 5, 5, shade3(0xffd860, 0.4, 0.3));
    p.px(58, 14, 0xffffff);
    // skull and crown
    p.ellipse(34, 20, 6.5, 7, shade3(0xe8e0c8, 0.2, 0.35));
    p.rect(30, 24, 8, 4, 0xd8d0b8);
    for (let x = 31; x < 38; x += 2) p.px(x, 26, INK);
    p.rect(30, 19, 3, 3, INK);
    p.rect(36, 19, 3, 3, INK);
    p.px(31, 20, 0xffe060);
    p.px(37, 20, 0xffe060);
    p.rect(27, 12, 14, 3, 0xf0c850);
    for (const x of [27, 33, 39]) p.poly([[x, 12], [x + 1, 6], [x + 3, 12]], 0xf0c850);
    p.px(34, 13, 0xff4040);
    p.outline(INK);
    return p;
  },
  // bounty: the Gallows Crow, a carrion bird with a noose of its own
  gallowscrow(t) {
    const p = new PixelCanvas(60, 54);
    p.ellipse(28, 52, 14, 2, 0x100818);
    // spread wings, ragged feathers
    for (const s of [-1, 1]) {
      p.poly([[29, 18], [29 + s * 29, 2], [29 + s * 28, 14], [29 + s * 24, 16], [29 + s * 25, 25], [29 + s * 19, 25], [29 + s * 18, 34], [29 + s * 8, 33]], (x) => (Math.abs(x - 29) > 17 ? darken(t, 0.35) : t));
      for (let i = 0; i < 4; i++) p.line(29 + s * (9 + i * 5), 20 - i * 3, 29 + s * (11 + i * 5), 30 - i * 4, lighten(t, 0.2));
    }
    p.ellipse(29, 28, 9, 12, shade3(t, 0.25, 0.4));
    p.poly([[22, 36], [36, 36], [33, 49], [25, 49]], darken(t, 0.3));
    p.line(26, 40, 24, 50, 0xb89048, 2);
    p.line(32, 40, 35, 50, 0xb89048, 2);
    // bald, scabbed head and a hooked beak
    p.ellipse(27, 12, 6, 6, shade3(0xa07078, 0.25, 0.35));
    p.poly([[22, 10], [10, 14], [12, 19], [23, 16]], (x) => (x < 14 ? 0x5a4a30 : 0xc8a860));
    p.rect(24, 10, 3, 3, 0xfff060);
    p.px(24, 11, INK);
    // the noose about its neck, rope trailing
    p.line(21, 19, 34, 20, 0xc8b080, 2);
    p.line(33, 21, 38, 33, 0xc8b080, 2);
    p.line(38, 33, 36, 44, 0xa89060, 2);
    p.outline(INK);
    return p;
  },
  // bounty: the Weeping Suit, an empty suit of ballroom armour leaking black water
  weepingsuit(t) {
    const p = new PixelCanvas(50, 64);
    p.ellipse(24, 61, 19, 3, 0x1a2438);
    p.ellipse(22, 61, 12, 1.6, 0x34486a);
    p.rect(16, 41, 6, 18, darken(t, 0.15));
    p.rect(27, 41, 6, 18, darken(t, 0.35));
    p.ellipse(19, 47, 3.5, 2.5, lighten(t, 0.2));
    p.ellipse(30, 47, 3.5, 2.5, t);
    // fluted, bell-shaped plate
    p.poly([[14, 32], [34, 32], [39, 45], [9, 45]], (x) => (x % 5 === 0 ? darken(t, 0.4) : x < 22 ? lighten(t, 0.12) : darken(t, 0.15)));
    p.poly([[13, 15], [35, 15], [33, 33], [15, 33]], (x) => (x % 6 === 0 ? darken(t, 0.35) : x < 22 ? lighten(t, 0.25) : darken(t, 0.12)));
    p.ellipse(11, 18, 6, 5, shade3(t, 0.4, 0.3));
    p.ellipse(37, 18, 6, 5, shade3(t, 0.3, 0.35));
    p.line(9, 22, 7, 36, darken(t, 0.1), 4);
    p.line(39, 22, 42, 34, darken(t, 0.3), 4);
    // halberd
    p.line(43, 60, 43, 4, 0x6a4a2a, 2);
    p.poly([[44, 6], [49, 10], [49, 18], [44, 20]], 0xc8d0dc);
    p.poly([[42, 5], [43.5, -1], [45, 5]], 0xe0e8f0);
    // a helm with a weeping face etched in it, blue plume
    p.ellipse(24, 9, 7, 8, shade3(t, 0.4, 0.35));
    p.line(20, 9, 23, 10, INK);
    p.line(25, 10, 28, 9, INK);
    p.line(21, 15, 27, 15, INK);
    p.line(21, 11, 20, 27, 0x2a3c60, 2);
    p.line(27, 11, 28, 31, 0x2a3c60, 2);
    p.line(18, 33, 17, 44, 0x2a3c60, 2);
    p.poly([[24, 2], [33, -1], [38, 6], [31, 4]], 0x4060a0);
    p.outline(INK);
    return p;
  },
  // bounty: the Lamplighter's Moth, a moth the size of a cart with stolen lanterns in its legs
  lanternthief(t) {
    const p = new PixelCanvas(62, 52);
    for (const s of [-1, 1]) {
      p.poly([[31, 16], [31 + s * 19, 0], [31 + s * 30, 6], [31 + s * 28, 20], [31 + s * 10, 26]], (x, y) => mix(lighten(t, 0.25), darken(t, 0.3), Math.min(1, Math.abs(x - 31) / 34 + y / 90)));
      p.poly([[31, 23], [31 + s * 24, 22], [31 + s * 22, 36], [31 + s * 9, 38]], darken(t, 0.2));
      p.ellipse(31 + s * 20, 11, 5, 5, 0x2a1a30);
      p.ellipse(31 + s * 20, 11, 3, 3, 0xffb040);
      p.px(31 + s * 20, 11, 0xfff8d0);
      p.ellipse(31 + s * 16, 29, 2.5, 2.5, 0xffb040);
      // feathered feelers
      p.line(31 + s * 2, 9, 31 + s * 9, 1, 0xe8dcc0);
      p.line(31 + s * 5, 5, 31 + s * 5, 2, 0xe8dcc0);
      // a stolen lantern hooked in its legs
      p.line(31 + s * 4, 32, 31 + s * 10, 41, 0x4a3a30);
      p.rect(31 + s * 10 - 3, 41, 6, 8, 0x6a5a3a);
      p.rect(31 + s * 10 - 2, 42, 4, 6, 0xffd060);
      p.px(31 + s * 10, 44, 0xffffff);
    }
    p.ellipse(31, 27, 5, 12, shade3(lighten(t, 0.1), 0.3, 0.35));
    for (let y = 22; y < 38; y += 3) p.line(27, y, 35, y, darken(t, 0.35));
    p.ellipse(31, 14, 6, 5, shade3(0xe8dcc8, 0.2, 0.3));
    p.ellipse(28, 12, 2.5, 2.5, 0x401828);
    p.ellipse(34, 12, 2.5, 2.5, 0x401828);
    p.px(27, 11, 0xffc0c0);
    p.px(33, 11, 0xffc0c0);
    p.outline(INK);
    return p;
  },
  // ordinary foes: a scarecrow off its pole, and a dust sheet with a maid's cap
  scarecrow(t) {
    const p = new PixelCanvas(42, 48);
    p.ellipse(21, 46, 10, 1.8, 0x201820);
    p.line(21, 30, 21, 46, 0x5a3a22, 2);
    p.line(3, 19, 39, 17, 0x5a3a22, 2);
    p.poly([[10, 15], [32, 15], [30, 34], [25, 31], [21, 36], [16, 31], [12, 35]], (x) => (x < 20 ? t : darken(t, 0.3)));
    p.rect(4, 15, 8, 6, darken(t, 0.1));
    p.rect(30, 14, 8, 6, darken(t, 0.35));
    p.rect(14, 23, 5, 5, 0x8a5a3a);
    for (const x of [1, 3, 38, 40]) p.line(x, 17, x + (x < 20 ? -1 : 1), 24, 0xd8b850);
    p.ellipse(21, 10, 6, 6, shade3(0xd0a860, 0.2, 0.35));
    p.line(17, 9, 19, 11, 0xff8030);
    p.line(23, 11, 25, 9, 0xff8030);
    p.line(18, 14, 24, 14, INK);
    for (const x of [19, 21, 23]) p.px(x, 13, INK);
    p.poly([[12, 6], [30, 6], [24, 4], [22, -1], [18, 4]], 0x4a3a2a);
    p.outline(INK);
    return p;
  },
  dustmaid(t) {
    const p = new PixelCanvas(34, 44);
    p.poly([[17, 8], [24, 14], [30, 42], [25, 38], [21, 43], [17, 38], [12, 43], [8, 38], [3, 42], [10, 14]], (x, y) => mix(x < 17 ? lighten(t, 0.2) : t, darken(t, 0.5), y / 60));
    p.poly([[12, 20], [22, 20], [24, 34], [10, 34]], 0xe0e4ee);
    p.line(11, 27, 23, 27, 0xb0b4c4);
    // feather duster, held like a club
    p.line(24, 24, 30, 14, 0x6a4a2a, 2);
    p.ellipse(30, 9, 3.5, 5, shade3(0x8a7a9a, 0.3, 0.3));
    p.ellipse(17, 11, 5.5, 6, darken(t, 0.65));
    glow(p, 13, 11, 0x90f0ff);
    glow(p, 19, 11, 0x90f0ff);
    // frilled cap
    p.ellipse(17, 5, 7, 3.5, 0xf0f2f8);
    for (let x = 10; x < 25; x += 3) p.px(x, 7, 0xb0b4c4);
    p.rect(16, 3, 3, 2, darken(t, 0.3));
    p.outline(INK);
    return p;
  },
};
