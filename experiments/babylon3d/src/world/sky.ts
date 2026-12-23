/** Places high above the ground (style.aloft): a sea of drifting cloud far below, and the masonry the floor stands on. */
import { B, scene } from '../engine';
import { rng } from '../clock';
import type { Kit } from './kit';
import type { Place } from './place';

const SIZE = 1024;
function clouds(low: number, mid: number, high: number): B.DynamicTexture {
  const t = new B.DynamicTexture('clouds', { width: SIZE, height: SIZE }, scene, true);
  const g = t.getContext() as unknown as CanvasRenderingContext2D;
  const css = (c: number, a: number) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
  g.fillStyle = css(low, 1);
  g.fillRect(0, 0, SIZE, SIZE);
  const r = rng('clouds');
  // heaps of soft puffs, lit from the upper left; drawn nine times over so that the picture repeats
  const puff = (x: number, y: number, s: number, c: number, a: number) => {
    for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) {
      if (x + dx + s < 0 || y + dy + s < 0 || x + dx - s > SIZE || y + dy - s > SIZE) continue;
      const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s);
      q.addColorStop(0, css(c, a));
      q.addColorStop(0.72, css(c, a * 0.85));
      q.addColorStop(1, css(c, 0));
      g.fillStyle = q;
      g.fillRect(x + dx - s, y + dy - s, s * 2, s * 2);
    }
  };
  for (let i = 0; i < 60; i++) {
    const x = r() * SIZE, y = r() * SIZE, s = 40 + r() * 60;
    for (let k = 0; k < 16; k++) puff(x + (r() - 0.5) * s * 2.8, y + (r() - 0.5) * s * 1.1, s * (0.3 + r() * 0.45), mid, 0.75);
    for (let k = 0; k < 16; k++) puff(x + (r() - 0.55) * s * 2.4, y - s * 0.28 + (r() - 0.6) * s * 0.7, s * (0.16 + r() * 0.3), high, 0.6);
  }
  t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE;
  t.update();
  return t;
}

export interface Sea {
  low: number;
  mid: number;
  high: number;
}
/** `look` is asked again as the story goes on: a storm can blow over while the party stands there. */
export function cloudSea(k: Kit, p: Place, look: () => Sea, o: { y?: number; speed?: number } = {}) {
  const tile = 30, speed = o.speed ?? 0.9;
  let now = look();
  const paint = () => {
    const t = clouds(now.low, now.mid, now.high);
    t.uScale = t.vScale = 120 / tile;
    return t;
  };
  let t = paint();
  const m = new B.StandardMaterial('clouds', scene);
  m.disableLighting = true;
  m.emissiveTexture = t;
  m.fogEnabled = false;
  const g = B.MeshBuilder.CreateGround('clouds', { width: 120, height: 120 }, scene);
  g.position.set(p.W / 2, o.y ?? -9, -p.H / 2);
  g.material = m;
  k.mesh(g, false);
  g.receiveShadows = false;
  k.tick((dt) => {
    if (look() !== now) {
      now = look();
      t.dispose();
      m.emissiveTexture = t = paint();
    }
    t.uOffset += ((dt / 1000) * speed) / tile;
    t.vOffset += ((dt / 1000) * speed * 0.2) / tile;
  });
  k.onDispose(() => { t.dispose(); m.dispose(); });
}

/** What holds the floor up: the tower's own wall, going down out of sight. `floor`: is there floor or wall here. */
export function shaft(k: Kit, p: Place, color: number, deep = 9) {
  const used = (x: number, y: number) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const c = p.cells[y + dy]?.[x + dx];
      if (c && (!c.solid || c.obj)) return true;
    }
    return false;
  };
  const dim = (c: number, f: number) => (Math.round(((c >> 16) & 255) * f) << 16) | (Math.round(((c >> 8) & 255) * f) << 8) | Math.round((c & 255) * f);
  for (let y = 0; y < p.H; y++) for (let x = 0; x < p.W; ) {
    if (!used(x, y) || used(x, y + 1)) { x++; continue; }
    let e = x;
    while (e + 1 < p.W && used(e + 1, y) && !used(e + 1, y + 1)) e++;
    const w = e - x + 1, cx = (x + e) / 2;
    k.box('stone', cx, -0.5, -y, w + 0.12, 0.3, 1.12, { color: dim(color, 0.9), shadow: false });
    k.box('brick', cx, -deep, -y, w, deep - 0.02, 1, { color, uv: 0.4, shadow: false });
    for (let i = 0; i <= w; i += 3) k.box('stone', x - 0.5 + Math.min(w - 0.2, Math.max(0.2, i)), -deep, -y - 0.52, 0.4, deep - 0.5, 0.2, { color: dim(color, 0.8), shadow: false });
    x = e + 1;
  }
}
