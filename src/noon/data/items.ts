/** Things to carry: what you use, what you wear, and what somebody asked you to fetch. */
import type { Stats } from './heroes';
import { byId } from './byid';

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
  { id: 'deeptonic', name: 'Deep Tonic', kind: 'use', price: 160, desc: 'Restores 260 HP to one ally.', target: 'ally', hp: 260 },
  { id: 'coolwater', name: 'Cool Water', kind: 'use', price: 30, desc: 'Restores 20 MP to one ally.', target: 'ally', mp: 20 },
  { id: 'bitterleaf', name: 'Bitterleaf', kind: 'use', price: 8, desc: 'Cures poison, sleep and slowness.', target: 'ally', cure: true },
  { id: 'smelling', name: 'Smelling Salts', kind: 'use', price: 40, desc: 'Brings a fallen ally back with half their HP.', target: 'deadAlly', revive: 0.5 },
  { id: 'boathook', name: 'Boat Hook', kind: 'weapon', price: 20, desc: 'For boats. Mostly.', stats: { atk: 3 } },
  { id: 'gaff', name: 'Fishing Gaff', kind: 'weapon', price: 90, desc: 'A long hook with a point to make.', stats: { atk: 7 } },
  { id: 'tallow', name: 'Tallow Wand', kind: 'weapon', price: 90, desc: 'A candle that was never lit, and minds.', stats: { atk: 2, mag: 7 } },
  { id: 'keeperspole', name: 'Keeper\'s Pole', kind: 'weapon', price: 260, desc: 'For reaching high wicks. Good at both ends.', stats: { atk: 9, mag: 5 } },
  { id: 'marlinspike', name: 'Marlinspike', kind: 'weapon', price: 320, desc: 'For untying knots, and arguments.', stats: { atk: 13 } },
  { id: 'nightcandle', name: 'Night Candle', kind: 'weapon', price: 320, desc: 'Burns black. The shadows lean toward it.', stats: { atk: 4, mag: 13 } },
  { id: 'harpoon', name: 'Whaler\'s Harpoon', kind: 'weapon', price: 600, desc: 'Never used. The whale was very reasonable.', stats: { atk: 17, spd: 1 } },
  { id: 'dreamstaff', name: 'Dreamer\'s Staff', kind: 'weapon', price: 620, desc: 'It hums when you nod off. So do you.', stats: { atk: 5, mag: 17, mp: 6 } },
  { id: 'tuningrod', name: 'Tuning Rod', kind: 'weapon', price: 420, desc: 'Strike it, and everything else sounds late.', stats: { atk: 9, mag: 12 } },
  { id: 'guardsword', name: 'Guard\'s Sword', kind: 'weapon', price: 460, desc: 'Regulation length, and never drawn until today.', stats: { atk: 16 } },
  { id: 'sunblade', name: 'Gilded Blade', kind: 'weapon', price: 780, desc: 'Too bright to look at, which is half the idea.', stats: { atk: 19 } },
  { id: 'prismstaff', name: 'Prism Staff', kind: 'weapon', price: 800, desc: 'Splits the noon into seven smaller noons.', stats: { atk: 6, mag: 19 } },
  { id: 'longhand', name: 'The Long Hand', kind: 'weapon', price: 1300, desc: 'Off a tower clock. Reaches everything in the end.', stats: { atk: 24 } },
  { id: 'coldiron', name: 'Cold Iron', kind: 'weapon', price: 1200, desc: 'Halla made it at night. She insists that it was night.', stats: { atk: 23, spd: 1 } },
  { id: 'emberwand', name: 'Hearth Poker', kind: 'weapon', price: 1200, desc: 'It has been in a real fire, and remembers.', stats: { atk: 9, mag: 23 } },
  { id: 'glasslance', name: 'Glass Lance', kind: 'weapon', price: 1900, desc: 'It can only break once, so it makes a point of not.', stats: { atk: 28 } },
  { id: 'blowpipe', name: 'Blower\'s Pipe', kind: 'weapon', price: 1900, desc: 'Breathe out, and it stays.', stats: { atk: 10, mag: 28 } },
  { id: 'saltrake', name: 'Salt Rake', kind: 'weapon', price: 1900, desc: 'Sixty years of raking toward home.', stats: { atk: 27, spd: 2 } },
  { id: 'sunlance', name: 'Noonday Spear', kind: 'weapon', price: 2600, desc: 'A beam that somebody left on for too long.', stats: { atk: 32 } },
  { id: 'lensrod', name: 'Lens Rod', kind: 'weapon', price: 2600, desc: 'Makes small things large. Fires, for example.', stats: { atk: 11, mag: 32, mp: 4 } },
  { id: 'pruner', name: 'Long Pruner', kind: 'weapon', price: 2900, desc: 'For branches out of reach. Nothing is, now.', stats: { atk: 36 } },
  { id: 'waxwand', name: 'Beeswax Wand', kind: 'weapon', price: 2900, desc: 'Smells lovely. Burns forever.', stats: { atk: 12, mag: 36 } },
  { id: 'grafting', name: 'Grafting Knife', kind: 'weapon', price: 3600, desc: 'It joins as well as it cuts. Mostly it cuts.', stats: { atk: 40, spd: 1 } },
  { id: 'honeystaff', name: 'Honeywood Staff', kind: 'weapon', price: 3600, desc: 'Still in flower. Mind the bee.', stats: { atk: 13, mag: 40, mp: 6 } },
  { id: 'duskpike', name: 'Dusk Pike', kind: 'weapon', price: 4200, desc: 'It is longer at some times of day.', stats: { atk: 44 } },
  { id: 'umberrod', name: 'Umber Rod', kind: 'weapon', price: 4200, desc: 'Point it at a wall and make a rabbit.', stats: { atk: 14, mag: 44, mp: 4 } },
  { id: 'silhouette', name: 'Silhouette', kind: 'weapon', price: 5000, desc: 'The shadow of a very good sword.', stats: { atk: 48, spd: 2 } },
  { id: 'nightwick', name: 'Nightwick', kind: 'weapon', price: 5000, desc: 'Burns black. You can read by it, if you know the book.', stats: { atk: 15, mag: 48, mp: 8 } },
  { id: 'cutlass8', name: 'Tidesman\'s Cutlass', kind: 'weapon', price: 7400, desc: 'It has been waiting a year for the water.', stats: { atk: 64 } },
  { id: 'pitchpipe', name: 'Concert Pitch', kind: 'weapon', price: 7400, desc: 'Strike it, and the whole room looks round.', stats: { atk: 18, mag: 64, mp: 6 } },
  { id: 'moonsickle', name: 'Moon Sickle', kind: 'weapon', price: 8800, desc: 'Sharp on the inside. She uses it for cheese.', stats: { atk: 70, spd: 2 } },
  { id: 'silverlamp', name: 'Ladle of Stars', kind: 'weapon', price: 8800, desc: 'Seven of them. Do not stir.', stats: { atk: 19, mag: 70, mp: 10 } },
  { id: 'saber7', name: 'Dress Saber', kind: 'weapon', price: 6200, desc: 'Only for show, they said. It shows very well.', stats: { atk: 54 } },
  { id: 'bellpull', name: 'Bell Pull', kind: 'weapon', price: 6200, desc: 'Somewhere far below, somebody gets up.', stats: { atk: 16, mag: 54, mp: 6 } },
  { id: 'carver', name: 'The Carving Knife', kind: 'weapon', price: 7400, desc: 'It has not been used for a year. It has been sharpened daily.', stats: { atk: 59, spd: 1 } },
  { id: 'nightlamp', name: 'Bedside Lamp', kind: 'weapon', price: 7400, desc: 'Turn it down low. Lower. There.', stats: { atk: 17, mag: 59, mp: 8 } },
  { id: 'oilskin', name: 'Oilskin Coat', kind: 'armor', price: 20, desc: 'Keeps off rain and, to a point, crabs.', stats: { def: 3, mdef: 2 } },
  { id: 'corkvest', name: 'Cork Vest', kind: 'armor', price: 80, desc: 'It floats. It also takes a knock.', stats: { def: 7, mdef: 3 } },
  { id: 'smokedcloak', name: 'Smoked Cloak', kind: 'armor', price: 95, desc: 'Cured over a slow fire. Light slides off it.', stats: { def: 4, mdef: 8 } },
  { id: 'crabplate', name: 'Pinch Plate', kind: 'armor', price: 240, desc: 'Somebody large is going to miss this.', stats: { def: 11, mdef: 5, spd: -1 } },
  { id: 'sailcoat', name: 'Sailcloth Coat', kind: 'armor', price: 300, desc: 'Double stitched, against weather that is not coming.', stats: { def: 12, mdef: 7 } },
  { id: 'quiltcoat', name: 'Night Quilt', kind: 'armor', price: 310, desc: 'Half a bed. Kind to those who cast spells.', stats: { def: 8, mdef: 14 } },
  { id: 'starcoat', name: 'Star Coat', kind: 'armor', price: 640, desc: 'Cut from a chart of a sky that used to turn.', stats: { def: 13, mdef: 16, mp: 6 } },
  { id: 'shiplog', name: 'Ship\'s Log', kind: 'key', desc: 'The last entry says: "Having a sit down."' },
  { id: 'letter', name: 'Ines\'s Letter', kind: 'key', desc: 'Folded very small. It is only one question.' },
  { id: 'coffee', name: 'Pim\'s Coffee', kind: 'key', desc: 'The spoon is standing up in it.' },
  { id: 'guardplate', name: 'Guard\'s Plate', kind: 'armor', price: 460, desc: 'Gold on the outside. Iron where it counts.', stats: { def: 16, mdef: 7 } },
  { id: 'whitemail', name: 'White Mail', kind: 'armor', price: 740, desc: 'Keeps the sun off. It is technically a building.', stats: { def: 18, mdef: 11 } },
  { id: 'gauzerobe', name: 'Gauze Robe', kind: 'armor', price: 740, desc: 'So light that it has to be tied down.', stats: { def: 12, mdef: 19, mp: 4 } },
  { id: 'noonmail', name: 'Captain\'s Second Best', kind: 'armor', price: 1300, desc: 'Polished every hour, for four hundred days.', stats: { def: 23, mdef: 14 } },
  { id: 'smithapron', name: 'Smith\'s Coat', kind: 'armor', price: 1150, desc: 'Leather, scorched, and very sure of itself.', stats: { def: 20, mdef: 20 } },
  { id: 'kilncoat', name: 'Kiln Coat', kind: 'armor', price: 1800, desc: 'You could stand in an oven in it. People do.', stats: { def: 27, mdef: 17 } },
  { id: 'mirrorcloak', name: 'Mirror Cloak', kind: 'armor', price: 1800, desc: 'A hundred little windows, all looking out.', stats: { def: 18, mdef: 28, mp: 4 } },
  { id: 'barkmail', name: 'Bark Mail', kind: 'armor', price: 2700, desc: 'It grew that way. It is still growing.', stats: { def: 34, mdef: 21 } },
  { id: 'petalcoat', name: 'Petal Coat', kind: 'armor', price: 2700, desc: 'One petal, folded twice.', stats: { def: 23, mdef: 34, mp: 6 } },
  { id: 'waxmail', name: 'Waxed Plate', kind: 'armor', price: 3400, desc: 'Six-sided, all the way through.', stats: { def: 36, mdef: 27 } },
  { id: 'duskmail', name: 'Dusk Mail', kind: 'armor', price: 3900, desc: 'It weighs whatever you weigh.', stats: { def: 41, mdef: 26 } },
  { id: 'linecoat', name: 'Lined Coat', kind: 'armor', price: 3900, desc: 'Only the lining. The coat is upstairs.', stats: { def: 28, mdef: 41, mp: 6 } },
  { id: 'captaincoat', name: 'The Captain\'s Other Coat', kind: 'armor', price: 4800, desc: 'Never polished. Never needed to be.', stats: { def: 43, mdef: 34 } },
  { id: 'oilskin8', name: 'Night Oilskin', kind: 'armor', price: 7000, desc: 'Black, so that nobody has to see what is on it.', stats: { def: 60, mdef: 40 } },
  { id: 'choirgown', name: 'Choir Gown', kind: 'armor', price: 7000, desc: 'Handed down since before the dark. One size fits nobody.', stats: { def: 42, mdef: 60, mp: 8 } },
  { id: 'moonmail', name: 'Moonmail', kind: 'armor', price: 8400, desc: 'It weighs about a sixth of what it ought to.', stats: { def: 68, mdef: 50, spd: 1 } },
  { id: 'livery', name: 'Full Livery', kind: 'armor', price: 5800, desc: 'Sixty buttons, and every one of them is armor.', stats: { def: 50, mdef: 32 } },
  { id: 'dinnercoat', name: 'Dinner Coat', kind: 'armor', price: 5800, desc: 'Nothing bad has ever happened to anyone in one of these.', stats: { def: 34, mdef: 50, mp: 8 } },
  { id: 'aurelplate', name: 'The Captain\'s Best', kind: 'armor', price: 7000, desc: 'He says that it never fitted. It fits.', stats: { def: 53, mdef: 42 } },
  { id: 'boathook9', name: 'Gutter Pole', kind: 'weapon', price: 9200, desc: 'For fetching things down. Works on nearly everything.', stats: { atk: 76 } },
  { id: 'windwand', name: 'Lost Umbrella', kind: 'weapon', price: 9200, desc: 'There is a name on the handle. It says "Property of the wind".', stats: { atk: 21, mag: 76, mp: 8 } },
  { id: 'cockspur', name: 'Vane Spear', kind: 'weapon', price: 10800, desc: 'Points where you do. It used to be the other way about.', stats: { atk: 83, spd: 1 } },
  { id: 'sunbeam9', name: 'Loose Sunbeam', kind: 'weapon', price: 10800, desc: 'It came through a keyhole. Nobody has asked for it back.', stats: { atk: 22, mag: 83, mp: 12 } },
  { id: 'patchmail', name: 'Patchwork Coat', kind: 'armor', price: 8800, desc: 'Nineteen umbrellas, and one very patient person.', stats: { def: 71, mdef: 50 } },
  { id: 'cloudgown', name: 'Cloud Gown', kind: 'armor', price: 8800, desc: 'Wring it out before you sit down.', stats: { def: 50, mdef: 71, mp: 10 } },
  { id: 'gildmail', name: 'Gilt Mail', kind: 'armor', price: 10400, desc: 'The front of it is perfect. There was never anybody behind it.', stats: { def: 80, mdef: 62 } },
  { id: 'lampiron', name: 'Lamplighter\'s Pole', kind: 'weapon', price: 12000, desc: 'Long enough to reach. That is most of lamplighting.', stats: { atk: 85 } },
  { id: 'batonten', name: 'Conductor\'s Baton', kind: 'weapon', price: 12000, desc: 'Point it at anything and it comes in on the beat.', stats: { atk: 23, mag: 85, mp: 10 } },
  { id: 'dyefork', name: 'Dyer\'s Fork', kind: 'weapon', price: 14000, desc: 'Red to the elbow. So was everyone who ever held it.', stats: { atk: 93, spd: 1 } },
  { id: 'bedsidelamp', name: 'Landing Light', kind: 'weapon', price: 14000, desc: 'It has been on all this time. Somebody must have been expected.', stats: { atk: 24, mag: 93, mp: 14 } },
  { id: 'eveningwear', name: 'Evening Wear', kind: 'armor', price: 11600, desc: 'It has tails. They are chain mail.', stats: { def: 81, mdef: 57 } },
  { id: 'duskgown', name: 'Twilight Gown', kind: 'armor', price: 11600, desc: 'It has changed color twice while you were looking.', stats: { def: 57, mdef: 81, mp: 12 } },
  { id: 'dressinggown', name: 'A Very Good Dressing Gown', kind: 'armor', price: 13400, desc: 'Gold cord, deep pockets. It has only ever been worn on the way to bed.', stats: { def: 90, mdef: 74 } },
  { id: 'firststar', name: 'Star Shawl', kind: 'armor', price: 13400, desc: 'One stitch to make a wish on, right at the front.', stats: { def: 70, mdef: 90, mp: 14 } },
  { id: 'oddboot', name: 'An Odd Boot', kind: 'key', desc: 'The right one. It has OSK painted inside.' },
  { id: 'oddsock', name: 'An Odd Mitten', kind: 'key', desc: 'Very small. On a string, with nothing on the other end.' },
  { id: 'oddglove', name: 'An Odd Glove', kind: 'key', desc: 'White, with gold stitching. A captain\'s.' },
  { id: 'invitation', name: 'Invitations', kind: 'key', desc: 'Three cards with gold edges. "Dinner. This evening. Do come. H."' },
  { id: 'stonechair', name: 'Halla\'s Chair', kind: 'key', desc: 'Bronze, and much too heavy, and exactly the right height.' },
  { id: 'marigold', name: 'Marigold', kind: 'key', desc: 'The yellow at the start of an evening.' },
  { id: 'saffron', name: 'Saffron', kind: 'key', desc: 'The gold in the middle of an evening.' },
  { id: 'rosehip', name: 'Rosehips', kind: 'key', desc: 'The red at the end of an evening.' },
  { id: 'smokedglass', name: 'Smoked Glass', kind: 'key', desc: 'Dark enough to look at the sun through. The tower\'s door likes it.' },
  { id: 'seaglass', name: 'Sea Glass', kind: 'key', desc: 'Worn smooth, with a bit of light still in it. Three pieces strengthen a charm at a campfire, then six.' },
  { id: 'almanac', name: 'Sun Almanac', kind: 'key', desc: 'Every sunrise for a hundred years, worked out in advance. It used to be right.' },
  { id: 'clapper', name: 'Bell Clapper', kind: 'key', desc: 'The tongue of a big bell. It has been in the sea.' },
  { id: 'rooster', name: 'Admiral', kind: 'key', desc: 'A rooster, under one arm. He has stopped crowing on principle.' },
];
export const ITEMS: Record<string, Item> = byId(list);
export const SLOTS: Slot[] = ['weapon', 'armor'];

export const SHOPS: Record<string, { name: string; stock: string[] }> = {
  portwyn: { name: 'Harbour Store', stock: ['tonic', 'coolwater', 'bitterleaf', 'smelling', 'gaff', 'tallow', 'corkvest', 'smokedcloak'] },
  solenne: { name: 'The Golden Hour', stock: ['tonic', 'strongtonic', 'coolwater', 'bitterleaf', 'smelling', 'sunblade', 'prismstaff', 'whitemail', 'gauzerobe'] },
  forge: { name: 'Halla\'s Forge', stock: ['coldiron', 'emberwand', 'smithapron'] },
  eventide: { name: 'The Windfall', stock: ['strongtonic', 'coolwater', 'bitterleaf', 'smelling', 'pruner', 'waxwand', 'barkmail', 'petalcoat'] },
  sill: { name: 'Second Firing', stock: ['strongtonic', 'coolwater', 'bitterleaf', 'smelling', 'glasslance', 'blowpipe', 'kilncoat', 'mirrorcloak'] },
  ennelos: { name: 'Half Price', stock: ['strongtonic', 'coolwater', 'bitterleaf', 'smelling', 'duskpike', 'umberrod', 'duskmail', 'linecoat'] },
  oilshop: { name: 'Quill\'s Oil and Tackle', stock: ['strongtonic', 'deeptonic', 'coolwater', 'bitterleaf', 'smelling', 'cutlass8', 'pitchpipe', 'oilskin8', 'choirgown'] },
  lostfound: { name: 'Lost and Found', stock: ['strongtonic', 'deeptonic', 'coolwater', 'bitterleaf', 'smelling', 'boathook9', 'windwand', 'patchmail', 'cloudgown'] },
  dimpsey: { name: 'Evening Wear', stock: ['strongtonic', 'deeptonic', 'coolwater', 'bitterleaf', 'smelling', 'lampiron', 'batonten', 'eveningwear', 'duskgown'] },
  pantry: { name: 'The Still Room', stock: ['strongtonic', 'coolwater', 'bitterleaf', 'smelling', 'saber7', 'bellpull', 'livery', 'dinnercoat'] },
  kitchen: { name: 'The Third Helping', stock: ['strongtonic', 'coolwater', 'smelling', 'bitterleaf'] },
  halfway: { name: 'Day Store', stock: ['tonic', 'strongtonic', 'coolwater', 'bitterleaf', 'smelling', 'marlinspike', 'nightcandle', 'sailcoat', 'quiltcoat'] },
};
