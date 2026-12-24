/** Plays The Long Noon in a browser as a player would: taps, real fights, doors and levers. Used by the chapter play-throughs. */
import fs from 'node:fs';
import path from 'node:path';
import { NOON_MAPS } from '../src/noon/data/world';
import { ITEMS } from '../src/noon/data/items';
import type { NoonState } from '../src/noon/rules/state';
import { lampsPath, panesPath, rollsPath } from '../tests/noonsolve';
import { route, type Place } from '../tests/noonwalk';
import { phone, serve, sleep } from './lib';
import { flatHooks } from './noonflat';

const NAME = path.basename(process.argv[1], '.ts');
export const SHOTS = path.join(import.meta.dirname, 'shots');
const shots = process.argv.includes('--shots');
fs.mkdirSync(SHOTS, { recursive: true });
export const srv = await serve();
/** `--2d`: play the game's 2D look, on the main page, instead of the HD-2D one */
export const FLAT = process.argv.includes('--2d');
export const { browser, page, errors } = await phone(FLAT);
/** the page that the game opens on */
export const HOME = FLAT ? srv.url : `${srv.url}experiments/long-noon/`;
export const fail = (m: string): never => {
  throw new Error(m);
};
const draw = (file: string) => page.evaluate(async () => {
  const h = (window as any).__rpg;
  if ((window as any).__flat) {
    (window as any).__draw = true;
    return new Promise<void>((r) => setTimeout(r, 2400));
  }
  h.stage.autoQuality = false;
  h.stage.settle();
  h.stage.render(0.016);
}).then(() => page.screenshot({ path: path.join(SHOTS, `${NAME}${FLAT ? '-2d' : ''}-${file}.png`) })).then(() => page.evaluate(() => void ((window as any).__draw = false)));
export const shot = async (n: string) => shots && (await draw(n));
export const key = async (...ks: string[]) => {
  for (const k of ks) {
    await page.keyboard.press(k);
    await sleep(45);
  }
};
/** Taps a button, row or card by its words. */
export const press = (label: string) => page.evaluate((label) => {
  if ((window as any).__flat) return (window as any).__flat.press(label) as boolean;
  const all = [...document.querySelectorAll<HTMLElement>('#ui button')].filter((e) => !e.closest('.leaving, .stale') && e.textContent!.includes(label));
  all.at(-1)?.click();
  return all.length > 0;
}, label);
/** Every word on the screen. */
export const words = () => page.evaluate(() => (window as any).__flat?.words() ?? [...document.querySelectorAll('#ui > *')].filter((e) => !e.matches('.leaving, .stale')).map((e) => e.textContent).join(' | ')) as Promise<string>;
export const until = (f: string, what: string, timeout = 20_000) => page.waitForFunction(f, undefined, { timeout }).catch(() => fail(`timed out: ${what}`));

/** What has the player's attention: text or a card to read ('say'), a list ('choose') or nothing (''). */
export const TOP = FLAT ? 'window.__flat.top()' : `(() => {
  if (!window.__rpg?.ui.busy) return '';
  const up = [...document.querySelectorAll('#ui .say-layer, #ui .results, #ui .list')].filter((e) => !e.closest('.leaving, .ghost, .stale'));
  return up.at(-1)?.matches('.say-layer, .results') ? 'say' : 'choose';
})()`;
export const top = (what: 'say' | 'choose', why: string, timeout?: number) => until(`${TOP} === '${what}'`, why, timeout);
export const look = () => page.evaluate(([top]) => {
  const r = (window as any).__rpg;
  const st = r.noon();
  const w = r.world;
  const dial: boolean = r.battle.on;
  return {
    dial, title: r.title.on as boolean, top: (0, eval)(top) as string, over: dial ? r.battle.b?.over : undefined,
    zoom: w.cam.zoom as number, still: w.active && !w.busy && !w.me?.moving && !w.path.length && !w.goal,
    map: st.map as string, x: st.x as number, y: st.y as number, flags: st.flags as string[], gold: st.gold as number,
    party: st.party.map((h: any) => ({ id: h.id, level: h.level, hp: h.hp, gear: h.gear })) as { id: string; level: number; hp: number; gear: Record<string, string> }[], inv: st.inv as Record<string, number>,
  };
}, [TOP]);
export type Now = Awaited<ReturnType<typeof look>>;
const started = Date.now();
let fights = 0;
let inFight = false;
let losses = 0;
/** lines read so far */
let read = 0;

/** Reads on, fights on, and stops when the party stands idle (or a menu that isn't a yes/no is up). */
export async function settle(ms = 120_000): Promise<Now> {
  const end = Date.now() + ms;
  let quiet = 0;
  while (Date.now() < end) {
    const s = await look();
    if (s.title) {
      // All out plays badly, so it may lose; then it does what a player would, and picks the game up again
      if (++losses > 4) fail('lost too many fights');
      console.log(`lost a fight on ${s.map}, trying again`);
      await enter('Try again');
      // as worn out as before, the same fight would only be lost again
      await mend();
      continue;
    }
    if (!s.dial && !s.top && s.still && s.zoom !== 1) fail('the map stayed zoomed in');
    if (errors.length) fail(`page errors:\n${errors.join('\n')}`);
    if (s.dial) {
      if (!inFight) fights++;
      inFight = true;
      if (s.top === 'say') await key('Enter');
      else if (s.top === 'choose' && !s.over) {
        await press('All out');
      }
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
  await shot('unsettled');
  return fail('never settled');
}
/** What a player does between fights: drinks a tonic when hurt. */
export const mend = () => page.evaluate(() => {
  const st = (window as any).__rpg.noon();
  for (const [id, hp] of [['tonic', 40], ['strongtonic', 100]] as const) for (const h of st.party) while (h.hp < 45 + h.level * 4 && st.inv[id] > 0) {
    h.hp += hp;
    if (!--st.inv[id]) delete st.inv[id];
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
const ROOMS = (m: (typeof NOON_MAPS)[string]) => [...(m.puzzles ?? []), ...(m.panes ?? []), ...(m.rolls ?? [])].flatMap((p) => ('done' in p ? [p] : []));
/** what levers and puzzles set: the walk on paper works these out by itself */
const LEVERS = new Set(Object.values(NOON_MAPS).flatMap((m) => [...(m.levers ?? []).map((l) => l.flag), ...ROOMS(m).map((p) => p.done)]));
const levers = (f: string[]) => f.filter((q) => LEVERS.has(q)).sort();
const story = (f: string[]) => f.filter((q) => !LEVERS.has(q));

/** a step that the feet can't take: over a gap, holding on to a kite */
const flown = (a: Place, b: Place) => a.map === b.map && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 1;
/** The kite beside `at` that goes to `to` as the wind is now. */
const kiteTo = (at: Place, to: Place) => {
  const k = NOON_MAPS[at.map].rides?.find((r) => Math.abs(r.x - at.x) + Math.abs(r.y - at.y) === 1 && String(at.l.includes(r.flag) ? r.on : r.off) === String([to.x, to.y]));
  return k ? [k.x, k.y] : fail(`no kite from ${at.map} ${at.x},${at.y}`);
};

/** What to tap to take the next step that feet alone can't: the way up to it, then the lever or the kite itself. */
function crossing(way: Place[], i: number, s: Now): number[] {
  const at = way[i - 1];
  if (at.x !== s.x || at.y !== s.y) return [at.x, at.y];
  if (flown(at, way[i])) return kiteTo(at, way[i]);
  const flag = [...way[i].l, ...at.l].find((f) => way[i].l.includes(f) !== at.l.includes(f));
  // several levers may turn the same thing: the one beside the party is meant
  const l = NOON_MAPS[at.map].levers?.find((q) => q.flag === flag && Math.abs(q.x - at.x) + Math.abs(q.y - at.y) === 1);
  return l ? [l.x, l.y] : fail(`stood on a way out of ${at.map} and nothing happened`);
}
const tapAt = async (x: number, y: number) => {
  await page.evaluate(([a, b]) => (window as any).__rpg.world.tap(a, b), [x, y]);
  await sleep(70);
  return settle();
};
/** Taps a tile until the party stands on it. */
async function stepTo(x: number, y: number) {
  for (let n = 0; n < 12; n++) {
    const s = await tapAt(x, y);
    if (s.x === x && s.y === y) return;
  }
  const s = await look();
  fail(`stood at ${s.map} ${s.x},${s.y}, not at ${x},${y}`);
}
/** Works a whole puzzle out and plays it, the way that a person has to. */
async function solve(map: string, done: string) {
  const m = NOON_MAPS[map];
  const p = ROOMS(m).find((q) => q.done === done)!;
  const pull = async (f: string) => {
    const l = m.levers!.find((q) => q.flag === f)!;
    await walkBeside(map, l.x, l.y, done);
    await tapAt(l.x, l.y);
  };
  if ('order' in p) {
    // a mistake first: it hushes them all
    await pull(p.order[1]);
    if ((await look()).flags.some((f) => p.order.includes(f))) fail(`${done}: a wrong one went on sounding`);
    for (const f of p.order) await pull(f);
  } else if ('near' in p) {
    for (const f of lampsPath(m, p, (await look()).flags.filter((q) => q in p.near).sort())) await pull(f);
  } else if ('cells' in p) {
    const { path } = panesPath(p);
    await stepTo(path[0][0], path[0][1] + 1);
    for (const [x, y] of path) await stepTo(x, y);
    await stepTo(path.at(-1)![0], path.at(-1)![1] - 1);
  } else {
    for (const { at, apple } of rollsPath(m, p).pushes) {
      await stepTo(...at);
      await tapAt(...apple);
    }
  }
  flag(await look(), done);
}
const crosses = (way: Place[]) => way.findIndex((p, k) => k > 0 && (p.map !== way[k - 1].map || p.l.join() !== way[k - 1].l.join() || flown(way[k - 1], p)));

/** Walks up to something, through doors and past levers, then taps it. */
export async function go(map: string, x: number, y: number) {
  for (let n = 0; n < 60; n++) {
    const s = await settle();
    await mend();
    const here: Place = { map: s.map, x: s.x, y: s.y, l: levers(s.flags) };
    const way = route(story(s.flags), here, map, x, y);
    // the next thing that taps alone can't cross: a door, or a lever to pull
    const i = crosses(way);
    if (i < 0) {
      const last = way.at(-1)!;
      if (last.x === s.x && last.y === s.y) {
        const [lost, fought, heard] = [losses, fights, read];
        await page.evaluate(([a, b]) => (window as any).__rpg.world.tap(a, b), [x, y]);
        await sleep(70);
        const now = await settle();
        // a foe that walks about may have got there first: then nothing came of the tap, and it is made again
        const caught = fights > fought && read === heard;
        if (losses === lost && !caught) return now;
        continue;
      }
      // a tap on someone strolling across that spot would talk to them, and they would never move on
      if (await page.evaluate(([a, b]) => !!(window as any).__rpg.world.floor.personAt(a, b)?.def.wander, [last.x, last.y])) await sleep(200);
      else await page.evaluate(([a, b]) => (window as any).__rpg.world.tap(a, b), [last.x, last.y]);
    } else {
      const [at, next] = [way[i - 1], way[i]];
      const done = next.l.find((f) => !at.l.includes(f) && ROOMS(NOON_MAPS[at.map]).some((p) => p.done === f));
      if (done) {
        await solve(at.map, done);
        continue;
      }
      const to = crossing(way, i, s);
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
  await back();
  return settle();
}
export async function back() {
  for (let i = 0; i < 8 && (await look()).top === 'choose'; i++) {
    await key('Escape');
    await sleep(150);
  }
}
/** Talks to somebody who keeps a shop as well: says yes to what they ask, and looks at the shelves without buying. */
export async function trade(map: string, id: string) {
  const n = NOON_MAPS[map].npcs.find((q) => q.id === id)!;
  await walkBeside(map, n.x, n.y);
  await page.evaluate(([a, b]) => (window as any).__rpg.world.tap(a, b), [n.x, n.y]);
  await sleep(150);
  for (let i = 0; i < 80; i++) {
    const s = await look();
    if (s.top === 'say') await key('Enter');
    else if (s.top === 'choose') {
      if (await press('Yes')) await sleep(60);
      else return leave();
    } else if (s.still) return s;
    await sleep(40);
  }
  return fail(`never done talking to ${id}`);
}
/** As `go`, without the tap at the end. `leave`: a puzzle that isn't to be solved on the way. */
export async function walkBeside(map: string, x: number, y: number, leave?: string) {
  for (let n = 0; n < 60; n++) {
    const s = await settle();
    const way = route(story(s.flags), { map: s.map, x: s.x, y: s.y, l: levers(s.flags) }, map, x, y, leave);
    if (way.length === 1) return;
    const i = crosses(way);
    const p = way.at(-1)!;
    const done = i > 0 && way[i].l.find((f) => !way[i - 1].l.includes(f) && ROOMS(NOON_MAPS[way[i - 1].map]).some((q) => q.done === f));
    if (done) {
      await solve(way[i - 1].map, done);
      continue;
    }
    await page.evaluate(([a, b]) => (window as any).__rpg.world.tap(a, b), i < 0 ? [p.x, p.y] : crossing(way, i, s));
    await sleep(70);
  }
}

// The game's clock runs twelve times as fast and nothing is drawn but the pictures asked for, so a chapter takes a minute or two.
const FAST = 12;
await page.addInitScript(FLAT ? flatHooks(FAST) : `{
  const now = performance.now.bind(performance), later = window.setTimeout.bind(window), date = Date.now.bind(Date), t0 = date();
  performance.now = () => now() * ${FAST};
  Date.now = () => t0 + (date() - t0) * ${FAST};
  window.setTimeout = (f, ms, ...a) => later(f, (ms || 0) / ${FAST}, ...a);
  let last = 0;
  const step = () => {
    const h = window.__rpg;
    // the first game's page keeps its own time
    if (!h?.stop) return void later(step, 50);
    if (!h.driven) h.driven = (h.stop(), true);
    const t = now();
    // All out never heals, so a tonic is drunk for it as a player would (without spending the turn)
    const b = h?.battle.on && h.battle.b;
    for (const u of b && !b.over ? b.heroes : []) if (u.hp > 0 && u.hp < u.mhp * 0.4 && b.inv.tonic > 0) {
      u.hp = Math.min(u.mhp, u.hp + Math.round(Math.max(40, u.mhp * 0.4)));
      if (!--b.inv.tonic) delete b.inv.tonic;
    }
    // in small steps, as a phone would take them
    for (let ms = Math.min(400, (t - last) * ${FAST}); h && ms > 0; ms -= 40) for (const v of [h.title, h.battle]) v.on && v.update(Math.min(40, ms) / 1000);
    for (let ms = Math.min(400, (t - last) * ${FAST}); h && ms > 0; ms -= 40) h.world.active && h.world.update(Math.min(40, ms) / 1000);
    last = t;
    later(step, 4);
  };
  later(step, 4);
}`);

/** Rests at the campfire. */
export async function rest(map: string, x: number, y: number) {
  for (let n = 0; n < 5; n++) {
    await walkBeside(map, x, y);
    await page.evaluate(([a, b]) => (window as any).__rpg.world.tap(a, b), [x, y]);
    await until(`window.__rpg.battle.on || ${TOP} === 'choose' || ${TOP} === 'say'`, 'campfire menu');
    if ((await look()).top === 'choose') break;
    // something got there first, or somebody strolled in front of the fire and was talked to
    await settle();
  }
  await top('choose', 'campfire menu');
  await shot('camp');
  await key('Enter');
  await sleep(400);
  await top('choose', 'campfire menu again');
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
/** From the opening screen into the second game: `row` is Continue or New Game. */
/** From here on somebody looks after the wounded in a fight, as a player would: All out alone never heals, and late bosses punish that. */
export const nurse = () => page.evaluate(() => {
  const d = (window as any).__rpg.battle;
  const pick = d.pick.bind(d);
  d.pick = async (u: any) => {
    const b = d.b;
    const down = b.heroes.find((h: any) => h.hp <= 0);
    if (down && b.inv.smelling > 0) return { kind: 'item', item: 'smelling', target: down.idx };
    const up = b.heroes.filter((h: any) => h.hp > 0);
    if (up.filter((h: any) => h.hp < h.mhp * 0.6).length > 1 && u.skills.includes('mendall') && u.mp >= 20) return { kind: 'skill', skill: 'mendall', target: 0 };
    const low = up.reduce((a: any, h: any) => (h.hp / h.mhp < a.hp / a.mhp ? h : a));
    if (low.hp < low.mhp * 0.4) {
      if (u.skills.includes('heal') && u.mp >= 10) return { kind: 'skill', skill: 'heal', target: low.idx };
      const item = ['strongtonic', 'tonic'].find((i) => b.inv[i] > 0);
      if (item) return { kind: 'item', item, target: low.idx };
    }
    return pick(u);
  };
});

export async function enter(row: 'Continue' | 'New Game' | 'Try again') {
  await until('window.__rpg?.title.on', 'opening screen');
  await sleep(100);
  await top('choose', 'the title menu');
  await press(row);
  if (row === 'Continue') {
    // more than one save: the newest is on top
    await sleep(250);
    if ((await look()).title && (await look()).top === 'choose') await key('Enter');
  }
  await until('window.__rpg.world.active', row);
}
/** Opens the page with this save in the autosave slot, and continues it. */
export async function continueFrom(st: NoonState) {
  await page.addInitScript(`if (!localStorage.getItem('dawnshard2.autosave.v1')) localStorage.setItem('dawnshard2.autosave.v1', ${JSON.stringify(JSON.stringify({ ...st, savedAt: 2 }))})`);
  await page.goto(HOME);
  await enter('Continue');
}
/** Ends a run: the failure, if there was one, with a picture and the state of play. */
export async function finish(run: () => Promise<void>) {
  try {
    await run();
    console.log(`${NAME}: ok`);
  } catch (e) {
    await draw('fail').catch(() => {});
    console.error(e, errors, JSON.stringify(await look().catch(() => null)));
    process.exitCode = 1;
  } finally {
    await browser.close();
    srv.close();
  }
}
