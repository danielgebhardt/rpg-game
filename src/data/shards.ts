/**
 * Shard Attunement: each recovered piece of the Dawnshard is attuned to one hero and grows with them.
 * Winning battles earns Shard Points (SP) for every attuned shard whose hero is still standing; each
 * shard has a track of six nodes that open in order. The bonuses follow the shard, so moving it to
 * another hero moves everything it has learned.
 */
import type { Stats } from './classes';
import type { Element } from './skills';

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
  perk?: 'kindle' | 'secondWind' | 'umbra';
}

export interface ShardDef {
  id: string;
  name: string;
  /** who the story hands the shard to; the player can move it */
  defaultHero: string;
  blurb: string;
  nodes: ShardNode[];
}

export const SHARDS: Record<string, ShardDef> = {
  shard1: {
    id: 'shard1',
    name: 'Ember Shard',
    defaultHero: 'kael',
    blurb: 'Warmth and flame. Turns its bearer into a fire striker who pulls battles toward the Dawn.',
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
    nodes: [
      { sp: 20, name: 'Deep Well', desc: 'MP +15, MAG +2', stats: { mp: 15, mag: 2 } },
      { sp: 60, name: 'Holy Affinity', desc: 'Resist holy; holy damage +25%', affinity: 'holy' },
      { sp: 130, name: 'Undertow', desc: 'Skill: bright water drags at one foe', skill: 'undertow' },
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
