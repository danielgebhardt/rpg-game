/** The four heroes and their classes: base stats, growth per level, and skills learned by level. */

export interface Stats {
  hp: number;
  mp: number;
  atk: number;
  def: number;
  mag: number;
  spd: number;
}

export type WeaponKind = 'sword' | 'staff' | 'dagger' | 'mace';
export type ArmorKind = 'heavy' | 'light' | 'robe';

export interface HeroClass {
  id: string;
  hero: string;
  className: string;
  look: string;
  weapon: WeaponKind;
  armor: ArmorKind[];
  base: Stats;
  growth: Stats;
  learn: [number, string][];
  start: { weapon?: string; armor?: string; accessory?: string };
  bio: string;
}

export const CLASSES: Record<string, HeroClass> = {
  kael: {
    id: 'kael',
    hero: 'Kael',
    className: 'Warrior',
    look: 'kael',
    weapon: 'sword',
    armor: ['heavy', 'light'],
    base: { hp: 48, mp: 6, atk: 11, def: 9, mag: 3, spd: 7 },
    growth: { hp: 11, mp: 1.2, atk: 2.6, def: 2.0, mag: 0.6, spd: 1.3 },
    learn: [
      [1, 'power'],
      [5, 'cleave'],
      [10, 'rally'],
      [16, 'dawnblade'],
    ],
    start: { weapon: 'shortsword', armor: 'tunic' },
    bio: 'A young swordsman from Brindle.',
  },
  lyra: {
    id: 'lyra',
    hero: 'Lyra',
    className: 'Mage',
    look: 'lyra',
    weapon: 'staff',
    armor: ['robe'],
    base: { hp: 30, mp: 14, atk: 5, def: 5, mag: 12, spd: 8 },
    growth: { hp: 6, mp: 3.2, atk: 0.9, def: 1.0, mag: 2.8, spd: 1.4 },
    learn: [
      [1, 'fire'],
      [2, 'frost'],
      [4, 'spark'],
      [6, 'sleep'],
      [9, 'blaze'],
      [12, 'glacier'],
      [15, 'tempest'],
      [15, 'teleport'],
      [19, 'starfall'],
    ],
    start: { weapon: 'oakstaff', armor: 'cloth' },
    bio: 'The Elder\'s apprentice. Sharp tongue, sharper fire.',
  },
  tobin: {
    id: 'tobin',
    hero: 'Tobin',
    className: 'Cleric',
    look: 'tobin',
    weapon: 'mace',
    armor: ['light', 'robe'],
    base: { hp: 40, mp: 12, atk: 8, def: 8, mag: 9, spd: 5 },
    growth: { hp: 8.5, mp: 2.6, atk: 1.6, def: 1.7, mag: 2.1, spd: 1.0 },
    learn: [
      [1, 'heal'],
      [3, 'purify'],
      [6, 'shield'],
      [9, 'mend'],
      [11, 'raise'],
      [13, 'smite'],
      [17, 'restore'],
    ],
    start: { weapon: 'club', armor: 'cloth' },
    bio: 'A soft-spoken cleric of the Dawn chapel.',
  },
  vex: {
    id: 'vex',
    hero: 'Vex',
    className: 'Thief',
    look: 'vex',
    weapon: 'dagger',
    armor: ['light'],
    base: { hp: 38, mp: 8, atk: 10, def: 6, mag: 5, spd: 13 },
    growth: { hp: 8, mp: 1.6, atk: 2.2, def: 1.3, mag: 0.9, spd: 2.2 },
    learn: [
      [1, 'steal'],
      [1, 'smoke'],
      [4, 'venom'],
      [9, 'twinfang'],
      [15, 'shadow'],
    ],
    start: { weapon: 'knife', armor: 'leather' },
    bio: 'A thief with a grudge and a quick blade.',
  },
};

/** Experience needed to go from level n to n+1. */
export const xpToNext = (level: number) => Math.floor(18 * Math.pow(level, 1.85) + 12);

/** The highest level there is, and where levelling waits until the last chapter starts (`levelCap` in state.ts). */
export const MAX_LEVEL = 50;
export const EARLY_MAX = 40;

/** Base stats at a level (before equipment). */
export function statsAt(cls: HeroClass, level: number): Stats {
  const l = level - 1;
  return {
    hp: Math.floor(cls.base.hp + cls.growth.hp * l),
    mp: Math.floor(cls.base.mp + cls.growth.mp * l),
    atk: Math.floor(cls.base.atk + cls.growth.atk * l),
    def: Math.floor(cls.base.def + cls.growth.def * l),
    mag: Math.floor(cls.base.mag + cls.growth.mag * l),
    spd: Math.floor(cls.base.spd + cls.growth.spd * l),
  };
}

export function skillsAt(cls: HeroClass, level: number): string[] {
  return cls.learn.filter(([l]) => l <= level).map(([, s]) => s);
}
