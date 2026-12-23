import { beforeEach, describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { apart, keepOwn, oldGame, takeOld } from '../experiments/hd2d/src/oldsave';
import { autosave, loadGame, loadSettings, newGame, saveGame, setVisiting } from '../src/game/state';
import { getLook, lookUrl, setLook } from '../src/look';

let store: Map<string, string>;
let room = Infinity;
beforeEach(() => {
  store = new Map();
  room = Infinity;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (room-- <= 0) throw new Error('full');
      store.set(k, v);
    },
    removeItem: (k: string) => store.delete(k),
  };
});

describe('look', () => {
  it('starts as each game was, then follows the choice', () => {
    expect([getLook(1), getLook(2)]).toEqual(['2d', 'hd2d']);
    setLook('hd2d');
    expect(getLook(1)).toBe('hd2d');
    store.set('dawnshard.look.v1', 'junk');
    expect(getLook(1)).toBe('2d');
  });
  it('finds the pages from the main page and from a game page', () => {
    expect(lookUrl(1, 'hd2d', true, '/rpg-game/')).toBe('./experiments/hd2d/#resume');
    expect(lookUrl(1, '2d', true, '/rpg-game/experiments/hd2d/')).toBe('../../#resume');
    expect(lookUrl(1, '2d', false, '/rpg-game/experiments/hd2d/')).toBe('../../#title');
    expect(lookUrl(2, 'hd2d', false, '/rpg-game/')).toBe('./experiments/long-noon/');
    expect(lookUrl(2, '2d', true, '/rpg-game/experiments/long-noon/')).toBe('../../#resume2');
  });
});

describe('one set of rules and saves', () => {
  it("HD-2D's core holds no code of its own", () => {
    const dir = join(import.meta.dirname, '../experiments/hd2d/core');
    const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(50);
    for (const f of files) expect(readFileSync(join(dir, f), 'utf8'), f).toMatch(/^export \* from '(\.\.\/)+src\/[\w/]+';\n$/);
  });
  it('a chapter visit writes nothing', () => {
    saveGame(newGame());
    const was = [...store];
    setVisiting(true);
    expect([saveGame({ ...newGame(), gold: 9 }), autosave(newGame())]).toEqual([false, false]);
    setVisiting(false);
    expect([...store]).toEqual(was);
  });
  it("carries HD-2D's old view over, once there is nothing newer", () => {
    store.set('ds-hd2d.settings.v1', '{"view":1.5,"music":false}');
    expect(loadSettings()).toMatchObject({ view: 1.5, music: true });
    store.set('dawnshard.settings.v1', '{"view":1}');
    expect(loadSettings().view).toBe(1);
  });
});

describe('an old HD-2D game', () => {
  const game = (gold: number, playtime: number, ...flags: string[]) => ({ ...newGame(), gold, playtime, flags });
  const put = (k: string, st: object) => store.set(k, JSON.stringify(st));

  it('counts only when it has something the shared one lacks', () => {
    expect(apart(game(1, 10, 'a'), null)).toBe(true);
    expect(apart(game(1, 10, 'a'), game(1, 20, 'a', 'b'))).toBe(false);
    expect(apart(game(1, 10, 'c'), game(1, 20, 'a', 'b'))).toBe(true);
    expect(apart(game(1, 30, 'a'), game(1, 20, 'a', 'b'))).toBe(true);
  });
  it('is not offered when there is none, or none it can read', () => {
    expect(oldGame()).toBeNull();
    store.set('ds-hd2d.save.v1', 'junk');
    put('ds-hd2d.autosave.v1', { ...game(1, 1), map: 'nowhere' });
    expect(oldGame()).toBeNull();
  });
  it('is left alone when the shared game is kept', () => {
    put('dawnshard.save.v1', game(5, 20, 'a'));
    put('ds-hd2d.save.v1', game(7, 30, 'b'));
    expect(oldGame()?.slot).toBe('manual');
    const own = store.get('dawnshard.save.v1');
    keepOwn();
    expect(oldGame()).toBeNull();
    expect(store.get('dawnshard.save.v1')).toBe(own);
    expect(store.has('ds-hd2d.save.v1')).toBe(true);
  });
  // storage may run out at any write: then all is as it was, or the swap is complete with both games kept
  for (const n of [0, 1, 2, 3, Infinity])
    it(`never loses a game when taken over (room for ${n} writes)`, () => {
      put('dawnshard.save.v1', game(5, 20, 'a'));
      put('dawnshard.autosave.v1', game(6, 21, 'a'));
      put('ds-hd2d.autosave.v1', game(7, 30, 'b'));
      const [man, auto, old] = ['dawnshard.save.v1', 'dawnshard.autosave.v1', 'ds-hd2d.autosave.v1'].map((k) => store.get(k));
      room = n;
      const done = takeOld('auto');
      expect(done).toBe(n === Infinity);
      expect(store.get('ds-hd2d.autosave.v1')).toBe(old);
      if (done) {
        expect(loadGame()?.gold).toBe(7);
        expect([store.get('dawnshard.before-hd2d.save.v1'), store.get('dawnshard.before-hd2d.autosave.v1')]).toEqual([man, auto]);
      } else {
        expect([store.get('dawnshard.save.v1'), store.get('dawnshard.autosave.v1')]).toEqual([man, auto]);
        expect(oldGame()).not.toBeNull();
      }
    });
});
