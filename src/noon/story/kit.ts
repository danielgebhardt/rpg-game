/** What every town does the same way: paying up, a bed for the night, and a board with notices on it. */
import { notice } from '../../data/notice';
import { has, rest, set } from '../rules/state';
import { charm, got } from './ch1';
import type { Ctx } from './ctx';

export async function pay(c: Ctx, gold: number, why = '') {
  c.st.gold += gold;
  c.sfx('chest');
  await c.say(`${why}Received ${gold} gold.`);
}

/** A night's sleep, and how it was. */
export async function night(c: Ctx, how: string) {
  await c.fadeOut(700);
  for (const h of c.st.party) rest(h);
  c.sfx('inn');
  c.refresh();
  await c.fadeIn(700);
  await c.say(`${how} HP and MP are full again.`);
}

/** `take`, `beat` and `paid` are flags. `after`: not up before this flag is set. Notices say what a thing does, never what to do about it. */
export interface Bounty { take: string; beat: string; paid: string; name: string; notice: string; gold: number; glass: number; charm?: string; after?: string }

/**
 * A board: pays for what has been beaten, then shows what is left. `purse`: where the money is. `empty`: what the board says with nothing on it.
 * `more`: other things pinned to it.
 */
export async function board(c: Ctx, bounties: Bounty[], o: { title: string; purse: string; empty: string; more?: { name: string; pick: () => Promise<void> }[] }): Promise<void> {
  const { st } = c;
  for (const b of bounties) {
    if (!has(st, b.beat) || has(st, b.paid)) continue;
    set(st, b.paid);
    await pay(c, b.gold, `${b.name}: done! ${o.purse} `);
    await got(c, 'seaglass', b.glass);
    if (b.charm) await charm(c, b.charm);
  }
  const open = bounties.filter((b) => !has(st, b.beat) && (!b.after || has(st, b.after)));
  const more = o.more ?? [];
  if (!open.length && !more.length) return c.say(o.empty);
  const r = await c.choose([...open.map((b) => notice(b.name, has(st, b.take) ? 'Taken' : 'New')), ...more.map((m) => m.name), 'Leave it'], o.title);
  if (r < 0) return;
  const b = open[r];
  if (!b) return more[r - open.length]?.pick();
  await c.say(b.notice);
  if (has(st, b.take)) return;
  if (!(await c.ask(`${b.gold} gold${b.charm ? ', sea glass and a charm' : ' and sea glass'}. Take it on?`))) return;
  set(st, b.take);
  c.refresh();
}
