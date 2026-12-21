import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { canUseSkill, runRound, startBattle, type Battle } from '../src/game/battle';
import { heroStats, newGame, newHero, type GameState } from '../src/game/state';
import { CH4, canCampRest } from '../src/game/scripts4';
import { MAPS } from '../src/data/maps';
import type { Ctx } from '../src/game/scripts';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { SKILLS } from '../src/data/skills';
import { BOUNTIES } from '../src/data/bounties';
import { bondFlag, heroArts, talksOpen, TALKS } from '../src/data/bonds';
import { kit, play, sk } from './sim';

type Stage = 'mine' | 'moor';
/**
 * The party in chapter 4. In the mine Kael carries the Ember Shard and Vex the Gale Shard, with
 * Ashlands gear. On the moor (after Grimmald) the Dusk Shard sits on Vex, the Gale Shard has moved
 * to Lyra, and everyone has Greyfen gear.
 */
export function party(L: number, stage: Stage): GameState {
  const st = newGame();
  st.party = [newHero('kael', L), newHero('lyra', L), newHero('tobin', L), newHero('vex', L - 1)];
  if (stage === 'mine') {
    st.party[0].attuned = { id: 'shard1', sp: 1200 };
    st.party[3].attuned = { id: 'shard2', sp: 700 };
    kit(st, ['steelsword', 'moonstaff', 'holymace', 'fang', 'runeblade', 'plate', 'sagerobe', 'shadowgarb', 'amulet']);
  } else {
    st.party[0].attuned = { id: 'shard1', sp: 1500 };
    st.party[1].attuned = { id: 'shard2', sp: 800 };
    st.party[3].attuned = { id: 'shard3', sp: 250 };
    kit(st, ['runeblade', 'moonstaff', 'holymace', 'fang', 'mithrilsword', 'sorcstaff', 'runemace', 'nightfang', 'mithrilmail', 'mysticrobe', 'nightgarb', 'amulet', 'moonstone']);
  }
  st.inv.tonic = 6;
  st.inv.megatonic = 3;
  st.inv.plume = 2;
  st.inv.sunflask = 3;
  return st;
}
const tg = (b: Battle) => b.enemies.findIndex((e) => e.hp > 0);
const several = (b: Battle) => b.enemies.filter((e) => e.hp > 0).length > 1;

/** Fight a troop n times with a plain, sensible party; returns wins and the average rounds. */
export function fight(troop: string, L: number, stage: Stage, n: number, tide = 0) {
  let wins = 0;
  let rounds = 0;
  const boss = !!ENEMIES[TROOPS[troop].find((id) => ENEMIES[id].boss) ?? TROOPS[troop][0]].boss;
  for (let seed = 1; seed <= n; seed++) {
    const st = party(L, stage);
    const b = startBattle(st, troop, rng(seed), { tide });
    const weak = (b: Battle) => ENEMIES[b.enemies[Math.max(0, tg(b))].enemy!.id].weak ?? [];
    const spell = (b: Battle) => {
      const w = weak(b);
      if (w.includes('ice')) return several(b) ? 'glacier' : 'frost';
      if (w.includes('bolt')) return several(b) ? 'tempest' : 'spark';
      if (w.includes('fire')) return 'blaze';
      return several(b) ? 'glacier' : 'blaze';
    };
    let r = 0;
    while (!b.over && r++ < 80)
      play(
        b,
        st,
        {
          kael: (b) => sk(b, st, 0, 'sunburst') ?? sk(b, st, 0, 'dawnblade', tg(b)) ?? sk(b, st, 0, 'power', tg(b)) ?? { kind: 'attack', target: tg(b) },
          lyra: (b) => sk(b, st, 1, spell(b), tg(b)) ?? { kind: 'attack', target: tg(b) },
          tobin: (b) => (weak(b).includes('holy') ? sk(b, st, 2, 'smite', tg(b)) : null) ?? { kind: 'attack', target: tg(b) },
          vex: (b) =>
            sk(b, st, 3, 'tailwind') ?? sk(b, st, 3, 'siphon', tg(b)) ?? (several(b) ? sk(b, st, 3, 'galeslash') : null) ?? sk(b, st, 3, 'twinfang', tg(b)) ?? { kind: 'attack', target: tg(b) },
        },
        boss ? { flask: 'sunflask' } : {},
      );
    if (b.over === 'win') wins++;
    rounds += r;
  }
  return { wins, rounds: rounds / n };
}

describe('chapter 4 balance', () => {
  const wins = (t: string, L: number, st: Stage, tide = 0) => fight(t, L, st, 20, tide).wins;
  it('mine, moor, cove and deep monsters are fair fights that take a couple of rounds', () => {
    const groups: [string[], number, Stage][] = [
      [['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8'], 14, 'mine'],
      [['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'x1', 'x2', 'x3', 'x4', 'x5'], 16, 'moor'],
      [['d1', 'd2', 'd3', 'd4', 'd5'], 20, 'moor'],
    ];
    for (const [ts, L, st] of groups)
      for (const t of ts) {
        const r = fight(t, L, st, 10);
        expect(r.wins, t).toBe(10);
        expect(r.rounds, t).toBeGreaterThanOrEqual(1.5);
      }
  });
  it('Rockworm: usually won at level 14, often lost at 13', () => {
    expect(wins('boss_rockworm', 14, 'mine')).toBeGreaterThanOrEqual(15);
    expect(wins('boss_rockworm', 13, 'mine')).toBeLessThanOrEqual(15);
  });
  it('Ser Grimmald: usually won at level 16, mostly lost when rushed at 14', () => {
    expect(wins('boss_grimmald', 16, 'mine', -20)).toBeGreaterThanOrEqual(12);
    expect(wins('boss_grimmald', 14, 'mine', -20)).toBeLessThanOrEqual(10);
  });
  it('Captain Merrow (Vex\'s quest): usually won at level 18, a real risk at 16', () => {
    expect(wins('boss_merrow', 18, 'moor')).toBeGreaterThanOrEqual(15);
    expect(wins('boss_merrow', 16, 'moor')).toBeLessThanOrEqual(16);
  });
  it('every Greyfen bounty is a long fight that a level 18 party usually wins', () => {
    for (const bo of BOUNTIES.filter((b) => b.board === 'greyfen')) {
      const r = fight(bo.troop, 18, 'moor', 20);
      expect(r.wins, bo.id).toBeGreaterThanOrEqual(16);
      expect(r.rounds, bo.id).toBeGreaterThanOrEqual(8);
    }
  });
  it('the Gloamheart is an optional superboss: hopeless at 20, beatable around 24', () => {
    expect(wins('boss_gloamheart', 20, 'moor', -30)).toBeLessThanOrEqual(4);
    expect(wins('boss_gloamheart', 24, 'moor', -30)).toBeGreaterThanOrEqual(12);
  });
  it('Lord Morvane at the gate cannot be beaten', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const st = party(30, 'moor');
      const b = startBattle(st, 'boss_morvane_gate', rng(seed), { tide: -60 });
      let r = 0;
      while (!b.over && r++ < 60) runRound(b, st, b.heroes.map(() => ({ kind: 'attack', target: 0 })));
      expect(b.over).toBe('lose');
    }
  });
});

describe('bonds and Dawn Arts', () => {
  const kl = ['kael', 'lyra'] as [string, string];
  it('campfire talks open with the story and teach the pair their art', () => {
    const st = party(15, 'mine');
    expect(talksOpen(st)).toEqual([]);
    st.flags.push('chapter3_done');
    const open = talksOpen(st).map((t) => t.pair.join('-'));
    expect(open).toContain('kael-lyra');
    expect(heroArts(st, 'kael')).toEqual([]);
    st.flags.push(bondFlag(kl, 1));
    expect(heroArts(st, 'kael')).toContain('dawnbreaker');
    expect(heroArts(st, 'lyra')).toContain('dawnbreaker');
    expect(talksOpen(st).map((t) => t.pair.join('-'))).not.toContain('kael-lyra');
    // every pair has a talk, and every art is a real two-hero Dawn skill
    for (const t of TALKS) expect(SKILLS[heroArts({ ...st, flags: [...st.flags, bondFlag(t.pair, 1), 'chapter3_done', 'beat_rockworm', 'met_greyfen'] }, t.pair[0]).find((a) => SKILLS[a].pair?.includes(t.pair[1]))!]).toBeDefined();
  });
  it('a Dawn Art needs the Dawn, the partner standing, and MP from both', () => {
    const st = party(15, 'mine');
    st.flags.push(bondFlag(kl, 1));
    const b = startBattle(st, 'boss_rockworm', rng(3), { tide: 0 });
    const kael = b.heroes[0];
    const lyra = b.heroes[1];
    const art = SKILLS.dawnbreaker;
    expect(canUseSkill(b, kael, art)).toBe(false); // not Dawn yet
    b.tide = 80;
    expect(canUseSkill(b, kael, art)).toBe(true);
    const k0 = kael.mp;
    const l0 = lyra.mp;
    const hp0 = b.enemies[0].hp;
    runRound(b, st, [{ kind: 'skill', skill: 'dawnbreaker', target: 0 }, { kind: 'assist', by: 0 }, { kind: 'defend' }, { kind: 'defend' }]);
    expect(kael.mp).toBe(k0 - art.mp);
    expect(lyra.mp).toBe(l0 - art.mp);
    expect(b.enemies[0].hp).toBeLessThan(hp0);
    // the art spends the Tide
    expect(b.tide).toBeLessThan(50);
    b.tide = 80;
    lyra.hp = 0;
    expect(canUseSkill(b, kael, art)).toBe(false);
  });
  it('Second Chance raises the fallen', () => {
    const st = party(15, 'mine');
    st.flags.push(bondFlag(['tobin', 'vex'], 1));
    const b = startBattle(st, 'h3', rng(4), { tide: 90 });
    b.heroes[0].hp = 0;
    runRound(b, st, [undefined, { kind: 'defend' }, { kind: 'skill', skill: 'secondchance', target: 0 }, { kind: 'assist', by: 2 }]);
    expect(b.heroes[0].hp).toBeGreaterThan(0);
  });
});

describe('campfire rest', () => {
  it('Rest is free and brings everyone, fallen heroes too, back to full', async () => {
    const st = party(15, 'mine');
    st.map = 'mine1';
    st.flags.push('tut_campfire');
    st.gold = 123;
    st.party[0].hp = 0;
    st.party[1].hp = 5;
    st.party[1].mp = 0;
    st.party[2].poison = true;
    const menus: string[][] = [];
    const picks = ['Rest', 'Leave'];
    const noop = async () => {};
    const c = {
      st,
      say: noop,
      choose: async (opts: string[]) => {
        menus.push(opts);
        return opts.indexOf(picks.shift()!);
      },
      fadeOut: noop,
      fadeIn: noop,
      wait: noop,
      sfx: () => {},
      refresh: () => {},
    } as unknown as Ctx;
    await CH4.campfire(c);
    expect(menus[0].slice(-3)).toEqual(['Rest', 'Save', 'Leave']);
    expect(menus.length).toBe(2); // back to the campfire menu after resting
    for (const h of st.party) {
      const s = heroStats(h);
      expect(h.hp).toBe(s.hp);
      expect(h.mp).toBe(s.mp);
      expect(h.poison).toBe(false);
    }
    expect(st.gold).toBe(123);
  });
  it('town campfires have no Rest (the inn is for that), dungeon and wild ones do', async () => {
    const menus: string[][] = [];
    const st = party(15, 'moor');
    st.flags.push('tut_campfire');
    const c = { st, say: async () => {}, choose: async (o: string[]) => (menus.push(o), -1) } as unknown as Ctx;
    for (const id of Object.keys(MAPS).filter((m) => MAPS[m].rows.some((r) => r.includes('@')))) {
      st.map = id;
      menus.length = 0;
      await CH4.campfire(c);
      expect(menus[0].includes('Rest'), id).toBe(MAPS[id].kind !== 'town' || !!MAPS[id].zones?.length || !!MAPS[id].wild);
      expect(menus[0].slice(-2)).toEqual(['Save', 'Leave']);
    }
    expect(canCampRest('greyfen')).toBe(false);
    expect(canCampRest('cinder')).toBe(false);
    expect(canCampRest('mine1')).toBe(true);
    expect(canCampRest('frostmarch')).toBe(true); // a town-kind field with monsters
    expect(canCampRest('hearthwick')).toBe(false);
  });
});
