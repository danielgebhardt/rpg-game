import { describe, expect, it } from 'vitest';
import { findWalk } from '../src/world/path';

/** '#' wall, 'P' someone strolling about, 'D' door, 'S' start, 'G' goal */
function walk(rows: string[]) {
  const at = (x: number, y: number) => rows[y][x];
  const find = (c: string) => rows.flatMap((r, y) => [...r].flatMap((k, x) => (k === c ? [{ x, y }] : [])));
  const path = findWalk(find('S')[0], find('G'), { open: (x, y) => at(x, y) !== '#', person: (x, y) => at(x, y) === 'P', door: (x, y) => at(x, y) === 'D' }, rows[0].length, rows.length);
  return path && { steps: path.length, over: path.map((p) => at(p.x, p.y)).join('') };
}

describe('tapped walks go round people', () => {
  it('steps round someone in the open', () => expect(walk(['.....', 'S.P.G', '.....'])).toEqual({ steps: 6, over: '.....G' }));
  it('takes a longer way round when there is one', () => expect(walk(['S.P.G', '.###.', '.....'])).toEqual({ steps: 8, over: '.......G' }));
  it('waits on the person rather than go through a door', () => expect(walk(['S.P.G', '#.D.#'])).toEqual({ steps: 4, over: '.P.G' }));
  it('heads for someone who shuts the only way', () => expect(walk(['S.P.G'])).toEqual({ steps: 4, over: '.P.G' }));
  it('picks the end nobody shuts off', () => expect(walk(['GPS...G'])).toEqual({ steps: 4, over: '...G' }));
  it('gives up at walls', () => expect(walk(['S.#.G'])).toBeNull());
});
