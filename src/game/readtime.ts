/** How long battle text stays on screen, in ms. A tap moves on sooner. */

/** The name of a boss's move. */
export const LABEL_MS = 1100;

/** A message line. Lines about what a boss just did (`long`) get far longer than plain ones. */
export const readMs = (text: string, long = false) => (long ? Math.max(2400, 1000 + text.length * 60) : Math.max(1000, 400 + text.length * 35));
