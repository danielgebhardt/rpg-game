/** What a fighter is under (a shell, a stance, chains, a mark, a wind-up...), drawn round it so it reads without the badge. */
import type { Painter } from '../engine/api';
import { beam, mix } from './fx';
import { prop } from './props';

export interface Marked {
  /** feet on screen, height and half width in px, and the fx scale */
  x: number;
  y: number;
  h: number;
  r: number;
  k: number;
  keys: string[];
  /** hits left on a shell, rounds left on a barrier */
  shell: number;
  barrier: number;
}

/** Behind the fighter. */
export function marksBehind(p: Painter, m: Marked, T: number) {
  const { x, y, h, r, k } = m;
  const cy = y - h * 0.5;
  const R = Math.max(r, h * 0.5);
  for (const key of m.keys) {
    if (key === 'charge') {
      const b = 0.55 + 0.45 * Math.sin(T * 7);
      p.glow(x, cy, R * 1.9, 0xff5a20, 0.34 + 0.26 * b);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + T * 0.7;
        beam(p, x + Math.cos(a) * R * 0.5, cy + Math.sin(a) * R * 0.5, x + Math.cos(a) * R * (1.5 + 0.15 * b), cy + Math.sin(a) * R * (1.5 + 0.15 * b), 20 * k, 0xff8a40, 0.2 + 0.2 * b);
      }
    } else if (key === 'marked') {
      const s = 1 + 0.06 * Math.sin(T * 6);
      p.sprite('#ring', x, y, 1, { sx: (r * 1.7 * s) / 100, sy: (r * 0.56 * s) / 100, tint: 0xff3a3a, alpha: 0.95, add: true, lit: 0 });
      p.glow(x, y, r * 1.9, 0xff2a2a, 0.4, { sy: 0.33 });
      for (let i = 0; i < 4; i++) {
        const a = T * 1.1 + i * 1.571;
        beam(p, x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 0.4, x + Math.cos(a) * r * 2.1, y + Math.sin(a) * r * 0.7, 9 * k, 0xff5a4a, 0.95);
      }
    } else if (key === 'doom') {
      for (let i = 0; i < 6; i++) {
        const u = (T * 0.45 + i / 6) % 1;
        p.dot('smoke', x + Math.sin(i * 2.3 + T) * r * 0.9, y - u * h * 0.9, (30 + 26 * u) * k, 0x4a1048, 0.6 * Math.sin(u * Math.PI));
      }
    } else if (key === 'echo') {
      for (let i = 0; i < 3; i++) {
        const u = (T * 0.5 + i / 3) % 1;
        p.sprite('#ring', x, cy, 1, { sx: (R * (0.7 + u)) / 100, sy: (R * (0.7 + u)) / 100, tint: 0xd090ff, alpha: 0.5 * (1 - u), add: true, lit: 0 });
      }
    }
  }
}

/** In front of it. */
export function marksFront(p: Painter, m: Marked, T: number) {
  const { x, y, h, r, k } = m;
  const cy = y - h * 0.5;
  const R = Math.max(r * 1.05, h * 0.56);
  for (const key of m.keys) {
    if (key === 'shell') {
      // a pane of glass for every hit it can still take
      const n = Math.max(1, Math.min(10, m.shell));
      p.sprite('#ring', x, cy, 1, { sx: R / 88, sy: R / 88, tint: 0x9fdcff, alpha: 0.3 + 0.08 * Math.sin(T * 2), add: true, lit: 0 });
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + T * 0.5;
        const px = x + Math.cos(a) * R * 1.02;
        const py = cy + Math.sin(a) * R * 0.92;
        p.glow(px, py, 24 * k, 0x70c8ff, 0.35);
        prop(p, 'ice', px, py, 19 * k, 46 * k, a + 1.571, { alpha: 0.9 }, true);
      }
    } else if (key === 'blades') {
      p.glow(x, cy, R * 1.2, 0xff5038, 0.12);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283 + T * 1.5;
        const ax = x + Math.cos(a) * R * 1.12;
        const ay = cy + Math.sin(a) * R * 0.42;
        const f = 0.65 + 0.35 * Math.sin(a);
        prop(p, 'flame', ax, ay, 11 * k, 58 * k * (0.8 + 0.2 * f), 0.25 * Math.cos(a), { tint: mix(0x90506a, 0xfff0ea, f), alpha: 0.95 }, true);
        beam(p, ax, ay - 34 * k, ax, ay + 26 * k, 9 * k, 0xff7a60, 0.5 * f);
      }
    } else if (key === 'mirror') {
      const w = Math.max(r * 0.9, 40 * k);
      const mx = x + r * 0.55;
      const s = (T * 0.6) % 1.6;
      p.glow(mx, cy, w * 1.4, 0xb8dcff, 0.3, { sy: h / w / 1.5 });
      p.sprite('#ring', mx, cy, 1, { sx: (w * 0.8) / 88, sy: (h * 0.66) / 88, tint: 0xc8e4ff, alpha: 0.6, add: true, lit: 0 });
      p.sprite('#ring', mx, cy, 1, { sx: (w * 0.68) / 88, sy: (h * 0.57) / 88, tint: 0x8ab8ff, alpha: 0.6, add: true, lit: 0 });
      for (const o of [0, 0.16]) beam(p, mx - w * 0.5 + (s + o - 0.3) * w * 0.6, cy + h * 0.3, mx - w * 0.1 + (s + o - 0.3) * w * 0.6, cy - h * 0.3, (o ? 7 : 16) * k, 0xffffff, 0.5 * Math.max(0, Math.sin(Math.min(1, s) * Math.PI)));
    } else if (key === 'barrier') {
      const fast = m.barrier <= 1 ? 8 : 3;
      const b = 0.6 + 0.4 * Math.sin(T * fast);
      p.glow(x, cy, R * 1.45, 0xffc050, 0.2 + 0.12 * b);
      for (let i = 0; i < 3; i++) p.sprite('#ring', x, cy, 1, { sx: (R * 1.18 * Math.abs(Math.cos(T * 0.8 + i * 1.05)) + 4) / 88, sy: (R * 1.18) / 88, tint: 0xffb848, alpha: 0.3, add: true, lit: 0 });
      p.sprite('#ring', x, cy, 1, { sx: (R * 1.2) / 88, sy: (R * 1.2) / 88, tint: 0xffc860, alpha: 0.26 + 0.2 * b, add: true, lit: 0 });
    } else if (key === 'rewind') {
      // a clock face running backwards
      p.sprite('#ring', x, cy, 1, { sx: (R * 1.15) / 88, sy: (R * 1.15) / 88, tint: 0x7f90ff, alpha: 0.36, add: true, lit: 0 });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283;
        const o = i % 3 ? 0.95 : 0.84;
        beam(p, x + Math.cos(a) * R * o, cy + Math.sin(a) * R * o, x + Math.cos(a) * R * 1.08, cy + Math.sin(a) * R * 1.08, 7 * k, 0xd0d8ff, 0.9);
      }
      for (const [v, l] of [[-3.2, 0.92], [-0.55, 0.6]]) beam(p, x, cy, x + Math.cos(T * v) * R * l, cy + Math.sin(T * v) * R * l, 11 * k, 0xe4e8ff, 0.95);
    } else if (key === 'bound') {
      // two chains across the body
      for (const s of [-1, 1]) {
        const n = 9;
        for (let i = 0; i < n; i++) {
          const v = i / (n - 1) - 0.5;
          const lx = x + v * r * 2.1;
          const ly = cy + v * s * h * 0.42 + Math.sin(T * 5 + i + s) * 0.8;
          const rot = Math.atan2(s * h * 0.42, r * 2.1);
          prop(p, 'link', lx, ly, 17 * k, (i % 2 ? 10.5 : 6) * k, rot, {}, true);
        }
      }
    } else if (key === 'charge') {
      for (let i = 0; i < 9; i++) {
        const u = (T * 1.1 + i / 9) % 1;
        const a = i * 2.4;
        const d = R * 1.5 * (1 - u);
        p.dot('spark', x + Math.cos(a) * d, cy + Math.sin(a) * d, (5 + 8 * u) * k, 0xffb060, Math.min(1, u * 3), { add: true });
      }
    } else if (key === 'poison') {
      for (let i = 0; i < 3; i++) {
        const u = (T * 0.4 + i / 3) % 1;
        p.dot('ring', x + Math.sin(i * 2.6) * r * 0.7, y - h * (0.4 + 0.6 * u), (5 + i) * k, 0xc87aff, 0.8 * Math.sin(u * Math.PI));
      }
    }
  }
}

/** Threads of light from the servants to the one they guard. */
export function wardThread(p: Painter, x0: number, y0: number, x1: number, y1: number, T: number, k: number) {
  const b = 0.55 + 0.25 * Math.sin(T * 4);
  beam(p, x0, y0, x1, y1, 22 * k, 0xffc050, b * 0.6);
  beam(p, x0, y0, x1, y1, 5 * k, 0xfff2c8, b);
  const u = (T * 0.9) % 1;
  p.glow(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 15 * k, 0xffe0a0, 0.9);
}
