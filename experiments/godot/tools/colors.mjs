/** Colour helpers handed to art sources: c.t(k) is the monster's tint, lighter for k > 0, darker for k < 0 (-1..1). */
const rgb = (n) => (typeof n === 'string' ? parseInt(n.slice(1), 16) : n);
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, k) => { a = rgb(a); b = rgb(b); const f = (s) => ((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k; return hex(f(16), f(8), f(0)); };
/** lighter papers lean warm, darker ones lean violet, so shades look like different sheets and not like grey */
export const shade = (col, k) => (k >= 0 ? mix(col, 0xfff2d0, k) : mix(col, 0x1c1030, -k));
export const colors = (tint) => ({ tint: mix(tint, tint, 0), t: (k = 0) => shade(tint, k), mix, shade });
