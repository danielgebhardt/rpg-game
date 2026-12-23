/** Plays every Dawn Art and Shard Art, and every boss's change of phase, to the end: npx tsx tools/arts.ts */
import { ENEMIES, TROOPS } from '../core/data/enemies';
import { SKILLS } from '../core/data/skills';
import { open } from './lib';

const g = await open();
await g.page.evaluate(`__hd.stop(); __hd.title.close(); document.querySelectorAll('.title').forEach((e) => e.remove())`);
const fight = (troop: string) =>
  g.page.evaluate(`(async () => { const h = __hd; window.__go = async (n) => { for (let i = 0; i < n; i++) { h.battle.update(0.05); if (i % 8 === 0) await new Promise((r) => setTimeout(r, 0)); } };
    const st = h.newGame(); st.party = ['kael', 'lyra', 'tobin', 'vex'].map((p) => h.newHero(p, 30)); st.flags.push('tut_tide'); h.setGame(st);
    void h.battle.fight({ troop: '${troop}', bg: 'cave' }); await __go(80); })()`);
// the sparks, the veil and the mark under whose turn it is stay; anything more was left behind
let bad = 0;
await fight('boss_mossback');
for (const s of Object.values(SKILLS).filter((s) => s.tide)) {
  const r = await g.page.evaluate(`(async () => { const b = __hd.battle; let done = false; b.show('${s.id}', [{ side: 'enemy', idx: 0 }], 'hero').then(() => (done = true)); let n = 0; while (!done && n < 400) { await __go(4); n += 4; } await __go(40); return [done, n * 50, b.fx.veil ? b.fx.veil.visible : false, b.fx.group.children.length]; })()`);
  const [done, ms, veil, left] = r as [boolean, number, boolean, number];
  if (!done || veil || left > 3) bad++;
  console.log(done && !veil && left <= 3 ? 'ok' : 'FAIL', s.name, `${ms} ms`, veil ? 'still dim' : '', left > 3 ? `${left} left over` : '');
}
let phases = 0;
for (const e of Object.values(ENEMIES).filter((e) => e.phases)) {
  const troop = Object.entries(TROOPS).find(([, t]) => t.includes(e.id))?.[0];
  if (!troop) continue;
  await g.page.evaluate(`__hd.battle.on = false; __hd.battle.anim.clear(); document.querySelectorAll('.battle').forEach((q) => q.remove())`);
  await fight(troop);
  for (const p of e.phases!) {
    await g.page.evaluate(`(async () => { __hd.battle.turnFor(${JSON.stringify(p.text)}); await __go(30); })()`);
    phases++;
  }
}
console.log(`${phases} phase changes, errors: ${JSON.stringify(g.errors)}`);
await g.close();
process.exit(bad || g.errors.length ? 1 : 0);
