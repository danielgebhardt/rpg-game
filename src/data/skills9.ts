/** Chapter 9 monster and boss skills (no descriptions: heroes never learn them). Targets are from the caster's side. */
import type { Skill } from './skills';

const s = (d: Omit<Skill, 'mp' | 'desc'>): Skill => ({ mp: 0, desc: '', ...d });
const all: Skill[] = [
  // the causeway and the five floors
  s({ id: 'chainlash', name: 'Chain Lash', target: 'enemies', kind: 'phys', power: 0.9, fx: 'slash' }),
  s({ id: 'sootbreath', name: 'Soot Breath', target: 'enemies', kind: 'magic', power: 40, element: 'fire', fx: 'fire' }),
  s({ id: 'burningoil', name: 'Burning Oil', target: 'enemy', kind: 'magic', power: 62, element: 'fire', fx: 'fire' }),
  s({ id: 'gulp', name: 'Gulp', target: 'enemy', kind: 'magic', power: 56, element: 'dark', fx: 'dark', push: -10 }),
  s({ id: 'silverneedle', name: 'Silver Needles', target: 'enemy', kind: 'phys', power: 0.6, hits: 3, fx: 'slash' }),
  s({ id: 'reflectlight', name: 'Thrown Light', target: 'enemies', kind: 'magic', power: 38, element: 'bolt', fx: 'bolt' }),
  s({ id: 'drowse', name: 'Drowse', target: 'enemies', kind: 'status', power: 0, status: 'sleep', chance: 0.3, fx: 'sleep' }),
  s({ id: 'lostminute', name: 'Lost Minute', target: 'enemy', kind: 'phys', power: 1.5, fx: 'slash' }),
  // the Chainwarden
  s({ id: 'anchordrop', name: 'Anchor Drop', target: 'enemy', kind: 'phys', power: 1.6, fx: 'bite' }),
  s({ id: 'doorslam', name: 'The Great Door', target: 'enemies', kind: 'phys', power: 1.8, fx: 'slash' }),
  // the Lampeater
  s({ id: 'swallowlight', name: 'Swallow the Light', target: 'enemies', kind: 'magic', power: 66, element: 'dark', fx: 'dark', push: -45 }),
  s({ id: 'lampspit', name: 'Spat Lamps', target: 'enemies', kind: 'magic', power: 40, element: 'fire', fx: 'fire', push: 0 }),
  // the four in silver
  s({ id: 'silvercleave', name: 'Silver Cleave', target: 'enemies', kind: 'phys', power: 0.85, fx: 'slash' }),
  s({ id: 'silverblade', name: 'Silver Blade', target: 'enemy', kind: 'phys', power: 1.6, fx: 'slash' }),
  s({ id: 'silverstar', name: 'Silver Starfall', target: 'enemies', kind: 'magic', power: 36, fx: 'meteor' }),
  s({ id: 'silverspark', name: 'Silver Spark', target: 'enemy', kind: 'magic', power: 54, element: 'bolt', fx: 'bolt' }),
  s({ id: 'silvermend', name: 'Silver Mend', target: 'allies', kind: 'heal', power: 210, fx: 'heal' }),
  s({ id: 'silverfrost', name: 'Silver Frost', target: 'enemy', kind: 'magic', power: 50, element: 'ice', fx: 'ice' }),
  s({ id: 'silversmite', name: 'Silver Light', target: 'enemy', kind: 'magic', power: 46, element: 'holy', fx: 'holy' }),
  s({ id: 'silverfang', name: 'Silver Fangs', target: 'enemy', kind: 'phys', power: 0.85, hits: 2, fx: 'slash' }),
  // the Stopped Hour
  s({ id: 'pendulum', name: 'Pendulum', target: 'enemy', kind: 'phys', power: 1.6, fx: 'slash' }),
  s({ id: 'scatterhours', name: 'Scattered Hours', target: 'enemies', kind: 'magic', power: 46, fx: 'meteor' }),
  s({ id: 'smallhours', name: 'The Small Hours', target: 'enemy', kind: 'status', power: 0, status: 'doom', chance: 0.8, fx: 'dark' }),
  // the Rider in Black
  s({ id: 'riderlance', name: 'Black Lance', target: 'enemy', kind: 'phys', power: 2.6, element: 'dark', fx: 'dark' }),
  s({ id: 'trample', name: 'Trample', target: 'enemies', kind: 'phys', power: 0.95, fx: 'bite' }),
  s({ id: 'blackarc', name: 'Black Arc', target: 'enemies', kind: 'phys', power: 0.85, element: 'dark', fx: 'dark' }),
  // the Answerer
  s({ id: 'wellwater', name: 'Deep Water', target: 'enemies', kind: 'magic', power: 50, element: 'ice', fx: 'ice' }),
  s({ id: 'whisperdown', name: 'Whisper', target: 'enemy', kind: 'magic', power: 72, element: 'dark', fx: 'dark' }),
  s({ id: 'wellrise', name: 'The Well Rises', target: 'enemies', kind: 'magic', power: 128, element: 'ice', fx: 'ice' }),
  // Lord Morvane
  s({ id: 'keeperblade', name: 'Keeper\'s Blade', target: 'enemy', kind: 'phys', power: 1.5, fx: 'slash' }),
  s({ id: 'nightfallblow', name: 'Nightward Blow', target: 'enemy', kind: 'phys', power: 2.6, element: 'dark', fx: 'dark' }),
  s({ id: 'longdark', name: 'The Long Dark', target: 'enemies', kind: 'magic', power: 46, element: 'dark', fx: 'dark', push: -20 }),
  s({ id: 'wyrmmouth', name: 'The Mouth Opens', target: 'enemies', kind: 'magic', power: 120, element: 'dark', fx: 'dark', push: -30 }),
  // bounties
  s({ id: 'ramcharge', name: 'Gatebreaker', target: 'enemies', kind: 'phys', power: 1.9, fx: 'bite' }),
  s({ id: 'polethrust', name: 'Halberd Thrust', target: 'enemy', kind: 'phys', power: 1.25, fx: 'slash' }),
  s({ id: 'sootfall', name: 'Sootfall', target: 'enemies', kind: 'magic', power: 40, element: 'dark', fx: 'smoke', status: 'poison', chance: 0.3 }),
  s({ id: 'halberdfall', name: 'Changing of the Guard', target: 'enemy', kind: 'phys', power: 2.3, fx: 'slash' }),
];
export const SKILLS9: Record<string, Skill> = Object.fromEntries(all.map((x) => [x.id, x]));
