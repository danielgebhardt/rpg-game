/**
 * A see-through map in the corner while exploring. Dungeons fill in as you walk them (kept in the save); towns, rooms
 * and the field show at once. A tap makes it big, another puts it back.
 */
import type { MapDef } from '../../core/data/maps';
import type { Cell } from '../../core/world/legend';
import { game } from '../../core/game/session';
import type { GameState } from '../../core/game/state';
import { h, type UI } from './ui';

export interface MapMark {
  x: number;
  y: number;
  kind: 'exit' | 'chest' | 'person' | 'foe' | 'fire' | 'board';
}

const T = 8;
/** how far the party sees */
const SIGHT = 6;
const MARK = { exit: '#ffe49a', chest: '#ffb640', person: '#8fd0ff', foe: '#ff6a5a', fire: '#ff9a50', board: '#fff4d0' };

export class Minimap {
  private el = h('button', 'minimap hidden');
  private cv = document.createElement('canvas');
  private base = document.createElement('canvas');
  private map?: MapDef;
  private cells: Cell[][] = [];
  private seen = new Uint8Array(0);
  private at = '';
  private shown = false;
  big = false;

  constructor(private ui: Pick<UI, 'root' | 'busy'>) {
    this.el.tabIndex = -1;
    this.el.setAttribute('aria-label', 'Map');
    this.el.append(this.cv);
    ui.root.prepend(this.el);
    this.el.addEventListener('click', () => {
      if (ui.busy) return;
      this.big = !this.big;
      this.el.classList.toggle('big', this.big);
      this.at = '';
    });
  }

  setShown(on: boolean) {
    if (on === this.shown) return;
    this.shown = on;
    this.el.classList.toggle('hidden', !on);
    if (!on && this.big) {
      this.big = false;
      this.el.classList.remove('big');
    }
    this.at = '';
  }

  /** A new map, or the same one with a gate opened. */
  enter(map: MapDef, cells: Cell[][]) {
    this.map = map;
    this.cells = cells;
    const W = cells[0].length;
    const H = cells.length;
    this.seen = new Uint8Array(W * H);
    const known = map.kind === 'town' || map.kind === 'world' || map.kind === 'interior';
    if (known) this.seen.fill(1);
    else {
      const old = this.store()[map.id];
      if (old) for (let i = 0; i < this.seen.length; i++) this.seen[i] = (parseInt(old[i >> 2] ?? '0', 16) >> (i & 3)) & 1;
    }
    this.base.width = W * T;
    this.base.height = H * T;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (this.seen[y * W + x]) this.paint(x, y);
    this.at = '';
  }

  get picture() {
    return this.base;
  }

  private store(): Record<string, string> {
    const st = game() as GameState & { seen?: Record<string, string> };
    return (st.seen ??= {});
  }

  private open(x: number, y: number) {
    const c = this.cells[y]?.[x];
    return !!c && (!c.solid || (!!c.obj && !/Top$|Face$|void/.test(c.base) && c.base !== 'water') || c.base === 'water' || c.base === 'lava');
  }

  private paint(x: number, y: number) {
    const g = this.base.getContext('2d')!;
    const c = this.cells[y][x];
    g.clearRect(x * T, y * T, T, T);
    const b = c.base;
    if (!this.open(x, y)) {
      if (/^(roof|house|window|canvas|slate|vesper)/.test(b)) {
        g.fillStyle = 'rgba(214,120,84,0.85)';
        g.fillRect(x * T, y * T, T, T);
      } else if (/^(mountain|.*peak)$/.test(b)) {
        g.fillStyle = 'rgba(150,140,132,0.75)';
        g.fillRect(x * T, y * T, T, T);
      }
      return;
    }
    const tree = c.solid && !!c.obj && /tree|pine|palm|gnarl/i.test(c.obj);
    g.fillStyle = b === 'water' ? 'rgba(70,130,200,0.75)' : b === 'lava' ? 'rgba(255,110,40,0.8)' : b === 'path' || b.startsWith('bridge') || b === 'dock' ? 'rgba(232,212,168,0.9)' : tree || /forest|wood$/.test(b) ? 'rgba(52,104,60,0.8)' : c.solid ? 'rgba(120,112,110,0.75)' : /grass|flowers|vale/.test(b) ? 'rgba(116,160,88,0.7)' : 'rgba(198,190,178,0.62)';
    g.fillRect(x * T, y * T, T, T);
    // walls as a bright line round the floor
    g.fillStyle = 'rgba(255,240,210,0.95)';
    const W = this.cells[0].length;
    const H = this.cells.length;
    const wall = (a: number, d: number) => a >= 0 && d >= 0 && a < W && d < H && !this.open(a, d) && /Top$|Face$|void/.test(this.cells[d][a].base) && !/^(roof|house|canvas)/.test(this.cells[d][a].base);
    if (wall(x, y - 1)) g.fillRect(x * T, y * T, T, 1.5);
    if (wall(x, y + 1)) g.fillRect(x * T, y * T + T - 1.5, T, 1.5);
    if (wall(x - 1, y)) g.fillRect(x * T, y * T, 1.5, T);
    if (wall(x + 1, y)) g.fillRect(x * T + T - 1.5, y * T, 1.5, T);
  }

  private look(px: number, py: number) {
    const W = this.cells[0].length;
    const H = this.cells.length;
    let any = false;
    for (let y = Math.max(0, py - SIGHT); y <= Math.min(H - 1, py + SIGHT); y++)
      for (let x = Math.max(0, px - SIGHT); x <= Math.min(W - 1, px + SIGHT); x++) {
        if (this.seen[y * W + x] || (x - px) ** 2 + (y - py) ** 2 > (SIGHT + 0.5) ** 2) continue;
        this.seen[y * W + x] = 1;
        this.paint(x, y);
        any = true;
      }
    if (!any) return;
    let s = '';
    for (let i = 0; i < this.seen.length; i += 4) s += (this.seen[i] | ((this.seen[i + 1] ?? 0) << 1) | ((this.seen[i + 2] ?? 0) << 2) | ((this.seen[i + 3] ?? 0) << 3)).toString(16);
    this.store()[this.map!.id] = s;
  }

  /** Call every frame; it only draws when something moved. */
  update(px: number, py: number, dir: string, marks: () => MapMark[], time: number) {
    if (!this.map) return;
    const k = `${px.toFixed(1)},${py.toFixed(1)},${dir},${Math.floor(time / 400)}`;
    if (k === this.at) return;
    this.at = k;
    this.look(Math.round(px), Math.round(py));
    if (!this.shown) return;
    const W = this.cells[0].length;
    const H = this.cells.length;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const box = this.big ? Math.min(window.innerWidth - 32, 460) : 116;
    // the corner map follows the party on wide maps; the big one shows the lot
    const span = this.big ? Math.max(W, H) : Math.min(Math.max(W, H), 24);
    const vw = Math.min(W, span);
    const vh = Math.min(H, span);
    const s = Math.min(this.big ? 26 : 9, box / Math.max(vw, vh));
    const cw = Math.round(vw * s);
    const ch = Math.round(vh * s);
    if (this.cv.width !== Math.round(cw * dpr) || this.cv.height !== Math.round(ch * dpr)) {
      this.cv.width = Math.round(cw * dpr);
      this.cv.height = Math.round(ch * dpr);
      this.cv.style.width = `${cw}px`;
      this.cv.style.height = `${ch}px`;
    }
    const x0 = Math.max(0, Math.min(W - vw, px + 0.5 - vw / 2));
    const y0 = Math.max(0, Math.min(H - vh, py + 0.5 - vh / 2));
    const g = this.cv.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(s * dpr, 0, 0, s * dpr, -x0 * s * dpr, -y0 * s * dpr);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.base, 0, 0, W, H);
    const r = Math.max(0.42, 2.6 / s);
    for (const m of marks()) {
      if (!this.seen[m.y * W + m.x]) continue;
      g.fillStyle = MARK[m.kind];
      g.strokeStyle = 'rgba(16,12,24,0.9)';
      g.lineWidth = 1 / s;
      g.beginPath();
      const [cx, cy] = [m.x + 0.5, m.y + 0.5];
      if (m.kind === 'chest') g.rect(cx - r * 0.85, cy - r * 0.7, r * 1.7, r * 1.4);
      else if (m.kind === 'board') g.rect(cx - r, cy - r * 1.25, r * 2, r * 2.5);
      else if (m.kind === 'exit') (g.moveTo(cx, cy - r * 1.3), g.lineTo(cx + r * 1.3, cy), g.lineTo(cx, cy + r * 1.3), g.lineTo(cx - r * 1.3, cy), g.closePath());
      else g.arc(cx, cy, m.kind === 'foe' ? r * 1.15 : r * 0.85, 0, 7);
      g.fill();
      g.stroke();
      // a sheet of paper with writing on it
      if (m.kind === 'board') {
        g.fillStyle = '#c0303a';
        for (const d of [-0.62, 0, 0.62]) g.fillRect(cx - r * 0.55, cy + r * d - r * 0.14, r * 1.1, r * 0.28);
      }
    }
    // the party: an arrow the way they face
    const a = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[dir] ?? 0;
    const q = Math.max(0.62, 4.6 / s) * (1 + 0.08 * (Math.floor(time / 400) % 2));
    g.translate(px + 0.5, py + 0.5);
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, -q * 1.25);
    g.lineTo(q, q);
    g.lineTo(0, q * 0.5);
    g.lineTo(-q, q);
    g.closePath();
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#c0303a';
    g.lineWidth = 1.6 / s;
    g.fill();
    g.stroke();
  }
}

/** A whole map as one picture (the world map in the menu). */
export function mapPicture(map: MapDef, cells: Cell[][]): HTMLCanvasElement {
  const m = new Minimap({ root: document.createElement('div'), busy: true });
  m.enter(map, cells);
  return m.picture;
}
