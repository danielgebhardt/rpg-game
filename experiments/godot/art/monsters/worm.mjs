// A worm as wide as a mine gallery, coming up through the floor. Plates overlap like roof tiles; the mouth is all rings.
import { S, P, G, el, poly, stack, tube, band, spines, claw, smooth, line, at, place, T, crystal, pol, rnd, flame, teeth, lerp, rock } from './_shears.mjs';
export default {
  id: 'worm', w: 390, h: 352, ground: 336,
  parts: (c, id) => {
    const iron = id === 'ironjaw', slag = id === 'slagworm';
    const seam = slag ? '#ff8a2a' : iron ? c.t(-0.55) : c.mix(c.t(-0.3), '#c85a5a', 0.35), tooth = iron ? '#c8ccd4' : slag ? '#ffd98a' : '#f2e2c0';
    const sp = [[98, 318, 60], [84, 256, 60], [82, 186, 56], [126, 116, 53], [196, 92, 50], [248, 108, 46]];
    const loop = [[228, 322, 30], [248, 278, 34], [294, 256, 32], [330, 284, 29], [340, 322, 27]];
    const plates = (q, n, k, t0 = 0, t1 = 1) => Array.from({ length: n }, (_, i) => {
      const a = lerp(t0, t1, i / n), b = a + (t1 - t0) / n * 1.2, o = i % 2 ? 0.04 : -0.02;
      return P(band(q, [-1.02, -1.09], [1.02, 1.07], a, b), c.t(k - 0.46 + o)) + P(band(q, [-0.94, -1.0], [0.62, 0.66], a + 0.006, b - 0.004), c.t(k - 0.08 + o)) + P(band(q, [-0.8, -0.84], [-0.06, 0.02], a + 0.012, b - 0.012), c.t(k + 0.24 + o))
        + (iron ? G([-0.62, 0.0, 0.44].map((v) => { const p = at(q, (a + b) / 2); return el(p.x + p.nx * p.r * v, p.y + p.ny * p.r * v, 3.4, 3.4, c.t(0.5)) + el(p.x + p.nx * p.r * v + 1, p.y + p.ny * p.r * v + 1.2, 2, 2, c.t(-0.4)); })) : '');
    }).join('');
    const thorns = (q, t0, t1, n) => spines(q, t0, t1, n, [18, 30, 22], [11, 15, 11], (k, i) => (iron ? c.t(i % 2 ? 0.2 : -0.1) : c.t(i % 2 ? -0.5 : -0.3)), { lean: -0.5, sink: 0.7 });
    const M = [262, 114], ring = (rx, ry, dx = 0) => smooth(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, X = Math.cos(a) * rx, Y = Math.sin(a) * ry, r = 0.28; return [M[0] + dx + X * Math.cos(r) - Y * Math.sin(r), M[1] + X * Math.sin(r) + Y * Math.cos(r)]; }));
    const fangs = (rx, ry, n, len, w, col, dx, off = 0) => Array.from({ length: n }, (_, i) => { const a = (i + off) / n * 360, A = a * Math.PI / 180, r = 0.28, X = Math.cos(A) * rx, Y = Math.sin(A) * ry, x = M[0] + dx + X * Math.cos(r) - Y * Math.sin(r), y = M[1] + X * Math.sin(r) + Y * Math.cos(r); const to = Math.atan2(M[1] - y, (M[0] + dx - x) * 1.0) * 180 / Math.PI; return claw(x, y, to, len * (0.65 + 0.35 * Math.abs(Math.sin(A))), w, 0.05, col); }).join('');
    const mand = (x, y, a, l, w, b) => claw(x, y, a, l, w, 0.42 * b, iron ? c.t(-0.35) : c.t(-0.55)) + claw(...pol(x, y, a - 90 * b, w * 0.1), a, l * 0.88, w * 0.6, 0.42 * b, iron ? c.t(0.1) : c.t(-0.1)) + claw(...pol(x, y, a - 90 * b, w * 0.2), a, l * 0.6, w * 0.24, 0.42 * b, iron ? c.t(0.6) : c.t(0.35));
    const dirt = (y, hh, col, seed, x0, x1) => { const r = rnd(seed), n = 9, pts = [[x0, y, 1]]; for (let i = 0; i <= n; i++) { const k = i / n; pts.push([lerp(x0 + 8, x1 - 8, k), y - Math.sin(k * Math.PI) * hh * (0.55 + r() * 0.6), i % 3 === 1 ? 1 : 0]); } pts.push([x1, y, 1]); return S(pts, col); };
    const soil = c.mix(c.t(-0.55), '#5a4038', 0.5), soil2 = c.mix(c.t(-0.3), '#8a6248', 0.5);
    const seams = (q, n) => Array.from({ length: n }, (_, i) => P(band(q, -0.9, 0.9, (i + 1) / n - 0.012, (i + 1) / n + 0.016), '#ffb03a')).join('');
    const parts = [
      { name: 'loop', z: -0.2, pivot: [280, 330], anim: 'breathe', svg: thorns(loop, 0.14, 0.86, 6) + P(band(loop, -1, 1), c.t(-0.5)) + plates(loop, 7, -0.24) + (slag ? seams(loop, 7) : '') },
      { name: 'backdirt', z: -0.12, pivot: [180, 326], anim: '', svg: dirt(332, 46, soil, 5, 4, 214) + dirt(332, 34, soil, 9, 196, 380) },
      { name: 'body', z: 0, pivot: [112, 326], anim: 'sway', svg: thorns(sp, 0.18, 0.92, 9) + P(band(sp, -1, 1), seam) + P(band(sp, 0.3, 1.0, 0, 0.98), slag ? '#c84a1a' : c.mix(c.t(0.35), '#e8b890', 0.4)) + G(Array.from({ length: 22 }, (_, i) => P(band(sp, 0.55, 1.02, i / 22, i / 22 + 0.008), c.t(-0.4)))) + plates(sp, 10, 0) + (slag ? P(band(sp, -0.3, 0.2, 0.1, 0.96), '#ff8a2a').replace(/^.*$/, '') + G(Array.from({ length: 9 }, (_, i) => P(band(sp, -0.86, 0.62, (i + 1) / 10 - 0.004, (i + 1) / 10 + 0.011), '#ffb03a'))) : '') },
      { name: 'lower', z: 0.02, pivot: [252, 148], anim: 'jaw', parent: 'body', svg: mand(240, 156, 24, 104, 40, -1) + (iron ? mand(206, 144, 52, 84, 32, -1) : '') },
      { name: 'maw', z: 0.06, pivot: [250, 112], anim: 'breathe', parent: 'body', svg: P(ring(38, 58, -8), c.t(-0.4)) + P(ring(34, 54, -3), c.t(0.05)) + P(ring(28, 46), iron ? '#5a2a3a' : '#8a2a3e') + fangs(27, 45, 14, 24, 11, tooth, 0) + P(ring(17, 30, -1), '#4a1830') + fangs(16, 29, 11, 15, 8, c.mix(tooth, '#8a5a5a', 0.3), -1, 0.5) + P(ring(8, 15, -2), slag ? '#ffb03a' : '#231630') },
      { name: 'upper', z: 0.1, pivot: [240, 66], anim: 'jaw', parent: 'body', svg: mand(246, 62, -26, 112, 42, 1) + (iron ? mand(212, 50, -56, 86, 34, 1) : '') },
      slag && { name: 'spit', z: 0.08, pivot: [262, 114], anim: 'flicker', parent: 'body', glow: 1, svg: T(P(flame(262, 130, 26, 66, 4), '#ff6a2a') + P(flame(262, 130, 15, 44, 5), '#ffd27a'), 'rotate(96 262 118)') },
      { name: 'dirt', z: 0.2, pivot: [180, 326], anim: '', svg: dirt(334, 52, soil, 21, 0, 216) + dirt(334, 26, soil, 27, 186, 382) + dirt(336, 30, soil2, 33, 18, 188) + dirt(336, 15, soil2, 37, 214, 356) + [[30, 306, 1], [186, 314, 0.8], [204, 324, 0.6], [150, 316, 0.7], [344, 318, 0.7]].map(([x, y, k]) => T(rock([[-15, -4], [-6, -14], [9, -12], [16, 0], [8, 11], [-11, 10]], c, -0.05), `translate(${x} ${y}) scale(${k})`)).join('') + (iron ? [[44, 306, 250], [174, 312, 290]].map(([x, y, a]) => crystal(x, y, a, 26, 11, '#8a5a3a', '#c88a4a', '#f0c080')).join('') : '') },
    ].filter(Boolean);
    return slag ? place(parts, 62, 90, 0.74) : place(parts, 0, 8);
  },
};
