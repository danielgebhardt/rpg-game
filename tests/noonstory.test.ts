/** The Long Noon's story keeping: who is where at each step, what people say once the world has changed, and that no quest gets lost on the way. */
import { describe, expect, it } from 'vitest';
import { NOON_MAPS } from '../src/noon/data/world';
import { has, holds, newGame, newHero, set, type NoonState } from '../src/noon/rules/state';
import { SINCE } from '../src/noon/story/after';
import type { Ctx } from '../src/noon/story/ctx';
import { SCRIPTS } from '../src/noon/story/scripts';
import { TALKS } from '../src/noon/story/talks';

/** The main story's flags in the order they are set. */
const STEPS: [step: string, flags: string][] = [
  ['ch1', 'started met_tobin light_locked smudge saw_lever saw_wickmoth light_open beat_wickmoth ch1_done'],
  ['sailing', 'ch2_start storm storm_1 storm_2 storm_3'],
  ['landed', 'landed met_halfway saw_strand saw_becalm saw_doldrum beat_doldrum wind_back'],
  ['ch2', 'ch2_done'],
  ['harbour', 'ch3_start saw_harbour teo_joined saw_cistern saw_shop saw_solenne juno_city juno_joined beat_aurel north_open saw_meridian saw_engine beat_engine'],
  ['ch3', 'ch3_done'],
  ['flats', 'ch4_start saw_flats saw_sill met_sill saw_ftower saw_beams saw_burning beat_glass'],
  ['ch4', 'thread_1 ch4_done'],
  ['orchard', 'ch5_start saw_orchard saw_eventide met_eventide saw_hive saw_queen beat_queen honey_given saw_trunk saw_leaves saw_ever beat_ever'],
  ['ch5', 'thread_2 ch5_done'],
  ['under', 'ch6_start saw_under saw_ennelos met_ennelos saw_still second_quest beat_snuffer vote_a hide_quest hid_a hid_b hid_c vote_b vote_c nadir_open saw_nadir saw_mirror saw_sunshade'],
  ['knot', 'beat_sunshade'],
  ['ch6', 'thread_3 ch6_done'],
  ['cards', 'ch7_start saw_avenue saw_down met_thimble'],
  ['oda', 'asked_oda'], ['wenna', 'asked_wenna'], ['tarry', 'asked_tarry'],
  ['maze', 'maze_open saw_maze saw_major beat_major'],
  ['dinner', 'dinner_open saw_hall said_yes'],
  ['asleep', 'dinner_done saw_dream saw_dream2 saw_first beat_firstnight'],
  ['ch7', 'ch7_done'],
  ['coast', 'ch8_start saw_coast saw_owl met_ebba'],
  ['song', 'at_song stair_open saw_song saw_stair saw_lure beat_lure saw_moon met_moon saw_moon2 saw_dark beat_dark'],
  ['ch8', 'choir_up ch8_done'],
  ['sky', 'ch9_start saw_sky'],
  ['loft', 'saw_loft met_fettle saw_hang saw_cock beat_cock saw_noon met_hal9 saw_like beat_like'],
  ['ch9', 'ch9_done'],
  ['way', 'ch10_start saw_way saw_dimpsey met_madder saw_works saw_five beat_five colors_on'],
  ['stop1', 'stop1'], ['stop2', 'stop2'], ['stop3', 'stop3 tarry_home'], ['stop4', 'stop4'],
  ['edge', 'saw_edge house_open saw_house saw_tidy beat_tidy saw_night'],
  ['end', 'beat_night first_morning ch10_done'],
];
const upTo = (step: string) => {
  const i = STEPS.findIndex(([s]) => s === step);
  if (i < 0) throw new Error(step);
  return STEPS.slice(0, i + 1).flatMap(([, f]) => f.split(' '));
};
const at = (step: string, ...more: string[]) => {
  const st = newGame();
  st.party = (['maris', 'smudge', 'teo', 'juno'] as const).map((h) => newHero(h, 30));
  st.flags = [...new Set([...upTo(step), ...more])];
  st.gold = 1e6;
  return st;
};
/** Plays a script: every question answered as asked, every battle won, every shop looked into and left. */
async function play(script: string, st: NoonState, map = '', yes = true) {
  if (map) st.map = map;
  const said: string[] = [];
  const names = new Set<string>();
  const warps: string[] = [];
  const o: Record<string, unknown> = {
    st, say: async (t: string, who?: string) => { said.push(t); if (who) names.add(who); }, ask: async (t: string, who?: string) => { said.push(t); if (who) names.add(who); return yes; },
    choose: async (x: unknown[], who?: string) => { if (who) names.add(who); return x.length - 1; }, battle: async () => 'win', camp: async () => -1, shop: async (id: string) => void said.push(`shop:${id}`), warp: async (m: string) => void warps.push(m),
  };
  await SCRIPTS[script](new Proxy(o, { get: (t, k: string) => t[k] ?? (async () => undefined) }) as unknown as Ctx);
  return { said, all: said.join('\n'), names, warps };
}
const shown = (st: NoonState, n: { showIf?: string; hideIf?: string }) => (!n.showIf || has(st, n.showIf)) && (!n.hideIf || !has(st, n.hideIf));
/** Places the party can't have been to before: nobody can be met there twice. */
const OPENS: [RegExp, string][] = [[/^helping/, 'ch2_start'], [/^(halfway|hw_|strand|becalm|coldside)/, 'landed'], [/^(oldharbour|solenne|sol_|cistern|meridian)/, 'ch3_start'], [/^(flats|sill|ftower|glasscave|coolhall)/, 'ch4_start'], [/^(orchard|eventide|ev_|hive|trunk|cellar5)/, 'ch5_start'],
  [/^(under|ennelos|en_|stillwater|nadir)/, 'ch6_start'], [/^(avenue|down|dn_|maze)/, 'ch7_start'], [/^(hall7|dream)/, 'dinner_open'], [/^(darkcoast|ow|stair\d|moon)/, 'ch8_start'], [/^(cloud|loft|lf_|garden|noon)/, 'ch9_start'], [/^(westway|dimpsey|dm_|works)/, 'ch10_start'], [/^(edge|sunhouse)/, 'saw_edge']];
const people = (st: NoonState) => Object.values(NOON_MAPS).filter((m) => OPENS.every(([r, f]) => !r.test(m.id) || has(st, f)))
  .flatMap((m) => m.npcs.filter((n) => shown(st, n)).map((n) => ({ ...n, map: m.id })));

describe('who is where', () => {
  it('flags for people read "a+b", "!a" and "a|b"; everything else on a map names one plain flag', () => {
    const f = (x: string) => ['a', 'b'].includes(x);
    expect([holds('a', f), holds('a+b', f), holds('a+c', f), holds('!c', f), holds('a+!b', f), holds('a+c|b', f), holds('c|!a', f)]).toEqual([true, true, false, true, false, true, false]);
    for (const m of Object.values(NOON_MAPS)) {
      for (const n of m.npcs) for (const x of [n.showIf, n.hideIf]) if (x) expect(x, n.id).toMatch(/^!?\w+([+|]!?\w+)*$/);
      for (const x of [...m.warps.map((w) => w.showIf), ...m.triggers.map((t) => t.unless), ...(m.gates ?? []).map((g) => g.flag), ...(m.foes ?? []).flatMap((b) => [b.showIf, b.hideIf]), ...(m.arrive ?? []).flatMap((a) => [a.if, a.unless])]) if (x) expect(x, m.id).toMatch(/^\w+$/);
    }
  });

  // looks that several strangers share, and those who drive the party about and so are wherever it is
  const MANY = /^nw_(sailor2?|oldman|sunguard|boy|cricket|hider\d|noble|sleep\w|bram|dunn|hobb)$|^\w+$(?<!nw_\w+)/;
  for (const side of [[], ['hb_kitchen', 'pen_met', 'beat_longsleep', 'pen_done'], ['hb_kitchen', 'eave_done', 'eave_met', 'pen_met', 'pen_done']])
    it(`nobody stands in two places (${side.at(-2) ?? 'no side quests'})`, () => {
      for (const [step] of STEPS) {
        const where = new Map<string, string[]>();
        for (const n of people(at(step, ...side.filter((f) => f !== 'eave_done' || upTo(step).includes('ch5_done'))))) if (!MANY.test(n.look)) where.set(n.look, [...(where.get(n.look) ?? []), `${n.map}/${n.id}`]);
        // she takes the party down and up again, like a boatman
        for (const [look, places] of where) if (look !== 'nw_penumbra' || places.some((p) => !/^(orchard|under)/.test(p))) expect(places.length, `${step}: ${look} in ${places}`).toBeLessThan(2);
      }
    });

  it('there is always a bed in Port Wyn and somebody in the kitchen', async () => {
    for (const [step] of STEPS) {
      const st = at(step, 'hb_kitchen');
      const here = people(st);
      expect(here.filter((n) => n.map === 'pw_inn' && ['baker', 'guestMinds'].includes(n.talk!)).length, step).toBe(1);
      if (has(st, 'ch3_start')) expect(here.filter((n) => n.map === 'oldharbour' && n.talk === 'kitchen').length, step).toBe(1);
      const bed = here.find((n) => n.map === 'pw_inn' && ['baker', 'guestMinds'].includes(n.talk!))!;
      st.gold = 100;
      await play(bed.talk!, st, 'pw_inn');
      expect(st.gold, step).toBe(90);
    }
  });
});

describe('what people say later', () => {
  it('goes under the name they always had', async () => {
    for (const [id, s] of Object.entries(SINCE)) {
      if (!s.who) continue;
      const names = new Set<string>();
      for (const step of ['ch1', 'ch2', 'ch3', 'under', 'cards', 'coast', 'loft']) for (const n of (await play(id, at(step, 'hb_forge'), '', false)).names) names.add(n);
      expect([...names], id).toContain(s.who);
    }
  });

  it('fits the window', () => {
    for (const [id, s] of Object.entries(SINCE)) for (const t of [s.noon, s.dusk, s.end]) if (t) expect(t.length, id).toBeLessThan(330);
    for (const t of TALKS) for (const [text] of t.late ?? []) expect(text.length, t.title).toBeLessThan(330);
  });

  it('is new for everybody once the sun has gone back up, and once the days go round again', async () => {
    // they have a line of their own there already, or nothing to add
    const same = (id: string) => /^(underUp|underDown|hobbGo|sailOut|bramDock\d|nightInn|guestMinds|snorer|admiral|eave|likeAfter)$/.test(id);
    for (const [a, b] of [['ch6', 'ch7'], ['ch9', 'end']] as const) {
      const before = new Set(people(at(a)).map((n) => `${n.map}/${n.id}`));
      const quests = ['rooster_done', 'pinch_done', 'clapper_done', 'letters_done', 'letter_back', 'logs_done', 'lio_done', 'tam_done', 'colors_done', 'chair_quest', 'chair_done', 'chair_thanks', 'walk_done', 'lamp_done', 'pair_done', 'osk_boot', 'aurel_gift', 'aurel_glove', 'crickets_done', 'star_done', 'pen_met', 'dropped', 'hb_forge', 'hb_kitchen', 'beat_play'];
      const was = at(a, ...quests);
      const now = at(b, ...quests);
      was.callings.push('understudy');
      now.callings.push('understudy');
      for (const n of people(now)) {
        if (!before.has(`${n.map}/${n.id}`) || same(n.talk!)) continue;
        if (n.talk === 'halAfter' || n.look === 'nw_cricket') continue;
        const [x, y] = [await play(n.talk!, structuredClone(was), n.map, false), await play(n.talk!, structuredClone(now), n.map, false)];
        expect.soft(y.all, `${b}: ${n.map}/${n.id}`).not.toBe(x.all);
      }
    }
  });

  it('a town notices its evening, and nobody calls it noon after that', async () => {
    for (const [step, maps] of [['stop1', /^(sill|flats)/], ['stop2', /^(orchard|eventide|ev_)/], ['stop3', /^(solenne|sol_|ennelos|en_)/], ['stop4', /^(halfway|hw_|strand|portwyn|pw_|oldharbour|avenue|downstairs|dn_)/]] as const)
      for (const n of people(at(step))) if (maps.test(n.map) && SINCE[n.talk!]?.noon && !SINCE[n.talk!].busy) expect((await play(n.talk!, at(step), n.map)).all, `${step}: ${n.id}`).not.toContain(SINCE[n.talk!].noon);
  });
});

describe('later words fit what has happened', () => {
  it('once the sun has moved, nobody calls it noon in a town it has not come down over yet', async () => {
    for (const n of people(at('way'))) {
      const s = SINCE[n.talk!];
      if (!s?.noon || s.busy) continue;
      const st = at('ch9', ...['rooster_done']);
      st.flags.push('ch10_start');
      expect.soft((await play(n.talk!, st, n.map, false)).all, `${n.map}/${n.id}`).not.toContain(s.noon);
    }
  });

  it('news comes instead of a first greeting, not before it', async () => {
    for (const [id, s] of Object.entries(SINCE)) if (s.met) {
      const st = at('end');
      const n = people(st).find((q) => q.talk === id);
      if (!n) continue;
      await play(id, st, n.map, false);
      expect(has(st, s.met), id).toBe(true);
      // and they still open the shop
      const again = (await play(id, st, n.map, false)).all;
      expect(again.length, id).toBeGreaterThan(0);
    }
  });

  it('nothing is called "the The"', async () => {
    for (const [step] of STEPS) for (const n of people(at(step))) expect((await play(n.talk!, at(step), n.map)).all, `${step}: ${n.id}`).not.toMatch(/\b[Tt]he The\b/);
  });
});

describe('no quest gets lost', () => {
  it('each can still be started after the ending', async () => {
    const st = at('end');
    for (let round = 0; round < 4; round++) for (const n of people(st)) await play(n.talk!, st, n.map);
    for (const f of ['got_rooster', 'pinch_quest', 'clapper_quest', 'letters_quest', 'logs_quest', 'pen_met', 'lio_quest', 'tam_quest', 'colors_quest', 'chair_quest', 'walk_quest', 'lamp_quest', 'pair_quest', 'cricket_quest', 'star_quest']) expect(has(st, f), f).toBe(true);
    // and nobody's new words stand in the way of the first of them
    expect(st.charms.tinrooster).toBe(1);
  });

  it('a letter across the line can be answered at any time: the cook has coffee wherever he is', async () => {
    for (const [step] of STEPS) {
      const st = at(step, 'letters_quest', 'rafe_asleep');
      if (!has(st, 'landed')) continue;
      for (const n of people(st).filter((n) => n.look === 'nw_baker')) {
        const mine = structuredClone(st);
        await play(n.talk!, mine, n.map, false);
        expect(mine.inv.coffee, `${step}: ${n.map}/${n.id}`).toBe(1);
      }
      expect(people(st).some((n) => n.look === 'nw_baker'), step).toBe(true);
    }
  });

  it('a chair for Tarry is paid for whenever it is brought', async () => {
    const paid = (st: NoonState) => [st.charms.sparechair, has(st, 'chair_thanks')];
    // before the walk comes through, at home
    let st = at('ch6', 'chair_quest', 'chair_made', 'chair_done');
    await play('tarry', st, 'ennelos');
    expect(paid(st)).toEqual([1, true]);
    // set up but not collected
    st = at('stop2', 'chair_quest', 'chair_made', 'chair_done');
    set(st, 'stop3');
    await play('stopSolenne', st, 'solenne');
    expect(paid(st)).toEqual([1, true]);
    // brought after she has left
    for (const step of ['stop3', 'end']) {
      st = at(step, 'chair_quest', 'chair_made');
      await play('statue', st, 'solenne');
      expect(paid(st), step).toEqual([1, true]);
    }
  });

  it('nothing is handed over twice, and what was left in the house at night comes back', async () => {
    const st = at('ch7', 'chest:n_drm2', 'chest:n_drm3');
    const gold = st.gold;
    await play('thimble', st);
    expect(st.gold).toBe(gold);
    expect(st.inv.seaglass).toBe(2);
    for (let i = 1; i <= 8; i++) expect(has(st, `chest:n_drm${i}`)).toBe(true);
    const inv = JSON.stringify(st.inv);
    await play('thimble', st);
    expect(JSON.stringify(st.inv)).toBe(inv);
    const late = at('end');
    await play('thimble', late);
    expect([late.gold - gold, late.inv.seaglass]).toEqual([1500, 4]);
  });

  it('the captain keeps his promise wherever he is', async () => {
    for (const step of ['cards', 'ch7', 'coast', 'ch8', 'sky', 'loft', 'ch9', 'stop3', 'end']) {
      const st = at(step);
      const him = people(st).filter((n) => n.look === 'nw_aurel7');
      expect(him.length, step).toBe(1);
      await play(him[0].talk!, st, him[0].map);
      expect(st.inv.aurelplate, step).toBe(1);
      await play(him[0].talk!, st, him[0].map);
      expect(st.inv.aurelplate, step).toBe(1);
    }
  });

  it('scenes that explain things play first, whatever was done before them', async () => {
    const st = at('ch4', 'ch5_start', 'saw_orchard', 'saw_eventide', 'saw_hive', 'saw_queen', 'beat_queen');
    const wenna = await play('wenna', st);
    expect(wenna.all).toContain('Forty-one of them');
    expect([has(st, 'met_eventide'), has(st, 'honey_given')]).toEqual([true, true]);
    const cave = at('ch2', 'beat_longsleep');
    expect((await play('penumbra', cave)).all).toContain('one of us');
    expect(has(cave, 'pen_done')).toBe(true);
    const palace = at('sky', 'saw_loft', 'met_fettle', 'beat_cock');
    await play('noonArrive', palace);
    expect(has(palace, 'met_hal9')).toBe(true);
    // once is enough
    expect((await play('stopSolenne', at('stop2'))).said.filter((t) => t.startsWith('Halcyon has come to the middle')).length).toBe(1);
  });

  it('the longest scene can be picked up halfway', async () => {
    const st = at('edge');
    expect((await play('longnight', st)).warps).toEqual(['sunhouse3']);
    expect(has(st, 'first_morning')).toBe(false);
    expect((await play('theNight', st)).warps).toEqual(['darkcoast']);
    expect(has(st, 'first_morning')).toBe(true);
  });
});
