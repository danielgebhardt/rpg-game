/** Items: consumables, equipment and key items. */
import type { ArmorKind, Stats, WeaponKind } from './classes';
import type { Element } from './skills';
import type { Perk } from './shards';
import { CUTS, GIFTS } from './gifts';
import { ITEMS5, SHOPS5 } from './items5';
import { ITEMS6, SHOPS6 } from './items6';
import { ITEMS7, SHOPS7 } from './items7';
import { ITEMS8, SHOPS8 } from './items8';
import { ITEMS9, SHOPS9 } from './items9';
import { ITEMS10, SHOPS10 } from './items10';

export type ItemKind = 'use' | 'weapon' | 'armor' | 'accessory' | 'key';

export interface Item {
  id: string;
  name: string;
  kind: ItemKind;
  price: number;
  desc: string;
  /** consumables */
  effect?: { hp?: number; mp?: number; cure?: boolean; revive?: number; damage?: number; element?: Element; escape?: boolean; all?: boolean; /** a seed: stats the eater keeps for good */ grow?: Partial<Stats> };
  /** used from the menu, not in a battle */
  fieldOnly?: boolean;
  battleOnly?: boolean;
  /** equipment */
  weapon?: WeaponKind;
  armor?: ArmorKind;
  bonus?: Partial<Stats>;
  /** a rule of its own the wearer gets (gifts.ts) */
  perk?: Perk;
  /** late armour: the share of damage it takes off every hit */
  cut?: number;
}

const use = (id: string, name: string, price: number, desc: string, effect: Item['effect'], battleOnly = false): Item => ({ id, name, kind: 'use', price, desc, effect, battleOnly });
const weapon = (id: string, name: string, w: WeaponKind, price: number, atk: number, extra: Partial<Stats> = {}): Item => ({
  id,
  name,
  kind: 'weapon',
  weapon: w,
  price,
  bonus: { atk, ...extra },
  desc: `ATK +${atk}${extra.mag ? `, MAG +${extra.mag}` : ''}${extra.spd ? `, SPD +${extra.spd}` : ''}`,
});
const armor = (id: string, name: string, a: ArmorKind, price: number, def: number, extra: Partial<Stats> = {}): Item => ({
  id,
  name,
  kind: 'armor',
  armor: a,
  price,
  bonus: { def, ...extra },
  desc: `DEF +${def}${extra.mag ? `, MAG +${extra.mag}` : ''}${extra.hp ? `, HP +${extra.hp}` : ''}`,
});
const acc = (id: string, name: string, price: number, bonus: Partial<Stats>, desc: string): Item => ({ id, name, kind: 'accessory', price, bonus, desc });
const key = (id: string, name: string, desc: string): Item => ({ id, name, kind: 'key', price: 0, desc });

const list: Item[] = [
  use('herb', 'Herb', 8, 'Restores 40 HP.', { hp: 40 }),
  use('tonic', 'Tonic', 40, 'Restores 150 HP.', { hp: 150 }),
  use('salve', 'Grand Salve', 220, 'Restores all HP.', { hp: 9999 }),
  use('ether', 'Ether', 60, 'Restores 25 MP.', { mp: 25 }),
  use('antidote', 'Antidote', 6, 'Cures poison, sleep and doom.', { cure: true }),
  use('plume', 'Phoenix Plume', 120, 'Revives a fallen ally.', { revive: 0.5 }),
  use('elixir', 'Elixir', 800, 'Restores all HP and MP.', { hp: 9999, mp: 999 }),
  use('fireflask', 'Fire Flask', 30, 'Burns all foes.', { damage: 45, element: 'fire', all: true }, true),
  use('frostflask', 'Frost Flask', 45, 'Freezes all foes.', { damage: 55, element: 'ice', all: true }, true),
  use('smokeball', 'Smoke Ball', 25, 'Escape from a battle.', { escape: true }, true),
  use('megatonic', 'Hi-Tonic', 110, 'Restores 400 HP.', { hp: 400 }),
  use('hiether', 'Hi-Ether', 180, 'Restores 60 MP.', { mp: 60 }),
  use('sunflask', 'Sun Flask', 80, 'Holy light on all foes.', { damage: 90, element: 'holy', all: true }, true),

  // found in chests, never sold: what they add stays (Hero.grown)
  { id: 'sunseed', name: 'Sun Seed', kind: 'use', price: 0, desc: 'Whoever eats it has 15 more HP for good.', effect: { grow: { hp: 15 } }, fieldOnly: true },
  { id: 'emberseed', name: 'Ember Seed', kind: 'use', price: 0, desc: 'Whoever eats it has 2 more ATK and MAG for good.', effect: { grow: { atk: 2, mag: 2 } }, fieldOnly: true },
  { id: 'stoneseed', name: 'Stone Seed', kind: 'use', price: 0, desc: 'Whoever eats it has 2 more DEF for good.', effect: { grow: { def: 2 } }, fieldOnly: true },

  weapon('shortsword', 'Short Sword', 'sword', 60, 5),
  weapon('bronzesword', 'Bronze Sword', 'sword', 180, 10),
  weapon('steelsword', 'Steel Sword', 'sword', 620, 18),
  weapon('runeblade', 'Rune Blade', 'sword', 1600, 28, { mag: 4 }),
  weapon('oakstaff', 'Oak Staff', 'staff', 50, 2, { mag: 3 }),
  weapon('ashstaff', 'Ash Staff', 'staff', 260, 4, { mag: 7 }),
  weapon('moonstaff', 'Moon Staff', 'staff', 900, 6, { mag: 13 }),
  weapon('club', 'Club', 'mace', 50, 4),
  weapon('ironmace', 'Iron Mace', 'mace', 240, 9, { mag: 2 }),
  weapon('holymace', 'Holy Mace', 'mace', 980, 16, { mag: 6 }),
  weapon('knife', 'Knife', 'dagger', 50, 5, { spd: 1 }),
  weapon('dirk', 'Dirk', 'dagger', 280, 11, { spd: 2 }),
  weapon('fang', 'Viper Fang', 'dagger', 1100, 20, { spd: 4 }),
  // after the end: for every quest and bounty done, and for every memory beaten (rematch.ts)
  weapon('dawnsword', 'Dawnbringer', 'sword', 0, 116, { mag: 10, spd: 8 }),
  weapon('starrod', 'Star Rod', 'staff', 0, 26, { mag: 74 }),
  // chapter 4
  weapon('mithrilsword', 'Mithril Sword', 'sword', 2400, 38),
  weapon('sorcstaff', 'Sorcerer Staff', 'staff', 2200, 8, { mag: 18 }),
  weapon('runemace', 'Rune Mace', 'mace', 2300, 24, { mag: 9 }),
  weapon('nightfang', 'Night Fang', 'dagger', 2300, 31, { spd: 6 }),
  weapon('gullkiss', "Gull's Kiss", 'dagger', 0, 40, { spd: 8 }),
  weapon('prismrod', 'Prism Rod', 'staff', 0, 10, { mag: 26 }),
  weapon('lumenmace', 'Lumen Mace', 'mace', 0, 30, { mag: 12 }),
  weapon('minersaxe', 'Delver\'s Blade', 'sword', 0, 44, { spd: 2 }),

  armor('tunic', 'Tunic', 'light', 30, 3),
  armor('cloth', 'Cloth Robe', 'robe', 30, 2, { mag: 1 }),
  armor('leather', 'Leather Vest', 'light', 120, 6),
  armor('chain', 'Chain Mail', 'heavy', 400, 12),
  armor('plate', 'Plate Armor', 'heavy', 1400, 22),
  armor('silkrobe', 'Silk Robe', 'robe', 300, 7, { mag: 3 }),
  armor('sagerobe', 'Sage Robe', 'robe', 1200, 14, { mag: 6 }),
  armor('scale', 'Scale Vest', 'light', 520, 11),
  armor('drakescale', 'Drake Scale', 'light', 0, 20, { spd: 2 }),
  armor('shadowgarb', 'Shadow Garb', 'light', 1300, 17),
  armor('mithrilmail', 'Mithril Mail', 'heavy', 2400, 30),
  armor('mysticrobe', 'Mystic Robe', 'robe', 2100, 19, { mag: 9 }),
  armor('nightgarb', 'Night Garb', 'light', 2200, 24),
  armor('moonmail', 'Moon Mail', 'heavy', 0, 36, { hp: 30 }),

  acc('ring', 'Copper Ring', 150, { def: 2 }, 'DEF +2'),
  acc('charm', 'Swift Charm', 400, { spd: 5 }, 'SPD +5'),
  acc('amulet', 'Sage Amulet', 600, { mag: 6, mp: 10 }, 'MAG +6, MP +10'),
  acc('bracer', 'Power Bracer', 600, { atk: 6 }, 'ATK +6'),
  acc('featherboots', 'Feather Boots', 0, { spd: 8 }, 'SPD +8'),
  acc('tidering', 'Tide Ring', 0, { def: 5, hp: 30 }, 'DEF +5, HP +30'),
  acc('emberheart', 'Emberheart', 0, { atk: 5, mag: 5 }, 'ATK +5, MAG +5'),
  acc('pearlcharm', 'Pearl Charm', 0, { mag: 5, mp: 15 }, 'MAG +5, MP +15'),
  acc('keeperband', "Keeper's Band", 0, { atk: 5, def: 5, spd: 3 }, 'ATK +5, DEF +5, SPD +3'),
  acc('aldriclocket', "Aldric's Locket", 0, { atk: 3, def: 3, hp: 30 }, 'ATK +3, DEF +3, HP +30'),
  acc('heartstone', 'Heartstone', 900, { hp: 40, def: 3 }, 'HP +40, DEF +3'),
  acc('huntereye', "Hunter's Eye", 1400, { atk: 4, spd: 4 }, 'ATK +4, SPD +4'),
  acc('moonstone', 'Moonstone', 1400, { mag: 8, mp: 20 }, 'MAG +8, MP +20'),
  acc('ironheart', 'Ironheart', 0, { def: 8, hp: 40 }, 'DEF +8, HP +40'),
  acc('bogcharm', 'Bog Charm', 0, { hp: 60, mag: 4 }, 'HP +60, MAG +4'),
  acc('nightcloak', 'Night Cloak', 0, { spd: 6, def: 4 }, 'SPD +6, DEF +4'),
  acc('gloamcrown', 'Gloam Crown', 0, { atk: 6, def: 6, mag: 6, spd: 6 }, 'ATK, DEF, MAG, SPD +6'),
  acc('minerlamp', "Miner's Lamp", 0, { def: 4, mag: 4 }, 'DEF +4, MAG +4'),

  key('shard1', 'Ember Shard', 'A warm fragment of the Dawnshard.'),
  key('shard2', 'Gale Shard', 'A humming fragment of the Dawnshard.'),
  key('shard3', 'Dusk Shard', 'A cold fragment of the Dawnshard.'),
  key('keeperseal', "Keeper's Seal", 'A black wax seal: a tower under a violet eye.'),
  key('keeperlamp', "Keeper's Lamp", 'A brass lamp of the old Keepers, from the Glass Barrow. Its flame will not drown.'),
  key('minekey', 'Hollow Mine Key', 'An iron key on a leather cord, black with old coal dust.'),
  key('gullbook', 'Black Gull Ledger', 'The Black Gull\'s book of debts. Vex\'s name is on page nine.'),
  key('letter', "Elder's Letter", 'A letter of passage for Port Wyn.'),
];

/** Late armour's cut and a piece's own rule (gifts.ts), told after its numbers. */
function withRules(i: Item): Item {
  const cut = CUTS[i.id];
  const gift = GIFTS[i.id];
  if (!cut && !gift) return i;
  return { ...i, cut, perk: gift?.perk, desc: `${i.desc}${cut ? `, all damage -${Math.round(cut * 100)}%` : ''}${gift ? `. ${gift.text}` : ''}` };
}

export const ITEMS: Record<string, Item> = Object.fromEntries([...list, ...ITEMS5, ...ITEMS6, ...ITEMS7, ...ITEMS8, ...ITEMS9, ...ITEMS10].map((i) => [i.id, withRules(i)]));

export const SHOPS: Record<string, string[]> = {
  brindleItems: ['herb', 'antidote', 'ether', 'smokeball'],
  brindleSmith: ['bronzesword', 'ashstaff', 'ironmace', 'dirk', 'leather', 'silkrobe', 'ring'],
  wynItems: ['herb', 'tonic', 'antidote', 'ether', 'plume', 'fireflask', 'smokeball'],
  wynSmith: ['steelsword', 'moonstaff', 'holymace', 'fang', 'chain', 'scale', 'silkrobe', 'charm', 'bracer'],
  cinderItems: ['tonic', 'salve', 'ether', 'plume', 'antidote', 'frostflask', 'smokeball'],
  cinderSmith: ['runeblade', 'plate', 'sagerobe', 'shadowgarb', 'amulet', 'heartstone'],
  greyfenItems: ['megatonic', 'tonic', 'salve', 'hiether', 'ether', 'plume', 'antidote', 'sunflask', 'smokeball'],
  greyfenSmith: ['mithrilsword', 'sorcstaff', 'runemace', 'nightfang', 'mithrilmail', 'mysticrobe', 'nightgarb', 'huntereye', 'moonstone'],
  ...SHOPS5,
  ...SHOPS6,
  ...SHOPS7,
  ...SHOPS8,
  ...SHOPS9,
  ...SHOPS10,
};
