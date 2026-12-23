/** Battle scenery: painted layers with parallax, or a soft painting made here when a place has none yet; plus the air in it. */
import type { Assets, Env, Painter } from '../engine/api';
import { mix, rnd, type Fx } from './fx';

export interface LayerFile {
  w: number;
  h: number;
  horizon: number;
  layers: { img: string; depth: number; y?: number; add?: boolean }[];
}
export interface Backdrop {
  horizon: number;
  w: number;
  h: number;
  layers: { key: string; depth: number; y: number; h: number; add?: boolean }[];
}

interface Air {
  /** sky top and bottom, far shapes, ground far and near */
  sky: [number, number];
  far: number;
  ground: [number, number];
  ambient: number;
  ambientK: number;
  sun: number;
  sunK: number;
  shadow: number;
  light: number;
  mote: 'leaf' | 'spark' | 'snow' | 'petal' | 'smoke';
  moteColor: number;
  /** steady lights of the place: x, y of the field 0..1, radius, colour, strength */
  lamps?: [number, number, number, number, number][];
  indoor?: boolean;
  /** pale places: the scenery is glazed with this so fighters and light stand out */
  glaze?: number;
  /** leave out what stands in front */
  open?: boolean;
}
const air = (a: Air) => a;
export const AIR: Record<string, Air> = {
  field: air({ sky: [0x4f8fd8, 0xffe2b0], far: 0x7f9fc4, ground: [0x9dbb5c, 0x3f6d34], ambient: 0xc6d4f0, ambientK: 0.72, sun: 0xffe6b8, sunK: 0.62, shadow: 0x2b2f6a, light: 0xffe9c0, mote: 'petal', moteColor: 0xfff2c8 }),
  forest: air({ sky: [0x27564e, 0xb8d890], far: 0x35604c, ground: [0x5d8a42, 0x1f3d22], ambient: 0xb0ccb8, ambientK: 0.78, sun: 0xf4ffc0, sunK: 0.55, shadow: 0x10343c, light: 0xf0ffc0, mote: 'leaf', moteColor: 0xc8e070 }),
  cave: air({ sky: [0x0b1226, 0x2b4a5c], far: 0x1c3040, ground: [0x42545a, 0x141c2a], ambient: 0x7f9cc8, ambientK: 0.70, sun: 0x9fd8d0, sunK: 0.35, shadow: 0x0c1238, light: 0xb8fff0, mote: 'spark', moteColor: 0x7cf0c8, indoor: true, lamps: [[0.12, 0.42, 230, 0x4fe0c0, 0.9], [0.88, 0.3, 210, 0x58a8ff, 0.8]] }),
  tower: air({ glaze: 0xa8acc4, sky: [0x3b4c78, 0xb8c4dc], far: 0x5a688c, ground: [0x9a9a92, 0x4a4c58], ambient: 0xb8c4e0, ambientK: 0.64, sun: 0xfff0d8, sunK: 0.5, shadow: 0x24305c, light: 0xfff0d8, mote: 'smoke', moteColor: 0xdce8ff, indoor: true, lamps: [[0.1, 0.36, 210, 0xffa858, 0.7], [0.9, 0.36, 210, 0xffa858, 0.7]] }),
  ash: air({ open: true, sky: [0x3a1622, 0xe8743c], far: 0x5a2c34, ground: [0x7a6260, 0x2c2028], ambient: 0xc49a9a, ambientK: 0.6, sun: 0xffa060, sunK: 0.6, shadow: 0x2c1030, light: 0xffc088, mote: 'spark', moteColor: 0xff8a40 }),
  keep: air({ sky: [0x140c24, 0x4c3468], far: 0x2c2042, ground: [0x564a6a, 0x1c1628], ambient: 0x9c8cc4, ambientK: 0.72, sun: 0xd0b0ff, sunK: 0.4, shadow: 0x140a34, light: 0xe8c8ff, mote: 'spark', moteColor: 0xc080ff, indoor: true, lamps: [[0.1, 0.36, 220, 0xb070ff, 0.8], [0.9, 0.36, 220, 0xb070ff, 0.8]] }),
  moor: air({ open: true, sky: [0x232544, 0x8c7898], far: 0x44445c, ground: [0x747050, 0x2c2c2c], ambient: 0xa8a4c8, ambientK: 0.58, sun: 0xe0c8e8, sunK: 0.4, shadow: 0x1c1c48, light: 0xe8d0f0, mote: 'smoke', moteColor: 0xb0a4d0 }),
  mine: air({ sky: [0x0c0e18, 0x343040], far: 0x201e2c, ground: [0x625850, 0x1e1a1c], ambient: 0x94909c, ambientK: 0.70, sun: 0xffc890, sunK: 0.42, shadow: 0x101230, light: 0xffd8a0, mote: 'smoke', moteColor: 0xb8a890, indoor: true, lamps: [[0.14, 0.38, 230, 0xffa850, 1], [0.86, 0.44, 200, 0x6cc8f0, 0.7]] }),
  snow: air({ glaze: 0xd4dcf0, sky: [0x31456c, 0xc4d4ec], far: 0x9cb0d0, ground: [0xe6eef8, 0x8c9cc0], ambient: 0xc4d4f0, ambientK: 0.72, sun: 0xfff0e0, sunK: 0.42, shadow: 0x30406c, light: 0xf0f6ff, mote: 'snow', moteColor: 0xffffff }),
  deep: air({ sky: [0x04161c, 0x1f6468], far: 0x103c42, ground: [0x4c8078, 0x123030], ambient: 0x74b4b4, ambientK: 0.75, sun: 0x9cf0e0, sunK: 0.42, shadow: 0x062a3c, light: 0xb0fff0, mote: 'spark', moteColor: 0x80ffe0, indoor: true, lamps: [[0.2, 0.3, 260, 0x3ce0d0, 0.8]] }),
  kiln: air({ sky: [0x3c2a50, 0xf0a070], far: 0x84606c, ground: [0xd0bca0, 0x6c5850], ambient: 0xd0b8c0, ambientK: 0.66, sun: 0xffc890, sunK: 0.6, shadow: 0x34244c, light: 0xffdca8, mote: 'spark', moteColor: 0xffb060 }),
  forge: air({ sky: [0x180a0c, 0x742c14], far: 0x442018, ground: [0x82583e, 0x281614], ambient: 0xb88c80, ambientK: 0.72, sun: 0xff9850, sunK: 0.55, shadow: 0x200c24, light: 0xffc080, mote: 'spark', moteColor: 0xff9038, indoor: true, lamps: [[0.1, 0.46, 250, 0xff6a20, 1.2], [0.92, 0.4, 230, 0xff8030, 1]] }),
  mirror: air({ glaze: 0x90a6cc, sky: [0x141e3c, 0x6c98c0], far: 0x90b4d0, ground: [0x9cb4d0, 0x36486c], ambient: 0xb0c8ec, ambientK: 0.62, sun: 0xe8f4ff, sunK: 0.5, shadow: 0x1c2858, light: 0xf0faff, mote: 'spark', moteColor: 0xd8f4ff, indoor: true }),
  vale: air({ sky: [0x1c2448, 0xc08468], far: 0x54405c, ground: [0xb09448, 0x4c3820], ambient: 0xc0a8b8, ambientK: 0.6, sun: 0xffc078, sunK: 0.55, shadow: 0x241c48, light: 0xffd898, mote: 'leaf', moteColor: 0xf0a040 }),
  manor: air({ sky: [0x1c0e1c, 0x683444], far: 0x3e1e2c, ground: [0x8a5a3c, 0x2c1a18], ambient: 0xb09090, ambientK: 0.72, sun: 0xffc888, sunK: 0.46, shadow: 0x200e2c, light: 0xffdca0, mote: 'smoke', moteColor: 0xffd890, indoor: true, lamps: [[0.12, 0.34, 220, 0xffb060, 0.9], [0.88, 0.34, 220, 0xffb060, 0.9]] }),
  crypt: air({ sky: [0x0a0e1a, 0x3a4860], far: 0x202838, ground: [0x606c84, 0x202634], ambient: 0x8c9cc4, ambientK: 0.72, sun: 0xb0d0ff, sunK: 0.4, shadow: 0x0c1438, light: 0xc8e0ff, mote: 'spark', moteColor: 0x90c0ff, indoor: true, lamps: [[0.12, 0.36, 230, 0x70b0ff, 0.9], [0.88, 0.36, 230, 0x70b0ff, 0.9]] }),
  dusk: air({ sky: [0x08040f, 0x542a60], far: 0x26163a, ground: [0x524870, 0x140e20], ambient: 0x9080c0, ambientK: 0.70, sun: 0xe0a0ff, sunK: 0.42, shadow: 0x12062c, light: 0xf0c0ff, mote: 'spark', moteColor: 0xc080ff, indoor: true, lamps: [[0.1, 0.4, 230, 0xa050f0, 1], [0.9, 0.34, 220, 0x6070ff, 0.8]] }),
};
export const airOf = (bg: string) => AIR[bg] ?? AIR.field;

/** Loads the painted layers of a place (or of the title), or paints a stand-in. */
export async function loadBackdrop(assets: Assets, name: string, a: Air | null): Promise<Backdrop> {
  const f = await assets.json<LayerFile>(`./art/${name}.json`);
  if (f?.layers?.length) {
    const layers = await Promise.all(
      f.layers.map(async (l) => {
        const key = `${name}/${l.img}`;
        const url = new URL(`./art/${l.img}`, document.baseURI).href;
        const ok = await assets.image(key, url);
        return ok ? { key, depth: l.depth, y: l.y ?? 0, h: (l as { h?: number }).h ?? f.h, add: l.add } : null;
      }),
    );
    const good = layers.filter((l) => l !== null);
    if (good.length) return { w: f.w, h: f.h, horizon: f.horizon, layers: good };
  }
  return paintBackdrop(assets, name, a ?? AIR.field);
}

const css = (c: number, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

function brush(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: number, a: number, rot = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(w, h);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, css(c, a));
  gr.addColorStop(0.7, css(c, a * 0.7));
  gr.addColorStop(1, css(c, 0));
  g.fillStyle = gr;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

async function paintBackdrop(assets: Assets, name: string, a: Air): Promise<Backdrop> {
  const W = 720;
  const H = 900;
  const HZ = 390;
  const out: Backdrop = { w: W, h: H, horizon: HZ, layers: [] };
  const layer = async (depth: number, draw: (g: CanvasRenderingContext2D) => void, add = false) => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    draw(c.getContext('2d')!);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const key = `${name}/paint${out.layers.length}`;
    if (await assets.image(key, url)) out.layers.push({ key, depth, y: 0, h: H, add });
    URL.revokeObjectURL(url);
  };
  await layer(0, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, HZ + 40);
    gr.addColorStop(0, css(a.sky[0]));
    gr.addColorStop(1, css(a.sky[1]));
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 130; i++) brush(g, rnd(0, W), rnd(0, HZ), rnd(50, 170), rnd(8, 30), mix(a.sky[0], a.sky[1], Math.random()), 0.3, rnd(-0.12, 0.12));
    brush(g, W * 0.3, HZ * 0.55, 230, 200, mix(a.sky[1], 0xffffff, 0.4), 0.5);
  });
  for (let k = 0; k < 2; k++)
    await layer(0.2 + k * 0.25, (g) => {
      const c = mix(a.far, k ? a.ground[1] : a.sky[1], k ? 0.4 : 0.3);
      const base = HZ - 30 + k * 26;
      if (a.indoor) {
        // columns of rock or masonry fading into the dark
        for (let x = -20 + k * 50; x < W + 40; x += rnd(100, 170)) {
          const w = rnd(26, 54);
          for (let i = 0; i < 46; i++) brush(g, x + rnd(-w, w) * 0.6, rnd(-10, HZ + 60), w * rnd(0.4, 0.8), rnd(30, 70), mix(c, i % 3 ? 0x000008 : a.sky[1], rnd(0, 0.35)), 0.6);
        }
      } else {
        for (let x = -30; x < W + 40; x += 14) {
          const y = base - 60 * Math.sin(x * 0.011 + k * 2.1) - 26 * Math.sin(x * 0.029 + k);
          for (let i = 0; i < 9; i++) brush(g, x + rnd(-14, 14), y + i * 18, rnd(24, 44), rnd(14, 26), mix(c, i < 2 ? a.sky[1] : 0x101030, i < 2 ? rnd(0.1, 0.4) : rnd(0, 0.2)), 0.85, rnd(-0.5, 0.5));
        }
      }
    });
  await layer(1, (g) => {
    const gr = g.createLinearGradient(0, HZ - 10, 0, H);
    gr.addColorStop(0, css(a.ground[0], 0));
    gr.addColorStop(0.06, css(a.ground[0]));
    gr.addColorStop(1, css(a.ground[1]));
    g.fillStyle = gr;
    g.fillRect(0, HZ - 10, W, H);
    for (let i = 0; i < 700; i++) {
      const v = Math.random() ** 1.5;
      const y = HZ + 10 + v * (H - HZ);
      brush(g, rnd(0, W), y, 14 + v * 80, 3 + v * 13, mix(mix(a.ground[0], a.ground[1], v), Math.random() < 0.5 ? a.sky[1] : 0x081018, rnd(0, 0.28)), 0.5, rnd(-0.1, 0.1));
    }
  });
  return out;
}

/** Drifting leaves, embers, snow or motes that belong to a place. */
export function ambience(fx: Fx, a: Air, W: number, F: number, dt: number, state: { due: number }) {
  state.due -= dt;
  if (state.due > 0) return;
  state.due = a.mote === 'snow' ? 0.09 : 0.24;
  const big = Math.random() < 0.2;
  if (a.mote === 'spark') fx.put('spark', rnd(0, W), rnd(F * 0.35, F), { vx: rnd(-8, 8), vy: -rnd(6, 26), size: big ? 13 : 6, color: a.moteColor, a: 0.75, life: rnd(3, 6) });
  else if (a.mote === 'smoke') fx.put('smoke', rnd(-20, W), rnd(F * 0.3, F * 0.9), { vx: rnd(6, 18), vy: rnd(-4, 2), size: rnd(80, 170), color: a.moteColor, a: 0.07, life: rnd(4, 7) });
  else fx.put(a.mote, rnd(-60, W), rnd(-20, F * 0.5), { vx: rnd(16, 44), vy: rnd(18, 42), size: big ? 12 : 7, color: a.moteColor, a: 0.85, add: false, rot: rnd(0, 6), vr: rnd(-2, 2), life: rnd(4, 7) });
}

/** The light of a place, leaned toward gold at Dawn (`d` > 0) or violet at Dusk (`d` < 0). */
export function envOf(a: Air, d: number): Env {
  // a sunlit place has little room to get brighter: there Dawn turns it gold instead
  const up = a.indoor ? 1 : 0;
  const dawn = Math.max(0, d);
  const dusk = Math.max(0, -d);
  const lean = (c: number, warm: number, cold: number, k: number) => mix(mix(c, warm, dawn * k), cold, dusk * k);
  return {
    ambient: lean(a.ambient, 0xffe2b8, 0x6a5cc0, 0.55),
    ambientK: a.ambientK * (1 + dawn * (up ? 0.14 : -0.12) - dusk * 0.2),
    sun: lean(a.sun, 0xffc668, 0x9a78ff, 0.75),
    sunK: a.sunK * (1 + dawn * (up ? 0.75 : 0.12) - dusk * 0.1),
    sunDir: [-0.55, 0.6, 0.58],
    bloomAt: a.glaze ? 0.72 : a.indoor ? 0.5 + dawn * 0.3 : undefined,
    lights: [],
    bloom: (up ? 0.75 : 0.42) + dawn * (up ? 0.3 : -0.06) + dusk * 0.15,
    vignette: 0.42 + dusk * 0.28 - dawn * 0.12,
    shadowTint: lean(a.shadow, 0x5a2c48, 0x1a0c58, 0.6),
    lightTint: lean(a.light, 0xffdc90, 0xc8b0ff, 0.6),
    gradeK: 0.3 + 0.2 * (dawn + dusk),
    saturation: 1.06 + dawn * 0.08 - dusk * 0.2,
    fade: 0,
    fadeColor: 0x05040e,
    clear: 0x05040e,
  };
}
