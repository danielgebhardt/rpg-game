// Dusk bats: scalloped paper wings on finger bones, an ember of an eye, ears like torn card.
import { blob, inner, shift, fur, S, G, ink, dot, pal, eye, horn, line, sample, icicles, crown } from './_critter.mjs';
// one wing, drawn to the left of its shoulder (0,0): fingers fan out, the skin sags between them
const TIPS = [[-104, -46], [-112, 6], [-86, 46], [-46, 62], [-14, 40]];
const skin = (k, sag = 0.3, torn) => { const w = [-52 * k, -66 * k], T = TIPS.map(([x, y]) => [x * k, y * k]); let d = `M6 -14Q${w[0] * 0.45} ${w[1] * 0.7} ${w[0]} ${w[1]}Q${w[0] - 26 * k} ${w[1] - 2} ${T[0]}`; for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const q = [m[0] + (w[0] * 0.5 - m[0]) * sag * 1.5, m[1] + (w[1] * 0.2 - m[1]) * sag * 1.5]; d += torn && i % 2 ? `Q${q[0] - 6} ${q[1]} ${q[0]} ${q[1] + 2}l3 9l5 -10Q${q[0] + 6} ${q[1]} ${b}` : `Q${q[0]} ${q[1]} ${b}`; } return d + 'Q-4 26 8 22Z'; };
const bones = (col, w) => { const k = 1, e = [-52, -66]; return G(TIPS.slice(0, 4).map(([x, y]) => ink(`M${e[0]} ${e[1]}Q${(e[0] + x) / 2 - 7} ${(e[1] + y) / 2 - 5} ${x * 0.95} ${y * 0.95}`, col, w)).join('') + ink(`M4 -10Q-24 -44 ${e[0]} ${e[1]}`, col, w * 1.9)); };
const HEAD = [[74, 84], [80, 62], [104, 52], [130, 56], [146, 74], [146, 92], [130, 108], [104, 112], [82, 104]];
const LOOK = {
  bat: ['#ffcf5a'], cavebat: ['#d8e86a'], seabat: ['#bff5dc'], scorchbat: ['#ffe08a'], gravewing: ['#ff5a5a'], shaftbat: ['#ffcf5a'], nightbat: ['#c49aff'], rimebat: ['#4a7ad8'], slagbat: ['#ffe08a'],
};
export default {
  id: 'bat', w: 246, h: 190, ground: 184,
  parts: (c, id) => {
    const P = pal(c), hot = id === 'scorchbat' || id === 'slagbat', boss = id === 'gravewing', [iris] = LOOK[id] ?? LOOK.bat;
    const mem = hot ? c.mix(P[2], '#ff9a3c', 0.5) : id === 'rimebat' ? c.mix(P[3], '#d8f0fa', 0.5) : c.mix(P[2], '#c0508a', 0.24), mem2 = c.mix(mem, '#ffe0b0', 0.25);
    const wing = (s, k) => `<g transform="translate(${s} 90) scale(${k} 1)">${S(skin(1, 0.3, boss), P[0])}</g><g transform="translate(${s} 90) scale(${k} 1)">${S(skin(0.88, 0.34), mem)}</g><g transform="translate(${s} 90) scale(${k} 1)">${S(skin(0.6, 0.4), mem2)}</g><g transform="translate(${s} 90) scale(${k} 1)">${bones(P[1], 3.6)}</g>` + S(horn(s - 52 * k, 26, s - 46 * k, 8, 8, 2), '#f2e2c0') + (id === 'rimebat' ? [[-86, 136], [-46, 152], [-104, 102], [-16, 132], [-66, 126]].map(([x, y], i) => S(horn(s + x * k, y - 5, s + x * k, y + 13 + (i % 2) * 6, 7), '#eaf8ff')).join('') : '');
    const mane = [[84, 108], [102, 98], [130, 98], [142, 112], [140, 136], [122, 154], [104, 154], [88, 134]];
    return shift([
      { name: 'wingfar', z: -0.12, pivot: [128, 90], anim: 'flap', svg: wing(128, -0.92) },
      { name: 'wingnear', z: -0.06, pivot: [96, 92], anim: 'flap', svg: wing(94, 0.9) },
      { name: 'feet', z: -0.02, pivot: [112, 146], anim: 'sway', svg: G([[100, 0], [122, 0]].map(([x]) => ink(`M${x} 144L${x - 2} 164`, P[0], 5) + [-7, 0, 7].map((d) => S(horn(x - 2, 160, x - 3 + d, 175, 5, d * 0.3), '#f2e2c0')).join('')).join('')) + (boss ? '' : '') },
      { name: 'body', z: 0, pivot: [112, 110], anim: 'breathe', svg: S(fur(mane, { step: 9, len: 12, lean: [-0.2, 0.4], seed: 3 }), P[0]) + S(fur(inner(mane, 8, 2, -3), { step: 9, len: 9, lean: [0, 0.5], seed: 5 }), P[2]) + S(fur([[104, 106], [128, 106], [132, 122], [120, 140], [108, 132]], { step: 8, len: 7, lean: [0, 0.5], seed: 6 }), P[4]) },
      { name: 'ears', z: 0.03, pivot: [112, 70], anim: 'sway', parent: 'head', svg: S('M82 76C64 50 60 26 70 4C86 14 104 34 108 62Z', P[1]) + S('M84 68C74 48 70 32 74 18C86 28 96 42 100 60Z', mem2) + S('M118 60C124 34 138 14 156 6C162 28 156 54 142 74Z', P[1]) + S('M126 58C132 38 142 26 152 20C154 36 148 52 140 66Z', mem2) + (boss ? S('M66 12L78 26L68 30Z', P[0]) : '') },
      { name: 'jaw', z: 0.045, pivot: [104, 98], anim: 'jaw', parent: 'head', svg: S(blob([[94, 92], [134, 92], [140, 104], [124, 120], [106, 118]]), P[1]) + S('M100 95L136 95Q136 110 120 113Q104 112 100 95Z', '#7a2440') + G(S(horn(106, 111, 107, 99, 6), '#fff8e8') + S(horn(130, 109, 129, 98, 6), '#fff8e8') + dot(119, 110, 8, '#d8607a', 4)) },
      { name: 'head', z: 0.08, pivot: [108, 104], anim: 'look', svg: S(fur(HEAD, { step: 8, len: 8, lean: [-0.3, 0], where: (x, y, nx) => (nx < 0.2 ? 1 : 0.2), seed: 9 }), P[1]) + S(blob(inner(HEAD, 7, 2, -2)), P[2]) + S(blob([[104, 86], [124, 74], [146, 82], [150, 92], [134, 101], [112, 100]]), P[3]) +
        G(S('M128 80Q138 70 148 78Q152 86 143 88Q132 88 128 80Z', P[0]) + dot(137, 82, 2, '#231630') + dot(145, 81, 1.6, '#231630') + ink('M138 88Q138 96 128 98M140 88Q143 95 148 93', P[0], 2.2)) + G(S(horn(118, 97, 118, 111, 6), '#fff8e8') + S(horn(140, 95, 140, 108, 6), '#fff8e8')) +
        eye(98, 78, 13, { iris, white: c.mix(iris, '#fff8e8', 0.6), lid: P[1], cut: 0.36, tilt: 20, look: [0.25, 0.1], pr: 0.5 }) + eye(130, 70, 9.5, { iris, white: c.mix(iris, '#fff8e8', 0.6), lid: P[1], cut: 0.36, tilt: -16, look: [0.2, 0.1], pr: 0.5 }) +
        (id === 'gravewing' ? G(ink('M86 58L108 92M92 72l8 -4M98 82l8 -5', '#f0c8c0', 2.2)) : '') + (id === 'shaftbat' ? S('M80 62Q104 34 140 58L146 64Q110 48 78 70Z', '#8a7a5a') + G(dot(116, 50, 9, '#6b5a40') + dot(117, 49, 6, '#ffe9a8')) : '') + (id === 'nightbat' ? S('M108 50a9 9 0 1 0 10 12a8 8 0 0 1 -10 -12Z', '#ffe9b8') : '') + (id === 'seabat' ? G(ink('M80 98q8 8 4 16M88 100q6 6 2 14', '#9fe0c0', 3)) : '') },
    ], 9, 0);
  },
};
