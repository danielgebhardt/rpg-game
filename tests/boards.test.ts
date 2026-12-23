import { expect, test } from 'vitest';
import { BOUNTIES, boardCalls, boardsOf } from '../src/data/bounties';
import { MAPS } from '../src/data/maps';
import { cellAt } from '../src/world/legend';
import { newGame, setFlag } from '../src/game/state';

const boards = Object.values(MAPS).flatMap((m) => boardsOf(m).map((b) => ({ m, ...b })));

test('every bounty is on a board that stands on some map, and is drawn as one', () => {
  // (an unlisted board script would leave its board looking like a plain signpost)
  expect(new Set(boards.map((b) => b.board))).toEqual(new Set(BOUNTIES.map((b) => b.board)));
  for (const b of boards) expect(cellAt(b.m, b.x, b.y, new Set()), b.m.id).toMatchObject({ obj: 'sign', solid: true });
});

test('a board calls for a new notice and for a reward, not during a hunt or once all is paid', () => {
  const st = newGame();
  const ids = BOUNTIES.filter((b) => b.board === 'lastlight').map((b) => b.id);
  expect(boardCalls(st, 'lastlight')).toBe(true);
  for (const id of ids) setFlag(st, `bounty:${id}`);
  expect(boardCalls(st, 'lastlight')).toBe(false);
  setFlag(st, `bounty_slain:${ids[0]}`);
  expect(boardCalls(st, 'lastlight')).toBe(true);
  setFlag(st, `bounty_paid:${ids[0]}`);
  expect(boardCalls(st, 'lastlight')).toBe(false);
});
