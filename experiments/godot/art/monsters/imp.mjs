// A gleeful little devil caught mid-hop, all ears and elbows. What it carries (and what it is made of) depends on where it lives.
import { S, P, G, el, poly, stack, tube, band, spines, flame, claw, smooth, line, at, place, T, crystal, icicles, puff, pol, feather } from './_shears.mjs';
export default {
  id: 'imp', w: 244, h: 220, ground: 212,
  parts: (c, id) => {
    const is = (...a) => a.includes(id), stone = is('gargoyle', 'nightgargoyle');
    const eyeC = { gargoyle: '#ffd27a', nightgargoyle: '#c8a0ff', hollowimp: '#d8f0a0', frostimp: '#f4fcff', umbraling: '#ff9ad0' }[id] ?? '#ffe08a';
    const belly = stone ? c.t(0.22) : c.mix(c.t(0.45), '#ffd9a0', 0.3), bone = is('frostimp') ? '#dff2f6' : is('umbraling') ? '#c8a8f0' : stone ? c.t(0.4) : '#f2e2c0';
    const big = stone ? 1.28 : is('umbraling') ? 1.1 : 1;
    const wing = (rx, ry, d, dk) => { const q = (x, y, z) => [rx + x * d * big, ry + y * big, z]; const o = [q(0, 0, 1), q(-18, -46), q(-26, -62, 1), q(-50, -56), q(-78, -40, 1), q(-62, -26), q(-70, -4, 1), q(-46, -6), q(-40, 16, 1), q(-22, 6), q(4, 18, 1)];
      const w = q(-26, -60); return S(o, c.t(dk - 0.5)) + S(o.map(([x, y, z]) => [x + (rx - 30 * d - x) * 0.14, y + (ry - 24 - y) * 0.14, z]), c.t(dk - 0.22)) + [q(-78, -40), q(-70, -4), q(-40, 16)].map((t) => P(tube([[w[0], w[1], 3.4], [(w[0] + t[0]) / 2 - 2, (w[1] + t[1]) / 2 - 3, 2.6], [t[0], t[1], 1]]), c.t(dk - 0.05))).join('') + P(tube([[rx, ry + 4, 5], [rx - 16 * d, ry - 36 * big, 4], [w[0], w[1], 3.6]]), c.t(dk)); };
    const hand = (x, y, a, k) => S([[x - 8, y - 7], [x + 4, y - 9], [x + 10, y], [x + 4, y + 9], [x - 8, y + 7]], c.t(k)) + [-38, 0, 38].map((d) => claw(...pol(x, y, a + d, 6), a + d, 13, 7, 0.2, bone)).join('');
    const foot = (x, y, k, r) => T(S([[x - 10, y - 8], [x + 4, y - 10], [x + 20, y - 2], [x + 20, y + 5], [x - 8, y + 5]], c.t(k)) + [6, 14, 21].map((d) => claw(x + d, y + 1, 12, 9, 6, 0.3, bone)).join(''), `rotate(${r} ${x} ${y})`);
    const ear = (x, y, a, k) => P(feather(x, y, a, 48, 24, -0.18), c.t(k - 0.25)) + P(feather(...pol(x, y, a, 5), a, 36, 14, -0.18), is('hollowimp') ? '#3a2a4a' : c.mix(c.t(k), '#d06a7a', stone ? 0 : 0.45));
    const tail = [[84, 158, 7], [54, 184, 6], [20, 190, 5], [-6, 174, 4], [-10, 150, 3]];
    const body = [[104, 116, 21], [94, 136, 27], [86, 156, 23]];
    let held;
    if (is('frostimp')) held = { a: 'float', g: 0.5, svg: P(smooth(Array.from({ length: 12 }, (_, i) => pol(178, 66, i * 30, i % 2 ? 9 : 21)), true, 0.3), '#8fc8e8') + crystal(178, 66, -90, 22, 9, '#8fc8e8', '#c8e8f4', '#fff8e8') + crystal(178, 66, 30, 20, 9, '#8fc8e8', '#c8e8f4', '#fff8e8') + crystal(178, 66, 150, 20, 9, '#8fc8e8', '#c8e8f4', '#fff8e8') };
    else if (is('hollowimp')) held = { a: 'flicker', g: 0.9, svg: G(P('M172 56L186 56L192 78L166 78Z', '#8fb85a'), P(flame(179, 78, 14, 20, 3), '#f4ffc0')) + G(P('M162 78H196V84H162Z', '#4a3a3a'), P('M168 57Q179 40 190 57Z', '#4a3a3a'), '<path d="M179 48V38M179 78V56" stroke="#4a3a3a" stroke-width="2.4"/>') };
    else if (is('umbraling')) held = { a: 'spin', g: 0.6, svg: P(smooth(Array.from({ length: 16 }, (_, i) => pol(178, 66, i * 22.5, i % 2 ? 15 : 24)), true, 0.5), '#7a4fc0') + el(178, 66, 15, 15, '#231630') + P('M184 57A11 11 0 1 0 184 75A9 9 0 1 1 184 57Z', '#d8b8ff') };
    else if (!stone) held = { a: 'flicker', g: 1, svg: P(flame(178, 80, 42, 60, 2), '#ff6a2a') + P(flame(178, 80, 27, 42, 5), '#ffb03a') + P(flame(178, 79, 14, 24, 9), '#ffeaa8') };
    const cracks = stone ? G(line([[88, 128, 1], [94, 138, 1], [90, 146, 1], [98, 156, 1]], c.t(-0.55), 2), line([[108, 52, 1], [114, 62, 1], [110, 70, 1]], c.t(-0.55), 2)) : '';
    return place([
      { name: 'farwing', z: -0.16, pivot: [106, 118], anim: 'flap', svg: wing(112, 116, -0.62, -0.32) },
      { name: 'wing', z: -0.12, pivot: [82, 122], anim: 'flap', svg: wing(84, 124, 1, 0) },
      { name: 'tail', z: -0.08, pivot: [84, 158], anim: 'tail', svg: is('hollowimp', 'umbraling') ? stack(tail, [[c.t(-0.35), 1]]) + P(flame(-10, 156, 20, 36, 2, -0.1), c.t(-0.1)) : stack(tail, [[c.t(-0.3), 1], [c.t(-0.02), 0.5, -1, -1]]) + S([[-10, 154, 1], [-28, 148, 1], [-20, 136], [-14, 116, 1], [-2, 136], [8, 144, 1], [-4, 146]], c.t(-0.5)) + S([[-10, 146, 1], [-18, 142], [-13, 126, 1], [-4, 140]], c.t(0)) },
      { name: 'farleg', z: -0.05, pivot: [100, 164], anim: '', svg: stack([[100, 160, 14], [128, 166, 11], [126, 188, 7]], [[c.t(-0.4), 1]]) + foot(126, 192, -0.34, 18) },
      { name: 'fararm', z: -0.04, pivot: [116, 118], anim: 'sway', svg: stack([[114, 116, 9], [136, 128, 7], [156, 118, 6]], [[c.t(-0.36), 1]]) + hand(160, 116, -20, -0.3) },
      { name: 'body', z: 0, pivot: [92, 208], anim: 'breathe', svg: stack(body, [[c.t(-0.32), 1], [c.t(-0.05), 0.84, -1, -2]]) + P(band(body, -0.9, 0.12, 0.06, 0.96), belly) + (is('hollowimp') ? S([[96, 128], [110, 122], [116, 136], [106, 152], [92, 148]], '#2a1c38') : G([0.25, 0.45, 0.65, 0.82].map((t) => P(band(body, -0.88, 0.1, t, t + 0.035), c.mix(belly, c.t(-0.4), 0.45)))))
        + cracks + (is('bellowsimp') ? P(tube([[74, 118, 3], [100, 134, 3], [116, 148, 3]]), '#5a3524') : '') + (is('frostimp') ? S([[80, 112], [100, 100], [124, 106], [126, 118], [112, 116], [104, 124], [94, 116], [82, 122]], '#f4f2ee') : '') },
      { name: 'nearleg', z: 0.05, pivot: [84, 168], anim: '', svg: stack([[82, 164, 19], [60, 178, 13], [82, 198, 8]], [[c.t(-0.18), 1], [c.t(0.08), 0.62, -2, -2]]) + foot(82, 206, 0, 0) },
      is('bellowsimp') && { name: 'bellows', z: 0.06, pivot: [70, 130], anim: 'squash', parent: 'body', svg: S([[40, 110, 1], [60, 98], [86, 104], [92, 118, 1], [86, 136], [62, 146], [42, 140, 1]], '#6b4030') + G(poly([[46, 114], [56, 108], [58, 138], [48, 136]], '#d8a060'), poly([[62, 106], [70, 104], [72, 140], [64, 142]], '#d8a060'), poly([[76, 106], [82, 109], [83, 133], [78, 137]], '#d8a060')) + S([[88, 112], [104, 118], [116, 116, 1], [116, 126, 1], [102, 126], [90, 128]], '#e8b04a') },
      { name: 'head', z: 0.1, pivot: [108, 104], anim: 'look', parent: 'body', svg:
        ear(136, 74, -28, -0.2) + ear(84, 76, 205, 0)
        + (is('frostimp') ? crystal(90, 50, 242, 32, 12, '#6aa8d0', '#a4d4ea', '#eefaff') + crystal(126, 48, 292, 30, 12, '#6aa8d0', '#a4d4ea', '#eefaff') + crystal(108, 44, 268, 26, 11, '#6aa8d0', '#a4d4ea', '#eefaff') : claw(90, 54, 238, 40, 15, 0.42, bone) + claw(130, 52, 302, 36, 14, -0.42, bone))
        + S([[74, 74], [80, 50], [106, 38], [134, 46], [146, 70], [140, 92], [122, 108], [106, 114, 1], [90, 106], [78, 94]], c.t(-0.2))
        + S([[80, 73], [86, 54], [106, 44], [128, 50], [138, 68], [132, 86], [118, 100], [104, 105], [90, 98], [82, 88]], c.t(0.12))
        + S([[88, 60], [104, 50], [122, 53], [118, 60], [104, 60], [92, 68]], c.t(0.34))
        + G(S([[88, 72, 1], [102, 74], [108, 84, 1], [98, 87], [89, 82]], '#231630'), S([[118, 84, 1], [124, 72], [136, 66, 1], [135, 78], [126, 86]], '#231630'), S([[91, 74, 1], [101, 76], [105, 83, 1], [98, 85], [92, 81]], eyeC), S([[121, 83, 1], [126, 74], [134, 69, 1], [133, 77], [126, 83]], eyeC), is('hollowimp') ? '' : el(100, 80, 2, 3.6, '#231630', -14) + el(127, 78.5, 2, 3.8, '#231630', 14)) + (is('hollowimp') ? '' : S([[108, 82], [116, 80], [121, 90, 1], [112, 91]], c.t(-0.02))) },
      { name: 'grin', z: 0.115, pivot: [112, 94], anim: 'jaw', parent: 'head', svg: G(S([[92, 92, 1], [112, 97], [133, 86, 1], [126, 102], [111, 108], [98, 102]], '#3a1a34'), S([[104, 104], [114, 100], [122, 102], [112, 107]], '#c0405a'), [[96, 93.5], [103, 95.5], [110, 96.5], [117, 95.5], [124, 91.5]].map(([x, y]) => poly([[x - 2.8, y - 1], [x + 3, y - 0.6], [x + 0.4, y + 6]], '#fff8e8'))) },
      { name: 'neararm', z: 0.14, pivot: [100, 124], anim: 'arm', svg: stone ? stack([[92, 124, 10], [102, 148, 8], [126, 150, 7]], [[c.t(-0.15), 1], [c.t(0.1), 0.6, -1, -2]]) + hand(134, 148, 0, 0.05)
        : stack([[94, 124, 10], [132, 122, 8], [164, 98, 6.5]], [[c.t(-0.15), 1], [c.t(0.12), 0.6, -1, -2]]) + hand(170, 90, -76, 0.05) },
      held && { name: 'held', z: 0.17, pivot: [178, 66], anim: held.a, parent: 'neararm', glow: held.g, svg: held.svg },
    ].filter(Boolean), 34, 0);
  },
};
