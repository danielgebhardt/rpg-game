// Bells, Lastlight's camp gear, and what stands about in Duskhold.
import { p, el, rc, pl, ln, g, range, limb, clump, leaf, rnd, star, flame, courses, scallop } from './_latelib.mjs';
const W = ['#4a2e30', '#6b4636', '#8f6246', '#b5855a'], G = ['#6b4a34', '#b8863f', '#e8b04a', '#ffdf98'];

const posts = (bell) => [
  { name: 'back', z: -0.2, svg: p('M34 60L42 60L42 196L34 196Z', W[0]) + p('M124 60L132 60L132 196L124 196Z', W[0]) + p('M8 52L83 14L158 52Z', '#4a4460') },
  bell
    ? { name: 'bell', z: 0, anim: 'sway', pivot: [83, 58], svg: p('M78 54L88 54L88 74L78 74Z', '#4a4050') + el(83, 142, 8, 9, G[0]) + p('M42 138C56 126 52 74 83 72C114 74 110 126 124 138Q83 148 42 138Z', G[1]) + p('M52 134C64 120 62 82 83 80C104 82 100 120 110 134Q83 141 52 134Z', G[2]) + p('M46 132Q83 142 120 132L122 138Q83 148 44 138Z', G[3]) + star(83, 108, 13, 5.5, 8, G[3]) }
    : { name: 'rope', z: 0, anim: 'sway', pivot: [83, 58], svg: p(limb([[83, 56], [81, 76], [85, 98], [81, 116]], 6, 5), '#b89a70') + g(ln('M81 114L76 128M81 114L83 130M81 114L89 126', '#d8bc90', 2.4)) + p('M70 54L96 54L94 62L72 62Z', '#4a4050') },
  { name: 'posts', z: 0.1, svg: p('M20 200L24 56L38 56L38 200Z', W[1]) + p('M128 200L128 56L142 56L146 200Z', W[1]) + p('M36 86L62 58L70 58L38 98Z', W[2]) + p('M130 86L104 58L96 58L128 98Z', W[2]) + g(ln('M29 70L28 186M136 74L138 186', W[0], 2)) + p('M12 48L154 48L154 60L12 60Z', W[2]) },
  { name: 'roof', z: 0.2, svg: p('M0 54L70 10L83 4L96 10L166 54L156 60L83 24L10 60Z', '#6a6488') + p('M14 200L44 200L42 188L18 188Z', '#7c768a') + p('M122 200L152 200L148 188L124 188Z', '#7c768a') + g(range(6, (i) => el(22 + i * 10.5, 48 - i * 6.2, 2, 2, '#a49cc0') + el(144 - i * 10.5, 48 - i * 6.2, 2, 2, '#a49cc0'))) },
];
const villagebell = { id: 'villagebell', w: 166, h: 206, ground: 198, parts: posts(true) };
const bellframe = { id: 'bellframe', w: 166, h: 206, ground: 198, parts: posts(false) };

const biglamp = (id, lit) => ({ id, w: 142, h: 226, ground: 218, parts: [
  { name: 'back', z: -0.18, svg: p('M24 176L30 66L112 66L118 176Z', '#3c2c40') },
  { name: 'light', z: 0, glow: lit ? 1 : 0, anim: lit ? 'flicker' : '', pivot: [71, 170], svg: lit ? p('M32 172L37 72L105 72L110 172Z', '#ffc65c') + el(71, 122, 34, 46, '#ffe08c') + flame(71, 168, 50, 92, '#ff8a34') + flame(71, 166, 34, 64, '#ffc04c') + flame(71, 164, 18, 38, '#fffaf0') : p('M58 170L84 170L80 152L62 152Z', '#6b5a50') + g(ln('M71 152Q73 144 69 138', '#231630', 4)) },
  ...(lit ? [] : [{ name: 'panes', z: 0.12, svg: p('M32 172L37 72L105 72L110 172Z', '#6d6390', 'fill-opacity="0.6"') + p('M42 156L58 80L70 80L52 156Z', '#a49cc0', 'fill-opacity="0.6"') }]),
  { name: 'cage', z: 0.18, svg: p('M20 180L28 64L38 64L32 180Z', G[0]) + p('M122 180L114 64L104 64L110 180Z', G[0]) + p('M66 180L68 64L74 64L76 180Z', G[0]) + p('M28 122Q71 132 114 122L114 129Q71 139 28 129Z', G[0]) + p('M12 176L130 176L124 192L18 192Z', G[1]) },
  { name: 'roof', z: 0.1, svg: p('M10 72C30 66 46 48 54 28L88 28C96 48 112 66 132 72Q71 82 10 72Z', G[1]) + p('M28 66C42 60 54 46 60 32L82 32C88 46 100 60 114 66Q71 73 28 66Z', G[2]) + el(71, 20, 12, 12, G[1]) + el(71, 20, 6, 6, '#3c2c40') + g(range(5, (i) => star(35 + i * 18, 70.5 + (i % 4 ? 2 : 0), 3.6, 1.6, 6, G[0]))) },
  { name: 'foot', z: 0.24, svg: p('M6 220L20 202L122 202L136 220Q71 227 6 220Z', '#54445a') + p('M26 206L34 190L108 190L116 206Z', '#75607a') },
] });

const eyes = (l) => l.map(([x, y, w, t]) => `<g transform="translate(${x} ${y}) rotate(${t})">${p(`M${-w} 0Q${-w * 0.1} ${-w * 0.75} ${w} 0Q${-w * 0.1} ${w * 0.55} ${-w} 0Z`, '#d8b8ff')}${el(0, -w * 0.05, w * 0.16, w * 0.32, '#3a1a5a')}</g>`).join('');
const smoke = (seed, base, amp, col, y0 = 196) => { const r = rnd(seed); let d = `M-4 ${y0}L-4 ${base}`; const n = 6; for (let i = 0; i < n; i++) { const x = -4 + (i * 148) / n, w = 148 / n, h = amp * (0.5 + r() * 0.7); d += `C${(x - 2).toFixed(1)} ${(base - h * 0.5).toFixed(1)} ${(x + w * 0.85).toFixed(1)} ${(base - h * 0.55).toFixed(1)} ${(x + w * (0.35 + r() * 0.3)).toFixed(1)} ${(base - h).toFixed(1)}C${(x + w * 1.05).toFixed(1)} ${(base - h * 0.8).toFixed(1)} ${(x + w * 1.1).toFixed(1)} ${(base - h * 0.3).toFixed(1)} ${(x + w).toFixed(1)} ${(base + (i === n - 1 ? 0 : r() * 10)).toFixed(1)}`; } return p(d + `L144 ${y0}Z`, col); };
const gloom = { id: 'gloom', w: 140, h: 200, ground: 192, parts: [
  { name: 'back', z: -0.26, anim: 'sway', pivot: [70, 192], svg: smoke(5, 92, 84, '#6d52a0') },
  { name: 'eyesback', z: -0.12, glow: 0.8, anim: 'look', svg: eyes([[24, 84, 9, 10], [120, 80, 9, 170]]) },
  { name: 'mid', z: -0.02, anim: 'breathe', pivot: [70, 192], svg: smoke(9, 118, 72, '#3f2c62') },
  { name: 'eyes', z: 0.08, glow: 1, anim: 'look', svg: eyes([[42, 128, 21, 14], [94, 126, 21, 166]]) },
  { name: 'front', z: 0.16, anim: 'sway', pivot: [70, 192], svg: smoke(14, 166, 38, '#281a40') },
  { name: 'low', z: 0.27, anim: 'breathe', pivot: [70, 192], svg: smoke(22, 184, 24, '#523c80') + '' },
  { name: 'eyeslow', z: 0.28, glow: 0.8, anim: 'look', svg: eyes([[110, 176, 7, 4], [22, 180, 6, -6]]) },
] };

const throne = { id: 'throne', w: 150, h: 236, ground: 228, parts: [
  { name: 'back', z: -0.2, svg: p('M18 222L22 70L8 30L36 58L46 14L62 50L75 2L88 50L104 14L114 58L142 30L128 70L132 222Z', '#3a2b58') + p('M32 220L36 80L52 66L75 56L98 66L114 80L118 220Z', '#574480') },
  { name: 'velvet', z: -0.08, svg: p('M42 174L44 96C46 78 104 78 106 96L108 174Z', '#7a1e40') + p('M50 170L52 100C54 86 96 86 98 100L100 170Z', '#a4325a') + g([[62, 108], [88, 108], [75, 124], [62, 140], [88, 140]].map(([x, y]) => el(x, y, 3, 3, G[2])).join('')) },
  { name: 'gem', z: -0.04, glow: 0.8, svg: pl([[75, 52], [85, 66], [75, 82], [65, 66]], '#a678e8') + pl([[75, 57], [80, 66], [75, 72], [70, 66]], '#ead4ff') },
  { name: 'seat', z: 0.08, svg: p('M30 226L34 168L116 168L120 226Z', '#3a2b58') + p('M32 160L118 160L116 182Q75 192 34 182Z', '#c04a6e') + g(star(75, 206, 13, 5, 8, '#6d569c')) },
  { name: 'arms', z: 0.2, svg: p('M10 228L16 150C10 146 10 134 20 132L36 134L38 146L34 228Z', '#6d569c') + p('M140 228L134 150C140 146 140 134 130 132L114 134L112 146L116 228Z', '#6d569c') + el(24, 140, 8, 8, G[1]) + el(126, 140, 8, 8, G[1]) + g(el(24, 140, 3.4, 3.4, '#ead4ff'), el(126, 140, 3.4, 3.4, '#ead4ff')) },
  { name: 'dais', z: 0.28, svg: p('M2 232L10 218L140 218L148 232Z', '#4b3a70') },
] };

const tallmirror = { id: 'tallmirror', w: 116, h: 222, ground: 214, parts: [
  { name: 'back', z: -0.12, svg: p('M24 216L42 60L50 60L38 216Z', '#4e4a66') + p('M92 216L74 60L66 60L78 216Z', '#4e4a66') },
  { name: 'frame', z: 0, svg: p('M12 206L14 58C16 28 38 18 58 8C78 18 100 28 102 58L104 206Z', '#7e7c98') + p('M17 200L19 60C21 36 40 26 58 16C76 26 95 36 97 60L99 200Z', '#c2c0d0') + p('M25 194L27 64C29 44 44 36 58 28C72 36 87 44 89 64L91 194Z', '#4a5a80') },
  { name: 'glass', z: 0.04, glow: 0.15, svg: p('M29 190L31 66C33 48 46 40 58 33C70 40 83 48 85 66L87 190Z', '#8fb8d2') + g(p('M34 150L64 48L74 56L44 170Z', '#d8eef4'), p('M52 184L82 84L84 100L62 186Z', '#bcdcea')) },
  { name: 'shade', z: 0.05, svg: p('M46 190C44 160 48 142 58 140C68 142 72 160 70 190Z', '#43507a', 'fill-opacity="0.45"') + el(58, 128, 10, 12, '#43507a', 'fill-opacity="0.45"') },
  { name: 'trim', z: 0.12, svg: p('M4 218L12 196L104 196L112 218Q58 224 4 218Z', '#8f8da8') + star(58, 14, 14, 6, 8, '#e6e4ee') + el(58, 14, 5, 5, '#7a6cc4') + p(limb([[14, 150], [6, 126], [18, 104], [8, 84]], 6, 3), '#e6e4ee') + p(limb([[102, 150], [110, 126], [98, 104], [108, 84]], 6, 3), '#e6e4ee') },
] };

const banner = { id: 'banner', w: 122, h: 224, ground: 216, parts: [
  { name: 'pole', z: -0.04, svg: p('M56 218L57 14L65 14L66 218Z', W[1]) + p('M28 220L52 204L70 204L94 220L62 214Z', W[0]) + star(61, 11, 11, 5, 8, G[2]) },
  { name: 'cloth', z: 0.04, anim: 'sway', pivot: [61, 32], svg: p('M12 30L110 30C108 70 112 110 108 156L86 138L61 170L36 138L14 156C10 110 14 70 12 30Z', '#26406e') + p('M20 34L102 34C100 70 104 104 101 138L84 124L61 152L38 124L21 138C18 104 22 70 20 34Z', '#3f68a8') + star(61, 82, 32, 20, 12, G[1]) + el(61, 82, 18, 18, G[3]) + g(p('M61 70L69 82L61 96L53 82Z', '#e0843a'), p('M61 70L61 96L53 82Z', '#ffb85c')) },
  { name: 'bar', z: 0.1, svg: p('M4 24L118 24L118 34L4 34Z', W[2]) + el(5, 29, 7, 7, G[2]) + el(117, 29, 7, 7, G[2]) },
] };

const armsrack = { id: 'armsrack', w: 146, h: 172, ground: 164, parts: [
  { name: 'frame', z: -0.14, svg: p('M10 166L18 64L30 64L26 166Z', W[0]) + p('M136 166L128 64L116 64L120 166Z', W[0]) + p('M8 74L138 74L138 86L8 86Z', W[1]) },
  { name: 'arms', z: 0, svg:
    p('M36 152L41 34L49 34L48 152Z', '#8c94ac') + p('M36 40L45 6L54 40L48 98L42 98Z', '#c8d0dc') + p('M45 6L54 40L48 98Z', '#97a0b6') + p('M26 96L64 96L62 105L28 105Z', G[1]) + p('M41 104L49 104L48 132L42 132Z', '#6a2c40') + el(45, 136, 6, 6, G[2]) +
    p('M98 158L101 34L107 34L108 158Z', W[2]) + p('M90 48C92 30 98 16 104 4C110 16 116 30 118 48L104 54Z', '#c8d0dc') + p('M104 4C110 16 116 30 118 48L104 54Z', '#97a0b6') + p('M96 54L112 54L110 62L98 62Z', '#a02c46') },
  { name: 'shield', z: 0.12, svg: p('M46 92Q74 104 102 92C104 128 96 148 74 160C52 148 44 128 46 92Z', G[1]) + p('M52 99Q74 109 96 99C97 128 90 142 74 152C58 142 51 128 52 99Z', '#3f68a8') + star(74, 124, 15, 6.5, 8, G[3]) },
  { name: 'rail', z: 0.2, svg: p('M4 152L142 152L144 164L2 164Z', W[2]) + g(el(16, 158, 2.6, 2.6, G[0]), el(130, 158, 2.6, 2.6, G[0])) + p('M2 170L10 160L32 160L34 170Z', W[1]) + p('M144 170L136 160L114 160L112 170Z', W[1]) },
] };

const link = (x, y, r, rot, c, hi) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path fill-rule="evenodd" d="M${-r} 0A${r} ${r * 0.66} 0 1 1 ${r} 0A${r} ${r * 0.66} 0 1 1 ${-r} 0ZM${-r * 0.55} 0A${r * 0.55} ${r * 0.28} 0 1 0 ${r * 0.55} 0A${r * 0.55} ${r * 0.28} 0 1 0 ${-r * 0.55} 0Z" fill="${c}"/><path d="M${-r * 0.75} ${-r * 0.16}A${r * 0.8} ${r * 0.5} 0 0 1 ${r * 0.6} ${-r * 0.34}" stroke="${hi}" stroke-width="2" fill="none"/></g>`;
const chainheap = { id: 'chainheap', w: 140, h: 168, ground: 160, parts: [
  { name: 'hang', z: -0.16, anim: 'sway', pivot: [84, 0], svg: range(7, (i) => link(84 + (i % 2), 12 + i * 17, i % 2 ? 9 : 13, 90, '#6c6e88', '#a8aac0')) },
  { name: 'heap', z: 0, svg: p(clump(70, 136, 60, 28, 14, 5, 0.08), '#33304a') + [[34, 126, 16, 20], [62, 112, 17, -16], [92, 116, 17, 24], [112, 134, 15, -24], [50, 138, 17, 8]].map(([x, y, r, a]) => link(x, y, r, a, '#5e6080', '#9a9cb8')).join('') },
  { name: 'front', z: 0.18, svg: [[22, 148, 15, -14], [46, 150, 17, 16], [74, 144, 18, -10], [102, 150, 17, 14], [124, 152, 13, -18]].map(([x, y, r, a]) => link(x, y, r, a, '#8a8ca8', '#d4d4e0')).join('') },
  { name: 'shackle', z: 0.24, svg: p('M78 158C62 140 74 118 90 122C106 126 108 146 98 158L90 156C98 144 96 132 88 130C78 130 76 144 86 156Z', '#a4785a') + p('M74 152L102 152L102 162L74 162Z', '#7a5444') },
] };

const tentflap = { id: 'tentflap', w: 116, h: 132, ground: 126, parts: [
  { name: 'dark', z: -0.02, svg: p('M58 8L100 128L16 128Z', '#2b1c30') },
  { name: 'floor', z: 0, svg: p('M24 128L32 106L86 106L94 128Z', '#6d3a4c') + p('M36 122L40 112L78 112L82 122Z', '#a8564a') }, { name: 'lantern', z: 0.04, glow: 1, anim: 'sway', pivot: [58, 24], svg: p('M57 24L59 24L60 46L56 46Z', '#6b4a34') + el(58, 62, 12, 15, '#ff9c3c') + el(58, 63, 7, 10, '#ffe6a6') + p('M47 50L52 44L64 44L69 50Z', G[1]) + p('M49 74L67 74L64 79L52 79Z', G[1]) },
  { name: 'left', z: 0.1, anim: 'sway', pivot: [58, 6], svg: p('M58 2C52 42 40 74 30 84C34 98 30 116 26 128L2 128C14 90 36 44 58 2Z', '#dcc292') + p('M54 14C44 50 28 70 22 84C16 100 14 114 12 126L4 126C16 90 36 46 54 14Z', '#f0dcb0') },
  { name: 'right', z: 0.12, anim: 'sway', pivot: [58, 6], svg: p('M58 2C62 44 74 76 86 86C82 100 86 116 90 128L114 128C102 90 80 44 58 2Z', '#c4a476') + p('M62 14C72 50 88 70 94 86C99 100 101 114 104 126L112 126C100 90 80 46 62 14Z', '#dcc292') },
  { name: 'ties', z: 0.16, svg: p('M18 84L36 78L38 86L20 92Z', '#a02c46') + p('M98 86L80 80L78 88L96 94Z', '#a02c46') + star(58, 7, 9, 4, 6, G[2]) },
] };
export default [villagebell, bellframe, biglamp('biglamp', false), biglamp('biglampLit', true), gloom, throne, tallmirror, banner, armsrack, chainheap, tentflap];
