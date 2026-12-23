/**
 * Chapter 10 in a phone-sized Chromium, opened with the test flag: closed without it, the vigil, every new map, the
 * dreams, every boss, the towns lighting their lamps, the morning and the credits. Fails on any page error.
 * Usage: npm run build && npx tsx e2e/chapter10.ts [--shots] [--part=hollow|dreams|ending] (all three by default;
 * the parts don't depend on each other, so they can run side by side)
 */
import fs from 'node:fs';
import path from 'node:path';
import { phone, serve, sleep, tapGame } from './lib.ts';

const SHOTS = process.argv.includes('--shots') ? path.join(import.meta.dirname, 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const PART = process.argv.find((a) => a.startsWith('--part='))?.slice(7);
const part = (p: string) => !PART || PART === p;

const { url, close } = await serve();
const { browser, page, errors } = await phone();
const shot = async (name: string) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
const fail = (m: string) => {
  console.error('FAIL:', m);
  process.exitCode = 1;
};
const ok = (cond: boolean, good: string, bad: string) => (cond ? console.log('ok:', good) : fail(bad));
const ev = <T>(f: () => T) => page.evaluate(f);
const st = () => ev(() => { const s = (window as any).__rpg.world.ctx().st; return { flags: s.flags as string[], map: s.map as string, party: s.party.map((h: any) => h.id) as string[] }; });
const key = async (k: string, ms = 260) => {
  await page.keyboard.press(k);
  await sleep(ms);
};
const warp = async (m: string, x: number, y: number, dir = 'down') => {
  await page.evaluate(([m, x, y, d]) => void (window as any).__rpg.world.warp(m, x, y, d), [m, x, y, dir] as const);
  await sleep(1100);
};
const idle = () => ev(() => { const r = (window as any).__rpg; return r.game.scene.isActive('world') && !r.game.scene.isActive('battle') && !r.world.busy && !r.world.ui.busy && !r.world.moving && !r.world.path.length; });
/** press z through dialogue; in a battle, keep choosing the first command (Attack) on the first target */
const settle = async (max = 400) => {
  for (let i = 0; i < max; i++) {
    if (await idle()) return true;
    await key('z', 200);
  }
  return false;
};
const run = async (id: string, max = 400) => {
  await page.evaluate((id) => void (window as any).__rpg.world.runScript(id), id);
  await settle(max);
};
/** wait for the party's turn, or the end of the fight */
const choosing = () => ev(() => { const sc = (window as any).__rpg.game.scene.getScene('battle'); return sc?.ui?.top === 'choose' && sc.activeHero >= 0; });
const inBattle = () => ev(() => (window as any).__rpg.game.scene.isActive('battle'));
const heal = () => ev(() => { for (const h of (window as any).__rpg.battle.b.heroes) if (h.hp > 0) h.hp = h.mhp; });
/** one round of everyone defending; `watch` runs all through it. Ends when the party chooses again */
const defendRound = async (watch?: () => Promise<void>) => {
  await heal();
  const round = () => ev(() => (window as any).__rpg.battle.b.round as number);
  const from = await round();
  for (let i = 0; i < 400; i++) {
    if (await choosing()) {
      if ((await round()) !== from) return;
      for (let k = 0; k < 3; k++) await key('ArrowDown', 100);
      await key('z', 250);
    } else await sleep(120);
    await watch?.();
  }
  fail('a round never ended');
};
const troop = () => ev(() => (window as any).__rpg.battle.b.enemies[0].enemy.id as string);
/** press on through the story until a fight against this foe is on, and the party can choose */
const until = async (foe: string) => {
  for (let i = 0; i < 400; i++) {
    if ((await inBattle()) && (await troop()) === foe) break;
    await key('z', 220);
  }
  ok((await inBattle()) && (await troop()) === foe, `the fight with ${foe} starts`, `no fight with ${foe}`);
  for (let i = 0; i < 200 && !(await choosing()); i++) await sleep(150);
};
const soften = () => ev(() => { for (const e of (window as any).__rpg.battle.b.enemies) e.hp = Math.min(e.hp, 60); });
const boss = async (script: string, foe: string, name: string, during?: () => Promise<void>) => {
  await ev(() => { const r = (window as any).__rpg; r.healAll(r.world.ctx().st); });
  await page.evaluate((id) => void (window as any).__rpg.world.runScript(id), script);
  await until(foe);
  await shot(name);
  await during?.();
  await soften();
  await settle(1500);
};
/** defend until the foe has a hero inside it, and check what the player sees */
const swallowed = async (name: string) => {
  for (let i = 0; i < 5 && !(await ev(() => (window as any).__rpg.battle.b.heroes.some((h: any) => h.inside))); i++) await defendRound();
  const seen = await ev(() => { const r = (window as any).__rpg; const h = r.battle.b.heroes.findIndex((x: any) => x.inside); return { h, active: r.game.scene.getScene('battle').activeHero as number }; });
  await shot(name);
  ok(seen.h >= 0 && seen.active !== seen.h, 'a hero is swallowed, and is not asked for a command', JSON.stringify(seen));
};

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
  // the party at the end of chapter 9
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('met_elder', 'beat_mossback', 'shard1', 'pass_open', 'vex_joined', 'chapter2_done', 'chapter3_done', 'dusk_taken', 'chapter4_done', 'ch5_start', 'long_night', 'shards_taken', 'beat_sable', 'chapter5_done', 'ch6_start', 'chapter6_done', 'chapter7_done', 'reforged', 'ch8_start', 'chapter8_done', 'beat_morvane', 'morvane_home', 'chapter9_done', 'corin_home', 'grotto_reward', 'heart_vex', 'glass_reward', 'cm_lamps', 'cm_bell', 'wick_reward', 'freed_prisoners', 'tut_tide', 'tut_attune', 'tut_campfire', 'tut_bounty');
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 45));
    const gear: Record<string, [string, string]> = { kael: ['vigilblade', 'vigilplate'], lyra: ['lampstaff', 'vigilrobe'], tobin: ['watchmace', 'vigilrobe'], vex: ['thresholdknife', 'vigilcoat'] };
    for (const h of s.party) h.equip = { weapon: gear[h.id][0], armor: gear[h.id][1], accessory: 'brindlecharm' };
    s.gold = 100000;
    r.healAll(s);
  });

  if (part('hollow')) {
    // a save already past chapter 9's ending: Sable, in the blue tent at Lastlight, offers a ride home
    await warp('ll_command', 5, 4, 'up');
    await settle();
    ok((await st()).map === 'll_command' && !(await st()).flags.includes('ch10_start'), 'nothing starts by itself', 'chapter 10 began on its own');
    await key('z', 700);
    await sleep(800);
    await settle();
    await sleep(800);
    await settle();
    ok((await st()).map === 'brindle_vigil', 'the party comes home to Brindle', `on ${(await st()).map}`);
    await shot('c10-01-vigil');
    await run('vgMaren');
    await sleep(1200);
    await settle();
    await warp('brindle_vigil', 15, 13, 'down');
    await shot('c10-02-well-open');
    await warp('vg_inn', 7, 6, 'right');
    await run('vgSupper');
    await warp('vg_shop', 6, 5, 'right');
    await run('vgOil');
    const s1 = await st();
    ok(s1.flags.includes('vg_supper') && s1.flags.includes('vg_oil'), 'the supper and the road lamps are paid for', 'gold sinks missing');
    await warp('brindle_vigil', 15, 15, 'up');
    await run('oldWell');
    await sleep(1200);
    await settle();
    ok((await st()).map === 'hollow1', 'down the well', `on ${(await st()).map}`);
    await shot('c10-03-well-stair');

    await ev(() => void (window as any).__rpg.world.ctx().st.flags.push('bounty:gulpjaw', 'bounty:tallyman', 'bounty:unlitrider'));
    await warp('hollow1', 21, 6, 'right');
    await shot('c10-04-gulpjaw-map');
    await boss('huntGulpjaw', 'gulpjaw', 'c10-05-gulpjaw', () => swallowed('c10-06-gulpjaw-swallows'));
    // Tam's sister: the village under the village, and the one house in it with a door
    await run('vigil:tam');
    await warp('oldbrindle', 12, 19, 'up');
    await settle();
    await shot('c10-33-old-brindle');
    await warp('oldbrindle', 7, 6, 'up');
    await shot('c10-34-one-door');
    await warp('oldhall', 8, 13, 'up');
    await shot('c10-35-old-hall');
    await boss('goodNeighbour', 'goodneighbour', 'c10-36-good-neighbour', async () => {
      await ev(() => { for (const h of (window as any).__rpg.battle.b.heroes) h.status.defUp = 4; });
      await defendRound();
      const worn = await ev(() => { const b = (window as any).__rpg.battle.b; return { foe: b.enemies[0].status.defUp as number, hero: b.heroes.some((h: any) => h.status.defUp) }; });
      ok(worn.foe > 0 && !worn.hero, 'the Ward changes hands', JSON.stringify(worn));
      await shot('c10-37-borrowed');
    });
    await run('pimFound');
    await run('vigil:tam');
    ok((await st()).flags.includes('pim_reward'), 'Pim is home', 'the side quest does not finish');
    await warp('hollow2', 15, 18, 'up');
    await settle();
    await shot('c10-07-ribs');
    await boss('huntTallyman', 'tallyman', 'c10-08-tallyman');
    await run('ribsLeverA');
    await run('ribsLeverB');
    await warp('hollow2', 15, 11, 'up');
    await shot('c10-09-eyes-map');
    await boss('thousandEyed', 'thousandeyed', 'c10-10-thousandeyed', async () => {
      await defendRound();
      await shot('c10-11-eyes-open');
    });
  }
  await ev(() => { const f = (window as any).__rpg.world.ctx().st.flags as string[]; for (const x of ['ch10_open', 'ch10_start', 'vigil_seen', 'oldwell_open', 'vg_oil', 'bounty:unlitrider']) if (!f.includes(x)) f.push(x); });

  if (part('dreams')) {
    await warp('hollow3', 14, 15, 'up');
    await settle();
    await shot('c10-12-dreaming');
    for (const h of ['kael', 'lyra', 'tobin', 'vex']) {
      await warp(`dream_${h}`, 5, 4, 'up');
      await shot(`c10-13-dream-${h}`);
      // the first answer is right for Kael and Vex; the others have to fight their way out
      await page.evaluate((id) => void (window as any).__rpg.world.runScript(id), `dream:${h}`);
      for (let i = 0; i < 400 && !(await idle()); i++) {
        if (await inBattle()) await soften();
        await key('z', 200);
      }
      ok((await st()).flags.includes(`woke_${h}`), `${h} wakes up`, `${h} is still dreaming`);
    }
    ok((await st()).flags.includes('all_awake'), 'the gate opens once all four are awake', 'gate shut');
    await warp('hollow3', 14, 11, 'up');
    await shot('c10-14-dream-gate');
    await boss('kindDream', 'kinddream', 'c10-15-kinddream');
    // the Lungs: a gill turns the breath, and the skins really open and shut
    await warp('lungs', 4, 16, 'up');
    await settle();
    await shot('c10-38-lungs');
    await warp('lungs', 19, 13, 'up');
    const skin = () => ev(() => { const c = (window as any).__rpg.world.cells; return { out: c[13][12].solid as boolean, in: c[13][21].solid as boolean }; });
    const a = await skin();
    await shot('c10-39-breath-out');
    await key('z', 400);
    await settle();
    const b = await skin();
    await shot('c10-40-breath-in');
    ok(!a.out && a.in && b.out && !b.in, 'the breath turns, and the skins with it', JSON.stringify([a, b]));
    await warp('hollow4', 14, 7, 'up');
    await settle();
    await shot('c10-16-heart-road');
    await boss('huntRider', 'unlitrider', 'c10-17-rider');
    await warp('first_hall', 11, 12, 'up');
    await settle();
    await shot('c10-18-first-hall');
    await boss('firstFour', 'firstwitch', 'c10-19-first-four');
  }

  if (part('ending')) {
    await warp('hollow5', 10, 13, 'up');
    await settle();
    await shot('c10-20-cradle');

    // the last battle: the Wyrm twice, a swallowed hero, and the towns' lamps
    await page.evaluate(() => void (window as any).__rpg.world.runScript('theWyrm'));
    await until('umbralwyrm');
    await shot('c10-21-wyrm');
    await soften();
    await until('wyrmunbound');
    await shot('c10-22-unbound');
    const start = await ev(() => (window as any).__rpg.battle.b.lights.length as number);
    // five always, three for what this party did, and the old well if Pim was brought home on the way here
    const due = (await st()).flags.includes('pim_reward') ? 9 : 8;
    ok(start === due, `${due} towns are waiting to light their lamps`, `${start} towns`);
    let lamps = 0;
    await defendRound();
    await defendRound(async () => {
      const left = await ev(() => (window as any).__rpg.battle.b.lights.length as number);
      if (left < start && lamps++ < 40 && lamps % 5 === 0) await shot(`c10-23-lamps-${String(lamps).padStart(2, '0')}`);
    });
    ok(lamps > 0, 'a town lights its lamps', 'no lamps');
    await swallowed('c10-24-swallowed');
    for (let i = 0; i < 4; i++) await defendRound();
    await shot('c10-25-many-lamps');
    await heal();
    await soften();
    for (let i = 0; i < 600 && (await st()).map !== 'brindle_dawn'; i++) await key('z', 220);
    await sleep(1500);
    await shot('c10-26-dawn-comes');
    await settle();
    ok((await st()).map === 'brindle_dawn', 'morning in Brindle', `on ${(await st()).map}`);
    await shot('c10-27-dawn');

    // the credits, and play goes on after them
    await page.evaluate(() => void (window as any).__rpg.world.runScript('dawnMaren'));
    const rolling = () => ev(() => (window as any).__rpg.game.scene.isActive('credits') as boolean);
    for (let i = 0; i < 60 && !(await rolling()); i++) await key('z', 300);
    ok(await rolling(), 'the credits roll', 'no credits');
    await sleep(3500);
    await shot('c10-28-credits');
    await sleep(9000);
    await shot('c10-29-credits');
    await page.mouse.move(200, 400);
    await page.mouse.down();
    await sleep(9000);
    await shot('c10-30-credits');
    for (let i = 0; i < 120 && !(await ev(() => (window as any).__rpg.credits.over as boolean)); i++) await sleep(500);
    await sleep(3000);
    await shot('c10-31-the-end');
    await page.mouse.up();
    for (let i = 0; i < 20 && (await rolling()); i++) {
      await tapGame(page, W / 2, H / 2);
      await sleep(700);
    }
    await sleep(1500);
    await settle();
    ok((await st()).map === 'brindle_dawn' && (await idle()), 'the game goes on in the morning', `stuck on ${(await st()).map}`);
    await shot('c10-32-after');
    await warp('wyn', 12, 9, 'up');
    await shot('c10-41-morning-elsewhere');
  }
} finally {
  if (errors.length) fail(`page errors:\n${errors.join('\n')}`);
  await browser.close();
  await close();
}
