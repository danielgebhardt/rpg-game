/** What plays during a battle, the same in every look. A script that names a song of its own (not just 'boss') gets it. */

/** The story's bosses up to chapter 4. */
const EARLY = ['mossback', 'stormwing', 'pyreclaw', 'rockworm', 'grimmald'];
/** The story's bosses from the Long Night on; the last of all have songs of their own. */
const LATE = ['sentinel', 'sable', 'rimehorn', 'murkmother', 'slagfather', 'twins', 'wray', 'duet', 'codex', 'shadow', 'chainwarden', 'lampeater', 'silver', 'stoppedhour', 'thousandeyed', 'kinddream'];

export function battleSong(troop: string, boss: boolean, asked?: string): string {
  if (asked && asked !== 'boss') return asked;
  if (/^bounty_/.test(troop)) return 'hunt';
  if (!/^boss_/.test(troop)) return asked ?? (boss ? 'boss' : 'battle');
  const id = troop.slice(5);
  return EARLY.includes(id) ? 'boss' : LATE.includes(id) ? 'nightboss' : 'hunt';
}
