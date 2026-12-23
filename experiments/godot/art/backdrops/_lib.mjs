// Scissors for scenery: seeded cut edges, clouds, trees, houses. All return SVG path data unless named otherwise.
export const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export const f1 = (v) => (+v).toFixed(1);
/** a smooth height line through evenly spaced ys */
export const line = (ys, x0 = -40, x1 = 1040) => (x) => {
  const n = ys.length - 1, u = Math.min(n - 1e-6, Math.max(0, ((x - x0) / (x1 - x0)) * n)), i = Math.floor(u), t = u - i;
  const p = (k) => ys[Math.min(n, Math.max(0, k))], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
};
const close = (d, x0, x1, bot) => `${d}L${x1} ${bot}L${x0} ${bot}Z`;
/** smooth sheet: everything below the line */
export function hill(f, x0 = -40, x1 = 1040, bot = 940, step = 30) {
  let d = `M${x0} ${f1(f(x0))}`; for (let x = x0 + step; x <= x1; x += step) d += `L${x} ${f1(f(x))}`; return close(d, x0, x1, bot);
}
/** round leafy bumps along the line */
export function scallop(f, step, h, seed, x0 = -40, x1 = 1040, bot = 940) {
  const r = rnd(seed); let x = x0, d = `M${x0} ${f1(f(x0))}`;
  while (x < x1) { const s = step * (0.6 + r() * 0.8), k = h * (0.6 + r() * 0.8), nx = x + s; d += `C${f1(x - s * 0.1)} ${f1(f(x) - k)} ${f1(nx + s * 0.1)} ${f1(f(nx) - k)} ${f1(nx)} ${f1(f(nx))}`; x = nx; }
  return close(d, x0, f1(x), bot);
}
/** blades of grass along the line */
export function fringe(f, step, h, seed, x0 = -40, x1 = 1040, bot = 940) {
  const r = rnd(seed); let x = x0, d = `M${x0} ${f1(f(x0))}`;
  while (x < x1) { const s = step * (0.6 + r() * 0.8), k = h * (0.35 + r() * 0.9), nx = x + s, tx = x + s * (0.5 + (r() - 0.5) * 1.6); d += `Q${f1(x + s * 0.3)} ${f1(f(x) - k * 0.5)} ${f1(tx)} ${f1(f(x) - k)}Q${f1(x + s * 0.8)} ${f1(f(nx) - k * 0.4)} ${f1(nx)} ${f1(f(nx))}`; x = nx; }
  return close(d, x0, f1(x), bot);
}
/** pine tops along the line */
export function pines(f, step, h, seed, x0 = -40, x1 = 1040, bot = 940) {
  const r = rnd(seed); let x = x0, d = `M${x0} ${f1(f(x0))}`;
  while (x < x1) {
    const s = step * (0.7 + r() * 0.6), k = h * (0.55 + r() * 0.8), nx = x + s, m = x + s / 2, y0 = f(x), y1 = f(nx), t = Math.min(y0, y1) - k;
    d += `L${f1(x + s * 0.24)} ${f1(y0 - k * 0.34)}L${f1(x + s * 0.12)} ${f1(y0 - k * 0.32)}L${f1(x + s * 0.34)} ${f1(y0 - k * 0.66)}L${f1(x + s * 0.26)} ${f1(y0 - k * 0.64)}L${f1(m)} ${f1(t)}L${f1(x + s * 0.74)} ${f1(y1 - k * 0.64)}L${f1(x + s * 0.66)} ${f1(y1 - k * 0.66)}L${f1(x + s * 0.88)} ${f1(y1 - k * 0.32)}L${f1(x + s * 0.76)} ${f1(y1 - k * 0.34)}L${f1(nx)} ${f1(y1)}`; x = nx;
  }
  return close(d, x0, f1(x), bot);
}
/** a cloud with a nearly flat belly */
export function cloud(x, y, w, h, n, seed) {
  const r = rnd(seed); let d = `M${x} ${y}`, px = x, py = y;
  for (let i = 1; i <= n; i++) { const u = i / n, nx = x + w * u, ny = y - Math.sin(u * Math.PI) * h * (0.55 + r() * 0.3), k = (w / n) * (0.75 + r() * 0.4); d += `C${f1(px - k * 0.12)} ${f1(Math.min(py, ny) - k)} ${f1(nx + k * 0.12)} ${f1(Math.min(py, ny) - k)} ${f1(nx)} ${f1(i === n ? y : ny)}`; px = nx; py = i === n ? y : ny; }
  return d + `C${x + w * 0.8} ${y + h * 0.2} ${x + w * 0.6} ${y - h * 0.02} ${x + w * 0.45} ${y + h * 0.1}C${x + w * 0.3} ${y + h * 0.2} ${x + w * 0.1} ${y + h * 0.12} ${x} ${y}Z`;
}
/** a round leafy crown */
export function clump(cx, cy, rx, ry, n, seed, bite = 0.12) {
  const r = rnd(seed + 7); let d = ''; const P = (a, k) => [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k].map(f1).join(' ');
  for (let i = 0; i <= n; i++) { const a = (i / n) * 6.2832, m = ((i - 0.5) / n) * 6.2832, o = 1 + bite * (1.6 + r()); d += i ? `Q${P(m, o)} ${P(a, 1 - bite * 0.4)}` : `M${P(a, 1 - bite * 0.4)}`; }
  return d + 'Z';
}
/** scattered leaf cuts printed on one sheet */
export function leaves(cx, cy, rx, ry, n, seed, fill, L = 16) {
  const r = rnd(seed); let s = '';
  for (let i = 0; i < n; i++) { const a = r() * 6.28, k = Math.sqrt(r()); s += `M0 0Q${L * 0.45} ${-L * 0.36} ${L} 0Q${L * 0.45} ${L * 0.36} 0 0Z`.replace(/^/, `<path transform="translate(${f1(cx + Math.cos(a) * rx * k)} ${f1(cy + Math.sin(a) * ry * k)}) rotate(${f1(-90 + (r() - 0.5) * 130)})" d="`) + `" fill="${fill}"/>`; }
  return s;
}
export const p = (d, fill, x = '') => `<path d="${d}" fill="${fill}"${x ? ' ' + x : ''}/>`;
export const g = (...s) => `<g>${s.join('')}</g>`;
/** star burst: n points, radii a (tips) and b */
export function burst(cx, cy, n, a, b, seed = 0, jit = 0, turn = -Math.PI / 2) {
  const r = rnd(seed + 11); let d = '';
  for (let i = 0; i < n * 2; i++) { const t = turn + (i / (n * 2)) * 6.28318, k = (i % 2 ? b : a) * (1 + (r() - 0.5) * jit); d += `${i ? 'L' : 'M'}${f1(cx + Math.cos(t) * k)} ${f1(cy + Math.sin(t) * k)}`; }
  return d + 'Z';
}
/** a little house: wall (one sheet, windows printed on it) and roof (another) */
export function house(x, y, w, h, wall, roof, win, o = {}) {
  const rh = o.rh ?? h * 0.8, e = w * 0.12;
  const wx = (k) => x + w * k, s = w * 0.17;
  return g(p(`M${x} ${y + 14}L${x} ${y - h}L${x + w / 2} ${y - h - rh * 0.8}L${x + w} ${y - h}L${x + w} ${y + 14}Z`, wall), p(`M${x + w * 0.72} ${y - h - rh * 0.4}L${x + w} ${y - h}L${x + w} ${y + 14}L${x + w * 0.72} ${y + 14}Z`, o.side ?? 'rgba(50,30,70,0.13)'),
    ...(o.wins ?? [0.2, 0.62]).map((k) => `<rect x="${f1(wx(k))}" y="${f1(y - h * 0.72)}" width="${f1(s)}" height="${f1(h * 0.34)}" rx="${f1(s * 0.3)}" fill="${win}"/>`)) +
    (o.chim ? p(`M${wx(0.72)} ${y - h - rh * 0.2}V${y - h - rh * 1.05}H${wx(0.86)}V${y - h}Z`, o.chim) : '') +
    p(`M${x - e} ${y - h + 4}Q${x + w * 0.3} ${y - h - rh * 0.6} ${x + w / 2} ${y - h - rh}Q${x + w * 0.7} ${y - h - rh * 0.6} ${x + w + e} ${y - h + 4}L${x + w + e * 0.2} ${y - h + 6}Q${x + w * 0.65} ${y - h - rh * 0.4} ${x + w / 2} ${y - h - rh * 0.62}Q${x + w * 0.35} ${y - h - rh * 0.4} ${x - e * 0.2} ${y - h + 6}Z`, roof);
}
/** a solid roof, for houses seen side-on */
export const sideHouse = (x, y, w, h, wall, roof, win, n = 2) => g(`<rect x="${x}" y="${y - h}" width="${w}" height="${h + 14}" fill="${wall}"/>`, ...Array.from({ length: n }, (_, i) => `<rect x="${f1(x + w * ((i + 0.5) / n) - w * 0.06)}" y="${f1(y - h * 0.7)}" width="${f1(w * 0.12)}" height="${f1(h * 0.4)}" rx="2" fill="${win}"/>`)) + p(`M${x - w * 0.08} ${y - h + 4}L${x + w * 0.1} ${y - h * 1.85}Q${x + w * 0.5} ${y - h * 1.76} ${x + w * 0.9} ${y - h * 1.85}L${x + w * 1.08} ${y - h + 4}Z`, roof);
/** quieter paper for dark sheets (the standard mottle turns them to marble): spread into a part instead of `svg` */
export const soft = (svg, defs = '') => ({ plain: true, svg: `<g class="soft">${svg}</g>`, defs: defs + `<style>.soft>*{filter:url(#soft)}</style><filter id="soft" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="cut"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.95 0.8" numOctaves="2" seed="7" result="f"/><feColorMatrix in="f" values="0 0 0 0 0.85 0 0 0 0 0.8 0 0 0 0 1 0.42 0 0 0 -0.16" result="fa"/><feComposite in="fa" in2="cut" operator="in" result="grain"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="3" seed="21" result="m"/><feColorMatrix in="m" values="0 0 0 0 0.8 0 0 0 0 0.75 0 0 0 0 1 0 0.3 0 0 -0.11" result="ma"/><feComposite in="ma" in2="cut" operator="in" result="mot"/>
  <feMorphology in="cut" operator="erode" radius="0.7" result="e"/><feOffset in="e" dx="0.7" dy="0.9" result="e1"/><feComposite in="cut" in2="e1" operator="out" result="r"/><feFlood flood-color="#e8dcff" flood-opacity="0.42"/><feComposite in2="r" operator="in" result="rim"/>
  <feGaussianBlur in="cut" stdDeviation="4" result="b"/><feOffset in="b" dx="1.4" dy="3.5" result="bo"/><feColorMatrix in="bo" values="0 0 0 0 0.05 0 0 0 0 0.02 0 0 0 0 0.12 0 0 0 0.6 0" result="sh"/>
  <feMerge><feMergeNode in="sh"/><feMergeNode in="cut"/><feMergeNode in="mot"/><feMergeNode in="grain"/><feMergeNode in="rim"/></feMerge></filter>` });
