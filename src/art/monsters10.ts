/**
 * Chapter 10 monster sprites. Every named foe has a shape of its own here, shared with no other monster; the ordinary
 * ones of the hollow are older shapes in new colours (enemies10.ts).
 */
import { PixelCanvas, darken, lighten, mix, rng, shade3, type RGB } from '../engine/pixel';

const INK = 0x120a1a;

function glow(p: PixelCanvas, x: number, y: number, c: RGB, w = 2) {
  p.rect(x, y, w, 1, c);
  p.px(x, y, lighten(c, 0.6));
}

/** An open eye: white, iris, slit pupil. */
function openEye(p: PixelCanvas, x: number, y: number, r: number, iris: RGB) {
  p.ellipse(x, y, r + 1, r * 0.8 + 1, 0x1a0c24);
  p.ellipse(x, y, r, r * 0.75, 0xf0e8e0);
  p.ellipse(x, y, r * 0.55, r * 0.6, iris);
  p.line(Math.round(x), Math.round(y - r * 0.35), Math.round(x), Math.round(y + r * 0.35), INK);
  p.px(x - r * 0.3, y - r * 0.3, 0xffffff);
}

/** Overlapping scales inside whatever is already drawn, darker low down. */
function scales(p: PixelCanvas, x0: number, y0: number, x1: number, y1: number, only: (c: RGB) => boolean, hi: RGB) {
  for (let y = y0; y < y1; y += 3)
    for (let x = x0 + ((y / 3) % 2 ? 2 : 0); x < x1; x += 4) {
      const c = p.get(x, y);
      if (c !== null && only(c)) {
        p.px(x, y, mix(c, hi, 0.4));
        p.px(x + 1, y + 1, darken(c, 0.25));
      }
    }
}

/** A horned wyrm's head seen from the front, jaws open. Used at two sizes by the two halves of the last battle. */
function wyrmHead(p: PixelCanvas, cx: number, cy: number, t: RGB, eye: RGB, throat: RGB) {
  // horns
  for (const s of [-1, 1]) {
    p.poly([[cx + s * 9, cy - 8], [cx + s * 22, cy - 22], [cx + s * 17, cy - 6]], s < 0 ? 0xc8bcd0 : 0x9a8ca8);
    p.poly([[cx + s * 12, cy - 2], [cx + s * 25, cy - 7], [cx + s * 14, cy + 4]], s < 0 ? 0xb0a4bc : 0x84788f);
  }
  // skull
  p.ellipse(cx, cy - 3, 15, 11, shade3(t, 0.25, 0.4));
  p.poly([[cx - 13, cy], [cx + 13, cy], [cx + 9, cy + 9], [cx - 9, cy + 9]], (x) => (x < cx ? lighten(t, 0.08) : darken(t, 0.2)));
  p.poly([[cx - 4, cy - 14], [cx + 4, cy - 14], [cx + 2, cy + 4], [cx - 2, cy + 4]], lighten(t, 0.18));
  // brow and eyes
  for (const s of [-1, 1]) {
    p.poly([[cx + s * 3, cy - 2], [cx + s * 13, cy - 7], [cx + s * 12, cy - 1]], INK);
    p.poly([[cx + s * 5, cy - 2], [cx + s * 11, cy - 5], [cx + s * 10, cy - 1]], eye);
    p.px(cx + s * 8, cy - 3, 0xffffff);
    p.px(cx + s * 2, cy + 5, INK);
  }
  // open jaw with a light in it
  p.poly([[cx - 10, cy + 8], [cx + 10, cy + 8], [cx + 7, cy + 20], [cx - 7, cy + 20]], 0x1a0614);
  p.ellipse(cx, cy + 14, 5, 5, throat);
  p.ellipse(cx, cy + 14, 2.5, 2.5, lighten(throat, 0.5));
  for (let i = -8; i <= 8; i += 4) p.poly([[cx + i - 1, cy + 8], [cx + i + 2, cy + 8], [cx + i, cy + 12]], 0xf4ecd8);
  p.poly([[cx - 9, cy + 18], [cx + 9, cy + 18], [cx + 6, cy + 25], [cx - 6, cy + 25]], darken(t, 0.15));
  for (let i = -6; i <= 6; i += 4) p.poly([[cx + i - 1, cy + 19], [cx + i + 2, cy + 19], [cx + i, cy + 15]], 0xe0d4c0);
}

export const ART10: Record<string, (t: RGB) => PixelCanvas> = {
  // the Thousand-Eyed: a column of dark flesh hung with whips, eyes all over it, no two the same size
  thousandeyed(t) {
    const p = new PixelCanvas(66, 70);
    p.ellipse(33, 67, 26, 3, 0x0c0614);
    // whips
    for (const [x0, y0, x1, y1, x2, y2] of [[14, 34, 3, 26, 5, 12], [12, 46, 2, 48, 1, 60], [52, 32, 62, 22, 58, 9], [54, 46, 63, 50, 64, 62]]) {
      p.line(x0, y0, x1, y1, darken(t, 0.2), 4);
      p.line(x1, y1, x2, y2, t, 2);
    }
    // the mass
    p.poly([[18, 66], [8, 58], [12, 36], [16, 18], [27, 5], [40, 5], [51, 18], [55, 36], [59, 58], [48, 66]], (x, y) => mix(x < 30 ? lighten(t, 0.14) : darken(t, 0.12), darken(t, 0.6), Math.max(0, (y - 30) / 60)));
    p.ellipse(33, 14, 14, 11, shade3(t, 0.25, 0.35));
    scales(p, 10, 6, 58, 66, () => true, lighten(t, 0.3));
    // one great eye, and all the others
    openEye(p, 33, 27, 9, 0xf0a030);
    for (const [x, y, r, c] of [[22, 13, 4, 0x60d0ff], [42, 11, 3.5, 0xff6080], [19, 40, 4.5, 0x90f070], [47, 39, 5, 0xc080ff], [33, 45, 5, 0xff8040], [24, 55, 4, 0xffe060], [42, 56, 4.5, 0x60d0ff], [32, 8, 2.5, 0xffe060], [51, 52, 3, 0xff6080], [15, 53, 3, 0xf0a030], [50, 24, 3, 0x90f070], [16, 27, 3, 0xc080ff]] as const) openEye(p, x, y, r, c);
    // eyes on the ends of the whips
    openEye(p, 5, 10, 3, 0xff6080);
    openEye(p, 58, 7, 3, 0xffe060);
    p.outline(INK);
    return p;
  },
  // the Kind Dream: an enormous nursemaid of cloud and quilt, arms open, a crescent moon for a face
  kinddream(t) {
    const p = new PixelCanvas(68, 70);
    const pale = lighten(t, 0.55);
    // cloud at the hem
    for (const [x, y, r] of [[10, 62, 8], [22, 65, 8], [35, 64, 9], [48, 65, 8], [58, 61, 8]]) p.ellipse(x, y, r, r * 0.7, mix(pale, 0xb0a8e0, x / 90));
    // quilted gown: patches in four soft colours
    p.poly([[25, 24], [43, 24], [58, 61], [10, 61]], (x, y) => {
      const k = (Math.floor((x + y) / 8) + Math.floor((x - y + 200) / 8) * 2) % 4;
      const c = [t, lighten(t, 0.3), mix(t, 0x8090e0, 0.5), mix(t, 0xf0d890, 0.45)][k];
      return x > 40 ? darken(c, 0.18) : c;
    });
    for (let i = 0; i < 5; i++) p.line(24 - i * 3, 28 + i * 8, 44 + i * 3, 28 + i * 8, lighten(t, 0.6));
    // sleeves, arms held out
    p.poly([[26, 25], [30, 32], [10, 44], [3, 36]], lighten(t, 0.15));
    p.poly([[42, 25], [38, 32], [58, 44], [65, 36]], darken(t, 0.15));
    for (const [x, s] of [[5, -1], [63, 1]] as const) {
      p.ellipse(x, 41, 4, 4, pale);
      for (let i = 0; i < 4; i++) p.line(x - 3 + i * 2, 43, x - 3 + i * 2 + s, 50, pale);
    }
    // hair of night, stars in it
    p.ellipse(34, 14, 16, 14, 0x342a5c);
    p.poly([[19, 14], [49, 14], [52, 34], [44, 26], [24, 26], [16, 34]], 0x2a2250);
    for (const [x, y] of [[22, 8], [27, 3], [44, 7], [48, 18], [20, 21], [38, 2], [17, 28], [50, 29]]) p.px(x, y, 0xfff0b0);
    // face: a crescent on the left, a kind blank on the right
    p.ellipse(34, 16, 10, 11, pale);
    p.ellipse(37, 16, 8.5, 9.5, darken(pale, 0.12));
    p.line(27, 15, 31, 15, 0x5a3a6a);
    p.px(26, 14, 0x5a3a6a);
    p.line(37, 15, 41, 15, 0x5a3a6a);
    p.px(42, 14, 0x5a3a6a);
    p.ellipse(28, 19, 1.8, 1.2, 0xf090a0);
    p.ellipse(41, 19, 1.8, 1.2, 0xe08098);
    // the smile goes a little too far
    p.line(28, 21, 31, 23, 0x8a2a4a);
    p.line(31, 23, 38, 23, 0x8a2a4a);
    p.line(38, 23, 42, 20, 0x8a2a4a);
    // nightcap
    p.poly([[24, 7], [45, 7], [58, 3], [60, 10], [40, 1]], lighten(t, 0.2));
    p.ellipse(60, 11, 2.5, 2.5, 0xffffff);
    p.outline(0x3a2450);
    return p;
  },
  // the Umbral Wyrm, coiled in its cradle: head up, body going round behind it
  umbralwyrm(t) {
    const p = new PixelCanvas(76, 78);
    p.ellipse(38, 74, 34, 4, 0x08040e);
    // coils
    p.ellipse(38, 63, 34, 12, shade3(darken(t, 0.25), 0.25, 0.45));
    p.ellipse(38, 58, 22, 5, 0x0c0616);
    p.ellipse(38, 53, 27, 10, shade3(darken(t, 0.1), 0.25, 0.4));
    p.ellipse(38, 49, 15, 4, 0x120a20);
    // spines along the coils
    for (let i = 0; i < 9; i++) p.poly([[9 + i * 7, 55 - Math.sin(i / 8 * Math.PI) * 9], [12 + i * 7, 47 - Math.sin(i / 8 * Math.PI) * 9], [14 + i * 7, 55 - Math.sin(i / 8 * Math.PI) * 9]], 0xa898b8);
    // neck rising out of the middle
    p.poly([[28, 52], [48, 52], [46, 26], [30, 26]], (x) => mix(lighten(t, 0.15), darken(t, 0.4), (x - 28) / 20));
    for (let y = 30; y < 52; y += 4) p.poly([[33, y], [43, y], [41, y + 3], [35, y + 3]], mix(0xc0a8d8, t, 0.45));
    scales(p, 4, 30, 72, 74, () => true, lighten(t, 0.45));
    wyrmHead(p, 38, 23, t, 0xffd040, 0xb040ff);
    p.outline(0x0a0412);
    return p;
  },
  // and unbound: wings of night with stars showing through, ribs open on a burning heart
  wyrmunbound(t) {
    const p = new PixelCanvas(92, 88);
    const r = rng(10);
    // wings
    for (const s of [-1, 1]) {
      const x = (v: number) => 46 + s * v;
      p.poly([[x(8), 34], [x(26), 6], [x(45), 2], [x(41), 20], [x(45), 34], [x(36), 38], [x(38), 52], [x(26), 50], [x(22), 62], [x(10), 54]], (px, py) => mix(0x1c1040, t, 0.2 + ((px + py) % 13) / 40));
      for (const [ex, ey] of [[45, 2], [45, 34], [38, 52], [22, 62]]) p.line(x(9), 36, x(ex), ey, lighten(t, 0.3));
      p.line(x(9), 36, x(26), 6, lighten(t, 0.35), 2);
    }
    for (let i = 0; i < 70; i++) {
      const x = Math.floor(r() * 92);
      const y = Math.floor(r() * 60);
      if (p.get(x, y) !== null) p.px(x, y, r() < 0.3 ? 0xffffff : 0xa090e0);
    }
    // tail and legs
    p.line(46, 72, 66, 80, darken(t, 0.1), 7);
    p.line(66, 80, 82, 72, darken(t, 0.2), 4);
    p.poly([[80, 74], [90, 62], [86, 76]], 0xb0a0c0);
    for (const s of [-1, 1]) {
      p.line(46 + s * 9, 64, 46 + s * 16, 82, darken(t, 0.25), 6);
      for (let i = -1; i < 2; i++) p.poly([[46 + s * 16 + i * 3 - 1, 83], [46 + s * 16 + i * 3 + 2, 83], [46 + s * 16 + i * 3, 87]], 0xe8dcd0);
    }
    // body, open down the front
    p.ellipse(46, 56, 17, 20, shade3(t, 0.3, 0.45));
    scales(p, 28, 36, 64, 76, () => true, lighten(t, 0.4));
    p.ellipse(46, 57, 9, 13, 0x16061e);
    p.ellipse(46, 56, 6, 7, 0xc060ff);
    p.ellipse(46, 56, 3.6, 4.4, 0xf4d8ff);
    for (let i = 0; i < 4; i++) {
      p.line(37, 48 + i * 5, 44, 50 + i * 5, 0xe0d4dc);
      p.line(55, 48 + i * 5, 48, 50 + i * 5, 0xb8a8b8);
    }
    wyrmHead(p, 46, 24, t, 0xff4070, 0xffc0ff);
    p.outline(0x08030f);
    return p;
  },
  // the Good Neighbour: a round old woman in everybody's coats, a teacup in one hand and a very long arm to pass it with
  goodneighbour(t) {
    const p = new PixelCanvas(60, 66);
    p.ellipse(30, 63, 24, 3, 0x0c0a10);
    // coats, one over another, each a different colour
    for (const [w, y, c] of [[26, 22, t], [22, 20, 0x5a7a9a], [18, 19, 0x8a5a8a], [14, 18, 0x5a8a5a]] as const)
      p.poly([[30 - w * 0.45, y], [30 + w * 0.45, y], [30 + w, 62], [30 - w, 62]], (x) => (x < 30 ? lighten(c, 0.12) : darken(c, 0.22)));
    for (let y = 26; y < 60; y += 6) p.ellipse(30, y, 1.4, 1.4, [0xe8d080, 0xd05050, 0xe8e8f0][(y / 6) % 3 | 0]);
    for (const [x, y] of [[14, 48], [44, 44], [20, 36]]) {
      p.rect(x, y, 6, 6, 0xc8a870);
      p.rect(x, y, 6, 1, 0x5a4030);
    }
    // the long arm, and the cup
    p.line(40, 27, 53, 32, 0x5a7a9a, 5);
    p.line(53, 32, 50, 46, 0x4a6a8a, 4);
    p.ellipse(50, 47, 2.5, 2.5, 0xe8c8b0);
    p.rect(46, 48, 9, 5, 0xf0f0f8);
    p.rect(47, 49, 7, 1, 0x7a4a2a);
    p.px(55, 50, 0xf0f0f8);
    p.px(49, 45, 0xc8c8d8);
    // the other hand is already in your pocket
    p.line(19, 27, 8, 36, lighten(t, 0.1), 5);
    p.line(8, 36, 5, 50, t, 3);
    for (let i = 0; i < 4; i++) p.line(3 + i * 2, 50, 2 + i * 2, 57, 0xe8c8b0);
    // face: a bun, round cheeks, and eyes like two lit windows
    p.ellipse(30, 4, 5, 4, 0xc8c8d0);
    p.ellipse(30, 13, 11, 10, 0xc8c8d0);
    p.ellipse(30, 15, 8.5, 8, shade3(0xe8c8b0, 0.15, 0.3));
    for (const x of [24, 32]) {
      p.rect(x, 12, 4, 4, 0xffe070);
      p.rect(x + 2, 12, 1, 4, 0x6a4a1a);
      p.rect(x, 14, 4, 1, 0x6a4a1a);
    }
    p.ellipse(24, 19, 1.8, 1.2, 0xf09090);
    p.ellipse(36, 19, 1.8, 1.2, 0xe08080);
    p.line(26, 20, 34, 20, 0x7a2a2a);
    p.px(25, 19, 0x7a2a2a);
    p.px(35, 19, 0x7a2a2a);
    // a scarf from three different people
    p.rect(21, 22, 18, 3, 0xd03848);
    p.rect(27, 22, 6, 3, 0x4080c0);
    p.rect(23, 25, 4, 9, 0xd0b040);
    p.outline(INK);
    return p;
  },
  // Gulpjaw: mostly mouth, with a well bucket stuck on one tooth
  gulpjaw(t) {
    const p = new PixelCanvas(62, 54);
    p.ellipse(31, 51, 27, 3, 0x102018);
    p.ellipse(31, 31, 28, 21, shade3(t, 0.25, 0.4));
    for (const s of [-1, 1]) {
      p.ellipse(31 + s * 20, 46, 7, 5, darken(t, 0.2));
      for (let i = -1; i < 2; i++) p.px(31 + s * 20 + i * 4, 50, 0xe8e0b0);
      p.ellipse(31 + s * 13, 9, 6, 6, shade3(t, 0.2, 0.3));
      p.ellipse(31 + s * 13, 9, 3.8, 3.8, 0xfff0a0);
      p.rect(31 + s * 13 - 2, 8, 5, 2, INK);
    }
    // the mouth
    p.ellipse(31, 33, 23, 13, 0x5a1420);
    p.ellipse(31, 36, 17, 8, 0x2a0610);
    p.ellipse(31, 43, 12, 4, 0xd06078);
    for (let i = 0; i < 9; i++) p.poly([[11 + i * 5, 24 - Math.sin((i / 8) * Math.PI) * 3], [14 + i * 5, 24 - Math.sin((i / 8) * Math.PI) * 3], [12 + i * 5, 31]], 0xf4ecd0);
    for (let i = 0; i < 8; i++) p.poly([[13 + i * 5, 44], [16 + i * 5, 44], [14 + i * 5, 38]], 0xe0d4b4);
    // the bucket
    p.poly([[37, 27], [48, 27], [46, 37], [39, 37]], 0x9a6a3a);
    p.rect(37, 28, 11, 1, 0x5a5a68);
    p.rect(39, 34, 7, 1, 0x5a5a68);
    p.line(37, 27, 42, 22, 0xb0b0b8);
    p.line(48, 27, 42, 22, 0xb0b0b8);
    // warts and weed
    for (const [x, y] of [[8, 25], [52, 20], [24, 16], [40, 15], [55, 33]]) p.ellipse(x, y, 1.6, 1.6, lighten(t, 0.3));
    p.line(20, 11, 14, 22, 0x2f6a3a, 2);
    p.outline(INK);
    return p;
  },
  // the Tallyman: a clerk made of ledgers and long fingers, an abacus for ribs
  tallyman(t) {
    const p = new PixelCanvas(52, 70);
    p.ellipse(26, 67, 16, 2, 0x0c0a10);
    // coat of pages
    p.poly([[18, 24], [34, 24], [44, 66], [38, 62], [32, 67], [26, 62], [20, 67], [14, 62], [8, 66]], (x, y) => ((y + (x % 7)) % 6 === 0 ? 0x8a8068 : x < 25 ? 0xd8ccac : 0xb0a484));
    p.poly([[16, 24], [21, 24], [17, 62], [8, 65]], t);
    p.poly([[31, 24], [36, 24], [44, 65], [35, 62]], darken(t, 0.3));
    // abacus ribs
    p.rect(20, 28, 13, 17, 0x3a2414);
    for (let i = 0; i < 4; i++) {
      p.rect(21, 31 + i * 4, 11, 1, 0xa89060);
      for (const x of [22 + ((i * 3) % 5), 25 + ((i * 2) % 4), 30]) p.rect(x, 30 + i * 4, 2, 3, i % 2 ? 0xc83a3a : 0xe0b040);
    }
    // long arms: a quill in one hand, a ledger in the other
    p.line(17, 26, 6, 38, t, 4);
    p.line(6, 38, 9, 50, t, 3);
    for (let i = 0; i < 3; i++) p.line(8 + i * 2, 51, 6 + i * 3, 59, 0xc8c0b0);
    p.line(35, 26, 46, 34, darken(t, 0.3), 4);
    p.poly([[38, 32], [51, 28], [51, 44], [38, 47]], 0x6a2a2a);
    p.poly([[40, 33], [50, 30], [50, 42], [40, 45]], 0xe8dcb8);
    for (let i = 0; i < 4; i++) p.line(41, 35 + i * 3, 49, 33 + i * 3, 0x7a3a3a);
    p.line(9, 59, 3, 44, 0xf0f0f0);
    p.poly([[3, 44], [0, 34], [6, 40]], 0xf0f0f0);
    // narrow face, eyeshade, two coins for eyes
    p.ellipse(26, 15, 6, 9, 0xc8c0a8);
    p.poly([[17, 9], [35, 9], [38, 13], [14, 13]], 0x2f7a4a);
    p.rect(19, 3, 14, 7, t);
    p.rect(19, 8, 14, 1, 0xe0b040);
    p.ellipse(23, 16, 2, 2, 0xf0c840);
    p.ellipse(29, 16, 2, 2, 0xf0c840);
    p.px(23, 16, INK);
    p.px(29, 16, INK);
    p.line(23, 21, 29, 21, INK);
    p.outline(INK);
    return p;
  },
  // the Unlit Rider: armour on a horse, and where a face should be a snuffed lantern
  unlitrider(t) {
    const p = new PixelCanvas(72, 68);
    const horse = 0x1e1a2c;
    p.ellipse(36, 65, 28, 2, 0x08060e);
    // horse
    p.ellipse(33, 41, 21, 10, shade3(horse, 0.35, 0.3));
    for (const [x, x1] of [[17, 13], [24, 26], [42, 40], [49, 55]]) {
      p.line(x, 46, x1, 56, horse, 4);
      p.line(x1, 56, x1 + 1, 64, lighten(horse, 0.1), 3);
    }
    p.poly([[46, 42], [52, 34], [60, 18], [65, 22], [56, 46]], (x) => (x < 56 ? lighten(horse, 0.15) : horse));
    p.poly([[58, 16], [66, 15], [71, 27], [67, 30], [60, 25]], lighten(horse, 0.12));
    p.poly([[59, 17], [59, 10], [63, 15]], horse);
    glow(p, 64, 20, 0x90a0ff);
    // mane and tail of smoke
    for (let i = 0; i < 6; i++) p.line(58 - i * 2, 17 + i * 4, 50 - i * 2, 14 + i * 4, mix(t, 0x8080b0, i / 9), 2);
    p.line(13, 38, 4, 46, mix(t, 0x8080b0, 0.4), 4);
    p.line(4, 46, 2, 58, mix(t, 0x8080b0, 0.2), 2);
    // cloak and rider
    p.poly([[28, 16], [38, 16], [40, 38], [24, 50], [12, 46], [22, 32]], (_x, y) => mix(t, INK, Math.max(0, (y - 20) / 50)));
    p.ellipse(35, 25, 7, 9, shade3(lighten(t, 0.25), 0.3, 0.4));
    p.rect(31, 33, 10, 3, 0x8a8aa0);
    p.line(37, 34, 42, 47, lighten(t, 0.15), 4);
    // the lantern head, cold
    p.rect(30, 4, 11, 12, 0x5a5a6c);
    p.rect(32, 6, 7, 8, 0x0c0a14);
    p.poly([[29, 4], [42, 4], [36, -1]], 0x7a7a8c);
    p.rect(35, 5, 1, 10, 0x5a5a6c);
    p.px(34, 11, 0x5a6ab0);
    p.px(36, 9, 0x3a4a80);
    p.line(36, 5, 39, 0, 0x8a8aa0);
    // couched lance
    p.line(20, 36, 70, 6, 0xb8bcd0, 2);
    p.poly([[62, 9], [71, 2], [66, 12]], 0xe8f0ff);
    p.ellipse(38, 26, 2.5, 2.5, 0x8a8aa0);
    p.outline(0x06040c);
    return p;
  },
  // ---- the First Four: grey, worn, see-through at the feet, each with one bright thing left
  firstknight(t) {
    const p = new PixelCanvas(38, 50);
    shroud(p, t, 19, 48);
    p.poly([[11, 18], [27, 18], [25, 34], [13, 34]], (x) => (x < 18 ? lighten(t, 0.35) : darken(t, 0.05)));
    p.ellipse(10, 20, 4, 4, shade3(lighten(t, 0.2), 0.3, 0.3));
    p.ellipse(28, 20, 4, 4, shade3(t, 0.3, 0.3));
    // the great sword, point down
    p.rect(30, 14, 2, 32, 0xe8ecff);
    p.rect(27, 14, 8, 2, 0xf0c848);
    p.rect(30, 9, 2, 5, 0x8a6a3a);
    p.line(27, 23, 31, 13, lighten(t, 0.1), 3);
    // shield with a sun worn almost flat
    p.ellipse(9, 30, 6, 8, 0x8a90a8);
    p.ellipse(9, 30, 3, 4, 0xf0c848);
    // helm
    p.ellipse(19, 10, 6, 7, shade3(lighten(t, 0.3), 0.3, 0.3));
    p.rect(14, 10, 10, 2, INK);
    glow(p, 16, 10, 0xbfd8ff);
    glow(p, 21, 10, 0xbfd8ff);
    p.poly([[18, 4], [21, 4], [27, -1], [24, 7]], 0xc83a4a);
    p.outline(INK);
    return p;
  },
  firstwitch(t) {
    const p = new PixelCanvas(38, 52);
    shroud(p, t, 18, 50);
    p.poly([[12, 22], [25, 22], [28, 40], [8, 40]], (x) => (x < 18 ? lighten(t, 0.2) : darken(t, 0.15)));
    p.line(13, 24, 6, 32, lighten(t, 0.1), 3);
    p.line(24, 24, 31, 20, darken(t, 0.1), 3);
    // fire held in an open hand
    p.ellipse(33, 15, 3.5, 5, 0xff7a28);
    p.ellipse(33, 16, 2, 3, 0xffe070);
    p.px(32, 8, 0xffb040);
    p.ellipse(18, 16, 5, 5.5, 0xd0c8d8);
    glow(p, 15, 16, 0xffb0a0);
    glow(p, 20, 16, 0xffb0a0);
    p.poly([[12, 14], [14, 26], [10, 28]], 0xe0d8e8);
    p.poly([[24, 14], [23, 26], [27, 28]], 0xb8b0c4);
    // tall bent hat
    p.ellipse(18, 11, 11, 3, darken(t, 0.3));
    p.poly([[11, 10], [25, 10], [21, 3], [13, -1], [16, 5]], darken(t, 0.2));
    p.rect(12, 9, 13, 2, 0xf0c848);
    p.outline(INK);
    return p;
  },
  firstsinger(t) {
    const p = new PixelCanvas(36, 48);
    shroud(p, t, 18, 46);
    p.poly([[11, 18], [25, 18], [29, 38], [7, 38]], (x) => (x < 18 ? 0xe0e4e0 : 0xb4bcb8));
    p.poly([[15, 18], [21, 18], [20, 38], [16, 38]], t);
    // hands folded round a small bell
    p.line(11, 21, 16, 28, 0xd0d4d0, 3);
    p.line(25, 21, 20, 28, 0xa8b0ac, 3);
    p.ellipse(18, 29, 3, 2.5, 0xf0c848);
    p.rect(15, 30, 6, 2, 0xd8a838);
    p.px(18, 33, 0xfff0b0);
    p.ellipse(18, 11, 7.5, 8, t);
    p.ellipse(18, 12, 5, 6, 0xd4d8d0);
    p.line(14, 11, 16, 12, INK);
    p.line(20, 12, 22, 11, INK);
    // singing
    p.ellipse(18, 16, 1.5, 1.8, 0x4a2a3a);
    p.line(28, 10, 28, 5, 0xffe890);
    p.ellipse(27, 11, 1.5, 1.2, 0xffe890);
    p.line(28, 5, 31, 6, 0xffe890);
    p.outline(INK);
    return p;
  },
  firstrogue(t) {
    const p = new PixelCanvas(38, 46);
    shroud(p, t, 18, 44);
    // crouched, cloak thrown back
    p.poly([[13, 17], [25, 17], [34, 38], [24, 34], [10, 37]], (x) => (x < 18 ? t : darken(t, 0.3)));
    p.poly([[13, 18], [22, 18], [21, 33], [12, 32]], 0x4a4458);
    p.rect(12, 26, 10, 2, 0x8a6a3a);
    p.line(13, 20, 5, 25, 0x6a6278, 3);
    p.line(23, 20, 30, 24, 0x4a4458, 3);
    // two knives
    p.poly([[5, 26], [2, 14], [7, 24]], 0xe8ecff);
    p.poly([[30, 25], [36, 14], [32, 26]], 0xe8ecff);
    p.ellipse(18, 11, 7, 7, shade3(t, 0.25, 0.4));
    p.ellipse(17, 12.5, 4.5, 4.5, 0x1a1424);
    glow(p, 14, 12, 0xa0ffd0);
    glow(p, 18, 12, 0xa0ffd0);
    // a scarf, still very red
    p.rect(12, 17, 12, 3, 0xd03848);
    p.poly([[23, 18], [35, 11], [33, 17], [24, 21]], 0xb02838);
    p.outline(INK);
    return p;
  },
};

/** The trailing hem of a shade: it thins out into nothing toward the floor. */
function shroud(p: PixelCanvas, t: RGB, cx: number, bottom: number) {
  for (let y = 28; y < bottom; y++) {
    const w = 9 + (y - 28) * 0.18;
    for (let x = Math.round(cx - w); x < cx + w; x++) {
      const thin = (y - 28) / (bottom - 28);
      if ((x * 7 + y * 3) % 10 < thin * 9) continue;
      p.px(x, y, mix(lighten(t, 0.15), 0x2a2440, thin));
    }
  }
}
