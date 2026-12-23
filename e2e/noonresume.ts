/**
 * The Long Noon: closing the app in the middle of a scene that a chapter hangs on. Continue has to play the scene again, set
 * what it sets, and not play it a third time. Needs `npm run build` and `npx tsx scripts/experiments.ts` first.
 */
import { sleep } from './lib';
import { continueFrom, enter, fail, finish, key, page, settle, top } from './noonplay';
import { newGame, newHero } from '../src/noon/rules/state';

const st = newGame();
st.party = [newHero('maris', 30), newHero('smudge', 30)];
st.map = 'portwyn';
st.flags.push('started', 'ch1_done');

/** scene, the flag it leaves behind, where it plays, what has happened before it */
const SCENES: [string, string, [string, number, number], string[]][] = [
  ['ch2Sea', 'ch2_start', ['helping', 10, 13], ['ch2_start']],
  ['ch2End', 'ch2_done', ['helping', 10, 13], ['ch2_start', 'storm', 'storm_1', 'storm_2', 'storm_3', 'landed', 'wind_back']],
  ['ch7End', 'ch7_done', ['avenue', 23, 10], ['ch2_done', 'saw_avenue', 'beat_firstnight']],
  ['theSong', 'stair_open', ['darkcoast', 39, 29], ['ch7_done', 'saw_coast', 'met_ebba']],
  ['ch8End', 'ch8_done', ['moon1', 20, 32], ['ch7_done', 'saw_coast', 'saw_moon', 'beat_dark', 'choir_up']],
];
const auto = () => page.evaluate(() => JSON.parse(localStorage.getItem('dawnshard2.autosave.v1')!));
const closeAndGoOn = async (id: string, flag: string) => {
  await top('say', `${id} begins`);
  await key('Enter', 'Enter');
  if ((await auto()).then !== id) fail(`the save made during ${id} doesn't know it`);
  await page.reload();
  await enter('Continue');
  await top('say', `${id} begins again`);
  const s = await settle();
  if (!s.flags.includes(flag)) fail(`${flag} never came after closing the app during ${id}`);
  const a = await auto();
  if (a.then || !a.flags.includes(flag)) fail(`${id} is not over in the save`);
  console.log(`ok: ${id}`);
};

await finish(async () => {
  await continueFrom(st);
  await settle();
  for (const [id, flag, [map, x, y], flags] of SCENES) {
    await page.evaluate(([id, map, x, y, flags]) => {
      const r = (window as any).__rpg;
      const now = r.noon();
      now.flags = ['started', 'ch1_done', ...flags];
      void r.world.warp(map, x, y, 'up', id);
    }, [id, map, x, y, flags] as const);
    await closeAndGoOn(id, flag);
  }
  // the scene after the last of the three fights on deck
  await page.evaluate(() => {
    const r = (window as any).__rpg;
    r.noon().flags = ['started', 'ch1_done', 'ch2_start', 'storm', 'storm_1', 'storm_2'];
    void r.world.warp('helping', 10, 13, 'up');
  });
  await page.waitForFunction(() => { const w = (window as any).__rpg.world; return w.map.id === 'helping' && !w.busy; });
  await sleep(300);
  await page.evaluate(() => { const w = (window as any).__rpg.world; w.busy = true; void w.beaten(w.beasts.find((b: any) => b.spot.id === 's3')); });
  await closeAndGoOn('stormCheck', 'landed');
});
