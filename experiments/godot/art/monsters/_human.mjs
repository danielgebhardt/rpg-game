// Scissors for the big monsters: smooth silhouettes from points, tapered tubes, stacked sheets, hems, flames, heads, hands.
// A point is [x, y] or [x, y, 1] for a crisp corner.
export const f1 = (n) => (Math.round(n * 10) / 10).toString();
export const rnd = (s) => { s = ((s * 7919 + 13) % 2147483646) + 1; for (let i = 0; i < 3; i++) s = (s * 16807) % 2147483647; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
export const p = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
export const line = (d, col, w = 2, x = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
export const g = (...s) => `<g>${s.flat().join('')}</g>`;
export const ell = (x, y, rx, ry, fill, rot = 0) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}"${rot ? ` transform="rotate(${rot} ${f1(x)} ${f1(y)})"` : ''}/>`;
export const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0)).join('');
/** a smooth outline through points */
export function sm(pts, closed = true, k = 1) {
  const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2), len = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const tan = (o, m, q) => { const x = q[0] - o[0], y = q[1] - o[1], l = Math.hypot(x, y) || 1; return [(x / l) * len * 0.34 * k, (y / l) * len * 0.34 * k]; };
    const t1 = b[2] ? [(c[0] - b[0]) * 0.3, (c[1] - b[1]) * 0.3] : tan(a, b, c), t2 = c[2] ? [(c[0] - b[0]) * 0.3, (c[1] - b[1]) * 0.3] : tan(b, c, e);
    d += `C${f1(b[0] + t1[0])} ${f1(b[1] + t1[1])} ${f1(c[0] - t2[0])} ${f1(c[1] - t2[1])} ${f1(c[0])} ${f1(c[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
export const poly = (pts) => 'M' + pts.map((q) => `${f1(q[0])} ${f1(q[1])}`).join('L') + 'Z';
/** move, scale, turn, flip points */
export const tf = (pts, x, y, s = 1, rot = 0, flip = 1) => { const a = (rot * Math.PI) / 180, C = Math.cos(a), S = Math.sin(a); return pts.map((q) => { const u = q[0] * s * flip, v = q[1] * s; const o = [x + u * C - v * S, y + u * S + v * C]; if (q[2]) o.push(q[2]); return o; }); };
/** shrink an outline by d units */
export function ins(pts, d, dx = 0, dy = 0) {
  const n = pts.length; let area = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const s = area > 0 ? 1 : -1;
  return pts.map((q, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [q[0] - (y / l) * d * s + dx, q[1] + (x / l) * d * s + dy, q[2]]; });
}
/** a stack of ever smaller sheets: [[fill, inset, dx, dy], ...] */
export const stack = (pts, ...ls) => ls.map(([f, d = 0, dx = 0, dy = 0]) => p(sm(d ? ins(pts, d, dx, dy) : pts), f)).join('');
/** points along a centre line [x, y, halfwidth], evenly spread */
export function spine(pts, m = 12) {
  const out = [], n = pts.length;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) {
    const t = j / m, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(n - 1, i + 2)];
    out.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t)));
  }
  out.push(pts[n - 1].slice(0, 3));
  return out.map((q, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: q[0], y: q[1], w: Math.max(0.1, q[2]), dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l }; });
}
/** a tapered, curved strip: arms, necks, tails, horns, roots. side: 0 whole, -1/1 shaves the other side to k */
export function tube(pts, side = 0, k = 0.2, m = 6) {
  const s = spine(pts, m), L = [], R = [];
  for (const q of s) { const a = side > 0 ? -k : 1, b = side < 0 ? -k : 1; L.push([q.x + q.dy * q.w * a, q.y - q.dx * q.w * a]); R.push([q.x - q.dy * q.w * b, q.y + q.dx * q.w * b]); }
  const e = s[s.length - 1], o = s[0], cap = (q, sg) => (q.w > 3 && !side ? [[q.x + sg * q.dx * q.w * 0.75, q.y + sg * q.dy * q.w * 0.75]] : []);
  return sm([...L, ...cap(e, 1), ...R.reverse(), ...cap(o, -1)]);
}
/** a strip cut into plates: f(i, t) gives [upper fill, lower fill] */
export function plates(pts, n, f, over = 0.25, bite = 0.5) {
  const s = spine(pts, 24), at = (t) => s[Math.max(0, Math.min(s.length - 1, Math.round(t * (s.length - 1))))]; let o = '';
  for (let i = 0; i < n; i++) {
    const a = at(i / n), b = at((i + 1 + over) / n), L = (q, k) => [q.x + q.dy * q.w * k, q.y - q.dx * q.w * k], [u, v] = f(i, i / n);
    const tip = [b.x + b.dx * b.w * bite, b.y + b.dy * b.w * bite], back = [a.x, a.y];
    o += g(p(poly([L(a, 1), L(b, 1.04), tip, L(b, -1.04), L(a, -1)]), v), p(poly([L(a, 1), L(b, 1.04), tip, back]), u));
  }
  return o;
}
/** hem points from (x0,y0) to (x1,y1): 'tatter' | 'scallop' | 'drip' | 'zig' */
export function hem(x0, y0, x1, y1, n, depth, seed = 1, kind = 'tatter') {
  const r = rnd(seed), out = [], X = (t) => x0 + (x1 - x0) * t, Y = (t) => y0 + (y1 - y0) * t;
  for (let i = 0; i < n; i++) {
    const a = i / n, m = (i + 0.5) / n, k = 0.55 + r() * 0.75;
    if (kind === 'scallop') out.push([X(a), Y(a), 1], [X(m), Y(m) + depth]);
    else if (kind === 'drip') out.push([X(a), Y(a)], [X(a + 0.32 / n), Y(m) + depth * k * 0.8], [X(m), Y(m) + depth * k], [X(a + 0.68 / n), Y(m) + depth * k * 0.8]);
    else if (kind === 'zig') out.push([X(a), Y(a), 1], [X(m), Y(m) + depth, 1]);
    else out.push([X(a), Y(a) + (r() - 0.5) * depth * 0.4, 1], [X(a + (0.35 + r() * 0.4) / n), Y(m) + depth * k, 1]);
  }
  out.push([x1, y1, 1]);
  return out;
}
export const flame = (x, y, w, h, lean = 0) => `M${f1(x)} ${f1(y)}C${f1(x - w * 0.62)} ${f1(y)} ${f1(x - w * 0.62)} ${f1(y - h * 0.34)} ${f1(x - w * 0.28)} ${f1(y - h * 0.55)}C${f1(x - w * 0.08)} ${f1(y - h * 0.68)} ${f1(x + lean * 0.4)} ${f1(y - h * 0.8)} ${f1(x + lean)} ${f1(y - h)}C${f1(x + lean + w * 0.08)} ${f1(y - h * 0.76)} ${f1(x + w * 0.6)} ${f1(y - h * 0.56)} ${f1(x + w * 0.46)} ${f1(y - h * 0.24)}C${f1(x + w * 0.38)} ${f1(y - h * 0.05)} ${f1(x + w * 0.22)} ${f1(y)} ${f1(x)} ${f1(y)}Z`;
/** a wide fire with n tongues, one sheet */
export function fire(x, y, w, h, n, seed = 1, lean = 0) {
  const r = rnd(seed); let d = sm([[x - w * 0.4, y], [x - w * 0.5, y - h * 0.2], [x - w * 0.36, y - h * 0.4], [x, y - h * 0.5], [x + w * 0.36, y - h * 0.4], [x + w * 0.5, y - h * 0.2], [x + w * 0.4, y]]);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, up = Math.sin(t * Math.PI) * 0.5 + 0.5, u = t - 0.5; d += flame(x + u * w * 0.86, y - h * 0.08 * (1 - Math.abs(u)), (w / n) * 2.3, h * up * (0.84 + r() * 0.2), lean * up + u * w * 0.1 + (r() - 0.5) * 10); }
  return d;
}
/** iron chain from a to b, one printed sheet */
export function chain(x0, y0, x1, y1, n, sag, col, dark, s = 5) {
  const at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag]; let o = '';
  for (let i = 0; i < n; i++) {
    const [x, y] = at((i + 0.5) / n), a = at(i / n), b = at((i + 1) / n), rot = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, len = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.66;
    o += i % 2 ? `<rect x="${f1(x - len)}" y="${f1(y - s * 0.28)}" width="${f1(len * 2)}" height="${f1(s * 0.56)}" rx="${f1(s * 0.28)}" fill="${dark}" transform="rotate(${f1(rot)} ${f1(x)} ${f1(y)})"/>`
      : `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(len)}" ry="${f1(s * 0.72)}" fill="none" stroke="${col}" stroke-width="${f1(s * 0.5)}" transform="rotate(${f1(rot)} ${f1(x)} ${f1(y)})"/>`;
  }
  return g(o);
}
export const feather = (x, y, len, w, rot) => sm(tf([[0, 0, 1], [len * 0.35, -w * 0.5], [len * 0.8, -w * 0.42], [len, 0, 1], [len * 0.82, w * 0.36], [len * 0.4, w * 0.5]], x, y, 1, rot));
export const star = (x, y, R, r, n, rot = 0) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 + (rot * Math.PI) / 180, k = i % 2 ? r : R; return [x + Math.sin(a) * k, y - Math.cos(a) * k]; }));
/** an irregular rock or plate */
export function rock(x, y, rx, ry, n, seed, j = 0.22) {
  const r = rnd(seed); return Array.from({ length: n }, (_, i) => { const a = ((i + (r() - 0.5) * 0.5) / n) * Math.PI * 2, k = 1 - r() * j; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k, 1]; });
}
/** an open hand or claw: wrist at (x, y), reaching along rot */
export function claw(x, y, s, rot, fill, { n = 4, len = 1, spread = 26, curl = 14, tip = 0, thumb = 1 } = {}) {
  let o = p(sm(tf([[-3, -6], [8, -8], [16, -7], [18, 0], [16, 8], [6, 8], [-3, 6]], x, y, s, rot)), fill);
  for (let i = 0; i < n; i++) {
    const a = (n > 1 ? i / (n - 1) - 0.5 : 0) * spread, L = (i === 0 || i === n - 1 ? 17 : 21) * len, by = (n > 1 ? i / (n - 1) - 0.5 : 0) * 13, R = Math.PI / 180;
    const m = [14 + Math.cos(a * R) * L * 0.55, by + Math.sin(a * R) * L * 0.55], e = [m[0] + Math.cos((a + curl) * R) * L * 0.6, m[1] + Math.sin((a + curl) * R) * L * 0.6];
    o += p(tube([[12, by, 3.2 * s], [...m, 2.9 * s], [...e, tip ? 0.2 : 1.9 * s]].map((q) => [...tf([q], x, y, s, rot)[0].slice(0, 2), q[2]])), fill);
  }
  if (thumb) o += p(tube([[4, 5, 3.4 * s], [10, 14, 3 * s], [17, 17, tip ? 0.2 : 2 * s]].map((q) => [...tf([q], x, y, s, rot)[0].slice(0, 2), q[2]])), fill);
  return g(o);
}
/** a closed fist, knuckles forward along rot */
export const fist = (x, y, s, rot, fill, dark) => g(p(sm(tf([[-9, -8], [2, -11], [11, -8], [13, 1], [10, 10], [-2, 11], [-10, 7]], x, y, s, rot)), fill), ...[-5, 0, 5].map((v) => line(sm(tf([[12, v], [4, v + 0.6]], x, y, s, rot), false), dark, 1.4 * s)));
/** a face in 3/4 view looking right, about 2*s tall, centred on (x, y): the skin sheet, a shaded cheek and features */
export const HEAD = [[-0.66, -0.35], [-0.3, -0.9], [0.25, -0.92], [0.62, -0.52], [0.66, -0.14], [0.9, 0.2], [0.72, 0.34], [0.7, 0.62], [0.42, 0.96], [0.08, 0.9], [-0.36, 0.5], [-0.62, 0.1]];
/** a softer, rounder head */
export const SOFT = [[-0.66, -0.35], [-0.3, -0.92], [0.25, -0.94], [0.6, -0.54], [0.64, -0.14], [0.78, 0.17], [0.65, 0.3], [0.66, 0.5], [0.4, 0.84], [0.1, 0.8], [-0.36, 0.42], [-0.62, 0.05]];
/** a young face: short nose, round cheek */
export const YOUNG = [[-0.7, -0.35], [-0.3, -0.94], [0.25, -0.96], [0.62, -0.56], [0.65, -0.12], [0.74, 0.14], [0.65, 0.24], [0.64, 0.42], [0.36, 0.76], [0.06, 0.74], [-0.4, 0.4], [-0.68, 0.05]];
export function face(x, y, s, { skin, dark, brow = dark, eye = '#231630', white = '#fff8e8', rot = 0, frown = 0.12, mouth = 0, lid = 0.4, lip = dark, nose = true, shape = HEAD, big = 1 } = {}) {
  const T = (q) => tf(q, x, y, s, rot), L = (q, w, c) => line(sm(T(q), false), c, w * s), E = (cx, cy, a, b, rx = a * big, ry = b * big * (big > 1 ? 1.25 : 1)) => p(sm(T([[cx - rx, cy], [cx, cy - ry], [cx + rx, cy], [cx, cy + ry * 0.8]])), white) + p(sm(T([[cx - rx * 0.1, cy], [cx + rx * 0.3, cy - ry * 0.9], [cx + rx * 0.75, cy], [cx + rx * 0.3, cy + ry * 0.75]])), eye) + (lid ? p(sm(T([[cx - rx * 1.25, cy - ry * 0.1], [cx, cy - ry * 1.45], [cx + rx * 1.25, cy - ry * 0.1], [cx, cy - ry * (1 - lid)]])), dark) : '');
  return g(p(sm(T(shape)), skin), p(sm(T([[-0.62, 0.0], [-0.3, 0.2], [0.0, 0.62], shape[8], shape[9], shape[10]])), dark, 'opacity=".45"'),
    E(0.08, -0.02, 0.19, 0.13), E(0.5, -0.02, 0.13, 0.12),
    L([[-0.18, -0.24 + frown * -0.4], [0.06, -0.3], [0.26, -0.26 + frown]], 0.085, brow), L([[0.4, -0.26 + frown], [0.54, -0.31], [0.66, -0.3]], 0.075, brow),
    nose && shape !== YOUNG ? L([[0.44, 0.02], [0.6, 0.18], [shape[5][0] - 0.05, shape[5][1] + 0.02]], 0.045, dark) : '', nose ? L([[0.5, 0.3], [0.68, 0.33]], 0.04, dark) : '', L([[0.2, 0.58 + mouth], [0.42, 0.56], [0.66, 0.55 + mouth]], 0.06, lip));
}
/** a straight sword from the hand at (x, y), pointing along rot (0 = right) */
export function sword(x, y, len, w, rot, { blade = '#d8dce8', edge = '#9aa0b8', hilt = '#e8b04a', grip = '#4a3040' } = {}) {
  const T = (q) => tf(q, x, y, 1, rot);
  return p(sm(T([[-16, -3], [8, -3], [8, 3], [-16, 3]])), grip) + g(p(poly(T([[8, -w], [len - w * 2.2, -w * 0.9], [len, 0], [len - w * 2.2, w * 0.9], [8, w]])), blade), p(poly(T([[8, 0], [len, 0], [len - w * 2.2, w * 0.9], [8, w]])), edge)) + g(p(sm(T([[5, -w * 2.9], [11, -w * 2.4], [12, 0], [11, w * 2.4], [5, w * 2.9], [7, 0]])), hilt), ell(...T([[-18, 0]])[0].slice(0, 2), w * 0.8, w * 0.8, hilt));
}
export const INK = '#231630', CREAM = '#fff8e8', GOLD = '#e8b04a', DAWN = '#ffd27a', VIOLET = '#7a4fc0';
/** front hair over HEAD, in head units */
export const CAP = [[-0.66, 0.24, 1], [-0.86, -0.34], [-0.46, -1.04], [0.24, -1.1], [0.74, -0.62], [0.66, -0.36, 1], [0.3, -0.62], [-0.2, -0.5], [-0.4, -0.16], [-0.44, 0.2, 1]];
export const wear = (pts, x, y, s, fill, rot = 0) => p(sm(tf(pts, x, y, s, rot)), fill);
/** a hanging lamp in two pieces: the iron (frame) and the light inside (glass, for a glowing part) */
export function lamp(x, y, s, col = '#4a3a48', hi = '#8a7480') {
  const T = (q) => tf(q, x, y, s);
  return { glass: p(sm(T([[-13, 14], [0, 10], [13, 14], [15, 38], [0, 44], [-15, 38]])), '#ffb04a') + p(flame(x, y + 40 * s, 14 * s, 24 * s, 2 * s), '#fff2c0'),
    frame: g(line(sm(T([[-7, 4], [-5, -7], [5, -7], [7, 4]]), false), col, 2.4 * s), p(sm(T([[-19, 14, 1], [-8, 2], [8, 2], [19, 14, 1]])), col), p(sm(T([[-17, 40, 1], [17, 40, 1], [14, 49, 1], [-14, 49, 1]])), col), ...[-15, 0, 15].map((v) => line(sm(T([[v * 0.86, 13], [v, 40]]), false), v ? col : hi, (v ? 2.6 : 1.4) * s)), line(sm(T([[-14, 12], [14, 12]]), false), hi, 1.6 * s)) };
}
