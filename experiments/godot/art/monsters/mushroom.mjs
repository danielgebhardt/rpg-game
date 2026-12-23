// Fungoids: a sulky mushroom on root feet under a cap too big for it. Gloomcap's cap droops and glows; Hedgeling's is clipped box hedge.
import { blob, inner, scallop, fur, tube, S, G, ink, dot, pal, eye, horn, leaf, toadstool, rnd } from './_critter.mjs';
const CAP = [[6, 98, 1], [10, 60], [42, 24], [92, 8], [142, 20], [178, 54], [188, 94, 1], [150, 106], [96, 112], [44, 108]];
const DROOP = [[14, 124, 1], [14, 78], [42, 32], [76, 8], [104, 0], [132, 26], [170, 66], [184, 118, 1], [160, 104], [134, 112], [96, 106], [60, 112], [36, 106]];
const STEM = [[62, 96], [56, 130], [44, 160], [58, 178], [96, 182], [134, 178], [146, 160], [136, 130], [130, 96]];
export default {
  id: 'mushroom', w: 196, h: 205, ground: 194,
  parts: (c, id) => {
    const P = pal(c), gloom = id === 'gloomcap', hedge = id === 'hedgeling', stem = gloom ? '#b8a6d0' : hedge ? '#8a6444' : '#ead6ae', sd = c.mix(stem, '#3a1c40', 0.3), sl = c.mix(stem, '#fff8e8', 0.5), cap = gloom ? DROOP : CAP, r = rnd(17);
    const spot = (x, y, a, b, g = 0) => `<ellipse transform="translate(${x} ${y}) rotate(${g})" rx="${a}" ry="${b}" fill="${gloom ? '#d8b0ff' : '#fff0d4'}"/>`;
    const gills = G(S(gloom ? 'M20 118Q98 78 180 114Q98 134 20 118Z' : 'M10 97Q98 78 186 93Q100 132 10 97Z', c.mix(P[0], '#e8a070', 0.35)) + Array.from({ length: 17 }, (_, i) => ink(`M98 84L${22 + i * 9.6} ${(gloom ? 114 : 98) + Math.sin((i / 16) * Math.PI) * (gloom ? 10 : 13)}`, c.mix(P[0], '#1c1030', 0.4), 2)).join(''));
    const leaves = Array.from({ length: 46 }, () => { const a = r() * 6.28, k = Math.sqrt(r()) * 0.86, x = 98 + Math.cos(a) * 78 * k, y = 62 + Math.sin(a) * 42 * k; return leaf(x, y, 12, 4, -90 + (r() - 0.5) * 140, r() < 0.5 ? P[3] : P[4], P[1]); });
    const flower = (x, y, s, col) => G([0, 72, 144, 216, 288].map((a) => dot(x + Math.cos(a / 57.3) * s * 0.6, y + Math.sin(a / 57.3) * s * 0.6, s * 0.48, col)).join('') + dot(x, y, s * 0.35, '#e8b04a'));
    const capSvg = hedge
      ? S(scallop(CAP, { step: 13, len: 5, seed: 3 }), P[0]) + S(scallop(inner(CAP, 9, 0, -3), { step: 12, len: 5, seed: 6 }), P[1]) + S(scallop(inner(CAP, 22, 3, -9), { step: 12, len: 5, seed: 9 }), P[2]) + G(leaves.join('')) + flower(50, 54, 11, '#f3c9dc') + flower(136, 44, 12, '#fff2d8') + flower(104, 78, 9, '#f3c9dc') + flower(158, 80, 8, '#fff2d8')
      : S(blob(cap), P[0]) + S(blob(gloom ? inner(cap, 8, 0, -4) : [[16, 86], [20, 60], [48, 32], [92, 17], [138, 28], [168, 56], [178, 84], [140, 96], [96, 101], [50, 97]]), P[2]) + S(blob(gloom ? [[44, 70], [58, 40], [84, 18], [104, 12], [116, 30], [100, 50], [76, 66]] : [[34, 62], [56, 40], [92, 26], [124, 34], [108, 48], [76, 56], [50, 72]]), P[3]) +
        (gloom ? spot(60, 82, 11, 9, -20) + spot(104, 38, 9, 12, 20) + spot(126, 72, 14, 11, 12) + spot(92, 88, 7, 5) + spot(158, 92, 8, 7, 30) + spot(34, 98, 5, 6) : spot(52, 62, 15, 11, -28) + spot(104, 36, 18, 11, 4) + spot(146, 62, 14, 12, 30) + spot(96, 78, 12, 8) + spot(30, 84, 6, 5) + spot(166, 86, 6, 6, 40) + spot(74, 90, 5, 3.5) + spot(126, 88, 6, 4)) +
        (gloom ? '' : S('M118 14Q122 2 136 6Q146 14 136 22Q132 12 118 14Z', '#6f9a48') + G(ink('M20 72q-7 6 -4 14', P[3], 3)));
    const frill = S(fur([[60, 108], [78, 116], [98, 118], [118, 116], [134, 108], [138, 122], [98, 132], [56, 122]], { step: 11, len: 7, lean: [0, 0.4], where: (x, y, nx, ny) => ny > 0.3, seed: 2 }), sl);
    const parts = [
      { name: 'feet', z: -0.04, svg: S(tube([[74, 172, 14], [62, 186, 9], [42, 191, 5]]), sd) + S(tube([[86, 174, 13], [90, 188, 8], [104, 193, 4]]), sd) + S(tube([[116, 174, 14], [128, 187, 9], [152, 192, 5]]), stem) + S(tube([[70, 176, 9], [70, 189, 6], [82, 193, 3]]), stem) },
      { name: 'armfar', z: -0.02, pivot: [134, 140], anim: 'sway', parent: 'body', svg: S(tube([[130, 140, 8], [154, 146, 6], [166, 132, 5]]), sd) + G([[160, 128, 160, 116], [167, 128, 172, 116], [172, 133, 184, 128]].map(([a, b, u, v]) => S(tube([[a, b, 4], [u, v, 2.6]], 4), sd)).join('')) },
      { name: 'body', z: 0, pivot: [96, 184], anim: 'squash', svg: S(blob(STEM), sd) + S(blob(inner(STEM, 6, 3, -2)), stem) + S(blob([[82, 118], [120, 118], [128, 146], [118, 168], [92, 168], [80, 146]]), sl) + (hedge ? G(ink('M66 132q4 20 -4 40M132 128q-2 18 6 40M74 168q4 -6 2 -14', '#5a3a2a', 2.4)) : G(ink('M64 140q2 14 -6 26M72 158q0 8 -4 14M136 146q0 12 4 20', sd, 2.2))) },
      { name: 'face', z: 0.04, pivot: [104, 142], anim: 'look', parent: 'body', svg: eye(88, 140, 11, { ry: 12.5, iris: gloom ? '#c77aff' : hedge ? '#7ab040' : '#d8803c', white: gloom ? '#2c1a48' : '#fff8e8', lid: sd, cut: 0.4, tilt: 14, look: [0.25, 0.12], pr: gloom ? 0.22 : 0.45 }) + eye(120, 139, 10, { ry: 12, iris: gloom ? '#c77aff' : hedge ? '#7ab040' : '#d8803c', white: gloom ? '#2c1a48' : '#fff8e8', lid: sd, cut: 0.4, tilt: -16, look: [0.2, 0.12], pr: gloom ? 0.22 : 0.45 }) + G(S('M88 162Q104 152 122 160Q118 170 106 170Q94 171 88 162Z', '#4a1a30') + S('M96 158.5L102 157L100 164Z', '#fff8e8') + S('M110 157L116 158.5L113 164Z', '#fff8e8')) + (gloom ? '' : G(dot(76, 154, 5, '#e8967a', 3.4) + dot(130, 153, 4, '#e8967a', 3))) },
      { name: 'cap', z: 0.1, pivot: [98, 112], anim: 'sway', parent: 'body', svg: gills + frill + capSvg },
      { name: 'arm', z: 0.14, pivot: [60, 138], anim: 'arm', parent: 'body', svg: S(tube([[62, 138, 9], [40, 150, 7], [28, 138, 6]]), stem) + S(tube([[61, 137, 5], [42, 147, 3.6], [31, 139, 3]]), sl) + G([[23, 134, 12, 128], [27, 130, 24, 118], [33, 132, 38, 121]].map(([a, b, u, v]) => S(tube([[a, b, 4.4], [u, v, 3]], 4), stem)).join('')) + (hedge ? G(S(horn(46, 144, 44, 134, 6), '#5a3a2a') + S(horn(38, 152, 32, 161, 6), '#5a3a2a')) : '') },
    ];
    if (!hedge) parts.push({ name: 'child', z: 0.16, pivot: [146, 188], anim: 'sway', svg: toadstool(168, 192, 20, 15, gloom ? P[3] : P[2], { tilt: 7, dots: gloom ? '#d8b0ff' : undefined, stem }) + toadstool(150, 193, 10, 9, P[3], { tilt: -8, dots: null, stem }) });
    if (gloom) parts.push({ name: 'spores', z: 0.18, pivot: [98, 130], anim: 'float', glow: 0.8, svg: G([[26, 144, 4], [14, 158, 2.6], [40, 170, 3], [166, 134, 4], [180, 150, 3], [158, 160, 2.4], [56, 122, 2.6]].map(([x, y, q]) => dot(x, y, q, '#e0b8ff')).join('')) });
    return parts;
  },
};
