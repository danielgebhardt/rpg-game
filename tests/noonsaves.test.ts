import { beforeEach, describe, expect, it } from 'vitest';
import { packSave, unpackSave } from '../src/game/transfer';
import { newGame as firstGame } from '../src/game/state';
import { playScene } from '../src/noon/playing';
import { heroStats, newGame, newHero, type NoonState } from '../src/noon/rules/state';
import { allSaves, autoAlone, autosave, autosaveNews, homeSlot, keepAutosave, latest, loadGame, readSave, saveGame, savesToOffer, slotBroken, wouldLose } from '../src/noon/save';
import { NOON_PARCEL } from '../src/noon/savemenu';
import { noon, remember, setNoon, tick, waysBack } from '../src/noon/session';
import type { Ctx } from '../src/noon/story/ctx';
import { SCRIPTS } from '../src/noon/story/scripts';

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
  };
});
const [ONE, TWO, AUTO] = ['dawnshard2.save.v1', 'dawnshard2.save2.v1', 'dawnshard2.autosave.v1'];
const put = (key: string, st: object) => store.set(key, JSON.stringify(st));

describe('slots', () => {
  it('a new game never takes the slot of an older one, whose save stays within reach', () => {
    put(ONE, { ...newGame(), playtime: 5000, savedAt: 1 });
    const st = newGame();
    autosave(st);
    expect(homeSlot(st)).toBe('manual2');
    expect(savesToOffer().map((s) => s.slot).sort()).toEqual(['auto', 'manual']);
    expect(loadGame('manual')!.playtime).toBe(5000);
  });
  it('saves from before there were slots belong to the first', () => {
    put(ONE, newGame());
    put(AUTO, newGame());
    expect([homeSlot(loadGame('manual')!), homeSlot(loadGame('auto')!)]).toEqual(['manual', 'manual']);
  });
  it('asks before a save is lost, and not for the same game going on', () => {
    const st = newGame();
    saveGame(st);
    st.playtime = 10;
    st.flags.push('started');
    expect(wouldLose('manual', st)).toBe(false);
    saveGame(st);
    st.playtime = 5;
    expect(wouldLose('manual', st)).toBe(true);
    const other = { ...newGame(), born: 1, playtime: 99 };
    expect(wouldLose('manual', other)).toBe(true);
    expect(wouldLose('manual3', other)).toBe(false);
  });
  it('offers the newest first, and an autosave only when it adds something', () => {
    put(ONE, { ...newGame(), savedAt: 5 });
    put(TWO, { ...newGame(), savedAt: 9 });
    put(AUTO, { ...newGame(), savedAt: 2 });
    expect(savesToOffer().map((s) => s.slot)).toEqual(['manual2', 'manual']);
    put(AUTO, { ...newGame(), savedAt: 7 });
    expect(savesToOffer()).toHaveLength(3);
  });
  it('an autosave that is the only copy of a game is told apart, kept in a slot, and never hidden', () => {
    const st = newGame();
    saveGame(st);
    expect(autoAlone()).toBe(false);
    st.gold++;
    autosave(st);
    put(TWO, { ...newGame(), born: 5, savedAt: Date.now() + 9 });
    put(ONE, { ...loadGame('manual')!, born: st.born, savedAt: 1 });
    expect([autoAlone(), savesToOffer().some((s) => s.slot === 'auto')]).toEqual([true, true]);
    expect([keepAutosave('manual3'), autoAlone(), loadGame('manual3')!.gold]).toEqual([true, false, st.gold]);
  });
  it('what can\'t be read is kept aside before it is written over', () => {
    store.set(AUTO, '{"half');
    autosave(newGame());
    expect([store.get('dawnshard2.damaged-auto.v1'), slotBroken('auto')]).toEqual(['{"half', false]);
  });
  it('writes only when there is news, and says when it could not', () => {
    const st = newGame();
    autosave(st);
    store.clear();
    st.playtime += 100;
    expect(autosaveNews(st) && store.size === 0).toBe(true);
    st.gold++;
    expect(autosaveNews(st) && store.size === 1).toBe(true);
    st.gold++;
    full = true;
    expect(autosaveNews(st)).toBe(false);
  });
});

describe('damaged saves', () => {
  const fine = () => ({ ...newGame(), flags: ['started'] }) as unknown as Record<string, unknown>;
  const hero = (more: object) => ({ ...fine(), party: [{ ...newHero('maris', 5), ...more }] });
  it.each<[string, unknown]>([
    ['not JSON', '{"version":1,'], ['null', null], ['another version', { ...fine(), version: 2 }], ['no party', { ...fine(), party: [] }], ['no flags', { ...fine(), flags: undefined }],
    ['a stranger', hero({ id: 'nobody' })], ['no level', hero({ level: null })], ['an empty hero', { ...fine(), party: [null] }],
  ])('%s is left out, and the other save opens', (_, bad) => {
    put(ONE, { ...newGame(), gold: 7, savedAt: 1 });
    store.set(AUTO, typeof bad === 'string' ? bad : JSON.stringify(bad));
    expect(latest()!.gold).toBe(7);
    expect(slotBroken('auto')).toBe(true);
    expect(allSaves()).toHaveLength(1);
  });
  it.each<[string, object, (st: NoonState) => boolean]>([
    ['a map that is gone', { map: 'atlantis', then: 'ch2Sea' }, (st) => st.map === 'pw_home' && !st.then],
    ['off the map', { x: 999 }, (st) => st.map === 'pw_home' && st.x === 7],
    ['no place at all', { map: undefined, x: undefined }, (st) => st.map === 'pw_home'],
    ['a scene that is gone', { then: 'nothing' }, (st) => !st.then],
    ['items unknown or used up', { inv: { tonic: 0, gizmo: 3, seaglass: 2 } }, (st) => JSON.stringify(st.inv) === '{"seaglass":2}'],
    ['no bag', { inv: undefined }, (st) => Object.keys(st.inv).length === 0],
    ['no charms or callings', { charms: undefined, callings: undefined }, (st) => st.callings.includes(st.party[0].main)],
    ['gold and time that are no numbers', { gold: null, playtime: 'x' }, (st) => st.gold === 0 && st.playtime === 0],
    ['a hero with nothing on record', { party: [{ id: 'maris', level: 5 }] }, (st) => st.party[0].hp === heroStats(st.party[0]).hp],
    ['everybody down', { party: [{ ...newHero('maris', 5), hp: 0 }] }, (st) => st.party[0].hp === 1],
  ])('%s is put right', (_, bad, good) => {
    const st = readSave(JSON.stringify({ ...fine(), ...bad }))!;
    setNoon(st);
    expect(good(noon())).toBe(true);
  });
  it('a sound save comes back as it was', () => {
    const st = { ...newGame(), party: [newHero('maris', 12, { lancer: 30 }, { weapon: 'boathook' }), newHero('smudge', 11)], flags: ['started', 'a'], charms: {}, gold: 55 };
    autosave(st);
    expect(loadGame('auto')).toMatchObject(JSON.parse(JSON.stringify(st)) as object);
  });
});

describe('after a defeat', () => {
  it('the moment before comes first, then the newest save, then the newest of the player\'s own', () => {
    put(ONE, { ...newGame(), gold: 1, savedAt: 1 });
    put(AUTO, { ...newGame(), gold: 2, savedAt: 2 });
    setNoon({ ...newGame(), gold: 3 });
    expect(waysBack().map((w) => w.load()!.gold)).toEqual([2, 1]);
    remember({ x: 6, y: 5 });
    noon().gold = 99;
    expect(waysBack().map((w) => w.load()!.gold)).toEqual([3, 2, 1]);
    expect(waysBack()[0].load()!.x).toBe(6);
  });
  it('time away from the game is not play', () => {
    setNoon(newGame());
    tick(100);
    tick(3_600_000);
    expect(noon().playtime).toBeCloseTo(0.35);
  });
});

describe('a battle in the middle of a scene', () => {
  const heard: string[] = [];
  const ctx = (o: Partial<Ctx> = {}) => ({ st: noon(), say: async (t: string) => void heard.push(t), ask: async () => (heard.push('?'), true), battle: async (_: string, how?: { won?: () => void }) => (heard.push('fight'), how?.won?.(), 'win'), refresh() {}, toast() {}, ...o }) as unknown as Ctx;
  SCRIPTS.testScene = async (c) => {
    await c.say('before');
    if (!(await c.ask('Go?'))) return;
    if ((await c.battle('pack')) !== 'win') return;
    await c.say('after');
    c.st.gold += 10;
  };
  it('closed right after the win, Continue goes on after the battle and the reward comes once', async () => {
    setNoon({ ...newGame(), gold: 0 });
    const o = { here: () => true, keep: () => void autosave(noon()) };
    // the app is closed while the first line after the fight is up
    void playScene('testScene', ctx({ say: (t) => (t === 'after' ? new Promise(() => {}) : Promise.resolve()) }), o);
    await new Promise((r) => setTimeout(r, 5));
    const st = loadGame('auto')!;
    expect([st.then, st.fought, st.gold]).toEqual(['testScene', ['pack'], 0]);
    setNoon(st);
    heard.length = 0;
    await playScene('testScene', ctx(), o);
    expect(heard).toEqual(['after']);
    const done = loadGame('auto')!;
    expect([done.then, done.fought, done.gold]).toEqual([undefined, undefined, 10]);
    // and from then on it is a scene like any other
    heard.length = 0;
    await playScene('testScene', ctx(), o);
    expect(heard).toEqual(['before', '?', 'fight', 'after']);
  });
  it('the win is in the autosave while the card after it is still up', () => {
    setNoon({ ...newGame(), gold: 0 });
    void playScene('testScene', ctx({ battle: async (_, how) => {
      noon().gold = 90;
      how?.won?.();
      return new Promise(() => {});
    } }), { here: () => true, keep: () => void autosave(noon()) });
    return new Promise<void>((r) => setTimeout(r, 5)).then(() => {
      const st = loadGame('auto')!;
      expect([st.then, st.fought, st.gold]).toEqual(['testScene', ['pack'], 90]);
    });
  });
});

describe('carrying a game to another device', () => {
  it('goes there and back, and never into the other game', async () => {
    const st = { ...newGame(), gold: 321 };
    const text = await packSave(st, NOON_PARCEL);
    expect((await unpackSave(`Here:\n${text.slice(0, 40)}\n${text.slice(40)} bye`, NOON_PARCEL))!.gold).toBe(321);
    expect(await unpackSave(text)).toBeNull();
    expect(await unpackSave(await packSave(firstGame()), NOON_PARCEL)).toBeNull();
    expect(await unpackSave(text.slice(0, 60), NOON_PARCEL)).toBeNull();
  });
});
