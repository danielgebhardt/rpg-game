/** Built walls (rooms, towers, keeps): tall at the back and sides, cut low on the near side like a doll's house, so the floor is in view. */
import { dim } from './objects';
import type { Kit } from './kit';
import type { WallStyle } from './styles';

export function walls(k: Kit, W: number, H: number, isWall: (x: number, y: number) => boolean, s: WallStyle, r: () => number, taken: (x: number, y: number) => boolean = () => false) {
  const floor = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && !isWall(x, y);
  const LOW = 0.42;
  /** walls with floor just north of them would hide it: cut them */
  const high = (x: number, y: number) => (floor(x, y - 1) ? LOW : floor(x, y - 2) || ((floor(x - 1, y - 1) || floor(x + 1, y - 1)) && !floor(x, y + 1)) ? LOW : s.high);
  const used = (x: number, y: number) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (floor(x + dx, y + dy)) return true;
    return false;
  };
  const uv = s.uv ?? 0.5;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; ) {
      if (!isWall(x, y) || !used(x, y)) { x++; continue; }
      const h = high(x, y);
      const front = floor(x, y + 1);
      let e = x;
      while (e + 1 < W && isWall(e + 1, y) && used(e + 1, y) && high(e + 1, y) === h && floor(e + 1, y + 1) === front) e++;
      const w = e - x + 1;
      const cx = (x + e) / 2;
      const z = -y;
      k.box(s.mat, cx, 0, z, w, h, 1, { color: s.color, top: s.top, uv });
      // a cap along the top
      k.box(s.trimMat ?? 'stone', cx, h - 0.02, z, w + 0.02, 0.1, 1.04, { color: s.trim, top: s.top });
      if (s.crenel) for (let i = 0; i < w; i++) k.box(s.trimMat ?? 'stone', x + i, h + 0.08, z, 0.5, 0.26, 1.02, { color: s.trim, top: s.top });
      if (front && h > 1) {
        const f = z - 0.5;
        if (s.dado) k.box(s.dado.mat, cx, 0, f - 0.02, w, 0.78, 0.05, { color: s.dado.color });
        k.box(s.trimMat ?? 'stone', cx, 0, f - 0.03, w, 0.12, 0.1, { color: s.trim });
        if (s.dado) k.box(s.trimMat ?? 'stone', cx, 0.76, f - 0.03, w, 0.07, 0.09, { color: s.trim });
        k.box(s.trimMat ?? 'stone', cx, h - 0.2, f - 0.03, w, 0.14, 0.1, { color: s.trim });
        for (let i = 0; i <= w; i += 2) k.box(s.trimMat ?? 'stone', x - 0.5 + Math.min(w - 0.07, Math.max(0.07, i)), 0, f - 0.03, 0.16, h, 0.12, { color: s.trim });
        if (s.window) for (let i = 1; i + 1 < w; i += 4) {
          let wx = x + i;
          if (taken(wx, y + 1)) wx += taken(wx + 1, y + 1) || wx + 1 >= e ? -1 : 1;
          if (wx <= x || taken(wx, y + 1)) continue;
          k.box(s.trimMat ?? 'stone', wx, 1.0, f - 0.03, 0.72, 0.8, 0.1, { color: dim(s.trim, 0.9) });
          k.box('glow', wx, 1.08, f - 0.09, 0.56, 0.64, 0.02, { color: s.window, shadow: false });
          k.box(s.trimMat ?? 'stone', wx, 1.08, f - 0.11, 0.05, 0.64, 0.02, { color: s.trim });
          k.box(s.trimMat ?? 'stone', wx, 1.38, f - 0.11, 0.56, 0.05, 0.02, { color: s.trim });
        }
      }
      x = e + 1;
    }
}
