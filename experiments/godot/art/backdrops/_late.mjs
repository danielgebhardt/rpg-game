// Stage-building shared by the backdrops of the later lands: halls, arches, floors, wings.
export * from './_lib.mjs';
import { p, g, rnd, f1, clump, line } from './_lib.mjs';
export { limb, star, flame, ln, el, rc, pl, range } from '../props/_latelib.mjs';
import { limb, star, flame, ln, el, rc, pl, range } from '../props/_latelib.mjs';
export const rect = (fill) => `<rect x="-30" y="-30" width="1060" height="960" fill="${fill}"/>`;
/** a sky of nested rounds of light about (cx, cy) */
export const rings = (cx, cy, list, seed = 3, bite = 0.02) => list.map(([r, c], i) => p(clump(cx, cy, r, r * 0.94, Math.round(16 + r / 26), seed + i * 2, bite), c)).join('');
export const mir = (s) => `<g><g transform="translate(1000 0) scale(-1 1)">${s}</g></g>`;
/** a side wing: how far in it reaches at evenly spaced heights; jag makes it rocky, bump leafy */
export function wing(ws, fill, seed = 1, jag = 0, bump = 0) {
  const f = line(ws, -30, 940), r = rnd(seed); let d = 'M-30 -30', y = -30; const st = jag || bump ? 46 : 24; d += `L${f1(f(y))} ${y}`; let px = f(y);
  while (y < 940) { const ny = Math.min(940, y + st * (0.6 + r() * 0.8)), nx = f(ny) + (jag ? (r() - 0.5) * jag * 2 : 0); d += bump ? `C${f1(px + bump)} ${f1(y)} ${f1(nx + bump)} ${f1(ny)} ${f1(nx)} ${f1(ny)}` : `L${f1(nx)} ${f1(ny)}`; y = ny; px = nx; }
  return p(d + 'L-30 940Z', fill);
}
export const wings = (sheets, left = '', right = '') => [{ name: 'wingL', z: 0.9, svg: sheets.join('') + left }, { name: 'wingR', z: 0.9, svg: sheets.map(mir).join('') + right }];
/** the outline of a round (or pointed) arch opening */
export const arch = (x, w, top, bot, pt = 0) => pt ? `M${x} ${bot}V${top + w * 0.8}Q${x + w * 0.04} ${top + w * 0.28} ${x + w / 2} ${top}Q${x + w * 0.96} ${top + w * 0.28} ${x + w} ${top + w * 0.8}V${bot}Z` : `M${x} ${bot}V${top + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${top + w / 2}V${bot}Z`;
/** a wall with holes cut in it */
export const wall = (holes, fill, top = -30, bot = 940) => `<path fill-rule="evenodd" d="M-30 ${top}H1030V${bot}H-30Z${holes.join('')}" fill="${fill}"/>`;
/** a flagged floor running back to a line at y */
export const floor = (y, fill, joint, rows = 6, cols = 9, x = '') => g(p(`M-30 ${y}H1030V940H-30Z`, fill), range(rows, (i) => { const t = (i / rows) ** 1.7, yy = y + 6 + t * (900 - y); return ln(`M-30 ${f1(yy)}H1030V${f1(yy + 0.1)}`, joint, 1.6 + t * 3); }), range(cols * 2 + 1, (i) => { const k = i - cols; return ln(`M${500 + k * 62} ${y}L${500 + k * 190} 940`, joint, 2.4); }), x);
/** courses of stone printed on a wall */
export const stones = (x, y, w, h, rows, cols, col, seed = 2, keep = 0.5, avoid = []) => { const r = rnd(seed); return g(range(rows * cols, (i) => { if (r() > keep) return ''; const a = (i / cols) | 0, b = i % cols, bw = w / cols, bh = h / rows, X = x + b * bw + (a % 2 ? bw / 2 : 0), Y = y + a * bh; if (avoid.some(([l, t, q, u]) => X + bw > l && X < q && Y + bh > t && Y < u)) return ''; return `<rect x="${f1(x + b * bw + (a % 2 ? bw / 2 : 0) + 3)}" y="${f1(y + a * bh + 3)}" width="${f1(bw - 6)}" height="${f1(bh - 6)}" rx="4" fill="${col}"/>`; })); };
export const pillar = (x, w, top, bot, c, flute = 3) => g(p(`M${x - w / 2} ${top}H${x + w / 2}L${x + w * 0.56} ${bot}H${x - w * 0.56}Z`, c[0]), range(flute, (i) => rc(x - w * 0.34 + (i * w * 0.68) / flute, top + 26, w * 0.68 / flute * 0.5, bot - top - 52, c[1], 6))) + p(`M${x - w * 0.8} ${top - 6}H${x + w * 0.8}L${x + w * 0.56} ${top + 26}H${x - w * 0.56}Z`, c[2]) + p(`M${x - w * 0.62} ${bot - 26}H${x + w * 0.62}L${x + w * 0.86} ${bot + 8}H${x - w * 0.86}Z`, c[2]);
export const motes = (list, c, n = 4) => list.map(([x, y, r]) => star(x, y, r * 2, r * 0.75, n, c)).join('');
export const chain = (x, y, n, c, s = 1) => range(n, (i) => i % 2 ? rc(x - 2.4 * s, y + i * 15 * s, 4.8 * s, 20 * s, c, 2) : `<ellipse cx="${x}" cy="${f1(y + i * 15 * s + 9 * s)}" rx="${7 * s}" ry="${11 * s}" fill="none" stroke="${c}" stroke-width="${4 * s}"/>`);
export const crag = (pts, f1c, f2c) => g(pl(pts, f1c), f2c);
/** a mountain with a snow or light cap */
export const peak = (x, y, w, h, c, cap, seed) => { const r = rnd(seed), k = 0.32; const l = (t) => x - w * t, q = (t) => x + w * t; return g(p(`M${x - w} ${y}L${l(0.55)} ${y - h * 0.5}L${l(0.4)} ${y - h * 0.56}L${x} ${y - h}L${q(0.34)} ${y - h * 0.6}L${q(0.52)} ${y - h * 0.52}L${x + w} ${y}Z`, c[0]), p(`M${x} ${y - h}L${q(0.34)} ${y - h * 0.6}L${q(0.52)} ${y - h * 0.52}L${x + w} ${y}H${x + w * 0.1}L${q(0.16)} ${y - h * 0.4}L${x - w * 0.04} ${y - h * 0.6}Z`, c[1])) + (cap ? p(`M${x} ${y - h - 3}L${l(k)} ${y - h * (1 - k * 1.05)}L${l(0.2)} ${y - h * (0.7 - r() * 0.06)}L${l(0.1)} ${y - h * 0.76}L${x} ${y - h * 0.6}L${q(0.1)} ${y - h * 0.74}L${q(0.2)} ${y - h * 0.64}L${q(k * 0.88)} ${y - h * 0.68}Z`, cap) : ''); };
