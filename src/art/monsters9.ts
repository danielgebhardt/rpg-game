/**
 * Chapter 9 monster sprites. Every named boss has a shape of its own; only the living dark and the clockling are
 * ordinary foes. The four in silver are drawn from the heroes themselves, so they match whatever the heroes look like.
 */
import { PixelCanvas, darken, lighten, mix, rng, shade3, type RGB } from '../engine/pixel';
import { LOOKS, battleFrames } from './chars';

const INK = 0x120c18;

function glow(p: PixelCanvas, x: number, y: number, c: RGB, w = 2) {
  p.rect(x, y, w, 1, c);
  p.px(x, y, lighten(c, 0.6));
}

/** A run of chain links from one point to another. */
function chain(p: PixelCanvas, x0: number, y0: number, x1: number, y1: number, c: RGB) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 4));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = y0 + ((y1 - y0) * i) / n;
    p.ellipse(x, y, i % 2 ? 2.2 : 1.4, i % 2 ? 1.4 : 2.2, i % 2 ? c : darken(c, 0.3));
    p.px(x, y, INK);
  }
}

/** A hanging lamp, lit or dead. */
function lamp(p: PixelCanvas, x: number, y: number, c: RGB) {
  p.rect(x - 1, y - 4, 3, 1, 0x6a5a40);
  p.rect(x - 2, y - 3, 5, 6, 0x4a3c2c);
  p.rect(x - 1, y - 2, 3, 4, c);
  p.px(x, y - 1, lighten(c, 0.7));
}

/** One of the heroes, cast in silver and turned to face the party, twice the size. */
function silver(id: 'kael' | 'lyra' | 'tobin' | 'vex', weapon: 'sword' | 'staff' | 'dagger' | 'mace') {
  return (t: RGB) => {
    const f = battleFrames(LOOKS[id], weapon)[0];
    const p = new PixelCanvas(f.w * 2 + 2, f.h * 2 + 4);
    p.ellipse(p.w / 2, p.h - 2, 15, 1.6, 0x26344a);
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        const c = f.get(f.w - 1 - x, y);
        if (c === null) continue;
        const l = (((c >> 16) & 255) * 0.35 + ((c >> 8) & 255) * 0.45 + (c & 255) * 0.2) / 255;
        // ink stays ink; everything else goes to steel, with a little of its own colour left in it
        const steel = l < 0.13 ? 0x0e1424 : mix(mix(darken(t, 0.72), t, Math.min(1, l * 1.35)), 0xffffff, Math.max(0, l - 0.7) * 2);
        p.rect(1 + x * 2, 1 + y * 2, 2, 2, l < 0.13 ? steel : mix(steel, c, 0.22));
      }
    // one streak of light down the glass
    for (let y = 2; y < p.h - 4; y++) for (const o of [4, 5]) {
      const x = Math.round(o + (p.h - y) * 0.6);
      if (p.get(x, y) !== null) p.px(x, y, 0xffffff, 90);
    }
    return p;
  };
}

/** A sentry of Duskhold in a tall helm, with a weapon of his own. */
function sentry(p: PixelCanvas, t: RGB, cx: number) {
  p.rect(cx - 6, 42, 5, 15, darken(t, 0.35));
  p.rect(cx + 2, 42, 5, 15, darken(t, 0.5));
  p.poly([[cx - 9, 20], [cx + 9, 20], [cx + 11, 45], [cx - 11, 45]], (x) => (x < cx ? lighten(t, 0.12) : darken(t, 0.2)));
  p.poly([[cx - 3, 20], [cx + 3, 20], [cx + 4, 44], [cx - 4, 44]], 0x1c1626);
  // the violet eye of the keep on the breast
  p.ellipse(cx, 28, 3.5, 2.2, 0xb088e0);
  p.px(cx, 28, INK);
}

export const ART9: Record<string, (t: RGB) => PixelCanvas> = {
  // the living dark: a puddle of night that stood up, with too many eyes
  livingdark(t) {
    const p = new PixelCanvas(40, 34);
    p.poly([[4, 32], [8, 16], [6, 8], [12, 13], [16, 3], [21, 11], [27, 2], [29, 13], [36, 9], [33, 19], [38, 32]], (x, y) => mix(t, 0x06040c, Math.min(1, Math.abs(x - 20) / 30 + y / 60)));
    for (let i = 0; i < 6; i++) p.ellipse(5 + i * 6, 32, 3.5, 1.6, darken(t, 0.5));
    for (const [x, y, w] of [[13, 15, 3], [23, 14, 3], [18, 20, 2], [27, 21, 2], [10, 23, 2], [30, 16, 2]]) glow(p, x, y, 0xe8d0ff, w);
    p.line(14, 26, 26, 26, 0x8a60b8);
    for (let x = 14; x < 27; x += 3) p.px(x, 27, 0xe8d0ff);
    p.outline(lighten(t, 0.12));
    return p;
  },
  // a clockling: a mantel clock on brass legs, both hands sharpened
  clockling(t) {
    const p = new PixelCanvas(36, 38);
    for (const [x0, x1] of [[13, 5], [17, 13], [20, 24], [24, 32]]) {
      p.line(x0, 26, x1, 31, darken(t, 0.35), 2);
      p.line(x1, 31, x1 + (x1 < 18 ? -1 : 1), 36, darken(t, 0.5));
    }
    p.poly([[9, 27], [9, 10], [18, 1], [27, 10], [27, 27]], (x) => (x < 17 ? 0x7a4a2c : 0x55301e));
    p.ellipse(18, 15, 8, 8, darken(t, 0.2));
    p.ellipse(18, 15, 6.5, 6.5, 0xf0e8d0);
    for (const [x, y] of [[18, 10], [23, 15], [18, 20], [13, 15]]) p.px(x, y, INK);
    glow(p, 14, 14, 0xff4040, 2);
    glow(p, 20, 14, 0xff4040, 2);
    p.line(18, 16, 15, 19, INK);
    p.line(18, 16, 21, 19, INK);
    p.line(9, 18, 1, 9, 0xd8dde8, 2);
    p.line(27, 18, 34, 5, 0xd8dde8, 2);
    p.rect(16, 23, 5, 3, t);
    p.outline(INK);
    return p;
  },
  // the Chainwarden: a gaoler grown into his own gate; hooks and chain for hands, a keyhole for a face
  chainwarden(t) {
    const p = new PixelCanvas(72, 72);
    p.ellipse(35, 70, 24, 2, 0x0c0812);
    // the great door on his back
    p.poly([[13, 8], [57, 8], [60, 60], [10, 60]], (x) => (x % 9 < 1 ? 0x1c1414 : 0x3e2c26));
    for (const y of [16, 34, 52]) p.rect(11, y, 48, 3, 0x5a5a68);
    for (const y of [17, 35, 53]) for (let x = 14; x < 58; x += 8) p.px(x, y, 0xb0b4c4);
    // legs and body, all barrel
    p.rect(23, 52, 9, 16, darken(t, 0.35));
    p.rect(39, 52, 9, 16, darken(t, 0.5));
    p.ellipse(35, 40, 18, 18, shade3(t, 0.3, 0.4));
    for (let y = 30; y < 54; y += 6) p.line(20, y, 50, y, darken(t, 0.45));
    p.ellipse(18, 27, 8, 7, shade3(t, 0.35, 0.35));
    p.ellipse(52, 27, 8, 7, shade3(darken(t, 0.15), 0.3, 0.35));
    // helm with a keyhole
    p.poly([[25, 21], [27, 6], [35, 2], [43, 6], [45, 21], [35, 25]], (x) => (x < 34 ? lighten(t, 0.22) : darken(t, 0.15)));
    p.ellipse(35, 12, 3, 3, INK);
    p.poly([[34, 13], [37, 13], [39, 20], [32, 20]], INK);
    p.px(35, 12, 0xff9040);
    p.px(35, 13, 0xffd080);
    // arms trail off into chain; a hook and an anchor
    p.line(15, 31, 9, 42, darken(t, 0.15), 6);
    p.line(55, 31, 62, 40, darken(t, 0.35), 6);
    chain(p, 8, 45, 6, 62, 0x9aa0b4);
    p.line(6, 62, 3, 66, 0xc8d0e0, 2);
    p.line(3, 66, 8, 69, 0xc8d0e0, 2);
    chain(p, 63, 43, 65, 56, 0x9aa0b4);
    p.line(65, 56, 65, 68, 0xb0b8cc, 2);
    p.line(59, 63, 65, 69, 0xb0b8cc, 2);
    p.line(71, 63, 65, 69, 0xb0b8cc, 2);
    chain(p, 21, 32, 48, 50, 0x8a90a4);
    chain(p, 49, 31, 24, 52, 0x8a90a4);
    p.outline(INK);
    return p;
  },
  // the Lampeater: a moon-jawed thing all throat, its belly hung with the lamps it has swallowed
  lampeater(t) {
    const p = new PixelCanvas(74, 66);
    p.ellipse(37, 64, 28, 2, 0x08050c);
    const skin = (x: number, y: number) => mix(lighten(t, 0.08), darken(t, 0.45), Math.min(1, Math.max(0, (x + y) / 110)));
    // hands like roots
    for (const s of [-1, 1]) {
      p.line(37 + s * 22, 34, 37 + s * 33, 46, darken(t, 0.1), 6);
      p.line(37 + s * 33, 46, 37 + s * 31, 60, darken(t, 0.2), 4);
      for (const d of [-4, 0, 4]) p.line(37 + s * 31, 58, 37 + s * 31 + d, 64, lighten(t, 0.15), 1);
    }
    p.ellipse(37, 38, 27, 26, skin);
    p.poly([[14, 24], [6, 6], [24, 14]], skin);
    p.poly([[60, 24], [68, 6], [50, 14]], skin);
    // the mouth, from ear to ear, with a glow down in it
    p.ellipse(37, 40, 21, 17, 0x05030a);
    p.ellipse(37, 47, 14, 8, 0x4a2410);
    p.ellipse(37, 49, 9, 5, 0xa85a1c);
    p.ellipse(37, 50, 5, 3, 0xffc050);
    for (let i = 0; i < 9; i++) {
      const x = 19 + i * 4;
      const y = 40 - Math.sqrt(Math.max(0, 1 - ((x + 2 - 37) / 21) ** 2)) * 16;
      p.poly([[x, y], [x + 4, y], [x + 2, y + 7]], 0xe8e0d0);
      const yb = 40 + Math.sqrt(Math.max(0, 1 - ((x + 2 - 37) / 21) ** 2)) * 16;
      p.poly([[x, yb], [x + 4, yb], [x + 2, yb - 5]], 0xc8bca8);
    }
    lamp(p, 28, 45, 0xffb040);
    lamp(p, 46, 44, 0xffd070);
    lamp(p, 37, 38, 0x8a5a30);
    // small mean eyes, high up
    for (const [x, y] of [[24, 17], [31, 14], [42, 14], [49, 17]]) glow(p, x, y, 0xfff0a0, 3);
    p.outline(lighten(t, 0.18));
    return p;
  },
  silverkael: silver('kael', 'sword'),
  silverlyra: silver('lyra', 'staff'),
  silvertobin: silver('tobin', 'mace'),
  silvervex: silver('vex', 'dagger'),
  // the Stopped Hour: a clock tower's face on a robe of weights and pendulums, four bells for a crown
  stoppedhour(t) {
    const p = new PixelCanvas(66, 78);
    p.ellipse(33, 76, 20, 2, 0x0c0812);
    // the case, a long robe of dark wood
    p.poly([[20, 34], [46, 34], [54, 74], [44, 71], [33, 75], [22, 71], [12, 74]], (x) => (x < 32 ? 0x5a3626 : 0x3a2018));
    p.poly([[27, 40], [39, 40], [42, 68], [24, 68]], 0x140c10);
    p.line(33, 40, 29, 60, t, 1);
    p.ellipse(29, 62, 4, 4, shade3(lighten(t, 0.15), 0.4, 0.3));
    for (const [x, y] of [[25, 52], [40, 56]]) {
      p.line(x, 40, x, y, 0x8a8a98);
      p.rect(x - 1, y, 3, 6, 0xb0b4c0);
    }
    // the face: gone half past, a mouth where the six should be
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      p.line(33 + Math.cos(a) * 17, 22 + Math.sin(a) * 17, 33 + Math.cos(a) * 21, 22 + Math.sin(a) * 21, darken(t, 0.1), 2);
    }
    p.ellipse(33, 22, 18, 18, shade3(t, 0.35, 0.35));
    p.ellipse(33, 22, 15, 15, 0xf0e6cc);
    p.ellipse(34, 23, 13, 13, 0xe0d2b0);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      p.rect(33 + Math.cos(a) * 12, 22 + Math.sin(a) * 12, 2, 2, INK);
    }
    p.ellipse(27, 19, 3, 3.5, INK);
    p.ellipse(39, 19, 3, 3.5, INK);
    glow(p, 26, 19, 0xff5030);
    glow(p, 38, 19, 0xff5030);
    p.poly([[28, 28], [38, 28], [33, 33]], INK);
    p.line(33, 23, 40, 12, 0x8a1c2c, 2);
    p.line(33, 23, 24, 27, 0x8a1c2c, 1);
    // arms are the two hands of another clock
    p.line(20, 40, 5, 28, 0xd8dde8, 2);
    p.poly([[5, 32], [1, 20], [9, 26]], 0xe8ecf4);
    p.line(46, 40, 60, 52, 0xb8c0d0, 2);
    p.poly([[57, 54], [65, 63], [62, 50]], 0xc8d0de);
    // bells
    for (const [x, y] of [[19, 5], [28, 1], [38, 1], [47, 5]]) {
      p.poly([[x - 3, y + 5], [x, y - 1], [x + 3, y + 5]], 0xe8c060);
      p.px(x, y + 6, 0x7a5a20);
    }
    p.outline(INK);
    return p;
  },
  // Lord Morvane at the last: the Keeper's old armour under the robe, crown of black glass, the mouth on his breastplate
  keepermorvane(t) {
    const p = new PixelCanvas(76, 80);
    p.ellipse(37, 78, 26, 2, 0x08050c);
    // the great cloak, stars drowning in it
    p.poly([[37, 14], [58, 28], [73, 74], [63, 70], [54, 77], [37, 72], [20, 77], [11, 70], [1, 74], [16, 28]], (x, y) => mix(t, 0x08040e, Math.min(1, Math.abs(x - 37) / 60 + y / 150)));
    const r = rng(9);
    for (let i = 0; i < 26; i++) {
      const x = 6 + Math.floor(r() * 62);
      const y = 34 + Math.floor(r() * 36);
      if (p.get(x, y) !== null) p.px(x, y, i % 3 ? lighten(t, 0.35) : 0xe8d8ff);
    }
    // legs, plate, tabard
    p.rect(27, 56, 7, 20, 0x3a3848);
    p.rect(41, 56, 7, 20, 0x2a2836);
    p.rect(28, 58, 2, 14, 0x6a6880);
    p.poly([[23, 27], [51, 27], [47, 58], [27, 58]], (x) => (x < 35 ? 0x5c5a70 : 0x403e50));
    p.poly([[29, 44], [45, 44], [48, 68], [37, 72], [26, 68]], (x) => (x < 36 ? mix(t, 0x8a1c3c, 0.4) : darken(t, 0.2)));
    p.line(37, 46, 37, 70, 0xc8a040);
    // the mouth in the breastplate, and the light behind its teeth
    p.ellipse(37, 37, 9, 6, 0x0a0410);
    p.ellipse(37, 38, 6, 3, mix(t, 0xff3070, 0.6));
    for (let x = 29; x < 45; x += 3) {
      p.poly([[x, 32], [x + 2, 32], [x + 1, 36]], 0xe8e0d0);
      p.poly([[x, 42], [x + 2, 42], [x + 1, 39]], 0xd0c4b4);
    }
    // pauldrons like broken lanterns
    p.ellipse(20, 28, 8, 6, shade3(0x6a6880, 0.35, 0.35));
    p.ellipse(54, 28, 8, 6, shade3(0x504e64, 0.3, 0.35));
    p.poly([[13, 25], [10, 13], [18, 22]], 0x8a7ab0);
    p.poly([[61, 25], [64, 13], [56, 22]], 0x6a5a90);
    // a tired human face, silver hair, crown of black glass
    p.poly([[28, 10], [46, 10], [48, 27], [26, 27]], 0xb8b8d0);
    p.ellipse(37, 17, 6, 7.5, 0xd8c8c8);
    p.rect(32, 21, 11, 5, 0xc8c8dc);
    p.rect(35, 21, 5, 1, 0x6a4a58);
    p.rect(33, 16, 3, 1, 0x3a2838);
    p.rect(39, 16, 3, 1, 0x3a2838);
    glow(p, 33, 17, 0xb060ff);
    glow(p, 39, 17, 0xb060ff);
    p.rect(28, 8, 18, 3, 0x2a2040);
    for (const [x, h] of [[28, 6], [32, 4], [36, 9], [41, 4], [44, 6]]) p.poly([[x, 9], [x + 1.5, 9 - h], [x + 3, 9]], x < 36 ? 0x7a60b0 : 0x4a3878);
    p.px(37, 4, 0xe8d0ff);
    // sword arm, and a dead lantern in the other
    p.line(56, 32, 62, 44, 0x504e64, 5);
    p.poly([[61, 46], [73, 4], [66, 47]], (x) => (x < 66 ? 0x9a90c0 : 0xe0d8f8));
    p.rect(58, 45, 11, 2, 0xc8a040);
    p.rect(62, 47, 3, 6, 0x3a2a20);
    p.line(18, 32, 11, 44, 0x6a6880, 5);
    p.line(10, 46, 10, 50, 0xc8a040);
    p.rect(6, 50, 9, 11, 0x7a6428);
    p.rect(8, 52, 5, 7, 0x1a1020);
    p.px(10, 57, mix(t, 0xffc060, 0.7));
    p.outline(INK);
    return p;
  },
  // the Rider in Black: lance, plume and a horse with no head to speak of
  riderblack(t) {
    const p = new PixelCanvas(80, 72);
    p.ellipse(38, 70, 28, 2, 0x08050c);
    // horse
    for (const [x0, x1, y1] of [[22, 16, 69], [29, 31, 69], [48, 46, 69], [55, 61, 66]]) {
      p.line(x0, 48, x1, y1 - 8, darken(t, 0.25), 5);
      p.line(x1, y1 - 8, x1 + 1, y1, darken(t, 0.4), 4);
      p.rect(x1 - 1, y1 - 1, 5, 2, 0x8a80a0);
    }
    p.ellipse(39, 42, 23, 11, shade3(lighten(t, 0.06), 0.25, 0.4));
    p.poly([[52, 38], [60, 18], [68, 20], [64, 42]], (x) => (x < 60 ? lighten(t, 0.12) : darken(t, 0.15)));
    // where the head should be, violet fire
    p.ellipse(65, 15, 6, 6, 0x5a30a0);
    p.poly([[60, 14], [63, 2], [66, 9], [70, 1], [71, 15]], 0x9050e0);
    p.poly([[63, 14], [66, 7], [69, 14]], 0xe0c0ff);
    p.poly([[17, 38], [4, 34], [8, 46], [3, 56], [14, 50]], 0x7040c0);
    p.poly([[24, 34], [52, 34], [55, 50], [38, 46], [21, 52]], 0x4a1428);
    p.line(22, 51, 55, 50, 0xb08838);
    // rider
    p.poly([[30, 16], [46, 16], [48, 36], [28, 36]], (x) => (x < 37 ? lighten(t, 0.22) : t));
    p.poly([[30, 17], [16, 28], [10, 46], [24, 40], [30, 34]], (_x, y) => mix(t, 0x08050c, y / 70));
    p.rect(33, 34, 7, 14, darken(t, 0.1));
    p.ellipse(28, 19, 5, 4, shade3(lighten(t, 0.2), 0.3, 0.3));
    p.ellipse(47, 19, 5, 4, shade3(lighten(t, 0.1), 0.3, 0.3));
    p.poly([[32, 15], [33, 4], [38, 1], [43, 4], [44, 15]], (x) => (x < 37 ? lighten(t, 0.3) : lighten(t, 0.05)));
    p.rect(36, 8, 8, 2, INK);
    glow(p, 38, 8, 0xc060ff, 2);
    glow(p, 41, 8, 0xc060ff, 2);
    p.poly([[36, 2], [22, 0], [16, 8], [30, 5]], 0x8a1c3c);
    // lance across everything
    p.line(28, 32, 78, 24, 0xb8b0d0, 2);
    p.poly([[68, 23], [79, 23], [69, 28]], 0xf0e8ff);
    p.poly([[45, 26], [50, 24], [51, 33], [46, 33]], 0xb08838);
    p.outline(INK);
    return p;
  },
  // the Answerer: a wellhead that opened its eyes; faces in the water, all of them speaking
  answerer(t) {
    const p = new PixelCanvas(74, 74);
    // the ring of stones
    p.ellipse(37, 62, 34, 10, 0x4a5058);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      p.ellipse(37 + Math.cos(a) * 30, 62 + Math.sin(a) * 7.5, 4.5, 3, i % 2 ? 0x6a727c : 0x5a626c);
    }
    p.ellipse(37, 61, 24, 5.5, darken(t, 0.6));
    // a pillar of water going up into a crown of hands
    p.poly([[18, 61], [25, 34], [21, 16], [37, 5], [53, 16], [49, 34], [56, 61]], (x, y) => mix(lighten(t, 0.18), darken(t, 0.35), Math.min(1, Math.abs(x - 33) / 24 + y / 160)));
    for (const s of [-1, 1]) {
      p.line(37 + s * 13, 28, 37 + s * 25, 20, t, 4);
      p.line(37 + s * 25, 20, 37 + s * 29, 7, lighten(t, 0.1), 3);
      for (const d of [-3, 0, 3]) p.line(37 + s * 29, 8, 37 + s * 29 + d, 1, lighten(t, 0.3), 1);
      p.line(37 + s * 14, 42, 37 + s * 27, 48, darken(t, 0.1), 3);
      for (const d of [-2, 1, 4]) p.line(37 + s * 27, 48, 37 + s * 32, 47 + d, lighten(t, 0.2), 1);
    }
    // faces, open-mouthed
    const face = (x: number, y: number, r: number) => {
      p.ellipse(x, y, r, r * 1.2, lighten(t, 0.45));
      p.ellipse(x - r * 0.4, y - r * 0.25, r * 0.22 + 0.5, r * 0.3 + 0.4, INK);
      p.ellipse(x + r * 0.4, y - r * 0.25, r * 0.22 + 0.5, r * 0.3 + 0.4, INK);
      p.ellipse(x, y + r * 0.55, r * 0.3 + 0.3, r * 0.45, INK);
    };
    face(37, 17, 8);
    face(29, 34, 5);
    face(45, 37, 5.5);
    face(34, 49, 4.5);
    face(48, 53, 3.5);
    face(24, 54, 3);
    glow(p, 33, 15, 0xa0fff0);
    glow(p, 39, 15, 0xa0fff0);
    for (const [x, y] of [[12, 30], [63, 34], [17, 9], [58, 26], [9, 45], [66, 52]]) p.px(x, y, 0xc0fff4);
    p.outline(INK);
    return p;
  },
  // bounty: Old Gatebreaker, a siege beast with a ram where its face was
  gatebreaker(t) {
    const p = new PixelCanvas(78, 58);
    p.ellipse(37, 56, 32, 2, 0x100a0a);
    for (const [x, c] of [[16, 0.35], [27, 0.5], [46, 0.35], [56, 0.5]] as const) {
      p.rect(x, 38, 8, 17, darken(t, c));
      p.rect(x - 1, 53, 10, 3, 0x2a201c);
    }
    p.ellipse(36, 28, 29, 18, shade3(t, 0.25, 0.45));
    // slag plates with fire in the seams
    for (const [x, y, w] of [[14, 14, 12], [28, 9, 14], [43, 12, 12], [10, 26, 11], [24, 23, 14], [40, 25, 13]]) {
      p.rect(x, y, w, 9, 0x3a3034);
      p.rect(x, y, w, 2, 0x5a4c4c);
      p.line(x, y + 9, x + w, y + 9, 0xf07030);
      p.px(x + w / 2, y + 9, 0xffd070);
    }
    // broken siege chains and a harness
    chain(p, 20, 8, 12, 40, 0x8a8a98);
    // the ram
    p.ellipse(61, 32, 10, 11, shade3(darken(t, 0.1), 0.3, 0.4));
    p.poly([[62, 20], [77, 24], [77, 40], [62, 43]], (_x, y) => (y < 31 ? 0xa0a4b4 : 0x6a6e80));
    for (const y of [25, 31, 37]) p.rect(66, y, 11, 1, 0x40424e);
    p.poly([[56, 23], [50, 8], [62, 21]], 0xe8dcc0);
    p.poly([[64, 21], [66, 5], [70, 22]], 0xd0c0a0);
    glow(p, 58, 29, 0xffa030, 3);
    p.outline(INK);
    return p;
  },
  // bounty: the Soot Mother, a chimney of skirts with brooms for arms
  sootmother(t) {
    const p = new PixelCanvas(62, 68);
    p.ellipse(31, 66, 26, 2, 0x08050c);
    p.poly([[24, 26], [38, 26], [58, 64], [49, 60], [40, 66], [31, 61], [22, 66], [13, 60], [4, 64]], (x, y) => mix(lighten(t, 0.08), 0x0c080e, Math.min(1, (y - 20) / 60 + (x > 31 ? 0.15 : 0))));
    // little eyes in the folds
    for (const [x, y] of [[17, 50], [20, 57], [31, 48], [36, 55], [44, 51], [27, 60], [47, 58]]) glow(p, x, y, 0xffc070);
    p.poly([[22, 18], [40, 18], [38, 32], [24, 32]], (x) => (x < 31 ? lighten(t, 0.2) : t));
    p.poly([[25, 26], [37, 26], [40, 48], [22, 48]], 0x8a8690);
    p.rect(26, 34, 5, 4, 0x4a4650);
    // broom arms
    p.line(23, 22, 9, 34, 0x7a5a34, 2);
    p.poly([[11, 32], [6, 31], [0, 46], [5, 44], [8, 49], [12, 38]], 0xb08a48);
    p.line(39, 22, 54, 14, 0x7a5a34, 2);
    p.poly([[52, 17], [53, 11], [61, 2], [60, 10], [62, 16], [57, 17]], 0xb08a48);
    // face like a banked fire, kerchief
    p.ellipse(31, 12, 7, 8, 0x1a1418);
    p.ellipse(28, 12, 1.8, 2.2, 0xff8030);
    p.ellipse(34, 12, 1.8, 2.2, 0xff8030);
    p.px(28, 12, 0xffe890);
    p.px(34, 12, 0xffe890);
    p.line(28, 17, 34, 17, 0xff6020);
    p.poly([[22, 11], [31, 1], [40, 11], [37, 7], [31, 5], [25, 7]], 0xa04048);
    p.poly([[38, 9], [46, 12], [40, 14]], 0x803038);
    const r = rng(3);
    for (let i = 0; i < 14; i++) p.ellipse(6 + r() * 50, 2 + r() * 40, 1, 1, i % 3 ? 0x2a2430 : 0xff9040);
    p.outline(INK);
    return p;
  },
  // bounty: Sergeant Gaunt, all elbows and halberd
  gaunt(t) {
    const p = new PixelCanvas(44, 60);
    p.ellipse(22, 58, 13, 1.6, 0x0c0812);
    sentry(p, t, 21);
    p.poly([[15, 19], [16, 3], [21, 0], [26, 3], [27, 19]], (x) => (x < 21 ? lighten(t, 0.3) : t));
    p.rect(17, 9, 9, 2, INK);
    glow(p, 19, 9, 0xffe060);
    glow(p, 23, 9, 0xffe060);
    p.line(12, 23, 7, 38, t, 3);
    p.line(30, 23, 36, 30, darken(t, 0.2), 3);
    p.line(37, 57, 37, 4, 0x6a4a30, 2);
    p.poly([[37, 4], [43, 9], [42, 17], [37, 15]], 0xd0d8e8);
    p.poly([[36, 2], [38, 2], [37, -4]], 0xd0d8e8);
    p.poly([[36, 7], [30, 10], [36, 13]], 0xa8b0c4);
    p.outline(INK);
    return p;
  },
  // and Corporal Grim, short, wide, with a fire pot on a chain
  grim(t) {
    const p = new PixelCanvas(48, 58);
    p.ellipse(23, 56, 16, 1.6, 0x0c0812);
    sentry(p, t, 22);
    p.ellipse(22, 34, 14, 12, shade3(t, 0.25, 0.4));
    p.rect(9, 36, 27, 3, 0x2a1c18);
    p.rect(20, 35, 5, 5, 0xd0a840);
    p.poly([[11, 20], [13, 8], [22, 5], [31, 8], [33, 20]], (x) => (x < 21 ? lighten(t, 0.22) : darken(t, 0.1)));
    p.rect(14, 13, 17, 2, INK);
    glow(p, 17, 13, 0xffe060);
    glow(p, 25, 13, 0xffe060);
    p.poly([[13, 9], [6, 2], [17, 7]], 0xe0d4b8);
    p.poly([[31, 9], [38, 2], [27, 7]], 0xc8bc9c);
    p.line(9, 26, 4, 38, darken(t, 0.1), 5);
    p.line(35, 26, 41, 32, darken(t, 0.3), 5);
    chain(p, 42, 34, 43, 43, 0x9a9aa8);
    p.ellipse(43, 48, 4.5, 4.5, 0x3a3038);
    p.ellipse(43, 45, 3, 2, 0xff9030);
    p.px(43, 44, 0xffe890);
    p.outline(INK);
    return p;
  },
};
