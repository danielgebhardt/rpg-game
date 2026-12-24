/** What happens while walking about that is the same in both looks: scenes, what fights and chests pay. No drawing. */
import { OUTCLASS, troopLevel } from './data/foes';
import { HEROES } from './data/heroes';
import { ITEMS } from './data/items';
import type { NoonMap } from './data/maps';
import { SKILLS } from './data/skills';
import { rewards, xpFor, type Battle } from './rules/battle';
import { addItem, gainCp, gainXp, has, set } from './rules/state';
import { noon, remember } from './session';
import type { Ctx } from './story/ctx';
import { SCRIPTS } from './story/scripts';
import { talkFlag, talksFor } from './story/talks';

/**
 * Plays a scene. `here`: is the party still on the map it began on? `keep` saves. `from`: the tile to go back to when it is tried again.
 *
 * A battle won in the middle is saved at once, with the scene as the one to go on with: played again, it says nothing until
 * that battle is behind it, and then goes on. So a boss stays beaten, and what the scene hands out afterwards isn't lost.
 */
export async function playScene(id: string, c: Ctx, o: { here: () => boolean; keep: () => void; from?: { x: number; y: number } }): Promise<void> {
  const st = noon();
  const won = st.then === id ? [...(st.fought ?? [])] : [];
  if (!won.length) st.fought = undefined;
  remember(o.from);
  const talks = talksFor(st).map(talkFlag);
  const past = () => won.length > 0;
  await SCRIPTS[id]({
    ...c,
    say: async (t, who) => void (past() || (await c.say(t, who))),
    ask: async (t, who) => past() || c.ask(t, who),
    wait: async (ms) => void (past() || (await c.wait(ms))),
    battle: async (troop, how) => {
      if (won[0] === troop) return won.shift(), 'win';
      const r = await c.battle(troop, how);
      if (r === 'win') {
        st.fought = [...(st.then === id ? (st.fought ?? []) : []), troop];
        st.then = id;
        o.keep();
      }
      return r;
    },
    warp: (...a) => {
      st.fought = undefined;
      return c.warp(...a);
    },
  });
  if (!o.here()) return;
  // whatever the story has just got through needn't be sat through twice
  if (st.then === id) st.then = st.fought = undefined;
  o.keep();
  if (id !== 'campfire' && talksFor(st).some((t) => !talks.includes(talkFlag(t)))) c.toast('Somebody would like a talk by the campfire.');
}

/** Hands out what a won battle pays. */
export function pay(b: Battle) {
  const st = noon();
  const { gold, cp } = rewards(b);
  // everyone learns by their own level; what is told is the most anyone got
  const xp = Math.max(...st.party.map((h) => xpFor(b, h.level)));
  st.gold += gold;
  const lines: string[] = [];
  for (const h of st.party) {
    const name = HEROES[h.id].name;
    if (gainXp(h, xpFor(b, h.level))) lines.push(`${name} is now level ${h.level}!`);
    for (const s of gainCp(h, cp)) lines.push(`${name} learned ${SKILLS[s].name}!`);
  }
  return { xp, gold, cp, lines };
}

/** So far beneath the party that it falls without a fight. */
export function outclassed(troop: string) {
  const p = noon().party;
  return p.reduce((n, h) => n + h.level, 0) / p.length >= troopLevel(troop) + OUTCLASS;
}

/** Empties a chest into the bag, and says what was in it. Undefined when it has been opened before. */
export function takeChest(chest: NoonMap['chests'][number]): string | undefined {
  const st = noon();
  if (has(st, `chest:${chest.id}`)) return undefined;
  set(st, `chest:${chest.id}`);
  if (chest.gold) st.gold += chest.gold;
  if (chest.item) addItem(st, chest.item, chest.count ?? 1);
  return chest.gold ? `Found ${chest.gold} gold!` : `Found ${(chest.count ?? 1) > 1 ? `${chest.count} x ` : ''}${ITEMS[chest.item!].name}!`;
}
