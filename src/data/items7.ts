/**
 * Chapter 7, The Dawnforge: what Cullet's glassblowers sell (one tier above Hearthwick and Tidewell), the
 * four blades and staves won in the heroes' own quests, and the First Flame.
 */
import type { Item } from './items';

const extras = (x: { mag?: number; spd?: number; hp?: number }) => `${x.mag ? `, MAG +${x.mag}` : ''}${x.spd ? `, SPD +${x.spd}` : ''}${x.hp ? `, HP +${x.hp}` : ''}`;
type Extra = { mag?: number; spd?: number; hp?: number };
const weapon = (id: string, name: string, w: NonNullable<Item['weapon']>, price: number, atk: number, extra: Extra = {}): Item => ({
  id, name, kind: 'weapon', weapon: w, price, bonus: { atk, ...extra }, desc: `ATK +${atk}${extras(extra)}`,
});
const armor = (id: string, name: string, a: NonNullable<Item['armor']>, price: number, def: number, extra: Extra = {}): Item => ({
  id, name, kind: 'armor', armor: a, price, bonus: { def, ...extra }, desc: `DEF +${def}${extras(extra)}`,
});

export const ITEMS7: Item[] = [
  // Cullet
  weapon('cullsword', 'Clearglass Sword', 'sword', 7200, 62, { spd: 2 }),
  weapon('blowpipe', 'Gaffer\'s Pipe', 'staff', 6800, 13, { mag: 33 }),
  weapon('kilnmace', 'Kiln Mace', 'mace', 6800, 40, { mag: 18 }),
  weapon('glassfang', 'Glass Fang', 'dagger', 6800, 52, { spd: 9 }),
  armor('annealplate', 'Annealed Plate', 'heavy', 7200, 49),
  armor('spunrobe', 'Spun-Glass Robe', 'robe', 6600, 33, { mag: 16 }),
  armor('ashleather', 'Ash Leather', 'light', 6600, 40, { spd: 5 }),
  { id: 'lensring', name: 'Lens Ring', kind: 'accessory', price: 4200, bonus: { mag: 14, mp: 25 }, desc: 'MAG +14, MP +25' },
  { id: 'forgegloves', name: 'Forge Gloves', kind: 'accessory', price: 4200, bonus: { atk: 10, def: 5 }, desc: 'ATK +10, DEF +5' },
  { id: 'rimeflask', name: 'Rime Flask', kind: 'use', price: 160, desc: 'Bitter ice on all foes.', effect: { damage: 170, element: 'ice', all: true }, battleOnly: true },
  // the heroes' own
  weapon('aldricsoath', 'Aldric\'s Oath', 'sword', 0, 72, { spd: 4 }),
  weapon('firstspark', 'Staff of First Light', 'staff', 0, 14, { mag: 41 }),
  weapon('mercy', 'Mercy', 'mace', 0, 46, { mag: 23 }),
  weapon('blacksail', 'Blacksail', 'dagger', 0, 62, { spd: 12 }),
  // rewards
  { id: 'queensglass', name: 'Queen\'s Hand Glass', kind: 'accessory', price: 0, bonus: { mag: 14, def: 8, spd: 4 }, desc: 'MAG +14, DEF +8, SPD +4' },
  { id: 'magpiefeather', name: 'Magpie Feather', kind: 'accessory', price: 0, bonus: { spd: 9, atk: 7 }, desc: 'SPD +9, ATK +7' },
  { id: 'follystopper', name: 'Folly\'s Stopper', kind: 'accessory', price: 0, bonus: { hp: 90, def: 7 }, desc: 'HP +90, DEF +7' },
  { id: 'bellowstusk', name: 'Bellows Tusk', kind: 'accessory', price: 0, bonus: { atk: 13, hp: 30 }, desc: 'ATK +13, HP +30' },
  { id: 'glassheart', name: 'Glassheart', kind: 'accessory', price: 0, bonus: { atk: 10, mag: 10 }, desc: 'ATK +10, MAG +10' },
  { id: 'firstflame', name: 'The First Flame', kind: 'key', price: 0, desc: 'A flame no bigger than a thumb. It has been burning since before there were names.' },
];

export const SHOPS7: Record<string, string[]> = {
  culletItems: ['megatonic', 'elixir', 'salve', 'hiether', 'ether', 'plume', 'antidote', 'rimeflask', 'sunflask', 'smokeball'],
  culletSmith: ['cullsword', 'blowpipe', 'kilnmace', 'glassfang', 'annealplate', 'spunrobe', 'ashleather', 'lensring', 'forgegloves'],
};
