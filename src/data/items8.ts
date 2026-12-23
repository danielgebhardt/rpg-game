/**
 * Chapter 8, The Keeper's Truth: gear, keys, and the shops of Candlemere. Prices and bonuses are a first
 * pass, one tier above chapter 6's; check them against chapter 7's gear when the two meet.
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

export const ITEMS8: Item[] = [
  // Candlemere's old armoury
  weapon('valeblade', 'Vale Blade', 'sword', 7800, 66, { mag: 2 }),
  weapon('tallowstaff', 'Tallow Staff', 'staff', 7200, 15, { mag: 34 }),
  weapon('bellmace', 'Bell Mace', 'mace', 7200, 42, { mag: 18 }),
  weapon('wickknife', 'Wick Knife', 'dagger', 7200, 55, { spd: 9 }),
  armor('stewardplate', 'Steward\'s Plate', 'heavy', 7600, 54),
  armor('vesperrobe', 'Vesper Robe', 'robe', 6800, 35, { mag: 18 }),
  armor('ridingleather', 'Riding Leather', 'light', 6800, 44, { spd: 5 }),
  { id: 'candlecharm', name: 'Candle Charm', kind: 'accessory', price: 3800, bonus: { mag: 15, mp: 25 }, desc: 'MAG +15, MP +25' },
  // found in the manor and below it
  weapon('keepersteel', 'Keeper Steel', 'sword', 0, 77, { mag: 6 }),
  weapon('vesperstaff', 'Vesper Staff', 'staff', 0, 17, { mag: 45 }),
  weapon('nightneedle', 'Night Needle', 'dagger', 0, 66, { spd: 13 }),
  weapon('saintsbell_mace', 'Saint\'s Bell', 'mace', 0, 49, { mag: 26 }),
  armor('vesperplate', 'Vesper Plate', 'heavy', 0, 59),
  armor('moonsilver_robe', 'Moonsilver Robe', 'robe', 0, 38, { mag: 20 }),
  armor('duelist_leather', 'Duelist Leather', 'light', 0, 48, { spd: 6 }),
  armor('keepersmail', 'Keepers\' Mail', 'heavy', 0, 62, { mag: 6 }),
  { id: 'rosebrooch', name: 'Rose Brooch', kind: 'accessory', price: 0, bonus: { hp: 80, def: 5 }, desc: 'HP +80, DEF +5' },
  { id: 'duskwardcharm', name: 'Duskward Charm', kind: 'accessory', price: 0, bonus: { def: 10, mag: 10, hp: 40 }, desc: 'DEF +10, MAG +10, HP +40' },
  // rewards
  { id: 'eliannering', name: 'Elianne\'s Ring', kind: 'accessory', price: 0, bonus: { mag: 16, mp: 30, hp: 40 }, desc: 'MAG +16, MP +30, HP +40' },
  { id: 'firstbell', name: 'The First Bell', kind: 'accessory', price: 0, bonus: { atk: 10, mag: 12, def: 8, hp: 60 }, desc: 'ATK +10, MAG +12, DEF +8, HP +60' },
  { id: 'ropecharm', name: 'Cut Noose', kind: 'accessory', price: 0, bonus: { atk: 13, spd: 4 }, desc: 'ATK +13, SPD +4' },
  { id: 'weepinghelm', name: 'Dry-Eyed Visor', kind: 'accessory', price: 0, bonus: { def: 13, hp: 30 }, desc: 'DEF +13, HP +30' },
  { id: 'mothlamp', name: 'Moth Lamp', kind: 'accessory', price: 0, bonus: { mag: 14, spd: 4 }, desc: 'MAG +14, SPD +4' },
  // masterworks: what Penrose can make once his forge is lit again (the village restoration)
  { ...armor('wardenplate', 'Warden\'s Masterwork', 'heavy', 24000, 65), bonus: { def: 65, hp: 40 }, desc: 'DEF +65, HP +40' },
  armor('duskweave', 'Duskweave Robe', 'robe', 24000, 41, { mag: 23 }),
  armor('valewalker', 'Valewalker Coat', 'light', 24000, 52, { spd: 8 }),
  { id: 'candlemerechime', name: 'Candlemere Chime', kind: 'accessory', price: 0, bonus: { hp: 110, mp: 30, spd: 6 }, desc: 'HP +110, MP +30, SPD +6' },
  { id: 'duchessbell', name: 'Duchess\'s Bell', kind: 'accessory', price: 0, bonus: { spd: 9, hp: 30 }, desc: 'SPD +9, HP +30' },
  // keys
  { id: 'ironkey', name: 'Vesper Key', kind: 'key', price: 0, desc: 'A cold iron key with a candle on the bow. Sable stole it from Morvane\'s own ring.' },
  { id: 'glasskey', name: 'Glasshouse Key', kind: 'key', price: 0, desc: 'A little brass key on a green ribbon. It opens Lady Elianne\'s glasshouse.' },
  { id: 'plotkey', name: 'Plot Key', kind: 'key', price: 0, desc: 'Hidden in the clock that stopped. It opens the family plot at Vesperholt.' },
  { id: 'whiterose', name: 'White Rose', kind: 'key', price: 0, desc: 'The last of Lady Elianne\'s roses, for Hesper.' },
];

export const SHOPS8: Record<string, string[]> = {
  candleForge: ['wardenplate', 'duskweave', 'valewalker', 'valeblade', 'tallowstaff', 'bellmace', 'wickknife', 'stewardplate', 'vesperrobe', 'ridingleather', 'candlecharm'],
  candleItems: ['megatonic', 'tonic', 'salve', 'hiether', 'ether', 'plume', 'antidote', 'sunflask', 'fireflask', 'smokeball'],
  candleSmith: ['valeblade', 'tallowstaff', 'bellmace', 'wickknife', 'stewardplate', 'vesperrobe', 'ridingleather', 'candlecharm'],
};
