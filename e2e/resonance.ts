/**
 * Shard Resonance on the Shards screen: the card shows the holder's own skill and capstone; "Attune to..." lists
 * each hero with the skill they would draw out and previews their version; attuning gives the new holder it.
 * Usage: npm run build && npx tsx e2e/resonance.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const shot = async (n: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${n}.png`) });
const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};
const top = () => page.evaluate(() => (window as any).__rpg.world.ui.top as string | undefined);
const key = async (k: string, ms = 300) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
const texts = () =>
  page.evaluate(() => {
    const w = (window as any).__rpg.world;
    return (w.children.list as any[]).filter((o) => o.type === 'BitmapText' && o.visible && o.text).map((o) => o.text as string);
  });
const expectTexts = async (want: string[], what: string) => {
  const t = await texts();
  const missing = want.filter((w) => !t.some((s) => s === w || s === `* ${w}`));
  if (missing.length) fail(`${what}: missing ${missing.join(', ')} in ${JSON.stringify(t)}`);
  else console.log(`ok: ${what}`);
};
try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await page.evaluate(() => {
    const g = (window as any).__rpg.game;
    return [g.scale.gameSize.width, g.scale.gameSize.height];
  });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await key('z', 800);
  await key('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  await sleep(1500);
  for (let i = 0; i < 30 && (await top()); i++) await key('z', 250);
  // a party like the owner's save: Kael with Ember, Lyra with Dusk, Vex with Gale, every node open
  await page.evaluate(() => {
    (window as any).__noEnc = true;
    const r = (window as any).__rpg;
    const st = r.world.ctx().st;
    st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id: string) => r.newHero(id, 21));
    for (const s of ['shard1', 'shard2', 'shard3']) st.inv[s] = 1;
    st.party[0].attuned = { id: 'shard1', sp: 540 };
    st.party[1].attuned = { id: 'shard3', sp: 530 };
    st.party[3].attuned = { id: 'shard2', sp: 560 };
  });
  await key('m', 600);
  // Shards is the 5th row (Items, Quick Heal, Skills, Equip, Shards) under the four party cards
  const x = await page.evaluate(() => (window as any).__rpg.world.ui.panelX as number);
  await tapGame(page, x + 30, 34 + 4 * 30 + 14 + 6 + 4 * 16 + 8);
  await sleep(600);
  await shot('res-00-list');
  await key('z', 500); // Ember Shard
  await shot('res-01-ember-kael');
  await expectTexts(['Ember Strike', 'Kindle', "Kael's own"], 'the Ember card shows Kael\'s own skill and capstone');
  await key('z', 500); // Attune to...
  await expectTexts(['Attune to...', 'Flame Lance', 'Cauterize', 'Cinder Fang'], 'Attune to... lists each hero\'s skill');
  await key('ArrowDown');
  await key('ArrowDown');
  await shot('res-02-attune-preview');
  await expectTexts(['as Tobin', 'Hearthlight', "Tobin's own"], 'moving to Tobin previews his version');
  await key('z', 300); // a tap only selects; a key picks
  await sleep(400);
  const holder = await page.evaluate(() => (window as any).__rpg.world.ctx().st.party[2].attuned?.id);
  if (holder !== 'shard1') fail(`Tobin did not take the Ember Shard (${holder})`);
  else console.log('ok: Tobin takes the Ember Shard');
  await key('x', 400); // back to the shard list
  await key('ArrowDown');
  await key('ArrowDown');
  await key('z', 500); // Dusk Shard
  await shot('res-03-dusk-lyra');
  await expectTexts(['Night Bolt', 'Moon Mind', "Lyra's own"], 'the Dusk card shows Lyra\'s version');
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
