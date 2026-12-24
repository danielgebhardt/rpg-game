/** A chair for a statue: chapter 6's quest that ends in chapter 3's towns. SPOILERS. */
import { addItem, has, set } from '../rules/state';
import { charm, got } from './ch1';
import type { Ctx } from './ctx';

const COST = 3000;
/** Halla, at her forge. Says whether that was what the visit was about. */
export async function hallaChair(c: Ctx): Promise<boolean> {
  const { st } = c;
  if (!has(st, 'chair_quest') || has(st, 'chair_made')) return false;
  await c.say('A chair. For a statue. So that its shadow can have a sit down.', 'Halla');
  await c.say('Yes.', 'Smudge');
  await c.say('...In thirty years nobody has asked me for anything that I wanted to make so much. It\'ll have to be bronze. It\'ll have to be big.', 'Halla');
  if (!(await c.ask(`The bronze alone is ${COST} gold. I won't charge for the hammering. ${COST} gold?`, 'Halla'))) return false;
  if (st.gold < COST) {
    await c.say('You\'re a bit short. I\'ll start with the feet.', 'Halla');
    return true;
  }
  st.gold -= COST;
  await c.fadeOut(500);
  c.sfx('inn');
  set(st, 'chair_made');
  addItem(st, 'stonechair', 1);
  await c.fadeIn(700);
  await c.say('There. I sat in it myself, to check. I\'d have slept, if I hadn\'t been on fire a bit.', 'Halla');
  await c.say('Received Halla\'s Chair. It takes all four of you to lift.');
  return true;
}
export async function seatStatue(c: Ctx) {
  await c.say('HALCYON, WHO KEPT THE NIGHT OUT. She has been standing here with both hands up since before any of you were tall enough to read it.');
  await c.say('Left a bit. My left. Down.', 'Juno');
  await c.say('The chair goes behind her with a noise like a very large bell. A crowd has gathered. Nobody tells you to stop.');
  await c.say('Is it a building?', 'Hat Seller');
  await c.say('It\'s a chair.', 'Maris');
  await c.say('On the paving stones the shadow of the statue still has its hands up. Then, when nobody but Smudge is looking, it feels behind it for the edge of the seat.');
  set(c.st, 'chair_done');
  delete c.st.inv.stonechair;
  c.sfx('chest');
  if (has(c.st, 'tarry_home')) {
    await c.say('A long way off to the west, somebody who isn\'t a statue any more has stopped in the middle of a step, and put a hand to the small of her back.');
    return chairThanks(c);
  }
  await c.say('She\'ll want to say thank you. She\'ll be in Ennelos for supper.', 'Smudge');
}
/** What she leaves for them, when she is no longer in Ennelos to say it herself. */
export async function chairThanks(c: Ctx) {
  await c.say('There is something on the arm of the bronze chair, with a label on it, in very careful writing: "EXACTLY THE RIGHT HEIGHT. THIS ONE IS TO PUT IN A POCKET. T."');
  set(c.st, 'chair_thanks');
  await charm(c, 'sparechair');
  return got(c, 'seaglass', 3);
}
/** Halcyon asks, if Tarry never got as far as asking. */
export async function halChair(c: Ctx): Promise<boolean> {
  if (has(c.st, 'chair_quest')) return false;
  await c.say('She never says so. But whenever we go through the square she looks up at that statue, and rubs her arms.', 'Halcyon');
  await c.say('Mine was holding its hands up for fifteen years, dear. One gets fond of it. If it only had something behind it, so that it could lean.', 'Tarry');
  if (!(await c.ask('A chair. If it was bronze, and it cast a good strong shadow. Would you see if anyone could make one?', 'Halcyon'))) return false;
  set(c.st, 'chair_quest');
  await c.say('Halla could. In the Old Harbour. She\'d do it just for the noise.', 'Juno');
  return true;
}
