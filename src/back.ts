/**
 * The phone's Back button. While a game is being played it does what Back does on the screen: it closes the window on top, or
 * opens the menu when there is none, and never leaves the game. On the title and opening screens it leaves as usual.
 *
 * The browser only tells a page about Back when there is an entry of the page's own to go back from, so one is kept in the history.
 */
let trap = false;

/** An HTML window over the game that Back closes first, if one is open. */
let over: (() => void) | null = null;
export const setOverlay = (close: (() => void) | null) => void (over = close);

/** the page is about to be replaced */
let leaving = false;

const arm = () => {
  if (trap || leaving) return;
  trap = true;
  history.pushState({ back: 1 }, '');
};

/** Before the page is replaced by another: takes the entry away, so that Back over there doesn't come here again. */
export function letGo(): Promise<void> {
  leaving = true;
  if (!trap) return Promise.resolve();
  trap = false;
  return new Promise((done) => {
    window.addEventListener('popstate', () => done(), { once: true });
    setTimeout(done, 500);
    history.back();
  });
}

/** `playing`: is a game running, so that Back should stay in it? */
export function handleBack(playing: () => boolean) {
  // Chrome skips entries that were made before the page was touched, so it waits for a touch or a key
  const touched = () => playing() && arm();
  window.addEventListener('pointerup', touched, true);
  window.addEventListener('keydown', touched, true);
  window.addEventListener('popstate', () => {
    if (!trap) return;
    trap = false;
    if (over) over();
    else if (!playing()) return history.back();
    else window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
    if (playing()) arm();
  });
  // brought back whole from the browser's memory, a running game would be older than its saves
  window.addEventListener('pageshow', (e) => e.persisted && playing() && location.reload());
}
