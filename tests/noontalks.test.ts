/** Campfire talks and the duets they teach. */
import { describe, expect, it } from 'vitest';
import { SKILLS } from '../src/noon/data/skills';
import { allOutAct } from '../src/noon/rules/auto';
import { act, canUse, current, duetsNow, forecast, planFor, startBattle, type Unit } from '../src/noon/rules/battle';
import { DUETS, duetRank, newGame, newHero } from '../src/noon/rules/state';
import type { Ctx } from '../src/noon/story/ctx';
import { playTalk, talkFlag, TALKS, talksFor } from '../src/noon/story/talks';
import { readFileSync } from 'node:fs';
import { many, seeded } from './noonsim';

const party = (level: number, ranks = 1, ids = DUETS) => () => {
  const st = newGame();
  st.party = (['maris', 'smudge', 'teo', 'juno'] as const).map((id) => newHero(id, level));
  st.flags.push(...ids.flatMap((d) => [1, 2, 3].slice(0, ranks).map((n) => `talk:${d}:${n}`)));
  return st;
};
/** Puts these at the front of the line, in this order, and everybody else far behind. */
const line = (b: ReturnType<typeof startBattle>, ...who: Unit[]) => {
  [...b.heroes, ...b.foes].forEach((u, i) => (u.at = 2 + i / 100));
  who.forEach((u, i) => (u.at = i));
};
const hero = (b: ReturnType<typeof startBattle>, id: string) => b.heroes.find((h) => h.id === id)!;

describe('campfire talks', () => {
  it('there are three for each pair, one after the other, and each opens at something that happens', () => {
    const src = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8'].map((c) => readFileSync(`src/noon/story/${c}.ts`, 'utf8')).join('\n');
    expect(new Set(TALKS.map(talkFlag)).size).toBe(18);
    for (const t of TALKS) expect(src.includes(`'${t.from}')`), t.from).toBe(true);
    for (const d of DUETS) expect(TALKS.filter((t) => t.pair.join('-') === d).map((t) => t.rank)).toEqual([1, 2, 3]);
  });
  it('come one at a time for each pair, and never with somebody who has not joined yet', async () => {
    const st = party(20, 0)();
    expect(talksFor(st)).toEqual([]);
    st.flags.push(...new Set(TALKS.map((t) => t.from)));
    const c = { st, say: async () => {}, sfx: () => {} } as unknown as Ctx;
    for (const n of [1, 2, 3]) {
      const now = talksFor(st);
      expect(now.map((t) => t.rank)).toEqual([n, n, n, n, n, n]);
      for (const t of now) await playTalk(c, t);
    }
    expect(talksFor(st)).toEqual([]);
    expect(duetRank(st, 'smudge', 'maris')).toBe(3);
    const two = newGame();
    two.party = [newHero('maris', 9), newHero('smudge', 9)];
    two.flags.push(...TALKS.map((t) => t.from));
    expect(talksFor(two).map((t) => t.pair.join('-'))).toEqual(['maris-smudge']);
  });
  it('every line fits the box', () => {
    for (const t of TALKS) for (const [text] of t.lines) expect(text.length, text).toBeLessThan(330);
  });
});

describe('duets', () => {
  it('need the other one\'s turn right behind, and old friends can have one turn between', () => {
    for (const ranks of [1, 2]) {
      const b = startBattle(party(20, ranks)(), 'gnomon', seeded(1));
      const [m, s, j] = ['maris', 'smudge', 'juno'].map((id) => hero(b, id));
      line(b, m, s);
      expect(duetsNow(b, m)).toContain('maris-smudge');
      if (ranks === 1) expect(duetsNow(b, m)).not.toContain('maris-teo');
      line(b, m, j, s);
      expect(duetsNow(b, m).includes('maris-smudge')).toBe(ranks > 1);
      line(b, m, s);
      s.status.sleep = 2;
      expect(duetsNow(b, m)).not.toContain('maris-smudge');
    }
  });
  it.each(DUETS)('%s: both pay, both turns are used, and the strip says so beforehand', (id) => {
    const b = startBattle(party(24)(), 'gnomon', seeded(2));
    const sk = SKILLS[id];
    const [u, mate] = sk.pair!.map((x) => hero(b, x));
    line(b, u, mate);
    b.heroes.forEach((h) => (h.hp = Math.round(h.mhp / 2)));
    expect(canUse(b, u, sk)).toBe(true);
    // nobody is slowed by chance, which no strip could foretell
    b.rand = () => 0.99;
    const mp = [u.mp, mate.mp];
    const strip = forecast(b, 8, planFor(b, u, sk, 0));
    const evs = act(b, { kind: 'skill', skill: id, target: 0 });
    expect(u.mp).toBeLessThan(mp[0]);
    expect(mate.mp).toBeLessThan(mp[1]);
    expect(evs.find((e) => e.t === 'act')).toMatchObject({ with: { side: 'hero', idx: mate.idx } });
    expect(current(b)).not.toBe(mate);
    expect(forecast(b, 7).map((s) => `${s.side}${s.idx}`)).toEqual(strip.slice(1).map((s) => `${s.side}${s.idx}`));
  });
  it('can be done once in a battle, or twice by those who know each other well', () => {
    for (const [ranks, times] of [[2, 1], [3, 2]]) {
      const b = startBattle(party(24, ranks)(), 'gnomon', seeded(5));
      b.foes[0].hp = b.foes[0].mhp = 99999;
      const [m, j] = [hero(b, 'maris'), hero(b, 'juno')];
      let n = 0;
      for (; n < 4; n++) {
        line(b, m, j);
        m.mp = j.mp = 50;
        if (!duetsNow(b, m).includes('maris-juno')) break;
        act(b, { kind: 'skill', skill: 'maris-juno', target: 0 });
      }
      expect(n).toBe(times);
    }
  });
  it('are worth two turns and a bit, not a whole battle', () => {
    const b = startBattle(party(30)(), 'darkmoon', seeded(3));
    const [m, j] = [hero(b, 'maris'), hero(b, 'juno')];
    b.foes[0].foe = { ...b.foes[0].foe!, wanes: undefined };
    line(b, m, j);
    const hp = b.foes[0].hp;
    act(b, { kind: 'skill', skill: 'maris-juno', target: 0 });
    const share = (hp - b.foes[0].hp) / hp;
    expect(share).toBeGreaterThan(0.03);
    expect(share).toBeLessThan(0.2);
  });
  it('All out uses one when it beats two turns apart, and bosses still put up a fight', () => {
    const b = startBattle(party(12)(), 'gnomon', seeded(4));
    const [m, j] = [hero(b, 'maris'), hero(b, 'juno')];
    line(b, m, j);
    const a = allOutAct(b, m);
    expect(a.kind).toBe('skill');
    for (const ranks of [0, 3]) {
      const r = many(() => Object.assign(party(30, ranks)(), { inv: { strongtonic: 10, smelling: 2 } }), 'darkmoon', true, 20);
      expect(r.stuck).toBe(0);
    }
  });
});
