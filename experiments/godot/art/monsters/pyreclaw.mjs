// Pyreclaw: a caldera beast, half drake and half furnace. Cooled crust on top, fire showing through every cut.
import { S, P, G, el, stack, tube, band, spines, flame, claw, smooth, slyEye, line, at, place, T, crystal, scales } from './_shears.mjs';
export default {
  id: 'pyreclaw', w: 512, h: 390, ground: 378,
  parts: (c) => {
    const hot = '#ffb03a', gold = '#ffd98a', ember = '#ff6a2a', crust = c.mix(c.t(-0.62), '#33203a', 0.55), crust2 = c.mix(c.t(-0.42), '#4a2a3a', 0.4);
    const neck = [[262, 196, 50], [296, 160, 39], [318, 122, 32], [330, 92, 28]];
    const body = [[118, 236, 46], [168, 214, 60], [226, 204, 64], [274, 202, 54]];
    const tail = [[112, 240, 38], [66, 276, 28], [22, 292, 20], [-14, 276, 14], [-26, 240, 10], [-14, 212, 5]];
    // bat wing: fingers from the wrist, scalloped skin between them, glowing at the hem
    const wing = (root, wrist, tips, dk) => {
      const out = [root, wrist]; const hem = [];
      tips.forEach((t, i) => { hem.push([t[0], t[1], 1]); if (i < tips.length - 1) { const n = tips[i + 1]; hem.push([(t[0] + n[0]) / 2 * 0.84 + wrist[0] * 0.16, (t[1] + n[1]) / 2 * 0.84 + wrist[1] * 0.16]); } });
      const skin = (k) => smooth([[root[0], root[1], 1], [wrist[0], wrist[1], 1], ...hem.map(([x, y, q]) => [x + (wrist[0] - x) * k, y + (wrist[1] - y) * k, q]), [root[0] - 8 * (1 - k), root[1] + 34 * (1 - k), 1]]);
      return P(skin(0), c.mix(ember, '#3a1a3a', dk + 0.12)) + P(skin(0.07), c.mix(c.t(-0.05), '#2a1638', dk)) + P(skin(0.2), c.mix(c.t(-0.24), '#2a1638', dk + 0.05))
        + tips.slice(0, -1).map((t) => P(tube([[wrist[0], wrist[1], 7], [(wrist[0] + t[0]) / 2 + (t[1] - wrist[1]) * 0.05, (wrist[1] + t[1]) / 2 - (t[0] - wrist[0]) * 0.05, 5], [t[0], t[1], 2]]), c.mix(crust2, '#2a1638', dk))).join('')
        + P(tube([[root[0], root[1], 16], [(root[0] + wrist[0]) / 2 + 4, (root[1] + wrist[1]) / 2 + 8, 11], [wrist[0], wrist[1], 9]]), c.mix(crust, '#2a1638', dk)) + claw(wrist[0], wrist[1] - 4, -70, 26, 12, 0.3, '#e8cfa0');
    };
    const leg = (up, lo, x, y, dk) => S(up, c.mix(crust, '#241432', dk)) + S(up.map(([a, b]) => { const mx = up.reduce((q, p) => q + p[0], 0) / up.length, my = up.reduce((q, p) => q + p[1], 0) / up.length; return [mx + (a - mx) * 0.7 - 3, my + (b - my) * 0.7 - 5]; }), c.mix(crust2, '#241432', dk))
      + stack(lo, [[c.mix(crust, '#241432', dk), 1], [c.mix(ember, '#3a1a3a', dk * 0.8 + 0.1), 0.72, 0, 0]]) + [0.22, 0.4, 0.58, 0.76].map((t) => P(band(lo, -0.92, 0.92, t, t + 0.12), c.mix(crust2, '#241432', dk))).join('')
      + S([[x - 26, y], [x - 24, y - 17], [x - 4, y - 26], [x + 22, y - 20], [x + 36, y - 6], [x + 30, y + 1]], c.mix(crust2, '#241432', dk))
      + [-8, 10, 28].map((d) => claw(x + d, y - 8, 22, 24, 13, 0.35, c.mix(hot, '#5a2a3a', dk * 0.7))).join('');
    const plates = (sp, t0, t1, n, len, w) => spines(sp, t0, t1, n, len.map((v) => v * 1.25), w.map((v) => v * 1.2), ember, { lean: -0.7, sink: 0.7 }) + spines(sp, t0, t1, n, len, w, (k, i) => (i % 2 ? crust : crust2), { lean: -0.7, sink: 0.6 });
    return place([
      { name: 'farwing', z: -0.24, pivot: [250, 170], anim: 'flap', svg: wing([250, 176], [324, 40], [[392, 26], [434, 92], [424, 150], [372, 196], [300, 210]], 0.42) },
      { name: 'tail', z: -0.16, pivot: [120, 240], anim: 'tail', svg: plates(tail, 0.12, 0.8, 8, [34, 12], [15, 6]) + stack(tail, [[crust, 1], [c.t(-0.25), 0.72, 1, -2]]) + P(band(tail, 0.1, 0.8, 0.03, 0.9), ember) + G([0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82].map((t) => P(band(tail, 0.05, 0.9, t, t + 0.022), crust))) },
      { name: 'tailfire', z: -0.12, pivot: [-14, 214], anim: 'flicker', parent: 'tail', glow: 1, svg: P(flame(-14, 222, 44, 66, 3, 0.12), ember) + P(flame(-14, 222, 28, 44, 4, 0.1), hot) + P(flame(-14, 222, 14, 24, 5, 0.08), gold) },
      { name: 'farlegs', z: -0.1, pivot: [200, 260], anim: '', svg: leg([[136, 236], [170, 226], [192, 252], [184, 288], [156, 296], [136, 272]], [[166, 276, 19], [150, 312, 14], [162, 354, 13]], 166, 372, 0.5)
        + leg([[266, 210], [300, 206], [318, 232], [312, 268], [288, 276], [268, 250]], [[298, 256, 18], [316, 300, 13], [310, 352, 13]], 316, 372, 0.5) },
      { name: 'body', z: 0, pivot: [190, 372], anim: 'breathe', svg:
        plates([...body, neck[2], neck[3]], 0.04, 0.98, 11, [28, 44, 34, 24], [16, 20, 16, 12])
        + stack(body, [[crust, 1]]) + P(tube(neck), crust)
        + P(band([...body.slice(0, 3), ...neck.slice(0, 3)], 0.12, 0.93, 0.08, 1), ember) + P(band([...body.slice(0, 3), ...neck.slice(0, 3)], 0.3, 0.9, 0.1, 1), hot)
        + [0.13, 0.215, 0.3, 0.385, 0.47, 0.555, 0.64, 0.72, 0.8, 0.88, 0.95].map((t, i) => P(band([...body.slice(0, 3), ...neck.slice(0, 3)], 0.08, 1.02, t, t + 0.05), i % 2 ? crust2 : c.t(-0.3))).join('')
        + stack(body.map(([x, y, r]) => [x, y - r * 0.3, r * 0.66]), [[c.t(-0.34), 1], [c.t(-0.14), 0.7, -3, -6]]) + stack(neck.map(([x, y, r]) => [x - r * 0.34, y - r * 0.05, r * 0.6]), [[c.t(-0.34), 1], [c.t(-0.14), 0.66, -2, -2]]) },
      { name: 'cracks', z: 0.13, pivot: [190, 372], anim: 'flicker', parent: 'body', glow: 0.9, svg:
        P('M98 222L112 236L108 246L126 254L122 268L134 280L116 270L114 258L98 250L104 238Z', hot) + P('M126 226L138 238L134 246L146 258L140 260L126 248L130 238Z', hot) + P('M238 214L250 226L246 236L262 244L258 258L244 246L238 238L242 228Z', hot) },
      { name: 'nearlegs', z: 0.08, pivot: [190, 372], anim: '', svg: leg([[84, 232], [112, 208], [148, 222], [158, 264], [138, 300], [104, 298], [82, 268]], [[116, 284, 24], [94, 318, 16], [104, 356, 15]], 106, 374, 0) },
      { name: 'arm', z: 0.12, pivot: [252, 232], anim: 'arm', svg: S([[222, 210], [252, 194], [282, 214], [286, 254], [266, 284], [236, 278], [218, 248]], crust) + S([[230, 214], [252, 202], [272, 218], [276, 250], [260, 270], [240, 264], [228, 244]], crust2)
        + stack([[258, 264, 21], [296, 300, 16], [342, 290, 14]], [[crust, 1], [ember, 0.72]]) + [0.3, 0.46, 0.62, 0.78].map((t) => P(band([[258, 264, 21], [296, 300, 16], [342, 290, 14]], -0.92, 0.92, t, t + 0.1), crust2)).join('')
        + [[352, 276, -38, 34], [364, 286, -8, 38], [362, 298, 22, 36], [350, 304, 62, 28]].map(([x, y, a, l]) => claw(x, y, a, l, 15, 0.3, hot)).join('') + S([[328, 280], [346, 268], [366, 276], [372, 292], [360, 308], [338, 308]], crust2) + S([[336, 282], [348, 275], [360, 282], [362, 294], [348, 300]], c.t(-0.2)) },
      { name: 'head', z: 0.14, pivot: [326, 104], anim: 'look', parent: 'body', svg:
        [[304, 82, 196, 78, -0.32], [312, 66, 212, 66, -0.3]].map(([x, y, a, l, b]) => claw(x, y, a, l, 24, b, '#8a5a4a') + claw(x - 1, y - 2, a, l * 0.9, 13, b, '#d8a878')).join('')
        + spines([[296, 122, 8], [306, 136, 8], [322, 142, 8]], 0, 1, 3, [30, 22], [9, 8], crust2, { side: 1, lean: -0.6 })
        + [[362, 108, 15], [376, 106, 19], [391, 105, 15], [404, 103, 20]].map(([x, y, l]) => claw(x, y, 90, l, 9, 0.08)).join('')
        + S([[298, 102], [302, 72], [326, 52], [354, 56], [376, 74], [412, 82], [424, 96, 1], [416, 110], [384, 112], [354, 118], [340, 136], [312, 132]], crust)
        + S([[304, 96], [312, 72], [330, 60], [352, 64], [372, 82], [404, 90], [410, 98], [380, 101], [350, 106], [332, 122], [312, 118]], c.t(-0.2))
        + S([[316, 74], [332, 64], [352, 68], [368, 84], [350, 82], [332, 80]], c.t(0.08))
        + S([[394, 80], [406, 72], [420, 82], [416, 92], [402, 92]], crust2) + G(el(410, 84, 4, 2.6, '#ffb03a', 20), P(band([[354, 88, 6], [376, 94, 5], [398, 98, 3]], -0.3, 0.3), crust))
        + G(slyEye(343, 88, 14, 10, '#ffd27a', { rot: 16, inner: '#ff8a3a' })) + S([[322, 76, 1], [342, 72], [366, 90, 1], [344, 81]], crust) },
      { name: 'jaw', z: 0.11, pivot: [340, 118], anim: 'jaw', parent: 'head', svg: S([[326, 112], [360, 118], [392, 132], [404, 146, 1], [380, 152], [348, 146], [326, 134]], crust) + S([[340, 118], [366, 124], [392, 138], [378, 142], [352, 136]], ember) + S([[336, 126], [360, 134], [388, 146], [364, 146], [342, 138]], crust2) + [[372, 130, 11], [386, 138, 12]].map(([x, y, l]) => claw(x, y, -84, l, 8, 0.1)).join('') },
      { name: 'breath', z: 0.09, pivot: [352, 116], anim: 'flicker', parent: 'head', glow: 1, svg: T(P(flame(372, 128, 30, 62, 7), ember) + P(flame(372, 128, 18, 42, 9), hot) + P(flame(372, 128, 9, 24, 9), gold), 'rotate(98 372 122)') },
      { name: 'nearwing', z: 0.22, pivot: [206, 176], anim: 'flap', svg: wing([214, 184], [152, 44], [[84, 14], [24, 70], [18, 136], [60, 186], [150, 204]], 0) },
    ], 56, 0);
  },
};
