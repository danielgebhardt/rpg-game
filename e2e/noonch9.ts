/**
 * The Long Noon, chapter 9, from the end of chapter 8 to its last line, with taps, real fights and every side quest.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first. SPOILERS in its screenshots (--shots).
 * --from=<part> picks up from the save the last run left at that part.
 */
import fs from 'node:fs';
import path from 'node:path';
import { newGame, newHero } from '../src/noon/rules/state';
import { continueFrom, fail, finish, flag, go, hunt, look, nurse, page, rest, settle, SHOTS, shot, tell, to, trade, wear } from './noonplay';

const st = newGame();
st.party = [
  newHero('maris', 31, { lancer: 800, thief: 400 }, { weapon: 'cutlass8', armor: 'oilskin8' }), newHero('smudge', 31, { mage: 800, cleric: 400 }, { weapon: 'pitchpipe', armor: 'choirgown' }),
  newHero('teo', 31, { cleric: 800, bellringer: 400 }, { weapon: 'silverlamp', armor: 'choirgown' }), newHero('juno', 31, { warrior: 800, lancer: 400 }, { weapon: 'moonsickle', armor: 'moonmail' }),
];
Object.assign(st, { map: 'moon1', x: 20, y: 33, gold: 26000, inv: { tonic: 14, strongtonic: 10, smelling: 5 }, charms: { tinrooster: 1, whistle: 1, level: 1 } });
st.flags.push('started', 'met_tobin', 'light_locked', 'smudge', 'light_open', 'saw_lever', 'beat_wickmoth', 'ch1_done', 'ch2_start', 'storm', 'landed', 'met_halfway', 'beat_doldrum', 'wind_back', 'ch2_done', 'ch3_start', 'saw_harbour', 'teo_joined', 'saw_shop', 'juno_city', 'juno_joined', 'beat_aurel', 'north_open', 'beat_engine', 'ch3_done', 'ch4_start', 'saw_flats', 'met_sill', 'saw_ftower', 'beat_glass', 'thread_1', 'ch4_done',
  'ch5_start', 'saw_orchard', 'met_eventide', 'beat_queen', 'honey_given', 'saw_trunk', 'beat_ever', 'thread_2', 'ch5_done', 'ch6_start', 'saw_under', 'met_ennelos', 'vote_a', 'vote_b', 'vote_c', 'nadir_open', 'beat_sunshade', 'thread_3', 'ch6_done',
  'saw_avenue', 'ch7_start', 'met_thimble', 'maze_open', 'beat_major', 'dinner_open', 'dinner_done', 'beat_firstnight', 'ch7_done',
  'ch8_start', 'saw_coast', 'saw_owl', 'saw_song', 'stair_open', 'saw_stair', 'beat_lure', 'met_moon', 'saw_moon2', 'beat_dark', 'ch8_done');

const PARTS = ['sky', 'gardens', 'palace', 'side'];
const from = Math.max(0, PARTS.indexOf(process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? ''));
const slot = (part: string) => path.join(SHOTS, `noonch9-${part}.json`);
const part = async (name: string, run: () => Promise<void>) => {
  if (PARTS.indexOf(name) < from) return;
  if (name !== PARTS[0]) fs.writeFileSync(slot(name), JSON.stringify(await page.evaluate(() => (window as any).__rpg.noon())));
  await run();
};
/** A night by the fire, and what a player with this much gold would buy before the next fight. */
const camp = async (map = 'cloudroad', x = 20, y = 28) => {
  await rest(map, x, y);
  await page.evaluate(() => {
    const st = (window as any).__rpg.noon();
    for (const [id, want, cost] of [['strongtonic', 10, 120], ['smelling', 4, 200]] as const) while ((st.inv[id] ?? 0) < want && st.gold >= cost) {
      st.gold -= cost;
      st.inv[id] = (st.inv[id] ?? 0) + 1;
    }
  });
};
const BOARD = ['loft', 20, 12] as [string, number, number];

await finish(async () => {
  await continueFrom(from ? JSON.parse(fs.readFileSync(slot(PARTS[from]), 'utf8')) : st);
  let s = await settle();
  await nurse();
  await part('sky', async () => {
    s = await to('moon1', 'moon');
    if (s.map !== 'cloudroad') fail('the Moon did not go up');
    flag(s, 'saw_sky');
    await shot('01-sky');
    // the Gardens' gate is a talk until there is something to hold on with
    await go('cloudroad', 41, 18);
    if ((await look()).map !== 'cloudroad') fail('the Gardens were open');
    // down again, and back
    await go('moon1', 21, 32);
    s = await to('moon1', 'moon');
    if (s.map !== 'cloudroad') fail('no way back up');
    await to('loft', 'corrie');
    flag(await look(), 'saw_loft');
    await shot('02-loft');
    for (const n of ['posy', 'aurel9b', 'pim9b', 'posy']) await to('loft', n);
    await go('loft', 16, 17);
    flag(await to('loft', 'fettle'), 'met_fettle');
    flag(await trade('lf_shop', 'mrsodd'), 'pair_quest');
    await wear({ boathook9: 9200, windwand: 9200 });
    await to('lf_inn', 'zeph');
    await to('lf_inn', 'n_lof3');
    tell('Loft', await look());
  });
  await part('gardens', async () => {
    await go('cloudroad', 24, 25);
    await hunt();
    await camp();
    flag(await go('garden1', 18, 30), 'saw_hang');
    await shot('03-gardens');
    for (const c of ['n_pair_a', 'n_gdn1', 'n_gdn2']) await to('garden1', c);
    for (const c of ['n_pair_b', 'n_gdn4']) await to('garden2', c);
    await wear();
    await camp('garden3', 13, 16);
    s = await to('garden3', 'weathercock');
    flag(s, 'beat_cock');
    await shot('04-roof');
    tell('first boss', s);
    await camp();
  });
  await part('palace', async () => {
    flag(await to('noon1', 'hal9'), 'met_hal9');
    await shot('05-palace');
    await hunt();
    for (const c of ['n_non1', 'n_pair_c']) await to('noon1', c);
    await go('noon2', 21, 26);
    await hunt();
    await to('noon2', 'n_non4');
    await wear();
    s = await to('noon3', 'likeness');
    flag(s, 'beat_like');
    flag(s, 'ch9_done');
    if (s.map !== 'cloudroad') fail('they did not come out');
    await shot('06-end');
    tell('the end', s);
  });
  await part('side', async () => {
    for (const n of ['halA', 'likeA']) await to('cloudroad', n);
    for (const n of ['fettle', 'corrie', 'posy', 'aurel9b', 'pim9b']) await to('loft', n);
    flag(await trade('lf_shop', 'mrsodd'), 'pair_done');
    s = await go(...BOARD);
    flag(s, 'b_kite');
    await camp('loft', 20, 17);
    flag(await to('cloudroad', 'bigkite'), 'beat_kite');
    await camp();
    s = await go(...BOARD);
    flag(s, 'paid_kite');
    flag(s, 'b_thunder');
    await camp('loft', 20, 17);
    flag(await to('cloudroad', 'thunderhead'), 'beat_thunder');
    flag(await go(...BOARD), 'paid_thunder');
    // the palace is still there, and so is the way down
    await go('noon1', 18, 28);
    await go('darkcoast', 24, 28);
    tell('all of it', await look());
  });
});
