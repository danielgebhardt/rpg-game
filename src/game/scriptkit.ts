/** What the story scripts of every chapter do again and again: flags, rewards, bosses, bounty monsters and levers. */
import { BOARD_TOWN, BOUNTIES, bountyStatus } from '../data/bounties';
import { ITEMS } from '../data/items';
import type { Ctx } from './scripts';
import { addItem, hasFlag, setFlag } from './state';

export const has = (c: Ctx, f: string) => hasFlag(c.st, f);
export const flag = (c: Ctx, f: string) => setFlag(c.st, f);
export const inParty = (c: Ctx, id: string) => c.st.party.some((h) => h.id === id);

/** While the Long Night holds, story fights open deep in the Dusk. */
export const DUSK = -60;

export async function give(c: Ctx, item: string, n = 1) {
  addItem(c.st, item, n);
  c.sfx('chest');
  await c.say(`Received ${n > 1 ? n + ' x ' : ''}${ITEMS[item].name}!`);
}

/** A boss standing in the way, from the Dusk unless `opts` says otherwise; `f` is set once it is beaten. Returns true on a win. */
export async function boss(c: Ctx, troop: string, f: string, opts: Parameters<Ctx['battle']>[1] = {}) {
  const r = await c.battle(troop, { music: 'boss', tide: DUSK, ...opts });
  if (r !== 'win') return false;
  flag(c, f);
  c.refresh();
  return true;
}

/** The boards from before the Long Night: their monsters are met by day. */
const BY_DAY = ['cinder', 'greyfen'];

/** Fight a bounty monster standing on the map, if its notice was taken. `hint`: what somebody notices about it first. Returns how it went. */
export async function hunt(c: Ctx, id: string, growl: string, hint?: [text: string, who: string]) {
  const b = BOUNTIES.find((x) => x.id === id)!;
  if (bountyStatus(c.st, id) !== 'hunting') return;
  c.shake();
  await c.say(growl, b.name);
  if (hint) await c.say(...hint);
  const r = await c.battle(b.troop, { music: 'boss', tide: BY_DAY.includes(b.board) ? undefined : DUSK });
  if (r !== 'win') return r;
  flag(c, `bounty_slain:${id}`);
  c.refresh();
  await c.say(`${b.name} ${b.name.includes(' and ') ? 'are' : 'is'} beaten! Report back to the board in ${BOARD_TOWN[b.board]} to claim the reward.`, '');
  return r;
}

/** Something that is pulled once and stays: `line` says what it did, `after` that it won't move again. */
export async function pull(c: Ctx, f: string, line: string, after = 'The lever is down. It won\'t move back.') {
  if (has(c, f)) {
    await c.say(after, '');
    return;
  }
  flag(c, f);
  c.shake();
  c.sfx('door');
  c.refresh();
  await c.say(line, '');
}

/** An iron lever that opens something out of sight. */
export const lever = (c: Ctx, f: string, what: string) => pull(c, f, `The lever groans down. Somewhere nearby, ${what}.`);
