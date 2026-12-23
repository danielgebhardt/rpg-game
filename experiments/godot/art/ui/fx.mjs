// Scraps of pale paper for battle effects and drifting motes: tinted in the game.
import { p, g, burst } from '../backdrops/_lib.mjs';
const A = '#dcd8e4', B = '#fffdf6';
const one = (id, w, h, svg) => ({ id, w, h, parts: [{ name: id, pivot: [w / 2, h / 2], svg }] });
const crescent = (k) => { const m = (x, y) => `${(74 + (x - 74) * k).toFixed(1)} ${(42 + (y - 42) * k).toFixed(1)}`; return `M${m(4, 10)}C${m(78, -8)} ${m(134, 44)} ${m(110, 116)}C${m(104, 72)} ${m(66, 26)} ${m(4, 10)}Z`; };
export default [
  one('spark', 60, 60, p(burst(30, 30, 4, 28, 6.5), A) + p(burst(30, 30, 4, 18, 5), B)),
  one('star', 60, 60, p(burst(30, 32, 5, 28, 13), A) + p(burst(30, 32, 5, 19, 9), B)),
  one('leaf', 60, 40, p('M3 32C8 8 32 0 57 8C50 30 26 40 8 30L3 37Z', A) + g(p('M12 26C18 12 34 6 52 10C46 24 28 32 12 26Z', B), '<path d="M10 28Q28 22 50 11M24 23L24 13M33 19L37 10M27 22L36 25" stroke="#c4bfd0" stroke-width="1.8" fill="none"/>')),
  one('petal', 50, 40, p('M4 22C10 4 34 0 46 12L39 18L47 24C36 38 12 38 4 22Z', A) + p('M10 21C16 10 30 7 38 13L32 18L38 22C30 30 16 30 10 21Z', B)),
  one('puff', 120, 100, p('M22 80C2 78 2 54 20 52C14 30 38 20 50 30C58 8 90 14 88 36C110 32 118 58 102 66C108 84 84 92 74 82C62 96 36 94 22 80Z', A) + p('M32 72C18 70 20 56 32 56C30 42 46 36 54 44C62 28 80 32 78 48C94 48 96 62 84 65C82 76 68 76 62 70C54 80 38 80 32 72Z', B)),
  one('slash', 120, 120, p(crescent(1), A) + p(crescent(0.78), B)),
  one('flamebit', 60, 80, p('M30 77C6 76 0 52 14 38C16 46 20 48 22 48C16 28 26 14 38 3C36 20 56 32 55 54C54 70 44 78 30 77Z', A) + p('M31 71C16 70 15 56 24 48C26 54 30 54 31 52C28 42 32 34 37 28C38 40 48 46 46 58C45 67 39 72 31 71Z', B)),
  one('iceshard', 50, 100, p('M25 2L44 34L36 80L23 98L8 72L6 30Z', '#c9c6dc') + p('M25 8L24 90L12 70L10 32Z', B) + p('M27 10L40 35L33 76L27 88Z', '#e9e8f2')),
  one('boltbit', 60, 200, p('M34 2L6 84L26 88L10 140L24 142L12 198L52 124L36 120L56 66L36 62L48 4Z', A) + p('M36 12L14 80L34 83L18 134L32 137L22 172L44 128L28 125L48 71L29 67L42 11Z', B)),
  one('hit', 160, 160, p(burst(80, 80, 11, 76, 40, 5, 0.3), '#cfcadb') + p(burst(80, 80, 11, 58, 32, 5, 0.3), A) + p(burst(80, 80, 9, 38, 20, 9, 0.24), B)),
];
