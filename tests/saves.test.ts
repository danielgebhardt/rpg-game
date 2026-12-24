import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { chapterStart } from '../experiments/hd2d/src/chapters';
import { MAPS } from '../src/data/maps';
import { SCRIPTS } from '../src/game/scripts';
import { game, remember, setGame, tick, waysBack } from '../src/game/session';
import { allSaves, autoAlone, autosave, autosaveNews, heroStats, homeSlot, keepAutosave, loadGame, newGame, readSave, saveGame, savesToOffer, slotBroken, wouldLose, type GameState } from '../src/game/state';
import { packSave, unpackSave } from '../src/game/transfer';

let store: Map<string, string>;
let full = false;
beforeEach(() => {
  store = new Map();
  full = false;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (full) throw new Error('full');
      store.set(k, v);
    },
    removeItem: (k: string) => store.delete(k),
  };
});
const put = (key: string, st: object) => store.set(key, JSON.stringify(st));

describe('slots', () => {
  it('keeps the old keys, and saves a game to the slot it is in', () => {
    const st = newGame();
    expect(homeSlot(st)).toBe('manual');
    expect(saveGame(st) && store.has('dawnshard.save.v1')).toBe(true);
    const other = newGame();
    expect(homeSlot(other)).toBe('manual2');
    saveGame(other);
    expect([st.slot, other.slot]).toEqual(['manual', 'manual2']);
    expect(loadGame('manual2')!.slot).toBe('manual2');
  });
  it('a save from before there were slots goes on in the first', () => {
    put('dawnshard.save.v1', newGame());
    expect(homeSlot(loadGame('manual')!)).toBe('manual');
    put('dawnshard.autosave.v1', newGame());
    expect(homeSlot(loadGame('auto')!)).toBe('manual');
    // but a new game started beside it doesn't
    autosave(newGame());
    expect(homeSlot(loadGame('auto')!)).toBe('manual2');
  });
  it('offers the newest first, and an autosave only when it adds something', () => {
    const st = newGame();
    put('dawnshard.save.v1', { ...st, savedAt: 5 });
    put('dawnshard.save2.v1', { ...st, savedAt: 9 });
    put('dawnshard.autosave.v1', { ...st, savedAt: 2 });
    expect(allSaves().map((s) => s.slot)).toEqual(['manual2', 'manual', 'auto']);
    expect(savesToOffer().map((s) => s.slot)).toEqual(['manual2', 'manual']);
    put('dawnshard.autosave.v1', { ...st, savedAt: 7 });
    expect(savesToOffer()).toHaveLength(3);
  });
  it('asks before a save is lost', () => {
    const st = newGame();
    saveGame(st);
    st.playtime = 10;
    st.flags.push('met_elder');
    expect(wouldLose('manual', st)).toBe(false);
    expect(wouldLose('manual', newGame())).toBe(true); // another game, however short
    // a puzzle that takes its mark back doesn't make it another game
    saveGame(st);
    st.flags = [];
    expect(wouldLose('manual', st)).toBe(false);
  });
  it('a game begun while every slot is full belongs to none of them', () => {
    for (const k of ['save', 'save2', 'save3']) put(`dawnshard.${k}.v1`, newGame());
    const st = newGame();
    autosave(st);
    st.playtime = 99;
    expect(loadGame('auto')!.slot).toBeUndefined();
    expect(wouldLose('manual', st)).toBe(true);
  });
  it('knows when the autosave is the only copy of a game', () => {
    const st = newGame();
    expect(autoAlone()).toBe(false);
    autosave(st);
    expect(autoAlone()).toBe(true);
    saveGame(st);
    expect(autoAlone()).toBe(false);
    // walking on is nothing to lose, an item is
    Object.assign(st, { x: 5, playtime: 60 });
    autosave(st);
    expect(autoAlone()).toBe(false);
    st.gold++;
    autosave(st);
    expect(autoAlone()).toBe(true);
    // another game saved since doesn't hide it, nor the same one brought back from an earlier day
    put('dawnshard.save2.v1', { ...newGame(), born: 5, savedAt: Date.now() + 9 });
    put('dawnshard.save3.v1', { ...newGame(), born: st.born, savedAt: Date.now() + 9 });
    expect([autoAlone(), savesToOffer().some((i) => i.slot === 'auto')]).toEqual([true, true]);
    expect(keepAutosave('manual2')).toBe(true);
    expect([autoAlone(), loadGame('manual2')!.gold, loadGame('manual2')!.savedAt]).toEqual([false, st.gold, loadGame('auto')!.savedAt]);
    // offered as long as it is newer than a slot of the player's
    put('dawnshard.save.v1', { ...loadGame('manual')!, savedAt: 1 });
    expect(savesToOffer().some((i) => i.slot === 'auto')).toBe(true);
  });
  it('autosaves only news, and says when that fails', () => {
    const st = newGame();
    expect(autosave(st)).toBe(true);
    const was = store.get('dawnshard.autosave.v1');
    st.playtime += 60;
    st.steps += 9;
    expect(autosaveNews(st)).toBe(true);
    expect(store.get('dawnshard.autosave.v1')).toBe(was);
    st.gold += 1;
    full = true;
    expect(autosaveNews(st)).toBe(false);
    full = false;
    expect(autosaveNews(st) && loadGame('auto')!.gold === st.gold).toBe(true);
  });
});

describe('damaged saves', () => {
  it('never load, and are told apart from an empty slot', () => {
    const good = newGame();
    for (const bad of ['{', 'null', '{}', JSON.stringify({ ...good, party: [] }), JSON.stringify({ ...good, party: [{ id: 'nobody' }] }), JSON.stringify({ ...good, flags: null }), JSON.stringify({ ...good, inv: undefined })]) {
      store.set('dawnshard.save.v1', bad);
      expect([loadGame('manual'), slotBroken('manual'), slotBroken('manual2')], bad).toEqual([null, true, false]);
    }
  });
  it('are kept aside before anything is written over them', () => {
    store.set('dawnshard.autosave.v1', '{"half');
    autosave(newGame());
    expect([store.get('dawnshard.damaged-auto.v1'), slotBroken('auto')]).toEqual(['{"half', false]);
  });
  it('numbers that are none, and things that don\'t exist, are put right', () => {
    const st = chapterStart(6).st as GameState;
    const bad = { ...st, gold: null, playtime: 'x', inv: { ...st.inv, gizmo: 3, herb: null }, party: st.party.map((h) => ({ ...h, hp: null, mp: 1e9, xp: null, equip: { ...h.equip, weapon: 'gizmo' } })) };
    const back = readSave(JSON.stringify(bad))!;
    expect([back.gold, back.playtime, back.inv.gizmo, back.inv.herb]).toEqual([0, 0, undefined, undefined]);
    for (const h of back.party) {
      const top = heroStats(h);
      expect([h.hp, h.mp, h.xp, h.equip.weapon]).toEqual([top.hp, top.mp, 0, undefined]);
    }
    expect(readSave(JSON.stringify({ ...st, party: st.party.map((h) => ({ ...h, hp: 0 })) }))!.party[0].hp).toBe(1);
  });
  it('a sound save comes back as it was', () => {
    for (let n = 1; n <= 10; n++) {
      const st = JSON.parse(JSON.stringify(readSave(JSON.stringify(chapterStart(n).st))));
      expect(readSave(JSON.stringify(st)), `chapter ${n}`).toEqual(st);
      expect(st.party, `chapter ${n}`).toEqual(JSON.parse(JSON.stringify(chapterStart(n).st.party)));
    }
  });
  it('a place that is gone becomes home', () => {
    const st = readSave(JSON.stringify({ ...newGame(), map: 'atlantis', sailing: true }))!;
    expect([st.map, st.sailing]).toEqual(['kael_house', false]);
    expect(MAPS[st.map].rows[st.y][st.x]).toBeTruthy();
  });
});

describe('scenes that were cut off', () => {
  const cut = (n: number, add: string[], drop: string[]): GameState => {
    const st = chapterStart(n).st;
    st.flags = [...st.flags.filter((f) => !drop.includes(f)), ...add];
    st.map = 'brindle';
    return readSave(JSON.stringify(st))!;
  };
  it('a save stuck behind a chapter\'s closing scene goes back to it', () => {
    expect(cut(4, ['chapter4_done'], ['ch4_woke', 'ch5_start'])).toMatchObject({ then: 'innWake', map: 'greyfen_inn' });
    expect(cut(6, ['reunited'], ['chapter6_done'])).toMatchObject({ then: 'ch6Reunion', map: 'lantern_hall' });
    expect(cut(9, ['beat_morvane', 'morvane_home'], ['chapter9_done'])).toMatchObject({ then: 'ch9End', map: 'lastlight' });
  });
  it('leaves every other save where it is', () => {
    for (let n = 2; n <= 10; n++) {
      const s = chapterStart(n);
      const st: GameState = { ...s.st, then: s.then };
      const back = readSave(JSON.stringify(st))!;
      expect([back.map, back.x, back.y, back.then], `chapter ${n}`).toEqual([st.map, st.x, st.y, st.then]);
    }
  });
  it('gives the bell\'s chime to those who missed it, once', () => {
    expect(cut(9, ['cm_bell'], []).inv.candlemerechime).toBe(1);
    const st = chapterStart(9).st;
    st.flags.push('cm_bell');
    st.party[0].equip.accessory = 'candlemerechime';
    expect(readSave(JSON.stringify(st))!.inv.candlemerechime).toBeUndefined();
  });
  it('every scene a warp hands over to exists, so that a save can name it', () => {
    const dir = join(import.meta.dirname, '../src/game');
    const names = readdirSync(dir).filter((f) => /^scripts\d*\.ts$/.test(f)).flatMap((f) => [...readFileSync(join(dir, f), 'utf8').matchAll(/c\.warp\([^;\n]*, '(\w+)'\);/g)].map((m) => m[1]));
    const then = names.filter((n) => !['up', 'down', 'left', 'right'].includes(n));
    expect(then.length).toBeGreaterThan(5);
    for (const n of then) expect(SCRIPTS[n], n).toBeTypeOf('function');
  });
});

describe('after a defeat', () => {
  it('goes back to right before the fight, or to a save', () => {
    const st = newGame();
    saveGame(st);
    st.gold = 777;
    setGame(st);
    remember({ at: { x: st.x + 1, y: st.y } });
    st.gold = 0;
    st.party[0].hp = 0;
    const [again, save] = waysBack();
    expect(again.load()).toMatchObject({ gold: 777, x: st.x + 1 });
    expect(again.load()!.party[0].hp).toBeGreaterThan(0);
    expect([save.info!.slot, waysBack().length]).toEqual(['manual', 2]);
    setGame(again.load()!);
    expect(waysBack().map((w) => w.kind)).toEqual(['save']);
  });
  it('shows the player\'s own save beside a newer autosave', () => {
    const st = newGame();
    put('dawnshard.save.v1', { ...st, savedAt: 1 });
    put('dawnshard.autosave.v1', { ...st, savedAt: 2 });
    setGame(newGame());
    expect(waysBack().map((w) => w.info?.slot)).toEqual(['auto', 'manual']);
  });
});

describe('carrying a game over', () => {
  it('survives the trip, line breaks and a greeting around it', async () => {
    const st = chapterStart(9).st;
    const text = await packSave(st);
    expect(text.length).toBeLessThan(8000);
    const sent = `My save: ${text.replace(/(.{60})/g, '$1\n')} see you`;
    expect(await unpackSave(sent)).toEqual(readSave(JSON.stringify(st)));
  });
  it('refuses anything else, and a text that was cut short', async () => {
    const text = await packSave(newGame());
    for (const bad of ['', 'hello', 'DAWN1.abc~', text.slice(0, -1), text.slice(0, 50) + '~', text.replace(/.{9}~/, '~')]) expect(await unpackSave(bad), bad.slice(0, 20)).toBeNull();
  });
});

it('time in the background is not play time', () => {
  setGame(newGame());
  tick(16);
  tick(3_600_000);
  tick(-5);
  expect(game().playtime).toBeCloseTo(0.266, 5);
});

it('no two chests share an id, except in the two Brindles', () => {
  const seen = new Map<string, string>();
  for (const m of Object.values(MAPS)) for (const c of m.chests) {
    const was = seen.get(c.id);
    if (was && !(was.startsWith('brindle') && m.id.startsWith('brindle'))) throw new Error(`${c.id}: ${was} and ${m.id}`);
    seen.set(c.id, m.id);
  }
});
