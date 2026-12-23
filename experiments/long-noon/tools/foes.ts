/** Draws foes (sculpted, or the small sprite of one that isn't) to one picture, no browser needed: npx tsx tools/foes.ts <out.png> <id>... */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { FOE_ART } from '../../../src/noon/art/foes';
import { SCULPTED } from '../src/foes';

const [out, ...ids] = process.argv.slice(2);
const art = (ids.length ? ids : Object.keys(SCULPTED)).map((id) => SCULPTED[id]?.().canvas ?? FOE_ART[id]());
const cols = Math.min(4, art.length);
const [cw, ch] = [Math.max(...art.map((a) => a.w)) + 8, Math.max(...art.map((a) => a.h)) + 8];
const [w, h] = [cw * cols, ch * Math.ceil(art.length / cols)];
const raw = Buffer.alloc((w * 4 + 1) * h);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.writeUInt32BE(0x6a7c70ff, y * (w * 4 + 1) + 1 + x * 4);
art.forEach((a, n) => {
  const [ox, oy] = [(n % cols) * cw + ((cw - a.w) >> 1), Math.floor(n / cols) * ch + ch - 4 - a.h];
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const i = (y * a.w + x) * 4;
    if (a.data[i + 3]) Buffer.from(a.data.buffer, a.data.byteOffset + i, 4).copy(raw, (y + oy) * (w * 4 + 1) + 1 + (x + ox) * 4);
  }
});
const chunk = (type: string, data: Buffer) => {
  const b = Buffer.alloc(data.length + 12);
  b.writeUInt32BE(data.length);
  b.write(type, 4);
  data.copy(b, 8);
  b.writeUInt32BE(zlib.crc32(b.subarray(4, data.length + 8)), data.length + 8);
  return b;
};
const head = Buffer.from([0, 0, 0, 0, 0, 0, 0, 0, 8, 6, 0, 0, 0]);
head.writeUInt32BE(w);
head.writeUInt32BE(h, 4);
fs.writeFileSync(out, Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
