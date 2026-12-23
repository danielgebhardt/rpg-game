/**
 * Chapter 6, Scattered: new gear, the two new shards, and the shops of Hearthwick (north) and Tidewell
 * (south). Each half's smith sells for the pair who is there. Prices and bonuses are a first pass, one
 * tier above Lanternrest's (chapter 5).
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

export const ITEMS6: Item[] = [
  // Hearthwick (Kael and Tobin)
  weapon('frostbrand', 'Frostbrand', 'sword', 5200, 52, { mag: 2 }),
  weapon('glaciermace', 'Glacier Mace', 'mace', 4800, 34, { mag: 14 }),
  armor('rimeplate', 'Rime Plate', 'heavy', 5200, 43),
  armor('snowcloak', 'Snowcloak', 'robe', 4600, 28, { mag: 13 }),
  { id: 'furmantle', name: 'Fur Mantle', kind: 'accessory', price: 2600, bonus: { hp: 50, def: 4 }, desc: 'HP +50, DEF +4' },
  // Tidewell (Lyra and Vex)
  weapon('tidestaff', 'Tide Staff', 'staff', 4800, 12, { mag: 27 }),
  weapon('coralknife', 'Coral Knife', 'dagger', 4800, 43, { spd: 8 }),
  armor('pearlrobe', 'Pearl Robe', 'robe', 4600, 28, { mag: 14 }),
  armor('sharkskin', 'Sharkskin', 'light', 4600, 35, { spd: 4 }),
  { id: 'tidecharm', name: 'Tide Charm', kind: 'accessory', price: 2600, bonus: { mag: 12, mp: 20 }, desc: 'MAG +12, MP +20' },
  // rewards
  weapon('wintersedge', 'Winter\'s Edge', 'sword', 0, 58, { spd: 3 }),
  weapon('gullsdue', 'The Gull\'s Due', 'dagger', 0, 50, { spd: 7 }),
  { id: 'saintcenser', name: 'Saint\'s Censer', kind: 'accessory', price: 0, bonus: { mag: 12, hp: 40 }, desc: 'MAG +12, HP +40' },
  { id: 'frostfang', name: 'Frostjaw Fang', kind: 'accessory', price: 0, bonus: { atk: 9, spd: 3 }, desc: 'ATK +9, SPD +3' },
  { id: 'reefcrown', name: 'Reef Crown', kind: 'accessory', price: 0, bonus: { def: 8, mag: 6 }, desc: 'DEF +8, MAG +6' },
  { id: 'archivekey', name: 'Archivist\'s Key', kind: 'key', price: 0, desc: 'A green bronze key, cold from the sea. It opens the Sunken Archive.' },
  { id: 'shard4', name: 'Frost Shard', kind: 'key', price: 0, desc: 'A fragment of the Dawnshard, cold as a winter star.' },
  { id: 'shard5', name: 'Tide Shard', kind: 'key', price: 0, desc: 'A fragment of the Dawnshard that rises and falls like breath.' },
];

export const SHOPS6: Record<string, string[]> = {
  hearthItems: ['megatonic', 'tonic', 'salve', 'hiether', 'ether', 'plume', 'antidote', 'sunflask', 'fireflask'],
  hearthSmith: ['frostbrand', 'glaciermace', 'rimeplate', 'snowcloak', 'furmantle'],
  tideItems: ['megatonic', 'tonic', 'salve', 'hiether', 'ether', 'plume', 'antidote', 'sunflask', 'smokeball'],
  tideSmith: ['tidestaff', 'coralknife', 'pearlrobe', 'sharkskin', 'tidecharm'],
};
