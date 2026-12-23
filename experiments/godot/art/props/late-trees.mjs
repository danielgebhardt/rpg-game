// Trees and growing things of the later lands: moor, frost, coast, the Kiln Isle, the Vesper Vale.
import { p, el, rc, pl, ln, g, range, limb, clump, leaf, leaves, rnd, scallop } from './_latelib.mjs';
const roots = (x, y, w, c) => p(`M${x - w} ${y}C${x - w * 0.5} ${y - 6} ${x - w * 0.35} ${y - 20} ${x - w * 0.3} ${y - 34}L${x + w * 0.3} ${y - 34}C${x + w * 0.35} ${y - 18} ${x + w * 0.55} ${y - 8} ${x + w} ${y}L${x + w * 0.4} ${y - 3}L${x + w * 0.1} ${y + 3}L${x - w * 0.35} ${y - 3}Z`, c);

// (deadtree and gnarl are in trees.mjs)
const tier = (cx, top, bot, w, n, green, snow, seed) => {
  const r = rnd(seed), st = (2 * w) / n; let d = `M${cx} ${top}Q${cx - w * 0.35} ${top + (bot - top) * 0.62} ${cx - w} ${bot}`;
  for (let i = 0; i < n; i++) { const x = cx - w + i * st; d += `L${(x + st * 0.35).toFixed(1)} ${(bot + 7 + r() * 5).toFixed(1)}L${(x + st).toFixed(1)} ${(bot + (i === n - 1 ? 0 : 1)).toFixed(1)}`; }
  d += `Q${cx + w * 0.35} ${top + (bot - top) * 0.62} ${cx} ${top}Z`;
  const k = 0.76, sb = top + (bot - top) * 0.64, sn = 5, ss = (2 * w * k * 0.82) / sn;
  let s = `M${cx} ${top - 3}Q${cx - w * 0.3} ${top + (bot - top) * 0.5} ${cx - w * k * 0.82} ${sb}`;
  for (let i = 0; i < sn; i++) { const x = cx - w * k * 0.82 + i * ss; s += `Q${(x + ss * 0.5).toFixed(1)} ${(sb + (i % 2 ? 15 : 7) + r() * 5).toFixed(1)} ${(x + ss).toFixed(1)} ${(sb - (i === sn - 1 ? 0 : 6)).toFixed(1)}`; }
  s += `Q${cx + w * 0.3} ${top + (bot - top) * 0.5} ${cx} ${top - 3}Z`;
  return p(d, green) + p(s, snow);
};
const snowpine = { id: 'snowpine', w: 170, h: 240, ground: 230, parts: [
  { name: 'trunk', z: -0.02, svg: p('M75 232L79 180L92 180L96 232Z', '#5a4048') + p('M46 233Q60 218 85 219Q112 218 126 233Q86 239 46 233Z', '#dfe8f2') },
  { name: 'low', z: 0.2, anim: 'sway', pivot: [85, 220], svg: tier(85, 122, 204, 70, 9, '#2c4f5e', '#dce8f4', 3) },
  { name: 'mid', z: 0.12, anim: 'sway', pivot: [85, 200], svg: tier(85, 84, 160, 56, 8, '#386272', '#e8f0f8', 5) },
  { name: 'high', z: 0.04, anim: 'sway', pivot: [85, 170], svg: tier(85, 46, 116, 42, 6, '#457685', '#f2f5f8', 7) },
  { name: 'top', z: -0.03, anim: 'sway', pivot: [85, 140], svg: tier(85, 12, 72, 27, 4, '#54899a', '#fff8ee', 9) },
] };

// a palm frond: a curved spine with cut fingers hanging from it
const frond = (x, y, dx, dy, droop, w, fill, rib) => {
  const at = (t) => [x + dx * t, y + dy * t * (1 - t * 0.25) + droop * t * t], N = 8; let a = `M${x} ${y}`, b = '';
  for (let i = 1; i <= N; i++) { const t = i / N, [px, py] = at(t), l = w * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.14)) * 1.35 + 3, s = Math.sign(dx) || 1;
    a += `L${(px + s * l * 0.3).toFixed(1)} ${(py - l * 0.55).toFixed(1)}L${(px + s).toFixed(1)} ${(py - 1.5).toFixed(1)}`;
    b = `L${(px - s * 1).toFixed(1)} ${(py + 2).toFixed(1)}L${(px + s * l * 0.25).toFixed(1)} ${(py + l).toFixed(1)}` + b; }
  const e = at(1.08), m = at(0.5), z = at(1);
  return g(p(`${a}L${e[0].toFixed(1)} ${e[1].toFixed(1)}${b}Z`, fill), ln(`M${x} ${y}Q${m[0].toFixed(1)} ${(m[1] - 3).toFixed(1)} ${z[0].toFixed(1)} ${z[1].toFixed(1)}`, rib, 2));
};
const palm = { id: 'palm', w: 220, h: 235, ground: 226, parts: [
  { name: 'backfronds', z: -0.18, anim: 'sway', pivot: [122, 72], svg: frond(122, 72, -76, -44, 42, 22, '#2f6a58', '#234e46') + frond(122, 72, 72, -46, 46, 22, '#2f6a58', '#234e46') + frond(122, 72, -10, -60, 6, 17, '#377a60', '#234e46') },
  { name: 'trunk', z: 0, svg: p('M52 228Q74 214 104 220Q124 222 134 229Q92 236 52 228Z', '#e2c48c') + p(limb([[88, 226], [84, 180], [98, 124], [122, 74]], 25, 13), '#8a5f42') + p(limb([[84, 222], [80, 180], [94, 126], [118, 78]], 9, 5), '#b3845a') +
    g(range(9, (i) => { const t = i / 9, y = 210 - t * 126, x = 86 + 34 * t ** 1.9 - 4 * Math.sin(t * 3); return ln(`M${(x - 11 + t * 5).toFixed(1)} ${y.toFixed(1)}Q${x.toFixed(1)} ${(y + 6).toFixed(1)} ${(x + 11 - t * 5).toFixed(1)} ${(y - 1).toFixed(1)}`, '#5c3d30', 2.6); })) },
  { name: 'nuts', z: 0.1, svg: el(112, 84, 10, 11, '#6b4232') + el(131, 86, 10, 11, '#7d5038') + g(el(128, 83, 3, 3.6, '#b3845a')) },
  { name: 'fronds', z: 0.18, anim: 'sway', pivot: [122, 72], svg: frond(122, 72, -92, -14, 62, 25, '#458a5a', '#2f6a4a') + frond(122, 72, 78, -14, 68, 25, '#458a5a', '#2f6a4a') + frond(122, 72, -54, -8, 86, 21, '#66a85c', '#3f7a4a') + frond(122, 72, 48, -30, 38, 21, '#7fbb62', '#3f7a4a') + frond(122, 72, -44, -48, 22, 20, '#7fbb62', '#3f7a4a') },
] };

// panes of coloured glass hung in a dark leaded tree
const pane = (x, y, a, l, w, fill, hi) => `<g transform="translate(${x} ${y}) rotate(${a})">${pl([[0, 0], [l * 0.35, -w], [l, 0], [l * 0.42, w]], fill, 'fill-opacity="0.8"')}${pl([[0, 0], [l * 0.35, -w], [l, 0]], hi, 'fill-opacity="0.55"')}${ln(`M0 0L${l} 0`, '#fff8e8', 1, 'opacity="0.7"')}</g>`;
const spray = (list, cols, seed) => { const r = rnd(seed); return list.map(([x, y, a, l]) => { const [c, h] = cols[(r() * cols.length) | 0]; return pane(x, y, a, l, l * 0.27, c, h); }).join(''); };
const GL = [['#4fb7b4', '#a8ecdf'], ['#6a8fd6', '#bcd6ff'], ['#e58aa0', '#ffd0cc'], ['#f0b45c', '#ffe6a6']];
const fan = (x, y, n, a0, a1, l0, l1, seed) => { const r = rnd(seed); return Array.from({ length: n }, (_, i) => [x, y, Math.round(a0 + ((a1 - a0) * i) / (n - 1)), Math.round(l0 + r() * (l1 - l0))]); };
const glasstree = { id: 'glasstree', w: 190, h: 225, ground: 217, parts: [
  { name: 'back', z: -0.16, anim: 'sway', pivot: [95, 130], glow: 0.35, svg: spray([...fan(50, 84, 6, -200, -20, 34, 46, 2), ...fan(140, 82, 6, -170, 20, 34, 46, 3), ...fan(94, 52, 6, -190, 10, 36, 48, 4)], [GL[1], ['#7a6cc4', '#c9b8f2'], GL[0]], 6) },
  { name: 'trunk', z: 0, svg: roots(95, 218, 28, '#4a3550') + p(limb([[95, 214], [92, 170], [98, 130], [94, 90], [94, 48]], 24, 5), '#5e4564') + p(limb([[96, 142], [74, 112], [50, 84]], 11, 4), '#5e4564') + p(limb([[97, 132], [120, 106], [140, 82]], 11, 4), '#5e4564') + p(limb([[91, 208], [88, 170], [94, 130], [90, 96]], 7, 2), '#8c6c8e') },
  { name: 'front', z: 0.16, anim: 'sway', pivot: [95, 130], glow: 0.45, svg: spray([...fan(94, 74, 7, -205, 25, 34, 48, 12), ...fan(52, 92, 5, -210, -30, 26, 38, 13), ...fan(138, 92, 5, -150, 30, 26, 38, 14), [72, 112, 110, 24], [118, 108, 72, 24], [94, 100, 90, 28]], GL, 19) },
] };
const shards = (cx, top, bot, w, n, c, h, seed) => { const r = rnd(seed); return range(n, (i) => { const k = i / (n - 1) - 0.5, x = cx + k * 2 * w, y = bot - Math.abs(k) * 8 + (i % 2) * 9 + r() * 4, m = cx + k * w * 0.35, b = (w / n) * 1.25; return `<g>${pl([[m, top + Math.abs(k) * 12], [x - b, y - 16], [x, y], [x + b, y - 16]], c[i % c.length], 'fill-opacity="0.82"')}${pl([[m, top + Math.abs(k) * 12], [x - b, y - 16], [x, y]], h, 'fill-opacity="0.42"')}</g>`; }); };
const glasspine = { id: 'glasspine', w: 160, h: 240, ground: 231, parts: [
  { name: 'trunk', z: -0.04, svg: roots(80, 232, 22, '#4a3550') + p('M73 214L77 60L83 60L87 214Z', '#5e4564') },
  { name: 'low', z: 0.18, anim: 'sway', pivot: [80, 220], glow: 0.35, svg: shards(80, 126, 204, 62, 7, ['#2f8a94', '#3a9ca0'], '#9fe6da', 3) },
  { name: 'mid', z: 0.1, anim: 'sway', pivot: [80, 190], glow: 0.4, svg: shards(80, 86, 160, 49, 6, ['#4676bc', '#5a8fce'], '#b8dcff', 5) },
  { name: 'high', z: 0.03, anim: 'sway', pivot: [80, 160], glow: 0.45, svg: shards(80, 48, 116, 36, 5, ['#7a6cc4', '#9280d4'], '#dccbff', 7) },
  { name: 'top', z: -0.03, anim: 'sway', pivot: [80, 120], glow: 0.55, svg: shards(80, 10, 72, 22, 3, ['#e58aa0', '#f0a88a'], '#ffe8cc', 9) },
] };

const crown = (id, trunk, bark, g5, seed, extra) => ({ id, w: 190, h: 232, ground: 222, parts: [
  { name: 'back', z: -0.17, anim: 'sway', pivot: [95, 140], svg: p(clump(62, 82, 50, 44, 14, seed), g5[0]) + p(clump(130, 80, 48, 44, 14, seed + 1), g5[0]) + p(clump(95, 52, 50, 40, 14, seed + 8), g5[0]) },
  { name: 'trunk', z: 0, svg: roots(95, 223, 30, trunk[0]) + p(limb([[95, 220], [92, 178], [98, 138], [92, 92]], 23, 9), trunk[0]) + p(limb([[96, 150], [74, 122], [52, 108]], 10, 4), trunk[0]) + p(limb([[97, 142], [120, 118], [142, 108]], 10, 4), trunk[0]) + p(limb([[91, 214], [88, 178], [94, 142], [90, 120]], 8, 3), trunk[1]) + bark },
  { name: 'mid', z: 0.1, anim: 'sway', pivot: [95, 150], svg: p(clump(50, 98, 37, 28, 12, seed + 2), g5[1]) + p(clump(142, 98, 36, 28, 12, seed + 3), g5[1]) + p(clump(96, 64, 50, 38, 14, seed + 4), g5[2]) },
  { name: 'front', z: 0.2, anim: 'sway', pivot: [95, 150], svg: p(clump(80, 54, 33, 24, 11, seed + 5), g5[3]) + p(clump(48, 91, 23, 15, 9, seed + 6), g5[2]) + p(clump(136, 88, 25, 18, 9, seed + 7), g5[3]) + leaves(86, 58, 44, 30, 15, seed + 9, g5[4]) + leaves(136, 90, 24, 14, 6, seed + 10, g5[4]) + extra },
] });
const goldtree = crown('goldtree', ['#5c3a34', '#8a5844'], g(ln('M99 200C101 188 100 176 97 166', '#3f2630', 2.4)), ['#9c4a34', '#c4662f', '#de8c36', '#efb14a', '#ffe08c'], 21, leaf(60, 132, 60, 1.3, '#e08a38') + leaf(150, 150, 110, 1.3, '#efb14a') + leaf(40, 218, 10, 1.5, '#de8c36') + leaf(128, 220, -14, 1.5, '#efb14a') + leaf(66, 224, 190, 1.3, '#c4662f'));
const whitetree = crown('whitetree', ['#cfc6d8', '#f4ecee'], g(range(6, (i) => ln(`M${86 + (i % 2) * 8} ${206 - i * 13}l${6 + (i % 3) * 2} -1.5`, '#5a4a68', 3))), ['#8f88b4', '#aea6cc', '#cbc3df', '#e6deee', '#fff8f0'], 41, leaf(58, 130, 70, 1.2, '#e6deee') + leaf(140, 142, 120, 1.2, '#fff8f0') + leaf(130, 219, -10, 1.4, '#e6deee') + leaf(56, 221, 8, 1.4, '#cbc3df'));

const drift = { id: 'drift', w: 130, h: 84, ground: 76, parts: [
  { name: 'back', z: -0.2, svg: p('M12 78C10 50 34 22 58 14C74 10 78 24 92 28C112 34 122 58 120 78Z', '#a9bdd8') },
  { name: 'mid', z: 0, svg: p('M4 78C4 58 24 36 42 36C58 36 62 48 78 46C100 42 122 58 126 78Z', '#cbdaec') + p('M16 70C20 56 32 45 42 45C38 54 28 60 16 70Z', '#e8f0f8') },
  { name: 'front', z: 0.22, svg: p('M2 80C10 62 30 56 48 62C64 66 78 56 96 60C114 64 124 72 128 80Q66 86 2 80Z', '#eef3f8') + g(el(34, 71, 2.4, 1.6, '#b9cbe2'), el(80, 70, 2.4, 1.6, '#b9cbe2'), el(102, 74, 2, 1.4, '#b9cbe2'), ln('M52 74Q62 70 72 74', '#c6d5e8', 2)) },
  { name: 'sparkle', z: 0.24, glow: 0.4, svg: [[44, 28], [94, 40], [66, 60]].map(([x, y]) => p(`M${x} ${y - 6}Q${x + 1} ${y - 1} ${x + 6} ${y}Q${x + 1} ${y + 1} ${x} ${y + 6}Q${x - 1} ${y + 1} ${x - 6} ${y}Q${x - 1} ${y - 1} ${x} ${y - 6}Z`, '#fffaf0')).join('') },
] };

const coral = { id: 'coral', w: 130, h: 136, ground: 128, parts: [
  { name: 'fan', z: -0.18, anim: 'sway', pivot: [84, 126], svg: `<g>${p('M82 128C60 104 58 58 78 34C96 14 122 30 124 58C126 88 104 114 90 128Z', '#7a4fa0')}${ln('M86 124C84 90 88 60 92 32M86 110C76 92 70 72 70 54M88 104C102 88 112 70 114 50M88 84C80 72 78 58 80 44M90 78C100 66 104 52 104 38', '#b48ad0', 2.6)}</g>` },
  { name: 'branches', z: 0, anim: 'sway', pivot: [54, 128], svg: ['#c8506a', '#e8788a'].map((c, i) => { const w = i ? 0.42 : 1, o = i ? -1.5 : 0; return (i ? '' : '') + [[[[54, 128], [52, 92], [42, 60], [46, 26]], 19, 11], [[[52, 100], [28, 82], [18, 54]], 13, 9], [[[48, 76], [66, 58], [68, 34]], 12, 8], [[[28, 82], [10, 80], [6, 66]], 9, 7], [[[56, 104], [78, 90], [84, 68]], 12, 8]].map(([q, a, b]) => p(limb(q.map(([x, y]) => [x + o, y]), a * w, b * w), c)).join(''); }).join('') + g([[46, 26], [18, 54], [68, 34], [6, 66], [84, 68]].map(([x, y]) => el(x, y, 6, 5, '#ffc2b4')).join('')) },
  { name: 'front', z: 0.2, svg: p('M14 130C10 112 24 100 38 104C46 94 66 96 70 108C86 102 104 114 100 130Q56 136 14 130Z', '#e09a4c') + p('M24 128C22 116 32 110 42 114C52 106 62 110 66 118C78 114 90 120 90 128Q56 132 24 128Z', '#f4c070') + g([[36, 121], [50, 118], [64, 124], [78, 123]].map(([x, y]) => el(x, y, 2.6, 2.2, '#c47838')).join('')) },
] };

const hump = (y, h, n, x0 = -3, x1 = 103, bot = 92) => { const w = (x1 - x0) / n; let d = `M${x0} ${bot}L${x0} ${y}`; for (let i = 0; i < n; i++) d += `Q${(x0 + (i + 0.5) * w).toFixed(1)} ${y - h * 2} ${(x0 + (i + 1) * w).toFixed(1)} ${y}`; return d + `L${x1} ${bot}Z`; };
const hedge = { id: 'hedge', w: 100, h: 100, ground: 92, parts: [
  { name: 'back', z: -0.28, svg: p(hump(20, 6, 6), '#24433f') },
  { name: 'top', z: -0.04, svg: p(hump(27, 6, 5), '#2e5646') + leaves(50, 34, 52, 8, 12, 4, '#4a7a52', 0.9) },
  { name: 'front', z: 0.24, svg: p(hump(40, 5, 6), '#3a6a4c') + leaves(50, 60, 54, 20, 26, 9, ['#5a8f58', '#5a8f58', '#77a862'], 1) + p(hump(80, 4, 7), '#2c5243') + g([[18, 58], [66, 50], [84, 70]].map(([x, y]) => el(x, y, 3.6, 3.4, '#c8506a') + el(x - 1, y - 1, 1.2, 1.2, '#ffc2b4')).join('')) },
] };

const rose = (x, y, r, c) => p(clump(x, y, r, r * 0.94, 6, x | 0, 0.16), c[0]) + p(clump(x + 0.5, y - 0.5, r * 0.7, r * 0.66, 5, y | 0, 0.16), c[1]) + g(ln(`M${x - r * 0.32} ${y + r * 0.06}a${r * 0.32} ${r * 0.3} 0 1 1 ${r * 0.4} ${r * 0.3}M${x - r * 0.08} ${y}a${r * 0.12} ${r * 0.12} 0 1 1 ${r * 0.16} ${r * 0.1}`, c[2], Math.max(1.6, r * 0.12)));
const RC = ['#2b1636', '#4a2148', '#b84a72'];
const blackrose = { id: 'blackrose', w: 124, h: 128, ground: 120, parts: [
  { name: 'back', z: -0.18, anim: 'sway', pivot: [62, 120], svg: p(limb([[60, 122], [34, 92], [28, 56], [40, 28]], 7, 3), '#3c4a44') + p(limb([[64, 122], [90, 90], [98, 58], [88, 34]], 7, 3), '#3c4a44') + p(clump(62, 86, 46, 32, 13, 4), '#2c4642') + rose(40, 28, 15, RC) + rose(90, 36, 14, RC) },
  { name: 'mid', z: 0.02, svg: p(clump(38, 92, 32, 26, 11, 6), '#3a5a4c') + p(clump(88, 92, 32, 26, 11, 7), '#3a5a4c') + leaves(62, 84, 48, 22, 14, 8, '#5a7e62', 1) + rose(64, 58, 19, ['#341a40', '#5a2750', '#d0607e']) },
  { name: 'front', z: 0.2, svg: p(clump(62, 106, 48, 17, 13, 9, 0.12), '#46705a') + leaves(62, 106, 44, 12, 12, 11, '#7a9c70', 1) + rose(30, 88, 15, ['#341a40', '#5a2750', '#d0607e']) + rose(94, 90, 16, ['#341a40', '#5a2750', '#d0607e']) + leaf(56, 120, 15, 1.2, '#4a2148') + leaf(82, 121, 170, 1.1, '#5a2750') },
] };

const blackglass = { id: 'blackglass', w: 136, h: 160, ground: 150, parts: [
  { name: 'back', z: -0.18, svg: g(pl([[14, 152], [24, 60], [44, 152]], '#33284c'), pl([[24, 60], [30, 152], [44, 152]], '#241a3a')) + g(pl([[78, 152], [104, 22], [124, 152]], '#33284c'), pl([[104, 22], [104, 152], [124, 152]], '#241a3a')) },
  { name: 'main', z: 0, svg: g(pl([[36, 152], [44, 52], [64, 8], [84, 60], [90, 152]], '#42345f'), pl([[64, 8], [60, 152], [90, 152], [84, 60]], '#2a1f42'), pl([[44, 52], [64, 8], [58, 66]], '#8a74b8'), ln('M58 66L50 146', '#6a5690', 2)) },
  { name: 'front', z: 0.18, svg: g(pl([[8, 152], [18, 104], [36, 152]], '#5a4880'), pl([[18, 104], [22, 152], [36, 152]], '#33284c')) + g(pl([[72, 153], [98, 90], [122, 153]], '#5a4880'), pl([[98, 90], [98, 153], [122, 153]], '#33284c'), ln('M94 100L84 144', '#b09ae0', 2)) },
  { name: 'glint', z: 0.2, glow: 0.7, anim: 'flicker', svg: p('M64 20Q66 32 76 34Q66 36 64 48Q62 36 52 34Q62 32 64 20Z', '#d8c0ff') },
] };
export default [snowpine, palm, glasstree, glasspine, goldtree, whitetree, drift, coral, hedge, blackrose, blackglass];
