import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { startBattle, type Battle } from '../src/game/battle';
import { newGame, newHero, type GameState } from '../src/game/state';
import { MAPS } from '../src/data/maps';
import { BOUNTIES, bountyStatus } from '../src/data/bounties';
import { ENEMIES, TROOPS } from '../src/data/enemies';
import { ITEMS } from '../src/data/items';
import { SCRIPTS } from '../src/game/scripts';
import { cellAt } from '../src/world/legend';
import { findPath } from '../src/world/path';
import { kit, play, sk } from './sim';

/** The party as it reaches the Ashlands: Kael carries the Ember Shard, Vex the Gale Shard. */
function party(L: number, ember: number, gale: number): GameState {
  const st = newGame();
  st.party = [newHero('kael', L), newHero('lyra', L), newHero('tobin', L), newHero('vex', L - 1)];
  st.party[0].attuned = { id: 'shard1', sp: ember };
  st.party[3].attuned = { id: 'shard2', sp: gale };
  kit(st, ['steelsword', 'moonstaff', 'holymace', 'fang', 'chain', 'scale', 'silkrobe', 'charm']);
  st.inv.tonic = 6;
  st.inv.frostflask = 4;
  st.inv.plume = 2;
  return st;
}
const tg = (b: Battle) => b.enemies.findIndex((e) => e.hp > 0);
const several = (b: Battle) => b.enemies.filter((e) => e.hp > 0).length > 1;

/** Fight a troop n times; returns wins and the average number of rounds. */
function fight(troop: string, L: number, ember: number, gale: number, n: number, tide = 0) {
  let wins = 0;
  let rounds = 0;
  const boss = !!ENEMIES[TROOPS[troop][0]].boss;
  for (let seed = 1; seed <= n; seed++) {
    const st = party(L, ember, gale);
    const b = startBattle(st, troop, rng(seed), { tide });
    let r = 0;
    while (!b.over && r++ < 80)
      play(
        b,
        st,
        {
          kael: (b) => sk(b, st, 0, 'power', tg(b)) ?? { kind: 'attack', target: tg(b) },
          lyra: (b) => (several(b) ? sk(b, st, 1, 'glacier') : null) ?? sk(b, st, 1, 'frost', tg(b)) ?? { kind: 'attack', target: tg(b) },
          tobin: (b) => ({ kind: 'attack', target: tg(b) }),
          vex: (b) => sk(b, st, 3, 'tailwind') ?? (several(b) ? sk(b, st, 3, 'galeslash') : null) ?? sk(b, st, 3, 'twinfang', tg(b)) ?? { kind: 'attack', target: tg(b) },
        },
        boss ? { flask: 'frostflask' } : {},
      );
    if (b.over === 'win') wins++;
    rounds += r;
  }
  return { wins, rounds: rounds / n };
}

describe('chapter 3 balance', () => {
  it('Ashlands and caldera monsters take a couple of rounds at level 12 but are fair', () => {
    for (const t of ['a1', 'a2', 'a3', 'a4', 'a5', 'v1', 'v2', 'v3', 'v4', 'v5', 'v6']) {
      const r = fight(t, 12, 620, 150, 10);
      expect(r.wins, t).toBe(10);
      expect(r.rounds, t).toBeGreaterThanOrEqual(1.4);
    }
  });

  it('the three bounties can be won at level 13, tricks and all', () => {
    for (const t of ['bounty_gravewing', 'bounty_saltjaw', 'bounty_smolder']) expect(fight(t, 13, 800, 350, 20).wins, t).toBeGreaterThanOrEqual(16);
  });

  it('Old Smolder heals less than a party that only attacks deals, so the fight always moves on', () => {
    const st = party(13, 800, 350);
    const b = startBattle(st, 'bounty_smolder', rng(3), {});
    const foe = b.enemies[0];
    const most = foe.hp;
    for (let r = 0; r < 5; r++) {
      for (const h of b.heroes) h.hp = h.mhp;
      play(b, st, Object.fromEntries(['kael', 'lyra', 'tobin', 'vex'].map((id) => [id, () => ({ kind: 'attack' as const, target: 0 })])));
    }
    expect(foe.hp).toBeLessThan(most * 0.85);
  });

  it('Pyreclaw is hard but beatable: most fights won at level 14, about half at most by rushing at 12', () => {
    // the fight opens with the Tide pulled toward Dusk, as in the story
    expect(fight('boss_pyreclaw', 14, 1000, 540, 30, -30).wins).toBeGreaterThanOrEqual(21);
    expect(fight('boss_pyreclaw', 12, 620, 150, 30, -30).wins).toBeLessThanOrEqual(15);
  });

  it('the Barrow Warden (Glass Barrow side quest) wins most fights at level 13-14, few when rushed at 11', () => {
    const w13 = fight('boss_warden', 13, 800, 350, 30).wins;
    const w11 = fight('boss_warden', 11, 500, 150, 30).wins;
    expect(w13).toBeGreaterThanOrEqual(16);
    expect(w11).toBeLessThanOrEqual(15);
  });

  it('new Ashlands and barrow monsters take a couple of rounds at level 12 but are fair', () => {
    for (const t of ['a6', 'a7', 'a8', 'b1', 'b2', 'b3', 'b4', 'b5']) {
      const r = fight(t, 12, 620, 150, 10);
      expect(r.wins, t).toBe(10);
      expect(r.rounds, t).toBeGreaterThanOrEqual(1.4);
    }
  });

  it('Pyreclaw drags the Tide toward Dusk', () => {
    const st = party(14, 1000, 540);
    const b = startBattle(st, 'boss_pyreclaw', rng(5), { tide: 0 });
    const start = b.tide; // Kael's Kindle perk opens battles leaning toward Dawn
    let lowest = start;
    for (let r = 0; r < 6 && !b.over; r++) {
      play(b, st, { kael: () => ({ kind: 'defend' }), lyra: () => ({ kind: 'defend' }), tobin: () => ({ kind: 'defend' }), vex: () => ({ kind: 'defend' }) });
      lowest = Math.min(lowest, b.tide);
    }
    expect(start - lowest).toBeGreaterThanOrEqual(40);
  });

  it('every Cinder bounty is a real fight that a level 14 party usually wins', () => {
    for (const bo of BOUNTIES.filter((b) => b.board === 'cinder')) {
      const r = fight(bo.troop, 14, 1000, 540, 10);
      expect(r.wins, bo.id).toBeGreaterThanOrEqual(8);
      expect(r.rounds, bo.id).toBeGreaterThanOrEqual(5);
    }
  });
});

describe('chapter 3 world', () => {
  const W = MAPS.world;
  const walk = (id: string, flags: string[] = []) => {
    const m = MAPS[id];
    const f = new Set(flags);
    return (x: number, y: number) => !cellAt(m, x, y, f).solid && !m.chests.some((c) => c.x === x && c.y === y);
  };
  const sea = (x: number, y: number) => cellAt(W, x, y, new Set()).base === 'water';
  const all = ['pass_open', 'bridge_fixed'];
  const route = (id: string, a: [number, number], b: [number, number], flags: string[] = []) => {
    const m = MAPS[id];
    return findPath({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }, walk(id, flags), m.rows[0].length, m.rows.length, 20000);
  };

  it('the Ashlands cannot be reached on foot, only by ship from the beach south of Port Wyn', () => {
    expect(route('world', [39, 16], [28, 30], all)).toBeNull();
    // the ship's mooring is in the sea, next to the beach below Port Wyn
    expect(sea(37, 22)).toBe(true);
    expect(walk('world', all)(36, 22)).toBe(true);
    expect(route('world', [39, 16], [36, 22], all)).not.toBeNull();
    // sailing: from the mooring to the sea off the Ashlands' north beach, then ashore to the hamlet
    expect(findPath({ x: 37, y: 22 }, { x: 29, y: 26 }, sea, W.rows[0].length, W.rows.length, 20000)).not.toBeNull();
    expect(walk('world')(29, 27)).toBe(true);
    expect(route('world', [29, 27], [28, 30])).not.toBeNull();
    expect(route('world', [29, 27], [34, 37])).not.toBeNull();
  });

  it('the Glass Barrow can be walked to from the landing', () => {
    expect(route('world', [29, 27], [18, 33])).not.toBeNull();
    expect(route('barrow1', [11, 17], [12, 2])).not.toBeNull();
    expect(route('barrow2', [11, 10], [11, 4])).not.toBeNull();
    expect(route('barrow3', [9, 9], [9, 5])).not.toBeNull();
  });

  it('Duskhold stays sealed behind black glass in chapter 3', () => {
    expect(route('world', [29, 27], [40, 27])).toBeNull();
    expect(route('world', [29, 27], [40, 27], ['duskroad_open'])).not.toBeNull();
  });

  it('Cinder Hamlet: every door is reachable from the road in', () => {
    for (const w of MAPS.cinder.warps) expect(route('cinder', [14, 18], [w.x, w.y]), w.to).not.toBeNull();
    expect(route('cinder', [14, 18], [17, 8])).not.toBeNull(); // the bounty board
  });

  it('Emberdeep: the sluice wheels open the way down to Pyreclaw, in order', () => {
    expect(route('caldera1', [11, 15], [21, 3])).not.toBeNull();
    expect(route('caldera1', [11, 15], [5, 4])).not.toBeNull(); // Old Smolder's chamber
    // the first wheel is in reach; the second needs the first channel drained, the stairs need both
    expect(route('caldera2', [4, 4], [7, 6])).not.toBeNull();
    expect(route('caldera2', [4, 4], [14, 12])).toBeNull();
    expect(route('caldera2', [4, 4], [14, 12], ['sluice_a'])).not.toBeNull();
    expect(route('caldera2', [4, 4], [23, 13], ['sluice_a'])).toBeNull();
    expect(route('caldera2', [4, 4], [23, 13], ['sluice_a', 'sluice_b'])).not.toBeNull();
    expect(route('caldera3', [11, 12], [11, 3])).not.toBeNull();
    expect(route('caldera3', [11, 12], [16, 4])).not.toBeNull(); // the hoard
  });
});

describe('bounties', () => {
  it('each bounty has a real troop, reward, hunt script and a monster on a map', () => {
    const npcs = Object.values(MAPS).flatMap((m) => m.npcs);
    for (const b of BOUNTIES) {
      expect(TROOPS[b.troop], b.troop).toBeDefined();
      expect(ITEMS[b.item], b.item).toBeDefined();
      const n = npcs.find((x) => x.showIf === `bounty:${b.id}`);
      expect(n, b.id).toBeDefined();
      expect(n!.hideIf).toBe(`bounty_slain:${b.id}`);
      expect(SCRIPTS[n!.talk], n!.talk).toBeDefined();
    }
  });
  it('status moves open > hunting > slain > paid', () => {
    const st = newGame();
    expect(bountyStatus(st, 'saltjaw')).toBe('open');
    st.flags.push('bounty:saltjaw');
    expect(bountyStatus(st, 'saltjaw')).toBe('hunting');
    st.flags.push('bounty_slain:saltjaw');
    expect(bountyStatus(st, 'saltjaw')).toBe('slain');
    st.flags.push('bounty_paid:saltjaw');
    expect(bountyStatus(st, 'saltjaw')).toBe('paid');
  });
});
