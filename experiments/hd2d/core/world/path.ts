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
