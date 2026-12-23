/** Monsters, bosses and the groups (troops) they appear in. */
import type { Mech } from '../game/bossmech';
import type { Element } from './skills';
import { ENEMIES4, TROOPS4 } from './enemies4';
import { ENEMIES5, TROOPS5 } from './enemies5';
import { ENEMIES6, TROOPS6 } from './enemies6';
import { ENEMIES8, TROOPS8 } from './enemies8';
import { ENEMIES9, TROOPS9 } from './enemies9';
import { ENEMIES10, TROOPS10 } from './enemies10';
import { ENEMIES7, TROOPS7 } from './enemies7';

export interface EnemyDef {
  id: string;
  name: string;
  art: string;
  tint?: number;
  hp: number;
  atk: number;
  def: number;
  mag: number;
  spd: number;
  xp: number;
  gold: number;
  weak?: Element[];
  resist?: Element[];
  /** skill ids with weights; 'attack' is a plain hit. A boss never picks the same one twice running, so give it three or more */
  moves: [string, number][];
  drop?: [string, number];
  steal?: string;
  boss?: boolean;
  /** how far each of its actions pushes the Dawn Tide (negative = toward Dusk); default by move */
  tide?: number;
  /** a wind-up attack: every `every` rounds it spends its turn gathering (with `text`), then unleashes `skill` */
  charge?: Charge;
  /** boss phases, in order: when HP falls to `below` of max, the boss changes (moves, weak spots, a shove of the Tide) */
  phases?: BossPhase[];
  /** a rule of its own (a ward, learning elements, regrowth, a barrier), see src/game/bossmech.ts */
  mech?: Mech;
  /** calls helpers to its side (they wait, unseen, in the troop until then) */
  summon?: Summon;
  /** a glass shell that softens every blow until enough hits land */
  shell?: Shell;
  /** a stance that turns one kind of attack back on whoever uses it, announced a round ahead */
  stance?: Stance;
  /** its weak spot moves every `every` rounds */
  shift?: Shift;
  /** half of a pair: gets back up `after` rounds after falling while the other half still stands */
  twin?: { after: number; text: string };
  /** drawn at double size in battle, filling the party's side of the sky (the last boss) */
  giant?: boolean;
  /** runs away (the hunt can be tried again) once this many rounds have passed */
  flee?: { after: number; warn: string; text: string };
}

export interface Summon {
  id: string;
  /** how many it can have at its side */
  n: number;
  /** every this many rounds it brings back everyone missing */
  every: number;
  text: string;
}

export interface Shell {
  /** hits it takes to break (a hit on a weak spot counts twice) */
  hits: number;
  /** rounds after breaking until it grows back */
  every: number;
  /** said when it grows back */
  text: string;
  /** said when it breaks: the foe loses its next turn and takes 40% more damage meanwhile */
  broken: string;
}

export interface Stance {
  /** 'blades' answers weapon blows with a counter, 'mirror' throws spells back; 'both' swaps between the two */
  kind: 'blades' | 'mirror' | 'both';
  every: number;
  /** already held as the fight begins (ordinary foes: one that All out can't simply flatten) */
  first?: boolean;
  /** said a round ahead, for the blades stance and for the mirror stance */
  blades?: string;
  mirror?: string;
}

export interface Shift {
  every: number;
  /** the foe takes the colour of the first weak element (`WEAK_TINT` in skills.ts) so the change can be seen; `tint` overrides it.
   * `moves` are its attacks for that step, until a phase brings its own */
  cycle: { weak: Element[]; resist: Element[]; text: string; tint?: number; moves?: [string, number][] }[];
}

export interface Charge {
  skill: string;
  every: number;
  /** said when it starts gathering, so the party can Defend */
  text: string;
  /** a hit of this element while it gathers breaks the wind-up */
  cancel?: { element: Element; text: string };
}

export interface BossPhase {
  /** fraction of max HP at or under which this phase starts */
  below: number;
  /** said when the phase starts */
  text: string;
  moves?: [string, number][];
  weak?: Element[];
  resist?: Element[];
  /** ATK and MAG multiplier from here on */
  power?: number;
  /** pushes the Dawn Tide when the phase starts */
  push?: number;
  /** replaces the wind-up attack (null stops it) */
  charge?: Charge | null;
  /** replaces its mechanics */
  mech?: Mech;
  /** likewise the other boss mechanics (null stops them) */
  summon?: Summon | null;
  shell?: Shell | null;
  stance?: Stance | null;
  shift?: Shift | null;
  /** its colour from here on (give one when `weak` changes, so the change can be seen) */
  tint?: number;
}

const e = (d: EnemyDef) => d;

export const ENEMIES: Record<string, EnemyDef> = Object.fromEntries(
  [
    // Brindle fields
    e({ id: 'slime', name: 'Dew Slime', art: 'slime', tint: 0x5ac85a, hp: 14, atk: 7, def: 3, mag: 2, spd: 4, xp: 4, gold: 3, weak: ['fire'], moves: [['attack', 1]], drop: ['herb', 0.15], steal: 'herb' }),
    e({ id: 'bat', name: 'Dusk Bat', art: 'bat', tint: 0x7a5aa8, hp: 12, atk: 8, def: 2, mag: 2, spd: 11, xp: 5, gold: 4, weak: ['bolt'], moves: [['attack', 2], ['bite', 1]], steal: 'herb' }),
    e({ id: 'hare', name: 'Thornhare', art: 'hare', tint: 0xc8a070, hp: 19, atk: 9, def: 4, mag: 1, spd: 9, xp: 6, gold: 5, moves: [['attack', 3], ['tackle', 1]], drop: ['herb', 0.2], steal: 'antidote' }),
    e({ id: 'goblin', name: 'Goblin', art: 'goblin', tint: 0x6a9a3a, hp: 26, atk: 11, def: 5, mag: 2, spd: 6, xp: 9, gold: 10, moves: [['attack', 1]], drop: ['antidote', 0.2], steal: 'herb' }),
    // Mosslight Cave
    e({ id: 'gel', name: 'Cave Gel', art: 'slime', tint: 0x4a8ad8, hp: 26, atk: 11, def: 6, mag: 4, spd: 5, xp: 10, gold: 8, weak: ['fire'], resist: ['ice'], moves: [['attack', 2], ['chill', 1]], steal: 'ether' }),
    e({ id: 'fungoid', name: 'Fungoid', art: 'mushroom', tint: 0xc84a6a, hp: 30, atk: 10, def: 6, mag: 6, spd: 4, xp: 12, gold: 9, weak: ['fire'], moves: [['attack', 2], ['spores', 1]], drop: ['antidote', 0.3], steal: 'antidote' }),
    e({ id: 'crab', name: 'Rockcrab', art: 'crab', tint: 0x9a7a6a, hp: 34, atk: 13, def: 14, mag: 2, spd: 3, xp: 14, gold: 14, weak: ['bolt'], resist: ['fire'], moves: [['attack', 1]], steal: 'herb' }),
    e({ id: 'cavebat', name: 'Gloom Bat', art: 'bat', tint: 0x4a4a6a, hp: 22, atk: 12, def: 4, mag: 3, spd: 13, xp: 10, gold: 7, weak: ['bolt'], moves: [['attack', 2], ['bite', 1]], steal: 'herb' }),
    e({ id: 'mossback', name: 'Old Mossback', art: 'toad', tint: 0x5a8a3a, hp: 300, atk: 17, def: 9, mag: 10, spd: 6, xp: 120, gold: 150, weak: ['fire'], resist: ['ice'], moves: [['attack', 3], ['tackle', 2], ['spores', 1]], boss: true, steal: 'tonic' }),
    // Wyn plains
    e({ id: 'wolf', name: 'Gray Wolf', art: 'wolf', tint: 0x8a8a9a, hp: 48, atk: 17, def: 7, mag: 2, spd: 14, xp: 25, gold: 12, weak: ['fire'], moves: [['attack', 2], ['bite', 1]], steal: 'herb' }),
    e({ id: 'redslime', name: 'Ember Slime', art: 'slime', tint: 0xe05a2a, hp: 42, atk: 14, def: 8, mag: 10, spd: 7, xp: 24, gold: 14, weak: ['ice'], resist: ['fire'], moves: [['attack', 1], ['ember', 1]], steal: 'fireflask' }),
    e({ id: 'hobgoblin', name: 'Hobgoblin', art: 'goblin', tint: 0xb06a3a, hp: 70, atk: 20, def: 10, mag: 3, spd: 8, xp: 34, gold: 26, moves: [['attack', 3], ['tackle', 1]], drop: ['tonic', 0.15], steal: 'tonic' }),
    e({ id: 'pixie', name: 'Moth Pixie', art: 'pixie', tint: 0xe0a0f0, hp: 40, atk: 10, def: 6, mag: 14, spd: 15, xp: 28, gold: 18, weak: ['ice'], moves: [['attack', 1], ['lullaby', 1], ['gust', 1]], steal: 'ether' }),
    // Windspire Tower
    e({ id: 'skeleton', name: 'Bone Soldier', art: 'skeleton', tint: 0xe8e4d0, hp: 90, atk: 24, def: 12, mag: 4, spd: 9, xp: 48, gold: 30, weak: ['holy', 'fire'], resist: ['dark'], moves: [['attack', 1]], drop: ['tonic', 0.2], steal: 'tonic' }),
    e({ id: 'wisp', name: 'Will-o-Wisp', art: 'wisp', tint: 0x8ad8ff, hp: 60, atk: 12, def: 20, mag: 18, spd: 16, xp: 42, gold: 24, weak: ['holy'], resist: ['bolt'], moves: [['chill', 2], ['spark', 1]], steal: 'ether' }),
    e({ id: 'harpy', name: 'Harpy', art: 'harpy', tint: 0xc87a4a, hp: 82, atk: 22, def: 10, mag: 14, spd: 17, xp: 50, gold: 32, weak: ['bolt'], moves: [['attack', 2], ['gust', 1]], steal: 'plume' }),
    e({ id: 'rustknight', name: 'Rust Knight', art: 'knight', tint: 0xa06a4a, hp: 140, atk: 28, def: 22, mag: 2, spd: 6, xp: 67, gold: 50, weak: ['bolt'], moves: [['attack', 2], ['tackle', 1]], drop: ['chain', 0.08], steal: 'tonic' }),
    e({ id: 'stormwing', name: 'Stormwing', art: 'griffin', tint: 0x5a7ad8, hp: 1680, atk: 30, def: 15, mag: 22, spd: 18, xp: 600, gold: 600, weak: ['ice'], resist: ['bolt'], moves: [['attack', 3], ['gust', 2], ['tempest', 1]], boss: true, steal: 'charm' }),
    // Windspire Tower (more variety)
    e({ id: 'stormsprite', name: 'Storm Sprite', art: 'pixie', tint: 0x7ab0ff, hp: 70, atk: 12, def: 10, mag: 20, spd: 19, xp: 50, gold: 30, weak: ['ice'], resist: ['bolt'], moves: [['attack', 1], ['spark', 1], ['gust', 1]], steal: 'ether' }),
    e({ id: 'hollowarmor', name: 'Hollow Armor', art: 'knight', tint: 0x8a8aa0, hp: 150, atk: 27, def: 24, mag: 2, spd: 5, xp: 70, gold: 46, weak: ['bolt'], moves: [['attack', 2], ['tackle', 1]], drop: ['tonic', 0.15], steal: 'tonic' }),
    // Gullcliff Grotto (chapter 2 side dungeon)
    e({ id: 'brinegel', name: 'Brine Gel', art: 'slime', tint: 0x3ab8a8, hp: 70, atk: 18, def: 10, mag: 14, spd: 7, xp: 40, gold: 20, weak: ['bolt'], resist: ['ice'], moves: [['attack', 1], ['chill', 1]], drop: ['ether', 0.08], steal: 'ether' }),
    e({ id: 'seabat', name: 'Sea Bat', art: 'bat', tint: 0x3a6a8a, hp: 60, atk: 20, def: 8, mag: 6, spd: 20, xp: 38, gold: 22, weak: ['bolt'], moves: [['attack', 2], ['bite', 1]], steal: 'herb' }),
    e({ id: 'grottocrab', name: 'Grotto Crab', art: 'crab', tint: 0x5a8aa0, hp: 100, atk: 22, def: 22, mag: 2, spd: 5, xp: 52, gold: 34, weak: ['bolt'], resist: ['fire'], moves: [['attack', 2], ['tackle', 1]], drop: ['tonic', 0.15], steal: 'tonic' }),
    e({ id: 'kelpie', name: 'Kelpie', art: 'wolf', tint: 0x4ab0a0, hp: 90, atk: 22, def: 10, mag: 16, spd: 15, xp: 50, gold: 30, weak: ['bolt'], resist: ['ice'], moves: [['attack', 2], ['bite', 1], ['chill', 1]], steal: 'herb' }),
    e({ id: 'drowned', name: 'Drowned Sailor', art: 'skeleton', tint: 0x7aa890, hp: 105, atk: 25, def: 13, mag: 4, spd: 9, xp: 55, gold: 40, weak: ['holy', 'fire'], resist: ['ice'], moves: [['attack', 1]], drop: ['tonic', 0.2], steal: 'plume' }),
    e({ id: 'tidemaw', name: 'Tidemaw', art: 'toad', tint: 0x3a7ac8, hp: 1400, atk: 30, def: 14, mag: 20, spd: 10, xp: 450, gold: 400, weak: ['bolt'], resist: ['ice'], moves: [['attack', 2], ['tackle', 1], ['brine', 1]], boss: true, steal: 'ether' }),
    // Ashlands
    e({ id: 'ashgolem', name: 'Ash Golem', art: 'golem', tint: 0x7a6a64, hp: 420, atk: 40, def: 26, mag: 4, spd: 5, xp: 96, gold: 70, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['quake', 1]], steal: 'tonic' }),
    e({ id: 'imp', name: 'Cinder Imp', art: 'imp', tint: 0xd04a2a, hp: 230, atk: 27, def: 14, mag: 26, spd: 16, xp: 77, gold: 60, weak: ['ice'], resist: ['fire'], moves: [['attack', 1], ['ember', 2], ['blaze', 1]], steal: 'fireflask' }),
    e({ id: 'wraith', name: 'Wraith', art: 'wraith', tint: 0x6a5a9a, hp: 280, atk: 29, def: 18, mag: 28, spd: 14, xp: 86, gold: 64, weak: ['holy'], resist: ['dark', 'ice'], moves: [['drain', 2], ['sleep', 1]], steal: 'ether' }),
    e({ id: 'drake', name: 'Ash Drake', art: 'drake', tint: 0xa04a3a, hp: 480, atk: 43, def: 20, mag: 24, spd: 12, xp: 120, gold: 90, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['firebreath', 1]], drop: ['tonic', 0.3], steal: 'salve' }),
    // Ashlands (more variety)
    e({ id: 'ashwing', name: 'Ashwing', art: 'harpy', tint: 0x8a7a70, hp: 280, atk: 32, def: 14, mag: 26, spd: 22, xp: 80, gold: 58, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['ember', 1]], steal: 'plume' }),
    e({ id: 'emberwisp', name: 'Ember Wisp', art: 'wisp', tint: 0xff9a4a, hp: 230, atk: 14, def: 26, mag: 30, spd: 18, xp: 78, gold: 50, weak: ['ice'], resist: ['fire'], moves: [['ember', 2], ['blaze', 1]], steal: 'ether' }),
    // Glass Barrow (chapter 3 side dungeon)
    e({ id: 'barrowknight', name: 'Barrow Knight', art: 'skeleton', tint: 0x5a5a6a, hp: 320, atk: 42, def: 24, mag: 6, spd: 11, xp: 100, gold: 80, weak: ['holy', 'fire'], resist: ['dark', 'ice'], moves: [['attack', 2], ['tackle', 1]], drop: ['tonic', 0.2], steal: 'tonic' }),
    e({ id: 'glasswraith', name: 'Glass Wraith', art: 'wraith', tint: 0x8ad8e8, hp: 260, atk: 26, def: 16, mag: 32, spd: 16, xp: 95, gold: 70, weak: ['holy', 'bolt'], resist: ['dark', 'ice'], moves: [['drain', 2], ['chill', 1]], steal: 'ether' }),
    e({ id: 'gravemoth', name: 'Grave Moth', art: 'pixie', tint: 0xc8c0a0, hp: 190, atk: 20, def: 14, mag: 28, spd: 24, xp: 85, gold: 60, weak: ['fire'], moves: [['attack', 1], ['lullaby', 1], ['drain', 1]], steal: 'antidote' }),
    e({ id: 'ghoul', name: 'Ghoul', art: 'goblin', tint: 0x7a9a7a, hp: 300, atk: 40, def: 18, mag: 4, spd: 12, xp: 95, gold: 70, weak: ['holy', 'fire'], resist: ['dark'], moves: [['attack', 2], ['bite', 1]], drop: ['antidote', 0.3], steal: 'tonic' }),
    e({ id: 'warden', name: 'Barrow Warden', art: 'knight', tint: 0x9a8a5a, hp: 3200, atk: 49, def: 28, mag: 30, spd: 14, xp: 900, gold: 800, weak: ['holy'], resist: ['dark'], tide: -6, moves: [['attack', 3], ['tackle', 1], ['darkwave', 1]], boss: true, steal: 'salve' }),
    // Duskhold Keep
    // Emberdeep Caldera (chapter 3)
    e({ id: 'magmite', name: 'Magmite', art: 'slime', tint: 0xff7a20, hp: 280, atk: 34, def: 18, mag: 28, spd: 9, xp: 74, gold: 48, weak: ['ice'], resist: ['fire'], moves: [['attack', 1], ['ember', 1]], drop: ['fireflask', 0.2], steal: 'fireflask' }),
    e({ id: 'cinderhound', name: 'Cinder Hound', art: 'wolf', tint: 0xc0402a, hp: 300, atk: 40, def: 16, mag: 10, spd: 20, xp: 84, gold: 52, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['bite', 1]], drop: ['tonic', 0.15], steal: 'tonic' }),
    e({ id: 'scorchbat', name: 'Scorch Bat', art: 'bat', tint: 0xd86a30, hp: 210, atk: 35, def: 12, mag: 22, spd: 24, xp: 67, gold: 40, weak: ['ice', 'bolt'], moves: [['attack', 2], ['bite', 1], ['ember', 1]], steal: 'ether' }),
    e({ id: 'pyreclaw', name: 'Pyreclaw', art: 'pyreclaw', tint: 0xb83a1a, hp: 3500, atk: 42, def: 22, mag: 32, spd: 16, xp: 1400, gold: 1200, weak: ['ice'], resist: ['fire'], tide: -8, moves: [['attack', 3], ['magmaclaw', 2], ['firebreath', 2], ['ashfall', 1]], boss: true, steal: 'salve' }),
    // bounties: named monsters posted on town boards
    e({ id: 'gravewing', name: 'Gravewing', art: 'bat', tint: 0x3a2a5a, hp: 1800, atk: 42, def: 16, mag: 24, spd: 26, xp: 500, gold: 0, weak: ['bolt', 'holy'], resist: ['dark'], moves: [['attack', 2], ['bite', 2], ['shriek', 1], ['drain', 1]], boss: true, summon: { id: 'seabat', n: 2, every: 3, text: 'Gravewing shrieks, and bats pour out of the dark.' }, steal: 'ether' }),
    e({ id: 'saltjaw', name: 'Saltjaw', art: 'crab', tint: 0x3a7ab0, hp: 2300, atk: 44, def: 34, mag: 20, spd: 8, xp: 600, gold: 0, weak: ['bolt'], resist: ['ice', 'fire'], moves: [['attack', 3], ['tackle', 1], ['brine', 1]], boss: true, shell: { hits: 6, every: 4, text: 'Saltjaw tucks in behind its shell.', broken: 'The shell splits! Saltjaw staggers!' }, steal: 'tonic' }),
    e({ id: 'smolder', name: 'Old Smolder', art: 'slime', tint: 0xff4010, hp: 2500, atk: 40, def: 20, mag: 40, spd: 10, xp: 700, gold: 0, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['ember', 2], ['firebreath', 1]], boss: true, mech: { regrow: { share: 0.06, stop: 'ice', text: 'The coals flare up, and its wounds close.', stopText: 'Steam rises. The wounds stay open.' } }, steal: 'fireflask' }),
    e({ id: 'duskguard', name: 'Duskguard', art: 'knight', tint: 0x4a3a6a, hp: 300, atk: 44, def: 30, mag: 10, spd: 10, xp: 130, gold: 110, weak: ['holy'], resist: ['dark'], moves: [['attack', 2], ['tackle', 1]], steal: 'salve' }),
    e({ id: 'gargoyle', name: 'Gargoyle', art: 'imp', tint: 0x6a6a7a, hp: 260, atk: 40, def: 28, mag: 20, spd: 15, xp: 120, gold: 100, weak: ['bolt'], resist: ['fire', 'ice'], moves: [['attack', 2], ['quake', 1]], steal: 'plume' }),
    e({ id: 'bonemage', name: 'Bone Mage', art: 'skeleton', tint: 0xa898c8, hp: 220, atk: 20, def: 18, mag: 36, spd: 13, xp: 125, gold: 120, weak: ['holy'], resist: ['dark'], moves: [['darkwave', 1], ['glacier', 1], ['drain', 1]], steal: 'elixir' }),
    e({ id: 'morvane', name: 'Lord Morvane', art: 'sorcerer', tint: 0x4a1a5a, hp: 2400, atk: 40, def: 26, mag: 42, spd: 20, xp: 2000, gold: 2000, weak: ['holy'], resist: ['dark'], moves: [['attack', 1], ['darkwave', 2], ['blaze', 1], ['glacier', 1], ['drain', 1]], boss: true, steal: 'elixir' }),
    e({ id: 'wyrm', name: 'Umbral Wyrm', art: 'wyrm', tint: 0x3a2a5a, hp: 4600, atk: 54, def: 30, mag: 48, spd: 22, xp: 0, gold: 0, weak: ['holy'], resist: ['dark', 'fire'], moves: [['attack', 2], ['bite', 2], ['darkwave', 2], ['firebreath', 1]], boss: true }),
    ...ENEMIES4,
    ...ENEMIES5,
    ...ENEMIES6,
    ...ENEMIES8,
    ...ENEMIES9,
    ...ENEMIES10,
    ...ENEMIES7,
  ].map((d) => [d.id, d]),
);

/** Groups of monsters that appear together. */
export const TROOPS: Record<string, string[]> = {
  f1: ['slime', 'slime'],
  f2: ['bat', 'slime'],
  f3: ['hare'],
  f4: ['hare', 'bat'],
  f5: ['goblin'],
  f6: ['slime', 'slime', 'slime'],
  f7: ['goblin', 'slime'],
  c1: ['gel', 'gel'],
  c2: ['fungoid', 'cavebat'],
  c3: ['crab'],
  c4: ['cavebat', 'cavebat', 'gel'],
  c5: ['fungoid', 'fungoid'],
  c6: ['crab', 'fungoid'],
  w1: ['wolf', 'wolf'],
  w2: ['redslime', 'pixie'],
  w3: ['hobgoblin'],
  w4: ['wolf', 'redslime', 'wolf'],
  w5: ['hobgoblin', 'pixie'],
  t1: ['skeleton', 'skeleton'],
  t2: ['wisp', 'harpy'],
  t3: ['rustknight', 'rustknight'],
  t4: ['harpy', 'harpy', 'wisp'],
  t5: ['skeleton', 'rustknight'],
  t6: ['stormsprite', 'harpy'],
  t7: ['hollowarmor', 'stormsprite'],
  t8: ['stormsprite', 'stormsprite', 'skeleton'],
  g1: ['brinegel', 'brinegel'],
  g2: ['seabat', 'seabat', 'brinegel'],
  g3: ['grottocrab'],
  g4: ['kelpie', 'seabat'],
  g5: ['drowned', 'brinegel'],
  g6: ['grottocrab', 'kelpie'],
  g7: ['drowned', 'drowned'],
  a1: ['ashgolem'],
  a2: ['imp', 'imp'],
  a3: ['wraith', 'imp'],
  a4: ['drake'],
  a5: ['ashgolem', 'wraith'],
  k1: ['duskguard', 'bonemage'],
  k2: ['gargoyle', 'gargoyle'],
  k3: ['wraith', 'bonemage', 'wraith'],
  k4: ['duskguard', 'gargoyle'],
  a6: ['ashwing', 'ashwing'],
  a7: ['emberwisp', 'imp'],
  a8: ['ashwing', 'emberwisp'],
  b1: ['barrowknight', 'gravemoth'],
  b2: ['ghoul', 'ghoul'],
  b3: ['glasswraith', 'gravemoth'],
  b4: ['barrowknight', 'glasswraith'],
  b5: ['gravemoth', 'gravemoth', 'ghoul'],
  v1: ['magmite', 'magmite'],
  v2: ['cinderhound', 'scorchbat'],
  v3: ['scorchbat', 'scorchbat', 'magmite'],
  v4: ['cinderhound', 'cinderhound'],
  v5: ['imp', 'magmite'],
  v6: ['ashgolem', 'scorchbat'],
  boss_mossback: ['mossback'],
  boss_pyreclaw: ['pyreclaw'],
  boss_warden: ['warden'],
  bounty_gravewing: ['gravewing'],
  bounty_saltjaw: ['saltjaw'],
  bounty_smolder: ['smolder'],
  boss_stormwing: ['stormwing'],
  boss_tidemaw: ['tidemaw'],
  boss_morvane: ['morvane'],
  boss_wyrm: ['wyrm'],
  ...TROOPS4,
  ...TROOPS5,
  ...TROOPS6,
  ...TROOPS8,
  ...TROOPS9,
  ...TROOPS10,
  ...TROOPS7,
};
