/**
 * Chapter 9 in a phone-sized Chromium: the coach to Lastlight, every new map, the lamps, the mirrors and the corridor
 * walked for real, every boss with its own rules showing, and the ending. Fails on any page error.
 * Usage: npm run build && npx tsx e2e/chapter9.ts [--shots]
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
const menuUp = () => ev(() => { const r = (window as any).__rpg; return !r.game.scene.isActive('battle') && r.world.ui.modals.at(-1)?.kind === 'choose'; });
const heroStatus = (s: string) => page.evaluate((s) => (window as any).__rpg.battle.b.heroes.some((h: any) => h.status[s]), s);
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
  // the party at the end of chapter 8 (strong, so story fights end fast)
  await ev(() => {
    const r = (window as any).__rpg;
    const s = r.world.ctx().st;
    (window as any).__noEnc = true;
    s.flags.push('met_elder', 'pass_open', 'vex_joined', 'chapter2_done', 'chapter3_done', 'dusk_taken', 'chapter4_done', 'ch5_start', 'long_night', 'shards_taken', 'beat_sable', 'chapter5_done', 'ch6_start', 'chapter6_done', 'chapter7_done', 'ch8_start', 'vale_seen', 'chapter8_done', 'cullet_met', 'met_ansa', 'flame_taken', 'reforged', 'tut_tide', 'tut_attune', 'tut_campfire', 'tut_bounty');
    s.party.length = 0;
    for (const id of ['kael', 'lyra', 'tobin', 'vex']) s.party.push(r.newHero(id, 40));
    const gear: Record<string, [string, string]> = { kael: ['valeblade', 'stewardplate'], lyra: ['tallowstaff', 'vesperrobe'], tobin: ['bellmace', 'vesperrobe'], vex: ['wickknife', 'ridingleather'] };
    for (const h of s.party) h.equip = { weapon: gear[h.id][0], armor: gear[h.id][1], accessory: 'candlecharm' };
    r.healAll(s);
  });

  // Sable's coach, then the camp
  await warp('vesper_vale', 3, 12, 'left');
  await settle();
  await page.evaluate(() => void (window as any).__rpg.world.runScript('valeCoach'));
  for (let i = 0; i < 12 && !(await menuUp()); i++) await key('z', 350);
  await key('ArrowDown', 200);
  await key('ArrowDown', 200);
  await shot('c9-00-coach');
  await key('z', 1500);
  await settle();
  ok((await st()).map === 'lastlight', 'the coach stops at Lastlight', `on ${(await st()).map}`);
  await shot('c9-01-lastlight-road');
  await warp('lastlight', 14, 12, 'up');
  await shot('c9-02-lastlight');
  await warp('lastlight', 5, 7, 'up');
  await shot('c9-02b-command-tent-outside');
  await warp('ll_command', 5, 5, 'up');
  await shot('c9-03-command-tent');
  for (const s of ['llSable', 'llReeve', 'llMarra', 'llAnsel']) await run(s);
  await warp('causeway', 13, 26, 'up');
  await settle();
  await shot('c9-04-causeway');
  // walk up to the gatehouse, unlock it, and walk in
  await warp('causeway', 13, 3, 'up');
  await shot('c9-05-gatehouse');
  const hold = async (k: string, ms: number) => { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); await sleep(350); };
  await hold('ArrowUp', 500);
  await key('z', 400);
  await settle();
  ok((await st()).flags.includes('gatehouse_open'), 'Sable\'s key opens the gatehouse', 'gatehouse shut');
  for (let i = 0; i < 6 && (await st()).map === 'causeway'; i++) await hold('ArrowUp', 300);
  await sleep(900);
  await settle();
  ok((await st()).map === 'dk1', 'walked into Duskhold', `on ${(await st()).map}`);

  for (const [m, x, y, name] of [
    ['dk1', 13, 12, 'c9-06-iron-floor'],
    ['dk1b', 12, 9, 'c9-07-great-door'],
    ['dk2', 6, 15, 'c9-08-lamp-floor-dark'],
    ['dk2s', 10, 8, 'c9-09-lamp-store'],
    ['dk2b', 12, 9, 'c9-10-lamp-gallery'],
    ['dk3', 14, 20, 'c9-11-silver-floor'],
    ['dk3b', 12, 9, 'c9-12-dressing-room'],
    ['dk4', 13, 11, 'c9-13-night-watch'],
    ['dk4b', 12, 9, 'c9-14-clock-hall'],
    ['dk5', 12, 9, 'c9-15-keepers-rooms'],
    ['dk6', 13, 12, 'c9-16-last-door'],
    ['ride1', 14, 9, 'c9-17-stables'],
    ['ride2', 12, 9, 'c9-18-tilting-yard'],
    ['well1', 5, 6, 'c9-19-well'],
    ['well2', 12, 9, 'c9-20-well-bottom'],
    ['ll_forge', 4, 4, 'c9-21-forge'],
    ['ll_inn', 5, 5, 'c9-22-inn'],
    ['ll_store', 4, 5, 'c9-23-store'],
  ] as const) {
    await warp(m, x, y, 'up');
    await settle();
    ok((await st()).map === m, `walked into ${m}`, `not on ${m}`);
    await shot(name);
  }

  // the first floor
  await warp('dk1', 13, 6, 'up');
  await run('ironLeverA');
  await run('ironLeverB');
  await warp('dk1b', 12, 8, 'up');
  await boss('chainwarden', 'c9-30-chainwarden', async () => {
    for (let i = 0; i < 3 && !(await heroStatus('bound')); i++) await defendRound();
    ok(await heroStatus('bound'), 'the Chainwarden chains a hero', 'nobody was chained');
    await shot('c9-30b-chained');
  });

  // the second floor: stand under each lamp and light it
  for (const [f, x, y] of [['lamp_a', 4, 13], ['lamp_b', 15, 14], ['lamp_c', 13, 7], ['lamp_d', 26, 13]] as const) {
    await warp('dk2', x, y, 'up');
    await key('z', 400);
    await settle();
    ok((await st()).flags.includes(f), `${f} lit`, `${f} not lit`);
    if (f === 'lamp_b') await shot('c9-08b-lamps-lit');
  }
  await warp('dk2b', 12, 8, 'up');
  await boss('lampeater', 'c9-31-lampeater', async () => {
    const dusk = (await look()).key;
    await ev(() => { (window as any).__rpg.battle.b.tide = 95; });
    await defendRound();
    await shot('c9-31b-lampeater-dawn');
    ok((await look()).key !== dusk, 'the Lampeater changes colour with the Tide', `stayed ${dusk}`);
  });

  // the third floor: a false mirror fights, the true ones open
  await warp('dk3', 14, 19, 'up');
  await page.evaluate(() => void (window as any).__rpg.world.runScript('mirrorA2'));
  for (let i = 0; i < 40 && !(await ev(() => (window as any).__rpg.game.scene.isActive('battle'))); i++) await key('z', 300);
  await sleep(1500);
  await shot('c9-32-false-mirror');
  await ev(() => { for (const e of (window as any).__rpg.battle.b.enemies) e.hp = Math.min(e.hp, 60); });
  await settle(900);
  for (const [f, x, y] of [['silver_a', 21, 19], ['silver_b', 7, 13], ['silver_c', 14, 7]] as const) {
    await warp('dk3', x, y, 'up');
    await key('z', 400);
    await settle();
    ok((await st()).flags.includes(f), `${f} opens`, `${f} shut`);
    if (f === 'silver_b') await shot('c9-11b-mirror-open');
  }
  await warp('dk3b', 12, 9, 'up');
  await boss('silverFour', 'c9-33-silver-four');

  // the fourth floor: the corridor, walked
  await run('watchLever');
  await warp('dk4n', 7, 12, 'up');
  await settle();
  await shot('c9-13b-corridor');
  const walkTo = async (up: boolean) => {
    const at = (await st()).flags.filter((f) => /^(night|odd)_\d$/.test(f)).join();
    await page.keyboard.down(up ? 'ArrowUp' : 'ArrowDown');
    for (let i = 0; i < 40; i++) {
      await sleep(120);
      if (await ev(() => (window as any).__rpg.world.busy || (window as any).__rpg.world.ctx().st.map !== 'dk4n')) break;
    }
    await page.keyboard.up(up ? 'ArrowUp' : 'ArrowDown');
    await sleep(1200);
    await settle();
    return at;
  };
  for (let turn = 0; turn < 4; turn++) {
    const odd = (await st()).flags.find((f) => /^odd_\d$/.test(f));
    if (odd) await shot(`c9-13c-corridor-${odd}`);
    await walkTo(!odd);
    const s = await st();
    const n = s.map === 'dk4b' ? 4 : Number(s.flags.find((f) => /^night_\d$/.test(f))?.at(-1) ?? 0);
    ok(n === turn + 1, `corridor turn ${turn + 1}${odd ? ` (${odd}, turned round)` : ''}`, `corridor count ${n} after turn ${turn + 1} (${odd ?? 'nothing odd'})`);
  }
  ok((await st()).map === 'dk4b', 'four right turns lead to the clock', `on ${(await st()).map}`);
  if (SHOTS) for (let n = 1; n <= 8; n++) {
    await page.evaluate((n) => { const s = (window as any).__rpg.world.ctx().st; s.flags = s.flags.filter((f: string) => !/^odd_\d$/.test(f)); s.flags.push(`odd_${n}`); }, n);
    await warp('dk4n', 7, 9, 'up');
    await shot(`c9-13d-odd-${n}`);
  }
  await ev(() => { const s = (window as any).__rpg.world.ctx().st; s.flags = s.flags.filter((f: string) => !/^odd_\d$/.test(f)); });
  await warp('dk4b', 12, 9, 'up');
  await boss('stoppedHour', 'c9-34-stopped-hour', async () => {
    for (let i = 0; i < 4 && !(await ev(() => !!(window as any).__rpg.battle.b.enemies[0].m.rewind)); i++) await defendRound();
    ok(await ev(() => !!(window as any).__rpg.battle.b.enemies[0].m.rewind), 'the hands turn backward', 'no rewind');
    await shot('c9-34b-rewind');
  });

  // the optional bosses and the bounties
  await warp('ride2', 12, 9, 'up');
  await boss('riderBlack', 'c9-35-rider', async () => {
    for (let i = 0; i < 3 && !(await heroStatus('marked')); i++) await defendRound();
    ok(await heroStatus('marked'), 'the Rider marks a hero', 'nobody was marked');
    await shot('c9-35b-marked');
  });
  await warp('well2', 12, 9, 'up');
  await boss('answerer', 'c9-36-answerer');
  await ev(() => (window as any).__rpg.world.ctx().st.flags.push('bounty:gatebreaker', 'bounty:sootmother', 'bounty:nightshift'));
  await warp('causeway', 9, 17, 'up');
  await shot('c9-37a-gatebreaker-map');
  await boss('huntGatebreaker', 'c9-37-gatebreaker');
  await warp('dk2s', 10, 8, 'up');
  await boss('huntSoot', 'c9-38-soot-mother');
  await warp('dk4', 6, 7, 'up');
  await shot('c9-39a-nightshift-map');
  await boss('huntNightshift', 'c9-39-night-shift');

  // the last floor, down to the choice
  await warp('dk6', 13, 9, 'up');
  await ev(() => { const r = (window as any).__rpg; r.healAll(r.world.ctx().st); });
  await page.evaluate(() => void (window as any).__rpg.world.runScript('lastKeeper'));
  for (let i = 0; i < 60 && !(await ev(() => (window as any).__rpg.game.scene.isActive('battle'))); i++) await key('z', 300);
  await sleep(2000);
  await shot('c9-40-morvane');
  const phase = async (share: number, name: string) => {
    await page.evaluate((s) => { const e = (window as any).__rpg.battle.b.enemies[0]; e.hp = Math.round(e.mhp * s) + 1; }, share);
    await command();
    for (let h = 0; h < 4; h++) {
      await command();
      await key('z', 300);
      // with one foe there is no target to pick
      if (await ev(() => (window as any).__rpg.battle.b.enemies.filter((e: any) => e.hp > 0 && !e.reserve).length > 1)) await key('z', 300);
    }
    await command();
    await shot(name);
  };
  const before = (await look()).key;
  await phase(0.68, 'c9-41-morvane-night');
  await phase(0.36, 'c9-42-morvane-mouth');
  ok((await look()).key !== before, 'Morvane changes with each phase', 'same look throughout');
  await defendRound();
  await shot('c9-43-morvane-struggle');
  await ev(() => { for (const e of (window as any).__rpg.battle.b.enemies) e.hp = Math.min(e.hp, 60); });
  ok(await ev(() => (window as any).__rpg.battle.b.heroes.some((h: any) => h.hp > 0)), 'the party still stands', 'the party fell to Morvane');
  // win, and read on up to the question
  for (let i = 0; i < 400 && !(await menuUp()); i++) await key('z', 220);
  await shot('c9-44-choice');
  await key('z', 400);
  await settle(600);
  await shot('c9-45-camp-after');
  const all = (await st()).flags;
  for (const f of ['beat_chainwarden', 'beat_lampeater', 'beat_silver', 'beat_stoppedhour', 'beat_rider', 'beat_answerer', 'bounty_slain:gatebreaker', 'bounty_slain:sootmother', 'bounty_slain:nightshift', 'beat_morvane', 'morvane_home', 'chapter9_done']) ok(all.includes(f), f, `missing ${f}`);
  ok((await st()).map === 'brindle_vigil', 'and chapter 10 begins', `on ${(await st()).map}`);
  await warp('ll_inn', 6, 6, 'right');
  await run('llMorvane');
  await shot('c9-46-morvane-home');
  // the castle on the world map
  await warp('world', 40, 29, 'up');
  await shot('c9-47-world');

  ok(errors.length === 0, 'no page errors', `page errors: ${errors.join(' | ')}`);
} catch (e) {
  fail(String(e));
} finally {
  await browser.close();
  close();
}
