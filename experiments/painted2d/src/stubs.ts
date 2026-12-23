/** Stand-ins for the title and the battle until (or in case) those folders aren't there. */
import type { Painter, Scene } from './engine/api';
import { baseEnv } from './world/air';

export interface BattleOpts { troop: string; bg: string; music?: string; tide?: number; loseOk?: boolean }
export type CreateBattle = (assets: unknown, o: BattleOpts, done: (r: 'win' | 'lose' | 'escape') => void) => Scene & { ready: Promise<void> };
export type CreateTitle = (assets: unknown, start: (mode: 'new' | 'manual' | 'auto' | number) => void) => Scene & { ready: Promise<void> };

const blank = (then: () => void): Scene & { ready: Promise<void> } => {
  let t = 0;
  return {
    ready: Promise.resolve(),
    frame(p: Painter, dt: number) {
      p.begin(baseEnv());
      p.glow(p.W / 2, p.H / 2, 200, 0xffd890, 0.7);
      p.end();
      if (t < 1 && (t += dt) >= 1) then();
    },
  };
};
export const stubBattle: CreateBattle = (_a, _o, done) => blank(() => done('win'));
export const stubTitle: CreateTitle = (_a, start) => blank(() => start('new'));
