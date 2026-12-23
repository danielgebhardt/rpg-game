import { p, g, sm, stack, poly, ell, line, tf, star, rnd } from './_human.mjs';
// A piece of a star, still falling in its sleep: long uneven rays, a ring of splinters, a child's shut eyes.
export default {
  id: 'fallenspark', w: 320, h: 330, ground: 322,
  parts: (c) => { const X = 160, Y = 152, t = (k) => c.t(k); const rays = (R, r0, n, rot, seed, j) => { const r = rnd(seed); return poly(Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * 6.283 + rot, k = i % 2 ? r0 : R * (1 - r() * j); return [X + Math.sin(a) * k, Y - Math.cos(a) * k]; })); };
    const warm = c.mix(c.tint, '#ff9a5a', 0.45); return [
    { name: 'rays2', z: -0.18, pivot: [X, Y], anim: 'spin', glow: 0.7, svg: p(rays(148, 66, 9, 0.35, 5, 0.3), c.mix(warm, '#7a4fc0', 0.45)) },
    { name: 'rays', z: -0.1, pivot: [X, Y], anim: 'sway', glow: 0.9, svg: p(rays(152, 62, 8, 0, 3, 0.34), warm) + p(rays(118, 56, 8, 0, 3, 0.3), t(-0.02)) },
    { name: 'ring', z: -0.02, pivot: [X, Y], anim: 'float', glow: 0.5, svg: Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283 + 0.3, x = X + Math.cos(a) * 138, y = Y + 14 + Math.sin(a) * 118; return i % 3 === 1 ? p(star(x, y, 13, 5, 4, i * 20), t(0.4)) : p(poly(tf([[-5, 0], [0, -15], [6, 0], [0, 11]], x, y, 1, i * 40 + 90)), i % 2 ? t(0.1) : warm); }).join('') },
    { name: 'core', z: 0.04, pivot: [X, Y], anim: 'breathe', glow: 1, svg: ell(X, Y, 70, 70, t(0.15)) + ell(X, Y, 61, 61, t(0.45)) + ell(X - 2, Y - 3, 51, 51, c.mix(t(0.75), '#fffaf0', 0.5)) },
    { name: 'face', z: 0.08, parent: 'core', pivot: [X, Y], anim: 'look', svg: g(line('M130 150C136 159 148 159 153 151M133 157l-4 5M142 160l-1 6M150 157l3 5', '#7a4a6a', 4), line('M174 151C179 159 190 159 195 150M177 157l-3 5M185 160l1 6M192 157l4 5', '#7a4a6a', 4)) + g(ell(168, 180, 7, 8, '#7a4a6a'), ell(168, 183, 4.4, 4, '#d8808a')) + g(ell(128, 173, 9, 6, '#ffb09a'), ell(200, 172, 8, 6, '#ffb09a')) + p(sm([[138, 100, 1], [150, 92], [166, 96], [184, 88, 1], [180, 106], [168, 112], [172, 124, 1], [156, 116], [146, 110]]), t(0.05)) },
    { name: 'tear', z: 0.1, parent: 'face', pivot: [136, 172], anim: 'float', svg: p('M133 170C140 180 142 188 135 191C127 191 127 181 133 170Z', '#9ac8f0') },
    { name: 'tail', z: -0.24, pivot: [X, 250], anim: 'flicker', glow: 0.5, svg: p(sm([[120, 220], [104, 270], [112, 318, 1], [134, 284], [150, 322, 1], [166, 282], [188, 320, 1], [198, 270], [200, 220]]), c.mix(warm, '#7a4fc0', 0.3)) + p(sm([[136, 220], [128, 264], [136, 294, 1], [150, 266], [162, 302, 1], [174, 262], [184, 220]]), t(0.1)) },
  ]; },
};
