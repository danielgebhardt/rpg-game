// A blue-green cavern: moss, glowing mushrooms, hanging stone and one shaft of daylight.
import { line, hill, scallop, fringe, clump, burst, p, g, soft, rnd, f1 } from './_lib.mjs';
/** a ceiling sheet with hanging stone teeth along a height line */
function teeth(f, step, h, seed, x0 = -40, x1 = 1040) {
  const r = rnd(seed); let x = x0, d = `M${x0} -40L${x0} ${f1(f(x0))}`;
  while (x < x1) { const s = step * (0.6 + r() * 0.9), k = h * (0.2 + r() * r() * 1.1), nx = x + s, m = x + s * (0.4 + r() * 0.2); d += `C${f1(x + s * 0.22)} ${f1(f(x) + 4)} ${f1(m - s * 0.1)} ${f1(f(m) + k * 0.5)} ${f1(m)} ${f1(f(m) + k)}C${f1(m + s * 0.1)} ${f1(f(m) + k * 0.5)} ${f1(nx - s * 0.22)} ${f1(f(nx) + 4)} ${f1(nx)} ${f1(f(nx))}`; x = nx; }
  return d + `L${f1(x)} -40Z`;
}
/** standing stones along a line */
const stones = (f, step, h, seed) => { const r = rnd(seed); let x = -40, d = `M-40 ${f1(f(-40))}`; while (x < 1040) { const s = step * (0.6 + r() * 0.9), k = h * (0.15 + r() * r()), nx = x + s, m = x + s * (0.35 + r() * 0.3); d += `C${f1(x + s * 0.25)} ${f1(f(x) - 4)} ${f1(m - s * 0.14)} ${f1(f(m) - k * 0.8)} ${f1(m)} ${f1(f(m) - k)}C${f1(m + s * 0.14)} ${f1(f(m) - k * 0.75)} ${f1(nx - s * 0.25)} ${f1(f(nx) - 4)} ${f1(nx)} ${f1(f(nx))}`; x = nx; } return d + `L${f1(x)} 940L-40 940Z`; };
/** a mouth-shaped hole: the sheet covers all but this */
const holed = (cx, cy, rx, ry, seed, fill) => `<path fill-rule="evenodd" d="M-30 -30H1030V930H-30Z${clump(cx, cy, rx, ry, 17, seed, 0.05)}" fill="${fill}"/>`;
const stalk = (x, y, h, w, c, lean) => p(`M${x - w} ${y}C${x - w * 0.5} ${y - h * 0.4} ${x + lean - w * 0.7} ${y - h * 0.7} ${x + lean - w * 0.5} ${y - h}H${x + lean + w * 0.5}C${x + lean + w * 0.8} ${y - h * 0.7} ${x + w * 0.7} ${y - h * 0.4} ${x + w} ${y}Z`, c);
const cap = (x, y, w, h, c) => p(`M${x - w} ${y}C${x - w * 0.95} ${y - h * 0.9} ${x - w * 0.4} ${y - h} ${x} ${y - h}C${x + w * 0.4} ${y - h} ${x + w * 0.95} ${y - h * 0.9} ${x + w} ${y}C${x + w * 0.5} ${y + h * 0.22} ${x - w * 0.5} ${y + h * 0.22} ${x - w} ${y}Z`, c[0])
  + p(`M${x - w * 0.8} ${y - h * 0.14}C${x - w * 0.7} ${y - h * 0.8} ${x - w * 0.3} ${y - h * 0.9} ${x} ${y - h * 0.9}C${x + w * 0.36} ${y - h * 0.9} ${x + w * 0.72} ${y - h * 0.76} ${x + w * 0.8} ${y - h * 0.14}C${x + w * 0.4} ${y + h * 0.03} ${x - w * 0.4} ${y + h * 0.03} ${x - w * 0.8} ${y - h * 0.14}Z`, c[1])
  + g(...[[-0.42, 0.42, 0.13], [0.02, 0.62, 0.16], [0.4, 0.38, 0.12], [-0.12, 0.27, 0.08], [0.2, 0.24, 0.06]].map(([a, b, r]) => `<ellipse cx="${f1(x + w * a)}" cy="${f1(y - h * b)}" rx="${f1(w * r)}" ry="${f1(w * r * 0.8)}" fill="${c[2]}"/>`));
const TEAL = ['#2fa9a0', '#6fe0c4', '#e2fff0'], GOLD = ['#d58a3c', '#ffc873', '#fff3cf'], VIO = ['#7a5cc4', '#b79cf0', '#f1e6ff'];
const shroom = (x, y, h, w, c, lean = 0) => [stalk(x, y + 20, h + 18, w * 0.2, '#b9d9c8', lean), cap(x + lean, y - h, w, w * 0.92, c)];
const bunch = (list) => ({ stalks: list.map((a) => shroom(...a)[0]).join(''), caps: list.map((a) => shroom(...a)[1]).join('') });
const farS = bunch([[182, 640, 60, 30, TEAL, 6], [226, 648, 34, 20, TEAL, 4], [742, 640, 74, 34, TEAL, -6], [790, 652, 42, 22, TEAL, 4]]);
const nearS = bunch([[130, 800, 150, 74, TEAL, 14], [222, 826, 72, 42, VIO, 8], [872, 800, 178, 80, VIO, -16], [778, 832, 66, 38, GOLD, -6]]);
const crystal = (x, y, h, w, a, c) => `<g transform="rotate(${a} ${x} ${y})">${p(`M${x - w} ${y}L${x - w * 0.9} ${y - h * 0.74}L${x} ${y - h}L${x + w} ${y - h * 0.68}L${x + w * 0.9} ${y}Z`, c[0])}${p(`M${x - w} ${y}L${x - w * 0.9} ${y - h * 0.74}L${x} ${y - h}L${x - w * 0.1} ${y}Z`, c[1])}</g>`;
const farF = line([640, 660, 665, 650, 660, 672, 660, 648, 655, 665, 650]);
const midF = line([700, 712, 735, 760, 772, 776, 770, 752, 730, 715, 700]);
const nearF = line([720, 768, 810, 836, 846, 850, 846, 834, 806, 764, 716]);
const vine = (x, y, h, c, seed) => { const r = rnd(seed); let s = `<path d="M${x} ${y}Q${x + 12} ${y + h * 0.5} ${x - 2} ${y + h}" stroke="${c}" stroke-width="4" fill="none"/>`; for (let i = 1; i < h / 20; i++) { const t = (i * 20) / h, vx = x + 24 * t * (1 - t), q = i % 2 ? 1 : -1; s += `<path transform="translate(${f1(vx)} ${f1(y + h * t)}) rotate(${f1(q > 0 ? 28 + r() * 20 : 152 - r() * 20)})" d="M0 0Q9 -9 22 0Q9 9 0 0Z" fill="${c}"/>`; } return g(s); };
export default {
  id: 'cave', w: 1000, h: 900, ground: 880, scale: 1.3,
  parts: [
    { name: 'sky', z: -3, svg: '<rect x="-30" y="-30" width="1060" height="960" fill="#bfeadb"/>' + holed(520, 400, 236, 296, 3, '#93d3c8') + holed(520, 410, 316, 350, 5, '#69b6b4') + holed(515, 420, 402, 392, 7, '#4a989f') },
    { name: 'shaft', z: -2.85, plain: true, glow: 0.5, svg: g(p('M470 -20H610L760 900H330Z', '#fff3c4', 'opacity=".42"')) + g(p('M505 -20H580L670 900H430Z', '#fffbe0', 'opacity=".46"')) },
    { name: 'far', z: -2.4, svg: holed(510, 420, 442, 376, 9, '#3a7f8d') + p(teeth(line([200, 150, 110, 80, 60, 50, 70, 90, 120, 160, 210]), 62, 190, 13), '#4c95a0') + p(stones(farF, 120, 110, 25), '#3f8791') + p(hill((x) => farF(x) + 18), '#59a7a2')
      + g(`<ellipse cx="530" cy="716" rx="230" ry="26" fill="#a5e4d6"/><ellipse cx="540" cy="712" rx="150" ry="14" fill="#dcfaea"/>`) },
    { name: 'farShrooms', z: -2.32, glow: 0.6, pivot: [500, 660], svg: farS.stalks + farS.caps },
    { name: 'mid', z: -1.7, svg: p(teeth(line([300, 210, 130, 70, 20, -10, 10, 50, 110, 200, 310]), 84, 210, 33), '#2b6373') + p(teeth(line([200, 130, 70, 20, -30, -60, -40, 0, 50, 120, 210]), 70, 170, 37), '#367687')
      + p('M-20 200C60 260 96 380 84 500C78 590 100 660 150 740V940H-20Z', '#2b6373') + p('M1020 210C940 280 900 380 918 500C926 590 900 660 846 740V940H1020Z', '#2b6373') + p('M-20 280C30 340 54 420 44 520C40 610 62 680 104 750V940H-20Z', '#367687') + p('M1020 290C970 350 944 420 956 520C962 610 938 680 896 750V940H1020Z', '#367687')
      + crystal(262, 756, 92, 15, -14, ['#5a57b0', '#8f8fe0']) + crystal(290, 760, 126, 19, 4, ['#6b66c6', '#a8a8f0']) + crystal(318, 764, 70, 13, 20, ['#5a57b0', '#8f8fe0']) + crystal(712, 764, 80, 14, -16, ['#5a57b0', '#8f8fe0']) + crystal(740, 760, 112, 17, 8, ['#6b66c6', '#a8a8f0'])
      + p(stones((x) => midF(x) + 10, 66, 60, 41), '#2f6c77') + p(scallop((x) => midF(x) + 14, 30, 16, 43), '#3f8a78') + p(fringe((x) => midF(x) + 34, 16, 12, 45), '#58a883') },
    { name: 'near', z: -1, svg: p(teeth(line([230, 130, 40, -20, -60, -80, -70, -30, 30, 120, 240]), 96, 190, 53), '#1d4557')
      + vine(196, 60, 170, '#3f8a68', 4) + vine(248, 30, 110, '#4b9a6e', 6) + vine(806, 50, 200, '#3f8a68', 8) + vine(756, 20, 100, '#4b9a6e', 10)
      + p('M-20 640C50 600 110 640 140 700C180 730 220 760 250 860V940H-20Z', '#24505f') + p('M1020 640C950 596 890 640 860 700C820 730 780 760 750 860V940H1020Z', '#24505f') + p('M-20 700C40 670 84 700 104 750C140 780 166 810 180 860V940H-20Z', '#306877') + p('M1020 700C960 670 916 700 896 750C860 780 834 810 820 860V940H1020Z', '#306877')
      + p(scallop(nearF, 34, 26, 61), '#2c6a5c') + nearS.stalks },
    { name: 'shrooms', z: -0.95, glow: 0.55, pivot: [500, 800], svg: nearS.caps },
    { name: 'moss', z: -0.9, svg: p(scallop((x) => nearF(x) + 18, 26, 18, 65), '#3d8a68') + p(fringe((x) => nearF(x) + 32, 15, 22, 67), '#5fae74') },
    { name: 'motes', z: -0.7, glow: 0.9, anim: 'float', pivot: [500, 500], svg: [[330, 520, 7], [402, 430, 5], [610, 470, 6], [668, 560, 8], [548, 330, 5], [452, 600, 5], [286, 420, 4], [716, 380, 4]].map(([x, y, r]) => p(burst(x, y, 4, r * 2, r * 0.8), '#eaffd8')).join('') },
    { name: 'wingL', z: 0.9, ...soft(p('M-20 -20H172C176 40 128 60 126 116C124 160 84 170 86 240C88 320 40 360 40 450C40 560 70 610 74 700C84 770 126 800 146 850C160 880 176 910 186 940H-20Z', '#16283c')
      + p('M-20 -20H124C126 40 84 66 80 120C74 180 40 190 40 260C40 340 6 390 8 470C10 580 30 640 38 720C52 790 88 820 104 866L122 940H-20Z', '#1d3a4c') + p(scallop((x) => 850 + x * 0.3, 24, 18, 71, -30, 176), '#23504f') + p(fringe((x) => 874 + x * 0.24, 13, 26, 73, -30, 184), '#2f6b5c')) },
    { name: 'wingR', z: 0.9, ...soft(p('M1020 -20H836C830 36 876 62 876 118C880 166 916 172 916 246C914 320 960 366 960 456C958 560 930 616 926 704C914 772 874 802 854 852C840 880 824 910 814 940H1020Z', '#16283c')
      + p('M1020 -20H884C880 40 918 66 922 124C928 180 962 194 962 266C962 340 994 394 992 474C990 580 970 640 962 722C948 790 912 822 896 868L878 940H1020Z', '#1d3a4c') + p(scallop((x) => 1150 - x * 0.3, 24, 18, 75, 826, 1030), '#23504f') + p(fringe((x) => 1114 - x * 0.24, 13, 26, 77, 818, 1030), '#2f6b5c')) },
  ],
};
