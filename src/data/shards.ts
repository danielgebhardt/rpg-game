/**
 * Shard Attunement: each recovered piece of the Dawnshard is attuned to one hero and grows with them.
 * Winning battles earns Shard Points (SP) for every attuned shard whose hero is still standing; each
 * shard has a track of six nodes that open in order. The Shard Points follow the shard, so moving it to
 * another hero keeps everything it has learned. Resonance: the skill (node 3) and capstone (node 6) depend
 * on who holds the shard, so each hero draws out a different side of it.
 */
import type { Stats } from './classes';
import type { Element } from './skills';

/** Shard capstone passives, read by the battle rules. */
export type Perk =
  | 'kindle' | 'secondWind' | 'umbra'
  | 'pyreMind' | 'hearthlight' | 'smolder' | 'vanguard' | 'quickcast' | 'guardianWind' | 'lastLight' | 'moonMind' | 'vigil'
  // chapter 6: the Frost and Tide Shards
  | 'rimeMind' | 'stillness' | 'shatter' | 'undercurrent' | 'wellspring';

export interface ShardNode {
  /** SP needed to open this node */
  sp: number;
  name: string;
  desc: string;
  stats?: Partial<Stats>;
  /** element this hero now resists, and deals 25% more of */
  affinity?: Element;
  /** a skill the hero can use while holding the shard */
  skill?: string;
  /** special passives, read by the battle rules */
  perk?: Perk;
}

export interface ShardDef {
  id: string;
  name: string;
  /** who the story hands the shard to; the player can move it. This hero's resonance is the shard's own nodes */
  defaultHero: string;
  blurb: string;
  nodes: ShardNode[];
  /** Resonance: each hero draws out their own skill (node 3) and capstone (node 6) */
  resonance?: Record<string, { skill: ShardNode; cap: ShardNode }>;
}

/** The shard's six nodes as this hero would have them. */
export function nodesFor(id: string, heroId: string | undefined): ShardNode[] {
  const def = SHARDS[id];
  const r = heroId ? def.resonance?.[heroId] : undefined;
  if (!r) return def.nodes;
  return def.nodes.map((n, i) => (i === 2 ? { ...r.skill, sp: n.sp } : i === 5 ? { ...r.cap, sp: n.sp } : n));
}

export const SHARDS: Record<string, ShardDef> = {
  shard1: {
    id: 'shard1',
    name: 'Ember Shard',
    defaultHero: 'kael',
    blurb: 'Warmth and flame. Turns its bearer into a fire striker who pulls battles toward the Dawn.',
    resonance: {
      kael: { skill: { sp: 0, name: 'Ember Strike', desc: 'Skill: a burning blow at one foe', skill: 'emberstrike' }, cap: { sp: 0, name: 'Kindle', desc: 'Battles start 30 toward the Dawn', perk: 'kindle' } },
      lyra: { skill: { sp: 0, name: 'Flame Lance', desc: 'Skill: a spear of fire magic at one foe', skill: 'flamelance' }, cap: { sp: 0, name: 'Pyre Mind', desc: 'Fire skills cost 2 less MP', perk: 'pyreMind' } },
      tobin: { skill: { sp: 0, name: 'Cauterize', desc: 'Skill: heal an ally and cure poison', skill: 'cauterize' }, cap: { sp: 0, name: 'Hearthlight', desc: 'Heals push the Tide twice as far', perk: 'hearthlight' } },
      vex: { skill: { sp: 0, name: 'Cinder Fang', desc: 'Skill: two fast fire stabs at one foe', skill: 'cinderfang' }, cap: { sp: 0, name: 'Smolder', desc: 'Plain attacks may poison (not bosses)', perk: 'smolder' } },
    },
    nodes: [
      { sp: 20, name: 'Warm Blood', desc: 'ATK +3, MAG +3', stats: { atk: 3, mag: 3 } },
      { sp: 60, name: 'Fire Affinity', desc: 'Resist fire; fire damage +25%', affinity: 'fire' },
      { sp: 130, name: 'Ember Strike', desc: 'Skill: a burning blow at one foe', skill: 'emberstrike' },
      { sp: 230, name: 'Hearthguard', desc: 'HP +30, DEF +3', stats: { hp: 30, def: 3 } },
      { sp: 360, name: 'Sunburst', desc: 'Shard Art (Dawn): fire on every foe', skill: 'sunburst' },
      { sp: 520, name: 'Kindle', desc: 'Battles start 30 toward the Dawn', perk: 'kindle' },
    ],
  },
  shard2: {
    id: 'shard2',
    name: 'Gale Shard',
    defaultHero: 'vex',
    blurb: 'Wind and speed. Its bearer moves first, cuts through crowds, and refuses to stay down.',
    resonance: {
      kael: { skill: { sp: 0, name: 'Crosswind', desc: 'Skill: two lightning cuts at one foe', skill: 'crosswind' }, cap: { sp: 0, name: 'Vanguard', desc: 'Always acts first in the first round', perk: 'vanguard' } },
      lyra: { skill: { sp: 0, name: 'Chain Spark', desc: 'Skill: lightning leaps across every foe', skill: 'chainspark' }, cap: { sp: 0, name: 'Quickcast', desc: 'The first skill each battle costs no MP', perk: 'quickcast' } },
      tobin: { skill: { sp: 0, name: 'Zephyr', desc: 'Skill: a breeze heals and cures the party', skill: 'zephyr' }, cap: { sp: 0, name: 'Guardian Wind', desc: 'Once a battle, the first hero to fall gets up', perk: 'guardianWind' } },
      vex: { skill: { sp: 0, name: 'Gale Slash', desc: 'Skill: a cutting wind across every foe', skill: 'galeslash' }, cap: { sp: 0, name: 'Second Wind', desc: 'Once a battle, get back up from a knockout', perk: 'secondWind' } },
    },
    nodes: [
      { sp: 20, name: 'Light Step', desc: 'SPD +5', stats: { spd: 5 } },
      { sp: 60, name: 'Storm Affinity', desc: 'Resist lightning; lightning damage +25%', affinity: 'bolt' },
      { sp: 130, name: 'Gale Slash', desc: 'Skill: a cutting wind across every foe', skill: 'galeslash' },
      { sp: 230, name: 'Windrunner', desc: 'ATK +4, SPD +4', stats: { atk: 4, spd: 4 } },
      { sp: 360, name: 'Tailwind', desc: 'Shard Art (Dawn): raise the party\'s ATK and DEF', skill: 'tailwind' },
      { sp: 520, name: 'Second Wind', desc: 'Once a battle, get back up from a knockout', perk: 'secondWind' },
    ],
  },
  shard3: {
    id: 'shard3',
    name: 'Dusk Shard',
    defaultHero: 'vex',
    blurb: 'Shadow and hunger. Its bearer drinks the life of what it cuts, and grows strongest as the light fails.',
    resonance: {
      kael: { skill: { sp: 0, name: 'Black Blade', desc: 'Skill: a heavy shadow blow at one foe', skill: 'blackblade' }, cap: { sp: 0, name: 'Last Light', desc: 'Below half HP, ATK and DEF +30%', perk: 'lastLight' } },
      lyra: { skill: { sp: 0, name: 'Night Bolt', desc: 'Skill: dark magic at one foe', skill: 'nightbolt' }, cap: { sp: 0, name: 'Moon Mind', desc: 'Regain 2 MP every round', perk: 'moonMind' } },
      tobin: { skill: { sp: 0, name: 'Lifetap', desc: 'Skill: drain a foe to heal the weakest ally', skill: 'lifetap' }, cap: { sp: 0, name: 'Vigil', desc: 'Heals are 50% stronger at Dusk', perk: 'vigil' } },
      vex: { skill: { sp: 0, name: 'Soul Siphon', desc: 'Skill: a shadow cut that drinks life', skill: 'siphon' }, cap: { sp: 0, name: 'Umbra', desc: 'Plain attacks drink a quarter of the damage', perk: 'umbra' } },
    },
    nodes: [
      { sp: 20, name: 'Night Eyes', desc: 'ATK +3, SPD +3', stats: { atk: 3, spd: 3 } },
      { sp: 60, name: 'Shadow Affinity', desc: 'Resist darkness; dark damage +25%', affinity: 'dark' },
      { sp: 130, name: 'Soul Siphon', desc: 'Skill: a shadow cut that drinks life', skill: 'siphon' },
      { sp: 230, name: 'Umbral Veil', desc: 'HP +25, DEF +4', stats: { hp: 25, def: 4 } },
      { sp: 360, name: 'Eclipse', desc: 'Shard Art (Dusk): darkness on every foe', skill: 'eclipse' },
      { sp: 520, name: 'Umbra', desc: 'Plain attacks drink a quarter of the damage', perk: 'umbra' },
    ],
  },
  // chapter 6: found by the two halves of the split party
  shard4: {
    id: 'shard4',
    name: 'Frost Shard',
    defaultHero: 'kael',
    blurb: 'Cold and stillness. Its bearer stands firm as a glacier and strikes with the bite of the north wind.',
    resonance: {
      kael: { skill: { sp: 0, name: 'Rime Cut', desc: 'Skill: a freezing blow at one foe', skill: 'rimecut' }, cap: { sp: 0, name: 'Permafrost', desc: 'ATK +5, DEF +5', stats: { atk: 5, def: 5 } } },
      lyra: { skill: { sp: 0, name: 'Hailstorm', desc: 'Skill: hail batters every foe', skill: 'hailstorm' }, cap: { sp: 0, name: 'Rime Mind', desc: 'Ice skills cost 2 less MP', perk: 'rimeMind' } },
      tobin: { skill: { sp: 0, name: 'Frost Ward', desc: 'Skill: raise every ally\'s DEF', skill: 'frostward' }, cap: { sp: 0, name: 'Stillness', desc: 'Takes 20% less damage', perk: 'stillness' } },
      vex: { skill: { sp: 0, name: 'Icicle Knives', desc: 'Skill: three thrown ice knives', skill: 'icicles' }, cap: { sp: 0, name: 'Shatter', desc: 'Critical hits deal double damage', perk: 'shatter' } },
    },
    nodes: [
      { sp: 20, name: 'Cold Blood', desc: 'DEF +4', stats: { def: 4 } },
      { sp: 60, name: 'Ice Affinity', desc: 'Resist ice; ice damage +25%', affinity: 'ice' },
      { sp: 130, name: 'Rime Cut', desc: 'Skill: a freezing blow at one foe', skill: 'rimecut' },
      { sp: 230, name: 'Glacier Heart', desc: 'HP +40, DEF +3', stats: { hp: 40, def: 3 } },
      { sp: 360, name: 'Whiteout', desc: 'Shard Art (Dawn): a blizzard on every foe', skill: 'whiteout' },
      { sp: 520, name: 'Permafrost', desc: 'ATK +5, DEF +5', stats: { atk: 5, def: 5 } },
    ],
  },
  shard5: {
    id: 'shard5',
    name: 'Tide Shard',
    defaultHero: 'lyra',
    blurb: 'Water and the pull of the moon. Its bearer mends what breaks and drags foes under bright water.',
    resonance: {
      lyra: { skill: { sp: 0, name: 'Moon Pull', desc: 'Skill: bright water drags at one foe', skill: 'moonpull' }, cap: { sp: 0, name: 'High Water', desc: 'MAG +6, SPD +4', stats: { mag: 6, spd: 4 } } },
      kael: { skill: { sp: 0, name: 'Breakwater', desc: 'Skill: a crashing holy blow at one foe', skill: 'breakwater' }, cap: { sp: 0, name: 'Undercurrent', desc: 'Regain 5% of max HP every round', perk: 'undercurrent' } },
      tobin: { skill: { sp: 0, name: 'Rainfall', desc: 'Skill: a big heal and cure for one ally', skill: 'rainfall' }, cap: { sp: 0, name: 'Wellspring', desc: 'Regain 3 MP every round', perk: 'wellspring' } },
      vex: { skill: { sp: 0, name: 'Riptide', desc: 'Skill: two quick holy cuts', skill: 'riptide' }, cap: { sp: 0, name: 'Rip Current', desc: 'ATK +5, SPD +5', stats: { atk: 5, spd: 5 } } },
    },
    nodes: [
      { sp: 20, name: 'Deep Well', desc: 'MP +15, MAG +2', stats: { mp: 15, mag: 2 } },
      { sp: 60, name: 'Holy Affinity', desc: 'Resist holy; holy damage +25%', affinity: 'holy' },
      { sp: 130, name: 'Moon Pull', desc: 'Skill: bright water drags at one foe', skill: 'moonpull' },
      { sp: 230, name: 'Ebb and Flow', desc: 'HP +30, MAG +4', stats: { hp: 30, mag: 4 } },
      { sp: 360, name: 'Springtide', desc: 'Shard Art (Dawn): a great wave heals the party', skill: 'springtide' },
      { sp: 520, name: 'High Water', desc: 'MAG +6, SPD +4', stats: { mag: 6, spd: 4 } },
    ],
  },
};

/** How many of a shard's nodes are open at this many SP. */
export const nodesOpen = (shard: string, sp: number) => SHARDS[shard]?.nodes.filter((n) => sp >= n.sp).length ?? 0;

/** Shard Points for winning a battle worth this much XP: about a tenth, so the Ember Shard reaches
 *  its Shard Art around level 11 (Stormwing) and its last node early in chapter 3. */
export const spForXp = (xp: number) => Math.max(1, Math.ceil(xp / 10));
