// Harpies: a feathered woman of the cliffs with her wings thrown up, and her cousins the crow, the gull and the glass vulture.
import { blob, inner, fur, tube, S, G, ink, dot, pal, eye, horn, line, shift, wrap } from './_critter.mjs';
const f = (v) => v.toFixed(1);
const feather = (x, y, a, l, w, col, rib, K) => { const r = a / 57.3, X = Math.cos(r), Y = Math.sin(r), p = (u, v) => `${f(x + X * u - Y * v)} ${f(y + Y * u + X * v)}`; return G(S(K === 'glass' ? `M${p(0, -w * 0.5)}L${p(l * 0.5, -w * 0.9)}L${p(l, 0)}L${p(l * 0.65, w * 0.8)}L${p(0, w * 0.5)}Z` : `M${p(0, -w * 0.4)}C${p(l * 0.35, -w)} ${p(l * 0.85, -w)} ${p(l, 0)}C${p(l * 0.8, w * 0.75)} ${p(l * 0.3, w * 0.8)} ${p(0, w * 0.4)}Z`, col) + (rib ? ink(`M${p(l * 0.1, 0)}L${p(l * 0.86, 0)}`, rib, 1.3) : '')); };
/** a raised wing to the left of its shoulder at 0,0 */
const wing = (P, tip, K) => {
  const n = 9, out = []; const wrist = [-44, -64];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), x = wrist[0] * (1 - t) - 4 * t, y = wrist[1] * (1 - t) + 6 * t, a = -118 - t * 118, l = 74 - t * 26 + Math.sin(t * 3.1) * 12; out.push(feather(x, y, a, l, 10.5, t < 0.62 && tip ? tip : P[i % 2 ? 0 : 1], P[i % 2 ? 1 : 0], K)); }
  const mid = []; for (let i = 0; i < 7; i++) { const t = i / 6, x = wrist[0] * (1 - t) + 2 * t, y = wrist[1] * (1 - t) + 4 * t; mid.push(feather(x + 2, y + 2, -124 - t * 100, 42 - t * 8, 8.5, P[2], P[1], K)); }
  const top = []; for (let i = 0; i < 5; i++) { const t = i / 4, x = wrist[0] * (1 - t) + 4 * t, y = wrist[1] * (1 - t) + 2 * t; top.push(feather(x + 4, y + 3, -130 - t * 80, 23, 7, P[3], null, K)); }
  return out.join('') + mid.join('') + top.join('') + S(tube([[2, 0, 9], [-22, -36, 7], [-46, -70, 5.5]]), P[2]) + S(horn(-46, -70, -40, -90, 8, 3), '#f2e2c0');
};
const HEADO = { harpy: 'harpy', ashwing: 'ash', carrioncrow: 'crow', siren: 'siren', gullharpy: 'gull', glassvulture: 'glass' };
export default {
  id: 'harpy', w: 238, h: 262, ground: 252,
  parts: (c, id) => {
    const P = pal(c), K = HEADO[id] ?? 'harpy', bird = K === 'crow' || K === 'glass';
    const skin = { harpy: '#eec39a', ash: '#b8a8a4', siren: '#bfe6d8', gull: '#f4d0b0' }[K] ?? '#c89a90', sk = c.mix(skin, '#5a2a50', 0.3), hair = { harpy: '#6a2a3a', ash: '#3a3038', siren: '#2a5a7a', gull: '#e8a04a' }[K] ?? P[0], hl = c.mix(hair, '#ffd9a0', 0.25);
    const tip = { gull: '#4a4658', ash: '#c8502c', siren: '#2f8a9a', harpy: '#7a2a40', glass: '#a89ad8' }[K], iris = { crow: '#ff5a4a', glass: '#bff0ff', ash: '#ff9a3c', siren: '#7af0d0', gull: '#ffd24a' }[K] ?? '#ffd24a';
    const legc = K === 'crow' ? '#5a5060' : K === 'siren' ? '#e0a05a' : '#d89a3c', ld = c.mix(legc, '#231630', 0.35), claw = '#3a2438';
    const W = [P[0], P[1], P[2], P[3]];
    const foot = (x, y, a, b) => S(tube([[x, y - 34, 6], [x - 6, y - 16, 4.6], [x, y, 4.6]]), a) + G([[18, 8], [10, 14], [-12, 8]].map(([dx, dy]) => S(tube([[x, y - 1, 4.4], [x + dx, y + dy, 3.4]], 4), a) + S(horn(x + dx, y + dy, x + dx * 1.5 + 2, y + dy + 8, 6.4, dx > 0 ? -2 : 2), claw)).join('') + dot(x, y, 5, b));
    const strand = (p, col) => S(tube(p), col);
    const body = [[92, 118], [102, 100], [126, 98], [140, 112], [142, 138], [130, 166], [112, 178], [96, 164], [88, 140]];
    let head;
    if (bird) {
      const cr = K === 'crow';
      head = S(fur([[88, 84], [92, 60], [112, 46], [134, 52], [144, 70], [138, 90], [118, 102], [98, 100]], { step: 9, len: cr ? 13 : 8, lean: [-0.7, 0.4], where: (x, y, nx) => (nx < 0.4 ? 1 : 0), seed: 5 }), cr ? P[0] : skin) + S(blob([[100, 82], [104, 64], [118, 56], [134, 60], [138, 74], [128, 88], [112, 92]]), cr ? P[2] : c.mix(skin, '#fff2d8', 0.3)) +
        S('M130 66C152 58 178 66 190 88C194 98 192 106 188 110C184 98 172 92 156 92C144 92 134 90 130 84Z', cr ? '#6a6070' : '#e0b060') + S('M134 70C152 64 172 72 184 90C168 82 150 82 134 80Z', cr ? '#8c8290' : '#f4d890') + G(dot(148, 74, 3, '#231630', 1.8)) + S('M134 90C146 96 160 97 170 96C162 104 146 106 132 98Z', cr ? '#4a4252' : '#b88a40') +
        eye(120, 72, 10, { iris, white: cr ? '#3a1a2a' : '#fff2c8', lid: cr ? P[0] : sk, cut: 0.34, tilt: 24, look: [0.2, 0.1], pr: 0.36 }) + (cr ? S(fur([[98, 58], [104, 44], [118, 40], [130, 50], [118, 54]], { step: 8, len: 15, lean: [-0.8, -0.2], where: (x, y, nx, ny) => ny < 0.2, seed: 8 }), P[1]) : [[104, 52, 92, 26], [114, 47, 108, 16], [125, 47, 128, 20]].map(([a, b, u, v]) => S(horn(a, b, u, v, 13), '#a8b4f0') + S(horn(a + 2, b, u, v, 5), '#e4ecff')).join('')) + (cr ? '' : S(fur([[86, 100], [104, 92], [126, 96], [138, 104], [124, 114], [100, 114]], { step: 9, len: 10, lean: [0, 0.3], seed: 4 }), P[4]));
    } else {
      const long = K === 'siren';
      head = (long ? strand([[104, 60, 14], [82, 88, 12], [84, 122, 10], [70, 152, 4]], hair) + strand([[108, 58, 11], [94, 90, 9], [94, 128, 7], [86, 160, 3]], hl) : S(fur([[92, 92], [84, 66], [100, 44], [128, 38], [148, 54], [144, 70], [118, 100]], { step: 12, len: 26, lean: [-0.9, -0.1], where: (x, y, nx) => (nx < 0.35 ? 1 : 0), seed: 3 }), hair) + S(fur([[98, 82], [96, 62], [108, 48], [130, 44], [142, 56], [120, 88]], { step: 12, len: 17, lean: [-0.9, 0], where: (x, y, nx) => (nx < 0.2 ? 1 : 0), seed: 12 }), hl)) +
        S(tube([[117, 90, 8], [116, 102, 9]]), sk) + S(fur([[94, 108], [106, 101], [126, 100], [138, 107], [126, 114], [106, 115]], { step: 9, len: 9, lean: [0, 0.4], where: (x, y, nx, ny) => (ny > -0.6 ? 1 : 0.5), seed: 4 }), P[4]) + S(blob([[104, 74], [108, 56], [126, 48], [142, 56], [146, 72], [139, 88], [126, 97], [111, 89]]), skin) +
        S(blob([[100, 72], [102, 54], [118, 42], [138, 44], [148, 58], [136, 57], [124, 54], [114, 62], [108, 76]]), hair) + S('M108 78L86 68L98 90L109 88Z', skin) +
        G(ink(K === 'siren' ? 'M112 65Q118 61 124 65M134 64Q139 61 144 64' : 'M111 62L125 67M147 61L136 67', hair, 2.8)) + eye(119, 72, 6.6, { ry: 6, iris, white: '#fff8e8', lid: sk, cut: 0.32, tilt: 14, look: [0.25, 0.05], pr: 0.4 }) + eye(139, 71, 5.4, { ry: 5.6, iris, white: '#fff8e8', lid: sk, cut: 0.32, tilt: -12, look: [0.2, 0.05], pr: 0.4 }) +
        G(ink('M131 73Q136 79 131 81', sk, 2)) + (K === 'siren' ? G(S('M123 86Q129 84 136 85Q135 93 129 93Q124 92 123 86Z', '#7a2a4a')) : G(S('M118 84Q130 88 141 82Q137 93 128 93Q121 92 118 84Z', '#5a1a30') + S(horn(123, 85, 124, 91, 4), '#fff8e8') + S(horn(136, 84.5, 135, 90, 4), '#fff8e8'))) +
        (K === 'siren' ? S('M104 48C96 38 100 26 110 22C108 32 114 36 122 32C122 22 130 16 138 20C134 28 138 34 146 32C150 40 146 48 138 50C126 42 114 42 104 48Z', '#f0a58a') + G(dot(122, 40, 4, '#fff8e8') + dot(110, 41, 2.6, '#fff8e8') + dot(134, 42, 2.6, '#fff8e8')) : K === 'gull' ? G(ink('M104 58Q122 40 146 54', '#c0405a', 5)) + S('M104 56L90 60L98 70Z', '#c0405a') : [feather(108, 52, -128, 30, 6, P[3], P[1]), feather(116, 47, -108, 32, 6, tip, P[1])].join(''));
    }
    return shift([
      { name: 'tail', z: -0.14, pivot: [104, 162], anim: 'tail', svg: [150, 134, 118, 104].map((a, i) => feather(104, 156, a, 66 - i * 4, 12, i % 2 ? P[0] : tip ?? P[1], P[2], K)).join('') },
      { name: 'wingfar', z: -0.1, pivot: [132, 114], anim: 'flap', svg: wrap(wing([P[0], P[0], P[1], P[2]], tip && c.mix(tip, '#231630', 0.3), K), 'translate(132 114) scale(-0.92 0.96)') },
      { name: 'legs', z: -0.04, pivot: [114, 170], anim: 'sway', svg: S(fur([[118, 158], [136, 154], [138, 172], [130, 190], [118, 182]], { step: 8, len: 8, lean: [0, 0.6], where: (x, y, nx, ny) => ny > 0, seed: 3 }), P[1]) + foot(132, 212, ld, ld) + S(fur([[92, 156], [116, 158], [118, 176], [106, 194], [94, 182]], { step: 8, len: 8, lean: [0, 0.6], where: (x, y, nx, ny) => ny > 0, seed: 5 }), P[2]) + foot(106, 214, legc, legc) },
      { name: 'body', z: 0, pivot: [114, 172], anim: 'breathe', svg: S(fur(body, { step: 11, len: 10, lean: [-0.3, 0.6], where: (x, y, nx, ny) => ny > -0.5, seed: 7 }), P[1]) + S(fur([[100, 112], [120, 104], [136, 116], [136, 138], [124, 160], [108, 160], [98, 138]], { step: 9, len: 8, lean: [0, 0.7], where: (x, y, nx, ny) => ny > -0.2, seed: 9 }), P[3]) + S(fur([[102, 106], [122, 100], [134, 110], [128, 126], [112, 128]], { step: 8, len: 8, lean: [0, 0.6], where: (x, y, nx, ny) => ny > 0, seed: 11 }), P[4]) },
      { name: 'head', z: 0.1, pivot: [118, 100], anim: 'look', parent: 'body', svg: head },
      { name: 'wing', z: 0.06, pivot: [100, 116], anim: 'flap', svg: wrap(wing(W, tip, K), 'translate(100 116)') },
    ], 1, 25);
  },
};
