/**
 * Chapter 10, Daybreak: the last gear in the game. Brindle's market sells one tier above what chapter 9 hands out
 * (sword ATK 92, staff MAG 55, dagger ATK 80, mace ATK 58 / MAG 32, plate DEF 76), at prices meant to use up the gold
 * the party has piled up. The four weapons of the Dreaming, one per hero, are the best there are.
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

export const ITEMS10: Item[] = [
  // what every smith in Aldmere brought to Brindle
  weapon('vigilblade', 'Vigil Blade', 'sword', 28000, 97, { spd: 3 }),
  weapon('lampstaff', 'Lamplighter\'s Staff', 'staff', 28000, 22, { mag: 59 }),
  weapon('watchmace', 'Night Watch Mace', 'mace', 26000, 62, { mag: 35 }),
  weapon('thresholdknife', 'Threshold Knife', 'dagger', 26000, 84, { spd: 16 }),
  armor('vigilplate', 'Vigil Plate', 'heavy', 30000, 80),
  armor('vigilrobe', 'Hearthwool Robe', 'robe', 28000, 51, { mag: 30 }),
  armor('vigilcoat', 'Night Watch Coat', 'light', 28000, 65, { spd: 9 }),
  { id: 'brindlecharm', name: 'Brindle Charm', kind: 'accessory', price: 18000, bonus: { hp: 120, def: 8 }, desc: 'HP +120, DEF +8' },
  // from the Dreaming, one for each hero who can tell the dream from the day
  weapon('firstlight', 'First Light', 'sword', 0, 108, { mag: 10, spd: 5 }),
  weapon('morningstaff', 'Good Morning', 'staff', 0, 24, { mag: 68 }),
  weapon('lullstone', 'Elder Bell', 'mace', 0, 72, { mag: 42 }),
  weapon('lastlaugh', 'Last Laugh', 'dagger', 0, 94, { spd: 20 }),
  // found on the way down
  armor('wyrmscale', 'Wyrmscale Plate', 'heavy', 0, 86),
  armor('starwoven', 'Starwoven Robe', 'robe', 0, 55, { mag: 34 }),
  armor('ribleather', 'Ribskin Coat', 'light', 0, 70, { spd: 10 }),
  // rewards
  { id: 'vigilribbon', name: 'Vigil Ribbon', kind: 'accessory', price: 0, bonus: { hp: 150, mp: 40 }, desc: 'HP +150, MP +40' },
  { id: 'abacusbead', name: 'Last Bead', kind: 'accessory', price: 0, bonus: { mag: 20, mp: 40 }, desc: 'MAG +20, MP +40' },
  { id: 'gulptooth', name: 'Gulpjaw\'s Tooth', kind: 'accessory', price: 0, bonus: { atk: 18, hp: 60 }, desc: 'ATK +18, HP +60' },
  { id: 'unlitspur', name: 'Unlit Spur', kind: 'accessory', price: 0, bonus: { atk: 12, spd: 12 }, desc: 'ATK +12, SPD +12' },
  { id: 'fourfoldknot', name: 'Fourfold Knot', kind: 'accessory', price: 0, bonus: { atk: 14, mag: 14, def: 12, spd: 6, hp: 80 }, desc: 'ATK +14, MAG +14, DEF +12, SPD +6, HP +80' },
];

export const SHOPS10: Record<string, string[]> = {
  vigilSmith: ['vigilblade', 'lampstaff', 'watchmace', 'thresholdknife', 'vigilplate', 'vigilrobe', 'vigilcoat', 'brindlecharm'],
  vigilItems: ['megatonic', 'tonic', 'salve', 'hiether', 'ether', 'plume', 'antidote', 'sunflask', 'fireflask', 'rimeflask', 'smokeball'],
};
