/** Callings: what a hero does for a living. Each hero has a main one and borrows a second one's skills. */
export type CallingId = 'warrior' | 'mage' | 'cleric' | 'thief' | 'lancer' | 'bellringer' | 'shadewright' | 'sunwright' | 'beekeeper' | 'understudy' | 'steward' | 'chorister';

export interface Calling {
  id: CallingId;
  name: string;
  desc: string;
  /** what the main calling does to the hero's own stats */
  mul: { hp: number; mp: number; atk: number; mag: number; def: number; mdef: number; spd: number };
  /** skills in the order they are learned, with the calling points (CP) each needs in all */
  learns: { skill: string; cp: number }[];
  weapon: 'sword' | 'mace' | 'staff' | 'dagger';
}

const steps = (...ids: string[]) => ids.map((skill, i) => ({ skill, cp: [0, 20, 60, 150, 300, 500][i] }));

export const CALLINGS: Record<CallingId, Calling> = {
  warrior: { id: 'warrior', name: 'Warrior', desc: 'Tough, and hits hard. Best with the sun behind them.', weapon: 'sword', mul: { hp: 1.2, mp: 0.8, atk: 1.2, mag: 0.7, def: 1.2, mdef: 0.9, spd: 0.95 }, learns: steps('power', 'shove', 'cleave', 'warcry', 'noonblade') },
  mage: { id: 'mage', name: 'Mage', desc: 'Fire, ice and lightning, from as far away as possible.', weapon: 'staff', mul: { hp: 0.85, mp: 1.3, atk: 0.7, mag: 1.3, def: 0.8, mdef: 1.2, spd: 1 }, learns: steps('fire', 'frost', 'spark', 'slumber', 'blaze', 'umbral') },
  cleric: { id: 'cleric', name: 'Cleric', desc: 'Keeps everyone standing, and carries the parasol.', weapon: 'mace', mul: { hp: 1, mp: 1.2, atk: 0.85, mag: 1.15, def: 1, mdef: 1.2, spd: 0.95 }, learns: steps('heal', 'purify', 'ward', 'parasol', 'mendall', 'raise') },
  thief: { id: 'thief', name: 'Thief', desc: 'Quick hands, quicker feet. At home in the shade.', weapon: 'dagger', mul: { hp: 0.95, mp: 0.95, atk: 1.05, mag: 0.85, def: 0.9, mdef: 0.95, spd: 1.2 }, learns: steps('quickcut', 'venom', 'hurry', 'smoke', 'backstab') },
  lancer: { id: 'lancer', name: 'Lancer', desc: 'Long reach. Knocks foes back down the line.', weapon: 'sword', mul: { hp: 1.1, mp: 0.9, atk: 1.15, mag: 0.75, def: 1.1, mdef: 0.95, spd: 1 }, learns: steps('thrust', 'setspear', 'skewer', 'vault', 'holdline') },
  bellringer: { id: 'bellringer', name: 'Bellringer', desc: 'Decides whose turn it is.', weapon: 'mace', mul: { hp: 0.95, mp: 1.15, atk: 0.85, mag: 1.1, def: 0.95, mdef: 1.1, spd: 1.05 }, learns: steps('toll', 'firstbell', 'lull', 'changes', 'vespers') },
  shadewright: { id: 'shadewright', name: 'Shadewright', desc: 'Moves the shade around, and does its best work in it.', weapon: 'dagger', mul: { hp: 0.95, mp: 1.15, atk: 1, mag: 1.1, def: 0.95, mdef: 1.1, spd: 1.05 }, learns: steps('awning', 'shadestep', 'brightside', 'longshadow', 'cooldark', 'eclipse') },
  sunwright: { id: 'sunwright', name: 'Sunwright', desc: 'Clears the shade away, and burns whoever was in it.', weapon: 'staff', mul: { hp: 1, mp: 1.15, atk: 0.85, mag: 1.2, def: 0.95, mdef: 1.1, spd: 1 }, learns: steps('beam', 'burnoff', 'glare', 'daystar', 'sunlance', 'zenith') },
  beekeeper: { id: 'beekeeper', name: 'Beekeeper', desc: 'Honey for friends. Something else for everybody else.', weapon: 'staff', mul: { hp: 1.05, mp: 1.1, atk: 1, mag: 1.1, def: 1, mdef: 1.05, spd: 1.05 }, learns: steps('beesting', 'honeycomb', 'smokepot', 'waxguard', 'swarm', 'royaljelly') },
  understudy: { id: 'understudy', name: 'Understudy', desc: 'Has watched everybody else very closely.', weapon: 'dagger', mul: { hp: 1, mp: 1.15, atk: 1.05, mag: 1.05, def: 1, mdef: 1, spd: 1.1 }, learns: steps('cue', 'sayagain', 'doubleact', 'prompt', 'stagefright', 'curtain') },
  chorister: { id: 'chorister', name: 'Chorister', desc: 'Sings for everybody, and best before it gets light.', weapon: 'staff', mul: { hp: 1, mp: 1.25, atk: 0.8, mag: 1.2, def: 0.95, mdef: 1.2, spd: 1.05 }, learns: steps('hum', 'descant', 'groundbass', 'roundelay', 'dawnchorus', 'morningsong') },
  steward: { id: 'steward', name: 'Steward', desc: 'Sees that everyone is looked after, and that some people leave.', weapon: 'mace', mul: { hp: 1.05, mp: 1.15, atk: 1, mag: 1.15, def: 1.05, mdef: 1.1, spd: 1 }, learns: steps('aperitif', 'showout', 'nightcap', 'silverservice', 'candlelit', 'lastorders') },
};
export const CALLING_IDS = Object.keys(CALLINGS) as CallingId[];
