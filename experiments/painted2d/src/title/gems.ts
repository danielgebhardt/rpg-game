/** The broken Dawnshard and its splinters, painted on canvases as cut facets. */
import type { Assets } from '../engine/api';

type P = [number, number];
/** facets as point lists in a 0..1 box, with a brightness 0..1 */
interface Gem { w: number; h: number; facets: [P[], number][]; cracks?: P[][] }

const GEMS: Gem[] = [
  {
    // the great crystal: a tall six-sided point, its right shoulder broken away
    w: 420, h: 720,
    facets: [
      [[[0.46, 0.01], [0.2, 0.2], [0.36, 0.25]], 0.62], [[[0.46, 0.01], [0.36, 0.25], [0.62, 0.24]], 1], [[[0.46, 0.01], [0.62, 0.24], [0.72, 0.13]], 0.5],
      [[[0.2, 0.2], [0.36, 0.25], [0.33, 0.74], [0.14, 0.66]], 0.42], [[[0.36, 0.25], [0.62, 0.24], [0.6, 0.47], [0.5, 0.52], [0.58, 0.6], [0.57, 0.76], [0.33, 0.74]], 0.84],
      [[[0.62, 0.24], [0.72, 0.13], [0.8, 0.3], [0.69, 0.38], [0.6, 0.47]], 0.3], [[[0.58, 0.6], [0.72, 0.55], [0.84, 0.64], [0.57, 0.76]], 0.34],
      [[[0.14, 0.66], [0.33, 0.74], [0.44, 0.99]], 0.26], [[[0.33, 0.74], [0.57, 0.76], [0.44, 0.99]], 0.56], [[[0.57, 0.76], [0.84, 0.64], [0.44, 0.99]], 0.18],
    ],
    cracks: [[[0.6, 0.47], [0.5, 0.45], [0.46, 0.37], [0.38, 0.36]], [[0.5, 0.52], [0.42, 0.58], [0.4, 0.66]], [[0.46, 0.37], [0.5, 0.3]]],
  },
  { w: 96, h: 166, facets: [[[[0.55, 0], [0.1, 0.4], [0.45, 0.46]], 0.6], [[[0.55, 0], [0.45, 0.46], [0.9, 0.34]], 1], [[[0.1, 0.4], [0.45, 0.46], [0.36, 1]], 0.34], [[[0.45, 0.46], [0.9, 0.34], [0.36, 1]], 0.72]] },
  { w: 100, h: 146, facets: [[[[0.3, 0], [0.04, 0.56], [0.42, 0.6]], 0.48], [[[0.3, 0], [0.42, 0.6], [0.94, 0.24]], 0.94], [[[0.04, 0.56], [0.42, 0.6], [0.62, 1]], 0.26], [[[0.42, 0.6], [0.94, 0.24], [0.62, 1]], 0.62]] },
  { w: 76, h: 176, facets: [[[[0.4, 0], [0.08, 0.7], [0.5, 0.62]], 0.55], [[[0.4, 0], [0.5, 0.62], [0.92, 0.5]], 0.9], [[[0.08, 0.7], [0.5, 0.62], [0.58, 1]], 0.3], [[[0.5, 0.62], [0.92, 0.5], [0.58, 1]], 0.5]] },
];
export const gemKey = (i: number) => `title/gem${i}`;
export const gemSize = (i: number) => GEMS[i];
export const SPLINTERS = GEMS.length - 1;

const RAMP: [number, [number, number, number]][] = [[0, [92, 38, 92]], [0.25, [176, 74, 86]], [0.5, [232, 142, 74]], [0.75, [255, 206, 122]], [1, [255, 246, 214]]];
function ramp(v: number, a = 1) {
  v = Math.max(0, Math.min(1, v));
  const i = Math.min(RAMP.length - 2, RAMP.findIndex(([at], k) => v <= (RAMP[k + 1]?.[0] ?? 1) && v >= at));
  const [a0, c0] = RAMP[Math.max(0, i)];
  const [a1, c1] = RAMP[Math.max(0, i) + 1];
  const k = (v - a0) / (a1 - a0);
  return `rgba(${c0.map((c, n) => Math.round(c + (c1[n] - c) * k)).join(',')},${a})`;
}

function paint(gm: Gem): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = gm.w;
  c.height = gm.h;
  const g = c.getContext('2d')!;
  const at = ([x, y]: P): P => [6 + x * (gm.w - 12), 6 + y * (gm.h - 12)];
  const path = (ps: P[], close = true) => {
    g.beginPath();
    ps.map(at).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    if (close) g.closePath();
  };
  g.lineJoin = g.lineCap = 'round';
  for (const [ps, v] of gm.facets) {
    const q = ps.map(at);
    const ys = q.map((p) => p[1]);
    const top = Math.min(...ys);
    const bot = Math.max(...ys);
    const xs = q.map((p) => p[0]);
    path(ps);
    const gr = g.createLinearGradient(Math.min(...xs), top, Math.max(...xs), bot);
    gr.addColorStop(0, ramp(v + 0.14));
    gr.addColorStop(0.55, ramp(v * 0.86));
    gr.addColorStop(1, ramp(v * 0.62 + 0.12));
    g.fillStyle = gr;
    g.fill();
    g.strokeStyle = ramp(v, 1);
    g.lineWidth = 1.2;
    g.stroke();
    // brushwork and light caught inside the facet
    g.save();
    g.clip();
    for (let i = 0; i < 16; i++) {
      const x = Math.min(...xs) + Math.random() * (Math.max(...xs) - Math.min(...xs));
      const y = top + Math.random() * (bot - top);
      const l = (bot - top) * (0.1 + Math.random() * 0.3);
      g.strokeStyle = ramp(v + (Math.random() - 0.35) * 0.45, 0.26);
      g.lineWidth = 2 + Math.random() * gm.w * 0.05;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + l * 0.3, y + l);
      g.stroke();
    }
    g.restore();
  }
  // edges that catch the light
  for (const [ps, v] of gm.facets) {
    path(ps);
    g.strokeStyle = `rgba(255,248,222,${0.22 + v * 0.55})`;
    g.lineWidth = Math.max(1.2, gm.w * 0.007);
    g.stroke();
  }
  for (const k of gm.cracks ?? []) {
    path(k, false);
    g.strokeStyle = 'rgba(120,44,60,.55)';
    g.lineWidth = 5;
    g.stroke();
    g.strokeStyle = 'rgba(255,252,236,.95)';
    g.lineWidth = 2;
    g.stroke();
  }
  return c;
}

export async function loadGems(assets: Assets): Promise<void> {
  await Promise.all(
    GEMS.map(async (gm, i) => {
      const blob = await new Promise<Blob | null>((r) => paint(gm).toBlob(r, 'image/png'));
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      await assets.image(gemKey(i), url);
      URL.revokeObjectURL(url);
    }),
  );
}
