/** Foes and the groups they come in. */
import type { Element } from './skills';

export interface FoePhase {
  /** starts when HP falls to this share */
  below: number;
  text: string;
  moves: string[];
  power?: number;
  /** turns of shade in every eight from now on */
  shadeLen?: number;
}
export interface Foe {
  id: string;
  name: string;
  hp: number;
  atk: number;
  mag: number;
  def: number;
  mdef: number;
  spd: number;
  weak?: Element[];
  resist?: Element[];
  /** skill ids, or 'attack' */
  moves: string[];
  xp: number;
  gold: number;
  /** for how it looks beside the party: far weaker foes fall without a battle */
  level: number;
  boss?: boolean;
  /** goes for whoever stands in the sun, and finds nobody if nobody does */
  moth?: boolean;
  /** winds up one turn and lets go on the next, about every `every` turns */
  charge?: { skill: string; every: number; text: string };
  phases?: FoePhase[];
}

export const FOES: Record<string, Foe> = {
  skitter: { id: 'skitter', level: 9, name: 'Dune Skitter', hp: 120, atk: 37, mag: 20, def: 34, mdef: 14, spd: 14, weak: ['ice'], moves: ['attack', 'f_nip', 'f_sting'], xp: 24, gold: 14 },
  glasshound: { id: 'glasshound', level: 10, name: 'Glass Hound', hp: 175, atk: 44, mag: 24, def: 26, mdef: 26, spd: 17, weak: ['bolt'], resist: ['light'], moves: ['attack', 'f_pounce', 'f_nip'], xp: 34, gold: 20 },
  mirage: { id: 'mirage', level: 10, name: 'Mirage', hp: 135, atk: 24, mag: 38, def: 18, mdef: 38, spd: 13, weak: ['dark', 'ice'], resist: ['fire'], moves: ['f_glint', 'f_haze', 'attack'], xp: 32, gold: 22 },
  // chapter 1
  gull: { id: 'gull', level: 1, name: 'Squall Gull', hp: 26, atk: 13, mag: 8, def: 8, mdef: 8, spd: 13, weak: ['bolt'], moves: ['attack', 'f_nip'], xp: 8, gold: 6 },
  pincher: { id: 'pincher', level: 2, name: 'Rock Pincher', hp: 34, atk: 16, mag: 6, def: 22, mdef: 6, spd: 8, weak: ['bolt', 'ice'], moves: ['attack', 'attack', 'f_clamp'], xp: 11, gold: 9 },
  glimmer: { id: 'glimmer', level: 3, name: 'Stray Glimmer', hp: 44, atk: 10, mag: 17, def: 10, mdef: 20, spd: 14, weak: ['dark'], resist: ['light', 'fire'], moves: ['f_glint', 'f_glint', 'attack'], xp: 19, gold: 12 },
  jelly: { id: 'jelly', level: 3, name: 'Cave Jelly', hp: 56, atk: 17, mag: 12, def: 12, mdef: 12, spd: 9, weak: ['fire', 'bolt'], resist: ['ice'], moves: ['attack', 'f_sting'], xp: 20, gold: 13 },
  wickling: { id: 'wickling', level: 4, name: 'Wickling', hp: 54, atk: 20, mag: 16, def: 10, mdef: 14, spd: 16, weak: ['ice', 'dark'], resist: ['fire'], moves: ['attack', 'f_nip', 'f_dust'], xp: 21, gold: 13 },
  lampback: { id: 'lampback', level: 5, name: 'Lampback', hp: 135, atk: 25, mag: 18, def: 26, mdef: 14, spd: 9, weak: ['ice'], resist: ['fire'], moves: ['attack', 'f_haze', 'f_clamp'], xp: 40, gold: 26 },
  oldpinch: {
    id: 'oldpinch', level: 4, name: 'Old Pinch', hp: 620, atk: 26, mag: 10, def: 30, mdef: 12, spd: 12, weak: ['bolt'], resist: ['fire'], boss: true, xp: 100, gold: 90,
    moves: ['attack', 'f_clamp', 'f_sidle', 'f_spray'],
    charge: { skill: 'f_guillotine', every: 4, text: 'Old Pinch raises the big claw.' },
  },
  wickmoth: {
    id: 'wickmoth', level: 6, name: 'The Wickmoth', hp: 720, atk: 30, mag: 26, def: 18, mdef: 20, spd: 16, weak: ['ice', 'dark'], resist: ['fire', 'light'], boss: true, moth: true, xp: 130, gold: 150,
    moves: ['f_dive', 'attack', 'f_dust', 'f_glint'],
    phases: [{ below: 0.5, text: 'The Wickmoth beats at the lamp, and the lamp burns whiter.', moves: ['f_dive', 'f_flare', 'f_dust', 'attack'], power: 1.12, shadeLen: 2 }],
  },
  gnomon: {
    id: 'gnomon', level: 12, name: 'The Gnomon', hp: 1700, atk: 62, mag: 58, def: 40, mdef: 34, spd: 17, weak: ['dark'], resist: ['light', 'fire'], boss: true, xp: 260, gold: 300,
    moves: ['f_slam', 'f_sweep', 'attack', 'f_wind'],
    charge: { skill: 'f_highnoon', every: 4, text: 'The Gnomon turns its face to the sun.' },
    phases: [{ below: 0.5, text: 'Stone grinds on stone. The shade draws in.', moves: ['f_slam', 'f_sweep', 'f_scour', 'attack'], power: 1.1, shadeLen: 2 }],
  },
};

export const TROOPS: Record<string, string[]> = {
  pack: ['skitter', 'glasshound', 'skitter'],
  haze: ['mirage', 'glasshound', 'mirage'],
  gnomon: ['gnomon'],
  gull1: ['gull'], gull2: ['gull', 'gull'], pinch1: ['pincher'], pinch2: ['pincher', 'gull'], gullpinch: ['gull', 'pincher'],
  jelly1: ['jelly'], jelly2: ['jelly', 'jelly'], jellypinch: ['pincher', 'jelly'], glim1: ['glimmer'], glim2: ['glimmer', 'jelly'],
  wick2: ['wickling', 'wickling'], wick3: ['wickling', 'glimmer', 'wickling'], lamp1: ['lampback'], wickglim: ['wickling', 'lampback'],
  oldpinch: ['oldpinch'], wickmoth: ['wickmoth'],
};

/** How strong a group looks: its strongest member. */
export const troopLevel = (t: string) => Math.max(...TROOPS[t].map((id) => FOES[id].level));
/** A party this many levels above a group walks straight through it. */
export const OUTCLASS = 5;
