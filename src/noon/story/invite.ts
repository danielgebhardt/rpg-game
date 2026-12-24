/** Chapter 7's three invitations, taken to people from earlier chapters. SPOILERS. */
import { has, set } from '../rules/state';
import type { Ctx } from './ctx';

type Guest = 'oda' | 'wenna' | 'tarry';
const GUESTS: Guest[] = ['oda', 'wenna', 'tarry'];
export const asked = (c: Ctx) => GUESTS.filter((g) => has(c.st, `asked_${g}`)).length;

const LINES: Record<Guest, (c: Ctx) => Promise<void>> = {
  oda: async (c) => {
    await c.say('She turns the card over, twice, and holds it up to see if there is anything behind it.');
    await c.say('She built a tower on my roof. She never came to see where it was going to go. And now it\'s dinner.', 'Oda');
    await c.say('You could tell her that.', 'Maris');
    await c.say('To her FACE?', 'Oda');
    await c.say('I think that\'s what it\'s for.', 'Teo');
    await c.say('...I\'ll want my good boots. Griff! We\'re going up in the world!', 'Oda');
  },
  wenna: async (c) => {
    await c.say('From HER. In her own hand. Look at that, she presses so hard. You can feel it from the back.', 'Wenna');
    await c.say('Will you come?', 'Juno');
    await c.say('There\'s a letter on my wall that says thank you, and I meant all of it. I\'ve never had the chance to say the rest of the sentence. Yes. I\'ll bring my bag.', 'Wenna');
    await c.say('It\'s a dinner.', 'Juno');
    await c.say('Somebody who has been on their feet for four hundred and thirty days has asked me to dinner. I\'ll bring my bag.', 'Wenna');
  },
  tarry: async (c) => {
    await c.say('It is a real card, and she is a shadow. She has to hold it with great concentration.');
    await c.say('Dinner. With a chair, I suppose?', 'Tarry');
    await c.say('I should think that there\'ll be sixty.', 'Smudge');
    await c.say('I\'ve stood outside her window, with her face on, for fifteen years. She has never once looked down and said good evening. I don\'t say it to be unkind. I\'d like to know what her voice sounds like from the front.', 'Tarry');
    await c.say('Quiet.', 'Smudge');
    await c.say('Yes. I thought that it might be. Tell them I\'m coming.', 'Tarry');
  },
};
/** Hands over a card, if there is one for this person. Says whether that was what the visit was about. */
export async function invite(c: Ctx, who: Guest): Promise<boolean> {
  const { st } = c;
  if (!has(st, 'met_thimble') || has(st, `asked_${who}`)) return false;
  await c.say('You hand over one of the cards with a gold edge. "Dinner. This evening. Do come. H."');
  await LINES[who](c);
  set(st, `asked_${who}`);
  c.sfx('chest');
  // off to get ready: at the palace already, by the time the party is
  await c.fadeOut(400);
  c.refresh();
  await c.fadeIn(400);
  if (asked(c) === GUESTS.length) delete st.inv.invitation;
  await c.say(asked(c) === GUESTS.length ? 'That is all three of them. Mrs. Thimble will want to know, back at the palace.' : `${asked(c) === 1 ? 'Two cards' : 'One card'} left.`);
  return true;
}
