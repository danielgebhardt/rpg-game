// Crabs: a boulder (or reef, or moon) on jointed legs, with one claw far too big for the other.
import { blob, inner, scallop, tube, S, G, ink, dot, pal, eye, horn, crown, line, shift, star } from './_critter.mjs';
const SHELL = [[42, 112, 1], [44, 78], [66, 44], [108, 26], [152, 34], [180, 64], [188, 108, 1], [150, 128], [112, 132], [72, 126]];
const ROCKS = [[[40, 98], [44, 70], [66, 56], [84, 70], [78, 98], [58, 106]], [[62, 58], [72, 34], [98, 18], [116, 30], [112, 56], [86, 68]], [[108, 54], [114, 26], [140, 20], [160, 36], [158, 60], [132, 70]], [[150, 66], [162, 44], [180, 56], [190, 84], [184, 104], [160, 98]], [[80, 98], [86, 70], [114, 60], [134, 72], [132, 98], [106, 108]], [[130, 98], [136, 72], [156, 66], [166, 90], [156, 108]]];
/** claw pointing up, wrist at 0,0; the thumb is the moving half */
const claw = (x, y, k, rot, P, part) => { const t = `translate(${x} ${y}) rotate(${rot}) scale(${k} ${Math.abs(k)})`, g = (s) => `<g transform="${t}">${s}</g>`;
  const thumb = g(S('M10 -16C28 -22 38 -40 34 -64C32 -74 28 -80 22 -84C24 -68 18 -56 6 -46Z', P[1])) + g(S('M14 -22C26 -28 32 -42 30 -60C27 -48 20 -42 10 -38Z', P[3])) + g([[20, -58], [16, -50], [10, -45]].map(([u, v]) => S(horn(u + 2, v, u - 6, v - 4, 7), '#fff2d8')).join(''));
  const palm = g(S('M-10 2C-30 -8 -40 -34 -30 -60C-24 -76 -10 -88 8 -92C0 -78 -2 -64 2 -52C8 -46 20 -34 18 -14C14 0 2 6 -10 2Z', P[1])) + g(S('M-10 -5C-24 -14 -32 -34 -24 -57C-20 -68 -12 -76 -4 -81C-9 -68 -9 -58 -5 -48C2 -40 12 -30 10 -15C6 -5 -2 -2 -10 -5Z', P[2])) + g(S('M-16 -22C-24 -34 -22 -50 -14 -62C-12 -48 -10 -40 -4 -32C-4 -22 -10 -18 -16 -22Z', P[3])) + g([[-4, -66], [-3, -56], [2, -48]].map(([u, v]) => S(horn(u - 2, v, u + 6, v - 5, 7), '#fff2d8')).join('')) + g(dot(4, -14, 3, P[4]) + dot(-4, -10, 2, P[4]));
  return part === 'thumb' ? thumb : part === 'palm' ? palm : thumb + palm; };
const leg = (p, a, b) => S(tube(p.slice(0, 2).map((v) => v)), a) + S(tube([p[1], p[2]]), b) + S(horn(p[2][0], p[2][1], p[3][0], p[3][1], p[2][2] * 2.1, p[3][2] ?? 0), a);
const spire = (x, y, h, w, rot, a, b) => `<g transform="translate(${x} ${y}) rotate(${rot})">${S(`M${-w} 0L${-w} ${-h * 0.7}L0 ${-h}L${w} ${-h * 0.72}L${w} 0Z`, a)}${S(`M0 0L0 ${-h}L${w} ${-h * 0.72}L${w} 0Z`, b)}</g>`;
const branch = (x, y, h, ang, w, col, tip, n = 2) => { let s = ''; const go = (x, y, h, a, w, d) => { const r = a / 57.3, u = x + Math.cos(r) * h, v = y + Math.sin(r) * h; s += S(tube([[x, y, w], [u, v, w * 0.8]], 3), col); if (d) { go(u, v, h * 0.7, a - 32, w * 0.8, d - 1); go(u, v, h * 0.7, a + 26, w * 0.8, d - 1); } else s += dot(u, v, w * 0.45, tip); }; go(x, y, h, ang, w, n); return G(s); };
const barnacle = (x, y, r) => G(S(`M${x - r} ${y + r * 0.6}L${x - r * 0.55} ${y - r * 0.7}L${x + r * 0.55} ${y - r * 0.7}L${x + r} ${y + r * 0.6}Z`, '#e8dcc4') + dot(x, y - r * 0.65, r * 0.55, '#6a5a68', r * 0.3) + ink(`M${x - r * 0.4} ${y + r * 0.4}L${x - r * 0.25} ${y - r * 0.3}M${x + r * 0.4} ${y + r * 0.4}L${x + r * 0.25} ${y - r * 0.3}`, '#b8a894', 1));
export default {
  id: 'crab', w: 246, h: 214, ground: 206,
  parts: (c, id) => {
    const P = pal(c), K = { grottocrab: 'crystal', saltjaw: 'salt', covecrab: 'reef', reefcrab: 'reef', reefking: 'reef', mooncrab: 'moon' }[id] ?? 'rock', king = id === 'reefking', boss = king || id === 'saltjaw';
    const R = K === 'rock' ? ['#4d4650', '#6e6468', '#8f8580', '#b3a898'] : K === 'crystal' ? ['#3a3a5c', '#54547a', '#74749a', '#9c9cba'] : K === 'salt' ? ['#34506c', '#5a7a94', '#8aa8b8', '#c8dade'] : ['#5a3a52', '#8a5668', '#b87c78', '#e0a890'];
    const spikes = boss ? S(horn(60, 58, 36, 30, 18, 3), R[1]) + S(horn(178, 66, 206, 42, 18, -3), R[1]) + S(horn(84, 40, 72, 12, 16, 3), R[2]) + S(horn(158, 42, 174, 12, 16, -3), R[2]) : '';
    let shell, top = '';
    if (K === 'moon') {
      shell = S(blob(SHELL), P[0]) + S(blob(inner(SHELL, 7, 0, -3)), P[1]) + S(blob(inner(SHELL, 18, 4, -5)), P[2]) + S(blob(inner(SHELL, 30, 9, -8)), P[3]) + S(blob(inner(SHELL, 40, 14, -11)), P[4]) + S('M96 48A34 34 0 1 0 134 90A27 27 0 1 1 96 48Z', '#fff2cc') + star(142, 56, 8, 3, 5, '#ffe9a8') + star(156, 80, 5.5, 2, 5, '#ffe9a8') + G(dot(66, 88, 3, '#ffe9a8') + dot(124, 40, 2.4, '#ffe9a8'));
    } else {
      shell = spikes + S(blob(SHELL), R[0]) + ROCKS.map((q, i) => S(K === 'reef' ? scallop(q, { step: 11, len: 3, seed: i + 2 }) : line(q), R[1 + (i % 2)])).join('') + ROCKS.map((q, i) => S(K === 'reef' ? blob(inner(q, 9, -2, -3)) : line(inner(q, 9, -3, -4)), R[2 + (i % 2)])).join('');
      if (K === 'rock') shell += G(S(scallop([[58, 50], [74, 30], [98, 16], [118, 24], [106, 34], [90, 32], [82, 48], [68, 54]], { step: 8, len: 3, seed: 3 }), '#5f8a44') + S(scallop([[66, 44], [80, 28], [98, 21], [108, 25], [92, 28], [78, 42]], { step: 8, len: 2, seed: 5 }), '#8ab45a')) + G(ink('M118 78l8 8l-4 8M56 74l6 8', R[0], 2)) + barnacle(170, 82, 7) + barnacle(158, 88, 5);
      if (K === 'crystal') top = spire(80, 44, 46, 9, -22, '#4ab0a8', '#8ce0cc') + spire(116, 34, 40, 10, 14, '#3f9aa8', '#7ad4d0') + spire(98, 38, 58, 12, -4, '#56c4b4', '#a8f0d8') + spire(158, 56, 32, 8, 30, '#4ab0a8', '#8ce0cc');
      if (K === 'salt') shell += [[70, 44, 13, 10], [122, 30, 16, -8], [150, 46, 11, 20], [98, 62, 12, 30], [172, 76, 10, 5], [56, 82, 9, 40]].map(([x, y, q, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${S(`M${-q} ${-q * 0.5}L0 ${-q}L${q} ${-q * 0.5}L${q} ${q * 0.6}L0 ${q * 1.1}L${-q} ${q * 0.6}Z`, '#dceaf0')}${S(`M${-q} ${-q * 0.5}L0 0L0 ${q * 1.1}L${-q} ${q * 0.6}Z`, '#a8c8d8')}${S(`M${-q} ${-q * 0.5}L0 ${-q}L${q} ${-q * 0.5}L0 0Z`, '#fff8e8')}</g>`).join('');
      if (K === 'reef') { shell += barnacle(62, 84, 7) + barnacle(76, 90, 5) + barnacle(172, 86, 6) + (king ? '' : G(star(94, 40, 14, 6, 5, '#f4b04a', -80) + dot(94, 40, 2.4, '#ffe9a8'))); top = branch(76, 48, 17, -112, 5, id === 'covecrab' ? '#e8705a' : '#7a5ac0', '#fff2d8') + branch(152, 46, 16, -66, 5, id === 'covecrab' ? '#e8a04a' : '#3fa89a', '#fff2d8') + (king ? '' : branch(114, 32, 11, -90, 4, '#f0a0b0', '#fff2d8', 1)); }
      if (king) shell += crown(114, 28, 58, 36, -3);
    }
    const parts = [
      { name: 'legsfar', z: -0.12, svg: leg([[70, 122, 8], [32, 116, 7], [18, 142, 5], [22, 170, 3]], P[0], P[0]) + leg([[164, 122, 8], [204, 118, 7], [220, 144, 5], [216, 172, -3]], P[0], P[0]) },
      { name: 'clawfar', z: -0.08, pivot: [186, 116], anim: 'sway', svg: S(tube([[178, 118, 9], [206, 112, 8], [212, 92, 8]]), P[0]) + claw(212, 90, -0.72, 6, [P[0], P[0], P[1], P[2], P[3]]) },
    ];
    if (top) parts.push({ name: 'growth', z: -0.03, pivot: [112, 60], anim: K === 'reef' ? 'sway' : '', glow: K === 'crystal' ? 0.6 : 0, svg: top });
    parts.push(
      { name: 'shell', z: 0, pivot: [112, 150], anim: 'breathe', svg: shell },
      { name: 'legs', z: 0.05, svg: leg([[80, 132, 9], [44, 132, 8], [36, 156, 6], [44, 179, 3]], P[1], P[2]) + leg([[100, 138, 9], [76, 148, 8], [72, 164, 6], [82, 181, 3]], P[1], P[2]) + leg([[140, 138, 9], [164, 146, 8], [170, 162, 6], [162, 181, -3]], P[1], P[2]) + leg([[156, 132, 9], [190, 134, 8], [198, 156, 6], [192, 179, -3]], P[1], P[2]) },
      { name: 'face', z: 0.1, pivot: [122, 130], anim: 'look', svg: S(tube([[108, 116, 5], [102, 96, 5]]), P[1]) + S(tube([[138, 116, 5], [146, 94, 5]]), P[1]) + S(blob([[62, 120], [82, 108], [120, 104], [160, 106], [178, 118], [164, 142], [122, 152], [80, 144]]), P[1]) + S(blob([[72, 121], [90, 112], [122, 109], [156, 111], [168, 120], [156, 134], [122, 142], [86, 136]]), P[2]) + S(blob([[88, 118], [122, 112], [150, 115], [140, 122], [112, 124]]), P[3]) + eye(101, 88, 12, { iris: boss ? '#ff6a4a' : '#ffd24a', lid: P[1], cut: 0.34, tilt: 20, look: [0.25, 0.15] }) + eye(147, 86, 11.5, { iris: boss ? '#ff6a4a' : '#ffd24a', lid: P[1], cut: 0.34, tilt: -16, look: [0.2, 0.15] }) + G(S('M104 130Q124 136 144 128Q142 146 124 148Q108 146 104 130Z', '#4a1a30') + [[110, 131], [120, 133], [130, 133], [139, 130]].map(([x, y]) => S(horn(x, y - 1, x + (124 - x) * 0.15, y + 8, 7), '#fff2d8')).join('')) + G(ink('M106 146q-4 8 -12 8M142 144q6 8 13 6', P[1], 4)) },
      { name: 'thumb', z: 0.15, pivot: [58, 98], anim: 'jaw', parent: 'claw', svg: claw(50, 112, 1.1, -14, P, 'thumb') },
      { name: 'claw', z: 0.17, pivot: [78, 130], anim: 'arm', svg: S(tube([[82, 132, 11], [56, 138, 11], [48, 118, 9]]), P[1]) + S(tube([[78, 131, 6], [58, 134, 6], [51, 120, 5]]), P[3]) + claw(50, 112, 1.1, -14, P, 'palm') + (K === 'rock' ? barnacle(34, 72, 5) : K === 'reef' ? barnacle(30, 70, 5) : '') + (id === 'saltjaw' ? G(ink('M22 72L42 84M28 88l10 -10', '#dceaf0', 3)) : '') });
    return shift(parts, 0, 26);
  },
};
