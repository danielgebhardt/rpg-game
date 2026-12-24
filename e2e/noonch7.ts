/**
 * The Long Noon, chapter 7, from the end of chapter 6 to its last line, with taps, real fights and every side quest.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first. SPOILERS in its screenshots (--shots).
 * --from=<part> picks up from the save the last run left at that part.
 */
import fs from 'node:fs';
import path from 'node:path';
import { newGame, newHero } from '../src/noon/rules/state';
import { continueFrom, fail, finish, flag, go, hunt, look, nurse, page, rest, settle, SHOTS, shot, tell, to, wear } from './noonplay';

const st = newGame();
st.party = [
  newHero('maris', 24, { lancer: 560, thief: 280 }, { weapon: 'silhouette', armor: 'duskmail' }), newHero('smudge', 24, { mage: 560, cleric: 280 }, { weapon: 'umberrod', armor: 'linecoat' }),
  newHero('teo', 24, { cleric: 560, bellringer: 280 }, { weapon: 'honeystaff', armor: 'linecoat' }), newHero('juno', 24, { warrior: 560, lancer: 280 }, { weapon: 'duskpike', armor: 'captaincoat' }),
];
Object.assign(st, { map: 'orchard', x: 26, y: 41, gold: 9000, inv: { tonic: 14, strongtonic: 10, smelling: 5 }, charms: { tinrooster: 1, whistle: 1, level: 1 } });
st.flags.push('started', 'met_tobin', 'light_locked', 'smudge', 'light_open', 'saw_lever', 'beat_wickmoth', 'ch1_done', 'ch2_start', 'storm', 'landed', 'met_halfway', 'beat_doldrum', 'wind_back', 'ch2_done', 'ch3_start', 'saw_harbour', 'teo_joined', 'saw_shop', 'juno_city', 'juno_joined', 'beat_aurel', 'north_open', 'beat_engine', 'ch3_done', 'ch4_start', 'saw_flats', 'met_sill', 'saw_ftower', 'beat_glass', 'thread_1', 'ch4_done',
  'ch5_start', 'saw_orchard', 'met_eventide', 'beat_queen', 'honey_given', 'saw_trunk', 'beat_ever', 'thread_2', 'ch5_done', 'ch6_start', 'saw_under', 'met_ennelos', 'vote_a', 'vote_b', 'vote_c', 'nadir_open', 'beat_sunshade', 'thread_3', 'ch6_done');

const PARTS = ['cards', 'maze', 'dinner', 'side'];
const from = Math.max(0, PARTS.indexOf(process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? ''));
const slot = (part: string) => path.join(SHOTS, `noonch7-${part}.json`);
const part = async (name: string, run: () => Promise<void>) => {
  if (PARTS.indexOf(name) < from) return;
  if (name !== PARTS[0]) fs.writeFileSync(slot(name), JSON.stringify(await page.evaluate(() => (window as any).__rpg.noon())));
  await run();
};
/** As the cart would: the drivers' menus have play-throughs of their own. */
const ride = async (map: string, x: number, y: number) => {
  await page.evaluate(([m, x, y]) => void (window as any).__rpg.world.warp(m, x, y, 'up'), [map, x, y] as const);
  await settle();
};
const camp = () => rest('downstairs', 21, 17);
const BOARD = ['downstairs', 21, 14] as [string, number, number];

await finish(async () => {
  await continueFrom(from ? JSON.parse(fs.readFileSync(slot(PARTS[from]), 'utf8')) : st);
  let s = await settle();
  await nurse();
  await part('cards', async () => {
    s = await to('orchard', 'hobb5');
    if (s.map !== 'avenue') fail('the carriage did not come');
    flag(s, 'saw_avenue');
    await shot('01-avenue');
    if ((await go('avenue', 22, 6)).map !== 'avenue') fail('the palace let them in');
    flag(await to('avenue', 'aurel7'), 'aurel_gift');
    await to('avenue', 'box7');
    flag(await to('downstairs', 'thimble'), 'met_thimble');
    await shot('02-stairs');
    for (const n of ['fenn', 'laundry', 'lampboy', 'oldmaid']) await to('downstairs', n);
    for (const n of ['dot', 'pim7']) await to('dn_kitchen', n);
    flag(await to('dn_beds', 'matron'), 'walk_quest');
    // out by the carriage, round the three of them, and back
    if ((await to('avenue', 'hobb')).map !== 'orchard') fail('the carriage did not go back');
    await ride('eventide', 20, 19);
    flag(await to('eventide', 'wenna'), 'asked_wenna');
    await ride('sill', 15, 9);
    flag(await to('sill', 'oda'), 'asked_oda');
    await ride('ennelos', 20, 18);
    s = await to('ennelos', 'tarry');
    flag(s, 'asked_tarry');
    if (s.inv.invitation) fail('a card was left over');
    await ride('orchard', 23, 41);
    await to('orchard', 'hobb5');
    flag(await to('downstairs', 'thimble'), 'maze_open');
    for (const n of ['oda7', 'wenna7', 'tarry7']) await to('downstairs', n);
    tell('three guests', await look());
  });
  await part('maze', async () => {
    await camp();
    await wear({ saber7: 6200 });
    await go('avenue', 40, 18);
    await hunt();
    await camp();
    flag(await go('maze7', 8, 39), 'saw_maze');
    await shot('03-maze');
    await hunt();
    await camp();
    // a hard one: with enough in the bag to look after everybody
    await wear();
    await page.evaluate(() => void Object.assign((window as any).__rpg.noon().inv, { strongtonic: 12, smelling: 6 }));
    flag(await to('maze7', 'majordomo'), 'beat_major');
    s = await to('downstairs', 'thimble');
    flag(s, 'dinner_open');
    if (!(await page.evaluate(() => (window as any).__rpg.noon().callings.includes('steward')))) fail('no new calling');
    await camp();
    tell('the list', await look());
  });
  await part('dinner', async () => {
    s = await go('avenue', 22, 5);
    if (s.map !== 'hall7') fail('the palace is still shut');
    for (const n of ['oda8', 'wenna8', 'tarry8']) await to('hall7', n);
    await shot('04-hall');
    flag(await to('hall7', 'hal7'), 'dinner_done');
    await shot('05-asleep');
    await go('dream1', 19, 30);
    await shot('06-night');
    await hunt();
    await wear();
    s = await to('dream3', 'firstnight');
    flag(s, 'beat_firstnight');
    tell('boss', s);
    s = await to('dream3', 'little');
    flag(s, 'ch7_done');
    if (s.map !== 'avenue') fail('they did not come out again');
    await shot('07-end');
    tell('the end', s);
  });
  await part('side', async () => {
    await to('avenue', 'aurel7');
    for (const n of ['thimble', 'fenn', 'laundry', 'lampboy', 'oldmaid']) await to('downstairs', n);
    flag(await to('avenue', 'walk1'), 'walk_a');
    flag(await to('maze7', 'walk2'), 'walk_b');
    flag(await to('maze7', 'walk3'), 'walk_c');
    flag(await to('dn_beds', 'matron'), 'walk_done');
    await camp();
    s = await go(...BOARD);
    flag(s, 'b_peacock');
    flag(await to('avenue', 'peacock'), 'beat_peacock');
    await camp();
    s = await go(...BOARD);
    flag(s, 'paid_peacock');
    flag(s, 'b_lion');
    flag(await to('avenue', 'hedgelion'), 'beat_lion');
    flag(await go(...BOARD), 'paid_lion');
    for (const n of ['pim7', 'dot']) await to('dn_kitchen', n);
    await to('avenue', 'box7');
    if ((await to('avenue', 'hobb')).map !== 'orchard') fail('no way back to the orchard');
    tell('all of it', await look());
  });
});
