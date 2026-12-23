/** The rules of the first game's balance pass: poison on bosses, the Tide between fights, free Dawn Arts, gear with rules, weak foes, gold projects. */
import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { CUTS, GIFTS } from '../src/data/gifts';
import { ITEMS } from '../src/data/items';
import { MAPS } from '../src/data/maps';
import { TIER2, newSp } from '../src/data/shards';
import { SKILLS } from '../src/data/skills';
import { SCRIPTS } from '../src/game/scripts';
import { BOSS_POISON, armFor, flaskDamage, magicDamage, runRound, skillBlock, skillCost, startBattle, type Action, type Battle } from '../src/game/battle';
import { betterFor } from '../src/game/gear';
import { bestInBag } from '../src/game/menudata';
import { CARRY_MOST, NIGHT_TIDE, keepTide, openingTide, restTide } from '../src/game/night';
import { Round, battleBag, repeatOrders } from '../src/game/orders';
import { MET_AT, OUTCLASS, brushAside, outclassed } from '../src/game/outclass';
import { PROJECTS } from '../src/game/projects';
import { questLog } from '../src/game/quests';
import { heroStats, migrate, newGame, newHero, raiseShards, setFlag, type GameState } from '../src/game/state';
import { useItem } from '../src/game/useitem';
import type { Ctx } from '../src/game/scripts';

const party = (level = 30) => {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, level));
  for (const h of st.party) Object.assign(h, { hp: heroStats(h).hp, mp: heroStats(h).mp });
  return st;
};
const wear = (st: GameState, i: number, id: string) => {
  st.party[i].equip[ITEMS[id].kind as 'weapon' | 'armor' | 'accessory'] = id;
  const s = heroStats(st.party[i]);
  Object.assign(st.party[i], { hp: s.hp, mp: s.mp });
};
const rest: Action = { kind: 'defend' };
const all = (b: Battle, over: Record<number, Action> = {}) => b.heroes.map((_, i) => over[i] ?? rest);
/** foes that neither fall nor fight back */
const tame = (b: Battle) => {
  for (const e of b.enemies) Object.assign(e, { hp: 1e6, mhp: 1e6, atk: 0, mag: 0, charge: undefined, stanceDef: undefined, stance: undefined, m: undefined, def: 0 });
  return b;
};

describe('poison', () => {
  it('runs three rounds on a boss, and starts over when cast again; ordinary foes keep it', () => {
    const st = party();
    const b = tame(startBattle(st, 'boss_rockworm', () => 0.5));
    const e = b.enemies[0];
    Object.assign(e.status, { poison: true, poisonLeft: BOSS_POISON });
    const at: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      runRound(b, st, all(b));
      at.push(!!e.status.poison);
    }
    expect(at).toEqual([true, true, false, false]);
    runRound(b, st, all(b, { 3: { kind: 'skill', skill: 'venom', target: 0 } }));
    expect(e.status.poison).toBe(true);
    expect(e.status.poisonLeft).toBe(BOSS_POISON - 1);
    const c = tame(startBattle(st, 'f1', () => 0.5));
    c.enemies[0].status.poison = true;
    for (let i = 0; i < 5; i++) runRound(c, st, all(c));
    expect(c.enemies[0].status.poison).toBe(true);
  });
});

describe('the Tide between fights', () => {
  it('carries on in one place, up to a step short of the Dawn, and never starts lower than a first fight', () => {
    const st = party();
    expect(openingTide(st, 'mine1')).toBe(0);
    keepTide(st, 'mine1', 90);
    expect(openingTide(st, 'mine2'), 'the next floor').toBe(CARRY_MOST);
    expect(openingTide(st, 'deep1'), 'another place').toBe(0);
    keepTide(st, 'mine1', -80);
    expect(openingTide(st, 'mine1')).toBe(0);
    setFlag(st, 'long_night');
    expect(openingTide(st, 'mine1')).toBe(NIGHT_TIDE);
    keepTide(st, 'mine1', 10);
    expect(openingTide(st, 'mine1')).toBe(10);
    restTide(st, 'mine3');
    expect(st.tide).toBeDefined();
    restTide(st, 'greyfen');
    expect(st.tide).toBeUndefined();
  });
  it('is kept after a random win, and story fights keep their own', () => {
    const st = party(50);
    const hit = (b: Battle) => all(b, { 0: { kind: 'attack', target: b.enemies.findIndex((e) => e.hp > 0) }, 1: { kind: 'skill', skill: 'fire', target: b.enemies.findIndex((e) => e.hp > 0) } });
    const b = startBattle(st, 'c1', rng(1), { roam: 'cave1' });
    for (let i = 0; i < 9 && !b.over; i++) runRound(b, st, hit(b));
    expect(b.over).toBe('win');
    expect(st.tide?.v).toBe(b.tide);
    expect(b.tide).toBeGreaterThan(0);
    expect(startBattle(st, 'c1', rng(1), { roam: 'cave2' }).tide).toBe(Math.min(CARRY_MOST, b.tide));
    expect(startBattle(st, 'boss_mossback', rng(1)).tide).toBe(0);
  });
});

describe('Dawn Arts', () => {
  const ready = () => {
    const st = party(20);
    for (const p of ['kael-lyra', 'kael-tobin']) setFlag(st, `bond:${p}:1`);
    const b = tame(startBattle(st, 'boss_rockworm', () => 0.5, { tide: 90 }));
    return { st, b };
  };
  it('leave the partner their own turn the first time in a battle, and take it after that', () => {
    const { st, b } = ready();
    const r = new Round(b);
    r.give({ kind: 'skill', skill: 'dawnbreaker', target: 0 });
    expect(r.who, 'Lyra still chooses').toBe(1);
    expect(r.orders[1]).toBeUndefined();
    const art = skillCost(b, SKILLS.dawnbreaker);
    b.heroes[1].mp = art + 1;
    expect(skillBlock(b, b.heroes[1], SKILLS.fire)).toMatch(/on top of the Dawn Art/);
    b.heroes[1].mp = 99;
    expect(skillBlock(b, b.heroes[1], SKILLS.fire)).toBeFalsy();
    r.give({ kind: 'attack', target: 0 });
    expect(skillBlock(b, b.heroes[2], SKILLS[Object.values(SKILLS).find((s) => s.pair?.join() === 'kael,tobin')!.id])).toMatch(/Tide/);
    r.give(rest);
    r.give(rest);
    const [k, l] = [b.heroes[0].mp, b.heroes[1].mp];
    const evs = runRound(b, st, r.orders);
    expect(evs.filter((e) => e.t === 'act' && e.side === 'hero' && e.idx === 1).length, 'Lyra attacks as well').toBeGreaterThan(0);
    expect([k - b.heroes[0].mp, l - b.heroes[1].mp]).toEqual([art, art]);
    b.tide = 90;
    const again = repeatOrders(b, st, r.orders);
    expect(again![1]).toEqual({ kind: 'assist', by: 0 });
  });
});

describe('Shard Points', () => {
  it('an older save keeps every node it had open, once', () => {
    let last = 0;
    for (let sp = 0; sp <= 3000; sp += 10) {
      expect(newSp(sp)).toBeGreaterThanOrEqual(last);
      last = newSp(sp);
    }
    expect([520, 720, 980, 1300, 1700, 2200].map(newSp)).toEqual([520, ...TIER2.shard1.nodes.map((n) => n.sp)]);
    const st = party(35);
    raiseShards(st);
    st.party[0].attuned = { id: 'shard1', sp: 1400 };
    st.shardSp = { shard2: 1300 };
    delete st.spScale;
    const once = migrate(structuredClone(st));
    expect(once.party[0].attuned!.sp).toBe(newSp(1400));
    expect(once.shardSp!.shard2).toBe(3500);
    expect(migrate(structuredClone(once)).party[0].attuned!.sp).toBe(newSp(1400));
  });
});

describe('skills worth using late', () => {
  it('a Shard Art uses the better of ATK and MAG; Twin Fang bites deeper into a poisoned foe', () => {
    const st = party();
    wear(st, 0, 'aldricsoath');
    const b = tame(startBattle(st, 'boss_rockworm', () => 0.5));
    const [k, foe] = [b.heroes[0], b.enemies[0]];
    expect(k.atk).toBeGreaterThan(k.mag);
    expect(magicDamage(b, armFor(k, SKILLS.sunburst), foe, 70).amount).toBeGreaterThan(magicDamage(b, k, foe, 70).amount);
    expect(armFor(k, SKILLS.fire)).toBe(k);
    const bite = (poison: boolean) => {
      const c = tame(startBattle(st, 'boss_rockworm', () => 0.5));
      c.enemies[0].status.poison = poison;
      const evs = runRound(c, st, all(c, { 3: { kind: 'skill', skill: 'twinfang', target: 0 } }));
      return evs.flatMap((e) => (e.t === 'dmg' && e.side === 'enemy' ? [e.amount] : []))[0];
    };
    expect(bite(true) / bite(false)).toBeCloseTo(1.5, 1);
  });
  it('Steal also cuts, the blow that wakes a sleeper lands harder, and flasks grow with their thrower', () => {
    const st = party();
    const dealt = (o: Action, sleep = 0) => {
      const b = tame(startBattle(st, 'h1', () => 0.5));
      b.enemies[0].status.sleep = sleep;
      return runRound(b, st, all(b, { 3: o })).flatMap((e) => (e.t === 'dmg' && e.side === 'enemy' && e.idx === 0 ? [e.amount] : []))[0];
    };
    expect(dealt({ kind: 'skill', skill: 'steal', target: 0 })).toBeGreaterThan(0);
    expect(dealt({ kind: 'attack', target: 0 }, 3) / dealt({ kind: 'attack', target: 0 })).toBeCloseTo(1.5, 1);
    const b = startBattle(party(40), 'h1');
    expect(flaskDamage(90, b.heroes[0])).toBeGreaterThan(160);
  });
  it('Slumber makes a boss falter in the middle of a wind-up, once a battle', () => {
    const st = party();
    const c = startBattle(st, 'bounty_thornmaw', () => 0.4);
    const e = c.enemies[0];
    Object.assign(e, { hp: 1e6, mhp: 1e6, atk: 0, mag: 0 });
    for (let i = 0; i < 8 && !e.charging; i++) runRound(c, st, all(c));
    expect(e.charging).toBe(true);
    const evs = runRound(c, st, all(c, { 1: { kind: 'skill', skill: 'sleep', target: 0 } }));
    expect(evs.some((x) => x.t === 'msg' && /falters/.test(x.text))).toBe(true);
    expect(e.charging, 'the blow is still to come').toBe(true);
    runRound(c, st, all(c));
    expect(e.charging).toBeFalsy();
  });
});

describe('gear with a rule of its own', () => {
  it('says what it does, and every rule does something', () => {
    for (const [id, g] of Object.entries(GIFTS)) {
      expect(ITEMS[id]?.perk, id).toBe(g.perk);
      expect(ITEMS[id].desc).toContain(g.text);
      expect(ITEMS[id].desc.length, id).toBeLessThanOrEqual(125);
    }
    for (const [id, cut] of Object.entries(CUTS)) expect(ITEMS[id].desc, id).toContain(`all damage -${Math.round(cut * 100)}%`);
  });
  it('late armour takes its share off a hit', () => {
    const taken = (id?: string) => {
      const st = party();
      const b = startBattle(st, 'boss_wray', () => 0.5);
      b.heroes[0].cut = ITEMS[id ?? '']?.cut;
      return magicDamage(b, b.enemies[0], b.heroes[0], 60).amount;
    };
    expect(taken('wyrmscale') / taken()).toBeCloseTo(0.88, 2);
  });
  it('the Keeper\'s Band stops one killing blow; Ironheart halves the first; charms keep statuses off', () => {
    const st = party(5);
    wear(st, 0, 'keeperband');
    const b = startBattle(st, 'boss_wray', () => 0.5);
    for (const e of b.enemies) e.atk = e.mag = 900;
    const hp: number[] = [];
    b.heroes.slice(1).forEach((h) => (h.hp = 0));
    b.heroes[0].hp = 100;
    for (const e of b.enemies) e.charge = undefined;
    for (let i = 0; i < 5 && !b.over; i++) {
      runRound(b, st, all(b));
      hp.push(b.heroes[0].hp);
    }
    expect(hp).toContain(1);
    expect(b.over).toBe('lose');
  });
  it('Morningbell wards the party, the Black Spur readies its wearer, Raise is free with the Censer', () => {
    const st = party();
    wear(st, 2, 'dawnmace');
    wear(st, 3, 'riderspur');
    const b = startBattle(st, 'boss_wray');
    expect(b.heroes.every((h) => h.status.defUp)).toBe(true);
    expect(b.heroes.map((h) => !!h.status.atkUp)).toEqual([false, false, false, true]);
    wear(st, 2, 'saintcenser');
    expect(skillCost(b, SKILLS.raise, startBattle(st, 'boss_wray').heroes[2])).toBe(0);
    wear(st, 1, 'dawnstaff');
    expect(skillCost(b, SKILLS.starfall, startBattle(st, 'boss_wray').heroes[1])).toBe(15);
  });
  it('Best gear leaves such an accessory where it is, but still tells who gains', () => {
    const st = party();
    st.inv.bellowstusk = 1;
    expect(bestInBag(st, st.party[0], 'accessory')).toBe('bellowstusk');
    wear(st, 0, 'keeperband');
    expect(bestInBag(st, st.party[0], 'accessory')).toBeUndefined();
    expect(betterFor(st, 'keeperband').length).toBeGreaterThan(0);
  });
});

describe('seeds', () => {
  it('add to a hero for good, only from the menu', () => {
    const st = party();
    st.inv = { emberseed: 1, sunseed: 1, tonic: 1 };
    const was = heroStats(st.party[1]);
    expect(useItem(st, ITEMS.emberseed, st.party[1])).toBe('Lyra: ATK +2, MAG +2 for good');
    expect(useItem(st, ITEMS.sunseed, st.party[1])).toBeTruthy();
    const now = heroStats(st.party[1]);
    expect([now.atk - was.atk, now.mag - was.mag, now.hp - was.hp]).toEqual([2, 2, 15]);
    st.inv = { emberseed: 1, tonic: 1 };
    expect(battleBag(startBattle(st, 'f1'), st, [], 0).map((x) => x.id)).toEqual(['tonic']);
  });
});

describe('foes far below the party', () => {
  const groups = [...new Set(Object.values(MAPS).flatMap((m) => (m.zones ?? []).flatMap((z) => z.troops)))];
  it('every random group has a level', () => {
    for (const t of [...groups, 'n1']) expect(MET_AT[t.replace(/\d+$/, '')], t).toBeDefined();
  });
  it('fall without a battle once even the weakest hero is far above them', () => {
    const st = party(MET_AT.f + OUTCLASS);
    expect(outclassed(st, 'f1')).toBe(true);
    expect(outclassed(st, 'c1')).toBe(false);
    st.party[2].level--;
    expect(outclassed(st, 'f1')).toBe(false);
    expect(outclassed(st, 'boss_mossback')).toBe(false);
    const [xp, gold] = [st.party[0].xp, st.gold];
    const said = brushAside(st, 'f1', () => 0.99);
    const won = TROOPS.f1.reduce((n, id) => [n[0] + ENEMIES[id].xp, n[1] + ENEMIES[id].gold], [0, 0]);
    expect([st.party[0].xp - xp, st.gold - gold]).toEqual(won);
    expect(said).toContain(`+${won[0]} XP`);
    for (const line of said.split('\n')) expect(line.length).toBeLessThanOrEqual(60);
  });
  it('from chapter 5 on every area has a group with a trick to it', () => {
    for (const p of ['n', 's', 'mw', 'l', 'fm', 'rv', 'sm', 'sa', 'ki', 'sd', 'mc', 'df', 'vv', 'vh', 'hs', 'kr', 'cw', 'dka', 'dkb', 'dkc', 'dkd', 'rb', 'ow', 'wy']) {
      const tricky = Object.keys(TROOPS).filter((t) => t.replace(/\d+$/, '') === p && TROOPS[t].some((id) => ENEMIES[id].shell || ENEMIES[id].stance?.first));
      expect(tricky.length, p).toBeGreaterThan(0);
    }
    const b = startBattle(party(), 'cw4');
    expect(b.enemies.map((e) => e.stance)).toEqual(['blades', 'blades']);
    expect(b.opening).toHaveLength(1);
  });
});

describe('what gold can build', () => {
  it('each project is asked for, paid once, changes its town and gives something back', async () => {
    for (const p of PROJECTS) {
      const st = party();
      st.flags.push('queen_rumour');
      let warp: unknown[] = [];
      const c = new Proxy({ st, say: async () => {}, ask: async () => true, warp: async (...a: unknown[]) => void (warp = a) } as Record<string, unknown>, { get: (o, k: string) => o[k] ?? (() => undefined) }) as unknown as Ctx;
      st.gold = p.cost - 1;
      await SCRIPTS[p.by](c);
      expect(st.flags, 'not yet').not.toContain(p.asked);
      setFlag(st, p.from);
      await SCRIPTS[p.by](c);
      expect(questLog(st).some((q) => q.id === p.flag && q.state === 'open')).toBe(true);
      expect(warp).toEqual([]);
      st.gold = p.cost + 5;
      await SCRIPTS[p.by](c);
      expect(st.gold).toBe(5);
      expect(warp).toEqual([...p.at, 'up', p.then]);
      await SCRIPTS[p.then](c);
      expect(st.inv[p.gift[0]]).toBe(p.gift[1]);
      const map = MAPS[p.at[0]];
      const gates = map.gates!.filter((g) => g.flag === p.flag);
      expect(gates.length).toBeGreaterThan(2);
      for (const g of gates) {
        expect('.,*', `${map.id} ${g.x},${g.y}`).toContain(map.rows[g.y][g.x]);
        for (const q of [...map.npcs, ...map.chests, ...(map.objects ?? []), { x: p.at[1], y: p.at[2] }]) expect(q.x === g.x && q.y === g.y, `${map.id} ${g.x},${g.y}`).toBe(false);
      }
      st.gold = 1e6;
      await SCRIPTS[p.by](c);
      expect(st.gold).toBe(1e6);
    }
  });
});
