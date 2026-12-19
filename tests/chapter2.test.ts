import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { runRound, startBattle, type Action, type Battle } from '../src/game/battle';
import { newGame, newHero, type GameState } from '../src/game/state';
import { canEquip, heroStats } from '../src/game/state';

/** Give each hero the best of a set of gear they can wear. */
function kit(st: GameState, gear: string[]) {
  for (const h of st.party)
    for (const id of gear)
      if (canEquip(h.id, id)) {
        const slot = id === 'chain' || id === 'scale' || id === 'leather' || id === 'silkrobe' ? 'armor' : ['ring', 'charm', 'bracer'].includes(id) ? 'accessory' : 'weapon';
        h.equip[slot] = id;
      }
  for (const h of st.party) {
    const s = heroStats(h);
    h.hp = s.hp;
    h.mp = s.mp;
  }
}

/** A sensible player: heal when someone is low, otherwise use each hero's strongest fitting move. */
function play(b: Battle, st: GameState, moves: Record<string, (b: Battle) => Action>) {
  const low = () => b.heroes.findIndex((u) => u.hp > 0 && u.hp < u.mhp * 0.4);
  const acts = b.heroes.map((u): Action | undefined => {
    if (u.hp <= 0) return undefined;
    const l = low();
    if (u.id === 'tobin' && l >= 0) {
      const many = b.heroes.filter((x) => x.hp > 0 && x.hp < x.mhp * 0.55).length >= 2;
      if (many && u.mp >= 8 && st.party[u.idx].level >= 9) return { kind: 'skill', skill: 'mend', target: 0 };
      if (u.mp >= 3) return { kind: 'skill', skill: 'heal', target: l };
    }
    if (l >= 0 && st.inv.tonic > 0 && u.id !== 'tobin') return { kind: 'item', item: 'tonic', target: l };
    return moves[u.id!](b);
  });
  runRound(b, st, acts);
}

const target = (b: Battle) => b.enemies.findIndex((e) => e.hp > 0);

describe('chapter 2 balance', () => {
  it('Vex\'s Rust Knight is a fair fight for three heroes around level 8', () => {
    let wins = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const st = newGame();
      st.party = [newHero('kael', 8), newHero('lyra', 8), newHero('tobin', 7)];
      kit(st, ['bronzesword', 'ashstaff', 'ironmace', 'leather', 'silkrobe']);
      st.inv.tonic = 3;
      const b = startBattle(st, 't3', rng(seed));
      let r = 0;
      while (!b.over && r++ < 60)
        play(b, st, {
          kael: (b) => ({ kind: 'skill', skill: b.heroes[0].mp >= 3 ? 'power' : 'power', target: target(b) }),
          lyra: (b) => (b.heroes[1].mp >= 4 ? { kind: 'skill', skill: 'spark', target: target(b) } : { kind: 'attack', target: target(b) }),
          tobin: (b) => ({ kind: 'attack', target: target(b) }),
        });
      if (b.over === 'win') wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(15);
  });

  it('Stormwing is hard but beatable: most fights won around level 11, few by rushing at level 9', () => {
    const winsAt = (L: number) => {
    let wins = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const st = newGame();
      st.party = [newHero('kael', L), newHero('lyra', L), newHero('tobin', L), newHero('vex', L - 1)];
      kit(st, ['steelsword', 'ashstaff', 'ironmace', 'dirk', 'chain', 'scale', 'silkrobe']);
      st.inv.tonic = 6;
      const b = startBattle(st, 'boss_stormwing', rng(seed));
      let r = 0;
      while (!b.over && r++ < 80)
        play(b, st, {
          kael: (b) => (b.heroes[0].mp >= 3 ? { kind: 'skill', skill: 'power', target: 0 } : { kind: 'attack', target: 0 }),
          lyra: (b) => (b.heroes[1].mp >= 3 ? { kind: 'skill', skill: 'frost', target: 0 } : { kind: 'attack', target: 0 }),
          tobin: (b) => ({ kind: 'attack', target: 0 }),
          vex: (b) => (b.heroes[3].mp >= 6 && st.party[3].level >= 9 ? { kind: 'skill', skill: 'twinfang', target: 0 } : { kind: 'attack', target: 0 }),
        });
      if (b.over === 'win') wins++;
    }
    return wins;
    };
    expect(winsAt(11)).toBeGreaterThanOrEqual(18);
    expect(winsAt(9)).toBeLessThanOrEqual(17);
  });
});
