/** Ward cuts a share of every hit, so it is worth a turn at any level, and piles sensibly with the other cuts. */
import { describe, expect, it } from 'vitest';
import { SKILLS, type Element } from '../src/data/skills';
import { FROST_WARD_CUT, magicDamage, physDamage, runRound, startBattle, WARD_CUT, type Battle } from '../src/game/battle';
import { CH8_GEAR, fight7, FOUR, party7, type Setup } from './sim7';

const LATE: Setup = { level: 31, tier2: true, heart: true, gear: CH8_GEAR, shards: { ...FOUR, tobin: ['shard4', 2000], vex: ['shard2', 2000] } };

/** A late party against the Gallows Crow, with every roll the same. */
function lab(o: Setup = LATE): Battle {
  return startBattle(party7(o), 'bounty_gallowscrow', () => 0.5, { tide: 0 });
}
interface Guard { ward?: boolean; frost?: boolean; defend?: boolean }
function hit(b: Battle, id: string, kind: 'blow' | Element, g: Guard = {}) {
  const t = b.heroes.find((h) => h.id === id)!;
  t.status = { ...(g.ward ? { defUp: 4 } : {}), ...(g.frost ? { frostUp: 4 } : {}) };
  t.defending = !!g.defend;
  const foe = b.enemies[0];
  const r = kind === 'blow' ? physDamage(b, foe, t, 2) : magicDamage(b, foe, t, 100, kind);
  return (r as { amount: number }).amount;
}

describe('Ward', () => {
  it('takes the same share off blows and spells, early and late', () => {
    for (const o of [LATE, { level: 6, gear: [] }])
      for (const kind of ['blow', 'fire', 'none'] as const) {
        const b = lab(o);
        expect(hit(b, 'kael', kind, { ward: true }) / hit(b, 'kael', kind), kind).toBeCloseTo(1 - WARD_CUT, 1);
      }
  });

  it('multiplies with Defend, Storm Affinity and Stillness, and never adds up to nothing', () => {
    const b = lab();
    const share = (id: string, kind: 'blow' | Element, g: Guard) => hit(b, id, kind, g) / hit(b, id, kind);
    // Defend: half of a blow, 30% of a spell
    expect(share('kael', 'blow', { ward: true, defend: true })).toBeCloseTo(0.75 * 0.5, 2);
    expect(share('kael', 'none', { ward: true, defend: true })).toBeCloseTo(0.75 * 0.7, 2);
    // Storm Affinity (Gale Shard, here on Vex) takes 60% off lightning
    expect(hit(b, 'vex', 'bolt') / hit(b, 'vex', 'none')).toBeCloseTo(0.4, 2);
    expect(hit(b, 'vex', 'bolt', { ward: true, defend: true }) / hit(b, 'vex', 'none')).toBeCloseTo(0.4 * 0.75 * 0.7, 2);
    // the deepest pile there is: ice on Tobin with the Frost Shard (Stillness and its affinity), under Frost Ward and defending
    const bare = startBattle(party7({ ...LATE, shards: {} }), 'bounty_gallowscrow', () => 0.5, { tide: 0 });
    const tobin = b.heroes.find((h) => h.id === 'tobin')!;
    bare.heroes.find((h) => h.id === 'tobin')!.def = tobin.def;
    const pile = hit(b, 'tobin', 'ice', { frost: true, defend: true }) / hit(bare, 'tobin', 'ice');
    expect(pile).toBeCloseTo(0.4 * 0.8 * 0.6 * 0.7, 2);
    expect(pile).toBeGreaterThan(0.12);
  });

  it('Frost Ward cuts deeper, and the two never add up', () => {
    const b = lab();
    const bare = hit(b, 'kael', 'none');
    expect(hit(b, 'kael', 'none', { frost: true }) / bare).toBeCloseTo(1 - FROST_WARD_CUT, 2);
    expect(hit(b, 'kael', 'none', { frost: true, ward: true })).toBe(hit(b, 'kael', 'none', { frost: true }));
  });

  it('casting Ward under Frost Ward neither weakens nor lengthens it', () => {
    const st = party7({ ...LATE, level: 60 });
    const b = startBattle(st, 'bounty_gallowscrow', () => 0.5, { tide: 0 });
    const cast = (skill: string) => runRound(b, st, b.heroes.map((h) => (h.id === 'tobin' ? { kind: 'skill', skill, target: 0 } : { kind: 'defend' })));
    cast('frostward');
    expect(b.heroes[0].status.frostUp).toBe(3);
    cast('shield');
    expect(b.heroes[0].status).toMatchObject({ frostUp: 2, defUp: 3 });
    cast('purify');
    cast('purify');
    expect(b.heroes[0].status).toMatchObject({ frostUp: 0, defUp: 1 });
  });

  it('says what it does wherever it comes from', () => {
    const wards = Object.values(SKILLS).filter((s) => s.status === 'defUp' || ['tailwind', 'jetstream'].includes(s.id));
    expect(wards.length).toBeGreaterThanOrEqual(6);
    expect(SKILLS.frostward.desc).toContain(`${FROST_WARD_CUT * 100}%`);
    for (const s of wards) {
      expect(s.desc, s.id).toContain(`${WARD_CUT * 100}%`);
      expect(s.desc, s.id).not.toMatch(/\bDEF\b/);
    }
  });

  it('is worth its turn against late bosses without making them a walkover', () => {
    let never = 0;
    let always = 0;
    const o: Setup = { ...LATE, shards: { ...FOUR, tobin: ['shard5', 2000] } };
    for (const [t, level] of [['boss_wray', 30], ['boss_briarheart', 31], ['boss_shadow', 32], ['boss_firstkeeper', 33]] as const) {
      never += fight7(t, 60, { ...o, level, ward: 'never' }).wins;
      const r = fight7(t, 60, { ...o, level, ward: 'always' });
      always += r.wins;
      expect(r.hp, t).toBeLessThan(0.82);
      expect(r.rounds, t).toBeGreaterThanOrEqual(9);
    }
    expect(always).toBeGreaterThan(never);
  });
});
