/** The running game: the current save state and settings, shared by all scenes. */
import { canFullScreen, fullScreen, toggleFullScreen } from './fullscreen';
import { setMusicOn, setSoundOn, setVolumes } from './audio';
import type { Battle } from './battle';
import { MAPS } from '../data/maps';
import { footing } from '../world/ground';
import { alone, type AutoMode } from './orders';
import { latestSave, loadSettings, loadGame, MANUAL_SLOTS, newGame, readSave, saveInfo, saveSettings, type GameState, type SaveInfo, type Settings } from './state';

let state: GameState = newGame();
let cfg: Settings = loadSettings();

export const game = () => state;
export function setGame(s: GameState) {
  // a map may have been redrawn since the party was saved on it
  for (const p of [s.sailing ? undefined : s, s.away]) if (p && MAPS[p.map]) Object.assign(p, footing(MAPS[p.map], p.x, p.y, s.flags));
  state = s;
  before = null;
  kept = false;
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
  setVolumes(cfg.musicVol ?? 1, cfg.soundVol ?? 1);
  setMusicOn(cfg.music);
  setSoundOn(cfg.sound);
}

// ------------------------------------------------------------------ settings as the menus of both looks show them

const VOLS = [1, 0.75, 0.5, 0.25];
const volume = (on: boolean, v = 1) => (on ? `${Math.round(v * 100)}%` : 'Off');
/** One step quieter; from the quietest to off, and from off to full. */
const quieter = (on: boolean, v = 1): [boolean, number] => (!on ? [true, 1] : v <= VOLS[VOLS.length - 1] ? [false, 1] : [true, VOLS.find((x) => x < v) ?? 1]);
const SPEEDS = [1, 1.5, 2];

export interface SettingRow {
  label: string;
  sub: string;
  right: string;
  next: () => Partial<Settings>;
}

/** The rows that mean the same in every look, each with what a tap on it changes. */
export function settingRows(): SettingRow[] {
  const c = cfg;
  const speed = c.battleSpeed ?? 1;
  return [
    { label: 'Music', sub: 'How loud the music is', right: volume(c.music, c.musicVol), next: () => { const [music, musicVol] = quieter(c.music, c.musicVol); return { music, musicVol }; } },
    { label: 'Sound', sub: 'How loud everything else is', right: volume(c.sound, c.soundVol), next: () => { const [sound, soundVol] = quieter(c.sound, c.soundVol); return { sound, soundVol }; } },
    { label: 'Text speed', sub: 'How fast people talk', right: ['Slow', 'Normal', 'Fast', 'Instant'][c.textSpeed], next: () => ({ textSpeed: (c.textSpeed + 1) % 4 }) },
    { label: 'Battle speed', sub: 'How fast blows and spells play out', right: speed === 1 ? 'Normal' : speed < 2 ? 'Fast' : 'Fastest', next: () => ({ battleSpeed: SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] }) },
    { label: 'Keep Auto on', sub: 'Into the next fight, but never a boss', right: c.keepAuto ? 'On' : 'Off', next: () => ({ keepAuto: !c.keepAuto }) },
    { label: 'Screen shake', sub: 'Off also softens the flashes', right: c.calm ? 'Off' : 'On', next: () => ({ calm: !c.calm }) },
    { label: 'Party bar', sub: 'The party strip while exploring', right: c.partyBar ? 'On' : 'Off', next: () => ({ partyBar: !c.partyBar }) },
    { label: 'Minimap', sub: 'The map in the corner; tap it to enlarge', right: c.minimap !== false ? 'On' : 'Off', next: () => ({ minimap: c.minimap === false }) },
    // not a setting that is kept: a browser only goes full screen when asked to on the spot
    ...(canFullScreen() ? [{ label: 'Full screen', sub: 'Esc or F11 leaves it again', right: fullScreen() ? 'On' : 'Off', next: () => (toggleFullScreen(), {}) }] : []),
  ];
}

/** Auto or All out as it was running when the last fight ended, for the setting that keeps it on. */
let kept: false | AutoMode = false;
export const keepAuto = (mode: false | AutoMode) => void (kept = mode);
/** What a fight starts with: nothing unless the setting is on, and never against a boss, where there is no way out, or for one hero alone who is badly hurt. */
export const autoKept = (b: Battle) => (cfg.keepAuto && !b.boss && b.canRun && !alone(b)?.low ? kept : false);
