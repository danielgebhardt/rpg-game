// Dungeon basics: pillar, chests, the Ember Shard, shrine, torch, stairs, mine and sluice gear, boat and ship.
import { rnd, pad, P, G, L, E, R, poly, stone, grain, flame, blade, leaf, clump, at, n1, shingles, shade } from './_kit.mjs';
const W = { ink: '#3a2430', dark: '#5a3830', mid: '#83553a', lit: '#ab7648', pale: '#cf9e62' };
const S = { ink: '#38304a', dark: '#5a5270', mid: '#837b94', lit: '#aaa3b4', pale: '#cfc8cc' };
const I = { ink: '#2c2438', dark: '#4a4258', mid: '#756c86', lit: '#a79cb0' };
const GOLD = ['#a8702c', '#e8b04a', '#ffe09a'];
const lump = (cx, cy, rx, ry, seed, c, n = 7) => G(pad(cx - rx - 8, cy - ry - 8, cx + rx + 8, cy + ry + 10), P(stone(cx, cy, rx, ry, n, seed, 0.86), c[0]), P(stone(cx - rx * 0.08, cy - ry * 0.2, rx * 0.76, ry * 0.66, n, seed, 0.86), c[1]), P(stone(cx - rx * 0.18, cy - ry * 0.36, rx * 0.46, ry * 0.36, 6, seed + 1), c[2]));
const rivets = (pts, r = 2) => pts.map(([x, y]) => E(x, y, r, r, I.lit)).join('');

const pillar = { id: 'pillar', w: 100, h: 214, ground: 206, parts: [
  { name: 'back', z: -0.12, svg: P('M20 200L24 20L76 20L80 200Z', S.ink) },
  { name: 'shaft', z: 0, svg: P('M24 184L28 34L72 34L76 184Z', S.dark) + G(P('M27 184L31 34L69 34L72 184Z', S.mid), P('M31 184L34 34L44 34L43 184Z', S.pale), P('M48 184L48 34L57 34L58 184Z', S.lit), L('M45.5 36L45.5 184M60 36L62 184M69 36L71 184', S.dark, 2.2), L('M63 90l-7 9l4 10l-6 8', S.ink, 2)) },
  { name: 'capital', z: 0.08, svg: P('M12 4L88 4L88 16L82 20C82 34 74 40 66 40L34 40C26 40 18 34 18 20L12 16Z', S.dark) + G(P('M14 6L86 6L86 13L14 13Z', S.pale), P('M22 19C22 31 30 37 38 37C42 31 42 25 34 24C30 24 30 30 34 30C28 32 25 26 25 19Z', S.lit), P('M78 19C78 31 70 37 62 37C58 31 58 25 66 24C70 24 70 30 66 30C72 32 75 26 75 19Z', S.lit), P('M50 18L55 27L50 36L45 27Z', S.pale)) },
  { name: 'base', z: 0.12, svg: P('M14 206L16 190L22 188L24 176L76 176L78 188L84 190L86 206Z', S.dark) + G(R(27, 178, 46, 8, S.lit), P('M19 191L81 191L83 204L17 204Z', S.mid), P('M19 191L52 191L46 204L17 204Z', S.lit)) + lump(84, 203, 8, 6, 3, [S.dark, S.mid, S.lit]) },
] };
const lock = (x, y) => G(P(`M${x - 8} ${y - 8}L${x + 8} ${y - 8}L${x + 8} ${y + 6}L${x} ${y + 12}L${x - 8} ${y + 6}Z`, GOLD[1]), L(`M${x - 5} ${y - 5}l10 0`, GOLD[2], 2), E(x, y - 1, 2.6, 2.6, '#3a2030'), P(`M${x - 1.4} ${y}h2.8l1 7h-4.8Z`, '#3a2030'));
const boxFront = (y0, y1) => P(`M8 ${y0}L100 ${y0}L97 ${y1}L11 ${y1}Z`, W.dark) + G(P(`M11 ${y0 + 2}L97 ${y0 + 2}L94 ${y1 - 3}L14 ${y1 - 3}Z`, '#a5563a'), L(`M12 ${(y0 * 2 + y1) / 3}L96 ${(y0 * 2 + y1) / 3}M13 ${(y0 + y1 * 2) / 3}L95 ${(y0 + y1 * 2) / 3}`, W.dark, 2), grain(16, y0 + 3, 70, y1 - y0 - 8, 7, 5, '#83403a')) + G([[8, 12], [88, 12]].map(([x]) => P(`M${x} ${y0}L${x + 12} ${y0}L${x + (x < 50 ? 13 : 9)} ${y1}L${x + (x < 50 ? 3 : 0)} ${y1}Z`, GOLD[0]) + P(`M${x + 2} ${y0 + 2}L${x + 9} ${y0 + 2}L${x + 9} ${y1 - 2}L${x + 4} ${y1 - 2}Z`, GOLD[1]) + E(x + 6.4, y0 + 8, 1.8, 1.8, GOLD[2]) + E(x + 6.6, y1 - 8, 1.8, 1.8, GOLD[2])));
const chest = { id: 'chest', w: 108, h: 92, ground: 86, parts: [
  { name: 'back', z: -0.14, svg: P('M12 40C14 18 24 8 36 6L74 6C86 8 94 18 96 40Z', W.ink) },
  { name: 'box', z: 0.04, svg: boxFront(46, 86) },
  { name: 'lid', z: 0.1, svg: P('M4 50C2 24 18 12 32 11L76 11C90 12 106 24 104 50Z', W.dark) + G(P('M8 47C7 28 20 15 33 14L75 14C88 15 101 28 100 47Z', '#c4703f'), P('M12 40C14 26 24 18 34 17L74 17C82 18 90 23 94 30C72 22 32 22 12 40Z', '#e09a5a'), L('M9 38q45 -9 90 0', W.dark, 1.8)) + G(P('M12 50C10 28 16 18 24 13L35 11C26 20 23 32 24 50Z', GOLD[1]), P('M96 50C98 28 92 18 84 13L73 11C82 20 85 32 84 50Z', GOLD[1]), P('M3 44L105 44L105 52L3 52Z', GOLD[0]), P('M4 45L104 45L104 48.6L4 48.6Z', GOLD[1])) + lock(54, 52) },
] };
const chestOpen = { id: 'chestOpen', w: 108, h: 112, ground: 106, parts: [
  { name: 'lid', z: -0.2, svg: P('M4 58L10 16C22 4 86 4 98 16L104 58Z', W.dark) + G(P('M12 56L17 21C28 12 80 12 91 21L96 56Z', '#4a2430'), L('M14 42q40 -8 80 0', W.dark, 2)) + G(P('M4 58L10 16L20 9L16 58Z', GOLD[1]), P('M104 58L98 16L88 9L92 58Z', GOLD[1]), P('M10 16C22 3 86 3 98 16L96 22C84 10 24 10 12 22Z', GOLD[0])) },
  { name: 'light', z: -0.06, glow: 0.9, anim: 'look', svg: P('M16 66L8 30L30 46L34 14L50 42L62 10L70 44L94 26L92 66Z', '#f4b24a') + P('M24 66L24 44L40 54L48 32L58 52L74 38L84 66Z', '#ffdf90') },
  { name: 'gold', z: 0.0, glow: 0.35, svg: G(pad(10, 40, 98, 76), [[24, 62, 8], [38, 57, 9], [54, 54, 9], [70, 57, 9], [84, 62, 8], [46, 62, 8], [62, 62, 8]].map(([x, y, r]) => E(x, y, r, r * 0.7, GOLD[0]) + E(x, y - 1.4, r * 0.86, r * 0.56, GOLD[1]) + E(x - 1, y - 2, r * 0.4, r * 0.24, GOLD[2])), P('M8 60L100 60L98 72L10 72Z', GOLD[0])) },
  { name: 'box', z: 0.08, svg: boxFront(64, 106) + G(P('M4 60L104 60L104 68L4 68Z', GOLD[0]), P('M5 61L103 61L103 64.4L5 64.4Z', GOLD[1])) + lock(54, 72) },
] };
// the shard: a long flame-coloured crystal held up by its stone
const CR = ['#a83a34', '#e2683a', '#f8a848', '#ffd98a', '#fff3cc'];
const crystal = { id: 'crystal', w: 120, h: 176, ground: 168, parts: [
  { name: 'rays', z: -0.16, glow: 0.7, anim: 'look', pivot: [60, 74], svg: P(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283 - 1.571, b = a + 0.262, k = i % 2 ? 42 : 58; return `${i ? 'L' : 'M'}${n1(60 + Math.cos(a) * k)} ${n1(70 + Math.sin(a) * k * 1.12)}L${n1(60 + Math.cos(b) * 27)} ${n1(70 + Math.sin(b) * 30)}`; }).join('') + 'Z', '#f0a04a') },
  { name: 'stoneback', z: -0.08, svg: P('M22 164C22 140 30 126 42 122L78 122C90 126 98 140 98 164Z', S.ink) },
  { name: 'small', z: -0.03, glow: 1, svg: P('M30 136L20 104L30 88L42 106L44 136Z', CR[1]) + G(P('M34 134L24 106L30 94L33 106Z', CR[3])) + P('M88 136L100 110L91 96L80 110L76 136Z', CR[1]) + G(P('M84 134L82 112L90 102L91 112Z', CR[3])) },
  { name: 'shard', z: 0.02, glow: 1, anim: 'float', pivot: [60, 74], svg: P('M60 6L84 48L76 112L60 134L42 110L36 50Z', CR[0]) + G(P('M60 10L80 49L73 110L60 129L45 108L40 51Z', CR[1]), P('M60 10L40 51L54 58Z', CR[3]), P('M60 10L54 58L66 56L80 49Z', CR[2]), P('M40 51L54 58L56 122L45 108Z', CR[2]), P('M54 58L66 56L62 126L56 122Z', CR[4]), P('M66 56L80 49L73 110L62 126Z', CR[1])) },
  { name: 'stone', z: 0.12, svg: P('M12 168C12 150 22 142 30 138L44 128L56 140L68 130L84 128L92 140C102 144 108 154 108 168Z', S.dark) + G(P('M18 166C19 152 28 146 34 142L45 133L56 145L52 166Z', S.mid), P('M60 166L62 144L70 134L82 132L80 150L86 166Z', S.mid), P('M24 160C26 152 32 148 38 145L44 140L48 146L42 162Z', S.lit), L('M66 146l6 8l-2 8', S.ink, 2)) + lump(104, 162, 11, 8, 5, [S.dark, S.mid, S.lit]) },
] };
const shrine = { id: 'shrine', w: 136, h: 190, ground: 180, parts: [
  { name: 'back', z: -0.2, svg: P('M22 172L22 60L114 60L114 172Z', '#3c4a78') + G(E(68, 94, 25, 25, '#5a70a8'), Array.from({ length: 8 }, (_, i) => P('M68 66L71.6 74L64.4 74Z', '#ffd27a', `transform="rotate(${i * 45} 68 94)"`)), E(68, 94, 15, 15, '#ffd27a'), E(68, 94, 9, 9, '#fff3cc')) },
  { name: 'figure', z: -0.06, svg: P('M46 162C44 134 54 122 58 116C52 104 58 94 68 94C78 94 84 104 78 116C82 122 92 134 90 162Z', S.lit) + G(P('M54 160C53 136 60 124 65 119C60 110 62 100 68 98C70 104 69 112 68 118C70 130 70 146 68 160Z', '#fff4e2'), E(68, 106, 5.4, 6.6, S.pale)) + P('M52 134C58 130 64 136 68 140C72 136 78 130 84 134C80 144 72 148 68 148C64 148 56 144 52 134Z', S.pale) },
  { name: 'columns', z: 0.06, svg: [22, 98].map((x) => P(`M${x - 3} 166L${x - 3} 158L${x} 156L${x + 1} 68L${x - 3} 66L${x - 3} 58L${x + 19} 58L${x + 19} 66L${x + 15} 68L${x + 16} 156L${x + 19} 158L${x + 19} 166Z`, S.mid) + G(P(`M${x + 3} 156L${x + 4} 69L${x + 9} 69L${x + 9} 156Z`, '#fff4e2'), L(`M${x + 12} 70L${x + 12.6} 155`, S.dark, 1.6))).join('') },
  { name: 'candles', z: 0.18, svg: [[50, 13], [86, 10], [76, 7]].map(([x, h]) => P(`M${x - 4} ${166}L${x - 3.6} ${166 - h}L${x + 3.6} ${166 - h}L${x + 4} ${166}Z`, '#f6e6c8')).join('') },
  { name: 'flame', z: 0.19, glow: 1, anim: 'flicker', pivot: [68, 158], svg: [[50, 154], [86, 157], [76, 160]].map(([x, y]) => G(pad(x - 12, y - 20, x + 12, y + 8), P(`M${x} ${y}C${x - 5} ${y} ${x - 4} ${y - 7} ${x} ${y - 13}C${x + 4} ${y - 7} ${x + 5} ${y} ${x} ${y}Z`, '#f8b44a'), P(`M${x} ${y - 1}C${x - 2.4} ${y - 1} ${x - 2} ${y - 5} ${x} ${y - 8}C${x + 2} ${y - 5} ${x + 2.4} ${y - 1} ${x} ${y - 1}Z`, '#fff3c4'))).join('') },
  { name: 'roof', z: 0.12, svg: P('M68 4L130 50L126 60L10 60L6 50Z', '#35508c') + G(P('M68 9L122 50L14 50Z', '#5a82c4'), shingles(16, 120, 14, 54, 48, '#35508c', 3, 11)) + G(P('M6 50L130 50L127 60L9 60Z', S.pale), L('M12 55.4L124 55.4', S.mid, 1.6)) + G(E(68, 34, 8, 8, '#ffd27a'), P('M71 28a6.4 6.4 0 1 0 2 9a5 5 0 0 1 -2 -9Z', '#35508c')) },
  { name: 'steps', z: 0.24, svg: P('M10 180L12 170L20 169L22 163L114 163L116 169L124 170L126 180Z', S.dark) + G(R(25, 165, 86, 5, S.pale, 0.4), R(14, 172, 108, 6.4, S.lit, 0.4)) },
] };
const torch = { id: 'torch', w: 70, h: 156, ground: 148, parts: [
  { name: 'post', z: 0, svg: P('M14 148L20 138L29 136L31 62L40 62L42 136L51 138L56 148Z', W.dark) + G(P('M31.6 136L33 64L36 64L36.4 136Z', W.lit), grain(32, 70, 7, 60, 4, 3, W.mid, true)) + P('M28 92L43 92L43.6 100L27.6 100Z', I.dark) + P('M19 144L52 144L56 149L14 149Z', S.dark) },
  { name: 'flame', z: 0.03, glow: 1, anim: 'flicker', pivot: [35, 56], svg: flame(35, 58, 34, 54) },
  { name: 'cup', z: 0.08, svg: P('M16 46L54 46L46 68L24 68Z', I.ink) + G(P('M18 47L52 47L50 53L20 53Z', I.mid), P('M23 56L31 56L32 66L27 66Z', I.dark)) + P('M17 46L16 36L22 46Z', I.dark) + P('M53 46L54 36L48 46Z', I.dark) + P('M32 46L35 38L38 46Z', I.dark) },
] };
const arch = { id: 'arch', w: 144, h: 196, ground: 188, parts: [
  { name: 'dark', z: -0.2, svg: P('M24 188L24 78C26 26 118 26 120 78L120 188Z', '#231630') + P('M32 188L32 84C36 44 108 44 112 84L112 188Z', '#1a1028') },
  { name: 'arch', z: 0.04, svg: P('M2 188L4 76C8 -6 136 -6 140 76L142 188L108 188L108 82C106 38 38 38 36 82L36 188Z', S.ink) + G([0, 1, 2, 3, 4].flatMap((i) => [[6, 34, 0], [110, 138, 1]].map(([a, b, k]) => poly([[a + (i % 2 ? 1 : 0), 92 + i * 19.4], [b - (i % 2 ? 0 : 1), 92 + i * 19.4], [b, 108.6 + i * 19.4], [a, 108.6 + i * 19.4]], (i + k) % 2 ? S.mid : S.lit))), Array.from({ length: 9 }, (_, i) => { const a = Math.PI + ((i + 0.06) / 9) * Math.PI, b = Math.PI + ((i + 0.94) / 9) * Math.PI, o = (t, rx, ry) => [72 + Math.cos(t) * rx, 86 + Math.sin(t) * ry]; return poly([o(a, 66, 69), o((a + b) / 2, 66.5, 70), o(b, 66, 69), o(b, 38, 38), o(a, 38, 38)], i === 4 ? S.pale : i % 2 ? S.mid : S.lit); }), E(72, 32, 6, 6, '#e8b04a')) },
  { name: 'ivy', z: 0.14, svg: P('M6 60C12 26 34 12 58 10C62 16 54 22 48 24C44 34 36 32 32 38C32 50 22 52 22 62C22 78 14 86 12 98C6 90 4 74 6 60Z', '#3b6a48') + G([[14, 88, 190], [16, 72, 150], [22, 56, 130], [28, 42, 120], [38, 32, 100], [48, 22, 80], [12, 62, 200], [30, 26, 40]].map(([x, y, a], i) => leaf(x, y, a, 0.6, i % 2 ? '#5d944e' : '#7db556'))) + G(blade(128, 190, 5, 20, 4, '#4c8a4a'), blade(134, 190, 5, 15, 6, '#69a552'), blade(122, 190, 5, 13, -4, '#69a552')) },
] };
// going up: five risers climbing away between two low walls
const stairsUp = { id: 'stairsUp', w: 112, h: 122, ground: 114, parts: [
  { name: 's5', z: -0.28, svg: P('M20 114L20 6L92 6L92 114Z', S.ink) + G(R(24, 9, 64, 8, '#fff0d4', 0.4), R(24, 17, 64, 12, S.lit, 0.4)) },
  { name: 's4', z: -0.16, svg: G(R(18, 28, 76, 86, S.ink, 0.3), R(20, 28, 72, 8, '#efe2cf', 0.4), R(20, 36, 72, 12, S.mid, 0.4)) },
  { name: 's3', z: -0.04, svg: G(R(16, 48, 80, 66, S.ink, 0.3), R(18, 48, 76, 8, S.pale, 0.4), R(18, 56, 76, 12, shade(S.mid, -0.12), 0.4)) },
  { name: 's2', z: 0.08, svg: G(R(14, 68, 84, 46, S.ink, 0.3), R(16, 68, 80, 8.6, S.lit, 0.4), R(16, 77, 80, 13, S.dark, 0.4)) },
  { name: 's1', z: 0.2, svg: G(R(12, 90, 88, 24, S.ink, 0.3), R(14, 90, 84, 9, shade(S.lit, -0.12), 0.4), R(14, 100, 84, 13, shade(S.dark, -0.15), 0.4), P('M30 90l10 0l-4 6Z', S.dark)) },
  { name: 'walls', z: 0.14, svg: [[2, 0], [110, 1]].map(([x, f]) => { const m = (v) => (f ? x - v : x + v); return P(`M${m(0)} 114L${m(0)} 78L${m(12)} 20L${m(20)} 22L${m(14)} 80L${m(14)} 114Z`, S.dark) + P(`M${m(-1)} 80L${m(12)} 18L${m(17)} 18L${m(6)} 84Z`, S.pale); }).join('') },
] };
// going down: a pit with a stone kerb; the steps sink towards you, each darker and narrower
const stairsDown = { id: 'stairsDown', w: 116, h: 96, ground: 88, parts: [
  { name: 'pit', z: -0.28, svg: P('M4 88L4 14L12 4L104 4L112 14L112 88Z', S.dark) + G(P('M8 16L14 7L102 7L108 16Z', S.pale), P('M14 18L102 18L102 88L14 88Z', '#1f1430'), L('M36 7l-2 9M58 7l0 9M80 7l2 9', S.mid, 2)) },
  { name: 's1', z: -0.18, svg: G(R(16, 20, 84, 14, '#efe2cf', 0.4), R(16, 30, 84, 8, S.mid, 0.3)) },
  { name: 's2', z: -0.1, svg: G(R(22, 36, 72, 12, S.lit, 0.4), R(22, 45, 72, 8, S.dark, 0.3)) },
  { name: 's3', z: -0.02, svg: G(R(28, 51, 60, 10, '#786e8c', 0.4), R(28, 59, 60, 8, '#453a5c', 0.3)) },
  { name: 's4', z: 0.06, svg: G(R(34, 65, 48, 8, '#50456a', 0.4), R(34, 71, 48, 17, '#2c2042', 0.3)) },
  { name: 'kerb', z: 0.2, svg: P('M2 90L2 24L14 24L16 78L100 78L102 24L114 24L114 90Z', S.dark) + G(P('M4 82L4 26L11.6 26L13 82Z', S.lit), P('M112 82L112 26L104.4 26L103 82Z', S.mid), P('M4 80L112 80L112 84L4 84Z', S.pale), L('M5 44l7 0M5 62l7 0M105 44l7 0M105 62l7 0M30 81l0 8M58 81l0 8M86 81l0 8', S.dark, 2)) },
] };
const vineStrand = (x, len, seed, c) => { const r = rnd(seed); let y = -r() * 14, X = x, s = '', d = `M${x} -2`; const lv = []; while (y < len) { const nx = x + (r() - 0.5) * 10; d += `Q${n1(X + (r() - 0.5) * 8)} ${n1(y + 7)} ${n1(nx)} ${n1(y + 14)}`; X = nx; y += 14; lv.push([X, y, (lv.length % 2 ? 1 : -1) * (100 + r() * 40), 0.45 + r() * 0.25]); } return G(pad(x - 20, -4, x + 20, len + 24), L(d, c[0], 2.6), lv.map(([a, b, t, k], i) => leaf(a, b, t, k, c[1 + (i % 2)]) + (i % 2 ? leaf(a, b, -t, k * 0.8, c[1]) : ''))); };
const vines = { id: 'vines', w: 112, h: 180, ground: 172, parts: [
  { name: 'back', z: -0.1, anim: 'sway', pivot: [56, 0], svg: [[14, 140, 1], [38, 158, 2], [62, 130, 3], [90, 152, 4]].map(([x, l, s]) => vineStrand(x, l, s, ['#24483c', '#2f6a48', '#3b7a4a'])).join('') },
  { name: 'front', z: 0.08, anim: 'sway', pivot: [56, 0], svg: [[26, 116, 5], [50, 146, 6], [76, 108, 7], [100, 124, 8]].map(([x, l, s]) => vineStrand(x, l, s, ['#3b6a48', '#5a9a4c', '#8cbf5e'])).join('') + G(pad(0, 0, 112, 100), [[24, 60], [52, 96], [77, 48], [99, 78]].map(([x, y]) => Array.from({ length: 5 }, (_, i) => `<ellipse cx="${x}" cy="${y - 4}" rx="2.6" ry="4" transform="rotate(${i * 72} ${x} ${y})" fill="#e8dcf0"/>`).join('') + E(x, y, 2, 2, '#e8b04a'))) },
  { name: 'top', z: 0.12, svg: P(clump(56, 6, 54, 10, 15, 9, 0.16).replace(/-\d+\.?\d*/g, (v) => (parseFloat(v) < -5 ? '-5' : v)), '#3b7a4a') },
] };
const wheel = (cx, cy, r, n) => G(E(cx, cy, r, r, I.ink), E(cx, cy, r - 3, r - 3, '#a5684a'), E(cx, cy, r - 9, r - 9, I.ink)) + G(pad(cx - r, cy - r, cx + r, cy + r), Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + 0.3, x = Math.cos(a), y = Math.sin(a), q = 3.4; return poly([[cx + y * q, cy - x * q], [cx + x * (r + 7) + y * 2.6, cy + y * (r + 7) - x * 2.6], [cx + x * (r + 7) - y * 2.6, cy + y * (r + 7) + x * 2.6], [cx - y * q, cy + x * q]], '#c4854f') + E(cx + x * (r + 7), cy + y * (r + 7), 4.4, 4.4, '#e0a468'); })) + G(E(cx, cy, 9, 9, GOLD[0]), E(cx - 1, cy - 1, 6.6, 6.6, GOLD[1]), E(cx - 2, cy - 2.4, 2.6, 2.4, GOLD[2]));
const sluice = { id: 'sluice', w: 124, h: 164, ground: 156, parts: [
  { name: 'gate', z: -0.2, svg: P('M14 156L14 40L110 40L110 156Z', S.ink) + G([26, 46, 66, 86].map((x) => R(x, 48, 15, 104, I.dark, 0.6) + R(x + 2, 50, 4, 100, I.mid, 0.4)), R(20, 82, 84, 9, I.mid), R(20, 126, 84, 9, I.mid), rivets([[33, 86], [53, 86], [73, 86], [93, 86], [33, 130], [53, 130], [73, 130], [93, 130]])) + P('M8 46L8 32L20 24L104 24L116 32L116 46Z', S.dark) + G(P('M11 42L11 34L21 27L103 27L113 34L113 38Z', S.lit)) },
  { name: 'lava', z: -0.1, glow: 0.9, anim: 'flicker', pivot: [62, 156], svg: P('M18 157C20 136 26 140 30 126C36 134 40 122 48 130C56 122 64 132 72 124C80 132 86 122 94 131C100 134 104 144 106 157Z', '#e2562a') + P('M26 157C28 142 34 146 38 138C48 146 60 136 72 142C82 136 92 142 98 157Z', '#ffc24e') },
  { name: 'post', z: 0, svg: P('M40 156L46 96L78 96L84 156Z', S.dark) + G(P('M44 154L49 98L62 98L60 154Z', S.lit), L('M47 118L79 118M45 136L82 136', S.ink, 2)) },
  { name: 'wheel', z: 0.12, pivot: [62, 80], svg: wheel(62, 80, 34, 6) },
  { name: 'stones', z: 0.18, svg: lump(36, 150, 14, 9, 4, [S.dark, S.mid, S.lit]) + lump(88, 151, 12, 8, 6, [S.dark, S.mid, S.lit]) },
] };
const gem = (x, y, s, a, c) => at(x, y, a, s, P('M-7 0L-6 -20L0 -28L7 -19L6 0Z', c[0]) + P('M-7 0L-6 -20L0 -28L0 0Z', c[1]) + P('M-3 -4L-2.6 -17L0 -21L0 -4Z', c[2]));
const ORE = ['#6a4aa8', '#a07ae0', '#e0c8ff'];
const ore = { id: 'ore', w: 118, h: 108, ground: 100, parts: [
  { name: 'back', z: -0.14, svg: P(stone(66, 54, 42, 46, 9, 5, 0.95), S.ink) },
  { name: 'gemsback', z: -0.05, glow: 0.5, svg: G(pad(70, 0, 118, 60), gem(86, 38, 1.15, 28, ORE), gem(76, 32, 0.9, 4, ORE)) + G(gem(28, 48, 1, -34, ORE)) },
  { name: 'rock', z: 0.04, svg: P(stone(56, 66, 48, 40, 10, 8, 0.86), S.dark) + P(stone(50, 62, 38, 30, 9, 8, 0.9), S.mid) + G(P(stone(40, 52, 22, 15, 8, 11), S.lit), L('M66 48l10 10l-3 12l9 8M34 72l8 8l-2 10', S.ink, 2.2)) },
  { name: 'gems', z: 0.12, glow: 0.65, svg: G(pad(40, 30, 90, 90), gem(60, 76, 0.95, -14, ORE), gem(72, 78, 0.75, 22, ORE), gem(50, 78, 0.6, -40, ORE)) + G(pad(84, 70, 118, 106), gem(100, 98, 0.8, 14, ORE), gem(92, 99, 0.55, -20, ORE)) },
  { name: 'front', z: 0.18, svg: lump(64, 88, 20, 11, 13, [S.dark, S.mid, S.lit]) + lump(18, 94, 11, 8, 14, [S.dark, S.mid, S.lit]) },
] };
// tracks lie almost flat: a low, foreshortened strip that joins its neighbours
const rails = { id: 'rails', w: 100, h: 78, ground: 77, parts: [
  { name: 'sleepers', z: 0, svg: [4, 23, 42, 61].map((y, i) => G(P(`M10 ${y}L90 ${y + (i % 2 ? 1 : -1)}L91 ${y + 12}L9 ${y + 12.6}Z`, W.dark), P(`M12 ${y + 1.4}L88 ${y + (i % 2 ? 2 : 0.6)}L88 ${y + 8}L12 ${y + 8.6}Z`, W.mid), E(26, y + 5, 2, 1.6, I.lit), E(74, y + 5, 2, 1.6, I.lit))).join('') },
  { name: 'iron', z: 0.02, svg: [30, 70].map((x) => G(P(`M${x - 4.6} -3L${x + 4.6} -3L${x + 4.6} 81L${x - 4.6} 81Z`, I.ink), P(`M${x - 3} -3L${x + 1.6} -3L${x + 1.6} 81L${x - 3} 81Z`, I.lit))).join('') },
] };
const railsH = { id: 'railsH', w: 100, h: 78, ground: 77, parts: [
  { name: 'sleepers', z: 0, svg: [6, 38, 72].map((x, i) => G(P(`M${x} 8L${x + 17} ${8 + (i % 2)}L${x + 18} 70L${x - 1} 71Z`, W.dark), P(`M${x + 2} 10L${x + 12} 10L${x + 12} 67L${x + 1.4} 67Z`, W.mid), E(x + 8, 17, 2, 1.8, I.lit), E(x + 8, 62, 2, 1.8, I.lit))).join('') },
  { name: 'iron', z: 0.02, svg: [24, 54].map((y) => G(P(`M-3 ${y - 4.6}L103 ${y - 4.6}L103 ${y + 4.6}L-3 ${y + 4.6}Z`, I.ink), P(`M-3 ${y - 3}L103 ${y - 3}L103 ${y + 1}L-3 ${y + 1}Z`, I.lit))).join('') },
] };
const cwheel = (x, y) => G(E(x, y, 13, 13, I.ink), E(x, y, 9.4, 9.4, I.mid), L(`M${x - 9} ${y}L${x + 9} ${y}M${x} ${y - 9}L${x} ${y + 9}`, I.ink, 2.4), E(x, y, 3.4, 3.4, GOLD[1]));
const cart = { id: 'cart', w: 128, h: 112, ground: 104, parts: [
  { name: 'back', z: -0.18, svg: P('M10 28L118 28L108 84L20 84Z', W.ink) },
  { name: 'load', z: -0.04, svg: lump(34, 26, 19, 15, 3, [S.ink, S.dark, S.mid]) + lump(92, 26, 19, 14, 4, [S.ink, S.dark, S.mid]) + lump(64, 21, 24, 18, 5, [S.dark, S.mid, S.lit]) },
  { name: 'gems', z: 0.02, glow: 0.5, svg: G(pad(30, 0, 100, 44), gem(46, 28, 0.75, -18, ORE), gem(80, 27, 0.8, 20, ORE)) },
  { name: 'box', z: 0.1, svg: P('M6 30L122 30L110 88L18 88Z', W.dark) + G(P('M11 34L117 34L107 85L21 85Z', W.mid), P('M11 34L117 34L114 49L14 49Z', W.lit), L('M14 50L114 50M17 67L111 67', W.ink, 2), grain(24, 36, 70, 46, 8, 6, W.dark)) + G(P('M4 27L124 27L122 36L6 36Z', I.dark), P('M22 27L32 27L40 88L31 88Z', I.dark), P('M96 27L106 27L97 88L88 88Z', I.dark), rivets([[27, 32], [101, 32], [31, 58], [98, 58], [35, 80], [94, 80]])) },
  { name: 'wheels', z: 0.18, svg: cwheel(38, 91) + cwheel(90, 91) },
] };
// pairs with leverDown in late-forge.mjs: same box, the wooden arm thrown the other way and a red knob
const lever = { id: 'lever', w: 110, h: 110, ground: 102, parts: [
  { name: 'arm', z: -0.02, svg: P('M60 88L24 26L16 31L48 92Z', '#a8764a') + E(19, 24, 13, 13, '#8a2c38') + E(18, 22, 9.5, 9.5, '#d8524a') },
  { name: 'knob', z: 0.01, svg: E(15, 19, 4, 3.4, '#ffc8a8') },
  { name: 'box', z: 0.1, svg: P('M18 104L24 72C40 66 70 66 86 72L92 104Q55 110 18 104Z', '#514c62') + P('M28 98L32 78C44 73 66 73 78 78L82 98Q55 102 28 98Z', '#78738a') + G(P('M44 86C46 80 64 80 68 86L66 90L46 90Z', '#2b2038'), E(34, 94, 2.4, 2.4, '#c8c4d0'), E(76, 94, 2.4, 2.4, '#c8c4d0')) },
] };
const portcullis = { id: 'portcullis', w: 108, h: 176, ground: 166, parts: [
  { name: 'bars', z: 0, svg: [12, 30, 48, 66, 84].map((x, i) => G(P(`M${x} 6L${x + 11} 6L${x + 11} 154L${x + 5.5} 168L${x} 154Z`, I.ink), P(`M${x + 2} 6L${x + 6} 6L${x + 6} 154L${x + 5} 160L${x + 2} 153Z`, I.mid))).join('') },
  { name: 'cross', z: 0.04, svg: [34, 72, 110, 142].map((y) => G(P(`M4 ${y}L104 ${y}L104 ${y + 10}L4 ${y + 10}Z`, I.dark), L(`M5 ${y + 2}L103 ${y + 2}`, I.lit, 1.8), rivets([17.5, 35.5, 53.5, 71.5, 89.5].map((x) => [x, y + 5.4]), 2.6))).join('') },
  { name: 'beam', z: 0.1, svg: P('M-2 0L110 0L110 20L-2 20Z', S.dark) + G(R(1, 3, 34, 13, S.lit), R(38, 3, 32, 13, S.mid), R(73, 3, 34, 13, S.lit)) },
] };
const foam = (d, c = '#e6f4f0') => P(d, c);
const boat = { id: 'boat', w: 148, h: 150, ground: 132, parts: [
  { name: 'mast', z: -0.04, anim: 'sway', pivot: [66, 110], svg: P('M63 6L69 6L70 108L62 108Z', W.dark) + P('M72 14C100 30 116 54 122 82L72 86Z', '#d8c4ae') + G(P('M74 20C96 34 110 54 116 78L74 82Z', '#fff4e0'), L('M75 44q18 -2 26 -2M75 62q24 -2 35 -4', '#d8c4ae', 1.8), P('M74 62L111 58L117 78L74 82Z', '#c8604a')) + P('M60 20C44 38 34 62 32 84L60 86Z', '#e8d8c0') },
  { name: 'far', z: -0.12, svg: P('M8 90C40 100 104 100 142 88L134 110L20 110Z', W.ink) },
  { name: 'hull', z: 0.08, svg: P('M4 90C40 104 104 104 146 86C144 108 134 124 120 132L30 132C16 124 6 108 4 90Z', W.dark) + G(P('M8 95C40 108 104 108 141 92C138 110 130 122 118 129L32 129C20 121 10 110 8 95Z', W.lit), L('M12 106C44 117 104 117 136 105M20 118C46 126 104 126 128 117', W.dark, 2), P('M8 95C40 108 104 108 141 92L140 98C104 113 40 113 9 101Z', '#c8604a')) },
  { name: 'water', z: 0.2, svg: P('M-2 136C6 126 14 124 22 130C32 122 42 124 50 130C60 122 72 124 80 130C90 122 100 124 108 130C118 122 128 124 136 130C142 126 146 128 150 134L150 146L-2 146Z', '#3f7fa0') + P('M4 140C16 132 24 134 32 138C44 131 54 134 64 138C76 131 88 134 98 138C110 131 122 134 130 137C136 134 142 136 146 140L144 147L6 147Z', '#8ac0c8') },
] };
const ship = { id: 'ship', w: 190, h: 204, ground: 186, parts: [
  { name: 'aft', z: -0.14, anim: 'sway', pivot: [92, 160], svg: P('M44 48L50 48L52 140L43 140Z', W.dark) + P('M52 54C74 62 80 90 76 116C62 112 38 114 24 118C34 100 40 74 38 58Z', '#d0b8a8') + G(P('M52 59C70 68 75 90 72 111C58 108 40 110 31 112C39 96 43 76 42 62Z', '#f0dcc0'), L('M39 82q18 -5 34 1M35 98q20 -5 38 0', '#d0b8a8', 1.8)) },
  { name: 'main', z: 0, anim: 'sway', pivot: [92, 160], svg: P('M93 8L100 8L102 146L91 146Z', W.dark) + P('M102 20C134 34 142 72 134 106C116 100 84 102 66 108C82 84 88 48 84 26Z', '#d8c4ae') + G(P('M102 26C128 40 136 72 129 100C112 95 88 97 74 101C88 80 92 50 89 31Z', '#fff4e0'), L('M90 50q22 -6 38 0M85 76q24 -7 47 -1', '#dcc8b0', 1.8)) + G(E(110, 64, 13, 13, '#e8b04a'), Array.from({ length: 8 }, (_, i) => P('M110 44L113.4 53L106.6 53Z', '#e8b04a', `transform="rotate(${i * 45} 110 64)"`)), E(110, 64, 8, 8, '#ffe09a')) + P('M96 2C106 -2 114 4 124 0C122 6 124 10 122 14C112 16 106 10 97 13Z', '#c8463c') },
  { name: 'jib', z: 0.08, anim: 'sway', pivot: [92, 160], svg: P('M134 40C150 66 166 92 178 128C160 118 144 116 130 118C138 92 138 66 134 40Z', '#e0cdb4') + G(P('M137 54C150 76 160 94 170 118C158 112 146 111 136 112C142 92 141 74 137 54Z', '#fff4e0')) },
  { name: 'far', z: -0.08, svg: P('M12 128L46 130L60 142L140 142L176 130L160 170L30 170Z', W.ink) },
  { name: 'hull', z: 0.12, svg: P('M144 138L188 118L190 123L156 146Z', W.dark) + P('M8 122L44 126L56 142C90 150 130 148 172 134C168 160 158 176 146 186L36 186C20 172 10 148 8 122Z', W.dark) + G(P('M12 127L42 130L54 146C90 154 130 152 166 140C162 160 154 173 144 182L38 182C24 169 14 150 12 127Z', W.lit), P('M12 127L42 130L54 146C90 154 130 152 166 140L164 148C130 160 90 162 50 154L38 138L13 136Z', '#a8443c'), L('M24 158C60 172 120 172 158 160M32 170C64 180 116 180 150 171', W.dark, 2)) + G([[70, 166], [92, 168], [114, 167]].map(([x, y]) => E(x, y, 5.4, 5, W.ink) + E(x, y, 3.4, 3, '#ffd27a'))) + G(R(17, 138, 16, 11, W.ink), R(19, 140, 5, 7, '#ffd27a'), R(26, 140, 5, 7, '#ffd27a')) },
  { name: 'water', z: 0.24, svg: P('M0 190C10 178 20 176 30 184C42 174 56 176 66 184C78 174 92 176 102 184C114 174 128 176 138 184C150 174 164 172 176 180C184 178 188 182 192 188L192 200L0 200Z', '#3f7fa0') + P('M8 194C22 185 32 187 42 191C56 184 68 187 78 191C92 184 104 187 114 191C128 184 142 186 152 190C164 182 176 184 184 192L182 201L10 201Z', '#8ac0c8') + P('M150 184C160 172 172 168 184 172C178 176 176 180 178 186C170 182 160 184 156 190Z', '#eef6ee') },
] };
export default [pillar, chest, chestOpen, crystal, shrine, torch, arch, stairsUp, stairsDown, vines, sluice, ore, rails, railsH, cart, lever, portcullis, boat, ship];
