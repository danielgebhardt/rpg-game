import { beforeEach, describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { apart, oldGame, replaced, settleOld, settleReplaced, shelf, takeDown } from '../src/game/oldsave';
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
  it('is left alone when the shared game is kept, but stays within reach', () => {
    put('dawnshard.save.v1', game(5, 20, 'a'));
    put('ds-hd2d.save.v1', game(7, 30, 'b'));
    expect(oldGame()?.key).toBe('ds-hd2d.save.v1');
    const own = store.get('dawnshard.save.v1');
    settleOld();
    expect(oldGame()).toBeNull();
    expect(store.get('dawnshard.save.v1')).toBe(own);
    expect(shelf().map((s) => s.st.gold)).toEqual([7]);
  });
  // storage may run out: then all is as it was
  for (const n of [0, Infinity])
    it(`gets a slot of its own, and nothing else changes (room for ${n} writes)`, () => {
      put('dawnshard.save.v1', game(5, 20, 'a'));
      put('dawnshard.autosave.v1', game(6, 21, 'a'));
      put('ds-hd2d.autosave.v1', game(7, 30, 'b'));
      const was = [...store];
      room = n;
      expect(takeDown(oldGame()!, 'manual2')).toBe(n === Infinity);
      expect([...store].slice(0, 3)).toEqual(was);
      expect(loadGame('manual2')?.gold).toBe(n ? 7 : undefined);
      // and once it is in a slot there is nothing left to ask
      expect(shelf()).toHaveLength(n ? 0 : 1);
    });
  it('what it once took the place of is offered back, once', () => {
    put('dawnshard.save.v1', game(7, 30, 'b'));
    put('ds-hd2d.save.v1', game(7, 30, 'b'));
    put('dawnshard.before-hd2d.save.v1', { ...game(5, 20, 'a'), savedAt: 1 });
    put('dawnshard.before-hd2d.autosave.v1', { ...game(6, 21, 'a'), savedAt: 2 });
    // the autosave of the same game holds all that its slot does
    expect(replaced().map((s) => s.st.gold)).toEqual([6]);
    settleReplaced();
    expect(replaced()).toEqual([]);
    expect(shelf().map((s) => s.st.gold)).toEqual([6]);
  });
});
