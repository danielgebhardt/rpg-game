/** Sprite sheets for people and monsters, made the first time each is seen. */
import { PixelCanvas } from '../core/engine/pixel';
import { ENEMIES } from '../core/data/enemies';
import { battleSheet, walkSheet } from './art/chars';
import { monsterSprite } from './art/monsters';
import { makeSheet, type Sheet } from './gfx/sprite';

const cache = new Map<string, Sheet>();
const once = (k: string, f: () => Sheet) => {
  let s = cache.get(k);
  if (!s) cache.set(k, (s = f()));
  return s;
};

/** down 0-5, up 6-11, right 12-17 */
export const WALK = { down: 0, up: 6, right: 12, left: 12 } as const;
export const person = (look: string) =>
  once(`w:${look}`, () => {
    const s = walkSheet(look);
    return makeSheet([...s.frames.down, ...s.frames.up, ...s.frames.right], 32, 1);
  });

export type Pose = 'idle' | 'ready' | 'attack' | 'cast' | 'hurt' | 'ko' | 'victory';
const poses = new Map<string, Record<Pose, [number, number]>>();
export function fighter(id: string): { sheet: Sheet; pose: Record<Pose, [number, number]> } {
  const sheet = once(`b:${id}`, () => {
    const s = battleSheet(id);
    const all: PixelCanvas[] = [];
    const p = {} as Record<Pose, [number, number]>;
    for (const [k, f] of Object.entries(s.frames) as [Pose, PixelCanvas[]][]) {
      p[k] = [all.length, f.length];
      all.push(...f);
    }
    poses.set(id, p);
    return makeSheet(all, 32, 1);
  });
  return { sheet, pose: poses.get(id)! };
}

export function monster(id: string, tint?: number, map = false): Sheet {
  return once(`m:${id}:${tint ?? ''}:${map}`, () => {
    const s = monsterSprite(ENEMIES[id] ? id : 'slime', tint);
    // on a map a monster covers the tiles it did in the original; in battle it stands nearer
    return makeSheet([s.canvas], map ? 16 * s.scale * 0.95 : 34, 1, s.glow ? [s.glow] : undefined);
  });
}
