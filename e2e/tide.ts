/**
 * The Dawn Tide and Shard Attunement in a phone-sized Chromium: re-attune a shard from the field menu,
 * then open a battle at Dawn, use Kael's Shard Art (Sunburst) and check that it spends the Tide.
 * Fails on any page error. Usage: npm run build && npx tsx e2e/tide.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame, tapRow } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const { url, close } = await serve();
const { browser, page, errors } = await phone();
const shot = async (name: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};
const ev = <T>(f: () => T) => page.evaluate(f);
const key = async (k: string, ms = 250) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
const attuned = () => ev(() => ((window as any).__rpg.world.ctx().st.party as any[]).map((h) => `${h.id}:${h.attuned?.id ?? '-'}:${h.attuned?.sp ?? 0}`).join(' '));
const settle = async (max = 200) => {
  for (let i = 0; i < max; i++) {
    const idle = await ev(() => {
      const r = (window as any).__rpg;
      return r.game.scene.isActive('world') && !r.game.scene.isActive('battle') && !r.world.busy && !r.world.ui.busy;
    });
    if (idle) return true;
    await key('z', 220);
  }
  return false;
};

try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await ev(() => {
    const g = (window as any).__rpg.game;
    return [g.scale.gameSize.width, g.scale.gameSize.height];
  });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await key('z', 800); // New Game
  await key('z'); // skip the prologue
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  await settle();
  await ev(() => {
    const r = (window as any).__rpg;
    const st = r.world.ctx().st;
    (window as any).__noEnc = true;
    st.flags.push('met_elder', 'beat_mossback', 'shard1', 'pass_open', 'tut_tide', 'tut_attune');
    st.inv.shard1 = 1;
    st.party.length = 0;
    st.party.push(r.newHero('kael', 11), r.newHero('lyra', 11));
    st.party[0].attuned = { id: 'shard1', sp: 474 };
    r.world.ctx().refresh();
  });

  // field menu > Shards > Ember Shard > Attune to... > Lyra
  await key('x', 500);
  await tapRow(page, 'Shards');
  await sleep(400);
  await key('z', 400); // Ember Shard
  await shot('tide-01-shard-card');
  await key('z', 400); // Attune to...
  await key('ArrowDown', 200);
  await key('z', 600); // Lyra
  const moved = await attuned();
  if (!moved.includes('lyra:shard1:474') || !moved.includes('kael:-')) fail(`re-attune to Lyra: ${moved}`);
  else console.log('ok: the Ember Shard moved to Lyra with its Shard Points');
  await key('z', 400); // Attune to... (opens on its holder)
  await key('ArrowUp', 200);
  await key('z', 600); // Kael
  const back = await attuned();
  if (!back.includes('kael:shard1:474')) fail(`re-attune to Kael: ${back}`);
  for (let i = 0; i < 10 && (await ev(() => !!(window as any).__rpg.world.ui.busy)); i++) await key('x', 300);
  await settle();

  // a battle that opens at Dawn: Sunburst is usable and spends the Tide
  await ev(() => void (window as any).__rpg.world.battle('c6', { tide: 60 }));
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 5000 });
  await sleep(1800);
  await shot('tide-02-dawn');
  await key('ArrowDown', 150);
  await key('z', 400); // Skill
  let found = false;
  for (let i = 0; i < 12 && !found; i++) {
    const m = await ev(() => (window as any).__rpg.game.scene.getScene('battle').infoT.text as string);
    if (m.includes('Shard Art: huge fire')) found = true;
    else await key('ArrowDown', 150);
  }
  if (!found) fail('Sunburst is not in Kael\'s skill list');
  await shot('tide-03-shard-art');
  await key('z', 400); // Sunburst (all foes, no target)
  await key('z', 300);
  await key('z', 300); // Lyra attacks
  await sleep(1500);
  await shot('tide-04-sunburst');
  await page.waitForFunction(() => (window as any).__rpg.battle?.b?.round >= 1 || !(window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 15000 });
  const tide = await ev(() => (window as any).__rpg.battle.b.tide as number);
  if (tide >= 50) fail(`Sunburst did not spend the Tide (tide ${tide})`);
  else console.log(`ok: Sunburst fired at Dawn and spent the Tide (now ${tide})`);
  if (!(await settle(100))) fail('the fight never ended');
  if (await ev(() => (window as any).__rpg.game.scene.isActive('gameover'))) fail('the party lost');
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
