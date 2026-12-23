/** The world map's places, as little models. */
import { mat } from './geo';
import { limb, roof, tree, type At, type Ctx3 } from './props';
import { hash2 } from './noise';

type Icon = (c: Ctx3, a: At) => void;
const M = (n: string, color?: number) => mat(n, { fade: true, color });
const flat = (color: number, emissive?: number) => mat('flat', { color, emissive, fade: true });

function hut(c: Ctx3, x: number, z: number, w: number, h: number, tex: string) {
  const y = c.h(x, z) - 0.03;
  // modelled about 2.4 units wide, then shrunk, so beams and tiles stay in proportion
  const k = w / 1.9;
  const H = h / k;
  c.g.push(x, y, z, 0, k);
  c.g.box(M('plaster'), 0, 0, 0, 1.9, H, 1.5);
  for (const s of [-1, 1]) c.g.box(M('timber'), s * 0.92, 0, 0.72, 0.16, H, 0.12);
  c.g.box(M('timberH'), 0, H - 0.16, 0.74, 1.9, 0.14, 0.1);
  c.g.box(flat(0x2a1810), -0.3, 0, 0.75, 0.46, 0.9, 0.06);
  c.g.box(flat(0x503818, c.night ? 0xffb860 : 0xc88a48), 0.45, H * 0.4, 0.75, 0.42, 0.42, 0.06);
  roof(c.g, M(tex), M('timberH'), -1.25, 1.25, -1.0, 1.1, H - 0.05, 1.15, M('plaster'));
  c.g.box(M('stone'), 0.6, H + 0.4, -0.3, 0.34, 1.1, 0.34);
  c.g.pop();
  if (c.night) c.glow(x, y + h * 0.6, z + w * 0.5, 0.9, 0xffa648, 0.4);
}

function cave(c: Ctx3, a: At, light = 0x60d0ff) {
  const y = c.h(a.x, a.z);
  for (let k = 0; k < 7; k++) {
    const t = (k / 6) * Math.PI;
    c.g.rock(M('mountain'), a.x - Math.cos(t) * 0.52, y + Math.sin(t) * 0.55, a.z - 0.12, 0.27, 0.28, 0.3, k + 3, 1);
  }
  c.g.rock(M('mountain'), a.x, y + 0.6, a.z - 0.5, 0.75, 0.55, 0.45, 5, 1);
  c.g.box(flat(0x06060a), a.x, y, a.z - 0.16, 0.8, 0.62, 0.05);
  c.glow(a.x, y + 0.25, a.z, 1.1, light, 0.35);
}

/** Towns on the world map that look like themselves from afar, by tile. */
const TOWNS: Record<string, Icon> = {
  // Port Wyn: blue roofs, a jetty lamp and masts behind
  '39,16'(c, a) {
    hut(c, a.x - 0.5, a.z - 0.3, 0.6, 0.42, 'roofBlue');
    hut(c, a.x + 0.5, a.z - 0.4, 0.68, 0.56, 'roofSlate');
    hut(c, a.x + 0.02, a.z - 0.88, 0.58, 0.42, 'roofBlue');
    const y = c.h(a.x, a.z);
    for (const [dx, h] of [[-0.95, 1.25], [1.05, 1.45]]) {
      limb(c.g, M('timber'), [a.x + dx, y, a.z - 0.7], [a.x + dx, y + h, a.z - 0.7], 0.035, 0.02, 5);
      c.g.box(flat(0xe8dcc0), a.x + dx, y + h * 0.42, a.z - 0.68, 0.36, h * 0.42, 0.02);
      c.g.box(flat(0xb84038), a.x + dx + 0.08, y + h - 0.02, a.z - 0.7, 0.16, 0.09, 0.02);
    }
  },
  // Greyfen: thatch and the windmill
  '57,27'(c, a) {
    hut(c, a.x - 0.55, a.z - 0.25, 0.6, 0.36, 'thatch');
    hut(c, a.x + 0.1, a.z - 0.75, 0.56, 0.36, 'thatch');
    const [x, z] = [a.x + 0.72, a.z - 0.5];
    const y = c.h(x, z);
    c.g.lathe(M('lumber'), x, y - 0.05, z, [[0.3, 0], [0.2, 0.95]], 8, { uvW: 2 });
    c.g.lathe(M('thatch'), x, y + 0.88, z, [[0.3, 0], [0.16, 0.2], [0, 0.42]], 8, { uvW: 2 });
    for (let k = 0; k < 4; k++) {
      const t = 0.5 + (k * Math.PI) / 2;
      const [dx, dy] = [Math.cos(t), Math.sin(t)];
      limb(c.g, M('timber'), [x, y + 0.9, z + 0.26], [x + dx * 0.62, y + 0.9 + dy * 0.62, z + 0.28], 0.022, 0.018, 4);
      limb(c.g, flat(0xd8ccb0), [x + dx * 0.22 - dy * 0.06, y + 0.9 + dy * 0.22 + dx * 0.06, z + 0.28], [x + dx * 0.6 - dy * 0.06, y + 0.9 + dy * 0.6 + dx * 0.06, z + 0.28], 0.06, 0.07, 4);
    }
    tree(c, 'gnarl', a.x - 1.05, a.z - 0.55, 0.42, 3, 0.4);
  },
  // Lanternrest: mossy roofs among dark trees, and the big lantern
  '17,9'(c, a) {
    hut(c, a.x - 0.45, a.z - 0.25, 0.6, 0.4, 'thatch');
    hut(c, a.x + 0.45, a.z - 0.4, 0.62, 0.46, 'roofSlate');
    for (const [dx, dz] of [[-1, -0.5], [0, -0.95], [1.05, -0.65]]) tree(c, 'pine', a.x + dx, a.z + dz, 0.5, dx * 7 + 9, 0.45);
    const y = c.h(a.x, a.z);
    limb(c.g, M('timber'), [a.x, y, a.z + 0.1], [a.x, y + 0.72, a.z + 0.1], 0.03, 0.025, 5);
    c.g.lathe(flat(0x806020, 0xffb850), a.x, y + 0.68, a.z + 0.1, [[0.05, 0], [0.12, 0.08], [0.11, 0.2], [0.04, 0.28]], 7);
    c.glow(a.x, y + 0.82, a.z + 0.14, 1.4, 0xffa040, c.night ? 0.6 : 0.3);
  },
};
/** Cullet, the glassblowers' town on the Kiln Isle: brick, one tall kiln, coloured panes. */
const cullet: Icon = (c, a) => {
  hut(c, a.x + 0.45, a.z - 0.25, 0.62, 0.42, 'roofSlate');
  hut(c, a.x - 0.1, a.z - 0.85, 0.6, 0.42, 'roofSlate');
  const [x, z] = [a.x - 0.5, a.z - 0.35];
  const y = c.h(x, z);
  const brick = M('brick', 0xd88a68);
  c.g.lathe(brick, x, y - 0.05, z, [[0.4, 0], [0.36, 0.35], [0.17, 0.75], [0.13, 1.35], [0.18, 1.4]], 10, { uvW: 3 });
  c.g.box(flat(0x602008, 0xff8830), x, y + 0.02, z + 0.37, 0.2, 0.22, 0.05);
  c.glow(x, y + 1.42, z, 0.9, 0xff7828, 0.5);
  c.glow(x, y + 0.15, z + 0.45, 0.8, 0xff8030, 0.4);
  [0xe05040, 0xe8b040, 0x40b0a8, 0x6080d8].forEach((h, k) => c.g.box(flat(h, h), a.x + 0.18 + k * 0.17, y, a.z + 0.32, 0.12, 0.24 + (k % 2) * 0.08, 0.03));
};

export const ICONS: Record<string, Icon> = {
  town(c, a) {
    const own = TOWNS[`${a.tx},${a.ty}`] ?? (a.kiln ? cullet : undefined);
    if (own) return own(c, a);
    hut(c, a.x - 0.52, a.z - 0.3, 0.62, 0.42, 'roofRed');
    hut(c, a.x + 0.5, a.z - 0.42, 0.66, 0.5, 'roofBlue');
    hut(c, a.x + 0.02, a.z - 0.85, 0.58, 0.42, 'roofRed');
    tree(c, 'tree', a.x - 1.02, a.z - 0.1, 0.4, 3, 0.4);
    tree(c, 'tree', a.x + 1.05, a.z - 0.5, 0.42, 4, 0.4);
    for (let k = -2; k <= 2; k++) c.g.box(M('lumber'), a.x + k * 0.1 - 0.34, c.h(a.x, a.z), a.z + 0.4, 0.035, 0.14, 0.035);
  },
  hamlet(c, a) {
    hut(c, a.x - 0.42, a.z - 0.25, 0.62, 0.36, 'thatch');
    hut(c, a.x + 0.42, a.z - 0.45, 0.58, 0.36, 'thatch');
  },
  // the caldera's mouth glows red
  caveIcon: (c, a) => cave(c, a, a.tx === 34 && a.ty === 37 ? 0xff6020 : undefined),
  coveIcon: (c, a) => cave(c, a, 0x60ffd0),
  forgeIcon: (c, a) => cave(c, a, 0xff8030),
  craterIcon: (c, a) => cave(c, a, 0xff6020),
  mirrorIcon: (c, a) => cave(c, a, 0xc0f0ff),
  quietIcon: (c, a) => {
    hut(c, a.x, a.z, 0.5, 0.42, 'roofSlate');
  },
  towerIcon(c, a) {
    const y = c.h(a.x, a.z);
    const m = M('towerFace');
    c.g.lathe(m, a.x, y - 0.1, a.z, [[0.42, 0], [0.32, 0.25], [0.27, 1.6], [0.36, 1.7], [0.36, 1.9]], 12, { uvW: 3 });
    c.g.lathe(M('roofBlue'), a.x, y + 1.8, a.z, [[0.44, 0], [0.2, 0.45], [0, 0.95]], 12, { uvW: 3 });
    for (let k = 0; k < 3; k++) c.g.box(flat(0x503818, 0xd8a050), a.x, y + 0.45 + k * 0.42, a.z + 0.29 - k * 0.01, 0.08, 0.15, 0.03);
  },
  lighthouseIcon(c, a) {
    const y = c.h(a.x, a.z);
    c.g.lathe(M('plaster'), a.x, y - 0.1, a.z, [[0.32, 0], [0.2, 1.4], [0.28, 1.45]], 12);
    c.g.lathe(flat(0x605030, 0xffc060), a.x, y + 1.35, a.z, [[0.15, 0], [0.15, 0.22]], 8);
    c.g.lathe(M('roofRed'), a.x, y + 1.55, a.z, [[0.28, 0], [0, 0.35]], 10);
  },
  woodIcon(c, a) {
    for (let k = 0; k < 4; k++) tree(c, 'pine', a.x + (hash2(k, 1) - 0.5) * 0.9, a.z + (hash2(k, 2) - 0.5) * 0.7, 0.5, k, 0.5);
  },
  castle(c, a) {
    const y = c.h(a.x, a.z);
    const m = M('duskFace');
    c.g.box(m, a.x, y, a.z, 1.0, 1.1, 0.7);
    for (const [dx, dz, h] of [[-0.55, 0.3, 1.7], [0.55, 0.3, 1.7], [-0.5, -0.35, 2.1], [0.5, -0.35, 2.1], [0, -0.1, 2.7]]) {
      c.g.lathe(m, a.x + dx, y, a.z + dz, [[0.19, 0], [0.16, h], [0.23, h + 0.08], [0.23, h + 0.2]], 8);
      c.g.lathe(M('roofSlate', 0x9080b0), a.x + dx, y + h + 0.2, a.z + dz, [[0.25, 0], [0, 0.6]], 8);
      c.g.box(flat(0x301030, 0xc060ff), a.x + dx, y + h * 0.7, a.z + dz + 0.17, 0.05, 0.12, 0.03);
    }
    c.glow(a.x, y + 1.6, a.z, 4, 0x8040c0, 0.3);
  },
  boat(c, a) {
    const y = -0.18;
    c.g.push(a.x, y, a.z, 0.3);
    c.g.lathe(M('lumber'), 0, -0.1, 0, [[0.2, 0], [0.42, 0.28], [0.36, 0.28], [0.18, 0.1]], 8);
    limb(c.g, M('timber'), [0, 0.1, 0], [0, 1.4, 0], 0.04, 0.03, 5);
    c.g.pop();
  },
};
