/** The Long Noon's rules: the Dial, sun and shade, callings, and how hard the test battles are. */
import { describe, expect, it } from 'vitest';
import { FOE_ART } from '../src/noon/art/foes';
import { CALLINGS, CALLING_IDS } from '../src/noon/data/callings';
import { FOES, TROOPS } from '../src/noon/data/foes';
import { SKILLS, skillFacts } from '../src/noon/data/skills';
import { NOON_SONGS, noonBattleSong } from '../src/noon/songs';
import { act, canAct, current, forecast, shadeAt, skillCost, startBattle, type Battle, type Unit } from '../src/noon/rules/battle';
import { allOutAct, repeatAct } from '../src/noon/rules/auto';
import { CHARMS, RANK_COST } from '../src/noon/data/charms';
import { carry, gainCp, heroSkills, newHero, setCalling, strengthen } from '../src/noon/rules/state';
import { choose, many, seeded, trialState } from './noonsim';

/** Plays until it is a waking hero's turn. */
function toHero(b: Battle, id?: string): Unit {
  for (let i = 0; i < 200 && !b.over; i++) {
    const u = current(b);
    if (u.side === 'hero' && canAct(u) && (!id || u.id === id)) return u;
    act(b, u.side === 'hero' ? { kind: 'defend' } : undefined);
  }
  throw new Error('no hero turn');
}
const start = (troop = 'pack', seed = 1) => startBattle(trialState(), troop, seeded(seed));

describe('the Dial', () => {
  it('shows the turns that really come', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const b = start('gnomon', seed);
      const line = forecast(b, 5);
      for (const s of line) {
        const u = current(b);
        expect([u.side, u.idx, shadeAt(b, b.turn)]).toEqual([s.side, s.idx, s.shade]);
        // plain turns only: a foe's quick move or a push would rightly change the line
        if (u.side === 'foe') break;
        act(b, { kind: 'attack', target: 0 });
      }
    }
  });
  it('previews a skill exactly: what it shows is what happens', () => {
    for (const id of ['shove', 'quickcut', 'vault', 'hurry', 'parasol', 'firstbell', 'changes', 'smoke']) {
      for (let seed = 1; seed <= 8; seed++) {
        const b = start('gnomon', seed);
        const u = toHero(b);
        u.skills = [id];
        u.mp = 99;
        const target = SKILLS[id].target === 'ally' ? (u.idx + 1) % 4 : SKILLS[id].target === 'self' ? u.idx : 0;
        // out of the shade nothing misses, so the push always lands
        b.foes[0].lit = 'sun';
        const seen = forecast(b, 8, { kind: 'skill', skill: id, target }).slice(1);
        act(b, { kind: 'skill', skill: id, target });
        expect(forecast(b, 7), id).toEqual(seen);
      }
    }
  });
  it('Wait lets one other go first, once a turn', () => {
    const b = start();
    const u = toHero(b);
    const line = forecast(b, 4);
    const seen = forecast(b, 4, { kind: 'wait' });
    act(b, { kind: 'wait' });
    expect(forecast(b, 4)).toEqual(seen);
    expect([current(b).side, current(b).idx]).toEqual([line[1].side, line[1].idx]);
    act(b, { kind: 'defend' });
    expect(current(b)).toBe(u);
    const before = b.turn;
    act(b, { kind: 'wait' });
    expect(b.turn, 'a second wait is not one').toBe(before + 1);
  });
});

describe('sun and shade', () => {
  it('shade halves what skills cost', () => {
    const b = start();
    b.cover[b.turn] = true;
    expect(skillCost(b, SKILLS.blaze)).toBe(5);
    b.cover[b.turn] = false;
    expect(skillCost(b, SKILLS.blaze)).toBe(10);
  });
  it('acting leaves you standing in that turn\'s light', () => {
    const b = start();
    const u = toHero(b);
    b.cover[b.turn] = true;
    act(b, { kind: 'defend' });
    expect(u.lit).toBe('shade');
  });
  it('High Noon hurts those in the sun far more', () => {
    const loss = (lit: 'sun' | 'shade') => {
      const b = start('gnomon');
      const boss = b.foes[0];
      boss.charging = true;
      boss.at = -1;
      for (const h of b.heroes) h.lit = lit;
      act(b);
      return b.heroes[0].mhp - b.heroes[0].hp;
    };
    expect(loss('sun')).toBeGreaterThan(loss('shade') * 3);
  });
});

describe('callings', () => {
  it('teach real skills, in order, and each explains itself', () => {
    for (const c of Object.values(CALLINGS)) {
      const cp = c.learns.map((l) => l.cp);
      expect(cp).toEqual([...cp].sort((a, z) => a - z));
      expect(new Set(c.learns.map((l) => l.skill)).size).toBe(c.learns.length);
      for (const l of c.learns) {
        expect(SKILLS[l.skill], l.skill).toBeTruthy();
        expect(SKILLS[l.skill].desc.length).toBeGreaterThan(15);
        expect(skillFacts(SKILLS[l.skill])).toBeTruthy();
      }
    }
  });
  it('are kept when you change, and the two swap when you pick the other one', () => {
    const h = newHero('maris', 10);
    expect(gainCp(h, 150)).toEqual(['setspear', 'skewer', 'vault', 'venom', 'hurry']);
    setCalling(h, 'main', 'thief');
    expect([h.main, h.second]).toEqual(['thief', 'lancer']);
    setCalling(h, 'second', 'mage');
    expect(heroSkills(h)).not.toContain('vault');
    setCalling(h, 'second', 'lancer');
    expect(heroSkills(h)).toContain('vault');
  });
  it('any pair of them can win the test fights', () => {
    for (const main of CALLING_IDS) {
      const r = many(() => {
        const st = trialState();
        for (const h of st.party) if (h.id !== 'teo') setCalling(h, 'main', main);
        return st;
      }, 'pack', true, 20);
      expect(r.wins, main).toBeGreaterThanOrEqual(18);
    }
  });
});

describe('battles', () => {
  it('always end, with whole numbers and no one below zero', () => {
    for (const troop of Object.keys(TROOPS))
      for (let seed = 1; seed <= 25; seed++) {
        const b = start(troop, seed);
        let n = 0;
        while (!b.over && n++ < 600) {
          const u = current(b);
          act(b, u.side === 'hero' && canAct(u) ? (seed % 2 ? allOutAct(b, u) : choose(b, u, true)) : undefined);
          for (const x of [...b.heroes, ...b.foes]) {
            expect(Number.isInteger(x.hp) && x.hp >= 0 && x.hp <= x.mhp, `${x.name} HP ${x.hp}`).toBe(true);
            expect(Number.isInteger(x.mp) && x.mp >= 0, `${x.name} MP ${x.mp}`).toBe(true);
          }
        }
        expect(b.over, `${troop} ${seed}`).toBeTruthy();
      }
  }, 30_000);
  it('Repeat never picks something that can\'t be done', () => {
    const b = start();
    const u = toHero(b);
    u.mp = 0;
    expect(repeatAct(b, u, { kind: 'skill', skill: 'power', target: 0 }).kind).toBe('attack');
    b.inv.tonic = 0;
    expect(repeatAct(b, u, { kind: 'item', item: 'tonic', target: 0 }).kind).toBe('attack');
  });
  it('the boss rewards reading the strip, and small fights are quick', () => {
    const sharp = many(trialState, 'gnomon', true);
    const plain = many(trialState, 'gnomon', false);
    expect(sharp.wins).toBeGreaterThanOrEqual(52);
    expect(sharp.hp).toBeLessThan(0.78);
    expect(plain.wins).toBeLessThan(sharp.wins - 5);
    expect(sharp.turns).toBeLessThan(60);
    for (const t of ['pack', 'haze']) {
      const r = many(trialState, t, true, 40);
      expect(r.wins).toBe(40);
      expect(r.turns).toBeLessThan(18);
    }
  });
});

describe('data', () => {
  it('every foe has its own art and real moves; bosses have three or more', () => {
    for (const f of Object.values(FOES)) {
      expect(FOE_ART[f.id], f.id).toBeTruthy();
      for (const set of [f.moves, ...(f.phases ?? []).map((p) => p.moves)]) {
        for (const m of set) expect(m === 'attack' || !!SKILLS[m], m).toBe(true);
        if (f.boss) expect(set.length).toBeGreaterThanOrEqual(3);
      }
    }
  });
  it('every bar of music is 16 steps', () => {
    for (const [name, s] of Object.entries(NOON_SONGS))
      for (const [part, notes] of [...Object.entries(s.parts), ...Object.entries(s.intro ?? {})])
        for (const bar of notes!.split('|')) expect(bar.trim().split(/\s+/).reduce((n, x) => n + Number(x.split(':')[1]), 0), `${name} ${part}: ${bar}`).toBe(16);
  });
  it('the biggest story bosses have a tune of their own, and a scene can ask for another', () => {
    const boss = (t: string) => TROOPS[t].some((id) => FOES[id].boss);
    const heard = new Set(Object.keys(TROOPS).map((t) => noonBattleSong(t, boss(t))));
    expect([...heard].sort()).toEqual(['noonBattle', 'noonBoss', 'noonGreat']);
    for (const t of Object.keys(TROOPS)) if (noonBattleSong(t, boss(t)) === 'noonGreat') expect(boss(t), t).toBe(true);
    for (const id of heard) expect(NOON_SONGS[id], id).toBeTruthy();
    expect(noonBattleSong('sunshade', true, 'noonLast')).toBe('noonLast');
  });
});

describe('charms', () => {
  const party = (hero: number, id: string, rank = 1) => {
    const st = trialState();
    st.charms = { [id]: rank };
    carry(st, st.party[hero], id);
    return st;
  };
  it('the Tin Rooster pays for the first skills of a battle', () => {
    for (const rank of [1, 2, 3]) {
      const b = startBattle(party(0, 'tinrooster', rank), 'pack', seeded(4));
      const u = b.heroes[0];
      const sk = SKILLS[u.skills[0]];
      for (let used = 0; used < rank; used++) {
        expect(skillCost(b, sk, u)).toBe(0);
        const mp = u.mp;
        toHero(b, u.id);
        act(b, { kind: 'skill', skill: sk.id, target: 0 });
        expect(u.mp).toBe(mp);
        if (b.over) return;
      }
      expect(skillCost(b, sk, u)).toBeGreaterThan(0);
    }
  });
  it('the Copper Bell keeps healing past full as a shield, up to its limit', () => {
    const b = startBattle(party(0, 'copperbell'), 'pack', seeded(2));
    const t = b.heroes[0];
    for (let i = 0; i < 3; i++) {
      toHero(b);
      t.hp = t.mhp;
      b.inv.strongtonic = 1;
      act(b, { kind: 'item', item: 'strongtonic', target: 0 });
      expect(t.shield).toBeLessThanOrEqual(Math.round(t.mhp * 0.15));
    }
    expect(t.shield).toBeGreaterThan(0);
  });
  it('the Smaller Claw hits back only from behind a guard', () => {
    for (const guard of [true, false]) {
      let backs = 0;
      for (let seed = 1; seed <= 20; seed++) {
        const b = startBattle(party(0, 'pinchclaw'), 'pack', seeded(seed));
        for (let i = 0; i < 20 && !b.over; i++) {
          const u = current(b);
          b.heroes[0].guard = guard;
          const evs = act(b, u.side === 'hero' && canAct(u) ? { kind: 'item', item: 'none', target: 0 } : undefined);
          if (u.side === 'foe') backs += evs.filter((e) => e.t === 'act' && e.side === 'hero').length;
        }
      }
      if (guard) expect(backs).toBeGreaterThan(0);
      else expect(backs).toBe(0);
    }
  });
  it('there is one of each, and sea glass buys its ranks', () => {
    const st = party(0, 'copperbell');
    carry(st, st.party[1], 'copperbell');
    expect(st.party.map((h) => h.charm)).toEqual([undefined, 'copperbell', undefined, undefined]);
    expect(strengthen(st, 'copperbell')).toBe(false);
    st.inv.seaglass = 9;
    expect([strengthen(st, 'copperbell'), strengthen(st, 'copperbell'), strengthen(st, 'copperbell')]).toEqual([true, true, false]);
    expect(st.charms.copperbell).toBe(RANK_COST.length + 1);
    expect(st.inv.seaglass).toBeUndefined();
  });
  it('each says what it does at every rank, and gets better', () => {
    for (const c of Object.values(CHARMS)) {
      expect(new Set(c.power.map(c.rule)).size).toBe(RANK_COST.length + 1);
      expect([...c.power].sort((a, b) => a - b)).toEqual(c.power);
    }
  });
});
