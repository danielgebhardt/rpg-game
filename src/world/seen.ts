/** What the party has seen of a map. Dungeons fill in as they are walked (kept in the save, `st.seen`); other places are known at once. */
import type { MapDef } from '../data/maps';

/** how far the party sees, in tiles */
const SIGHT = 6;
/** a bit per tile, four to a letter, by map id */
export type SeenStore = Record<string, string>;

export class Seen {
  readonly W: number;
  readonly H: number;
  private bits: Uint8Array;

  constructor(private map: Pick<MapDef, 'id' | 'kind' | 'rows'>, private store: () => SeenStore) {
    this.H = map.rows.length;
    this.W = map.rows[0].length;
    this.bits = new Uint8Array(this.W * this.H);
    if (map.kind === 'town' || map.kind === 'world' || map.kind === 'interior') this.bits.fill(1);
    else {
      const old = store()[map.id];
      if (old) for (let i = 0; i < this.bits.length; i++) this.bits[i] = (parseInt(old[i >> 2] ?? '0', 16) >> (i & 3)) & 1;
    }
  }

  has(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.W && y < this.H && !!this.bits[y * this.W + x];
  }

  /** The party stands here: remembers what is new round it, and returns those tiles. */
  look(px: number, py: number): { x: number; y: number }[] {
    const { W, H, bits } = this;
    const fresh: { x: number; y: number }[] = [];
    for (let y = Math.max(0, py - SIGHT); y <= Math.min(H - 1, py + SIGHT); y++)
      for (let x = Math.max(0, px - SIGHT); x <= Math.min(W - 1, px + SIGHT); x++) {
        if (bits[y * W + x] || (x - px) ** 2 + (y - py) ** 2 > (SIGHT + 0.5) ** 2) continue;
        bits[y * W + x] = 1;
        fresh.push({ x, y });
      }
    if (fresh.length) {
      let s = '';
      for (let i = 0; i < bits.length; i += 4) s += (bits[i] | ((bits[i + 1] ?? 0) << 1) | ((bits[i + 2] ?? 0) << 2) | ((bits[i + 3] ?? 0) << 3)).toString(16);
      this.store()[this.map.id] = s;
    }
    return fresh;
  }
}
