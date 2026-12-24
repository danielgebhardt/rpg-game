/** The Long Noon's battle music in the browser, in the look asked for (`--2d`): an ordinary fight, a boss and a great boss each get their own tune, and the map's comes back. */
import { newGame, newHero } from '../src/noon/rules/state';
import { NOON_MAPS } from '../src/noon/data/world';
import { sleep } from './lib';
import { continueFrom, fail, finish, page, settle, until } from './noonplay';

const st = newGame();
st.party = ['maris', 'smudge'].map((id) => newHero(id as 'maris', 50));
st.flags.push('started', 'met_nell', 'smudge_joined');
st.map = 'portwyn';
[st.x, st.y] = NOON_MAPS.portwyn.npcs.filter((n) => !n.wander).map((n) => [n.x, n.y + 1])[0];

const song = () => page.evaluate(() => (window as any).__rpg.currentMusic() as string);
await finish(async () => {
  await continueFrom(st);
  await settle();
  const home = await song();
  if (home !== NOON_MAPS.portwyn.music) fail(`the town plays ${home}`);
  for (const [troop, music, want] of [['oldpinch', undefined, 'noonBoss'], ['sunshade', undefined, 'noonGreat'], ['sunshade', 'noonLast', 'noonLast']] as const) {
    await page.evaluate(([troop, music]) => {
      const r = (window as any).__rpg;
      r.noonScripts.e2eMusic = async (c: any) => void (await c.battle(troop, { music }));
      void r.world.run('e2eMusic');
    }, [troop, music] as const);
    await until('window.__rpg.battle.on && !!window.__rpg.battle.b', `the fight with ${troop}`);
    const heard = await song();
    if (heard !== want) fail(`${troop} plays ${heard}, not ${want}`);
    console.log(`ok: ${troop}${music ? ' (asked for)' : ''} plays ${heard}`);
    // one blow ends it
    await page.evaluate(() => (window as any).__rpg.battle.b.foes.forEach((f: any) => (f.hp = 1)));
    for (let i = 0; i < 400 && (await page.evaluate(() => (window as any).__rpg.battle.on)); i++) {
      await page.keyboard.press('Enter');
      await sleep(60);
    }
    await settle();
    if ((await song()) !== home) fail(`after ${troop} the town plays ${await song()}`);
  }
});
