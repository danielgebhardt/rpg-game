/** The four heroes of The Long Noon: who they are, how they grow, and the one thing only they can do. */
import type { Look } from '../../art/chars';
import type { CallingId } from './callings';

export type HeroId = 'maris' | 'juno' | 'teo' | 'smudge';
export interface Stats { hp: number; mp: number; atk: number; mag: number; def: number; mdef: number; spd: number }

export interface HeroDef {
  id: HeroId;
  name: string;
  about: string;
  talent: { name: string; desc: string };
  main: CallingId;
  second: CallingId;
  base: Stats;
  grow: Stats;
  look: Look;
}

export const HEROES: Record<HeroId, HeroDef> = {
  maris: {
    id: 'maris', name: 'Maris', about: 'A navigator from Port Wyn who noticed the mornings were late.',
    talent: { name: 'Dead Reckoning', desc: 'After a Wait, her next action is a quarter stronger.' },
    main: 'lancer', second: 'thief',
    base: { hp: 52, mp: 16, atk: 15, mag: 11, def: 11, mdef: 10, spd: 12 },
    grow: { hp: 9.5, mp: 2.4, atk: 2.7, mag: 1.9, def: 1.9, mdef: 1.7, spd: 0.35 },
    look: { hair: 0x7a3a2a, clothes: 0xf0e8d0, pants: 0x2a4a7a, skin: 0xc08a60, accent: 0xe07a3a },
  },
  juno: {
    id: 'juno', name: 'Juno', about: 'She guarded the palace at Solenne until the day she put down her helmet.',
    talent: { name: 'Stand Behind Me', desc: 'Steps in front of blows aimed at an ally under a third HP.' },
    main: 'warrior', second: 'lancer',
    base: { hp: 62, mp: 12, atk: 16, mag: 8, def: 13, mdef: 9, spd: 10 },
    grow: { hp: 11, mp: 1.8, atk: 2.8, mag: 1.4, def: 2.2, mdef: 1.6, spd: 0.28 },
    look: { hair: 0x2a1c1c, clothes: 0xf0b838, pants: 0x8a3a2a, skin: 0x8a5a3c, accent: 0xffffff, hat: 'helm', hatColor: 0xf6dc80 },
  },
  teo: {
    id: 'teo', name: 'Teo', about: 'A clockmaker\'s apprentice. Every clock he owns is right, and none agree.',
    talent: { name: 'Good Timing', desc: 'Anything he does that moves a turn moves it half as far again.' },
    main: 'cleric', second: 'bellringer',
    base: { hp: 46, mp: 22, atk: 10, mag: 15, def: 10, mdef: 12, spd: 11 },
    grow: { hp: 8.4, mp: 3.2, atk: 1.8, mag: 2.7, def: 1.7, mdef: 2.1, spd: 0.32 },
    look: { hair: 0xe8e0d0, clothes: 0x3a8a7a, pants: 0x3a3a4a, accent: 0xf0d050, skin: 0xe8b890 },
  },
  smudge: {
    id: 'smudge', name: 'Smudge', about: 'A shadow that has lost its person, and would like them back.',
    talent: { name: 'Nobody There', desc: 'The sun never makes Smudge easier to hurt.' },
    main: 'mage', second: 'thief',
    base: { hp: 44, mp: 20, atk: 12, mag: 15, def: 9, mdef: 12, spd: 13 },
    grow: { hp: 8, mp: 3, atk: 2.2, mag: 2.7, def: 1.6, mdef: 2, spd: 0.38 },
    look: { hair: 0x3a2a5a, clothes: 0x4a3870, pants: 0x2a2040, boots: 0x1a1430, skin: 0x7a68b0, accent: 0xc8b8ff, hat: 'hood', hatColor: 0x33245a },
  },
};
export const HERO_IDS = Object.keys(HEROES) as HeroId[];
