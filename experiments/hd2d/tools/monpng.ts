/** Minimal PNG writer and contact sheets for looking at sprites from the command line. */
import { deflateSync } from 'node:zlib';
import fs from 'node:fs';
import type { PixelCanvas } from '../core/engine/pixel';

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function chunk(type: string, data: Uint8Array) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  let c = 0xffffffff;
  for (const b of body) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((c ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}

export interface Placed { c: PixelCanvas; x: number; y: number; zoom: number; add?: boolean }

/** Draws canvases on a backdrop (top to bottom gradient) and writes a PNG. */
export function sheet(file: string, w: number, h: number, items: Placed[], top = 0x5a6a78, bottom = 0x39424a) {
  const raw = Buffer.alloc(h * (w * 3 + 1));
  const ch = (c: number, k: number) => (c >> (16 - k * 8)) & 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) raw[y * (w * 3 + 1) + 1 + x * 3 + k] = ch(top, k) + ((ch(bottom, k) - ch(top, k)) * y) / h;
  for (const { c, x: ox, y: oy, zoom, add } of items)
    for (let y = 0; y < Math.floor(c.h * zoom); y++)
      for (let x = 0; x < Math.floor(c.w * zoom); x++) {
        const px = Math.round(ox) + x;
        const py = Math.round(oy) + y;
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const i = (Math.floor(y / zoom) * c.w + Math.floor(x / zoom)) * 4;
        const a = c.data[i + 3] / 255;
        if (!a) continue;
        const o = py * (w * 3 + 1) + 1 + px * 3;
        for (let k = 0; k < 3; k++) raw[o + k] = add ? Math.min(255, raw[o + k] + c.data[i + k] * a) : raw[o + k] * (1 - a) + c.data[i + k] * a;
      }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 3 })), chunk('IEND', new Uint8Array())]));
}
