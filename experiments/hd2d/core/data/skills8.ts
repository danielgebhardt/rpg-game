/** Chapter 8 monster and boss skills (no descriptions: heroes never learn them). Targets are from the caster's side. */
import type { Skill } from './skills';

const s = (d: Omit<Skill, 'mp' | 'desc'>): Skill => ({ mp: 0, desc: '', ...d });
const all: Skill[] = [
  // the vale and the house
  s({ id: 'scythe', name: 'Hay Scythe', target: 'enemies', kind: 'phys', power: 0.95, fx: 'slash' }),
  s({ id: 'dustcloud', name: 'Dust Cloud', target: 'enemies', kind: 'status', power: 0, status: 'sleep', chance: 0.25, fx: 'smoke' }),
  s({ id: 'silverware', name: 'Silverware', target: 'enemy', kind: 'phys', power: 0.55, hits: 3, fx: 'slash' }),
  s({ id: 'snuff', name: 'Snuff', target: 'enemies', kind: 'magic', power: 26, element: 'dark', fx: 'dark', push: -20 }),
  s({ id: 'lastbell', name: 'The Last Bell', target: 'enemies', kind: 'magic', power: 66, element: 'dark', fx: 'dark' }),
  s({ id: 'brushstroke', name: 'Brushstroke', target: 'enemy', kind: 'phys', power: 1.5, fx: 'slash' }),
  s({ id: 'turpentine', name: 'Turpentine', target: 'enemies', kind: 'magic', power: 34, element: 'fire', fx: 'fire' }),
  s({ id: 'giltframe', name: 'Gilt Frame', target: 'enemy', kind: 'phys', power: 1.3, fx: 'bite' }),
  s({ id: 'blackwash', name: 'Black Wash', target: 'enemy', kind: 'magic', power: 36, element: 'dark', fx: 'smoke', status: 'poison', chance: 0.25 }),
  s({ id: 'coldvarnish', name: 'Cold Varnish', target: 'enemy', kind: 'magic', power: 48, element: 'ice', fx: 'ice' }),
  s({ id: 'pageblades', name: 'Page Blades', target: 'enemies', kind: 'phys', power: 0.95, fx: 'slash' }),
  s({ id: 'papercuts', name: 'Paper Cuts', target: 'enemy', kind: 'phys', power: 0.55, hits: 3, fx: 'slash' }),
  s({ id: 'inklash', name: 'Ink Lash', target: 'enemy', kind: 'phys', power: 1.6, element: 'dark', fx: 'dark' }),
  s({ id: 'blackpsalm', name: 'Black Psalm', target: 'enemies', kind: 'magic', power: 34, element: 'dark', fx: 'dark' }),
  s({ id: 'lastrites', name: 'Last Rites', target: 'enemy', kind: 'magic', power: 62, element: 'holy', fx: 'holy' }),
  s({ id: 'inkflood', name: 'Flood of Ink', target: 'enemies', kind: 'magic', power: 68, element: 'dark', fx: 'dark', push: -15 }),
  // the Shadow
  s({ id: 'hollowblade', name: 'Hollow Blade', target: 'enemy', kind: 'phys', power: 1.6, element: 'dark', fx: 'dark' }),
  s({ id: 'wyrmbreath', name: 'Umbral Breath', target: 'enemies', kind: 'magic', power: 46, element: 'dark', fx: 'dark', push: -15 }),
  s({ id: 'hollowsweep', name: 'Hollow Sweep', target: 'enemies', kind: 'phys', power: 0.95, element: 'dark', fx: 'slash' }),
  s({ id: 'daylast', name: 'The Last Daylight', target: 'enemies', kind: 'magic', power: 92, element: 'dark', fx: 'dark', push: -30 }),
  // optional bosses
  s({ id: 'thornlash', name: 'Thorn Lash', target: 'enemy', kind: 'phys', power: 0.9, hits: 2, status: 'poison', chance: 0.35, fx: 'poison' }),
  s({ id: 'pollen', name: 'Black Pollen', target: 'enemies', kind: 'status', power: 0, status: 'poison', chance: 0.6, fx: 'poison' }),
  s({ id: 'briarwall', name: 'Wall of Briars', target: 'enemies', kind: 'phys', power: 1.7, fx: 'slash' }),
  s({ id: 'keeperstaff', name: 'Staff of Office', target: 'enemy', kind: 'phys', power: 1.6, element: 'holy', fx: 'holy' }),
  s({ id: 'sunwheel', name: 'Sun Wheel', target: 'enemies', kind: 'magic', power: 48, element: 'holy', fx: 'holy' }),
  s({ id: 'firsttoll', name: 'The First Toll', target: 'enemies', kind: 'magic', power: 150, element: 'holy', fx: 'holy' }),
  s({ id: 'gallowsdrop', name: 'Gallows Drop', target: 'enemy', kind: 'phys', power: 3.2, fx: 'bite' }),
  s({ id: 'eyepeck', name: 'Eye Peck', target: 'enemy', kind: 'phys', power: 0.8, hits: 2, fx: 'bite' }),
  s({ id: 'rustedgrip', name: 'Rusted Grip', target: 'enemy', kind: 'phys', power: 1.3, status: 'poison', chance: 0.3, fx: 'bite' }),
  s({ id: 'tearblade', name: 'Halberd of Tears', target: 'enemies', kind: 'phys', power: 1.1, element: 'ice', fx: 'ice' }),
  s({ id: 'lampflare', name: 'Lamp Flare', target: 'enemies', kind: 'magic', power: 38, element: 'fire', fx: 'fire' }),
];
export const SKILLS8: Record<string, Skill> = Object.fromEntries(all.map((x) => [x.id, x]));
