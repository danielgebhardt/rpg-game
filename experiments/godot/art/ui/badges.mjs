// Round badges, pointers and Tide pieces.
import { p, g, burst } from '../backdrops/_lib.mjs';
const disc = (cx, cy, r, fill, x = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${x}/>`;
const badge = disc(45, 46, 41, '#a8713f') + disc(45, 44.5, 40, '#d9b27a') + g(disc(45, 44, 35, '#fbeccb'), `<circle cx="45" cy="44" r="31" fill="none" stroke="#d2a566" stroke-width="1.6"/>`);
export default [
  { id: 'menuBtn', w: 90, h: 90, parts: [{ name: 'badge', svg: badge + p('M17 34L45 39L73 34L73 63L45 68L17 63Z', '#8c3b44')
    + g(p('M21 30Q34 25 45 33V62Q34 55 21 59Z', '#fffaf0'), p('M26 36Q34 34 40 38V41Q34 37 26 39ZM26 43Q34 41 40 45V48Q34 44 26 46ZM26 50Q34 48 40 52V55Q34 51 26 53Z', '#c9a678'))
    + g(p('M69 30Q56 25 45 33V62Q56 55 69 59Z', '#f6e6c8'), p(burst(57, 43, 8, 9, 4), '#e8a03a')) }] },
  { id: 'backBtn', w: 90, h: 90, parts: [{ name: 'badge', svg: badge + p('M18 44L43 21V34H68Q73 44 68 55H43V68Z', '#8c3b44') + p('M25 44L39 31V39H63Q66 44 63 50H39V58Z', '#c4524e') }] },
  { id: 'cursor', w: 60, h: 60, parts: [{ name: 'cursor', svg: p('M4 8L56 30L4 52L15 30Z', '#a8432f') + p('M7 11L54 30L15 30Z', '#ffd27a') + p('M7 49L54 30L15 30Z', '#e8973a') }] },
  { id: 'arrowDown', w: 50, h: 40, parts: [{ name: 'arrow', svg: p('M4 6L25 13L46 6L25 37Z', '#a8432f') + p('M7 8L25 14.500V34Z', '#ffd27a') + p('M43 8L25 14.500V34Z', '#e8973a') }] },
  { id: 'marker', w: 100, h: 60, parts: [{ name: 'marker', svg: ['#a8662f', '#ffd98a'].map((c, i) => { const y = 31 - i * 2.5, a = 46 - i * 3, b = 25 - i * 2.5, k = 0.66 + i * 0.03; return `<path fill-rule="evenodd" d="M${50 - a} ${y}A${a} ${b} 0 1 1 ${50 + a} ${y}A${a} ${b} 0 1 1 ${50 - a} ${y}ZM${50 - a * k} ${y}A${a * k} ${b * k} 0 1 0 ${50 + a * k} ${y}A${a * k} ${b * k} 0 1 0 ${50 - a * k} ${y}Z" fill="${c}"/>`; }).join('') + p('M50 20L60 28.500L50 37L40 28.500Z', '#fff3d0') }] },
  { id: 'tideSun', w: 70, h: 70, parts: [{ name: 'rays', svg: p(burst(35, 35, 12, 33, 22), '#d97b2c') + p(burst(35, 35, 12, 29, 19, 0, 0, -1.309), '#f3b04a') + disc(35, 35, 17, '#ffd97e') + p('M26 27Q33 20 41 24Q32 25 28 33Z', '#fff3cc') }] },
  { id: 'tideMoon', w: 70, h: 70, parts: [{ name: 'moon', svg: disc(35, 35, 31, '#3b2a72') + disc(35, 35, 26, '#5a43a0') + p('M42 13A23 23 0 1 0 56 45A19 19 0 1 1 42 13Z', '#e3d6ff') + p(burst(49, 27, 4, 8, 2.6), '#fff3d0') }] },
  { id: 'tideMarker', w: 40, h: 50, parts: [{ name: 'pin', svg: p('M20 48L4 22L20 2L36 22Z', '#7a4326') + p('M20 42L9 22L20 7Z', '#fff3d0') + p('M20 42L31 22L20 7Z', '#f0b654') }] },
];
