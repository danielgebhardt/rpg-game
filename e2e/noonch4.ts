/**
 * The Long Noon, chapter 4, from the end of chapter 3 to its last line, with taps, real fights and every side quest.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first. SPOILERS in its screenshots (--shots).
 * --from=<part> picks up from the save the last run left at that part.
 */
import fs from 'node:fs';
import path from 'node:path';
import { newGame, newHero } from '../src/noon/rules/state';
import { continueFrom, fail, finish, flag, go, hunt, look, rest, settle, SHOTS, shot, tell, to, wear, page } from './noonplay';

const st = newGame();
st.party = [
  newHero('maris', 15, { lancer: 300, thief: 150 }, { weapon: 'longhand', armor: 'noonmail' }), newHero('smudge', 15, { mage: 300, cleric: 150 }, { weapon: 'prismstaff', armor: 'gauzerobe' }),
  newHero('teo', 15, { cleric: 300, bellringer: 150 }, { weapon: 'prismstaff', armor: 'gauzerobe' }), newHero('juno', 15, { warrior: 300, lancer: 150 }, { weapon: 'sunblade', armor: 'whitemail' }),
];
Object.assign(st, { map: 'oldharbour', x: 18, y: 8, gold: 2000, inv: { tonic: 14, strongtonic: 4 }, charms: { tinrooster: 1, whistle: 1, parasol: 1 } });
st.flags.push('started', 'met_tobin', 'light_locked', 'smudge', 'light_open', 'saw_lever', 'beat_wickmoth', 'ch1_done', 'ch2_start', 'storm', 'landed', 'met_halfway', 'beat_doldrum', 'wind_back', 'ch2_done', 'ch3_start', 'saw_harbour', 'teo_joined', 'saw_shop', 'juno_city', 'juno_joined', 'beat_aurel', 'north_open', 'beat_engine', 'ch3_done');

const PARTS = ['flats', 'cave', 'tower', 'side'];
const from = Math.max(0, PARTS.indexOf(process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? ''));
const slot = (part: string) => path.join(SHOTS, `noonch4-${part}.json`);
const part = async (name: string, run: () => Promise<void>) => {
  if (PARTS.indexOf(name) < from) return;
  if (name !== PARTS[0]) fs.writeFileSync(slot(name), JSON.stringify(await page.evaluate(() => (window as any).__rpg.noon())));
  await run();
};
const camp = () => rest('sill', 21, 11);

await finish(async () => {
  await continueFrom(from ? JSON.parse(fs.readFileSync(slot(PARTS[from]), 'utf8')) : st);
  let s = await settle();
  await part('flats', async () => {
    s = await to('oldharbour', 'dunn1');
    flag(s, 'saw_flats');
    if (s.map !== 'flats') fail(`the cart went to ${s.map}`);
    await shot('01-flats');
    // shut until somebody in Sill has been asked
    s = await go('flats', 22, 3);
    if (s.map !== 'flats' || s.flags.includes('saw_ftower')) fail('the tower let them in');
    s = await go('sill', 14, 16);
    await shot('02-sill');
    flag(s, 'b_devil');
    for (const n of ['jory', 'pip4', 'kilnman', 'packer', 'tamsin']) await to('sill', n);
    flag(await look(), 'tam_quest');
    flag(await go('sill_kiln', 6, 5), 'saw_tides');
    await shot('03-kiln');
    await to('sill_kiln', 'blower');
    flag(await to('sill', 'oda'), 'met_sill');
    await wear({ glasslance: 1900 });
    await camp();
    await to('flats', 'n_fla1');
    await hunt();
    await camp();
    tell('the flats', await look());
  });
  await part('cave', async () => {
    await to('glasscave', 'n_gls1');
    await hunt();
    await shot('04-cave');
    for (const c of ['n_gls2', 'n_gls3', 'n_gls4']) await to('glasscave', c);
    await wear({ kilncoat: 1800 });
    await camp();
    flag(await to('glasscave', 'undertow'), 'beat_undertow');
    flag(await go('glasscave', 29, 5), 'tam_found');
    flag(await to('sill', 'tamsin'), 'tam_done');
    tell('the cave', await look());
    await camp();
  });
  await part('tower', async () => {
    await to('ftower1', 'n_ftw1');
    await shot('05-tower');
    await hunt();
    await to('ftower1', 'n_ftw2');
    await shot('05-mirrors');
    for (const c of ['n_ftw3', 'n_ftw4']) await to('ftower2', c);
    await shot('06-beams');
    await hunt();
    for (const c of ['n_ftw5', 'n_ftw6', 'n_ftw7']) await to('ftower2', c);
    await hunt();
    await wear({ mirrorcloak: 1800 });
    tell('the beams', await look());
    await camp();
    // floor by floor, as every state of two floors of mirrors at once takes long to work out
    await go('ftower1', 16, 3);
    await go('ftower1b', 14, 3);
    await to('ftower3', 'n_ftw8');
    await shot('07-top');
    s = await to('ftower3', 'burning');
    flag(s, 'beat_glass');
    tell('boss', s);
    s = await to('ftower3', 'oda2');
    flag(s, 'ch4_done');
    if (s.map !== 'flats') fail(`the ending left the party in ${s.map}`);
    await shot('08-end');
    tell('the end', s);
  });
  await part('side', async () => {
    await camp();
    flag(await to('flats', 'devil'), 'beat_devil');
    await camp();
    s = await go('sill', 14, 16);
    flag(s, 'paid_devil');
    flag(s, 'b_thorn');
    flag(await to('flats', 'thorn'), 'beat_thorn');
    flag(await go('sill', 14, 16), 'paid_thorn');
    // the optional floor, room after room
    await to('coolhall', 'n_coo1');
    await shot('09-panes');
    for (const c of ['n_coo2', 'n_coo3', 'n_coo4']) await to('coolhall', c);
    await rest('sill', 21, 11);
    for (const n of ['oda', 'jory', 'pip4', 'kilnman', 'tamsin']) await to('sill', n);
    await to('flats', 'raker');
    s = await to('flats', 'dunn');
    if (s.map !== 'oldharbour') fail('the cart did not go back');
    tell('all of it', s);
  });
});
