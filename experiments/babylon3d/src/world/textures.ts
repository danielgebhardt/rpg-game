/** Drawn, tileable textures for walls, roofs and cloth. Near white, so that vertex colours decide the hue. */
import { paintFloor, type Floor } from '../arena';
import { rng } from '../clock';
import { B, scene } from '../engine';

export type Tex = Floor | 'plaster' | 'shingle' | 'slate' | 'cloth' | 'books' | 'ice';
const S = 256;
const done = new Map<Tex, B.DynamicTexture>();

type Draw = (g: CanvasRenderingContext2D, R: (a: number, b: number) => number) => void;
const grey = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;
const rows = (n: number, per: number, shape: (g: CanvasRenderingContext2D, w: number, h: number) => void, lo: number, hi: number): Draw => (g, R) => {
  g.fillStyle = grey(70);
  g.fillRect(0, 0, S, S);
  const h = S / n;
  const w = S / per;
  // from the bottom row up, each row lying over the one below it
  for (let y = n; y >= -1; y--)
    for (let x = -1; x <= per; x++) {
      const v = [0, 0, 0].map(() => R(lo, hi))[0];
      const k = ((y % n) + n) % n;
      const seed = Math.sin(((x + per) % per) * 12.9 + k * 78.2) * 43758.5;
      const f = lo + (seed - Math.floor(seed)) * (hi - lo);
      void v;
      g.save();
      g.translate((x + (k % 2) / 2) * w, y * h);
      g.shadowColor = 'rgba(0,0,0,.55)';
      g.shadowBlur = 5;
      g.shadowOffsetY = 3;
      const q = g.createLinearGradient(0, -h * 0.4, 0, h * 1.15);
      q.addColorStop(0, grey(f * 0.72));
      q.addColorStop(1, grey(Math.min(255, f * 1.06)));
      g.fillStyle = q;
      shape(g, w, h);
      g.restore();
    }
};
const DRAW: Partial<Record<Tex, Draw>> = {
  plaster: (g, R) => {
    g.fillStyle = grey(236);
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 60; i++) {
      const x = R(0, S), y = R(0, S), r = R(14, 60), v = R(0, 1) < 0.55 ? 205 : 255;
      for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
        const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        q.addColorStop(0, grey(v, 0.28));
        q.addColorStop(1, grey(v, 0));
        g.fillStyle = q;
        g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
    for (let i = 0; i < 240; i++) {
      g.strokeStyle = grey(R(190, 255), 0.3);
      g.lineWidth = R(0.6, 2);
      const x = R(0, S), y = R(0, S);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + R(-14, 14), y + R(-4, 4));
      g.stroke();
    }
  },
  shingle: rows(6, 6, (g, w, h) => { g.beginPath(); g.roundRect(1, -h * 0.35, w - 2, h * 1.45, [0, 0, w * 0.42, w * 0.42]); g.fill(); }, 185, 250),
  slate: rows(6, 5, (g, w, h) => { g.beginPath(); g.roundRect(1, -h * 0.35, w - 2, h * 1.4, 3); g.fill(); }, 175, 250),
  cloth: (g, R) => {
    g.fillStyle = grey(232);
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < S; i += 4) {
      g.fillStyle = grey(R(200, 255), 0.35);
      g.fillRect(i, 0, 2, S);
      g.fillStyle = grey(R(200, 255), 0.35);
      g.fillRect(0, i, S, 2);
    }
  },
  ice: (g, R) => {
    g.fillStyle = 'rgb(226,236,246)';
    g.fillRect(0, 0, S, S);
    const wrap = (f: (dx: number, dy: number) => void) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) f(dx, dy); };
    for (let i = 0; i < 26; i++) {
      const x = R(0, S), y = R(0, S), r = R(20, 70), c = R(0, 1) < 0.5 ? '150,186,220' : '255,255,255';
      wrap((dx, dy) => {
        const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        q.addColorStop(0, `rgba(${c},.34)`);
        q.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = q;
        g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      });
    }
    // cracks: a pale line with a dark one beside it, branching
    const crack = (x: number, y: number, a: number, len: number, w: number) => {
      const pts = [[x, y]];
      for (let i = 0; i < len; i++) { a += R(-0.5, 0.5); x += Math.cos(a) * 13; y += Math.sin(a) * 13; pts.push([x, y]); if (w > 0.9 && R(0, 1) < 0.25) crack(x, y, a + (R(0, 1) < 0.5 ? 1 : -1) * R(0.6, 1.2), len * 0.4, w * 0.6); }
      wrap((dx, dy) => {
        for (const [o, c] of [[1.2, 'rgba(80,130,180,.5)'], [0, 'rgba(255,255,255,.9)']] as [number, string][]) {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.beginPath();
          pts.forEach(([u, v], i) => (i ? g.lineTo(u + dx + o, v + dy + o) : g.moveTo(u + dx + o, v + dy + o)));
          g.stroke();
        }
      });
    };
    for (let i = 0; i < 5; i++) crack(R(0, S), R(0, S), R(0, 6.3), 9, 1.6);
  },
  books: (g, R) => {
    g.fillStyle = 'rgb(52,34,26)';
    g.fillRect(0, 0, S, S);
    const cols = ['#a83a32', '#2f5f9a', '#3a7a4a', '#c09038', '#6a3a7a', '#8a5a34', '#d8c8a0', '#2a6a72', '#7a2a3a'];
    for (let y = 0; y < 4; y++) {
      for (let x = 3; x < S - 8; ) {
        const w = R(6, 14);
        const h = R(38, 54);
        if (R(0, 1) < 0.08) { x += w; continue; }
        g.fillStyle = cols[Math.floor(R(0, cols.length))];
        g.fillRect(x, y * 64 + 60 - h, w - 1, h);
        g.fillStyle = 'rgba(255,240,200,.55)';
        g.fillRect(x + 1, y * 64 + 60 - h + 7, w - 3, 3);
        g.fillStyle = 'rgba(0,0,0,.3)';
        g.fillRect(x + w - 2.4, y * 64 + 60 - h, 1.6, h);
        x += w;
      }
      g.fillStyle = 'rgb(128,84,52)';
      g.fillRect(0, y * 64 + 59, S, 5);
    }
  },
};

export function paintTex(t: Tex): B.DynamicTexture {
  let d = done.get(t);
  if (d) return d;
  const f = DRAW[t];
  if (!f) d = paintFloor(t as Floor);
  else {
    d = new B.DynamicTexture('tex:' + t, S, scene, true);
    const r = rng('tex' + t);
    f(d.getContext() as unknown as CanvasRenderingContext2D, (a, b) => a + r() * (b - a));
    d.update();
    d.anisotropicFilteringLevel = 8;
    d.wrapU = d.wrapV = B.Texture.WRAP_ADDRESSMODE;
  }
  done.set(t, d);
  return d;
}
/** The canvas behind a texture, to paint grounds with. */
export const texCanvas = (t: Tex) => paintTex(t).getContext().canvas as HTMLCanvasElement;
