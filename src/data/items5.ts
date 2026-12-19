/**
 * Chapter 5, The Long Night: new gear, a holy flask, and the Lanternrest shops. Prices and bonuses
 * are a first pass, one tier above the Ashforge (chapter 3); retune once chapter 4's gear is known.
 */
import type { Item } from './items';

const weapon = (id: string, name: string, w: NonNullable<Item['weapon']>, price: number, atk: number, extra: { mag?: number; spd?: number } = {}): Item => ({
  id,
  name,
  kind: 'weapon',
  weapon: w,
  price,
  bonus: { atk, ...extra },
  desc: `ATK +${atk}${extra.mag ? `, MAG +${extra.mag}` : ''}${extra.spd ? `, SPD +${extra.spd}` : ''}`,
});
const armor = (id: string, name: string, a: NonNullable<Item['armor']>, price: number, def: number, extra: { mag?: number; spd?: number } = {}): Item => ({
  id,
  name,
  kind: 'armor',
  armor: a,
  price,
  bonus: { def, ...extra },
  desc: `DEF +${def}${extra.mag ? `, MAG +${extra.mag}` : ''}${extra.spd ? `, SPD +${extra.spd}` : ''}`,
});

export const ITEMS5: Item[] = [
  { id: 'sunflask', name: 'Sun Flask', kind: 'use', price: 90, desc: 'Holy light sears all foes.', effect: { damage: 80, element: 'holy', all: true }, battleOnly: true },
  weapon('duskbane', 'Duskbane', 'sword', 3200, 36, { mag: 2 }),
  weapon('nightedge', 'Sable\'s Edge', 'sword', 0, 44, { spd: 3 }),
  weapon('lanternstaff', 'Lantern Staff', 'staff', 2800, 8, { mag: 18 }),
  weapon('morningstar', 'Morningstar', 'mace', 3000, 24, { mag: 9 }),
  weapon('moonfang', 'Moonfang', 'dagger', 3100, 30, { spd: 6 }),
  armor('nightplate', 'Night Plate', 'heavy', 3400, 30),
  armor('lampweave', 'Lampweave Robe', 'robe', 3000, 19, { mag: 9 }),
  armor('shadeleather', 'Shade Leather', 'light', 3000, 24, { spd: 2 }),
  { id: 'lanterncharm', name: 'Lantern Charm', kind: 'accessory', price: 1800, bonus: { mag: 8, mp: 15 }, desc: 'MAG +8, MP +15' },
  { id: 'glowstone', name: 'Glowstone', kind: 'accessory', price: 0, bonus: { hp: 60, def: 5 }, desc: 'HP +60, DEF +5' },
  { id: 'fangtooth', name: 'Hollowfang Tooth', kind: 'accessory', price: 0, bonus: { atk: 8, spd: 4 }, desc: 'ATK +8, SPD +4' },
  { id: 'bellcharm', name: 'Silent Bell', kind: 'accessory', price: 0, bonus: { mag: 9, def: 4 }, desc: 'MAG +9, DEF +4' },
  { id: 'beaconring', name: 'Beacon Ring', kind: 'accessory', price: 0, bonus: { mag: 8, spd: 4, hp: 30 }, desc: 'MAG +8, SPD +4, HP +30' },
  { id: 'sablecrest', name: 'Sable\'s Crest', kind: 'key', price: 0, desc: 'A black iron badge: a broken sun. Taken from Sable.' },
];

export const SHOPS5: Record<string, string[]> = {
  lanternItems: ['tonic', 'salve', 'ether', 'plume', 'antidote', 'sunflask', 'smokeball'],
  lanternSmith: ['duskbane', 'lanternstaff', 'morningstar', 'moonfang', 'nightplate', 'lampweave', 'shadeleather', 'lanterncharm'],
};
