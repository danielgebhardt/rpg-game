/** Plays The Long Noon in a browser as a player would: taps, real fights, doors and levers. Used by the chapter play-throughs. */
import fs from 'node:fs';
import path from 'node:path';
import { NOON_MAPS } from '../src/noon/data/world';
import { ITEMS } from '../src/noon/data/items';
import type { NoonState } from '../src/noon/rules/state';
import { route, type Place } from '../tests/noonwalk';
import { phone, serve, sleep, tapGame } from './lib';

const NAME = path.basename(process.argv[1], '.ts');
export const SHOTS = path.join(import.meta.dirname, 'shots');
const shots = process.argv.includes('--shots');
fs.mkdirSync(SHOTS, { recursive: true });
export const srv = await serve();
export const { browser, page, errors } = await phone();
export const fail = (m: string): never => {
  throw new Error(m);
};
export const shot = async (n: string) => shots && (await page.screenshot({ path: path.join(SHOTS, `${NAME}-${n}.png`) }));
export const key = async (...ks: string[]) => {
  for (const k of ks) {
    await page.keyboard.press(k);
    await sleep(45);
  }
};
export const until = (f: string, what: string, timeout = 20_000) => page.waitForFunction(f, undefined, { timeout }).catch(() => fail(`timed out: ${what}`));

export const look = () => page.evaluate(() => {
  const r = (window as any).__rpg;
  const st = r.noon();
  const w = r.world;
  const dial: boolean = r.game.scene.isActive('dial');
  const roam: boolean = r.game.scene.isActive('roam');
  return {
    dial, roam, title: r.game.scene.isActive('title') as boolean, top: (dial ? r.battle?.ui?.top : roam ? w?.ui?.top : '') ?? '' as string,
    over: dial ? r.battle?.b?.over : undefined, auto: dial ? r.battle?.mode : undefined,
    still: roam && !w.busy && !w.moving && !w.path.length && !w.goal,
    map: st.map as string, x: st.x as number, y: st.y as number, flags: st.flags as string[], gold: st.gold as number,
    party: st.party.map((h: any) => ({ id: h.id, level: h.level, hp: h.hp, gear: h.gear })) as { id: string; level: number; hp: number; gear: Record<string, string> }[], inv: st.inv as Record<string, number>,
  };
});
export type Now = Awaited<ReturnType<typeof look>>;
const started = Date.now();
let fights = 0;
let inFight = false;
/** lines read so far */
let read = 0;

/** Reads on, fights on, and stops when the party stands idle (or a menu that isn't a yes/no is up). */
export async function settle(ms = 120_000): Promise<Now> {
  const end = Date.now() + ms;
  let quiet = 0;
  while (Date.now() < end) {
    const s = await look();
    if (s.title) fail('lost a fight and was sent back to the opening screen');
    if ((await page.evaluate(() => (window as any).__rpg.world?.cameras?.main?.zoom ?? 1)) !== 1 && !s.dial && !s.top && s.still) fail('the map stayed zoomed in');
    if (errors.length) fail(`page errors:\n${errors.join('\n')}`);
    if (s.dial) {
      if (!inFight) fights++;
      inFight = true;
      if (s.top === 'say') await key('Enter');
      else if (s.top === 'choose' && !s.over) {
        const b = await page.evaluate(() => (window as any).__rpg.battle.buttons.find((q: any) => q.id === 'allout')?.r);
        if (b) await tapGame(page, b.x + b.w / 2, b.y + b.h / 2);
      }
      // All out never heals, so drink a tonic for it as a player would (without spending the turn)
      await page.evaluate(() => {
        const b = (window as any).__rpg.battle?.b;
        for (const h of b?.over ? [] : b?.heroes ?? []) if (h.hp > 0 && h.hp < h.mhp * 0.4 && b.inv.tonic > 0) {
          h.hp = Math.min(h.mhp, h.hp + Math.max(40, h.mhp * 0.4));
          if (!--b.inv.tonic) delete b.inv.tonic;
        }
      });
      quiet = 0;
    } else {
      inFight = false;
      if (s.top === 'say' || s.top === 'choose') {
        read++;
        await key('Enter');
      }
      if (!s.top && s.still) quiet++;
      else quiet = 0;
      if (quiet >= 3) return s;
    }
    await sleep(25);
  }
  return fail('never settled');
}
/** What a player does between fights: drinks a tonic when hurt. */
export const mend = () => page.evaluate(() => {
  const st = (window as any).__rpg.noon();
  for (const h of st.party) while (h.hp < 45 + h.level * 4 && st.inv.tonic > 0) {
    h.hp += 40;
    if (!--st.inv.tonic) delete st.inv.tonic;
  }
});
/** Goes up to every foe roaming this map, as most players would, resting nowhere. */
export async function hunt() {
  for (let n = 0; n < 40; n++) {
    await settle();
    await mend();
    const left = await page.evaluate(() => {
      const w = (window as any).__rpg.world;
      const b = w.beasts.filter((q: any) => q.spr.visible && !q.spot.still && !q.lost);
      if (!b.length) return 0;
      const near = b.sort((p: any, q: any) => Math.abs(p.x - w.me.x) + Math.abs(p.y - w.me.y) - Math.abs(q.x - w.me.x) - Math.abs(q.y - w.me.y))[0];
      // one across water that can't be walked to is left alone
      near.tries = (near.tries ?? 0) + 1;
      if (near.tries > 8) near.lost = true;
      w.tap(near.x, near.y);
      return b.length;
    });
    if (!left) return;
    await sleep(70);
  }
}
const LEVERS = new Set(Object.values(NOON_MAPS).flatMap((m) => m.levers ?? []).map((l) => l.flag));
const levers = (f: string[]) => f.filter((q) => LEVERS.has(q)).sort();
const story = (f: string[]) => f.filter((q) => !LEVERS.has(q));

/** Walks up to something, through doors and past levers, then taps it. */
export async function go(map: string, x: number, y: number) {
  for (let n = 0; n < 60; n++) {
    const s = await settle();
    await mend();
    const here: Place = { map: s.map, x: s.x, y: s.y, l: levers(s.flags) };
    const way = route(story(s.flags), here, map, x, y);
    // the next thing that taps alone can't cross: a door, or a lever to pull
    const i = way.findIndex((p, k) => k > 0 && (p.map !== way[k - 1].map || p.l.join() !== way[k - 1].l.join()));
    if (i < 0) {
      const last = way.at(-1)!;
      if (last.x === s.x && last.y === s.y) {
        await page.evaluate(([a, b]) => (window as any).__rpg.world.tap(a, b), [x, y]);
        await sleep(70);
        return settle();
      }
      await page.evaluate(([a, b]) => (window as any).__rpg.world.tap(a, b), [last.x, last.y]);
    } else {
      const at = way[i - 1];
      let to = [at.x, at.y];
      if (at.x === s.x && at.y === s.y) {
        const flag = [...way[i].l, ...at.l].find((f) => way[i].l.includes(f) !== at.l.includes(f));
        const l = NOON_MAPS[at.map].levers?.find((q) => q.flag === flag);
        if (!l) fail(`stood on a way out of ${at.map} and nothing happened`);
        to = [l!.x, l!.y];
      }
      await page.evaluate(([a, b]) => (window as any).__rpg.world.tap(a, b), to);
    }
    await sleep(70);
  }
  return fail(`never got to ${map} ${x},${y}`);
}
export const to = async (map: string, id: string) => {
  const m = NOON_MAPS[map];
  const n = m.npcs.find((q) => q.id === id);
  if (n?.wander) {
    // someone who walks about has to be caught up with
    await walkBeside(map, n.x, n.y);
    const before = read;
    for (let i = 0; i < 20; i++) {
      await page.evaluate((id) => {
        const w = (window as any).__rpg.world;
        const p = w.people.find((q: any) => q.def.id === id);
        w.tap(p.x, p.y);
      }, id);
      await sleep(70);
      const s = await settle();
      if (read > before) return s;
    }
    return fail(`never caught ${id}`);
  }
  const o = [...m.npcs, ...m.chests, ...(m.foes ?? [])].find((q) => q.id === id)!;
  return go(map, o.x, o.y);
};
export const flag = (s: Now, f: string) => s.flags.includes(f) || fail(`flag ${f} not set`);
export const tell = (what: string, s: Now) => console.log(`${Math.round((Date.now() - started) / 1000)}s ${what}: ${s.party.map((h) => `${h.id} L${h.level} ${h.hp}hp`).join(', ')}, ${s.gold} G, ${fights} fights`);
/** Backs out of every menu. */
export async function leave() {
  for (let i = 0; i < 8 && (await look()).top === 'choose'; i++) {
    await key('Escape');
    await sleep(150);
  }
  return settle();
}
/** As `go`, without the tap at the end. */
export async function walkBeside(map: string, x: number, y: number) {
  for (let n = 0; n < 60; n++) {
    const s = await settle();
    const way = route(story(s.flags), { map: s.map, x: s.x, y: s.y, l: levers(s.flags) }, map, x, y);
    if (way.length === 1) return;
    const i = way.findIndex((p, k) => k > 0 && p.map !== way[k - 1].map);
    const p = i < 0 ? way.at(-1)! : way[i - 1];
    await page.evaluate(([a, b]) => (window as any).__rpg.world.tap(a, b), [p.x, p.y]);
    await sleep(70);
  }
}

// the game's clock runs four times as fast, so a chapter takes minutes
await page.addInitScript(`{
  const now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), later = window.setTimeout.bind(window);
  const date = Date.now.bind(Date), t0 = date();
  performance.now = () => now() * 4;
  Date.now = () => t0 + (date() - t0) * 4;
  window.requestAnimationFrame = (f) => raf((t) => f(t * 4));
  window.setTimeout = (f, ms, ...a) => later(f, (ms || 0) / 4, ...a);
}`);

/** Rests at the campfire. */
export async function rest(map: string, x: number, y: number) {
  await walkBeside(map, x, y);
  await page.evaluate(([a, b]) => (window as any).__rpg.world.tap(a, b), [x, y]);
  await until(`window.__rpg.world.ui.top === 'choose'`, 'campfire menu');
  await shot('camp');
  await key('Enter');
  await sleep(2500);
  await until(`window.__rpg.world.ui.top === 'choose'`, 'campfire menu again');
  const s = await leave();
  if (s.party.some((h) => h.hp <= 1)) fail('resting did not heal');
  return s;
}

/** Buys and wears the best there is, as a player with this much gold would, and stocks up: All out plays far worse than a person. */
const score = Object.fromEntries(Object.values(ITEMS).filter((i) => i.stats).map((i) => [i.id, [i.kind, i.stats!.atk ?? 0, i.stats!.mag ?? 0, (i.stats!.def ?? 0) * 2 + (i.stats!.mdef ?? 0), (i.stats!.def ?? 0) + (i.stats!.mdef ?? 0) * 2]]));
export const wear = (buy: Record<string, number> = {}) => page.evaluate(([score, buy]) => {
  const st = (window as any).__rpg.noon();
  for (const [id, cost] of Object.entries(buy)) if (st.gold >= cost) {
    st.gold -= cost;
    st.inv[id] = (st.inv[id] ?? 0) + 1;
  }
  st.inv.tonic = 20;
  for (const h of st.party) for (const slot of ['weapon', 'armor']) {
    // Maris and Juno swing, Smudge and Teo cast
    const swings = h.id === 'maris' || h.id === 'juno';
    const k = slot === 'weapon' ? (swings ? 1 : 2) : swings ? 3 : 4;
    for (const id of Object.keys(st.inv)) if (score[id]?.[0] === slot && score[id][k] > (score[h.gear[slot]]?.[k] ?? -1)) {
      if (h.gear[slot]) st.inv[h.gear[slot]] = (st.inv[h.gear[slot]] ?? 0) + 1;
      if (!--st.inv[id]) delete st.inv[id];
      h.gear[slot] = id;
    }
  }
}, [score, buy] as [Record<string, (string | number)[]>, Record<string, number>]);
/** Opens the page with this save in the autosave slot, and continues it. */
export async function continueFrom(st: NoonState) {
  await page.addInitScript(`if (!localStorage.getItem('dawnshard2.autosave.v1')) localStorage.setItem('dawnshard2.autosave.v1', ${JSON.stringify(JSON.stringify({ ...st, savedAt: 1 }))})`);
  await page.goto(`${srv.url}experiments/long-noon/`);
  await until(`window.__rpg?.game?.scene?.isActive('title')`, 'opening screen');
  await sleep(500);
  const h = await page.evaluate(() => (window as any).__rpg.game.scale.gameSize.height);
  await tapGame(page, 100, h * 0.9);
  await sleep(400);
  await key('Enter');
  await until(`window.__rpg.game.scene.isActive('roam')`, 'Continue');
}
/** Ends a run: the failure, if there was one, with a picture and the state of play. */
export async function finish(run: () => Promise<void>) {
  try {
    await run();
    console.log(`${NAME}: ok`);
  } catch (e) {
    await page.screenshot({ path: path.join(SHOTS, `${NAME}-fail.png`) });
    console.error(e, errors, JSON.stringify(await look().catch(() => null)));
    process.exitCode = 1;
  } finally {
    await browser.close();
    srv.close();
  }
}
