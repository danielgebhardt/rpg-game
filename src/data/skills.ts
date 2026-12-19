/** Skills and spells. Pure data; the battle engine reads it. */

export type Element = 'none' | 'fire' | 'ice' | 'bolt' | 'holy' | 'dark';
export type Target = 'enemy' | 'enemies' | 'ally' | 'allies' | 'self' | 'deadAlly';
export type Fx = 'slash' | 'fire' | 'ice' | 'bolt' | 'holy' | 'dark' | 'heal' | 'buff' | 'poison' | 'sleep' | 'steal' | 'smoke' | 'meteor' | 'bite';

export interface Skill {
  id: string;
  name: string;
  mp: number;
  target: Target;
  /** 'phys' uses ATK vs DEF, 'magic' uses MAG vs MDEF (half DEF), 'heal' restores HP */
  kind: 'phys' | 'magic' | 'heal' | 'status' | 'special';
  power: number;
  element?: Element;
  fx: Fx;
  status?: 'poison' | 'sleep' | 'atkUp' | 'defUp' | 'cure' | 'revive';
  /** chance 0..1 that a status lands */
  chance?: number;
  hits?: number;
  desc: string;
  /** usable on the field menu (heals) */
  field?: boolean;
  /** a Shard Art: only while the Dawn Tide is at this phase, and it spends the Tide */
  tide?: 'dawn' | 'dusk';
  /** how far this skill pushes the Tide (overrides the usual push for its element) */
  push?: number;
}

export const SKILLS: Record<string, Skill> = {
  // Warrior
  power: { id: 'power', name: 'Power Strike', mp: 3, target: 'enemy', kind: 'phys', power: 1.8, fx: 'slash', desc: 'A heavy blow at one foe.' },
  cleave: { id: 'cleave', name: 'Cleave', mp: 5, target: 'enemies', kind: 'phys', power: 0.85, fx: 'slash', desc: 'Sweep across every foe.' },
  rally: { id: 'rally', name: 'Rally', mp: 6, target: 'allies', kind: 'status', power: 0, status: 'atkUp', fx: 'buff', desc: 'Raise the party\'s attack.' },
  dawnblade: { id: 'dawnblade', name: 'Dawn Blade', mp: 12, target: 'enemy', kind: 'phys', power: 2.8, element: 'holy', fx: 'holy', desc: 'A holy strike of shard-light.' },
  // Mage
  fire: { id: 'fire', name: 'Fire', mp: 3, target: 'enemy', kind: 'magic', power: 22, element: 'fire', fx: 'fire', desc: 'Burn one foe.' },
  frost: { id: 'frost', name: 'Frost', mp: 3, target: 'enemy', kind: 'magic', power: 22, element: 'ice', fx: 'ice', desc: 'Freeze one foe.' },
  spark: { id: 'spark', name: 'Spark', mp: 4, target: 'enemy', kind: 'magic', power: 26, element: 'bolt', fx: 'bolt', desc: 'Strike one foe with lightning.' },
  sleep: { id: 'sleep', name: 'Slumber', mp: 4, target: 'enemies', kind: 'status', power: 0, status: 'sleep', chance: 0.55, fx: 'sleep', desc: 'Put foes to sleep.' },
  blaze: { id: 'blaze', name: 'Blaze', mp: 9, target: 'enemies', kind: 'magic', power: 34, element: 'fire', fx: 'fire', desc: 'Fire engulfs every foe.' },
  glacier: { id: 'glacier', name: 'Glacier', mp: 9, target: 'enemies', kind: 'magic', power: 34, element: 'ice', fx: 'ice', desc: 'Ice crashes on every foe.' },
  tempest: { id: 'tempest', name: 'Tempest', mp: 11, target: 'enemies', kind: 'magic', power: 40, element: 'bolt', fx: 'bolt', desc: 'A storm hits every foe.' },
  starfall: { id: 'starfall', name: 'Starfall', mp: 20, target: 'enemies', kind: 'magic', power: 70, fx: 'meteor', desc: 'Stars rain on every foe.' },
  // Cleric
  heal: { id: 'heal', name: 'Heal', mp: 3, target: 'ally', kind: 'heal', power: 35, fx: 'heal', desc: 'Restore HP to one ally.', field: true },
  purify: { id: 'purify', name: 'Purify', mp: 2, target: 'ally', kind: 'status', power: 0, status: 'cure', fx: 'heal', desc: 'Cure poison and sleep.', field: true },
  shield: { id: 'shield', name: 'Ward', mp: 4, target: 'allies', kind: 'status', power: 0, status: 'defUp', fx: 'buff', desc: 'Raise the party\'s defence.' },
  mend: { id: 'mend', name: 'Mend', mp: 8, target: 'allies', kind: 'heal', power: 40, fx: 'heal', desc: 'Restore HP to the party.', field: true },
  raise: { id: 'raise', name: 'Raise', mp: 10, target: 'deadAlly', kind: 'status', power: 0, status: 'revive', fx: 'heal', desc: 'Revive a fallen ally.', field: true },
  smite: { id: 'smite', name: 'Smite', mp: 6, target: 'enemy', kind: 'magic', power: 40, element: 'holy', fx: 'holy', desc: 'Holy light strikes a foe.' },
  restore: { id: 'restore', name: 'Restore', mp: 12, target: 'ally', kind: 'heal', power: 140, fx: 'heal', desc: 'Restore much HP to one ally.', field: true },
  // Thief
  steal: { id: 'steal', name: 'Steal', mp: 0, target: 'enemy', kind: 'special', power: 0, fx: 'steal', desc: 'Try to steal an item.' },
  venom: { id: 'venom', name: 'Venom Edge', mp: 3, target: 'enemy', kind: 'phys', power: 1.1, status: 'poison', chance: 0.8, fx: 'poison', desc: 'A poisoned cut.' },
  smoke: { id: 'smoke', name: 'Smoke Bomb', mp: 2, target: 'self', kind: 'special', power: 0, fx: 'smoke', desc: 'Escape from any normal battle.' },
  twinfang: { id: 'twinfang', name: 'Twin Fang', mp: 6, target: 'enemy', kind: 'phys', power: 1.0, hits: 2, fx: 'slash', desc: 'Strike twice.' },
  shadow: { id: 'shadow', name: 'Shadowstep', mp: 10, target: 'enemy', kind: 'phys', power: 3.0, element: 'dark', fx: 'dark', desc: 'A deadly strike from the shadows.' },
  // Shard skills (from Shard Attunement)
  emberstrike: { id: 'emberstrike', name: 'Ember Strike', mp: 4, target: 'enemy', kind: 'phys', power: 1.6, element: 'fire', fx: 'fire', desc: 'A burning blow at one foe.' },
  sunburst: { id: 'sunburst', name: 'Sunburst', mp: 0, target: 'enemies', kind: 'magic', power: 70, element: 'fire', fx: 'meteor', tide: 'dawn', desc: 'Shard Art. Needs the Dawn: fire on every foe.' },
  galeslash: { id: 'galeslash', name: 'Gale Slash', mp: 5, target: 'enemies', kind: 'phys', power: 0.75, element: 'bolt', fx: 'bolt', desc: 'A cutting wind across every foe.' },
  tailwind: { id: 'tailwind', name: 'Tailwind', mp: 0, target: 'allies', kind: 'status', power: 0, status: 'atkUp', fx: 'buff', tide: 'dawn', desc: 'Shard Art. Needs the Dawn: raise the party\'s ATK and DEF.' },
  // Enemy-only. Targets are from the caster's side: 'enemies' means the whole party.
  bite: { id: 'bite', name: 'Bite', mp: 0, target: 'enemy', kind: 'phys', power: 1.3, fx: 'bite', desc: '' },
  spores: { id: 'spores', name: 'Spores', mp: 0, target: 'enemies', kind: 'status', power: 0, status: 'poison', chance: 0.45, fx: 'poison', desc: '' },
  lullaby: { id: 'lullaby', name: 'Lullaby', mp: 0, target: 'enemies', kind: 'status', power: 0, status: 'sleep', chance: 0.35, fx: 'sleep', desc: '' },
  ember: { id: 'ember', name: 'Ember', mp: 0, target: 'enemy', kind: 'magic', power: 18, element: 'fire', fx: 'fire', desc: '' },
  firebreath: { id: 'firebreath', name: 'Fire Breath', mp: 0, target: 'enemies', kind: 'magic', power: 30, element: 'fire', fx: 'fire', desc: '' },
  gust: { id: 'gust', name: 'Gale', mp: 0, target: 'enemies', kind: 'magic', power: 26, element: 'bolt', fx: 'bolt', desc: '' },
  chill: { id: 'chill', name: 'Chill Touch', mp: 0, target: 'enemy', kind: 'magic', power: 24, element: 'ice', fx: 'ice', desc: '' },
  darkwave: { id: 'darkwave', name: 'Dark Wave', mp: 0, target: 'enemies', kind: 'magic', power: 38, element: 'dark', fx: 'dark', desc: '' },
  tackle: { id: 'tackle', name: 'Body Slam', mp: 0, target: 'enemy', kind: 'phys', power: 1.6, fx: 'bite', desc: '' },
  quake: { id: 'quake', name: 'Tremor', mp: 0, target: 'enemies', kind: 'phys', power: 0.9, fx: 'slash', desc: '' },
  ashfall: { id: 'ashfall', name: 'Ashfall', mp: 0, target: 'enemies', kind: 'magic', power: 16, fx: 'dark', push: -45, desc: '' },
  magmaclaw: { id: 'magmaclaw', name: 'Magma Claw', mp: 0, target: 'enemy', kind: 'phys', power: 1.7, element: 'fire', fx: 'slash', desc: '' },
  brine: { id: 'brine', name: 'Brine Spray', mp: 0, target: 'enemies', kind: 'magic', power: 24, element: 'ice', fx: 'ice', desc: '' },
  shriek: { id: 'shriek', name: 'Shriek', mp: 0, target: 'enemies', kind: 'status', power: 0, status: 'sleep', chance: 0.3, fx: 'sleep', desc: '' },
  drain: { id: 'drain', name: 'Drain', mp: 0, target: 'enemy', kind: 'magic', power: 22, element: 'dark', fx: 'dark', desc: '' },
};
