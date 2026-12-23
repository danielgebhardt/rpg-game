// Interface sheets made to be stretched: the middle and the sides are plain, only the corners carry ornament.
import { p, g, f1 } from '../backdrops/_lib.mjs';
/** a card whose cut wanders a little at the corners only, straight (stretchable) along the sides */
export const card = (x, y, w, h, r = 18, k = 3) => `M${x + r + k} ${y}L${x + w - r} ${y}C${x + w - r * 0.4} ${y + k * 0.4} ${x + w - k * 0.4} ${y + r * 0.35} ${x + w} ${y + r + k}L${x + w} ${y + h - r - k}C${x + w - k * 0.2} ${y + h - r * 0.42} ${x + w - r * 0.35} ${y + h - k * 0.5} ${x + w - r - k} ${y + h}L${x + r} ${y + h}C${x + r * 0.45} ${y + h - k * 0.2} ${x + k * 0.5} ${y + h - r * 0.4} ${x} ${y + h - r}L${x} ${y + r}C${x + k * 0.3} ${y + r * 0.45} ${x + r * 0.35} ${y + k * 0.5} ${x + r + k} ${y}Z`;
// Stretched sheets need straight edges and no blotches, so they bring their own quieter paper: fine grain, cut edge, shadow.
const quiet = `<filter id="card" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.95 0.8" numOctaves="2" seed="7" result="f"/><feColorMatrix in="f" values="0 0 0 0 0.1 0 0 0 0 0.05 0 0 0 0 0.12 0.34 0 0 0 -0.13" result="fa"/><feComposite in="fa" in2="SourceGraphic" operator="in" result="grain"/>
  <feMorphology in="SourceGraphic" operator="erode" radius="0.7" result="e"/><feOffset in="e" dx="0.7" dy="0.9" result="e1"/><feComposite in="SourceGraphic" in2="e1" operator="out" result="r"/><feFlood flood-color="#fff6e0" flood-opacity="0.62"/><feComposite in2="r" operator="in" result="rim"/>
  <feOffset in="e" dx="-0.8" dy="-1.1" result="e2"/><feComposite in="SourceGraphic" in2="e2" operator="out" result="l"/><feFlood flood-color="#1a0d20" flood-opacity="0.34"/><feComposite in2="l" operator="in" result="low"/>
  <feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="b"/><feOffset in="b" dx="1" dy="2.6" result="bo"/><feColorMatrix in="bo" values="0 0 0 0 0.07 0 0 0 0 0.03 0 0 0 0 0.12 0 0 0 0.46 0" result="sh"/>
  <feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/><feMergeNode in="grain"/><feMergeNode in="low"/><feMergeNode in="rim"/></feMerge></filter>`;
const sheets = (name, ...s) => ({ name, plain: true, defs: quiet, svg: s.map((x) => `<g filter="url(#card)">${x}</g>`).join('') });
const box = (x, y, w, h, r, c, sw) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
/** the same drawing in all four corners of an s x s square */
const four = (s, svg) => [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => `<g transform="translate(${a < 0 ? s : 0} ${b < 0 ? s : 0}) scale(${a} ${b})">${svg}</g>`).join('');
// a sprig of three leaves and a sun disc tucked into the corner
const sprig = (leaf, dot) => p('M20 20C28 18 34 22 36 30C28 32 21 28 20 20Z', leaf) + p('M24 18C32 10 44 12 50 19C42 25 31 25 24 18Z', leaf) + p('M18 24C10 32 12 44 19 50C25 42 25 31 18 24Z', leaf) + `<circle cx="20" cy="20" r="5" fill="${dot}"/>`;
const panel = (id, under, face, ink, leaf, dot, ink2) => ({
  id, w: 300, h: 300, ground: 300,
  parts: [sheets('card', p(card(4, 3, 292, 290, 20, 4), under), g(p(card(9, 8, 282, 280, 17, 3), face), box(20, 20, 260, 260, 9, ink, 2.4), box(25.5, 25.5, 249, 249, 6, ink2, 1), four(300, p('M12 12H56C56 32 32 56 12 56Z', face) + sprig(leaf, dot))))],
});
const button = (id, base, side, face, ink) => ({
  id, w: 300, h: 100, ground: 100,
  parts: [sheets('card', p(card(5, 10, 290, 84, 22, 3), base), p(card(5, 5, 290, 82, 22, 3), side), g(p(card(11, 9, 278, 72, 18, 2), face), box(18, 16, 264, 58, 12, ink, 1.8), [[18, 45], [282, 45]].map(([x, y]) => p(`M${x} ${y - 7}L${x + 6} ${y}L${x} ${y + 7}L${x - 6} ${y}Z`, ink)).join('')))],
});
const strip = (y, h, k) => `M${6 + k} ${y}H${194 - k}Q${198 - k} ${y + h / 2} ${194 - k} ${y + h}H${6 + k}Q${2 + k} ${y + h / 2} ${6 + k} ${y}Z`;
export default [
  panel('panel', '#d9b98a', '#fbeed3', '#c08a4a', '#7a9a62', '#d9803f', '#e2c08c'),
  panel('panelDark', '#17122e', '#2f2858', '#d9a548', '#d9a548', '#ffd27a', '#6c5a8e'),
  button('button', '#8a6548', '#d6b283', '#fbeccb', '#d2a566'),
  button('buttonOn', '#8a4a2c', '#d98a35', '#ffce6a', '#fff0c0'),
  { id: 'ribbon', w: 400, h: 90, ground: 90, parts: [sheets('ribbon',
    p('M6 26L64 22L64 80L6 84L24 55Z', '#8e3340'), p('M394 26L336 22L336 80L394 84L376 55Z', '#8e3340'),
    p('M42 66L68 66L68 82Z', '#4f1c33'), p('M358 66L332 66L332 82Z', '#4f1c33'),
    g(p('M42 10Q43 8 46 8H354Q357 8 358 10V64Q357 67 354 67H46Q43 67 42 64Z', '#c4524e'), '<rect x="42" y="13.5" width="316" height="2" fill="#f3c27a"/><rect x="42" y="59.5" width="316" height="2" fill="#f3c27a"/>',
      p('M58 37.5L65 29L72 37.5L65 46Z', '#f3c27a'), p('M328 37.5L335 29L342 37.5L335 46Z', '#f3c27a')))] },
  { id: 'barBack', w: 200, h: 24, ground: 24, parts: [sheets('bar', p(strip(1, 21, 0), '#3a2b4a'), p(strip(5, 13, 4), '#5b4a68'))] },
  { id: 'barFill', w: 200, h: 24, ground: 24, plain: true, parts: [{ name: 'bar', svg: p(strip(5, 13, 4), '#ffffff') + p('M12 6.5H188V9H12Z', '#ffffff') + p('M10 14.5H190Q189.5 18 189 18H11Q10.5 18 10 14.500Z', 'rgba(60,40,90,0.16)') }] },
  { id: 'page', w: 800, h: 1400, ground: 1400, scale: 1, plain: true, parts: [{ name: 'page',
    svg: `<rect x="-6" y="-6" width="812" height="1412" fill="#f4e4c3"/><rect x="-6" y="-6" width="812" height="1412" filter="url(#age)"/><rect x="-6" y="-6" width="812" height="1412" fill="url(#vig)"/><rect x="24" y="24" width="752" height="1352" rx="14" fill="none" stroke="#c79b62" stroke-width="2.5" opacity=".7"/><rect x="32" y="32" width="736" height="1336" rx="9" fill="none" stroke="#c79b62" stroke-width="1" opacity=".6"/>` ,
    defs: `<filter id="age" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.008" numOctaves="4" seed="12" result="a"/><feColorMatrix in="a" values="0 0 0 0 0.62 0 0 0 0 0.42 0 0 0 0 0.24 0 0.9 0 0 -0.33" result="b"/><feTurbulence type="fractalNoise" baseFrequency="0.8 0.7" numOctaves="2" seed="5" result="c"/><feColorMatrix in="c" values="0 0 0 0 0.3 0 0 0 0 0.18 0 0 0 0 0.1 0.4 0 0 0 -0.14" result="d"/><feMerge><feMergeNode in="b"/><feMergeNode in="d"/></feMerge></filter><radialGradient id="vig" cx=".5" cy=".5" r=".72"><stop offset=".6" stop-color="#a86a3a" stop-opacity="0"/><stop offset="1" stop-color="#8a5232" stop-opacity=".34"/></radialGradient>` }] },
];
