/** The running game: the current save state and settings, shared by all scenes. */
import { setMusicOn, setSoundOn } from './audio';
import { latestSave, loadSettings, loadGame, MANUAL_SLOTS, newGame, readSave, saveInfo, saveSettings, type GameState, type SaveInfo, type Settings } from './state';

let state: GameState = newGame();
let cfg: Settings = loadSettings();

export const game = () => state;
export function setGame(s: GameState) {
  state = s;
  before = null;
}

/** Count time played. A longer gap than a slow frame means that the app was in the background: that isn't play. */
export function tick(ms: number) {
  state.playtime += Math.min(250, Math.max(0, ms)) / 1000;
}

/** The game as it was before the scene or battle being played now, for Try again after a defeat. */
let before: string | null = null;
/** `at`: where the party should stand then, when it must step onto the scene's tile again; `then`: a scene to start at once instead. */
export function remember(o: { at?: { x: number; y: number }; then?: string } = {}) {
  before = JSON.stringify({ ...state, ...o.at, then: o.then ?? state.then });
}

export interface WayBack { kind: 'retry' | 'save'; info?: SaveInfo; load: () => GameState | null }
/** What can be done after a defeat: right before the fight, the newest save, and the newest one the player made if that is another. */
export function waysBack(): WayBack[] {
  const out: WayBack[] = [];
  const raw = before;
  if (raw) out.push({ kind: 'retry', load: () => readSave(raw) });
  const last = latestSave();
  const own = MANUAL_SLOTS.map(saveInfo).filter((i) => i !== null).sort((a, b) => b.savedAt - a.savedAt)[0];
  for (const info of [last, last?.slot === 'auto' ? own : null]) if (info) out.push({ kind: 'save', info, load: () => loadGame(info.slot) });
  return out;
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
