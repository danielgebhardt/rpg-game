/** Chapter 10 monster and boss skills (no descriptions: heroes never learn them). Targets are from the caster's side. */
import type { Skill } from './skills';

const s = (d: Omit<Skill, 'mp' | 'desc'>): Skill => ({ mp: 0, desc: '', ...d });
const all: Skill[] = [
  // the Wyrm's hollow
  s({ id: 'ribcrack', name: 'Rib Crack', target: 'enemy', kind: 'phys', power: 1.5, fx: 'bite' }),
  s({ id: 'marrowchill', name: 'Marrow Chill', target: 'enemies', kind: 'magic', power: 52, element: 'ice', fx: 'ice' }),
  s({ id: 'oldember', name: 'Old Ember', target: 'enemies', kind: 'magic', power: 54, element: 'fire', fx: 'fire' }),
  s({ id: 'nightthread', name: 'Night Thread', target: 'enemy', kind: 'magic', power: 62, element: 'dark', fx: 'dark' }),
  s({ id: 'softvoice', name: 'Soft Voice', target: 'enemies', kind: 'status', power: 0, status: 'sleep', chance: 0.3, fx: 'sleep' }),
  // the bosses on the way down
  s({ id: 'lashes', name: 'Lashes', target: 'enemy', kind: 'phys', power: 0.7, hits: 3, fx: 'slash' }),
  s({ id: 'glare', name: 'Glare', target: 'enemies', kind: 'magic', power: 50, element: 'bolt', fx: 'bolt' }),
  s({ id: 'blacktears', name: 'Black Tears', target: 'enemy', kind: 'magic', power: 84, element: 'dark', fx: 'dark' }),
  s({ id: 'warmhands', name: 'Warm Hands', target: 'enemy', kind: 'magic', power: 78, element: 'dark', fx: 'dark' }),
  s({ id: 'hush', name: 'Hush Now', target: 'enemies', kind: 'magic', power: 44, element: 'dark', status: 'sleep', chance: 0.25, fx: 'sleep' }),
  s({ id: 'smother', name: 'Smother', target: 'enemy', kind: 'phys', power: 2.2, fx: 'bite' }),
  s({ id: 'wakingscream', name: 'The Waking', target: 'enemies', kind: 'magic', power: 120, element: 'dark', fx: 'dark' }),
  // the Umbral Wyrm
  s({ id: 'nightclaw', name: 'Claw of Night', target: 'enemy', kind: 'phys', power: 1.7, fx: 'bite' }),
  s({ id: 'umbraltide', name: 'Umbral Tide', target: 'enemies', kind: 'magic', power: 60, element: 'dark', fx: 'dark', push: -14 }),
  s({ id: 'tailfall', name: 'Tailfall', target: 'enemies', kind: 'phys', power: 1.05, fx: 'slash' }),
  s({ id: 'heartflare', name: 'White Heart', target: 'enemies', kind: 'magic', power: 66, element: 'fire', fx: 'fire' }),
  s({ id: 'starless', name: 'Starless', target: 'enemies', kind: 'magic', power: 150, element: 'dark', fx: 'meteor', push: -25 }),
  // the First Four
  s({ id: 'oldoath', name: 'The Old Oath', target: 'enemy', kind: 'phys', power: 1.55, fx: 'slash' }),
  s({ id: 'holdtheline', name: 'Hold the Line', target: 'enemies', kind: 'phys', power: 0.8, fx: 'slash' }),
  s({ id: 'quickexit', name: 'In and Out', target: 'enemy', kind: 'phys', power: 1.4, fx: 'slash' }),
  s({ id: 'firstfire', name: 'First Fire', target: 'enemies', kind: 'magic', power: 120, element: 'fire', fx: 'meteor' }),
  s({ id: 'coldspark', name: 'Cold Spark', target: 'enemy', kind: 'magic', power: 60, element: 'bolt', fx: 'bolt' }),
  s({ id: 'lasthymn', name: 'Last Hymn', target: 'allies', kind: 'heal', power: 260, fx: 'heal' }),
  s({ id: 'fingerknives', name: 'Finger Knives', target: 'enemy', kind: 'phys', power: 0.75, hits: 2, status: 'poison', chance: 0.4, fx: 'poison' }),
  // the Good Neighbour
  s({ id: 'spoonrap', name: 'Rap on the Knuckles', target: 'enemy', kind: 'phys', power: 1.5, fx: 'slash' }),
  s({ id: 'hotcrumbs', name: 'Hot Crumbs', target: 'enemies', kind: 'magic', power: 58, element: 'fire', fx: 'fire' }),
  s({ id: 'tuckedin', name: 'Tucked In', target: 'enemy', kind: 'magic', power: 84, element: 'dark', status: 'sleep', chance: 0.3, fx: 'sleep' }),
  s({ id: 'kettleson', name: 'Kettle\'s On', target: 'enemies', kind: 'magic', power: 135, element: 'fire', fx: 'meteor' }),
  s({ id: 'sparecoat', name: 'Somebody\'s Coat', target: 'enemies', kind: 'phys', power: 0.95, fx: 'slash' }),
  // the bounties
  s({ id: 'finalsum', name: 'Final Sum', target: 'enemy', kind: 'status', power: 0, status: 'doom', chance: 0.8, fx: 'dark' }),
  s({ id: 'inkrain', name: 'Red Ink', target: 'enemies', kind: 'magic', power: 72, element: 'dark', fx: 'dark' }),
  s({ id: 'paidinfull', name: 'Paid in Full', target: 'enemies', kind: 'magic', power: 165, element: 'dark', fx: 'dark' }),
  s({ id: 'wetchew', name: 'Wet Chew', target: 'enemy', kind: 'phys', power: 1.6, fx: 'bite' }),
  s({ id: 'belch', name: 'Pond Gas', target: 'enemies', kind: 'magic', power: 42, status: 'poison', chance: 0.4, fx: 'poison' }),
  s({ id: 'coldlance', name: 'Cold Lance', target: 'enemy', kind: 'phys', power: 1.8, element: 'dark', fx: 'dark' }),
  s({ id: 'longshadow', name: 'Long Shadow', target: 'enemies', kind: 'magic', power: 70, element: 'dark', fx: 'dark' }),
  s({ id: 'snuffride', name: 'Snuffing Ride', target: 'enemies', kind: 'phys', power: 2, element: 'dark', fx: 'slash' }),
];
export const SKILLS10: Record<string, Skill> = Object.fromEntries(all.map((x) => [x.id, x]));
