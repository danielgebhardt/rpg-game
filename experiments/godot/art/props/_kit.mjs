// Scissors and card for the props: small helpers that return SVG strings. All randomness is seeded.
import { mix, shade } from '../../tools/colors.mjs';
export { mix, shade };
export const rnd = (s) => { s = (s * 7919 + 13) % 2147483647; const f = () => ((s = (s * 16807) % 2147483647) / 2147483647); f(); f(); return f; };
export const n1 = (v) => +v.toFixed(1);
export const P = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
/** things printed (or glued flat) on one sheet */
export const G = (...s) => `<g>${s.flat().join('')}</g>`;
/** invisible margin inside a small G, so that the renderer's shadow has room */
export const pad = (x0, y0, x1, y1) => `<path d="M${n1(x0)} ${n1(y0)}L${n1(x1)} ${n1(y1)}" fill="none"/>`;
/** a pen line: only inside G */
export const L = (d, col, w = 2) => `<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
export const E = (cx, cy, rx, ry, fill, x = '') => `<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(rx)}" ry="${n1(ry ?? rx)}" fill="${fill}" ${x}/>`;
export const poly = (pts, fill, x = '') => P('M' + pts.map((p) => p.map(n1).join(' ')).join('L') + 'Z', fill, x);
/** a hand-cut rectangle: the corners are never quite square */
export const R = (x, y, w, h, fill, j = 1.2) => {
  const r = rnd(Math.round(x * 3 + y * 7 + w * 11 + h * 5) + 1), q = () => (r() - 0.5) * 2 * j;
  return poly([[x + q(), y + q()], [x + w + q(), y + q()], [x + w + q(), y + h + q()], [x + q(), y + h + q()]], fill);
};
export const at = (x, y, rot, s, svg) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(rot)}) scale(${s})">${svg}</g>`;
/** a round clump of leaves with a scalloped edge */
export function clump(cx, cy, rx, ry, n, seed, bite = 0.12) {
  const r = rnd(seed + 7); let d = '';
  const Q = (a, k) => [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k].map(n1).join(' ');
  const a0 = r() * 6.28;
  for (let i = 0; i <= n; i++) {
    const a = a0 + (i / n) * Math.PI * 2, m = a0 + ((i - 0.5) / n) * Math.PI * 2, out = 1 + bite * (0.6 + r() * 0.9);
    d += i === 0 ? `M${Q(a, 1 - bite * 0.4)}` : `Q${Q(m, out + bite)} ${Q(a, 1 - bite * 0.4)}`;
  }
  return d + 'Z';
}
/** one simple leaf from (0,0) pointing up */
export const LEAF = 'M0 0C-7 -6 -7 -16 0 -24C7 -16 7 -6 0 0Z';
export const leaf = (x, y, rot, s, fill, vein) => at(x, y, rot, s, P(LEAF, fill) + (vein ? L('M0 -2L0 -19', vein, 1.6) : ''));
/** leaves printed on a sheet of foliage */
export const speck = (cx, cy, rx, ry, n, seed, fill, s = 0.6) => { const r = rnd(seed); let o = ''; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + r(), k = 0.35 + r() * 0.5; o += leaf(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k + 6, (r() - 0.5) * 110, s * (0.8 + r() * 0.5), fill); } return o; };
/** a skirt of pine needles: apex, sloping sides and a fringed hem */
export function skirt(cx, top, bot, hw, teeth, seed, sag = 10, notch = 9) {
  const r = rnd(seed), pts = [];
  let d = `M${n1(cx)} ${n1(top)}C${n1(cx - hw * 0.14)} ${n1(top + (bot - top) * 0.5)} ${n1(cx - hw * 0.5)} ${n1(top + (bot - top) * 0.8)} ${n1(cx - hw)} ${n1(bot - sag * 0.4)}`;
  for (let i = 0; i < teeth; i++) {
    const u = (i + 1) / teeth, m = (i + 0.55) / teeth, X = (k) => cx - hw + k * hw * 2, Y = (k) => bot - sag * 0.4 + Math.sin(k * Math.PI) * sag;
    d += `Q${n1(X(m) - hw * 0.05)} ${n1(Y(m) + notch * (0.7 + r() * 0.7))} ${n1(X((i + 0.8) / teeth))} ${n1(Y(m) - notch * (i === teeth - 1 ? 0.1 : 0.5))}L${n1(X(u))} ${n1(Y(u) + (i === teeth - 1 ? 0 : 1))}`;
  }
  return d + `C${n1(cx + hw * 0.5)} ${n1(top + (bot - top) * 0.8)} ${n1(cx + hw * 0.14)} ${n1(top + (bot - top) * 0.5)} ${n1(cx)} ${n1(top)}Z`;
}
/** a cut stone: a many-sided lump with a flat foot if `flat` */
export function stone(cx, cy, rx, ry, n, seed, flat = 0) {
  const r = rnd(seed), pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.35, k = 0.86 + r() * 0.24; let y = cy + Math.sin(a) * ry * k; if (flat) y = Math.min(y, cy + ry * flat); pts.push([cx + Math.cos(a) * rx * k, y]); }
  // slightly rounded corners
  let d = '';
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], a = [p[0] * 0.78 + q[0] * 0.22, p[1] * 0.78 + q[1] * 0.22], b = [p[0] * 0.22 + q[0] * 0.78, p[1] * 0.22 + q[1] * 0.78]; d += (i ? `Q${p.map(n1).join(' ')} ` : 'M') + a.map(n1).join(' ') + 'L' + b.map(n1).join(' '); if (i === n - 1) d += `Q${pts[0].map(n1).join(' ')} ${n1(pts[0][0] * 0.78 + pts[1][0] * 0.22)} ${n1(pts[0][1] * 0.78 + pts[1][1] * 0.22)}`; }
  return d + 'Z';
}
/** three nested flames */
export const flameD = (x, y, w, h, lean = 0) => `M${n1(x)} ${n1(y)}C${n1(x - w * 0.62)} ${n1(y)} ${n1(x - w * 0.66)} ${n1(y - h * 0.36)} ${n1(x - w * 0.28)} ${n1(y - h * 0.58)}C${n1(x - w * 0.26)} ${n1(y - h * 0.44)} ${n1(x - w * 0.12)} ${n1(y - h * 0.42)} ${n1(x - w * 0.08)} ${n1(y - h * 0.5)}C${n1(x - w * 0.08)} ${n1(y - h * 0.74)} ${n1(x + lean)} ${n1(y - h * 0.86)} ${n1(x + w * 0.1 + lean)} ${n1(y - h)}C${n1(x + w * 0.2 + lean)} ${n1(y - h * 0.76)} ${n1(x + w * 0.6)} ${n1(y - h * 0.52)} ${n1(x + w * 0.54)} ${n1(y - h * 0.24)}C${n1(x + w * 0.5)} ${n1(y - h * 0.06)} ${n1(x + w * 0.26)} ${n1(y)} ${n1(x)} ${n1(y)}Z`;
export const FIRE = ['#e2562a', '#f59a34', '#ffd86a', '#fff3c4'];
export const flame = (x, y, w, h, c = FIRE, lean = 0) => P(flameD(x, y, w, h, lean), c[0]) + P(flameD(x, y - h * 0.03, w * 0.68, h * 0.7, lean * 0.6), c[1]) + P(flameD(x, y - h * 0.05, w * 0.4, h * 0.42, 0), c[2]);
/** a blade of grass from (x,y) */
export const blade = (x, y, w, h, bend, fill) => P(`M${n1(x - w / 2)} ${n1(y)}Q${n1(x - w * 0.4 + bend * 0.15)} ${n1(y - h * 0.6)} ${n1(x + bend)} ${n1(y - h)}Q${n1(x + w * 0.6 + bend * 0.3)} ${n1(y - h * 0.5)} ${n1(x + w / 2)} ${n1(y)}Z`, fill);
/** wood grain printed inside a box */
export const grain = (x, y, w, h, n, seed, col, vert = false) => { const r = rnd(seed); let s = ''; for (let i = 0; i < n; i++) { if (vert) { const X = x + r() * w, Y = y + r() * h * 0.5, l = h * (0.2 + r() * 0.35); s += L(`M${n1(X)} ${n1(Y)}q${n1((r() - 0.5) * 3)} ${n1(l / 2)} 0 ${n1(l)}`, col, 1.3); } else { const X = x + r() * w * 0.5, Y = y + r() * h, l = w * (0.2 + r() * 0.35); s += L(`M${n1(X)} ${n1(Y)}q${n1(l / 2)} ${n1((r() - 0.5) * 3)} ${n1(l)} 0`, col, 1.3); } } return s; };
/** a sheet with a torn upper edge: the white core of the card shows along the tear. pts = ridge from left to right */
export function torn(pts, bottom, fill, seed, core = '#f3e6cf', lip = 3.2, rough = 2.4) {
  const r = rnd(seed), a = [];
  for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], len = Math.hypot(x1 - x0, y1 - y0), k = Math.max(1, Math.round(len / 7)); for (let j = 0; j < k; j++) { const u = j / k, e = j ? rough : 0; a.push([x0 + (x1 - x0) * u + (r() - 0.5) * e, y0 + (y1 - y0) * u + (r() - 0.5) * 2 * e]); } }
  a.push(pts[pts.length - 1]);
  const x0 = pts[0][0], x1 = pts[pts.length - 1][0], close = (q) => [...q, [x1, bottom], [x0, bottom]];
  const inner = a.map(([x, y]) => [x, y + lip * (0.35 + r() * 1.1)]);
  return G(poly(close(a), core), poly(close(inner), fill));
}
/** shingles printed on a roof: rows of little arcs between two slanted sides */
export const shingles = (x0, x1, y0, y1, inset, col, rows = 3, step = 10) => { let s = ''; for (let i = 1; i <= rows; i++) { const u = i / (rows + 1), y = y0 + (y1 - y0) * u, a = x0 + inset * (1 - u), b = x1 - inset * (1 - u); let d = `M${n1(a + 2 + (i % 2) * step / 2)} ${n1(y)}`; for (let x = a + 2 + (i % 2) * step / 2; x + step < b; x += step) d += `q${step / 2} ${step * 0.6} ${step} 0`; s += L(d, col, 1.5); } return s; };
