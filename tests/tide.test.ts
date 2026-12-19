import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { runRound, startBattle, tidePhase, TIDE, skillCost, physDamage } from '../src/game/battle';
import { SKILLS } from '../src/data/skills';
import { SHARDS, nodesOpen, spForXp } from '../src/data/shards';
import { attune, gainShardSp, heroSkills, heroStats, migrate, newGame, newHero, shardHolder, shardSp, addItem } from '../src/game/state';

const party = (...ids: [string, number][]) => {
  const st = newGame();
  st.party = ids.map(([id, l]) => newHero(id, l));
  return st;
};
const sp = (shard: string, nodes: number) => SHARDS[shard].nodes[nodes - 1].sp;

describe('the Dawn Tide', () => {
  it('starts even, heroes attacking push it toward Dawn and monsters attacking toward Dusk', () => {
    const st = party(['kael', 10]);
    const b = startBattle(st, 'f3', rng(1));
    expect(b.tide).toBe(0);
    const evs = runRound(b, st, [{ kind: 'defend' }]);
    // a defending hero doesn't move it; the hare's attack (or body slam) drags it down
    expect(b.tide).toBeLessThan(0);
    expect(evs.some((e) => e.t === 'tide')).toBe(true);
    const b2 = startBattle(st, 'f1', rng(2));
    b2.enemies.forEach((e) => (e.spd = 0));
    // kill a slime with a plain hit: +4 for the attack, +8 for the knockout
    b2.enemies[0].hp = 1;
    runRound(b2, st, [{ kind: 'attack', target: 0 }]);
    expect(b2.tide).toBe(TIDE.heroAttack + TIDE.enemyDown + TIDE.enemyAttack);
  });

  it('fire and healing push toward Dawn, ice toward Dusk', () => {
    const st = party(['lyra', 10]);
    const b = startBattle(st, 'boss_mossback', rng(3));
    b.enemies[0].spd = -999;
    b.enemies[0].enemy = { ...b.enemies[0].enemy!, moves: [['attack', 1]], tide: 0 };
    runRound(b, st, [{ kind: 'skill', skill: 'fire', target: 0 }]);
    expect(b.tide).toBe(TIDE.light);
    runRound(b, st, [{ kind: 'skill', skill: 'frost', target: 0 }]);
    expect(b.tide).toBe(0);
  });

  it('phases sit past 50 either way', () => {
    expect(tidePhase(50)).toBe('dawn');
    expect(tidePhase(49)).toBe('twilight');
    expect(tidePhase(-50)).toBe('dusk');
  });

  it('Dawn makes the party hit harder and Dusk makes monsters hit harder', () => {
    const st = party(['kael', 10]);
    const avg = (tide: number, hero: boolean) => {
      let sum = 0;
      for (let s = 1; s <= 200; s++) {
        const b = startBattle(st, hero ? 'f5' : 't3', rng(s));
        b.tide = tide;
        const [a, t] = hero ? [b.heroes[0], b.enemies[0]] : [b.enemies[0], b.heroes[0]];
        const r = physDamage(b, a, t, 1);
        if (!r.miss) sum += r.amount / (r.crit ? 1.6 : 1);
      }
      return sum;
    };
    expect(avg(60, true) / avg(0, true)).toBeGreaterThan(1.15);
    expect(avg(-60, false) / avg(0, false)).toBeGreaterThan(1.15);
    expect(avg(60, false) / avg(0, false)).toBeLessThan(0.95);
  });

  it('a Shard Art only works at its phase, costs no MP, and spends the Tide', () => {
    const st = party(['kael', 12]);
    addItem(st, 'shard1');
    attune(st, 'shard1', 'kael');
    st.party[0].attuned!.sp = sp('shard1', 5);
    expect(heroSkills(st.party[0])).toContain('sunburst');
    const b = startBattle(st, 'f6', rng(4));
    b.enemies.forEach((e) => (e.spd = -999));
    const evs = runRound(b, st, [{ kind: 'skill', skill: 'sunburst', target: 0 }]);
    expect(evs.some((e) => e.t === 'fail')).toBe(true);
    expect(b.enemies.every((e) => e.hp === e.mhp)).toBe(true);
    b.tide = 70;
    const mp = b.heroes[0].mp;
    runRound(b, st, [{ kind: 'skill', skill: 'sunburst', target: 0 }]);
    expect(b.heroes[0].mp).toBe(mp);
    expect(b.enemies.every((e) => e.hp < e.mhp)).toBe(true);
    // spent back to even, then the slimes' own attacks pull it below
    expect(b.tide).toBeLessThanOrEqual(0);
  });

  it('shadow skills cost half at Dusk', () => {
    const st = party(['vex', 20]);
    const b = startBattle(st, 'f1', rng(5));
    b.tide = -60;
    expect(skillCost(b, SKILLS.shadow)).toBe(5);
    b.tide = 0;
    expect(skillCost(b, SKILLS.shadow)).toBe(10);
  });
});

describe('Shard Attunement', () => {
  it('opens nodes in order as Shard Points come in, only for heroes still standing', () => {
    const st = party(['kael', 5], ['lyra', 5]);
    addItem(st, 'shard1');
    attune(st, 'shard1', 'kael');
    const atk = heroStats(st.party[0]).atk;
    const msgs = gainShardSp(st, sp('shard1', 2));
    expect(msgs.length).toBe(2);
    expect(nodesOpen('shard1', st.party[0].attuned!.sp)).toBe(2);
    expect(heroStats(st.party[0]).atk).toBe(atk + 3);
    st.party[0].hp = 0;
    expect(gainShardSp(st, 999)).toEqual([]);
    expect(spForXp(120)).toBe(12);
  });

  it('moving a shard carries its points and bonuses, and sets down the old one', () => {
    const st = party(['kael', 5], ['lyra', 5], ['vex', 5]);
    addItem(st, 'shard1');
    addItem(st, 'shard2');
    attune(st, 'shard1', 'kael');
    attune(st, 'shard2', 'vex');
    gainShardSp(st, 100);
    const lyraAtk = heroStats(st.party[1]).atk;
    attune(st, 'shard1', 'lyra');
    expect(shardHolder(st, 'shard1')?.id).toBe('lyra');
    expect(st.party[0].attuned).toBeUndefined();
    expect(shardSp(st, 'shard1')).toBe(100);
    expect(heroStats(st.party[1]).atk).toBe(lyraAtk + 3);
    // Vex takes the Ember Shard: the Gale Shard is set down with its points kept
    attune(st, 'shard1', 'vex');
    expect(shardHolder(st, 'shard2')).toBeUndefined();
    expect(shardSp(st, 'shard2')).toBe(100);
    attune(st, 'shard2', 'kael');
    expect(shardSp(st, 'shard2')).toBe(100);
    expect(st.party[0].hp).toBeLessThanOrEqual(heroStats(st.party[0]).hp);
  });

  it('an old save with shards but no attunement gets them handed out', () => {
    const st = party(['kael', 8], ['lyra', 8], ['tobin', 8], ['vex', 8]);
    addItem(st, 'shard1');
    addItem(st, 'shard2');
    migrate(st);
    expect(shardHolder(st, 'shard1')?.id).toBe('kael');
    expect(shardHolder(st, 'shard2')?.id).toBe('vex');
    migrate(st);
    expect(st.party.filter((h) => h.attuned).length).toBe(2);
  });

  it('Kindle starts battles toward the Dawn and Second Wind gets a hero up once', () => {
    const st = party(['kael', 20], ['vex', 20]);
    addItem(st, 'shard1');
    addItem(st, 'shard2');
    attune(st, 'shard1', 'kael');
    attune(st, 'shard2', 'vex');
    st.party[0].attuned!.sp = 9999;
    st.party[1].attuned!.sp = 9999;
    const b = startBattle(st, 'boss_stormwing', rng(6));
    expect(b.tide).toBe(TIDE.kindle);
    const v = b.heroes[1];
    v.hp = 1;
    v.def = -999;
    let revived = 0;
    for (let r = 0; r < 12 && !b.over; r++) {
      const evs = runRound(b, st, [{ kind: 'defend' }, { kind: 'defend' }]);
      revived += evs.filter((e) => e.t === 'revive' && e.idx === 1).length;
    }
    expect(revived).toBe(1);
  });
});
