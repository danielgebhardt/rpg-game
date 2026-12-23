/** Heads: face, hair, beards and hats, seen from the front, the back and the side (facing right). */
import { lighten, mix, type RGB } from '../../core/engine/pixel';
import type { Look } from '../../core/art/chars';
import { cap, ell, poly, ramp, type Fig, type Pt, type Ramp } from './charfig';

export type Hair = 'spiky' | 'long' | 'short' | 'bun' | 'pigtails' | 'bald' | 'bob' | 'tied' | 'swept' | 'veil';
export interface HeadBuild {
  hair: Hair;
  beard?: 'full' | 'short' | 'moustache';
  eyes?: RGB;
  fem?: boolean;
  old?: boolean;
  /** head size against a grown man's */
  size?: number;
}
export interface Face {
  shut?: boolean;
  shout?: boolean;
  /** hair and cloth trailing behind (0 still .. 1 fast) */
  wind?: number;
}

const strands = (k: number, dir = 1) => (x: number, y: number) => {
  const v = Math.sin(x * k * dir + y * 0.45) + Math.sin(x * k * 2.3 - y * 0.2) * 0.5;
  return v > 1.05 ? 1 : v < -0.95 ? -1 : 0;
};
const off = (cx: number, cy: number, s: number, p: Pt[]): Pt[] => p.map(([x, y]) => [cx + x * s, cy + y * s]);

/** The hanging hair and hat parts that go behind the body in the front view. */
export function hairBehind(f: Fig, cx: number, cy: number, look: Look, b: HeadBuild, sway = 0) {
  const h = ramp(look.hair);
  const st = strands(1.1);
  if (b.hair === 'long')
    f.paint(poly([[cx - 7.5, cy - 2], [cx + 7.5, cy - 2], [cx + 8.6 + sway, cy + 13], [cx + 5 + sway, cy + 17], [cx - 5 + sway, cy + 17], [cx - 8.6 + sway, cy + 13]]), h, { d: -1, fold: st });
  if (b.hair === 'pigtails')
    for (const s of [-1, 1]) f.paint(cap(cx + s * 7, cy + 1, 2.4, cx + s * 8.2 + sway, cy + 8, 1.5), h, { fold: st });
  if (b.hair === 'bob') f.paint(ell(cx, cy + 2.2, 7.8, 7), h, { d: -1, fold: st });
}

export function headFront(f: Fig, cx: number, cy: number, look: Look, b: HeadBuild, face: Face = {}) {
  const s = b.size ?? 1;
  const skin = ramp(look.skin ?? 0xf3c99c, 'skin');
  const h = ramp(look.hair);
  const st = strands(1.15);
  const hat = look.hat ?? 'none';
  // back of the hair, then the face with its ears
  if (b.hair !== 'bald' && hat !== 'hood') f.paint(ell(cx, cy - 1, 7.3 * s, 7.2 * s), h, { fold: st });
  for (const k of [-1, 1]) f.paint(ell(cx + k * 5.9 * s, cy + 1.3, 1.3, 1.8), skin, { soft: true, d: k > 0 ? -1 : 0 });
  f.paint(poly(off(cx, cy, s, [[-5.6, -4], [5.6, -4], [5.8, 1.5], [4.6, 4.4], [2, 6.4], [-2, 6.4], [-4.6, 4.4], [-5.8, 1.5]]), 0.56, -0.05), skin, { soft: true, max: 4 });
  // shade under the fringe and along the jaw
  for (let x = -5; x < 5; x++) f.shift(cx + x, cy - 2, -1);

  // eyes, two pixels wide and three tall, set either side of the middle
  const iris = b.eyes ?? 0x4a3426;
  const ey = Math.round(cy + (b.size && b.size < 0.95 ? 0.6 : 0));
  const lash = mix(look.hair, 0x140c1e, 0.75);
  for (const k of [0, 1]) {
    const inner = k ? cx + 2 : cx - 3;
    const outer = k ? cx + 3 : cx - 4;
    if (face.shut || (b.old && !b.fem)) {
      f.px(inner, ey + 1, lash);
      f.px(outer, ey + 1, lash);
      if (b.old) f.px(outer, ey - 1, mix(look.hair, 0x60506a, 0.35)), f.px(inner, ey - 1, mix(look.hair, 0x60506a, 0.35));
      continue;
    }
    f.px(inner, ey - 1, lash);
    f.px(outer, ey - 1, lash);
    f.px(inner, ey, mix(iris, 0x100818, 0.45));
    f.px(outer, ey, 0xf6f2ee);
    f.px(inner, ey + 1, lighten(iris, 0.18));
    f.px(outer, ey + 1, 0xd8ccd4);
    if (b.fem) f.px(outer + (k ? 1 : -1), ey - 1, lash);
    else f.dot(inner, ey - 3, h, 1), f.dot(outer, ey - 3, h, 1);
  }
  f.dot(cx, ey + 2, skin, 2);
  if (face.shout) for (const x of [-1, 0]) f.px(cx + x, cy + 4, 0x7a2c34), f.px(cx + x, cy + 5, 0xb05050);
  else for (const x of [-1, 0]) f.px(cx + x, cy + 4, mix(skin[2], 0xa03c44, b.fem ? 0.55 : 0.3));
  if (b.fem || s < 0.95) for (const x of [-5, 4]) f.px(cx + x * s, cy + 3, mix(skin[3], 0xf08078, 0.4));

  if (b.beard === 'full') {
    f.paint(poly(off(cx, cy, 1, [[-6, 1], [-4, 3], [-1.5, 2.8], [1.5, 2.8], [4, 3], [6, 1], [5.4, 6], [2.4, 10.5], [0, 12], [-2.4, 10.5], [-5.4, 6]])), h, { fold: strands(1.6) });
    f.px(cx - 1, cy + 4, 0x7a3c40);
    f.px(cx, cy + 4, 0x7a3c40);
  } else if (b.beard === 'short') {
    f.paint(poly(off(cx, cy, 1, [[-6, 1], [-4.6, 3.4], [-2, 3], [2, 3], [4.6, 3.4], [6, 1], [5, 5.4], [2, 7.6], [-2, 7.6], [-5, 5.4]])), h, { fold: strands(1.6) });
    f.px(cx - 1, cy + 4, 0x7a3c40);
    f.px(cx, cy + 4, 0x7a3c40);
  } else if (b.beard === 'moustache') for (const x of [-3, -2, -1, 0, 1, 2]) f.dot(cx + x, cy + 3 + (Math.abs(x + 0.5) > 2 ? 1 : 0), h, 3);

  // hair over the forehead
  const fr = (pts: Pt[]) => f.paint(poly(off(cx, cy, s, pts), 0.8, -0.35), h, { fold: st });
  switch (hat === 'hood' ? 'hooded' : b.hair) {
    case 'spiky':
      fr([[-7.2, 2.5], [-7.8, -3], [-8.6, -5.5], [-5.8, -6], [-6, -9.2], [-3, -7.6], [-1.2, -10.4], [1, -7.8], [4.2, -9.6], [4.6, -6.6], [8.2, -6.4], [7.4, -3], [7.4, 2.5], [6, -0.5], [5.4, -3], [3.6, -0.4], [2.2, -3.2], [-0.2, -0.6], [-1.6, -3.2], [-3.8, 0], [-5.4, -2.6], [-6, 0]]);
      break;
    case 'swept':
    case 'tied':
      fr([[-7.2, 2], [-7.6, -3], [-5.4, -7.4], [0, -8.6], [5.4, -7.4], [7.6, -3], [7.2, 2], [6, -2], [3.4, -4.2], [-0.6, -3.4], [-3, -1], [-5.6, 0.6], [-6.2, -0.5]]);
      // a woman's tied hair falls over one shoulder
      if (b.hair === 'tied' && b.fem) f.paint(cap(cx + 6.4, cy + 2, 2.2, cx + 6, cy + 11.5, 1.2), h, { fold: st }), f.dot(cx + 6, cy + 9, ramp(look.accent ?? 0xffffff), 3), f.dot(cx + 5, cy + 9, ramp(look.accent ?? 0xffffff), 4);
      break;
    case 'long':
      fr([[-7.6, 8], [-8, -3], [-5.4, -7.6], [0, -8.6], [5.4, -7.6], [8, -3], [7.6, 8], [6, 7], [5.8, -1], [3.6, -2], [1.4, -4], [-1.6, -1.6], [-4, -1], [-5.8, 0], [-6, 7]]);
      break;
    case 'bob':
    case 'pigtails':
      fr([[-7.4, 4], [-7.8, -3], [-5.4, -7.6], [0, -8.6], [5.4, -7.6], [7.8, -3], [7.4, 4], [6, 2], [5.6, -2], [2, -1.6], [0, -2.6], [-2, -1.6], [-5.6, -2], [-6, 2]]);
      break;
    case 'bun':
      f.paint(ell(cx, cy - 8.6, 3.4, 2.8), h, { fold: st });
      fr([[-6.8, 1], [-7.4, -3], [-5, -7.4], [0, -8], [5, -7.4], [7.4, -3], [6.8, 1], [5.6, -2.4], [2, -4.6], [0, -5], [-2, -4.6], [-5.6, -2.4]]);
      break;
    case 'bald':
      f.paint(ell(cx, cy - 2.4, 6 * s, 5.4 * s), skin, { soft: true, clip: (_x, y) => y < cy - 2, max: 5 });
      for (const k of [-1, 1]) f.paint(ell(cx + k * 6.2, cy - 0.6, 1.6, 2.8), h);
      break;
    case 'hooded':
      fr([[-5.6, 0], [-5.6, -4.4], [0, -5.6], [5.6, -4.4], [5.6, 0], [3.8, -2.6], [0.4, -3.4], [-2, -1.4], [-4.4, -1.6]]);
      break;
    case 'veil':
    case 'short':
      fr([[-6.8, 1], [-7.4, -3], [-6, -7.2], [-2, -8.6], [3, -8.4], [6.4, -6.6], [7.4, -3], [6.8, 1], [5.8, -2], [3.6, -3.2], [1.6, -2], [-1, -3.4], [-3, -2], [-5.6, -2.6]]);
  }
  hats(f, cx, cy, s, look, 'front');
}

export function headBack(f: Fig, cx: number, cy: number, look: Look, b: HeadBuild, sway = 0) {
  const s = b.size ?? 1;
  const h = ramp(look.hair);
  const skin = ramp(look.skin ?? 0xf3c99c, 'skin');
  const st = strands(1.15);
  for (const k of [-1, 1]) f.paint(ell(cx + k * 6 * s, cy + 1.3, 1.3, 1.8), skin, { soft: true, d: k > 0 ? -1 : 0 });
  if (b.hair === 'bald') {
    f.paint(ell(cx, cy - 1, 6.6, 7), skin, { max: 5 });
    f.paint(ell(cx, cy + 1.6, 6.9, 4.2), h, { fold: st, clip: (_x, y) => y > cy - 1 });
  } else f.paint(ell(cx, cy - 0.9, 7.4 * s, 7.4 * s), h, { fold: st });
  if (b.hair === 'spiky')
    f.paint(poly([[cx - 7.6, cy + 1], [cx - 8.8, cy - 5.4], [cx - 6, cy - 5.6], [cx - 6, cy - 9.2], [cx - 2.6, cy - 7.8], [cx - 0.8, cy - 10.4], [cx + 1.4, cy - 7.8], [cx + 4.6, cy - 9.4], [cx + 5, cy - 6.2], [cx + 8.4, cy - 5.6], [cx + 7.6, cy + 1], [cx + 5.4, cy + 6.6], [cx + 3, cy + 5], [cx + 0.6, cy + 8], [cx - 1.8, cy + 5], [cx - 4.8, cy + 7]]), h, { fold: st });
  if (b.hair === 'long')
    f.paint(poly([[cx - 7.4, cy - 2], [cx + 7.4, cy - 2], [cx + 8.4 + sway * 0.6, cy + 9], [cx + 6.5 + sway, cy + 16], [cx + 3.4 + sway, cy + 15], [cx + sway, cy + 18], [cx - 3.4 + sway, cy + 15.4], [cx - 6.5 + sway, cy + 16.4], [cx - 8.4 + sway * 0.6, cy + 9]], 0.8), h, { fold: st });
  if (b.hair === 'bob') f.paint(poly([[cx - 7.4, cy - 2], [cx + 7.4, cy - 2], [cx + 7.8, cy + 7], [cx + 3, cy + 8.4], [cx - 3, cy + 8.4], [cx - 7.8, cy + 7]]), h, { fold: st });
  if (b.hair === 'pigtails') for (const k of [-1, 1]) f.paint(cap(cx + k * 7, cy + 1, 2.4, cx + k * 8.2 + sway, cy + 8, 1.5), h, { fold: st });
  if (b.hair === 'bun') f.paint(ell(cx, cy - 6, 3.6, 3.2), h, { fold: st });
  if (b.hair === 'tied') f.paint(cap(cx + 0.5, cy + 4, 2.2, cx + sway * 1.6, cy + 13, 1.2), h, { fold: st });
  if (b.hair === 'short' || b.hair === 'swept') f.paint(poly([[cx - 6.4, cy + 2], [cx + 6.4, cy + 2], [cx + 4.4, cy + 7], [cx, cy + 6], [cx - 4.4, cy + 7]]), h, { fold: st });
  hats(f, cx, cy, s, look, 'back', sway);
}

/** Hanging hair behind the shoulders, side view (facing right). */
export function hairBehindSide(f: Fig, cx: number, cy: number, look: Look, b: HeadBuild, wind = 0) {
  const h = ramp(look.hair);
  const st = strands(1.0);
  const w = wind * 5;
  if (b.hair === 'long') f.paint(poly([[cx - 7, cy - 3], [cx + 1, cy - 3], [cx - 1, cy + 9], [cx - 3 - w * 0.7, cy + 16], [cx - 6 - w, cy + 17.5], [cx - 9.5 - w, cy + 14], [cx - 8.6 - w * 0.4, cy + 6]], 0.8), h, { fold: st });
  if (b.hair === 'tied') f.paint(cap(cx - 6, cy + 1, 2.2, cx - 9.5 - w, cy + 10 - w * 0.8, 1.1), h, { fold: st });
}

export function headSide(f: Fig, cx: number, cy: number, look: Look, b: HeadBuild, face: Face = {}) {
  const s = b.size ?? 1;
  const wind = face.wind ?? 0;
  const skin = ramp(look.skin ?? 0xf3c99c, 'skin');
  const h = ramp(look.hair);
  const st = strands(1.1);
  const hat = look.hat ?? 'none';
  const P = (p: Pt[]) => off(cx, cy, s, p);
  if (b.hair !== 'bald') f.paint(ell(cx - 1, cy - 1, 7 * s, 7.1 * s), h, { fold: st });
  else f.paint(ell(cx - 0.6, cy - 1.2, 6.6, 6.8), skin, { max: 5 });
  // profile: brow, nose, lips, chin
  f.paint(poly(P([[-2, -4], [4.8, -4.4], [5.5, -1], [5.5, 0.6], [7, 2], [5.6, 2.9], [5.5, 4.6], [4.2, 6.4], [0.6, 6.4], [-2, 4]]), 0.6, -0.08), skin, { soft: true });
  f.dot(cx - 1.6 * s, cy + 1.5, skin, 2);
  f.dot(cx - 1.6 * s, cy + 0.5, skin, 3);
  f.dot(cx - 2.6 * s, cy + 0.5, skin, 2);
  f.dot(cx - 1.6 * s, cy + 2.5, skin, 1);
  for (let x = 0; x < 5; x++) f.shift(cx + x, cy - 3, -1);
  const ex = Math.floor(cx + 3 * s);
  const ey = Math.round(cy + (s < 0.95 ? 0.6 : 0));
  const iris = b.eyes ?? 0x4a3426;
  const lash = mix(look.hair, 0x140c1e, 0.75);
  if (face.shut || (b.old && !b.fem)) f.px(ex, ey + 1, lash), f.px(ex + 1, ey + 1, lash);
  else {
    f.px(ex, ey - 1, lash);
    f.px(ex + 1, ey - 1, lash);
    f.px(ex + 1, ey, mix(iris, 0x100818, 0.45));
    f.px(ex, ey, 0xf6f2ee);
    f.px(ex + 1, ey + 1, lighten(iris, 0.18));
    f.px(ex, ey + 1, 0xd8ccd4);
    if (b.fem) f.px(ex - 1, ey - 1, lash);
    else f.dot(ex, ey - 3, h, 1), f.dot(ex + 1, ey - 3, h, 1);
  }
  if (face.shout) f.px(cx + 4, cy + 4, 0x7a2c34), f.px(cx + 3, cy + 4, 0x7a2c34);
  else f.px(cx + 4, cy + 4, mix(skin[2], 0xa03c44, 0.45));
  if (b.beard) {
    const long = b.beard === 'full' ? 5 : 1;
    if (b.beard !== 'moustache') f.paint(poly([[cx - 2.4, cy + 0.5], [cx, cy + 2.6], [cx + 3, cy + 2.8], [cx + 6, cy + 3.4], [cx + 5.6, cy + 6 + long * 0.5], [cx + 3.4, cy + 6.6 + long], [cx - 0.6, cy + 6.6]]), h, { fold: st });
    else for (const x of [3, 4, 5]) f.dot(cx + x, cy + 3, h, 3);
  }
  const fr = (pts: Pt[]) => f.paint(poly(P(pts), 0.8, -0.3), h, { fold: st });
  switch (hat === 'hood' ? 'hooded' : b.hair) {
    case 'spiky':
      fr([[6.6, -1.6], [7, -5], [5, -6.4], [5.4, -9], [1.8, -7.8], [0, -10.4], [-2.6, -8], [-6, -9.2], [-6.2, -6], [-9.4 - wind * 2, -4.4], [-7.6, -2], [-9.6 - wind * 2, 1.6], [-6.8, 2], [-7.4 - wind, 5.6], [-3.4, 4], [-2.6, 2], [-1.4, -1.2], [0.4, 1.6], [1.2, -2], [3.4, -0.6], [4, -3], [5.6, -0.6]]);
      break;
    case 'long':
      fr([[6, -1.8], [6, -5.2], [3, -7.8], [-2, -8.6], [-6.6, -6], [-8, -1], [-8, 9], [-4, 11], [-1.6, 9], [-0.6, 2], [0.4, -1.6], [3, -3], [4.6, -1.6]]);
      break;
    case 'bob':
    case 'pigtails':
      fr([[6, -1.6], [6, -5.2], [3, -7.8], [-2, -8.6], [-6.6, -6], [-8, -1], [-7.6, 6], [-3.4, 6.6], [-0.4, 4.4], [0, -0.6], [2.6, -2], [4.6, -1.4]]);
      if (b.hair === 'pigtails') f.paint(cap(cx - 5, cy + 1, 2.4, cx - 7.4 - wind * 3, cy + 8, 1.4), h, { fold: st });
      break;
    case 'bun':
      f.paint(ell(cx - 5.6, cy - 6, 3.2, 3), h, { fold: st });
      fr([[5.4, -3], [5, -6], [2, -7.8], [-2.6, -8], [-6.6, -5.4], [-7.6, -1], [-6, 4], [-3, 3.6], [-1.6, -0.6], [1, -3.6], [4, -4.2]]);
      break;
    case 'bald':
      f.paint(poly([[cx - 6.8, cy - 1], [cx - 1, cy - 1], [cx - 2, cy + 3], [cx - 5.4, cy + 4.6]]), h, { fold: st });
      break;
    case 'hooded':
      fr([[5.6, -1], [5.4, -5], [0, -6], [-1, 0], [1.6, -2.6], [4, -2.4]]);
      break;
    default:
      fr([[6, -2], [6.4, -5.4], [3, -8], [-2.4, -8.6], [-6.8, -6], [-8, -1.4], [-7, 4], [-4, 5.6], [-2.8, 3], [-1.8, -0.6], [0, 0], [0.8, -2.6], [3, -3.4], [4.6, -2]]);
  }
  hats(f, cx, cy, s, look, 'side', wind);
}

function hats(f: Fig, cx: number, cy: number, s: number, look: Look, view: 'front' | 'back' | 'side', w = 0) {
  if (!look.hat || look.hat === 'none') return;
  const c: Ramp = ramp(look.hatColor ?? look.hair, look.hat === 'helm' || look.hat === 'crown' ? 'metal' : 'cloth');
  const trim = ramp(look.accent ?? 0xe8c860);
  const back = view === 'side' ? -1 : 0;
  if (look.hat === 'wizard') {
    const band = view === 'side' ? -1 : 0;
    f.paint(ell(cx + band, cy - 5, 12.2, 3), c, { d: -1 });
    f.paint(ell(cx + band, cy - 5.6, 11.8, 2.4), c);
    const cone: Pt[] = view === 'side'
      ? [[cx - 7.4, cy - 5.4], [cx - 6.6, cy - 9.4], [cx - 7.6, cy - 11], [cx - 12 - w, cy - 10.4 + w], [cx - 9, cy - 13.4], [cx - 4, cy - 14], [cx + 0.6, cy - 12], [cx + 3.6, cy - 9], [cx + 5.4, cy - 5.4]]
      : [[cx - 6.6, cy - 5.4], [cx - 5, cy - 10], [cx - 2, cy - 13.4], [cx + 2.4, cy - 14.2], [cx + 8, cy - 11.4], [cx + 5.2, cy - 11], [cx + 4.6, cy - 9.4], [cx + 6.6, cy - 5.4]];
    f.paint(poly(cone, 0.85, -0.1), c, { fold: (x, y) => (Math.sin(x * 0.9 + y * 0.8) > 0.85 ? -1 : 0) });
    for (let x = -6; x < 6; x++) {
      f.dot(cx + band + x, cy - 7 + (Math.abs(x + 0.5) < 4 ? 1 : 0), trim, x < -2 ? 4 : x < 3 ? 3 : 2);
    }
    if (view !== 'back') f.px(cx + (view === 'side' ? 3 : 0), cy - 6, 0xfff4b0);
  } else if (look.hat === 'hood') {
    if (view === 'back') f.paint(poly([[cx - 7.6, cy + 7], [cx - 8.2, cy - 2], [cx - 5, cy - 7.8], [cx, cy - 9.4], [cx + 5, cy - 7.8], [cx + 8.2, cy - 2], [cx + 7.6, cy + 7], [cx, cy + 9]]), c, { fold: (x, y) => (Math.abs(x + 0.5 - cx) < 1 && y > cy - 7 ? -2 : Math.sin(Math.abs(x + 0.5 - cx) * 0.9 - y * 0.35) > 0.86 ? -1 : 0) });
    else if (view === 'front') {
      f.paint(poly([[cx - 7.8, cy + 7], [cx - 8.4, cy - 2], [cx - 5.2, cy - 7.8], [cx, cy - 9.6], [cx + 5.2, cy - 7.8], [cx + 8.4, cy - 2], [cx + 7.8, cy + 7], [cx + 4.6, cy + 7.4], [cx + 5.8, cy + 3], [cx + 5.8, cy - 1.6], [cx + 3.4, cy - 4.6], [cx, cy - 5.6], [cx - 3.4, cy - 4.6], [cx - 5.8, cy - 1.6], [cx - 5.8, cy + 3], [cx - 4.6, cy + 7.4]], 0.9), c);
      for (const k of [-1, 1]) for (let i = 0; i < 6; i++) f.dot(cx + (k < 0 ? -1 : 0) + k * Math.min(5.8, 1 + i * 1.3), cy - 5.8 + Math.max(0, i - 1) * 0.9, trim, k < 0 ? 4 : 3);
    } else {
      f.paint(poly([[cx - 6, cy + 7], [cx - 9, cy + 1], [cx - 8.6, cy - 4], [cx - 9.6 - w * 2, cy - 7.6], [cx - 3, cy - 9.2], [cx + 3, cy - 8], [cx + 6, cy - 4.4], [cx + 4.4, cy - 3.6], [cx + 1, cy - 3], [cx, cy + 1], [cx + 1.6, cy + 6.6]]), c, { fold: (x, y) => (Math.sin((x - y) * 0.7) > 0.9 ? -1 : 0) });
      f.line(cx + 5, cy - 4, cx + 1, cy - 3, trim, 3);
      f.line(cx + 0.5, cy - 2, cx + 0.5, cy + 4, trim, 3);
    }
  } else if (look.hat === 'bandana') {
    if (view === 'side') {
      f.paint(cap(cx - 7, cy - 2.4, 1.3, cx - 12 - w * 3, cy + 1 - w * 3, 0.9), c, { d: -1 });
      f.paint(cap(cx - 7, cy - 1.6, 1.3, cx - 11 - w * 2, cy + 4.6 - w * 3, 0.9), c);
    }
    f.paint(poly(off(cx + back, cy, s, [[-7.2, -1.2], [-7.4, -4], [-5, -7.8], [0, -9], [5, -7.8], [7.4, -4], [7.2, -1.2], [4, -2.6], [0, -3.2], [-4, -2.6]]), 0.85, -0.3), c, { fold: (x, y) => (Math.sin(x * 0.7 + y * 1.1) > 0.9 ? -1 : 0) });
    for (let x = -7; x < 7; x++) f.shift(cx + back + x, cy - 3 + (Math.abs(x + 0.5) > 4 ? 1 : 0), -1);
    if (view === 'back') {
      f.paint(ell(cx, cy - 1, 2, 1.6), c);
      f.paint(cap(cx - 0.6, cy, 1.1, cx - 2.6 + w, cy + 6, 0.8), c);
      f.paint(cap(cx + 0.6, cy, 1.1, cx + 2.2 + w, cy + 5, 0.8), c, { d: -1 });
    }
  } else if (look.hat === 'cap') {
    // a seaman's cap: a soft crown over a band, with a small peak
    f.paint(poly(off(cx + back, cy, s, [[-7.4, -3.4], [-8, -6.4], [-5, -9.2], [0, -9.8], [5, -9.2], [8, -6.4], [7.4, -3.4]]), 0.85, -0.3), c);
    for (let x = -7; x < 7; x++) for (const y of [0, 1]) f.dot(cx + back + x, cy - 4 + y, c, x < -3 ? 2 : 1);
    if (view === 'side') f.paint(cap(cx + 4, cy - 2.8, 1, cx + 9, cy - 2.2, 0.8), c, { d: -1 });
    else if (view === 'front') f.paint(poly([[cx - 5.4, cy - 3], [cx + 5.4, cy - 3], [cx + 3.6, cy - 1.4], [cx - 3.6, cy - 1.4]], 0.8), c, { d: -1 });
    if (view === 'front') f.px(cx - 0.5, cy - 4, 0xf0d070);
  } else if (look.hat === 'helm') {
    f.paint(poly([[cx - 7.6, cy + 1], [cx - 7.6, cy - 3], [cx - 5, cy - 8], [cx, cy - 9.4], [cx + 5, cy - 8], [cx + 7.6, cy - 3], [cx + 7.6, cy + 1], ...(view === 'back' ? ([[cx + 6, cy + 5], [cx - 6, cy + 5]] as Pt[]) : view === 'side' ? ([[cx + 5, cy - 2.4], [cx - 0.4, cy - 2.4], [cx - 0.4, cy + 4.6], [cx - 6, cy + 5]] as Pt[]) : ([[cx + 6.4, cy + 4.4], [cx + 4.8, cy + 3], [cx + 5, cy - 2.2], [cx - 5, cy - 2.2], [cx - 4.8, cy + 3], [cx - 6.4, cy + 4.4]] as Pt[]))], 0.95, -0.15), c, { max: 5 });
    const gold = ramp(0xd8a848, 'metal');
    const x0 = view === 'side' ? 0 : -5;
    if (view !== 'back') for (let x = x0; x < 5 + (view === 'side' ? 1 : 0); x++) f.dot(cx + x, cy - 3, gold, x < 0 ? 4 : 3);
    // a red plume
    const pl = ramp(look.clothes);
    if (view === 'side') f.paint(poly([[cx + 1, cy - 8.6], [cx + 1, cy - 12.6], [cx - 5, cy - 13], [cx - 10 - w * 2, cy - 8], [cx - 10 - w * 2, cy - 3], [cx - 7.4, cy - 6]]), pl, { fold: strands(1.4) });
    else f.paint(poly([[cx - 1.8, cy - 7], [cx - 2.2, cy - 12], [cx, cy - 13.4], [cx + 2.2, cy - 12], [cx + 1.8, cy - 7]]), pl, { fold: strands(1.4) });
  } else if (look.hat === 'crown') {
    f.paint(poly([[cx - 6, cy - 5], [cx - 6.6, cy - 11], [cx - 3.4, cy - 8.4], [cx, cy - 12.4], [cx + 3.4, cy - 8.4], [cx + 6.6, cy - 11], [cx + 6, cy - 5]]), c, { max: 5 });
    f.px(cx - 0.5, cy - 7, 0xe04050);
    f.px(cx + 3, cy - 7, 0x50a0e0);
    f.px(cx - 4, cy - 7, 0x50a0e0);
  }
}
