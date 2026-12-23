/**
 * The Long Noon, chapter 2, from the end of chapter 1 to its last line, with taps, real fights and every side quest.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first. SPOILERS in its screenshots (--shots).
 */
import fs from 'node:fs';
import path from 'node:path';
import { newGame, newHero } from '../src/noon/rules/state';
import { continueFrom, fail, finish, flag, go, hunt, look, page, rest, settle, SHOTS, shot, tell, to, wear } from './noonplay';

const st = newGame();
st.party = [newHero('maris', 6, { lancer: 90, thief: 45 }, { weapon: 'keeperspole', armor: 'crabplate' }), newHero('smudge', 6, { mage: 90, cleric: 45 }, { weapon: 'tallow', armor: 'smokedcloak' })];
Object.assign(st, { map: 'portwyn', x: 20, y: 25, gold: 500, inv: { tonic: 14 }, charms: { tinrooster: 1 } });
st.flags.push('started', 'met_tobin', 'light_locked', 'smudge', 'light_open', 'saw_lever', 'beat_wickmoth', 'ch1_done');
// each part leaves its save beside the screenshots, and --from=<part> picks up there after a failure
const PARTS = ['sea', 'town', 'strand', 'becalmed', 'cold'];
const from = Math.max(0, PARTS.indexOf(process.argv.find((a) => a.startsWith('--from='))?.slice(7) ?? 'sea'));
const slot = (part: string) => path.join(SHOTS, `noonch2-${part}.json`);
if (from) Object.assign(st, JSON.parse(fs.readFileSync(slot(PARTS[from]), 'utf8')));
const part = async (name: string, run: () => Promise<void>) => {
  if (PARTS.indexOf(name) < from) return;
  if (name !== 'sea') fs.writeFileSync(slot(name), JSON.stringify(await page.evaluate(() => (window as any).__rpg.noon())));
  await run();
};

const camp = () => rest('strand', 19, 20);

await finish(async () => {
  await continueFrom(st);
  let s = await settle();
  await part('sea', async () => {
    s = await to('portwyn', 'bram_dock');
    flag(s, 'ch2_start');
    if (s.map !== 'helping') fail('did not sail');
    await shot('01-deck');
    await to('helping', 'pim_deck');
    s = await go('helping', 9, 2);
    flag(s, 'storm');
    await shot('02-storm');
    await hunt();
    s = await settle();
    flag(s, 'landed');
    tell('the crossing', s);
    await shot('03-halfway');
  });
  await part('town', async () => {
    for (const n of ['gardener', 'lamplighter', 'kid', 'bram2', 'n_half1', 'n_half2']) await to('halfway', n);
    s = await go('halfway', 20, 14);
    s = await to('hw_hall', 'odalys');
    await shot('04-hall');
    flag(s, 'met_halfway');
    await to('hw_vex', 'vex');
    await shot('05-vex');
    flag(await to('halfway', 'ines'), 'letters_quest');
    flag(await to('halfway', 'rafe'), 'rafe_asleep');
    if (!(await to('halfway', 'pim2')).inv.coffee) fail('no coffee');
    flag(await to('halfway', 'rafe'), 'letter_back');
    s = await to('halfway', 'ines');
    flag(s, 'letters_done');
    flag(await go('halfway', 20, 14), 'b_bosun');
    await wear({ marlinspike: 320, sailcoat: 300 });
  });
  await part('strand', async () => {
    await to('strand', 'rower');
    await shot('06-strand');
    await hunt();
    s = await camp();
    tell('the Strand', s);
    s = await to('strand', 'bosun');
    flag(s, 'beat_bosun');
    tell('first bounty', s);
    await go('halfway', 20, 14);
    await wear({ nightcandle: 320, quiltcoat: 310, sailcoat: 300 });
    await camp();

  });
  await part('becalmed', async () => {
    await to('becalm1', 'n_bec1');
    await shot('07-becalmed');
    await hunt();
    for (const c of ['n_bec2', 'n_bec3']) await to('becalm1', c);
    await wear();
    await to('becalm2', 'n_bec4');
    await hunt();
    for (const c of ['n_bec5', 'n_bec6', 'n_bec7']) await to('becalm2', c);
    await shot('08-inner');
    await wear();
    tell('the Becalmed', await look());
    await camp();
    await to('becalm3', 'n_bec8');
    await wear();
    await camp();
    tell('before the boss', await look());
    s = await to('becalm3', 'doldrum');
    flag(s, 'beat_doldrum');
    await shot('09-wind');
    tell('boss', s);
    if (!((s.inv.shiplog ?? 0) >= 3)) fail(`only ${s.inv.shiplog} logs`);
    await camp();
    flag(await to('hw_vex', 'vex'), 'logs_done');

  });
  await part('cold', async () => {
    s = await to('coldside2', 'penumbra');
    await shot('10-cold');
    flag(s, 'pen_met');
    await hunt();
    await to('coldside1', 'n_cold1');
    await hunt();
    for (const c of ['n_cold2', 'n_cold3']) await to('coldside1', c);
    for (const c of ['n_cold4', 'n_cold5']) await to('coldside2', c);
    await wear();
    await camp();
    s = await to('coldside1', 'mooneel');
    flag(s, 'beat_mooneel');
    tell('second bounty', s);
    await camp();
    s = await to('coldside2', 'longsleep');
    flag(s, 'beat_longsleep');
    tell('the cave', s);
    s = await to('coldside2', 'penumbra');
    flag(s, 'pen_done');
    s = await go('halfway', 20, 14);
    for (const f of ['paid_bosun', 'paid_eel']) flag(s, f);

    flag(await to('hw_hall', 'odalys'), 'wind_back');
    s = await to('halfway', 'bram2');
    flag(s, 'ch2_done');
    await shot('11-end');
    tell('the end', s);
    if (s.map !== 'helping') fail(`the ending left the party in ${s.map}`);
    // and back the way they came
    s = await to('helping', 'bram_wheel');
    if (s.map !== 'halfway') fail('Bram would not sail back');
  });
});
