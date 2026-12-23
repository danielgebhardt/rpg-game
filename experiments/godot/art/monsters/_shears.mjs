// Scissors for the monster sheets: smooth outlines, tapering tubes, feathers, flames, crystals, eyes.
// Everything returns plain SVG in absolute canvas units (no transforms), so that every sheet's shadow falls the same way.
export const n1 = (v) => (Math.round(v * 10) / 10).toString();
export const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const D = Math.PI / 180;
export const pol = (x, y, a, r) => [x + Math.cos(a * D) * r, y + Math.sin(a * D) * r];
export const lerp = (a, b, k) => a + (b - a) * k;
/** value along a list of stops */
export const ramp = (list, k) => { if (!Array.isArray(list)) return list; const p = Math.max(0, Math.min(0.9999, k)) * (list.length - 1), i = Math.floor(p); return list.length < 2 ? list[0] : lerp(list[i], list[i + 1], p - i); };

/** a smooth outline through the points; a third value of 1 makes that point a crisp corner */
export function smooth(pts, closed = true, k = 1) {
  const n = pts.length, g = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const tan = (i) => { const p = g(i); if (p[2]) return null; const a = g(i - 1), b = g(i + 1); return [(b[0] - a[0]) * k / 6, (b[1] - a[1]) * k / 6]; };
  let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = g(i), q = g(i + 1), len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const fix = (t) => { if (!t) return null; const m = Math.hypot(...t), M = len * 0.42; return m > M ? [t[0] * M / m, t[1] * M / m] : t; };
    const tp = fix(tan(i)), tq = fix(tan(i + 1));
    const a = tp ? [p[0] + tp[0], p[1] + tp[1]] : [lerp(p[0], q[0], 0.25), lerp(p[1], q[1], 0.25)];
    const b = tq ? [q[0] - tq[0], q[1] - tq[1]] : [lerp(q[0], p[0], 0.25), lerp(q[1], p[1], 0.25)];
    d += `C${n1(a[0])} ${n1(a[1])} ${n1(b[0])} ${n1(b[1])} ${n1(q[0])} ${n1(q[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
export const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
export const S = (pts, fill, k = 1) => P(smooth(pts, true, k), fill);
export const line = (pts, col, w = 2, extra = '') => `<path d="${smooth(pts, false)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const poly = (pts, fill) => P('M' + pts.map((p) => `${n1(p[0])} ${n1(p[1])}`).join('L') + 'Z', fill);
export const G = (...s) => `<g>${s.flat(9).join('')}</g>`;
export const el = (x, y, rx, ry, fill, rot = 0) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${fill}"${rot ? ` transform="rotate(${n1(rot)} ${n1(x)} ${n1(y)})"` : ''}/>`;

/** spine: [[x, y, radius], ...] sampled smoothly: point, normal, radius, heading at t (0..1) */
export function at(sp, t) {
  const n = sp.length - 1, u = Math.max(0, Math.min(1, t)) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i;
  const g = (j) => sp[Math.max(0, Math.min(n, j))], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
  const cr = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * f + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * f * f + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * f * f * f);
  const dr = (m) => 0.5 * ((c[m] - a[m]) + 2 * (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * f + 3 * (3 * b[m] - a[m] - 3 * c[m] + d[m]) * f * f);
  const x = cr(0), y = cr(1), tx = dr(0), ty = dr(1), L = Math.hypot(tx, ty) || 1;
  return { x, y, r: Math.max(0, cr(2)), nx: -ty / L, ny: tx / L, tx: tx / L, ty: ty / L, ang: Math.atan2(ty, tx) / D };
}
/** a strip of the tube between two sideways fractions of its radius (-1..1; positive is to the right of the way it runs) */
export function band(sp, a, b, t0 = 0, t1 = 1, cap = false) {
  const N = Math.max(10, (sp.length - 1) * 9), L = [], R = [];
  for (let i = 0; i <= N; i++) { const t = lerp(t0, t1, i / N), p = at(sp, t); const A = ramp(a, i / N), B = ramp(b, i / N); L.push([p.x + p.nx * p.r * A, p.y + p.ny * p.r * A]); R.push([p.x + p.nx * p.r * B, p.y + p.ny * p.r * B]); }
  const m = (l) => l.map((q) => `${n1(q[0])} ${n1(q[1])}`).join('L');
  const e = at(sp, t1), s = at(sp, t0);
  if (!cap) return `M${m(L)}L${m(R.reverse())}Z`;
  return `M${m(L)}A${n1(e.r)} ${n1(e.r)} 0 0 1 ${m(R.reverse())}A${n1(s.r)} ${n1(s.r)} 0 0 1 ${n1(L[0][0])} ${n1(L[0][1])}Z`;
}
/** a whole tapering tube with round ends; k scales the width, dx/dy shift it (towards the lamp: negative) */
export function tube(sp, k = 1, dx = 0, dy = 0) { const q = sp.map((p) => [p[0] + dx, p[1] + dy, Math.max(0.3, p[2] * k)]); return band(q, -1, 1, 0, 1, true); }
/** a tube cut from 2-3 sheets: list of [colour, width, dx, dy] */
export const stack = (sp, list) => list.map(([c, k, dx = 0, dy = 0]) => P(tube(sp, k, dx, dy), c)).join('');

/** one cut feather from (x, y) heading `ang`, with a slightly hooked tip */
export function feather(x, y, ang, len, w, bend = 0.12) {
  const q = (u, v) => { const c = Math.cos(ang * D), s = Math.sin(ang * D), b = bend * len * u * u; return `${n1(x + c * len * u - s * (v * w + b))} ${n1(y + s * len * u + c * (v * w + b))}`; };
  return `M${q(0, -0.18)}C${q(0.2, -0.62)} ${q(0.72, -0.6)} ${q(1, 0.02)}C${q(0.9, 0.5)} ${q(0.4, 0.62)} ${q(0, 0.2)}Z`;
}
/** a fan of feathers whose roots run along a line: angles and lengths are ramps; one sheet each, first drawn first */
export function fan(path, n, angs, lens, w, col, o = {}) {
  const sp = path.map((p) => [p[0], p[1], 1]); let s = '';
  for (let i = 0; i < n; i++) {
    const k0 = n < 2 ? 0 : i / (n - 1), k = o.rev ? 1 - k0 : k0, p = at(sp, k), a = ramp(angs, k), l = ramp(lens, k), c = typeof col === 'function' ? col(k, i) : col;
    const f = P(feather(p.x, p.y, a, l, ramp(w, k), o.bend ?? 0.1), c);
    s += o.quill ? G(f, (() => { const e = pol(p.x, p.y, a + (o.bend ?? 0.1) * 40, l * 0.82); return `<path d="M${n1(p.x)} ${n1(p.y)}L${n1(e[0])} ${n1(e[1])}" stroke="${o.quill}" stroke-width="${o.qw ?? 1.4}" fill="none"/>`; })()) : f;
  }
  return s;
}
/** thorns, spines or fur tips along one side of a tube */
export function spines(sp, t0, t1, n, len, w, col, o = {}) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const k = n < 2 ? 0.5 : i / (n - 1), p = at(sp, lerp(t0, t1, k)), sd = o.side ?? -1, l = ramp(len, k), h = ramp(w, k), lean = (o.lean ?? -0.5) * l, e = o.sink ?? 0.8;
    const bx = p.x + p.nx * p.r * sd * e, by = p.y + p.ny * p.r * sd * e, X = bx + p.nx * sd * l + p.tx * lean, Y = by + p.ny * sd * l + p.ty * lean;
    const mx = (bx + X) / 2 + p.tx * lean * -0.25, my = (by + Y) / 2 + p.ty * lean * -0.25;
    const d = `M${n1(bx - p.tx * h)} ${n1(by - p.ty * h)}Q${n1(mx - p.tx * h * 0.6)} ${n1(my - p.ty * h * 0.6)} ${n1(X)} ${n1(Y)}Q${n1(mx + p.tx * h * 0.7)} ${n1(my + p.ty * h * 0.7)} ${n1(bx + p.tx * h)} ${n1(by + p.ty * h)}Z`;
    s += P(d, typeof col === 'function' ? col(k, i) : col);
  }
  return s;
}
/** a curved claw or fang */
export function claw(x, y, ang, len, w, bend = 0.35, fill = '#f2e2c0') {
  const c = Math.cos(ang * D), s = Math.sin(ang * D), q = (u, v) => `${n1(x + c * u * len - s * (v * w + bend * len * u * u))} ${n1(y + s * u * len + c * (v * w + bend * len * u * u))}`;
  return P(`M${q(-0.1, -0.5)}Q${q(0.6, -0.55)} ${q(1, 0)}Q${q(0.45, 0.35)} ${q(-0.1, 0.5)}Z`, fill);
}
/** a paper flame with licking tongues, base centre at (x, y) */
export function flame(x, y, w, h, seed = 1, lean = 0) {
  const r = rnd(seed * 97 + 5), pts = [], tongues = 3; pts.push([x - w * 0.42, y - h * 0.06]);
  for (let i = 0; i < tongues; i++) {
    const cx = x + (i - 1) * w * 0.33, top = i === 1 ? h : h * (0.5 + r() * 0.22), lx = lean * top;
    pts.push([cx - w * 0.2 + lx * 0.3, y - top * 0.45]); pts.push([cx + lx + (r() - 0.5) * w * 0.15, y - top, 1]);
    if (i < 2) pts.push([cx + w * 0.16 + lx * 0.35, y - Math.min(top, h) * 0.38]);
  }
  pts.push([x + w * 0.5, y - h * 0.18], [x + w * 0.3, y], [x - w * 0.2, y + h * 0.02]);
  return smooth(pts);
}
/** a crystal: three facets on one sheet, base (x, y), pointing at `ang` */
export function crystal(x, y, ang, len, w, dark, mid, light) {
  const c = Math.cos(ang * D), s = Math.sin(ang * D), q = (u, v) => [x + c * u * len - s * v * w, y + s * u * len + c * v * w];
  return G(poly([q(0, -0.5), q(0.72, -0.5), q(1, 0.02), q(0.78, 0.5), q(0, 0.5)], mid), poly([q(0, -0.5), q(0.72, -0.5), q(1, 0.02), q(0.7, -0.12), q(0, -0.14)], light), poly([q(0, 0.18), q(0.74, 0.16), q(1, 0.02), q(0.78, 0.5), q(0, 0.5)], dark));
}
/** a leaf with its vein */
export function leaf(x, y, ang, len, w, fill, vein) {
  const e = pol(x, y, ang, len * 0.85);
  return G(P(feather(x, y, ang, len, w, 0.05), fill), vein ? `<path d="M${n1(x)} ${n1(y)}L${n1(e[0])} ${n1(e[1])}" stroke="${vein}" stroke-width="1.3" fill="none"/>` : '');
}
/** a cruel slanted eye printed on one sheet: socket, iris, slit, glint; slant in degrees, + lowers the right corner */
export function slyEye(x, y, w, h, iris, o = {}) {
  const r = o.rot ?? 12, c = Math.cos(r * D), s = Math.sin(r * D), q = (u, v) => [x + c * u * w - s * v * h, y + s * u * w + c * v * h];
  const sock = (k) => smooth([[...q(-k, -0.1 * k), 1], q(-0.2 * k, -0.62 * k), q(0.5 * k, -0.45 * k), [...q(k, 0.2 * k), 1], q(0.35 * k, 0.75 * k), q(-0.45 * k, 0.6 * k)]);
  const p = q(o.px ?? 0.12, 0.05);
  return G(P(sock(1.28), o.socket ?? '#231630'), P(sock(1), iris), P(sock(0.62), o.inner ?? '#fff2c8', 'opacity="0.55"'), el(p[0], p[1], w * 0.13, h * 0.6, '#231630', r + 8), el(p[0] + w * 0.18, p[1] - h * 0.26, w * 0.1, w * 0.1, '#fff8e8'));
}
/** a ragged hem or tuft: points from A to B with n teeth of given depth, to splice into an outline */
export function teeth(ax, ay, bx, by, n, depth, seed = 3) {
  const r = rnd(seed), out = [], L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L;
  for (let i = 0; i < n; i++) {
    const a = i / n, m = (i + 0.35 + r() * 0.3) / n, d = depth * (0.6 + r() * 0.8);
    out.push([lerp(ax, bx, a), lerp(ay, by, a), 1]); out.push([lerp(ax, bx, m) + nx * d, lerp(ay, by, m) + ny * d, 1]);
  }
  out.push([bx, by, 1]); return out;
}
/** a curl of cloud or smoke: scalloped along the top */
export function puff(x, y, w, h, n, seed) {
  const r = rnd(seed * 31 + 7); let d = `M${n1(x - w / 2)} ${n1(y)}`, px = x - w / 2;
  for (let i = 1; i <= n; i++) { const k = i / n, X = x - w / 2 + w * k, Y = i === n ? y : y - Math.sin(k * Math.PI) * h * (0.7 + r() * 0.25), rr = Math.max(4, Math.hypot(X - px, 8) * 0.62); d += `A${n1(rr)} ${n1(rr)} 0 0 1 ${n1(X)} ${n1(Y)}`; px = X; }
  return d + `Q${n1(x)} ${n1(y + h * 0.16)} ${n1(x - w / 2)} ${n1(y)}Z`;
}
/** little curved scale marks scattered on a tube, printed */
export function scales(sp, rows, col, o = {}) {
  let s = '';
  for (let i = 0; i < rows; i++) {
    const t = lerp(o.t0 ?? 0.1, o.t1 ?? 0.9, i / Math.max(1, rows - 1)), p = at(sp, t);
    for (const v of (o.lanes ?? [-0.45, 0, 0.45]).map((q) => q + (i % 2 ? 0.22 : 0))) {
      if (Math.abs(v) > 0.8) continue; const x = p.x + p.nx * p.r * v, y = p.y + p.ny * p.r * v, w = Math.max(2, p.r * (o.size ?? 0.2));
      s += `<path d="M${n1(x - p.nx * w)} ${n1(y - p.ny * w)}Q${n1(x + p.tx * w * 1.5)} ${n1(y + p.ty * w * 1.5)} ${n1(x + p.nx * w)} ${n1(y + p.ny * w)}" stroke="${col}" stroke-width="${o.sw ?? 1.6}" fill="none" stroke-linecap="round"/>`;
    }
  }
  return s;
}
/** the sheets of an svg string, one string each */
export function sheets(svg) {
  const out = []; let depth = 0, from = -1; const re = /<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g; let m;
  while ((m = re.exec(svg))) { if (m[1]) depth--; else { if (depth === 0) from = m.index; if (!m[3]) depth++; } if (depth === 0) out.push(svg.slice(from, re.lastIndex)); }
  return out;
}
/** move, scale, turn or mirror drawn sheets; the shadows still fall the usual way */
export const T = (svg, tf) => sheets(svg).map((x) => `<g><g transform="${tf}">${x}</g></g>`).join('');
/** move and scale a whole puppet inside its canvas */
export const place = (parts, dx, dy, k = 1) => parts.map((p) => ({ ...p, pivot: p.pivot && [p.pivot[0] * k + dx, p.pivot[1] * k + dy], svg: T(p.svg, `translate(${dx} ${dy}) scale(${k})`) }));
/** a hewn stone: three sheets, each a facet nearer the lamp */
export function rock(pts, c, k = 0, o = {}) {
  const mx = pts.reduce((q, p) => q + p[0], 0) / pts.length, my = pts.reduce((q, p) => q + p[1], 0) / pts.length;
  const ins = (f, dx, dy) => pts.map(([x, y]) => [mx + (x - mx) * f + dx, my + (y - my) * f + dy]);
  const a = ins(0.8, -2, -3), b = ins(0.52, -5, -7), col = o.col ?? ((q) => c.t(q));
  const top = a.filter((p) => p[1] < my - 2), low = a.filter((p) => p[1] >= my - 2);
  return poly(pts, col(k - 0.42)) + G(poly(a, col(k - 0.14)), low.length > 2 ? poly(low, col(k - 0.24)) : '', top.length > 2 ? poly(top, col(k - 0.04)) : '') + poly(b, col(k + 0.14));
}
export const icicles = (x0, y0, x1, y1, n, len, c = ['#8fc8e8', '#dff2f6']) => { let s = ''; const r = rnd(n * 13 + 5); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = lerp(x0, x1, k), y = lerp(y0, y1, k), l = len * (0.5 + r() * 0.6), w = 3.5 + l * 0.12; s += G(poly([[x - w, y - 3], [x + w, y - 3], [x + 0.5, y + l]], c[0]), poly([[x - w, y - 3], [x - w * 0.1, y - 3], [x + 0.5, y + l]], c[1])); } return s; };
