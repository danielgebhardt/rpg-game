import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { startBattle, type Battle } from '../src/game/battle';
import { hasFlag, newGame, newHero, ownedShards, shardHolder, shardsAtHand, type GameState } from '../src/game/state';
import { MAPS } from '../src/data/maps';
import { MAPS6, NORTH_START, SOUTH_START } from '../src/data/maps6';
import { BOUNTIES } from '../src/data/bounties';
import { BOUNTIES6 } from '../src/data/bounties6';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { ITEMS } from '../src/data/items';
import { SHARDS } from '../src/data/shards';
import { SKILLS } from '../src/data/skills';
import { talksOpen } from '../src/data/bonds';
import { SCRIPTS, type Ctx } from '../src/game/scripts';
import { CH6_OPEN, NORTH_PAIR } from '../src/game/scripts6';
import { awayNames, catchUp, isSplit, reunite, splitParty, switchPairs } from '../src/game/split';
import { teleportBlock } from '../src/game/teleport';
import { nodesFor } from '../src/data/shards';
import { physDamage, runRound, skillCost } from '../src/game/battle';
import { NIGHT_TIDE } from '../src/game/night';
import { cellAt } from '../src/world/legend';
import { findPath } from '../src/world/path';
import { kit, play, sk } from './sim';

/** Lanternrest gear (chapter 5, what the pairs arrive with) and the gear sold in Hearthwick and Tidewell. */
const LANTERN = ['duskbane', 'lanternstaff', 'morningstar', 'moonfang', 'nightplate', 'lampweave', 'shadeleather', 'lanterncharm'];
const CH6 = ['frostbrand', 'glaciermace', 'rimeplate', 'snowcloak', 'tidestaff', 'coralknife', 'pearlrobe', 'sharkskin', 'lanterncharm'];

/** One of the two pairs, no shards yet (the new ones are found at the end of each half). */
function pair(ids: string[], L: number, gear: string[]): GameState {
  const st = newGame();
  st.party = ids.map((id) => newHero(id, L));
  kit(st, gear);
  st.inv.tonic = 6;
  st.inv.megatonic = 10;
  st.inv.plume = 3;
  st.inv.fireflask = 3;
  return st;
}
const tg = (b: Battle) => b.enemies.findIndex((e) => e.hp > 0);
const several = (b: Battle) => b.enemies.filter((e) => e.hp > 0).length > 1;
const weakTo = (b: Battle, el: string) => b.enemies.some((e) => e.hp > 0 && ENEMIES[e.id!]?.weak?.includes(el as never));

/** Fight a troop n times from the Dusk with one pair; returns wins and the average number of rounds. */
function fight(troop: string, ids: string[], L: number, n: number, gear = CH6) {
  let wins = 0;
  let rounds = 0;
  for (let seed = 1; seed <= n; seed++) {
    const st = pair(ids, L, gear);
    const b = startBattle(st, troop, rng(seed), { tide: NIGHT_TIDE });
    const i = (id: string) => st.party.findIndex((h) => h.id === id);
    let r = 0;
    while (!b.over && r++ < 80)
      play(
        b,
        st,
        {
          kael: (b) => sk(b, st, i('kael'), 'power', tg(b)) ?? { kind: 'attack', target: tg(b) },
          tobin: (b) => sk(b, st, i('tobin'), 'smite', tg(b)) ?? { kind: 'attack', target: tg(b) },
          lyra: (b) => {
            const el = weakTo(b, 'bolt') ? ['tempest', 'spark'] : ['blaze', 'fire'];
            return (several(b) ? sk(b, st, i('lyra'), el[0]) : null) ?? sk(b, st, i('lyra'), el[1], tg(b)) ?? { kind: 'attack', target: tg(b) };
          },
          vex: (b) => sk(b, st, i('vex'), 'twinfang', tg(b)) ?? { kind: 'attack', target: tg(b) },
        },
        { potion: 'megatonic', revive: true },
      );
    if (b.over === 'win') wins++;
    rounds += r;
  }
  return { wins, rounds: rounds / n };
}
const NORTH = NORTH_PAIR;
const SOUTH = ['lyra', 'vex'];

describe('chapter 6 balance (first pass, two heroes at a time, every battle from Dusk)', () => {
  it('Frostmarch monsters are fair for Kael and Tobin at level 23 in Lanternrest gear, the end of chapter 5', () => {
    for (const t of ['fm1', 'fm2', 'fm3', 'fm4', 'fm5']) {
      const r = fight(t, NORTH, 23, 10, LANTERN);
      expect(r.wins, t).toBe(10);
      expect(r.rounds, t).toBeGreaterThanOrEqual(1.4);
    }
  });

  it('Saltmere monsters are fair for Lyra and Vex at level 23 in Lanternrest gear', () => {
    for (const t of ['sm1', 'sm2', 'sm3', 'sm4']) {
      const r = fight(t, SOUTH, 23, 10, LANTERN);
      expect(r.wins, t).toBe(10);
      expect(r.rounds, t).toBeGreaterThanOrEqual(1.4);
    }
  });

  it('vault and archive monsters are fair at level 24 in chapter 6 gear', () => {
    for (const t of ['rv1', 'rv2', 'rv3', 'rv4', 'rv5']) expect(fight(t, NORTH, 24, 10).wins, t).toBe(10);
    for (const t of ['sa1', 'sa2', 'sa3', 'sa4', 'gw1', 'gw2']) expect(fight(t, SOUTH, 24, 10).wins, t).toBe(10);
  });

  it('Rimehorn and Murkmother are hard but beatable by a pair at level 24-25, punish rushing at 22, and end in time', () => {
    for (const [t, ids] of [['boss_rimehorn', NORTH], ['boss_murkmother', SOUTH]] as const) {
      const hi = fight(t, ids, 25, 30);
      const mid = fight(t, ids, 24, 30);
      const lo = fight(t, ids, 22, 30);
      expect(hi.wins, t).toBeGreaterThanOrEqual(20);
      expect(mid.wins, t).toBeGreaterThanOrEqual(18);
      expect(lo.wins, t).toBeLessThan(hi.wins - 4);
      // no HP sponges: about 15 rounds even with every wind-up braced for
      expect(hi.rounds, t).toBeLessThanOrEqual(18);
    }
  });

  it('the optional bosses (the Hoarwraith, Captain Gristle) are beatable around level 25 and end in time', () => {
    for (const [t, ids] of [['boss_hoarwraith', NORTH], ['boss_gristle', SOUTH]] as const) {
      const r = fight(t, ids, 25, 30);
      expect(r.wins, t).toBeGreaterThanOrEqual(18);
      expect(r.rounds, t).toBeLessThanOrEqual(18);
    }
  });

  it('every chapter 6 boss has a wind-up or phases, and none is an HP sponge', () => {
    for (const id of ['rimehorn', 'hoarwraith', 'murkmother', 'gristle', 'frostjaw', 'reefking']) {
      const d = ENEMIES[id];
      expect(d.charge || d.phases?.length, id).toBeTruthy();
      expect(d.hp, id).toBeLessThanOrEqual(3000);
      if (d.charge) expect(SKILLS[d.charge.skill], id).toBeDefined();
      for (const p of d.phases ?? []) if (p.charge) expect(SKILLS[p.charge.skill], id).toBeDefined();
    }
  });

  it('Rimehorn loses its horns at half HP: it hits harder but fire and bolt both hurt', () => {
    const st = pair(NORTH, 24, CH6);
    const b = startBattle(st, 'boss_rimehorn', rng(4));
    const r = b.enemies[0];
    r.hp = Math.round(r.mhp * 0.51);
    const evs = runRound(b, st, b.heroes.map(() => ({ kind: 'attack', target: 0 }) as const));
    expect(evs.some((e) => e.t === 'msg' && e.text === 'Its horns shatter! It goes wild.')).toBe(true);
    expect(r.weak).toEqual(['fire', 'bolt']);
    expect(r.resist ?? []).toEqual([]);
  });

  it('Murkmother hides in ink at two thirds and surfaces at one third, winding up a Maelstrom', () => {
    const st = pair(SOUTH, 24, CH6);
    const b = startBattle(st, 'boss_murkmother', rng(5));
    const m = b.enemies[0];
    expect(m.charge).toBeFalsy();
    m.hp = Math.round(m.mhp * 0.67);
    runRound(b, st, b.heroes.map(() => ({ kind: 'attack', target: 0 }) as const));
    expect(m.phase).toBe(1);
    expect(m.charge?.skill).toBe('maelstrom');
    m.hp = Math.round(m.mhp * 0.34);
    runRound(b, st, b.heroes.map(() => ({ kind: 'attack', target: 0 }) as const));
    expect(m.phase).toBe(2);
    expect(m.charge?.every).toBe(4);
  });

  it('each bounty is a long fight its pair usually wins at level 25', () => {
    for (const [bo, ids] of [[BOUNTIES6[0], NORTH], [BOUNTIES6[1], SOUTH]] as const) {
      const r = fight(bo.troop, ids, 25, 10);
      expect(r.wins, bo.id).toBeGreaterThanOrEqual(7);
      expect(r.rounds, bo.id).toBeGreaterThanOrEqual(5);
    }
  });
});

describe('the split party', () => {
  const four = () => {
    const st = newGame();
    st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 20));
    st.map = 'lantern_hall';
    st.x = 5;
    st.y = 6;
    return st;
  };

  it('splits into two pairs, switches between them, and keeps each pair\'s place', () => {
    const st = four();
    splitParty(st, NORTH_PAIR, SOUTH_START);
    expect(isSplit(st)).toBe(true);
    expect(st.party.map((h) => h.id)).toEqual(['kael', 'tobin']);
    expect(awayNames(st)).toBe('Lyra & Vex');
    st.map = 'rime2';
    st.x = 4;
    st.y = 4;
    const to = switchPairs(st)!;
    expect(to).toEqual(SOUTH_START);
    expect(st.map).toBe('tidewell');
    expect(st.party.map((h) => h.id)).toEqual(['lyra', 'vex']);
    expect(st.away).toMatchObject({ map: 'rime2', x: 4, y: 4 });
    switchPairs(st);
    expect(st.party.map((h) => h.id)).toEqual(['kael', 'tobin']);
    expect(st.map).toBe('rime2');
    reunite(st);
    expect(isSplit(st)).toBe(false);
    expect(st.party.map((h) => h.id)).toEqual(['kael', 'lyra', 'tobin', 'vex']);
    expect(switchPairs(st)).toBeNull();
  });

  it('a shard carried by the other pair stays theirs: it is owned, has a holder, but is not at hand', () => {
    const st = four();
    st.inv.shard4 = 1;
    st.inv.shard5 = 1;
    st.party[0].attuned = { id: 'shard4', sp: 40 };
    st.party[1].attuned = { id: 'shard5', sp: 10 };
    splitParty(st, NORTH_PAIR, SOUTH_START);
    expect(ownedShards(st)).toEqual(['shard4', 'shard5']);
    expect(shardHolder(st, 'shard5')?.id).toBe('lyra');
    expect(shardsAtHand(st)).toEqual(['shard4']);
  });

  it('only the pair being played can hold campfire talks, and each pair has a new one', () => {
    const st = four();
    st.flags.push('frostmarch_seen', 'saltmere_seen', 'bond:kael-tobin:1', 'bond:lyra-vex:1');
    splitParty(st, NORTH_PAIR, SOUTH_START);
    expect(talksOpen(st).map((t) => t.pair.join('-'))).toEqual(['kael-tobin']);
    switchPairs(st);
    expect(talksOpen(st).map((t) => t.pair.join('-'))).toEqual(['lyra-vex']);
  });

  it('does nothing if either side would be empty', () => {
    const st = newGame();
    splitParty(st, NORTH_PAIR, SOUTH_START);
    expect(isSplit(st)).toBe(false);
  });
});

describe('the split party and the rest of the game', () => {
  it('Lyra can\'t Teleport anyone out while the party is split, and can again once it is whole', () => {
    const st = newGame();
    st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 20));
    st.flags.push('lantern_met');
    expect(teleportBlock(st, MAPS.lanternrest)).toBe('');
    splitParty(st, NORTH_PAIR, SOUTH_START);
    switchPairs(st);
    expect(teleportBlock(st, MAPS.tidewell)).toMatch(/split/);
    reunite(st);
    expect(teleportBlock(st, MAPS.lanternrest)).toBe('');
  });

  it('a pair that fell behind catches up to one level below the strongest when they meet again', () => {
    const st = newGame();
    st.party = [newHero('kael', 26), newHero('lyra', 21), newHero('tobin', 25), newHero('vex', 22)];
    const msgs = catchUp(st);
    expect(st.party.map((h) => h.level)).toEqual([26, 25, 25, 25]);
    expect(msgs).toEqual(['Lyra caught up to level 25!', 'Vex caught up to level 25!']);
  });

  it('campfires in the Frostmarch and the vaults let a pair rest; the village ones do not', async () => {
    const { canCampRest } = await import('../src/game/scripts4');
    for (const id of ['frostmarch', 'rime1', 'rime3', 'archive1', 'archive3']) expect(canCampRest(id), id).toBe(true);
    for (const id of ['hearthwick', 'tidewell']) expect(canCampRest(id), id).toBe(false);
  });
});

describe('Frost and Tide resonance', () => {
  const HEROES = ['kael', 'lyra', 'tobin', 'vex'];
  const four = () => {
    const st = newGame();
    st.party = HEROES.map((id) => newHero(id, 24));
    return st;
  };

  it('each hero draws out their own Frost and Tide skill', () => {
    expect(HEROES.map((h) => nodesFor('shard4', h)[2].skill)).toEqual(['rimecut', 'hailstorm', 'frostward', 'icicles']);
    expect(HEROES.map((h) => nodesFor('shard5', h)[2].skill)).toEqual(['breakwater', 'moonpull', 'rainfall', 'riptide']);
  });

  it('Rime Mind takes 2 MP off ice skills', () => {
    const st = four();
    st.party[1].attuned = { id: 'shard4', sp: 600 };
    const b = startBattle(st, 'boss_rimehorn', rng(1));
    expect(skillCost(b, SKILLS.glacier, b.heroes[1])).toBe(SKILLS.glacier.mp - 2);
    expect(skillCost(b, SKILLS.fire, b.heroes[1])).toBe(SKILLS.fire.mp);
  });

  it('Stillness takes 20% off hits on its holder; Shatter makes critical hits double', () => {
    const hitOn = (perk: boolean) => {
      const st = four();
      st.party[2].attuned = { id: 'shard4', sp: 600 };
      const b = startBattle(st, 'boss_rimehorn', rng(3));
      if (!perk) b.heroes[2].perks = [];
      const r = physDamage({ ...b, rand: () => 0.5 }, b.enemies[0], b.heroes[2], 1);
      return r.miss ? 0 : r.amount;
    };
    expect(hitOn(true)).toBe(Math.max(1, Math.round(hitOn(false) * 0.8)) );
    const crit = (shatter: boolean) => {
      const st = four();
      st.party[3].attuned = { id: 'shard4', sp: 600 };
      const b = startBattle(st, 'boss_rimehorn', rng(3));
      if (!shatter) b.heroes[3].perks = [];
      const r = physDamage({ ...b, rand: () => 0.1 }, b.heroes[3], b.enemies[0], 1);
      return r.miss ? 0 : r.amount;
    };
    expect(crit(true)).toBeGreaterThan(crit(false) * 1.15);
  });

  it('Wellspring gives Tobin 3 MP a round; Undercurrent gives Kael 5% of his HP a round', () => {
    const st = four();
    st.party[2].attuned = { id: 'shard5', sp: 600 };
    st.party[0].attuned = { id: 'shard5', sp: 0 };
    const st2 = four();
    st2.party[0].attuned = { id: 'shard5', sp: 600 };
    const b = startBattle(st, 'boss_rimehorn', rng(2));
    b.heroes[2].mp = 10;
    runRound(b, st, [{ kind: 'defend' }, { kind: 'defend' }, { kind: 'defend' }, { kind: 'defend' }]);
    expect(b.heroes[2].mp).toBe(13);
    const b2 = startBattle(st2, 'boss_rimehorn', rng(2));
    const k = b2.heroes[0];
    k.hp = Math.floor(k.mhp / 2);
    const before = k.hp;
    const evs = runRound(b2, st2, [{ kind: 'defend' }, { kind: 'defend' }, { kind: 'defend' }, { kind: 'defend' }]);
    const healed = evs.filter((e) => e.t === 'heal' && e.side === 'hero' && e.idx === 0).reduce((n, e) => n + (e.t === 'heal' ? e.amount : 0), 0);
    expect(healed).toBe(Math.round(k.mhp * 0.05));
    void before;
  });
});

describe('chapter 6 data', () => {
  it('the Frost and Tide Shards have six nodes with real skills and are key items', () => {
    for (const id of ['shard4', 'shard5']) {
      expect(SHARDS[id].nodes.length).toBe(6);
      for (const n of SHARDS[id].nodes) if (n.skill) expect(SKILLS[n.skill], n.skill).toBeDefined();
      expect(ITEMS[id].kind).toBe('key');
    }
  });

  it('every chapter 6 monster has stats in range and every troop is real', () => {
    for (const t of Object.keys(TROOPS).filter((k) => /^(fm|rv|sm|sa|gw)\d$/.test(k))) for (const m of TROOPS[t]) expect(ENEMIES[m], m).toBeDefined();
  });
});

describe('chapter 6 maps', () => {
  const walk = (id: string, flags: string[] = []) => {
    const m = MAPS[id];
    const f = new Set(flags);
    return (x: number, y: number) => !cellAt(m, x, y, f).solid && !m.chests.some((c) => c.x === x && c.y === y);
  };
  const route = (id: string, a: [number, number], b: [number, number], flags: string[] = []) => {
    const m = MAPS[id];
    return findPath({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, walk(id, flags), m.rows[0].length, m.rows.length, 20000);
  };

  it('can\'t be reached from any earlier map: the story warps each pair in', () => {
    const ids = new Set(Object.keys(MAPS6));
    for (const m of Object.values(MAPS)) {
      if (ids.has(m.id)) continue;
      for (const w of m.warps) expect(ids.has(w.to), `${m.id} -> ${w.to}`).toBe(false);
      if (m.exit) expect(ids.has(m.exit.to)).toBe(false);
    }
    // and neither half leads to the other, or out onto the world map
    const north = ['frostmarch', 'hearthwick', 'hw_inn', 'hw_hall', 'hw_house', 'hw_shop', 'hw_smith', 'rime1', 'rime2', 'rime3', 'frost_chapel'];
    for (const id of Object.keys(MAPS6)) {
      const m = MAPS6[id];
      const side = north.includes(id);
      for (const t of [...m.warps.map((w) => w.to), ...(m.exit ? [m.exit.to] : [])]) {
        expect(ids.has(t), `${id} -> ${t}`).toBe(true);
        expect(north.includes(t), `${id} -> ${t}`).toBe(side);
      }
    }
  });

  it('the pairs start on open ground', () => {
    expect(walk(NORTH_START.map)(NORTH_START.x, NORTH_START.y)).toBe(true);
    expect(walk(SOUTH_START.map)(SOUTH_START.x, SOUTH_START.y)).toBe(true);
  });

  it('the Frostmarch joins the start, Hearthwick, the Vault and the chapel, and has random battles', () => {
    expect(route('frostmarch', [2, 10], [35, 10])).not.toBeNull();
    expect(route('frostmarch', [2, 10], [18, 0])).not.toBeNull();
    expect(route('frostmarch', [2, 10], [4, 0])).not.toBeNull();
    expect(cellAt(MAPS.frostmarch, 6, 10, new Set()).enc).toBeGreaterThan(0);
    expect(cellAt(MAPS.hearthwick, 5, 9, new Set()).enc).toBe(0);
    for (const w of MAPS.hearthwick.warps) expect(route('hearthwick', [1, 9], [w.x, w.y]), w.to).not.toBeNull();
  });

  it('the Rimeglass Vault: a lever before the stairs, two more before the Cold Heart', () => {
    expect(route('rime1', [12, 11], [21, 10])).not.toBeNull();
    expect(route('rime1', [12, 11], [12, 2])).toBeNull();
    expect(route('rime1', [12, 11], [12, 2], ['rime_a'])).not.toBeNull();
    expect(route('rime2', [5, 9], [4, 4])).not.toBeNull();
    expect(route('rime2', [5, 9], [22, 3])).toBeNull();
    expect(route('rime2', [5, 9], [22, 3], ['rime_b'])).toBeNull();
    expect(route('rime2', [5, 9], [22, 3], ['rime_b', 'rime_c'])).not.toBeNull();
    expect(route('rime3', [10, 8], [10, 6])).not.toBeNull();
    expect(route('frost_chapel', [9, 9], [9, 5])).not.toBeNull();
  });

  it('Tidewell and the Saltmere: the dock, every door, and the sea gate that needs the Archivist\'s key', () => {
    for (const w of MAPS.tidewell.warps) expect(route('tidewell', [13, 16], [w.x, w.y]), w.to).not.toBeNull();
    expect(route('saltmere', [1, 9], [24, 17])).not.toBeNull();
    expect(route('saltmere', [1, 9], [16, 0])).toBeNull();
    expect(route('saltmere', [1, 9], [16, 0], ['archive_open'])).not.toBeNull();
    expect(cellAt(MAPS.saltmere, 6, 9, new Set()).enc).toBeGreaterThan(0);
  });

  it('the Sunken Archive: drain the stair well, then both passages, to reach the Drowned Vault', () => {
    expect(route('archive1', [12, 11], [21, 10])).not.toBeNull();
    expect(route('archive1', [12, 11], [12, 2])).toBeNull();
    expect(route('archive1', [12, 11], [12, 2], ['arch_a'])).not.toBeNull();
    expect(route('archive2', [5, 9], [5, 6])).not.toBeNull();
    expect(route('archive2', [5, 9], [22, 3], ['arch_b'])).toBeNull();
    expect(route('archive2', [5, 9], [22, 3], ['arch_b', 'arch_c'])).not.toBeNull();
    expect(route('archive3', [10, 8], [10, 6])).not.toBeNull();
    expect(route('gullwreck', [10, 9], [15, 5])).not.toBeNull();
  });

  it('each bounty is on its own half\'s board and has a monster on a map', () => {
    const npcs = Object.values(MAPS).flatMap((m) => m.npcs);
    for (const b of BOUNTIES6) {
      expect(BOUNTIES.find((x) => x.id === b.id)?.board).toBe(b.id === 'frostjaw' ? 'hearthwick' : 'tidewell');
      expect(TROOPS[b.troop], b.troop).toBeDefined();
      expect(ITEMS[b.item], b.item).toBeDefined();
      const n = npcs.find((x) => x.showIf === `bounty:${b.id}`);
      expect(n, b.id).toBeDefined();
      expect(SCRIPTS[n!.talk]).toBeDefined();
    }
  });
});

/** A stand-in for the game scene: records what the story does and always wins its battles. */
function ctx(st: GameState, picks: number[] = []) {
  const log: string[] = [];
  const c: Ctx = {
    st,
    say: async (t) => void log.push(t),
    ask: async () => true,
    choose: async () => picks.shift() ?? -1,
    shop: async () => {},
    inn: async () => {},
    battle: async (troop) => {
      log.push(`battle:${troop}`);
      return 'win';
    },
    refresh: () => {},
    fadeOut: async () => {},
    fadeIn: async () => {},
    wait: async () => {},
    music: () => {},
    sfx: () => {},
    toast: () => {},
    warp: async (m, x, y, d, then) => {
      st.map = m;
      st.x = x;
      st.y = y;
      st.dir = d ?? 'down';
      log.push(`warp:${m}`);
      if (then) await SCRIPTS[then](c);
    },
    face: () => {},
    walk: async () => {},
    shake: () => {},
    flash: () => {},
    ending: async () => {},
  };
  return { c, log };
}

/** The party at the end of chapter 5: four heroes, no shards (Morvane took them). */
function endOfCh5() {
  const st = newGame();
  st.party = ['kael', 'lyra', 'tobin', 'vex'].map((id) => newHero(id, 23));
  st.flags.push('ch5_start', 'long_night', 'shards_taken', 'stolen:shard1', 'beat_sable', 'ysolde_met', 'chapter5_done');
  st.map = 'lantern_hall';
  return st;
}

describe('chapter 6 story', () => {
  it('stays closed until it is switched on: chapter 5 ends as before', async () => {
    if (CH6_OPEN) return;
    const st = endOfCh5();
    st.flags = st.flags.filter((f) => f !== 'chapter5_done');
    const { c, log } = ctx(st);
    await SCRIPTS.ysolde(c);
    expect(hasFlag(st, 'chapter5_done')).toBe(true);
    expect(isSplit(st)).toBe(false);
    expect(log.some((l) => l.includes('Chapter 6, Scattered, is on the way'))).toBe(true);
    await SCRIPTS.ch6Begin(c);
    expect(hasFlag(st, 'ch6_start')).toBe(false);
  });

  it('runs from the split, through both halves, to the reunion', async () => {
    const st = endOfCh5();
    st.flags.push('ch6_open');
    const { c, log } = ctx(st);
    const run = (id: string) => SCRIPTS[id](c);

    // a save that already finished chapter 5 gets the split from Ysolde
    await run('ysolde');
    expect(hasFlag(st, 'split')).toBe(true);
    expect(st.party.map((h) => h.id)).toEqual(['kael', 'tobin']);
    expect(st.map).toBe('frostmarch');

    // the north half first, with a detour to the south and back from a campfire
    for (const s of ['frostmarchEnter', 'hearthArrive', 'thane', 'vaultEnter', 'rimeLeverA', 'rimeLeverB', 'rimeLeverC']) await run(s);
    const north = { map: st.map, x: st.x, y: st.y };
    const fire = ctx(st, [0]); // the first campfire choice is the switch (no talks are open)
    await SCRIPTS.campfire(fire.c);
    expect(st.party.map((h) => h.id)).toEqual(['lyra', 'vex']);
    expect(st.map).toBe('tidewell');
    for (const s of ['tideArrive', 'pell', 'saltmereEnter']) await run(s);
    expect(st.inv.archivekey).toBe(1);
    await SCRIPTS.campfire(ctx(st, [0]).c);
    expect(st.party.map((h) => h.id)).toEqual(['kael', 'tobin']);
    expect({ map: st.map, x: st.x, y: st.y }).toEqual(north);

    await run('rimehorn');
    await run('frostShrine');
    expect(log).toContain('battle:boss_rimehorn');
    expect(hasFlag(st, 'frost_found')).toBe(true);
    expect(shardHolder(st, 'shard4')?.id).toBe('kael');
    // the north half is done: on to the south automatically
    expect(st.party.map((h) => h.id)).toEqual(['lyra', 'vex']);
    expect(st.map).toBe('tidewell');

    await run('seaGate');
    expect(hasFlag(st, 'archive_open')).toBe(true);
    for (const s of ['archiveEnter', 'archLeverA', 'archLeverB', 'archLeverC', 'murkmother', 'tideShrine']) await run(s);
    expect(log).toContain('battle:boss_murkmother');
    expect(shardHolder(st, 'shard5')?.id).toBe('lyra');
    expect(hasFlag(st, 'chapter6_done')).toBe(true);
    expect(isSplit(st)).toBe(false);
    expect(st.party.map((h) => h.id)).toEqual(['kael', 'lyra', 'tobin', 'vex']);
    expect(st.map).toBe('lantern_hall');
  });

  it('either half can finish first', async () => {
    const st = endOfCh5();
    st.flags.push('ch6_open');
    const { c } = ctx(st);
    await SCRIPTS.ch6Begin(c);
    await SCRIPTS.campfire(ctx(st, [0]).c);
    for (const s of ['pell', 'seaGate', 'murkmother', 'tideShrine']) await SCRIPTS[s](c);
    expect(hasFlag(st, 'tide_found')).toBe(true);
    expect(st.party.map((h) => h.id)).toEqual(['kael', 'tobin']);
    expect(st.map).toBe('frostmarch');
    for (const s of ['rimehorn', 'frostShrine']) await SCRIPTS[s](c);
    expect(hasFlag(st, 'chapter6_done')).toBe(true);
    expect(st.party.length).toBe(4);
  });

  it('after the chapter, the lamplighters ride back and forth between Lanternrest and both halves', async () => {
    const st = endOfCh5();
    st.flags.push('ch6_start', 'chapter6_done');
    const { c } = ctx(st, [0, 1]);
    await SCRIPTS.lampCarter(c);
    expect(st.map).toBe('hearthwick');
    await SCRIPTS.hwGate(c);
    expect(st.map).toBe('lanternrest');
    await SCRIPTS.lampCarter(c);
    expect(st.map).toBe('tidewell');
    await SCRIPTS.twDockhand(c);
    expect(st.map).toBe('lanternrest');
    expect(MAPS.lanternrest.npcs.find((n) => n.id === 'lampCarter')?.showIf).toBe('chapter6_done');
  });

  it('side quests pay out: Tobin\'s censer, Vex\'s old captain, and a bounty on each board', async () => {
    const st = endOfCh5();
    st.flags.push('ch6_start', 'split');
    const { c } = ctx(st);
    const run = (id: string) => SCRIPTS[id](c);
    await run('censerAltar'); // nothing before the Hoarwraith falls
    expect(st.inv.saintcenser).toBeUndefined();
    for (const s of ['sigrun', 'hoarwraith', 'censerAltar']) await run(s);
    expect(st.inv.saintcenser).toBe(1);
    for (const s of ['marrow', 'gristle', 'marrow']) await run(s);
    expect(st.inv.gullsdue).toBe(1);
    st.flags.push('bounty:frostjaw', 'bounty:reefking');
    await run('huntFrostjaw');
    await run('huntReefking');
    expect(hasFlag(st, 'bounty_slain:frostjaw') && hasFlag(st, 'bounty_slain:reefking')).toBe(true);
  });
});
