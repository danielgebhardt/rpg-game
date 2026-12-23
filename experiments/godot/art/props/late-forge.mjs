// The Dawnforge's tools and mirrors, the mine's lever, and stone stands.
import { p, el, rc, pl, ln, g, range, limb, clump, leaf, rnd, star, flame, courses, scallop } from './_latelib.mjs';

const anvil = { id: 'anvil', w: 130, h: 104, ground: 96, parts: [
  { name: 'stump', z: 0, svg: p('M34 98C38 84 38 74 36 64L94 64C92 76 92 86 98 98Q66 104 34 98Z', '#6b4632') + g(p('M36 66Q65 74 94 66L94 60L36 60Z', '#a87850'), ln('M48 74C50 84 49 90 47 97M64 76L64 99M80 74C79 84 81 92 84 98', '#4a2c26', 2.4)) },
  { name: 'iron', z: 0.08, svg: p('M44 66C54 58 54 52 48 44L88 44C82 52 82 58 92 66Z', '#3c3a52') + p('M4 28C18 26 28 24 36 20L112 20L112 40C100 42 92 46 86 50L52 50C44 42 26 40 4 28Z', '#565a74') + p('M22 27C32 25 38 22 42 20L112 20L112 27Z', '#a3aac0') },
  { name: 'hammer', z: 0.14, svg: p('M60 18L104 2L107 8L64 24Z', '#9a6a42') + p('M46 8L66 4L70 22L50 26Z', '#747a94') + g(p('M46 8L52 7L56 25L50 26Z', '#b4bace')) },
  { name: 'spark', z: 0.18, glow: 0.9, anim: 'flicker', svg: star(36, 12, 8, 2.4, 4, '#ffd27a') + star(24, 2, 4, 1.4, 4, '#ff9a4a', -60) },
] };

const kiln = (hot) => { const a = hot ? ['#6d3f3a', '#91584a', '#b8765a', '#4d2a34'] : ['#4e4350', '#6b5c68', '#8a7a80', '#3a3040']; return [
  { name: 'chimney', z: -0.24, svg: p('M56 60L60 8L96 8L100 60Z', a[0]) + p('M52 0L104 0L100 14L56 14Z', a[1]) + courses(60, 16, 36, 40, 4, 3, a[3]) },
  { name: 'body', z: 0, svg: p('M2 172L4 78C6 52 26 40 64 38L88 38C124 40 146 52 148 78L150 172Z', a[1]) + g(courses(6, 62, 140, 108, 8, 6, a[0]).slice(3, -4)) + p('M36 166L36 114C36 88 54 76 75 76C96 76 114 88 114 114L114 166Z', '#231630') + p('M0 164L152 164L152 176L0 176Z', a[0]) },
  ...(hot ? [{ name: 'fire', z: 0.04, glow: 1, anim: 'flicker', pivot: [75, 164], svg: flame(58, 164, 36, 56, '#d8482e') + flame(94, 164, 34, 50, '#d8482e') + flame(75, 164, 48, 70, '#f07a32') + flame(74, 164, 30, 46, '#ffc04c') + flame(75, 164, 15, 26, '#fff2c0') }] : [{ name: 'ashes', z: 0.05, svg: p(clump(75, 162, 34, 13, 10, 5), '#6f6878') + p(clump(70, 159, 20, 8, 8, 6), '#9a92a0') + p('M58 158L94 146L96 151L62 163Z', '#3a2c34') }]),
  { name: 'arch', z: 0.12, svg: (() => { let s = ''; for (let i = 0; i < 9; i++) { const t = (i * 180) / 8 - 180, r = t * Math.PI / 180, cx = 75, cy = 114; const P = (R, da) => [cx + Math.cos(r + da) * R * (R > 45 ? 1 : 1), cy + Math.sin(r + da) * R]; s += pl([P(37, -0.17), P(i === 4 ? 60 : 53, -0.17), P(i === 4 ? 60 : 53, 0.17), P(37, 0.17)], i % 2 ? a[2] : a[1]); } return s; })() + p('M20 126L38 126L38 170L20 170Z', a[2]) + p('M112 126L130 126L130 170L112 170Z', a[2]) },
  { name: 'step', z: 0.24, svg: p('M12 166L138 166L146 180L4 180Z', a[0]) + p('M16 164L134 164L138 171L12 171Z', a[2]) + (hot ? g(el(48, 167, 5, 2, '#ffb04c'), el(92, 168, 4, 1.6, '#ff7a3a')) : g(el(48, 167, 8, 2, '#5a5060'))) },
]; };
const furnace = { id: 'furnace', w: 152, h: 184, ground: 178, parts: kiln(true) };
const furnaceCold = { id: 'furnaceCold', w: 152, h: 184, ground: 178, parts: kiln(false) };

const glass = (cx, cy, rx, ry, lit) => el(cx, cy, rx, ry, lit ? '#ffd27a' : '#5f8fb4') + el(cx, cy, rx * 0.86, ry * 0.86, lit ? '#ffe9a8' : '#93c0d6') + (lit ? star(cx, cy, rx * 0.8, rx * 0.3, 8, '#fffaf0') : g(p(`M${cx - rx * 0.55} ${cy + ry * 0.35}L${cx + rx * 0.2} ${cy - ry * 0.72}L${cx + rx * 0.45} ${cy - ry * 0.6}L${cx - rx * 0.36} ${cy + ry * 0.55}Z`, '#e4f4f4'), p(`M${cx - rx * 0.1} ${cy + ry * 0.68}L${cx + rx * 0.62} ${cy - ry * 0.36}L${cx + rx * 0.7} ${cy - ry * 0.22}L${cx + rx * 0.04} ${cy + ry * 0.7}Z`, '#c4e2ec')));
const mir = (id, lit) => ({ id, w: 130, h: 172, ground: 164, parts: [
  { name: 'rays', z: -0.1, glow: lit ? 0.8 : 0, anim: '', svg: star(65, 66, 64, 50, 16, lit ? '#f0b04a' : '#8a6238') },
  { name: 'stand', z: -0.02, svg: p('M59 118L71 118L74 152L56 152Z', '#8a6238') + p('M30 166C34 152 52 148 65 148C78 148 96 152 100 166Q65 172 30 166Z', '#6b4a34') + p('M42 160C46 152 58 150 65 150C72 150 84 152 88 160Q65 164 42 160Z', '#b8863f') },
  { name: 'ring', z: 0.06, svg: el(65, 66, 50, 52, '#c8963f') + el(65, 66, 44, 46, '#7a5230') },
  { name: 'glass', z: 0.1, glow: lit ? 1 : 0.12, svg: glass(65, 66, 40, 42, lit) },
  { name: 'yoke', z: 0.18, svg: p('M10 66C10 104 32 128 65 130C98 128 120 104 120 66L112 66C110 98 92 118 65 120C38 118 20 98 18 66Z', '#e0b050') + el(14, 64, 8, 8, '#ffd98a') + el(116, 64, 8, 8, '#ffd98a') + g(star(65, 125, 9, 4, 8, '#fff0c0')) },
] });

const bel = (id, lit) => ({ id, w: 160, h: 140, ground: 132, parts: [
  { name: 'back', z: -0.16, svg: p('M106 134L112 66L122 66L128 134Z', '#4a2e2c') + p('M28 134L38 84L46 84L48 134Z', '#4a2e2c') },
  { name: 'bag', z: 0, anim: 'breathe', pivot: [30, 104], svg: p('M22 100C50 60 96 32 134 28C146 52 146 86 138 106C96 116 50 114 22 104Z', '#7a3a34') + g(p('M40 100C62 72 98 48 132 42L136 54C104 60 70 80 50 102Z', '#a8564a'), p('M66 104C84 86 110 72 138 66L139 80C118 84 98 94 86 106Z', '#a8564a'), ln('M46 100C68 74 98 54 134 48M76 104C92 90 114 78 139 73', '#5a262a', 2.4)) },
  { name: 'boards', z: 0.1, svg: p('M14 104L142 104L146 116L16 116Z', '#8a5a38') + p('M20 98C50 58 94 24 138 18L142 28C100 36 56 66 28 102Z', '#a87044') + g(el(60, 110, 2.6, 2.6, '#e8b04a'), el(96, 110, 2.6, 2.6, '#e8b04a'), el(128, 110, 2.6, 2.6, '#e8b04a')) + p('M0 98L26 92L30 114L0 108Z', '#7c8098') },
  { name: 'legs', z: 0.2, svg: p('M30 134L38 114L52 114L46 134Z', '#6b4432') + p('M112 134L110 114L124 114L130 134Z', '#6b4432') + p('M24 128L138 128L140 136L22 136Z', '#8a5a38') },
  { name: 'handle', z: 0.06, anim: 'sway', pivot: [136, 24], svg: p('M130 22L152 2L159 8L138 32Z', '#c89a50') },
  ...(lit ? [{ name: 'fire', z: 0.16, glow: 1, anim: 'flicker', pivot: [10, 100], svg: flame(15, 100, 28, 54, '#f07a32') + flame(15, 99, 16, 34, '#ffc04c') + flame(15, 98, 7, 17, '#fff2c0') }] : []),
] });

const leverDown = { id: 'leverDown', w: 110, h: 110, ground: 102, parts: [
  { name: 'arm', z: -0.02, svg: p('M50 88L86 26L94 31L62 92Z', '#a8764a') + el(91, 24, 13, 13, '#2f7a4c') + el(90, 22, 9.5, 9.5, '#5ab868') },
  { name: 'knob', z: 0.01, glow: 0.6, svg: el(87, 19, 4, 3.4, '#d6f4b0') },
  { name: 'box', z: 0.1, svg: p('M18 104L24 72C40 66 70 66 86 72L92 104Q55 110 18 104Z', '#514c62') + p('M28 98L32 78C44 73 66 73 78 78L82 98Q55 102 28 98Z', '#78738a') + g(p('M44 86C46 80 64 80 68 86L66 90L46 90Z', '#2b2038'), el(34, 94, 2.4, 2.4, '#c8c4d0'), el(76, 94, 2.4, 2.4, '#c8c4d0')) },
] };
const pedestal = { id: 'pedestal', w: 116, h: 92, ground: 84, parts: [
  { name: 'base', z: 0, svg: p('M8 86L14 68L102 68L108 86Z', '#5c566c') + p('M26 72L30 30L86 30L90 72Z', '#8682944'.slice(0, 7)) + g(star(58, 51, 13, 5, 8, '#aaa5b4'), el(58, 51, 3.4, 3.4, '#5c566c')) },
  { name: 'top', z: 0.16, svg: p('M14 18L102 18L98 34L18 34Z', '#a9a4b2') + p('M20 12L96 12L102 20L14 20Z', '#ccc6cc') + g(el(58, 16, 22, 3, '#7c768a')) },
] };
export default [anvil, furnace, furnaceCold, mir('mirror', false), mir('mirrorLit', true), bel('bellows', false), bel('bellowsLit', true), leverDown, pedestal];
