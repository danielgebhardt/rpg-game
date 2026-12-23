import { CHAPTERS, chapterStart } from './chapters';
import { CreditsView } from './credits';
import '@fontsource/cinzel/latin-700.css';
import { pauseAudioWhenHidden, playMusic, setMusicOn, setSoundOn } from '../core/game/audio';
import { applySettings, game, setGame } from '../core/game/session';
import { healAll, latestSave, loadGame, newGame, newHero } from '../core/game/state';
import { PX } from './gfx/air';
import { Stage } from './gfx/stage';
import { World } from './world';
import { BattleView } from './battle';
import { TitleView } from './title';
import { titleMenu } from './ui/titleui';
import { UI } from './ui/ui';
import { warmed, warmMap } from './warm';

const PROLOGUE = ['For three hundred years the Dawnshard, a crystal of living light,', 'kept the Long Night out of the land of Aldmere.', '', 'Then, one quiet autumn night, the sky split open...'];

const stage = new Stage(document.getElementById('game')!);
const ui = new UI();
const title = new TitleView(stage);
const battle = new BattleView(stage, ui);
const credits = new CreditsView(stage, ui);
const world: World = new World(stage, ui, (r) => battle.fight(r), () => void over(), () => void ending());

async function start() {
  title.open();
  const last = latestSave();
  warmMap((last && loadGame(last.slot)) || newGame());
  void ui.fade(false, 900);
  const c = await titleMenu(ui, 'HD-2D experiment');
  await ui.fade(true, 500);
  title.close();
  if (c.kind === 'load') {
    const st = loadGame(c.slot);
    if (st) {
      setGame(st);
      return world.enter();
    }
  }
  if (c.kind === 'chapter' && c.n > 1) {
    const s = chapterStart(c.n);
    setGame(s.st);
    return world.enter({ then: s.then });
  }
  setGame(newGame());
  await ui.prologue(PROLOGUE);
  await world.enter({ intro: true });
}

/** The party has fallen: the screen is already dark. */
async function over() {
  world.leaveStage();
  await ui.gameOver();
  void start();
}

/** The story is over: the credits, and then the game goes on where it was. */
async function ending() {
  world.leaveStage();
  await credits.play(game());
  await world.enter();
}

let last = 0;
let stopped = false;
function frame(dt: number) {
  PX.value = stage.renderer.domElement.height / (2 * Math.tan((stage.camera.fov * Math.PI) / 360));
  if (world.active) world.update(dt);
  if (battle.on) battle.update(dt);
  if (title.on) title.update(dt);
  if (credits.on) credits.update(dt);
  stage.render(dt);
}
function loop(t: number) {
  if (stopped) return;
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
  last = t;
  frame(dt);
}
applySettings();
pauseAudioWhenHidden();
/** Hooks for the browser checks. */
Object.assign(window, { __hd: { warmed, stage, ui, world, battle, title, credits, game, setGame, newGame, chapterStart, chapters: CHAPTERS.length, newHero, healAll, loadGame, frame, playMusic, setMusicOn, setSoundOn, stop: () => (stopped = true), start: () => ((stopped = false), requestAnimationFrame(loop)) } });
requestAnimationFrame(loop);
void start();
