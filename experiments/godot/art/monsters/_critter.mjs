// Scissors and card for the monsters: smooth outlines through points, fur and feather edges, limbs, eyes, plants.
const f1 = (v) => v.toFixed(1);
export const rnd = (s) => { s = (s * 7919 + 13) % 2147483647; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
/** dense polyline through points; [x, y, 1] is a crisp corner */
export function sample(p, closed = true, per = 9) {
  const n = p.length, out = [], at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i), b = at(i + 1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3;
    const tan = (q0, q1) => { const x = q1[0] - q0[0], y = q1[1] - q0[1], l = Math.hypot(x, y) || 1; return [x / l * L, y / l * L]; };
    const u = a[2] ? tan(a, b) : tan(at(i - 1), b), v = b[2] ? tan(a, b) : tan(a, at(i + 2));
    const c = [a[0] + u[0], a[1] + u[1]], d = [b[0] - v[0], b[1] - v[1]];
    for (let k = 0; k < per; k++) { const t = k / per, s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; out.push([0, 1].map((j) => w[0] * a[j] + w[1] * c[j] + w[2] * d[j] + w[3] * b[j])); }
  }
  if (!closed) out.push(p[n - 1].slice(0, 2));
  return out;
}
export const line = (q, closed = true) => 'M' + q.map((v) => f1(v[0]) + ' ' + f1(v[1])).join('L') + (closed ? 'Z' : '');
export const blob = (p) => line(sample(p));
const normals = (q) => q.map((_, i) => { const n = q.length, a = q[(i + n - 2) % n], b = q[(i + 2) % n], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; });
const area = (q) => q.reduce((s, v, i) => { const w = q[(i + 1) % q.length]; return s + v[0] * w[1] - w[0] * v[1]; }, 0);
/** outline shrunk towards its middle by about d (and moved), for the next sheet up */
export function inner(p, d, dx = 0, dy = 0) {
  const xs = p.map((v) => v[0]), ys = p.map((v) => v[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const kx = 1 - (2 * d) / (x1 - x0), ky = 1 - (2 * d) / (y1 - y0);
  return p.map((v) => [cx + (v[0] - cx) * kx + dx, cy + (v[1] - cy) * ky + dy, v[2]]);
}
/** outline with pointed tufts; where(x, y, nx, ny) says how long (0..1) they are there, lean pushes the tips one way */
export function fur(p, { step = 9, len = 9, lean = [0, 0], where = () => 1, seed = 1 } = {}) {
  let q = sample(p); if (area(q) < 0) q = q.reverse();
  const nn = normals(q), r = rnd(seed), out = []; let acc = 0, start = null;
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length], [nx, ny] = nn[i]; let k = where(a[0], a[1], nx, ny); k = k === true ? 1 : +k || 0;
    acc += Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (k <= 0) { out.push(a); acc = 0; start = null; continue; }
    if (!start) { start = a; out.push(a); }
    if (acc >= step * (0.8 + r() * 0.5)) {
      const l = len * k * (0.7 + r() * 0.6), mx = (start[0] + b[0]) / 2, my = (start[1] + b[1]) / 2;
      const tx = mx + (nx + lean[0]) * l, ty = my + (ny + lean[1]) * l;
      out.push([(start[0] * 0.55 + tx * 0.45) + nx * l * 0.12, (start[1] * 0.55 + ty * 0.45) + ny * l * 0.12], [tx, ty], [(b[0] * 0.7 + tx * 0.3), (b[1] * 0.7 + ty * 0.3)], b); start = b; acc = 0;
    }
  }
  return line(out);
}
/** outline with round scallops (moss, frills) */
export function scallop(p, { step = 12, len = 6, where = () => 1, seed = 1 } = {}) {
  let q = sample(p); if (area(q) < 0) q = q.reverse();
  const nn = normals(q), r = rnd(seed); let d = `M${f1(q[0][0])} ${f1(q[0][1])}`, acc = 0, start = q[0];
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length], [nx, ny] = nn[i], k = +where(a[0], a[1], nx, ny);
    acc += Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!k) { d += `L${f1(b[0])} ${f1(b[1])}`; acc = 0; start = b; continue; }
    if (acc >= step * (0.7 + r() * 0.6) || i === q.length - 1) { const l = len * k * (1 + r()); d += `Q${f1((start[0] + b[0]) / 2 + nx * l * 1.5)} ${f1((start[1] + b[1]) / 2 + ny * l * 1.5)} ${f1(b[0])} ${f1(b[1])}`; start = b; acc = 0; }
  }
  return d + 'Z';
}
/** a limb: tapered tube along [x, y, radius] */
export function tubePts(p, per = 6) {
  const c = sample(p.map((v) => [v[0], v[1], v[3]]), false, per), n = c.length, R = c.map((_, i) => { const k = (i / (n - 1)) * (p.length - 1), a = Math.min(p.length - 2, k | 0), t = k - a; return p[a][2] * (1 - t) + p[a + 1][2] * t; });
  const L = [], Q = []; let ang0, ang1;
  for (let i = 0; i < n; i++) { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)], g = Math.atan2(b[1] - a[1], b[0] - a[0]); if (!i) ang0 = g; ang1 = g; L.push([c[i][0] + Math.sin(g) * R[i], c[i][1] - Math.cos(g) * R[i]]); Q.push([c[i][0] - Math.sin(g) * R[i], c[i][1] + Math.cos(g) * R[i]]); }
  const cap = (o, r, g) => [1, 2, 3, 4, 5].map((k) => { const a = g - Math.PI / 2 + (k * Math.PI) / 6; return [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r]; });
  return [...L, ...cap(c[n - 1], R[n - 1], ang1), ...Q.reverse(), ...cap(c[0], R[0], ang0 + Math.PI)];
}
export const tube = (p, per) => line(tubePts(p, per));
export const S = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
export const G = (s, tr) => `<g${tr ? ` transform="${tr}"` : ''}>${s}</g>`;
export const ink = (d, col, w = 2) => `<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
export const dot = (x, y, r, fill, ry = r) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(r)}" ry="${f1(ry)}" fill="${fill}"/>`;
export const star = (x, y, R, r, n, fill, rot = -90) => S(line(Array.from({ length: n * 2 }, (_, i) => { const a = ((rot + (i * 180) / n) * Math.PI) / 180, k = i % 2 ? r : R; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; })), fill);
/** five papers from one tint, dark to light, that keep apart even when the tint is nearly black or white */
export function pal(c) {
  const v = parseInt(c.tint.slice(1), 16), L = (((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255;
  const k = L < 0.14 ? [-0.25, 0.04, 0.16, 0.3, 0.5] : L < 0.3 ? [-0.45, -0.2, 0.05, 0.22, 0.46] : L > 0.78 ? [-0.55, -0.36, -0.18, 0, 0.35] : L > 0.6 ? [-0.55, -0.33, -0.1, 0.14, 0.45] : [-0.52, -0.26, 0, 0.2, 0.48];
  const P = k.map((x) => c.t(x)); P.L = L; return P;
}
/** an eye on one sheet, with a heavy lid as a second one */
export function eye(x, y, r, { ry = r, iris = '#e8b04a', white = '#fff8e8', pupil = 'round', look = [0.2, 0.05], lid, cut = 0.35, tilt = 0, pr = 0.42, ir = 0.72 } = {}) {
  const ix = x + look[0] * r, iy = y + look[1] * ry, p = r * pr;
  const pu = pupil === 'h' ? dot(ix, iy, p * 1.35, '#231630', p * 0.62) : pupil === 'v' ? dot(ix, iy, p * 0.5, '#231630', p * 1.5) : pupil === 'none' ? '' : dot(ix, iy, p, '#231630');
  const s = G(dot(x, y, r, white, ry) + (iris ? dot(ix, iy, r * ir, iris, Math.min(ry * 0.92, r * ir)) : '') + pu + (pupil === 'none' ? '' : dot(ix + p * 0.55, iy - p * 0.75, r * 0.15, '#fff')));
  if (!lid) return s;
  const R = r * 1.14, Y = ry * 1.14, yy = -Y + 2 * Y * cut;
  return s + `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${tilt})" d="M${f1(-R)} ${f1(yy * 0.4)}C${f1(-R)} ${f1(-Y * 1.25)} ${f1(R)} ${f1(-Y * 1.25)} ${f1(R)} ${f1(yy * 0.4)}Q0 ${f1(yy * 1.6 + Y * 0.12)} ${f1(-R)} ${f1(yy * 0.4)}Z" fill="${lid}"/>`;
}
/** a fern frond from x,y, bending; ang in degrees (-90 is up) */
export function fern(x, y, len, ang, bend, col, rib, w = 0.3) {
  const n = Math.max(6, Math.round(len / 11)); let a = (ang * Math.PI) / 180, px = x, py = y, s = '', L = [[x, y]];
  for (let i = 0; i < n; i++) {
    a += ((bend * Math.PI) / 180) / n * (0.4 + (1.2 * i) / n); px += (Math.cos(a) * len) / n; py += (Math.sin(a) * len) / n; L.push([px, py]);
    const l = len * w * Math.sin(Math.PI * Math.min(1, (i + 2.2) / (n + 2))) ** 0.8 + 1.5;
    if (i > 0) for (const sd of [-1, 1]) { const g = a + sd * 1.05; const ex = px + Math.cos(g) * l, ey = py + Math.sin(g) * l, q = (len / n) * 0.62; s += S(`M${f1(px - Math.cos(a) * q)} ${f1(py - Math.sin(a) * q)}Q${f1(px + Math.cos(g - sd * 0.75) * l * 0.75)} ${f1(py + Math.sin(g - sd * 0.75) * l * 0.75)} ${f1(ex)} ${f1(ey)}Q${f1(px + Math.cos(g + sd * 0.6) * l * 0.55)} ${f1(py + Math.sin(g + sd * 0.6) * l * 0.55)} ${f1(px + Math.cos(a) * q)} ${f1(py + Math.sin(a) * q)}Z`, col); }
  }
  s += S(`M${f1(px)} ${f1(py)}l${f1(Math.cos(a - 1.5) * 2.5)} ${f1(Math.sin(a - 1.5) * 2.5)}L${f1(px + Math.cos(a) * 9)} ${f1(py + Math.sin(a) * 9)}L${f1(px + Math.cos(a + 1.5) * 2.5)} ${f1(py + Math.sin(a + 1.5) * 2.5)}Z`, col);
  return G(s + ink(line(L, false), rib, 1.8));
}
export function toadstool(x, y, h, R, cap, { tilt = 0, dots = '#fff2d8', stem = '#efdcb8', under } = {}) {
  const b = R * 0.34;
  return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${tilt})">` + S(`M${f1(-b)} 0C${f1(-b * 0.5)} ${f1(-h * 0.5)} ${f1(-b * 0.7)} ${f1(-h * 0.8)} ${f1(-b * 0.7)} ${f1(-h)}L${f1(b * 0.7)} ${f1(-h)}C${f1(b * 0.7)} ${f1(-h * 0.7)} ${f1(b * 0.6)} ${f1(-h * 0.4)} ${f1(b)} 0Z`, stem) + '</g>' +
    `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${tilt})"><g transform="translate(0 ${f1(-h)})">` + S(`M${f1(-R)} ${f1(R * 0.12)}Q0 ${f1(R * 0.62)} ${f1(R)} ${f1(R * 0.12)}Z`, under ?? '#c9a27e') + S(`M${f1(-R)} ${f1(R * 0.16)}C${f1(-R * 1.05)} ${f1(-R * 0.5)} ${f1(-R * 0.55)} ${f1(-R * 0.95)} 0 ${f1(-R * 0.98)}C${f1(R * 0.55)} ${f1(-R * 0.95)} ${f1(R * 1.05)} ${f1(-R * 0.5)} ${f1(R)} ${f1(R * 0.16)}Q0 ${f1(R * 0.4)} ${f1(-R)} ${f1(R * 0.16)}Z`, cap) +
    (dots ? dot(-R * 0.45, -R * 0.35, R * 0.17, dots, R * 0.14) + dot(R * 0.12, -R * 0.6, R * 0.2, dots, R * 0.15) + dot(R * 0.55, -R * 0.2, R * 0.14, dots) + dot(R * 0.02, R * 0.02, R * 0.13, dots, R * 0.1) : '') + '</g></g>';
}
export const leaf = (x, y, l, w, ang, col, rib) => G(S(`M0 0C${f1(l * 0.25)} ${f1(-w)} ${f1(l * 0.7)} ${f1(-w * 0.8)} ${f1(l)} 0C${f1(l * 0.7)} ${f1(w * 0.8)} ${f1(l * 0.25)} ${f1(w)} 0 0Z`, col) + (rib ? ink(`M${f1(l * 0.08)} 0L${f1(l * 0.85)} 0`, rib, 1.2) : ''), `translate(${f1(x)} ${f1(y)}) rotate(${ang})`);
/** tapered horn, claw, thorn or icicle: base centre, tip, base width, bend sideways */
export function horn(x, y, tx, ty, w, bend = 0) {
  const l = Math.hypot(tx - x, ty - y) || 1, ux = (tx - x) / l, uy = (ty - y) / l, nx = -uy, ny = ux, mx = (x + tx) / 2 + nx * bend, my = (y + ty) / 2 + ny * bend;
  return `M${f1(x + nx * w / 2)} ${f1(y + ny * w / 2)}Q${f1(mx + nx * w * 0.32)} ${f1(my + ny * w * 0.32)} ${f1(tx)} ${f1(ty)}Q${f1(mx - nx * w * 0.32)} ${f1(my - ny * w * 0.32)} ${f1(x - nx * w / 2)} ${f1(y - ny * w / 2)}Z`;
}
/** a hanging row of icicles between two points */
export const icicles = (x0, y0, x1, y1, n, len, seed, fill = '#d8f0fa') => { const r = rnd(seed); let s = ''; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; s += S(horn(x, y - 2, x + (r() - 0.5) * 3, y + len * (0.45 + r() * 0.75), (Math.abs(x1 - x0) / n) * 1.15), fill); } return G(s); };
/** a cut-paper crown sitting on x,y (middle of its foot) */
export const crown = (x, y, w, h, rot = 0, gold = '#e8b04a', gem = '#c0405a') => { const a = w / 2; return `<g transform="translate(${x} ${y}) rotate(${rot})">` + S(`M${-a} 0L${-a * 1.18} ${-h * 0.8}L${-a * 0.55} ${-h * 0.45}L${-a * 0.05} ${-h * 1.1}L${a * 0.5} ${-h * 0.45}L${a * 1.18} ${-h * 0.8}L${a} 0Q0 ${h * 0.24} ${-a} 0Z`, gold) + S(`M${-a} 0L${-a * 1.03} ${-h * 0.2}Q0 ${h * 0.02} ${a * 1.03} ${-h * 0.2}L${a} 0Q0 ${h * 0.24} ${-a} 0Z`, '#c98a30') + dot(-a * 1.18, -h * 0.84, h * 0.09, gem) + dot(a * 1.18, -h * 0.84, h * 0.09, gem) + dot(-a * 0.05, -h * 1.14, h * 0.11, gem) + dot(0, -h * 0.3, h * 0.13, gem) + '</g>'; };
/** links along points */
export const chain = (p, r, col, dark) => { const q = sample(p, false, 24); let s = '', acc = 0, k = 0; for (let i = 1; i < q.length; i++) { acc += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); if (acc > r * 1.75) { acc = 0; const a = (Math.atan2(q[i][1] - q[i - 1][1], q[i][0] - q[i - 1][0]) * 180) / Math.PI; s += `<ellipse transform="translate(${f1(q[i][0])} ${f1(q[i][1])}) rotate(${f1(a)})" rx="${r * 1.25}" ry="${k % 2 ? r * 0.35 : r * 0.8}" fill="none" stroke="${k % 2 ? dark : col}" stroke-width="${f1(r * 0.55)}"/>`; k++; } } return G(s); };
/** every top-level sheet of an svg string, one by one */
export function sheets(s) { const out = []; let d = 0, st = 0; for (const m of s.matchAll(/<(\/?)([a-z]+)[^>]*?(\/?)>/gi)) { if (m[1]) d--; else { if (!d) st = m.index; if (!m[3]) d++; } if (!d) out.push(s.slice(st, m.index + m[0].length)); } return out; }
export const wrap = (s, tr) => sheets(s).map((x) => `<g transform="${tr}">${x}</g>`).join('');
/** move a whole puppet on its canvas */
export const shift = (parts, dx, dy) => parts.map((p) => ({ ...p, pivot: p.pivot && [p.pivot[0] + dx, p.pivot[1] + dy], svg: wrap(p.svg, `translate(${dx} ${dy})`) }));
