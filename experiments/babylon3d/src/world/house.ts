/** Houses built to fit their tiles, so that the door is on the door's tile: stone foot, timber frame, shingled roof, warm windows. */
import type { Kit, MatName } from './kit';

export interface HouseLook {
  wall: MatName;
  wallColor: number;
  beam: number;
  roof: MatName;
  roofColor: number;
  stone: number;
  pane: number;
  snow?: boolean;
  /** steepness of the roof */
  steep?: number;
}
export const ROOFS: Record<string, number> = { roofTop: 0xd8583c, roofTopB: 0x4a7cc8, slate: 0x68728e, canvasTop: 0xc8b088, canvasTopB: 0x8a6a78 };

export interface HouseAt {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  doors: number[];
  windows: number[];
  look: HouseLook;
}

/** A house over the tiles (x0..x1, y0..y1); y1 is the row with the door. */
export function house(k: Kit, o: HouseAt) {
  const { x0, x1, y0, y1, look: L } = o;
  const w = x1 - x0 + 1;
  const cx = (x0 + x1) / 2;
  // the front wall stands in the door's row, just in front of where someone in the doorway stands
  const front = -(y1 + 0.34);
  const back = -(y0 - 0.12);
  const d = back - front;
  const cz = (front + back) / 2;
  const tall = 1.72;
  const half = w / 2 - 0.06;
  const T = 0.14;
  const doorW = 0.78;
  const doorH = 1.34;

  // stone foot and walls; the front in pieces around the doors
  k.box('stone', cx, -0.1, cz, w - 0.02, 0.34, d - 0.02, { color: L.stone });
  k.box(L.wall, cx, 0.2, back - T / 2, w - 0.12, tall - 0.2, T, { color: L.wallColor });
  for (const s of [-1, 1]) k.box(L.wall, cx + s * (half - T / 2), 0.2, cz, T, tall - 0.2, d, { color: L.wallColor });
  const cuts = [...o.doors].sort((a, b) => a - b);
  let from = cx - half;
  for (const dx of [...cuts, NaN]) {
    const to = Number.isNaN(dx) ? cx + half : dx - doorW / 2;
    if (to - from > 0.02) {
      k.box(L.wall, (from + to) / 2, 0.2, front + T / 2, to - from, tall - 0.2, T, { color: L.wallColor });
      k.box('stone', (from + to) / 2, -0.1, front - 0.03, to - from, 0.38, 0.12, { color: L.stone });
    }
    if (Number.isNaN(dx)) break;
    from = dx + doorW / 2;
    k.box(L.wall, dx, doorH, front + T / 2, doorW, tall - doorH, T, { color: L.wallColor });
    // the doorway: a dim hall behind, posts, a lintel, the leaf standing open, a step, a lamp
    k.box('plain', dx, 0.02, front + 0.82, doorW + 0.1, doorH + 0.05, 0.04, { color: 0x3a2418, shadow: false });
    k.box('glow', dx, 0.1, front + 0.79, 0.5, 0.95, 0.02, { color: 0xb86a30, shadow: false });
    for (const s of [-1, 1]) {
      k.box('plain', dx + s * (doorW / 2 + 0.02), 0.02, front + 0.45, 0.04, doorH, 0.76, { color: 0x4a3020 });
      k.box('wood', dx + s * (doorW / 2 + 0.03), 0, front - 0.02, 0.12, doorH + 0.06, 0.2, { color: L.beam });
    }
    k.box('wood', dx, 0.0, front + 0.4, doorW, 0.05, 0.9, { color: 0x9a6a40 });
    k.box('wood', dx, doorH, front - 0.04, doorW + 0.3, 0.16, 0.24, { color: L.beam });
    k.box('wood', dx + doorW / 2 - 0.08, 0.05, front - 0.36, 0.07, doorH - 0.1, doorW - 0.1, { color: 0x9a5a34, yaw: -0.22 });
    k.box('stone', dx, -0.06, front - 0.2, doorW + 0.24, 0.1, 0.34, { color: L.stone });
    // a small tiled hood over the door
    k.box(L.roof, dx, doorH + 0.2, front - 0.22, doorW + 0.5, 0.07, 0.56, { color: L.roofColor, tilt: -0.5, uv: 0.9 });
    const side = dx + 0.62 < cx + half - 0.1 ? 1 : -1;
    k.prop('hw_lantern_hanging', dx + side * 0.6, front - 0.2, { h: 0.34, y: 1.08, shadow: false });
    k.lamp(dx + side * 0.6, 1.25, front - 0.5, 0xffb060, 0.55, 3.6, 0.05);
  }

  // timber frame on the front and sides
  const beam = (x: number, y: number, z: number, a: number, b: number, c: number, roll = 0) => k.box('wood', x, y, z, a, b, c, { color: L.beam, roll });
  const near = (x: number) => cuts.some((q) => Math.abs(q - x) < 0.55);
  for (const s of [-1, 1]) {
    beam(cx + s * (half - 0.03), 0.16, front + 0.03, 0.16, tall - 0.16, 0.16);
    beam(cx + s * (half - 0.03), 0.16, back - 0.03, 0.16, tall - 0.16, 0.16);
    beam(cx + s * (half + 0.01), 0.95, cz, 0.06, 0.1, d);
  }
  beam(cx, tall - 0.12, front - 0.01, w - 0.06, 0.15, 0.12);
  const posts = Math.round(w / 1.02);
  for (let i = 1; i < posts; i++) {
    const x = cx - half + (i / posts) * half * 2;
    if (!near(x)) beam(x, 0.26, front - 0.005, 0.1, tall - 0.3, 0.08);
  }
  // windows with lit panes, shutters and a box of flowers
  for (const x of o.windows) {
    const y = 0.72;
    beam(x, y - 0.06, front - 0.03, 0.62, 0.66, 0.08);
    k.box('glow', x, y, front - 0.075, 0.5, 0.54, 0.02, { color: L.pane, shadow: false });
    beam(x, y, front - 0.09, 0.05, 0.54, 0.03);
    beam(x, y + 0.26, front - 0.09, 0.5, 0.05, 0.03);
    for (const s of [-1, 1]) k.box('wood', x + s * 0.4, y - 0.03, front - 0.06, 0.2, 0.6, 0.05, { color: L.roofColor });
    if (L.snow) k.box('smooth', x, y - 0.1, front - 0.14, 0.7, 0.07, 0.16, { color: 0xf4f8ff });
    else {
      k.box('wood', x, y - 0.2, front - 0.14, 0.62, 0.15, 0.18, { color: 0x8a5a34 });
      for (let i = 0; i < 5; i++) k.ball('smooth', x - 0.24 + i * 0.12, y - 0.1 + k.R(0, 0.04), front - 0.15 + k.R(-0.03, 0.03), k.R(0.045, 0.07), { color: k.pick([0xf05a6a, 0xffd050, 0xffffff, 0xf08ac0, 0x5aa04a, 0x5aa04a]), sides: 6 });
    }
  }

  // the roof: a gable with its ridge along the front, so the shingles face the camera
  const over = 0.26;
  const run = d / 2 + over;
  const rise = run * (L.steep ?? 0.86);
  const len = Math.hypot(run, rise);
  const ang = Math.atan2(rise, run);
  const eave = tall - 0.14;
  const rw = w + 0.24;
  for (const s of [-1, 1]) {
    const z = cz + (s * run) / 2;
    k.box(L.roof, cx, eave + rise / 2 - 0.05, z, rw, 0.12, len + 0.04, { color: L.roofColor, tilt: s * ang, uv: 0.62 });
    if (L.snow) k.box('smooth', cx, eave + rise / 2 + 0.05, z, rw + 0.05, 0.1, len + 0.02, { color: 0xf4f8ff, tilt: s * ang });
    for (const e of [-1, 1]) k.box('wood', cx + e * (rw / 2 - 0.01), eave + rise / 2 - 0.1, z, 0.1, 0.2, len + 0.06, { color: L.beam, tilt: s * ang });
  }
  k.box('wood', cx, eave + rise - 0.02, cz, rw + 0.06, 0.14, 0.18, { color: L.snow ? 0xf4f8ff : L.beam });
  for (const e of [-1, 1]) {
    const x = cx + e * (half - 0.02);
    const p: [number, number, number][] = [[x, eave, cz - d / 2], [x, eave, cz + d / 2], [x, eave + (rise * (d / 2)) / run + 0.1, cz]];
    k.face(L.wall, p, [[0, 0], [1.5, 0], [0.75, 1]], L.wallColor, true);
  }
  // a dormer or two, and a chimney
  const doms = w >= 6 ? 2 : w >= 5 ? 1 : 0;
  for (let i = 0; i < doms; i++) {
    const x = cx + (doms === 1 ? 0 : i ? 1 : -1) * w * 0.24;
    const z = front + run * 0.42 - over;
    const y = eave + rise * 0.42;
    k.box(L.wall, x, y - 0.35, z + 0.3, 0.72, 0.85, 0.9, { color: L.wallColor });
    k.box('wood', x, y - 0.02, z - 0.155, 0.5, 0.48, 0.05, { color: L.beam });
    k.box('glow', x, y + 0.04, z - 0.19, 0.38, 0.36, 0.02, { color: L.pane, shadow: false });
    k.box('wood', x, y + 0.04, z - 0.205, 0.04, 0.36, 0.02, { color: L.beam });
    for (const s of [-1, 1]) k.box(L.roof, x + s * 0.24, y + 0.56, z + 0.32, 0.62, 0.08, 1.16, { color: L.snow ? 0xf0f6ff : L.roofColor, roll: -s * 0.72, uv: 0.8 });
    k.face(L.wall, [[x - 0.36, y + 0.48, z - 0.15], [x + 0.36, y + 0.48, z - 0.15], [x, y + 0.82, z - 0.15]], [[0, 0], [0.7, 0], [0.35, 0.4]], L.wallColor, true);
  }
  const side = cuts.length && cuts[0] < cx ? 1 : -1;
  const hx = cx + side * (w / 2 - 0.75);
  const hz = cz + d * 0.16;
  const hy = eave + rise * 0.55;
  k.box('brick', hx, hy, hz, 0.46, rise * 0.62 + 0.5, 0.46, { color: 0xb89a90, uv: 0.8 });
  k.box('stone', hx, hy + rise * 0.62 + 0.46, hz, 0.58, 0.12, 0.58, { color: L.stone });
  smoke(k, hx, hy + rise * 0.62 + 0.65, hz);
}

/** Smoke drifting from a chimney. */
export function smoke(k: Kit, x: number, y: number, z: number, color = 0xd8d4d8) {
  let left = k.r() * 500;
  k.tick((dt) => {
    left -= dt;
    if (left > 0) return;
    left = 520;
    k.puff({ pos: [x, y, z], vel: [0.16 + Math.random() * 0.12, 0.5, 0.05], life: 3400, size: 0.24, size1: 0.95, color, alpha: 0.34, tex: 'smoke', add: false, fadeIn: 0.15, spin: 0.3 });
  });
}
