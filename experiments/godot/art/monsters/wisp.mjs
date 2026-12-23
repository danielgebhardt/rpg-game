// Wisps: a flame cut in five papers around a small worried face, or what is left when the flame lives in a lantern, in ink, in ice.
import { blob, inner, fur, tube, S, G, ink, dot, pal, eye, horn, line, star, rnd } from './_critter.mjs';
const FLAME = [[78, 158], [38, 140], [22, 104], [32, 70], [28, 40, 1], [52, 56], [62, 34], [60, 4, 1], [88, 28], [102, 56], [118, 36, 1], [124, 66], [138, 100], [122, 140]];
const at = (p, k, dy = 0) => p.map(([x, y, s]) => [80 + (x - 80) * k, 122 + (y - 122) * k + dy, s]);
const drop = (x, y, r, col) => S(`M${x} ${y - r * 2}C${x + r * 0.4} ${y - r} ${x + r} ${y - r * 0.4} ${x + r} ${y + r * 0.2}A${r} ${r} 0 0 1 ${x - r} ${y + r * 0.2}C${x - r} ${y - r * 0.4} ${x - r * 0.4} ${y - r} ${x} ${y - r * 2}Z`, col);
const bolt = (x, y, k, a, col) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${k})" d="M4 -14L-9 3L-1 3L-5 15L10 -3L2 -3Z" fill="${col}"/>`;
const flake = (x, y, r, col) => G([0, 60, 120].map((a) => `<g transform="translate(${x} ${y}) rotate(${a})">${ink(`M0 ${-r}V${r}M${-r * 0.3} ${-r * 0.8}L0 ${-r * 0.5}L${r * 0.3} ${-r * 0.8}M${-r * 0.3} ${r * 0.8}L0 ${r * 0.5}L${r * 0.3} ${r * 0.8}`, col, r * 0.26)}</g>`).join(''));
export default {
  id: 'wisp', w: 170, h: 212, ground: 204,
  parts: (c, id) => {
    const K = { lanternwisp: 'lantern', lampwisp: 'lamp', stolenlamp: 'stolen', voidwisp: 'void', frostwisp: 'frost', inkwisp: 'ink', tombwisp: 'oath', oilwisp: 'oil', sparkwisp: 'spark', emberwisp: 'ember' }[id] ?? 'wisp';
    const T = c.tint, darkish = K === 'void' || K === 'ink', caged = K === 'lantern' || K === 'lamp' || K === 'stolen';
    const F = darkish ? [c.t(-0.35), c.t(0.02), c.t(0.2), K === 'void' ? '#a05af0' : '#8a94c0', K === 'void' ? '#1a1028' : '#e8ecf8'] : [c.t(-0.32), T, c.t(0.32), c.t(0.6), '#fff8e8'];
    const face = (x, y, k = 1, line2 = '#4a2a4a') => { const e = (dx, r) => (K === 'void' ? `<path d="M${x + dx - r} ${y - 5 * k}Q${x + dx} ${y - 12 * k} ${x + dx + r} ${y - 2 * k}Q${x + dx} ${y + 9 * k} ${x + dx - r} ${y - 5 * k}Z" fill="#f0c8ff"/>` : K !== 'wisp' && K !== 'lamp' ? G(S(`M${x + dx - r * 1.25} ${y + (dx < 0 ? -r * 1.35 : -r * 0.1)}Q${x + dx + (dx < 0 ? r : -r) * 0.6} ${y - r * 1.1} ${x + dx + r * 1.25} ${y + (dx < 0 ? -r * 0.1 : -r * 1.35)}Q${x + dx + r * 1.1} ${y + r * 1.5} ${x + dx} ${y + r * 1.5}Q${x + dx - r * 1.1} ${y + r * 1.5} ${x + dx - r * 1.25} ${y + (dx < 0 ? -r * 1.35 : -r * 0.1)}Z`, '#231630') + dot(x + dx + r * 0.3, y + r * 0.1, r * 0.34, '#fff8e8')) : G(dot(x + dx, y, r, '#231630', r * 1.35) + dot(x + dx + r * 0.35, y - r * 0.55, r * 0.34, '#fff8e8'))); return e(-12 * k, 6.4 * k) + e(12 * k, 5.6 * k) + (K === 'wisp' || K === 'lamp' ? S(`M${x - 5 * k} ${y + 13 * k}Q${x + 2 * k} ${y + 9 * k} ${x + 8 * k} ${y + 13 * k}Q${x + 2 * k} ${y + 24 * k} ${x - 5 * k} ${y + 13 * k}Z`, line2) : S('M' + [[-14, 11], [-7, 16], [-4, 13], [1, 18], [5, 13], [9, 16], [16, 9], [11, 21], [6, 19], [2, 25], [-3, 20], [-8, 23]].map(([u, v]) => `${x + u * k} ${y + v * k}`).join('L') + 'Z', K === 'void' ? '#f0c8ff' : line2)); };
    const mote = (seed, col, n = 7) => { const r = rnd(seed); return Array.from({ length: n }, () => { const a = r() * 6.28, q = 62 + r() * 14; return [80 + Math.cos(a) * q, 104 + Math.sin(a) * q * 1.05, 2.4 + r() * 3.4]; }).map(([x, y, w], i) => K === 'frost' ? flake(x, y, w * 1.7, col) : K === 'spark' ? bolt(x, y, w * 0.22, i * 50, col) : K === 'ink' || K === 'oil' ? drop(x, y, w, col) : K === 'oath' ? star(x, y, w * 1.8, w * 0.6, 4, col) : S(`M${x} ${y - w * 2}Q${x + w * 1.6} ${y} ${x} ${y + w * 1.5}Q${x - w * 1.6} ${y} ${x} ${y - w * 2}Z`, col)).join(''); };
    const motes = { name: 'motes', z: 0.12, pivot: [80, 110], anim: 'float', glow: K === 'oil' || K === 'ink' ? 0 : 0.9, svg: mote(id.length * 31 + 3, K === 'oil' ? '#3a2a3a' : F[3]) };
    if (caged) {
      // the flame has moved into a lantern, and carries it about
      const iron = K === 'stolen' ? '#a8762c' : K === 'lamp' ? '#4a5a4e' : '#4a3a48', il = c.mix(iron, '#fff2d0', 0.3), id2 = c.mix(iron, '#1c1030', 0.45), fl = at(FLAME, 0.5, 8);
      const arm = (s) => S(tube([[80 + s * 44, 118, 5], [80 + s * 62, 134, 4.5], [80 + s * 66, 116, 4]]), F[0]) + S(tube([[80 + s * 66, 118, 5], [80 + s * 70, 104, 3]]), F[1]) + S(tube([[80 + s * 66, 118, 4.4], [80 + s * 78, 112, 2.6]]), F[1]);
      return [
        { name: 'tail', z: -0.1, pivot: [80, 160], anim: 'tail', glow: 0.8, svg: S(blob([[62, 158], [98, 158], [104, 174], [92, 186], [70, 204, 1], [72, 188], [58, 174]]), F[0]) + S(blob([[68, 158], [92, 158], [95, 171], [86, 182], [74, 194, 1], [75, 182], [65, 172]]), F[2]) },
        { name: 'arms', z: -0.06, pivot: [80, 120], anim: 'sway', glow: 0.5, svg: arm(-1) + arm(1) },
        { name: 'glass', z: -0.02, pivot: [80, 110], glow: 0.55, svg: S('M44 64L116 64L126 154L34 154Z', c.mix(F[2], '#fff2d0', 0.3)) },
        { name: 'flame', z: 0.03, pivot: [80, 152], anim: 'flicker', glow: 1, svg: [1.06, 0.84, 0.62].map((k, i) => S(blob(fl.map(([x, y, s]) => [80 + (x - 80) * k, 146 + (y - 146) * k, s])), [F[1], F[2], F[4]][i])).join('') },
        { name: 'face', z: 0.06, pivot: [80, 120], anim: 'look', parent: 'flame', svg: face(81, 118, 0.86) },
        { name: 'cage', z: 0.1, pivot: [80, 20], svg: G(`<circle cx="80" cy="22" r="13" fill="none" stroke="${iron}" stroke-width="6"/>`) + S('M38 66C42 50 62 46 68 34L92 34C98 46 118 50 122 66Z', id2) + S('M50 60C56 50 70 46 74 38L88 38C92 46 104 50 110 60Z', iron) + S('M34 62L126 62L130 72L30 72Z', iron) + S('M44 70L50 70L42 154L34 154Z', iron) + S('M110 70L116 70L126 154L118 154Z', iron) + (K === 'lamp' ? G(ink('M66 72Q58 112 62 152M94 72Q102 112 98 152', il, 3)) : '') + S('M28 150L132 150L126 166L34 166Z', id2) + S('M36 153L124 153L121 160L39 160Z', il) +
          (K === 'stolen' ? G(S('M68 52L92 52L88 60L72 60Z', '#ffe9a8') + star(80, 156, 8, 4, 8, '#c8503c')) + G(ink('M96 28q16 4 18 18', '#e8dcc4', 1.8) + `<g transform="translate(116 48) rotate(14)">${S('M-9 0L9 0L9 20L0 26L-9 20Z', '#f0e6cc')}${ink('M-5 8h10M-5 13h10M-5 18h6', '#8a6a5a', 1.6)}</g>`) : K === 'lantern' ? G(dot(50, 67, 2.4, il) + dot(80, 67, 2.4, il) + dot(110, 67, 2.4, il) + S('M74 46h12l-6 10Z', F[3])) : G(ink('M104 38q22 4 16 22M112 44q10 -6 14 -2', '#5f9a48', 3) + S('M118 58q-10 4 -8 14q10 -2 8 -14Z', '#7ab85a'))) },
        motes,
      ];
    }
    const cut = (k, dy, seed) => (K === 'frost' ? line(at(FLAME, k, dy).map(([x, y]) => [x, y])) : K === 'spark' ? fur(at(FLAME, k * 0.92, dy), { step: 17, len: 17 * k, lean: [0, -0.4], seed }) : K === 'ember' ? fur(at(FLAME, k * 0.88, dy), { step: 20, len: 13 * k, lean: [0, -1.1], where: (x, y, nx, ny) => ny < 0.6, seed }) : blob(at(FLAME, k, dy)));
    const drip = (col, y0, seed) => { const r = rnd(seed); return G([44, 60, 76, 94, 110].map((x) => S(tube([[x, y0 - 14, 6], [x + (r() - 0.5) * 3, y0 + 6 + r() * 26, 4.4]]), col)).join('')); };
    const tail = K === 'oil' || K === 'ink' ? drip(F[0], 156, 5) : S(blob([[56, 146], [106, 146], [110, 166], [94, 180], [66, 206, 1], [74, 182], [54, 168]]), F[0]) + S(blob([[64, 146], [98, 146], [100, 162], [88, 174], [72, 192, 1], [78, 174], [62, 162]]), F[2]);
    const parts = [
      { name: 'tail', z: -0.12, pivot: [80, 150], anim: 'tail', glow: darkish ? 0.2 : 0.7, svg: tail },
      { name: 'outer', z: -0.06, pivot: [80, 160], anim: 'flicker', glow: darkish ? 0.15 : 0.7, svg: S(cut(1, 0, 3), F[0]) + S(cut(0.87, 4, 5), F[1]) },
      { name: 'inner', z: 0, pivot: [80, 156], anim: 'squash', glow: darkish ? 0.35 : 0.95, svg: S(cut(0.71, 8, 7), F[2]) + S(cut(0.54, 11, 9), F[3]) + S(K === 'frost' ? line(at(FLAME, 0.37, 15)) : blob(at(FLAME, 0.37, 15)), F[4]) },
      { name: 'face', z: 0.06, pivot: [82, 118], anim: 'look', parent: 'inner', svg: (K === 'ink' || K === 'oil' ? '' : '') + face(82, 116, 1.05) },
      motes,
    ];
    if (K === 'void') parts.splice(1, 0, { name: 'ring', z: 0.03, pivot: [80, 118], anim: 'sway', glow: 0.9, svg: `<ellipse transform="rotate(-10 80 154)" cx="80" cy="154" rx="72" ry="13" fill="none" stroke="#a05af0" stroke-width="5"/>` });
    if (K === 'ink') parts.push({ name: 'pages', z: 0.1, pivot: [80, 110], anim: 'float', svg: [[26, 146, -24], [136, 74, 18], [130, 158, 30]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${S('M-12 -15L8 -15L13 -9L12 15L-12 14Z', '#f0e6cc')}${ink('M-7 -7h12M-7 -1h14M-7 5h9', '#5a4a6a', 1.8)}</g>`).join('') });
    if (K === 'oath') parts.push({ name: 'oath', z: 0.09, pivot: [80, 160], anim: 'sway', svg: G(ink('M40 160Q80 182 122 158', '#c98a30', 4)) + G(`<circle cx="80" cy="180" r="10" fill="none" stroke="#e8b04a" stroke-width="5"/>` + S('M80 160l7 7l-7 7l-7 -7Z', '#c0405a')) });
    if (K === 'oil') parts[1].svg += S(blob([[60, 60], [66, 40], [70, 58], [66, 84], [58, 80]]), F[2]);
    return parts;
  },
};
