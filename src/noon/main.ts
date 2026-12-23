/**
 * Dawnshard II: The Long Noon. Its own page for now (experiments/long-noon/), so the first game is untouched.
 * It borrows the first game's engine, UI, audio and boot textures, and keeps its own rules, data and saves.
 */
import Phaser from 'phaser';
import { pauseAudioWhenHidden } from '../game/audio';
import { BootScene } from '../game/scenes/BootScene';
import { DialScene } from './scenes/DialScene';
import { PickScene } from './scenes/PickScene';
import { RoamScene } from './scenes/RoamScene';
import { TrialScene } from './scenes/TrialScene';
import { noon, setNoon } from './session';
import './songs';

/** Whole device pixels per game pixel, as in the first game (src/main.ts). */
function metrics() {
  const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 4);
  const devW = window.innerWidth * dpr;
  const devH = window.innerHeight * dpr;
  const S = Math.max(1, Math.floor(Math.min(devW / 216, devH / 320)));
  return { dpr, S, w: Math.ceil(devW / S), h: Math.ceil(devH / S) };
}

const hooks: Record<string, unknown> = {};
(window as unknown as { __rpg: Record<string, unknown> }).__rpg = hooks;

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
  banner: false,
  scene: [BootScene, PickScene, TrialScene, RoamScene, DialScene],
  callbacks: { preBoot: (g) => g.registry.set('pxPerCss', m.dpr / m.S) },
});
hooks.game = game;
// test hooks: the running save, and a way to put another in its place
hooks.noon = noon;
hooks.setNoon = setNoon;
let pending = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(pending);
  pending = requestAnimationFrame(() => {
    const n = metrics();
    game.registry.set('pxPerCss', n.dpr / n.S);
    game.scale.resize(n.w, n.h);
    game.scale.setZoom(n.S / n.dpr);
  });
});
pauseAudioWhenHidden();
