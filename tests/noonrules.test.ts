/** Rules of The Long Noon's battles that hold in every chapter: the strip's previews, pushes, who gets up again, Auto, XP. */
import { describe, expect, it } from 'vitest';
import { byId } from '../src/noon/data/byid';
import { FOES, TROOPS } from '../src/noon/data/foes';
import { MAPS1 } from '../src/noon/data/maps';
import { MAPS10 } from '../src/noon/data/maps10';
import { MAPS2 } from '../src/noon/data/maps2';
import { MAPS3 } from '../src/noon/data/maps3';
import { MAPS4 } from '../src/noon/data/maps4';
import { MAPS5 } from '../src/noon/data/maps5';
import { MAPS6 } from '../src/noon/data/maps6';
import { MAPS7 } from '../src/noon/data/maps7';
import { MAPS8 } from '../src/noon/data/maps8';
import { MAPS9 } from '../src/noon/data/maps9';
import { NOON_MAPS } from '../src/noon/data/world';
import { ITEMS } from '../src/noon/data/items';
import { SKILLS } from '../src/noon/data/skills';
import { updateSettings } from '../src/game/session';
import { lesson } from '../src/noon/lessons';
import { autoKept, keepAuto } from '../src/noon/session';
import { autoMp, autoAct, autoShouldStop, standing } from '../src/noon/rules/auto';
import { act, canAct, canUse, canWait, current, forecast, inShade, startBattle, xpFor, type Action, type Battle, type Unit } from '../src/noon/rules/battle';
import { newGame, newHero } from '../src/noon/rules/state';
import { castSkill, itemBlock, skillBlock, skillHelps, useItem } from '../src/noon/useitem';
import { seeded } from './noonsim';

const ALL = ['maris', 'smudge', 'teo', 'juno'] as const;
const game = (level = 30, second: Record<string, string> = {}) => {
  const st = newGame();
  st.party = ALL.map((id) => {
    const h = newHero(id, level);
    if (second[id]) h.second = second[id] as typeof h.second;
    return h;
  });
  st.inv = { strongtonic: 2, smelling: 1 };
  return st;
};
const line = (b: Battle, n: number, a?: Action) => forecast(b, n, a).map((s) => `${s.side}${s.idx}${s.shade ? ' shade' : ''}`);
function turnOf(b: Battle, id: string): Unit {
  const u = b.heroes.find((h) => h.id === id)!;
  u.at = Math.min(...[...b.heroes, ...b.foes].filter((x) => x.hp > 0).map((x) => x.at)) - 0.01;
  return u;
}

describe('data', () => {
  it('no id is used twice', () => {
    expect(() => byId([{ id: 'a' }, { id: 'a' }])).toThrow('twice');
    const maps = [MAPS1, MAPS2, MAPS3, MAPS4, MAPS5, MAPS6, MAPS7, MAPS8, MAPS9, MAPS10];
    expect(maps.reduce((n, m) => n + Object.keys(m).length, 0)).toBe(Object.keys(NOON_MAPS).length);
  });
});

describe('the strip before a move', () => {
  it('shows what comes of it, for any move against anything, unless somebody falls', () => {
    let tried = 0;
    const skills = Object.values(SKILLS).filter((s) => !s.id.startsWith('f_') && !s.pair).map((s) => s.id);
    for (const [k, troop] of Object.keys(TROOPS).entries()) {
      const rand = seeded(k + 1);
      const b = startBattle(game(38), troop, rand);
      for (const h of b.heroes) h.skills = skills;
      for (let i = 0; i < 40 && !b.over; i++) {
        const u = current(b);
        if (u.side === 'foe' || !canAct(u)) {
          b.rand = rand;
          act(b);
          continue;
        }
        u.mp = u.mmp = 99;
        for (const h of b.heroes) if (h.hp > 0) h.hp = h.mhp;
        const usable = skills.filter((id) => canUse(b, u, SKILLS[id]));
        const id = usable[Math.floor(rand() * usable.length)];
        const foe = b.foes.find((f) => f.hp > 0)!.idx;
        const down = b.heroes.findIndex((h) => h.hp <= 0);
        const target = SKILLS[id].target === 'enemy' ? foe : SKILLS[id].target === 'deadAlly' ? down : (u.idx + 1) % 4;
        const a: Action = i % 9 === 4 && canWait(b, u) ? { kind: 'wait' } : i % 9 === 7 ? { kind: 'defend' } : { kind: 'skill', skill: id, target };
        const seen = line(b, 8, a);
        // ordinary luck: nothing misses, and nothing happens that has less than an even chance
        b.rand = () => 0.5;
        const phases = b.foes.map((f) => f.phase).join();
        const evs = act(b, a);
        if (evs.some((e) => e.t === 'ko') || b.foes.map((f) => f.phase).join() !== phases || b.over) continue;
        tried++;
        expect(line(b, 7), `${troop}: ${JSON.stringify(a)}`).toEqual(a.kind === 'wait' ? seen.slice(0, 7) : seen.slice(1));
      }
    }
    expect(tried).toBeGreaterThan(1500);
  });
  it('trying a move changes nothing', () => {
    const b = startBattle(game(), 'gnomon', seeded(3));
    turnOf(b, 'maris');
    const was = JSON.stringify(b);
    for (const id of ['parasol', 'skewer', 'hurry', 'firstbell']) forecast(b, 8, { kind: 'skill', skill: id, target: 0 });
    forecast(b, 8, { kind: 'item', item: 'strongtonic', target: 1 });
    forecast(b, 8, { kind: 'wait' });
    expect(JSON.stringify(b)).toBe(was);
  });
  it('does not tell when a blow would be the last', () => {
    const b = startBattle(game(), 'gnomon', seeded(3));
    turnOf(b, 'maris');
    b.foes[0].hp = 1;
    expect(line(b, 12, { kind: 'attack', target: 0 }).some((s) => s.startsWith('foe'))).toBe(true);
  });
});

describe('setting a boss back', () => {
  it('works half as well each time, until it has had a turn', () => {
    const b = startBattle(game(), 'gnomon', seeded(1));
    const f = b.foes[0];
    f.hp = f.mhp = 1e6;
    f.at = 500;
    const push = () => {
      const u = turnOf(b, 'maris');
      Object.assign(u, { mp: 99, skills: ['changes'] });
      const at = f.at;
      act(b, { kind: 'skill', skill: 'changes', target: 0 });
      return f.at - at;
    };
    const [a, c, d] = [push(), push(), push()];
    expect(c / a).toBeCloseTo(0.5, 1);
    expect(d / a).toBeCloseTo(0.25, 1);
    f.at = 0;
    act(b);
    f.at = 500;
    expect(push()).toBeCloseTo(a, 3);
  });
  it('nobody can keep one from moving', () => {
    const push = (b: Battle, u: Unit): Action => {
      const [best] = u.skills.filter((id) => SKILLS[id].push! > 0 && canUse(b, u, SKILLS[id])).sort((x, y) => SKILLS[y].push! * (SKILLS[y].hits ?? 1) - SKILLS[x].push! * (SKILLS[x].hits ?? 1));
      return best ? { kind: 'skill', skill: best, target: 0 } : { kind: 'attack', target: 0 };
    };
    for (const [troop, ids] of Object.entries(TROOPS)) {
      if (ids.length > 1 || !FOES[ids[0]].boss) continue;
      const b = startBattle(game(38), troop, seeded(4));
      const f = b.foes[0];
      f.hp = f.mhp = 1e8;
      let turns = 0;
      for (let i = 0; i < 80 && !b.over; i++) {
        const u = current(b);
        if (u.side === 'foe') turns++;
        else Object.assign(u, { mp: 99, hp: u.mhp, skills: ['changes', 'skewer', 'holdline', 'toll'] });
        for (const h of b.heroes) h.hp = h.mhp;
        act(b, canAct(u) && u.side === 'hero' ? push(b, u) : undefined);
      }
      expect(turns, troop).toBeGreaterThan(3);
    }
  });
});

describe('getting up again', () => {
  it('gives one turn, not all those missed', () => {
    for (const how of [{ kind: 'skill', skill: 'raise' }, { kind: 'item', item: 'smelling' }] as const) {
      const b = startBattle(game(), 'gnomon', seeded(2));
      b.foes[0].hp = b.foes[0].mhp = 1e6;
      const t = b.heroes[1];
      t.hp = 0;
      // far behind everyone else by now
      for (const u of [...b.heroes, ...b.foes]) if (u !== t) u.at += 200;
      const u = turnOf(b, 'teo');
      Object.assign(u, { mp: 99, skills: ['raise'] });
      act(b, { ...how, target: 1 } as Action);
      expect(t.hp).toBeGreaterThan(0);
      expect(t.at).toBeGreaterThan(200);
      expect(line(b, 4).filter((s) => s.startsWith('hero1')).length).toBeLessThan(2);
    }
  });
  it('the last one in the bag is gone once used', () => {
    const b = startBattle(game(), 'gnomon', seeded(2));
    b.heroes[1].hp = 0;
    turnOf(b, 'maris');
    act(b, { kind: 'item', item: 'smelling', target: 1 });
    expect(Object.keys(b.inv)).toEqual(['strongtonic']);
  });
});

describe('Auto', () => {
  it('heals whoever is badly hurt, and else attacks for next to nothing', () => {
    const b = startBattle(game(), 'gnomon', seeded(2));
    const u = turnOf(b, 'teo');
    Object.assign(u, { mp: 99, mmp: 40, skills: ['heal', 'mendall', 'umbral'] });
    expect(autoAct(b, u)).toEqual({ kind: 'attack', target: 0 });
    // with more MP to draw on it spends more
    u.mmp = SKILLS.umbral.mp * 20;
    expect(autoAct(b, u)).toEqual({ kind: 'skill', skill: 'umbral', target: 0 });
    u.mmp = 40;
    b.heroes[0].hp = Math.round(b.heroes[0].mhp * 0.3);
    expect(autoAct(b, u)).toEqual({ kind: 'skill', skill: 'heal', target: 0 });
    b.heroes[1].hp = Math.round(b.heroes[1].mhp * 0.2);
    expect(autoAct(b, u)).toMatchObject({ skill: 'mendall' });
    const m = turnOf(b, 'maris');
    for (const h of b.heroes) h.hp = h.mhp;
    Object.assign(m, { mp: 99, skills: Object.keys(SKILLS).filter((id) => !id.startsWith('f_')), id: 'maris' });
    const a = autoAct(b, m);
    if (a.kind === 'skill') expect(SKILLS[a.skill].mp).toBeLessThanOrEqual(autoMp(m) * 2);
  });
  it('stops when somebody falls, or two are nearly down', () => {
    const b = startBattle(game(), 'gnomon', seeded(2));
    const from = standing(b);
    expect(autoShouldStop(b, from)).toBe(false);
    b.heroes[0].hp = 1;
    expect(autoShouldStop(b, from)).toBe(false);
    b.heroes[1].hp = 1;
    expect(autoShouldStop(b, from)).toBe(true);
    // whoever turned it on like this meant it
    expect(autoShouldStop(b, standing(b))).toBe(false);
    b.heroes[2].hp = 0;
    expect(autoShouldStop(b, standing(b))).toBe(false);
    expect(autoShouldStop(b, from)).toBe(true);
  });
  it('stops for one hero alone who is badly hurt, and does not go on by itself into the next fight', () => {
    const st = game();
    st.party = [st.party[0]];
    const b = startBattle(st, 'gull2', seeded(2));
    const from = standing(b);
    b.heroes[0].hp = Math.ceil(b.heroes[0].mhp * 0.4);
    expect(autoShouldStop(b, from)).toBe(false);
    b.heroes[0].hp = Math.floor(b.heroes[0].mhp * 0.3);
    expect(autoShouldStop(b, from)).toBe(true);
    updateSettings({ keepAuto: true });
    keepAuto('auto');
    expect(autoKept(b)).toBe(false);
    b.heroes[0].hp = b.heroes[0].mhp;
    expect(autoKept(b)).toBe('auto');
    updateSettings({ keepAuto: false });
    keepAuto(false);
  });
});

it('a battle teaches less the further a foe is beneath a hero', () => {
  const b = startBattle(game(), 'wickmoth', seeded(1));
  const { level, xp } = FOES.wickmoth;
  expect([-3, 0, 1, 2, 3, 5, 9].map((d) => xpFor(b, level + d) / xp).map((n) => Math.round(n * 100) / 100)).toEqual([1, 1, 1, 0.8, 0.6, 0.2, 0.1]);
});

describe('how turns work is taught in the first fights', () => {
  it('a line at a time, each when it is there to see, and only once', () => {
    const st = game(5);
    const told: string[] = [];
    let fights = 0;
    for (; fights < 6; fights++) {
      const b = startBattle(st, 'pack', seeded(fights + 1));
      let said = 0;
      for (let i = 0; i < 40 && !b.over; i++) {
        const u = current(b);
        const text = u.side === 'hero' && canAct(u) ? lesson(st, b, u, said) : undefined;
        if (text) {
          said++;
          told.push(text);
          if (text.startsWith('This turn')) expect(text.includes('in the shade')).toBe(inShade(b));
        }
        for (const h of b.heroes) h.hp = h.mhp;
        act(b, u.side === 'hero' ? { kind: 'defend' } : undefined);
      }
      expect(said).toBeLessThanOrEqual(2);
    }
    expect(told.length).toBe(5);
    expect(new Set(told).size).toBe(5);
    expect(told[0]).toContain('strip');
    // whatever comes up first, Wait is explained once the sun and the shade have been
    const at = (s: string) => told.findIndex((t) => t.includes(s));
    expect(at('Wait lets')).toBeGreaterThan(Math.max(at('in the sun: you'), at('in the shade: skills')));
  });
});

describe('the menu wastes nothing', () => {
  it('a healing skill needs somebody hurt, and cures are for battles', () => {
    const st = game(20);
    const teo = st.party.find((h) => h.id === 'teo')!;
    expect(skillBlock(st, teo, SKILLS.heal)).toContain('Nobody');
    expect(itemBlock(st, ITEMS.strongtonic)).toContain('Nobody');
    for (const id of ['bitterleaf', 'smelling']) expect(itemBlock(st, ITEMS[id])).toBe('Only in battle.');
    for (const id of ['purify', 'raise']) expect(skillBlock(st, teo, SKILLS[id])).toBe('Only in battle.');
    const hurt = st.party[0];
    hurt.hp = 1;
    expect(skillBlock(st, teo, SKILLS.heal)).toBe('');
    expect(skillHelps(SKILLS.heal, teo)).toBe(false);
    const mp = teo.mp;
    castSkill(st, teo, SKILLS.heal, hurt);
    expect([hurt.hp > 1, teo.mp]).toEqual([true, mp - SKILLS.heal.mp]);
    useItem(st, ITEMS.strongtonic, hurt);
    expect(st.inv.strongtonic).toBe(1);
    teo.mp = 0;
    expect(skillBlock(st, teo, SKILLS.heal)).toBe('Not enough MP.');
  });
});
