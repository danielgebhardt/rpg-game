/**
 * Which look the games are drawn in: the original 2D or HD-2D. One choice for both games, kept beside the saves. The looks
 * are separate pages on the same site and read the same saves, so switching is: save, go to the other page, carry on.
 * No drawing here: every page imports this.
 */
export type Look = '2d' | 'hd2d';
export type GameNo = 1 | 2;

const KEY = 'dawnshard.look.v1';
/** The second game's 2D version is not in the build yet: turn this on with it. */
export const SECOND_2D: boolean = false;
/** To the title of a game on the main page, past the opening screen that picks one. */
const TITLE: Record<GameNo, string> = { 1: '#title', 2: '#title2' };
/** Added to a page's address to go straight into the newest autosave instead of the title. */
const RESUME: Record<GameNo, string> = { 1: '#resume', 2: '#resume2' };

/** The look a game opens in: the player's choice, or the one each game started out with. */
export function getLook(game: GameNo): Look {
  if (game === 2 && !SECOND_2D) return 'hd2d';
  let l: string | null = null;
  try {
    l = localStorage.getItem(KEY);
  } catch {
    /* storage blocked */
  }
  return l === '2d' || l === 'hd2d' ? l : game === 1 ? '2d' : 'hd2d';
}

/** False when it could not be stored. */
export function setLook(look: Look): boolean {
  try {
    localStorage.setItem(KEY, look);
    return true;
  } catch {
    return false;
  }
}

export const LOOK_NAME: Record<Look, string> = { '2d': '2D', hd2d: 'HD-2D' };
export const otherLook = (l: Look): Look => (l === '2d' ? 'hd2d' : '2d');

/** The page a game is on in a look, from the main page or from one under experiments/. */
export function lookUrl(game: GameNo, look: Look, resume = false, path = location.pathname): string {
  const root = path.includes('/experiments/') ? '../../' : './';
  return root + (look === '2d' ? '' : game === 1 ? 'experiments/hd2d/' : 'experiments/long-noon/') + (resume ? RESUME[game] : look === '2d' ? TITLE[game] : '');
}

/**
 * Go to the other look. Save first: `resume` makes the other page open the newest autosave. The page is replaced, not
 * added to the history, so Back can't bring a running game back that is older than its save.
 */
export function switchLook(game: GameNo, look: Look, resume: boolean) {
  setLook(look);
  location.replace(lookUrl(game, look, resume));
}

/** Which game this page was asked to carry on with (0: none). Asked once: a reload afterwards opens the title. */
export const takeResume = () => take(RESUME);
/** Which game's title this page was asked for (0: none). */
export const takeTitle = () => take(TITLE);
function take(of: Record<GameNo, string>): GameNo | 0 {
  const g = location.hash === of[1] ? 1 : location.hash === of[2] ? 2 : 0;
  if (g) history.replaceState(null, '', location.pathname + location.search);
  return g;
}
