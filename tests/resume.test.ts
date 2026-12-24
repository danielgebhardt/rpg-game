import { describe, expect, it } from 'vitest';
import { BOUNTIES } from '../src/data/bounties';
import { MAPS } from '../src/data/maps';
import { QUESTS } from '../src/game/quests';
import { resumable } from '../src/game/resume';
import { SCRIPTS, type Ctx } from '../src/game/scripts';
import { newGame, newHero, type GameState } from '../src/game/state';

class Gone extends Error {}
/** Plays a scene on paper. `cut`: what was saved at the first win, if anything was. */
async function play(id: string, st: GameState) {
  const heard: string[] = [];
  let cut: string | undefined;
  let fights = 0;
  let end = 'done';
  const c = {
    st, say: async (t: string) => void heard.push(t), ask: async () => true, choose: async () => 0, shop: async () => {}, inn: async () => {},
    battle: async (_: string, o?: { won?: () => void }) => {
      fights++;
      st.gold += 7;
      o?.won?.();
      return 'win';
    },
    refresh() {}, fadeOut: async () => {}, fadeIn: async () => {}, wait: async () => {}, music() {}, sfx() {}, toast() {}, face() {}, walk: async () => {}, shake() {}, flash() {},
    ending: async () => { throw new Gone(); },
    warp: async (...a: unknown[]) => {
      end = a.join();
      throw new Gone();
    },
  } as unknown as Ctx;
  try {
    await SCRIPTS[id](resumable(id, c, () => (cut ??= JSON.stringify(st))));
  } catch (e) {
    if (!(e instanceof Gone)) throw e;
  }
  if (st.then === id) st.then = undefined;
  delete st.fought;
  return { heard, cut, fights, end, sum: JSON.stringify({ ...st, flags: [...st.flags].sort() }) };
}

describe('the app closed right after a battle in a scene (first game)', () => {
  const words = Object.values(SCRIPTS).map(String).join() + JSON.stringify([MAPS, QUESTS, BOUNTIES]);
  const flags = [...new Set(words.match(/\b[a-z]+[0-9]*(?:_[a-z0-9]+)+\b/g))];
  it('goes on to the same end as playing straight through', async () => {
    const ids = Object.keys(SCRIPTS).filter((id) => /battle\(|boss\(|hunt\(/.test(String(SCRIPTS[id])));
    let seen = 0;
    for (const id of ids) {
      const own = flags.filter((f) => String(SCRIPTS[id]).includes(f));
      // the flags a scene looks at decide whether it comes to a fight: try them one way and the other
      for (let n = 0; n < Math.min(64, 2 ** own.length); n++) {
        const st = (): GameState => ({ ...newGame(), party: ['kael', 'lyra', 'tobin', 'vex'].map((h) => newHero(h, 30)), gold: 50000, flags: own.filter((_, i) => (n >> i) & 1) });
        const a = await play(id, st()).catch(() => null);
        if (!a?.fights || !a.cut) continue;
        const b = await play(id, JSON.parse(a.cut) as GameState);
        expect({ id, end: b.end, sum: b.sum, fights: b.fights }).toEqual({ id, end: a.end, sum: a.sum, fights: a.fights - 1 });
        // nothing is heard twice, and nothing after the fight is missed
        expect(a.heard.slice(-b.heard.length || a.heard.length)).toEqual(b.heard);
        seen++;
        break;
      }
    }
    expect(seen).toBeGreaterThan(20);
  });
  it('a scene that did something before the fight is not saved in the middle', async () => {
    SCRIPTS.testGift = async (c) => {
      c.st.gold += 100;
      await c.battle('t3');
    };
    expect((await play('testGift', newGame())).cut).toBeUndefined();
    delete SCRIPTS.testGift;
  });
});
