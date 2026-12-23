/**
 * The Long Noon, chapter 6, from the end of chapter 5 to its last line, with taps, real fights and every side quest.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first. SPOILERS in its screenshots (--shots).
 * --from=<part> picks up from the save the last run left at that part.
 */
import fs from 'node:fs';
import path from 'node:path';
import { newGame, newHero } from '../src/noon/rules/state';
import { continueFrom, fail, finish, flag, go, hunt, look, rest, settle, SHOTS, shot, tell, to, wear, page, back, nurse } from './noonplay';

const st = newGame();
st.party = [
  newHero('maris', 21, { lancer: 500, thief: 250 }, { weapon: 'grafting', armor: 'waxmail' }), newHero('smudge', 21, { mage: 500, cleric: 250 }, { weapon: 'honeystaff', armor: 'petalcoat' }),
  newHero('teo', 21, { cleric: 500, bellringer: 250 }, { weapon: 'waxwand', armor: 'petalcoat' }), newHero('juno', 21, { warrior: 500, lancer: 250 }, { weapon: 'pruner', armor: 'barkmail' }),
];
Object.assign(st, { map: 'orchard', x: 26, y: 41, gold: 7500, inv: { tonic: 14, strongtonic: 8, smelling: 4 }, charms: { tinrooster: 1, whistle: 1, level: 1 } });
st.flags.push('started', 'met_tobin', 'light_locked', 'smudge', 'light_open', 'saw_lever', 'beat_wickmoth', 'ch1_done', 'ch2_start', 'storm', 'landed', 'met_halfway', 'beat_doldrum', 'wind_back', 'ch2_done', 'ch3_start', 'saw_harbour', 'teo_joined', 'saw_shop', 'juno_city', 'juno_joined', 'beat_aurel', 'north_open', 'beat_engine', 'ch3_done', 'ch4_start', 'saw_flats', 'met_sill', 'saw_ftower', 'beat_glass', 'thread_1', 'ch4_done',
  'ch5_start', 'saw_orchard', 'met_eventide', 'beat_queen', 'honey_given', 'saw_trunk', 'beat_ever', 'thread_2', 'ch5_done');

const PARTS = ['under', 'votes', 'nadir', 'side'];
const from = Math.max(0, PARTS.indexOf(process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? ''));
const slot = (part: string) => path.join(SHOTS, `noonch6-${part}.json`);
const part = async (name: string, run: () => Promise<void>) => {
  if (PARTS.indexOf(name) < from) return;
  if (name !== PARTS[0]) fs.writeFileSync(slot(name), JSON.stringify(await page.evaluate(() => (window as any).__rpg.noon())));
  await run();
};

const camp = () => rest('ennelos', 30, 13);
const board = () => go('ennelos', 30, 18);

await finish(async () => {
  await continueFrom(from ? JSON.parse(fs.readFileSync(slot(PARTS[from]), 'utf8')) : st);
  let s = await settle();
  await nurse();
  await part('under', async () => {
    s = await to('orchard', 'pen5');
    if (s.map !== 'under') fail('the way down did not work');
    flag(s, 'saw_under');
    await shot('01-under');
    s = await go('under', 24, 6);
    if (s.map !== 'under') fail('the tower let them in');
    flag(await to('ennelos', 'tarry'), 'met_ennelos');
    await shot('02-ennelos');
    flag(await to('ennelos', 'second'), 'second_quest');
    flag(await to('ennelos', 'umber'), 'hide_quest');
    for (const n of ['crier6', 'fruit6', 'sweep6', 'cat6']) await to('ennelos', n);
    s = await board();
    flag(s, 'b_play');
    tell('the town', await look());
  });
  await part('votes', async () => {
    await camp();
    await hunt();
    await camp();
    flag(await to('under', 'snuffer'), 'beat_snuffer');
    await camp();
    for (const n of ['hid1', 'hid2', 'hid3']) await to('under', n);
    flag(await to('ennelos', 'umber'), 'vote_b');
    flag(await to('ennelos', 'second'), 'vote_a');
    flag(await to('stillwater', 'dwindle'), 'vote_c');
    await shot('03-still');
    await hunt();
    s = await to('ennelos', 'tarry');
    flag(s, 'nadir_open');
    await wear({ duskpike: 4200, umberrod: 4200, duskmail: 3900 });
    await camp();
    tell('three stones', await look());
  });
  await part('nadir', async () => {
    await go('nadir1', 19, 28);
    await shot('04-nadir');
    await hunt();
    s = await to('nadir3', 'sunshade');
    flag(s, 'beat_sunshade');
    tell('boss', s);
    s = await to('nadir3', 'tarry3');
    flag(s, 'ch6_done');
    if (s.map !== 'orchard') fail('they did not come up again');
    await shot('05-end');
    tell('the end', s);
  });
  await part('side', async () => {
    if ((await to('orchard', 'pen5')).map !== 'under') fail('the way down did not work a second time');
    flag(await to('ennelos', 'tarry'), 'chair_quest');
    // up to the harbour by cart, and back again
    await page.evaluate(() => {
      const st = (window as any).__rpg.noon();
      st.gold += 3000;
      st.flags.push('hb_forge');
      void (window as any).__rpg.world.warp('oldharbour', 25, 12, 'up');
    });
    await settle();
    flag(await to('oldharbour', 'halla2'), 'chair_made');
    await back();
    flag(await go('solenne', 21, 20), 'chair_done');
    await shot('06-chair');
    await page.evaluate(() => void (window as any).__rpg.world.warp('under', 26, 40, 'up'));
    await settle();
    flag(await to('ennelos', 'tarry'), 'chair_thanks');
    await camp();
    flag(await to('en_play', 'understudy'), 'beat_play');
    await to('en_play', 'player6');
    if (!(await page.evaluate(() => (window as any).__rpg.noon().callings.includes('understudy')))) fail('no new calling');
    await camp();
    s = await board();
    flag(s, 'paid_play');
    flag(s, 'b_ink');
    flag(await to('stillwater', 'inkwell'), 'beat_ink');
    flag(await board(), 'paid_ink');
    for (const n of ['second', 'umber', 'crier6', 'fruit6', 'sweep6', 'cat6']) await to('ennelos', n);
    s = await to('under', 'pen6');
    if (s.map !== 'orchard') fail('the way up did not work');
    tell('all of it', s);
  });
});
