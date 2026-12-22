/** Small pieces shared by the monster sprites. */
import { lighten, type PixelCanvas, type RGB } from '../engine/pixel';

export const INK = 0x16101c;

export function eye(p: PixelCanvas, x: number, y: number, c: RGB = 0xffffff, size = 2) {
  p.rect(x, y, size, size, c);
  p.px(x + size - 1, y + size - 1, INK);
}

export function glowEye(p: PixelCanvas, x: number, y: number, c: RGB) {
  p.rect(x, y, 2, 1, c);
  p.px(x, y, lighten(c, 0.6));
}

export type Art = (t: RGB) => PixelCanvas;
