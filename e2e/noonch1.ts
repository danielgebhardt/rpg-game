/**
 * The Long Noon, chapter 1, played from New Game to its last line with taps and real fights, side quests included.
 * Needs `npm run build` and `npx tsx scripts/experiments.ts` first. SPOILERS in its screenshots (--shots).
 */
import fs from 'node:fs';
import path from 'node:path';
import { NOON_MAPS } from '../src/noon/data/maps';
import { route, type Place } from '../tests/noonwalk';
import { phone, serve, sleep, tapGame } from './lib';

const SHOTS = path.join(import.meta.dirname, 'shots');
const shots = process.argv.includes('--shots');
fs.mkdirSync(SHOTS, { recursive: true });
const srv = await serve();
const { browser, page, errors } = await phone();
const fail = (m: string): never => {
  throw new Error(m);
};
const shot = async (n: string) => shots && (await page.screenshot({ path: path.join(SHOTS, `noonch1-${n}.png`) }));
const key = async (...ks: string[]) => {
  for (const k of ks) {
    await page.keyboard.press(k);
    await sleep(45);
  }
};
const until = (f: string, what: string, timeout = 20_000) => page.waitForFunction(f, undefined, { timeout }).catch(() => fail(`timed out: ${what}`));

const look = () => page.evaluate(() => {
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
type Now = Awaited<ReturnType<typeof look>>;
const started = Date.now();
let fights = 0;
let inFight = false;

/** Reads on, fights on, and stops when the party stands idle (or a menu that isn't a yes/no is up). */
async function settle(ms = 120_000): Promise<Now> {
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
          h.hp = Math.min(h.mhp, h.hp + 40);
          if (!--b.inv.tonic) delete b.inv.tonic;
        }
      });
      quiet = 0;
    } else {
      inFight = false;
      if (s.top === 'say' || s.top === 'choose') await key('Enter');
      if (!s.top && s.still) quiet++;
      else quiet = 0;
      if (quiet >= 3) return s;
    }
    await sleep(25);
  }
  return fail('never settled');
}
/** What a player does between fights: drinks a tonic when hurt. */
const mend = () => page.evaluate(() => {
  const st = (window as any).__rpg.noon();
  for (const h of st.party) while (h.hp < 45 + h.level * 4 && st.inv.tonic > 0) {
    h.hp += 40;
    if (!--st.inv.tonic) delete st.inv.tonic;
  }
});
/** Goes up to every foe roaming this map, as most players would, resting nowhere. */
async function hunt() {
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
const levers = (f: string[]) => f.filter((q) => q.startsWith('sh')).sort();
const story = (f: string[]) => f.filter((q) => !q.startsWith('sh'));

/** Walks up to something, through doors and past levers, then taps it. */
async function go(map: string, x: number, y: number) {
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
const to = (map: string, id: string) => {
  const m = NOON_MAPS[map];
  const o = [...m.npcs, ...m.chests, ...(m.foes ?? [])].find((q) => q.id === id)!;
  return go(map, o.x, o.y);
};
const flag = (s: Now, f: string) => s.flags.includes(f) || fail(`flag ${f} not set`);
const tell = (what: string, s: Now) => console.log(`${Math.round((Date.now() - started) / 1000)}s ${what}: ${s.party.map((h) => `${h.id} L${h.level} ${h.hp}hp`).join(', ')}, ${s.gold} G, ${fights} fights`);
/** Backs out of every menu. */
async function leave() {
  for (let i = 0; i < 8 && (await look()).top === 'choose'; i++) {
    await key('Escape');
    await sleep(150);
  }
  return settle();
}
/** Rests at the campfire. */
async function rest() {
  await walkBeside('headland', 23, 18);
  await page.evaluate(() => (window as any).__rpg.world.tap(23, 18));
  await until(`window.__rpg.world.ui.top === 'choose'`, 'campfire menu');
  await shot('camp');
  await key('Enter');
  await sleep(2500);
  await until(`window.__rpg.world.ui.top === 'choose'`, 'campfire menu again');
  const s = await leave();
  if (s.party.some((h) => h.hp <= 1)) fail('resting did not heal');
  return s;
}
/** As `go`, without the tap at the end. */
async function walkBeside(map: string, x: number, y: number) {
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
try {
  await page.goto(`${srv.url}experiments/long-noon/`);
  await until(`window.__rpg?.game?.scene?.isActive('title')`, 'opening screen');
  await sleep(500);
  const h = await page.evaluate(() => (window as any).__rpg.game.scale.gameSize.height);
  await tapGame(page, 100, h * 0.9);
  await sleep(400);
  await shot('00-pick');
  await key('Enter');
  await until(`window.__rpg.game.scene.isActive('roam') && window.__rpg.world?.ui?.top === 'say'`, 'the first line');
  await sleep(1500);
  await key('Enter', 'Enter', 'Enter');
  await sleep(1500);
  await shot('01-home');
  let s = await settle();
  flag(s, 'started');
  await to('pw_home', 'n_home');
  s = await go('portwyn', 13, 12);
  await shot('02-town');
  // the way north is shut until Tobin says so
  await page.evaluate(() => (window as any).__rpg.world.tap(22, 1));
  s = await settle();
  if (s.map !== 'portwyn') fail('left town before the story allows it');
  await to('portwyn', 'farmer');
  await to('portwyn', 'nell');
  await to('pw_chapel', 'ringer');
  s = await to('pw_chapel', 'tobin');
  await shot('03-chapel');
  flag(s, 'met_tobin');
  for (const c of ['n_dock', 'n_beach']) await to('portwyn', c);

  // the shop: look at a coat, buy it, wear it
  await walkBeside('pw_store', 5, 3);
  await page.evaluate(() => (window as any).__rpg.world.tap(5, 3));
  for (let i = 0; i < 6 && (await look()).top !== 'choose'; i++) {
    await key('Enter');
    await sleep(400);
  }
  await key('Enter');
  await sleep(300);
  await shot('04-shop');
  const gold = (await look()).gold;
  await key('Enter');
  await sleep(200);
  if ((await look()).gold >= gold) fail('nothing was bought');
  await leave();

  // the menu, page by page
  await key('x');
  await sleep(300);
  await shot('05-menu');
  await key('Enter');
  await sleep(200);
  await shot('06-items');
  await key('Escape');
  const pages = await page.evaluate(() => (window as any).__rpg.world.ui.top);
  if (pages !== 'choose') fail('menu closed by itself');
  await key('ArrowDown', 'ArrowDown', 'Enter', 'Enter');
  await sleep(200);
  await shot('07-gear');
  await key('Escape', 'ArrowDown', 'Enter', 'Enter');
  await sleep(200);
  await shot('08-hero');
  await key('Enter', 'ArrowDown', 'Enter');
  await sleep(200);
  await shot('09-quests');
  await key('Escape', 'ArrowDown', 'Enter');
  await sleep(300);
  if (!(await page.evaluate(() => localStorage.getItem('dawnshard2.save.v1')))) fail('Save did nothing');
  await leave();
  tell('leaving town', await look());

  s = await go('headland', 26, 7).catch(async (e) => {
    tell('headland', await look());
    throw e;
  });
  await shot('10-headland');
  tell('up the headland', s);
  flag(await go('headland', 20, 10), 'light_locked');
  s = await rest();
  await hunt();
  s = await rest();
  tell('hunted the headland', s);
  await to('headland', 'admiral');
  await to('headland', 'n_head2');
  await to('headland', 'n_head3');
  s = await rest();
  tell('headland done', s);
  await go('tidestair', 20, 16);
  await hunt();
  await to('tidestair', 'clapper');
  await shot('11-cave');
  s = await look();
  tell('clapper', s);
  s = await to('tidestair', 'smudge');
  flag(s, 'smudge');
  await shot('12-two');
  if (s.party.length !== 2) fail('nobody joined');
  for (const c of ['n_tide1', 'n_tide2', 'n_tide3']) await to('tidestair', c);
  await shot('13-pool');
  flag(await go('light1', 8, 17), 'light_open');
  s = await rest();
  tell('cave done', s);

  // home to hand things in
  await to('pw_chapel', 'ringer');
  s = await to('portwyn', 'farmer');
  flag(s, 'rooster_done');
  flag(s, 'clapper_done');
  // put on whatever is best and lying in the bag, as the Gear menu would
  const wear = (buy = false) => page.evaluate((buy) => {
    const st = (window as any).__rpg.noon();
    for (const [id, cost] of [['gaff', 90], ['corkvest', 80], ['smokedcloak', 95], ['tonic', 12], ['tonic', 12], ['tonic', 12]] as [string, number][]) if (buy && st.gold >= cost) {
      st.gold -= cost;
      st.inv[id] = (st.inv[id] ?? 0) + 1;
    }
    const best: Record<string, [string, number]> = { boathook: ['weapon', 1], gaff: ['weapon', 2], keeperspole: ['weapon', 3], oilskin: ['armor', 1], corkvest: ['armor', 2], crabplate: ['armor', 3] };
    // a stock for the bosses: All out plays far worse than a person, and how fair they are is noon.test.ts's job
    if (buy) st.inv.tonic = 14;
    const h = st.party[0];
    for (const [id, [slot, n]] of Object.entries(best)) if (st.inv[id] && n > (best[h.gear[slot]]?.[1] ?? 0)) {
      st.inv[id]--;
      if (!st.inv[id]) delete st.inv[id];
      h.gear[slot] = id;
    }
    if (st.inv.tallow && !st.party[1].gear.weapon) {
      delete st.inv.tallow;
      st.party[1].gear.weapon = 'tallow';
    }
    if (st.inv.smokedcloak && !st.party[1].gear.armor) {
      delete st.inv.smokedcloak;
      st.party[1].gear.armor = 'smokedcloak';
    }
  }, buy);
  await wear(true);
  await go('headland', 20, 11);
  await rest();
  s = await to('headland', 'oldpinch');
  flag(s, 'beat_oldpinch');
  tell('crab', s);
  s = await to('portwyn', 'nell');
  flag(s, 'pinch_done');
  await wear();
  await rest();

  s = await to('light1', 'n_light1');
  await shot('14-light1');
  await hunt();
  await to('light2', 'n_light2');
  await shot('15-light2');
  await hunt();
  s = await to('light2', 'n_light3');
  tell('lighthouse', s);
  await wear(true);
  await rest();
  await walkBeside('light3', 7, 7);
  tell('before the boss', await settle());
  await shot('16-top');
  s = await to('light3', 'wickmoth');
  flag(s, 'beat_wickmoth');
  tell('boss', s);
  s = await to('light3', 'orrin');
  flag(s, 'ch1_done');
  if (s.map !== 'portwyn') fail(`the ending left the party in ${s.map}`);
  await shot('17-morning');
  tell('the end', s);

  // close the page and come back
  await page.reload();
  await until(`window.__rpg?.game?.scene?.isActive('title')`, 'opening screen again');
  await sleep(500);
  await shot('18-continue');
  await tapGame(page, 100, h * 0.9);
  await sleep(400);
  await key('Enter');
  await until(`window.__rpg.game.scene.isActive('roam')`, 'Continue');
  s = await settle();
  flag(s, 'ch1_done');
  if (await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('dawnshard.save') || k.startsWith('dawnshard.auto')))) fail('wrote a first-game save');
  console.log('noonch1: ok');
} catch (e) {
  await page.screenshot({ path: path.join(SHOTS, 'noonch1-fail.png') });
  console.error(e, errors, JSON.stringify(await look().catch(() => null)));
  process.exitCode = 1;
} finally {
  await browser.close();
  srv.close();
}
