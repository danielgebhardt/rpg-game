// Village things: stones, fence, signpost, well, crates and pots, lantern, door, statue, campfire.
import { rnd, pad, P, G, L, E, R, poly, stone, flame, blade, grain, clump, leaf, at, n1, shade, mix, shingles } from './_kit.mjs';
const W = { ink: '#3a2430', dark: '#5a3830', mid: '#83553a', lit: '#ab7648', pale: '#cf9e62' };
const S = { ink: '#38304a', dark: '#5a5270', mid: '#837b94', lit: '#aaa3b4', pale: '#cfc8cc' };
const IRON = ['#2c2438', '#4a4258', '#756c86'];
const grass = (xs, y, seed, h = 14) => { const r = rnd(seed); return G(pad(Math.min(...xs) - 8, y - h * 1.5, Math.max(...xs) + 10, y + 8), xs.map((x) => blade(x, y, 4, h * (0.6 + r() * 0.6), (r() - 0.5) * 9, r() > 0.5 ? '#4c8a4a' : '#69a552'))); };
/** a stone with a lit upper sheet and cracks */
const lump = (cx, cy, rx, ry, seed, c, n = 9) => P(stone(cx, cy, rx, ry, n, seed, 0.86), c[0]) + P(stone(cx - rx * 0.05, cy - ry * 0.1, rx * 0.84, ry * 0.8, n, seed, 0.86), c[1]) + P(stone(cx - rx * 0.16, cy - ry * 0.3, rx * 0.55, ry * 0.48, n - 1, seed + 1, 0.8), c[2]);

const rock = { id: 'rock', w: 104, h: 80, ground: 74, parts: [
  { name: 'back', z: -0.1, svg: lump(68, 44, 30, 32, 5, [S.ink, S.dark, S.mid]) },
  { name: 'front', z: 0.08, svg: lump(42, 50, 34, 28, 9, [S.dark, S.mid, S.lit]) + lump(82, 64, 14, 11, 14, [S.dark, S.mid, S.lit], 7) + grass([10, 15, 72, 92, 97], 76, 3) },
] };
const boulder = { id: 'boulder', w: 124, h: 118, ground: 112, parts: [
  { name: 'back', z: -0.14, svg: P(stone(74, 58, 44, 52, 9, 21, 1), '#4a3c4e') },
  { name: 'body', z: 0, svg: P(stone(60, 64, 54, 56, 10, 33, 0.86), '#6b5658') + P(stone(56, 58, 46, 46, 10, 33, 0.9), '#927868') + G(P(stone(48, 42, 33, 27, 8, 35), '#b89c80'), L('M62 58L70 70L66 82L74 96M70 70L84 74', '#5a4550', 2.6)) },
  { name: 'front', z: 0.14, svg: lump(98, 98, 17, 15, 37, ['#5a4550', '#806a64', '#a88e78'], 7) + G(P('M22 40C30 24 48 12 66 14C72 18 66 24 60 22C58 30 50 26 46 30C44 40 34 34 32 42C28 48 20 48 22 40Z', '#5d8f4a'), P('M34 30C42 20 54 16 62 17C54 22 46 22 40 30Z', '#8bb85e')) + grass([12, 18, 26, 78, 84], 114, 6, 16) },
] };
const rubble = { id: 'rubble', w: 116, h: 78, ground: 72, parts: [
  { name: 'back', z: -0.14, svg: poly([[24, 60], [18, 26], [44, 12], [58, 22], [56, 62]], S.ink) + G(poly([[28, 58], [23, 29], [44, 17], [53, 25], [52, 60]], S.dark), L('M24 40L54 36M38 40L40 58M40 18L41 38', S.ink, 2)) },
  { name: 'mid', z: 0, svg: poly([[62, 66], [56, 38], [84, 28], [100, 44], [98, 68]], S.dark) + poly([[62, 40], [84, 32], [96, 45], [74, 52]], S.lit) + at(66, 30, 35, 1, P('M-22 -4L20 -5L24 1L20 5L-24 4Z', W.mid)) },
  { name: 'front', z: 0.14, svg: lump(30, 58, 21, 15, 41, [S.dark, S.mid, S.lit], 7) + lump(62, 63, 15, 10, 43, [S.dark, S.mid, S.pale], 6) + lump(92, 64, 17, 11, 45, [S.dark, S.mid, S.lit], 6) + lump(10, 67, 8, 6, 46, [S.dark, S.mid, S.lit], 6) },
] };
const post = (x, top, w = 13) => P(`M${x - w / 2} 82L${x - w / 2 + 0.6} ${top + 8}L${x} ${top}L${x + w / 2 - 0.4} ${top + 8}L${x + w / 2} 82Z`, W.dark) + G(P(`M${x - w / 2 + 2.4} 80L${x - w / 2 + 2.6} ${top + 10}L${x} ${top + 4}L${x + w / 2 - 3.6} ${top + 10}L${x + w / 2 - 3.4} 80Z`, W.pale), L(`M${x - 1} ${top + 18}l.6 18M${x + 1} ${top + 42}l-.4 14`, W.lit, 1.4));
const fence = { id: 'fence', w: 100, h: 86, ground: 82, parts: [
  // rails run off both sides, level at the ends, so that neighbours join
  { name: 'rails', z: -0.03, svg: P('M-3 32C20 30 40 34 60 31C80 29 92 32 103 32L103 43C86 44 70 41 50 43C30 45 14 42 -3 43Z', W.dark) + G(P('M-3 32C20 30 40 34 60 31C80 29 92 32 103 32L103 39C86 40 70 37 50 39C30 41 14 38 -3 39Z', W.lit), L('M14 36q14 -1 24 1M62 35q12 -1 20 0', W.mid, 1.5)) + P('M-3 56C24 58 40 54 60 57C80 58 92 56 103 56L103 67C86 66 70 69 50 67C30 65 14 68 -3 67Z', W.dark) + G(P('M-3 56C24 58 40 54 60 57C80 58 92 56 103 56L103 63C86 62 70 65 50 63C30 61 14 64 -3 63Z', W.lit), L('M8 60q14 1 22 0M58 61q16 1 26 -1', W.mid, 1.5)) },
  { name: 'posts', z: 0.05, svg: post(25, 14) + post(75, 10) + grass([12, 18, 30, 34, 67, 82, 87], 84, 8, 15) },
] };
const sign = { id: 'sign', w: 112, h: 128, ground: 122, parts: [
  { name: 'post', z: -0.05, svg: P('M50 122L51 14L56 8L62 14L63 122L57 119Z', W.dark) + G(P('M52.5 120L53 16L56 12L58 15L58 119Z', W.lit), L('M55 70l.5 22', W.mid, 1.5)) + lump(40, 117, 12, 8, 51, [S.dark, S.mid, S.lit], 6) + lump(70, 118, 11, 7, 52, [S.dark, S.mid, S.lit], 6) },
  { name: 'boards', z: 0.06, svg: P('M12 24L92 20L106 34L93 50L13 48Z', W.dark) + G(P('M16 27L90 24L101 34L91 46L17 44Z', W.pale), L('M26 33C30 30 34 37 38 33S46 31 50 34S58 32 62 34S72 31 76 34M26 40C32 37 36 43 42 39S52 39 56 41S64 38 68 40', W.dark, 2.2)) + P('M20 58L88 56L89 74L21 78L9 68Z', W.dark) + G(P('M22 61L85 59L86 71L22 74L14 68Z', W.lit), L('M30 67C34 64 38 71 42 67S50 65 54 68S62 65 66 67S72 65 76 67', W.dark, 2.2)) + G(E(56, 35, 2, 2, IRON[0]), E(56, 67, 2, 2, IRON[0])) },
  { name: 'front', z: 0.14, svg: grass([34, 42, 48, 66, 72, 78], 124, 11, 18) + G(E(82, 108, 4, 4, '#e8b04a'), E(82, 108, 1.6, 1.6, '#83553a'), L('M82 112l0 10', '#4c8a4a', 1.8)) },
] };
const bricks = (x0, x1, y0, y1, rows, seed, cols, bow = 0) => { const r = rnd(seed); let s = ''; const bh = (y1 - y0) / rows; for (let i = 0; i < rows; i++) { let x = x0 - (i % 2) * 9; while (x < x1) { const w = 15 + r() * 7, a = Math.max(x0, x) + 1, b = Math.min(x1, x + w) - 1; const c = (v) => Math.sin(((v - x0) / (x1 - x0)) * Math.PI) * bow; if (b - a > 3) s += poly([[a, y0 + i * bh + 1.2 + c(a)], [b, y0 + i * bh + 1.2 + c(b)], [b, y0 + (i + 1) * bh - 1 + c(b)], [a, y0 + (i + 1) * bh - 1 + c(a)]], cols[Math.floor(r() * cols.length)]); x += w; } } return s; };
const well = { id: 'well', w: 136, h: 158, ground: 148, parts: [
  { name: 'back', z: -0.2, svg: P('M16 96C18 76 118 76 120 96L118 116L18 116Z', S.ink) + G(P('M27 97C30 84 106 84 109 97C106 110 30 110 27 97Z', '#241a3c'), P('M40 102C50 98 86 98 96 102C88 108 48 108 40 102Z', '#3c5c96'), L('M52 103q8 -2 16 0', '#9ac4dc', 1.8)) },
  { name: 'frame', z: -0.02, svg: R(24, 40, 10, 72, W.dark) + R(102, 40, 10, 72, W.dark) + G(R(26, 40, 5, 72, W.lit), R(104, 40, 5, 72, W.lit)) + P('M28 54L108 52L108 60L28 62Z', W.mid) + G(P('M54 50L82 49L82 64L54 65Z', '#d8bd8c'), L('M58 50l0 14M63 50l0 14M68 50l0 14M73 50l0 14M78 50l0 13', '#a5844f', 1.6)) + P('M66 63L69 63L69.5 86L66.5 86Z', '#d8bd8c') + P('M54 84L82 84L79 104L57 104Z', W.dark) + G(P('M57 87L79 87L76.5 101L59.5 101Z', W.lit), R(56, 91, 24, 3.4, IRON[1])) },
  { name: 'wall', z: 0.16, svg: P('M12 97C30 116 106 116 124 97L120 142C104 154 32 154 16 142Z', S.ink) + G(bricks(17, 119, 105, 139, 3, 61, [S.dark, S.mid, S.mid, S.lit], 8)) + G(P('M10 95C30 113 106 113 126 95L126 104C106 123 30 123 10 104Z', S.pale), L('M34 108l-1 9M58 112l0 9M84 112l0 9M106 107l1 9', S.dark, 2)) + grass([14, 20, 27, 110, 118, 124], 152, 17, 20) },
  { name: 'roof', z: 0.06, svg: P('M68 4L132 46L126 54L68 18L10 54L4 46Z', '#5e2a38') + G(P('M68 8L124 47L12 47Z', '#a8483c'), shingles(14, 122, 12, 50, 50, '#6e3038', 3, 11)) + P('M62 6L68 1L74 6L70 14L66 14Z', '#d9704a') },
] };
const crate = { id: 'crate', w: 100, h: 96, ground: 90, parts: [
  { name: 'back', z: -0.2, svg: P('M12 26L22 12L90 12L90 74L84 88L12 88Z', W.ink) + G(P('M15 25L24 14L87 14L80 25Z', W.pale), L('M20 20L84 19.5M34 14l-6 11M58 14l-4 11', W.mid, 1.6)) },
  { name: 'front', z: 0.1, svg: R(9, 24, 74, 66, W.dark) + G(R(12, 27, 68, 60, W.mid), [40, 53, 66].map((y) => L(`M12 ${y}L80 ${y + 0.4}`, W.ink, 2)).join(''), grain(14, 30, 60, 54, 9, 4, W.dark)) + P('M18 30L30 28L77 78L74 86L64 87L15 36Z', W.lit) + G(P('M8 23L84 23L84 33L8 34Z', W.pale), P('M8 80L84 80L84 91L8 91Z', W.pale), P('M8 23L18 23L18 91L8 91Z', W.pale), P('M74 23L84 23L84 91L74 91Z', W.pale), L('M18 34L18 80M74 33L74 80M18 34L74 33M18 80L74 80', W.mid, 1.6), [[13, 28], [79, 28], [13, 86], [79, 86]].map(([x, y]) => E(x, y, 2, 2, IRON[0])).join('')) },
] };
const barrel = { id: 'barrel', w: 88, h: 104, ground: 97, parts: [
  { name: 'body', z: 0, svg: P('M16 16C4 40 4 72 16 92C30 100 58 100 72 92C84 72 84 40 72 16Z', W.dark) + G(P('M20 18C10 42 10 70 20 90C32 96 56 96 68 90C78 70 78 42 68 18Z', W.mid), P('M27 18C20 42 20 70 27 92L43 94L43 18Z', W.lit), P('M30 20C25 42 25 70 30 91L37 92C33 70 33 42 37 20Z', W.pale), L('M27 18C20 42 20 70 27 93M43 18L43 95M58 18C62 42 62 70 58 93', W.dark, 1.8)) },
  { name: 'hoops', z: 0.08, svg: P('M9 34C24 42 64 42 79 34L80.5 43C64 51 24 51 7.5 43Z', IRON[1]) + P('M7.5 66C24 74 64 74 80.5 66L79 75C64 83 24 83 9 75Z', IRON[1]) + G([[16, 41], [44, 45], [72, 41], [16, 73], [44, 77], [72, 73]].map(([x, y]) => E(x, y, 1.9, 1.9, '#a79cb0')).join('')) },
  { name: 'lid', z: -0.04, svg: P('M14 17C16 5 72 5 74 17C72 28 16 28 14 17Z', W.dark) + G(P('M19 16.5C22 8 66 8 69 16.5C66 24 22 24 19 16.5Z', W.pale), L('M34 10.5l-1 12M50 10l1 13', W.mid, 1.6)) },
] };
const pot = { id: 'pot', w: 80, h: 88, ground: 82, parts: [
  { name: 'body', z: 0, svg: P('M26 24C4 32 2 66 24 82L56 82C78 66 76 32 54 24Z', '#7a3a34') + G(P('M28 26C10 34 8 64 27 79L52 79C70 64 69 34 51 26Z', '#b4603e'), P('M29 28C16 36 14 60 29 77L38 78C26 60 26 40 36 27Z', '#d98d5a'), P('M10 48C24 54 54 54 69 48L69 57C54 63 24 63 11 57Z', '#f0cf96'), L('M14 54l5 4l5 -3l5 5l6 -4l5 4l6 -4l5 4l5 -5l5 3l5 -4', '#7a3a34', 2)) },
  { name: 'rim', z: 0.08, svg: P('M19 17C22 9 58 9 61 17C60 26 56 28 40 28C24 28 20 26 19 17Z', '#8e4838') + G(P('M22 15.5C26 10.5 54 10.5 58 15.5C54 20.5 26 20.5 22 15.5Z', '#e0a06c'), P('M27 15.8C31 13 49 13 53 15.8C49 18.8 31 18.8 27 15.8Z', '#3a2030')) },
] };
const grave = { id: 'grave', w: 90, h: 104, ground: 96, parts: [
  { name: 'back', z: -0.08, svg: P('M22 96L20 40C20 8 76 6 76 40L76 96Z', S.ink) },
  { name: 'stone', z: 0, svg: P('M16 96L15 42C15 12 69 11 70 42L71 60L66 66L71 72L71 96Z', S.dark) + G(P('M20 94L19 43C20 17 64 17 65 42L66 57L60 65L66 74L66 94Z', S.mid), P('M20 94L19 43C20 24 36 20 46 22C30 26 27 38 27 52L28 94Z', S.lit)) + G(E(44, 38, 9, 9, S.ink), P('M44 31a7 7 0 1 0 6.5 9.6a5.4 5.4 0 0 1 -6.5 -9.6Z', S.pale), L('M32 56L56 56M34 63L54 63M37 70L51 70', S.ink, 2.4)) },
  { name: 'front', z: 0.12, svg: G(P('M4 97C8 84 30 82 46 86C64 80 82 88 86 97Q46 102 4 97Z', '#3d6a48'), P('M10 96C16 88 30 87 40 91C34 95 24 97 10 96Z', '#5d944e')) + grass([12, 18, 68, 76, 81], 94, 13, 20) + G(L('M58 96q-2 -12 -8 -16', '#3d6a48', 2), E(50, 79, 4.4, 4, '#e8dcf0'), E(46, 83, 3.6, 3.4, '#cdb8e0'), E(53, 84, 3.6, 3.2, '#fff8e8')) },
] };
const lamp = { id: 'lamp', w: 84, h: 192, ground: 186, parts: [
  { name: 'post', z: -0.02, svg: P('M24 186C28 176 36 174 38 162L39 74L47 74L48 162C50 174 58 176 62 186Q43 191 24 186Z', IRON[0]) + G(P('M30 184C36 176 40 172 41 160L41 76L44 76L44.5 160C45 172 46 178 46 185Z', IRON[2])) + P('M36 104L50 104L51 110L35 110Z', IRON[1]) + P('M42 80C26 86 22 98 32 100C36 98 32 94 32 92C34 88 40 88 43 90Z', IRON[1]) + P('M44 80C60 86 64 98 54 100C50 98 54 94 54 92C52 88 46 88 43 90Z', IRON[1]) },
  { name: 'back', z: -0.08, svg: P('M22 30L64 30L58 74L28 74Z', IRON[0]) },
  { name: 'flame', z: 0, pivot: [43, 72], anim: 'flicker', glow: 1, svg: P('M26 33L60 33L55 70L31 70Z', '#f8c25c') + P('M32 36L54 36L51 67L35 67Z', '#ffdf8c') + P('M43 66C33 66 34 54 40 48C42 44 43 42 44 38C50 46 53 52 52 58C51 64 48 66 43 66Z', '#fff3c4') },
  { name: 'cage', z: 0.06, svg: P('M21 28L65 28L64 34L22 34Z', IRON[1]) + P('M24 32L28 32L33 72L29 72Z', IRON[0]) + P('M58 32L62 32L57 72L53 72Z', IRON[0]) + P('M26 70L60 70L57 78L29 78Z', IRON[1]) + P('M43 6C48 14 62 18 68 29L18 29C24 18 38 14 43 6Z', IRON[0]) + G(P('M42 12C34 18 26 20 23 27L40 27Z', IRON[2])) + G(E(43, 6, 4.4, 4.4, '#e8b04a')) },
] };
const door = { id: 'door', w: 92, h: 132, ground: 126, parts: [
  { name: 'frame', z: -0.06, svg: P('M4 126L4 38C6 -8 86 -8 88 38L88 126Z', W.ink) + G(P('M7 126L7 38C10 -3 82 -3 85 38L85 126L76 126L76 40C74 10 18 10 16 40L16 126Z', S.lit), L('M7 62l9 0M7 92l9 0M76 62l9 0M76 92l9 0M9 32l8 4M24 12l5 8M46 5l0 9M68 12l-5 8M83 32l-8 4', S.dark, 2.2)) },
  { name: 'planks', z: 0, svg: P('M15 125L15 42C17 12 75 12 77 42L77 125Z', W.ink) + G(P('M18 124L18 43C20 27 26 21 32 19L32 124Z', '#a8603c'), P('M34 124L34 18C40 16 42 16 46 16L46 124Z', '#c47a48'), P('M48 124L48 16C52 16 56 17 60 18.5L60 124Z', '#b46a40'), P('M62 124L62 20C70 24 73 32 74 43L74 124Z', '#94523a'), grain(19, 50, 53, 60, 12, 5, '#7a4030', true)) + P('M16 52L58 50L64 55L58 60L16 60Z', IRON[1]) + P('M16 94L58 92L64 97L58 102L16 102Z', IRON[1]) + G([22, 36, 50].flatMap((x) => [55, 97].map((y) => E(x, y, 2, 2, '#a79cb0'))).join('')) },
  { name: 'front', z: 0.05, svg: G(P('M42 27C48 27 52 31 52 37L52 44L36 44L36 37C36 31 38 27 42 27Z', W.ink), P('M44 29.6C48 30 49.6 33 49.6 37L49.6 41.6L38.4 41.6L38.4 37C38.4 32 40 29.6 44 29.6Z', '#ffd27a'), L('M44 29L44 42M38 36L50 36', W.ink, 1.6)) + G(E(67, 78, 5, 5, '#e8b04a'), E(66, 77, 2, 2, '#fff0b8')) + P('M2 122L90 122L92 131L0 131Z', S.mid) },
] };
const statue = { id: 'statue', w: 112, h: 200, ground: 192, parts: [
  { name: 'base', z: -0.06, svg: P('M12 192L16 166L24 164L26 140L86 140L88 164L96 166L100 192Z', S.ink) + G(R(29, 143, 54, 20, S.mid), R(19, 169, 74, 20, S.dark), R(29, 143, 20, 20, S.lit), R(19, 169, 26, 20, S.mid)) + G(R(40, 147, 32, 12, '#d8b060'), L('M45 151L67 151M47 155L64 155', W.dark, 1.6)) },
  { name: 'cloak', z: -0.02, svg: P('M56 46C36 52 28 74 24 140L90 140C86 74 78 52 56 46Z', S.dark) + P('M56 50C44 58 40 80 38 140L76 140C74 80 70 58 56 50Z', S.mid) + G(P('M52 60C46 74 44 100 43 138L55 138C54 104 54 76 56 58Z', S.lit), L('M64 72C68 90 68 118 68 138', S.dark, 2.2)) },
  { name: 'head', z: 0.04, svg: P('M56 12C40 14 36 34 40 50C46 60 66 60 72 50C76 34 72 14 56 12Z', S.dark) + G(P('M56 24C48 24 46 34 48 44C50 52 62 52 64 44C66 34 64 24 56 24Z', S.pale), L('M50.5 37q2.4 2 4 0M58 37q2.4 2 4 0M53 45q3 1.6 6 0', S.ink, 1.8)) },
  { name: 'lantern', z: 0.14, svg: P('M36 74C26 78 34 98 52 102L58 94L46 84Z', S.lit) + P('M76 74C88 78 78 98 60 102L54 94L66 84Z', S.lit) + P('M44 88L68 88L66 118L46 118Z', S.ink) + G(P('M48 92L64 92L63 114L49 114Z', '#d8b060'), L('M56 91L56 115M48 103L64 103', S.ink, 1.8)) + P('M56 76L70 89L42 89Z', S.dark) },
  { name: 'moss', z: 0.18, svg: G(P('M12 193C18 180 34 182 40 190C46 186 50 190 52 194Z', '#4c7a48')) + P('M34 68C38 60 46 58 50 62C46 66 44 72 42 80C40 74 36 74 34 68Z', '#5d8f4a') },
] };
const campfire = { id: 'campfire', w: 126, h: 116, ground: 108, parts: [
  { name: 'backstones', z: -0.2, svg: [[34, 90, 12], [54, 84, 13], [76, 84, 13], [95, 91, 12]].map(([x, y, r], i) => G(P(stone(x, y, r, r * 0.8, 7, 70 + i), S.dark), P(stone(x - 2, y - 3, r * 0.6, r * 0.45, 6, 80 + i), S.mid))).join('') },
  { name: 'flameback', z: -0.06, glow: 1, anim: 'flicker', pivot: [63, 96], svg: P('M63 98C36 98 26 78 36 58C40 66 46 66 48 58C46 40 58 30 62 10C74 28 80 34 80 50C84 50 88 46 88 40C98 56 102 72 94 86C88 96 76 98 63 98Z', '#d8482c') + P('M63 96C44 96 36 82 42 68C48 72 54 70 54 62C54 50 60 42 64 32C70 44 74 50 74 60C80 62 82 60 84 56C90 68 88 80 84 88C78 95 72 96 63 96Z', '#f08a30') },
  { name: 'logs', z: 0.04, svg: P('M18 100L92 74L98 82L26 110Z', W.ink) + G(P('M22 101L92 77L95 81L25 106Z', W.mid)) + P('M108 100L34 74L28 82L100 110Z', W.dark) + G(P('M104 101L35 77L31 81L101 107Z', W.lit), E(104, 104.5, 5, 6, W.pale), E(104, 104.5, 2.4, 3, W.mid)) },
  { name: 'flamefront', z: 0.1, glow: 1, anim: 'flicker', pivot: [63, 100], svg: P('M64 100C48 100 44 88 50 78C54 80 58 78 58 72C58 64 62 60 65 52C70 60 74 66 73 74C78 76 80 74 81 72C86 82 84 92 78 97C74 100 70 100 64 100Z', '#ffc24e') + P('M65 99C56 99 54 91 58 85C62 84 64 78 66 73C71 79 75 86 73 93C71 98 69 99 65 99Z', '#fff0b4') },
  { name: 'frontstones', z: 0.22, svg: [[18, 100, 13], [40, 105, 14], [64, 107, 13], [88, 105, 14], [110, 100, 12]].map(([x, y, r], i) => G(P(stone(x, y, r, r * 0.72, 7, 90 + i, 0.8), S.mid), P(stone(x - 1, y - 3, r * 0.62, r * 0.38, 6, 99 + i), i === 2 ? '#e0a878' : S.pale))).join('') },
] };
export default [rock, boulder, rubble, fence, sign, well, crate, barrel, pot, grave, lamp, door, statue, campfire];
