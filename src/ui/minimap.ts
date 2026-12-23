/**
 * The original 2D's small map in the corner while exploring (HD-2D's is experiments/hd2d/src/ui/minimap.ts). Dungeons
 * fill in as they are walked. A tap makes it big, another puts it back.
 */
import type Phaser from 'phaser';
import type { Dir, MapDef } from '../data/maps';
import type { Cell } from '../world/legend';
import { mapColor } from '../world/mapcolor';
import { Seen, type SeenStore } from '../world/seen';
import { DEPTH_UI, type UI } from './ui';

export interface MapMark {
  x: number;
  y: number;
  kind: 'exit' | 'chest' | 'person' | 'foe' | 'fire' | 'board';
}

const MARK = { exit: '#ffe49a', chest: '#ffb640', person: '#8fd0ff', foe: '#ff6a5a', fire: '#ff8a40', board: '#fff4d0' };
/** the widest the corner map gets, and how many tiles of a big map it shows round the party */
export const MINI = 48;
const SPAN = 24;
/** the two textures: the corner map and the big one, each as large as it can ever be */
const SIZE = { mini: MINI + 2, minibig: 256 };
const ARROW = ['..#..', '.###.', '#####'];

export class Minimap {
  private img: Phaser.GameObjects.Image;
  private map!: MapDef;
  private cells: Cell[][] = [];
  private seen!: Seen;
  private at = '';
  private next = 0;
  private shown = true;
  private corner = { right: 0, top: 0 };
  big = false;
  /** where it is on the screen, in logical pixels */
  box = { x: 0, y: 0, w: 0, h: 0 };

  constructor(private ui: UI, private store: () => SeenStore) {
    const { textures } = ui.scene;
    for (const [key, n] of Object.entries(SIZE)) if (!textures.exists(key)) textures.createCanvas(key, n, n);
    this.img = ui.scene.add.image(0, 0, 'mini').setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH_UI - 1).setAlpha(0.9);
  }

  /** A new map. `cells` is kept, so a gate that opens later shows too. */
  enter(map: MapDef, cells: Cell[][]) {
    this.map = map;
    this.cells = cells;
    this.seen = new Seen(map, this.store);
    this.at = '';
  }

  /** Its top right corner on the screen. */
  layout(right: number, top: number) {
    this.corner = { right, top };
    this.at = '';
  }

  setShown(on: boolean) {
    if (on === this.shown) return;
    this.shown = on;
    if (!on) this.big = false;
    this.img.setVisible(on);
    this.at = '';
  }

  toggle() {
    this.big = !this.big;
    this.at = '';
  }

  contains(x: number, y: number) {
    const { box } = this;
    return this.shown && x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;
  }

  /** Call every frame: it draws when the party has moved, and now and then for the people who stroll about. */
  update(px: number, py: number, dir: Dir, marks: () => MapMark[], time: number) {
    const k = `${px},${py},${dir}`;
    if (k === this.at && time < this.next) return;
    this.at = k;
    this.next = time + 500;
    this.seen.look(px, py);
    if (this.shown) this.draw(px, py, dir, marks());
  }

  private draw(px: number, py: number, dir: Dir, marks: MapMark[]) {
    const { W, H } = this.seen;
    const { ui } = this;
    const room = this.big ? Math.min(ui.W - 16, ui.H - 16, SIZE.minibig - 2) : MINI;
    // the corner map follows the party on a wide map; the big one shows the lot
    const vw = this.big ? W : Math.min(W, SPAN);
    const vh = this.big ? H : Math.min(H, SPAN);
    const s = Math.max(1, Math.min(this.big ? 10 : 4, Math.floor(room / Math.max(vw, vh))));
    const x0 = Math.max(0, Math.min(W - vw, px - (vw >> 1)));
    const y0 = Math.max(0, Math.min(H - vh, py - (vh >> 1)));
    const [w, h] = [vw * s + 2, vh * s + 2];
    const key = this.big ? 'minibig' : 'mini';
    const tex = ui.scene.textures.get(key) as Phaser.Textures.CanvasTexture;
    const g = tex.getContext();
    g.clearRect(0, 0, SIZE[key], SIZE[key]);
    g.fillStyle = '#8a96d8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#0c0e20';
    g.fillRect(1, 1, w - 2, h - 2);
    for (let y = 0; y < vh; y++)
      for (let x = 0; x < vw; x++) {
        if (!this.seen.has(x0 + x, y0 + y)) continue;
        g.fillStyle = `#${mapColor(this.cells[y0 + y][x0 + x]).toString(16).padStart(6, '0')}`;
        g.fillRect(1 + x * s, 1 + y * s, s, s);
      }
    // whole pixels round the middle of a tile, never over the frame
    const spot = (x: number, y: number, r: number) => {
      const mid = (v: number, n: number) => Math.max(1 + r, Math.min(n * s - r, 1 + v * s + (s >> 1)));
      return [mid(x - x0, vw), mid(y - y0, vh)];
    };
    for (const m of marks) {
      if (!this.seen.has(m.x, m.y) || m.x < x0 || m.y < y0 || m.x >= x0 + vw || m.y >= y0 + vh) continue;
      const r = m.kind === 'person' ? Math.max(1, s >> 2) : Math.max(1, s >> 1);
      const [cx, cy] = spot(m.x, m.y, r);
      if (m.kind !== 'person' || s > 3) {
        g.fillStyle = '#101020';
        g.fillRect(cx - r - 1, cy - r - 1, 2 * r + 3, 2 * r + 3);
      }
      g.fillStyle = MARK[m.kind];
      const n = 2 * r + (m.kind === 'person' && s <= 3 ? 0 : 1);
      g.fillRect(cx - r, cy - r, n, n);
    }
    // the party: an arrow the way it faces, in white on red
    const [ax, ay] = spot(px, py, 3);
    for (const [color, grow] of [['#c0303a', 1], ['#ffffff', 0]] as const) {
      g.fillStyle = color;
      ARROW.forEach((row, j) =>
        [...row].forEach((c, i) => {
          if (c !== '#') return;
          const [a, b] = [i - 2, j - 1];
          const [dx, dy] = dir === 'up' ? [a, b] : dir === 'down' ? [a, -b] : dir === 'left' ? [b, a] : [-b, a];
          g.fillRect(ax + dx - grow, ay + dy - grow, 1 + 2 * grow, 1 + 2 * grow);
        }),
      );
    }
    tex.refresh();
    this.box = this.big ? { x: (ui.W - w) >> 1, y: (ui.H - h) >> 1, w, h } : { x: this.corner.right - w, y: this.corner.top, w, h };
    this.img.setTexture(key).setPosition(this.box.x, this.box.y);
  }
}
