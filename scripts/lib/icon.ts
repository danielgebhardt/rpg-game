/** The app icon: a pixel-art Dawnshard on a night sky, drawn at 32x32 and scaled up crisply. */
import { PixelCanvas, mix } from '../../src/engine/pixel.ts';
import { png } from './png.ts';

export const BG = '#060818';

function art(): PixelCanvas {
  const p = new PixelCanvas(32, 32);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const d = Math.hypot(x - 15.5, y - 15.5) / 18;
    p.px(x, y, mix(0x6a4a8a, 0x0a0c22, Math.min(1, d)));
  }
  for (const [x, y] of [[4, 5], [26, 4], [6, 24], [27, 22], [22, 9], [9, 12]]) p.px(x, y, 0xffffff);
  p.poly([[16, 4], [23, 14], [16, 28], [9, 14]], (x, y) => (x < 16 ? (y < 14 ? 0xfff6c8 : 0xffd878) : y < 14 ? 0xffc858 : 0xe8a040));
  p.poly([[14, 8], [11, 14], [14, 14]], 0xffffff);
  p.outline(0x3a1e10);
  return p;
}

/** A square PNG icon; `pad` shrinks the art (maskable icons need a safe zone). */
export function squareIcon(size: number, pad = 1): Buffer {
  const a = art();
  const out = new PixelCanvas(size, size);
  out.fill(0x060818);
  const inner = Math.floor(size * pad);
  const off = Math.floor((size - inner) / 2);
  for (let y = 0; y < inner; y++) for (let x = 0; x < inner; x++) {
    const c = a.get(Math.floor((x * 32) / inner), Math.floor((y * 32) / inner));
    if (c !== null) out.px(off + x, off + y, c);
  }
  return png(out.data, size, size, true);
}
