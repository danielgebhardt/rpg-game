/** Plain-words details for a skill, shown under its description in battle and in the field Skills menu. */
import { CLASSES } from './classes';
import type { Skill } from './skills';

const TARGET: Record<Skill['target'], string> = {
  enemy: 'One foe',
  enemies: 'All foes',
  ally: 'One ally',
  allies: 'Whole party',
  self: 'Self',
  deadAlly: 'A fallen ally',
};

const ELEMENT: Record<string, string> = { fire: 'Fire', ice: 'Ice', bolt: 'Lightning', holy: 'Holy', dark: 'Dark' };

/**
 * Which way a hero's skill leans the Dawn Tide: 1 toward Dawn, -1 toward Dusk, 0 not at all.
 * Mirrors the hero side of `skillTide` in battle.ts (checked by tests/skillinfo.test.ts).
 */
export function tideLean(sk: Skill): -1 | 0 | 1 {
  if (sk.push !== undefined) return sk.push > 0 ? 1 : sk.push < 0 ? -1 : 0;
  if (sk.element === 'fire' || sk.element === 'holy' || sk.kind === 'heal') return 1;
  if (sk.element === 'ice' || sk.element === 'dark') return -1;
  if (sk.kind === 'status' && sk.status !== 'poison' && sk.status !== 'sleep') return 1;
  return 0;
}

/** The facts line: who it hits, what it scales with, its element, and what it does to the Tide. */
export function skillFacts(sk: Skill, heroId?: string): string {
  const parts = sk.bond ? [`Bond ${sk.bond.rank}: ${sk.bond.adds}`, TARGET[sk.target]] : [TARGET[sk.target]];
  if (sk.kind === 'phys') parts.push(sk.hits ? `${sk.hits} hits, uses ATK` : 'Uses ATK');
  else if (sk.kind === 'magic') parts.push(sk.tide && !sk.pair ? 'Magic, uses MAG or ATK, whichever is higher' : 'Magic, uses MAG');
  else if (sk.kind === 'heal') parts.push('Heals more with MAG');
  if (sk.element && ELEMENT[sk.element]) parts.push(ELEMENT[sk.element]);
  if (sk.pair) {
    const partner = sk.pair.find((p) => p !== heroId) ?? sk.pair[1];
    const names = heroId ? CLASSES[partner].hero : sk.pair.map((p) => CLASSES[p].hero).join(' + ');
    parts.push(`${heroId ? 'With ' : ''}${names}: both pay ${sk.mp} MP. After the first time in a battle it takes both turns`);
  }
  if (sk.tide) parts.push(`Only at ${sk.tide === 'dawn' ? 'Dawn' : 'Dusk'}${sk.mp ? '' : ', costs no MP'}; resets the Tide`);
  else {
    const lean = tideLean(sk);
    if (lean) parts.push(`Tide ${Math.abs(sk.push ?? 0) >= 18 ? 'far ' : ''}toward ${lean > 0 ? 'Dawn' : 'Dusk'}`);
  }
  if (sk.element === 'dark' && !sk.tide) parts.push('Half MP at Dusk');
  if (sk.fieldOnly) parts.push('Field menu only, not in battle');
  else if (sk.field) parts.push('Usable in the field');
  return parts.join('. ') + '.';
}

/** Description then facts, as one paragraph-per-line string for a help window. */
export function skillHelp(sk: Skill, heroId?: string): string {
  return `${sk.desc}\n${skillFacts(sk, heroId)}`;
}
