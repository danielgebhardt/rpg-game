import { CLASSES } from '../data/classes';
import { SHARDS } from '../data/shards';
import type { Ctx } from './scripts';
import { attune, hasFlag, setFlag, shardHolder } from './state';

/** The story hands a newly found shard to a hero, and explains Attunement the first time. */
export async function attuneScene(c: Ctx, id: string) {
  if (shardHolder(c.st, id)) return;
  const def = SHARDS[id];
  const hero = c.st.party.find((h) => h.id === def.defaultHero && !h.attuned) ?? c.st.party.find((h) => !h.attuned) ?? c.st.party[0];
  attune(c.st, id, hero.id);
  c.sfx('holy');
  c.flash(0xfff0c0);
  await c.say(`The ${def.name} glows and settles against ${CLASSES[hero.id].hero}'s heart. ${CLASSES[hero.id].hero} is now attuned to it.`, '');
  if (!hasFlag(c.st, 'tut_attune')) {
    setFlag(c.st, 'tut_attune');
    await c.say('An attuned shard grows with its bearer. Winning battles earns Shard Points, which unlock new strengths and skills.', '');
    await c.say('You can see a shard\'s path, or hand it to someone else, from Shards in the menu. What it has learned goes with it.', '');
    await c.say('Each hero draws out a different skill and final gift from a shard, so it pays to try it on someone new.', '');
  }
}
