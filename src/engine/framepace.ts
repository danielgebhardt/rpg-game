/** The 2D look's frame clock: Phaser only gets the frames that are worth drawing (see src/pace.ts). */
import type Phaser from 'phaser';
import { Pace } from '../pace';

/** What a scene can say about itself. */
export interface Paced {
  /** its short tweens are only decoration */
  quiet?: boolean;
  /** something moves that isn't a tween */
  stirring?: () => boolean;
}

/** Is anything on its way in this scene? Things that sway or glow for ever don't count. */
export function stirs(s: Phaser.Scene & Paced): boolean {
  if (s.stirring?.()) return true;
  const c = s.cameras.main;
  if (c && [c.fadeEffect, c.flashEffect, c.shakeEffect].some((e) => e.isRunning)) return true;
  return !s.quiet && s.tweens.getTweens().some((t) => !t.isInfinite && t.isPlaying());
}

/** Call before the game's clock starts (`preBoot`). */
export function paceGame(game: Phaser.Game): Pace {
  const pace = new Pace().listen();
  const loop = game.loop as Phaser.Core.TimeStep & { _target: number };
  const step = loop.step;
  let rate = pace.rate;
  loop.step = function (this: Phaser.Core.TimeStep, t: number) {
    if (!pace.due(t, game.scene.getScenes(true).some(stirs))) return;
    if (pace.rate !== rate) {
      // Phaser evens out the last ten frames: without this the game would run fast or slow for a moment at every change
      rate = pace.rate;
      loop._target = 1000 / rate;
      loop.deltaHistory.fill(loop._target);
    }
    step.call(this, t);
  };
  return pace;
}
