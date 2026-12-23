/**
 * One game from New game to the end of the story, walked and fought like a player would: no warps, no flags set by hand.
 * npx tsx tools/playthrough.mts <savefolder> [<from goal number>] [<seconds to run>]
 * Each goal is something to talk to, look at or walk onto (a script's name); the route there is found over all maps. Random
 * battles are on, chests on the way are opened, gear is bought in shops passed and heroes rest at campfires and inns. After
 * each goal the game is written to <savefolder>/<n>.json, so a later run can pick up. The bot skips side quests and most
 * fights, so before a chapter's goals the party is lifted to the level a player had there (LEVELS). Losing goes back to the
 * last goal; after the third loss the party gains a level (said in the log).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { MAPS } from '../../../src/data/maps';
import { cellAt } from '../../../src/world/legend';
import { mapBodies } from '../../../src/world/body';
import { nightRedirect } from '../../../src/game/night';
import '../../../src/game/scripts';
import { MIRRORS } from '../../../src/game/scripts9';
import { launch } from './browser.mts';

const [dir, from = '0', secs = '100'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });

/** script[@map][/pick|pick][=flag that must be set after] */
const GOALS = `elder=met_elder mossback=beat_mossback crystal1=shard1 elder=pass_open
odile=met_odile rowan bram=bridge_fixed vexScene=vex_joined stormwing=beat_stormwing crystal2=shard2 odile=chapter2_done
bram=ship_ready corran@cinder=cinder_met marra=met_marra sluiceA=sluice_a sluiceB=sluice_b pyreclaw=beat_pyreclaw nestAltar=keeperseal marra=chapter3_done
marra=mine_key leverA=mine_lever_a leverB=mine_lever_b rockworm=beat_rockworm leverC=mine_lever_c grimmald=beat_grimmald fenwatch=met_greyfen reeve=met_reeve duskGate@world=chapter4_done
siegeA=siege_a siegeB=siege_b nightMaren=night_maren sableStrike=shards_taken lampGuard=lantern_met ysolde=ysolde_met
siegeWinch=siege_winch brazierA=brazier_a brazierB=brazier_b galleryA=gallery_a galleryB=gallery_b sentinel=beat_sentinel sable=beat_sable ysolde=ch6_start
thane=met_thane rimeLeverA=rime_a rimeLeverB=rime_b rimeLeverC=rime_c rimehorn=beat_rimehorn frostShrine=frost_found
pell=met_pell seaGate=archive_open archLeverA=arch_a archLeverB=arch_b archLeverC=arch_c murkmother=beat_murkmother tideShrine=chapter6_done
cuGate=cullet_met ansa=met_ansa slagLeverA=slag_a slagLeverB=slag_b slagLeverC=slag_c slagfather=beat_slagfather firstHearth=flame_taken ansa=reforged
bellowsA=bellows_a bellowsB=bellows_b twins=beat_twins mirrorA/it_right=mirror_a mirrorB/it_left=mirror_b mirrorC/it_up=mirror_c glasswyrm=beat_glasswyrm dawnforge=chapter7_done ansa=ch8_start
cmFarmer=candle_met ansel=met_ansel manorGate=manor_open gardenLeverA=garden_a gardenLeverB=garden_b wray=beat_wray duet=beat_duet
candleSun=candle_sun candleMoon=candle_moon candleBell=candle_bell candleRose=candle_rose nurseryCradle=lyra_truth codex=beat_codex journal=read_journal hallClock/Ten_past_four=clock_set plotGate=plot_open aldricGrave=aldric_grave
sanctumLeverA=sanct_a sanctumLeverB=sanct_b sanctumLeverC=sanct_c morvaneShadow=beat_shadow
valeCoach/Lastlight=ch9_start llSable=gatehouse_key gatehouse=gatehouse_open ironLeverA=iron_a ironLeverB=iron_b chainwarden=beat_chainwarden
lampA=lamp_a lampB=lamp_b lampC=lamp_c lampD=lamp_d lampeater=beat_lampeater
mirrorA${MIRRORS.a.truth}=silver_a mirrorB${MIRRORS.b.truth}=silver_b mirrorC${MIRRORS.c.truth}=silver_c silverFour=beat_silver watchLever=watch_open NIGHT stoppedHour=beat_stoppedhour lastKeeper=beat_morvane llSable=chapter9_done`.split(/\s+/);

/** goal that starts a stretch, and the level the party has by then */
const LEVELS: Record<string, number> = { 'odile=met_odile': 5, 'vexScene=vex_joined': 8, 'stormwing=beat_stormwing': 11, 'sluiceA=sluice_a': 11, 'pyreclaw=beat_pyreclaw': 13, 'leverA=mine_lever_a': 15, 'rockworm=beat_rockworm': 17, 'grimmald=beat_grimmald': 18, 'siegeA=siege_a': 20, 'sentinel=beat_sentinel': 21, 'sable=beat_sable': 22, 'rimeLeverA=rime_a': 23, 'rimehorn=beat_rimehorn': 24, 'murkmother=beat_murkmother': 24, 'slagfather=beat_slagfather': 25, 'twins=beat_twins': 28, 'glasswyrm=beat_glasswyrm': 29, 'wray=beat_wray': 31, 'codex=beat_codex': 33, 'morvaneShadow=beat_shadow': 34, 'chainwarden=beat_chainwarden': 36, 'silverFour=beat_silver': 37 };

interface S { map: string; x: number; y: number; flags: string[]; gold: number; sailing: boolean; ship: { x: number; y: number } | null; levels: string; hp: number; inv: Record<string, number>; npcs: { talk: string; x: number; y: number }[]; free: boolean; battle: string; over: boolean; text: string }
const b = await launch();
const p = await b.newPage({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 0.5 });
let errors = 0;
p.on('pageerror', (e: Error) => { errors++; console.log('ERROR', (e.stack ?? e.message).slice(0, 700)); });
p.on('console', (m: { type(): string; text(): string }) => m.type() === 'error' && !/GPU stall|GL Driver|swiftshader|Failed to load/i.test(m.text()) && console.log('console', m.text().slice(0, 300)));
await p.addInitScript('window.__name=(f)=>f');
await p.goto(`http://localhost:${process.env.PORT ?? 5199}/?manual=1&map=brindle`);
await p.waitForFunction(() => (window as any).__rpg?.world, null, { timeout: 60000 });
await p.evaluate("import('/tools/policy.ts').then((m) => { window.__bot = m; window.__noEnc = false; })");

/** Lets the game run until the party stands free: talk is tapped through, choices are made, fights fought. */
const settle = (picks: string[]): Promise<S> => p.evaluate(async (picks: string[]) => {
  const W = window as any;
  const tick = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  const adv = async (ms: number) => { for (let t = 0; t < ms; t += 33) { W.__eng.advance(33); await tick(); } };
  const key = (k: string) => { for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true })); };
  const t0 = performance.now();
  let idle = 0, text = '', over = false, battle = '', n = 0;
  while (performance.now() - t0 < 25000) {
    const w = W.__rpg.world, say = document.querySelector('.say');
    const rows = [...document.querySelectorAll('button.row')].filter((e) => (e as HTMLElement).offsetParent) as HTMLElement[];
    const labels = rows.map((r) => r.querySelector('.lab')?.textContent ?? r.textContent ?? '');
    if (labels.some((l) => /Load last save/.test(l))) { over = true; break; }
    if (++n % 40 === 0) { await new Promise((r) => setTimeout(r, 5)); }
    const bt = W.__rpg.battle;
    if (bt?.b) {
      battle = bt.b.enemies.map((e: any) => e.name).join('+');
      if (say) key('z');
      await adv(400);
      idle = 0;
      continue;
    }
    if (rows.length) {
      idle = 0;
      let i = labels.findIndex((l) => picks.some((q) => l.toLowerCase().includes(q.toLowerCase())));
      if (i < 0) i = labels.includes('Leave') ? labels.indexOf('Leave') : Math.max(0, labels.indexOf('Yes'));
      rows[i].click();
      await adv(150);
      continue;
    }
    if (document.querySelector('.screen')) { key('x'); await adv(300); continue; }
    if (say) { idle = 0; text = say.textContent ?? ''; key('z'); await adv(90); continue; }
    await adv(66);
    const loading = !!document.querySelector('#loading:not(.gone)');
    if (loading || !w?.live || w.busy || w.loading || w.moving || w.path?.length || w.goal) {
      idle = 0;
      if (loading || w?.busy || w?.loading) { await new Promise((r) => setTimeout(r, 10)); if (loading && n % 4 === 0) W.__eng.frame(1); }
    } else if (++idle > 3) break;
  }
  const g = W.__rpg.game, w = W.__rpg.world;
  return {
    map: g.map, x: g.x, y: g.y, flags: [...g.flags], gold: g.gold, sailing: !!g.sailing, ship: g.ship ?? null, levels: g.party.map((h: any) => h.id[0] + h.level).join(' '),
    hp: Math.min(...g.party.map((h: any) => h.hp / W.__bot.worthHp(h))), inv: { ...g.inv }, npcs: (w.npcs ?? []).filter((q: any) => q.shown).map((q: any) => ({ talk: q.def.talk, x: q.x, y: q.y })), free: idle > 3, battle, over, text: text.slice(0, 90),
  };
}, picks);

// ---- the way there, on paper

const bodies = mapBodies as any;
const D = [[0, 1], [0, -1], [1, 0], [-1, 0]] as const;
const shown = (o: { showIf?: string; hideIf?: string; if?: string; unless?: string }, f: Set<string>) => { const yes = o.showIf ?? o.if, no = o.hideIf ?? o.unless; return (!yes || f.has(yes)) && (!no || !f.has(no)); };
const solidCache = new Map<string, boolean>();
const bodyCache = new Map<string, Map<string, { x: number; y: number }[]>>();
function open(map: string, x: number, y: number, f: Set<string>, sail: boolean) {
  const m = MAPS[map];
  if (!m.rows[y]?.[x]) return false;
  const gate = (m.gates ?? []).filter((g) => g.x === x && g.y === y).map((g) => +f.has(g.flag)).join('');
  const k = `${map},${x},${y},${gate},${+sail}`;
  let s = solidCache.get(k);
  if (s === undefined) solidCache.set(k, (s = sail ? m.rows[y][x] === '~' && cellAt(m, x, y, f).solid : cellAt(m, x, y, f).solid));
  if (sail) return s;
  if (s || m.chests.some((c) => c.x === x && c.y === y)) return false;
  let bs = bodyCache.get(map);
  if (!bs) bodyCache.set(map, (bs = bodies(m, MAPS)));
  return !m.npcs.some((n) => shown(n, f) && !n.wander && ((n.x === x && n.y === y) || bs!.get(n.id)?.some((c) => c.x === x && c.y === y)));
}
interface Node { map: string; x: number; y: number; sail: boolean; from?: Node; via?: 'step' | 'warp' | 'exit' | 'board' | 'land'; tap?: { x: number; y: number } }
/** The hops (one tap each) to stand on or beside one of the places. */
function route(s: S, goal: (n: Node) => { x: number; y: number } | null, within?: string, avoid = new Set<string>()): { tap: { x: number; y: number }; what: string; map: string }[] | null {
  const f = new Set(s.flags);
  const key = (n: Node) => `${n.map},${n.x},${n.y},${+n.sail}`;
  const start: Node = { map: s.map, x: s.x, y: s.y, sail: s.sailing };
  const seen = new Set([key(start)]);
  const q = [start];
  for (let i = 0; i < q.length; i++) {
    const n = q[i], m = MAPS[n.map];
    const hit = goal(n);
    if (hit) {
      const hops = [{ tap: hit, what: 'goal', map: n.map }];
      for (let c: Node | undefined = n; c?.from; c = c.from) if (c.via !== 'step') hops.unshift({ tap: c.tap!, what: c.via!, map: c.from.map });
      return hops;
    }
    const add = (c: Node) => { if (!seen.has(key(c))) seen.add(key(c)), q.push(c); };
    const w = !n.sail && m.warps.find((w) => w.x === n.x && w.y === n.y && shown(w, f));
    if (w && n.via === 'step') {
      const to = nightRedirect({ flags: s.flags } as never, w.to);
      if (!within) add({ map: to, x: w.tx, y: w.ty, sail: false, from: n, via: 'warp', tap: { x: n.x, y: n.y } });
      continue;
    }
    if (n.via === 'step' && m.triggers.some((t) => t.x === n.x && t.y === n.y && shown(t, f))) continue;
    if (m.rows[n.y][n.x] === 'X' && m.exit) { if (!within) add({ map: nightRedirect({ flags: s.flags } as never, m.exit.to), x: m.exit.tx, y: m.exit.ty, sail: false, from: n, via: 'exit', tap: { x: n.x, y: n.y } }); continue; }
    for (const [dx, dy] of D) {
      const x = n.x + dx, y = n.y + dy;
      if (!m.rows[y]?.[x]) {
        if (m.exit && !within) add({ map: nightRedirect({ flags: s.flags } as never, m.exit.to), x: m.exit.tx, y: m.exit.ty, sail: false, from: n, via: 'exit', tap: { x, y } });
        continue;
      }
      if (avoid.has(`${n.map},${x},${y}`)) continue;
      if (n.sail) {
        if (open(n.map, x, y, f, true)) add({ map: n.map, x, y, sail: true, from: n, via: 'step' });
        else if (open(n.map, x, y, f, false)) add({ map: n.map, x, y, sail: false, from: n, via: 'land', tap: { x, y } });
      } else if (n.map === 'world' && s.ship && s.ship.x === x && s.ship.y === y) add({ map: n.map, x, y, sail: true, from: n, via: 'board', tap: { x, y } });
      else if (open(n.map, x, y, f, false)) add({ map: n.map, x, y, sail: false, from: n, via: 'step' });
    }
  }
  return null;
}
/** Where a goal's script can be had right now: people as they stand (elsewhere: where they start), things, tiles. */
function places(script: string, only: string | undefined, s: S) {
  const f = new Set(s.flags), out: { map: string; x: number; y: number; on: boolean }[] = [];
  for (const m of Object.values(MAPS)) {
    if (only && m.id !== only) continue;
    if (m.id === s.map) s.npcs.filter((n) => n.talk === script).forEach((n) => out.push({ map: m.id, x: n.x, y: n.y, on: false }));
    else m.npcs.filter((n) => n.talk === script && shown(n, f)).forEach((n) => out.push({ map: m.id, x: n.x, y: n.y, on: false }));
    m.objects?.filter((o) => o.script === script).forEach((o) => out.push({ map: m.id, x: o.x, y: o.y, on: false }));
    m.triggers.filter((t) => t.script === script && shown(t, f)).forEach((t) => out.push({ map: m.id, x: t.x, y: t.y, on: true }));
  }
  return out;
}
const beside = (n: Node, q: { map: string; x: number; y: number; on: boolean }) => {
  if (n.map !== q.map || n.sail) return false;
  if (q.on) return n.x === q.x && n.y === q.y;
  if (Math.abs(n.x - q.x) + Math.abs(n.y - q.y) === 1) return true;
  const mid = MAPS[n.map].rows[(n.y + q.y) / 2]?.[(n.x + q.x) / 2];
  return Math.abs(n.x - q.x) + Math.abs(n.y - q.y) === 2 && (n.x === q.x || n.y === q.y) && mid === 'c' && cellAt(MAPS[n.map], (n.x + q.x) / 2, (n.y + q.y) / 2, new Set()).obj === 'counter';
};

// ---- playing

let s: S;
let seen = new Set<string>();
const until = Date.now() + +secs * 1000;
let fights = 0;
const tell = (what: string) => {
  const n = s.flags.filter((f) => !seen.has(f));
  seen = new Set(s.flags);
  console.log(`${what} -> ${s.map} ${s.x},${s.y} ${s.levels} ${s.gold}g${n.length ? ' +' + n.join(' +') : ''}`);
};
const load = async (json: string | null) => {
  await p.evaluate((json: string | null) => {
    const r = (window as any).__rpg;
    const g = json ? JSON.parse(json) : r.newGame();
    r.setGame(g);
    document.querySelectorAll('.pane,.say').forEach((e) => e.remove());
    void r.world.start({});
  }, json);
  s = await settle([]);
  seen = new Set(s.flags);
};
const bot = (what: string, ...a: unknown[]) => p.evaluate(([w, a]: [string, unknown[]]) => (window as any).__bot[w]((window as any).__rpg.game, ...a), [what, a] as never);
const SHOP: Record<string, string[]> = { brindle: ['brindleSmith', 'brindleItems'], wyn: ['wynSmith', 'wynItems'], cinder: ['cinderSmith', 'cinderItems'], greyfen: ['greyfenSmith', 'greyfenItems'], lanternrest: ['lanternSmith', 'lanternItems'], hearthwick: ['hearthSmith', 'hearthItems'], tidewell: ['tideSmith', 'tideItems'], cullet: ['culletSmith', 'culletItems'], candlemere: ['candleSmith', 'candleItems'], lastlight: ['lastArms', 'lastItems'] };
/** Shops, a night's sleep and a campfire where there are any, and healing on the way. */
async function care() {
  await bot('tend');
  await bot('dress');
  if (SHOP[s.map]) {
    const got = (await bot('buy', SHOP[s.map])) as string[];
    if (got.length) console.log('   bought', got.join(' '));
    await bot('rest');
  } else if (MAPS[s.map].objects?.some((o) => o.script === 'campfire')) await bot('rest');
}
async function tap(x: number, y: number, picks: string[] = []) {
  await p.evaluate(([x, y]: number[]) => (window as any).__rpg.world.tapTile(x, y), [x, y]);
  s = await settle(picks);
  if (s.battle && !s.over) { fights++; await bot('tend'); await bot('dress'); }
  return !s.over;
}
/** Chests that can be had on this map without leaving it. */
async function chests() {
  for (let i = 0; i < 12; i++) {
    const f = new Set(s.flags), here = s.map;
    const left = MAPS[here].chests.filter((c) => !f.has('chest:' + c.id));
    if (!left.length || s.sailing) return true;
    const r = route(s, (n) => left.find((c) => Math.abs(n.x - c.x) + Math.abs(n.y - c.y) === 1) ?? null, here);
    if (!r) return true;
    const before = s.flags.length;
    for (let k = 0; k < 8 && s.flags.length === before && s.map === here; k++) if (!(await tap(r[0].tap.x, r[0].tap.y))) return false;
    if (s.flags.length === before) { console.log('   CHEST not reached', here, JSON.stringify(r[0].tap)); return true; }
  }
  return true;
}
async function reach(goal: string): Promise<'ok' | 'lost' | 'stuck' | 'time'> {
  const [head, flag] = goal.split('=');
  const [name, ...pk] = head.split('/');
  const [script, only] = name.split('@');
  const picks = pk.map((x) => x.replaceAll('_', ' '));
  let still = 0;
  for (let i = 0; i < 260; i++) {
    if (flag && s.flags.includes(flag)) return 'ok';
    if (Date.now() > until) return 'time';
    if (errors) return 'stuck';
    if (i % 4 === 0) await care();
    if (script === 'NIGHT') {
      // the corridor that loops: on when nothing is odd, back when something is
      const odd = s.flags.some((x) => /^odd_[1-8]$/.test(x));
      const at = s.map === 'dk4n' ? places(odd ? 'nightBack' : 'nightOn', 'dk4n', s) : [];
      const r = s.map === 'dk4n' ? route(s, (n) => at.find((q) => beside(n, q)) ?? null) : route(s, (n) => (n.map === 'dk4n' ? n : null));
      if (!r) return 'stuck';
      console.log('   corridor', odd ? 'odd: back' : 'on', s.flags.filter((x) => /^night_/.test(x)).join());
      if (!(await tap(r[0].tap.x, r[0].tap.y))) return 'lost';
      if (s.map === 'dk4b') return 'ok';
      continue;
    }
    if (MAPS[s.map].kind !== 'world' && !(await chests())) return 'lost';
    if (flag && s.flags.includes(flag)) return 'ok';
    const at = places(script, only, s);
    const r = at.length ? route(s, (n) => at.find((q) => beside(n, q)) ?? null) : null;
    if (!r) { console.log('   NO WAY to', goal, 'from', s.map, s.x, s.y, JSON.stringify(at)); return 'stuck'; }
    const was = `${s.map},${s.x},${s.y},${s.sailing},${s.flags.length}`;
    const hop = r[0];
    const last = r.length === 1;
    if (last) await care();
    if (!(await tap(hop.tap.x, hop.tap.y, picks))) return 'lost';
    if (last && !flag && !s.battle) return 'ok';
    if (!s.free) console.log('   NOT FREE', hop.what, JSON.stringify(hop.tap), s.text);
    if (was === `${s.map},${s.x},${s.y},${s.sailing},${s.flags.length}` && !s.battle) {
      if (++still > 3) { console.log('   STANDING STILL', hop.what, JSON.stringify(hop), s.map, s.x, s.y, s.text); return 'stuck'; }
    } else still = 0;
  }
  return 'stuck';
}

const start = +from;
const file = (n: number) => `${dir}/${n}.json`;
await load(start && existsSync(file(start)) ? readFileSync(file(start), 'utf8') : null);
tell('start ' + start);
let done = 0;
loop: for (let g = start; g < GOALS.length; g++) {
  for (let lost = 0; ; ) {
    fights = 0;
    const need = LEVELS[GOALS[g]];
    if (need && !lost) await bot('levelTo', need);
    // before a boss a player goes back to town for a night's sleep and what the shops have
    if (/=beat_|duskGate/.test(GOALS[g])) {
      const town = Object.keys(SHOP).filter((t) => s!.flags.includes('visited:' + t)).pop() ?? 'brindle';
      const near = ({ hearth: 'hearthwick', tide: 'tidewell' } as Record<string, string>)[/rime/.test(GOALS[g]) ? 'hearth' : /murk/.test(GOALS[g]) ? 'tide' : ''] ?? town;
      const got = (await bot('buy', SHOP[near])) as string[];
      if (got.length) console.log('   bought in', near, got.join(' '));
      await bot('rest');
      await bot('dress');
    }
    const r = await reach(GOALS[g]);
    if (r === 'ok') break;
    if (r !== 'lost') { console.log(r.toUpperCase(), 'at goal', g, GOALS[g], s!.map, s!.x, s!.y); break loop; }
    lost++;
    console.log(`   LOST to ${s!.battle} at ${s!.levels} (goal ${g} ${GOALS[g]})`);
    const save = g ? JSON.parse(readFileSync(file(g), 'utf8')) : null;
    await p.reload();
    await p.waitForFunction(() => (window as any).__rpg?.world, null, { timeout: 60000 });
    await p.evaluate("import('/tools/policy.ts').then((m) => { window.__bot = m; window.__noEnc = false; })");
    await load(save && JSON.stringify(save));
    if (lost >= 3) { console.log('   a level up for everyone'); await bot('levelUp'); lost = 0; writeFileSync(file(g), await p.evaluate(() => JSON.stringify((window as any).__rpg.game))); }
  }
  tell(`${g} ${GOALS[g]} (${fights} fights)`);
  writeFileSync(file(g + 1), await p.evaluate(() => JSON.stringify((window as any).__rpg.game)));
  done = g + 1;
}
console.log('NEXT', done || start, 'of', GOALS.length);
await b.close();
