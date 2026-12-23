/**
 * Charms: a handful in the whole game, each a rule of its own rather than a few more points of something. A hero carries
 * one. They come from side quests and bosses, never from shops, and sea glass makes one stronger at a campfire.
 * What they do is coded by id in rules/battle.ts; `power` is the number at each rank.
 */
export interface Charm {
  id: string;
  name: string;
  about: string;
  /** `n` is the power at its rank */
  rule: (n: number) => string;
  power: [number, number, number];
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
const list: Charm[] = [
  { id: 'tinrooster', name: 'Tin Rooster', about: 'Made for a roof. Faces the dawn, wherever it has got to.', rule: (n) => `${n === 1 ? 'Your first skill' : `Your first ${n} skills`} in each battle cost${n === 1 ? 's' : ''} no MP.`, power: [1, 2, 3] },
  { id: 'copperbell', name: 'Copper Bell', about: 'It holds a note long after it should have stopped.', rule: (n) => `Healing past full HP stays on you as a shield, up to ${pct(n)} of your HP.`, power: [0.15, 0.25, 0.4] },
  { id: 'pinchclaw', name: 'The Smaller Claw', about: 'He had two. He says you can keep this one.', rule: (n) => `Struck while defending, you strike back at ${pct(n)} of a normal attack.`, power: [0.6, 0.9, 1.3] },
  { id: 'whistle', name: 'Gull Whistle', about: 'One note, and everything with wings looks up.', rule: (n) => `Finish off a foe and your next turn comes ${pct(n)} sooner.`, power: [0.4, 0.6, 0.8] },
  { id: 'stopwatch', name: 'The Stopped Watch', about: 'It stopped at noon, like everyone. It seems to be waiting.', rule: (n) => `Once a battle, a blow that would fell you leaves you with ${pct(n)} of your HP.`, power: [0.05, 0.25, 0.5] },
  { id: 'parasol', name: 'Lio\'s Parasol', about: 'Three inches over the legal brim.', rule: (n) => `When you defend, the next ${n === 1 ? 'turn falls' : `${n} turns fall`} in shade.`, power: [1, 2, 3] },
  { id: 'brasspin', name: 'Brass Pin', about: 'It fell out when the clock struck. Nothing seems to miss it.', rule: (n) => `Act in the sun and you get ${n} MP back.`, power: [1, 2, 3] },
  { id: 'receipt', name: 'The Receipt', about: 'PAID IN FULL. It is very long.', rule: (n) => `The first blow to land on you in each battle does ${pct(n)} less.`, power: [0.5, 0.75, 1] },
  { id: 'level', name: 'Spirit Level', about: 'Hold still, and wait for the bubble.', rule: (n) => `Each time you Wait, you get ${pct(n)} of your HP back.`, power: [0.05, 0.08, 0.12] },
  { id: 'glasseye', name: 'The Glass Eye', about: 'It never blinks. It looks a little to your left.', rule: (n) => `Foes in the shade can't slip your blows${n > 1 ? `, and take ${pct(n - 1)} more from them` : ''}.`, power: [1, 1.15, 1.3] },
  { id: 'smallevening', name: 'A Small Evening', about: 'The size of a playing card. It is warm on one side.', rule: (n) => `When you fall, the next ${n} turns fall in shade, and the others get ${pct(0.1 * n)} of their HP back.`, power: [2, 3, 4] },
  { id: 'magpiering', name: 'The Magpie\'s Ring', about: 'It has somebody\'s name in it, scratched out, and yours.', rule: (n) => `Wait, and your next skill costs ${pct(n)} less MP.`, power: [0.3, 0.5, 0.75] },
  { id: 'inkwell', name: 'The Inkwell', about: 'It is never empty. It is never quite full, either.', rule: (n) => `Strike from the shade and you get ${pct(n)} of the damage back as HP.`, power: [0.08, 0.12, 0.18] },
  { id: 'sparechair', name: 'The Spare Chair', about: 'Somebody carved a very small one, to see how it would look.', rule: (n) => `If nothing has hurt you since your last turn, you hit ${pct(n)} harder.`, power: [0.2, 0.3, 0.45] },
  { id: 'placecard', name: 'The Place Card', about: 'It has your name on it, in a very careful hand.', rule: (n) => `You always take the first turn of a battle, and hit ${pct(n)} harder on it.`, power: [0.3, 0.6, 1] },
  { id: 'nightlight', name: 'Night Light', about: 'A candle in a jam jar. Somebody has drawn a moon on it.', rule: (n) => `End your turn in the shade and you get ${pct(n)} of your HP back.`, power: [0.04, 0.06, 0.09] },
  { id: 'lifebuoy', name: 'Life Buoy', about: 'It says OWLIGHT on it. It has only ever been used as a chair.', rule: (n) => `The first time anyone in the party falls in a battle, they get straight up again with ${pct(n)} of their HP.`, power: [0.2, 0.4, 0.7] },
  { id: 'haresfoot', name: 'The Hare\'s Foot', about: 'She still has all four. She won\'t say whose this was.', rule: (n) => `After every third turn you take, your next comes ${pct(n)} sooner.`, power: [0.5, 0.7, 0.9] },
  { id: 'kitestring', name: 'Ball of String', about: 'All of it. Somebody has wound it up again, very neatly.', rule: (n) => `Act straight after another hero and you hit ${pct(n)} harder.`, power: [0.12, 0.2, 0.3] },
  { id: 'otherglove', name: 'The Other Glove', about: 'The left one. It has been looking for you.', rule: (n) => `Use an item on somebody else, and ${n >= 1 ? 'all' : pct(n)} of its HP and MP come to you as well.`, power: [0.5, 0.75, 1] },
];
export const CHARMS: Record<string, Charm> = Object.fromEntries(list.map((c) => [c.id, c]));
/** Sea glass to go from this rank to the next. */
export const RANK_COST = [3, 6];
export const MAX_RANK = 3;
