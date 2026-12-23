import { expect, test } from 'vitest';
import { BOUNTIES, boardCalls, boardsOf } from '../src/data/bounties';
import { bountyBoard } from '../src/game/scripts3';
import type { Choice } from '../src/data/notice';
import type { Ctx } from '../src/game/scripts';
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

test('the list sets each status apart from the name, in a colour of its own', async () => {
  const st = newGame();
  const [a, b, c] = BOUNTIES.filter((x) => x.board === 'lastlight');
  setFlag(st, 'tut_bounty');
  for (const f of [`bounty:${b.id}`, `bounty:${c.id}`, `bounty_slain:${c.id}`]) setFlag(st, f);
  const seen: Choice[] = [];
  const look = () => bountyBoard({ st, choose: async (o: Choice[]) => (seen.push(...o.slice(0, 3)), -1) } as unknown as Ctx, 'lastlight');
  await look();
  setFlag(st, `bounty_paid:${c.id}`);
  await look();
  const rows = [...seen.slice(0, 3), seen[5]];
  expect(rows.map((r) => r.label)).toEqual([a.name, b.name, c.name, c.name]);
  expect(rows.map((r) => r.right)).toEqual(['New', 'Hunting', 'Claim!', 'Done']);
  expect(new Set(rows.map((r) => r.rightColor)).size).toBe(4);
});
