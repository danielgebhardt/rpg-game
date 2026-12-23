/**
 * Built-in shapes (glow, sparks, leaves...) drawn on one canvas page, and plain soft stand-ins for art that is missing,
 * so the game always runs. Missing names are kept in `window.__missing`.
 */
import { CanvasSource } from 'pixi.js';
import type { Frame, Page } from './assets';

const SIZE = 2048;
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

const missing = ((window as unknown as { __missing: Set<string> }).__missing = new Set<string>());

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

/** a clump of soft dabs, lit from the upper left */
function dabs(g: CanvasRenderingContext2D, r: () => number, cx: number, cy: number, rx: number, ry: number, hue: number, sat: number, light: number, n = 90) {
  for (let i = 0; i < n; i++) {
    const a = r() * 7;
    const d = Math.sqrt(r());
    const x = cx + Math.cos(a) * rx * d;
    const y = cy + Math.sin(a) * ry * d;
    const l = light + 14 * (-(y - cy) / ry) - 6 * ((x - cx) / rx) + (i / n) * 10 + r() * 6;
    g.fillStyle = hsl(hue + r() * 16 - 8, sat, Math.max(4, l), 0.85);
    g.beginPath();
    g.ellipse(x, y, rx * (0.16 + r() * 0.12), ry * (0.12 + r() * 0.1), r() * 3, 0, 7);
    g.fill();
  }
}

function soft(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, hue: number, sat: number, light: number, rad = 10) {
  const gr = g.createLinearGradient(x, y, x + w * 0.4, y + h);
  gr.addColorStop(0, hsl(hue, sat, light + 14));
  gr.addColorStop(1, hsl(hue - 12, sat, light - 12));
  g.fillStyle = gr;
  g.beginPath();
  g.roundRect(x, y, w, h, rad);
  g.fill();
}

/** built-in shapes: [w, h, draw] */
const SHAPES: Record<string, [number, number, Draw]> = {
  '#white': [8, 8, (g, w, h) => ((g.fillStyle = '#fff'), g.fillRect(0, 0, w, h))],
  '#glow': [256, 256, (g, w) => {
    const d = g.createImageData(w, w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const r = Math.hypot(x - w / 2 + 0.5, y - w / 2 + 0.5) / (w / 2);
      const k = Math.max(0, 1 - r);
      const v = k * k * (0.45 + 0.55 * k * k);
      const i = (y * w + x) * 4;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = 255;
      d.data[i + 3] = Math.round(255 * v);
    }
    g.putImageData(d, ...CELL(g));
  }],
  '#shadow': [128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, `rgba(255,255,255,${(1 - i / 8) ** 1.5 * (1 - (i / 8) ** 4 * 0.5)})`);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  }],
  '#spark': [64, 64, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.18, 'rgba(255,255,255,.9)');
    gr.addColorStop(0.4, 'rgba(255,255,255,.25)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  }],
  '#smoke': [128, 128, (g, w) => {
    const r = rng('smoke');
    for (let i = 0; i < 26; i++) {
      const a = r() * 7;
      const d = r() * w * 0.26;
      const s = w * (0.1 + r() * 0.13);
      const x = w / 2 + Math.cos(a) * d;
      const y = w / 2 + Math.sin(a) * d;
      const gr = g.createRadialGradient(x, y, 0, x, y, s);
      gr.addColorStop(0, 'rgba(255,255,255,.28)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, w);
    }
  }],
  '#leaf': [48, 48, (g, w) => {
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(w * 0.1, w / 2);
    g.quadraticCurveTo(w * 0.45, w * 0.12, w * 0.92, w / 2);
    g.quadraticCurveTo(w * 0.45, w * 0.88, w * 0.1, w / 2);
    g.fill();
    g.strokeStyle = 'rgba(90,90,90,.5)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(w * 0.1, w / 2);
    g.lineTo(w * 0.85, w / 2);
    g.stroke();
  }],
  '#petal': [40, 40, (g, w) => {
    const gr = g.createLinearGradient(0, 0, w, w);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(1, '#cfcfcf');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(w * 0.15, w * 0.5);
    g.bezierCurveTo(w * 0.2, w * 0.05, w * 0.9, w * 0.1, w * 0.85, w * 0.5);
    g.bezierCurveTo(w * 0.9, w * 0.9, w * 0.3, w * 0.85, w * 0.15, w * 0.5);
    g.fill();
  }],
  '#star': [96, 96, (g, w) => {
    const c = w / 2;
    const gr = g.createRadialGradient(c, c, 0, c, c, c);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.15, 'rgba(255,255,255,.5)');
    gr.addColorStop(0.5, 'rgba(255,255,255,.06)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
    g.fillStyle = '#fff';
    for (const [rx, ry] of [[c * 0.95, 2.2], [2.2, c * 0.95]]) {
      g.beginPath();
      g.moveTo(c - rx, c);
      g.quadraticCurveTo(c, c, c, c - ry);
      g.quadraticCurveTo(c, c, c + rx, c);
      g.quadraticCurveTo(c, c, c, c + ry);
      g.quadraticCurveTo(c, c, c - rx, c);
      g.fill();
    }
  }],
  '#streak': [128, 32, (g, w, h) => {
    const d = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = Math.abs((x + 0.5) / w - 0.5) * 2;
      const v = Math.abs((y + 0.5) / h - 0.5) * 2;
      const i = (y * w + x) * 4;
      const k = Math.max(0, 1 - u) ** 1.2;
      const a = Math.max(0, 1 - v / Math.max(0.05, k)) ** 1.5 * k;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = 255;
      d.data[i + 3] = 255 * Math.min(1, a * 1.3);
    }
    g.putImageData(d, ...CELL(g));
  }],
  '#ring': [256, 256, (g, w) => {
    const c = w / 2;
    const gr = g.createRadialGradient(c, c, c * 0.62, c, c, c);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(255,255,255,.35)');
    gr.addColorStop(0.72, '#fff');
    gr.addColorStop(0.82, 'rgba(255,255,255,.3)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  }],
  '#snow': [32, 32, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.5, 'rgba(255,255,255,.7)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  }],
  /** a shaft of light: bright at the top, gone at the bottom, soft sides */
  '#shaft': [128, 256, (g, w, h) => {
    const d = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = Math.abs((x + 0.5) / w - 0.5) * 2;
      const i = (y * w + x) * 4;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = 255;
      d.data[i + 3] = 255 * Math.cos((u * Math.PI) / 2) ** 2 * (1 - y / h) ** 1.3 * Math.min(1, y / 20);
    }
    g.putImageData(d, ...CELL(g));
  }],
  /** out-of-focus leaves for the screen's corners */
  '#fgleaf': [384, 256, (g, w, h) => {
    const r = rng('fg');
    g.filter = 'blur(7px)';
    g.fillStyle = '#fff';
    for (let i = 0; i < 34; i++) {
      const t = r();
      const x = 30 + t * (w * 0.72);
      const y = 26 + r() * (h * 0.62) * (1 - t * 0.6);
      g.save();
      g.translate(x, y);
      g.rotate(0.3 + r() * 1.1);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(26, -17, 62, 0);
      g.quadraticCurveTo(26, 17, 0, 0);
      g.fill();
      g.restore();
    }
    g.filter = 'none';
  }],
  /** out-of-focus rock teeth */
  '#fgrock': [384, 256, (g, w, h) => {
    const r = rng('rock');
    g.filter = 'blur(8px)';
    g.fillStyle = '#fff';
    for (let i = 0; i < 9; i++) {
      const x = 20 + (i / 9) * (w - 70);
      const l = h * (0.3 + r() * 0.5) * (1 - i / 14);
      g.beginPath();
      g.moveTo(x - 34, -10);
      g.quadraticCurveTo(x - 8, l * 0.5, x + r() * 10, l);
      g.quadraticCurveTo(x + 14, l * 0.4, x + 36, -10);
      g.fill();
    }
    g.filter = 'none';
  }],
  '#plank': [128, 96, (g, w, h) => {
    const r = rng('plank');
    for (let i = 0; i < 6; i++) {
      const x = (i * w) / 6;
      soft(g, x + 1, 4 + r() * 4, w / 6 - 2, h - 10, 28 + r() * 8, 34, 32 + r() * 9, 4);
    }
    g.fillStyle = 'rgba(30,18,10,.5)';
    g.fillRect(0, 12, w, 3);
    g.fillRect(0, h - 18, w, 3);
  }],
  '#plankV': [128, 96, (g, w, h) => {
    const r = rng('plankv');
    for (let i = 0; i < 5; i++) {
      const y = (i * h) / 5;
      soft(g, 5 + r() * 4, y + 1, w - 13, h / 5 - 2, 28 + r() * 8, 34, 32 + r() * 9, 4);
    }
    g.fillStyle = 'rgba(30,18,10,.5)';
    g.fillRect(14, 0, 3, h);
    g.fillRect(w - 18, 0, 3, h);
  }],
  '#body': [96, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(1, '#8c8c9c');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(w * 0.36, 4);
    g.quadraticCurveTo(w * 0.5, -2, w * 0.64, 4);
    g.quadraticCurveTo(w * 0.9, h * 0.5, w * 0.92, h - 6);
    g.quadraticCurveTo(w * 0.5, h + 4, w * 0.08, h - 6);
    g.quadraticCurveTo(w * 0.1, h * 0.5, w * 0.36, 4);
    g.fill();
  }],
  '#ball': [96, 96, (g, w) => {
    const gr = g.createRadialGradient(w * 0.38, w * 0.34, 4, w / 2, w / 2, w / 2);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.6, '#d8d4dc');
    gr.addColorStop(1, '#7c7890');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(w / 2, w / 2, w / 2 - 2, 0, 7);
    g.fill();
  }],
};

/** putImageData ignores the canvas transform, so shapes made of pixels need their cell's corner */
function CELL(g: CanvasRenderingContext2D): [number, number] {
  const m = g.getTransform();
  return [m.e, m.f];
}

/** stand-ins by the first word of a sprite's name: [w, h] in units and how to draw them */
const STAND: Record<string, [number, number, (g: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void]> = {
  tree: [2, 2.4, (g, w, h, r) => (soft(g, w * 0.44, h * 0.6, w * 0.13, h * 0.38, 28, 30, 22), dabs(g, r, w / 2, h * 0.4, w * 0.4, h * 0.33, 105, 42, 26, 130))],
  pine: [1.5, 2.6, (g, w, h, r) => { soft(g, w * 0.44, h * 0.8, w * 0.13, h * 0.18, 28, 30, 20); for (let i = 0; i < 5; i++) dabs(g, r, w / 2, h * (0.78 - i * 0.15), w * (0.42 - i * 0.075), h * 0.11, 140, 34, 18 + i * 3, 46); }],
  deadtree: [1.6, 2, (g, w, h) => {
    g.strokeStyle = hsl(20, 12, 24);
    g.lineCap = 'round';
    const br = (x: number, y: number, a: number, l: number, t: number) => {
      const x2 = x + Math.cos(a) * l;
      const y2 = y + Math.sin(a) * l;
      g.lineWidth = t;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x2, y2);
      g.stroke();
      if (t > 3) for (const d of [-0.55, 0.45]) br(x2, y2, a + d, l * 0.72, t * 0.62);
    };
    br(w / 2, h - 4, -1.6, h * 0.3, 18);
  }],
  bush: [1.1, 0.9, (g, w, h, r) => dabs(g, r, w / 2, h * 0.55, w * 0.42, h * 0.38, 100, 42, 28)],
  hedge: [1.05, 1.1, (g, w, h, r) => (soft(g, 2, h * 0.1, w - 4, h * 0.88, 130, 28, 18, 14), dabs(g, r, w / 2, h * 0.45, w * 0.46, h * 0.38, 125, 34, 22))],
  rock: [1, 0.8, (g, w, h, r) => dabs(g, r, w / 2, h * 0.6, w * 0.38, h * 0.32, 230, 7, 42, 50)],
  mountain: [2.2, 1.9, (g, w, h, r) => {
    for (const [x0, x1, x2, l] of [[0.02, 0.45, 0.98, 32], [0.3, 0.45, 0.98, 24]]) {
      g.fillStyle = hsl(240, 12, l);
      g.beginPath();
      g.moveTo(w * x0, h);
      g.lineTo(w * x1, h * 0.06);
      g.lineTo(w * x2, h);
      g.fill();
    }
    g.fillStyle = hsl(220, 30, 88, 0.9);
    g.beginPath();
    g.moveTo(w * 0.45, h * 0.06);
    g.lineTo(w * 0.33, h * 0.33);
    g.lineTo(w * 0.42, h * 0.27);
    g.lineTo(w * 0.5, h * 0.36);
    g.lineTo(w * 0.6, h * 0.28);
    g.fill();
    dabs(g, r, w * 0.4, h * 0.75, w * 0.2, h * 0.14, 240, 10, 34, 20);
  }],
  cliff: [1.4, 1.7, (g, w, h, r) => {
    for (let i = 0; i < 5; i++) soft(g, w * (0.04 + i * 0.18), h * (0.05 + r() * 0.14), w * 0.24, h * 0.9, 240 + r() * 20, 10, 20 + r() * 8, 20);
    dabs(g, r, w / 2, h * 0.14, w * 0.44, h * 0.1, 110, 26, 22, 40);
  }],
  wall: [1, 1.9, (g, w, h) => {
    soft(g, 0, 0, w, h, 32, 26, 40, 0);
    for (let i = 1; i < 4; i++) ((g.fillStyle = hsl(26, 30, 24, 0.5)), g.fillRect((i * w) / 4, h * 0.1, 2, h * 0.9));
    soft(g, 0, 0, w, h * 0.09, 26, 34, 24, 0);
    soft(g, 0, h * 0.92, w, h * 0.08, 26, 34, 22, 0);
  }],
  tuft: [0.5, 0.4, (g, w, h, r) => {
    for (let i = 0; i < 14; i++) {
      g.strokeStyle = hsl(95 + r() * 20, 44, 30 + r() * 16);
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(w * (0.3 + r() * 0.4), h);
      g.quadraticCurveTo(w * 0.5, h * 0.5, w * (0.05 + r() * 0.9), h * r() * 0.5);
      g.stroke();
    }
  }],
  flower: [0.4, 0.4, (g, w, h, r) => {
    const hue = r() * 360;
    for (let i = 0; i < 5; i++) {
      const x = w * (0.15 + r() * 0.7);
      const y = h * (0.15 + r() * 0.5);
      g.fillStyle = hsl(110, 40, 32);
      g.fillRect(x - 1, y, 2, h - y);
      g.fillStyle = hsl(hue, 70, 72);
      g.beginPath();
      g.arc(x, y, 6, 0, 7);
      g.fill();
    }
  }],
  reed: [0.5, 0.9, (g, w, h, r) => {
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = hsl(80 + r() * 20, 34, 34 + r() * 12);
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(w * (0.35 + r() * 0.3), h);
      g.quadraticCurveTo(w * 0.5, h * 0.4, w * (0.1 + r() * 0.8), h * r() * 0.3);
      g.stroke();
    }
  }],
  mushglow: [0.4, 0.4, (g, w, h) => {
    soft(g, w * 0.44, h * 0.5, w * 0.12, h * 0.45, 180, 20, 60, 3);
    g.fillStyle = hsl(170, 80, 66);
    g.beginPath();
    g.ellipse(w / 2, h * 0.5, w * 0.34, h * 0.26, 0, Math.PI, 0);
    g.fill();
  }],
  crystal: [0.9, 1.3, (g, w, h) => {
    for (const [x, t, k] of [[0.3, 0.45, 60], [0.68, 0.38, 56], [0.5, 0.04, 72]]) {
      g.fillStyle = hsl(196, 80, k);
      g.beginPath();
      g.moveTo(w * x, h * t);
      g.lineTo(w * (x + 0.16), h * (t + 0.24));
      g.lineTo(w * (x + 0.1), h * 0.96);
      g.lineTo(w * (x - 0.1), h * 0.96);
      g.lineTo(w * (x - 0.16), h * (t + 0.24));
      g.fill();
      g.fillStyle = hsl(190, 90, 88, 0.6);
      g.beginPath();
      g.moveTo(w * x, h * t);
      g.lineTo(w * (x - 0.02), h * 0.96);
      g.lineTo(w * (x - 0.1), h * 0.96);
      g.lineTo(w * (x - 0.16), h * (t + 0.24));
      g.fill();
    }
  }],
  lamp: [0.5, 1.6, (g, w, h) => (soft(g, w * 0.44, h * 0.2, w * 0.12, h * 0.78, 30, 14, 24, 3), soft(g, w * 0.28, h * 0.02, w * 0.44, h * 0.2, 44, 90, 74, 8))],
  chest: [0.8, 0.7, (g, w, h) => (soft(g, w * 0.08, h * 0.2, w * 0.84, h * 0.75, 26, 50, 32, 10), soft(g, w * 0.08, h * 0.44, w * 0.84, h * 0.07, 44, 70, 54, 2), soft(g, w * 0.42, h * 0.38, w * 0.16, h * 0.22, 46, 80, 62, 4))],
  chestOpen: [0.8, 0.8, (g, w, h) => (soft(g, w * 0.08, h * 0.06, w * 0.84, h * 0.4, 26, 40, 22, 10), soft(g, w * 0.08, h * 0.46, w * 0.84, h * 0.5, 26, 50, 32, 8))],
  boat: [1.8, 1.2, (g, w, h) => {
    g.fillStyle = hsl(26, 40, 32);
    g.beginPath();
    g.moveTo(w * 0.04, h * 0.6);
    g.quadraticCurveTo(w * 0.5, h * 0.74, w * 0.96, h * 0.56);
    g.quadraticCurveTo(w * 0.8, h, w * 0.5, h * 0.98);
    g.quadraticCurveTo(w * 0.2, h, w * 0.04, h * 0.6);
    g.fill();
    g.fillRect(w * 0.48, h * 0.02, w * 0.03, h * 0.64);
    soft(g, w * 0.53, h * 0.06, w * 0.3, h * 0.46, 40, 30, 80, 20);
  }],
  banner: [0.8, 1.6, (g, w, h) => soft(g, w * 0.15, h * 0.05, w * 0.7, h * 0.8, 340, 50, 34, 4)],
  statue: [0.9, 1.8, (g, w, h) => (soft(g, w * 0.15, h * 0.82, w * 0.7, h * 0.17, 230, 8, 42, 4), soft(g, w * 0.28, h * 0.26, w * 0.44, h * 0.6, 230, 8, 52, 20), soft(g, w * 0.36, h * 0.06, w * 0.28, h * 0.24, 230, 8, 58, 20))],
  pillar: [0.8, 1.9, (g, w, h) => (soft(g, w * 0.2, h * 0.06, w * 0.6, h * 0.9, 230, 8, 48, 8), soft(g, w * 0.08, 0, w * 0.84, h * 0.1, 230, 8, 54, 4), soft(g, w * 0.08, h * 0.9, w * 0.84, h * 0.1, 230, 8, 44, 4))],
};
const LIKE: Record<string, string> = {
  gnarl: 'deadtree', glasstree: 'tree', goldtree: 'tree', palm: 'tree', whitetree: 'tree', snowpine: 'pine', glasspine: 'pine', boulder: 'rock', rubble: 'rock', stalag: 'rock', pebble: 'rock', drift: 'rock', ore: 'rock',
  mushroom: 'mushglow', fern: 'tuft', torch: 'lamp', candleOut: 'lamp', candleLit: 'lamp', biglamp: 'lamp', biglampLit: 'lamp', wallstone: 'wall', blackrose: 'bush', coral: 'crystal', blackglass: 'crystal', portcullis: 'wall', shipbig: 'boat', ship: 'boat', portrait: 'banner',
};

export class Fallback {
  private canvas = document.createElement('canvas');
  private g: CanvasRenderingContext2D;
  readonly page: Page;
  private frames = new Map<string, Frame>();
  private x = 2;
  private y = 2;
  private row = 0;

  constructor() {
    this.canvas.width = this.canvas.height = SIZE;
    this.g = this.canvas.getContext('2d', { willReadFrequently: true })!;
    const c = new CanvasSource({ resource: this.canvas, alphaMode: 'premultiply-alpha-on-upload', scaleMode: 'linear' });
    this.page = { c, n: null, w: SIZE, h: SIZE };
    for (const k of Object.keys(SHAPES)) this.frame(k);
  }

  private add(name: string, w: number, h: number, s: number, draw: Draw, ax = w / 2, ay = h): Frame {
    if (this.x + w + 2 > SIZE) {
      this.x = 2;
      this.y += this.row + 4;
      this.row = 0;
    }
    if (this.y + h > SIZE) return this.frames.get('#ball')!;
    const g = this.g;
    g.save();
    g.beginPath();
    g.rect(this.x, this.y, w, h);
    g.clip();
    g.setTransform(1, 0, 0, 1, this.x, this.y);
    draw(g, w, h);
    g.restore();
    const f: Frame = { page: this.page, w, h, ax, ay, s, u0: this.x / SIZE, v0: this.y / SIZE, u1: (this.x + w) / SIZE, v1: (this.y + h) / SIZE };
    this.frames.set(name, f);
    this.x += w + 4;
    this.row = Math.max(this.row, h);
    this.page.c.update();
    return f;
  }

  frame(name: string): Frame {
    const had = this.frames.get(name);
    if (had) return had;
    const shape = SHAPES[name];
    if (shape) return this.add(name, shape[0], shape[1], 1, shape[2], shape[0] / 2, shape[1] / 2);
    if (!missing.has(name)) missing.add(name);
    const r = rng(name);
    const S = 96;
    const house = /^house_([rR])_(\d+)_(.*)$/.exec(name);
    if (house) {
      const w = +house[2];
      return this.add(name, w * S, Math.round(3.2 * S), S, (g, W, H) => {
        const wallTop = H - 1.15 * S;
        soft(g, 0.12 * S, wallTop, W - 0.24 * S, 1.1 * S, 38, 28, 66, 4);
        [...house[3]].forEach((c, i) => {
          if (c === 'w') soft(g, (i + 0.26) * S, wallTop + 0.4 * S, 0.48 * S, 0.42 * S, 46, 80, 70, 5);
          if (c === 'D') soft(g, (i + 0.18) * S, wallTop + 0.24 * S, 0.64 * S, 0.88 * S, 24, 48, 28, 14);
        });
        const hue = house[1] === 'r' ? 12 : 214;
        g.fillStyle = hsl(hue, 42, 38);
        g.beginPath();
        g.moveTo(0.4 * S, 0.2 * S);
        g.lineTo(W - 0.4 * S, 0.2 * S);
        g.lineTo(W, wallTop + 0.22 * S);
        g.lineTo(0, wallTop + 0.22 * S);
        g.fill();
        for (let j = 0; j < 9; j++) for (let i = 0; i < w * 5; i++) {
          g.fillStyle = hsl(hue + r() * 8, 40, 34 + r() * 14 + (9 - j), 0.7);
          g.beginPath();
          g.ellipse(((i + (j % 2) / 2 + 0.3) * W) / (w * 5), 0.36 * S + (j * (wallTop - 0.2 * S)) / 8.6, S * 0.11, S * 0.09, 0, 0, 7);
          g.fill();
        }
      });
    }
    const word = name.replace(/^.*:/, '').replace(/_\d+$/, '').replace(/_[hv]$|_post$/, '');
    const st = STAND[word] ?? STAND[LIKE[word]] ?? STAND[LIKE[word.replace(/[A-Z].*$/, '')]];
    if (st) return this.add(name, Math.round(st[0] * S), Math.round(st[1] * S), S, (g, w, h) => st[2](g, w, h, r));
    // anything else: a soft wooden-looking block with its own hue
    const hue = 20 + r() * 40;
    return this.add(name, 78, 84, S, (g, w, h) => (soft(g, 6, 14, w - 12, h - 18, hue, 32, 36, 12), soft(g, 8, 8, w - 16, h * 0.3, hue, 32, 48, 10)));
  }
}
