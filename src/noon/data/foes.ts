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
  boss?: boolean;
  /** winds up one turn and lets go on the next, about every `every` turns */
  charge?: { skill: string; every: number; text: string };
  phases?: FoePhase[];
}

export const FOES: Record<string, Foe> = {
  skitter: { id: 'skitter', name: 'Dune Skitter', hp: 120, atk: 37, mag: 20, def: 34, mdef: 14, spd: 14, weak: ['ice'], moves: ['attack', 'f_nip', 'f_sting'], xp: 24, gold: 14 },
  glasshound: { id: 'glasshound', name: 'Glass Hound', hp: 175, atk: 44, mag: 24, def: 26, mdef: 26, spd: 17, weak: ['bolt'], resist: ['light'], moves: ['attack', 'f_pounce', 'f_nip'], xp: 34, gold: 20 },
  mirage: { id: 'mirage', name: 'Mirage', hp: 135, atk: 24, mag: 38, def: 18, mdef: 38, spd: 13, weak: ['dark', 'ice'], resist: ['fire'], moves: ['f_glint', 'f_haze', 'attack'], xp: 32, gold: 22 },
  gnomon: {
    id: 'gnomon', name: 'The Gnomon', hp: 1700, atk: 62, mag: 58, def: 40, mdef: 34, spd: 17, weak: ['dark'], resist: ['light', 'fire'], boss: true, xp: 260, gold: 300,
    moves: ['f_slam', 'f_sweep', 'attack', 'f_wind'],
    charge: { skill: 'f_highnoon', every: 4, text: 'The Gnomon turns its face to the sun.' },
    phases: [{ below: 0.5, text: 'Stone grinds on stone. The shade draws in.', moves: ['f_slam', 'f_sweep', 'f_scour', 'attack'], power: 1.1, shadeLen: 2 }],
  },
};

export const TROOPS: Record<string, string[]> = {
  pack: ['skitter', 'glasshound', 'skitter'],
  haze: ['mirage', 'glasshound', 'mirage'],
  gnomon: ['gnomon'],
};
