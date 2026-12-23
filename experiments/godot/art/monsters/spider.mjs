// A tunnel spider in 3/4 view: eight knuckled legs, a patterned back, and a cluster of patient eyes.
import { S, P, G, el, poly, stack, tube, band, spines, claw, smooth, line, at, place, T, crystal, pol, leaf, rnd, icicles } from './_shears.mjs';
export default {
  id: 'spider', w: 280, h: 210, ground: 200,
  parts: (c, id) => {
    const is = (...a) => a.includes(id), eyeC = { deepspider: '#ff5a6a', icespider: '#6a4fd0', thornspider: '#ffe08a', wellcrawler: '#a8f0e0', shardspider: '#ffb0e8' }[id] ?? '#ffb03a';
    const dark = c.t(-0.55);
    const leg = (a, k, d) => stack(a, [[c.t(k - 0.25), 1], [c.t(k + 0.05), 0.55, -1, -1]]) + G([0.33, 0.5, 0.82].map((t) => P(band(a, -1, 1, t, t + 0.05), c.t(k + 0.3)))) + (is('thornspider') ? spines(a, 0.2, 0.75, 4, [9], [3], '#e8d8a0', { side: d, lean: 0.1 }) : '') + (is('icespider', 'shardspider') ? '' : spines(a, 0.15, 0.85, 6, [5], [1.6], dark, { side: d, lean: 0.4 }));
    const L = (x, y, kx, ky, fx, fy, r = 7) => [[x, y, r], [(x + kx) / 2 - (ky - y) * 0.08, (y + ky) / 2, r * 0.9], [kx, ky, r], [(kx + fx) / 2 + (fx - kx) * 0.16, (ky + fy) / 2, r * 0.62], [fx, fy, 1.4]];
    const ab = [[24, 92], [36, 56], [70, 34], [106, 42], [128, 74], [126, 110], [100, 134], [62, 134], [34, 118]];
    const ins = (f, dx, dy) => ab.map(([x, y]) => [76 + (x - 76) * f + dx, 86 + (y - 86) * f + dy]);
    let mark;
    if (is('deepspider')) mark = P('M60 62L90 62L78 82L92 104L58 104L72 82Z', '#d83a4a') + P('M66 65L84 65L75 78Z', '#ff8a7a');
    else if (is('icespider')) mark = [[52, 78, 236, 34, 16], [74, 62, 262, 38, 18], [98, 72, 292, 32, 15]].map(([x, y, a, l, w]) => crystal(x, y, a, l, w, c.t(-0.3), c.t(0.15), '#fff8e8')).join('') + G([0, 60, 120].map((a) => { const p = pol(74, 98, a, 17), q = pol(74, 98, a + 180, 17); return line([[...p, 1], [...q, 1]], '#fff8e8', 3); }));
    else if (is('shardspider')) mark = [[46, 86, 220, 36, 17], [58, 66, 244, 44, 19], [84, 56, 272, 46, 20], [106, 72, 304, 34, 16]].map(([x, y, a, l, w], i) => crystal(x, y, a, l, w, ['#6a3aa0', '#3a6aa8'][i % 2], ['#a87ae0', '#7ab8e0'][i % 2], '#fbe8ff')).join('');
    else if (is('thornspider')) mark = [[50, 70, 228], [70, 52, 256], [96, 56, 286], [114, 78, 318], [40, 96, 200], [76, 78, 250]].map(([x, y, a]) => claw(x, y, a, 26, 12, 0.15, '#e8d8a0')).join('') + leaf(60, 100, 30, 30, 16, '#8fca5a', '#2f4a22') + leaf(88, 98, -20, 28, 15, '#6fae4a', '#2f4a22');
    else if (is('wellcrawler')) mark = [[54, 76, 9], [78, 64, 11], [100, 80, 8], [68, 100, 10], [94, 104, 7]].map(([x, y, r]) => G(el(x, y, r, r, '#9af0e0'), el(x - r * 0.25, y - r * 0.3, r * 0.35, r * 0.25, '#fff8e8'))).join('');
    else mark = S([[74, 48, 1], [84, 64], [76, 78, 1], [66, 64]], c.t(0.5)) + S([[56, 78, 1], [76, 88], [96, 78, 1], [88, 96], [76, 100], [64, 96]], c.t(0.5)) + S([[60, 102, 1], [76, 110], [92, 102, 1], [84, 118], [76, 122], [68, 118]], c.t(0.5));
    return [
      { name: 'farlegs2', z: -0.2, pivot: [150, 110], anim: 'sway', svg: leg(L(134, 104, 66, 30, 6, 176, 6), -0.42, 1) + leg(L(146, 98, 112, 16, 74, 172, 6), -0.42, 1) },
      { name: 'farlegs1', z: -0.16, pivot: [170, 104], anim: 'sway', svg: leg(L(176, 100, 226, 28, 270, 170, 6), -0.42, -1) + leg(L(166, 98, 192, 22, 214, 176, 6), -0.42, -1) },
      { name: 'abdomen', z: -0.05, pivot: [130, 104], anim: 'breathe', svg: S(ab, c.t(-0.42)) + S(ins(0.88, -1, -2), c.t(-0.14)) + S(ins(0.66, -4, -7), c.t(0.08)) + T(mark, 'translate(-10 -8)') },
      { name: 'body', z: 0.02, pivot: [160, 120], anim: '', svg: S([[116, 100], [128, 78], [158, 72], [182, 86], [184, 112], [164, 130], [134, 128]], c.t(-0.3)) + S([[126, 98], [136, 82], [158, 78], [174, 90], [174, 106], [158, 118], [138, 116]], c.t(0.02)) + S([[136, 92], [146, 84], [160, 84], [152, 96], [142, 102]], c.t(0.28)) },
      { name: 'legs2', z: 0.08, pivot: [140, 116], anim: 'sway', svg: leg(L(138, 114, 92, 84, 40, 198, 8), 0, 1) + leg(L(150, 120, 132, 78, 112, 200, 8), 0.04, 1) },
      { name: 'legs1', z: 0.12, pivot: [170, 114], anim: 'arm', svg: leg(L(162, 120, 178, 74, 170, 200, 8), 0.02, -1) + leg(L(172, 112, 222, 62, 254, 194, 8), 0.06, -1) },
      { name: 'head', z: 0.16, pivot: [178, 108], anim: 'look', parent: 'body', svg: S([[168, 104], [176, 84], [198, 80], [218, 92], [222, 110], [208, 126], [184, 126]], c.t(-0.2)) + S([[174, 102], [182, 89], [198, 86], [211, 95], [213, 108], [202, 116], [184, 116]], c.t(0.14)) },
      { name: 'eyes', z: 0.18, pivot: [198, 100], anim: 'flicker', parent: 'head', glow: 0.8, svg: [[190, 101, 8], [208, 103, 7.4], [180, 95, 4], [196, 89, 4.4], [209, 91, 3.6]].map(([x, y, r]) => G(el(x, y, r + 1.8, r + 1.8, '#231630'), el(x, y, r, r, eyeC), el(x + r * 0.2, y + r * 0.1, r * 0.4, r * 0.6, '#231630'), el(x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.28, '#fff8e8'))).join('') },
      { name: 'fangs', z: 0.15, pivot: [200, 118], anim: 'jaw', parent: 'head', svg: S([[186, 116], [198, 114], [202, 126], [194, 134], [186, 128]], c.t(-0.4)) + S([[204, 116], [216, 112], [220, 122], [212, 132], [205, 128]], c.t(-0.4)) + claw(195, 128, 84, 24, 10, -0.2) + claw(212, 126, 88, 24, 10, 0.2) },
    ];
  },
};
