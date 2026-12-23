// A young wingless drake: long, low and quick, with a frill it opens when it means it.
import { S, P, G, el, stack, tube, band, spines, flame, claw, smooth, slyEye, line, at, place, T, puff, scales, pol, poly } from './_shears.mjs';
export default {
  id: 'drake', w: 296, h: 220, ground: 210,
  parts: (c, id) => {
    const soot = id === 'sootdrake', hot = soot ? '#b48cf0' : '#ff8a3a', hot2 = soot ? '#ecdcff' : '#ffd98a', bel = c.mix(c.t(0.5), '#ffd9a0', 0.3);
    const body = [[72, 144, 21], [104, 134, 28], [140, 130, 30], [168, 118, 24], [186, 92, 18], [200, 66, 16]];
    const tail = [[78, 146, 20], [46, 158, 14], [20, 150, 10], [10, 124, 7], [24, 104, 5], [38, 112, 2]];
    const paw = (x, y, k) => S([[x - 13, y], [x - 12, y - 9], [x, y - 14], [x + 14, y - 8], [x + 18, y]], c.t(k)) + [2, 10, 18].map((d) => claw(x + d, y - 4, 24, 12, 7, 0.3)).join('');
    const leg = (hip, sp, x, y, k) => S(hip, c.t(k - 0.16)) + S(hip.map(([a, b]) => { const mx = hip.reduce((q, p) => q + p[0], 0) / hip.length, my = hip.reduce((q, p) => q + p[1], 0) / hip.length; return [mx + (a - mx) * 0.7 - 2, my + (b - my) * 0.7 - 3]; }), c.t(k + 0.06)) + stack(sp, [[c.t(k - 0.12), 1], [c.t(k + 0.08), 0.6, -1, -1]]) + paw(x, y, k);
    const frill = (k0, k1, f, dx) => { const pts = [], n = 5; for (let i = 0; i <= n; i++) { const a = 138 + i * 27; pts.push([...pol(200 + dx, 62, a, 46 * f), 1]); if (i < n) pts.push(pol(200 + dx, 62, a + 13.5, 35 * f)); } return S([[206 + dx, 64, 1], ...pts], k0) + [0, 1, 2, 3, 4, 5].map((i) => { const e = pol(200 + dx, 62, 138 + i * 27, 43 * f); return P(tube([[202 + dx, 62, 3.4], [...e, 1]]), k1); }).join(''); };
    return place([
      { name: 'tail', z: -0.14, pivot: [78, 146], anim: 'tail', svg: spines(tail, 0.05, 0.85, 8, [15, 7], [8, 4], c.t(-0.55), { side: 1, lean: 0.5 }) + stack(tail, [[c.t(-0.32), 1], [c.t(-0.08), 0.62, 1, -2]]) + G(scales(tail, 9, c.t(-0.4), { t0: 0.06, t1: 0.7, lanes: [-0.2] })) },
      { name: 'farlegs', z: -0.1, pivot: [120, 150], anim: '', svg: leg([[88, 138], [108, 134], [120, 148], [114, 166], [96, 164]], [[108, 154, 11], [96, 178, 8], [104, 198, 7]], 106, 208, -0.44) + leg([[156, 126], [174, 124], [184, 138], [176, 156], [160, 152]], [[172, 142, 11], [188, 168, 8], [184, 196, 7]], 188, 208, -0.44) },
      { name: 'body', z: 0, pivot: [120, 208], anim: 'breathe', svg: spines(body, 0.04, 0.9, 12, [14, 20, 14], [9, 11, 8], (k, i) => c.t(i % 2 ? -0.55 : -0.38), { lean: -0.7 }) + P(tube(body), c.t(-0.3)) + P(band(body, 0.2, 0.96, 0.02, 0.98), bel) + G([0.1, 0.18, 0.26, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9].map((t) => P(band(body, 0.16, 1, t, t + 0.014), c.mix(bel, c.t(-0.4), 0.6))))
        + P(band(body, -0.86, 0.3, 0.01, 0.97), c.t(-0.06)) + P(band(body, -0.72, -0.2, 0.06, 0.94), c.t(0.16)) + G(scales(body, 11, c.t(-0.3), { t0: 0.08, t1: 0.86, lanes: [-0.1, 0.12], size: 0.16 })) },
      { name: 'embers', z: 0.03, pivot: [120, 150], anim: 'flicker', parent: 'body', glow: 0.9, svg: [0.2, 0.32, 0.44, 0.56].map((t) => { const p = at(body, t); return S([[p.x - 5, p.y - 17, 1], [p.x + 2, p.y - 12], [p.x + 5, p.y - 5, 1], [p.x - 2, p.y - 10]], hot); }).join('') },
      { name: 'backleg', z: 0.07, pivot: [84, 150], anim: '', svg: leg([[56, 142], [70, 120], [96, 122], [106, 146], [94, 170], [66, 168]], [[78, 158, 15], [58, 180, 10], [68, 198, 8]], 70, 210, 0.02) },
      { name: 'foreleg', z: 0.1, pivot: [156, 130], anim: 'arm', svg: leg([[136, 122], [152, 106], [172, 114], [178, 136], [164, 156], [144, 152]], [[158, 144, 13], [172, 172, 9], [158, 198, 8]], 162, 210, 0.05) },
      { name: 'frill', z: 0.09, pivot: [204, 66], anim: 'sway', parent: 'head', svg: frill(c.mix(hot, c.t(-0.3), 0.35), c.t(-0.45), 1, -6) + frill(c.mix(hot, c.t(0), 0.2), c.t(-0.2), 0.74, -3) },
      { name: 'jaw', z: 0.12, pivot: [210, 78], anim: 'jaw', parent: 'head', svg: S([[204, 74], [226, 80], [246, 88], [256, 98, 1], [240, 100], [218, 96], [204, 88]], c.t(-0.35)) + S([[214, 78], [232, 84], [248, 94], [238, 95], [220, 88]], '#c0405a') + [[232, 88], [242, 93]].map(([x, y]) => claw(x, y, -84, 9, 6, 0.1)).join('') },
      { name: 'head', z: 0.15, pivot: [204, 72], anim: 'look', parent: 'body', svg: claw(196, 46, 214, 34, 13, -0.3, '#d8b888') + claw(208, 40, 228, 38, 13, -0.3, '#f2e2c0')
        + [[230, 74, 8], [240, 73, 11], [250, 72, 8], [258, 69, 11]].map(([x, y, l]) => claw(x, y, 92, l + 3, 6, 0.05)).join('')
        + S([[186, 66], [194, 44], [212, 34], [232, 42], [250, 52], [268, 58], [270, 70, 1], [252, 76], [228, 78], [208, 86], [192, 82]], c.t(-0.18)) + S([[192, 64], [200, 48], [213, 40], [230, 47], [248, 57], [258, 63], [236, 68], [214, 74], [200, 76]], c.t(0.1)) + S([[204, 50], [214, 44], [228, 49], [240, 57], [224, 56], [212, 56]], c.t(0.32))
        + G(slyEye(219, 60, 10, 7.5, '#ffd27a', { rot: 14 })) + S([[205, 52, 1], [218, 49], [234, 62, 1], [218, 55]], c.t(-0.5)) + G(el(259, 62, 3, 2, c.t(-0.7), 20), el(204, 72, 2, 2, c.t(-0.35)), el(211, 76, 2, 2, c.t(-0.35)), el(200, 66, 2, 2, c.t(-0.35))) },
      { name: 'smoke', z: 0.05, pivot: [262, 50], anim: 'float', parent: 'head', glow: soot ? 0.4 : 0.9, svg: soot ? P(puff(262, 46, 26, 16, 4, 3), '#4a3a4a') + P(puff(272, 28, 20, 13, 4, 6), '#6a5a68') : T(P(flame(262, 88, 22, 40, 7), hot) + P(flame(262, 88, 12, 26, 9), hot2), 'rotate(82 258 86)') },
    ], 0, 0, 0.97);
  },
};
