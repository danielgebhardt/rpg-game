/**
 * Chapter 4 in a phone-sized Chromium: Marra's mine key, Hollow Mine's entrance, a campfire talk
 * that teaches a Dawn Art (used in a battle), the three levers in order, Rockworm, Ser Grimmald and
 * the Dusk Shard, out onto the Duskmoor, Greyfen and the Reeve, a Greyfen bounty, Vex's cove and
 * Captain Merrow, and Morvane at the gate (a battle that is meant to be lost). Fails on any page error.
 * Usage: npm run build && npx tsx e2e/chapter4.ts [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const { url, close } = await serve();
const { browser, page, errors } = await phone();
const shot = async (name: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};
const ok = (cond: boolean, good: string, bad: string) => (cond ? console.log('ok:', good) : fail(bad));
const ev = <T>(f: () => T) => page.evaluate(f);
const st = () => ev(() => { const s = (window as any).__rpg.world.ctx().st; return { flags: s.flags as string[], map: s.map as string, x: s.x as number, y: s.y as number, sailing: !!s.sailing, ship: s.ship, inv: s.inv as Record<string, number>, gold: s.gold as number }; });
const key = async (k: string, ms = 260) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
const warp = async (m: string, x: number, y: number, dir = 'down') => {
  await page.evaluate(([m, x, y, d]) => (window as any).__rpg.world.warp(m, x, y, d), [m, x, y, dir] as const);
  await sleep(1100);
};
/** tap a map tile through the scene's own tap handler (walk there, or talk if it's next to us) */
const tap = async (x: number, y: number) => {
  await page.evaluate(([x, y]) => (window as any).__rpg.world.tapAt(x * 16 + 8, y * 16 + 8), [x, y]);
};
const idle = () => ev(() => { const r = (window as any).__rpg; return r.game.scene.isActive('world') && !r.game.scene.isActive('battle') && !r.world.busy && !r.world.ui.busy && !r.world.moving && !r.world.path.length; });
const waitIdle = async (ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await idle()) return true; await sleep(150); } return false; };
const settle = async (max = 200) => {
  for (let i = 0; i < max; i++) {
    if (await idle()) return true;
    await key('z', 220);
  }
  return false;
};
/** press z through dialogue until a menu is open */
const toMenu = async (max = 30) => {
  for (let i = 0; i < max; i++) {
    if ((await ev(() => (window as any).__rpg.world.ui.top)) === 'choose') return true;
    await key('z', 300);
  }
  return false;
};
const at = async (x: number, y: number) => { const s = await st(); return s.x === x && s.y === y; };
const has = async (f: string) => (await st()).flags.includes(f);


const inBattle = () => ev(() => (window as any).__rpg.game.scene.isActive('battle'));
const waitBattle = async (ms = 20000) => page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('battle'), null, { timeout: ms }).catch(() => {});
const waitMap = async (m: string, ms = 15000) => page.waitForFunction((m) => (window as any).__rpg.world.ctx().st.map === m, m, { timeout: ms }).catch(() => {});
/** press through story dialogue until the battle opens, then (this checks flow, not balance) leave every foe on 1 HP */
const bossFight = async (side: 'enemies' | 'heroes' = 'enemies') => {
  for (let i = 0; i < 80 && !(await inBattle()); i++) await key('z', 300);
  await sleep(1500);
  await page.evaluate((side) => { for (const u of (window as any).__rpg.battle.b[side]) if (u.hp > 0) u.hp = 1; }, side);
};
/** answer a yes/no question with Yes */
const yes = async () => { await toMenu(); await key('z', 600); };

try {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__rpg?.game?.scene.isActive('title'), null, { timeout: 15000 });
  const [W, H] = await ev(() => { const g = (window as any).__rpg.game; return [g.scale.gameSize.width, g.scale.gameSize.height]; });
  await tapGame(page, W / 2, H / 2);
  await sleep(500);
  await key('z', 800);
  await key('z');
  await page.waitForFunction(() => (window as any).__rpg.game.scene.isActive('world'), null, { timeout: 10000 });
  await settle();
  // the party at the end of chapter 3 (strong: this checks the story flow; tests/chapter4.test.ts checks balance)
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('met_elder', 'beat_mossback', 'shard1', 'pass_open', 'met_odile', 'bridge_fixed', 'vex_joined', 'beat_stormwing', 'shard2', 'chapter2_done',
      'ship_ready', 'cinder_met', 'met_marra', 'sluice_a', 'sluice_b', 'beat_pyreclaw', 'keeperseal', 'chapter3_done', 'tut_tide', 'tut_attune', 'tut_bounty');
    s.inv.shard1 = 1;
    s.inv.shard2 = 1;
    s.inv.tonic = 5;
    s.ship = { x: 29, y: 26 };
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 34));
    s.party[0].attuned = { id: 'shard1', sp: 1200 };
    s.party[3].attuned = { id: 'shard2', sp: 700 };
  });

  // Marra hands over the mine key
  await warp('cinder_hall', 5, 4, 'up');
  await ev(() => void (window as any).__rpg.world.runScript('marra'));
  await settle();
  const k = await st();
  ok(k.flags.includes('mine_key') && k.inv.minekey === 1, 'Marra gave us the key to Hollow Mine', `no key: ${k.flags.join(',')}`);

  // the mine mouth under the black glass ridge
  await warp('world', 44, 32, 'up');
  await shot('c4-01-mine-mouth');
  await tap(44, 31);
  await waitMap('mine1');
  ok((await st()).map === 'mine1', 'the key opened Hollow Mine', `still in ${(await st()).map}`);
  await sleep(1200);
  await tap(10, 16);
  await sleep(600);
  await settle();
  ok(await has('mine_entered'), 'walked into the mine', 'no entry scene');
  await shot('c4-02-mine1');

  // a campfire: Kael and Lyra's talk teaches Dawnbreaker
  await warp('mine1', 5, 15, 'up');
  await tap(5, 14);
  await toMenu(); // past the campfire tutorial
  await shot('c4-03-campfire');
  await key('z', 500); // first talk (Kael & Lyra)
  await toMenu(60); // the whole talk, back to the campfire menu
  // Rest: hurt and knock out a hero first, then pick Rest (third from the bottom)
  await ev(() => {
    const p = (window as any).__rpg.world.ctx().st.party;
    p[0].hp = 0;
    p[1].hp = 3;
    p[1].mp = 0;
  });
  await key('ArrowUp', 150); // wraps to Leave
  await key('ArrowUp', 150); // Save
  await key('ArrowUp', 150); // Rest
  await key('z', 500);
  await sleep(2200);
  await shot('c4-03b-campfire-rest');
  await toMenu(10);
  const rested = await ev(() => {
    const w = (window as any).__rpg;
    return w.world.ctx().st.party.every((h: any) => h.hp > 0 && h.mp > 0);
  });
  ok(rested, 'Rest at the campfire restored the party, the fallen hero too', 'party not restored');
  await key('x', 500);
  await settle();
  ok(await has('bond:kael-lyra:1'), 'Kael and Lyra talked at the campfire', 'no bond');

  // Dawnbreaker in a real battle: Kael uses it at Dawn, Lyra's turn goes to the assist
  await ev(() => void (window as any).__rpg.world.battle('h3', undefined, 90));
  await waitBattle();
  await sleep(1800);
  const mp0 = await ev(() => (window as any).__rpg.battle.b.heroes.slice(0, 2).map((u: any) => u.mp) as number[]);
  await key('ArrowDown', 150);
  await key('z', 400); // Skill
  let found = false;
  for (let i = 0; i < 14 && !found; i++) {
    const m = await ev(() => (window as any).__rpg.game.scene.getScene('battle').msgT.text as string);
    if (m.includes('Dawn Art (Kael + Lyra)')) found = true;
    else await key('ArrowDown', 150);
  }
  ok(found, 'Dawnbreaker is in Kael\'s skill list', 'Dawnbreaker is not in Kael\'s skill list');
  await shot('c4-04-dawn-art-menu');
  await key('z', 400); // Dawnbreaker (all foes, no target); Lyra is skipped as the partner
  await key('z', 300); // Tobin attacks
  await key('z', 300);
  await key('z', 300); // Vex attacks
  await key('z', 300);
  await sleep(1200);
  await shot('c4-05-dawnbreaker');
  await page.waitForFunction(() => (window as any).__rpg.battle?.b?.round >= 1 || !(window as any).__rpg.game.scene.isActive('battle'), null, { timeout: 15000 });
  const mp1 = await ev(() => (window as any).__rpg.battle.b.heroes.slice(0, 2).map((u: any) => u.mp) as number[]);
  ok(mp1[0] < mp0[0] && mp1[1] < mp0[1], `Kael and Lyra both paid for Dawnbreaker (MP ${mp0} > ${mp1})`, `MP ${mp0} > ${mp1}`);
  await settle(400);
  ok(!(await inBattle()), 'the battle ended', 'battle did not end');

  // levers in order, Rockworm, down to the Whispering Deep
  await warp('mine2', 2, 12, 'right');
  await tap(3, 12);
  await yes();
  await settle();
  await warp('mine2', 22, 3, 'right');
  await tap(23, 3);
  await yes();
  await settle();
  await warp('mine2', 21, 16, 'right');
  await tap(22, 16);
  await yes();
  await settle();
  ok((await has('mine_lever_a')) && (await has('mine_lever_b')) && (await has('mine_lever_c')), 'pulled all three levers', 'levers not pulled');
  await shot('c4-06-levers');
  await warp('mine2', 8, 16, 'left');
  await tap(6, 16);
  await bossFight();
  await shot('c4-07-rockworm');
  await settle(1500);
  ok(await has('beat_rockworm'), 'Rockworm was beaten', 'Rockworm not beaten');
  await tap(2, 14);
  await waitMap('mine3');
  ok((await st()).map === 'mine3', 'through the portcullis and down', `still in ${(await st()).map}`);
  await sleep(1200);
  await shot('c4-08-mine3');

  // Ser Grimmald and the Dusk Shard
  await ev(() => { const r = (window as any).__rpg; r.healAll(r.world.ctx().st); });
  await warp('mine4', 10, 5, 'up');
  await tap(10, 3);
  await bossFight();
  await shot('c4-09-grimmald');
  await settle(1500);
  ok(await has('beat_grimmald'), 'Ser Grimmald was beaten', 'Grimmald not beaten');
  // the attunement choice: settle() keeps pressing z, which picks the first offer
  await settle();
  const g = await st();
  ok(g.flags.includes('dusk_found') && g.inv.shard3 === 1, 'found the Dusk Shard', `no shard: ${JSON.stringify(g.inv)}`);
  const att = await ev(() => (window as any).__rpg.world.ctx().st.party.map((h: any) => h.attuned?.id ?? '-'));
  ok((att as string[]).includes('shard3'), `the Dusk Shard is attuned (${att})`, `nobody attuned shard3: ${att}`);

  // out onto the Duskmoor and Greyfen
  await warp('world', 57, 29, 'up');
  await shot('c4-10-duskmoor');
  await tap(57, 27);
  await waitMap('greyfen');
  await sleep(1200);
  await tap(12, 16);
  await sleep(600);
  await settle();
  ok(await has('met_greyfen'), 'Fenwatch Tam met us at Greyfen', 'no arrival scene');
  await shot('c4-11-greyfen');
  await warp('greyfen_hall', 5, 5, 'up');
  await tap(5, 3);
  await sleep(800);
  await settle();
  ok(await has('met_reeve'), 'the Reeve told us about Duskhold', 'no reeve');
  await warp('greyfen_house', 5, 5, 'up');
  await tap(5, 3);
  await sleep(800);
  await settle();
  const m = await st();
  ok(m.flags.includes('maud_told') && m.inv.aldriclocket === 1, 'Widow Maud gave Kael his father\'s locket', `maud: ${JSON.stringify(m.inv)}`);
  await shot('c4-12-maud');

  // Vex's debt: the Gull agent, the cove and Captain Merrow
  await warp('greyfen', 20, 8, 'up');
  await tap(20, 7);
  await sleep(800);
  await settle();
  ok(await has('cove_quest'), 'the Gull agent came for Vex', 'no cove quest');
  await warp('cove3', 10, 9, 'up');
  await ev(() => { const r = (window as any).__rpg; r.healAll(r.world.ctx().st); });
  await tap(10, 8);
  await bossFight();
  await shot('c4-13-merrow');
  await settle(1500);
  const v = await st();
  ok(v.flags.includes('beat_merrow') && v.flags.includes('vex_debt_paid'), 'Merrow beaten, Vex\'s debt is paid', `cove: ${v.flags.filter((f) => f.includes('merrow') || f.includes('vex'))}`);

  // Morvane at the gate: a battle the party is meant to lose
  await warp('world', 40, 29, 'up');
  await tap(40, 28);
  await bossFight('heroes');
  await shot('c4-14-morvane');
  await settle(2500);
  const e = await st();
  ok(e.flags.includes('dusk_taken') && e.flags.includes('chapter4_done') && e.flags.includes('duskroad_open'), 'Morvane took the Dusk Shard; chapter 4 ends', `end: ${e.flags.slice(-8)}`);
  ok(e.map === 'greyfen_inn' && !(e.inv.shard3 > 0), 'the party woke in the Greyfen inn, without the shard', `at ${e.map} shard3=${e.inv.shard3}`);
  ok(await ev(() => !(window as any).__rpg.game.scene.isActive('gameover')), 'no game over after the story loss', 'game over shown');
  await shot('c4-15-inn');
  if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
