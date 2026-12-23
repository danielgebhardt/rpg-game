/** The front door: DS.tick, DS.req and DS.reply (see ../README.md). */
import { inBrowser } from './env';
import { advance, clock, drain, emit, reply, reset } from './channel';
import { chapterList, startChapter } from './chapters';
import { allLooks } from './looks';
import { menuReq } from './menus';
import { shopReq } from './shops';
import { S } from './session';
import { hooks, World } from './world';
import { terrain } from './terrain';
import { MAPS, type Dir } from '../../../../src/data/maps';
import { TROOPS } from '../../../../src/data/enemies';
import { currentMusic, pauseAudioWhenHidden, playMusic, sfx, unlockAudio } from '../../../../src/game/audio';
import { applySettings, game, setGame } from '../../../../src/game/session';
import { hasFlag, heroStats, latestSave, loadGame, newGame, saveInfo, setFlag, type SaveInfo, type Slot } from '../../../../src/game/state';
import { xpToNext } from '../../../../src/data/classes';
import { cellAt } from '../../../../src/world/legend';

type Args = Record<string, any>;

const info = (i: SaveInfo | null) => (i ? { ...i, place: MAPS[i.map]?.name ?? '', time: `${Math.floor(i.playtime / 3600)}:${String(Math.floor((i.playtime % 3600) / 60)).padStart(2, '0')}` } : null);

function clear() {
  S.world?.kill();
  S.world = null;
  S.fight = null;
  S.menu = false;
  S.busy = false;
  reset();
}
function load(slot?: Slot) {
  const st = loadGame(slot ?? latestSave()?.slot ?? 'manual');
  if (!st || !MAPS[st.map]) return false;
  clear();
  setGame(st);
  sfx('confirm');
  new World();
  return true;
}
hooks.load = () => load('manual');

/** Somewhere to stand on a map: where a door from elsewhere lands, or the first open tile. */
function spot(map: string) {
  for (const m of Object.values(MAPS)) {
    const w = m.warps.find((v) => v.to === map) ?? (m.exit?.to === map ? m.exit : undefined);
    if (w) return { x: w.tx, y: w.ty };
  }
  const m = MAPS[map];
  const flags = new Set(game().flags);
  for (let y = 0; y < m.rows.length; y++) for (let x = 0; x < m.rows[0].length; x++) if (!cellAt(m, x, y, flags).solid) return { x, y };
  return { x: 0, y: 0 };
}

const world = () => {
  if (!S.world) throw new Error('no game is running');
  return S.world;
};
const fight = () => {
  if (!S.fight) throw new Error('no battle is on');
  return S.fight;
};
const nulls = (acts: unknown[]) => acts.map((a) => a ?? null);

const REQ: Record<string, (a: Args) => unknown> = {
  title: () => {
    clear();
    applySettings();
    playMusic('title');
    return { save: info(latestSave()), manual: info(saveInfo('manual')), auto: info(saveInfo('auto')), chapters: chapterList() };
  },
  new: () => {
    clear();
    setGame(newGame());
    new World({ intro: true });
    return true;
  },
  continue: (a) => load(a.slot),
  chapter: (a) => {
    clear();
    const then = startChapter(Number(a.n));
    new World({ then });
    return true;
  },

  tap: (a) => world().tap(Math.floor(a.x), Math.floor(a.y)),
  hold: (a) => (world().setHold(a.dir ?? null), true),
  act: () => world().act(),
  menu: () => {
    if (!world().settle()) return false;
    S.menu = true;
    sfx('confirm');
    return true;
  },
  menuClose: () => {
    S.menu = false;
    S.world?.refreshParty();
    return true;
  },

  'b.view': () => fight().view(),
  'b.menu': (a) => fight().menu(a.hero),
  'b.partner': (a) => fight().partner(a.hero, a.skill),
  'b.round': (a) => fight().round(a.actions),
  'b.auto': () => nulls(fight().auto()),
  'b.allout': () => nulls(fight().allout()),
  'b.repeat': (a) => nulls(fight().repeat(a.actions)),
  'b.finish': () => fight().finish(),

  'audio.unlock': () => (unlockAudio(), true),
  sfx: (a) => (sfx(a.name), true),
  music: (a) => (playMusic(a.name ?? null), true),
  noEnc: (a) => (S.noEnc = a.on !== false),

  // for tests and for looking around
  state: () => ({ st: game(), map: S.world?.map.id ?? null, busy: S.world?.busy ?? true, moving: S.world?.moving ?? false, walking: !!S.world?.path.length, music: currentMusic(), clock: clock() }),
  looks: () => allLooks(),
  troops: () => Object.keys(TROOPS),
  maps: () => Object.keys(MAPS),
  'debug.warp': (a) => {
    if (!MAPS[a.map]) throw new Error(`no map ${a.map}`);
    const at = a.x === undefined ? spot(a.map) : { x: a.x, y: a.y };
    void world().warp(a.map, at.x, at.y, (a.dir ?? 'down') as Dir, a.then);
    return true;
  },
  /** puts somebody on a tile, to stand in the way (tests) */
  'debug.npc': (a) => { const n = world().npcs.find((v) => v.def.id === a.id); if (n) { n.x = a.x; n.y = a.y; emit({ t: 'npcs', npcs: world().npcViews() }); } return !!n; },
  'debug.battle': (a) => (void world().fight(a.troop, a), true),
  'debug.script': (a) => (void world().runScript(a.id), true),
  'debug.talk': (a) => {
    const n = world().npcs.find((x) => x.def.id === a.id);
    if (!n) throw new Error(`no npc ${a.id}`);
    void world().runScript(n.def.talk, n);
    return true;
  },
  'debug.flag': (a) => (setFlag(game(), a.flag), world().refresh(), hasFlag(game(), a.flag)),
  'debug.gold': (a) => ((game().gold = Math.max(0, Math.floor(Number(a.gold) || 0))), S.world?.syncHud(), game().gold),
  'debug.level': (a) => {
    for (const h of game().party) {
      h.level = Math.max(1, Math.min(40, Number(a.level)));
      h.xp = Math.min(h.xp, xpToNext(h.level) - 1);
      const s = heroStats(h);
      h.hp = s.hp;
      h.mp = s.mp;
    }
    S.world?.refreshParty();
    return true;
  },
};

if (inBrowser) pauseAudioWhenHidden();

const errText = (e: unknown) => String((e as Error)?.message ?? e);

export const DS = {
  tick(ms: number): string {
    try {
      const dt = Math.max(0, Math.min(Number(ms) || 0, 60000));
      if (S.world) game().playtime += dt / 1000;
      advance(dt);
      S.world?.update();
      const busy = !!S.world && S.world.busy;
      if (S.world && busy !== S.busy) {
        S.busy = busy;
        emit({ t: 'busy', on: busy });
      }
    } catch (e) {
      emit({ t: 'error', text: (e as Error)?.stack ?? errText(e) });
    }
    const out = drain();
    return out.length ? JSON.stringify(out) : '';
  },
  req(method: string, argsJson?: string): string {
    try {
      const a: Args = argsJson ? (JSON.parse(argsJson) ?? {}) : {};
      const f = REQ[method];
      const r = f ? f(a) : method.startsWith('m.') ? menuReq(method.slice(2), a) : method.startsWith('s.') ? shopReq(method.slice(2), a) : { error: `unknown request ${method}` };
      return JSON.stringify(r ?? null);
    } catch (e) {
      return JSON.stringify({ error: errText(e) });
    }
  },
  /** The paper ground of a MapView: returns {props, water, ...} as JSON and leaves the triangle buffers in DS.buf. */
  terrain(mapJson: string): string {
    const { pos, nor, col, ...rest } = terrain(JSON.parse(mapJson));
    this.buf = { pos, nor, col };
    return JSON.stringify(rest);
  },
  buf: null as null | { pos: ArrayBuffer; nor: ArrayBuffer; col: ArrayBuffer },
  reply(id: number, valueJson?: string): boolean {
    let v: unknown = null;
    try {
      if (valueJson) v = JSON.parse(valueJson);
    } catch {
      /* not JSON: treat as null */
    }
    return reply(Number(id), v);
  },
};
(globalThis as unknown as { DS: typeof DS }).DS = DS;
