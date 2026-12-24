/** The Long Noon: skills and spells. Pure data; rules/battle.ts reads it. */
import { byId } from './byid';
export type Element = 'fire' | 'ice' | 'bolt' | 'light' | 'dark';
export type Target = 'enemy' | 'enemies' | 'ally' | 'allies' | 'self' | 'deadAlly';
export type Fx = 'slash' | 'fire' | 'ice' | 'bolt' | 'holy' | 'dark' | 'heal' | 'buff' | 'poison' | 'sleep' | 'steal' | 'smoke' | 'meteor' | 'bite';
export type StatusId = 'poison' | 'sleep' | 'atkUp' | 'defUp' | 'slow' | 'bound' | 'marked';

export interface Skill {
  id: string;
  name: string;
  mp: number;
  target: Target;
  /** 'phys' is ATK against DEF, 'magic' is MAG against magic defense, 'heal' restores HP by MAG */
  kind: 'phys' | 'magic' | 'heal' | 'status';
  /** 1 = a plain attack (heals: times MAG) */
  power: number;
  element?: Element;
  fx: Fx;
  status?: StatusId | 'cure' | 'revive';
  /** chance 0..1 that a status lands */
  chance?: number;
  hits?: number;
  /** how long until the user's next turn: 1 is usual, 0.5 comes round twice as fast */
  time?: number;
  /** moves the target's next turn: 0.3 = later by 30% of its usual wait, -0.3 = sooner */
  push?: number;
  /** times the damage when the user stands in the sun / in the shade */
  inSun?: number;
  inShade?: number;
  /** covers this many of the coming turns with shade (negative: burns the shade off them) */
  shade?: number;
  /** the user is healed by this share of the damage done */
  drain?: number;
  desc: string;
  /** does again whatever the last hero's skill did */
  repeats?: boolean;
  /** a duet: one move by these two, when the other's turn is right behind; it takes both turns, and both pay */
  pair?: [string, string];
}

const list: Skill[] = [
  // Duets, learned from campfire talks (story/talks.ts). Power counts both heroes' better hands, and stands for two turns.
  { id: 'maris-smudge', pair: ['maris', 'smudge'], name: 'The Long Way Round', mp: 9, target: 'enemies', kind: 'phys', power: 2, element: 'dark', shade: 3, fx: 'dark', desc: 'Strikes every foe from behind its own back, and leaves the next 3 turns in shade.' },
  { id: 'maris-teo', pair: ['maris', 'teo'], name: 'On My Mark', mp: 9, target: 'enemies', kind: 'magic', power: 1.7, element: 'bolt', push: 0.3, fx: 'bolt', desc: 'Everything lands on the same tick. Every foe\'s next turn comes later.' },
  { id: 'maris-juno', pair: ['maris', 'juno'], name: 'Left and Right', mp: 9, target: 'enemy', kind: 'phys', power: 4, hits: 2, fx: 'slash', desc: 'Two great blows at one foe, from both sides at once.' },
  { id: 'juno-teo', pair: ['juno', 'teo'], name: 'Changing of the Guard', mp: 10, target: 'allies', kind: 'heal', power: 1.7, status: 'defUp', fx: 'heal', desc: 'Restores the whole party\'s HP, and takes a quarter off every hit on them for 3 turns each.' },
  { id: 'juno-smudge', pair: ['juno', 'smudge'], name: 'And Again', mp: 9, target: 'enemy', kind: 'phys', power: 3.6, hits: 2, element: 'dark', inShade: 1.25, drain: 0.12, fx: 'slash', desc: 'Juno strikes, and then her shadow does. Stronger from the shade.' },
  { id: 'teo-smudge', pair: ['teo', 'smudge'], name: 'Twice Round the Dial', mp: 10, target: 'enemies', kind: 'magic', power: 1.7, element: 'ice', status: 'slow', chance: 0.7, fx: 'ice', desc: 'Hours go by all at once. Cold for every foe, and it may slow them.' },
  // Warrior
  { id: 'power', name: 'Power Strike', mp: 4, target: 'enemy', kind: 'phys', power: 1.7, time: 1.2, fx: 'slash', desc: 'A heavy blow at one foe.' },
  { id: 'shove', name: 'Shield Shove', mp: 4, target: 'enemy', kind: 'phys', power: 0.8, push: 0.35, fx: 'slash', desc: 'Knocks one foe back, so its turn comes later.' },
  { id: 'cleave', name: 'Cleave', mp: 6, target: 'enemies', kind: 'phys', power: 0.85, fx: 'slash', desc: 'Sweeps across every foe.' },
  { id: 'warcry', name: 'War Cry', mp: 7, target: 'allies', kind: 'status', power: 0, status: 'atkUp', fx: 'buff', desc: 'Raises the whole party\'s attack for 3 turns each.' },
  { id: 'noonblade', name: 'Noon Blade', mp: 9, target: 'enemy', kind: 'phys', power: 1.7, element: 'light', inSun: 1.5, fx: 'holy', desc: 'A blow of light that is far stronger in the sun.' },
  // Mage
  { id: 'fire', name: 'Fire', mp: 4, target: 'enemy', kind: 'magic', power: 1.3, element: 'fire', fx: 'fire', desc: 'Fire magic on one foe.' },
  { id: 'frost', name: 'Frost', mp: 4, target: 'enemy', kind: 'magic', power: 1.3, element: 'ice', fx: 'ice', desc: 'Ice magic on one foe.' },
  { id: 'spark', name: 'Spark', mp: 4, target: 'enemy', kind: 'magic', power: 1.3, element: 'bolt', fx: 'bolt', desc: 'Lightning on one foe.' },
  { id: 'slumber', name: 'Slumber', mp: 5, target: 'enemies', kind: 'status', power: 0, status: 'sleep', chance: 0.55, fx: 'sleep', desc: 'May put each foe to sleep. A hit wakes it. Bosses never sleep.' },
  { id: 'blaze', name: 'Blaze', mp: 10, target: 'enemies', kind: 'magic', power: 1.15, element: 'fire', fx: 'fire', desc: 'Fire magic on every foe.' },
  { id: 'umbral', name: 'Umbral Bolt', mp: 10, target: 'enemy', kind: 'magic', power: 1.8, element: 'dark', inShade: 1.4, fx: 'dark', desc: 'Dark magic on one foe, stronger from the shade.' },
  // Cleric
  { id: 'heal', name: 'Heal', mp: 4, target: 'ally', kind: 'heal', power: 1.8, fx: 'heal', desc: 'Restores one ally\'s HP.' },
  { id: 'purify', name: 'Purify', mp: 3, target: 'ally', kind: 'status', power: 0, status: 'cure', time: 0.6, fx: 'heal', desc: 'Cures poison, sleep and slowness.' },
  { id: 'ward', name: 'Ward', mp: 7, target: 'allies', kind: 'status', power: 0, status: 'defUp', fx: 'buff', desc: 'Takes a quarter off every hit on the party for 3 turns each.' },
  { id: 'mendall', name: 'Mend All', mp: 11, target: 'allies', kind: 'heal', power: 1.15, fx: 'heal', desc: 'Restores the whole party\'s HP.' },
  { id: 'raise', name: 'Raise', mp: 12, target: 'deadAlly', kind: 'status', power: 0.4, status: 'revive', time: 1.2, fx: 'holy', desc: 'Brings a fallen ally back with 40% HP.' },
  { id: 'parasol', name: 'Parasol', mp: 6, target: 'self', kind: 'status', power: 0, shade: 4, time: 0.6, fx: 'buff', desc: 'Covers the next 4 turns with shade, foes\' turns too.' },
  // Thief
  { id: 'quickcut', name: 'Quick Cut', mp: 3, target: 'enemy', kind: 'phys', power: 0.85, time: 0.5, fx: 'slash', desc: 'A light cut. Your next turn comes twice as soon.' },
  { id: 'venom', name: 'Venom', mp: 4, target: 'enemy', kind: 'phys', power: 0.9, status: 'poison', chance: 0.8, fx: 'poison', desc: 'A poisoned cut that hurts again on each of its turns.' },
  { id: 'hurry', name: 'Hurry', mp: 5, target: 'ally', kind: 'status', power: 0, push: -0.5, time: 0.7, fx: 'buff', desc: 'Brings an ally\'s next turn much closer.' },
  { id: 'smoke', name: 'Smoke', mp: 7, target: 'enemies', kind: 'status', power: 0, push: 0.25, fx: 'smoke', desc: 'Every foe loses its place and acts later.' },
  { id: 'backstab', name: 'Backstab', mp: 8, target: 'enemy', kind: 'phys', power: 1.5, inShade: 1.6, fx: 'slash', desc: 'A blow from hiding, far stronger from the shade.' },
  // Lancer
  { id: 'thrust', name: 'Long Thrust', mp: 4, target: 'enemy', kind: 'phys', power: 1.2, push: 0.2, fx: 'slash', desc: 'A thrust that sets one foe back a little.' },
  { id: 'setspear', name: 'Set Spear', mp: 5, target: 'self', kind: 'status', power: 0, status: 'atkUp', time: 0.5, fx: 'buff', desc: 'Raises your own attack for 3 turns, and is quickly done.' },
  { id: 'skewer', name: 'Skewer', mp: 8, target: 'enemy', kind: 'phys', power: 0.8, hits: 2, push: 0.2, fx: 'slash', desc: 'Two thrusts, and each one sets the foe back.' },
  { id: 'vault', name: 'Vault', mp: 9, target: 'enemy', kind: 'phys', power: 2.6, time: 1.7, fx: 'slash', desc: 'A great leaping blow. Your next turn is a long way off.' },
  { id: 'holdline', name: 'Hold the Line', mp: 10, target: 'enemies', kind: 'phys', power: 0.65, push: 0.25, fx: 'slash', desc: 'Sweeps every foe back.' },
  // Bellringer
  { id: 'toll', name: 'Toll', mp: 4, target: 'enemy', kind: 'magic', power: 1.1, element: 'bolt', push: 0.2, fx: 'bolt', desc: 'A peal that shakes one foe back.' },
  { id: 'firstbell', name: 'First Bell', mp: 6, target: 'allies', kind: 'status', power: 0, push: -0.25, fx: 'buff', desc: 'Calls the whole party forward: everyone\'s turn comes sooner.' },
  { id: 'lull', name: 'Lull', mp: 5, target: 'enemy', kind: 'status', power: 0, status: 'slow', chance: 1, fx: 'sleep', desc: 'Slows one foe for 3 of its turns.' },
  { id: 'changes', name: 'Ring the Changes', mp: 10, target: 'enemy', kind: 'status', power: 0, push: 0.7, fx: 'bolt', desc: 'Sends one foe to the back of the line.' },
  { id: 'vespers', name: 'Vespers', mp: 13, target: 'allies', kind: 'heal', power: 1, shade: 2, fx: 'holy', desc: 'Heals the party and brings two turns of shade.' },
  // Shadewright
  { id: 'awning', name: 'Awning', mp: 3, target: 'self', kind: 'status', power: 0, shade: 2, time: 0.4, fx: 'buff', desc: 'Covers the next 2 turns with shade, and is very quickly done.' },
  { id: 'shadestep', name: 'Shadestep', mp: 4, target: 'enemy', kind: 'phys', power: 1, inShade: 1.6, time: 0.8, fx: 'dark', desc: 'A blow from inside the shade, and quickly away.' },
  { id: 'brightside', name: 'Bright Side', mp: 4, target: 'allies', kind: 'status', power: 0, push: -0.12, shade: -3, time: 0.6, fx: 'holy', desc: 'Burns the shade off the next 3 turns and calls the party forward a little.' },
  { id: 'longshadow', name: 'Long Shadow', mp: 8, target: 'enemies', kind: 'magic', power: 0.8, element: 'dark', inShade: 1.5, fx: 'dark', desc: 'Dark magic on every foe, stronger from the shade.' },
  { id: 'cooldark', name: 'Cool of the Evening', mp: 10, target: 'allies', kind: 'heal', power: 0.8, status: 'cure', shade: 1, fx: 'heal', desc: 'Heals the party, cures what ails it, and shades the next turn.' },
  { id: 'eclipse', name: 'Eclipse', mp: 15, target: 'enemies', kind: 'magic', power: 1.25, element: 'dark', shade: 4, time: 1.2, fx: 'dark', desc: 'Dark magic on every foe, and four turns of shade.' },
  // Sunwright
  { id: 'beam', name: 'Beam', mp: 4, target: 'enemy', kind: 'magic', power: 1.15, element: 'light', inSun: 1.3, fx: 'holy', desc: 'A narrow light on one foe, stronger from the sun.' },
  { id: 'burnoff', name: 'Burn Off', mp: 2, target: 'self', kind: 'status', power: 0, shade: -3, time: 0.4, fx: 'fire', desc: 'Clears the shade off the next 3 turns, and is very quickly done.' },
  { id: 'glare', name: 'Glare', mp: 6, target: 'enemies', kind: 'status', power: 0, push: 0.25, status: 'slow', chance: 0.45, time: 0.9, fx: 'holy', desc: 'Every foe\'s turn comes a little later, and some are slowed.' },
  { id: 'daystar', name: 'Good Morning', mp: 8, target: 'allies', kind: 'status', power: 0, push: -0.25, time: 0.9, status: 'atkUp', fx: 'buff', desc: 'Calls the party forward and raises its attack.' },
  { id: 'sunlance', name: 'Sun Lance', mp: 9, target: 'enemy', kind: 'magic', power: 1.65, element: 'light', inSun: 1.4, fx: 'holy', desc: 'A spear of light, far stronger from the sun.' },
  { id: 'zenith', name: 'Zenith', mp: 15, target: 'enemies', kind: 'magic', power: 1.25, element: 'light', inSun: 1.25, shade: -4, time: 1.2, fx: 'holy', desc: 'Light on every foe, and no shade for four turns.' },
  // foes
  { id: 'f_draingulp', name: 'Gulp', mp: 0, target: 'enemy', kind: 'phys', power: 1.2, drain: 0.7, fx: 'bite', desc: '' },
  { id: 'f_suck', name: 'Whirlpool', mp: 0, target: 'enemies', kind: 'magic', power: 0.6, drain: 0.4, fx: 'dark', desc: '' },
  { id: 'f_backwash', name: 'Backwash', mp: 0, target: 'enemies', kind: 'magic', power: 0.95, push: 0.2, fx: 'ice', desc: '' },
  { id: 'f_salute', name: 'Salute', mp: 0, target: 'self', kind: 'status', power: 0, status: 'atkUp', time: 0.6, fx: 'buff', desc: '' },
  { id: 'f_shield', name: 'Shield Wall', mp: 0, target: 'allies', kind: 'status', power: 0, status: 'defUp', time: 0.8, fx: 'buff', desc: '' },
  { id: 'f_grind', name: 'Grind', mp: 0, target: 'enemy', kind: 'phys', power: 0.9, hits: 2, time: 1.2, fx: 'slash', desc: '' },
  { id: 'f_focus', name: 'Focus', mp: 0, target: 'enemy', kind: 'magic', power: 1.5, element: 'light', time: 1.4, fx: 'holy', desc: '' },
  { id: 'f_brightedge', name: 'Bright Edge', mp: 0, target: 'enemy', kind: 'phys', power: 1.5, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_dazzle', name: 'Dazzle', mp: 0, target: 'enemies', kind: 'magic', power: 0.55, element: 'light', status: 'slow', chance: 0.35, fx: 'holy', desc: '' },
  { id: 'f_muster', name: 'Stand Fast', mp: 0, target: 'allies', kind: 'status', power: 0, status: 'atkUp', time: 0.7, fx: 'buff', desc: '' },
  { id: 'f_parade', name: 'Parade Sweep', mp: 0, target: 'enemies', kind: 'phys', power: 0.85, fx: 'slash', desc: '' },
  { id: 'f_levy', name: 'Time Owed', mp: 0, target: 'enemy', kind: 'phys', power: 0.9, push: 0.7, time: 0.6, fx: 'steal', desc: '' },
  { id: 'f_stamp', name: 'Overdue', mp: 0, target: 'enemy', kind: 'phys', power: 1.6, time: 1.2, fx: 'meteor', desc: '' },
  { id: 'f_coins', name: 'Loose Change', mp: 0, target: 'enemies', kind: 'phys', power: 0.7, fx: 'slash', desc: '' },
  { id: 'f_hand', name: 'Long Hand', mp: 0, target: 'enemy', kind: 'phys', power: 1.45, push: 0.25, fx: 'slash', desc: '' },
  { id: 'f_pendulum', name: 'Pendulum', mp: 0, target: 'enemies', kind: 'phys', power: 0.8, push: 0.15, fx: 'slash', desc: '' },
  { id: 'f_toll', name: 'Noon', mp: 0, target: 'enemies', kind: 'magic', power: 2, fx: 'holy', desc: '' },
  { id: 'f_yawn', name: 'Yawn', mp: 0, target: 'enemy', kind: 'status', power: 0, status: 'sleep', chance: 0.5, time: 0.8, fx: 'sleep', desc: '' },
  { id: 'f_broadside', name: 'Broadside', mp: 0, target: 'enemy', kind: 'phys', power: 1.7, time: 1.6, push: 0.15, fx: 'fire', desc: '' },
  { id: 'f_splash', name: 'Cold Water', mp: 0, target: 'enemy', kind: 'magic', power: 1.1, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_frostbreath', name: 'Winter Breath', mp: 0, target: 'enemies', kind: 'magic', power: 0.6, element: 'ice', status: 'slow', chance: 0.25, fx: 'ice', desc: '' },
  { id: 'f_gloom', name: 'Gloom', mp: 0, target: 'enemy', kind: 'magic', power: 1.2, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_order', name: 'All Hands', mp: 0, target: 'self', kind: 'status', power: 0, status: 'atkUp', time: 0.5, fx: 'buff', desc: '' },
  { id: 'f_chain', name: 'Chain Lash', mp: 0, target: 'enemies', kind: 'phys', power: 0.7, fx: 'slash', desc: '' },
  { id: 'f_anchor', name: 'Drop Anchor', mp: 0, target: 'enemy', kind: 'phys', power: 2.5, push: 0.4, fx: 'meteor', desc: '' },
  { id: 'f_coil', name: 'Coil', mp: 0, target: 'enemy', kind: 'phys', power: 0.8, status: 'slow', chance: 0.4, time: 0.7, fx: 'bite', desc: '' },
  { id: 'f_ripple', name: 'Ripple', mp: 0, target: 'enemies', kind: 'magic', power: 0.65, element: 'ice', time: 0.9, fx: 'ice', desc: '' },
  { id: 'f_tuckin', name: 'Tuck In', mp: 0, target: 'enemy', kind: 'phys', power: 1.35, fx: 'dark', desc: '' },
  { id: 'f_quilt', name: 'Pull Up the Dark', mp: 0, target: 'self', kind: 'status', power: 0, status: 'defUp', shade: 4, time: 0.7, fx: 'dark', desc: '' },
  { id: 'f_nightmare', name: 'Bad Dream', mp: 0, target: 'enemies', kind: 'magic', power: 0.75, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_sag', name: 'Sag', mp: 0, target: 'enemy', kind: 'phys', power: 1.3, push: 0.4, fx: 'smoke', desc: '' },
  { id: 'f_damp', name: 'Damp', mp: 0, target: 'enemies', kind: 'magic', power: 0.7, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_later', name: 'Maybe Later', mp: 0, target: 'enemy', kind: 'status', power: 0, push: 0.8, time: 0.6, fx: 'sleep', desc: '' },
  { id: 'f_deadcalm', name: 'Dead Calm', mp: 0, target: 'enemies', kind: 'magic', power: 1.35, push: 0.5, fx: 'smoke', desc: '' },
  { id: 'f_nip', name: 'Nip', mp: 0, target: 'enemy', kind: 'phys', power: 0.7, time: 0.6, fx: 'bite', desc: '' },
  { id: 'f_sting', name: 'Sting', mp: 0, target: 'enemy', kind: 'phys', power: 0.9, status: 'poison', chance: 0.45, fx: 'poison', desc: '' },
  { id: 'f_pounce', name: 'Pounce', mp: 0, target: 'enemy', kind: 'phys', power: 1.5, time: 1.3, fx: 'bite', desc: '' },
  { id: 'f_clamp', name: 'Clamp', mp: 0, target: 'enemy', kind: 'phys', power: 1.3, time: 1.2, fx: 'bite', desc: '' },
  { id: 'f_sidle', name: 'Sidle', mp: 0, target: 'self', kind: 'status', power: 0, status: 'defUp', time: 0.5, fx: 'buff', desc: '' },
  { id: 'f_spray', name: 'Salt Spray', mp: 0, target: 'enemies', kind: 'phys', power: 0.7, fx: 'smoke', desc: '' },
  { id: 'f_guillotine', name: 'The Big Claw', mp: 0, target: 'enemy', kind: 'phys', power: 2.6, push: 0.3, fx: 'bite', desc: '' },
  { id: 'f_wingdust', name: 'Wing Dust', mp: 0, target: 'enemy', kind: 'status', power: 0, status: 'slow', chance: 0.8, time: 0.8, fx: 'sleep', desc: '' },
  { id: 'f_dive', name: 'Burning Dive', mp: 0, target: 'enemy', kind: 'phys', power: 1.6, time: 1.2, fx: 'fire', desc: '' },
  { id: 'f_flare', name: 'Lamp Flare', mp: 0, target: 'enemies', kind: 'magic', power: 0.8, element: 'light', shade: -2, fx: 'holy', desc: '' },
  { id: 'f_glint', name: 'Glint', mp: 0, target: 'enemy', kind: 'magic', power: 1.1, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_haze', name: 'Heat Haze', mp: 0, target: 'enemies', kind: 'magic', power: 0.6, element: 'fire', fx: 'fire', desc: '' },
  { id: 'f_slam', name: 'Stone Slam', mp: 0, target: 'enemy', kind: 'phys', power: 1.45, push: 0.25, fx: 'slash', desc: '' },
  { id: 'f_sweep', name: 'Long Hand', mp: 0, target: 'enemies', kind: 'phys', power: 0.75, fx: 'slash', desc: '' },
  { id: 'f_scour', name: 'Scouring Light', mp: 0, target: 'enemies', kind: 'magic', power: 0.65, element: 'light', shade: -3, fx: 'holy', desc: '' },
  { id: 'f_wind', name: 'Wind the Works', mp: 0, target: 'self', kind: 'status', power: 0, status: 'atkUp', time: 0.6, fx: 'buff', desc: '' },
  // Beekeeper
  { id: 'beesting', name: 'Bee Sting', mp: 4, target: 'enemy', kind: 'phys', power: 1, status: 'poison', chance: 1, fx: 'poison', desc: 'One very angry bee. It always poisons.' },
  { id: 'honeycomb', name: 'Honeycomb', mp: 6, target: 'ally', kind: 'heal', power: 1.5, push: -0.25, fx: 'heal', desc: 'Restores an ally\'s HP, and brings their next turn closer.' },
  { id: 'smokepot', name: 'Smoke Pot', mp: 8, target: 'enemies', kind: 'status', power: 0, status: 'slow', chance: 0.65, fx: 'smoke', desc: 'May slow each foe for 3 of its turns.' },
  { id: 'waxguard', name: 'Wax Guard', mp: 5, target: 'ally', kind: 'status', power: 0, status: 'defUp', time: 0.5, fx: 'buff', desc: 'Takes a quarter off every hit on one ally for 3 turns, and is quickly done.' },
  { id: 'swarm', name: 'Swarm', mp: 12, target: 'enemies', kind: 'phys', power: 1, status: 'poison', chance: 0.6, fx: 'poison', desc: 'All of the bees, at every foe. May poison.' },
  { id: 'royaljelly', name: 'Royal Jelly', mp: 14, target: 'ally', kind: 'heal', power: 3, status: 'atkUp', fx: 'holy', desc: 'Restores a great deal of one ally\'s HP and raises their attack for 3 turns.' },
  // Understudy
  { id: 'cue', name: 'Your Cue', mp: 5, target: 'ally', kind: 'status', power: 0, push: -0.35, status: 'atkUp', time: 0.8, fx: 'buff', desc: 'Brings an ally\'s next turn closer and raises their attack for 3 turns.' },
  { id: 'sayagain', name: 'Say It Again', mp: 6, target: 'enemy', kind: 'status', power: 0, repeats: true, fx: 'dark', desc: 'Does again whatever skill the party used last. Healing goes to whoever needs it most.' },
  { id: 'doubleact', name: 'Double Act', mp: 8, target: 'enemy', kind: 'phys', power: 0.95, hits: 2, fx: 'slash', desc: 'Two blows, one from each of you. Whoever that is.' },
  { id: 'prompt', name: 'Prompt', mp: 7, target: 'allies', kind: 'heal', power: 0.55, status: 'cure', time: 0.6, fx: 'heal', desc: 'A whispered word: heals the party a little, cures what ails it, and is quickly done.' },
  { id: 'stagefright', name: 'Stage Fright', mp: 8, target: 'enemy', kind: 'status', power: 0, push: 0.4, status: 'slow', chance: 1, fx: 'sleep', desc: 'One foe forgets its lines: its turn comes later, and it is slowed.' },
  { id: 'curtain', name: 'Curtain', mp: 14, target: 'allies', kind: 'status', power: 0, status: 'defUp', shade: 3, time: 0.8, fx: 'buff', desc: 'Takes a quarter off every hit on the party for 3 turns each, and brings three turns of shade.' },
  // Steward
  { id: 'aperitif', name: 'Aperitif', mp: 5, target: 'ally', kind: 'heal', power: 1.2, time: 0.5, fx: 'heal', desc: 'A small glass of something: heals one ally, and takes only a moment.' },
  { id: 'showout', name: 'Show the Door', mp: 7, target: 'enemy', kind: 'phys', power: 1.1, push: 0.5, fx: 'slash', desc: 'Sends one foe\'s next turn a long way back.' },
  { id: 'nightcap', name: 'Nightcap', mp: 10, target: 'allies', kind: 'heal', power: 0.85, shade: 2, fx: 'heal', desc: 'Heals the party, and turns the lights down for two turns.' },
  { id: 'silverservice', name: 'Silver Service', mp: 9, target: 'enemies', kind: 'phys', power: 1.05, push: 0.12, fx: 'slash', desc: 'Strikes every foe, and holds up all of their turns a little.' },
  { id: 'candlelit', name: 'By Candlelight', mp: 12, target: 'enemies', kind: 'magic', power: 0.95, element: 'light', inShade: 1.6, fx: 'holy', desc: 'Light magic on every foe, far stronger from the shade.' },
  { id: 'lastorders', name: 'Last Orders', mp: 15, target: 'allies', kind: 'status', power: 0, status: 'atkUp', push: -0.3, fx: 'buff', desc: 'Brings the whole party\'s turns sooner, and raises their attack for 3 turns each.' },
  // chapter 7
  // Chorister: songs, most of them for everybody
  { id: 'hum', name: 'Hum', mp: 5, target: 'allies', kind: 'heal', power: 0.5, time: 0.6, fx: 'heal', desc: 'Heals the whole party a little, and quickly.' },
  { id: 'descant', name: 'Descant', mp: 7, target: 'enemy', kind: 'magic', power: 1.35, element: 'light', inShade: 1.4, fx: 'holy', desc: 'One high note of light at a foe, stronger from the shade.' },
  { id: 'groundbass', name: 'Ground Bass', mp: 9, target: 'enemies', kind: 'magic', power: 0.9, element: 'dark', push: 0.15, fx: 'dark', desc: 'A note so low that every foe loses its place a little.' },
  { id: 'roundelay', name: 'Round', mp: 12, target: 'allies', kind: 'status', power: 0, status: 'defUp', time: 0.8, fx: 'buff', desc: 'Everybody comes in one after another: blows do a quarter less to the whole party for 3 turns each.' },
  { id: 'dawnchorus', name: 'Dawn Chorus', mp: 14, target: 'enemies', kind: 'magic', power: 1.15, element: 'light', shade: -3, fx: 'holy', desc: 'Light on every foe, and the shade burned off the next three turns.' },
  { id: 'morningsong', name: 'Morning Song', mp: 18, target: 'allies', kind: 'heal', power: 1.25, status: 'cure', fx: 'heal', desc: 'Heals the whole party, and cures whatever ails them.' },
  // chapter 8's foes
  { id: 'f_trail', name: 'Trailing Threads', mp: 0, target: 'enemies', kind: 'magic', power: 0.6, element: 'bolt', fx: 'bolt', desc: '' },
  { id: 'f_glowsting', name: 'Glow and Sting', mp: 0, target: 'enemy', kind: 'magic', power: 1.2, element: 'bolt', status: 'poison', chance: 0.35, fx: 'poison', desc: '' },
  { id: 'f_barnacle', name: 'Barnacled Fist', mp: 0, target: 'enemy', kind: 'phys', power: 1.35, fx: 'slash', desc: '' },
  { id: 'f_heave', name: 'Heave', mp: 0, target: 'enemy', kind: 'phys', power: 1.1, push: 0.3, fx: 'slash', desc: '' },
  { id: 'f_deepnote', name: 'Drowned Note', mp: 0, target: 'enemies', kind: 'magic', power: 0.65, element: 'dark', push: 0.08, fx: 'dark', desc: '' },
  { id: 'f_clang', name: 'Clang', mp: 0, target: 'enemy', kind: 'phys', power: 1.25, status: 'slow', chance: 0.3, fx: 'slash', desc: '' },
  { id: 'f_swoop8', name: 'Out of the Dark', mp: 0, target: 'enemy', kind: 'phys', power: 1.2, time: 0.8, fx: 'bite', desc: '' },
  { id: 'f_nuzzle', name: 'Nuzzle', mp: 0, target: 'enemy', kind: 'phys', power: 1.25, push: 0.2, fx: 'slash', desc: '' },
  { id: 'f_moo', name: 'Low', mp: 0, target: 'enemies', kind: 'status', power: 0, status: 'sleep', chance: 0.2, fx: 'sleep', desc: '' },
  { id: 'f_dust', name: 'Moondust', mp: 0, target: 'enemies', kind: 'magic', power: 0.65, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_ray8', name: 'Pale Ray', mp: 0, target: 'enemy', kind: 'magic', power: 1.3, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_swallow', name: 'Swallow', mp: 0, target: 'enemy', kind: 'phys', power: 1.9, fx: 'bite', desc: '' },
  { id: 'f_gulp', name: 'Gulp', mp: 0, target: 'enemy', kind: 'phys', power: 1.25, drain: 0.4, fx: 'bite', desc: '' },
  { id: 'f_blackwater', name: 'Black Water', mp: 0, target: 'enemies', kind: 'magic', power: 0.85, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_falsedawn', name: 'False Dawn', mp: 0, target: 'enemies', kind: 'magic', power: 1, element: 'fire', fx: 'meteor', desc: '' },
  { id: 'f_sweep8', name: 'Sweeping Beam', mp: 0, target: 'enemies', kind: 'magic', power: 0.8, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_timber', name: 'Falling Timber', mp: 0, target: 'enemy', kind: 'phys', power: 1.25, fx: 'slash', desc: '' },
  { id: 'f_ontherocks', name: 'On the Rocks', mp: 0, target: 'enemy', kind: 'phys', power: 1.15, push: 0.3, fx: 'slash', desc: '' },
  { id: 'f_boot', name: 'Both Feet', mp: 0, target: 'enemy', kind: 'phys', power: 1.4, fx: 'slash', desc: '' },
  { id: 'f_pestle', name: 'Pestle', mp: 0, target: 'enemy', kind: 'phys', power: 1.2, status: 'slow', chance: 0.4, fx: 'slash', desc: '' },
  { id: 'f_bounce', name: 'All Over the Place', mp: 0, target: 'enemies', kind: 'phys', power: 0.7, fx: 'slash', desc: '' },
  { id: 'f_farside', name: 'The Far Side', mp: 0, target: 'enemies', kind: 'magic', power: 0.95, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_cold8', name: 'Cold Shoulder', mp: 0, target: 'enemy', kind: 'phys', power: 1.4, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_pull', name: 'Pull of the Tide', mp: 0, target: 'enemies', kind: 'magic', power: 0.8, element: 'ice', push: 0.12, fx: 'ice', desc: '' },
  { id: 'f_neverturn', name: 'Never Turn Round', mp: 0, target: 'enemies', kind: 'magic', power: 1.15, element: 'dark', fx: 'meteor', desc: '' },
  { id: 'f_wind9', name: 'Bad Temper', mp: 0, target: 'enemy', kind: 'magic', power: 1.3, element: 'ice', push: 0.15, fx: 'ice', desc: '' },
  { id: 'f_hatoff', name: 'Hats Off', mp: 0, target: 'enemies', kind: 'magic', power: 0.65, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_dive9', name: 'Nosedive', mp: 0, target: 'enemy', kind: 'phys', power: 1.3, time: 0.85, fx: 'bite', desc: '' },
  { id: 'f_tangle9', name: 'Tangle', mp: 0, target: 'enemy', kind: 'phys', power: 1.05, status: 'slow', chance: 0.4, fx: 'slash', desc: '' },
  { id: 'f_baa', name: 'Counting', mp: 0, target: 'enemies', kind: 'status', power: 0, status: 'sleep', chance: 0.22, fx: 'sleep', desc: '' },
  { id: 'f_flock', name: 'Whole Flock', mp: 0, target: 'enemies', kind: 'phys', power: 0.62, fx: 'slash', desc: '' },
  { id: 'f_insideout', name: 'Inside Out', mp: 0, target: 'enemy', kind: 'phys', power: 1.4, fx: 'slash', desc: '' },
  { id: 'f_raindrip', name: 'Drip', mp: 0, target: 'enemy', kind: 'magic', power: 1.2, element: 'bolt', fx: 'bolt', desc: '' },
  { id: 'f_curtsy', name: 'Deep Curtsy', mp: 0, target: 'enemy', kind: 'phys', power: 1.3, fx: 'slash', desc: '' },
  { id: 'f_courtesy', name: 'After You', mp: 0, target: 'enemy', kind: 'phys', power: 1.05, push: 0.35, fx: 'slash', desc: '' },
  { id: 'f_fanfare', name: 'Fanfare', mp: 0, target: 'enemies', kind: 'magic', power: 0.7, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_brass', name: 'Brass', mp: 0, target: 'enemy', kind: 'phys', power: 1.25, fx: 'slash', desc: '' },
  { id: 'f_flare9', name: 'Flare', mp: 0, target: 'enemy', kind: 'magic', power: 1.35, element: 'fire', fx: 'fire', desc: '' },
  { id: 'f_dazzle9', name: 'Dazzle', mp: 0, target: 'enemies', kind: 'magic', power: 0.66, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_cockcrow', name: 'Cock-a-Doodle-Doo', mp: 0, target: 'enemies', kind: 'magic', power: 0.52, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_spur9', name: 'Iron Spurs', mp: 0, target: 'enemy', kind: 'phys', power: 1.35, fx: 'slash', desc: '' },
  { id: 'f_northwest', name: 'North by North-West', mp: 0, target: 'enemies', kind: 'magic', power: 0.75, element: 'ice', push: 0.1, fx: 'ice', desc: '' },
  { id: 'f_swing9', name: 'Swing Round', mp: 0, target: 'enemies', kind: 'phys', power: 0.7, fx: 'slash', desc: '' },
  { id: 'f_uptime', name: 'UP! UP! UP!', mp: 0, target: 'enemies', kind: 'magic', power: 1, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_yank', name: 'Yank', mp: 0, target: 'enemy', kind: 'phys', power: 1.25, push: 0.2, fx: 'slash', desc: '' },
  { id: 'f_tail9', name: 'Tail of Rags', mp: 0, target: 'enemies', kind: 'phys', power: 0.66, fx: 'slash', desc: '' },
  { id: 'f_loop9', name: 'Loop the Loop', mp: 0, target: 'enemy', kind: 'phys', power: 1.45, fx: 'bite', desc: '' },
  { id: 'f_highwind', name: 'High Wind', mp: 0, target: 'enemies', kind: 'magic', power: 0.8, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_bolt9', name: 'And ANOTHER Thing', mp: 0, target: 'enemy', kind: 'magic', power: 1.6, element: 'bolt', fx: 'bolt', desc: '' },
  { id: 'f_rumble', name: 'Rumble', mp: 0, target: 'enemies', kind: 'magic', power: 0.7, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_hail', name: 'Hail', mp: 0, target: 'enemies', kind: 'phys', power: 0.72, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_remember', name: 'And in MARCH', mp: 0, target: 'enemy', kind: 'magic', power: 1.9, element: 'bolt', fx: 'bolt', desc: '' },
  { id: 'f_wave9', name: 'A Gracious Wave', mp: 0, target: 'enemies', kind: 'magic', power: 0.8, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_scepter', name: 'Scepter', mp: 0, target: 'enemy', kind: 'phys', power: 1.4, fx: 'slash', desc: '' },
  { id: 'f_poise', name: 'Perfect Poise', mp: 0, target: 'self', kind: 'status', power: 0, status: 'defUp', time: 0.6, fx: 'buff', desc: '' },
  { id: 'f_portrait', name: 'As Seen From Above', mp: 0, target: 'enemies', kind: 'magic', power: 1.05, element: 'fire', fx: 'meteor', desc: '' },
  { id: 'f_noface', name: 'No Face', mp: 0, target: 'enemy', kind: 'magic', power: 1.5, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_tray', name: 'Tray', mp: 0, target: 'enemy', kind: 'phys', power: 1.3, fx: 'slash', desc: '' },
  { id: 'f_bowlow', name: 'Bow and Scrape', mp: 0, target: 'self', kind: 'status', power: 0, status: 'atkUp', time: 0.6, fx: 'buff', desc: '' },
  { id: 'f_shears', name: 'Shears', mp: 0, target: 'enemies', kind: 'phys', power: 0.62, fx: 'slash', desc: '' },
  { id: 'f_threeflames', name: 'Three Flames', mp: 0, target: 'enemies', kind: 'magic', power: 0.62, element: 'fire', fx: 'fire', desc: '' },
  { id: 'f_wax', name: 'Hot Wax', mp: 0, target: 'enemy', kind: 'magic', power: 1.1, element: 'fire', status: 'slow', chance: 0.4, fx: 'fire', desc: '' },
  { id: 'f_tut', name: 'Tut Tut', mp: 0, target: 'enemy', kind: 'phys', power: 1.15, push: 0.3, fx: 'slash', desc: '' },
  { id: 'f_bump', name: 'Bump', mp: 0, target: 'enemy', kind: 'phys', power: 1.5, time: 1.25, fx: 'bite', desc: '' },
  { id: 'f_chill', name: 'Chill', mp: 0, target: 'enemy', kind: 'magic', power: 1.25, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_underdoor', name: 'Under the Door', mp: 0, target: 'enemies', kind: 'magic', power: 0.6, element: 'ice', status: 'slow', chance: 0.2, fx: 'ice', desc: '' },
  { id: 'f_ankle', name: 'By the Ankle', mp: 0, target: 'enemy', kind: 'phys', power: 1.35, push: 0.2, fx: 'dark', desc: '' },
  { id: 'f_announce', name: 'Announce', mp: 0, target: 'enemies', kind: 'magic', power: 0.72, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_cane', name: 'Cane', mp: 0, target: 'enemy', kind: 'phys', power: 1.3, fx: 'slash', desc: '' },
  { id: 'f_dismissed', name: 'You May Go', mp: 0, target: 'enemy', kind: 'phys', power: 1.2, push: 0.5, fx: 'slash', desc: '' },
  { id: 'f_peck', name: 'Peck', mp: 0, target: 'enemy', kind: 'phys', power: 1.3, fx: 'bite', desc: '' },
  { id: 'f_scream', name: 'Scream', mp: 0, target: 'enemies', kind: 'magic', power: 0.68, status: 'slow', chance: 0.25, fx: 'dark', desc: '' },
  { id: 'f_spurs', name: 'Spurs', mp: 0, target: 'enemy', kind: 'phys', power: 0.65, hits: 2, fx: 'slash', desc: '' },
  { id: 'f_hundredeyes', name: 'A Hundred Eyes', mp: 0, target: 'enemies', kind: 'magic', power: 0.9, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_mane', name: 'Shake the Mane', mp: 0, target: 'enemies', kind: 'phys', power: 0.72, fx: 'slash', desc: '' },
  { id: 'f_maul', name: 'Maul', mp: 0, target: 'enemy', kind: 'phys', power: 1.4, time: 1.15, fx: 'bite', desc: '' },
  { id: 'f_longreach', name: 'Reach', mp: 0, target: 'enemy', kind: 'magic', power: 1.45, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_wolfhour', name: 'The Hour of the Wolf', mp: 0, target: 'enemies', kind: 'magic', power: 0.72, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_nodawn', name: 'No Dawn', mp: 0, target: 'enemies', kind: 'magic', power: 1.7, element: 'dark', fx: 'meteor', desc: '' },
  // chapter 6
  { id: 'f_drip', name: 'Drip', mp: 0, target: 'enemy', kind: 'magic', power: 1.15, element: 'dark', fx: 'dark', drain: 0.5, desc: '' },
  { id: 'f_kick', name: 'Kick', mp: 0, target: 'enemy', kind: 'phys', power: 1.3, push: 0.12, fx: 'slash', desc: '' },
  { id: 'f_spores', name: 'Spores', mp: 0, target: 'enemies', kind: 'magic', power: 0.55, status: 'slow', chance: 0.2, fx: 'poison', desc: '' },
  { id: 'f_longsleeve', name: 'Long Sleeve', mp: 0, target: 'enemy', kind: 'phys', power: 1.1, push: 0.3, fx: 'dark', desc: '' },
  { id: 'f_coldflame', name: 'Cold Flame', mp: 0, target: 'enemy', kind: 'magic', power: 1.35, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_flicker', name: 'Flicker', mp: 0, target: 'enemies', kind: 'magic', power: 0.65, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_snuff', name: 'Snuff Out', mp: 0, target: 'enemy', kind: 'phys', power: 1.4, shade: 2, fx: 'smoke', desc: '' },
  { id: 'f_smother', name: 'Smother', mp: 0, target: 'enemies', kind: 'magic', power: 0.75, element: 'dark', shade: 2, fx: 'smoke', desc: '' },
  { id: 'f_wick', name: 'Trim the Wick', mp: 0, target: 'enemy', kind: 'phys', power: 1.2, status: 'slow', chance: 0.6, fx: 'slash', desc: '' },
  { id: 'f_blotch', name: 'Spill', mp: 0, target: 'enemies', kind: 'magic', power: 0.7, element: 'dark', shade: 2, fx: 'dark', desc: '' },
  { id: 'f_quill', name: 'Quill', mp: 0, target: 'enemy', kind: 'phys', power: 1.35, fx: 'slash', desc: '' },
  { id: 'f_bow', name: 'Take a Bow', mp: 0, target: 'self', kind: 'status', power: 0, status: 'atkUp', time: 0.6, fx: 'buff', desc: '' },
  { id: 'f_upstage', name: 'Upstage', mp: 0, target: 'enemy', kind: 'phys', power: 1.35, push: 0.35, fx: 'slash', desc: '' },
  { id: 'f_flourish', name: 'Flourish', mp: 0, target: 'enemies', kind: 'phys', power: 0.7, fx: 'slash', desc: '' },
  { id: 'f_corona', name: 'Corona', mp: 0, target: 'enemies', kind: 'magic', power: 0.75, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_blindspot', name: 'Blind Spot', mp: 0, target: 'enemy', kind: 'magic', power: 1.45, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_backhand', name: 'Widdershins', mp: 0, target: 'enemy', kind: 'phys', power: 1.3, push: 0.3, fx: 'slash', desc: '' },
  { id: 'f_totality', name: 'Totality', mp: 0, target: 'enemies', kind: 'magic', power: 1.5, element: 'dark', shade: 3, fx: 'meteor', desc: '' },
  // chapter 5
  { id: 'f_sap', name: 'Sap', mp: 0, target: 'enemy', kind: 'phys', power: 0.9, drain: 0.6, fx: 'poison', desc: '' },
  { id: 'f_snout', name: 'Snout First', mp: 0, target: 'enemy', kind: 'phys', power: 1.45, time: 1.25, fx: 'bite', desc: '' },
  { id: 'f_silk', name: 'Silk', mp: 0, target: 'enemy', kind: 'status', power: 0, status: 'slow', chance: 0.85, time: 0.7, fx: 'sleep', desc: '' },
  { id: 'f_pollen', name: 'Pollen', mp: 0, target: 'enemies', kind: 'magic', power: 0.65, fx: 'poison', status: 'poison', chance: 0.2, desc: '' },
  { id: 'f_seeds', name: 'Seed Shot', mp: 0, target: 'enemies', kind: 'phys', power: 0.65, fx: 'slash', desc: '' },
  { id: 'f_hum', name: 'The Hum Goes Up', mp: 0, target: 'allies', kind: 'status', power: 0, push: -0.45, status: 'atkUp', time: 0.7, fx: 'buff', desc: '' },
  { id: 'f_bigsting', name: 'Royal Sting', mp: 0, target: 'enemy', kind: 'phys', power: 1.6, status: 'poison', chance: 0.6, time: 1.2, fx: 'poison', desc: '' },
  { id: 'f_snatch', name: 'Snatch', mp: 0, target: 'enemy', kind: 'phys', power: 1.15, push: 0.35, fx: 'steal', desc: '' },
  { id: 'f_feathers', name: 'Feathers', mp: 0, target: 'enemies', kind: 'phys', power: 0.7, fx: 'slash', desc: '' },
  { id: 'f_lamplight', name: 'Lamp Light', mp: 0, target: 'enemies', kind: 'magic', power: 0.75, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_swoop', name: 'Swoop', mp: 0, target: 'enemy', kind: 'phys', power: 1.4, fx: 'bite', desc: '' },
  { id: 'f_thorns', name: 'Thorns', mp: 0, target: 'enemies', kind: 'phys', power: 0.7, fx: 'slash', desc: '' },
  { id: 'f_root', name: 'Root', mp: 0, target: 'enemy', kind: 'phys', power: 1, push: 0.45, fx: 'slash', desc: '' },
  { id: 'f_unfurl', name: 'Unfurl', mp: 0, target: 'self', kind: 'status', power: 0, status: 'defUp', shade: -3, time: 0.6, fx: 'buff', desc: '' },
  { id: 'f_fullbloom', name: 'Full Bloom', mp: 0, target: 'enemies', kind: 'magic', power: 1.5, element: 'light', fx: 'meteor', desc: '' },
  // chapter 4
  { id: 'f_armsweep', name: 'Brass Arm', mp: 0, target: 'enemies', kind: 'phys', power: 0.75, fx: 'slash', desc: '' },
  { id: 'f_shatter', name: 'Splinters', mp: 0, target: 'enemies', kind: 'phys', power: 0.65, fx: 'slash', desc: '' },
  { id: 'f_whirl', name: 'Whirl', mp: 0, target: 'enemies', kind: 'phys', power: 0.55, push: 0.12, fx: 'smoke', desc: '' },
  { id: 'f_puff', name: 'Hot Breath', mp: 0, target: 'enemy', kind: 'magic', power: 1.2, element: 'fire', fx: 'fire', desc: '' },
  { id: 'f_prism', name: 'Seven Colors', mp: 0, target: 'enemies', kind: 'magic', power: 0.7, element: 'light', fx: 'holy', desc: '' },
  { id: 'f_turnover', name: 'Turn Over', mp: 0, target: 'enemy', kind: 'status', power: 0, status: 'slow', chance: 0.8, time: 0.7, fx: 'sleep', desc: '' },
  { id: 'f_drag', name: 'Drag Under', mp: 0, target: 'enemy', kind: 'phys', power: 1.25, push: 0.4, fx: 'ice', desc: '' },
  { id: 'f_breaker', name: 'Breaker', mp: 0, target: 'enemies', kind: 'magic', power: 0.75, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_lowwater', name: 'Low Water', mp: 0, target: 'enemies', kind: 'magic', power: 1, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_spines', name: 'Spines', mp: 0, target: 'enemy', kind: 'phys', power: 1.05, fx: 'slash', desc: '' },
  { id: 'f_curl', name: 'Curl Up', mp: 0, target: 'self', kind: 'status', power: 0, status: 'defUp', time: 0.6, fx: 'buff', desc: '' },
  { id: 'f_focuspoint', name: 'The Burning Point', mp: 0, target: 'enemies', kind: 'magic', power: 1.35, element: 'fire', fx: 'meteor', desc: '' },
  // chapter 10
  { id: 'f_chirp', name: 'Scrape', mp: 0, target: 'enemies', kind: 'magic', power: 0.62, element: 'bolt', fx: 'bolt', desc: '' },
  { id: 'f_wrongnote', name: 'Wrong Note', mp: 0, target: 'enemy', kind: 'magic', power: 1.15, push: 0.3, fx: 'sleep', desc: '' },
  { id: 'f_bites', name: 'All Over', mp: 0, target: 'enemy', kind: 'phys', power: 0.27, hits: 5, fx: 'bite', desc: '' },
  { id: 'f_headheight', name: 'At Head Height', mp: 0, target: 'enemies', kind: 'phys', power: 0.6, fx: 'smoke', desc: '' },
  { id: 'f_splat', name: 'Splat', mp: 0, target: 'enemy', kind: 'magic', power: 1.3, element: 'fire', fx: 'fire', desc: '' },
  { id: 'f_run10', name: 'The Colors Run', mp: 0, target: 'enemies', kind: 'magic', power: 0.68, element: 'fire', fx: 'fire', desc: '' },
  { id: 'f_stroke', name: 'Broad Stroke', mp: 0, target: 'enemies', kind: 'phys', power: 0.68, fx: 'slash', desc: '' },
  { id: 'f_flick', name: 'Flick', mp: 0, target: 'enemy', kind: 'phys', power: 1.3, fx: 'slash', desc: '' },
  { id: 'f_sleeve', name: 'Empty Sleeve', mp: 0, target: 'enemy', kind: 'phys', power: 1.4, fx: 'dark', desc: '' },
  { id: 'f_somebody', name: 'Is Somebody There', mp: 0, target: 'enemies', kind: 'magic', power: 0.7, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_creak', name: 'Creak', mp: 0, target: 'enemies', kind: 'magic', power: 0.66, push: 0.1, fx: 'smoke', desc: '' },
  { id: 'f_stairthree', name: 'The Third Stair', mp: 0, target: 'enemy', kind: 'phys', power: 1.35, push: 0.3, fx: 'slash', desc: '' },
  { id: 'f_fluff', name: 'Up Your Nose', mp: 0, target: 'enemy', kind: 'phys', power: 1.1, status: 'slow', chance: 0.35, fx: 'smoke', desc: '' },
  { id: 'f_stall', name: 'One More Story', mp: 0, target: 'enemies', kind: 'magic', power: 0.8, element: 'light', push: 0.14, fx: 'holy', desc: '' },
  { id: 'f_water', name: 'A Drink of Water', mp: 0, target: 'enemy', kind: 'magic', power: 1.45, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_kick10', name: 'Drumming Its Heels', mp: 0, target: 'enemies', kind: 'phys', power: 0.78, fx: 'slash', desc: '' },
  { id: 'f_nottired', name: 'NOT TIRED', mp: 0, target: 'enemies', kind: 'magic', power: 1.05, element: 'fire', shade: -2, time: 1.2, fx: 'meteor', desc: '' },
  { id: 'f_duster', name: 'Duster', mp: 0, target: 'enemies', kind: 'phys', power: 0.78, fx: 'smoke', desc: '' },
  { id: 'f_fold', name: 'Fold in Four', mp: 0, target: 'enemy', kind: 'phys', power: 1.5, push: 0.2, fx: 'slash', desc: '' },
  { id: 'f_lid', name: 'Lid Down', mp: 0, target: 'enemy', kind: 'phys', power: 1.55, time: 1.2, fx: 'bite', desc: '' },
  { id: 'f_sheets', name: 'Dust Sheets', mp: 0, target: 'enemies', kind: 'magic', power: 0.85, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_snore', name: 'Snore', mp: 0, target: 'enemies', kind: 'magic', power: 0.42, fx: 'sleep', desc: '' },
  { id: 'f_whoo', name: 'WHO', mp: 0, target: 'enemies', kind: 'magic', power: 0.95, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_talons', name: 'Both Feet', mp: 0, target: 'enemy', kind: 'phys', power: 0.85, hits: 2, fx: 'bite', desc: '' },
  { id: 'f_wingbeat', name: 'Wingbeat', mp: 0, target: 'enemies', kind: 'phys', power: 0.9, fx: 'smoke', desc: '' },
  { id: 'f_bark', name: 'Woof', mp: 0, target: 'enemies', kind: 'magic', power: 0.7, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_longbite', name: 'Bite', mp: 0, target: 'enemy', kind: 'phys', power: 1.4, fx: 'bite', desc: '' },
  { id: 'f_tailwag', name: 'Wag', mp: 0, target: 'enemies', kind: 'phys', power: 0.72, fx: 'slash', desc: '' },
  { id: 'f_fetch', name: 'Fetch', mp: 0, target: 'enemy', kind: 'phys', power: 1.2, push: 0.35, fx: 'steal', desc: '' },
  { id: 'f_cold10', name: 'The Cold Side of the Bed', mp: 0, target: 'enemy', kind: 'magic', power: 1.5, element: 'ice', fx: 'ice', desc: '' },
  { id: 'f_reach', name: 'What Was That', mp: 0, target: 'enemies', kind: 'magic', power: 0.8, element: 'dark', fx: 'dark', desc: '' },
  { id: 'f_overhead', name: 'All of It at Once', mp: 0, target: 'enemy', kind: 'phys', power: 1.6, fx: 'dark', desc: '' },
  { id: 'f_threeam', name: 'Three in the Morning', mp: 0, target: 'enemies', kind: 'magic', power: 0.95, element: 'dark', time: 1.1, fx: 'meteor', desc: '' },
  { id: 'f_whatif', name: 'What If', mp: 0, target: 'enemy', kind: 'magic', power: 1.45, element: 'dark', push: 0.2, fx: 'dark', desc: '' },
  { id: 'f_holdon', name: 'Don\'t Go', mp: 0, target: 'enemy', kind: 'phys', power: 1.3, fx: 'dark', desc: '' },
  // twice as hard on anyone standing in the sun, and barely felt in the shade (rules/battle.ts `SEARING`)
  { id: 'f_highnoon', name: 'High Noon', mp: 0, target: 'enemies', kind: 'magic', power: 1.5, element: 'light', fx: 'meteor', desc: '' },
];

export const SKILLS: Record<string, Skill> = byId(list);

const WHO: Record<Target, string> = { enemy: 'One foe', enemies: 'All foes', ally: 'One ally', allies: 'Whole party', self: 'Yourself', deadAlly: 'One fallen ally' };
const NAME: Record<Element, string> = { fire: 'fire', ice: 'ice', bolt: 'lightning', light: 'light', dark: 'dark' };

/** The numbers under a skill's description. */
/** What a status does, where the name of it doesn't say. */
const WORDS: Partial<Record<string, string>> = { atkUp: '+30% attack and magic for 3 turns', defUp: '25% less damage taken for 3 turns' };
/** What a chance is a chance of. */
const MAY: Partial<Record<string, string>> = { poison: 'to poison', sleep: 'to put to sleep', slow: 'to slow' };
export function skillFacts(s: Skill): string {
  const out = [WHO[s.target]];
  if (s.pair) out.unshift('Duet');
  const x = (n: number) => `${Math.round(n * 100) / 100}x`;
  if (s.kind === 'phys') out.push(`${x(s.power)} ${s.pair ? 'the best of both' : 'ATK'}${s.hits ? `, ${s.hits} hits` : ''}`);
  if (s.kind === 'magic') out.push(`${x(s.power)} ${s.pair ? 'the best of both' : 'MAG'}`);
  if (s.kind === 'heal') out.push(`heals ${x(s.power)} ${s.pair ? 'the best of both' : 'MAG'}`);
  if (s.element) out.push(NAME[s.element]);
  if (s.inSun) out.push(`${x(s.inSun)} in the sun`);
  if (s.inShade) out.push(`${x(s.inShade)} in the shade`);
  if (s.status && WORDS[s.status]) out.push(WORDS[s.status]!);
  if (s.chance && s.chance < 1) out.push(`${Math.round(s.chance * 100)}% ${MAY[s.status ?? ''] ?? 'chance'}`);
  if (s.time && s.time < 1) out.push('quick');
  if (s.time && s.time > 1) out.push('slow to recover');
  return out.join(' · ').replace(/·/g, '-');
}
