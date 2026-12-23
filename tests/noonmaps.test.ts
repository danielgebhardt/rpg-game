/** The Long Noon's maps: everything can be reached, no lever leaves the party stuck, and nothing points at something missing. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PEOPLE } from '../src/noon/art/people';
import { FOE_ART } from '../src/noon/art/foes';
import { TROOPS } from '../src/noon/data/foes';
import { ITEMS, SHOPS } from '../src/noon/data/items';
import { NOON_MAPS } from '../src/noon/data/maps';
import { newGame } from '../src/noon/rules/state';
import { NOON_SONGS } from '../src/noon/songs';
import { CH1 } from '../src/noon/story/ch1';
import { questLog } from '../src/noon/story/quests';
import { areaExits, cellAt } from '../src/world/legend';
import { explore, on, stand } from './noonwalk';

const maps = Object.values(NOON_MAPS);
const LEVERS = new Set(maps.flatMap((m) => (m.levers ?? []).map((l) => l.flag)));
const missing = (r: ReturnType<typeof explore>, want: string[]) => want.filter((w) => !r.touched.has(w));

describe('maps', () => {
  it.each(maps)('$id is drawn and joined up properly', (m) => {
    expect(new Set(m.rows.map((r) => r.length)).size).toBe(1);
    expect(NOON_SONGS[m.music], m.music).toBeTruthy();
    const flags = [new Set<string>(), new Set(['light_open', 'smudge', 'started'])];
    for (const w of [...m.warps, ...(m.exit ? [m.exit] : [])]) {
      expect(NOON_MAPS[w.to], w.to).toBeTruthy();
      for (const f of flags) expect(stand(NOON_MAPS[w.to], w.tx, w.ty, f), `${m.id} > ${w.to} ${w.tx},${w.ty}`).toBe(true);
      // arriving on a way out would bounce the party straight back
      expect(NOON_MAPS[w.to].warps.some((v) => v.x === w.tx && v.y === w.ty)).toBe(false);
    }
    for (const o of [...m.npcs, ...(m.foes ?? []), ...(m.shadows ?? [])]) {
      const c = cellAt(m, o.x, o.y, new Set([...(m.gates ?? []).filter((g) => g.x === o.x && g.y === o.y && g.to === '.').map((g) => g.flag)]));
      expect(c.solid, `${m.id} ${o.x},${o.y} ${JSON.stringify(o)}`).toBe(false);
    }
    for (const c of m.chests) expect(cellAt(m, c.x, c.y, flags[0]).solid, `chest ${c.id}`).toBe(false);
    for (const l of m.levers ?? []) expect(cellAt(m, l.x, l.y, flags[0]).solid, `lever ${l.flag}`).toBe(true);
    // every opening's sign leads somewhere with a name
    for (const a of areaExits(m, flags[1])) expect(NOON_MAPS[a.to].name).toBeTruthy();
  });

  it('names only things that exist', () => {
    const scripts = maps.flatMap((m) => [...m.npcs.map((n) => n.talk), ...m.triggers.map((t) => t.script), ...(m.objects ?? []).map((o) => o.script), ...(m.arrive ?? []).map((a) => a.script), ...(m.foes ?? []).flatMap((f) => f.still ?? [])]);
    expect([...scripts, 'intro', 'leverFirst', 'ch1End'].filter((s) => !CH1[s])).toEqual([]);
    expect(maps.flatMap((m) => m.npcs.map((n) => n.look)).filter((l) => l.startsWith('nw_') && l !== 'nw_rooster' && !PEOPLE[l])).toEqual([]);
    expect(maps.flatMap((m) => (m.foes ?? []).map((f) => f.troop)).filter((t) => !TROOPS[t]?.every((f) => FOE_ART[f]))).toEqual([]);
    expect(maps.flatMap((m) => m.chests.flatMap((c) => c.item ?? [])).filter((i) => !ITEMS[i])).toEqual([]);
    expect(Object.values(SHOPS).flatMap((s) => s.stock).filter((i) => !ITEMS[i]?.price)).toEqual([]);
    const ids = maps.flatMap((m) => m.chests.map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('opens up in the order the story tells it', () => {
    const at = (m: string, id: string) => {
      const o = [...NOON_MAPS[m].npcs, ...NOON_MAPS[m].chests, ...(NOON_MAPS[m].foes ?? [])].find((q) => q.id === id)!;
      return `${m}:${o.x},${o.y}`;
    };
    const steps: [string[], string[], string[]][] = [
      // flags, what must be in reach, what must not
      [['started'], [at('portwyn', 'mags'), at('pw_chapel', 'tobin'), at('pw_store', 'keeper'), at('pw_inn', 'baker')], ['headland:20,10']],
      [['started', 'met_tobin'], ['headland:20,10', at('headland', 'admiral'), at('tidestair', 'smudge')], [at('light3', 'wickmoth')]],
      [['started', 'met_tobin', 'pinch_quest'], [at('headland', 'oldpinch')], []],
      [['started', 'met_tobin', 'smudge'], [at('light3', 'wickmoth'), 'light1:8,17'], []],
      [['started', 'met_tobin', 'smudge', 'light_open', 'beat_wickmoth'], [at('light3', 'orrin')], []],
    ];
    for (const [flags, want, not] of steps) {
      const r = explore(flags);
      expect(missing(r, want), flags.at(-1)).toEqual([]);
      expect(not.filter((n) => r.touched.has(n)), flags.at(-1)).toEqual([]);
      expect(r.stuck, `${flags.at(-1)}: stuck`).toEqual([]);
      expect(r.crushed, `${flags.at(-1)}: standing on a shadow that moves away`).toEqual([]);
    }
  });

  it('puts every chest, person and lever in reach by the end', () => {
    const r = explore(['started', 'met_tobin', 'smudge', 'light_open']);
    const want = maps.flatMap((m) => [...m.chests, ...(m.levers ?? []), ...m.npcs.filter((n) => on(n, new Set(['started', 'smudge']))), ...(m.objects ?? []).filter((o) => !o.emptyIf)].map((o) => `${m.id}:${o.x},${o.y}`));
    expect(missing(r, want)).toEqual([]);
    expect(LEVERS.size).toBe(5);
  });

  it('needs the levers: the way up is shut until some are pulled', () => {
    const r = explore(['started', 'met_tobin', 'smudge']);
    const up = [...r.seen.values()].filter((s) => s.map === 'light3');
    expect(up.length).toBeGreaterThan(0);
    expect(up.every((s) => s.l.length >= 2)).toBe(true);
  });
});

describe('the quest log', () => {
  it('always has a next step until the chapter is over', () => {
    const st = newGame();
    for (const f of ['started', 'met_tobin', 'light_locked', 'smudge', 'saw_lever', 'beat_wickmoth']) {
      st.flags.push(f);
      expect(questLog(st)[0], f).toMatchObject({ done: false, side: false });
    }
    st.flags.push('ch1_done');
    expect(questLog(st)[0].done).toBe(true);
  });
  it('watches only flags that something sets', () => {
    const src = readFileSync('src/noon/story/ch1.ts', 'utf8');
    const used = [...readFileSync('src/noon/story/quests.ts', 'utf8').matchAll(/(?:until|from): '([^']+)'/g)].map((m) => m[1]);
    expect(used.filter((f) => !f.startsWith('chest:') && !src.includes(`'${f}')`))).toEqual([]);
  });
});
