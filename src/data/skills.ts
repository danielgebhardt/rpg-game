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
  /** a Dawn Art: two heroes act together (both spend their turn and pay the MP); either can start it */
  pair?: [string, string];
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
  // Shard skills: the Dusk Shard
  siphon: { id: 'siphon', name: 'Soul Siphon', mp: 6, target: 'enemy', kind: 'phys', power: 1.5, element: 'dark', fx: 'dark', desc: 'A shadow cut that drinks the foe\'s life.' },
  eclipse: { id: 'eclipse', name: 'Eclipse', mp: 0, target: 'enemies', kind: 'magic', power: 95, element: 'dark', fx: 'dark', tide: 'dusk', desc: 'Shard Art. Needs the Dusk: darkness swallows every foe.' },
  // Dawn Arts: unlocked by campfire Bonds; both heroes act and pay the MP
  dawnbreaker: { id: 'dawnbreaker', name: 'Dawnbreaker', mp: 8, target: 'enemies', kind: 'magic', power: 110, element: 'fire', fx: 'meteor', tide: 'dawn', pair: ['kael', 'lyra'], desc: 'Dawn Art (Kael + Lyra): a blade of sunfire across every foe.' },
  aegis: { id: 'aegis', name: 'Aegis Oath', mp: 8, target: 'allies', kind: 'heal', power: 150, status: 'defUp', fx: 'heal', tide: 'dawn', pair: ['kael', 'tobin'], desc: 'Dawn Art (Kael + Tobin): heal and shield the whole party.' },
  crossfang: { id: 'crossfang', name: 'Crossfang', mp: 6, target: 'enemy', kind: 'phys', power: 1.4, hits: 4, fx: 'slash', tide: 'dawn', pair: ['kael', 'vex'], desc: 'Dawn Art (Kael + Vex): four blows from two sides at one foe.' },
  radiance: { id: 'radiance', name: 'Radiance', mp: 8, target: 'enemies', kind: 'magic', power: 100, element: 'holy', fx: 'holy', tide: 'dawn', pair: ['lyra', 'tobin'], desc: 'Dawn Art (Lyra + Tobin): holy light floods every foe.' },
  wildfire: { id: 'wildfire', name: 'Wildfire', mp: 7, target: 'enemies', kind: 'magic', power: 75, element: 'fire', fx: 'fire', status: 'poison', chance: 0.7, tide: 'dawn', pair: ['lyra', 'vex'], desc: 'Dawn Art (Lyra + Vex): burning smoke that poisons every foe.' },
  secondchance: { id: 'secondchance', name: 'Second Chance', mp: 10, target: 'allies', kind: 'heal', power: 120, fx: 'heal', tide: 'dawn', pair: ['tobin', 'vex'], desc: 'Dawn Art (Tobin + Vex): raise the fallen and heal the party.' },
  // chapter 6 shards: the Frost Shard and the Tide Shard
  rimecut: { id: 'rimecut', name: 'Rime Cut', mp: 5, target: 'enemy', kind: 'phys', power: 1.7, element: 'ice', fx: 'ice', desc: 'A freezing blow at one foe.' },
  whiteout: { id: 'whiteout', name: 'Whiteout', mp: 0, target: 'enemies', kind: 'magic', power: 80, element: 'ice', fx: 'ice', tide: 'dawn', desc: 'Shard Art. Needs the Dawn: a blizzard on every foe.' },
  undertow: { id: 'undertow', name: 'Undertow', mp: 6, target: 'enemy', kind: 'magic', power: 52, element: 'holy', fx: 'holy', desc: 'A pull of bright water at one foe.' },
  springtide: { id: 'springtide', name: 'Springtide', mp: 0, target: 'allies', kind: 'heal', power: 170, fx: 'heal', tide: 'dawn', desc: 'Shard Art. Needs the Dawn: a great wave heals the party.' },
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
  venombite: { id: 'venombite', name: 'Venom Bite', mp: 0, target: 'enemy', kind: 'phys', power: 1.2, status: 'poison', chance: 0.6, fx: 'poison', desc: '' },
  rockfall: { id: 'rockfall', name: 'Rockfall', mp: 0, target: 'enemies', kind: 'phys', power: 1.0, fx: 'slash', desc: '' },
  gloom: { id: 'gloom', name: 'Gloom', mp: 0, target: 'enemies', kind: 'magic', power: 20, element: 'dark', fx: 'dark', push: -30, desc: '' },
  stare: { id: 'stare', name: 'Dread Gaze', mp: 0, target: 'enemies', kind: 'status', power: 0, status: 'sleep', chance: 0.35, fx: 'sleep', desc: '' },
  cutlass: { id: 'cutlass', name: 'Cutlass Flurry', mp: 0, target: 'enemy', kind: 'phys', power: 0.8, hits: 2, fx: 'slash', desc: '' },
  hex: { id: 'hex', name: 'Hex Bolt', mp: 0, target: 'enemy', kind: 'magic', power: 30, element: 'dark', fx: 'dark', desc: '' },
  duskblade: { id: 'duskblade', name: 'Dusk Blade', mp: 0, target: 'enemy', kind: 'phys', power: 1.8, element: 'dark', fx: 'dark', desc: '' },
  nightfall: { id: 'nightfall', name: 'Nightfall', mp: 0, target: 'enemies', kind: 'magic', power: 140, element: 'dark', fx: 'dark', push: -60, desc: '' },
  crystalbeam: { id: 'crystalbeam', name: 'Prism Beam', mp: 0, target: 'enemies', kind: 'magic', power: 42, element: 'holy', fx: 'holy', desc: '' },
  blizzard: { id: 'blizzard', name: 'Blizzard', mp: 0, target: 'enemies', kind: 'magic', power: 36, element: 'ice', fx: 'ice', desc: '' },
  frostbite: { id: 'frostbite', name: 'Frostbite', mp: 0, target: 'enemy', kind: 'phys', power: 1.4, element: 'ice', fx: 'bite', desc: '' },
  tidecrash: { id: 'tidecrash', name: 'Tide Crash', mp: 0, target: 'enemies', kind: 'phys', power: 0.95, fx: 'ice', desc: '' },
  inkcloud: { id: 'inkcloud', name: 'Ink Cloud', mp: 0, target: 'enemies', kind: 'magic', power: 18, element: 'dark', fx: 'dark', push: -25, desc: '' },
  drain: { id: 'drain', name: 'Drain', mp: 0, target: 'enemy', kind: 'magic', power: 22, element: 'dark', fx: 'dark', desc: '' },
};
