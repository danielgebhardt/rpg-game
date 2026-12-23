/** Contact sheet of monster sprites: npx tsx tools/monsheet.ts out.png zoom id id ... ("orig:" first shows the old sprite beside each). */
import { monsterArt } from '../core/art/monsters';
import { ENEMIES } from '../core/data/enemies';
import { monsterSprite } from '../src/art/monsters';
import { sheet, type Placed } from './monpng';

const [file, z, ...rest] = process.argv.slice(2);
const zoom = Number(z);
const orig = rest[0] === 'orig:';
const W = 1500;
const items: Placed[] = [];
let x = 10;
let y = 10;
let row = 0;
const place = (c: Placed['c'], zm: number, extra?: Placed['c']) => {
  if (x + c.w * zm > W - 10) {
    x = 10;
    y += row + 14;
    row = 0;
  }
  items.push({ c, x, y, zoom: zm });
  if (extra) items.push({ c: extra, x, y, zoom: zm, add: false });
  x += c.w * zm + 14;
  row = Math.max(row, c.h * zm);
};
for (const id of rest.filter((r) => r !== 'orig:')) {
  const [name, tint] = id.split('@');
  const t0 = performance.now();
  const m = monsterSprite(name, tint ? parseInt(tint, 16) : undefined);
  console.log(name, `${m.canvas.w}x${m.canvas.h}`, `${(performance.now() - t0).toFixed(0)} ms`);
  if (orig) place(monsterArt(ENEMIES[name].art, ENEMIES[name].tint ?? 0x888888), zoom * 3);
  place(m.canvas, zoom);
}
sheet(file, W, y + row + 14, items);
