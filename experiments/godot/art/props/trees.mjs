// Trees and bushes of the green country: each crown is a stack of leaf-edged sheets set apart in depth, lightest at the top left.
import { rnd, P, G, L, E, clump, speck, skirt, leaf, stone, n1, shade } from './_kit.mjs';
export { clump };

const BARK = ['#4e3040', '#7a4e38', '#a5714a'];
const trunk = (x, y, top, w, c = BARK) => `${P(`M${x - w * 1.15} ${y}C${x - w * 0.5} ${y - 12} ${x - w * 0.5} ${y - 50} ${x - w * 0.42} ${top}L${x + w * 0.42} ${top}C${x + w * 0.45} ${y - 50} ${x + w * 0.5} ${y - 14} ${x + w * 1.25} ${y}L${x + w * 0.5} ${y - 3}L${x + w * 0.1} ${y + 2}L${x - w * 0.5} ${y - 2}Z`, c[0])}
  ${G(P(`M${x - w * 0.62} ${y - 5}C${x - w * 0.3} ${y - 20} ${x - w * 0.3} ${y - 50} ${x - w * 0.24} ${top}L${x + w * 0.3} ${top}C${x + w * 0.2} ${y - 50} ${x + w * 0.22} ${y - 18} ${x + w * 0.4} ${y - 5}Z`, c[1]), P(`M${x - w * 0.42} ${y - 9}C${x - w * 0.18} ${y - 24} ${x - w * 0.22} ${y - 46} ${x - w * 0.16} ${top}L${x} ${top}C${x - w * 0.02} ${y - 44} ${x - w * 0.05} ${y - 22} ${x - w * 0.16} ${y - 9}Z`, c[2]))}`;

// a broad old oak: wide crown in clear tiers
const oak = {
  id: 'tree', w: 210, h: 236, ground: 230,
  parts: (() => { const g = ['#1f4740', '#2f6a46', '#46894a', '#6aa851', '#97c662', '#c4dd84']; return [
    { name: 'trunk', z: 0, svg: P('M100 176 C88 160 70 150 58 138 L64 130 C82 140 96 148 104 160 C112 146 132 138 146 126 L153 134 C140 148 122 160 114 178Z', BARK[0]) + trunk(106, 230, 128, 21) },
    { name: 'back', z: -0.2, anim: 'sway', pivot: [105, 160], svg: P(clump(105, 92, 92, 64, 19, 3), g[0]) + P(clump(105, 70, 72, 56, 16, 5), g[1]) },
    { name: 'mid', z: 0.06, anim: 'sway', pivot: [105, 170], svg: G(P(clump(152, 112, 45, 34, 13, 8), g[1]), speck(152, 112, 40, 30, 7, 81, g[2])) + G(P(clump(54, 114, 46, 34, 13, 9), g[2]), speck(54, 114, 42, 30, 8, 82, g[3])) + G(P(clump(122, 72, 52, 40, 14, 10), g[2]), speck(126, 76, 46, 34, 8, 83, g[3])) },
    { name: 'front', z: 0.22, anim: 'sway', pivot: [105, 170], svg: G(P(clump(102, 118, 36, 25, 11, 12), g[3]), speck(102, 118, 30, 20, 6, 84, g[4])) + G(P(clump(80, 66, 42, 32, 12, 13), g[3]), speck(80, 66, 36, 26, 8, 85, g[4])) + G(P(clump(72, 54, 25, 18, 9, 14), g[4]), speck(72, 54, 20, 14, 5, 86, g[5], 0.5)) },
  ]; })(),
};
// a slim birch: white bark, tall leaning crown of yellow-green
const birch = {
  id: 'tree2', w: 160, h: 250, ground: 244,
  parts: (() => { const g = ['#33614a', '#558348', '#7ba34a', '#a4c155', '#d0da78', '#eeeaa4']; const marks = [[79, 226, 9], [83, 208, 6], [78, 192, 8], [84, 176, 7], [79, 160, 6], [80, 146, 8]].map(([x, y, w]) => P(`M${x - 4} ${y}q${w / 2} -3 ${w} 0q${-w / 2} 3.4 ${-w} 0Z`, '#5a4658')).join(''); return [
    { name: 'trunk', z: 0, svg: P('M66 245 C74 236 72 190 74 100 L88 100 C89 190 90 232 99 244 L88 241 L80 246Z', '#b8a8a4') + G(P('M71 242 C76 230 74 190 76 100 L85 100 C85 190 86 228 89 240 L80 243Z', '#f2e6d4'), marks) + P('M85 168 C96 158 106 152 116 138 L120 142 C112 158 98 168 86 178Z', '#cfc0b6') },
    { name: 'back', z: -0.18, anim: 'sway', pivot: [80, 190], svg: P(clump(82, 92, 60, 80, 18, 21), g[0]) + P(clump(76, 82, 52, 70, 16, 22), g[1]) },
    { name: 'mid', z: 0.08, anim: 'sway', pivot: [80, 190], svg: G(P(clump(112, 128, 32, 25, 11, 23), g[1]), speck(112, 128, 28, 20, 6, 91, g[2])) + G(P(clump(50, 122, 34, 26, 11, 24), g[2]), speck(50, 122, 30, 20, 6, 92, g[3])) + G(P(clump(98, 82, 36, 30, 12, 25), g[2]), speck(98, 82, 30, 24, 6, 93, g[3])) },
    { name: 'front', z: 0.2, anim: 'sway', pivot: [80, 190], svg: G(P(clump(78, 108, 28, 20, 10, 26), g[3]), speck(78, 108, 22, 14, 5, 94, g[4])) + G(P(clump(62, 70, 32, 26, 11, 27), g[3]), speck(62, 72, 26, 20, 6, 95, g[4])) + G(P(clump(76, 38, 28, 22, 10, 28), g[4]), speck(76, 40, 22, 16, 6, 96, g[5])) },
  ]; })(),
};
// an orchard tree: low, round, deep blue-green, with red apples
const apple = {
  id: 'tree3', w: 190, h: 206, ground: 200,
  parts: (() => { const g = ['#1d4450', '#2b6257', '#3f7f5e', '#5f9e68', '#8cbd78']; const ap = (x, y, s = 1) => G(E(x, y, 7.5 * s, 7 * s, '#c43a36'), P(`M${x - 5 * s} ${y - 3 * s}q3 -4 6 -3q-4 1 -5 5Z`, '#f2a07a'), L(`M${x} ${y - 6 * s}q1 -4 4 -5`, '#4e3040', 1.8)); return [
    { name: 'trunk', z: 0, svg: P('M88 160 C78 150 64 140 52 122 L60 118 C72 130 84 138 94 142 C104 132 120 128 134 112 L140 118 C130 134 112 146 104 162Z', BARK[0]) + trunk(95, 200, 104, 18) },
    { name: 'back', z: -0.18, anim: 'sway', pivot: [95, 150], svg: P(clump(95, 82, 84, 62, 17, 31), g[0]) + P(clump(98, 72, 72, 54, 15, 32), g[1]) },
    { name: 'mid', z: 0.08, anim: 'sway', pivot: [95, 150], svg: G(P(clump(134, 96, 42, 34, 11, 33), g[2]), speck(134, 96, 34, 28, 7, 71, g[3])) + G(P(clump(54, 92, 44, 36, 12, 34), g[2]), speck(54, 92, 38, 30, 8, 72, g[3])) + ap(150, 108) + ap(28, 98, 0.9) },
    { name: 'front', z: 0.22, anim: 'sway', pivot: [95, 150], svg: G(P(clump(92, 100, 34, 24, 10, 35), g[3]), speck(92, 100, 28, 18, 6, 73, g[4])) + G(P(clump(84, 54, 46, 32, 12, 36), g[3]), speck(84, 54, 40, 26, 9, 74, g[4])) + ap(68, 72) + ap(112, 110, 1.05) + ap(114, 56, 0.9) + ap(52, 118, 0.85) },
  ]; })(),
};
// pines: skirts of fringed paper
function pine(id, { w, h, gy, tiers, hw, top, foot, g, seed, tw = 10, snow }) {
  const cx = w / 2, parts = [{ name: 'trunk', z: -0.16, svg: trunk(cx, gy, foot - 24, tw) }];
  for (let i = 0; i < tiers; i++) {
    const k = i / (tiers - 1), t = foot - (foot - top) * k, W = hw * (1 - k * 0.66), tall = (foot - top) / tiers * 1.55 + 14 - k * 8, c = g[Math.min(g.length - 2, i)];
    const teeth = Math.round(9 - k * 4), sk = skirt(cx, t - tall, t, W, teeth, seed + i, 13 - k * 5, 11 - k * 4);
    parts.push({ name: `tier${i}`, z: +(-0.12 + 0.3 * k).toFixed(3), anim: 'sway', pivot: [cx, gy - 20], svg: P(skirt(cx, t - tall + 3, t + 6, W * 1.05, teeth, seed + i + 40, 13 - k * 5, 11 - k * 4), shade(c, -0.4)) + G(P(sk, c), P(`M${cx - 1} ${n1(t - tall + 6)}C${n1(cx - W * 0.16)} ${n1(t - tall * 0.5)} ${n1(cx - W * 0.5)} ${n1(t - tall * 0.24)} ${n1(cx - W * 0.86)} ${n1(t - 4)}Q${n1(cx - W * 0.5)} ${n1(t - 3)} ${n1(cx - W * 0.3)} ${n1(t - 1)}C${n1(cx - W * 0.2)} ${n1(t - tall * 0.3)} ${cx - 3} ${n1(t - tall * 0.5)} ${cx - 1} ${n1(t - tall + 6)}Z`, shade(c, 0.2)), [-0.1, 0.18, 0.44].map((u) => L(`M${n1(cx + u * W * 0.6)} ${n1(t - tall * 0.4)}q${n1(u * 8)} ${n1(tall * 0.12)} ${n1(u * 18)} ${n1(tall * 0.24)}`, shade(c, -0.28), 1.8))) });
  }
  return { id, w, h, ground: gy, parts };
}
const bush = {
  id: 'bush', w: 116, h: 92, ground: 86,
  parts: [
    { name: 'back', z: -0.12, anim: 'sway', pivot: [58, 86], svg: P('M8 84C2 66 12 50 24 46C26 30 42 20 56 24C68 12 90 20 92 38C108 42 114 66 108 84Q58 92 8 84Z', '#244f42') },
    { name: 'mid', z: 0, svg: G(P(clump(82, 60, 26, 23, 10, 51), '#3c7a48'), speck(82, 60, 22, 18, 6, 52, '#5a9a50', 0.55)) + G(P(clump(44, 52, 32, 27, 11, 53), '#4c8d4b'), speck(44, 52, 28, 22, 7, 54, '#74b059', 0.55)) },
    { name: 'front', z: 0.12, svg: G(P(clump(64, 72, 25, 14, 9, 55), '#6dab54'), speck(64, 72, 20, 8, 5, 56, '#a3cf72', 0.5)) + G(P(clump(26, 74, 18, 11, 8, 57), '#5a9a50')) + [[34, 44], [47, 57], [84, 50], [92, 64], [66, 68], [22, 72]].map(([x, y]) => G(E(x, y, 4.6, 4.6, '#c8384a'), E(x - 1.4, y - 1.6, 1.5, 1.3, '#ffd0b8'))).join('') },
  ],
};
export default [
  oak, birch, apple,
  pine('pine', { w: 150, h: 246, gy: 240, tiers: 5, hw: 68, top: 62, foot: 204, seed: 101, g: ['#1f5348', '#28634f', '#347556', '#46895c', '#62a167', '#8cbd78'] }),
  pine('pine2', { w: 116, h: 220, gy: 214, tiers: 6, hw: 46, top: 48, foot: 184, seed: 131, tw: 8, g: ['#1c4a52', '#245a5c', '#306c66', '#408072', '#58977c', '#7aaf8c', '#a0c8a0'] }),
  bush,
];
