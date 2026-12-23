// Thornhare: a big wary hare with a bramble growing through its fur; one enemy uses it, so it can be particular.
import { blob, inner, shift, fur, tube, S, G, ink, dot, pal, eye, horn, leaf, line, sample, rnd } from './_critter.mjs';
/** a bramble cane through points: thorns alternate, leaves in threes, berries */
function bramble(p, w, col, seed, { leaves = 3, berries = 2 } = {}) {
  const q = sample(p, false, 10), r = rnd(seed); let s = '';
  for (let i = 4; i < q.length - 2; i += 4) { const a = q[i - 1], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, sd = (i / 4) % 2 ? 1 : -1, nx = (-(b[1] - a[1]) / l) * sd, ny = ((b[0] - a[0]) / l) * sd; s += S(horn(q[i][0], q[i][1], q[i][0] + nx * (w + 7) + (b[0] - a[0]) * 0.5, q[i][1] + ny * (w + 7) + (b[1] - a[1]) * 0.5, 7), '#c9546a'); }
  s = G(s + ink(line(q, false), col, w));
  for (let i = 0; i < leaves; i++) { const k = q[Math.floor(((i + 0.6) / leaves) * (q.length - 1))], a = -90 + (r() - 0.5) * 160; s += G([-42, 42, 0].map((d) => leaf(0, 0, d ? 13 : 17, d ? 4.6 : 5.6, a + d, i % 2 ? '#5f9a48' : '#457c3e', '#2c5230')).join(''), `translate(${k[0].toFixed(1)} ${k[1].toFixed(1)})`); }
  for (let i = 0; i < berries; i++) { const k = q[Math.floor(((i + 0.25) / berries) * (q.length - 1))]; s += G([[0, 0], [5, -2], [2, -5], [-3, -4], [4, 3]].map(([x, y]) => dot(k[0] + x, k[1] + y + 4, 3.6, '#5c2a6a')).join('') + dot(k[0] + 1, k[1] + 1, 1.4, '#c89ad8')); }
  return s;
}
const BODY = [[34, 126], [48, 92], [84, 74], [118, 82], [142, 104], [146, 134], [130, 158], [92, 170], [52, 162]];
const HEAD = [[108, 84], [114, 60], [136, 48], [160, 54], [182, 72], [186, 86], [170, 98], [142, 104], [118, 100]];
export default {
  id: 'hare', w: 205, h: 215, ground: 202,
  parts: (c) => {
    const P = pal(c), cream = '#fbeed2', cane = '#6a3a3e';
    return shift([
      { name: 'tail', z: -0.1, pivot: [44, 128], anim: 'tail', svg: S(fur([[14, 118], [20, 100], [36, 96], [50, 108], [48, 128], [30, 134]], { step: 9, len: 10, seed: 4 }), P[4]) + S(fur([[22, 114], [30, 103], [42, 108], [42, 122], [30, 126]], { step: 8, len: 6, seed: 5 }), cream) },
      { name: 'earfar', z: -0.05, pivot: [146, 58], anim: 'sway', parent: 'head', svg: S('M138 60C134 34 146 10 172 -2C180 18 172 44 154 62Z', P[0]) + S('M146 54C144 36 152 20 168 9C170 24 164 40 153 54Z', c.mix(P[1], '#d8708a', 0.4)) },
      { name: 'body', z: 0, pivot: [92, 188], anim: 'breathe', svg: S(tube([[122, 140, 14], [140, 164, 9], [150, 184, 7], [160, 187, 6]]), P[0]) + S(fur(BODY, { step: 9, len: 12, lean: [-0.7, 0.2], where: (x, y, nx, ny) => (ny < 0.3 || x < 70 ? 1 : 0), seed: 2 }), P[1]) + S(fur(inner(BODY, 9, 2, -1), { step: 11, len: 9, lean: [-0.7, 0.2], where: (x, y, nx, ny) => ny < 0.2 && nx < 0.6, seed: 8 }), P[2]) + S(fur([[116, 98], [140, 106], [146, 126], [132, 150], [114, 140], [106, 118]], { step: 8, len: 10, lean: [-0.2, 0.7], seed: 3 }), cream) },
      { name: 'haunch', z: 0.08, pivot: [70, 176], svg: S(fur([[38, 150], [42, 120], [66, 104], [94, 114], [104, 142], [92, 168], [58, 176]], { step: 10, len: 9, lean: [-0.8, 0.2], where: (x, y, nx, ny) => ny < 0.1 || nx < -0.5, seed: 6 }), P[1]) + S(blob([[46, 148], [50, 126], [68, 113], [88, 122], [95, 144], [84, 162], [58, 166]]), P[3]) + S(tube([[50, 172, 13], [80, 181, 11], [114, 184, 8]]), P[2]) + G(ink('M108 180l10 1M106 186l11 1', P[0], 2) + dot(56, 170, 6, P[3], 4)) },
      { name: 'foreleg', z: 0.1, pivot: [126, 140], anim: 'arm', svg: S(tube([[122, 136, 15], [124, 162, 10], [130, 183, 8], [142, 186, 7]]), P[2]) + S(tube([[124, 136, 8], [126, 160, 5], [131, 178, 4]]), P[3]) + G(ink('M142 183l5 1M140 189l7 0', P[0], 1.8)) },
      { name: 'bramble', z: 0.12, pivot: [90, 130], anim: 'sway', parent: 'body', svg: bramble([[20, 150], [28, 108], [60, 90], [84, 116], [112, 112], [122, 92], [100, 76], [70, 74]], 5, cane, 3, { leaves: 6, berries: 3 }) + bramble([[84, 116], [70, 136], [92, 152], [120, 146]], 4, cane, 9, { leaves: 2, berries: 1 }) },
      { name: 'head', z: 0.16, pivot: [124, 92], anim: 'look', svg: S('M112 66C92 46 82 18 90 -6C112 6 132 32 136 56Z', P[1]) + S('M112 54C100 38 92 20 95 8C110 20 122 36 126 52Z', '#e09aa0') + S('M89 22L101 26L91 33Z', P[0]) + S(fur(HEAD, { step: 8, len: 9, lean: [-0.7, 0.3], where: (x, y, nx) => (nx < 0.1 ? 1 : 0), seed: 7 }), P[2]) + S(blob([[118, 78], [128, 60], [148, 56], [166, 68], [176, 80], [158, 84], [134, 92]]), P[3]) + S(fur([[136, 92], [156, 80], [180, 80], [184, 88], [168, 98], [146, 103]], { step: 7, len: 7, lean: [-0.8, 0.5], where: (x, y, nx, ny) => ny > 0 && nx < 0.5, seed: 5 }), cream) +
        G(S('M176 68Q186 66 188 74Q184 80 178 77Z', '#c9546a') + ink('M181 78Q180 88 168 89', P[0], 2.2)) + G(S('M164 90L172 90L171 101L165 100Z', '#fff8e8') + ink('M168 91L168 100', '#c9b088', 1)) + eye(150, 72, 10, { ry: 11.5, iris: '#c8403c', lid: P[1], cut: 0.32, tilt: 22, look: [0.2, 0.1], pr: 0.5 }) + G(ink('M168 86Q156 94 140 112M170 88Q162 98 156 114M166 84Q150 86 132 96', '#fff2d8', 1.5)) },
      { name: 'crown', z: 0.2, pivot: [130, 60], anim: 'sway', parent: 'head', svg: bramble([[106, 76], [114, 54], [136, 46], [160, 50], [170, 60]], 3.8, cane, 5, { leaves: 2, berries: 1 }) },
    ], 0, 10);
  },
};
