/** The cast: heroes, villagers and monsters by name (see types.ts for what an Actor can do). */
import { LOOKS, type Look } from '@game/art/chars';
import type { Actor, ActorFactory } from './types';
import { FOLK, HERO, folk, person } from './actorfolk';
import { makeMonster } from './monsters';

export const actors: ActorFactory = {
  hero: (id) => person((HERO[id] ?? HERO.kael)()),
  npc(look): Promise<Actor> {
    if (typeof look === 'string') {
      if (look.startsWith('mon:')) return makeMonster(look.slice(4));
      if (HERO[look]) return person(HERO[look]());
      if (FOLK[look]) return person(FOLK[look]());
      return person(folk(LOOKS[look] ?? LOOKS.man, look));
    }
    return person(folk(look as Look));
  },
  monster: makeMonster,
};
