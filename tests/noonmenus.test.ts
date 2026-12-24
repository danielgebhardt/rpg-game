/** What The Long Noon's menus say and do in both looks: gear, charms and callings, healing, boards, travel, orders in a battle, and words that fit a phone. */
import { describe, expect, it } from 'vitest';
import { textWidth } from '../src/engine/textures';
import { CALLINGS } from '../src/noon/data/callings';
import { CHARMS } from '../src/noon/data/charms';
import { ITEMS, SHOPS } from '../src/noon/data/items';
import { SKILLS, skillFacts } from '../src/noon/data/skills';
import { NOON_MAPS } from '../src/noon/data/world';
import { HELP_ICONS } from '../src/noon/lessons';
import { asCalling, bagList, betterFor, buy, callingLines, charmsFor, charmTaken, fits, freeCharms, gearOptions, giveCharm, haveText, healAll, healPreview, wear, wearBest } from '../src/noon/menudata';
import { aims, battleBlock, commandBlock, controls, iconsOf, shownOf, turnKey, type Shown } from '../src/noon/orders';
import { pay } from '../src/noon/playing';
import { startBattle } from '../src/noon/rules/battle';
import { heroStats, newGame, newHero, type NoonState } from '../src/noon/rules/state';
import { setNoon } from '../src/noon/session';
import { BOARDS, boardCalls, boardNews, boardsOf } from '../src/noon/story/boards';
import { places, STOPS, travelBlock } from '../src/noon/story/travel';
import { seeded, trialState } from './noonsim';
import { stand } from './noonwalk';

/** a phone's window, inside its frame */
const PANEL = 209;
const INSIDE = PANEL - 18;

function party(): NoonState {
  const st = newGame();
  st.party = [newHero('maris', 10), newHero('smudge', 10), newHero('teo', 10, { cleric: 100 }), newHero('juno', 10)];
  st.inv = {};
  return st;
}

describe('gear', () => {
  it('goes by what a hero fights with, best first', () => {
    const st = party();
    st.inv = { sunblade: 1, tallow: 1 };
    const [maris, smudge] = st.party;
    expect(gearOptions(st, maris, 'weapon')[0].id).toBe('sunblade');
    expect(gearOptions(st, smudge, 'weapon')[0].id).toBe('tallow');
    expect(gearOptions(st, maris, 'weapon').at(-1)!.id).toBeUndefined();
  });
  it('taken off somebody else, it is a swap and nothing gets lost', () => {
    const st = party();
    const [a, b] = st.party;
    a.gear = { weapon: 'boathook' };
    b.gear = { weapon: 'gaff' };
    wear(st, a, 'weapon', gearOptions(st, a, 'weapon').find((o) => o.from === b)!);
    expect([a.gear.weapon, b.gear.weapon, st.inv]).toEqual(['gaff', 'boathook', {}]);
  });
  it('Best gear leaves nothing better in the bag, and heals nobody', () => {
    const st = party();
    st.inv = Object.fromEntries(Object.values(ITEMS).filter((i) => i.kind === 'weapon' || i.kind === 'armor').map((i) => [i.id, 1]));
    for (const h of st.party) {
      h.hp = 7;
      wearBest(st, h);
      expect(wearBest(st, h)).toEqual([]);
      expect(h.hp).toBe(7);
    }
  });
});

describe('charms', () => {
  it('say who would lose one before it is taken, and change hands', () => {
    const st = party();
    st.charms = { tinrooster: 1, copperbell: 1, whistle: 1 };
    const [a, b] = st.party;
    a.charm = 'tinrooster';
    b.charm = 'copperbell';
    expect(charmsFor(st, a)).toEqual(['tinrooster', 'whistle', 'copperbell']);
    expect(charmTaken(st, a, 'whistle')).toBe('');
    expect(charmTaken(st, a, 'copperbell')).toMatch(/Smudge carries it now, and gets the Tin Rooster/);
    giveCharm(st, a, 'copperbell');
    expect([a.charm, b.charm]).toEqual(['copperbell', 'tinrooster']);
    giveCharm(st, a, '');
    expect([a.charm, freeCharms(st).sort()]).toEqual([undefined, ['copperbell', 'whistle']]);
  });
});

describe('callings', () => {
  it('a look at another calling changes nothing', () => {
    const st = party();
    const before = JSON.stringify(st);
    expect(callingLines(st, st.party[0])[0].role).toBe('Main');
    expect(heroStats(asCalling(st.party[0], 'main', 'warrior'))).not.toEqual(heroStats(st.party[0]));
    expect(JSON.stringify(st)).toBe(before);
  });
});

describe('Heal all', () => {
  it('costs what it says, and stops when all are well or the MP is gone', () => {
    const st = party();
    expect(healPreview(st)).toEqual({ mp: 0, why: 'Nobody is badly hurt.' });
    for (const h of st.party) h.hp = Math.ceil(heroStats(h).hp / 3);
    const { mp } = healPreview(st);
    expect(mp).toBeGreaterThan(0);
    expect(healAll(st).mp).toBe(mp);
    expect(st.party.every((h) => h.hp >= heroStats(h).hp * 0.85)).toBe(true);
    st.party[0].hp = 1;
    for (const h of st.party) h.mp = 0;
    expect([healAll(st).casts, healPreview(st).why]).toEqual([0, 'Not enough MP.']);
  });
});

describe('shops', () => {
  it('count what is worn, and put a new piece straight on', () => {
    const st = party();
    st.gold = 1000;
    buy(st, 'gaff', 1, st.party[0]);
    expect([st.party[0].gear.weapon, st.inv.gaff, st.gold, haveText(st, 'gaff')]).toEqual(['gaff', undefined, 1000 - ITEMS.gaff.price!, 'You have 1, worn.']);
    expect(fits(st, 'gaff')[0]).toBe('Maris: wearing one');
    buy(st, 'tonic', 5);
    expect(st.inv.tonic).toBe(5);
    expect(fits(st, 'tonic')).toEqual([]);
  });
  it('everything on the shelves has a price', () => {
    for (const s of Object.values(SHOPS)) for (const i of s.stock) expect(ITEMS[i].price, i).toBeGreaterThan(0);
  });
  it('gear that helps comes first in the bag', () => {
    const st = party();
    st.inv = { boathook: 1, sunblade: 1 };
    for (const h of st.party) h.gear = { weapon: 'gaff' };
    const helped = bagList(st, 1).map((i) => betterFor(st, i).length > 0);
    expect(helped).toEqual([...helped].sort((a, b) => +b - +a));
  });
});

describe('boards and travel', () => {
  it('every board of every map calls, and falls silent when there is nothing left', () => {
    const all = Object.values(NOON_MAPS).flatMap((m) => boardsOf(m).map((b) => b.board));
    expect([...new Set(all)].sort()).toEqual(Object.keys(BOARDS).sort());
    for (const m of Object.values(NOON_MAPS)) for (const o of m.objects ?? []) if (/^board/.test(o.script)) expect(o.script in BOARDS, o.script).toBe(true);
    for (const [id, list] of Object.entries(BOARDS)) {
      const st = newGame();
      expect(boardCalls(st, id), id).toBe(true);
      st.flags = list.flatMap((b) => [b.take, b.beat]);
      expect(boardNews(st, id)).toEqual({ rewards: list.length, notices: 0 });
      st.flags = list.flatMap((b) => [b.take, b.beat, b.paid]);
      expect(boardCalls(st, id), id).toBe(false);
    }
  });
  it('every stop is ground to stand on, clear of ways out, once its flag is set', () => {
    for (const s of STOPS) {
      const m = NOON_MAPS[s.map];
      expect(stand(m, s.x, s.y, new Set([s.from])), `${s.map} ${s.x},${s.y}`).toBe(true);
      expect(m.warps.some((w) => w.x === s.x && w.y === s.y), s.map).toBe(false);
    }
  });
  it('is closed while the story needs the party, and in dungeons', () => {
    const st = newGame();
    st.map = 'oldharbour';
    st.flags = ['started', 'landed', 'saw_harbour'];
    expect(travelBlock(st)).toMatch(/story/);
    st.flags.push('ch2_done');
    expect(travelBlock(st)).toBe('');
    expect(places(st).map((p) => p.here)).toEqual([false, false, true]);
    st.map = 'maze7';
    expect(travelBlock(st)).toMatch(/Only from/);
    st.map = 'westway';
    st.flags.push('stop1');
    expect(travelBlock(st)).toMatch(/story/);
    st.flags.push('ch10_done');
    expect(travelBlock(st)).toBe('');
  });
});

describe('orders in a battle', () => {
  const start = () => startBattle(trialState(), 'pack', seeded(1));
  it('aiming starts at the last foe, and a heal at whoever is worst hurt', () => {
    const b = start();
    expect(aims(b, 'foe', false, 1).start).toBe(1);
    b.foes[1].hp = 0;
    expect(aims(b, 'foe', false, 1)).toMatchObject({ start: 0 });
    expect(aims(b, 'foe', false).list).not.toContain(1);
    b.heroes[2].hp = 5;
    expect(aims(b, 'hero', false).start).toBe(2);
    b.heroes[2].hp = 0;
    expect(aims(b, 'hero', true).list).toEqual([2]);
  });
  it('every grey row says why', () => {
    const b = start();
    for (const u of b.heroes) {
      expect(battleBlock(b, u, SKILLS[u.skills[0]])).toBe('');
      u.mp = 0;
      for (const id of u.skills) if (SKILLS[id].mp) expect(battleBlock(b, u, SKILLS[id]), id).toBe('Not enough MP.');
      b.inv = {};
      expect(commandBlock(b, u, 'item')).not.toBe('');
    }
  });
  it('never more than four icons, and none over the fallen', () => {
    const s = shownOf(start().foes[0]);
    Object.assign(s, { charging: true, asleep: true, guard: true, status: { bound: 1, marked: 1, poison: 1, slow: 1, atkUp: 1 } });
    expect(iconsOf(s)).toHaveLength(4);
    expect(iconsOf(s)[0]).toBe('charge');
    expect(iconsOf({ ...s, hp: 0 })).toEqual([]);
  });
  it('has a key for each button', () => {
    expect(['q', 'E', 'r', 'F', 'x'].map(turnKey)).toEqual(['auto', 'allout', 'repeat', 'duet', undefined]);
    expect(controls.flatMap((c) => c.lines).filter(([k]) => k === 'Q, E, R, F')).toHaveLength(1);
  });
});

describe('the card after a win', () => {
  it('tells what everyone got, calling points included', () => {
    const st = trialState();
    setNoon(st);
    const b = startBattle(st, 'pack', seeded(1));
    for (const f of b.foes) f.hp = 0;
    b.over = 'win';
    const gold = st.gold;
    const r = pay(b);
    expect(r.gold).toBe(st.gold - gold);
    expect(r.cp).toBeGreaterThan(0);
    expect(r.heroes).toHaveLength(4);
  });
});

describe('words fit their windows on a phone', () => {
  const fit = (s: string, w: number) => expect(textWidth(s), s).toBeLessThanOrEqual(w);
  it('gear, charms, callings, skills and places', () => {
    for (const i of Object.values(ITEMS)) fit(`${i.name} x99`, INSIDE - 12 - (i.kind === 'weapon' || i.kind === 'armor' ? textWidth('Better') + 6 : 0));
    for (const c of Object.values(CHARMS)) fit(`${c.name} III`, INSIDE - 18 - textWidth('Smudge'));
    for (const c of Object.values(CALLINGS)) fit(c.name, INSIDE - 18 - textWidth('Second  8/8'));
    for (const s of Object.values(SKILLS)) fit(s.name, INSIDE - 18 - textWidth('99 MP'));
    for (const p of STOPS) fit(NOON_MAPS[p.map].name, INSIDE - 18 - textWidth('Reward'));
    for (const i of HELP_ICONS) fit(i.name, INSIDE);
    // every icon that a battle can show is explained
    const all: Shown = { hp: 1, mp: 0, shield: 0, status: {}, charging: false, guard: false, owed: 0, asleep: false };
    const icons = [{ charging: true }, { guard: true }, { asleep: true }, ...(['poison', 'sleep', 'slow', 'bound', 'marked', 'atkUp', 'defUp'] as const).map((k) => ({ status: { [k]: 1 } }))].flatMap((s) => iconsOf({ ...all, ...s }));
    for (const k of icons) expect(HELP_ICONS.map((i) => i.icon)).toContain(k);
    for (const s of Object.values(SKILLS)) expect(skillFacts(s), s.id).not.toMatch(/- -|chance/);
    for (const { lines } of controls) for (const [what] of lines) fit(what, 105);
  });
  it('every skill tells its details', () => {
    for (const s of Object.values(SKILLS)) expect(skillFacts(s), s.id).not.toBe('');
  });
});
