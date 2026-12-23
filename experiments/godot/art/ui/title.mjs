// The title: the night the sky split open over Brindle.
import { line, hill, scallop, fringe, pines, cloud, clump, leaves, house, sideHouse, burst, p, g, soft, rnd, f1 } from '../backdrops/_lib.mjs';
const X0 = -40, X1 = 840, B = 1440;
const L = (ys) => line(ys, X0, X1), H = (f) => hill(f, X0, X1, B), P = (f, s, h, sd) => pines(f, s, h, sd, X0, X1, B), S = (f, s, h, sd) => scallop(f, s, h, sd, X0, X1, B), F = (f, s, h, sd) => fringe(f, s, h, sd, X0, X1, B);
/** the crack runs down the sky; each sheet of night is torn a little wider the further forward it lies */
const spine = [[452, -30], [410, 70], [470, 150], [396, 262], [446, 350], [372, 452], [418, 540], [380, 632], [398, 742]];
const crack = (w, seed, jag = 1) => { const r = rnd(seed), a = [], b = []; spine.forEach(([x, y], i) => { const k = w * Math.pow(1 - i / (spine.length - 0.7), 0.75) * (0.8 + r() * 0.4); a.push([x - k, y + (r() - 0.5) * 18 * jag]); b.push([x + k, y + (r() - 0.5) * 18 * jag]); if (i < spine.length - 1) { const [nx, ny] = spine[i + 1], mx = (x + nx) / 2, my = (y + ny) / 2; a.push([mx - k * (1.3 + r() * 0.5), my]); b.push([mx + k * (1.2 + r() * 0.6), my]); } }); return 'M' + [...a, ...b.reverse()].map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L') + 'Z'; };
const torn = (w, seed, fill, bot) => `<path fill-rule="evenodd" d="${bot}${crack(w, seed)}" fill="${fill}"/>`;
/** the upper sheets of night end in a cut cloud edge: [clip id, path] */
const EDGES = [['e1', [1010, 930, 860, 800, 770, 780, 790, 840, 900, 960, 1010], 5], ['e2', [760, 690, 610, 540, 500, 480, 510, 560, 640, 700, 760], 7], ['e3', [480, 420, 340, 260, 210, 190, 220, 280, 360, 430, 490], 9]];
const clips = EDGES.map(([id, ys, sd]) => `<clipPath id="${id}"><path d="${scallop(L(ys), 88, 26, sd, X0, X1, -60)}"/></clipPath>`).join('');
const sheet = (w, seed, fill, clip) => `<g><g${clip ? ` clip-path="url(#${clip})"` : ''}>${torn(w, seed, fill, 'M-30 -30H830V1430H-30Z')}</g></g>`;
const stars = (n, seed, y1, c, a, b) => { const r = rnd(seed); let s = ''; for (let i = 0; i < n;) { const x = 20 + r() * 760, y = 20 + r() * y1; if (Math.abs(x - 415) < 96 && y < 760) continue; const k = a + r() * (b - a); s += p(burst(x, y, k > 9 ? 5 : 4, k, k * (k > 9 ? 0.45 : 0.32), i, 0, r()), c); i++; } return s; };
const mt = (pts, c, snow) => p(`M-30 1440L${pts.map((q) => q.join(' ')).join('L')}L830 1440Z`, c) + snow;
const snow = (x, y, w, h, c) => p(`M${x} ${y}L${x + w} ${y + h}L${x + w * 0.55} ${y + h * 0.82}L${x + w * 0.3} ${y + h * 1.14}L${x} ${y + h * 0.78}L${x - w * 0.34} ${y + h * 1.08}L${x - w * 0.56} ${y + h * 0.8}L${x - w} ${y + h}Z`, c);
const N = '#1f1a3f';
const hillV = L([1130, 1080, 1010, 962, 940, 936, 950, 985, 1040, 1090, 1120]);
// the village: walls and roofs on the hill, the lit windows as a glowing part of their own
const homes = [[176, 1034, 62, 36, 'h'], [246, 1002, 56, 40, 's'], [306, 978, 72, 40, 'h'], [452, 968, 60, 44, 's'], [516, 984, 78, 40, 'h'], [598, 1018, 54, 38, 's'], [380, 1034, 66, 38, 'h'], [470, 1040, 58, 38, 's'], [270, 1056, 54, 34, 's']];
const roofs = ['#8a4a72', '#a05a6c', '#6e4c92'];
const village = homes.map(([x, y, w, h, k], i) => (k === 'h' ? sideHouse(x, y, w, h, '#b3a2cc', roofs[i % 3], '#2a2150', 3) : house(x, y, w, h, '#c2b0d6', roofs[(i + 1) % 3], '#2a2150', { chim: '#5b4a78' }))).join('')
  + g(p('M396 990V858H434V990Z', '#ccbada'), p('M420 858H434V990H420Z', 'rgba(40,20,70,.2)')) + p('M388 864Q408 832 415 780Q422 832 442 864Z', '#6e4c92') + p(burst(415, 776, 4, 11, 4), '#e8b04a');
const wins = homes.map(([x, y, w, h, k], i) => (k === 'h' ? [0, 1, 2].map((j) => `<rect x="${f1(x + w * ((j + 0.5) / 3) - w * 0.065)}" y="${f1(y - h * 0.7)}" width="${f1(w * 0.13)}" height="${f1(h * 0.42)}" rx="2" fill="${(i + j) % 4 ? '#ffcf70' : '#ff9f4a'}"/>`) : [0.2, 0.62].map((q, j) => `<rect x="${f1(x + w * q)}" y="${f1(y - h * 0.72)}" width="${f1(w * 0.17)}" height="${f1(h * 0.36)}" rx="3" fill="${(i + j) % 3 ? '#ffcf70' : '#ff9f4a'}"/>`)).join('')).join('') + '<rect x="409" y="878" width="12" height="22" rx="6" fill="#ffe3a0"/>';
const giant = (x, dir, sd) => { const q = (v) => x + dir * v; return p(`M${q(-70)} 1440C${q(-20)} 1300 ${q(-30)} 900 ${q(-60)} 560L${q(60)} 470L${q(150)} 330L${q(162)} 342L${q(92)} 480L${q(20)} 600C${q(30)} 900 ${q(50)} 1250 ${q(150)} 1440Z`, '#0f0b22') + p(`M${q(-70)} 1440C${q(-24)} 1300 ${q(-40)} 900 ${q(-60)} 600L${q(-10)} 620C${q(0)} 900 ${q(20)} 1260 ${q(84)} 1440Z`, '#1c1638')
  + p(clump(q(10), 330, 190, 170, 25, sd, 0.1), '#110d28') + p(clump(q(-10), 470, 150, 110, 21, sd + 1, 0.1), '#171233') + p(clump(q(-24), 270, 140, 150, 21, sd + 2, 0.1), '#1f1942') + p(clump(q(-50), 220, 92, 104, 16, sd + 3, 0.1), '#2a2354') + g(leaves(q(-10), 330, 120, 150, 26, sd + 4, '#4a3f86', 28)); };
const one = (id, parts, w = 800, h = 1400) => ({ id, w, h, ground: h, scale: w === 800 ? 1.2 : 2, parts });
const facets = `${p('M150 14L236 116L214 300L142 408L70 290L58 126Z', '#b8641c')}${p('M150 26L224 118L204 294L143 394L80 286L70 130Z', '#e8952f')}`
  + p('M150 30L70 130L112 142Z', '#ffd27a') + p('M150 30L112 142L176 150Z', '#fff0be') + p('M150 30L176 150L224 118Z', '#f9bd55') + p('M70 130L112 142L118 284L80 286Z', '#f6b24a') + p('M176 150L224 118L204 294L170 288Z', '#d47f24') + p('M112 142L176 150L170 288L118 284Z', '#ffdf92')
  + p('M80 286L118 284L143 394Z', '#d98828') + p('M118 284L170 288L143 394Z', '#f7b850') + p('M170 288L204 294L143 394Z', '#b8641c') + p('M122 152L142 154L130 270L124 270Z', '#fffbe8', 'opacity=".85"') + p('M144 54L118 132L128 134Z', '#fffbe8', 'opacity=".9"');
export default [
  one('title_sky', [
    { name: 'light', z: -0.3, glow: 0.8, svg: '<rect x="150" y="-30" width="540" height="900" fill="#ffb84e"/>' + p(crack(74, 3), '#ffd98a') + p(crack(40, 5), '#fff3c8') },
    { name: 'night', z: -0.2, ...soft(sheet(50, 11, '#e07a4a') + sheet(66, 11, '#a44a78') + sheet(86, 11, '#74409a') + sheet(110, 11, '#4f3a92') + sheet(140, 23, '#3c3383', 'e1') + sheet(172, 23, '#2b2768', 'e2') + sheet(208, 23, '#1a1843', 'e3'), clips) },
    { name: 'stars', z: -0.1, glow: 0.7, svg: stars(50, 5, 860, '#ffe9b0', 5, 9) + stars(16, 21, 660, '#fff6da', 11, 18) },
    { name: 'shards', z: -0.05, glow: 0.8, anim: 'float', pivot: [410, 400], svg: [[300, 300, 20, 30], [528, 250, 16, -24], [300, 520, 13, -10], [506, 480, 18, 40], [334, 168, 12, 60], [470, 660, 11, 16]].map(([x, y, s, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${p(`M0 ${-s * 1.5}L${s * 0.7} ${-s * 0.2}L${s * 0.2} ${s * 1.5}L${-s * 0.6} ${s * 0.3}Z`, '#ffb84e')}${p(`M0 ${-s * 1.5}L${s * 0.2} ${s * 1.5}L${-s * 0.6} ${s * 0.3}Z`, '#fff0be')}</g>`).join('') },
  ]),
  one('title_far', [{ name: 'far', ...soft(mt([[-30, 860], [70, 770], [130, 820], [230, 700], [320, 800], [400, 744], [480, 810], [590, 670], [690, 790], [750, 750], [830, 830]], '#7d68b4', snow(230, 700, 50, 52, '#f3cfd2') + snow(590, 670, 58, 62, '#f3cfd2') + snow(70, 770, 38, 36, '#d3b0d2'))
    + mt([[-30, 940], [60, 880], [150, 930], [280, 830], [380, 920], [470, 868], [560, 930], [660, 850], [740, 920], [830, 870]], '#6353a0', '') + p(cloud(-60, 948, 420, 60, 6, 3), '#9a82c4') + p(cloud(430, 940, 460, 66, 6, 7), '#9a82c4') + p(P(L([960, 950, 975, 990, 980, 970, 985, 990, 970, 955, 965]), 34, 62, 13), '#4b4088') + p(P(L([1010, 990, 1000, 1020, 1010, 1000, 1010, 1020, 1005, 990, 1000]), 42, 66, 15), '#3d3575')) }]),
  one('title_mid', [
    { name: 'mid', ...soft(p(S((x) => hillV(x) - 4, 40, 24, 21), '#2f2a62') + village + p(S((x) => hillV(x) + 112 + Math.abs(x - 400) * 0.05, 34, 18, 23), '#373070') + p('M330 1260C360 1200 500 1180 470 1130C450 1100 396 1096 406 1052L428 1052C424 1090 494 1090 512 1130C530 1190 440 1210 430 1260Z', '#8a74a8') + p(H((x) => 1196 - 34 * Math.sin((x + 40) / 260)), '#2a2558') + p('M396 1172C340 1230 520 1270 500 1330C486 1370 400 1390 380 1440H560C580 1390 620 1360 606 1310C590 1250 420 1220 440 1172Z', '#a48ab4')
      + p(P(L([1200, 1230, 1290, 1340, 1370, 1375, 1360, 1320, 1270, 1220, 1190]), 48, 96, 25), '#1e1a44')) },
    { name: 'windows', z: 0.05, glow: 0.9, svg: wins, plain: true },
  ]),
  one('title_near', [{ name: 'near', ...soft(giant(40, 1, 41) + giant(772, -1, 61) + p(S(L([1190, 1240, 1300, 1340, 1356, 1360, 1354, 1336, 1296, 1236, 1180]), 44, 34, 71), '#120e27') + p(F(L([1230, 1280, 1330, 1362, 1374, 1376, 1372, 1358, 1326, 1276, 1220]), 17, 44, 73), '#1a1535') + p(F(L([1290, 1320, 1356, 1378, 1386, 1388, 1384, 1374, 1352, 1316, 1280]), 14, 30, 75), '#251e48')) }]),
  one('title_shard', [
    { name: 'halo', z: -0.1, anim: 'spin', glow: 0.7, pivot: [150, 210], svg: p(burst(150, 210, 20, 146, 62, 3, 0.16), '#ffb84e', 'opacity=".8"') + p(burst(150, 210, 20, 116, 56, 9, 0.2, 0.1), '#ffe3a0', 'opacity=".9"') },
    { name: 'shard', z: 0, glow: 0.9, pivot: [150, 210], svg: facets.replace(/<path /g, '<path transform="translate(39 54) scale(.74)" ') },
  ], 300, 420),
];
