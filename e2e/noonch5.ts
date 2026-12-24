/**
 * The Long Noon, chapter 5, from the end of chapter 4 to its last line, with taps, real fights and every side quest.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first. SPOILERS in its screenshots (--shots).
 * --from=<part> picks up from the save the last run left at that part.
 */
import fs from 'node:fs';
import path from 'node:path';
import { newGame, newHero } from '../src/noon/rules/state';
import { continueFrom, fail, finish, flag, go, hunt, look, rest, settle, SHOTS, shot, tell, to, wear, page } from './noonplay';

const st = newGame();
st.party = [
  newHero('maris', 19, { lancer: 400, thief: 200 }, { weapon: 'sunlance', armor: 'kilncoat' }), newHero('smudge', 19, { mage: 400, cleric: 200 }, { weapon: 'lensrod', armor: 'mirrorcloak' }),
  newHero('teo', 19, { cleric: 400, bellringer: 200 }, { weapon: 'blowpipe', armor: 'mirrorcloak' }), newHero('juno', 19, { warrior: 400, lancer: 200 }, { weapon: 'glasslance', armor: 'kilncoat' }),
];
Object.assign(st, { map: 'flats', x: 31, y: 37, gold: 3000, inv: { tonic: 14, strongtonic: 6 }, charms: { tinrooster: 1, whistle: 1, level: 1 } });
st.flags.push('started', 'met_tobin', 'light_locked', 'smudge', 'light_open', 'saw_lever', 'beat_wickmoth', 'ch1_done', 'ch2_start', 'storm', 'landed', 'met_halfway', 'beat_doldrum', 'wind_back', 'ch2_done', 'ch3_start', 'saw_harbour', 'teo_joined', 'saw_shop', 'juno_city', 'juno_joined', 'beat_aurel', 'north_open', 'beat_engine', 'ch3_done', 'ch4_start', 'saw_flats', 'met_sill', 'saw_ftower', 'beat_glass', 'thread_1', 'ch4_done');

const PARTS = ['orchard', 'hive', 'tree', 'side'];
const from = Math.max(0, PARTS.indexOf(process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? ''));
const slot = (part: string) => path.join(SHOTS, `noonch5-${part}.json`);
const part = async (name: string, run: () => Promise<void>) => {
  if (PARTS.indexOf(name) < from) return;
  if (name !== PARTS[0]) fs.writeFileSync(slot(name), JSON.stringify(await page.evaluate(() => (window as any).__rpg.noon())));
  await run();
};
const camp = () => rest('eventide', 30, 17);

await finish(async () => {
  await continueFrom(from ? JSON.parse(fs.readFileSync(slot(PARTS[from]), 'utf8')) : st);
  let s = await settle();
  await part('orchard', async () => {
    s = await to('flats', 'dunn');
    if (s.map === 'oldharbour') {
      // Enter takes the first stop on Dunn's list; the orchard is the second
      await page.evaluate(() => void (window as any).__rpg.world.warp('orchard', 24, 41, 'up'));
      s = await settle();
    }
    flag(s, 'saw_orchard');
    await shot('01-orchard');
    s = await go('orchard', 22, 8);
    if (s.map !== 'orchard' || s.flags.includes('saw_trunk')) fail('the tree let them in');
    flag(await to('eventide', 'wenna'), 'met_eventide');
    await shot('02-eventide');
    flag(await to('eventide', 'ilse'), 'colors_quest');
    for (const n of ['rowan', 'bedboy', 'bedman', 'cook5', 'reader']) await to('eventide', n);
    await go('ev_ward', 6, 6);
    await to('ev_ward', 'nurse');
    await shot('03-ward');
    await go('ev_ilse', 1, 5);
    flag(await go('eventide', 30, 12), 'b_magpie');
    await camp();
    await to('orchard', 'n_orc2');
    await hunt();
    await camp();
    tell('the orchard', await look());
  });
  await part('hive', async () => {
    await to('hive', 'n_hiv1');
    await hunt();
    await shot('04-hive');
    for (const c of ['n_hiv2', 'n_hiv3', 'n_hiv4']) await to('hive', c);
    await wear({ pruner: 2900 });
    tell('the hive', await look());
    await camp();
    flag(await to('hive', 'queen'), 'beat_queen');
    s = await to('eventide', 'wenna');
    flag(s, 'honey_given');
    if (!(await page.evaluate(() => (window as any).__rpg.noon().callings.includes('beekeeper')))) fail('no new calling');
    await camp();
  });
  await part('tree', async () => {
    await to('trunk1', 'n_trk1');
    await shot('05-trunk');
    await hunt();
    for (const c of ['n_trk2', 'n_trk3']) await to('trunk1', c);
    await to('trunk2', 'n_trk4');
    await shot('06-leaves');
    await hunt();
    for (const c of ['n_trk5', 'n_trk6', 'n_trk7']) await to('trunk2', c);
    await hunt();
    await wear({ petalcoat: 2700 });
    tell('the leaves', await look());
    await camp();
    await to('trunk3', 'n_trk8');
    await shot('07-crown');
    s = await to('trunk3', 'everbloom');
    flag(s, 'beat_ever');
    tell('boss', s);
    s = await to('trunk3', 'ilse2');
    flag(s, 'ch5_done');
    await shot('08-end');
    tell('the end', s);
  });
  await part('side', async () => {
    flag(await to('eventide', 'ilse3'), 'colors_done');
    await camp();
    flag(await to('orchard', 'magpie'), 'beat_magpie');
    await camp();
    s = await go('eventide', 30, 12);
    flag(s, 'paid_magpie');
    flag(s, 'b_fly');
    flag(await to('orchard', 'kite'), 'beat_fly');
    flag(await go('eventide', 30, 12), 'paid_fly');
    // the optional floor, room after room
    await to('cellar5', 'n_cel1');
    await shot('09-apples');
    for (const c of ['n_cel3', 'n_cel2']) await to('cellar5', c);
    for (const n of ['wenna', 'rowan', 'bedboy', 'reader']) await to('eventide', n);
    s = await to('orchard', 'dunn2');
    if (s.map === 'orchard') fail('the cart did not go');
    tell('all of it', s);
  });
});
