/**
 * The Long Noon, chapter 10, from the end of chapter 9 to the credits and after, with taps, real fights and every side quest.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first. SPOILERS in its screenshots (--shots).
 * --from=<part> picks up from the save the last run left at that part.
 */
import fs from 'node:fs';
import path from 'node:path';
import { sleep } from './lib';
import { newGame, newHero } from '../src/noon/rules/state';
import { continueFrom, fail, finish, flag, go, hunt, key, look, nurse, page, press, rest, settle, SHOTS, shot, tell, to, top, trade, walkBeside, wear } from './noonplay';

const st = newGame();
st.party = [
  newHero('maris', 35, { lancer: 900, thief: 500 }, { weapon: 'boathook9', armor: 'patchmail' }), newHero('smudge', 35, { mage: 900, cleric: 500 }, { weapon: 'windwand', armor: 'cloudgown' }),
  newHero('teo', 35, { cleric: 900, bellringer: 500 }, { weapon: 'sunbeam9', armor: 'cloudgown' }), newHero('juno', 35, { warrior: 900, lancer: 500 }, { weapon: 'cockspur', armor: 'gildmail' }),
];
Object.assign(st, { map: 'cloudroad', x: 22, y: 12, gold: 30000, inv: { tonic: 14, strongtonic: 10, smelling: 5 }, charms: { tinrooster: 1, whistle: 1, level: 1 } });
st.flags.push('started', 'met_tobin', 'light_locked', 'smudge', 'light_open', 'saw_lever', 'beat_wickmoth', 'ch1_done', 'ch2_start', 'storm', 'landed', 'met_halfway', 'beat_doldrum', 'wind_back', 'ch2_done', 'ch3_start', 'saw_harbour', 'teo_joined', 'saw_shop', 'juno_city', 'juno_joined', 'beat_aurel', 'north_open', 'beat_engine', 'ch3_done', 'ch4_start', 'saw_flats', 'met_sill', 'saw_ftower', 'beat_glass', 'thread_1', 'ch4_done',
  'ch5_start', 'saw_orchard', 'met_eventide', 'beat_queen', 'honey_given', 'saw_trunk', 'beat_ever', 'thread_2', 'ch5_done', 'ch6_start', 'saw_under', 'met_ennelos', 'vote_a', 'vote_b', 'vote_c', 'nadir_open', 'beat_sunshade', 'thread_3', 'ch6_done',
  'saw_avenue', 'ch7_start', 'met_thimble', 'maze_open', 'beat_major', 'dinner_open', 'dinner_done', 'beat_firstnight', 'ch7_done',
  'ch8_start', 'saw_coast', 'saw_owl', 'saw_song', 'stair_open', 'saw_stair', 'beat_lure', 'met_moon', 'saw_moon2', 'beat_dark', 'ch8_done',
  'saw_sky', 'saw_loft', 'met_fettle', 'saw_hang', 'beat_cock', 'met_hal9', 'beat_like', 'ch9_done');

const PARTS = ['hills', 'works', 'walk', 'house', 'after'];
const from = Math.max(0, PARTS.indexOf(process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? ''));
const slot = (part: string) => path.join(SHOTS, `noonch10-${part}.json`);
const part = async (name: string, run: () => Promise<void>) => {
  if (PARTS.indexOf(name) < from) return;
  if (name !== PARTS[0]) fs.writeFileSync(slot(name), JSON.stringify(await page.evaluate(() => (window as any).__rpg.noon())));
  await run();
};
/** A night by the fire, and what a player with this much gold would buy before the next fight. */
const camp = async (map = 'westway', x = 22, y = 26) => {
  await rest(map, x, y);
  await page.evaluate(() => {
    const st = (window as any).__rpg.noon();
    for (const [id, want, cost] of [['strongtonic', 10, 120], ['smelling', 4, 200]] as const) while ((st.inv[id] ?? 0) < want && st.gold >= cost) {
      st.gold -= cost;
      st.inv[id] = (st.inv[id] ?? 0) + 1;
    }
  });
};
const BOARD = ['dimpsey', 21, 12] as [string, number, number];

await finish(async () => {
  await continueFrom(from ? JSON.parse(fs.readFileSync(slot(PARTS[from]), 'utf8')) : st);
  let s = await settle();
  await nurse();
  await part('hills', async () => {
    s = await to('cloudroad', 'halA');
    flag(s, 'ch10_start');
    if (s.map !== 'westway') fail('they did not come down');
    flag(s, 'saw_way');
    await shot('01-way');
    for (const n of ['noonA', 'halB']) await to('westway', n);
    await go('westway', 22, 24);
    await hunt();
    await camp();
    flag(await go('dimpsey', 18, 3), 'saw_dimpsey');
    await shot('02-dimpsey');
    flag(await to('dimpsey', 'madder'), 'met_madder');
    for (const n of ['taper', 'hark', 'wimple']) await to('dimpsey', n);
    flag(await to('dimpsey', 'tibb'), 'cricket_quest');
    flag(await to('dimpsey', 'twill'), 'star_quest');
    flag(await to('dimpsey', 'crickC'), 'crick_c');
    await trade('dm_shop', 'flitt');
    await wear({ lampiron: 12000, batonten: 12000 });
    await to('dm_inn', 'nod');
    flag(await go(...BOARD), 'b_owl');
    flag(await to('westway', 'crickA'), 'crick_a');
    await camp();
    flag(await to('westway', 'nightowl'), 'beat_owl');
    await camp();
    s = await go(...BOARD);
    flag(s, 'paid_owl');
    flag(s, 'b_dog');
    await camp();
    flag(await to('westway', 'longdog'), 'beat_dog');
    await camp();
    flag(await go(...BOARD), 'paid_dog');
    tell('the hills', s);
  });
  await part('works', async () => {
    await camp();
    flag(await go('works1', 18, 26), 'saw_works');
    await shot('03-works');
    await hunt();
    await to('works1', 'n_wrk1');
    flag(await to('works2', 'crickB'), 'crick_b');
    await wear();
    await camp();
    s = await to('works3', 'fiveminutes');
    flag(s, 'colors_on');
    if (s.map !== 'westway') fail('they did not come out');
    await shot('04-colors');
    tell('first boss', s);
    flag(await to('dimpsey', 'tibb'), 'crickets_done');
    await shot('05-crickets');
  });
  await part('walk', async () => {
    s = await to('westway', 'noonA');
    if (s.map !== 'sill') fail('the walk did not start');
    await shot('06-walk1');
    flag(await to('sill', 'jory'), 'look_jory');
    await to('sill', 'halW1');
    s = await to('sill', 'noonW1');
    if (s.map !== 'eventide') fail('no second stop');
    await shot('07-walk2');
    flag(await to('eventide', 'bedboy'), 'look_bedboy');
    s = await to('eventide', 'noonW2');
    if (s.map !== 'solenne') fail('no third stop');
    await shot('08-walk3');
    for (const n of ['aurel10', 'tarry10']) await to('solenne', n);
    flag(await look(), 'tarry_home');
    flag(await to('solenne', 'oldgent'), 'look_oldgent');
    s = await to('solenne', 'noonW3');
    if (s.map !== 'halfway') fail('no fourth stop');
    await shot('09-walk4');
    for (const n of ['halW4', 'odalys10', 'benna10']) await to('halfway', n);
    s = await to('halfway', 'noonW4');
    flag(s, 'house_open');
    if (s.map !== 'edge') fail('not at the edge');
    await shot('10-edge');
    tell('the walk', s);
    // back over the hills for the star's shawl
    flag(await to('dimpsey', 'twill'), 'star_done');
    await wear();
  });
  await part('house', async () => {
    for (const n of ['noonE', 'moonE', 'halE']) await to('edge', n);
    await camp('edge', 26, 17);
    flag(await go('sunhouse1', 18, 27), 'saw_house');
    await shot('11-house');
    await hunt();
    await to('sunhouse1', 'n_hou1');
    await camp('edge', 26, 17);
    await to('sunhouse2', 'n_hou4');
    await wear();
    flag(await to('sunhouse2', 'tidying'), 'beat_tidy');
    await camp('sunhouse3', 6, 19);
    await shot('12-bedroom');
    await to('sunhouse3', 'longnight');
    s = await settle(240_000);
    flag(s, 'ch10_done');
    if (s.map !== 'portwyn') fail('they did not get home');
    await shot('13-home');
    tell('the end', s);
  });
  await part('after', async () => {
    // a night of one's own choosing, at the first campfire there is
    await walkBeside('headland', 23, 18);
    await page.evaluate(() => (window as any).__rpg.world.tap(23, 18));
    await top('choose', 'campfire menu');
    if (!(await press('Wait for'))) fail('nothing to wait for');
    await sleep(300);
    if (!(await press('Night'))) fail('no night to wait for');
    await sleep(300);
    s = await settle();
    flag(s, 'hr_night');
    await shot('14-night');
    flag(await to('portwyn', 'boy'), 'now:boy');
    await shot('15-town-night');
    // the way up still works, and so does the way down (the voyage there is chapter 8's to check)
    await page.evaluate(() => {
      Object.assign((window as any).__rpg.noon(), { map: 'moon1', x: 20, y: 33 });
      return (window as any).__rpg.world.enter();
    });
    s = await to('moon1', 'moon');
    if (s.map !== 'cloudroad') fail('no way back up');
    // she has something to ask first, if nobody has asked it yet
    flag(await to('cloudroad', 'halA2'), 'chair_quest');
    s = await to('cloudroad', 'halA2');
    if (s.map !== 'westway') fail('no way back down');
    for (const n of ['madder', 'taper', 'tibb', 'twill', 'hark']) await to('dimpsey', n);
    await shot('16-dimpsey-night');
    await go('edge', 26, 16);
    await go('sunhouse1', 18, 27);
    tell('all of it', await look());
  });
});
