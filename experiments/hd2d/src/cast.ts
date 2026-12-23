/** Sprite sheets for people and monsters, made the first time each is seen. */
import { PixelCanvas } from '../core/engine/pixel';
import { battleSheet, walkSheet } from './art/chars';
import { hasFoe, monsterSprite } from './art/monsters';
import { bakeSheet, sheetOf, type RawSheet, type Sheet } from './gfx/sprite';

const cache = new Map<string, Sheet>();
/** drawn ahead of time by warm.ts */
const ready = new Map<string, RawSheet>();
export const giveSheet = (k: string, r: RawSheet) => void (cache.has(k) || ready.set(k, r));
export const hasSheet = (k: string) => cache.has(k) || ready.has(k);
const once = (k: string, f: () => RawSheet) => {
  let s = cache.get(k);
  if (!s) cache.set(k, (s = sheetOf(ready.get(k) ?? f()))), ready.delete(k);
  return s;
};

/** down 0-5, up 6-11, right 12-17 */
export const WALK = { down: 0, up: 6, right: 12, left: 12 } as const;
export const personKey = (look: string) => `w:${look}`;
export const bakePerson = (look: string): RawSheet => {
  const s = walkSheet(look);
  return bakeSheet([...s.frames.down, ...s.frames.up, ...s.frames.right], 32, 1);
};
export const person = (look: string) => once(personKey(look), () => bakePerson(look));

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
    return bakeSheet(all, 32, 1);
  });
  return { sheet, pose: poses.get(id)! };
}

export const monsterKey = (id: string, tint?: number, map = false) => `m:${id}:${tint ?? ''}:${map}`;
export function bakeMonster(id: string, tint?: number, map = false): RawSheet {
  const s = monsterSprite(hasFoe(id) ? id : 'slime', tint);
  // on a map a monster covers the tiles it did in the original; in battle it stands nearer
  return bakeSheet([s.canvas], map ? 16 * s.scale * 0.95 : 34, 1, s.glow ? [s.glow] : undefined);
}
export const monster = (id: string, tint?: number, map = false): Sheet => once(monsterKey(id, tint, map), () => bakeMonster(id, tint, map));
