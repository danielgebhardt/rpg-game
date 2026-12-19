/** The running game: the current save state and settings, shared by all scenes. */
import { setMusicOn, setSoundOn } from './audio';
import { loadSettings, newGame, saveSettings, type GameState, type Settings } from './state';

let state: GameState = newGame();
let cfg: Settings = loadSettings();

export const game = () => state;
export function setGame(s: GameState) {
  state = s;
}

export const settings = () => cfg;
export function updateSettings(p: Partial<Settings>) {
  cfg = { ...cfg, ...p };
  saveSettings(cfg);
  applySettings();
}
export function applySettings() {
  setMusicOn(cfg.music);
  setSoundOn(cfg.sound);
}
