// Small paper-cutting tools shared by the late-*.mjs props and the late backdrops.
export const rnd = (s) => { s = (s * 7919 + 13) % 2147483647; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const f = (v) => +v.toFixed(1);
export const p = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
export const el = (cx, cy, rx, ry, fill, x = '') => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${x}/>`;
export const rc = (x, y, w, h, fill, r = 0) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${fill}"/>`;
export const pl = (pts, fill, x = '') => `<polygon points="${pts.map((q) => q.map(f).join(',')).join(' ')}" fill="${fill}" ${x}/>`;
export const ln = (d, col, w = 2, x = '') => `<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
export const g = (...s) => `<g>${s.join('')}</g>`;
export const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
/** a smooth curve through points, sampled */
export function curve(pts, per = 8) {
  const out = [], q = [pts[0], ...pts, pts.at(-1)];
  for (let i = 1; i < q.length - 2; i++) for (let k = 0; k < per; k++) {
    const t = k / per, [a, b, c, d] = [q[i - 1], q[i], q[i + 1], q[i + 2]];
    out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  out.push(pts.at(-1)); return out;
}
/** outline of a tapering limb (branch, tail, tendril) through the points, as path data */
export function limb(pts, w0, w1, bump = 0) {
  const c = curve(pts), L = [], R = [];
  c.forEach((q, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = i / (c.length - 1), w = (w0 + (w1 - w0) * t) / 2 * (1 + bump * Math.sin(i * 1.7)), nx = -(b[1] - a[1]) / n, ny = (b[0] - a[0]) / n;
    L.push([q[0] + nx * w, q[1] + ny * w]); R.push([q[0] - nx * w, q[1] - ny * w]);
  });
  return 'M' + [...L, ...R.reverse()].map((q) => q.map(f).join(' ')).join('L') + 'Z';
}
export function clump(cx, cy, rx, ry, n, seed, bite = 0.14) {
  const r = rnd(seed + 7); let d = '';
  const P = (a, k) => [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k].map(f).join(' ');
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, m = ((i - 0.5) / n) * Math.PI * 2, out = 1 + bite * (0.7 + r() * 0.8);
    d += i === 0 ? `M${P(a, 1 - bite * 0.4)}` : `Q${P(m, out + bite)} ${P(a, 1 - bite * 0.4)}`;
  }
  return d + 'Z';
}
export const leafD = 'M0 0Q5 -5 13 0Q5 5 0 0Z';
export const leaf = (x, y, rot, s, fill, d = leafD) => `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${s})" d="${d}" fill="${fill}"/>`;
export const leaves = (cx, cy, rx, ry, n, seed, fill, s = 1) => { const r = rnd(seed); return g(range(n, () => { const a = r() * 6.28, k = Math.sqrt(r()) * 0.82; return leaf(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, -90 + (r() - 0.5) * 130, s * (0.8 + r() * 0.5), Array.isArray(fill) ? fill[(r() * fill.length) | 0] : fill); })); };
export const star = (cx, cy, R, r2, n, fill, rot = -90, x = '') => pl(Array.from({ length: n * 2 }, (_, i) => { const a = (rot + (i * 180) / n) * Math.PI / 180, q = i % 2 ? r2 : R; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }), fill, x);
/** a flame standing on (x, y) */
export const flame = (x, y, w, h, fill) => p(`M${f(x)} ${f(y)}C${f(x - w * 0.7)} ${f(y)} ${f(x - w * 0.6)} ${f(y - h * 0.42)} ${f(x - w * 0.22)} ${f(y - h * 0.62)}C${f(x - w * 0.05)} ${f(y - h * 0.74)} ${f(x + w * 0.02)} ${f(y - h * 0.86)} ${f(x + w * 0.08)} ${f(y - h)}C${f(x + w * 0.3)} ${f(y - h * 0.74)} ${f(x + w * 0.66)} ${f(y - h * 0.42)} ${f(x + w * 0.48)} ${f(y - h * 0.16)}C${f(x + w * 0.4)} ${f(y - h * 0.03)} ${f(x + w * 0.2)} ${f(y)} ${f(x)} ${f(y)}Z`, fill);
/** a strip with a scalloped lower edge from x0 to x1 */
export function scallop(x0, x1, top, bot, n, dip) { const w = (x1 - x0) / n; let d = `M${f(x0)} ${top}L${f(x1)} ${top}L${f(x1)} ${bot}`; for (let i = n; i > 0; i--) d += `Q${f(x0 + (i - 0.5) * w)} ${f(bot + dip * 2)} ${f(x0 + (i - 1) * w)} ${bot}`; return d + 'Z'; }
/** printed brick or stone courses */
export const courses = (x, y, w, h, rows, cols, col, sw = 1.6) => g(range(rows + 1, (i) => i && i < rows + 0 ? ln(`M${x} ${f(y + (h * i) / rows)}L${x + w} ${f(y + (h * i) / rows)}`, col, sw) : '') + range(rows, (i) => range(cols, (k) => { const vx = x + ((k + (i % 2 ? 0.5 : 0)) * w) / cols; return vx > x + 2 && vx < x + w - 2 ? ln(`M${f(vx)} ${f(y + (h * i) / rows)}L${f(vx)} ${f(y + (h * (i + 1)) / rows)}`, col, sw) : ''; })));
export { f };
