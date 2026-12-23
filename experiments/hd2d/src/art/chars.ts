/**
 * The cast in detail: 32x48 walking sprites and 80x64 battle poses, drawn in code from the same LOOKS
 * (hair, clothes and hat colours) as the original game's 16x20 characters. See charfig.ts for the painting.
 */
import { LOOKS, type Look } from '../../core/art/chars';
import { darken, lighten, PixelCanvas, type RGB } from '../../core/engine/pixel';
import { cap, ell, Fig, poly, ramp, type Pt } from './charfig';
import { hairBehind, hairBehindSide, headBack, headFront, headSide, type Face, type HeadBuild } from './charhead';

export interface WalkSheet {
  fw: 32;
  fh: 48;
  frames: Record<'down' | 'up' | 'right', PixelCanvas[]>;
}
export interface BattleSheet {
  fw: number;
  fh: number;
  frames: Record<'idle' | 'ready' | 'attack' | 'cast' | 'hurt' | 'ko' | 'victory', PixelCanvas[]>;
}

export interface Build extends HeadBuild {
  /** heights above the ground */
  dims: 'man' | 'woman' | 'child' | 'old';
  body: 'tunic' | 'robe' | 'dress' | 'armor';
  cape?: RGB;
  apron?: RGB;
  belt?: RGB;
  prop?: 'spear' | 'staff' | 'cane' | 'sword' | 'hammer';
  /** a short cloak over the shoulders */
  mantle?: boolean;
  gloves?: RGB;
  pants?: RGB;
  boots?: RGB;
  scarf?: boolean;
  stripes?: boolean;
}

const DIMS = {
  man: { head: 31.5, sh: 23, hip: 13, w: 6.3, hw: 4.4 },
  woman: { head: 30.5, sh: 22.4, hip: 13, w: 5.3, hw: 4.3 },
  child: { head: 23, sh: 15, hip: 8, w: 4.6, hw: 3.8 },
  old: { head: 29.5, sh: 21.6, hip: 12, w: 5.8, hw: 4.6 },
};

const B: Record<string, Partial<Build>> = {
  kael: { hair: 'spiky', cape: 0xb8403a, belt: 0x7a4c28, eyes: 0x3a68b0, prop: 'sword', gloves: 0x6a4428, pants: 0xb8a488, boots: 0x6e4226 },
  lyra: { dims: 'woman', body: 'robe', hair: 'long', fem: true, eyes: 0x5a48b8, belt: 0xe8c060, mantle: true },
  tobin: { body: 'robe', hair: 'short', eyes: 0x4a7a3a, belt: 0x8a6030, mantle: true },
  vex: { hair: 'tied', eyes: 0x3a8a80, belt: 0x6a4a30, scarf: true, gloves: 0x4a3c48, pants: 0x3c4454, boots: 0x5c3c2a },
  elder: { dims: 'old', body: 'robe', hair: 'long', fem: true, old: true, eyes: 0x5a6a9a, belt: 0xd8b860, mantle: true, prop: 'staff' },
  man: { hair: 'short', belt: 0x5a3a20 },
  woman: { dims: 'woman', body: 'dress', hair: 'tied', fem: true, apron: 0xf0e8dc, eyes: 0x4a6a3a },
  girl: { dims: 'child', body: 'dress', hair: 'pigtails', fem: true, eyes: 0x3a6ab0 },
  boy: { dims: 'child', hair: 'short', belt: 0x5a3a20 },
  oldman: { dims: 'old', hair: 'bald', beard: 'full', old: true, prop: 'cane', belt: 0x4a3222 },
  oldwoman: { dims: 'old', body: 'dress', hair: 'bun', fem: true, old: true, apron: 0xd8cfc4, eyes: 0x5a5a78 },
  merchant: { hair: 'short', beard: 'moustache', apron: 0xe8dcc0, belt: 0x5a3a20 },
  guard: { body: 'armor', hair: 'short', prop: 'spear', belt: 0x5a3a20 },
  sailor: { hair: 'short', beard: 'short', stripes: true, belt: 0x3a2a20, scarf: true },
  priest: { body: 'robe', hair: 'short', mantle: true, belt: 0xd0a030, old: true },
  innkeep: { hair: 'short', beard: 'full', apron: 0xf4f0e8, belt: 0x5a3a20 },
  morvane: { body: 'robe', hair: 'long', mantle: true, eyes: 0xc83048, cape: 0x3a1448 },
  king: { body: 'robe', hair: 'swept', beard: 'full', cape: 0x8a2030, mantle: true },
  ansa: { dims: 'woman', hair: 'tied', fem: true, apron: 0x7a5236, eyes: 0xb06020, prop: 'hammer' },
  brannoc: { dims: 'old', body: 'robe', hair: 'swept', beard: 'short', belt: 0x4a6a60 },
  ravel: { body: 'robe', hair: 'short', mantle: true },
  marine: { hair: 'short', beard: 'short', scarf: true, belt: 0x6a4a28, prop: 'sword' },
  ansel: { dims: 'old', hair: 'swept', beard: 'moustache', old: true },
  hesper: { dims: 'woman', body: 'robe', hair: 'long', fem: true, mantle: true },
  orla: { dims: 'woman', hair: 'tied', fem: true, apron: 0x8a6a4a, prop: 'hammer' },
  coachman: { hair: 'short', beard: 'moustache', cape: 0x4a3018 },
  elianne: { dims: 'woman', body: 'dress', hair: 'long', fem: true, eyes: 0x8a6ab8 },
  sable9: { dims: 'woman', body: 'armor', hair: 'long', fem: true, eyes: 0x9a4ac8, cape: 0x3a1c48, prop: 'sword' },
  marra9: { dims: 'woman', body: 'robe', hair: 'bun', fem: true, belt: 0xe0b070, mantle: true },
  mother: { dims: 'woman', body: 'dress', hair: 'bun', fem: true, apron: 0xf4ecdc, eyes: 0x3a68b0 },
  garrick: { hair: 'bald', beard: 'full', apron: 0x5a4434, prop: 'hammer', belt: 0x3a2a1c },
  odile: { dims: 'woman', body: 'robe', hair: 'veil', fem: true, eyes: 0x4a6a9a, belt: 0xf0d060 },
  bram: { hair: 'short', beard: 'full', belt: 0x7a5230, boots: 0x3a2a20 },
  nell: { dims: 'woman', body: 'dress', hair: 'pigtails', fem: true, apron: 0xd8c08a, eyes: 0x3a7a8a },
  hal: { dims: 'old', hair: 'bald', beard: 'short', old: true, prop: 'cane', belt: 0x4a3222 },
  alder: { dims: 'old', body: 'robe', hair: 'swept', beard: 'full', old: true, belt: 0xe0b84a, cape: 0x2f4a40, mantle: true },
  maud: { dims: 'old', body: 'dress', hair: 'bun', fem: true, old: true, scarf: true, eyes: 0x5a5a78 },
  ysolde: { dims: 'woman', body: 'robe', hair: 'long', fem: true, eyes: 0x4a5ab0, belt: 0xf0c850, cape: 0x28305a, prop: 'staff' },
  lamplighter: { hair: 'short', mantle: true, belt: 0x6a4a30, prop: 'staff' },
  hilde: { dims: 'woman', hair: 'tied', fem: true, apron: 0x5a4434, prop: 'hammer', eyes: 0x4a7a5a },
  fen: { dims: 'old', hair: 'short', beard: 'full', old: true, belt: 0x3a2a1c, boots: 0x3a3a40 },
  brynja: { dims: 'woman', body: 'robe', hair: 'long', fem: true, cape: 0xe8e4dc, mantle: true, belt: 0xc8d0e0, eyes: 0x4a80b0 },
  sigrun: { dims: 'old', body: 'dress', hair: 'pigtails', fem: true, old: true, mantle: true, prop: 'cane', eyes: 0x5a7a9a },
  pell: { dims: 'old', body: 'robe', hair: 'bald', beard: 'short', old: true, belt: 0xe8dcb0, mantle: true },
  scout: { hair: 'short', mantle: true, belt: 0x4a3a24 },
  morvane9: { dims: 'old', body: 'robe', hair: 'long', beard: 'short' },
  ghost: { body: 'robe', hair: 'long', eyes: 0x4a80b0 },
};
const buildOf = (id: string): Build => {
  const b = { dims: 'man', body: 'tunic', hair: 'short', ...(B[id] ?? {}) } as Build;
  if (b.dims === 'child') b.size = 0.92;
  return b;
};

const folds = (k: number, ph = 0) => (x: number, y: number) => {
  const v = Math.sin(x * k + ph + y * 0.12);
  return v > 0.82 ? 1 : v < -0.7 ? -1 : 0;
};
const STEEL = 0xb4bccc;
const GOLD = 0xe0b04c;

// ------------------------------------------------------------------ front and back

function frontal(look: Look, b: Build, up: boolean, fr: number): PixelCanvas {
  const f = new Fig(32, 48);
  const d = DIMS[b.dims];
  const G = 45;
  const bob = [0, 1, 1, 0, 1, 0][fr];
  const sw = [0, 0, 1, 0, -1, 0][fr];
  const pass = [0, 0, 0, 1, 0, -1][fr];
  const X = 16;
  const hy = Math.round(G - d.head) + bob;
  const sh = G - d.sh + bob;
  const hip = G - d.hip + bob;
  const cloth = ramp(look.clothes);
  const pants = ramp(b.pants ?? look.pants);
  const boots = ramp(b.boots ?? look.boots ?? 0x4a3322);
  const skin = ramp(look.skin ?? 0xf3c99c, 'skin');
  const acc = ramp(look.accent ?? 0xece3c8);
  const long = b.body === 'robe' || b.body === 'dress';
  const steel = ramp(STEEL, 'metal');
  const sway = sw * 0.8 + pass * 0.4;

  const cape = () => {
    if (!b.cape) return;
    const c = ramp(b.cape);
    const wd = up ? 7.6 : 8.4;
    f.paint(poly([[X - 5.6, sh - 1], [X + 5.6, sh - 1], [X + wd + sway, hip + 1], [X + wd + 0.6 + sway * 1.5, G - 3], [X + 3 + sway, G - 1.6], [X - 3 + sway, G - 1.6], [X - wd - 0.6 + sway * 1.5, G - 3], [X - wd + sway, hip + 1]], 0.7), c, { d: up ? 0 : -1, fold: folds(0.95, sway) });
  };
  if (!up) {
    hairBehind(f, X, hy, look, b, -sway * 0.7);
    cape();
  }

  // legs and boots; the leg going away from the viewer is higher and darker
  const child = b.dims === 'child';
  const lr = child ? 1.8 : 2.35;
  const lx = long ? 2.4 : child ? 2.2 : 2.9;
  for (const k of [-1, 1]) {
    const fwd = sw * -k * (up ? -1 : 1);
    const lift = fwd < 0 ? 2.6 : pass === k ? 2 : 0;
    const fy = G - lift;
    const x = X + k * lx - (fwd > 0 ? k * 0.6 : 0);
    const dd = fwd < 0 ? -1 : 0;
    if (!long) f.paint(cap(X + k * (lx - 0.2), hip, lr + 0.3, x, fy - 3, lr), pants, { d: dd });
    f.paint(cap(x, fy - (child ? 2.2 : 3.8), lr + 0.1, x, fy - 1.4, lr), boots, { d: dd });
    f.paint(ell(x + k * 0.2, fy - 0.8, lr + 0.5, 1.7), boots, { d: dd, soft: true });
    if (!long && !child) for (let i = -2; i < 2; i++) f.dot(x + i, fy - 6, boots, i < 0 ? 4 : 3);
  }

  // body
  const waist = d.hw - 0.2;
  const arm = (k: number) => {
    const fwd = sw * k * (up ? -1 : 1);
    const hx = X + k * (d.w + 1.3 - (fwd > 0 ? 1 : 0));
    const hh = hip + (child ? -1 : 0.6) - Math.abs(fwd) * (fwd < 0 ? 2 : 0.6);
    const dd = fwd < 0 ? -1 : 0;
    const r = child ? 1.6 : 2;
    const ar = b.body === 'armor' ? ramp(look.clothes) : cloth;
    f.paint(ell(hx, hh + 0.6, 1.7, 1.8), b.gloves ? ramp(b.gloves) : skin, { d: dd });
    if (long) f.paint(poly([[X + k * (d.w - 1.8), sh], [X + k * (d.w + 0.9), sh + 1], [hx + k * 2.2, hh - 0.6], [hx - k * 2, hh]], 0.85), ar, { d: dd, fold: folds(1.2) });
    else f.paint(cap(X + k * (d.w - 0.4), sh + 1.6, r + 0.2, hx, hh - 1.4, r - 0.1), ar, { d: dd });
    if (b.stripes) for (const o of [2, 5]) for (let i = -2; i < 2; i++) if (f) f.dot(X + k * (d.w + 0.4) + i, sh + 2 + o, acc, 2);
    if (b.body === 'armor') {
      f.paint(cap(X + k * (d.w + 0.3), hip - 5, 2.1, hx, hh - 1.4, 2.1), steel, { max: 5, d: dd });
      f.paint(ell(X + k * (d.w - 0.1), sh + 1.4, 3.2, 2.6), steel, { max: 5 });
    } else if (b.gloves) f.paint(cap(X + k * (d.w + 0.7), hip - 3, 2.1, hx, hh - 1.2, 1.9), ramp(b.gloves), { d: dd });
  };
  if (up) for (const k of [-1, 1]) arm(k);

  const top: Pt[] = [[X - d.w + 1.6, sh - 1], [X + d.w - 1.6, sh - 1], [X + d.w, sh + 1.4], [X + waist + 0.4, hip - 2.5]];
  const bot: Pt[] = [[X - waist - 0.4, hip - 2.5], [X - d.w, sh + 1.4]];
  if (long) {
    const hem = b.body === 'robe' ? 7.8 : 7.2;
    const hw = child ? 5.8 : hem;
    const hy2 = G - (b.body === 'robe' ? 1.4 : child ? 4 : 2.6);
    f.paint(poly([[X - waist - 0.6, hip - 3], [X + waist + 0.6, hip - 3], [X + hw - 0.8 + sway, hip + (G - hip) * 0.55], [X + hw + sway * 1.4, hy2], [X + hw * 0.4 + sway, hy2 + 1], [X - hw * 0.4 + sway, hy2 + 1], [X - hw + sway * 1.4, hy2], [X - hw + 0.8 + sway, hip + (G - hip) * 0.55]], 0.8), cloth, { fold: folds(0.9, 0.6 - sway * 0.8) });
    // trimmed hem
    for (let x = -9; x < 9; x++) for (const y of [0]) if (Math.abs(x + 0.5 - sway * 1.4) < hw - 0.6) f.dot(X + x, hy2 - 0.6 + (Math.abs(x + 0.5 - sway) < hw * 0.5 ? 1 : 0) + y, acc, x < -3 ? 4 : x < 3 ? 3 : 2);
  } else if (b.body === 'armor') {
    f.paint(poly([[X - waist - 0.4, hip - 3], [X + waist + 0.4, hip - 3], [X + 6 + sway, hip + 5.4], [X - 6 + sway, hip + 5.4]], 0.8), cloth, { fold: folds(1.1) });
  } else {
    f.paint(poly([[X - waist - 0.4, hip - 3], [X + waist + 0.4, hip - 3], [X + d.hw + 1.5 + sway * 0.6, hip + (child ? 1.6 : 3.4)], [X + 0.6, hip + (child ? 2 : 4.2)], [X, hip + (up ? 3.6 : 1.6)], [X - 0.6, hip + (child ? 2 : 4.2)], [X - d.hw - 1.5 + sway * 0.6, hip + (child ? 1.6 : 3.4)]], 0.8), cloth, { fold: folds(1.0, 0.5) });
  }
  f.paint(poly([...top, ...bot], 0.78, -0.05), b.body === 'armor' ? steel : cloth, { max: b.body === 'armor' ? 5 : 4, fold: b.body === 'armor' ? undefined : (x, y) => (Math.abs(y - sh - 5 - Math.abs(x + 0.5 - X) * 0.6) < 0.6 ? -1 : 0) });
  if (b.stripes) for (let y = sh + 1; y < hip - 3; y += 3) for (let x = -5; x < 5; x++) f.dot(X + x, y, acc, x < 0 ? 3 : 2);
  if (b.body === 'armor') {
    for (let y = sh + 1; y < hip - 3; y++) f.shift(X, y, -1);
    if (!up) f.paint(ell(X, sh + 4, 1.4, 1.6), ramp(GOLD, 'metal'), { max: 5 });
  }
  if (!up && !b.mantle && !b.scarf && b.body !== 'armor') {
    // an open collar with the shirt showing
    f.paint(poly([[X - 2.8, sh - 1.4], [X + 2.8, sh - 1.4], [X + 0.6, sh + 3.6], [X - 0.6, sh + 3.6]], 0.5), acc);
    f.dot(X - 1, sh - 1, skin, 2);
    f.dot(X, sh - 1, skin, 2);
  }
  if (b.apron) {
    const a = ramp(b.apron);
    if (!up) {
      f.paint(poly([[X - 2.8, sh + 2.6], [X + 2.8, sh + 2.6], [X + 3.6, hip - 2], [X - 3.6, hip - 2]], 0.6), a);
      f.paint(poly([[X - 4, hip - 2], [X + 4, hip - 2], [X + 5 + sway, long ? G - 5 : hip + 5.6], [X - 5 + sway, long ? G - 5 : hip + 5.6]], 0.7), a, { fold: folds(1, 0.3) });
    } else {
      for (let x = -4; x < 4; x++) f.dot(X + x, hip - 2, a, x < 0 ? 4 : 2);
      f.paint(cap(X - 1, hip - 1, 1, X - 2.4, hip + 3.4, 0.9), a);
      f.paint(cap(X + 1, hip - 1, 1, X + 2, hip + 3, 0.9), a, { d: -1 });
    }
  } else if (b.belt) {
    const bl = ramp(b.belt);
    f.paint(poly([[X - waist - 0.8, hip - 3], [X + waist + 0.8, hip - 3], [X + waist + 1, hip - 0.8], [X - waist - 1, hip - 0.8]], 0.8), bl);
    if (!up) for (const [x, y, t] of [[-1, -3, 5], [0, -3, 4], [-1, -2, 4], [0, -2, 3]]) f.dot(X + x, hip + y, ramp(GOLD, 'metal'), t);
    if (!up && long) f.paint(poly([[X - 1.3, hip - 0.6], [X + 1.3, hip - 0.6], [X + 1.7 + sway, G - 4], [X - 1.7 + sway, G - 4]], 0.6), acc);
  }
  if (b.cape && !up) f.line(X - 5, sh - 0.6, X + 4, sh - 0.6, ramp(b.cape), 3), f.px(X - 0.5, sh, 0xffe090);
  if (!up) for (const k of [-1, 1]) arm(k);
  if (b.mantle) {
    const m = ramp(look.hat === 'hood' ? (look.hatColor ?? look.clothes) : darken(look.clothes, 0.18));
    f.paint(poly([[X - 4, sh - 2.2], [X + 4, sh - 2.2], [X + d.w + 1.9, sh + 2.6], [X + d.w + 1.2, sh + 5], [X + 3, sh + 5.6], [X, sh + (up ? 7 : 4.6)], [X - 3, sh + 5.6], [X - d.w - 1.2, sh + 5], [X - d.w - 1.9, sh + 2.6]], 0.88, -0.1), m, { fold: folds(0.8, 1.2) });
    if (!up) f.paint(ell(X, sh + 1.8, 1.5, 1.5), ramp(GOLD, 'metal'), { max: 5 });
  }
  if (b.scarf) {
    const s = ramp(look.accent ?? look.clothes);
    f.paint(ell(X, sh - 0.2, 4.8, 2.4), s, { fold: folds(1.4) });
    if (up) f.paint(cap(X + 1, sh + 1, 1.5, X + 2 + sway * 2, sh + 8, 1.1), s);
    else f.paint(cap(X + 2, sh + 1.4, 1.4, X + 2.4 + sway, sh + 5.4, 1), s);
  }
  if (up) cape();
  if (b.prop === 'sword') {
    // slung at the hip, seen past the cape
    const k = up ? 1 : -1;
    const sx = X - k * 0 + (up ? 6 : 5.4);
    f.paint(cap(sx, hip - 1, 1.2, sx + 3.2, hip + 7.6, 1), ramp(0x4a3020));
    f.dot(sx + 3, hip + 8, ramp(GOLD, 'metal'), 4);
    f.line(sx - 2, hip - 1, sx + 1, hip - 3, ramp(GOLD, 'metal'), 4);
    f.line(sx - 1, hip - 3, sx - 2, hip - 5, ramp(0x7a4c28), 3);
  }
  if (up) headBack(f, X, hy, look, b, sway);
  else headFront(f, X, hy, look, b);
  prop(f, b, up ? X - d.w - 1.6 : X + d.w + 1.6, hip + 0.6 - (sw ? 0.6 : 0), G, look, up ? -1 : 1);
  return f.render();
}

/** Something carried upright in one hand. */
function prop(f: Fig, b: Build, x: number, hand: number, G: number, look: Look, k: number) {
  if (!b.prop || b.prop === 'sword') return;
  const wood = ramp(0x8a5c34);
  const px = Math.round(x + k * 0.6);
  const pole = (y0: number, y1: number) => {
    for (let y = Math.round(y0); y <= y1; y++) f.dot(px, y, wood, 3), f.dot(px + 1, y, wood, 1);
  };
  const steel = ramp(STEEL, 'metal');
  if (b.prop === 'spear') {
    pole(6, G);
    f.paint(poly([[px + 1, -0.4], [px + 3.4, 4.4], [px + 1.6, 7.4], [px + 0.4, 7.4], [px - 1.4, 4.4]], 0.9), steel, { max: 5 });
    f.dot(px, 8, ramp(0xc83a3a), 3);
    f.dot(px + 1, 8, ramp(0xc83a3a), 2);
  } else if (b.prop === 'staff') {
    pole(11, G);
    f.paint(ell(px + 1, 8.6, 2.6, 3), ramp(look.staff ?? 0x70c8e8), { max: 5 });
    f.px(px, 7, 0xf4ffff);
    f.dot(px - 1, 11, ramp(GOLD, 'metal'), 4);
    f.dot(px + 2, 11, ramp(GOLD, 'metal'), 3);
  } else if (b.prop === 'cane') {
    pole(hand - 1, G);
    f.dot(px - 1, hand - 2, wood, 4);
    f.dot(px, hand - 2, wood, 4);
  } else {
    for (let y = Math.round(hand - 2); y < hand + 6; y++) f.dot(px, y, wood, 3);
    f.paint(poly([[px - 2.4, hand + 5], [px + 3.4, hand + 5], [px + 3.4, hand + 9], [px - 2.4, hand + 9]], 0.7), ramp(0x8a8c98, 'metal'), { max: 5 });
  }
  f.paint(ell(px + 0.4, hand + 0.6, 1.8, 1.7), b.gloves ? ramp(b.gloves) : ramp(look.skin ?? 0xf3c99c, 'skin'));
}

// ------------------------------------------------------------------ side view, facing right

interface Pose {
  /** upper body moved forward and down */
  lean?: number;
  drop?: number;
  near: Pt;
  far: Pt;
  nearHand: Pt;
  farHand: Pt;
  headX?: number;
  headY?: number;
  /** degrees: 0 forward, 90 up */
  weapon?: number;
  offhand?: number;
  weaponLen?: number;
  sway?: number;
  face?: Face;
}

const DEG = Math.PI / 180;

function joint(ax: number, ay: number, bx: number, by: number, len: number, bend: number): Pt {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.max(0.01, Math.hypot(dx, dy));
  const h = Math.sqrt(Math.max(0, len * len - (d * d) / 4));
  return [(ax + bx) / 2 + (dy / d) * h * bend, (ay + by) / 2 - (dx / d) * h * bend];
}

export type Weapon = 'sword' | 'staff' | 'dagger' | 'mace';

function weapon(f: Fig, w: Weapon, x: number, y: number, deg: number, lit = false) {
  const c = Math.cos(deg * DEG);
  const s = -Math.sin(deg * DEG);
  const at = (d: number, o = 0): Pt => [x + c * d - s * o, y + s * d + c * o];
  const steel = ramp(0xc4d0e0, 'metal');
  const gold = ramp(GOLD, 'metal');
  const seg = (a: number, b: number, r0: number, r1: number, m = steel, max = 5) => f.paint(cap(...at(a), r0, ...at(b), r1), m, { max });
  if (w === 'sword') {
    seg(3, 20, 1.5, 0.9);
    const [hx0, hy0] = at(4, -0.5);
    const [hx1, hy1] = at(18, -0.4);
    f.line(hx0, hy0, hx1, hy1, steel, 5);
    seg(-2.6, 2, 0.9, 0.9, ramp(0x6a4028), 4);
    f.paint(cap(...at(2.4, -3), 1, ...at(2.4, 3), 1), gold, { max: 5 });
    f.paint(ell(...at(-3.4), 1.3, 1.3), gold, { max: 5 });
  } else if (w === 'dagger') {
    seg(2, 9, 1.2, 0.6);
    const [a0, b0] = at(2.5, -0.4);
    const [a1, b1] = at(8, -0.3);
    f.line(a0, b0, a1, b1, steel, 5);
    f.paint(cap(...at(1.4, -1.6), 0.7, ...at(1.4, 1.6), 0.7), gold, { max: 5 });
    seg(-2, 1, 0.8, 0.8, ramp(0x5a3038), 4);
  } else if (w === 'mace') {
    seg(-3, 11, 0.95, 0.95, ramp(0x7a5230), 4);
    for (const o of [-2.6, 2.6]) f.paint(cap(...at(10.4, o), 1, ...at(14.4, o), 1), gold, { max: 5 });
    f.paint(ell(...at(12.4), 3, 3), gold, { max: 5 });
    f.paint(ell(...at(16), 1.2, 1.2), gold, { max: 5 });
    f.paint(ell(...at(-3.4), 1.1, 1.1), gold, { max: 5 });
  } else {
    seg(-14, 15, 0.95, 0.95, ramp(0x8a5a34), 4);
    f.paint(cap(...at(15, -2.4), 0.9, ...at(19, -3), 0.7), gold, { max: 5 });
    f.paint(cap(...at(15, 2.4), 0.9, ...at(19, 3), 0.7), gold, { max: 5 });
    f.paint(ell(...at(18.6), 2.5, 2.5), ramp(lit ? 0xfff0a0 : 0x68c8f0), { max: 5 });
    f.px(...at(19, -0.8), 0xffffff);
  }
}

/** Paints the figure standing on (X, G). */
function side(f: Fig, look: Look, b: Build, X: number, G: number, p: Pose, w?: Weapon, lit = false) {
  const d = DIMS[b.dims];
  const drop = p.drop ?? 0;
  const lean = p.lean ?? 0;
  const hip = G - d.hip + drop;
  const sh = G - d.sh + drop;
  const sx = X + lean;
  const child = b.dims === 'child';
  const cloth = ramp(look.clothes);
  const pants = ramp(b.pants ?? look.pants);
  const boots = ramp(b.boots ?? look.boots ?? 0x4a3322);
  const skin = ramp(look.skin ?? 0xf3c99c, 'skin');
  const acc = ramp(look.accent ?? 0xece3c8);
  const steel = ramp(STEEL, 'metal');
  const long = b.body === 'robe' || b.body === 'dress';
  const sway = p.sway ?? 0;
  const hx = sx + 0.8 + (p.headX ?? 0);
  const hy = Math.round(G - d.head + drop + (p.headY ?? 0));

  const arm = (h: Pt, near: boolean) => {
    const dd = near ? 0 : -1;
    const x1 = X + h[0];
    const y1 = G - h[1];
    const x0 = sx + (near ? -0.8 : 1);
    const y0 = sh + 1.8;
    const [ex, ey] = joint(x0, y0, x1, y1, Math.max(child ? 3.2 : 4.9, Math.hypot(x1 - x0, y1 - y0) / 2 + 0.15), -1);
    const r = child ? 1.6 : 2.05;
    f.paint(ell(x1, y1, 1.8, 1.8), b.gloves ? ramp(b.gloves) : skin, { d: dd });
    if (long) {
      f.paint(cap(x0, y0, r + 0.2, ex, ey, r + 0.3), cloth, { d: dd });
      const a = Math.atan2(y1 - ey, x1 - ex);
      const n: Pt = [-Math.sin(a), Math.cos(a)];
      f.paint(poly([[ex + n[0] * -2.2, ey + n[1] * -2.2], [x1 - n[0] * 2.2, y1 - n[1] * 2.2], [x1 + n[0] * 3, y1 + n[1] * 3], [ex + n[0] * 2.2, ey + n[1] * 2.2]], 0.7), cloth, { d: dd });
      f.paint(ell(ex, ey, 2.2, 2.2), cloth, { d: dd, soft: true });
    } else {
      f.paint(cap(x0, y0, r + 0.2, ex, ey, r), cloth, { d: dd });
      f.paint(cap(ex, ey, r, x1 - (x1 - ex) * 0.2, y1 - (y1 - ey) * 0.2, r - 0.2), b.gloves ? ramp(b.gloves) : b.body === 'armor' ? steel : cloth, { d: dd, max: b.body === 'armor' ? 5 : 4 });
      if (b.stripes) f.dot(ex - 1, ey, acc, 2), f.dot(ex, ey, acc, 2), f.dot(x0, y0 + 2, acc, 2), f.dot(x0 - 1, y0 + 2, acc, 2);
    }
    if (b.body === 'armor') f.paint(ell(x0, sh + 1.6, 3.1, 2.8), steel, { max: 5, d: dd });
  };
  const leg = (t: Pt, near: boolean) => {
    const dd = near ? 0 : -1;
    const fx = X + t[0];
    const fy = G - t[1];
    const l = Math.max((d.hip - 2.8) / 2, Math.hypot(t[0], d.hip - drop - t[1] - 2) / 2) + 0.12;
    const [kx, ky] = joint(X, hip, fx - 0.4, fy - 2, l, 1);
    const r = child ? 1.7 : 2.15;
    if (!long) {
      f.paint(cap(X, hip, r + 0.4, kx, ky, r), pants, { d: dd });
      f.paint(cap(kx, ky, r, fx - 0.4, fy - 2.4, r - 0.3), pants, { d: dd, soft: true });
    }
    const m = child ? 0.4 : 0.62;
    f.paint(cap(fx - 0.4 + (kx - fx + 0.4) * m, fy - 2 + (ky - fy + 2) * m, r + 0.1, fx - 0.4, fy - 1.8, r - 0.1), boots, { d: dd });
    // a foot pushing off stands on its toes
    if (t[1] > 0.8 && t[0] < -1) f.paint(cap(fx - 1.4, fy - 1.8, 1.5, fx + 1.6, fy - 0.2, 1.3), boots, { d: dd, soft: true });
    else f.paint(ell(fx + 0.9, fy - 0.9, r + 1, 1.6), boots, { d: dd, soft: true });
  };

  // behind: far arm (with an off-hand blade), cape and long hair
  if (p.offhand !== undefined && w === 'dagger') weapon(f, 'dagger', X + p.farHand[0], G - p.farHand[1], p.offhand);
  arm(p.farHand, false);
  hairBehindSide(f, hx, hy, look, b, p.face?.wind ?? Math.abs(sway) * 0.25);
  if (b.cape) {
    const c = ramp(b.cape);
    f.paint(poly([[sx - 2, sh - 1.4], [sx + 2, sh], [X - 1, hip], [X - 3 - sway * 1.2, G - 3], [X - 7 - sway * 2.6, G - 3.4 - sway], [X - 9.4 - sway * 3, G - 5 - sway * 1.6], [sx - 5.6 - sway, sh + 7], [sx - 4.6, sh]], 0.75), c, { fold: folds(0.9, sway) });
  }
  leg(p.far, false);
  leg(p.near, true);
  if (b.prop === 'sword' && !w) f.paint(cap(X - 0.5, hip - 1, 1.2, X - 8, hip + 6, 1), ramp(0x4a3020)), f.line(X, hip - 3, X + 2, hip, ramp(GOLD, 'metal'), 4), f.line(X + 1, hip - 2, X + 4, hip - 4, ramp(0x7a4c28), 3);

  const wd = b.body === 'armor' || b.dims === 'man' ? 4.5 : child ? 3.8 : 4;
  if (long) {
    const f0 = Math.min(p.near[0], p.far[0]);
    const f1 = Math.max(p.near[0], p.far[0]);
    const hem = G - (b.body === 'robe' ? 1.4 : child ? 4 : 2.6);
    const L = Math.min(X - 5.6, X + f0 - 2.4) - sway * 0.8;
    const R = Math.max(X + 5, X + f1 + 1.6);
    f.paint(poly([[X - wd + 0.2, hip - 3], [X + wd - 0.2, hip - 3], [R - 0.6, G - (G - hip) * 0.45], [R, hem - 0.4], [(L + R) / 2, hem + 1], [L, hem - 0.4], [L + 0.4, G - (G - hip) * 0.45]], 0.8), cloth, { fold: folds(0.85, f1 * 0.4) });
    for (let x = Math.ceil(L + 1); x < R - 0.5; x++) f.dot(x, hem - 0.6 + (Math.abs(x - (L + R) / 2) < (R - L) * 0.28 ? 1 : 0), acc, x > X ? 3 : 2);
  } else if (b.body === 'armor') f.paint(poly([[X - wd, hip - 3], [X + wd, hip - 3], [X + 5.4, hip + 5], [X - 5.8 - sway, hip + 5]], 0.8), cloth, { fold: folds(1.1) });
  else f.paint(poly([[X - wd, hip - 3], [X + wd, hip - 3], [X + wd + 1, hip + (child ? 1.6 : 3.6)], [X - wd - 1.4 - sway * 0.7, hip + (child ? 1.6 : 4)]], 0.8), cloth, { fold: folds(1.0, 0.8) });
  f.paint(poly([[sx - wd + 0.8, sh - 1], [sx + wd - 1, sh - 1], [sx + wd + (b.fem ? 0.6 : 0.2), sh + 4], [X + wd - 0.4, hip - 2], [X - wd + 0.4, hip - 2], [sx - wd - 0.2, sh + 3]], 0.8), b.body === 'armor' ? steel : cloth, { max: b.body === 'armor' ? 5 : 4 });
  if (b.stripes) for (let y = sh + 1; y < hip - 3; y += 3) for (let x = -4; x < 4; x++) f.dot(sx + x, y, acc, 2);
  if (b.apron) {
    const a = ramp(b.apron);
    f.paint(poly([[sx + 1, sh + 2.6], [sx + wd + 0.6, sh + 3], [X + wd + 0.6, hip - 2], [X + 0.6, hip - 2]], 0.5), a);
    f.paint(poly([[X - 0.6, hip - 2], [X + wd + 0.6, hip - 2], [X + wd + 2.4, long ? G - 5 : hip + 5.4], [X, long ? G - 5 : hip + 5.4]], 0.6), a, { fold: folds(1, 0.3) });
    f.line(X - wd, hip - 2, X, hip - 2, a, 3);
  } else if (b.belt) {
    f.paint(poly([[X - wd - 0.2, hip - 3], [X + wd + 0.2, hip - 3], [X + wd + 0.4, hip - 0.8], [X - wd - 0.4, hip - 0.8]], 0.8), ramp(b.belt));
    f.dot(X + 3, hip - 2, ramp(GOLD, 'metal'), 5);
    f.dot(X + 3, hip - 3, ramp(GOLD, 'metal'), 4);
  }
  if (b.mantle) {
    const m = ramp(look.hat === 'hood' ? (look.hatColor ?? look.clothes) : darken(look.clothes, 0.18));
    f.paint(poly([[sx - 3, sh - 2.4], [sx + 3, sh - 2.4], [sx + 6, sh + 2], [sx + 5, sh + 5], [sx, sh + 6], [sx - 5.4, sh + 5.6], [sx - 6.4 - sway * 0.6, sh + 2.4]], 0.85, -0.1), m, { fold: folds(0.8, 1.2) });
    f.dot(sx + 4, sh + 1, ramp(GOLD, 'metal'), 5);
    f.dot(sx + 4, sh + 2, ramp(GOLD, 'metal'), 3);
  } else if (b.scarf) {
    const s = ramp(look.accent ?? look.clothes);
    f.paint(cap(sx - 3, sh, 1.7, sx - 9 - sway * 2, sh + 5 - sway * 2.4, 1.1), s, { fold: folds(1.2) });
    f.paint(ell(sx + 0.4, sh - 0.4, 4.4, 2.3), s, { fold: folds(1.4) });
  } else if (b.body !== 'armor') f.paint(ell(sx + 1, sh - 0.6, 3, 1.4), b.cape ? ramp(b.cape) : acc);

  headSide(f, hx, hy, look, b, p.face);
  if (w) weapon(f, w, X + p.nearHand[0], G - p.nearHand[1], p.weapon ?? 60, lit);
  arm(p.nearHand, true);
  if (!w) prop(f, b, X + p.nearHand[0] + 0.4, G - p.nearHand[1] - 1, G, look, 1);
}

function sideWalk(look: Look, b: Build, fr: number): PixelCanvas {
  const f = new Fig(32, 48);
  const d = DIMS[b.dims];
  const s = b.dims === 'child' ? 0.6 : b.body === 'robe' || b.body === 'dress' ? 0.72 : 1;
  const hh = d.hip - 1.6;
  const poses: Pose[] = [
    { near: [-0.6, 0], far: [1, 0.4], nearHand: [0.6, hh], farHand: [2, hh] },
    { near: [-0.6, 0], far: [1, 0.4], nearHand: [0.8, hh - 0.6], farHand: [2.2, hh - 0.6], drop: 1 },
    { near: [5.6 * s, 0], far: [-5.4 * s, 1.6], nearHand: [-5.4 * s, hh + 1], farHand: [6.4 * s, hh + 1.6], drop: 1, sway: 1, lean: 0.6 },
    { near: [0, 0], far: [-1.6, 3.4], nearHand: [-0.6, hh], farHand: [1.8, hh], sway: 0.6, lean: 0.6 },
    { near: [-5.4 * s, 1.6], far: [5.6 * s, 0], nearHand: [6 * s, hh + 1.6], farHand: [-4 * s, hh + 1], drop: 1, sway: 1, lean: 0.6 },
    { near: [-1.6, 3.4], far: [0, 0], nearHand: [1, hh], farHand: [0, hh], sway: 0.6, lean: 0.6 },
  ];
  const p = poses[fr];
  if (b.prop && b.prop !== 'sword') p.nearHand = [5, hh + 2];
  side(f, look, b, 16, 45, p);
  return f.render();
}

const walks = new Map<string, WalkSheet>();
export function walkSheet(lookId: string): WalkSheet {
  const id = LOOKS[lookId] ? lookId : 'man';
  let s = walks.get(id);
  if (!s) {
    const look = LOOKS[id];
    const b = buildOf(id);
    const all = [0, 1, 2, 3, 4, 5];
    s = { fw: 32, fh: 48, frames: { down: all.map((i) => frontal(look, b, false, i)), up: all.map((i) => frontal(look, b, true, i)), right: all.map((i) => sideWalk(look, b, i)) } };
    walks.set(id, s);
  }
  return s;
}

// ------------------------------------------------------------------ battle poses

const FW = 80;
const FH = 64;
const WEAPON: Record<string, Weapon> = { kael: 'sword', lyra: 'staff', tobin: 'mace', vex: 'dagger' };
/** the light round a hero's hands while casting */
const MAGIC: Record<string, RGB> = { kael: 0xffc860, lyra: 0xffa850, tobin: 0x90ffb0, vex: 0x90f0ff };

/** Adds a person who is not in Dawnshard's cast: colours, then how they are built, and for a hero what they fight with. */
export function definePerson(id: string, look: Look, build: Partial<Build> = {}, fights?: { weapon: Weapon; magic?: RGB }) {
  LOOKS[id] = look;
  B[id] = build;
  if (fights) {
    WEAPON[id] = fights.weapon;
    if (fights.magic !== undefined) MAGIC[id] = fights.magic;
  }
}

const flip = (p: PixelCanvas) => {
  const o = new PixelCanvas(p.w, p.h);
  o.blit(p, 0, 0, true);
  return o;
};

/** A bright crescent left by a swing round (x, y), from angle a (old, faint) to b (new, bright). */
function trail(f: Fig, x: number, y: number, r: number, a: number, b: number, c: RGB, thick = 7) {
  const seen = new Set<number>();
  const n = Math.ceil(Math.abs(b - a));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ang = (a + (b - a) * t) * DEG;
    const w = thick * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) * (t > 0.97 ? 0.4 : t > 0.93 ? 0.75 : 1);
    for (let q = 0; q < w; q += 0.5) {
      const px = Math.floor(x + Math.cos(ang) * (r - q));
      const py = Math.floor(y - Math.sin(ang) * (r - q));
      const k = py * FW + px;
      if (seen.has(k)) continue;
      seen.add(k);
      f.light(px, py, q < 1.2 ? 0xffffff : q < 3 ? lighten(c, 0.45) : c, Math.min(0.95, 0.2 + t * 0.75) * (q < 3 ? 1 : 0.65));
    }
  }
}

function battle(id: string): BattleSheet {
  const look = LOOKS[id];
  const b = { ...buildOf(id), prop: undefined };
  const w = WEAPON[id] ?? 'sword';
  const X = FW / 2;
  const G = FH - 3;
  const hh = DIMS[b.dims].hip;
  // drawn facing right with the light from the right, then mirrored: faces left, lit from the left like everyone else
  const draw = (p: Pose, o: { lit?: boolean; before?: (f: Fig) => void; after?: (f: Fig) => void } = {}) => {
    const f = new Fig(FW, FH, 1);
    o.before?.(f);
    side(f, look, b, X, G, p, w, o.lit);
    o.after?.(f);
    return flip(f.render());
  };
  const staff = w === 'staff';
  const rest = { sword: 62, staff: 86, dagger: 28, mace: 38 }[w];
  const off2 = w === 'dagger' ? 40 : undefined;
  const stance = (i: number): Pose => ({
    near: [-3.6, 0], far: [4.4, 0.4], drop: [0.4, 0.8, 1.2, 0.8][i], lean: 0.6,
    nearHand: staff ? [8.6, hh + 4 - [0, 0.4, 1, 0.4][i]] : [4.4, hh + 2.6 - [0, 0.4, 1, 0.4][i]],
    farHand: staff ? [5, hh + 1] : w === 'dagger' ? [8.4, hh + 4] : [7, hh + 4.4 - [0, 0.4, 1, 0.4][i]],
    weapon: rest + [0, 1, 2, 1][i], offhand: off2, sway: [0.2, 0.5, 0.8, 0.5][i], face: { wind: [0.1, 0.25, 0.4, 0.25][i] },
  });
  const ready = (i: number): Pose => ({
    near: [-5.4, 0], far: [6, 0.4], drop: 1.6 + i * 0.6, lean: 1.8,
    nearHand: staff ? [8, hh + 5] : [1.4, hh + 3 - i * 0.5], farHand: [8.4, hh + 6], weapon: staff ? 74 : w === 'sword' ? 34 : w === 'mace' ? 26 : 12, offhand: w === 'dagger' ? 60 : undefined,
    sway: 1 + i * 0.3, face: { wind: 0.5 + i * 0.2 },
  });
  const col = { sword: 0xffd090, staff: 0xb090ff, dagger: 0x90ffe8, mace: 0xffe890 }[w];
  const attack = [
    draw({ near: [-5, 0], far: [4.6, 0.4], drop: 2, lean: -1.4, nearHand: [-6, hh + 13], farHand: [6, hh + 7], weapon: staff ? 130 : 150, offhand: off2, sway: 0.4, face: { wind: 0.2 } }),
    draw(
      { near: [-7.4, 1.2], far: [8.4, 0], drop: 3, lean: 4, nearHand: [13, hh + 6], farHand: w === 'dagger' ? [1, hh + 8] : [3, hh + 3], weapon: staff ? 24 : 6, offhand: 200, sway: 2.2, face: { shout: true, wind: 1 } },
      { after: (f) => trail(f, X + 5, G - hh - 7, w === 'dagger' ? 19 : 28, 148, 2, col, w === 'dagger' ? 6 : 9) },
    ),
    draw(
      { near: [-7.4, 1.2], far: [8.8, 0], drop: 3.4, lean: 4.6, nearHand: [10.5, hh - 2], farHand: w === 'dagger' ? [12, hh + 7] : [1, hh + 3], weapon: staff ? -8 : -42, offhand: 14, sway: 1.6, face: { shout: true, wind: 0.7 } },
      { after: (f) => trail(f, X + 5, G - hh - 5, w === 'dagger' ? 18 : 27, w === 'dagger' ? 40 : 62, -40, col, 4) },
    ),
    draw({ near: [-5, 0], far: [6, 0], drop: 2.4, lean: 1.8, nearHand: [6, hh + 1], farHand: [6, hh + 5], weapon: staff ? 60 : 20, offhand: off2, sway: 0.8, face: { wind: 0.4 } }),
  ];
  const magic = MAGIC[id] ?? 0xfff0a0;
  const casting = (i: number) => {
    const nearHand: Pt = i === 0 ? [staff ? 9 : 6.4, hh + 6] : [10, hh + 12 + (i === 2 ? 0.6 : 0)];
    const farHand: Pt = i === 0 ? [7.6, hh + 5] : [8, hh + 6];
    const wa = staff ? (i === 0 ? 84 : 70) : i === 0 ? 52 : 78;
    const tipLen = { staff: 18.6, sword: 19, mace: 12.4, dagger: 8 }[w];
    const tx = X + nearHand[0] + Math.cos(wa * DEG) * tipLen;
    const ty = G - nearHand[1] - Math.sin(wa * DEG) * tipLen;
    return draw(
      { near: [-3.6, 0], far: [4.4, 0.4], drop: i === 0 ? 2 : 0.4, lean: i === 0 ? 0.6 : -0.4, nearHand, farHand, weapon: wa, offhand: 60, sway: i === 0 ? 0.6 : 1.6 + (i === 2 ? 0.6 : 0), face: { shut: i === 0, shout: i > 0, wind: i === 0 ? 0.3 : 0.9 } },
      {
        lit: i > 0,
        after: (f) => {
          f.halo(tx, ty, 5 + i * 1.6, magic, 0.6);
          f.halo(tx, ty, 2.2, 0xffffff, 0.85);
          f.halo(X + farHand[0], G - farHand[1], 3 + i, magic, 0.55);
          for (let k = 0; k < 4 + i * 3; k++) {
            const a = k * 2.4 + i * 0.9;
            const r = 8 + ((k * 7) % 9);
            f.light(tx + Math.cos(a) * r, ty + Math.sin(a) * r * 0.8, k % 2 ? 0xffffff : magic, 0.9);
          }
          if (i > 0) for (let x = -13; x <= 13; x++) f.light(X + x, G + Math.round(Math.sqrt(Math.max(0, 1 - (x / 13.5) ** 2)) * 2) - 1, magic, 0.7);
        },
      },
    );
  };
  const victory = [0, 1].map((i) =>
    draw({ near: [-2, 0], far: [2.6, 0.4], drop: i, lean: 0, nearHand: [8.6, hh + 14 - i * 1.2], farHand: [2.6, hh + 1], weapon: staff ? 82 : 84, offhand: -50, sway: 0.6 + i * 0.5, face: { shut: i === 1, wind: 0.3 + i * 0.3 } }, { after: (f) => w !== 'dagger' && f.halo(X + 10.6, G - hh - 13 - { sword: 19.5, staff: 18.6, mace: 13, dagger: 9 }[w], 2.4 - i * 0.8, 0xffffff, 0.8) }),
  );
  const hurt = draw({ near: [4, 0], far: [-4.6, 1], drop: 3, lean: -3.4, headX: -1.6, headY: 1.4, nearHand: [6, hh + 3], farHand: [5, hh + 9], weapon: 40, offhand: 100, sway: -0.6, face: { shut: true, shout: true, wind: -0.4 } });
  // down: the figure on its back, turned a quarter, with the weapon fallen beside it
  const lie = new Fig(FW, FH, -1);
  side(lie, look, b, X, G, { near: [0.6, 0], far: [2.6, 0.8], nearHand: [-1.6, hh], farHand: [4.4, hh + 0.6], face: { shut: true, wind: 0 }, sway: 0 });
  const up = lie.render();
  const ko = new Fig(FW, FH, -1);
  weapon(ko, w, w === 'staff' ? X : X + 11, G + 0.4, w === 'staff' ? 2 : 176);
  const down = ko.render();
  // standing x (right = front) becomes height, standing height runs to the left: head at the left, face up
  for (let y = 0; y < FH; y++)
    for (let x = 0; x < FW; x++) {
      const i = (y * FW + x) * 4;
      if (!up.data[i + 3]) continue;
      const nx = Math.round(X + 20 - (G - y));
      const ny = Math.round(G - 8 - (x - X) * 0.86);
      down.px(nx, ny, (up.data[i] << 16) | (up.data[i + 1] << 8) | up.data[i + 2]);
    }
  return {
    fw: FW,
    fh: FH,
    frames: { idle: [0, 1, 2, 3].map((i) => draw(stance(i))), ready: [0, 1].map((i) => draw(ready(i))), attack, cast: [0, 1, 2].map(casting), hurt: [hurt], ko: [down], victory },
  };
}

const battles = new Map<string, BattleSheet>();
export function battleSheet(heroId: string): BattleSheet {
  const id = LOOKS[heroId] ? heroId : 'kael';
  let s = battles.get(id);
  if (!s) battles.set(id, (s = battle(id)));
  return s;
}
