/** The few things that are too big for tiles, stood on the map's own solid ground. SPOILERS. */
import { PixelCanvas, darken, lighten, mix, shade3 } from '../../engine/pixel';
import type { NoonMap } from '../data/maps';

/** `x`, `y`: the middle of its foot, in tiles. `glow`: it gives light. */
export interface Big { key: string; draw: () => PixelCanvas; x: number; y: number; glow?: { tint: number; size: number; alpha: number }; bob?: boolean }

const WALL = 0xfaf0d8;
const GILT = 0xe8b440;

/** The front of the great house: three storeys, a colonnade, and too many domes. */
function palace() {
  const p = new PixelCanvas(424, 134);
  const [mid, foot] = [212, 134];
  const windows = (x0: number, x1: number, y: number, h: number, gap: number) => {
    for (let x = x0 + gap / 2, i = 0; x < x1 - 4; x += gap, i++) {
      p.rect(x - 4, y, 8, h, GILT);
      p.ellipse(x - 0.5, y, 3.5, 3, GILT);
      p.rect(x - 3, y, 6, h - 1, (i * 7 + y) % 5 < 3 ? 0xffd890 : 0x4a3a50);
      p.rect(x, y, 1, h - 1, GILT);
    }
  };
  const storey = (x0: number, x1: number, y: number, h: number) => {
    p.rect(x0, y, x1 - x0, h, WALL);
    p.rect(x0, y, x1 - x0, 1, 0xffffff);
    p.rect(x1 - 3, y, 3, h, darken(WALL, 0.12));
    p.rect(x0 - 2, y - 4, x1 - x0 + 4, 4, GILT);
    p.rect(x0 - 2, y - 4, x1 - x0 + 4, 1, lighten(GILT, 0.5));
    p.rect(x0, y, x1 - x0, 2, darken(WALL, 0.2));
  };
  const cap = (x: number, y: number, r: number) => {
    p.rect(x - r * 0.8, y - r * 0.4, r * 1.6, r * 0.5, WALL);
    p.ellipse(x, y - r * 0.7, r, r, shade3(0xf0b030, 0.45, 0.3));
    p.rect(x - r, y - r * 0.5, r * 2 + 1, Math.max(2, r * 0.18), lighten(GILT, 0.3));
    p.rect(x, y - r * 2.4, 1, r * 0.9, GILT);
    p.ellipse(x, y - r * 2.4, 1.6, 1.6, 0xfff0b0);
  };
  for (const s of [-1, 1]) { cap(mid + s * 186, 66, 13); cap(mid + s * 140, 66, 9); cap(mid + s * 92, 42, 11); }
  cap(mid, 32, 17);
  storey(mid - 112, mid + 112, 44, 24);
  windows(mid - 110, mid + 110, 49, 17, 17);
  storey(mid - 42, mid + 42, 32, 36);
  windows(mid - 40, mid + 40, 42, 22, 20);
  storey(8, 416, 68, 24);
  windows(12, 412, 73, 16, 18);
  storey(4, 420, 96, 38);
  for (let x = 14; x < 412; x += 25) if (Math.abs(x + 2 - mid) > 40) {
    p.rect(x + 9, 104, 11, 26, GILT);
    p.rect(x + 10, 105, 9, 25, 0xf4c878);
    p.rect(x, 98, 5, foot - 98, 0xffffff);
    p.rect(x + 4, 98, 2, foot - 98, darken(WALL, 0.25));
    p.rect(x - 1, 97, 8, 3, GILT);
    p.rect(x - 1, foot - 3, 8, 3, darken(WALL, 0.15));
  }
  // the porch over the doors
  p.poly([[mid - 40, 92], [mid, 76], [mid + 40, 92]], WALL);
  p.ellipse(mid, 87, 5, 4, 0xffe070);
  p.rect(mid - 42, 91, 84, 6, GILT);
  p.rect(mid - 42, 91, 84, 1, lighten(GILT, 0.5));
  p.rect(mid - 17, 100, 34, foot - 100, GILT);
  p.rect(mid - 14, 103, 28, foot - 103, 0x5a3040);
  p.rect(mid, 103, 1, foot - 103, 0x2c1824);
  for (const s of [-1, 1]) { p.ellipse(mid + s * 4, 119, 1.4, 1.4, 0xffd870); for (const o of [22, 33]) { p.rect(mid + s * o - 3, 97, 6, foot - 97, 0xffffff); p.rect(mid + s * o + 2, 97, 2, foot - 97, darken(WALL, 0.25)); } }
  p.outline(0x4a3420);
  return p;
}

/** A house at the end of a jetty: one storey and a great deal of roof. */
function jettyHouse() {
  const p = new PixelCanvas(152, 92);
  const mid = 76;
  for (const s of [-1, 1]) { p.rect(mid + s * 46 - 6, 4, 12, 24, WALL); p.rect(mid + s * 46 - 8, 3, 16, 4, GILT); }
  p.poly([[2, 54], [24, 14], [128, 14], [150, 54]], (x, y) => { const v = y % 6 === 5 ? 0xa86c18 : (x + (y % 12 < 6 ? 0 : 4)) % 8 === 0 ? 0xc08424 : 0xe8a830; return y < 18 ? lighten(v, 0.3) : v; });
  p.rect(2, 53, 148, 4, GILT);
  p.rect(6, 57, 140, 35, WALL);
  p.rect(6, 57, 140, 3, darken(WALL, 0.25));
  p.rect(6, 88, 140, 4, darken(WALL, 0.25));
  for (const s of [-1, 1]) { const x = mid + s * 43; p.rect(x - 12, 63, 24, 20, GILT); p.rect(x - 10, 65, 20, 16, 0x2a2440); p.rect(x, 65, 1, 16, GILT); for (const q of [-1, 1]) p.rect(x + q * 15 - 3, 62, 6, 22, 0x88b4e0); }
  p.rect(mid - 10, 62, 20, 30, GILT); p.rect(mid - 8, 64, 16, 28, 0x88b4e0); p.ellipse(mid, 72, 3, 3, 0xffe070); p.rect(mid + 5, 79, 2, 2, GILT);
  // the sign over the door
  for (let i = 0; i < 12; i++) { const a = i * 0.5236; p.line(mid, 42, mid + Math.cos(a) * 15, 42 + Math.sin(a) * 15, i % 2 ? 0xf0b030 : 0xffd860, 2); }
  p.ellipse(mid, 42, 9, 9, shade3(0xffd860, 0.6, 0.15));
  p.outline(0x3a2418);
  return p;
}

function ship(afloat: boolean) {
  const p = new PixelCanvas(190, 150);
  const lean = afloat ? 0 : 0.09;
  const at = (x: number, y: number): [number, number] => [95 + x + (120 - y) * lean, y + x * (afloat ? 0 : 0.05)];
  for (const [x, h] of [[12, 108], [-34, 82]]) {
    const [a, b] = [at(x, 118), at(x, 118 - h)];
    p.line(...a, ...b, 0x6e4a2c, 3);
    const y = 118 - h * 0.78;
    p.line(...at(x - h * 0.24, y), ...at(x + h * 0.24, y), 0x86603a, 2);
    // the sails are furled
    for (let k = -3; k <= 3; k++) { const [sx, sy] = at(x + k * h * 0.066, y + 4); p.ellipse(sx, sy, 4, 3.4, shade3(0xf0e8d4, 0.3, 0.2)); }
    p.line(...b, ...at(x < 0 ? -80 : 84, 104), 0x4a3a30);
  }
  p.poly([at(-84, 104), at(-60, 108), at(0, 114), at(56, 110), at(92, 98), at(80, 130), at(60, 146), at(-58, 146), at(-78, 128)], (x, y) => { const v = y % 6 === 0 ? 0x4e301c : 0x8a5c38; return x < 40 ? lighten(v, 0.1) : v; });
  p.line(...at(-84, 104), ...at(-60, 108), 0xc89058, 3); p.line(...at(-60, 108), ...at(0, 114), 0xc89058, 3); p.line(...at(0, 114), ...at(56, 110), 0xc89058, 3); p.line(...at(56, 110), ...at(90, 99), 0xc89058, 3);
  p.poly([at(-78, 88), at(-44, 90), at(-44, 110), at(-78, 107)], 0x74503a);
  const [wx, wy] = at(-62, 95);
  p.rect(wx - 5, wy, 10, 7, 0xffc868); p.rect(wx, wy, 1, 7, 0x4e301c);
  p.outline(0x1c120c);
  if (afloat) for (const [x, w] of [[14, 30], [56, 22], [92, 40], [146, 26]]) { p.rect(x, 146, w, 2, 0xc8d8f0); p.rect(x + 5, 149, w - 8, 1, 0x8aa0d0); }
  return p;
}

function crescent() {
  const p = new PixelCanvas(156, 158);
  const [cx, cy, R] = [76, 78, 74];
  const tilt = -0.62;
  const [bx, by, br] = [cx + Math.cos(tilt) * R * 0.52, cy + Math.sin(tilt) * R * 0.52, R * 0.84];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const d = Math.hypot(x - cx, y - cy);
    const e = Math.hypot(x - bx, y - by);
    if (d > R || e < br) continue;
    const t = Math.min(1, (R - d) / 26);
    p.px(x, y, mix(0xb0bcf0, 0xfafcff, (Math.floor(t * 5) + ((x + y) % 2) * 0.5) / 5));
  }
  for (const [x, y, r] of [[22, 62, 5], [34, 96, 7], [58, 126, 6], [90, 138, 4], [20, 84, 3], [46, 112, 3]]) { p.ellipse(x, y, r, r * 0.9, 0xc0c8ec); p.ellipse(x - 1, y - 1, r * 0.6, r * 0.5, 0xa8b2e0); }
  p.outline(0x4a5490);
  // the door, at the foot of her
  p.rect(80, 126, 22, 32, 0x5a4430); p.rect(82, 128, 18, 30, 0xffd890); p.rect(82, 128, 18, 2, 0xfff4d0); p.rect(96, 143, 2, 2, 0x5a4430);
  return p;
}

export function bigThings(m: NoonMap, flags: string[]): Big[] {
  const has = (f: string) => flags.includes(f);
  if (m.id === 'cloudroad' || (m.id === 'avenue' && !has('ch7_done'))) return [{ key: 'nbig_palace', draw: palace, x: 23, y: 6 }];
  if (m.id === 'edge') return [{ key: 'nbig_jetty', draw: jettyHouse, x: 5.5, y: 13 }];
  if (m.id !== 'darkcoast') return [];
  const afloat = has('beat_lure');
  return [
    { key: `nbig_ship${afloat ? 2 : 1}`, draw: () => ship(afloat), x: 28.5, y: 40, bob: afloat },
    ...(has('ch8_done') ? [] : [{ key: 'nbig_moon', draw: crescent, x: 39.7, y: 12, glow: { tint: 0xa0b4ff, size: 6, alpha: has('beat_dark') ? 0.7 : 0.45 } }]),
  ];
}
