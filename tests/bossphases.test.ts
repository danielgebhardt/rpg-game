import { describe, expect, it } from 'vitest';
import { rng } from '../src/engine/pixel';
import { textWidth } from '../src/engine/textures';
import { runRound, startBattle, type Action, type Battle } from '../src/game/battle';
import { newGame, newHero, type GameState } from '../src/game/state';
import { ENEMIES } from '../src/data/enemies';
import { SKILLS } from '../src/data/skills';

/**
 * Boss phases and wind-up attacks (EnemyDef.phases / charge): a boss changes partway through, and
 * a big hit is announced a round ahead so the party can Defend.
 */

function party(L = 21): GameState {
  const st = newGame();
  st.party = [newHero('kael', L), newHero('lyra', L), newHero('tobin', L), newHero('vex', L)];
  return st;
}
const all = (b: Battle, a: Action) => b.heroes.map(() => a);
const msgs = (evs: ReturnType<typeof runRound>) => evs.flatMap((e) => (e.t === 'msg' ? [e.text] : []));

describe('boss phases', () => {
  it('Sable changes at two thirds and one third of her HP, each once', () => {
    const st = party();
    const b = startBattle(st, 'boss_sable', rng(1));
    const sable = b.enemies[0];
    sable.hp = Math.round(sable.mhp * 0.67);
    let evs = runRound(b, st, all(b, { kind: 'attack', target: 0 }));
    expect(msgs(evs)).toContain('Sable draws a second blade!');
    expect(sable.phase).toBe(1);
    expect(sable.moves?.some(([m]) => m === 'cutlass')).toBe(true);
    expect(sable.charge?.skill).toBe('duskcleave');
    evs = runRound(b, st, all(b, { kind: 'defend' }));
    expect(msgs(evs)).not.toContain('Sable draws a second blade!');
    sable.hp = Math.round(sable.mhp * 0.34);
    const tide = b.tide;
    evs = runRound(b, st, all(b, { kind: 'attack', target: 0 }));
    expect(msgs(evs)).toContain('Sable calls on the Dusk!');
    expect(sable.phase).toBe(2);
    expect(b.tide).toBeLessThan(tide);
  });

  it('a big hit that skips a phase still runs every phase it passed', () => {
    const st = party();
    const b = startBattle(st, 'boss_sable', rng(2));
    b.enemies[0].hp = Math.floor(b.enemies[0].mhp * 0.33) + 5; // never hit yet: the first blow passes both marks
    const evs = runRound(b, st, all(b, { kind: 'attack', target: 0 }));
    expect(msgs(evs)).toEqual(expect.arrayContaining(['Sable draws a second blade!', 'Sable calls on the Dusk!']));
    expect(b.enemies[0].phase).toBe(2);
  });

  it('the Glass Sentinel cracks at half HP: no longer weak to bolt, weak to fire instead', () => {
    const st = party();
    const b = startBattle(st, 'boss_sentinel', rng(3));
    const s = b.enemies[0];
    expect(s.weak).toContain('bolt');
    s.hp = Math.round(s.mhp * 0.51);
    runRound(b, st, all(b, { kind: 'attack', target: 0 }));
    expect(s.weak).toEqual(['fire']);
    expect(s.resist).toContain('bolt');
  });
});

describe('wind-up attacks', () => {
  it('the Sentinel gathers on round 3 and strikes on its next turn, and Defend halves it', () => {
    const hits = (defend: boolean) => {
      const st = party();
      const b = startBattle(st, 'boss_sentinel', rng(4));
      b.enemies[0].hp = b.enemies[0].mhp * 10; // keep it out of phase 2
      b.enemies[0].mhp = b.enemies[0].hp;
      runRound(b, st, all(b, { kind: 'defend' }));
      runRound(b, st, all(b, { kind: 'defend' }));
      const r3 = runRound(b, st, all(b, { kind: 'defend' }));
      expect(msgs(r3)).toContain('The Sentinel glows white...');
      expect(b.enemies[0].charging).toBe(true);
      const r4 = runRound(b, st, all(b, defend ? { kind: 'defend' } : { kind: 'attack', target: 0 }));
      expect(b.enemies[0].charging).toBe(false);
      const act = r4.findIndex((e) => e.t === 'act' && e.side === 'enemy' && e.label === SKILLS.glassstorm.name);
      expect(act).toBeGreaterThanOrEqual(0);
      let dmg = 0;
      for (let i = act + 1; i < r4.length; i++) {
        const e = r4[i];
        if (e.t === 'act') break;
        if (e.t === 'dmg' && e.side === 'hero') dmg += e.amount;
      }
      return dmg;
    };
    const braced = hits(true);
    const open = hits(false);
    expect(braced).toBeGreaterThan(0);
    expect(braced).toBeLessThan(open * 0.65);
  });

  it('every boss phase and wind-up names real enemy skills and fits the battle message line', () => {
    const phoneLine = 208 - 24; // the message window on a phone, less its frame
    let n = 0;
    for (const e of Object.values(ENEMIES)) {
      const charges = [e.charge, ...(e.phases ?? []).map((p) => p.charge)].filter((c) => !!c);
      for (const c of charges) {
        expect(SKILLS[c!.skill], `${e.id} ${c!.skill}`).toBeDefined();
        expect(c!.every, e.id).toBeGreaterThanOrEqual(2);
        expect(textWidth(c!.text), c!.text).toBeLessThanOrEqual(phoneLine);
        n++;
      }
      let last = 1;
      for (const p of e.phases ?? []) {
        expect(p.below, e.id).toBeLessThan(last);
        last = p.below;
        expect(textWidth(p.text), p.text).toBeLessThanOrEqual(phoneLine);
        for (const [m] of p.moves ?? []) if (m !== 'attack') expect(SKILLS[m], `${e.id} ${m}`).toBeDefined();
      }
    }
    expect(n).toBeGreaterThanOrEqual(7);
  });

  it('chapter 5 bosses are not HP sponges any more', () => {
    for (const id of ['sable', 'glasssentinel', 'hollowqueen', 'drownedkeeper']) {
      expect(ENEMIES[id].hp, id).toBeLessThanOrEqual(6000);
      expect(ENEMIES[id].charge || ENEMIES[id].phases?.some((p) => p.charge), id).toBeTruthy();
    }
  });
});
