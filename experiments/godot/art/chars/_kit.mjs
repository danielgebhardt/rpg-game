// Shared pieces of the paper people: colours, faces, limbs. Everything is laid out on a 130 x 190 card, feet at 182.
import { mix, shade } from '../../tools/colors.mjs';
export { mix, shade };
export const W = 130, H = 190, GROUND = 182;
export const INK = '#231630', CREAM = '#fff8e8', GOLD = '#e8b04a';
export const hex = (n) => (typeof n === 'string' ? n : '#' + n.toString(16).padStart(6, '0'));
/** a look colour as card: a touch muted, so nothing is a screen colour */
export const card = (n, k = 0.1) => mix(hex(n), '#8a5a58', k);
/** skin tones that go with one skin colour */
export const skinOf = (n) => { const s = mix(hex(n ?? 0xf3c99c), '#ffdcc0', n === undefined ? 0.25 : 0); return { s, d: mix(s, '#a04a48', 0.28), l: shade(s, 0.35), blush: mix(s, '#e0604e', 0.42), lid: mix(s, '#a04a48', 0.13) }; };
export const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
export const line = (d, col, w = 1.4) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const g = (...s) => `<g>${s.join('')}</g>`;
export const move = (x, y, s, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
export const star = (cx, cy, r, n = 5, k = 0.45, rot = -90) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = ((rot + (i * 180) / n) * Math.PI) / 180, q = i % 2 ? r * k : r; d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * q).toFixed(1)} ${(cy + Math.sin(a) * q).toFixed(1)}`; } return d + 'Z'; };
export const puppet = (id, parts) => ({ id, w: W, h: H, ground: GROUND, parts });

// The face looks right in 3/4: near eye at x 62, far eye at x 83.
export const FACE = 'M39 61 C38 38 52 28 69 28 C87 28 97 42 96 60 C96 66 97 69 96 74 C93 86 82 94 71 94 C54 94 41 82 39 61Z';
export const EYES = { nx: 62, fx: 83, y: 67 };
/**
 * Eyes, brows, nose, mouth and cheeks, all printed on the face sheet.
 * o: iris, size, brow ('soft'|'sharp'|'worried'|'stern'), browCol, mouth ('smile'|'smirk'|'open'|'flat'|'grin'|'sad'), lash, lines (age), freckles
 */
export function features(sk, o = {}) {
  const { nx, fx, y } = { ...EYES, ...o.eyes }, k = o.size ?? 1, br = o.browCol ?? '#4a2c22', iris = o.iris ?? '#6b4530';
  const eye = (x, r) => `<ellipse cx="${x}" cy="${y}" rx="${4.7 * k * r}" ry="${6.6 * k}" fill="${INK}"/>`
    + `<path d="M${x - 3.5 * k * r} ${y + 1.2} A${3.5 * k * r} ${4.8 * k} 0 0 0 ${x + 3.5 * k * r} ${y + 1.2} Q${x} ${y + 3 * k} ${x - 3.5 * k * r} ${y + 1.2}Z" fill="${iris}"/>`
    + `<circle cx="${x + 1.4 * r}" cy="${y - (o.lids ? 0.2 : 2.8) * k}" r="${1.8 * k}" fill="${CREAM}"/>`
    + (o.lids ? p(`M${x - 5.6 * k * r} ${y - 2 * k} C${x - 5 * k * r} ${y - 9 * k} ${x + 5 * k * r} ${y - 9 * k} ${x + 5.6 * k * r} ${y - 2 * k}Z`, mix(sk.s, sk.d, 0.42)) + line(`M${x - 5.6 * k * r} ${y - 1.8 * k} Q${x} ${y - 3.6 * k} ${x + 5.6 * k * r} ${y - 1.8 * k}`, INK, 1.9) : '')
    + (o.lash ? line(`M${x - 4.6 * k * r} ${y - 3.4 * k} l-2.6 -1.9 M${x - 3 * k * r} ${y - 5.4 * k} l-2 -2.6`, INK, 1.4) : '');
  const by = y - 12.5 * k, brows = {
    soft: [`M${nx - 6} ${by + 1.6} Q${nx} ${by - 2.4} ${nx + 6} ${by + 1}`, `M${fx - 4} ${by + 1} Q${fx + 1} ${by - 2.2} ${fx + 6} ${by + 1.8}`],
    sharp: [`M${nx - 6.5} ${by - 1.4} Q${nx} ${by - 2} ${nx + 6.5} ${by + 2.4}`, `M${fx - 4.5} ${by + 2.4} Q${fx + 1} ${by - 2} ${fx + 6} ${by - 1.4}`],
    smug: [`M${nx - 6} ${by + 0.6} Q${nx} ${by} ${nx + 6.5} ${by + 2.6}`, `M${fx - 4.5} ${by - 1.4} Q${fx + 1} ${by - 5} ${fx + 6} ${by - 1.6}`],
    worried: [`M${nx - 6} ${by + 2.6} Q${nx} ${by} ${nx + 6} ${by - 1.8}`, `M${fx - 4} ${by - 1.8} Q${fx + 1} ${by} ${fx + 6} ${by + 2.6}`],
    stern: [`M${nx - 6.5} ${by - 0.4} L${nx + 6.5} ${by + 3.4}`, `M${fx - 4.5} ${by + 3.4} L${fx + 6} ${by}`],
  }[o.brow ?? 'soft'];
  const mx = o.mx ?? 74, my = o.my ?? 83, m = mix(sk.d, '#6a1f30', 0.6), mouths = {
    smile: line(`M${mx - 5} ${my - 1} Q${mx} ${my + 3.6} ${mx + 5.5} ${my - 1.6}`, m, 1.7),
    smirk: line(`M${mx - 4} ${my + 0.8} Q${mx + 2} ${my + 2.6} ${mx + 7} ${my - 2.4}`, m, 1.7),
    flat: line(`M${mx - 4} ${my + 0.4} Q${mx} ${my + 0.8} ${mx + 4.5} ${my}`, m, 1.7),
    sad: line(`M${mx - 4} ${my + 1.6} Q${mx} ${my - 1.4} ${mx + 4.5} ${my + 1.4}`, m, 1.7),
    grin: p(`M${mx - 6.5} ${my - 2} Q${mx} ${my + 0.6} ${mx + 7} ${my - 2.6} Q${mx + 5} ${my + 5.6} ${mx} ${my + 5.4} Q${mx - 5} ${my + 5} ${mx - 6.5} ${my - 2}Z`, m) + p(`M${mx - 5} ${my - 1.2} Q${mx} ${my + 0.8} ${mx + 5.6} ${my - 1.7} Q${mx} ${my + 4} ${mx - 5} ${my - 1.2}Z`, CREAM),
    open: `<ellipse cx="${mx}" cy="${my}" rx="3" ry="3.6" fill="${m}"/>`,
  };
  const age = o.lines ? line(`M${nx - 9} ${y + 8} q3 3 7 2.6 M${fx + 1} ${y + 10} q3 0 5 -2 M${nx - 9} ${y - 1} l-4 -2 M${nx - 9} ${y + 2} l-4 1 M58 45 q10 -3 22 0`, mix(sk.s, sk.d, 0.75), 1.2) : '';
  const hollow = o.hollow ? p('M44 74 C48 82 53 88 59 90 C57 84 52 78 44 74Z M95 72 C93 79 89 85 84 88 C85 82 89 76 95 72Z', mix(sk.s, sk.d, 0.5)) + p(`M${nx - 6} ${y + 8} q6 4.4 11 0 q-5 2 -11 0Z M${fx - 5} ${y + 8} q5 4.4 10 0 q-5 2 -10 0Z`, mix(sk.s, sk.d, 0.6)) : '';
  const fr = o.freckles ? [[56, 77], [60, 79.5], [64, 77.5], [80, 78], [84, 79.5], [88, 77]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="1" fill="${mix(sk.d, '#a0502a', 0.4)}"/>`).join('') : '';
  const cheeks = o.cheeks === false ? '' : `<ellipse cx="${nx - 5}" cy="${y + 11}" rx="6" ry="3.8" fill="${sk.blush}" opacity=".62"/><ellipse cx="${fx + 5}" cy="${y + 11}" rx="4.6" ry="3.6" fill="${sk.blush}" opacity=".62"/>`;
  const nose = o.nose === 'big' ? p('M74 66 C78 70 81.5 73 80.5 76.5 C79 79.6 73 79 71.5 76.8 C74 76 75 71 74 66Z', mix(sk.s, sk.d, 0.7)) : p('M75 69 C77.4 71.8 79.4 73.6 78.4 75.6 C77 77 74 76.6 73 75.6 C75 74.6 75.4 72 75 69Z', mix(sk.s, sk.d, 0.6));
  return hollow + cheeks + fr + age + nose + eye(nx, 1) + eye(fx, 0.88) + line(brows[0], br, o.browW ?? 2.3) + line(brows[1], br, (o.browW ?? 2.3) * 0.92) + mouths[o.mouth ?? 'smile'];
}
/** the face: one sheet with everything printed on it */
export const face = (sk, o = {}, d = FACE) => g(p(d, sk.s), features(sk, o));
// the same paper grain the renderer gives the face, without the cut edge, so that closed lids do not look stuck on
const GRAIN = `<filter id="lidgrain" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="4" result="wob"/><feDisplacementMap in="SourceGraphic" in2="wob" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="cut"/><feTurbulence type="fractalNoise" baseFrequency="0.95 0.8" numOctaves="2" seed="7" result="fib"/><feColorMatrix in="fib" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.55 0 0 0 -0.2" result="a"/><feComposite in="a" in2="cut" operator="in" result="grain"/><feMerge><feMergeNode in="cut"/><feMergeNode in="grain"/></feMerge></filter>`;
/** closed lids: skin just over the eyes, with a lash line */
export function eyesShut(sk, o = {}, z = 0.05) {
  const { nx, fx, y } = { ...EYES, ...o.eyes }, k = o.size ?? 1;
  const lid = (x, r) => `<ellipse cx="${x - (o.lash ? 0.8 : 0)}" cy="${y - (o.lash ? 0.7 : 0)}" rx="${(5.7 + (o.lash ? 1.9 : 0)) * k * r}" ry="${(7.6 + (o.lash ? 1 : 0)) * k}" fill="${sk.lid}"/>` + (o.lash ? line(`M${x - 4.6 * k * r} ${y - 3.4 * k} l-2.8 -2.1 M${x - 3 * k * r} ${y - 5.4 * k} l-2.2 -2.8`, sk.lid, 3.6) : '') + line(`M${x - 5 * k * r} ${y + 1.6} Q${x} ${y + 5.4 * k} ${x + 5 * k * r} ${y + 1.6}`, INK, 2) + (o.lash ? line(`M${x - 5 * k * r} ${y + 1.8} l-2 1.4`, INK, 1.4) : '');
  return { name: 'eyesShut', z, parent: 'head', pivot: [72, y], plain: true, defs: GRAIN, svg: `<g filter="url(#lidgrain)">${lid(nx, 1)}${lid(fx, 0.88)}</g>` };
}
export const ear = (sk, x = 42, y = 68) => g(p(`M${x + 4} ${y - 7} C${x - 3} ${y - 11} ${x - 8} ${y - 4} ${x - 5} ${y + 3} C${x - 3} ${y + 8} ${x + 2} ${y + 9} ${x + 4} ${y + 6}Z`, sk.s), line(`M${x + 1} ${y - 4} C${x - 4} ${y - 4} ${x - 3} ${y + 2} ${x} ${y + 3}`, sk.d, 1.3));
/** one leg: a trouser sheet and a boot with its toe to the right (or heel, seen from behind) */
export function leg(name, x, pants, boot, o = {}) {
  const w = o.w ?? 6.5, top = o.top ?? 142, cuff = o.cuff ?? 163, back = o.back, toe = back ? 1.5 : 7;
  return { name, z: o.z ?? -0.02, pivot: [x, top + 4], svg:
    p(`M${x - w} ${top} L${x + w} ${top} L${x + w - 0.6} ${cuff + 6} L${x - w + 0.6} ${cuff + 6}Z`, pants)
    + p(`M${x - w - 0.6} ${cuff} Q${x} ${cuff + 2} ${x + w + 0.6} ${cuff} L${x + w} 171 C${x + w + toe} 173 ${x + w + toe + 1} 179 ${x + w + toe} 182.5 L${x - w - 0.5} 182.5 C${x - w - 1.6} 176 ${x - w} 172 ${x - w - 0.6} ${cuff}Z`, boot)
    + (o.fold === false ? '' : p(`M${x - w - 1.6} ${cuff - 2} Q${x} ${cuff + 1} ${x + w + 1.6} ${cuff - 2} L${x + w + 1} ${cuff + 4.4} Q${x} ${cuff + 7} ${x - w - 1} ${cuff + 4.4}Z`, o.fold ?? shade(boot, 0.2))) };
}
export const hand = (sk, x, y, r = 5.6) => g(`<circle cx="${x}" cy="${y}" r="${r}" fill="${sk.s}"/>`, line(`M${x - 1} ${y + r - 2.2} q2.4 -.6 3 -3`, sk.d, 1.1));
