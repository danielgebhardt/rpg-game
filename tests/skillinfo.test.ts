import { describe, expect, it } from 'vitest';
import { skillTide, type Unit } from '../src/game/battle';
import { SKILLS } from '../src/data/skills';
import { CLASSES } from '../src/data/classes';
import { SHARDS, TIER2 } from '../src/data/shards';
import { PAIRS } from '../src/data/bonds';
import { skillFacts, tideLean } from '../src/data/skillinfo';

/** Every skill a hero can ever use: class skills, shard skills and Dawn Arts. */
const heroSkillIds = [
  ...new Set([
    ...Object.values(CLASSES).flatMap((c) => c.learn.map(([, id]) => id)),
    ...Object.values(SHARDS).flatMap((s) => s.nodes.flatMap((n) => (n.skill ? [n.skill] : []))),
    ...Object.values(TIER2).flatMap((t) => [...t.nodes.flatMap((n) => (n.skill ? [n.skill] : [])), ...Object.values(t.deep).map((d) => d.skill)]),
    ...PAIRS.map((p) => p.art),
  ]),
];

describe('skill descriptions', () => {
  it('covers the skills heroes learn', () => {
    expect(heroSkillIds.length).toBeGreaterThan(30);
    for (const id of heroSkillIds) expect(SKILLS[id], id).toBeTruthy();
  });

  it('every hero skill has a full-sentence description of a readable length', () => {
    for (const id of heroSkillIds) {
      const d = SKILLS[id].desc;
      expect(d.length, id).toBeGreaterThan(15);
      expect(d.length, id).toBeLessThanOrEqual(110);
      expect(d, id).toMatch(/\.$/);
    }
  });

  it('art descriptions say what kind of art they are', () => {
    for (const id of heroSkillIds) {
      const s = SKILLS[id];
      if (s.pair) expect(s.desc, id).toMatch(/^Dawn Art:/);
      else if (s.tide) expect(s.desc, id).toMatch(/^Shard Art:/);
    }
  });

  it('physical descriptions quote the real power', () => {
    for (const id of heroSkillIds) {
      const s = SKILLS[id];
      if (s.kind === 'phys') expect(s.desc, id).toContain(`${s.power}x`);
      if (s.kind === 'heal') expect(s.desc, id).toContain(`${s.power} HP`);
    }
  });

  it('the Tide lean in the details matches the battle rules', () => {
    const hero = { side: 'hero' } as Unit;
    for (const id of heroSkillIds) {
      const s = SKILLS[id];
      if (s.tide) continue; // Shard and Dawn Arts reset the Tide instead
      expect(tideLean(s), id).toBe(Math.sign(skillTide(hero, s)));
    }
  });

  it('details name the target, the partner for a Dawn Art and the Tide phase', () => {
    expect(skillFacts(SKILLS.cleave)).toMatch(/^All foes\. Uses ATK\./);
    expect(skillFacts(SKILLS.fire)).toContain('Tide toward Dawn');
    expect(skillFacts(SKILLS.frost)).toContain('Tide toward Dusk');
    expect(skillFacts(SKILLS.heal)).toContain('Usable in the field');
    expect(skillFacts(SKILLS.dawnbreaker, 'kael')).toContain('With Lyra');
    expect(skillFacts(SKILLS.dawnbreaker, 'lyra')).toContain('With Kael');
    expect(skillFacts(SKILLS.dawnbreaker)).toContain('Only at Dawn; resets the Tide');
    expect(skillFacts(SKILLS.sunburst)).toContain('Only at Dawn, costs no MP');
    expect(skillFacts(SKILLS.shadow)).toContain('Half MP at Dusk');
  });
});

describe('skill table', () => {
  it('has no id written twice (a later entry would silently replace a hero skill)', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('../src/data/skills.ts', import.meta.url), 'utf8');
    const ids = [...src.matchAll(/^ {2}(\w+): \{ id:/gm)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(80);
    expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
  });
});
