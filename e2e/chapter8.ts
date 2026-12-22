/**
 * Chapter 8 in a phone-sized Chromium, opened with the test flag: the truce and the coach, every new map, the
 * candle and clock puzzles, every boss, and the ending. Fails on any page error.
 * Usage: npm run build && npx tsx e2e/chapter8.ts [--shots]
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
const command = async () => {
  for (let i = 0; i < 200; i++) {
    if (await ev(() => { const sc = (window as any).__rpg.game.scene.getScene('battle'); return sc?.ui?.top === 'choose' && sc.activeHero >= 0; })) return;
    await sleep(150);
  }
};
/** one round of everyone defending, up to the next time the party chooses */
const defendRound = async () => {
  await ev(() => { for (const h of (window as any).__rpg.battle.b.heroes) h.hp = h.mhp; });
  for (let h = 0; h < 4; h++) {
    await command();
    for (let k = 0; k < 3; k++) await key('ArrowDown', 120);
    await key('z', 350);
  }
  await command();
};
const look = () => ev(() => { const v = (window as any).__rpg.game.scene.getScene('battle').enemyViews[0]; return { key: v.spr.texture.key as string, learned: v.learned as string | undefined, aura: !!v.aura, tint: v.aura?.tintTopLeft as number }; });
/** the book's pages change colour with its weak spot */
const codexTurns = async () => {
  const seen = new Set([(await look()).key]);
  for (let i = 0; i < 3 && seen.size < 2; i++) { await defendRound(); seen.add((await look()).key); }
  await shot('c8-codex-turned');
  ok(seen.size > 1, 'the Codex changes colour with its page', `the Codex stayed ${[...seen]}`);
};
/** the Shadow glows with the element it has learned to resist */
const shadowLearns = async () => {
  ok(!(await look()).aura, 'the Shadow starts with nothing learned', 'an aura before any lesson');
  for (const el of ['fire', 'ice']) {
    await page.evaluate((el) => { (window as any).__rpg.battle.b.enemies[0].m.taken = { [el]: 50 }; }, el);
    await defendRound();
    await shot(`c8-shadow-${el}`);
    const l = await look();
    ok(l.aura && l.learned === el, `the Shadow is wrapped in ${el}`, JSON.stringify(l));
  }
};
/** start a boss script, screenshot the fight, then soften the boss (the e2e party only attacks) and win */
const boss = async (script: string, name: string, during?: () => Promise<void>) => {
  await ev(() => { const r = (window as any).__rpg; r.healAll(r.world.ctx().st); });
  await page.evaluate((id) => void (window as any).__rpg.world.runScript(id), script);
  for (let i = 0; i < 60 && !(await ev(() => (window as any).__rpg.game.scene.isActive('battle'))); i++) await key('z', 300);
  await sleep(2000);
  await shot(name);
  ok(await ev(() => (window as any).__rpg.game.scene.isActive('battle')), `${script}: the fight starts`, `${script}: no battle`);
  await during?.();
  await ev(() => { for (const e of (window as any).__rpg.battle.b.enemies) e.hp = Math.min(e.hp, 60); });
  await settle(1500);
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
  // the party at the end of chapter 7 (strong, so story fights end fast)
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('met_elder', 'pass_open', 'vex_joined', 'chapter2_done', 'chapter3_done', 'dusk_taken', 'chapter4_done', 'ch5_start', 'long_night', 'shards_taken', 'beat_sable', 'chapter5_done', 'ch6_start', 'chapter6_done', 'chapter7_done', 'cullet_met', 'met_ansa', 'flame_taken', 'reforged', 'tut_tide', 'tut_attune', 'tut_campfire', 'tut_bounty');
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 40));
    const gear: Record<string, [string, string]> = { kael: ['valeblade', 'stewardplate'], lyra: ['tallowstaff', 'vesperrobe'], tobin: ['bellmace', 'vesperrobe'], vex: ['wickknife', 'ridingleather'] };
    for (const h of s.party) h.equip = { weapon: gear[h.id][0], armor: gear[h.id][1], accessory: 'candlecharm' };
    r.healAll(s);
  });

  // Ansa asks if the party is ready to leave the island; yes starts the chapter
  await run('ansa');
  ok((await st()).map === 'vesper_vale', 'Sable\'s coach brings the party to the Vesper Vale', `on ${(await st()).map}`);
  await shot('c8-01-vale');
  await warp('candlemere', 1, 9, 'right');
  await settle();
  await warp('candlemere', 15, 9, 'up');
  await shot('c8-02-candlemere');
  await warp('cm_hall', 5, 5, 'up');
  await run('ansel');
  // the village restoration: pay for all three stages, and see each one stand
  const purse = await ev(() => { const s = (window as any).__rpg.world.ctx().st; const g = s.gold; s.gold = 100000; return g as number; });
  await warp('candlemere', 17, 7, 'up');
  const tile = (x: number, y: number) => page.evaluate(([x, y]) => (window as any).__rpg.world.cells[y][x].obj as string, [x, y] as const);
  for (const [f, x, y, obj] of [['cm_lamps', 10, 8, 'lamp'], ['cm_forge', 22, 13, 'furnace'], ['cm_bell', 19, 6, 'villagebell']] as const) {
    await run('mason');
    await sleep(1200);
    await settle();
    ok((await st()).flags.includes(f) && (await tile(x, y)) === obj, `${f}: the village shows it`, `${f} missing, tile ${await tile(x, y)}`);
  }
  await shot('c8-04b-candlemere-restored');
  await page.evaluate((g) => { const s = (window as any).__rpg.world.ctx().st; if (s.gold !== 0) console.error('gold left', s.gold); s.gold = g; }, purse);
  await warp('vesper_vale', 18, 3, 'up');
  await run('manorGate');
  ok((await st()).flags.includes('manor_open'), 'the manor gate opens', 'manor gate shut');
  await warp('vesper_vale', 27, 15, 'down');
  await shot('c8-03-keepers-gate');

  for (const [m, x, y, name] of [
    ['manor_grounds', 16, 20, 'c8-04-hedge-garden'],
    ['manor_grounds', 16, 7, 'c8-05-front-door'],
    ['manor_hall', 13, 13, 'c8-06-great-hall'],
    ['manor_gallery', 7, 6, 'c8-07-gallery'],
    ['manor_library', 7, 13, 'c8-08-library'],
    ['family_plot', 13, 9, 'c8-09-family-plot'],
    ['sanctum1', 8, 11, 'c8-10-sanctum'],
    ['sanctum2', 5, 9, 'c8-11-hall-of-oaths'],
    ['glasshouse', 13, 13, 'c8-12-glasshouse'],
    ['keepers1', 12, 12, 'c8-13-keepers-rest'],
    ['keepers2', 5, 6, 'c8-14-keepers-tombs'],
  ] as const) {
    await warp(m, x, y, 'up');
    await settle();
    ok((await st()).map === m, `walked into ${m}`, `not on ${m}`);
    await shot(name);
  }

  // the story, room by room
  await warp('manor_hall', 13, 9, 'up');
  await boss('wray', 'c8-20-wray');
  await warp('manor_gallery', 12, 8, 'right');
  await boss('duet', 'c8-21-duet');
  await warp('manor_upper', 9, 4, 'up');
  await settle();
  // light the wrong candle after the right one: both go out
  await run('candleSun');
  await run('candleRose');
  await sleep(1200);
  await settle();
  ok(!(await st()).flags.includes('candle_sun'), 'a candle out of order puts them all out', 'candles stayed lit');
  for (const [s, x] of [['candleSun', 9], ['candleMoon', 25], ['candleBell', 4], ['candleRose', 20]] as const) {
    // stand under each one and examine it, as a player would
    await warp('manor_upper', x, 4, 'up');
    await settle();
    await key('z', 400);
    await settle();
    ok((await st()).flags.includes(s.replace('candle', 'candle_').toLowerCase()), `${s} lit`, `${s} not lit`);
  }
  await warp('manor_upper', 14, 5, 'up');
  await shot('c8-15-candles');
  ok((await st()).flags.includes('nursery_open'), 'the nursery opens', 'the nursery stayed shut');
  await warp('manor_nursery', 5, 5, 'up');
  await settle();
  await shot('c8-16-nursery');
  await run('nurseryCradle');
  await warp('manor_library', 15, 7, 'up');
  await boss('codex', 'c8-22-codex', codexTurns);
  await warp('manor_library', 8, 4, 'up');
  await run('journal');
  await warp('manor_hall', 10, 3, 'up');
  // the clock: the second choice is ten past four
  await page.evaluate(() => void (window as any).__rpg.world.runScript('hallClock'));
  for (let i = 0; i < 12 && !(await ev(() => (window as any).__rpg.world.ui.modals.at(-1)?.kind === 'choose')); i++) await key('z', 350);
  await key('ArrowDown', 250);
  await shot('c8-17-clock');
  await key('z', 400);
  await settle();
  ok((await st()).flags.includes('clock_set'), 'the clock gives up the key to the family plot', 'clock not set');
  await warp('family_plot', 15, 9, 'up');
  await settle();
  await run('aldricGrave');
  await shot('c8-18-grave');
  await warp('sanctum3', 12, 8, 'up');
  await boss('morvaneShadow', 'c8-23-shadow', shadowLearns);
  const end = (await st()).flags;
  for (const f of ['beat_wray', 'beat_duet', 'lyra_truth', 'beat_codex', 'read_journal', 'aldric_grave', 'beat_shadow', 'chapter8_done']) ok(end.includes(f), f, `missing ${f}`);

  // the optional bosses and the bounties
  await warp('glasshouse', 13, 8, 'up');
  await boss('briarheart', 'c8-24-briarheart');
  await warp('keepers3', 11, 8, 'up');
  await boss('firstKeeper', 'c8-25-first-keeper');
  await ev(() => (window as any).__rpg.world.ctx().st.flags.push('bounty:gallowscrow', 'bounty:weepingsuit', 'bounty:lanternthief'));
  await warp('vesper_vale', 30, 16, 'right');
  await boss('huntCrow', 'c8-26-crow');
  await warp('manor_grounds', 30, 24, 'right');
  await boss('huntSuit', 'c8-27-weeping-suit');
  await warp('vesper_vale', 8, 7, 'left');
  await boss('huntMoth', 'c8-28-lantern-thief');
  const all = (await st()).flags;
  for (const f of ['beat_briarheart', 'beat_firstkeeper', 'bounty_slain:gallowscrow', 'bounty_slain:weepingsuit', 'bounty_slain:lanternthief']) ok(all.includes(f), f, `missing ${f}`);

  ok(errors.length === 0, 'no page errors', `page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
