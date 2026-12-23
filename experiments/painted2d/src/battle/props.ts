/** Small things spells are made of (a tongue of flame, an ice crystal, a burning rock), painted on canvases once. */
import type { Assets, Painter, DrawOpts } from '../engine/api';

type G = CanvasRenderingContext2D;
const R = (a: number, b: number) => a + Math.random() * (b - a);

const PROPS: Record<string, [number, number, (g: G, w: number, h: number) => void]> = {
  // white, tinted when drawn; also serves as a fang
  flame: [96, 176, (g, w, h) => {
    g.filter = 'blur(6px)';
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,.55)');
    gr.addColorStop(0.45, '#fff');
    gr.addColorStop(0.8, '#fff');
    gr.addColorStop(1, 'rgba(255,255,255,.0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(w * 0.58, 12);
    g.bezierCurveTo(w * 0.6, h * 0.3, w * 0.96, h * 0.45, w * 0.9, h * 0.76);
    g.bezierCurveTo(w * 0.84, h * 0.98, w * 0.18, h * 0.98, w * 0.1, h * 0.76);
    g.bezierCurveTo(w * 0.02, h * 0.52, w * 0.46, h * 0.36, w * 0.58, 12);
    g.fill();
  }],
  ice: [92, 232, (g, w, h) => {
    const p = [[0.52, 0.01], [0.16, 0.24], [0.44, 0.3], [0.86, 0.2], [0.08, 0.98], [0.46, 0.99], [0.92, 0.98]].map(([x, y]) => [x * w, y * h]);
    const face = (ix: number[], a: string, b: string) => {
      const gr = g.createLinearGradient(0, p[ix[0]][1], w * 0.3, h);
      gr.addColorStop(0, a);
      gr.addColorStop(1, b);
      g.fillStyle = gr;
      g.beginPath();
      ix.forEach((i, k) => (k ? g.lineTo(p[i][0], p[i][1]) : g.moveTo(p[i][0], p[i][1])));
      g.closePath();
      g.fill();
      g.save();
      g.clip();
      for (let i = 0; i < 9; i++) {
        g.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '70,150,230'},.22)`;
        g.lineWidth = R(2, 8);
        const x = R(0, w);
        const y = R(0, h);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + R(-14, 14), y + R(20, 70));
        g.stroke();
      }
      g.restore();
    };
    face([0, 1, 2], '#d8f6ff', '#8fd0f6');
    face([0, 2, 3], '#ffffff', '#d2f2ff');
    face([1, 2, 5, 4], 'rgba(116,190,240,.96)', 'rgba(44,96,190,.75)');
    face([2, 3, 6, 5], 'rgba(214,244,255,.97)', 'rgba(96,168,232,.75)');
    g.strokeStyle = 'rgba(255,255,255,.85)';
    g.lineWidth = 1.8;
    g.beginPath();
    for (const [a, b] of [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [2, 5]]) {
      g.moveTo(p[a][0], p[a][1]);
      g.lineTo(p[b][0], p[b][1]);
    }
    g.stroke();
  }],
  link: [96, 60, (g, w, h) => {
    for (const [c, l, d] of [['#1a1b26', 21, 0], ['#6f7690', 14, 0], ['#d6dcee', 5, -4]] as const) {
      g.strokeStyle = c;
      g.lineWidth = l;
      g.beginPath();
      g.ellipse(w / 2, h / 2 + d, w * 0.36, h * 0.28, 0, 0, 6.29);
      g.stroke();
    }
  }],
  rock: [96, 96, (g, w) => {
    const n = 11;
    const pts = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 6.283;
      const r = w * R(0.34, 0.46);
      return [w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r];
    });
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    const gr = g.createRadialGradient(w * 0.34, w * 0.66, 2, w / 2, w / 2, w * 0.5);
    gr.addColorStop(0, '#ffe9a0');
    gr.addColorStop(0.35, '#ff9436');
    gr.addColorStop(0.75, '#8a2c1c');
    gr.addColorStop(1, '#3c1620');
    g.fillStyle = gr;
    g.fill();
    g.clip();
    for (let i = 0; i < 12; i++) {
      g.strokeStyle = Math.random() < 0.5 ? 'rgba(48,14,20,.5)' : 'rgba(255,190,90,.6)';
      g.lineWidth = R(2, 5);
      const x = R(0, w);
      const y = R(0, w);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + R(-26, 26), y + R(-26, 26));
      g.stroke();
    }
  }],
};
export type Prop = 'flame' | 'ice' | 'rock' | 'link';

let made: Promise<unknown> | null = null;
export const loadProps = (assets: Assets) =>
  (made ??= Promise.all(
    Object.entries(PROPS).map(async ([id, [w, h, draw]]) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      draw(c.getContext('2d')!, w, h);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      await assets.image(`bx/${id}`, url);
      URL.revokeObjectURL(url);
    }),
  ));

/** A prop with its base (or its middle, `mid`) at x,y; `w`, `h` in px; turned by `rot`. */
export function prop(p: Painter, id: Prop, x: number, y: number, w: number, h: number, rot: number, o: DrawOpts, mid = false) {
  const [pw, ph] = PROPS[id];
  const kx = w / pw;
  const ky = h / ph;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const ay = mid ? ph / 2 : ph * 0.94;
  o.lit ??= 0;
  p.spriteM(`bx/${id}`, [c * kx, s * kx, -s * ky, c * ky, x - c * kx * (pw / 2) + s * ky * ay, y - s * kx * (pw / 2) - c * ky * ay], o);
}
