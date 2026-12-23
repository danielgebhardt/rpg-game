/** Things to carry: what you use, what you wear, and what somebody asked you to fetch. */
import type { Stats } from './heroes';

export type Slot = 'weapon' | 'armor';
export interface Item {
  id: string;
  name: string;
  desc: string;
  kind: 'use' | Slot | 'key';
  price?: number;
  // what using it does
  target?: 'ally' | 'deadAlly';
  hp?: number;
  mp?: number;
  cure?: boolean;
  revive?: number;
  /** what wearing it adds. Any hero can wear anything: callings change, gear shouldn't get in the way */
  stats?: Partial<Stats>;
}

const list: Item[] = [
  { id: 'tonic', name: 'Tonic', kind: 'use', price: 12, desc: 'Restores 40 HP to one ally.', target: 'ally', hp: 40 },
  { id: 'strongtonic', name: 'Strong Tonic', kind: 'use', price: 45, desc: 'Restores 100 HP to one ally.', target: 'ally', hp: 100 },
  { id: 'coolwater', name: 'Cool Water', kind: 'use', price: 30, desc: 'Restores 20 MP to one ally.', target: 'ally', mp: 20 },
  { id: 'bitterleaf', name: 'Bitterleaf', kind: 'use', price: 8, desc: 'Cures poison, sleep and slowness.', target: 'ally', cure: true },
  { id: 'smelling', name: 'Smelling Salts', kind: 'use', price: 40, desc: 'Brings a fallen ally back with half their HP.', target: 'deadAlly', revive: 0.5 },
  { id: 'boathook', name: 'Boat Hook', kind: 'weapon', price: 20, desc: 'For boats. Mostly.', stats: { atk: 3 } },
  { id: 'gaff', name: 'Fishing Gaff', kind: 'weapon', price: 90, desc: 'A long hook with a point to make.', stats: { atk: 7 } },
  { id: 'tallow', name: 'Tallow Wand', kind: 'weapon', price: 90, desc: 'A candle that was never lit, and minds.', stats: { atk: 2, mag: 7 } },
  { id: 'keeperspole', name: 'Keeper\'s Pole', kind: 'weapon', price: 260, desc: 'For reaching high wicks. Good at both ends.', stats: { atk: 9, mag: 5 } },
  { id: 'oilskin', name: 'Oilskin Coat', kind: 'armor', price: 20, desc: 'Keeps off rain and, to a point, crabs.', stats: { def: 3, mdef: 2 } },
  { id: 'corkvest', name: 'Cork Vest', kind: 'armor', price: 80, desc: 'It floats. It also takes a knock.', stats: { def: 7, mdef: 3 } },
  { id: 'smokedcloak', name: 'Smoked Cloak', kind: 'armor', price: 95, desc: 'Cured over a slow fire. Light slides off it.', stats: { def: 4, mdef: 8 } },
  { id: 'crabplate', name: 'Pinch Plate', kind: 'armor', desc: 'Somebody large is going to miss this.', stats: { def: 11, mdef: 5, spd: -1 } },
  { id: 'seaglass', name: 'Sea Glass', kind: 'key', desc: 'Worn smooth, with a bit of light still in it. Three pieces strengthen a charm at a campfire, then six.' },
  { id: 'almanac', name: 'Sun Almanac', kind: 'key', desc: 'Every sunrise for a hundred years, worked out in advance. It used to be right.' },
  { id: 'clapper', name: 'Bell Clapper', kind: 'key', desc: 'The tongue of a big bell. It has been in the sea.' },
  { id: 'rooster', name: 'Admiral', kind: 'key', desc: 'A rooster, under one arm. He has stopped crowing on principle.' },
];
export const ITEMS: Record<string, Item> = Object.fromEntries(list.map((i) => [i.id, i]));
export const SLOTS: Slot[] = ['weapon', 'armor'];

export const SHOPS: Record<string, { name: string; stock: string[] }> = {
  portwyn: { name: 'Harbour Store', stock: ['tonic', 'coolwater', 'bitterleaf', 'smelling', 'gaff', 'tallow', 'corkvest', 'smokedcloak'] },
};
