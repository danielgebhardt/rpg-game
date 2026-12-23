/** The card at the end of a chapter: the same one for all ten, from the script of each chapter's last scene. */
import type { Ctx } from './scripts';

export const CHAPTER_TITLES = ['The Ember Shard', 'The Gale Shard', 'Across the Ember Sea', 'The Dusk Shard', 'The Long Night', 'Scattered', 'The Dawnforge', 'Vesperholt', 'Duskhold', 'Daybreak'];

/** `n` counts from 1. Anything the player needs to know next is said after it, not on it. */
export async function chapterDone(c: Ctx, n: number) {
  c.sfx('levelup');
  await c.say(`Chapter ${n} complete: ${CHAPTER_TITLES[n - 1]}.`, '');
}
