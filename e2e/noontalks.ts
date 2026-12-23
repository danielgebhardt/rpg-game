/**
 * The Long Noon's campfire talks, with taps: every one of them is had, one after another, and then the duets they teach turn up in a fight.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first. SPOILERS in its screenshots (--shots).
 */
import { newGame, newHero } from '../src/noon/rules/state';
import { continueFrom, fail, finish, hunt, key, leave, look, page, press, shot, tell, top, walkBeside, go } from './noonplay';
import { sleep } from './lib';
import { TALKS, talkFlag } from '../src/noon/story/talks';

const GEAR = { maris: { weapon: 'cutlass8', armor: 'oilskin8' }, smudge: { weapon: 'pitchpipe', armor: 'choirgown' }, teo: { weapon: 'silverlamp', armor: 'choirgown' }, juno: { weapon: 'moonsickle', armor: 'moonmail' } };
const st = newGame();
st.party = (['maris', 'smudge', 'teo', 'juno'] as const).map((id) => newHero(id, 30, { [{ maris: 'lancer', smudge: 'mage', teo: 'cleric', juno: 'warrior' }[id]]: 700 }, GEAR[id]));
Object.assign(st, { map: 'owlight', x: 20, y: 23, gold: 500, inv: { tonic: 20, strongtonic: 8 } });
st.flags.push('started', 'ch8_start', 'saw_coast', 'saw_owl', 'stair_open', ...new Set(TALKS.map((t) => t.from)));
const had = async () => (await look()).flags.filter((f: string) => f.startsWith('talk:')).length;

await finish(async () => {
  await continueFrom(st);
  await walkBeside('owlight', 21, 21);
  await page.evaluate(() => (window as any).__rpg.world.tap(21, 21));
  for (let n = 1; n <= TALKS.length; n++) {
    await top('choose', 'the campfire');
    await press('Talk');
    await sleep(500);
    if (n === 1) await shot('talks');
    await key('Enter');
    await top('say', 'a talk');
    for (let i = 0; i < 200 && (await look()).top === 'say'; i++) {
      await key('Enter');
      await sleep(60);
    }
    if ((await had()) !== n) fail(`talk ${n} left no mark: ${await had()}`);
  }
  await top('choose', 'the campfire again');
  if (await page.evaluate(() => [...document.querySelectorAll('.row')].some((r) => /^Talk/.test(r.textContent!)))) fail('there is still something to talk about');
  await leave();
  for (const t of TALKS) if (!(await look()).flags.includes(talkFlag(t))) fail(`missing ${talkFlag(t)}`);
  console.log('ok: all eighteen talks');
  await go('darkcoast', 20, 26);
  // the last battle is kept until the next: add up what every one of them saw
  await page.evaluate(() => {
    const w = window as any;
    w.__duets = {};
    setInterval(() => Object.assign(w.__duets, w.__rpg.battle.b?.dueted), 5);
  });
  await hunt();
  const seen = await page.evaluate(() => Object.keys((window as any).__duets));
  if (!seen.length) fail('nobody did a duet');
  console.log('ok: duets done in fights:', seen.join(', '));
  tell('talks', await look());
});
