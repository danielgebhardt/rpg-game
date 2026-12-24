/** A battle won in the middle of a scene is saved at once, so that closing the app right after it doesn't take the win back. Both looks. */
import type { Ctx } from './scripts';
import type { GameState } from './state';

/** Everything a scene could have changed. The clocks and the bookkeeping here don't count. */
const shot = (st: GameState) => JSON.stringify({ ...st, playtime: 0, savedAt: 0, then: 0, fought: 0 });

/**
 * The scene's `Ctx`, with that rule added. The save names the scene as the one to go on with; played again, it says nothing until the battles
 * already won are behind it. That only works for a scene that did nothing before the battle but talk: if it changed anything, or if
 * the player chose something, nothing is saved until it is over, as before.
 */
export function resumable(id: string, c: Ctx, keep: () => void): Ctx {
  const { st } = c;
  const won = st.then === id ? [...(st.fought ?? [])] : [];
  if (!won.length) delete st.fought;
  const done = [...won];
  let clean: string | null = shot(st);
  const past = () => won.length > 0;
  const quiet = <A extends unknown[]>(f: (...a: A) => Promise<void>) => async (...a: A) => void (past() || (await f(...a)));
  const over = () => {
    if (st.then === id) st.then = undefined;
    delete st.fought;
  };
  return {
    ...c,
    say: quiet(c.say),
    wait: quiet(c.wait),
    sfx: (n) => void (past() || c.sfx(n)),
    shake: () => void (past() || c.shake()),
    flash: (n) => void (past() || c.flash(n)),
    ask: async (t, who) => {
      if (past()) return true;
      const yes = await c.ask(t, who);
      if (!yes) clean = null;
      return yes;
    },
    choose: (o, title) => {
      clean = null;
      return c.choose(o, title);
    },
    battle: async (troop, o) => {
      if (won[0] === troop) {
        won.shift();
        clean = shot(st);
        return 'win';
      }
      won.length = 0;
      const safe = clean !== null && clean === shot(st);
      const r = await c.battle(troop, {
        ...o,
        won: () => {
          if (!safe) return;
          done.push(troop);
          Object.assign(st, { then: id, fought: [...done] });
          keep();
        },
      });
      clean = safe && r === 'win' ? shot(st) : null;
      return r;
    },
    warp: (...a) => {
      over();
      return c.warp(...a);
    },
    ending: () => {
      over();
      return c.ending();
    },
  };
}
