/**
 * The Long Noon: a tap in town leads round people, even ones who step into the way or stand in the only way through,
 * and a tap on somebody who wanders off still ends in a talk. Needs `npm run build` and `npx tsx scripts/experiments.ts`.
 */
import { newGame } from '../src/noon/rules/state';
import { continueFrom, fail, finish, page, settle, until } from './noonplay';

const st = newGame();
Object.assign(st, { map: 'portwyn', x: 20, y: 20 });
st.flags.push('started', 'met_tobin', 'light_locked');
type Spot = [x: number, y: number];

await finish(async () => {
  await continueFrom(st);
  await settle();
  // everybody stands still, except where the test moves them; `who` is somebody who wanders
  const set = (me: Spot, who: Spot) => page.evaluate(([me, who]) => {
    const w = (window as any).__rpg.world;
    w.stop();
    for (const n of w.people) n.next = Infinity;
    const p = w.people.find((n: any) => n.def.wander);
    for (const [q, at] of [[w.me, me], [p, who]] as const) {
      Object.assign(q, { x: at[0], y: at[1], moving: false });
      w.sync(q);
    }
    w.moving = false;
    return p.def.id as string;
  }, [me, who] as [Spot, Spot]);
  const tap = (x: number, y: number) => page.evaluate(([x, y]) => (window as any).__rpg.world.tap(x, y), [x, y]);
  const me = () => page.evaluate(() => {
    const w = (window as any).__rpg.world;
    return `${w.me.x},${w.me.y}`;
  });
  const arrive = async (x: number, y: number, what: string) => {
    await until(`(() => { const w = window.__rpg.world; return !w.moving && !w.path.length; })()`, what);
    if ((await me()) !== `${x},${y}`) fail(`${what}: stopped at ${await me()}, not ${x},${y}`);
    console.log(`ok: ${what}`);
  };
  // the road down the middle of town is two wide
  await set([22, 18], [22, 15]);
  await tap(22, 12);
  await arrive(22, 12, 'round somebody standing on the way');

  await set([22, 18], [30, 18]);
  await tap(22, 12);
  await page.evaluate(() => {
    const w = (window as any).__rpg.world;
    const p = w.people.find((n: any) => n.def.wander);
    Object.assign(p, { x: 22, y: 15 });
    w.sync(p);
  });
  await arrive(22, 12, 'round somebody who stepped into the way');

  // walled in on every side but the one where somebody stands
  await set([22, 18], [22, 17]);
  await page.evaluate(() => {
    const w = (window as any).__rpg.world;
    for (const [x, y] of [[21, 18], [23, 18], [22, 19]]) w.cells[y][x] = { ...w.cells[y][x], solid: true };
  });
  await tap(22, 12);
  await arrive(22, 12, 'past somebody in the only way through');

  await set([22, 12], [22, 6]);
  await tap(22, 6);
  await page.evaluate(() => {
    const w = (window as any).__rpg.world;
    const p = w.people.find((n: any) => n.def.wander);
    Object.assign(p, { x: 22, y: 4 });
    w.sync(p);
  });
  await until(`window.__rpg.world.ui.top === 'say'`, 'talking to somebody who walked off');
  console.log('ok: talks to somebody who walked off');
});
