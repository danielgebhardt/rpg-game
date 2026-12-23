/**
 * Something to look at in the middle of a room: rugs, inlaid stone and iron grilles over the fire, laid flat on open floor.
 * They mark nothing and block nothing.
 */
import * as THREE from 'three';
import { clamp, hash2, vnoise } from './noise';
import { patch } from './patch';
import { dataTex } from './tex';

type RGB = [number, number, number];
const rgb = (h: number): RGB => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
/** pixels per tile, as the ground itself */
const S = 32;

export type Lay =
  /** a woven rug: field, border, thread */
  | { kind: 'rug'; hues: [number, number, number] }
  /** a sun or star let into the floor: stone, inlay, rim */
  | { kind: 'medal'; hues: [number, number, number]; points: number }
  /** bars with fire under them: iron, glow */
  | { kind: 'grille'; hues: [number, number] };

type Paint = (x: number, y: number) => [RGB, number, number?];

function rug(w: number, h: number, hues: number[], seed: number): Paint {
  const [field, edge, thread] = hues.map(rgb);
  const dark: RGB = [field[0] * 0.55, field[1] * 0.55, field[2] * 0.55];
  return (x, y) => {
    // tassels at both ends
    if (x < 4 || x >= w - 4) return [thread, y % 4 < 2 && y > 3 && y < h - 4 ? 1 : 0];
    if (y < 3 || y >= h - 3) return [edge, 0];
    const e = Math.min(x - 4, w - 5 - x, y - 3, h - 4 - y);
    // from the middle outwards, so the pattern is the same on both sides
    const u = Math.floor(Math.abs(x - (w - 1) / 2));
    const v = Math.floor(Math.abs(y - (h - 1) / 2));
    let c: RGB = field;
    if (e < 2) c = dark;
    else if (e < 4) c = thread;
    else if (e < 12) {
      const along = Math.min(x - 4, w - 5 - x) < 12 && Math.min(y - 3, h - 4 - y) >= 12 ? v : u;
      c = Math.abs((along % 12) - 6) + Math.abs(e - 7.5) < 4 ? (Math.abs((along % 12) - 6) + Math.abs(e - 7.5) < 2 ? thread : field) : edge;
    } else if (e < 14) c = thread;
    else {
      const d = (u % 24) - 12;
      const f = (v % 24) - 12;
      const m = Math.abs(d) + Math.abs(f);
      const mid = u * 0.62 + v;
      if (mid < 22) c = mid < 5 ? thread : mid < 9 ? edge : mid < 11 ? thread : mid < 20 ? dark : thread;
      else c = m === 12 ? dark : m < 3 ? edge : field;
    }
    // woven, and worn where people walk
    const k = (0.86 + ((x + y) & 1) * 0.07 + (y & 1) * 0.05 + hash2(x, y, seed) * 0.08) * (0.86 + vnoise(x / 22, y / 22, seed) * 0.26);
    return [[c[0] * k, c[1] * k, c[2] * k], 1];
  };
}

function medal(w: number, h: number, hues: number[], points: number, seed: number): Paint {
  const [stone, inlay, rim] = hues.map(rgb);
  const R = Math.min(w, h) / 2 - 1;
  return (x, y) => {
    const dx = x - (w - 1) / 2;
    const dy = y - (h - 1) / 2;
    const r = Math.hypot(dx, dy) / R;
    if (r > 1) return [stone, 0];
    const a = (Math.atan2(dy, dx) / (Math.PI * 2) + 1.25) * points;
    const t = Math.abs((a % 1) - 0.5) * 2; // 0 between rays, 1 on them
    const half = Math.abs(((a * 2) % 1) - 0.5) * 2;
    let c = stone;
    if (r > 0.95 || (r > 0.78 && r < 0.81)) c = rim;
    else if (r > 0.81) c = Math.abs((((a * 3) % 1) + 1) % 1 - 0.5) < 0.17 ? inlay : stone;
    else if (r < 0.14) c = r < 0.09 ? inlay : rim;
    else if (r < 0.24 + 0.52 * Math.max(0, 1 - (1 - t) * 2.2)) c = ((a % 1) > 0.5) === (r > 0) ? inlay : rim;
    else if (r < 0.24 + 0.24 * half) c = rim;
    const crack = hash2(x >> 3, y >> 3, seed) < 0.06 ? 0.7 : 1;
    const k = (0.56 + hash2(x, y, seed) * 0.1 + vnoise(x / 9, y / 9, seed) * 0.24) * crack;
    // rubbed away in places
    return [[c[0] * k, c[1] * k, c[2] * k], vnoise(x / 11, y / 11, seed + 4) < 0.24 ? 0 : 1];
  };
}

function grille(w: number, h: number, hues: number[], seed: number): Paint {
  const [iron, glow] = hues.map(rgb);
  return (x, y) => {
    const e = Math.min(x, y, w - 1 - x, h - 1 - y);
    const bar = e < 6 || x % 16 < 4 || y % 32 < 5;
    if (bar) {
      const rivet = (e === 2 || e === 3) && (x + y) % 16 < 2;
      const lit = (e < 6 ? e === 0 : x % 16 === 0 || y % 32 === 0) ? 1.35 : 1;
      const k = (rivet ? 1.7 : lit) * (0.75 + hash2(x, y, seed) * 0.12 + vnoise(x / 9, y / 9, seed) * 0.3);
      return [[iron[0] * k, iron[1] * k, iron[2] * k], 1];
    }
    // coals under the bars
    const v = clamp(vnoise(x / 13, y / 13, seed) * 0.75 + vnoise(x / 5, y / 5, seed + 1) * 0.35);
    const k = 0.25 + v * v * 1.1;
    return [[glow[0] * k, glow[1] * k * k, glow[2] * k * k], 1, 1];
  };
}

/** One piece, w by h tiles, its corner at x, z. */
export function lay(what: Lay, x: number, z: number, w: number, h: number, seed: number): THREE.Mesh {
  const W = Math.round(w * S);
  const H = Math.round(h * S);
  const f = what.kind === 'rug' ? rug(W, H, what.hues, seed) : what.kind === 'medal' ? medal(W, H, what.hues, what.points, seed) : grille(W, H, what.hues, seed);
  const map = new Uint8Array(W * H * 4);
  const hot = what.kind === 'grille' ? new Uint8Array(W * H * 4) : null;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const [c, a, g] = f(i, j);
      const o = (j * W + i) * 4;
      for (let k = 0; k < 3; k++) {
        map[o + k] = Math.min(255, g ? c[k] * 0.3 : c[k]);
        if (hot) hot[o + k] = g ? Math.min(255, c[k]) : 0;
      }
      map[o + 3] = a * 255;
      if (hot) hot[o + 3] = 255;
    }
  const m = new THREE.MeshLambertMaterial({ map: dataTex(map, W, H, true, false), alphaTest: 0.5 });
  if (hot) {
    m.emissiveMap = dataTex(hot, W, H, true, false);
    m.emissive = new THREE.Color(0xffffff);
    m.emissiveIntensity = 0.55;
  }
  patch(m);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), m);
  // rows run north to south in the picture as they do on the floor
  const uv = o.geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  o.position.set(x + w / 2, 0.018, z + h / 2);
  o.receiveShadow = true;
  return o;
}

/** The largest open pieces of floor, none touching another: where a rug could lie. */
export function openings(W: number, H: number, free: (x: number, y: number) => boolean, max: number): { x: number; y: number; w: number; h: number }[] {
  const used = new Uint8Array(W * H);
  const ok = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && !used[y * W + x] && free(x, y);
  const out: { x: number; y: number; w: number; h: number }[] = [];
  while (out.length < max) {
    let best = { x: 0, y: 0, w: 0, h: 0, a: 0 };
    const up = new Int16Array(W);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) up[x] = ok(x, y) ? up[x] + 1 : 0;
      for (let x = 0; x < W; x++) {
        let h = 99;
        for (let i = x; i < W && up[i]; i++) {
          h = Math.min(h, up[i]);
          const w = i - x + 1;
          // no piece longer than it needs to be: past 10 by 7 there is nothing more to gain
          const a = Math.min(w, 10) * Math.min(h, 7);
          if (w >= 4 && h >= 3 && a > best.a) best = { x, y: y - h + 1, w, h, a };
        }
      }
    }
    if (!best.a) break;
    out.push({ x: best.x, y: best.y, w: best.w, h: best.h });
    for (let y = best.y - 1; y <= best.y + best.h; y++) for (let x = best.x - 1; x <= best.x + best.w; x++) if (x >= 0 && y >= 0 && x < W && y < H) used[y * W + x] = 1;
  }
  return out;
}
