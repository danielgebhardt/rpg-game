import { healAll, newHero } from './game/state';
import Phaser from 'phaser';
import { handleBack } from './back';
import { SCRIPTS } from './game/scripts';
import { paceGame } from './engine/framepace';
import { pauseAudioWhenHidden } from './game/audio';
import { BattleScene } from './game/scenes/BattleScene';
import { BootScene } from './game/scenes/BootScene';
import { CreditsScene } from './game/scenes/CreditsScene';
import { GameOverScene } from './game/scenes/GameOverScene';
import { PickScene } from './game/scenes/PickScene';
import { settings, updateSettings } from './game/session';
import { TitleScene } from './game/scenes/TitleScene';
import { WorldScene } from './game/scenes/WorldScene';
import type { UI } from './ui/ui';

/**
 * Pixel-perfect scaling: the game draws at a low "logical" resolution (about 270 px wide on a
 * phone) and the canvas is enlarged by a whole number of device pixels per game pixel.
 */
function metrics() {
  const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 4);
  const devW = window.innerWidth * dpr;
  const devH = window.innerHeight * dpr;
  const S = Math.max(1, Math.floor(Math.min(devW / 216, devH / 320)));
  return { dpr, S, w: Math.ceil(devW / S), h: Math.ceil(devH / S) };
}

(window as unknown as { __rpg: Record<string, unknown> }).__rpg = {};

/** Settings > Screen shake Off: every scene's camera stays still, and flashes are faint. */
const camera = Phaser.Cameras.Scene2D.Camera.prototype;
const { shake, flash } = camera;
camera.shake = function (...a) {
  return settings().calm ? this : shake.apply(this, a);
};
camera.flash = function (ms, r = 255, g = 255, b = 255, ...rest) {
  const k = settings().calm ? 0.25 : 1;
  return flash.call(this, ms, r * k, g * k, b * k, ...rest);
};

function boot() {
  const m = metrics();
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    width: m.w,
    height: m.h,
    backgroundColor: '#000000',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.NONE, zoom: m.S / m.dpr },
    input: { activePointers: 2 },
    banner: false,
    scene: [BootScene, PickScene, TitleScene, WorldScene, BattleScene, GameOverScene, CreditsScene],
    callbacks: {
      preBoot: (g) => {
        g.registry.set('pxPerCss', m.dpr / m.S);
        (window as unknown as { __rpg: Record<string, unknown> }).__rpg.pace = paceGame(g);
      },
    },
  });
  // the phone's Back button stays in a game that is being played
  const on = (k: string) => game.scene.isActive(k);
  handleBack(() => on('world') || on('battle') || on('gameover') || on('credits') || on('noonroam') || on('noondial'));
  // Settings > Battle speed (the first game's battles)
  game.events.once('ready', () => {
    const battle = game.scene.getScene('battle');
    battle.events.on('create', () => (battle.tweens.timeScale = battle.time.timeScale = settings().battleSpeed ?? 1));
  });
  // A window that is open was laid out for the shape the screen had, and can't be laid out again under somebody's finger. So the
  // picture keeps that shape, made to fit, until the last window has closed. Battles and titles draw themselves again instead.
  let held = false;
  const holds = () => game.scene.getScenes(true).some((s) => (s as { ui?: UI }).ui?.holdsShape);
  const reshape = () => {
    const n = metrics();
    held = holds();
    const { width, height } = game.scale.gameSize;
    const fit = Math.min(n.S, (window.innerWidth * n.dpr) / width, (window.innerHeight * n.dpr) / height);
    const S = held ? fit : n.S;
    game.registry.set('pxPerCss', n.dpr / S);
    if (!held) game.scale.resize(n.w, n.h);
    game.scale.setZoom(S / n.dpr);
    game.canvas.style.marginLeft = held ? `${Math.max(0, Math.floor((window.innerWidth - (width * S) / n.dpr) / 2))}px` : '';
    game.scale.updateBounds();
  };
  game.events.on('poststep', () => held && !holds() && reshape());
  let pending = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(reshape);
  });
  (window as unknown as { __rpg: Record<string, unknown> }).__rpg.game = game;
  // test hook: lets the browser checks build a party at a given level
  (window as unknown as { __rpg: Record<string, unknown> }).__rpg.newHero = newHero;
  (window as unknown as { __rpg: Record<string, unknown> }).__rpg.healAll = healAll;
  (window as unknown as { __rpg: Record<string, unknown> }).__rpg.scripts = SCRIPTS;
  (window as unknown as { __rpg: Record<string, unknown> }).__rpg.updateSettings = updateSettings;
}

/** Offline cache for the installed web app (sw.js is generated at build time). */
function initWebApp() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
  navigator.storage?.persist?.().catch(() => {});
}

initWebApp();
pauseAudioWhenHidden();
boot();
