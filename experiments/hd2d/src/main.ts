import { CHAPTERS, chapterStart } from './chapters';
import { CreditsView } from './credits';
import '@fontsource/cinzel/latin-700.css';
import { pauseAudioWhenHidden, playMusic, setMusicOn, setSoundOn } from '../core/game/audio';
import { SCRIPTS } from '../core/game/scripts';
import { handleBack } from '../core/back';
import { applySettings, game, setGame, settings, tick, updateSettings, waysBack } from '../core/game/session';
import { healAll, latestSave, loadGame, newGame, newHero, setVisiting } from '../core/game/state';
import { lookUrl, setLook, takeResume } from '../core/look';
import { PX } from './gfx/air';
import { Stage } from './gfx/stage';
import { World } from './world';
import { BattleView } from './battle';
import { TitleView } from './title';
import { rowOf, takeBack } from '../core/ui/saveflow';
import { saveRow, saveWindows } from './ui/saves';
import { titleMenu } from './ui/titleui';
import { UI } from './ui/ui';
import { warmed, warmMap } from './warm';

const PROLOGUE = ['For three hundred years the Dawnshard, a crystal of living light,', 'kept the Long Night out of the land of Aldmere.', '', 'Then, one quiet autumn night, the sky split open...'];

declare const __APP_VERSION__: string;

/** No 3D graphics here: back to the look that draws anywhere, rather than a black page every time. */
function makeStage() {
  try {
    return new Stage(document.getElementById('game')!);
  } catch (e) {
    setLook('2d');
    location.replace(lookUrl(1, '2d'));
    throw e;
  }
}
const stage = makeStage();
const ui = new UI();
const title = new TitleView(stage);
const battle = new BattleView(stage, ui);
const credits = new CreditsView(stage, ui);
const world: World = new World(stage, ui, (r) => battle.fight(r), (broken) => void over(broken), () => void ending(), () => void toTitle());
/** in a game, from entering its first map until the title is back */
let playing = false;

async function start() {
  playing = false;
  setVisiting(false);
  // switched here from the 2D look in the middle of a game: straight back to where the party stood
  const at = takeResume() === 1 ? latestSave() : null;
  const back = at && loadGame(at.slot);
  if (back) {
    setGame(back);
    playing = true;
    return world.enter();
  }
  title.open();
  const last = latestSave();
  warmMap((last && loadGame(last.slot)) || newGame());
  void ui.fade(false, 900);
  const c = await titleMenu(ui, `v${__APP_VERSION__}`);
  await ui.fade(true, 500);
  title.close();
  playing = true;
  if (c.kind === 'load') {
    setGame(c.st);
    return world.enter();
  }
  if (c.kind === 'chapter' && c.n > 1) {
    const s = chapterStart(c.n);
    setVisiting(true);
    setGame(s.st);
    return world.enter({ then: s.then });
  }
  setGame(newGame());
  await ui.prologue(PROLOGUE);
  await world.enter({ intro: true });
}

/** The party has fallen: the screen is already dark. */
async function over(broken = false) {
  world.leaveStage();
  ui.closeAll();
  const ways = waysBack();
  const r = await ui.gameOver([...ways.map((w) => (w.info ? saveRow(rowOf(w.info)) : { label: 'Try again' })), { label: 'Title screen' }], broken);
  if (!ways[r]) return start();
  const st = await takeBack(saveWindows(ui), ways[r]);
  if (!st) return over(broken);
  if (ways[r].kind === 'save') setVisiting(false);
  setGame(st);
  await world.enter();
}

async function toTitle() {
  await ui.fade(true, 300);
  world.leaveStage();
  await start();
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
  stage.saver = !!settings().saver;
  stage.calm = !!settings().calm;
  PX.value = stage.renderer.domElement.height / (2 * Math.tan((stage.camera.fov * Math.PI) / 360));
  if (world.active) world.update(dt);
  if (battle.on) battle.update(dt * (settings().battleSpeed ?? 1));
  if (title.on) title.update(dt);
  if (credits.on) credits.update(dt);
  stage.render(dt);
}
function loop(t: number) {
  if (stopped) return;
  requestAnimationFrame(loop);
  if (!stage.due(t, credits.on || (world.active && world.anim.busy) || (battle.on && battle.anim.busy))) return;
  if (world.active || battle.on) tick(t - last);
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
  last = t;
  frame(dt);
}
applySettings();
handleBack(() => playing);
pauseAudioWhenHidden();
/** Hooks for the browser checks. */
Object.assign(window, { __hd: { scripts: SCRIPTS, settings, updateSettings, warmed, stage, ui, world, battle, title, credits, game, setGame, newGame, chapterStart, chapters: CHAPTERS.length, newHero, healAll, loadGame, frame, playMusic, setMusicOn, setSoundOn, stop: () => (stopped = true), start: () => ((stopped = false), requestAnimationFrame(loop)) } });
requestAnimationFrame(loop);
void start();
