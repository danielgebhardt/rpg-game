/** Giving orders in a battle (orders.ts), Auto's good sense, and the battle rules that used to waste or give away turns, MP and items. */
import { afterEach, describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { heroArts } from '../src/data/bonds';
import { SKILLS } from '../src/data/skills';
import { runRound, skillBlock, startBattle, takeStolen, wounds, type Action, type Battle, type Ev } from '../src/game/battle';
import { AUTO_MP, autoOrders, autoShouldStop, battleBag, repeatOrders, Round, standing, type Orders } from '../src/game/orders';
import { autoKept, keepAuto, updateSettings } from '../src/game/session';
import { attune, equip, newGame, newHero, setFlag, heroStats, type GameState } from '../src/game/state';

const party = (level = 20): GameState => {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, level));
  st.inv = {};
  return st;
};
const hit: Action = { kind: 'attack', target: 0 };
const defend: Action = { kind: 'defend' };
const item = (id: string, target = 0): Action => ({ kind: 'item', item: id, target });
const start = (st: GameState, troop = 'f1', o: Parameters<typeof startBattle>[3] = {}) => startBattle(st, troop, rng(3), o);

describe('giving orders', () => {
  it('Back past a hero who then picks something else asks the next one again', () => {
    const b = start(party());
    const r = new Round(b);
    r.give(hit);
    r.give(hit);
    expect(r.who).toBe(2);
    r.back();
    r.back();
    expect([r.who, r.fresh, r.canBack]).toEqual([0, true, false]);
    for (let i = 0; i < 4; i++) r.give(defend);
    expect(r.who).toBe(-1);
    expect(r.orders.map((a) => a?.kind)).toEqual(['defend', 'defend', 'defend', 'defend']);
  });

  it('a Dawn Art taken back gives its partner the turn again', () => {
    const st = party();
    setFlag(st, 'bond:kael-lyra:1');
    const b = start(st, 'f1', { tide: 80 });
    const art = heroArts(st, 'lyra')[0];
    expect(art).toBeTruthy();
    const r = new Round(b);
    r.give(hit); // Kael
    // the pair's first Art of a battle leaves Kael's own turn alone
    r.give({ kind: 'skill', skill: art, target: 0 });
    expect(r.orders[0]).toEqual(hit);
    r.back();
    b.joined = [art];
    r.give({ kind: 'skill', skill: art, target: 0 }); // after that, Lyra takes Kael along
    expect(r.orders[0]).toEqual({ kind: 'assist', by: 1 });
    expect(r.who).toBe(2);
    r.back();
    expect(r.orders[0]).toBeUndefined();
    expect(r.orders[1]).toBeUndefined();
    expect(r.who).toBe(0);
    for (let i = 0; i < 4; i++) r.give(hit);
    expect(r.orders.every((a) => a?.kind === 'attack')).toBe(true);
  });

  it('the last of an item is offered to one hero only', () => {
    const st = party();
    st.inv = { herb: 1 };
    const b = start(st);
    const orders: Orders = [item('herb'), undefined, undefined, undefined];
    expect(battleBag(b, st, orders, 1)[0]).toMatchObject({ id: 'herb', left: 0, why: expect.any(String) });
    expect(battleBag(b, st, orders, 0)[0].why).toBeUndefined();
  });
});

describe('Repeat', () => {
  it('does not use an item twice when one is left, and attacks instead of a skill there is no MP for', () => {
    const st = party();
    st.inv = { herb: 1 };
    const b = start(st);
    b.heroes[1].mp = 0;
    const skill = Object.values(SKILLS).find((s) => s.target === 'enemy' && s.mp > 0 && !s.tide)!;
    const acts = repeatOrders(b, st, [item('herb'), { kind: 'skill', skill: skill.id, target: 0 }, item('herb'), defend]);
    expect(acts.map((a) => a?.kind)).toEqual(['item', 'attack', 'attack', 'defend']);
  });
});

describe('Auto', () => {
  afterEach(() => {
    updateSettings({ keepAuto: false });
    keepAuto(false);
  });
  it('spends little MP, and heals whoever is badly hurt', () => {
    const st = party(25);
    const b = start(st);
    for (const a of autoOrders(b, st, 'attack')) if (a?.kind === 'skill') expect(SKILLS[a.skill].mp).toBeLessThanOrEqual(AUTO_MP);
    b.heroes[0].hp = Math.floor(b.heroes[0].mhp * 0.3);
    const heal = autoOrders(b, st, 'attack').filter((a) => a?.kind === 'skill' && SKILLS[a.skill].kind === 'heal');
    expect(heal).toHaveLength(1);
    expect(heal[0]).toMatchObject({ target: 0 });
  });
  it('stops when a hero falls or two are in danger, but not for how it began', () => {
    const b = start(party());
    b.heroes[3].hp = 0;
    const from = standing(b);
    expect(autoShouldStop(b, from)).toBe(false);
    b.heroes[0].hp = 1;
    expect(autoShouldStop(b, from)).toBe(false);
    b.heroes[1].hp = 1;
    expect(autoShouldStop(b, from)).toBe(true);
    b.heroes[1].hp = 0;
    expect(autoShouldStop(b, from)).toBe(true);
  });
  it('stops for one hero alone who is badly hurt', () => {
    const st = party();
    st.party = st.party.slice(0, 1);
    const b = start(st);
    const from = standing(b);
    b.heroes[0].hp = Math.floor(b.heroes[0].mhp * 0.3);
    expect(autoShouldStop(b, from)).toBe(true);
  });
  it('stays on only with the setting, and never against a boss or where there is no way out', () => {
    const st = party();
    keepAuto('allout');
    expect(autoKept(start(st))).toBe(false);
    updateSettings({ keepAuto: true });
    expect(autoKept(start(st))).toBe('allout');
    expect(autoKept(start(st, 'boss_shadow'))).toBe(false);
    expect(autoKept(start(st, 'f1', { noRun: true }))).toBe(false);
  });
});

describe('nothing for free, nothing wasted', () => {
  const round = (b: Battle, st: GameState, who: number, a: Action) => runRound(b, st, b.heroes.map((_, i) => (i === who ? a : defend)));
  it('there is no way out of a fight that has none, and the Smoke Ball is kept', () => {
    const st = party();
    const smoke = 'smokeball';
    st.inv = { [smoke]: 1 };
    const b = start(st, 'f1', { noRun: true });
    expect(b.canRun).toBe(false);
    const bag = battleBag(b, st, [], 0);
    expect(bag[0].why).toBeTruthy();
    round(b, st, 0, item(smoke));
    expect(st.inv[smoke]).toBe(1);
    expect(b.over).not.toBe('escape');
  });
  it('a Dawn Art needs its MP from both', () => {
    const st = party();
    setFlag(st, 'bond:kael-lyra:1');
    const b = start(st, 'f1', { tide: 80 });
    const art = SKILLS[heroArts(st, 'kael')[0]];
    expect(skillBlock(b, b.heroes[0], art)).toBe('');
    b.heroes[1].mp = 0;
    expect(skillBlock(b, b.heroes[0], art)).toMatch(/Lyra needs/);
  });
  it('what was stolen belongs to its own battle', () => {
    const st = party();
    const a = start(st);
    a.stolen.push('herb');
    expect(takeStolen(start(st))).toEqual([]);
    expect(takeStolen(a)).toEqual(['herb']);
    expect(takeStolen(a)).toEqual([]);
  });
  it('changing gear or a shard never heals, nor wakes the fallen', () => {
    const st = party();
    const h = st.party[0];
    h.hp = 5;
    st.party[1].hp = 0;
    equip(st, h, 'armor', undefined);
    st.shardSp = { sun: 0 };
    attune(st, 'sun', 'lyra');
    expect(h.hp).toBe(5);
    expect(st.party[1].hp).toBe(0);
    h.hp = 9999;
    equip(st, h, 'weapon', undefined);
    expect(h.hp).toBe(heroStats(h).hp);
  });
  it('a wind-up lands even if a new phase begins in between', () => {
    const st = party(40);
    const b = start(st, 'boss_shadow');
    const u = b.enemies[0];
    const charge = u.charge ?? u.enemy!.charge ?? u.enemy!.phases?.find((p) => p.charge)?.charge ?? undefined;
    expect(charge).toBeTruthy();
    u.charging = 1 as never;
    u.winding = charge;
    u.charge = undefined;
    const evs: Ev[] = runRound(b, st, b.heroes.map(() => defend));
    expect(evs.some((e) => e.t === 'act' && e.side === 'enemy' && e.label === SKILLS[charge!.skill].name)).toBe(true);
    expect(u.winding).toBeUndefined();
  });
  it('a hurt foe shows it below half and below a quarter', () => {
    expect([100, 50, 49, 25, 24, 0].map((hp) => wounds(hp, 100))).toEqual([0, 0, 1, 1, 2, 0]);
  });
});
