/**
 * The Long Noon's menus for a party that has been about, played by taps and keys: pages by hero, Best gear, charms that change
 * hands, callings at a campfire, Heal all, the bag, Help, Map & travel, a shop, and in a battle the reasons, the aiming and the card at the end.
 * Usage (after `npm run build` and `npx tsx scripts/experiments.ts`): npx tsx e2e/noonmenus.ts [--2d] [--shots] [--size=360x640]
 */
import { NOON_MAPS } from '../src/noon/data/world';
import { heroStats, newGame, newHero } from '../src/noon/rules/state';
import { sleep } from './lib';
import { FLAT, continueFrom, fail, finish, key, look, page, press, settle, shot as picture, top, until, words } from './noonplay';

const size = process.argv.find((a) => a.startsWith('--size='))?.slice(7);
if (size) {
  const [width, height] = size.split('x').map(Number);
  await page.setViewportSize({ width, height });
}
const shot = (n: string) => picture(size ? `${size}-${n}` : n);
const ok = (yes: unknown, what: string) => (yes ? console.log(`ok: ${what}`) : fail(what));
const r = <T,>(f: string) => page.evaluate(`(() => { const r = window.__rpg, st = r.noon(), b = r.battle.b; ${f} })()`) as Promise<T>;
const tap = async (label: string) => {
  if (!(await press(label))) fail(`nothing says "${label}"`);
  await sleep(120);
};
/** Moves to a row that takes a tap to read and one to pick, and picks it. */
const pick = async (label: string) => {
  const there = FLAT || (await page.evaluate((l) => [...document.querySelectorAll('#ui .row.sel')].filter((e) => !e.closest('.leaving, .stale')).at(-1)?.textContent?.includes(l), label));
  if (!there) await tap(label);
  await (FLAT ? tap(label) : key('Enter'));
  await sleep(120);
};
/** Moves to a row without picking it. */
const read = async (label: string) => {
  for (let i = 0; i < 40; i++) {
    const on = await page.evaluate((l) => {
      const f = (window as any).__flat;
      return f ? f.labels()[f.at()]?.includes(l) : [...document.querySelectorAll('#ui .row.sel')].filter((e) => !e.closest('.leaving, .stale')).at(-1)?.textContent?.includes(l);
    }, label);
    if (on) return sleep(60);
    await key('ArrowDown');
  }
  fail(`never got to "${label}"`);
};
const says = async (...want: string[]) => {
  const t = await words();
  const not = want.filter((w) => !t.includes(w));
  if (not.length) console.log(`missing ${not.join(' / ')} in: ${t}`);
  return !not.length;
};
const menu = async () => {
  await key('x');
  await top('choose', 'the menu');
  await sleep(150);
};
const idle = async (what: string) => {
  await until('!window.__rpg.ui.busy && !window.__rpg.world.busy', what);
};

const st = newGame();
st.party = [newHero('maris', 14, { lancer: 90, thief: 25 }), newHero('juno', 14, { warrior: 160 }), newHero('teo', 14, { cleric: 70, bellringer: 30 }), newHero('smudge', 14, { mage: 150 })];
const gear = ['gaff', 'guardsword', 'tuningrod', 'tallow'];
st.party.forEach((h, i) => {
  h.gear = { weapon: gear[i], armor: 'corkvest' };
  Object.assign(h, { hp: heroStats(h).hp - 40, mp: heroStats(h).mp });
});
Object.assign(st, { gold: 2000, inv: { tonic: 5, coolwater: 2, seaglass: 4, sunblade: 1, nightcandle: 1, quiltcoat: 1, shiplog: 1 }, charms: { tinrooster: 1, copperbell: 2, whistle: 1 }, callings: ['lancer', 'thief', 'warrior', 'mage', 'cleric', 'bellringer'], map: 'oldharbour' });
st.party[0].charm = 'tinrooster';
st.party[2].charm = 'copperbell';
st.flags.push('started', 'landed', 'smudge', 'ch1_done', 'saw_harbour', 'saw_solenne', 'ch2_done', 'teo_joined', 'juno_city', ...['strip', 'sun', 'shade', 'wait', 'push'].map((l) => `taught:${l}`));
for (const a of ['oldharbour', 'solenne'].flatMap((m) => NOON_MAPS[m].arrive ?? [])) if (a.unless) st.flags.push(a.unless);
[st.x, st.y] = [20, 8];

await finish(async () => {
  await continueFrom({ ...st, slot: undefined });
  await settle();

  await menu();
  await shot('main');
  ok(await says('Heal all', 'Charms', 'Map & travel', 'Better'), 'the first page has every entry, and says who could wear something better');
  await tap('Heal all');
  ok((await look()).party.every((h, i) => h.hp > heroStats(st.party[i]).hp - 40), 'Heal all heals from the first page');

  // a hero's pages
  await tap('Maris');
  await shot('gear');
  await tap('Best gear');
  ok((await look()).party[0].gear.weapon === 'sunblade', 'Best gear puts on what helps');
  await tap('Gull Whistle').catch(() => tap('Tin Rooster'));
  ok(await says('Copper Bell', 'Teo'), 'the charm page says who has which');
  await read('Copper Bell');
  await shot('charm');
  ok(await says('Teo carries it now', 'Tin Rooster in return'), 'it warns before a charm is taken from another hero');
  await pick('Copper Bell');
  ok((await r<string[]>('return st.party.map((h) => h.charm ?? "");')).join() === 'copperbell,,tinrooster,', 'the two charms change hands');
  await tap('Skills');
  await shot('skills');
  await tap('Callings');
  ok(await says('campfire', 'Lancer'), 'callings show how far along they are');
  await shot('callings');
  await tap('Status');
  ok(await says('Next level'), 'and Status how the hero is');
  await key('m');
  await idle('M closes the whole menu');
  ok(true, 'M closes the menu from any page');

  await menu();
  for (const [p, ...want] of [['Items', 'Tonic'], ['Quests', 'Story'], ['Settings', 'Controls'], ['Help', 'Lessons', 'Icons']]) {
    await tap(p);
    await shot(p.toLowerCase());
    ok(await says(...want), `${p} opens`);
    await key('Escape');
    await sleep(150);
  }

  // travel
  await tap('Map & travel');
  await shot('map');
  ok(await says('Halfway', 'Solenne', 'You are here'), 'the map page lists the places visited');
  await pick('Solenne');
  await until("window.__rpg.world.active && window.__rpg.noon().map === 'solenne'", 'the way to Solenne');
  const s = await settle();
  ok(s.still, 'travelled there from the menu, and free to walk on');
  await shot('solenne');

  // callings at a campfire
  await r('return void r.world.run("campfire");');
  await top('choose', 'the campfire');
  await sleep(150);
  await tap('Callings');
  await sleep(100);
  await shot('campcallings');
  ok(await says('Main', 'Second'), 'the campfire has the callings page');
  await key('Escape');
  await sleep(150);
  await key('Escape');
  await sleep(150);
  await settle();

  // a shop
  await r('return void r.world.ctx().shop("portwyn");');
  await top('choose', 'the shop');
  await sleep(150);
  await tap('Buy');
  await shot('buy');
  await pick('Tonic');
  await tap('5');
  await sleep(120);
  ok((await look()).inv.tonic === 10, 'five tonics at once');
  for (let i = 0; i < 5 && (await look()).top; i++) {
    await key('Escape');
    await sleep(150);
  }
  await settle();

  // a battle: why not, whom to aim at, how hurt, and the card
  // no charms: one of them makes a first skill free
  await r('for (const h of st.party) h.charm = undefined; r.noonScripts.e2eFight = async (c) => void (await c.battle("pack", { loseOk: true })); return void r.world.run("e2eFight");');
  await until('window.__rpg.battle.on && window.__rpg.battle.b && !window.__rpg.battle.b.over', 'the fight');
  await top('choose', 'the commands', 60_000);
  await r('for (const h of b.heroes) { h.mp = 0; h.hp = h.mhp = 999; } for (const f of b.foes) { f.mhp = 1000; f.hp = 1000; f.atk = f.mag = 1; }');
  await tap('Skill');
  await shot('why');
  ok(await says('Not enough MP.'), 'a grey skill says why');
  await key('Escape');
  await sleep(150);
  await tap('Attack');
  await key('ArrowRight');
  await sleep(80);
  await key('Enter');
  await until('window.__rpg.battle.lastFoe >= 0', 'an attack');
  const last = await r<number>('return r.battle.lastFoe;');
  await top('choose', 'the commands again', 60_000);
  await r('b.foes.forEach((f, i) => { f.hp = i === r.battle.lastFoe ? 200 : 1000; r.battle.shown.foe[i].hp = f.hp; });');
  await tap('Attack');
  await sleep(100);
  ok(await says(await r<string>('return b.foes[r.battle.lastFoe].name;')), 'aiming starts at the last foe aimed at');
  await shot('aim');
  await key('Escape');
  await sleep(150);
  // one left: no question
  await r(`b.foes.forEach((f, i) => { if (i !== ${last}) { f.hp = 0; r.battle.shown.foe[i].hp = 0; } });`);
  const turn = await r<number>('return b.turn;');
  await tap('Attack');
  await until(`window.__rpg.battle.b.turn > ${turn}`, 'the attack on the last foe');
  ok(true, 'one foe left: no target to pick');
  await r('for (const f of b.foes) f.hp = Math.min(f.hp, 1);');
  for (let i = 0; i < 200 && !(await words()).includes('Victory'); i++) {
    const n = await look();
    if (n.top === 'choose' && !n.over) await key(['q', 'e'][i % 2]);
    await sleep(60);
  }
  await sleep(200);
  await shot('results');
  ok(await says('Victory', 'XP', 'CP', 'Maris', 'Smudge'), 'the card tells it all after a win, with the keys for Auto and All out');
  await sleep(100);
  await key('Enter');
  ok((await settle()).still, 'and one tap closes it');
});
