/**
 * Pictures of places and fights: `npx tsx tools/shot.ts <out dir> <what>...` after a build. A what is
 * `map:<id>[:x,y][:flag+flag]`, `fight:<troop>[:bg[:skin]]`, `title`, or `menu:<n>` (the field menu's nth row).
 */
import { mkdirSync } from 'node:fs';
import { open } from './lib';

const [out, ...what] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const wide = what[0] === 'wide' && what.shift();
const g = await open(wide ? { w: 960, h: 540, dpr: 1, ...(process.env.SIZE ? { w: +process.env.SIZE.split('x')[0], h: +process.env.SIZE.split('x')[1] } : {}) } : { dpr: 1.5 });
for (const w of what) {
  const [kind, id, a, b] = w.split(':');
  const file = `${out}/${w.replace(/[^a-z0-9_]+/gi, '-')}.png`;
  try {
    if (kind === 'map') {
      const [x, y] = (a || '').split(',').map(Number);
      await g.page.evaluate(`D.begin('${id}', ${x || 'undefined'}, ${y || 'undefined'}, ${JSON.stringify((b ?? '').split('+').filter(Boolean))})`);
      await g.page.evaluate('D.step(14)');
    } else if (kind === 'fight') await g.page.evaluate(`D.fight('${id}', '${a || 'coast'}', '${b || ''}')`);
    else if (kind === 'menu') {
      await g.page.evaluate(`(async () => { void __rpg.world.menu(); await D.step(3); await new Promise((r) => setTimeout(r, 300)); const n = ${id}; if (n >= 0) { document.querySelectorAll('.menu-grid .row')[n].click(); await D.step(2); await new Promise((r) => setTimeout(r, 300)); } })()`);
    } else await g.page.evaluate('D.step(20)');
    await g.shot(file);
    if (kind === 'fight' || kind === 'menu') await g.page.evaluate('D.clear()');
    console.log(file);
  } catch (e) {
    console.log(`FAILED ${w}: ${String(e).slice(0, 250)}`);
  }
}
for (const e of new Set(g.errors)) console.log('PAGE ERROR', e.slice(0, 500));
await g.close();
