import { p, g, sm, stack, tube, poly, ell, line, tf, star } from './_human.mjs';
// A person-shaped splinter of looking-glass with one bright eye. A Living Shard is a smaller, wilder cluster.
const shard = (c, a, k) => { const cx = a.reduce((s, q) => s + q[0], 0) / a.length, cy = a.reduce((s, q) => s + q[1], 0) / a.length; const M = [cx - 2, cy - 3]; return g(p(poly(a), c.t(k - 0.4)), ...a.map((q, i) => p(poly([q, a[(i + 1) % a.length], M].map(([x, y]) => [x + (M[0] - x) * 0.1, y + (M[1] - y) * 0.1])), c.t(k + [0.5, 0.1, -0.22, -0.08, 0.28][i % 5])))); };
export default {
  id: 'mirrorling', w: 200, h: 230, ground: 220,
  parts: (c, id) => id === 'glassshard' ? [
    { name: 'back', z: -0.12, pivot: [100, 200], anim: 'sway', svg: shard(c, [[70, 206], [40, 120], [56, 78], [84, 130]], -0.2) + shard(c, [[118, 206], [140, 100], [168, 84], [158, 150]], -0.2) + shard(c, [[60, 208], [14, 158], [40, 158]], -0.1) + shard(c, [[140, 208], [190, 160], [164, 156]], -0.1) },
    { name: 'body', z: 0, pivot: [100, 206], anim: 'float', svg: shard(c, [[74, 208], [62, 120], [92, 24], [126, 104], [128, 208]], 0) },
    { name: 'front', z: 0.08, pivot: [100, 206], anim: 'sway', svg: shard(c, [[92, 216], [70, 170], [84, 140], [106, 176]], 0.15) + shard(c, [[112, 216], [118, 160], [142, 130], [142, 184]], 0.1) },
    { name: 'eye', z: 0.1, parent: 'body', pivot: [100, 106], glow: 1, anim: 'look', svg: p(poly([[78, 108], [100, 92], [120, 106], [98, 120]]), '#fff8e8') + ell(102, 106, 6.4, 8, c.t(-0.75)) },
    { name: 'glints', z: 0.14, pivot: [100, 110], glow: 1, anim: 'float', svg: p(star(48, 60, 9, 2, 4), '#ffffff') + p(star(156, 52, 7, 1.6, 4), '#ffffff') },
  ] : [
    { name: 'halo', z: -0.16, pivot: [100, 90], anim: 'float', svg: shard(c, [[60, 70], [40, 28], [66, 44]], -0.15) + shard(c, [[140, 62], [166, 26], [154, 66]], -0.15) + shard(c, [[46, 100], [12, 74], [38, 78]], -0.1) },
    { name: 'far', z: -0.1, pivot: [128, 96], anim: 'arm', svg: shard(c, [[120, 92], [142, 82], [170, 112], [150, 118]], -0.25) + shard(c, [[156, 112], [170, 104], [196, 58], [180, 122]], 0) },
    { name: 'legs', z: -0.04, svg: shard(c, [[72, 142], [102, 140], [92, 180], [76, 220], [60, 180]], -0.18) + shard(c, [[102, 142], [130, 138], [142, 178], [132, 220], [112, 182]], -0.05) },
    { name: 'body', z: 0.02, pivot: [100, 160], anim: 'breathe', svg: shard(c, [[66, 84], [100, 70], [136, 80], [126, 130], [102, 158], [76, 132]], 0.02) + shard(c, [[56, 78], [84, 66], [88, 98], [68, 108]], 0.16) + shard(c, [[116, 72], [146, 78], [138, 106], [120, 98]], 0.06) },
    { name: 'head', z: 0.08, parent: 'body', pivot: [102, 74], anim: 'look', svg: shard(c, [[78, 60], [82, 30], [104, 6], [130, 34], [140, 56], [108, 80]], 0.1) + p(poly([[88, 48], [108, 40], [132, 46], [110, 60]]), c.t(-0.8)) },
    { name: 'eye', z: 0.1, parent: 'head', pivot: [112, 50], glow: 1, svg: p(poly([[98, 49], [111, 43], [125, 47], [111, 56]]), '#fff8e8') + ell(113, 49.5, 3.6, 5, c.t(-0.6)) },
    { name: 'near', z: 0.16, pivot: [68, 94], anim: 'arm', svg: shard(c, [[56, 86], [78, 92], [58, 134], [36, 128]], -0.05) + shard(c, [[34, 122], [58, 126], [52, 152], [22, 208], [28, 150]], 0.12) },
  ],
};
