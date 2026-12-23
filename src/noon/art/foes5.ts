/** Chapter 5's foes: everything in the orchard has gone on growing. */
import { PixelCanvas, darken, lighten, shade3 } from '../../engine/pixel';

const INK = 0x1c1810;
const eye = (p: PixelCanvas, x: number, y: number, r = 3, iris = INK) => { p.ellipse(x, y, r, r, 0xffffff); p.ellipse(x + 0.6, y + 0.4, r * 0.5, r * 0.6, iris); };
const leg = (p: PixelCanvas, x: number, y: number, dx: number, dy: number, c: number, w = 2) => { p.line(x, y, x + dx, y + dy * 0.4, c, w); p.line(x + dx, y + dy * 0.4, x + dx * 1.3, y + dy, c, w); };
/** see-through wings with veins in */
const wing = (p: PixelCanvas, pts: [number, number][], c: number) => p.poly(pts, (x, y) => ((x * 2 + y) % 9 === 0 || (x - y * 2 + 300) % 11 === 0 ? darken(c, 0.25) : c));
/** a bee: striped, furry, `s` times the usual size */
function bee(p: PixelCanvas, x: number, y: number, s: number) {
  const Y = 0xf0b830;
  const D = 0x4a2c1c;
  p.poly([[x - 17 * s, y - 2 * s], [x - 25 * s, y + 3 * s], [x - 16 * s, y + 4 * s]], D);
  p.ellipse(x - 7 * s, y, 12 * s, 9 * s, (nx) => (Math.floor((nx + 1) * 3.4) % 2 ? D : Y));
  p.ellipse(x - 9 * s, y - 5 * s, 7 * s, 2 * s, lighten(Y, 0.4));
  p.ellipse(x + 5 * s, y - 1 * s, 7 * s, 7 * s, shade3(0xf8e0a0, 0.4, 0.3));
  p.ellipse(x + 13 * s, y, 6 * s, 6 * s, shade3(D, 0.25, 0.2));
  for (const d of [-3, 2, 7]) leg(p, x + d * s, y + 6 * s, -2 * s, 8 * s, D, Math.max(1, Math.round(s * 1.4)));
}

export const FOE_ART5: Record<string, () => PixelCanvas> = {
  aphid() {
    const p = new PixelCanvas(44, 36);
    const G = 0x8ac05a;
    for (const x of [14, 21, 28]) { leg(p, x, 24, -3, 10, darken(G, 0.4), 1); leg(p, x + 2, 24, 3, 10, darken(G, 0.4), 1); }
    p.ellipse(18, 18, 14, 11, shade3(G, 0.35, 0.25));
    // it has grown wool
    for (const [x, y] of [[8, 11], [13, 8], [19, 6], [25, 8], [29, 12], [11, 15], [18, 12], [25, 15]]) p.ellipse(x, y, 4, 3.4, (x + y) % 2 ? 0xfffcf0 : 0xe8ecd8);
    p.ellipse(33, 20, 7, 6.5, shade3(lighten(G, 0.15), 0.35, 0.25));
    eye(p, 35, 18, 2.8); p.line(35, 24, 39, 24, INK);
    p.line(34, 14, 31, 5, darken(G, 0.3)); p.line(37, 14, 40, 5, darken(G, 0.3)); p.ellipse(31, 5, 1.6, 1.6, 0xf0d860); p.ellipse(40, 5, 1.6, 1.6, 0xf0d860);
    p.outline(INK);
    return p;
  },
  // full of apple
  snout() {
    const p = new PixelCanvas(58, 46);
    const R = 0xa83828;
    for (const x of [16, 25, 34]) { leg(p, x, 32, -5, 12, 0x3a2018, 3); }
    p.ellipse(23, 21, 21, 17, shade3(R, 0.35, 0.35));
    p.line(23, 4, 21, 37, darken(R, 0.45), 2);
    for (const [x, y] of [[12, 14], [14, 26], [31, 12], [32, 25]]) p.ellipse(x, y, 3.2, 3.2, 0xf0c050);
    p.ellipse(41, 24, 8, 9, shade3(0x5a3024, 0.3, 0.3));
    p.poly([[45, 24], [50, 27], [55, 40], [51, 42], [44, 32]], 0x5a3024); p.ellipse(53, 41, 2.6, 2, INK);
    eye(p, 43, 20, 3.4); p.line(46, 28, 53, 22, 0x3a2018); p.line(38, 14, 48, 17, INK, 2);
    p.outline(INK);
    return p;
  },
  looper() {
    const p = new PixelCanvas(62, 46);
    const C = 0x7ab848;
    const at = (t: number): [number, number] => [8 + t * 44, 36 - Math.sin(t * Math.PI) * 25 + (t > 0.82 ? -(t - 0.82) * 55 : 0)];
    for (let i = 0; i <= 11; i++) { const [x, y] = at(i / 11); p.ellipse(x, y, 6.5, 6.5, shade3(i % 2 ? C : 0xe8d048, 0.35, 0.3)); p.rect(x - 1, y - 7, 2, 2, 0xd84830); }
    const [hx, hy] = at(1);
    p.ellipse(hx + 1, hy - 2, 8, 7.5, shade3(0xe08038, 0.35, 0.3));
    eye(p, hx - 1, hy - 4, 2.6); eye(p, hx + 5, hy - 4, 2.6); p.poly([[hx - 1, hy + 2], [hx + 6, hy + 2], [hx + 2, hy + 5]], INK);
    p.line(hx - 2, hy - 9, hx - 5, hy - 14, INK); p.line(hx + 5, hy - 9, hx + 8, hy - 14, INK);
    for (const x of [5, 10]) p.rect(x, 41, 3, 4, darken(C, 0.35));
    p.outline(INK);
    return p;
  },
  pod() {
    const p = new PixelCanvas(40, 54);
    p.line(20, 32, 19, 52, 0x5a7a2c, 4);
    p.poly([[19, 44], [3, 36], [7, 46]], 0x6a9434); p.poly([[21, 47], [37, 38], [32, 49]], 0x6a9434);
    p.ellipse(20, 20, 13, 14, shade3(0xa8b870, 0.4, 0.3));
    for (const x of [12, 20, 28]) p.line(x, 9, x + (20 - x) * 0.2, 32, darken(0xa8b870, 0.2));
    p.poly([[7, 8], [12, 2], [17, 5], [20, 0], [24, 5], [29, 2], [33, 8], [20, 11]], 0x7a7038);
    eye(p, 15, 18, 3, 0x7a2848); eye(p, 25, 18, 3, 0x7a2848);
    p.ellipse(20, 26, 4.4, 3.4, INK); for (const x of [17, 20, 23]) p.px(x, 26, 0xf0e0a0);
    for (const [x, y] of [[3, 14], [37, 16], [5, 24], [36, 27]]) p.ellipse(x, y, 1.2, 1.2, 0xf8d860);
    p.outline(INK);
    return p;
  },
  burr() {
    const p = new PixelCanvas(46, 44);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; const at = (d: number, r: number): [number, number] => [23 + Math.cos(a + d) * r, 22 + Math.sin(a + d) * r]; p.poly([at(-0.14, 13), at(0, 21), at(0.14, 13)], i % 2 ? 0x9a6a3c : 0xc09058); const [x, y] = at(0.1, 20); p.rect(x, y, 2, 1, 0x6a4424); }
    p.ellipse(23, 22, 15, 15, shade3(0x8a5c34, 0.35, 0.35));
    for (const [x, y] of [[14, 12], [23, 9], [32, 13], [12, 27], [33, 29], [23, 34]]) p.line(x, y, x + (x - 23) * 0.25, y + (y - 22) * 0.25, 0xe0b880, 2);
    eye(p, 17, 20, 4); eye(p, 29, 20, 4); p.line(12, 14, 20, 17, INK, 2); p.line(34, 14, 26, 17, INK, 2);
    p.poly([[16, 27], [30, 27], [27, 31], [19, 31]], INK); for (const x of [18, 22, 26]) p.poly([[x, 27], [x + 3, 27], [x + 1, 30]], 0xffffff);
    p.outline(INK);
    return p;
  },
  drone() {
    const p = new PixelCanvas(50, 40);
    wing(p, [[27, 17], [14, 1], [25, 0], [33, 14]], 0xd8ecf0); wing(p, [[31, 17], [28, 1], [38, 2], [36, 15]], 0xe8f8f8);
    bee(p, 28, 23, 1);
    // half asleep
    p.ellipse(42, 21, 3, 3, 0xffffff); p.rect(39, 18, 7, 3, 0x6a4428); p.rect(42, 22, 2, 1, INK);
    p.line(40, 16, 43, 9, 0x4a2c1c); p.line(44, 17, 48, 11, 0x4a2c1c);
    p.outline(INK);
    return p;
  },
  queenbee() {
    const p = new PixelCanvas(112, 84);
    for (const [a, b, w] of [[26, 2, 22], [50, 0, 18]]) wing(p, [[60, 38], [a, b], [a + w, b], [72, 34]], 0xd8ecf0);
    bee(p, 60, 48, 2.2);
    p.poly([[58, 32], [72, 30], [80, 36], [76, 44], [64, 42]], 0xf8f0d8);
    // a crown of wax, and eyes that have been open for a year
    p.poly([[80, 35], [79, 22], [84, 28], [89, 19], [93, 28], [99, 23], [98, 36]], (x, y) => ((x + y) % 5 < 1 ? 0xffffff : 0xffd040)); p.ellipse(89, 31, 2, 2, 0xd84830);
    for (const x of [84, 95]) { p.ellipse(x, 46, 5.4, 6, 0xfff4e8); p.ellipse(x, 47, 2, 2.4, 0xb02828); p.line(x - 5, 43, x - 3, 45, 0xe07060); p.line(x + 4, 49, x + 5, 47, 0xe07060); p.rect(x - 5, 53, 10, 2, 0x8a5a78); }
    p.poly([[84, 58], [96, 58], [90, 61]], 0xf0e0c0);
    p.line(82, 36, 78, 16, 0x4a2c1c, 2); p.line(98, 36, 106, 18, 0x4a2c1c, 2); p.ellipse(78, 15, 2.4, 2.4, 0xffd040); p.ellipse(106, 17, 2.4, 2.4, 0xffd040);
    p.outline(INK);
    return p;
  },
  magpie() {
    const p = new PixelCanvas(94, 88);
    const B = 0x24283c;
    p.poly([[30, 58], [2, 84], [8, 87], [22, 80], [14, 87], [24, 87], [44, 66]], (x, y) => ((x + y) % 9 < 2 ? 0x3a78a0 : B));
    for (const x of [44, 54]) { p.line(x, 70, x + 1, 83, 0x5a5048, 3); p.line(x - 5, 84, x + 8, 84, 0x5a5048, 2); }
    p.ellipse(48, 50, 21, 23, shade3(0xf4f4f0, 0.2, 0.2));
    p.poly([[36, 28], [58, 26], [66, 40], [54, 46], [38, 44]], B);
    p.poly([[30, 36], [44, 38], [46, 58], [28, 74], [20, 68]], (x, y) => ((x * 2 + y) % 11 < 2 ? 0x4898c0 : (y > 58 ? 0xf0f0ec : B)));
    p.ellipse(58, 21, 14, 13, shade3(B, 0.25, 0.2));
    p.poly([[69, 17], [90, 25], [69, 28]], (_, y) => (y < 23 ? 0x4a4a58 : 0x2a2a34));
    p.ellipse(62, 18, 4.4, 4.4, 0xf8e060); p.ellipse(63, 18, 2, 2.6, INK); p.px(62, 16, 0xffffff);
    // what it has taken: a ring in the beak, a necklace, buttons, a spoon, a fob watch
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; p.rect(Math.round(82 + Math.cos(a) * 4.6), Math.round(32 + Math.sin(a) * 4.6), 2, 2, 0xffd040); } p.poly([[80, 36], [84, 36], [82, 40]], 0x58d0e8);
    for (let i = 0; i < 9; i++) p.ellipse(42 + i * 3.1, 40 + Math.sin((i / 8) * Math.PI) * 10, 2, 2, i % 2 ? 0xd84848 : 0xffd860);
    p.line(38, 70, 30, 76, 0xd0d8e0, 2); p.ellipse(28, 78, 3.4, 2.6, 0xf0f4f8);
    p.ellipse(56, 62, 5, 5, 0xe8b840); p.ellipse(56, 62, 3.4, 3.4, 0xfffaf0); p.line(56, 62, 56, 60, INK); p.line(56, 62, 58, 62, INK);
    p.outline(INK);
    return p;
  },
  lanternfly() {
    const p = new PixelCanvas(108, 80);
    for (const s of [-1, 1]) {
      wing(p, [[54 + s * 6, 32], [54 + s * 30, 3], [54 + s * 51, 8], [54 + s * 47, 28], [54 + s * 22, 42]], 0xc8a070);
      p.poly([[54 + s * 6, 38], [54 + s * 34, 40], [54 + s * 40, 58], [54 + s * 24, 64], [54 + s * 8, 50]], (x, y) => ((x * 3 + y * 5) % 23 < 5 ? 0x2a1c1c : 0xd84838));
      for (const [x, y] of [[26, 12], [38, 14], [32, 24], [44, 22], [20, 28]]) p.ellipse(54 + s * x, y, 2.6, 2.2, 0x4a3024);
    }
    p.ellipse(54, 42, 9, 21, (_, ny) => (Math.floor((ny + 1) * 5) % 2 ? 0xe8c060 : 0x6a4a28));
    // the lamp it carries under its tail
    p.ellipse(54, 66, 12, 11, 0xffe890); p.ellipse(54, 66, 8.5, 8, 0xfff8d0); p.ellipse(54, 66, 4, 4.6, 0xffffff); p.rect(45, 56, 19, 4, 0x4a3024);
    p.ellipse(54, 19, 10, 9, shade3(0x8a5c38, 0.35, 0.3));
    p.poly([[50, 12], [58, 12], [56, 0], [53, 0]], 0xb87848);
    eye(p, 48, 19, 4.4, 0x8a2020); eye(p, 60, 19, 4.4, 0x8a2020); p.poly([[50, 25], [58, 25], [54, 30]], INK);
    for (const s of [-1, 1]) for (const d of [0, 8]) leg(p, 54 + s * 7, 36 + d, s * 9, 14, 0x3a2418, 2);
    p.outline(INK);
    return p;
  },
  // the Everbloom: a flower that never got to shut
  everbloom() {
    const p = new PixelCanvas(120, 108);
    // stems like ropes, thorns and all
    for (const [x, d] of [[42, -26], [78, 26], [54, -10], [66, 10]]) for (let i = 0; i < 16; i++) { const px = x + (d * i) / 15 + Math.sin(i / 2.4) * 4; const py = 74 + i * 2.1; p.ellipse(px, py, 4, 3.4, i % 3 ? 0x5a7a2c : 0x7a9c3c); if (i % 4 === 2) p.poly([[px + 3, py - 2], [px + 9, py - 5], [px + 3, py + 2]], 0xf0e0b0); }
    p.poly([[40, 84], [8, 78], [2, 92], [26, 98]], (x, y) => ((x + y * 2) % 13 < 1 ? 0x3c5a1c : 0x6a9434)); p.poly([[80, 84], [112, 78], [118, 92], [94, 98]], (x, y) => ((x + y * 2) % 13 < 1 ? 0x3c5a1c : 0x5a8430));
    for (const [n, R, w, c, o] of [[10, 47, 0.3, 0xe85838, 0], [10, 38, 0.29, 0xf88848, 0.31], [8, 28, 0.32, 0xffb868, 0.1]] as const) for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + o;
      const at = (d: number, k: number): [number, number] => [60 + Math.cos(a + d) * R * k * 1.12, 46 + Math.sin(a + d) * R * k * 0.92];
      p.poly([at(-w * 0.5, 0.3), at(-w, 0.72), at(-w * 0.5, 0.96), at(0, 1.04), at(w * 0.5, 0.96), at(w, 0.72), at(w * 0.5, 0.3)], (x, y) => (Math.hypot(x - 60, y - 46) > R * 0.86 ? lighten(c, 0.35) : (x + y) % 9 === 0 ? darken(c, 0.12) : c));
      p.line(...at(0, 0.35), ...at(0, 0.85), darken(c, 0.25));
    }
    p.ellipse(60, 46, 19, 17, shade3(0x7a4418, 0.35, 0.3));
    for (let i = 0; i < 26; i++) { const a = i * 2.4; const r = 1.6 + i * 0.6; p.rect(Math.round(60 + Math.cos(a) * r), Math.round(46 + Math.sin(a) * r * 0.9), 2, 2, i % 3 ? 0xf8d048 : 0xfff4b0); }
    for (const x of [52, 68]) { p.ellipse(x, 42, 5, 5.4, 0xfff8e0); p.ellipse(x, 43, 2.4, 3, 0x7a1c1c); p.rect(x - 5, 48, 10, 1, 0x4a2410); }
    p.poly([[51, 53], [69, 53], [65, 60], [55, 60]], 0x3a1408); for (const x of [53, 58, 63]) p.poly([[x, 53], [x + 4, 53], [x + 2, 57]], 0xf0e8c8);
    p.outline(INK);
    return p;
  },
};
