/** A rest with the screen dark, as in a house or a chapel: everyone back to full HP and MP. */
import type { Ctx } from './scripts';
import { healAll } from './state';

export async function quietRest(c: Ctx, ms = 900) {
  await c.fadeOut(400);
  healAll(c.st);
  c.sfx('inn');
  await c.wait(ms);
  await c.fadeIn(400);
  c.refresh();
}

/** The chapel in Port Wyn heals whoever comes in, whatever the hour (`who` keeps it when Sister Odile is away). */
export async function chapelRest(c: Ctx, who = 'Sister Odile') {
  await quietRest(c, 700);
  await c.say('There. The tide\'s blessing on you.', who);
}
