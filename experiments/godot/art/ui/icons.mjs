// Status discs (48) and menu icons (64).
import { p, g, burst } from '../backdrops/_lib.mjs';
const W = '#fff8e8', K = '#231630', Y = '#ffd27a', O = '#e8b04a';
const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const st = (id, dark, col, sym) => ({ id: 'st_' + id, w: 48, h: 48, scale: 3, parts: [{ name: 'disc', svg: c(24, 24, 22.5, dark) + c(24, 24, 18.5, col) + sym }] });
const SH = 'M24 8Q30 12 38 12Q39 32 24 41Q9 32 10 12Q18 12 24 8Z';
const flake = (r, w) => [0, 60, 120].map((a) => `<g transform="rotate(${a} 24 24)">${line(`M24 ${24 - r}V${24 + r}M${24 - r * 0.32} ${24 - r * 0.92}L24 ${24 - r * 0.58}L${24 + r * 0.32} ${24 - r * 0.92}M${24 - r * 0.32} ${24 + r * 0.92}L24 ${24 + r * 0.58}L${24 + r * 0.32} ${24 + r * 0.92}`, W, w)}</g>`).join('');
const blade = (a) => `<g transform="rotate(${a} 24 24)">${p('M24 5L27.5 11V29H20.500V11Z', W)}${p('M24 5L27.5 11V29H24Z', '#cfc8dc')}${p('M15.5 29H32.500V32.500H15.500Z', Y)}${p('M22.2 32H25.800V40H22.200Z', '#7a4326')}</g>`;
const link = (x, y) => `<rect x="${x - 9}" y="${y - 5.5}" width="18" height="11" rx="5.5" fill="none" stroke="${W}" stroke-width="3.8"/>`;
const status = [
  st('poison', '#3d1c5c', '#8d4fc4', p('M24 7C28 16 36 21 36 29A12 11.5 0 0 1 12 29C12 21 20 16 24 7Z', '#e3c2ff') + g(c(20, 28, 2.7, '#3d1c5c'), c(28, 28, 2.7, '#3d1c5c'), p('M20 34H28V36.500H20Z', '#3d1c5c'))),
  st('sleep', '#26365e', '#5c80bd', p('M11 11H28V15.500L18.5 27H28V32H10.500V27.500L20 16H11Z', W) + p('M28 26H38V29L32.5 35H38V38.500H27.500V35.500L33 29.500H28Z', Y)),
  st('atkUp', '#6a1f22', '#cf4c3c', p('M24 7L38 22H31V29H17V22H10Z', W) + p('M17 32H31V39H17Z', Y)),
  st('defUp', '#1f3566', '#4a78bf', p(SH, W) + p('M24 13Q28 15.5 33.5 16Q33 29 24 35Z', '#8db4ea') + p('M24 13Q20 15.5 14.5 16Q15 29 24 35Z', '#c4dcf7')),
  st('frostUp', '#12424f', '#4a98a6', p(SH, '#1c6377') + g(flake(10, 2.4))),
  st('charge', '#6e3208', '#ef9430', p('M19 7H29.500L27.5 28H21Z', W) + c(24, 36, 4.8, W)),
  st('barrier', '#1c4a60', '#4394ae', g(p('M9 33A15 17 0 0 1 39 33Z', '#a9e4f2'), line('M9 33A15 17 0 0 1 39 33', W, 3), line('M24 16V33M12 25H36', W, 1.6)) + p('M7 32H41V37H7Z', W)),
  st('doom', '#231630', '#5e5078', p('M24 8C35 8 40 16 38 25C37 29 33 29 33 32V38H15V32C15 29 11 29 10 25C8 16 13 8 24 8Z', W) + g(c(18, 22, 4.3, K), c(30, 22, 4.3, K), p('M24 26L26.5 30.500H21.500Z', K), line('M20.5 34V38M24 34V38M27.5 34V38', K, 1.6))),
  st('bound', '#2f3548', '#6e7a94', `<g transform="rotate(-38 24 24)">${link(15.5, 24)}${link(32.5, 24)}<rect x="19" y="21.8" width="10" height="4.4" rx="2.2" fill="${Y}"/></g>`),
  st('marked', '#5e1228', '#d23c56', g(`<circle cx="24" cy="24" r="10.5" fill="none" stroke="${W}" stroke-width="3.4"/>`, line('M24 7V15M24 33V41M7 24H15M33 24H41', W, 3.4), c(24, 24, 3.6, Y))),
  st('rewind', '#5e4412', '#d2a03c', g(line('M15.5 14.500A13 13 0 1 1 11.5 28', W, 4)) + p('M20 6L20 21L7 17Z', W) + g(line('M24.5 17V25L30 28', K, 2.8))),
  st('echo', '#12504c', '#3aa391', c(12.5, 24, 4.2, Y) + g(line('M19 16A11 11 0 0 1 19 32', W, 3.2), line('M25 11.500A17 17 0 0 1 25 36.5', W, 3.2), line('M31 8.500A22 22 0 0 1 31 39.5', W, 3.2))),
  st('shell', '#1d4662', '#5a9cc0', p('M24 7C34 7 40 14 40 24C40 34 34 41 24 41C14 41 8 34 8 24C8 14 14 7 24 7Z', W) + g(line('M24 15V8M24 33V40M31.5 19.5L38 15M31.5 28.5L38 33M16.5 19.5L10 15M16.5 28.5L10 33', '#3f7ea2', 2.4)) + p('M24 13.5L33 18.5V29.5L24 34.5L15 29.5V18.5Z', '#7fc0dc')),
  st('blades', '#6a2420', '#d4674c', blade(45) + blade(-45)),
  st('mirror', '#3a3358', '#8a80b4', `<rect x="21.5" y="32" width="5" height="9" fill="${O}"/><ellipse cx="24" cy="21" rx="12" ry="14" fill="${O}"/>` + g('<ellipse cx="24" cy="21" rx="8.6" ry="10.6" fill="#dcecf8"/>', line('M20 23L27 14M22.5 27.500L29.5 18.5', '#fff', 2.2))),
];
const ic = (id, svg) => ({ id: 'ic_' + id, w: 64, h: 64, scale: 2.5, parts: [{ name: 'icon', svg }] });
const star4 = (x, y, r, f) => p(burst(x, y, 4, r, r * 0.3), f);
const sword = (s = '') => `<g ${s}>` + p('M32 2L38 11V42H26V11Z', '#8c93b0') + '</g>' + `<g ${s}>` + p('M32 6L35.5 12V42H32Z', '#c5cadb') + p('M32 6L28.5 12V42H32Z', '#f5f3ee') + '</g>' + `<g ${s}>` + p('M17 40Q32 45 47 40L46 47Q32 50 18 47Z', '#d0902f') + p('M29 47H35V56H29Z', '#7a4326') + c(32, 58, 4, O) + '</g>';
const shield = (a, b, d, e) => p('M32 4Q42 10 55 10Q57 44 32 60Q7 44 9 10Q22 10 32 4Z', a) + p('M32 10Q41 15 49 15.500Q50 41 32 53Q14 41 15 15.500Q23 15 32 10Z', b) + p('M32 10Q41 15 49 15.500Q50 41 32 53Z', d) + p(burst(32, 31, 4, 13, 6), e);
const menu = [
  ic('items', p('M14 26C8 40 6 58 18 60H46C58 58 56 40 50 26Z', '#7a4a30') + p('M18 28C13 40 12 54 21 56H43C52 54 51 40 46 28Z', '#a86e44') + p('M22 18Q32 2 42 18L38 20Q32 10 26 20Z', '#5b3626') + p('M12 18H52Q56 34 32 38Q8 34 12 18Z', '#c98f58') + `<rect x="26" y="32" width="12" height="13" rx="3" fill="${O}"/>`),
  ic('heal', p('M32 58C6 40 2 24 10 14C18 5 29 9 32 18C35 9 46 5 54 14C62 24 58 40 32 58Z', '#a8324a') + p('M32 51C12 37 9 25 15 18C21 12 29 16 32 25C35 16 43 12 49 18C55 25 52 37 32 51Z', '#dd5a68') + p('M28 22H36V29H43V37H36V44H28V37H21V29H28Z', W)),
  ic('skills', p('M8 12Q20 6 32 14Q44 6 56 12V52Q44 47 32 55Q20 47 8 52Z', '#4a3a86') + p('M12 11Q22 7 32 15V50Q22 43 12 47Z', W) + p('M52 11Q42 7 32 15V50Q42 43 52 47Z', '#eadfca') + star4(32, 30, 19, '#7a4fc0') + star4(32, 30, 11, Y)),
  ic('equip', shield('#33508a', '#5f8ccc', '#4a74b4', W) + `<g transform="translate(9 8) rotate(40 32 32) scale(.92)">${p('M32 0L38 10V42H26V10Z', '#8c93b0')}</g><g transform="translate(9 8) rotate(40 32 32) scale(.92)">${p('M32 5L35.5 12V42H28.500V12Z', '#f5f3ee')}${p('M18 41H46V47H18Z', '#d0902f')}${p('M29 47H35V58H29Z', '#7a4326')}</g>`),
  ic('shards', p('M32 2L50 20L44 48L30 62L16 46L14 20Z', '#b06a1e') + p('M32 6L30 57L19 44L17 21Z', '#ffe3a0') + p('M33 6L47 21L41 46L32 57Z', '#eda63a') + p('M32 6L40 24L32 57L25 24Z', '#ffcc62')),
  ic('status', p('M8 60C8 42 18 38 32 38C46 38 56 42 56 60Z', '#3c4f8c') + p('M24 38L32 50L40 38Z', O) + c(32, 22, 17, '#5b3626') + p('M20 24C20 14 44 14 44 24C44 38 38 42 32 42C26 42 20 38 20 24Z', '#f2c79c') + p('M17 26C14 6 50 4 47 26C42 24 38 20 36 15C32 21 24 24 17 26Z', '#7a4a30')),
  ic('quests', p('M12 10H50V54H12Z', '#d6b27c') + p('M15 12H47V52H15Z', '#fbeed3') + p('M8 5H52Q58 10 52 16H8Q3 10 8 5Z', '#b8864e') + p('M12 48H56Q61 54 56 59H12Q6 54 12 48Z', '#b8864e') + g(p('M29 21H36L34.5 35H30.500Z', '#c4524e'), c(32.5, 40.5, 3.2, '#c4524e'))),
  ic('save', p('M4 24Q18 17 30 25Q42 17 56 24V58Q42 52 30 60Q18 52 4 58Z', '#8c3b44') + p('M7 21Q19 15 30 24V56Q19 48 7 53Z', W) + p('M53 21Q41 15 30 24V56Q41 48 53 53Z', '#eadfca') + g(p('M12 28Q19 26 25 30V32.5Q19 28.5 12 30.5ZM12 35Q19 33 25 37V39.5Q19 35.5 12 37.5ZM12 42Q19 40 25 44V46.5Q19 42.5 12 44.5Z', '#c9a678')) + p('M62 2C44 4 34 18 35 32L33 45L38 35C52 34 62 20 62 2Z', '#5f8ccc') + p('M62 2C46 8 40 20 38 35C52 34 62 20 62 2Z', '#b9d4f2')),
  ic('settings', p(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.28318, P = (r, d) => `${(32 + Math.cos(a + d) * r).toFixed(1)} ${(32 + Math.sin(a + d) * r).toFixed(1)}`; return `${i ? 'L' : 'M'}${P(21, -0.27)}L${P(29.5, -0.17)}L${P(29.5, 0.17)}L${P(21, 0.27)}`; }).join('') + 'Z', '#6a5a7c') + c(32, 32, 18, '#9a8bac') + c(32, 32, 10, '#4a3b5e') + c(32, 32, 6, O)),
  ic('sword', sword('transform="rotate(45 32 32)"')),
  ic('armor', p('M18 6L26 11Q32 15 38 11L46 6L60 18L52 30L48 27V58H16V27L12 30L4 18Z', '#4b5a86') + p('M20 11L27 16Q32 18 37 16L44 11L45 54H19Z', '#8696bf') + p('M32 18Q37 18 44 12L45 54H32Z', '#6c7dab') + p('M17 40H47V46H17Z', '#7a4326') + p('M28 38H36V48H28Z', O)),
  ic('ring', `<path fill-rule="evenodd" d="M32 22A20 20 0 1 0 32.1 22ZM32 30A12 12 0 1 1 31.9 30Z" fill="#c98a2a"/><path fill-rule="evenodd" d="M32 23.500A17.5 17.5 0 1 0 32.1 23.500ZM32 28A13.5 13.5 0 1 1 31.9 28Z" fill="#ffd98a"/>` + p('M20 12L26 3H38L44 12L32 28Z', '#6a3fae') + p('M26 5H38L32 25L23 12Z', '#c5a2f2')),
  ic('potion', p('M25 8H39V24C52 30 56 42 50 52C46 60 18 60 14 52C8 42 12 30 25 24Z', '#8fb3c4') + p('M28 10H36V27C48 32 51 42 46 50C42 56 22 56 18 50C13 42 16 32 28 27Z', '#e2f1f2') + p('M15.5 39Q24 34 32 39Q40 43 48.5 38Q50 46 46 50C42 56 22 56 18 50Q14.5 45 15.5 39Z', '#d8485e') + p('M24 2H40V11H24Z', '#a86e44') + g(c(26, 47, 2.6, '#f59a9e'), c(35, 49, 2, '#f59a9e'), c(38, 44, 1.6, '#f59a9e'))),
  ic('key', `<g transform="rotate(45 32 32)"><path d="M27 26H37V60H27ZM36 42H47V49H36ZM36 52H44V59H36Z" fill="#a8662f"/></g><g transform="rotate(45 32 32)"><path fill-rule="evenodd" d="M32 0A15 15 0 1 0 32.1 0ZM32 8A7 7 0 1 1 31.9 8Z" fill="#d0902f"/></g><g transform="rotate(45 32 32)"><path fill-rule="evenodd" d="M32 3A12 12 0 1 0 32.1 3ZM32 7A8 8 0 1 1 31.9 7Z" fill="#ffd98a"/><path d="M30 27H34V58H30Z" fill="#ffd98a"/></g>`),
  ic('gold', [[22, 50], [22, 42], [22, 34]].map(([x, y]) => `<ellipse cx="${x}" cy="${y + 3}" rx="18" ry="8" fill="#a8662f"/><ellipse cx="${x}" cy="${y}" rx="18" ry="8" fill="#f0b850"/>`).join('') + c(44, 38, 18, '#b8762c') + c(44, 37, 16, '#ffd27a') + p(burst(44, 37, 8, 11, 5.5), '#d98a35')),
  ic('attack', sword('transform="rotate(45 32 32)"') + `<g>${line('M6 28Q8 12 24 6', W, 4)}${line('M14 32Q16 20 28 14', W, 2.6)}</g>`),
  ic('defend', shield('#6b4a2c', '#d9a548', '#b8802f', W)),
  ic('run', p('M22 4H42V30Q56 36 60 44Q61 50 56 52H20Z', '#6e4228') + p('M25 8H39V33Q50 38 55 45H24Z', '#a86e44') + p('M20 49H60V58H36V54H32V58H20Z', '#3e2430') + p('M22 4H42V12H22Z', '#d9b27a') + `<g>${line('M4 20H15M2 32H15M6 44H14', W, 3.8)}</g>`),
];
export default [...status, ...menu];
