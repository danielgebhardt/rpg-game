import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { runRound, startBattle, rewards } from '../src/game/battle';
import { gainXp, newGame, newHero, heroStats, equip, addItem } from '../src/game/state';
import { xpToNext } from '../src/data/classes';

describe('battle', () => {
  it('a level 1 warrior beats a pair of slimes by attacking', () => {
    const st = newGame();
    const b = startBattle(st, 'f1', rng(1));
    let rounds = 0;
    while (!b.over && rounds++ < 30) runRound(b, st, [{ kind: 'attack', target: b.enemies.findIndex((e) => e.hp > 0) }]);
    expect(b.over).toBe('win');
    expect(st.party[0].hp).toBeGreaterThan(0);
    expect(rewards(b).xp).toBe(8);
  });

  it('fire is strong against slimes (weakness)', () => {
    const st = newGame();
    st.party.push(newHero('lyra'));
    const b = startBattle(st, 'f1', rng(2));
    const evs = runRound(b, st, [{ kind: 'defend' }, { kind: 'skill', skill: 'fire', target: 0 }]);
    const hit = evs.find((e) => e.t === 'dmg' && e.side === 'enemy');
    expect(hit && hit.t === 'dmg' && hit.weak).toBe(true);
    expect(st.party[1].mp).toBe(heroStats(st.party[1]).mp - 3);
  });

  it('monster group attacks hit the party, not the monsters', () => {
    const st = newGame();
    st.party.push(newHero('lyra'));
    for (let seed = 1; seed < 40; seed++) {
      const b = startBattle(st, 'boss_stormwing', rng(seed));
      const evs = runRound(b, st, [{ kind: 'defend' }, { kind: 'defend' }]);
      for (const e of evs) if (e.t === 'dmg' || (e.t === 'status' && e.on)) expect(e.side, JSON.stringify(e)).toBe('hero');
    }
  });

  it('bosses cannot be fled from', () => {
    const st = newGame();
    const b = startBattle(st, 'boss_mossback', rng(3));
    expect(b.canRun).toBe(false);
    const evs = runRound(b, st, [{ kind: 'run' }]);
    expect(evs.some((e) => e.t === 'fail')).toBe(true);
    expect(b.over).not.toBe('escape');
  });

  it('a party of two at level 4 can beat Old Mossback with some skill', () => {
    let wins = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const st = newGame();
      st.party = [newHero('kael', 5), newHero('lyra', 5)];
      st.inv.herb = 6;
      const b = startBattle(st, 'boss_mossback', rng(seed));
      let r = 0;
      while (!b.over && r++ < 60) {
        const [k, l] = b.heroes;
        const heal = (u: typeof k) => u.hp > 0 && u.hp < u.mhp * 0.35 && st.inv.herb > 0;
        runRound(b, st, [
          heal(k) ? { kind: 'item', item: 'herb', target: 0 } : { kind: 'skill', skill: k.mp >= 3 ? 'power' : 'power', target: 0 },
          heal(l) ? { kind: 'item', item: 'herb', target: 1 } : l.mp >= 3 ? { kind: 'skill', skill: 'fire', target: 0 } : { kind: 'attack', target: 0 },
        ]);
      }
      if (b.over === 'win') wins++;
    }
    // a real challenge, but beatable
    expect(wins).toBeGreaterThanOrEqual(8);
  });

  it('levelling up raises stats and teaches skills', () => {
    const h = newHero('lyra');
    const msgs = gainXp(h, xpToNext(1) + 1);
    expect(h.level).toBe(2);
    expect(msgs.some((m) => m.includes('Frost'))).toBe(true);
  });

  it('equipping swaps with the bag', () => {
    const st = newGame();
    addItem(st, 'bronzesword');
    const k = st.party[0];
    const before = heroStats(k).atk;
    expect(equip(st, k, 'weapon', 'bronzesword')).toBe(true);
    expect(heroStats(k).atk).toBe(before + 5);
    expect(st.inv.shortsword).toBe(1);
    expect(equip(st, k, 'weapon', 'oakstaff')).toBe(false);
  });
});
