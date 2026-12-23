// The Hollow Mine: timber props, a lantern, blue ore and rails running into the dark.
import { line, hill, scallop, fringe, pines, cloud, clump, leaves, house, sideHouse, burst, p, g, rnd, f1, limb, star, flame, ln, el, rc, pl, range, rect, rings, mir, wing, wings, arch, wall, floor, stones, pillar, motes, chain, peak } from './_late.mjs';
const hole = (cx, cy, rx, ry, s, c) => `<path fill-rule="evenodd" d="M-30 -30H1030V940H-30Z${clump(cx, cy, rx, ry, 15, s, 0.06)}" fill="${c}"/>`;
const prop = (l, r, t, b, w, c) => p(`M${l - w * 0.6} ${b}L${l} ${t}H${l + w}L${l + w * 0.6} ${b}Z`, c[0]) + p(`M${r + w * 0.6} ${b}L${r} ${t}H${r - w}L${r - w * 0.6} ${b}Z`, c[0]) + p(`M${l - w * 1.2} ${t - w * 0.9}L${r + w * 1.2} ${t - w * 1.1}V${t + w * 0.1}L${l - w * 1.2} ${t + w * 0.2}Z`, c[1]) + p(`M${l + w * 0.6} ${t + w * 2.6}L${l + w * 2.8} ${t}H${l + w * 3.8}L${l + w * 0.6} ${t + w * 3.8}Z`, c[1]) + p(`M${r - w * 0.6} ${t + w * 2.6}L${r - w * 2.8} ${t}H${r - w * 3.8}L${r - w * 0.6} ${t + w * 3.8}Z`, c[1]) + g(el(l + w * 0.4, t - w * 0.4, w * 0.12, w * 0.12, c[2]), el(r - w * 0.4, t - w * 0.4, w * 0.12, w * 0.12, c[2]));
const gem = (x, y, h, a, k) => `<g transform="rotate(${a} ${x} ${y})">${pl([[x - h * 0.17, y], [x - h * 0.17, y - h * 0.72], [x, y - h], [x + h * 0.17, y - h * 0.66], [x + h * 0.15, y]], k[0])}${pl([[x - h * 0.17, y], [x - h * 0.17, y - h * 0.72], [x, y - h], [x - h * 0.02, y]], k[1])}</g>`;
const K = ['#3f8fc4', '#a6e2f4'], D = ['#3a5fa8', '#7fb0e8'];
const bot = line([720, 764, 806, 834, 846, 850, 846, 834, 806, 760, 716]);
export default { id: 'mine', w: 1000, h: 900, ground: 880, scale: 1.2, parts: [
  { name: 'sky', z: -3, svg: rect('#1e1a34') + hole(520, 520, 130, 150, 3, '#2b2744') + hole(520, 510, 200, 220, 5, '#3a3454') },
  { name: 'far', z: -2.4, svg: hole(520, 510, 280, 290, 7, '#4a4264') + prop(376, 660, 420, 700, 22, ['#5c4048', '#70504e', '#9a7a64']) + p('M-30 690H1030V940H-30Z', '#574c6a') },
  { name: 'farlamp', z: -2.3, glow: 1, anim: 'flicker', pivot: [518, 450], svg: p('M515 412H521V460H515Z', '#3a3450') + star(518, 474, 34, 17, 10, '#f0a04a') + el(518, 474, 13, 17, '#ffd27a') },
  { name: 'mid', z: -1.7, svg: hole(510, 480, 372, 384, 9, '#5f526e') + hole(506, 480, 410, 420, 19, '#6e5f78') + prop(232, 786, 250, 772, 38, ['#7a5444', '#96694e', '#c8a070']) + p(hill(line([730, 740, 752, 760, 764, 762, 756, 745, 735])), '#75687c')
    + range(9, (i) => { const t = (i / 9) ** 1.8, y = 766 + t * 150, w = 34 + t * 150; return p(`M${500 - w} ${y}H${500 + w}L${502 + w} ${y + 7 + t * 14}H${498 - w}Z`, '#5c4048'); }) + p('M480 760H486L416 940H390Z', '#b0a8b8') + p('M514 760H520L610 940H584Z', '#b0a8b8') },
  { name: 'ore', z: -1.6, glow: 0.5, svg: gem(170, 640, 90, -30, D) + gem(200, 660, 120, -8, K) + gem(232, 668, 70, 22, D) + gem(838, 590, 84, -24, D) + gem(866, 600, 116, 4, K) + gem(896, 610, 66, 30, D) + gem(696, 764, 44, -14, K) + gem(716, 766, 60, 10, D) },
  { name: 'near', z: -1, svg: p(scallop(bot, 54, 18, 31), '#54465e') + p(hill((x) => bot(x) + 20), '#7d6e80')
    + p('M96 836L70 706H262L236 836Z', '#4e4a62') + p('M84 812L64 700H268L248 812Z', '#6d6a86') + p('M56 690H276V712H56Z', '#8f8ca6') + el(118, 842, 26, 26, '#3a3450') + el(118, 842, 11, 11, '#8f8ca6') + el(214, 842, 26, 26, '#3a3450') + el(214, 842, 11, 11, '#8f8ca6')
    + p('M818 846L838 780L872 762L910 776L936 846Z', '#4f4660') + p('M838 846L852 802L880 790L900 846Z', '#6a5f7a') + p('M770 850L858 690L868 696L784 856Z', '#96694e') + p('M812 690C846 672 884 684 912 722C884 706 852 700 822 706Z', '#a9b0c4') },
  { name: 'cartore', z: -1.05, glow: 0.45, svg: gem(116, 706, 56, -18, K) + gem(148, 706, 76, -2, D) + gem(184, 706, 66, 12, K) + gem(218, 706, 46, 24, D) },
  { name: 'lantern', z: -0.9, glow: 0.9, anim: 'sway', pivot: [714, 270], svg: p('M711 262H717V330H711Z', '#3a3450') + p('M692 336H736L742 392H686Z', '#ffc860') + flame(714, 390, 22, 42, '#fff4d0') + p('M686 338L700 320H728L742 338Z', '#6b4a34') + p('M682 390H746V402H682Z', '#6b4a34') },
  ...wings([wing([210, 170, 120, 90, 70, 64, 74, 100, 140, 190], '#17132a', 3, 14), wing([150, 110, 74, 50, 38, 34, 44, 66, 100, 140], '#2a233e', 5, 10)]),
] };
