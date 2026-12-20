/**
 * Chapter 5, The Long Night: new gear, and the Lanternrest shops. Prices and bonuses
 * are a first pass, one tier above Greyfen's (chapter 4); retune once chapter 4's gear is known.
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
  weapon('duskbane', 'Duskbane', 'sword', 4000, 46, { mag: 2 }),
  weapon('nightedge', 'Sable\'s Edge', 'sword', 0, 54, { spd: 4 }),
  weapon('lanternstaff', 'Lantern Staff', 'staff', 3600, 10, { mag: 24 }),
  weapon('morningstar', 'Morningstar', 'mace', 3800, 30, { mag: 12 }),
  weapon('moonfang', 'Moonfang', 'dagger', 3800, 38, { spd: 8 }),
  armor('nightplate', 'Night Plate', 'heavy', 4000, 38),
  armor('lampweave', 'Lampweave Robe', 'robe', 3600, 25, { mag: 12 }),
  armor('shadeleather', 'Shade Leather', 'light', 3600, 31, { spd: 3 }),
  armor('glassmail', 'Glass Mail', 'heavy', 0, 44),
  { id: 'lanterncharm', name: 'Lantern Charm', kind: 'accessory', price: 2200, bonus: { mag: 11, mp: 20 }, desc: 'MAG +11, MP +20' },
  { id: 'glowstone', name: 'Glowstone', kind: 'accessory', price: 0, bonus: { hp: 60, def: 5 }, desc: 'HP +60, DEF +5' },
  { id: 'fangtooth', name: 'Hollowfang Tooth', kind: 'accessory', price: 0, bonus: { atk: 8, spd: 4 }, desc: 'ATK +8, SPD +4' },
  { id: 'bellcharm', name: 'Silent Bell', kind: 'accessory', price: 0, bonus: { mag: 9, def: 4 }, desc: 'MAG +9, DEF +4' },
  { id: 'moonpearl', name: 'Moon Pearl', kind: 'accessory', price: 0, bonus: { mag: 10, mp: 25, def: 4 }, desc: 'MAG +10, MP +25, DEF +4' },
  { id: 'beaconring', name: 'Beacon Ring', kind: 'accessory', price: 0, bonus: { mag: 8, spd: 4, hp: 30 }, desc: 'MAG +8, SPD +4, HP +30' },
  { id: 'sablecrest', name: 'Sable\'s Crest', kind: 'key', price: 0, desc: 'A black iron badge: a broken sun. Taken from Sable.' },
];

export const SHOPS5: Record<string, string[]> = {
  lanternItems: ['megatonic', 'tonic', 'salve', 'hiether', 'ether', 'plume', 'antidote', 'sunflask', 'smokeball'],
  lanternSmith: ['duskbane', 'lanternstaff', 'morningstar', 'moonfang', 'nightplate', 'lampweave', 'shadeleather', 'lanterncharm'],
};
