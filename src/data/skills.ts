/** Skills and spells. Pure data; the battle engine reads it. */
import { SKILLS8 } from './skills8';
import { SKILLS9 } from './skills9';
import { SKILLS10 } from './skills10';

export type Element = 'none' | 'fire' | 'ice' | 'bolt' | 'holy' | 'dark';

/** The colour of a foe while an element is its weak spot (red is hot: cold hurts it). `shiftTint` reads it for `EnemyDef.shift`. */
export const WEAK_TINT: Record<Element, number> = { ice: 0xff4830, fire: 0x3a88ff, bolt: 0xb050f0, holy: 0x5a4088, dark: 0xffe070, none: 0xe0e0e0 };
/** The colour of an element itself: what a foe that has learned to resist it is wrapped in. */
export const ELEMENT_TINT: Record<Element, number> = { fire: 0xff7030, ice: 0x80d8ff, bolt: 0xffe040, holy: 0xfff8d8, dark: 0x9048e0, none: 0xa0a0a0 };
export const shiftTint = (step: { weak: Element[]; tint?: number }) => step.tint ?? WEAK_TINT[step.weak[0]];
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
  status?: 'poison' | 'sleep' | 'atkUp' | 'defUp' | 'frostUp' | 'cure' | 'revive' | 'doom';
  /** chance 0..1 that a status lands */
  chance?: number;
  hits?: number;
  desc: string;
  /** usable on the field menu (heals) */
  field?: boolean;
  /** only from the field menu, never in battle (Teleport) */
  fieldOnly?: boolean;
  /** a Shard Art: only while the Dawn Tide is at this phase, and it spends the Tide */
  tide?: 'dawn' | 'dusk';
  /** how far this skill pushes the Tide (overrides the usual push for its element) */
  push?: number;
  /** a Dawn Art: two heroes act together (both pay the MP; after the first time in a battle it takes both turns); either can start it */
  pair?: [string, string];
  /** a Dawn Art its pair's bond has strengthened (bonds.ts `artAt`): damage and healing times this */
  mul?: number;
  /** damage times this on a poisoned foe */
  vsPoison?: number;
  /** the same: what it does for the whole party besides (`heal` is a share of max HP) */
  party?: { status?: 'atkUp' | 'cure'; heal?: number };
  /** the same: the bond's rank and what it adds, in words for the details line */
  bond?: { rank: number; adds: string };
}

export const SKILLS: Record<string, Skill> = {
  // Warrior
  power: { id: 'power', name: 'Power Strike', mp: 3, target: 'enemy', kind: 'phys', power: 1.8, fx: 'slash', desc: 'A heavy blow at one foe for 1.8x a normal attack.' },
  cleave: { id: 'cleave', name: 'Cleave', mp: 5, target: 'enemies', kind: 'phys', power: 0.85, fx: 'slash', desc: 'Sweeps across every foe, 0.85x a normal attack on each.' },
  rally: { id: 'rally', name: 'Rally', mp: 6, target: 'allies', kind: 'status', power: 0, status: 'atkUp', fx: 'buff', desc: 'Raises the whole party\'s ATK by 40% for 4 rounds.' },
  dawnblade: { id: 'dawnblade', name: 'Dawn Blade', mp: 12, target: 'enemy', kind: 'phys', power: 2.8, element: 'holy', fx: 'holy', desc: 'A holy blow of shard-light at one foe for 2.8x a normal attack.' },
  // Mage
  fire: { id: 'fire', name: 'Fire', mp: 3, target: 'enemy', kind: 'magic', power: 22, element: 'fire', fx: 'fire', desc: 'Light fire magic on one foe.' },
  frost: { id: 'frost', name: 'Frost', mp: 3, target: 'enemy', kind: 'magic', power: 22, element: 'ice', fx: 'ice', desc: 'Light ice magic on one foe.' },
  spark: { id: 'spark', name: 'Spark', mp: 4, target: 'enemy', kind: 'magic', power: 26, element: 'bolt', fx: 'bolt', desc: 'Lightning on one foe, a little stronger than Fire or Frost.' },
  teleport: { id: 'teleport', name: 'Teleport', mp: 6, target: 'allies', kind: 'special', power: 0, fx: 'buff', field: true, fieldOnly: true, desc: 'Whisks the party to any town it has visited. Cast it in a town or on the world map.' },
  sleep: { id: 'sleep', name: 'Slumber', mp: 4, target: 'enemies', kind: 'status', power: 0, status: 'sleep', chance: 0.55, fx: 'sleep', desc: '55% chance to put each foe to sleep; the blow that wakes one deals 50% more. Can delay a boss\'s wind-up once.' },
  blaze: { id: 'blaze', name: 'Blaze', mp: 9, target: 'enemies', kind: 'magic', power: 34, element: 'fire', fx: 'fire', desc: 'Medium fire magic on every foe.' },
  glacier: { id: 'glacier', name: 'Glacier', mp: 9, target: 'enemies', kind: 'magic', power: 34, element: 'ice', fx: 'ice', desc: 'Medium ice magic on every foe.' },
  tempest: { id: 'tempest', name: 'Tempest', mp: 11, target: 'enemies', kind: 'magic', power: 40, element: 'bolt', fx: 'bolt', desc: 'Strong lightning on every foe.' },
  starfall: { id: 'starfall', name: 'Starfall', mp: 20, target: 'enemies', kind: 'magic', power: 70, mul: 1.35, fx: 'meteor', desc: 'The strongest magic a mage learns, on every foe. It has no element, so nothing resists it.' },
  // Cleric
  heal: { id: 'heal', name: 'Heal', mp: 3, target: 'ally', kind: 'heal', power: 35, fx: 'heal', desc: 'Restores 35 HP plus the caster\'s MAG to one ally.', field: true },
  purify: { id: 'purify', name: 'Purify', mp: 2, target: 'ally', kind: 'status', power: 0, status: 'cure', fx: 'heal', desc: 'Cures poison and doom, and wakes a sleeping ally.', field: true },
  shield: { id: 'shield', name: 'Ward', mp: 4, target: 'allies', kind: 'status', power: 0, status: 'defUp', fx: 'buff', desc: 'The whole party takes 25% less damage, from blows and magic alike, for 4 rounds.' },
  mend: { id: 'mend', name: 'Mend', mp: 8, target: 'allies', kind: 'heal', power: 40, fx: 'heal', desc: 'Restores 40 HP plus the caster\'s MAG to every ally.', field: true },
  raise: { id: 'raise', name: 'Raise', mp: 10, target: 'deadAlly', kind: 'status', power: 0, status: 'revive', fx: 'heal', desc: 'Brings a fallen ally back with 40% of their HP.', field: true },
  smite: { id: 'smite', name: 'Smite', mp: 6, target: 'enemy', kind: 'magic', power: 40, element: 'holy', push: 18, fx: 'holy', desc: 'Holy magic on one foe, much stronger than Fire. It pulls the Tide a long way toward the Dawn.' },
  restore: { id: 'restore', name: 'Restore', mp: 12, target: 'ally', kind: 'heal', power: 260, fx: 'heal', desc: 'Restores 260 HP plus the caster\'s MAG to one ally.', field: true },
  // Thief
  steal: { id: 'steal', name: 'Steal', mp: 0, target: 'enemy', kind: 'special', power: 0, fx: 'steal', desc: 'A light cut for 0.7x a normal attack, and a 55% chance to take what the foe carries.' },
  venom: { id: 'venom', name: 'Venom Edge', mp: 3, target: 'enemy', kind: 'phys', power: 1.1, status: 'poison', chance: 0.8, fx: 'poison', desc: 'A cut for 1.1x a normal attack, 80% chance to poison. A boss shakes the poison off after 3 rounds.' },
  smoke: { id: 'smoke', name: 'Smoke Bomb', mp: 2, target: 'self', kind: 'special', power: 0, fx: 'smoke', desc: 'The party escapes from any battle except a boss.' },
  twinfang: { id: 'twinfang', name: 'Twin Fang', mp: 6, target: 'enemy', kind: 'phys', power: 1.0, hits: 2, vsPoison: 1.5, fx: 'slash', desc: 'Strikes one foe twice, 1x a normal attack each. Half as strong again on a poisoned foe.' },
  shadow: { id: 'shadow', name: 'Shadowstep', mp: 10, target: 'enemy', kind: 'phys', power: 3.0, element: 'dark', fx: 'dark', desc: 'A dark strike from the shadows at one foe for 3x a normal attack.' },
  // Shard skills (from Shard Attunement)
  emberstrike: { id: 'emberstrike', name: 'Ember Strike', mp: 4, target: 'enemy', kind: 'phys', power: 1.6, element: 'fire', fx: 'fire', desc: 'A burning blow at one foe for 1.6x a normal attack.' },
  sunburst: { id: 'sunburst', name: 'Sunburst', mp: 0, target: 'enemies', kind: 'magic', power: 70, mul: 1.1, element: 'fire', fx: 'meteor', tide: 'dawn', desc: 'Shard Art: huge fire magic on every foe.' },
  galeslash: { id: 'galeslash', name: 'Gale Slash', mp: 5, target: 'enemies', kind: 'phys', power: 0.75, element: 'bolt', fx: 'bolt', desc: 'A cutting wind across every foe, 0.75x a normal attack on each.' },
  tailwind: { id: 'tailwind', name: 'Tailwind', mp: 0, target: 'allies', kind: 'status', power: 0, status: 'atkUp', fx: 'buff', tide: 'dawn', desc: 'Shard Art: for 4 rounds the party has 40% more ATK and takes 25% less damage.' },
  // Shard skills: the Dusk Shard
  siphon: { id: 'siphon', name: 'Soul Siphon', mp: 6, target: 'enemy', kind: 'phys', power: 1.5, element: 'dark', fx: 'dark', desc: 'A shadow cut at one foe for 1.5x a normal attack. Heals the user a third of the damage.' },
  eclipse: { id: 'eclipse', name: 'Eclipse', mp: 0, target: 'enemies', kind: 'magic', power: 95, mul: 1.3, element: 'dark', fx: 'dark', tide: 'dusk', desc: 'Shard Art: darkness swallows every foe for massive magic damage.' },
  // Shard Resonance: the shard skill each hero draws out (the originals above stay with their first holders)
  flamelance: { id: 'flamelance', name: 'Flame Lance', mp: 6, target: 'enemy', kind: 'magic', power: 40, element: 'fire', fx: 'fire', desc: 'A spear of fire magic at one foe, as strong as Smite.' },
  cauterize: { id: 'cauterize', name: 'Cauterize', mp: 5, target: 'ally', kind: 'heal', power: 60, status: 'cure', fx: 'heal', desc: 'Restores 60 HP plus MAG to one ally and cures poison.', field: true },
  cinderfang: { id: 'cinderfang', name: 'Cinder Fang', mp: 5, target: 'enemy', kind: 'phys', power: 0.85, hits: 2, element: 'fire', fx: 'fire', desc: 'Two fast fire stabs at one foe, 0.85x a normal attack each.' },
  crosswind: { id: 'crosswind', name: 'Crosswind', mp: 5, target: 'enemy', kind: 'phys', power: 0.85, hits: 2, element: 'bolt', fx: 'bolt', desc: 'Two lightning cuts at one foe, 0.85x a normal attack each.' },
  chainspark: { id: 'chainspark', name: 'Chain Spark', mp: 7, target: 'enemies', kind: 'magic', power: 30, element: 'bolt', fx: 'bolt', desc: 'Lightning leaps across every foe.' },
  zephyr: { id: 'zephyr', name: 'Zephyr', mp: 6, target: 'allies', kind: 'heal', power: 25, status: 'cure', fx: 'heal', desc: 'A breeze restores 25 HP plus MAG to every ally and cures their poison.', field: true },
  blackblade: { id: 'blackblade', name: 'Black Blade', mp: 6, target: 'enemy', kind: 'phys', power: 2.0, element: 'dark', fx: 'dark', desc: 'A heavy shadow blow at one foe for 2x a normal attack.' },
  nightbolt: { id: 'nightbolt', name: 'Night Bolt', mp: 6, target: 'enemy', kind: 'magic', power: 40, element: 'dark', fx: 'dark', desc: 'Dark magic on one foe. Like every dark skill, it is stronger and cheaper at Dusk.' },
  lifetap: { id: 'lifetap', name: 'Lifetap', mp: 7, target: 'enemy', kind: 'magic', power: 28, element: 'dark', fx: 'dark', desc: 'Dark magic on one foe. The ally lowest on HP is healed by the damage dealt.' },
  // Dawn Arts: unlocked by campfire Bonds; both heroes act and pay the MP
  dawnbreaker: { id: 'dawnbreaker', name: 'Dawnbreaker', mp: 8, target: 'enemies', kind: 'magic', power: 110, element: 'fire', fx: 'meteor', tide: 'dawn', pair: ['kael', 'lyra'], desc: 'Dawn Art: a blade of sunfire. Very strong fire magic on every foe.' },
  aegis: { id: 'aegis', name: 'Aegis Oath', mp: 8, target: 'allies', kind: 'heal', power: 150, status: 'defUp', fx: 'heal', tide: 'dawn', pair: ['kael', 'tobin'], desc: 'Dawn Art: heals every ally 150 HP plus MAG and cuts damage taken by 25% for 4 rounds.' },
  crossfang: { id: 'crossfang', name: 'Crossfang', mp: 6, target: 'enemy', kind: 'phys', power: 1.4, hits: 4, fx: 'slash', tide: 'dawn', pair: ['kael', 'vex'], desc: 'Dawn Art: four blows from two sides at one foe, 1.4x a normal attack each.' },
  radiance: { id: 'radiance', name: 'Radiance', mp: 8, target: 'enemies', kind: 'magic', power: 100, element: 'holy', fx: 'holy', tide: 'dawn', pair: ['lyra', 'tobin'], desc: 'Dawn Art: holy light floods the field. Very strong holy magic on every foe.' },
  wildfire: { id: 'wildfire', name: 'Wildfire', mp: 7, target: 'enemies', kind: 'magic', power: 75, element: 'fire', fx: 'fire', status: 'poison', chance: 0.7, tide: 'dawn', pair: ['lyra', 'vex'], desc: 'Dawn Art: burning smoke. Strong fire magic on every foe, 70% chance to poison each.' },
  secondchance: { id: 'secondchance', name: 'Second Chance', mp: 10, target: 'allies', kind: 'heal', power: 120, fx: 'heal', tide: 'dawn', pair: ['tobin', 'vex'], desc: 'Dawn Art: brings back every fallen ally, then heals the whole party 120 HP plus MAG.' },
  // chapter 6 shards: the Frost Shard and the Tide Shard
  rimecut: { id: 'rimecut', name: 'Rime Cut', mp: 5, target: 'enemy', kind: 'phys', power: 1.7, element: 'ice', fx: 'ice', desc: 'A freezing blow at one foe for 1.7x a normal attack.' },
  whiteout: { id: 'whiteout', name: 'Whiteout', mp: 0, target: 'enemies', kind: 'magic', power: 80, mul: 1.3, element: 'ice', fx: 'ice', tide: 'dawn', desc: 'Shard Art: a blizzard of ice magic on every foe.' },
  moonpull: { id: 'moonpull', name: 'Moon Pull', mp: 6, target: 'enemy', kind: 'magic', power: 44, element: 'holy', fx: 'holy', desc: 'Bright water drags at one foe: holy magic a little stronger than Smite.' },
  springtide: { id: 'springtide', name: 'Springtide', mp: 0, target: 'allies', kind: 'heal', power: 170, fx: 'heal', tide: 'dawn', desc: 'Shard Art: a great wave restores 170 HP plus MAG to every ally.' },
  // resonance: the Frost and Tide Shards on the other heroes
  hailstorm: { id: 'hailstorm', name: 'Hailstorm', mp: 9, target: 'enemies', kind: 'magic', power: 38, element: 'ice', fx: 'ice', desc: 'Hail batters every foe, a little harder than Glacier.' },
  frostward: { id: 'frostward', name: 'Frost Ward', mp: 7, target: 'allies', kind: 'status', power: 0, status: 'frostUp', fx: 'buff', desc: 'A shell of ice: every ally takes 40% less damage for 4 rounds. Doesn\'t add to Ward.' },
  icicles: { id: 'icicles', name: 'Icicle Knives', mp: 6, target: 'enemy', kind: 'phys', power: 0.6, hits: 3, element: 'ice', fx: 'ice', desc: 'Three thrown ice knives at one foe, 0.6x a normal attack each.' },
  breakwater: { id: 'breakwater', name: 'Breakwater', mp: 5, target: 'enemy', kind: 'phys', power: 1.6, element: 'holy', fx: 'holy', desc: 'A crashing holy blow at one foe for 1.6x a normal attack.' },
  rainfall: { id: 'rainfall', name: 'Rainfall', mp: 8, target: 'ally', kind: 'heal', power: 110, status: 'cure', fx: 'heal', desc: 'Restores 110 HP plus MAG to one ally and cures poison.', field: true },
  riptide: { id: 'riptide', name: 'Riptide', mp: 6, target: 'enemy', kind: 'phys', power: 0.9, hits: 2, element: 'holy', fx: 'holy', desc: 'Two quick holy cuts at one foe, 0.9x a normal attack each.' },
  // chapter 7, tier 2 of the shard boards: a second skill per hero and shard (node 9) and the greater Shard Arts (node 11)
  pyrecleave: { id: 'pyrecleave', name: 'Pyre Cleave', mp: 9, target: 'enemies', kind: 'phys', power: 1.15, element: 'fire', fx: 'fire', desc: 'A sweep of fire across every foe, 1.15x a normal attack on each.' },
  sunlance: { id: 'sunlance', name: 'Sun Lance', mp: 12, target: 'enemy', kind: 'magic', power: 95, element: 'fire', fx: 'fire', desc: 'A lance of white fire: very strong fire magic on 1 foe.' },
  hearthhymn: { id: 'hearthhymn', name: 'Hearth Hymn', mp: 13, target: 'allies', kind: 'heal', power: 85, status: 'cure', fx: 'heal', desc: 'Restores 85 HP plus MAG to every ally and cures them.', field: true },
  flashfire: { id: 'flashfire', name: 'Flashfire', mp: 10, target: 'enemy', kind: 'phys', power: 0.85, hits: 3, element: 'fire', fx: 'fire', desc: 'Three burning cuts at one foe, 0.85x a normal attack each.' },
  thunderfall: { id: 'thunderfall', name: 'Thunderfall', mp: 10, target: 'enemy', kind: 'phys', power: 2.6, element: 'bolt', fx: 'bolt', desc: 'A leaping lightning blow at one foe for 2.6x a normal attack.' },
  stormcrown: { id: 'stormcrown', name: 'Storm Crown', mp: 15, target: 'enemies', kind: 'magic', power: 66, element: 'bolt', fx: 'bolt', desc: 'Lightning far stronger than Tempest (66 against 40) on every foe.' },
  galehymn: { id: 'galehymn', name: 'Gale Hymn', mp: 11, target: 'allies', kind: 'heal', power: 45, status: 'defUp', fx: 'heal', desc: 'Restores 45 HP plus MAG to every ally, who take 25% less damage for 4 rounds.' },
  thousandcuts: { id: 'thousandcuts', name: 'Thousand Cuts', mp: 11, target: 'enemy', kind: 'phys', power: 0.65, hits: 4, element: 'bolt', fx: 'bolt', desc: 'Four lightning cuts at one foe, 0.65x a normal attack each. Good against shells.' },
  nightreaver: { id: 'nightreaver', name: 'Night Reaver', mp: 12, target: 'enemy', kind: 'phys', power: 2.4, element: 'dark', fx: 'dark', desc: 'A shadow blow at one foe for 2.4x a normal attack. Heals the user a third of the damage.' },
  blackstar: { id: 'blackstar', name: 'Black Star', mp: 15, target: 'enemies', kind: 'magic', power: 66, element: 'dark', fx: 'dark', desc: 'A dead star falls: dark magic of power 66 on every foe.' },
  souldraw: { id: 'souldraw', name: 'Soul Draw', mp: 11, target: 'enemy', kind: 'magic', power: 65, element: 'dark', fx: 'dark', desc: 'Strong dark magic (65) on one foe. The ally lowest on HP is healed by the damage dealt.' },
  shadowdance: { id: 'shadowdance', name: 'Shadow Dance', mp: 12, target: 'enemy', kind: 'phys', power: 0.9, hits: 3, element: 'dark', fx: 'dark', desc: 'Three strikes from the shadows at one foe, 0.9x a normal attack each.' },
  glacierbreak: { id: 'glacierbreak', name: 'Glacier Break', mp: 10, target: 'enemy', kind: 'phys', power: 2.6, element: 'ice', fx: 'ice', desc: 'A blow like a falling glacier at one foe for 2.6x a normal attack.' },
  absolutezero: { id: 'absolutezero', name: 'Absolute Zero', mp: 12, target: 'enemy', kind: 'magic', power: 95, element: 'ice', fx: 'ice', desc: 'The cold between stars: very strong ice magic on 1 foe.' },
  wintermercy: { id: 'wintermercy', name: 'Winter Mercy', mp: 11, target: 'ally', kind: 'heal', power: 220, status: 'defUp', fx: 'heal', desc: 'Restores 220 HP plus MAG to one ally, who takes 25% less damage for 4 rounds.' },
  shardrain: { id: 'shardrain', name: 'Shard Rain', mp: 9, target: 'enemies', kind: 'phys', power: 1.05, element: 'ice', fx: 'ice', desc: 'A rain of ice knives on every foe, 1.05x a normal attack on each.' },
  tidebreaker: { id: 'tidebreaker', name: 'Tidebreaker', mp: 10, target: 'enemy', kind: 'phys', power: 2.5, element: 'holy', fx: 'holy', desc: 'A wave of light behind one blow: 2.5x a normal attack on one foe.' },
  moonflood: { id: 'moonflood', name: 'Moon Flood', mp: 15, target: 'enemies', kind: 'magic', power: 62, element: 'holy', fx: 'holy', desc: 'Bright water sweeps the field: holy magic of power 62 on every foe.' },
  highspring: { id: 'highspring', name: 'High Spring', mp: 16, target: 'allies', kind: 'heal', power: 125, status: 'cure', fx: 'heal', desc: 'Restores 125 HP plus MAG to every ally and cures them.', field: true },
  crossrip: { id: 'crossrip', name: 'Cross Rip', mp: 10, target: 'enemy', kind: 'phys', power: 1.3, hits: 2, element: 'holy', fx: 'holy', desc: 'Two heavy holy cuts at one foe, 1.3x a normal attack each.' },
  daybreak: { id: 'daybreak', name: 'Daybreak', mp: 0, target: 'enemies', kind: 'magic', power: 120, mul: 1.25, element: 'fire', fx: 'meteor', tide: 'dawn', desc: 'Shard Art: the sun itself. Sunburst grown from 70 to 120 power, on every foe.' },
  jetstream: { id: 'jetstream', name: 'Jetstream', mp: 0, target: 'allies', kind: 'heal', power: 60, status: 'atkUp', fx: 'buff', tide: 'dawn', desc: 'Shard Art: Tailwind (4 rounds of ATK +40%, damage taken -25%) that also restores 60 HP plus MAG.' },
  totality: { id: 'totality', name: 'Totality', mp: 0, target: 'enemies', kind: 'magic', power: 150, mul: 1.25, element: 'dark', fx: 'dark', tide: 'dusk', desc: 'Shard Art: the whole sky goes out. Eclipse grown from 95 to 150 power, on every foe.' },
  whitesilence: { id: 'whitesilence', name: 'White Silence', mp: 0, target: 'enemies', kind: 'magic', power: 130, mul: 1.25, element: 'ice', fx: 'ice', tide: 'dawn', desc: 'Shard Art: Whiteout grown from 80 to 130 power, on every foe.' },
  moontide: { id: 'moontide', name: 'Moontide', mp: 0, target: 'allies', kind: 'heal', power: 280, status: 'cure', fx: 'heal', tide: 'dawn', desc: 'Shard Art: Springtide grown from 170 to 280 HP plus MAG for every ally, and it cures them.' },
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
  // wind-up attacks (EnemyDef.charge): announced a turn ahead, so Defend halves them
  duskcleave: { id: 'duskcleave', name: 'Dusk Cleave', mp: 0, target: 'enemies', kind: 'phys', power: 1.7, element: 'dark', fx: 'dark', desc: '' },
  glassstorm: { id: 'glassstorm', name: 'Glass Storm', mp: 0, target: 'enemies', kind: 'phys', power: 1.6, fx: 'slash', desc: '' },
  moonfall: { id: 'moonfall', name: 'Moonfall', mp: 0, target: 'enemies', kind: 'phys', power: 2.2, element: 'ice', fx: 'ice', desc: '' },
  undertow: { id: 'undertow', name: 'Undertow', mp: 0, target: 'enemies', kind: 'phys', power: 2.0, element: 'ice', fx: 'ice', desc: '' },
  uproot: { id: 'uproot', name: 'Uproot', mp: 0, target: 'enemies', kind: 'phys', power: 1.5, fx: 'slash', desc: '' },
  pounce: { id: 'pounce', name: 'Death Leap', mp: 0, target: 'enemy', kind: 'phys', power: 2.8, fx: 'bite', desc: '' },
  knell: { id: 'knell', name: 'Death Knell', mp: 0, target: 'enemies', kind: 'magic', power: 50, element: 'dark', fx: 'dark', desc: '' },
  avalanche: { id: 'avalanche', name: 'Avalanche', mp: 0, target: 'enemies', kind: 'phys', power: 1.8, element: 'ice', fx: 'ice', desc: '' },
  gravefrost: { id: 'gravefrost', name: 'Grave Frost', mp: 0, target: 'enemies', kind: 'magic', power: 46, element: 'ice', fx: 'ice', desc: '' },
  maelstrom: { id: 'maelstrom', name: 'Maelstrom', mp: 0, target: 'enemies', kind: 'phys', power: 1.8, fx: 'ice', desc: '' },
  broadside: { id: 'broadside', name: 'Broadside', mp: 0, target: 'enemies', kind: 'phys', power: 1.7, element: 'fire', fx: 'fire', desc: '' },
  clawcrush: { id: 'clawcrush', name: 'Claw Crush', mp: 0, target: 'enemy', kind: 'phys', power: 2.6, fx: 'bite', desc: '' },
  // chapter 7: the Kiln Isle, Slagdeep, the Mirror Caverns and the Dawnforge
  slagspit: { id: 'slagspit', name: 'Slag Spit', mp: 0, target: 'enemy', kind: 'magic', power: 40, element: 'fire', fx: 'fire', desc: '' },
  kilnblast: { id: 'kilnblast', name: 'Kiln Blast', mp: 0, target: 'enemies', kind: 'magic', power: 44, element: 'fire', fx: 'fire', desc: '' },
  glassdarts: { id: 'glassdarts', name: 'Glass Darts', mp: 0, target: 'enemies', kind: 'phys', power: 0.7, fx: 'slash', desc: '' },
  glasscut: { id: 'glasscut', name: 'Glass Cut', mp: 0, target: 'enemy', kind: 'phys', power: 1.4, fx: 'slash', desc: '' },
  dazzle: { id: 'dazzle', name: 'Dazzle', mp: 0, target: 'enemies', kind: 'status', power: 0, status: 'sleep', chance: 0.3, fx: 'sleep', desc: '' },
  sparkstorm: { id: 'sparkstorm', name: 'Spark Storm', mp: 0, target: 'enemies', kind: 'magic', power: 40, element: 'bolt', fx: 'bolt', desc: '' },
  prismray: { id: 'prismray', name: 'Prism Ray', mp: 0, target: 'enemy', kind: 'magic', power: 58, element: 'holy', fx: 'holy', desc: '' },
  dirge: { id: 'dirge', name: 'Dirge', mp: 0, target: 'enemy', kind: 'status', power: 0, status: 'doom', chance: 0.9, fx: 'dark', desc: '' },
  requiem: { id: 'requiem', name: 'Requiem', mp: 0, target: 'enemies', kind: 'status', power: 0, status: 'doom', chance: 0.6, fx: 'dark', desc: '' },
  coldhands: { id: 'coldhands', name: 'Cold Hands', mp: 0, target: 'enemies', kind: 'magic', power: 36, element: 'dark', fx: 'dark', desc: '' },
  pistol: { id: 'pistol', name: 'Flintlock', mp: 0, target: 'enemy', kind: 'phys', power: 1.6, fx: 'meteor', desc: '' },
  oathcut: { id: 'oathcut', name: 'Knight\'s Cut', mp: 0, target: 'enemy', kind: 'phys', power: 1.4, fx: 'slash', desc: '' },
  // chapter 7 wind-ups
  slagflood: { id: 'slagflood', name: 'Slag Flood', mp: 0, target: 'enemies', kind: 'magic', power: 150, element: 'fire', fx: 'meteor', desc: '' },
  wildspark: { id: 'wildspark', name: 'Falling Star', mp: 0, target: 'enemies', kind: 'magic', power: 105, fx: 'meteor', desc: '' },
  shatterstorm: { id: 'shatterstorm', name: 'Shatterstorm', mp: 0, target: 'enemies', kind: 'phys', power: 2.2, fx: 'meteor', desc: '' },
  volley: { id: 'volley', name: 'Fire at Will', mp: 0, target: 'enemies', kind: 'phys', power: 1.5, fx: 'meteor', desc: '' },
  lastoath: { id: 'lastoath', name: 'Last Oath', mp: 0, target: 'enemy', kind: 'phys', power: 2.4, fx: 'slash', desc: '' },
  drain: { id: 'drain', name: 'Drain', mp: 0, target: 'enemy', kind: 'magic', power: 22, element: 'dark', fx: 'dark', desc: '' },
  // chapter 8's monsters and bosses
  ...SKILLS8,
  ...SKILLS9,
  ...SKILLS10,
};
