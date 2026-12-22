/** How long battle text stays on screen, in ms. A tap moves on sooner. */

/** The name of a boss's move. */
export const LABEL_MS = 1100;

/** A message line. Lines that explain how a boss fights (`tip`) get far longer than plain ones. */
export const readMs = (text: string, tip = false) => (tip ? Math.max(2400, 1000 + text.length * 60) : Math.max(1000, 400 + text.length * 35));
