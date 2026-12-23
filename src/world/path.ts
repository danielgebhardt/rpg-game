/** A* on the tile grid (4 directions). Returns the steps after `start`, ending at `goal`, or null. */
export function findPath(
  start: { x: number; y: number },
  goal: { x: number; y: number },
  passable: (x: number, y: number) => boolean,
  w: number,
  h: number,
  limit = 2000,
): { x: number; y: number }[] | null {
  if (start.x === goal.x && start.y === goal.y) return [];
  if (!passable(goal.x, goal.y)) return null;
  const key = (x: number, y: number) => y * w + x;
  const g = new Map<number, number>([[key(start.x, start.y), 0]]);
  const from = new Map<number, number>();
  const open: { x: number; y: number; f: number }[] = [{ ...start, f: 0 }];
  const hgt = (x: number, y: number) => Math.abs(x - goal.x) + Math.abs(y - goal.y);
  let n = 0;
  while (open.length && n++ < limit) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open.splice(bi, 1)[0];
    if (cur.x === goal.x && cur.y === goal.y) {
      const out: { x: number; y: number }[] = [];
      let k = key(cur.x, cur.y);
      while (k !== key(start.x, start.y)) {
        out.unshift({ x: k % w, y: Math.floor(k / w) });
        k = from.get(k)!;
      }
      return out;
    }
    const cg = g.get(key(cur.x, cur.y))!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || !passable(nx, ny)) continue;
      const k = key(nx, ny);
      const ng = cg + 1;
      if (ng < (g.get(k) ?? Infinity)) {
        g.set(k, ng);
        from.set(k, key(cur.x, cur.y));
        open.push({ x: nx, y: ny, f: ng + hgt(nx, ny) });
      }
    }
  }
  return null;
}

/**
 * The shortest walk to any of `goals`, going round people and doors where there is a way. Someone who strolls about
 * (`person`) is only walked towards when they shut the sole way through: they can move, a door would take the party off
 * the map. `open` is the ground itself, with everyone who stands still counted as solid.
 */
export function findWalk(
  start: { x: number; y: number },
  goals: { x: number; y: number }[],
  { open, person, door }: Record<'open' | 'person' | 'door', (x: number, y: number) => boolean>,
  w: number,
  h: number,
  limit?: number,
): { x: number; y: number }[] | null {
  const clear = (x: number, y: number) => open(x, y) && !person(x, y);
  for (const ok of [clear, open]) {
    let best: { x: number; y: number }[] | null = null;
    for (const g of goals) {
      const p = findPath(start, g, (x, y) => ok(x, y) && !door(x, y), w, h, limit);
      if (p && (!best || p.length < best.length)) best = p;
    }
    if (best) return best;
  }
  for (const ok of [clear, open])
    for (const g of goals) {
      const p = findPath(start, g, ok, w, h, limit);
      if (p) return p;
    }
  return null;
}
