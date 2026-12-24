/**
 * The Long Noon, chapter 3, from the end of chapter 2 to its last line, with taps, real fights and every side quest.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first. SPOILERS in its screenshots (--shots).
 * --from=<part> picks up from the save the last run left at that part.
 */
import fs from 'node:fs';
import path from 'node:path';
import { newGame, newHero } from '../src/noon/rules/state';
import { continueFrom, fail, finish, flag, go, hunt, look, rest, settle, SHOTS, shot, tell, to, walkBeside, wear, page } from './noonplay';
import { sleep } from './lib';

const st = newGame();
st.party = [newHero('maris', 11, { lancer: 220, thief: 110 }, { weapon: 'harpoon', armor: 'sailcoat' }), newHero('smudge', 11, { mage: 220, cleric: 110 }, { weapon: 'dreamstaff', armor: 'starcoat' })];
Object.assign(st, { map: 'helping', x: 10, y: 14, gold: 2500, inv: { tonic: 14 }, charms: { tinrooster: 1, whistle: 1 } });
st.flags.push('started', 'met_tobin', 'light_locked', 'smudge', 'light_open', 'saw_lever', 'beat_wickmoth', 'ch1_done', 'ch2_start', 'storm', 'storm_1', 'storm_2', 'storm_3', 'landed', 'met_halfway', 'saw_strand', 'beat_doldrum', 'wind_back', 'ch2_done', 'pen_done');

const PARTS = ['harbour', 'city', 'meridian', 'side'];
const from = Math.max(0, PARTS.indexOf(process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? ''));
const slot = (part: string) => path.join(SHOTS, `noonch3-${part}.json`);
const part = async (name: string, run: () => Promise<void>) => {
  if (PARTS.indexOf(name) < from) return;
  if (name !== PARTS[0]) fs.writeFileSync(slot(name), JSON.stringify(await page.evaluate(() => (window as any).__rpg.noon())));
  await run();
};
const camp = () => rest('oldharbour', 15, 17);

await finish(async () => {
  await continueFrom(from ? JSON.parse(fs.readFileSync(slot(PARTS[from]), 'utf8')) : st);
  let s = await settle();
  await part('harbour', async () => {
    s = await to('helping', 'juno_deck');
    flag(s, 'ch3_start');
    flag(s, 'saw_harbour');
    await shot('01-harbour');
    // the arch turns them round until he is with them
    await walkBeside('oldharbour', 30, 9);
    await page.evaluate(() => (window as any).__rpg.world.tap(30, 4));
    await sleep(300);
    s = await settle();
    if (s.map !== 'oldharbour' || s.x !== 30 || s.y !== 7) fail(`through the arch without him: ${s.map} ${s.x},${s.y}`);
    s = await to('oldharbour', 'teo');
    flag(s, 'teo_joined');
    if (s.party.length !== 3) fail('nobody joined');
    for (const c of ['n_har1', 'n_har2', 'n_har3', 'halla']) await to('oldharbour', c);
    flag(await look(), 'hb_forge');
    await shot('02-forge');
    await wear({});
    await camp();
    await to('cistern1', 'n_cis1');
    await shot('03-cistern');
    await hunt();
    await to('cistern1', 'n_cis2');
    await hunt();
    await to('cistern1', 'n_cis3');
    await hunt();
    await wear({});
    await to('cistern2', 'n_cis4');
    await hunt();
    await to('cistern2', 'n_cis5');
    s = await go('sol_clock', 10, 7);
    flag(s, 'saw_shop');
    await shot('04-shop');
    tell('under the city', s);
  });
  await part('city', async () => {
    for (const n of ['crier', 'fruit', 'hats', 'noble', 'gateguard']) await to('solenne', n);
    await shot('05-city');
    flag(await to('sol_lio', 'lio'), 'lio_quest');
    await wear({ sunblade: 780, whitemail: 740 });
    flag(await to('solenne', 'juno'), 'juno_city');
    await camp();
    s = await to('solenne', 'doorguard');
    flag(s, 'beat_aurel');
    if (s.party.length !== 4) fail('nobody joined');
    tell('the door', s);
    await shot('06-door');
    s = await go('oldharbour', 21, 14);
    await camp();
  });
  await part('meridian', async () => {
    await wear({ prismstaff: 800, gauzerobe: 740 });
    await to('meridian1', 'n_mer1');
    await shot('07-meridian');
    await hunt();
    await to('meridian1', 'n_mer2');
    await wear({});
    await to('meridian2', 'clerk');
    await hunt();
    for (const c of ['n_mer3', 'n_mer4', 'n_mer5']) {
      await to('meridian2', c);
      await hunt();
    }
    await shot('08-registry');
    await wear({});
    tell('the registry', await look());
    await camp();
    await to('meridian3', 'n_mer6');
    await to('meridian3', 'n_mer7');
    await shot('09-top');
    s = await to('meridian3', 'engine');
    flag(s, 'beat_engine');
    tell('boss', s);
    s = await to('meridian3', 'ysolt');
    flag(s, 'ch3_done');
    if (s.map !== 'oldharbour') fail(`the ending left the party in ${s.map}`);
    if (!(await page.evaluate(() => (window as any).__rpg.noon().callings.includes('sunwright')))) fail('no new calling');
    await shot('10-end');
    tell('the end', s);
  });
  await part('side', async () => {
    flag(await to('cistern1', 'lioshade'), 'lio_found');
    flag(await to('sol_lio', 'lio'), 'lio_done');
    await camp();
    // the board: each visit pays what is owed, then Enter takes the first thing on it
    flag(await go('oldharbour', 21, 14), 'b_drain');
    flag(await to('cistern2', 'drain'), 'beat_drain');
    await camp();
    s = await go('oldharbour', 21, 14);
    flag(s, 'paid_drain');
    flag(s, 'b_taxman');
    flag(await to('solenne', 'taxman'), 'beat_taxman');
    s = await go('oldharbour', 21, 14);
    flag(s, 'paid_taxman');
    await page.evaluate(() => void ((window as any).__rpg.noon().gold += 3000));
    for (let i = 0; i < 3 && !s.flags.includes('hb_clock'); i++) s = await go('oldharbour', 21, 14);
    for (const f of ['hb_kitchen', 'hb_forge', 'hb_clock']) flag(s, f);
    await shot('11-rebuilt');
    for (const n of ['pen3', 'ysolt3', 'keeper4', 'boy4']) await to('oldharbour', n);
    tell('all of it', s);
  });
});
