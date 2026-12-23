/**
 * Monster battle sprites in high detail. Chapters 1 to 3 (and every later foe that shares a body with them) are sculpted
 * anew (mon1.ts to mon3.ts); the rest are lifted from the original art (monauto.ts). Bottom centre is the ground point.
 */
import { PixelCanvas } from '../../core/engine/pixel';
import { monsterArt } from '../../core/art/monsters';
import { ENEMIES } from '../../core/data/enemies';
import { HD1, type Drawn, type HdArt } from './mon1';
import { HD2 } from './mon2';
import { HD3 } from './mon3';
import { HD4 } from './mon4';
import { HD5 } from './mon5';
import { HD6 } from './mon6';
import { HD7 } from './mon7';
import { HD8 } from './mon8';
import { HD9 } from './mon9';
import { BOSSES as SCULPTED } from './mon10';
import { LAST } from './mon11';
import { enhance } from './monauto';

export interface MonSprite {
  canvas: PixelCanvas;
  /** source pixels per original pixel */
  scale: number;
  /** same size: only the pixels that shine by themselves (eyes, embers, crystals) */
  glow?: PixelCanvas;
}

const HD: Record<string, HdArt> = { ...HD1, ...HD2, ...HD3, ...HD4, ...HD5, ...HD6, ...HD7, ...HD8, ...HD9, ...LAST };
/** originals drawn from the side facing left: turned to face the party like the sculpted ones */
const FLIP = new Set<string>(['glassstag'].filter((a) => !HD[a]));
/** A plain canvas (the sculpted ones may carry a drawing offset), mirrored if asked. */
function plain(c: PixelCanvas | undefined, flip: boolean) {
  if (!c) return undefined;
  const out = new PixelCanvas(c.w, c.h);
  if (!flip) out.data.set(c.data);
  else for (let i = 0; i < c.w * c.h; i++) {
    const j = (Math.floor(i / c.w) * c.w + c.w - 1 - (i % c.w)) * 4;
    for (let k = 0; k < 4; k++) out.data[j + k] = c.data[i * 4 + k];
  }
  return out;
}
const cache = new Map<string, MonSprite>();
const own = new Map<string, () => Drawn>();
/** Adds a foe that is not in Dawnshard's tables: drawn with the sculpting tools, or a small 16 px style sprite that gets lifted. */
export function defineFoe(id: string, art: () => Drawn | PixelCanvas) {
  own.set(id, () => {
    const d = art();
    return 'canvas' in d ? d : enhance(d);
  });
}
export const hasFoe = (id: string) => own.has(id) || id in ENEMIES;

export function monsterSprite(enemyId: string, tint?: number): MonSprite {
  const mine = own.get(enemyId);
  if (mine) {
    let m = cache.get(`own:${enemyId}`);
    if (!m) {
      const d = mine();
      cache.set(`own:${enemyId}`, (m = { canvas: plain(d.canvas, false)!, glow: plain(d.glow, false), scale: 3 }));
    }
    return m;
  }
  const e = ENEMIES[enemyId];
  const t = tint ?? e.tint ?? 0x888888;
  const boss = (SCULPTED as Partial<typeof SCULPTED>)[enemyId];
  const key = `${boss ? enemyId : e.art}:${t}`;
  let m = cache.get(key);
  if (!m) {
    const d = boss?.(t) ?? HD[e.art]?.(t) ?? enhance(monsterArt(e.art, t));
    const flip = FLIP.has(e.art);
    m = { canvas: plain(d.canvas, flip)!, glow: plain(d.glow, flip), scale: 3 };
    // on a map it still covers the tiles its small original did
    if (boss || e.art in LAST) m.scale = Math.max(3, m.canvas.w / monsterArt(e.art, t).w);
    cache.set(key, m);
  }
  return m;
}
