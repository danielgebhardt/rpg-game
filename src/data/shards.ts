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
      kael: { skill: { sp: 0, name: 'Ember Strike', desc: 'Skill: a burning blow at one foe' }, cap: { sp: 0, name: 'Kindle', desc: 'Battles start 30 toward the Dawn' } },
      lyra: { skill: { sp: 0, name: 'Flame Lance', desc: 'Skill: a piercing spear of fire magic' }, cap: { sp: 0, name: 'Pyre Mind', desc: 'Fire spells cost half MP' } },
      tobin: { skill: { sp: 0, name: 'Cauterize', desc: 'Skill: heal an ally and cure poison' }, cap: { sp: 0, name: 'Hearthlight', desc: 'Heals push the Tide twice as far' } },
      vex: { skill: { sp: 0, name: 'Cinder Fang', desc: 'Skill: two fast fire stabs at one foe' }, cap: { sp: 0, name: 'Smolder', desc: 'Plain attacks may poison (burn)' } },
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
      kael: { skill: { sp: 0, name: 'Crosswind', desc: 'Skill: two lightning cuts at one foe' }, cap: { sp: 0, name: 'Vanguard', desc: 'Always acts first in the first round' } },
      lyra: { skill: { sp: 0, name: 'Chain Spark', desc: 'Skill: lightning leaps across every foe' }, cap: { sp: 0, name: 'Quickcast', desc: 'Her first spell each battle is free' } },
      tobin: { skill: { sp: 0, name: 'Zephyr', desc: 'Skill: a breeze heals the party a little' }, cap: { sp: 0, name: 'Guardian Wind', desc: 'Once a battle, the first ally to fall gets up' } },
      vex: { skill: { sp: 0, name: 'Gale Slash', desc: 'Skill: a cutting wind across every foe' }, cap: { sp: 0, name: 'Second Wind', desc: 'Once a battle, get back up from a knockout' } },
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
      kael: { skill: { sp: 0, name: 'Black Blade', desc: 'Skill: a heavy shadow blow at one foe' }, cap: { sp: 0, name: 'Last Light', desc: 'Below a quarter HP, ATK +50%' } },
      lyra: { skill: { sp: 0, name: 'Night Bolt', desc: 'Skill: dark magic that drains MP' }, cap: { sp: 0, name: 'Moon Mind', desc: 'Regain 3 MP every round' } },
      tobin: { skill: { sp: 0, name: 'Lifetap', desc: 'Skill: drain a foe to heal the weakest ally' }, cap: { sp: 0, name: 'Vigil', desc: 'Heals are 50% stronger at Dusk' } },
      vex: { skill: { sp: 0, name: 'Soul Siphon', desc: 'Skill: a shadow cut that drinks life' }, cap: { sp: 0, name: 'Umbra', desc: 'Plain attacks drink a quarter of the damage' } },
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
};

/** How many of a shard's nodes are open at this many SP. */
export const nodesOpen = (shard: string, sp: number) => SHARDS[shard]?.nodes.filter((n) => sp >= n.sp).length ?? 0;

/** Shard Points for winning a battle worth this much XP: about a tenth, so the Ember Shard reaches
 *  its Shard Art around level 11 (Stormwing) and its last node early in chapter 3. */
export const spForXp = (xp: number) => Math.max(1, Math.ceil(xp / 10));
