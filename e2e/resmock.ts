import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';
const OUT = '/tmp/mock';
const { url, close } = await serve();
const { browser, page, errors } = await phone();
const shot = (n: string) => page.screenshot({ path: path.join(OUT, `${n}.png`) });
const top = () => page.evaluate(() => (window as any).__rpg.world.ui.top as string | undefined);
const key = async (k: string, ms = 250) => { await page.keyboard.press(k); await sleep(ms); };
try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await page.evaluate(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2); await sleep(500);
  await key('z', 800); await key('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  await sleep(1500);
  for (let i = 0; i < 30 && (await top()); i++) await key('z');
  await page.evaluate(() => {
    (window as any).__noEnc = true;
    const r = (window as any).__rpg; const st = r.world.ctx().st;
    st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => r.newHero(id, 21));
    for (const s of ['shard1', 'shard2', 'shard3']) st.inv[s] = 1;
    st.party[0].attuned = { id: 'shard1', sp: 540 };
    st.party[1].attuned = { id: 'shard3', sp: 530 };
    st.party[3].attuned = { id: 'shard2', sp: 560 };
  });
  await key('m', 600);
  const { x, n } = await page.evaluate(() => ({ x: (window as any).__rpg.world.ui.panelX as number, n: (window as any).__rpg.world.ctx().st.party.length as number }));
  await tapGame(page, x + 30, 34 + n * 30 + 14 + 6 + 4 * 16 + 8); await sleep(600); // Shards (Quick Heal row is unlocked)
  await shot('r1-list');
  await key('z', 500); // Ember
  await shot('r2-ember-kael');
  await key('z', 500); // Attune to...
  await shot('r3-pick-kael');
  await key('ArrowDown', 300); await shot('r4-pick-lyra');
  await key('ArrowDown', 300); await shot('r5-pick-tobin');
  await key('x', 400); await key('x', 400);
  await key('ArrowDown', 300); await key('ArrowDown', 300); await key('z', 500); // Dusk
  await shot('r6-dusk-lyra');
  if (errors.length) console.log('errors', errors);
} catch (e) { console.error(e); } finally { await browser.close(); close(); }
