/** The contracts between the parts of the 3D build. */
import type { B } from './engine';
import type { Look } from '@game/art/chars';
import type { Dir, MapDef } from '@game/data/maps';

/** What an actor can be asked to do; each model maps these to its own clips (src/actors.ts). */
export type Act = 'idle' | 'walk' | 'run' | 'attack' | 'attack2' | 'cast' | 'castLong' | 'item' | 'defend' | 'hurt' | 'die' | 'dead' | 'cheer' | 'talk' | 'interact' | 'sleep' | 'ready' | 'dodge';

/** A living 3D figure: a hero, a villager or a monster. Feet at root's origin; unrotated it faces +z (north, away from the camera). */
export interface Actor {
  root: B.TransformNode;
  /** height in tiles as shown (for name tags, damage numbers, camera framing) */
  height: number;
  /** half its width in tiles */
  radius: number;
  /** floats above the ground (bats, ghosts) */
  flying: boolean;
  /**
   * Plays a clip. Looping acts (idle, walk, run, defend, ready, dead, sleep) keep going; one-shot acts return to idle by themselves
   * unless `hold`. Resolves when a one-shot clip ends (at once for looping ones). `speed` 1 = as made.
   */
  play(act: Act, o?: { speed?: number; hold?: boolean; blendMs?: number }): Promise<void>;
  /** how long a one-shot act takes in ms, and when in it the blow lands / the spell goes off (0..1) */
  timing(act: Act): { ms: number; hit: number };
  /** turn to a heading in radians (0 = north, +x = Math.PI / 2, toward the camera = Math.PI); ms 0 = at once */
  turn(yaw: number, ms?: number): void;
  /** wash the whole figure in a colour (hit flash, poison), amount 0..1; null clears */
  flash(color: B.Color3 | null, amount?: number): void;
  /** change its main colour (a boss whose weak spot moved); undefined = its usual one */
  recolor(tint?: number): void;
  /** 0 = gone, 1 = solid (dissolve when dying) */
  fade(v: number): void;
  setVisible(v: boolean): void;
  dispose(): void;
}

export interface ActorFactory {
  hero(id: string): Promise<Actor>;
  npc(look: string | Look): Promise<Actor>;
  monster(enemyId: string): Promise<Actor>;
}

export const YAW: Record<Dir, number> = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };

export type BattleBg = MapDef['battleBg'] | 'ice';
export interface BattleOpts {
  troop: string;
  bg: BattleBg;
  /** the outdoor backdrop under the moon */
  night?: boolean;
  music?: string;
  tide?: number;
  loseOk?: boolean;
}
export type BattleResult = 'win' | 'lose' | 'escape';
