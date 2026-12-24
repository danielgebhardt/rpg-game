/**
 * Dawnshard II: The Long Noon, in HD-2D. Its own page, opened from the first game's opening screen (src/game/scenes/PickScene.ts). Rules, data, story and
 * saves are src/noon/; the renderer, windows and sounds are the first game's HD-2D version (experiments/hd2d).
 */
import { currentMusic, pauseAudioWhenHidden } from '../../hd2d/core/game/audio';
import { applySettings, settings, updateSettings } from '../../hd2d/core/game/session';
import { PX } from '../../hd2d/src/gfx/air';
import { DAY, Stage } from '../../hd2d/src/gfx/stage';
import { UI } from '../../hd2d/src/ui/ui';
import { newGame, newHero, rest } from '../../../src/noon/rules/state';
import { handleBack } from '../../../src/back';
import { takeResume } from '../../../src/look';
import { latest } from '../../../src/noon/save';
import { noon, setNoon, tick } from '../../../src/noon/session';
import { NOON_MAPS } from '../../../src/noon/data/world';
import { SCRIPTS } from '../../../src/noon/story/scripts';
import '../../../src/noon/songs';
import { DialView } from './dial';
import { Roam } from './roam';
import { TitleView, titleMenu } from './title';
import * as menus from './ui/menus';
import { SHOPS } from '../../../src/noon/data/items';
import './ui/noon.css';

declare const __APP_VERSION__: string;

const stage = new Stage(document.getElementById('game')!);
const ui = new UI();
const title = new TitleView(stage);
const battle = new DialView(stage, ui);
const world: Roam = new Roam(stage, ui, (r) => battle.fight(r), () => void again(true), () => void again(false));

/** is a game under way (its fights too)? */
let playing = false;

async function start(lost = false) {
  playing = false;
  // switched here from the 2D look in the middle of a game: straight back to where the party stood
  const at = takeResume() === 2 ? latest() : null;
  if (at) {
    setNoon(at);
    playing = true;
    return world.enter();
  }
  title.open();
  void ui.fade(false, 700);
  const c = await titleMenu(ui, __APP_VERSION__, lost);
  await ui.fade(true, 400);
  title.close();
  setNoon(c);
  playing = true;
  return world.enter();
}

/** Back to the opening screen. */
async function again(lost: boolean) {
  if (!lost) await ui.fade(true, 300);
  world.leaveStage();
  void start(lost);
}

/** The site's offline copy is made from its main page; whoever opens this page first gets it here. */
function storeForOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => void navigator.serviceWorker.register('../../sw.js', { scope: '../../' }).catch(() => {}));
}

let last = 0;
let stopped = false;
function frame(dt: number) {
  stage.saver = !!settings().saver;
  stage.calm = !!settings().calm;
  PX.value = stage.renderer.domElement.height / (2 * Math.tan((stage.camera.fov * Math.PI) / 360));
  if (world.active) world.update(dt);
  if (battle.on) battle.update(dt * (settings().battleSpeed ?? 1));
  if (title.on) title.update(dt);
  stage.render(dt);
}
function loop(t: number) {
  if (stopped) return;
  requestAnimationFrame(loop);
  if (!stage.due(t, (world.active && world.anim.busy) || (battle.on && battle.anim.busy))) return;
  if (playing) tick(t - last);
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
  last = t;
  frame(dt);
}
applySettings();
handleBack(() => playing);
storeForOffline();
pauseAudioWhenHidden();
/** Hooks for the browser checks. */
Object.assign(window, { __rpg: { stage, ui, world, battle, title, noon, setNoon, noonScripts: SCRIPTS, newGame, newHero, rest, maps: NOON_MAPS, DAY, frame, currentMusic, menus, shops: SHOPS, settings, updateSettings, stop: () => (stopped = true), start: () => ((stopped = false), requestAnimationFrame(loop)) } });
requestAnimationFrame(loop);
void start();
