/**
 * Monster battle sprites, built from shaded shapes with a dark outline.
 * Each takes the monster's tint so one shape serves several monsters.
 */
import { ART8 } from './monsters8';
import { ART9 } from './monsters9';
import { ART10 } from './monsters10';
import { PixelCanvas, darken, lighten, mix, shade3, type RGB } from '../engine/pixel';
import { INK, eye, glowEye, type Art } from './monsterparts';
import { BOSS_ART } from './bosses';
import { ART7 } from './monsters7';

const ART: Record<string, Art> = {
  ...ART7,
  slime(t) {
    const p = new PixelCanvas(28, 24);
    p.ellipse(14, 22, 12, 2, darken(t, 0.6));
    p.poly(
      [
        [2, 22],
        [5, 11],
        [10, 5],
        [14, 3],
        [18, 5],
        [23, 11],
        [26, 22],
      ],
      (x, y) => {
        const nx = (x - 14) / 12;
        const ny = (y - 13) / 10;
        return shade3(t, 0.3, 0.3)(nx, ny);
      },
    );
    p.ellipse(9, 9, 2.5, 1.8, lighten(t, 0.7));
    p.px(8, 8, 0xffffff);
    eye(p, 9, 13, 0xffffff, 3);
    eye(p, 16, 13, 0xffffff, 3);
    p.rect(12, 18, 4, 1, darken(t, 0.5));
    p.outline(INK);
    return p;
  },
  bat(t) {
    const p = new PixelCanvas(34, 22);
    const wing = (dir: 1 | -1) => {
      const cx = 17;
      p.poly(
        [
          [cx, 8],
          [cx + dir * 16, 3],
          [cx + dir * 14, 10],
          [cx + dir * 11, 8],
          [cx + dir * 10, 14],
          [cx + dir * 6, 11],
          [cx + dir * 4, 15],
        ],
        (x) => (Math.abs(x - cx) > 9 ? darken(t, 0.25) : t),
      );
    };
    wing(1);
    wing(-1);
    p.ellipse(17, 11, 5, 5.5, shade3(darken(t, 0.1), 0.3, 0.35));
    p.poly(
      [
        [13, 7],
        [13, 2],
        [15, 6],
      ],
      t,
    );
    p.poly(
      [
        [21, 7],
        [21, 2],
        [19, 6],
      ],
      t,
    );
    glowEye(p, 14, 10, 0xffe040);
    glowEye(p, 19, 10, 0xffe040);
    p.px(15, 14, 0xffffff);
    p.px(19, 14, 0xffffff);
    p.outline(INK);
    return p;
  },
  hare(t) {
    const p = new PixelCanvas(30, 28);
    p.ellipse(15, 26, 10, 1.8, darken(t, 0.7));
    p.ellipse(16, 19, 10, 7, shade3(t, 0.25, 0.35));
    p.ellipse(9, 13, 6, 5.5, shade3(t, 0.25, 0.35));
    p.ellipse(7, 4.5, 1.8, 5, shade3(t, 0.2, 0.3));
    p.ellipse(11, 4, 1.8, 5, shade3(t, 0.2, 0.3));
    p.ellipse(7, 5, 0.8, 3.5, 0xe8a0a0);
    p.ellipse(25.5, 17, 2.5, 2.5, 0xf0f0f0);
    // thorns along the back
    for (const [x, y] of [
      [14, 11],
      [18, 11],
      [22, 13],
    ])
      p.poly(
        [
          [x - 2, y + 2],
          [x, y - 3],
          [x + 2, y + 2],
        ],
        0x4a7a2a,
      );
    eye(p, 6, 12, 0xc02020, 2);
    p.px(4, 15, 0xf0a0a0);
    p.rect(10, 24, 4, 2, darken(t, 0.2));
    p.rect(19, 24, 4, 2, darken(t, 0.2));
    p.outline(INK);
    return p;
  },
  goblin(t) {
    const p = new PixelCanvas(30, 38);
    p.ellipse(15, 36, 9, 1.8, 0x201820);
    // legs
    p.rect(10, 28, 4, 7, 0x5a3a22);
    p.rect(17, 28, 4, 7, 0x5a3a22);
    // body (tunic)
    p.poly(
      [
        [8, 28],
        [10, 17],
        [20, 17],
        [22, 28],
      ],
      (x) => (x < 15 ? 0x8a5a30 : 0x6a4422),
    );
    p.rect(9, 25, 13, 2, 0x3a2418);
    // head
    p.ellipse(15, 11, 7, 6.5, shade3(t, 0.25, 0.35));
    p.poly(
      [
        [8, 9],
        [1, 6],
        [8, 13],
      ],
      t,
    );
    p.poly(
      [
        [22, 9],
        [29, 6],
        [22, 13],
      ],
      darken(t, 0.2),
    );
    glowEye(p, 11, 10, 0xffe040);
    glowEye(p, 17, 10, 0xffe040);
    p.rect(12, 15, 6, 1, INK);
    p.px(13, 16, 0xffffff);
    p.px(16, 16, 0xffffff);
    // club
    p.line(24, 30, 27, 16, 0x7a4a22, 2);
    p.ellipse(27.5, 15, 2.5, 3.5, 0x9a6a3a);
    p.ellipse(7, 22, 2, 2, shade3(t, 0.2, 0.3));
    p.ellipse(23, 24, 2, 2, shade3(t, 0.2, 0.3));
    p.outline(INK);
    return p;
  },
  mushroom(t) {
    const p = new PixelCanvas(30, 32);
    p.ellipse(15, 30, 9, 1.6, 0x201820);
    p.poly(
      [
        [10, 30],
        [11, 15],
        [19, 15],
        [20, 30],
      ],
      (x) => (x < 15 ? 0xf0e0c0 : 0xc8b898),
    );
    p.ellipse(15, 12, 14, 9, shade3(t, 0.25, 0.35));
    p.rect(1, 12, 28, 3, darken(t, 0.4));
    for (const [x, y, r] of [
      [9, 8, 2.2],
      [18, 6, 2.6],
      [23, 11, 1.8],
      [5, 12, 1.4],
    ])
      p.ellipse(x, y, r, r * 0.8, 0xfff0e8);
    eye(p, 12, 19, INK, 2);
    eye(p, 17, 19, INK, 2);
    p.rect(13, 24, 4, 1, 0x8a6a5a);
    p.outline(INK);
    return p;
  },
  crab(t) {
    const p = new PixelCanvas(38, 26);
    p.ellipse(19, 24, 14, 2, 0x201820);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) p.line(19 + s * (6 + k * 3), 18, 19 + s * (10 + k * 3), 23, darken(t, 0.3), 2);
      p.line(19 + s * 9, 14, 19 + s * 14, 8, t, 2);
      p.ellipse(19 + s * 15, 6, 4, 3.5, shade3(lighten(t, 0.1), 0.3, 0.35));
      p.rect(19 + s * 15 - 1, 2, 2, 3, 0x000000 + INK);
    }
    p.ellipse(19, 15, 11, 7, shade3(t, 0.3, 0.35));
    for (const x of [13, 18, 23]) p.ellipse(x, 12, 2, 1.5, lighten(t, 0.25));
    p.line(16, 8, 15, 4, INK);
    p.line(22, 8, 23, 4, INK);
    eye(p, 14, 3, 0xffffff, 2);
    eye(p, 22, 3, 0xffffff, 2);
    p.outline(INK);
    return p;
  },
  toad(t) {
    const p = new PixelCanvas(72, 56);
    p.ellipse(36, 53, 30, 3, 0x182014);
    // back legs
    p.ellipse(13, 42, 11, 10, shade3(darken(t, 0.1), 0.2, 0.35));
    p.ellipse(59, 42, 11, 10, shade3(darken(t, 0.1), 0.2, 0.35));
    // body
    p.ellipse(36, 34, 28, 19, shade3(t, 0.25, 0.35));
    // belly
    p.ellipse(36, 42, 18, 10, shade3(0xd8d090, 0.15, 0.25));
    // moss on the back
    for (const [x, y, r] of [
      [22, 20, 6],
      [34, 16, 7],
      [47, 19, 6],
      [28, 24, 4],
      [42, 24, 4],
    ])
      p.ellipse(x, y, r, r * 0.7, shade3(0x3a7a2a, 0.3, 0.3));
    for (let i = 0; i < 12; i++) p.px(18 + ((i * 7) % 34), 15 + ((i * 5) % 10), 0x8ad05a);
    // eyes on top
    for (const x of [22, 50]) {
      p.ellipse(x, 18, 6, 6, shade3(t, 0.3, 0.3));
      p.ellipse(x, 18, 4, 4, 0xf0d040);
      p.rect(x - 1, 16, 2, 5, INK);
    }
    // mouth
    p.line(16, 34, 56, 34, INK);
    p.line(16, 34, 14, 31, INK);
    p.line(56, 34, 58, 31, INK);
    // front feet
    p.ellipse(24, 51, 5, 2.5, darken(t, 0.2));
    p.ellipse(48, 51, 5, 2.5, darken(t, 0.2));
    p.outline(INK);
    return p;
  },
  wolf(t) {
    const p = new PixelCanvas(42, 30);
    p.ellipse(21, 28, 16, 2, 0x201820);
    p.rect(9, 18, 3, 9, darken(t, 0.25));
    p.rect(29, 18, 3, 9, darken(t, 0.25));
    p.ellipse(22, 16, 13, 7, shade3(t, 0.25, 0.35));
    p.rect(13, 19, 3, 8, t);
    p.rect(25, 19, 3, 8, t);
    // tail
    p.poly(
      [
        [34, 13],
        [41, 6],
        [39, 15],
      ],
      darken(t, 0.1),
    );
    // head
    p.ellipse(8, 11, 7, 6, shade3(t, 0.25, 0.35));
    p.poly(
      [
        [3, 10],
        [-1, 14],
        [4, 16],
      ],
      lighten(t, 0.15),
    );
    p.poly(
      [
        [6, 6],
        [7, 0],
        [10, 6],
      ],
      t,
    );
    p.poly(
      [
        [10, 6],
        [12, 1],
        [14, 7],
      ],
      darken(t, 0.2),
    );
    glowEye(p, 5, 9, 0xffd030);
    p.px(1, 13, INK);
    p.px(3, 16, 0xffffff);
    p.outline(INK);
    return p;
  },
  pixie(t) {
    const p = new PixelCanvas(30, 30);
    for (const s of [-1, 1]) {
      p.ellipse(15 + s * 8, 10, 7, 5, mix(t, 0xffffff, 0.4));
      p.ellipse(15 + s * 6, 19, 5, 4, mix(t, 0xffffff, 0.2));
      p.ellipse(15 + s * 9, 9, 2, 1.5, darken(t, 0.3));
    }
    p.ellipse(15, 18, 3, 6, shade3(darken(t, 0.2), 0.25, 0.3));
    p.ellipse(15, 9, 4, 4, shade3(0xf8d8c0, 0.2, 0.25));
    p.line(13, 5, 11, 1, INK);
    p.line(17, 5, 19, 1, INK);
    eye(p, 13, 8, INK, 1);
    eye(p, 16, 8, INK, 1);
    p.outline(INK);
    return p;
  },
  skeleton(t) {
    const p = new PixelCanvas(30, 42);
    p.ellipse(15, 40, 9, 1.6, 0x201820);
    p.line(12, 28, 10, 39, t, 2);
    p.line(18, 28, 20, 39, t, 2);
    p.rect(10, 26, 10, 3, darken(t, 0.15));
    p.rect(14, 15, 2, 12, t);
    for (let y = 16; y < 25; y += 3) p.rect(10, y, 10, 1, t);
    p.line(10, 16, 5, 26, t, 2);
    p.line(20, 16, 24, 24, t, 2);
    // weapon / staff
    p.line(25, 34, 26, 10, 0x9a9aa8, 2);
    p.ellipse(15, 9, 6, 6, shade3(t, 0.2, 0.35));
    p.rect(11, 12, 8, 3, t);
    p.rect(11, 8, 3, 3, INK);
    p.rect(16, 8, 3, 3, INK);
    p.px(12, 9, 0xff4040);
    p.px(17, 9, 0xff4040);
    for (let x = 12; x < 19; x += 2) p.px(x, 13, INK);
    p.outline(INK);
    return p;
  },
  wisp(t) {
    const p = new PixelCanvas(28, 34);
    p.poly(
      [
        [14, 0],
        [22, 12],
        [24, 20],
        [20, 28],
        [14, 33],
        [8, 28],
        [4, 20],
        [6, 12],
      ],
      (x, y) => mix(lighten(t, 0.6), t, Math.min(1, Math.hypot(x - 14, y - 20) / 12)),
    );
    p.ellipse(14, 21, 5, 5, 0xffffff);
    eye(p, 11, 19, INK, 2);
    eye(p, 15, 19, INK, 2);
    p.outline(darken(t, 0.6));
    return p;
  },
  harpy(t) {
    const p = new PixelCanvas(44, 40);
    for (const s of [-1, 1]) {
      p.poly(
        [
          [22, 14],
          [22 + s * 21, 4],
          [22 + s * 20, 14],
          [22 + s * 16, 13],
          [22 + s * 15, 20],
          [22 + s * 10, 18],
          [22 + s * 7, 24],
        ],
        (x) => (Math.abs(x - 22) > 12 ? darken(t, 0.3) : t),
      );
    }
    p.ellipse(22, 20, 6, 9, shade3(lighten(t, 0.2), 0.2, 0.3));
    p.line(19, 28, 17, 36, 0xd8b040, 2);
    p.line(25, 28, 27, 36, 0xd8b040, 2);
    p.ellipse(22, 9, 5, 5, shade3(0xf0c8a8, 0.2, 0.3));
    p.poly(
      [
        [17, 8],
        [22, 2],
        [27, 8],
        [27, 14],
        [25, 9],
        [19, 9],
        [17, 14],
      ],
      0x8a2a4a,
    );
    glowEye(p, 19, 9, 0xff3030);
    glowEye(p, 23, 9, 0xff3030);
    p.outline(INK);
    return p;
  },
  sable(t) {
    // Sable: a tall woman in black plate, long silver hair, crimson sash, a blade in each hand
    const p = new PixelCanvas(48, 62);
    p.ellipse(24, 60, 14, 2, 0x100818);
    // hair falling behind the shoulders
    p.poly(
      [
        [16, 6],
        [32, 6],
        [34, 34],
        [14, 34],
      ],
      (x) => (x < 22 ? 0xd8dce8 : 0xa8acc0),
    );
    // armoured legs and a long tasset skirt
    p.rect(18, 42, 5, 16, darken(t, 0.1));
    p.rect(25, 42, 5, 16, darken(t, 0.3));
    p.rect(17, 56, 6, 3, lighten(t, 0.15));
    p.rect(25, 56, 6, 3, t);
    p.poly(
      [
        [16, 32],
        [32, 32],
        [35, 48],
        [13, 48],
      ],
      (x) => (x < 24 ? lighten(t, 0.12) : darken(t, 0.2)),
    );
    // breastplate, narrow at the waist
    p.poly(
      [
        [15, 16],
        [33, 16],
        [30, 33],
        [18, 33],
      ],
      (x) => (x < 20 ? lighten(t, 0.25) : x > 28 ? darken(t, 0.25) : lighten(t, 0.08)),
    );
    p.line(24, 18, 24, 31, lighten(t, 0.35));
    // crimson sash over the hip
    p.poly(
      [
        [17, 31],
        [31, 29],
        [31, 32],
        [17, 34],
      ],
      0xa01830,
    );
    p.line(29, 32, 32, 44, 0x801020, 2);
    // spiked pauldrons
    p.ellipse(13, 18, 5, 3.5, shade3(t, 0.35, 0.3));
    p.ellipse(35, 18, 5, 3.5, shade3(t, 0.35, 0.3));
    p.px(9, 15, lighten(t, 0.4));
    p.px(39, 15, lighten(t, 0.4));
    // arms down to the blades
    p.line(12, 21, 9, 32, darken(t, 0.1), 3);
    p.line(36, 21, 39, 32, darken(t, 0.3), 3);
    // face, framed by hair, with a silver circlet
    p.ellipse(24, 10, 5, 6, 0xd8c8c8);
    p.rect(19, 5, 10, 2, 0xd8dce8);
    p.rect(19, 7, 10, 1, 0xa0a8c0);
    p.px(24, 7, 0xff3050);
    p.rect(21, 10, 2, 1, 0x501030);
    p.rect(26, 10, 2, 1, 0x501030);
    p.rect(23, 14, 3, 1, 0x903040);
    p.rect(18, 7, 2, 10, 0xd8dce8);
    p.rect(29, 7, 2, 10, 0xa8acc0);
    // two long blades, edges catching red light
    p.line(9, 33, 2, 6, 0xd8dde8, 2);
    p.line(3, 6, 2, 5, 0xff6070);
    p.rect(6, 32, 6, 2, 0x6a1a2a);
    p.line(39, 33, 46, 6, 0xd8dde8, 2);
    p.line(45, 6, 46, 5, 0xff6070);
    p.rect(36, 32, 6, 2, 0x6a1a2a);
    p.outline(INK);
    return p;
  },
  knight(t) {
    const p = new PixelCanvas(36, 46);
    p.ellipse(18, 44, 12, 2, 0x201820);
    p.rect(11, 31, 5, 12, darken(t, 0.25));
    p.rect(20, 31, 5, 12, darken(t, 0.35));
    p.poly(
      [
        [8, 32],
        [9, 15],
        [27, 15],
        [28, 32],
      ],
      (x) => (x < 14 ? lighten(t, 0.2) : x > 23 ? darken(t, 0.3) : t),
    );
    p.ellipse(7, 17, 4.5, 3.5, shade3(t, 0.3, 0.3));
    p.ellipse(29, 17, 4.5, 3.5, shade3(t, 0.3, 0.3));
    // helmet
    p.ellipse(18, 9, 7, 7.5, shade3(t, 0.3, 0.35));
    p.rect(12, 9, 12, 2, INK);
    glowEye(p, 14, 9, 0xff5030);
    glowEye(p, 20, 9, 0xff5030);
    p.poly(
      [
        [18, 1],
        [20, -3],
        [22, 2],
      ],
      0xc02030,
    );
    // shield and sword
    p.poly(
      [
        [2, 20],
        [11, 20],
        [11, 30],
        [6.5, 35],
        [2, 30],
      ],
      (x) => (x < 6 ? 0x8a8a9a : 0x5a5a6a),
    );
    p.line(31, 30, 34, 4, 0xd8dde8, 2);
    p.rect(28, 28, 7, 2, 0x8a6a2a);
    p.outline(INK);
    return p;
  },
  griffin(t) {
    const p = new PixelCanvas(84, 64);
    p.ellipse(42, 61, 30, 3, 0x141828);
    // wings
    for (const s of [-1, 1]) {
      p.poly(
        [
          [42 + s * 6, 22],
          [42 + s * 40, 2],
          [42 + s * 38, 14],
          [42 + s * 34, 12],
          [42 + s * 33, 24],
          [42 + s * 27, 22],
          [42 + s * 24, 32],
          [42 + s * 14, 34],
        ],
        (x, y) => mix(lighten(t, 0.35), darken(t, 0.3), Math.abs(x - 42) / 40 + (y % 5 === 0 ? 0.1 : 0)),
      );
    }
    // body
    p.ellipse(42, 38, 15, 15, shade3(t, 0.25, 0.35));
    p.ellipse(42, 42, 9, 10, shade3(0xe8e4f0, 0.15, 0.25));
    // legs
    p.line(35, 50, 32, 60, 0xd8b040, 3);
    p.line(49, 50, 52, 60, 0xd8b040, 3);
    // head
    p.ellipse(42, 17, 9, 9, shade3(0xf0f0f8, 0.15, 0.3));
    p.poly(
      [
        [38, 20],
        [46, 20],
        [42, 30],
      ],
      0xf0b030,
    );
    p.poly(
      [
        [35, 10],
        [31, 2],
        [39, 9],
      ],
      lighten(t, 0.3),
    );
    p.poly(
      [
        [49, 10],
        [53, 2],
        [45, 9],
      ],
      lighten(t, 0.3),
    );
    glowEye(p, 37, 15, 0x60f0ff);
    glowEye(p, 45, 15, 0x60f0ff);
    // crackling sparks
    for (const [x, y] of [
      [14, 8],
      [70, 10],
      [20, 30],
      [64, 28],
    ]) {
      p.line(x, y, x + 3, y + 3, 0xfff070);
      p.line(x + 3, y + 3, x + 1, y + 6, 0xfff070);
    }
    p.outline(INK);
    return p;
  },
  pyreclaw(t) {
    // a great ash drake, side on facing left, wings raised, magma glowing through cracks
    const p = new PixelCanvas(90, 66);
    p.ellipse(46, 63, 34, 3, 0x1a1010);
    // far wing
    p.poly(
      [
        [52, 24],
        [70, 2],
        [86, 6],
        [80, 14],
        [86, 22],
        [74, 26],
        [78, 34],
        [60, 34],
      ],
      (x, y) => mix(darken(t, 0.45), darken(t, 0.2), (y % 6) / 8 + (x - 52) / 80),
    );
    // tail
    p.poly(
      [
        [60, 44],
        [88, 50],
        [89, 54],
        [84, 53],
        [60, 52],
      ],
      darken(t, 0.2),
    );
    p.poly(
      [
        [84, 47],
        [90, 44],
        [88, 52],
      ],
      0x3a2a24,
    );
    // body
    p.ellipse(52, 42, 20, 14, shade3(t, 0.25, 0.4));
    p.ellipse(46, 47, 12, 8, shade3(0xa86a40, 0.15, 0.3));
    // legs and claws
    p.rect(38, 50, 7, 11, darken(t, 0.25));
    p.rect(58, 50, 7, 11, darken(t, 0.35));
    for (const x of [37, 40, 43, 57, 60, 63]) p.rect(x, 60, 2, 2, 0xe8dcc0);
    // near wing
    p.poly(
      [
        [46, 30],
        [30, 4],
        [44, 0],
        [52, 8],
        [60, 2],
        [62, 18],
        [58, 32],
      ],
      (x, y) => mix(lighten(t, 0.1), darken(t, 0.25), (y % 5) / 7 + Math.abs(x - 46) / 50),
    );
    p.line(46, 30, 32, 5, darken(t, 0.5));
    p.line(50, 28, 52, 8, darken(t, 0.5));
    // neck and head
    p.poly(
      [
        [40, 38],
        [22, 22],
        [28, 16],
        [46, 30],
      ],
      t,
    );
    p.ellipse(20, 20, 11, 8, shade3(t, 0.25, 0.4));
    p.poly(
      [
        [10, 19],
        [1, 24],
        [12, 27],
        [20, 25],
      ],
      lighten(t, 0.05),
    );
    p.rect(3, 24, 9, 1, 0xffd040);
    for (const x of [4, 7, 10]) p.px(x, 25, 0xf0e8d8);
    // horns
    p.poly(
      [
        [22, 13],
        [30, 2],
        [27, 14],
      ],
      0xe8dcc0,
    );
    p.poly(
      [
        [17, 13],
        [18, 3],
        [21, 13],
      ],
      0xd8ccb0,
    );
    glowEye(p, 16, 18, 0xffe040);
    // magma cracks
    for (const [x0, y0, x1, y1] of [
      [44, 36, 50, 44],
      [50, 44, 47, 50],
      [58, 34, 62, 42],
      [62, 42, 68, 44],
      [28, 24, 33, 28],
    ])
      p.line(x0, y0, x1, y1, 0xff8a20);
    p.outline(INK);
    for (const [x, y] of [
      [8, 6],
      [70, 40],
      [26, 46],
      [80, 30],
    ])
      p.px(x, y, 0xffb040);
    return p;
  },
  golem(t) {
    const p = new PixelCanvas(48, 50);
    p.ellipse(24, 48, 18, 2, 0x201820);
    p.rect(13, 36, 8, 11, darken(t, 0.2));
    p.rect(27, 36, 8, 11, darken(t, 0.35));
    p.poly(
      [
        [8, 36],
        [6, 14],
        [16, 8],
        [32, 8],
        [42, 14],
        [40, 36],
      ],
      (x, y) => shade3(t, 0.25, 0.35)((x - 24) / 18, (y - 22) / 14),
    );
    p.ellipse(4, 24, 5, 10, shade3(t, 0.25, 0.35));
    p.ellipse(44, 24, 5, 10, shade3(t, 0.25, 0.35));
    p.ellipse(24, 7, 8, 6, shade3(t, 0.25, 0.35));
    // glowing cracks
    p.line(18, 14, 22, 24, 0xff7030);
    p.line(22, 24, 19, 32, 0xff7030);
    p.line(30, 16, 28, 26, 0xff7030);
    glowEye(p, 20, 6, 0xffa030);
    glowEye(p, 26, 6, 0xffa030);
    p.outline(INK);
    return p;
  },
  imp(t) {
    const p = new PixelCanvas(36, 36);
    p.ellipse(18, 34, 9, 1.6, 0x201820);
    for (const s of [-1, 1])
      p.poly(
        [
          [18 + s * 4, 14],
          [18 + s * 17, 3],
          [18 + s * 15, 12],
          [18 + s * 12, 11],
          [18 + s * 10, 19],
        ],
        darken(t, 0.35),
      );
    p.ellipse(18, 21, 6, 8, shade3(t, 0.25, 0.35));
    p.line(15, 28, 13, 33, darken(t, 0.2), 2);
    p.line(21, 28, 23, 33, darken(t, 0.2), 2);
    p.ellipse(18, 10, 6, 5.5, shade3(t, 0.25, 0.35));
    p.poly(
      [
        [13, 7],
        [11, 0],
        [15, 5],
      ],
      0xe8dcc0,
    );
    p.poly(
      [
        [23, 7],
        [25, 0],
        [21, 5],
      ],
      0xe8dcc0,
    );
    glowEye(p, 14, 9, 0xfff040);
    glowEye(p, 20, 9, 0xfff040);
    p.rect(15, 13, 6, 1, INK);
    p.line(24, 26, 31, 30, darken(t, 0.2));
    p.poly(
      [
        [31, 28],
        [34, 31],
        [30, 32],
      ],
      darken(t, 0.2),
    );
    p.outline(INK);
    return p;
  },
  wraith(t) {
    const p = new PixelCanvas(38, 46);
    p.poly(
      [
        [19, 1],
        [28, 8],
        [32, 22],
        [36, 44],
        [30, 38],
        [25, 45],
        [19, 38],
        [13, 45],
        [8, 38],
        [2, 44],
        [6, 22],
        [10, 8],
      ],
      (x, y) => mix(lighten(t, 0.15), darken(t, 0.5), y / 46),
    );
    p.ellipse(19, 12, 6, 6.5, 0x0a0610);
    glowEye(p, 16, 11, 0x80f0ff);
    glowEye(p, 21, 11, 0x80f0ff);
    for (const s of [-1, 1]) {
      p.line(19 + s * 10, 20, 19 + s * 16, 28, mix(t, 0xffffff, 0.2), 2);
      p.line(19 + s * 16, 28, 19 + s * 18, 32, 0xd8d0e8);
    }
    p.outline(darken(t, 0.7));
    return p;
  },
  drake(t) {
    const p = new PixelCanvas(60, 46);
    p.ellipse(30, 44, 22, 2, 0x201820);
    p.poly(
      [
        [22, 18],
        [38, 2],
        [48, 6],
        [40, 12],
        [50, 14],
        [36, 20],
      ],
      darken(t, 0.3),
    );
    p.ellipse(32, 28, 15, 11, shade3(t, 0.25, 0.35));
    p.ellipse(30, 32, 9, 7, shade3(0xd8b070, 0.15, 0.25));
    // tail
    p.poly(
      [
        [44, 30],
        [59, 34],
        [58, 38],
        [44, 36],
      ],
      darken(t, 0.15),
    );
    p.rect(22, 36, 5, 8, darken(t, 0.2));
    p.rect(36, 36, 5, 8, darken(t, 0.3));
    // neck + head
    p.poly(
      [
        [18, 26],
        [10, 14],
        [16, 12],
        [26, 22],
      ],
      t,
    );
    p.ellipse(10, 12, 8, 6, shade3(t, 0.25, 0.35));
    p.poly(
      [
        [3, 12],
        [-1, 16],
        [7, 17],
      ],
      lighten(t, 0.1),
    );
    p.poly(
      [
        [10, 6],
        [14, 0],
        [14, 7],
      ],
      0xe8dcc0,
    );
    glowEye(p, 7, 10, 0xffe040);
    p.outline(INK);
    return p;
  },
  adept(t) {
    // a hooded legion acolyte with a floating tome: no cape, crown or staff, so it never reads as Morvane
    const p = new PixelCanvas(40, 50);
    p.ellipse(20, 48, 13, 2, 0x100818);
    // robe, flaring at the hem
    p.poly(
      [
        [20, 12],
        [32, 47],
        [8, 47],
      ],
      (x) => (x < 20 ? t : darken(t, 0.35)),
    );
    // rope belt and robe seam
    p.rect(13, 28, 14, 2, 0x7a6a50);
    p.px(19, 30, 0x7a6a50);
    p.px(19, 32, 0x7a6a50);
    p.line(20, 31, 20, 46, darken(t, 0.5));
    // sleeves reaching forward to the tome
    p.ellipse(13, 23, 4, 6, shade3(t, 0.3, 0.3));
    p.ellipse(28, 24, 4, 5, shade3(darken(t, 0.15), 0.3, 0.3));
    // pointed hood with a dark face and pale blue eyes
    p.poly(
      [
        [20, 0],
        [28, 15],
        [12, 15],
      ],
      (x) => (x < 20 ? lighten(t, 0.1) : darken(t, 0.25)),
    );
    p.ellipse(20, 11, 7, 6, shade3(t, 0.25, 0.35));
    p.ellipse(20, 12, 4, 4, 0x140c1c);
    glowEye(p, 17, 11, 0x80e0ff);
    glowEye(p, 21, 11, 0x80e0ff);
    // the floating tome, open, with dark light rising off it
    p.rect(30, 26, 9, 6, 0x3a2418);
    p.rect(31, 26, 3, 5, 0xe0d8c0);
    p.rect(35, 26, 3, 5, 0xd0c8b0);
    p.line(34, 26, 34, 31, 0x3a2418);
    for (const [x, y] of [
      [33, 22],
      [36, 20],
      [34, 17],
    ])
      p.px(x, y, 0x80e0ff);
    p.outline(INK);
    return p;
  },
  sorcerer(t) {
    const p = new PixelCanvas(54, 64);
    p.ellipse(27, 62, 18, 2, 0x100818);
    // cape
    p.poly(
      [
        [27, 12],
        [48, 60],
        [6, 60],
      ],
      (x) => (x < 27 ? darken(t, 0.1) : darken(t, 0.45)),
    );
    p.poly(
      [
        [27, 16],
        [36, 60],
        [18, 60],
      ],
      0x8a1a30,
    );
    p.line(27, 18, 27, 58, 0xd0a030);
    // shoulders
    p.ellipse(17, 20, 6, 4, shade3(t, 0.3, 0.3));
    p.ellipse(37, 20, 6, 4, shade3(t, 0.3, 0.3));
    // face and hood
    p.ellipse(27, 12, 7, 8, shade3(t, 0.25, 0.35));
    p.ellipse(27, 13, 4.5, 5.5, 0xc8c0e0);
    glowEye(p, 24, 12, 0xff2050);
    glowEye(p, 28, 12, 0xff2050);
    // staff with orb
    p.line(46, 58, 46, 10, 0x2a1a20, 2);
    p.ellipse(46, 8, 4, 4, shade3(0xa040ff, 0.4, 0.3));
    p.ellipse(8, 32, 3, 3, 0xc8c0e0);
    for (const [x, y] of [
      [4, 26],
      [12, 24],
      [6, 38],
    ])
      p.px(x, y, 0xd080ff);
    p.outline(INK);
    return p;
  },
  spider(t) {
    // a long-legged cave spider, seen from the front
    const p = new PixelCanvas(40, 30);
    p.ellipse(20, 28, 15, 2, darken(t, 0.65));
    const leg = (x0: number, y0: number, kx: number, ky: number, x1: number, y1: number) => {
      p.line(x0, y0, kx, ky, darken(t, 0.35), 2);
      p.line(kx, ky, x1, y1, darken(t, 0.45), 1);
    };
    for (const s of [-1, 1]) {
      leg(20 + s * 5, 16, 20 + s * 13, 7, 20 + s * 18, 27);
      leg(20 + s * 5, 18, 20 + s * 15, 12, 20 + s * 19, 27);
      leg(20 + s * 4, 20, 20 + s * 11, 16, 20 + s * 14, 28);
      leg(20 + s * 4, 21, 20 + s * 8, 19, 20 + s * 9, 28);
    }
    p.ellipse(20, 12, 9, 8, shade3(t, 0.3, 0.35));
    p.ellipse(20, 20, 6, 5, shade3(darken(t, 0.1), 0.3, 0.35));
    for (const [x, y] of [
      [16, 18],
      [18, 17],
      [22, 17],
      [24, 18],
    ])
      eye(p, x, y, 0xff3a3a, 1);
    p.rect(18, 24, 1, 3, 0xe8e0d0);
    p.rect(22, 24, 1, 3, 0xe8e0d0);
    p.px(16, 9, lighten(t, 0.4));
    p.px(17, 8, lighten(t, 0.4));
    p.outline(INK);
    return p;
  },
  worm(t) {
    // a great segmented rockworm rearing out of the ground
    const p = new PixelCanvas(48, 52);
    p.ellipse(24, 49, 20, 3, 0x1a1410);
    p.ellipse(24, 47, 16, 4, 0x4a3a30);
    const segs: [number, number, number][] = [
      [30, 42, 9],
      [26, 35, 9.5],
      [22, 28, 10],
      [21, 20, 10],
      [24, 12, 10.5],
    ];
    segs.forEach(([x, y, r], i) => {
      p.ellipse(x, y, r, r * 0.8, shade3(i % 2 ? t : darken(t, 0.12), 0.3, 0.35));
      p.line(x - r + 2, y + 1, x + r - 2, y + 1, darken(t, 0.45));
    });
    // a ring of jaws
    p.ellipse(25, 10, 8, 6, 0x2a1410);
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      p.line(25 + Math.cos(ang) * 4, 10 + Math.sin(ang) * 3, 25 + Math.cos(ang) * 8, 10 + Math.sin(ang) * 6, 0xe8e0c8);
    }
    p.ellipse(25, 10, 3, 2, 0xc83a2a);
    p.px(17, 6, 0xffe080);
    p.px(33, 6, 0xffe080);
    p.outline(INK);
    return p;
  },
  eye(t) {
    // a floating eye wreathed in tendrils
    const p = new PixelCanvas(36, 38);
    p.ellipse(18, 36, 10, 2, 0x100818);
    for (let i = 0; i < 6; i++) {
      const x = 8 + i * 4;
      p.line(x, 24, x + (i % 2 ? 3 : -3), 31, darken(t, 0.35), 2);
      p.line(x + (i % 2 ? 3 : -3), 31, x, 34, darken(t, 0.5));
    }
    p.ellipse(18, 16, 13, 12, shade3(t, 0.3, 0.35));
    p.ellipse(18, 16, 9, 8, 0xf0e8f0);
    p.ellipse(18, 17, 5, 5.5, shade3(0xd03050, 0.3, 0.3));
    p.ellipse(18, 17, 2, 3, 0x100818);
    p.px(15, 13, 0xffffff);
    p.px(16, 13, 0xffffff);
    p.line(6, 10, 10, 8, darken(t, 0.4));
    p.line(30, 10, 26, 8, darken(t, 0.4));
    p.outline(INK);
    return p;
  },
  bandit(t) {
    // a hooded smuggler with a cutlass
    const p = new PixelCanvas(34, 44);
    p.ellipse(17, 42, 11, 2, 0x201820);
    p.rect(11, 30, 5, 11, 0x3a2e2a);
    p.rect(18, 30, 5, 11, 0x2e2420);
    p.poly(
      [
        [8, 32],
        [10, 15],
        [24, 15],
        [26, 32],
      ],
      (x) => (x < 13 ? lighten(t, 0.15) : x > 21 ? darken(t, 0.3) : t),
    );
    p.rect(9, 25, 16, 2, 0x8a6a3a);
    // hood and masked face
    p.ellipse(17, 9, 7, 7.5, shade3(darken(t, 0.15), 0.3, 0.35));
    p.ellipse(17, 10, 4.5, 4.5, 0xd8a880);
    p.rect(12, 11, 10, 3, 0x2a2228);
    eye(p, 14, 8, 0xffffff, 1);
    eye(p, 19, 8, 0xffffff, 1);
    // arms and cutlass
    p.ellipse(8, 18, 3.5, 3, shade3(t, 0.3, 0.3));
    p.ellipse(26, 18, 3.5, 3, shade3(t, 0.3, 0.3));
    p.line(28, 24, 33, 4, 0xd8dde8, 2);
    p.line(26, 24, 31, 25, 0xc8a040);
    p.rect(3, 22, 3, 3, 0x8a6a3a);
    p.outline(INK);
    return p;
  },
  wyrm(t) {
    const p = new PixelCanvas(110, 80);
    p.ellipse(55, 77, 45, 3, 0x0a0614);
    for (const s of [-1, 1]) {
      p.poly(
        [
          [55 + s * 10, 30],
          [55 + s * 52, 4],
          [55 + s * 50, 20],
          [55 + s * 44, 16],
          [55 + s * 42, 32],
          [55 + s * 34, 28],
          [55 + s * 30, 42],
          [55 + s * 16, 44],
        ],
        (x) => mix(darken(t, 0.2), 0x6a2a8a, Math.abs(x - 55) / 55),
      );
    }
    p.ellipse(55, 52, 22, 20, shade3(t, 0.25, 0.4));
    p.ellipse(55, 58, 13, 14, shade3(0x8a6aa8, 0.2, 0.3));
    for (let y = 48; y < 70; y += 4) p.rect(47, y, 16, 1, 0x5a4a7a);
    p.rect(38, 66, 8, 10, darken(t, 0.3));
    p.rect(64, 66, 8, 10, darken(t, 0.4));
    // neck
    p.poly(
      [
        [46, 40],
        [48, 18],
        [62, 18],
        [64, 40],
      ],
      t,
    );
    // head
    p.ellipse(55, 14, 12, 10, shade3(t, 0.25, 0.4));
    p.poly(
      [
        [47, 18],
        [55, 30],
        [63, 18],
      ],
      darken(t, 0.2),
    );
    for (const s of [-1, 1])
      p.poly(
        [
          [55 + s * 7, 7],
          [55 + s * 18, -2],
          [55 + s * 11, 10],
        ],
        0xd8d0e8,
      );
    glowEye(p, 49, 12, 0xff3060);
    glowEye(p, 59, 12, 0xff3060);
    for (let i = 0; i < 4; i++) p.px(51 + i * 2, 24, 0xffffff);
    p.outline(INK);
    return p;
  },
  // chapter 6: a shaggy horned beast of the Frostmarch (Rimehorn)
  yeti(t) {
    const p = new PixelCanvas(52, 54);
    p.ellipse(26, 52, 20, 2, 0x201820);
    // legs
    p.ellipse(17, 44, 7, 8, shade3(darken(t, 0.15), 0.2, 0.35));
    p.ellipse(35, 44, 7, 8, shade3(darken(t, 0.25), 0.2, 0.35));
    // shaggy body
    p.ellipse(26, 30, 18, 17, shade3(t, 0.25, 0.4));
    for (let i = 0; i < 9; i++) p.line(12 + i * 3.5, 40, 11 + i * 3.5, 46, darken(t, 0.3));
    // arms, hanging long
    p.ellipse(7, 32, 6, 13, shade3(t, 0.25, 0.4));
    p.ellipse(45, 32, 6, 13, shade3(darken(t, 0.1), 0.25, 0.4));
    p.rect(3, 42, 3, 4, 0x2a2a3a);
    p.rect(8, 43, 3, 4, 0x2a2a3a);
    p.rect(42, 43, 3, 4, 0x2a2a3a);
    p.rect(47, 42, 3, 4, 0x2a2a3a);
    // face and great curling horns
    p.ellipse(26, 17, 9, 8, shade3(lighten(t, 0.1), 0.2, 0.35));
    p.ellipse(26, 20, 6, 4, 0x4a4a62);
    for (const s of [-1, 1]) {
      p.line(26 + s * 7, 12, 26 + s * 15, 6, 0xd8e8f8, 3);
      p.line(26 + s * 15, 6, 26 + s * 19, 11, 0xd8e8f8, 3);
      p.line(26 + s * 19, 11, 26 + s * 17, 15, 0xb0c8e0, 2);
    }
    glowEye(p, 21, 16, 0x60d0ff);
    glowEye(p, 29, 16, 0x60d0ff);
    p.px(24, 22, 0xffffff);
    p.px(28, 22, 0xffffff);
    p.outline(INK);
    return p;
  },
  // chapter 6: a drowned many-armed thing of the Sunken Archive (Murkmother)
  kraken(t) {
    const p = new PixelCanvas(56, 52);
    p.ellipse(28, 50, 22, 2, 0x101820);
    // tentacles
    for (let i = 0; i < 6; i++) {
      const x0 = 12 + i * 6.4;
      const sway = i % 2 ? 4 : -4;
      p.line(x0, 30, x0 + sway, 40, darken(t, 0.2), 4);
      p.line(x0 + sway, 40, x0 - sway / 2, 48, darken(t, 0.3), 3);
      p.px(Math.round(x0 + sway), 41, lighten(t, 0.4));
    }
    p.line(8, 28, 2, 16, darken(t, 0.15), 4);
    p.line(2, 16, 6, 6, darken(t, 0.2), 3);
    p.line(48, 28, 54, 18, darken(t, 0.15), 4);
    p.line(54, 18, 50, 8, darken(t, 0.2), 3);
    // mantle
    p.ellipse(28, 20, 17, 15, shade3(t, 0.25, 0.4));
    p.ellipse(28, 30, 15, 5, shade3(darken(t, 0.1), 0.2, 0.35));
    for (let i = 0; i < 5; i++) p.ellipse(18 + i * 5, 11 + (i % 2) * 4, 1.5, 1.5, lighten(t, 0.35));
    // eyes, pale and huge
    p.ellipse(21, 22, 4, 3.5, 0xe8f0c0);
    p.ellipse(35, 22, 4, 3.5, 0xe8f0c0);
    p.rect(20, 21, 2, 3, INK);
    p.rect(34, 21, 2, 3, INK);
    p.outline(INK);
    return p;
  },
  // chapter 8
  ...ART8,
  // chapter 9
  ...ART9,
  ...ART10,
};

export function monsterArt(art: string, tint: RGB): PixelCanvas {
  const f = ART[art] ?? ART.slime;
  return f(tint);
}

/** What a foe looks like in 2D: some bosses have a drawing of their own instead of their family's. */
export function foeArt(e: { id: string; art: string; tint?: RGB }, tint: RGB = e.tint ?? 0x888888): PixelCanvas {
  return (BOSS_ART[e.id] ?? ART[e.art] ?? ART.slime)(tint);
}

export const MONSTER_ARTS = Object.keys(ART);
