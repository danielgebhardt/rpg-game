// Old Mossback and his kin: a hill of a toad with a garden (or a reef, or embers) growing on its back.
import { blob, inner, scallop, tube, S, G, ink, dot, pal, eye, fern, toadstool, leaf, horn, crown, rnd, sample, line } from './_critter.mjs';

const BODY = [[34, 262], [22, 206], [44, 142], [98, 92], [166, 70], [240, 82], [306, 116], [352, 168], [372, 232], [350, 292], [290, 312], [170, 316], [74, 308]];
const MOSS = [[24, 196], [34, 148], [92, 88], [166, 62], [238, 74], [280, 98], [262, 122], [232, 116], [214, 148], [186, 132], [170, 172], [142, 156], [124, 196], [92, 172], [74, 214], [48, 196], [36, 226]];
const HEAD = [[206, 196], [208, 158], [228, 122], [268, 104], [312, 100], [360, 106], [394, 134], [408, 170], [404, 196], [366, 208], [310, 214], [250, 210]];
const JAW = [[210, 186], [260, 206], [320, 208], [372, 202], [405, 184], [400, 226], [370, 258], [318, 270], [264, 262], [226, 234]];
const warts = (list, a, b) => list.map(([x, y, r]) => G(dot(x, y, r, a, r * 0.84) + dot(x + r * 0.12, y - r * 0.18, r * 0.55, b, r * 0.42))).join('');
// a webbed foot: toes fan out from the ankle
const foot = (x, y, toes, web, col, tip) => S('M' + toes.map(([dx, dy]) => `${x + dx * 0.82} ${y + dy * 0.82}`).join('L') + `L${x} ${y - 8}Z`, web) + G(toes.map(([dx, dy]) => S(tube([[x, y - 4, 8], [x + dx * 0.55, y + dy * 0.5 - 3, 6], [x + dx, y + dy, 7.5]]), col)).join('') + toes.map(([dx, dy]) => dot(x + dx + 1, y + dy - 1.5, 4, tip, 3)).join(''));

const THEMES = {
  mossback: { m: ['#2f5a34', '#4b8440', '#79ac4c', '#b2d070'], fern: ['#356b3e', '#5b9a4a'], cap: '#c8503c', cap2: '#e08a42', big: 1 },
  bogtoad: { m: ['#33502e', '#58753a', '#87974a', '#b9bd6e'], fern: ['#3d6a3e', '#6e8f45'], cap: '#9a7a4a', cap2: '#b89a5a' },
  bogking: { m: ['#23402c', '#3a6236', '#5f8a40', '#94b457'], fern: ['#2c5636', '#4a7c40'], cap: '#7a4fc0', cap2: '#a070d8', big: 1 },
  mudtoad: { m: ['#4a3626', '#6e5236', '#94744a', '#b89a66'], fern: ['#5d7438', '#8a9a48'], cap: '#c49a58', cap2: '#a87c48', mud: 1 },
  tidemaw: { m: ['#1f4a5e', '#2f7a80', '#4eab98', '#9adbb4'], fern: ['#24665e', '#3f9a7a'], cap: '#e8705a', cap2: '#f0a070', big: 1, sea: 1 },
  cindertoad: { m: ['#2e2230', '#4a3438', '#6a4844', '#8c645a'], fern: ['#5a3438', '#8a4a3c'], cap: '#ff9a3c', cap2: '#ffd27a', fire: 1 },
};
THEMES.art_toad = THEMES.mossback;
const coral = (x, y, h, ang, col, lt) => { let s = ''; const go = (x, y, h, a, w, d) => { const r = (a * Math.PI) / 180, ex = x + Math.cos(r) * h, ey = y + Math.sin(r) * h; s += S(tube([[x, y, w], [(x + ex) / 2 + Math.sin(r) * h * 0.08, (y + ey) / 2, w * 0.9], [ex, ey, w * 0.85]], 4), col); if (d) { go(ex, ey, h * 0.66, a - 30, w * 0.8, d - 1); go(ex, ey, h * 0.72, a + 24, w * 0.8, d - 1); go((x + ex) / 2, (y + ey) / 2, h * 0.5, a + (d % 2 ? 52 : -52), w * 0.7, 0); } else s += dot(ex, ey, w * 0.5, lt); }; go(x, y, h, ang, h * 0.17, 2); return G(s); };
const kelp = (x, y, h, lean, col, rib) => { const L = [], R = []; for (let i = 0; i <= 12; i++) { const t = i / 12, cx = x + lean * t * t + Math.sin(t * 8) * 5, w = 9 * Math.sin(Math.PI * (0.12 + t * 0.88)) + (i % 2 ? 3 : 0); L.push([cx - w, y - h * t]); R.push([cx + w, y - h * t - 3]); } return G(S(line([...sample(L, false, 4), ...sample(R.reverse(), false, 4)]), col) + ink(line(sample([[x, y], [x + lean * 0.25, y - h * 0.5], [x + lean * 0.85, y - h * 0.92]], false), false), rib, 2)); };
const cattail = (x, y, h, lean) => G(ink(`M${x} ${y}Q${x + lean * 0.2} ${y - h * 0.6} ${x + lean} ${y - h}`, '#7d8a45', 3.4) + S(tube([[x + lean * 0.72, y - h * 0.76, 5.6], [x + lean * 0.95, y - h * 0.96, 5.6]]), '#6b4028') + dot(x + lean * 0.8 - 1, y - h * 0.87, 1.6, '#a06a3e', 6));
const crag = (x, y, h, w, col, lt, tilt = 0) => `<g transform="translate(${x} ${y}) rotate(${tilt})">${S(`M${-w} 4L${-w * 0.7} ${-h * 0.5}L${-w * 0.2} ${-h}L${w * 0.3} ${-h * 0.8}L${w * 0.75} ${-h * 0.35}L${w} 4Z`, col)}${S(`M${-w * 0.2} ${-h}L${w * 0.3} ${-h * 0.8}L${w * 0.1} ${-h * 0.3}L${w * 0.2} 4L${-w * 0.35} 4L${-w * 0.25} ${-h * 0.4}Z`, lt)}</g>`;
const flower = (x, y, r, col, mid) => G([0, 72, 144, 216, 288].map((a) => { const t = ((a - 90) * Math.PI) / 180; return dot(x + Math.cos(t) * r * 0.62, y + Math.sin(t) * r * 0.62, r * 0.46, col); }).join('') + dot(x, y, r * 0.34, mid));

export default {
  id: 'toad', w: 420, h: 330, ground: 318,
  parts: (c, id) => {
    const T = THEMES[id] ?? THEMES.mossback, P = pal(c), [f0, f1] = T.fern, rib = c.mix(f0, '#231630', 0.35);
    const belly = c.mix(P[4], '#f6e2b0', 0.55), belly2 = c.mix(belly, P[2], 0.25), king = id === 'bogking';
    const back = T.sea ? coral(118, 96, 34, -112, '#e06a5a', '#ffc0a0') + coral(200, 76, 28, -72, '#e8a04a', '#ffe0a0') + kelp(66, 140, 104, -26, f0, rib) + kelp(160, 80, 72, 14, f1, rib) + kelp(90, 116, 92, 4, f1, rib)
      : T.fire ? crag(70, 132, 50, 22, T.m[0], T.m[1], -34) + crag(118, 92, 66, 25, T.m[1], T.m[2], -14) + crag(170, 74, 74, 26, T.m[0], T.m[1], 2) + crag(224, 82, 48, 20, T.m[1], T.m[2], 14)
      : T.mud ? cattail(70, 140, 112, -26) + cattail(104, 106, 100, 8) + cattail(88, 120, 70, -30) + fern(130, 90, 74, -112, -40, f0, rib, 0.2) + fern(200, 82, 66, -66, 50, f1, rib, 0.2)
      : fern(78, 146, 88, -112, -58, f0, rib, 0.34) + fern(96, 116, 70, -140, -30, f1, rib, 0.34) + fern(110, 100, 92, -100, -40, f1, rib, 0.32) + fern(236, 96, 80, -52, 50, f0, rib, 0.34) + fern(180, 84, 70, -96, 30, f1, rib, 0.34) + toadstool(136, 88, 40, 27, T.cap, { tilt: -10 }) + toadstool(172, 76, 22, 16, T.cap2, { tilt: 8 });
    const sword = id === 'mossback' || id === 'art_toad' ? `<g transform="translate(222 84) rotate(16) scale(1.15)">${S('M-6 12L-6 -34L6 -34L6 12Z', '#9a9aa8')}${S('M0 12L0 -34L6 -34L6 12Z', '#c4c2c4')}${S('M-19 -33Q0 -40 19 -33L18 -40Q0 -47 -18 -40Z', '#a8662e')}${S('M-3.6 -40L-3.6 -60L3.6 -60L3.6 -40Z', '#5a3428')}${dot(0, -64, 6, '#a8662e')}${ink('M-5 -20l5 5M-6 -6l6 4', '#a8662e', 2)}</g>` : '';
    const r = rnd(5), tufts = Array.from({ length: 30 }, () => { const x = 44 + r() * 210, y = 176 - Math.sin((x - 20) / 82) * 62 - r() * 34 + (x > 180 ? 16 : 0); return y > 66 ? ink(`M${x} ${y}q-1 -5 -4 -7M${x} ${y}q0 -5 1 -8M${x} ${y}q2 -4 5 -5`, T.m[3], 1.5) : ''; }).join('');
    const low = MOSS.map(([x, y], i) => [x, y + (i > 6 ? 12 : 0)]), up = MOSS.map(([x, y], i) => [x * 0.94 + 9, i > 6 ? y - 22 - (i % 2 ? 0 : 6) : y + 3]);
    const cover = T.fire
      ? S(blob(low), T.m[0]) + S(blob(up), T.m[1]) + [[60, 150, 22], [104, 112, 26], [156, 96, 26], [208, 98, 22], [84, 156, 15], [136, 134, 15], [184, 126, 14], [240, 100, 13]].map(([x, y, q], i) => S(line(Array.from({ length: 6 }, (_, k) => { const a = k * 1.05 + i, m = q * (0.8 + ((k * 7 + i * 3) % 5) * 0.08); return [x + Math.cos(a) * m, y + Math.sin(a) * m * 0.72]; })), T.m[i % 2 ? 2 : 3])).join('')
      : S(scallop(low, { step: 11, len: 4.5, seed: 3 }), T.m[0]) + S(scallop(low.map(([x, y], i) => [x, i > 6 ? y - 9 : y + 2]), { step: 12, len: 4.5, seed: 8 }), T.m[1]) + S(scallop(up, { step: 12, len: 5, seed: 12 }), T.m[2]) + G(tufts);
    const garden = T.sea ? warts([[70, 160, 9], [86, 150, 7], [74, 176, 6], [206, 118, 8], [222, 112, 6]], '#e8dcc0', '#7a6a70') + star5(150, 116, 20, '#f0a060', '#ffd9a0') + coral(112, 146, 15, -100, '#d85a7a', '#ffc0c8') + flower(182, 104, 11, '#f0c0d8', '#ffe9b0')
      : T.fire ? '' : T.mud ? leaf(150, 118, 30, 8, 24, '#8a9a48', '#5d7438') + leaf(84, 160, 26, 7, 140, '#6e8238', '#4d6230') + toadstool(196, 112, 12, 11, T.cap, { dots: null }) + toadstool(210, 112, 8, 8, T.cap2, { dots: null })
      : toadstool(196, 120, 22, 17, T.cap, { tilt: 8 }) + toadstool(176, 126, 11, 10, T.cap2, { tilt: -8 }) + toadstool(66, 180, 13, 12, T.cap2, { tilt: -20 }) + (T.big ? flower(112, 134, 9, '#fff2d8', '#e8b04a') + flower(94, 150, 7, '#f3c9dc', '#e8b04a') + flower(238, 100, 7, '#fff2d8', '#e8b04a') : '') + leaf(140, 108, 24, 8, 200, f1, rib) + leaf(142, 108, 22, 7, -30, T.m[3], f0);
    const eyeC = T.fire ? '#ffb03c' : T.sea ? '#9fe8d0' : king ? '#e0d04a' : '#f0b83c';
    const parts = [
      { name: 'garden', z: -0.16, pivot: [150, 120], anim: 'sway', parent: 'body', svg: back },
      { name: 'farleg', z: -0.1, svg: S(tube([[356, 226, 26], [376, 268, 17], [374, 306, 13]]), P[0]) + foot(376, 310, [[-22, 4], [4, 7], [26, 4], [38, -4]], P[0], P[1], P[2]) },
      { name: 'body', z: 0, pivot: [190, 316], anim: 'breathe', svg: S(blob(BODY), P[0]) + S(blob(inner(BODY, 9, 2, 3)), P[1]) + S(blob([[250, 214], [300, 236], [350, 228], [362, 262], [340, 296], [280, 304], [226, 300], [196, 268], [210, 230]]), belly2) + S(blob([[262, 248], [306, 260], [344, 252], [346, 276], [322, 292], [268, 294], [232, 282], [236, 256]]), belly) + warts([[180, 196, 11], [206, 180, 7], [160, 222, 7], [198, 220, 8], [40, 236, 7], [184, 252, 6]], P[2], P[3]) },
      { name: 'moss', z: 0.06, pivot: [150, 200], parent: 'body', svg: sword + cover + garden },
      { name: 'haunch', z: 0.13, pivot: [100, 300], svg: S(blob([[56, 300], [34, 262], [44, 218], [84, 196], [130, 204], [156, 240], [150, 282], [118, 306]]), P[1]) + S(blob([[62, 290], [48, 256], [58, 224], [88, 208], [124, 216], [144, 244], [138, 276], [108, 294]]), P[2]) + foot(108, 304, [[46, 9], [72, 6], [88, 0], [24, 11]], P[1], P[2], P[4]) + S(tube([[62, 292, 17], [96, 300, 15], [124, 302, 10]]), P[2]) + warts([[86, 234, 9], [108, 252, 7], [76, 258, 6], [116, 230, 5], [98, 272, 5]], P[1], P[3]) },
      { name: 'jaw', z: 0.1, pivot: [226, 196], anim: 'jaw', parent: 'head', svg: S(blob(JAW), P[1]) + S(blob(inner(JAW, 7, 0, -2)), belly2) + S(blob([[244, 216], [312, 226], [378, 214], [366, 244], [316, 256], [264, 248]]), belly) + ink('M262 238Q314 252 362 236', belly2, 2.6).replace('<path', '<path opacity=".9"') + G(warts([[250, 226, 4], [274, 236, 3.4], [348, 238, 4]], belly2, P[3])) },
      { name: 'head', z: 0.16, pivot: [240, 200], anim: 'look', parent: 'body', svg: S(blob([[228, 138], [226, 104], [246, 78], [276, 76], [296, 98], [292, 128]]), P[1]) + S(blob([[330, 128], [328, 94], [350, 72], [380, 76], [396, 104], [390, 134]]), P[1]) + S(blob(HEAD), P[1]) + S(blob([[218, 182], [222, 156], [242, 130], [276, 116], [314, 112], [356, 116], [384, 140], [396, 168], [390, 180], [320, 194], [260, 194]]), P[2]) + S(blob([[258, 138], [290, 124], [326, 122], [352, 132], [348, 148], [306, 156], [268, 154]]), P[3]) +
        G(ink('M212 190Q260 204 318 202Q372 200 402 184', c.mix(P[0], '#231630', 0.55), 5) + ink('M214 190q-8 -2 -9 -10M400 186q8 -4 7 -12', c.mix(P[0], '#231630', 0.55), 4)) +
        eye(262, 106, 23, { iris: eyeC, pupil: 'h', lid: P[2], cut: 0.42, tilt: 14, look: [0.12, 0.16] }) + eye(361, 102, 22, { iris: eyeC, pupil: 'h', lid: P[2], cut: 0.42, tilt: -12, look: [0.12, 0.18] }) +
        G(dot(322, 160, 4.6, P[0], 3) + dot(342, 159, 4.4, P[0], 3)) + warts([[236, 164, 8], [254, 176, 5], [376, 158, 7], [364, 172, 4.5], [288, 140, 6], [306, 134, 4], [246, 148, 4]], P[1], P[4]) + (T.big && !T.sea ? S(scallop([[236, 98], [246, 84], [266, 77], [286, 90], [292, 104], [278, 98], [262, 95], [248, 102]], { step: 7, len: 3, seed: 4 }), T.m[1]) + S(scallop([[338, 98], [350, 78], [372, 74], [388, 88], [392, 102], [378, 96], [360, 92], [348, 96]], { step: 7, len: 3, seed: 6 }), T.m[1]) : '') + (king ? crown(311, 92, 56, 44, -3) : '') },
      { name: 'arm', z: 0.09, pivot: [286, 244], anim: 'arm', svg: foot(286, 306, [[-30, 7], [-8, 11], [18, 11], [42, 6]], P[1], P[2], P[4]) + S(tube([[276, 236, 26], [258, 272, 19], [284, 304, 14]]), P[1]) + S(tube([[276, 236, 18], [262, 271, 13], [284, 301, 9]]), P[2]) + warts([[264, 232, 6], [258, 252, 5], [272, 246, 3.6]], P[1], P[3]) },
    ];
    if (T.fire) parts.splice(3, 0, { name: 'embers', z: 0.03, pivot: [150, 200], parent: 'body', anim: 'flicker', glow: 0.9, svg: S(blob(low.map(([x, y], i) => [x + (i > 6 ? 4 : -2), i > 6 ? y + 13 : y + 8])), '#ff7a2c') });
    if (T.fire) parts[4].svg = cover + G(['M84 128L98 140L92 152L108 160', 'M130 104L134 118L150 122', 'M182 102L188 116L204 120', 'M52 172L66 176L70 190'].map((d) => ink(d, '#ffb040', 3)).join(''));
    if (T.sea) parts.push({ name: 'lure', z: 0.24, pivot: [312, 112], anim: 'sway', parent: 'head', glow: 0.8, svg: G(ink('M312 114Q306 52 348 34Q372 28 380 46', P[3], 3.4) + dot(381, 54, 11, '#bff5dc') + dot(384, 51, 5, '#fff8e8')) });
    return parts;
  },
};
function star5(x, y, r, a, b) { const p = Array.from({ length: 10 }, (_, i) => { const t = ((i * 36 - 80) * Math.PI) / 180, k = i % 2 ? r * 0.45 : r; return [x + Math.cos(t) * k, y + Math.sin(t) * k * 0.86]; }); return G(S(blob(p), a) + p.filter((_, i) => !(i % 2)).map(([u, v]) => dot(x + (u - x) * 0.55, y + (v - y) * 0.55, 1.7, b)).join('') + dot(x, y, 2.2, b)); }
