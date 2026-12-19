import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { startBattle, type Battle } from '../src/game/battle';
import { canEquip, hasFlag, heroStats, newGame, newHero, ownedShards, shardSp, type GameState } from '../src/game/state';
import { MAPS } from '../src/data/maps';
import { MAPS5 } from '../src/data/maps5';
import { BOUNTIES } from '../src/data/bounties';
import { BOUNTIES5 } from '../src/data/bounties5';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { ITEMS } from '../src/data/items';
import { SCRIPTS, type Ctx } from '../src/game/scripts';
import { CH5_OPEN, takeShards } from '../src/game/scripts5';
import { isNight, nightRedirect, nightTide, nightTroop, nightWash, NIGHT_TIDE } from '../src/game/night';
import { cellAt } from '../src/world/legend';
import { findPath } from '../src/world/path';
import { play, sk } from './sim';

/** Wear the best of a set of gear each hero can use (later entries win), then heal up. */
function kit(st: GameState, gear: string[]) {
  for (const h of st.party)
    for (const id of gear) {
      const it = ITEMS[id];
      if (!canEquip(h.id, id)) continue;
      h.equip[it.kind as 'weapon' | 'armor' | 'accessory'] = id;
    }
  for (const h of st.party) {
    const s = heroStats(h);
    h.hp = s.hp;
    h.mp = s.mp;
  }
}

/** Gear on arrival (bought in Greyfen, chapter 4) and after shopping in Lanternrest. */
const GREYFEN = ['mithrilsword', 'sorcstaff', 'runemace', 'nightfang', 'mithrilmail', 'mysticrobe', 'nightgarb', 'huntereye', 'moonstone'];
const LANTERN = ['duskbane', 'lanternstaff', 'morningstar', 'moonfang', 'nightplate', 'lampweave', 'shadeleather', 'huntereye', 'lanterncharm'];

/** The party in the Long Night: no shards (Morvane has them all). */
function party(L: number, gear = LANTERN): GameState {
  const st = newGame();
  st.party = [newHero('kael', L), newHero('lyra', L), newHero('tobin', L), newHero('vex', L - 1)];
  kit(st, gear);
  st.inv.tonic = 6;
  st.inv.salve = 2;
  st.inv.sunflask = 4;
  st.inv.plume = 2;
  return st;
}
const tg = (b: Battle) => b.enemies.findIndex((e) => e.hp > 0);
const several = (b: Battle) => b.enemies.filter((e) => e.hp > 0).length > 1;

/** Fight a troop n times from deep Dusk (the Long Night); returns wins and the average number of rounds. */
function fight(troop: string, L: number, n: number, gear = LANTERN, tide = NIGHT_TIDE) {
  let wins = 0;
  let rounds = 0;
  const boss = !!ENEMIES[TROOPS[troop][0]].boss;
  for (let seed = 1; seed <= n; seed++) {
    const st = party(L, gear);
    const b = startBattle(st, troop, rng(seed), { tide });
    let r = 0;
    while (!b.over && r++ < 80)
      play(
        b,
        st,
        {
          kael: (b) => sk(b, st, 0, 'power', tg(b)) ?? { kind: 'attack', target: tg(b) },
          lyra: (b) => (several(b) ? sk(b, st, 1, 'blaze') : null) ?? sk(b, st, 1, 'fire', tg(b)) ?? { kind: 'attack', target: tg(b) },
          tobin: (b) => sk(b, st, 2, 'smite', tg(b)) ?? { kind: 'attack', target: tg(b) },
          vex: (b) => sk(b, st, 3, 'twinfang', tg(b)) ?? { kind: 'attack', target: tg(b) },
        },
        boss ? { flask: 'sunflask' } : {},
      );
    if (b.over === 'win') wins++;
    rounds += r;
  }
  return { wins, rounds: rounds / n };
}

describe('chapter 5 balance (first pass, no shards, every battle from Dusk)', () => {
  it('Brindle\'s squads and the night forest are fair at level 18 in Greyfen gear, the end of chapter 4', () => {
    for (const t of ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'siege_a', 'siege_b', 'siege_c']) {
      const r = fight(t, 18, 10, GREYFEN);
      expect(r.wins, t).toBe(10);
      expect(r.rounds, t).toBeGreaterThanOrEqual(1.4);
    }
  });

  it('Siegeworks monsters are fair at level 20 in Lanternrest gear but take a few rounds', () => {
    for (const t of ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 'jailer']) {
      const r = fight(t, 20, 10);
      expect(r.wins, t).toBe(10);
      expect(r.rounds, t).toBeGreaterThanOrEqual(1.4);
    }
  });

  it('Drowned Lighthouse monsters are fair at level 20', () => {
    for (const t of ['l1', 'l2', 'l3', 'l4']) expect(fight(t, 20, 10).wins, t).toBe(10);
  });

  it('Sable is hard but beatable: most fights won at level 22, few when rushed at 19', () => {
    expect(fight('boss_sable', 22, 30).wins).toBeGreaterThanOrEqual(18);
    expect(fight('boss_sable', 19, 30).wins).toBeLessThanOrEqual(14);
  });

  it('the Drowned Keeper (optional) is beatable around level 21', () => {
    expect(fight('boss_drownedkeeper', 21, 30).wins).toBeGreaterThanOrEqual(15);
  });

  it('each Lanternrest bounty is a long fight a level 21 party usually wins', () => {
    for (const bo of BOUNTIES5) {
      const r = fight(bo.troop, 21, 10);
      expect(r.wins, bo.id).toBeGreaterThanOrEqual(7);
      expect(r.rounds, bo.id).toBeGreaterThanOrEqual(5);
    }
  });
});

describe('the Long Night rules', () => {
  const lit = () => {
    const st = newGame();
    st.flags.push('chapter4_done', 'ch5_start', 'long_night');
    return st;
  };

  it('do nothing before chapter 5 starts', () => {
    const st = newGame();
    st.flags.push('chapter4_done');
    expect(isNight(st)).toBe(false);
    expect(nightRedirect(st, 'brindle')).toBe('brindle');
    expect(nightTroop(st, MAPS.world, 'f1')).toBe('f1');
    expect(nightTide(st)).toBeUndefined();
    expect(nightWash(st, MAPS.world)).toBe(false);
  });

  it('send Brindle visitors into the siege until Sable falls', () => {
    const st = lit();
    expect(nightRedirect(st, 'brindle')).toBe('brindle_siege');
    expect(nightRedirect(st, 'wyn')).toBe('wyn');
    st.flags.push('beat_sable');
    expect(nightRedirect(st, 'brindle')).toBe('brindle');
  });

  it('swap the home-field monsters for night ones and start battles at Dusk', () => {
    const st = lit();
    expect(TROOPS[nightTroop(st, MAPS.world, 'f3', () => 0)][0]).toBe('shadewolf');
    expect(nightTroop(st, MAPS.world, 'w2', () => 0.99)).toMatch(/^n\d$/);
    expect(nightTroop(st, MAPS.world, 'a1')).toBe('a1'); // the Ashlands keep their own
    expect(nightTroop(st, MAPS.cave1, 'c1')).toBe('c1');
    expect(nightTide(st)).toBe(NIGHT_TIDE);
    expect(nightWash(st, MAPS.world)).toBe(true);
    expect(nightWash(st, MAPS.thornveil)).toBe(false); // dark already
    expect(nightWash(st, MAPS.inn)).toBe(false);
  });

  it('the siege map lines up with Brindle, so the world map warp lands on the same road', () => {
    const w = MAPS.world.warps.find((x) => x.to === 'brindle')!;
    expect(cellAt(MAPS.brindle_siege, w.tx, w.ty, new Set()).solid).toBe(false);
    expect(MAPS.brindle_siege.rows.length).toBe(MAPS.brindle.rows.length);
    expect(MAPS.brindle_siege.rows[0].length).toBe(MAPS.brindle.rows[0].length);
  });
});

describe('chapter 5 maps', () => {
  const walk = (id: string, flags: string[] = []) => {
    const m = MAPS[id];
    const f = new Set(flags);
    return (x: number, y: number) => !cellAt(m, x, y, f).solid && !m.chests.some((c) => c.x === x && c.y === y);
  };
  const route = (id: string, a: [number, number], b: [number, number], flags: string[] = []) => {
    const m = MAPS[id];
    return findPath({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, walk(id, flags), m.rows[0].length, m.rows.length, 20000);
  };

  it('are not reachable from earlier chapters except through the night redirect', () => {
    const ids = new Set(Object.keys(MAPS5));
    for (const m of Object.values(MAPS)) {
      if (ids.has(m.id)) continue;
      for (const w of m.warps) expect(ids.has(w.to), `${m.id} -> ${w.to}`).toBe(false);
      if (m.exit) expect(ids.has(m.exit.to)).toBe(false);
    }
  });

  it('Brindle under siege: the square, the Elder\'s door and the east lane', () => {
    expect(route('brindle_siege', [15, 19], [15, 16])).not.toBeNull();
    expect(route('brindle_siege', [15, 19], [20, 4])).not.toBeNull();
    expect(route('brindle_siege', [15, 19], [27, 14])).not.toBeNull();
    expect(route('brindle_siege', [15, 19], [14, 9])).not.toBeNull();
  });

  it('Thornveil Wood joins Brindle, Lanternrest and the Siegeworks, and has random battles', () => {
    expect(route('thornveil', [1, 10], [32, 10])).not.toBeNull();
    expect(route('thornveil', [1, 10], [17, 0])).not.toBeNull();
    expect(route('thornveil', [1, 10], [19, 14])).not.toBeNull(); // Wick, by the old grave
    expect(cellAt(MAPS.thornveil, 5, 10, new Set()).enc).toBeGreaterThan(0);
    expect(cellAt(MAPS.lanternrest, 5, 9, new Set()).enc).toBe(0);
  });

  it('Lanternrest: every door and the bounty board can be reached from the road in', () => {
    for (const w of MAPS.lanternrest.warps) expect(route('lanternrest', [1, 9], [w.x, w.y]), w.to).not.toBeNull();
    expect(route('lanternrest', [1, 9], [21, 9])).not.toBeNull();
  });

  it('the Siegeworks: winch before stairs, both braziers before Sable', () => {
    expect(route('siege1', [12, 11], [21, 10])).not.toBeNull();
    expect(route('siege1', [12, 11], [12, 2])).toBeNull();
    expect(route('siege1', [12, 11], [12, 2], ['siege_winch'])).not.toBeNull();
    expect(route('siege2', [13, 4], [13, 12])).not.toBeNull();
    expect(route('siege2', [13, 4], [3, 4])).not.toBeNull();
    expect(route('siege3', [5, 9], [4, 4])).not.toBeNull();
    expect(route('siege3', [5, 9], [14, 7])).toBeNull();
    expect(route('siege3', [5, 9], [14, 7], ['brazier_a'])).not.toBeNull();
    expect(route('siege3', [5, 9], [22, 3], ['brazier_a'])).toBeNull();
    expect(route('siege3', [5, 9], [22, 3], ['brazier_a', 'brazier_b'])).not.toBeNull();
    expect(route('siege4', [10, 8], [10, 6])).not.toBeNull();
  });

  it('the Drowned Lighthouse climbs to the lamp room', () => {
    expect(route('lighthouse1', [10, 8], [15, 4])).not.toBeNull();
    expect(route('lighthouse2', [10, 6], [10, 3])).not.toBeNull();
  });

  it('Lanternrest bounties are on their own board and each has a monster on a map', () => {
    const npcs = Object.values(MAPS).flatMap((m) => m.npcs);
    for (const b of BOUNTIES5) {
      expect(BOUNTIES.find((x) => x.id === b.id)?.board).toBe('lanternrest');
      expect(TROOPS[b.troop], b.troop).toBeDefined();
      expect(ITEMS[b.item], b.item).toBeDefined();
      const n = npcs.find((x) => x.showIf === `bounty:${b.id}`);
      expect(n, b.id).toBeDefined();
      expect(SCRIPTS[n!.talk]).toBeDefined();
    }
  });
});

/** A stand-in for the game scene: records what the story does and always wins its battles. */
function ctx(st: GameState) {
  const log: string[] = [];
  const c: Ctx = {
    st,
    say: async (t) => void log.push(t),
    ask: async () => true,
    choose: async () => -1,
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
    warp: async (m, x, y, _d, then) => {
      st.map = m;
      st.x = x;
      st.y = y;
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

describe('chapter 5 story', () => {
  it('runs from the night falling to the end of the chapter', async () => {
    const st = newGame();
    st.party = [newHero('kael', 18), newHero('lyra', 18), newHero('tobin', 18), newHero('vex', 18)];
    st.inv.shard1 = 1;
    st.inv.shard2 = 1;
    st.party[0].attuned = { id: 'shard1', sp: 900 };
    st.party[3].attuned = { id: 'shard2', sp: 500 };
    st.flags.push('chapter4_done', 'dusk_taken', 'ch5_open');
    const { c, log } = ctx(st);
    const run = (id: string) => SCRIPTS[id](c);

    await run('ch5Begin');
    expect(isNight(st)).toBe(true);
    for (const s of ['siegeArrive', 'siegeA', 'siegeB', 'nightMaren', 'sableStrike']) await run(s);
    expect(hasFlag(st, 'shards_taken')).toBe(true);
    expect(ownedShards(st)).toEqual([]);
    expect(st.party.every((h) => !h.attuned)).toBe(true);
    expect(shardSp(st, 'shard1')).toBe(900); // kept for when the shards come back
    expect(hasFlag(st, 'stolen:shard2')).toBe(true);
    expect(st.map).toBe('thornveil');

    for (const s of ['thornveilEnter', 'lanternArrive', 'ysolde', 'siegeworksEnter', 'siegeWinch', 'brazierA', 'brazierB', 'sable']) await run(s);
    expect(log).toContain('battle:boss_sable');
    expect(hasFlag(st, 'beat_sable')).toBe(true);
    expect(nightRedirect(st, 'brindle')).toBe('brindle');
    await run('ysolde');
    expect(hasFlag(st, 'chapter5_done')).toBe(true);
    expect(isNight(st)).toBe(true); // the night lasts into chapter 6
  });

  it('side quests pay out: Wick, the prisoners, the lighthouse and a bounty', async () => {
    const st = newGame();
    st.party = [newHero('kael', 20)];
    st.flags.push('ch5_start', 'long_night', 'shards_taken');
    st.inv.keeperlamp = 1;
    const { c } = ctx(st);
    const run = (id: string) => SCRIPTS[id](c);
    await run('wickMother');
    await run('wick');
    await run('wickMother');
    expect(st.inv.lanternstaff).toBe(1);
    await run('jailer');
    expect(hasFlag(st, 'freed_prisoners')).toBe(true);
    await run('keeperFen');
    await run('beaconLamp'); // nothing before the keeper is beaten
    expect(hasFlag(st, 'lighthouse_lit')).toBe(false);
    await run('drownedKeeper');
    await run('beaconLamp');
    await run('keeperFen');
    expect(st.inv.beaconring).toBe(1);
    st.flags.push('bounty:thornmaw');
    await run('huntThornmaw');
    expect(hasFlag(st, 'bounty_slain:thornmaw')).toBe(true);
  });

  it('chapter 4\'s wake-up in the Greyfen inn lets the night fall; older saves get it on the way out', async () => {
    const st = newGame();
    st.party = [newHero('kael', 18), newHero('lyra', 18), newHero('tobin', 18), newHero('vex', 18)];
    st.flags.push('chapter4_done', 'dusk_taken');
    const { c } = ctx(st);
    // closed (the default while chapter 5 is tuned): chapter 4 ends as before and no night falls
    if (!CH5_OPEN) {
      await SCRIPTS.innWake(c);
      expect(isNight(st)).toBe(false);
      await SCRIPTS.ch5Begin(c);
      expect(isNight(st)).toBe(false);
      st.flags = st.flags.filter((f) => f !== 'ch4_woke');
    }
    st.flags.push('ch5_open');
    await SCRIPTS.innWake(c);
    expect(hasFlag(st, 'ch4_woke')).toBe(true);
    expect(isNight(st)).toBe(true);
    const t = MAPS.greyfen_inn.triggers.filter((x) => x.script === 'ch5Begin');
    expect(t.length).toBeGreaterThan(0);
    expect(t.every((x) => x.if === 'ch4_woke' && x.unless === 'ch5_start')).toBe(true);
  });

  it('takeShards does nothing harmful when the party holds no shards', () => {
    const st = newGame();
    expect(takeShards(st)).toEqual([]);
    expect(hasFlag(st, 'shards_taken')).toBe(true);
  });
});
