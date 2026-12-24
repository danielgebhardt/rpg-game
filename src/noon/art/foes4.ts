/** Chapter 4's foes: salt, and glass. */
import { PixelCanvas, darken, lighten, shade3 } from '../../engine/pixel';

const INK = 0x142028;
const GLASS = 0x78d0c8;
const BRASS = 0xd8a040;
/** see-through: pale at the edges, with a streak of sky */
const glass = (c: number, cx: number, cy: number) => (x: number, y: number) => ((x - cx + (y - cy)) % 13 === 0 ? 0xffffff : x + y < cx + cy - 8 ? lighten(c, 0.5) : x + y > cx + cy + 12 ? darken(c, 0.22) : c);
const eye = (p: PixelCanvas, x: number, y: number, r = 3, iris = INK) => { p.ellipse(x, y, r, r, 0xffffff); p.ellipse(x + 0.6, y + 0.4, r * 0.5, r * 0.6, iris); };

export const FOE_ART4: Record<string, () => PixelCanvas> = {
  // a tortoise with a season's salt on its back
  saltback() {
    const p = new PixelCanvas(54, 40);
    const S = 0x8a7a6a;
    for (const x of [14, 22, 33, 41]) { p.rect(x - 2, 29, 6, 8, S); p.rect(x - 3, 36, 8, 2, darken(S, 0.3)); }
    p.ellipse(47, 23, 6, 6, shade3(S, 0.3, 0.3)); eye(p, 49, 21, 2.2); p.line(47, 27, 52, 26, darken(S, 0.5));
    p.poly([[5, 32], [8, 19], [17, 9], [29, 7], [39, 13], [45, 32]], (x, y) => ((x * 3 + y * 5) % 17 < 2 ? 0xffffff : y > 27 ? 0xb8b0a8 : x < 20 ? 0xfffcf4 : 0xdcd6cc));
    for (const [x, y, w, h] of [[11, 14, 8, 8], [22, 4, 9, 9], [32, 9, 7, 8], [19, 17, 8, 7], [30, 20, 9, 8]]) { p.rect(x, y, w, h, 0xf4f0e8); p.rect(x, y, w, 2, 0xffffff); p.rect(x + w - 2, y + 2, 2, h - 2, 0xb8c8d0); }
    p.rect(5, 30, 41, 3, 0x9a8c80);
    p.outline(INK);
    return p;
  },
  whirl() {
    const p = new PixelCanvas(38, 48);
    for (let i = 0; i < 11; i++) {
      const w = 4 + i * 1.35;
      const cx = 19 + Math.sin(i * 0.8) * 2.5;
      const y = 44 - i * 3.7;
      p.ellipse(cx, y, w, 2.8, i % 2 ? 0xe8e0d0 : 0xc8bca8);
      p.line(cx - w * 0.6, y - 1, cx + w * 0.3, y - 2, 0xffffff);
    }
    for (const [x, y] of [[4, 14], [35, 20], [6, 30], [31, 36]]) p.poly([[x, y - 2], [x + 2, y], [x, y + 2], [x - 2, y]], GLASS);
    eye(p, 14, 18, 3.4); eye(p, 24, 18, 3.4);
    p.line(11, 13, 16, 15, INK, 2); p.line(27, 13, 22, 15, INK, 2);
    p.poly([[15, 25], [24, 25], [20, 29]], 0x4a4038);
    p.outline(INK);
    return p;
  },
  // blown by somebody who didn't know when to stop
  puff() {
    const p = new PixelCanvas(46, 42);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.poly([[23 + Math.cos(a - 0.12) * 14, 20 + Math.sin(a - 0.12) * 13], [23 + Math.cos(a) * 20, 20 + Math.sin(a) * 19], [23 + Math.cos(a + 0.12) * 14, 20 + Math.sin(a + 0.12) * 13]], 0xf0a860); }
    p.poly([[37, 20], [45, 12], [44, 20], [45, 28]], 0xf0a860);
    p.ellipse(23, 20, 15.5, 14.5, shade3(0xf08850, 0.4, 0.25));
    p.ellipse(25, 25, 8, 6, 0xffd080);
    p.ellipse(16, 11, 4, 2.4, 0xffffff);
    eye(p, 13, 19, 3.8); eye(p, 25, 18, 3.8);
    p.ellipse(18, 27, 3, 3, 0x6a2418); p.ellipse(18, 27, 1.6, 1.6, 0xffe080);
    p.outline(INK);
    return p;
  },
  prism() {
    const p = new PixelCanvas(44, 46);
    const bow = [0xe85048, 0xf0983c, 0xf0d848, 0x68c058, 0x4898e0, 0x8058c8];
    bow.forEach((c, i) => p.poly([[24, 24], [43, 25 + i * 3], [43, 28 + i * 3]], c));
    p.poly([[20, 3], [37, 34], [3, 34]], (x, y) => (x < 20 - (y - 3) * 0.1 ? lighten(0xb0e8f0, 0.45) : (x + y) % 11 === 0 ? 0xffffff : 0x88c8dc));
    p.line(20, 4, 23, 33, 0xffffff);
    p.ellipse(18, 23, 6, 4.4, 0xffffff); p.ellipse(18, 23, 3, 3.6, 0x4058b0); p.ellipse(18, 23, 1.2, 2.4, INK);
    for (const x of [10, 20, 30]) p.poly([[x - 2, 36], [x + 2, 36], [x, 43]], GLASS);
    p.outline(INK);
    return p;
  },
  // somebody's three minutes, and it wants them back
  sandglass() {
    const p = new PixelCanvas(38, 54);
    for (const x of [7, 30]) p.rect(x - 1, 6, 3, 38, darken(BRASS, 0.25));
    p.poly([[9, 8], [29, 8], [27, 17], [20, 25], [18, 25], [11, 17]], glass(0xa8dce0, 19, 15));
    p.poly([[18, 25], [20, 25], [28, 34], [29, 43], [9, 43], [10, 34]], glass(0xa8dce0, 19, 36));
    p.poly([[13, 16], [25, 16], [19, 24]], 0xe8c070); p.rect(19, 24, 1, 14, 0xe8c070); p.poly([[11, 42], [19, 35], [27, 42]], 0xe8c070);
    p.rect(4, 3, 30, 5, BRASS); p.rect(4, 3, 30, 2, lighten(BRASS, 0.4)); p.rect(4, 43, 30, 5, BRASS); p.rect(4, 46, 30, 2, darken(BRASS, 0.35));
    eye(p, 14, 12, 2.6); eye(p, 24, 12, 2.6); p.line(11, 8, 16, 10, INK); p.line(27, 8, 22, 10, INK);
    for (const s of [-1, 1]) { p.line(19 + s * 13, 24, 19 + s * 18, 32, BRASS, 2); p.poly([[19 + s * 18 - 2, 31], [19 + s * 18 + 2, 31], [19 + s * 17, 38]], 0xe0f8f8); p.line(19 + s * 7, 48, 19 + s * 9, 53, darken(BRASS, 0.3), 3); }
    p.outline(INK);
    return p;
  },
  dustdevil() {
    const p = new PixelCanvas(84, 84);
    for (let i = 0; i < 18; i++) {
      const w = 7 + i * 1.85;
      const cx = 42 + Math.sin(i * 0.6) * 5;
      const y = 78 - i * 4;
      p.ellipse(cx, y, w, 4.4, (nx) => (nx < -0.45 ? 0xf4ecdc : nx > 0.5 ? 0x8a7860 : i % 3 ? 0xc8b494 : 0xb09c7c));
      p.line(cx - w * 0.7, y - 1, cx + w * 0.4, y - 3, 0xfffaf0);
    }
    // what it has picked up: spoons, a hat, a hen
    for (const [x, y, d] of [[8, 34, 1], [74, 46, -1], [16, 58, 1], [66, 66, -1]]) { p.line(x, y, x + d * 7, y - 7, 0xc8d0d8, 2); p.ellipse(x + d * 8, y - 8, 2.6, 2, 0xf0f4f8); }
    p.ellipse(70, 21, 8, 2.4, 0x6a3a28); p.rect(66, 14, 9, 7, 0x8a4a34); p.rect(66, 18, 9, 2, 0xf0c040);
    p.ellipse(12, 16, 6, 4.6, 0xfffaf0); p.ellipse(17, 11, 2.8, 2.8, 0xfffaf0); p.rect(16, 7, 3, 2, 0xd83030); p.rect(20, 11, 3, 1, 0xf0a030); p.px(18, 10, INK); p.poly([[7, 14], [2, 8], [9, 12]], 0xd8d0c0);
    for (const s of [-1, 1]) { p.ellipse(42 + s * 13, 25, 7, 6, 0x3a2c24); p.ellipse(42 + s * 12, 26, 3, 3, 0xffc850); p.poly([[42 + s * 4, 21], [42 + s * 21, 13], [42 + s * 21, 18]], 0x4a3a2c); }
    p.poly([[30, 37], [54, 37], [50, 45], [42, 41], [34, 45]], 0x3a2c24);
    p.outline(INK);
    return p;
  },
  thornglass() {
    const p = new PixelCanvas(98, 74);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 15; i++) {
      const a = Math.PI * (1.03 + (i / 14) * 0.86) + row * 0.04;
      const R = 42 - row * 9;
      const c = [0x4aa0a8, 0x78d0c8, 0xa8ece4][row];
      const at = (d: number, r: number): [number, number] => [44 + Math.cos(a + d) * r, 58 + Math.sin(a + d) * r * 1.05];
      p.poly([at(-0.09, R - 18), at(0, R + 10), at(0.09, R - 18)], (x, y) => ((x + y) % 7 < 2 ? lighten(c, 0.55) : c));
      const [tx, ty] = at(0, R + 8);
      if ((i + row) % 3 === 0) { p.ellipse(tx, ty, 2.4, 2.4, 0xfff0a0); p.ellipse(tx, ty, 1, 1, 0xffffff); }
    }
    p.ellipse(44, 60, 34, 11, shade3(0x5a7a80, 0.25, 0.35));
    p.poly([[70, 50], [84, 51], [96, 60], [94, 64], [80, 68], [68, 66]], (_x, y) => (y < 56 ? 0xd8c8a8 : 0xb8a484));
    p.ellipse(95, 61, 2.6, 2.4, INK); eye(p, 82, 57, 3); p.line(78, 52, 86, 54, 0x5a4a38, 2);
    p.ellipse(72, 50, 4, 4.4, 0xc0ac8c); p.line(84, 65, 92, 65, 0x5a4030);
    for (const x of [22, 36, 54, 68]) { p.rect(x, 67, 7, 5, 0xa08c70); for (const d of [0, 3, 6]) p.rect(x + d, 71, 1, 2, 0xf4f0e0); }
    p.outline(INK);
    return p;
  },
  undertow() {
    const p = new PixelCanvas(104, 86);
    const W = 0x2c6c8c;
    // one wave, standing up, that never got to fall over
    p.poly([[2, 84], [6, 58], [18, 34], [38, 15], [62, 7], [84, 14], [96, 30], [95, 44], [86, 36], [74, 33], [66, 42], [68, 58], [82, 72], [102, 84]], (x, y) => ((x * 2 - y * 3 + 600) % 23 < 2 ? 0x8cd0e0 : y > 70 ? darken(W, 0.3) : x < 40 ? lighten(W, 0.12) : darken(W, 0.08)));
    for (const [x, y, r] of [[60, 8, 5], [70, 8, 6], [80, 12, 6], [89, 20, 6], [95, 30, 5], [95, 40, 4], [88, 38, 3], [80, 34, 3]]) p.ellipse(x, y, r, r * 0.8, 0xf0fcff);
    for (const [x, y] of [[12, 80], [28, 82], [48, 81], [70, 80], [90, 82]]) p.ellipse(x, y, 11, 3.4, 0xc8ecf4);
    // things it kept
    p.poly([[18, 62], [40, 58], [38, 67], [22, 69]], 0x6a4a34); p.line(29, 60, 27, 45, 0x8a6a4a, 2); p.poly([[28, 46], [38, 56], [29, 58]], 0xb8b0a0);
    p.line(50, 66, 58, 76, 0xa08a70, 2); p.rect(55, 74, 8, 2, 0xa08a70);
    for (const [x, y] of [[36, 32], [55, 28]]) { p.ellipse(x, y, 7, 6, 0x0c2034); p.ellipse(x + 1, y + 1, 3, 3, 0xa8f8f0); p.px(x, y, 0xffffff); }
    p.poly([[36, 46], [44, 42], [58, 43], [62, 50], [50, 53]], 0x0c2034);
    p.outline(INK);
    return p;
  },
  // the Burning Glass: one great eye that has only ever looked at one thing
  burningglass() {
    const p = new PixelCanvas(112, 104);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const x = 56 + Math.cos(a) * 41, y = 47 + Math.sin(a) * 38;
      p.line(56 + Math.cos(a) * 28, 47 + Math.sin(a) * 27, x, y, darken(BRASS, 0.3), 5);
      p.ellipse(x, y, 5.5, 5.5, shade3(BRASS, 0.45, 0.35)); p.ellipse(x, y, 2.2, 2.2, 0x5a3818);
      p.poly([[x + Math.cos(a + 0.9) * 4, y + Math.sin(a + 0.9) * 4], [x + Math.cos(a + 0.5) * 14, y + Math.sin(a + 0.5) * 11], [x + Math.cos(a) * 5, y + Math.sin(a) * 5]], 0xf0d080);
    }
    p.ellipse(56, 47, 34, 33, shade3(BRASS, 0.5, 0.4));
    p.ellipse(56, 47, 29, 28, 0x5a3818);
    p.ellipse(56, 47, 27.5, 26.5, (nx, ny) => (nx - ny > 0.95 ? 0x2c3868 : nx - ny > 0.6 ? 0x5070a0 : nx + ny < -0.3 ? 0xe8fcff : 0x9ce0e8));
    // the burning point
    for (const [r, c] of [[13, 0xf0a040], [9.5, 0xffd860], [6, 0xfffce0]]) p.ellipse(54, 49, r, r * 0.95, c);
    p.ellipse(54, 49, 2.2, 5, 0x7a2010);
    p.ellipse(41, 31, 7, 3.6, 0xffffff); p.ellipse(36, 38, 2.4, 3, 0xffffff);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; p.rect(Math.round(56 + Math.cos(a) * 31.4) - 1, Math.round(47 + Math.sin(a) * 30.4) - 1, 2, 2, 0x7a4c18); }
    // a stand like a claw
    p.poly([[48, 79], [64, 79], [60, 92], [52, 92]], darken(BRASS, 0.15));
    for (const s of [-1, 1]) { p.line(56 + s * 4, 90, 56 + s * 24, 100, darken(BRASS, 0.25), 5); p.ellipse(56 + s * 26, 100, 4, 3, BRASS); }
    p.outline(INK);
    return p;
  },
};
