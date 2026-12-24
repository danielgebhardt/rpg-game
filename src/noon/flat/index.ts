/**
 * The Long Noon in the original 2D look: Phaser scenes in the first game's page, loaded only when they are asked for.
 * Rules, data, story and saves are the same as in HD-2D (experiments/long-noon); only the drawing is its own.
 */
import type Phaser from 'phaser';
import { applySettings } from '../../game/session';
import { latest } from '../save';
import { noon, setNoon } from '../session';
import { SCRIPTS } from '../story/scripts';
import '../songs';
import { currentMusic } from '../../game/audio';
import { DialScene } from './dial';
import { RoamScene } from './roam';
import { common } from './tex';
import { NoonTitle } from './title';

/** Opens the second game from any scene: at its title, or straight in the newest autosave. */
export function openNoon(from: Phaser.Scene, resume = false) {
  const all = from.game.scene;
  if (!all.keys.noontitle) {
    all.add('noontitle', NoonTitle);
    all.add('noonroam', RoamScene);
    all.add('noondial', DialScene);
    // test hooks: the running save, and a way to put another in its place
    Object.assign((window as unknown as { __rpg: Record<string, unknown> }).__rpg, { noon, setNoon, noonScripts: SCRIPTS, currentMusic });
  }
  common(from);
  applySettings();
  const st = resume ? latest() : null;
  if (st) setNoon(st);
  from.scene.start(st ? 'noonroam' : 'noontitle', {});
}
