/** Characters drawn in windows: whole figures and face portraits, as crisp little canvases. */
import type { PixelCanvas } from '../../core/engine/pixel';
import { walkSheet } from '../art/chars';

const cache = new Map<string, HTMLCanvasElement>();

function toCanvas(p: PixelCanvas) {
  const c = document.createElement('canvas');
  c.width = p.w;
  c.height = p.h;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(p.data), p.w, p.h), 0, 0);
  return c;
}

function standing(look: string) {
  let c = cache.get(look);
  if (!c) cache.set(look, (c = toCanvas(walkSheet(look).frames.down[0])));
  return c;
}

/** The standing figure facing the viewer, `scale` css px per sprite pixel. */
export function figure(look: string, height: number): HTMLCanvasElement {
  const src = standing(look);
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  c.getContext('2d')!.drawImage(src, 0, 0);
  c.className = 'sprite';
  c.style.height = `${height}px`;
  return c;
}

/** Head and shoulders in a square. */
export function portrait(look: string, size: number): HTMLCanvasElement {
  const src = standing(look);
  const n = Math.round(src.width * 0.8);
  const c = document.createElement('canvas');
  c.width = c.height = n;
  c.getContext('2d')!.drawImage(src, -Math.round((src.width - n) / 2), -Math.round(src.height * 0.13));
  c.className = 'sprite';
  c.style.width = c.style.height = `${size}px`;
  return c;
}
