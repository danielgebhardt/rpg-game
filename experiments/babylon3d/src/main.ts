/** Dawnshard in 3D: starts the engine, the title screen and the world. */
import { healAll, loadGame, newGame, newHero } from '@game/game/state';
import { pauseAudioWhenHidden, playMusic, unlockAudio } from '@game/game/audio';
import { applySettings, game, setGame } from '@game/game/session';
import { actors } from './actors';
import { advance, clock, onTick } from './clock';
import { camera, engine, focus, frame, loop, scene, setMood, startLoop, V } from './engine';
import './marks/ch23';
import './marks/ch456';
import './marks/ch789';
import { chapterScript, chapterStart } from './jump';
import { titleScreen } from './ui/title';
import { ui } from './ui/ui';
import { MAPS } from '@game/data/maps';
import { World } from './world';
import { Place } from './world/place';
import { hole } from './world/placemat';
import type { Actor } from './types';

const q = new URLSearchParams(location.search);
loop.manual = q.has('manual');
applySettings();
pauseAudioWhenHidden();
const world = new World();
const rpg = ((window as unknown as { __rpg: Record<string, unknown> }).__rpg ??= {});
Object.assign(rpg, { world, newHero, healAll, setGame, newGame, chapterStart });
Object.defineProperty(rpg, 'game', { get: game });
(window as unknown as Record<string, unknown>).__eng = { frame, advance, loop, clock, scene, engine, camera };
for (const ev of ['pointerdown', 'keydown'] as const) window.addEventListener(ev, () => unlockAudio(), { once: false, passive: true });

/** Behind the title: the heroes on Brindle's green at first light. */
async function backdrop(): Promise<() => void> {
  const place = new Place(MAPS.brindle, new Set(), false);
  const at: [string, number, number, number][] = [['tobin', 13.7, 15.6, 2.9], ['kael', 14.65, 16.1, 3.05], ['lyra', 15.6, 16, 3.3], ['vex', 16.5, 15.5, 3.45]];
  const [heroes] = await Promise.all([Promise.all(at.map(([id]) => actors.hero(id))), place.build()]);
  setMood({ ...place.style.mood, sun: 0xffd09a, sunPower: 2.3, sunDir: [0.8, -0.42, -0.35], sky: 0xb0b8f0, ground: 0x907860, fog: 0xf4cfae, fogNear: 14, fogFar: 60, dome: [0x3c64b8, 0xf4b890, 0xf8d8b8], clouds: 1, bloom: 0.4, vignette: 1.8 });
  heroes.forEach((a: Actor, i) => {
    a.root.position.set(at[i][1], 0, -at[i][2]);
    a.root.parent = place.root;
    a.turn(at[i][3]);
    void a.play('idle');
  });
  hole.r = 0;
  const off = onTick((_, now) => {
    const t = now / 1000;
    camera.fov = innerHeight > innerWidth ? 0.84 : 0.5;
    camera.position.set(15.1 + Math.sin(t * 0.09) * 0.9, 1.25, -21.6);
    camera.rotation.set(-0.02, -Math.sin(t * 0.09) * 0.14, 0);
    focus.copyFrom(V(15, 0, -14));
  });
  return () => {
    off();
    for (const a of heroes) a.dispose();
    place.dispose();
  };
}

let curtain = document.getElementById('loading');
const lift = () => {
  if (!curtain) return;
  curtain.classList.add('gone');
  setTimeout(() => curtain?.remove(), 600);
  curtain = null;
};

async function title() {
  world.stop();
  const clear = await backdrop();
  await Promise.race([scene.whenReadyAsync(), new Promise((r) => setTimeout(r, 6000))]);
  playMusic('title');
  void ui.fade(false, 500);
  lift();
  const pick = await titleScreen();
  await ui.fade(true, 400);
  clear();
  if (pick.kind === 'continue') setGame(loadGame(pick.slot) ?? newGame());
  else if (pick.kind === 'new') setGame(newGame());
  else setGame(chapterStart(pick.chapter));
  await world.start(pick.kind === 'new' || (pick.kind === 'jump' && pick.chapter === 1) ? { intro: true } : pick.kind === 'jump' ? { then: chapterScript(pick.chapter) } : {});
}

async function gameOver() {
  playMusic('gameover');
  setMood({ sun: 0x8090c0, sunPower: 0.4, sky: 0x203060, ground: 0x100818, ambient: 0.4, fog: 0x05060e, fogNear: 4, fogFar: 20 });
  await ui.fade(false, 300);
  const save = loadGame();
  const r = await ui.choose([{ label: 'Load last save', disabled: !save }, { label: 'Title screen' }], { title: 'The light fades...', cancel: false, start: save ? 0 : 1 });
  await ui.fade(true, 300);
  if (r === 0 && save) {
    setGame(save);
    await world.start();
  } else await title();
}
world.onGameOver = () => void gameOver();
world.onTitle = () => void title();

startLoop();
if (q.has('map')) {
  // for looking at one place: ?map=brindle&x=14&y=15&ch=1
  setGame(chapterStart(Number(q.get('ch') ?? 1)));
  (window as unknown as { __noEnc: boolean }).__noEnc = true;
  for (const f of (q.get('flags') ?? '').split(',').filter(Boolean)) game().flags.push(f);
  void ui.fade(true, 0).then(() => world.start({ map: q.get('map')!, x: Number(q.get('x') ?? 5), y: Number(q.get('y') ?? 5), dir: (q.get('dir') as 'up') ?? 'down' })).then(lift);
} else void title();
