/** Contact sheets of the character sprites, for looking at: npx tsx tools/charsheet.ts [walk|battle|cast|<look id>...] */
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { PixelCanvas } from '../core/engine/pixel';
import { LOOKS } from '../core/art/chars';
import { battleSheet, walkSheet } from '../src/art/chars';

function png(p: PixelCanvas, s: number, bg: number): Buffer {
  const W = p.w * s;
  const H = p.h * s;
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (((y / s) | 0) * p.w + ((x / s) | 0)) * 4;
      const a = p.data[i + 3] / 255;
      for (let k = 0; k < 3; k++) raw[y * (W * 3 + 1) + 1 + x * 3 + k] = p.data[i + k] * a + ((bg >> (16 - 8 * k)) & 255) * (1 - a);
    }
  const chunk = (t: string, d: Buffer) => {
    const b = Buffer.concat([Buffer.from(t), d]);
    const o = Buffer.alloc(b.length + 8);
    o.writeUInt32BE(d.length, 0);
    b.copy(o, 4);
    o.writeUInt32BE(crc32(b) >>> 0, b.length + 4);
    return o;
  };
  const h = Buffer.alloc(13);
  h.writeUInt32BE(W, 0);
  h.writeUInt32BE(H, 4);
  h.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

function sheet(rows: PixelCanvas[][], file: string, s: number) {
  const w = Math.max(...rows.map((r) => r.reduce((a, c) => a + c.w, 0)));
  const out = new PixelCanvas(w, rows.reduce((a, r) => a + Math.max(...r.map((c) => c.h)), 0));
  let y = 0;
  for (const r of rows) {
    let x = 0;
    for (const c of r) {
      for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) for (let k = 0; k < 4; k++) out.data[((y + j) * out.w + x + i) * 4 + k] = c.data[(j * c.w + i) * 4 + k];
      x += c.w;
    }
    y += Math.max(...r.map((c) => c.h));
  }
  writeFileSync(file, png(out, s, 0x5c7a50));
  console.log(file, out.w * s, out.h * s);
}

const args = process.argv.slice(2);
const HEROES = ['kael', 'lyra', 'tobin', 'vex'];
const row = (id: string, all = true) => (['down', 'up', 'right'] as const).flatMap((d) => (all ? walkSheet(id).frames[d] : [walkSheet(id).frames[d][0], walkSheet(id).frames[d][2]]));
const ids = args.filter((a) => LOOKS[a]);
if (ids.length) sheet(ids.flatMap((i) => (['down', 'up', 'right'] as const).map((d) => walkSheet(i).frames[d])), '/tmp/char-one.png', 6);
if (!args.length || args.includes('walk')) sheet(HEROES.map((i) => row(i, false)), '/tmp/char-heroes.png', 6);
if (!args.length || args.includes('cast')) {
  const rest = Object.keys(LOOKS).filter((k) => !HEROES.includes(k));
  const cells = rest.map((i) => [walkSheet(i).frames.down[0], walkSheet(i).frames.right[2]]);
  const rows: PixelCanvas[][] = [];
  for (let i = 0; i < cells.length; i += 5) rows.push(cells.slice(i, i + 5).flat());
  sheet(rows, '/tmp/char-cast.png', 5);
}
if (!args.length || args.includes('battle'))
  for (const h of HEROES) {
    const f = battleSheet(h).frames;
    sheet([[...f.idle, ...f.ready], [...f.attack, ...f.hurt, ...f.ko], [...f.cast, ...f.victory]], `/tmp/char-battle-${h}.png`, 4);
  }
