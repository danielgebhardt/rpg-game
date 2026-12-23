/**
 * The Long Noon, chapter 8, from the end of chapter 7 to its last line, with taps, real fights and every side quest.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first. SPOILERS in its screenshots (--shots).
 * --from=<part> picks up from the save the last run left at that part.
 */
import fs from 'node:fs';
import path from 'node:path';
import { newGame, newHero } from '../src/noon/rules/state';
import { continueFrom, fail, finish, flag, go, hunt, look, nurse, page, press, rest, settle, SHOTS, shot, tell, to, top, walkBeside, wear } from './noonplay';

const st = newGame();
st.party = [
  newHero('maris', 27, { lancer: 700, thief: 340 }, { weapon: 'saber7', armor: 'livery' }), newHero('smudge', 27, { mage: 700, cleric: 340 }, { weapon: 'bellpull', armor: 'dinnercoat' }),
  newHero('teo', 27, { cleric: 700, bellringer: 340 }, { weapon: 'nightlamp', armor: 'dinnercoat' }), newHero('juno', 27, { warrior: 700, lancer: 340 }, { weapon: 'carver', armor: 'aurelplate' }),
];
Object.assign(st, { map: 'oldharbour', x: 17, y: 30, gold: 16000, inv: { tonic: 14, strongtonic: 10, smelling: 5 }, charms: { tinrooster: 1, whistle: 1, level: 1 } });
st.flags.push('started', 'met_tobin', 'light_locked', 'smudge', 'light_open', 'saw_lever', 'beat_wickmoth', 'ch1_done', 'ch2_start', 'storm', 'landed', 'met_halfway', 'beat_doldrum', 'wind_back', 'ch2_done', 'ch3_start', 'saw_harbour', 'teo_joined', 'saw_shop', 'juno_city', 'juno_joined', 'beat_aurel', 'north_open', 'beat_engine', 'ch3_done', 'ch4_start', 'saw_flats', 'met_sill', 'saw_ftower', 'beat_glass', 'thread_1', 'ch4_done',
  'ch5_start', 'saw_orchard', 'met_eventide', 'beat_queen', 'honey_given', 'saw_trunk', 'beat_ever', 'thread_2', 'ch5_done', 'ch6_start', 'saw_under', 'met_ennelos', 'vote_a', 'vote_b', 'vote_c', 'nadir_open', 'beat_sunshade', 'thread_3', 'ch6_done',
  'saw_avenue', 'ch7_start', 'met_thimble', 'maze_open', 'beat_major', 'dinner_open', 'dinner_done', 'beat_firstnight', 'ch7_done');

const PARTS = ['shore', 'stair', 'moon', 'side'];
const from = Math.max(0, PARTS.indexOf(process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? ''));
const slot = (part: string) => path.join(SHOTS, `noonch8-${part}.json`);
const part = async (name: string, run: () => Promise<void>) => {
  if (PARTS.indexOf(name) < from) return;
  if (name !== PARTS[0]) fs.writeFileSync(slot(name), JSON.stringify(await page.evaluate(() => (window as any).__rpg.noon())));
  await run();
};
/** A night by the fire, and what a player with this much gold would buy before the next fight. */
const camp = async () => {
  await rest('owlight', 21, 21);
  await page.evaluate(() => {
    const st = (window as any).__rpg.noon();
    for (const [id, want, cost] of [['strongtonic', 10, 120], ['smelling', 4, 200]] as const) while ((st.inv[id] ?? 0) < want && st.gold >= cost) {
      st.gold -= cost;
      st.inv[id] = (st.inv[id] ?? 0) + 1;
    }
  });
};
const BOARD = ['owlight', 22, 17] as [string, number, number];
/** Bram's own list of places: the last one on it. */
const sail = async (label: string) => {
  await walkBeside('oldharbour', 16, 32);
  await page.evaluate(() => (window as any).__rpg.world.tap(16, 32));
  await top('choose', 'where to sail');
  await press(label);
  return settle();
};

await finish(async () => {
  await continueFrom(from ? JSON.parse(fs.readFileSync(slot(PARTS[from]), 'utf8')) : st);
  let s = await settle();
  await nurse();
  await part('shore', async () => {
    s = await sail('Round the back');
    if (s.map !== 'darkcoast') fail('the ship did not get there');
    flag(s, 'saw_coast');
    await shot('01-coast');
    flag(await go('darkcoast', 18, 5), 'saw_coast');
    if ((await look()).map !== 'darkcoast') fail('the Stair was open');
    // back to the harbour and out again
    if ((await to('darkcoast', 'bram8')).map !== 'oldharbour') fail('no way back');
    await sail('To the Dark Coast');
    await go('owlight', 22, 17);
    flag(await look(), 'saw_owl');
    await shot('02-owlight');
    for (const n of ['tansy', 'osk', 'fern', 'hale', 'pim8', 'aurel8']) await to('owlight', n);
    for (const n of ['tansy', 'fern']) await to('owlight', n);
    flag(await to('owlight', 'sorrel'), 'lamp_quest');
    await wear({ cutlass8: 7400, choirgown: 7000 });
    s = await to('ow_hall', 'ebba');
    flag(s, 'saw_song');
    flag(s, 'stair_open');
    if (s.map !== 'darkcoast') fail('they did not go to the beach');
    await shot('03-song');
    if (!(await page.evaluate(() => (window as any).__rpg.noon().callings.includes('chorister')))) fail('no new calling');
    await to('ow_inn', 'bolster');
    tell('the song', await look());
  });
  await part('stair', async () => {
    await go('darkcoast', 24, 28);
    await hunt();
    await camp();
    flag(await go('stair1', 16, 28), 'saw_stair');
    await shot('04-stair');
    await hunt();
    await go('stair2', 9, 27);
    await hunt();
    await wear();
    s = await to('stair2', 'lamplure');
    flag(s, 'beat_lure');
    if (s.map !== 'darkcoast') fail('they did not come out');
    await shot('05-tide');
    tell('first boss', s);
    await camp();
  });
  await part('moon', async () => {
    flag(await to('moon1', 'moon'), 'met_moon');
    await shot('06-aboard');
    await to('moon1', 'n_mon1');
    await hunt();
    await go('moon2', 20, 3);
    flag(await look(), 'saw_moon2');
    await to('moon2', 'n_mon5');
    await hunt();
    await wear();
    s = await to('moon3', 'darkmoon');
    flag(s, 'beat_dark');
    if (s.map !== 'moon1') fail('they were not brought back');
    tell('boss', s);
    await to('moon1', 'moon');
    s = await to('ow_hall', 'ebba');
    flag(s, 'ch8_done');
    if (s.map !== 'darkcoast') fail('they were not set down');
    await shot('07-end');
    tell('the end', s);
  });
  await part('side', async () => {
    for (const n of ['pim8', 'aurel8', 'osk', 'fern', 'hale', 'tansy']) await to('owlight', n);
    await to('ow_hall', 'ebba');
    flag(await go('darkcoast', 8, 36), 'lamp_a');
    flag(await go('darkcoast', 26, 12), 'lamp_b');
    flag(await go('darkcoast', 43, 31), 'lamp_c');
    flag(await to('owlight', 'sorrel'), 'lamp_done');
    await camp();
    s = await go(...BOARD);
    flag(s, 'b_wreck');
    flag(await to('darkcoast', 'wrecklight'), 'beat_wreck');
    await camp();
    s = await go(...BOARD);
    flag(s, 'paid_wreck');
    flag(s, 'b_hare');
    // she has risen, but the ladder is still there
    await to('moon1', 'moon');
    flag(await to('moon2', 'moonhare'), 'beat_hare');
    flag(await go(...BOARD), 'paid_hare');
    if ((await to('darkcoast', 'bram8')).map !== 'oldharbour') fail('no way back to the harbour');
    tell('all of it', await look());
  });
});
