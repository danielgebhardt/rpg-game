/** What waits at the notice boards, for the "!" over them, on the corner map and on the Map page. SPOILERS, like the rest of this folder. */
import type { NoonMap } from '../data/maps';
import { has, type NoonState } from '../rules/state';
import { BOUNTIES as B2 } from './ch2';
import { BOUNTIES as B3 } from './ch3';
import { BOUNTIES as B4 } from './ch4';
import { BOUNTIES as B5 } from './ch5';
import { BOUNTIES as B6 } from './ch6';
import { BOUNTIES as B7 } from './ch7';
import { BOUNTIES as B8 } from './ch8';
import { BOUNTIES as B9 } from './ch9';
import { BOUNTIES as B10 } from './ch10';

/** Each board by its script. A new one needs a line here. */
export const BOARDS: Record<string, { take: string; beat: string; paid: string; after?: string }[]> = {
  board2: B2, board3: B3, board4: B4, board5: B5, board6: B6, board7: B7, board8: B8, board9: B9, board10: B10,
};

export const boardsOf = (map: Pick<NoonMap, 'objects'>) => (map.objects ?? []).filter((o) => o.script in BOARDS).map(({ x, y, script }) => ({ x, y, board: script }));

/** How many rewards and how many new notices are waiting at a board. */
export function boardNews(st: NoonState, board: string): { rewards: number; notices: number } {
  const list = BOARDS[board];
  return {
    rewards: list.filter((b) => has(st, b.beat) && !has(st, b.paid)).length,
    notices: list.filter((b) => !has(st, b.beat) && !has(st, b.take) && (!b.after || has(st, b.after))).length,
  };
}
export const boardCalls = (st: NoonState, board: string) => {
  const n = boardNews(st, board);
  return n.rewards + n.notices > 0;
};
