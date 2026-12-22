/** Chapter 9, Duskhold: gear, keys, and the two shops of Lastlight (the quartermaster's, and Ansa's dawn-forged work, dear on purpose). */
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

export const ITEMS9: Item[] = [
  // the quartermaster at Lastlight
  weapon('allyblade', 'Alliance Blade', 'sword', 12500, 82, { mag: 4 }),
  weapon('watchstaff', 'Watchfire Staff', 'staff', 12000, 18, { mag: 49 }),
  weapon('campmace', 'Mercy Hammer', 'mace', 12000, 53, { mag: 28 }),
  weapon('scoutknife', 'Scout\'s Kris', 'dagger', 12000, 71, { spd: 13 }),
  armor('allyplate', 'Alliance Plate', 'heavy', 12500, 69),
  armor('watchrobe', 'Watchfire Robe', 'robe', 11500, 43, { mag: 24 }),
  armor('scoutcoat', 'Scout\'s Coat', 'light', 11500, 55, { spd: 8 }),
  // Ansa's dawn-forged work
  weapon('daybreaker', 'Daybreaker', 'sword', 30000, 92, { mag: 8 }),
  weapon('dawnstaff', 'Staff of First Light', 'staff', 30000, 20, { mag: 55 }),
  weapon('dawnmace', 'Morningbell', 'mace', 28000, 58, { mag: 32 }),
  weapon('dawnfang', 'Sliver of Dawn', 'dagger', 28000, 80, { spd: 15 }),
  { ...armor('dawnplate', 'Dawnforged Plate', 'heavy', 30000, 76), bonus: { def: 76, hp: 50 }, desc: 'DEF +76, HP +50' },
  armor('dawnrobe', 'Dawnwoven Robe', 'robe', 28000, 48, { mag: 28 }),
  armor('dawnleather', 'Dawntouched Leather', 'light', 28000, 61, { spd: 10 }),
  // found on the way up
  weapon('duskiron', 'Duskiron Sword', 'sword', 0, 87, { mag: 4 }),
  weapon('silverstaff', 'Silvered Staff', 'staff', 0, 19, { mag: 52 }),
  weapon('lastwordmace', 'The Last Word', 'mace', 0, 56, { mag: 30 }),
  weapon('minutehand', 'Minute Hand', 'dagger', 0, 76, { spd: 15 }),
  armor('gatemail', 'Gatekeeper\'s Mail', 'heavy', 0, 73),
  armor('silverrobe', 'Mirrorsilk Robe', 'robe', 0, 46, { mag: 26 }),
  armor('sleeplesscoat', 'Sleepless Coat', 'light', 0, 58, { spd: 10 }),
  { id: 'lamplighterring', name: 'Lamplighter\'s Ring', kind: 'accessory', price: 0, bonus: { mag: 18, mp: 40 }, desc: 'MAG +18, MP +40' },
  { id: 'chainlink', name: 'Broken Link', kind: 'accessory', price: 0, bonus: { atk: 16, def: 6 }, desc: 'ATK +16, DEF +6' },
  { id: 'stoppedwatch', name: 'Stopped Watch', kind: 'accessory', price: 0, bonus: { spd: 14, hp: 40 }, desc: 'SPD +14, HP +40' },
  // rewards
  { id: 'riderspur', name: 'Black Spur', kind: 'accessory', price: 0, bonus: { atk: 18, spd: 8 }, desc: 'ATK +18, SPD +8' },
  { id: 'answerstone', name: 'Answering Stone', kind: 'accessory', price: 0, bonus: { atk: 14, mag: 20, def: 10, hp: 80 }, desc: 'ATK +14, MAG +20, DEF +10, HP +80' },
  { id: 'scoutbadge', name: 'Alder\'s Thanks', kind: 'accessory', price: 0, bonus: { hp: 140, def: 8 }, desc: 'HP +140, DEF +8' },
  { id: 'ramhorn', name: 'Gatebreaker\'s Horn', kind: 'accessory', price: 0, bonus: { def: 17, hp: 40 }, desc: 'DEF +17, HP +40' },
  { id: 'sootveil', name: 'Clean Veil', kind: 'accessory', price: 0, bonus: { mag: 18, def: 6 }, desc: 'MAG +18, DEF +6' },
  { id: 'watchmedal', name: 'Night Watch Medal', kind: 'accessory', price: 0, bonus: { atk: 14, spd: 7 }, desc: 'ATK +14, SPD +7' },
  // keys
  { id: 'causewaykey', name: 'Gatehouse Key', kind: 'key', price: 0, desc: 'Sable\'s old key to the gatehouse of Duskhold. She never gave it back.' },
  { id: 'nightnote', name: 'Morvane\'s Note', kind: 'key', price: 0, desc: '"I walk the corridor to stay awake. When it is as it was, I go on. When it is not, I turn round."' },
];

export const SHOPS9: Record<string, string[]> = {
  lastArms: ['allyblade', 'watchstaff', 'campmace', 'scoutknife', 'allyplate', 'watchrobe', 'scoutcoat'],
  lastItems: ['megatonic', 'elixir', 'salve', 'hiether', 'ether', 'plume', 'antidote', 'sunflask', 'fireflask', 'rimeflask', 'smokeball'],
  lastDawn: ['daybreaker', 'dawnstaff', 'dawnmace', 'dawnfang', 'dawnplate', 'dawnrobe', 'dawnleather'],
};
