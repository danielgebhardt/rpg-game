/** The Long Noon's maps: everything can be reached, no lever leaves the party stuck, and nothing points at something missing. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PEOPLE } from '../src/noon/art/people';
import { FOE_ART } from '../src/noon/art/foes';
import { TROOPS } from '../src/noon/data/foes';
import { ITEMS, SHOPS } from '../src/noon/data/items';
import { type NoonMap } from '../src/noon/data/maps';
import { NOON_MAPS } from '../src/noon/data/world';
import { newGame } from '../src/noon/rules/state';
import { NOON_SONGS } from '../src/noon/songs';
import { SCRIPTS } from '../src/noon/story/scripts';
import { questLog } from '../src/noon/story/quests';
import { areaExits, cellAt } from '../src/world/legend';
import { explore, on, route, stand } from './noonwalk';

const maps = Object.values(NOON_MAPS);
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
    expect([...scripts, 'intro', 'leverFirst', 'ch1End'].filter((s) => !SCRIPTS[s])).toEqual([]);
    expect(maps.flatMap((m) => m.npcs.map((n) => n.look)).filter((l) => l.startsWith('nw_') && !['nw_rooster', 'nw_noon'].includes(l) && !PEOPLE[l])).toEqual([]);
    expect(maps.flatMap((m) => (m.foes ?? []).map((f) => f.troop)).filter((t) => !TROOPS[t]?.every((f) => FOE_ART[f]))).toEqual([]);
    expect(maps.flatMap((m) => m.chests.flatMap((c) => c.item ?? [])).filter((i) => !ITEMS[i])).toEqual([]);
    expect(Object.values(SHOPS).flatMap((s) => s.stock).filter((i) => !ITEMS[i]?.price)).toEqual([]);
    const ids = maps.flatMap((m) => m.chests.map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  // chapters are joined only by ship, so each is walked on its own
  const at = (m: string, id: string) => {
    const o = [...NOON_MAPS[m].npcs, ...NOON_MAPS[m].chests, ...(NOON_MAPS[m].foes ?? [])].find((q) => q.id === id)!;
    return `${m}:${o.x},${o.y}`;
  };
  type Step = [flags: string[], reach: string[], not: string[]];
  const DAY1 = ['started', 'met_tobin'];
  const DAY2 = ['ch1_done', 'smudge', 'storm', 'landed'];
  const CHAPTERS: { name: string; from: { map: string; x: number; y: number }; maps: string[]; steps: Step[]; end: string[]; within?: string[] }[] = [
    {
      name: 'chapter 1', from: { map: 'pw_home', x: 7, y: 5 }, maps: ['portwyn', 'pw_home', 'pw_chapel', 'pw_store', 'pw_inn', 'headland', 'tidestair', 'light1', 'light2', 'light3'],
      steps: [
        [['started'], [at('portwyn', 'mags'), at('pw_chapel', 'tobin'), at('pw_store', 'keeper'), at('pw_inn', 'baker')], ['headland:20,10']],
        [DAY1, ['headland:20,10', at('headland', 'admiral'), at('tidestair', 'smudge')], [at('light3', 'wickmoth')]],
        [[...DAY1, 'pinch_quest'], [at('headland', 'oldpinch')], []],
        [[...DAY1, 'smudge'], [at('light3', 'wickmoth'), 'light1:8,17'], []],
        [[...DAY1, 'smudge', 'light_open', 'beat_wickmoth'], [at('light3', 'orrin')], []],
        [[...DAY1, 'smudge', 'light_open', 'beat_wickmoth', 'ch1_done'], [at('portwyn', 'bram_dock')], []],
      ],
      end: [...DAY1, 'smudge', 'light_open'],
    },
    {
      name: 'the crossing', from: { map: 'helping', x: 10, y: 13 }, maps: ['helping'],
      steps: [[['ch1_done'], [at('helping', 'bram_wheel'), 'helping:9,2'], []], [['storm'], [at('helping', 'bram_wheel')], []]], end: ['ch1_done'],
    },
    {
      name: 'chapter 2', from: { map: 'halfway', x: 16, y: 26 }, maps: ['halfway', 'hw_hall', 'hw_store', 'hw_inn', 'hw_vex', 'strand', 'becalm1', 'becalm2', 'becalm3', 'coldside1', 'coldside2'],
      steps: [
        [DAY2, [at('hw_hall', 'odalys'), at('halfway', 'bram2'), at('halfway', 'pim2'), 'halfway:20,14', at('hw_vex', 'vex'), at('strand', 'rower'), at('coldside2', 'penumbra'), at('coldside2', 'longsleep')], [at('becalm1', 'n_bec1')]],
        [[...DAY2, 'met_halfway', 'b_bosun', 'b_eel'], [at('becalm3', 'doldrum'), at('strand', 'bosun'), at('coldside1', 'mooneel')], []],
      ],
      end: [...DAY2, 'met_halfway', 'beat_doldrum'],
    },
    {
      name: 'chapter 3', from: { map: 'oldharbour', x: 17, y: 30 },
      maps: ['oldharbour', 'solenne', 'sol_clock', 'sol_shop', 'sol_lio', 'sol_guard', 'cistern1', 'cistern2'],
      within: ['oldharbour', 'solenne', 'sol_clock', 'sol_shop', 'sol_lio', 'sol_guard', 'cistern1', 'cistern2'],
      steps: [
        // whoever speaks in what comes next has to have joined first
        [['ch3_start'], [at('oldharbour', 'teo'), at('oldharbour', 'halla'), at('oldharbour', 'bram3'), 'oldharbour:21,14'], ['cistern1:17,30', at('cistern1', 'n_cis1'), at('solenne', 'juno')]],
        [['ch3_start', 'teo_joined'], [at('solenne', 'juno'), at('solenne', 'doorguard'), at('sol_lio', 'lio')], ['meridian1:16,26']],
        [['ch3_start', 'teo_joined', 'lio_quest', 'b_drain', 'b_taxman'], [at('cistern1', 'lioshade'), at('cistern2', 'drain'), at('solenne', 'taxman')], []],
        [['ch3_start', 'north_open', 'beat_aurel'], ['oldharbour:18,2', 'solenne:21,8'], []],
        // repairs must not wall anybody in
        [['ch3_start', 'north_open', 'beat_aurel', 'hb_kitchen', 'hb_forge', 'hb_clock', 'ch3_done', 'pen_done'], [at('oldharbour', 'pim4'), at('oldharbour', 'halla2'), at('oldharbour', 'ysolt3'), at('oldharbour', 'pen3')], []],
      ],
      end: ['ch3_start', 'teo_joined', 'north_open', 'beat_aurel', 'beat_engine', 'lio_quest'],
    },
    {
      name: 'chapter 3, indoors', from: { map: 'meridian1', x: 16, y: 27 }, maps: ['meridian1', 'meridian2', 'meridian3'], within: ['meridian1', 'meridian2', 'meridian3'],
      steps: [[['beat_aurel'], [at('meridian3', 'engine'), at('meridian3', 'ysolt'), at('meridian2', 'clerk')], []]], end: ['beat_aurel', 'beat_engine'],
    },
    {
      name: 'chapter 4', from: { map: 'flats', x: 31, y: 38 }, maps: ['flats', 'sill', 'sill_shop', 'sill_kiln', 'glasscave', 'coolhall'], within: ['flats', 'sill', 'sill_shop', 'sill_kiln', 'glasscave', 'coolhall'],
      steps: [
        [['ch4_start'], [at('flats', 'dunn'), at('sill', 'oda'), at('sill', 'tamsin'), 'sill_kiln:6,5', 'flats:22,3', at('glasscave', 'undertow'), at('coolhall', 'n_coo4')], ['flats:22,2']],
        [['ch4_start', 'met_sill', 'b_devil', 'b_thorn'], [at('flats', 'devil'), at('flats', 'thorn'), 'flats:22,2'], []],
        [['ch4_start', 'met_sill', 'beat_undertow', 'beat_glass'], ['glasscave:29,5'], []],
      ],
      end: ['ch4_start', 'met_sill', 'beat_undertow', 'beat_glass'],
    },
    { name: 'chapter 4, the first mirrors', from: { map: 'ftower1', x: 16, y: 25 }, maps: ['ftower1'], within: ['ftower1'], steps: [[['met_sill'], ['ftower1:16,3'], []]], end: ['met_sill'] },
    { name: 'chapter 4, the second mirrors', from: { map: 'ftower1b', x: 14, y: 30 }, maps: ['ftower1b'], within: ['ftower1b'], steps: [[['met_sill'], ['ftower1b:14,3'], []]], end: ['met_sill'] },
    {
      name: 'chapter 4, the top of the tower', from: { map: 'ftower2', x: 18, y: 31 }, maps: ['ftower2', 'ftower3'], within: ['ftower2', 'ftower3'],
      steps: [[['met_sill'], [at('ftower3', 'burning')], []], [['met_sill', 'beat_glass'], [at('ftower3', 'oda2')], []]], end: ['met_sill', 'beat_glass'],
    },
    {
      name: 'chapter 5', from: { map: 'orchard', x: 24, y: 41 }, maps: ['orchard', 'eventide', 'ev_ward', 'ev_shop', 'ev_ilse'], within: ['orchard', 'eventide', 'ev_ward', 'ev_shop', 'ev_ilse'],
      steps: [
        [['ch5_start'], [at('orchard', 'dunn2'), at('eventide', 'wenna'), at('eventide', 'ilse'), at('eventide', 'rowan'), 'orchard:39,21', 'orchard:31,30'], ['orchard:22,7']],
        [['ch5_start', 'beat_queen', 'honey_given', 'b_magpie', 'b_fly'], [at('orchard', 'magpie'), at('orchard', 'kite'), 'orchard:22,7'], []],
        [['ch5_start', 'beat_queen', 'honey_given', 'beat_ever', 'ch5_done'], [at('eventide', 'ilse3')], []],
      ],
      end: ['ch5_start', 'beat_queen', 'honey_given', 'beat_ever'],
    },
    { name: 'chapter 5, the hive', from: { map: 'hive', x: 18, y: 32 }, maps: ['hive'], within: ['hive'], steps: [[['ch5_start'], [at('hive', 'queen')], []], [['beat_queen'], [at('hive', 'n_hiv3')], []]], end: ['ch5_start'] },
    { name: 'chapter 5, the cellar', from: { map: 'cellar5', x: 8, y: 46 }, maps: ['cellar5'], within: ['cellar5'], steps: [[['ch5_start'], [at('cellar5', 'n_cel2')], []]], end: ['ch5_start'] },
    {
      name: 'chapter 5, the tree', from: { map: 'trunk1', x: 17, y: 31 }, maps: ['trunk1', 'trunk2', 'trunk3'], within: ['trunk1', 'trunk2', 'trunk3'],
      steps: [[['honey_given'], [at('trunk3', 'everbloom')], []], [['honey_given', 'beat_ever'], [at('trunk3', 'ilse2'), at('trunk3', 'rowan2')], []]], end: ['honey_given', 'beat_ever'],
    },
    {
      name: 'chapter 6', from: { map: 'under', x: 26, y: 40 }, maps: ['under', 'ennelos', 'en_play', 'en_shop', 'en_school', 'en_lady', 'stillwater'], within: ['under', 'ennelos', 'en_play', 'en_shop', 'en_school', 'en_lady', 'stillwater'],
      steps: [
        [['ch6_start'], [at('under', 'pen6'), at('ennelos', 'tarry'), at('ennelos', 'second'), at('ennelos', 'umber'), at('stillwater', 'dwindle'), 'under:24,6'], ['under:24,5']],
        [['ch6_start', 'met_ennelos', 'hide_quest', 'b_play', 'b_ink'], [at('under', 'snuffer'), at('under', 'hid1'), at('under', 'hid2'), at('under', 'hid3'), at('en_play', 'understudy'), at('stillwater', 'inkwell')], []],
        [['ch6_start', 'met_ennelos', 'nadir_open'], ['under:24,5'], []],
      ],
      end: ['ch6_start', 'met_ennelos', 'hide_quest', 'nadir_open'],
    },
    {
      name: 'chapter 6, downstairs', from: { map: 'nadir1', x: 19, y: 31 }, maps: ['nadir1', 'nadir2', 'nadir3'], within: ['nadir1', 'nadir2', 'nadir3'],
      steps: [[['nadir_open'], [at('nadir3', 'sunshade')], []], [['nadir_open', 'beat_sunshade'], [at('nadir3', 'tarry3')], []]], end: ['nadir_open', 'beat_sunshade'],
    },
    {
      name: 'chapter 7', from: { map: 'avenue', x: 23, y: 46 }, maps: ['avenue', 'downstairs', 'dn_kitchen', 'dn_shop', 'dn_beds', 'maze7'], within: ['avenue', 'downstairs', 'dn_kitchen', 'dn_shop', 'dn_beds', 'maze7'],
      steps: [
        [['ch7_start'], [at('downstairs', 'thimble'), at('avenue', 'aurel7'), at('avenue', 'hobb'), 'avenue:22,6', 'avenue:44,18'], ['avenue:22,5', 'avenue:45,18']],
        [['ch7_start', 'met_thimble', 'maze_open', 'walk_quest', 'b_peacock', 'b_lion'], [at('maze7', 'majordomo'), at('avenue', 'walk1'), at('maze7', 'walk2'), at('maze7', 'walk3'), at('avenue', 'peacock'), at('avenue', 'hedgelion')], ['avenue:22,5']],
        [['ch7_start', 'met_thimble', 'maze_open', 'dinner_open'], ['avenue:22,5'], []],
        [['ch7_start', 'met_thimble', 'maze_open', 'dinner_open', 'dinner_done', 'ch7_done'], [at('avenue', 'aurel7'), at('downstairs', 'thimble')], []],
      ],
      end: ['ch7_start', 'met_thimble', 'maze_open', 'walk_quest', 'dinner_open'],
    },
    {
      name: 'chapter 7, the house', from: { map: 'hall7', x: 13, y: 18 }, maps: ['hall7', 'dream1', 'dream2', 'dream3'], within: ['hall7', 'dream1', 'dream2', 'dream3'],
      steps: [[['dinner_open'], [at('hall7', 'hal7'), 'hall7:13,3'], ['hall7:13,2']], [['dinner_open', 'dinner_done'], [at('dream3', 'firstnight')], []], [['dinner_open', 'dinner_done', 'beat_firstnight'], [at('dream3', 'little')], []]], end: ['dinner_open', 'dinner_done', 'beat_firstnight'],
    },
    {
      name: 'chapter 8, the coast', from: { map: 'darkcoast', x: 21, y: 38 }, maps: ['darkcoast', 'owlight', 'ow_hall', 'ow_shop', 'ow_inn'], within: ['darkcoast', 'owlight', 'ow_hall', 'ow_shop', 'ow_inn'],
      steps: [
        [['ch8_start'], [at('ow_hall', 'ebba'), at('darkcoast', 'bram8'), 'darkcoast:18,5'], ['darkcoast:40,13']],
        [['ch8_start', 'at_song'], [at('ow_hall', 'ebba')], []],
        [['ch8_start', 'stair_open', 'b_wreck', 'lamp_quest'], [at('darkcoast', 'wrecklight'), 'darkcoast:8,36', 'darkcoast:26,12', 'darkcoast:43,31'], ['darkcoast:40,13']],
        [['ch8_start', 'stair_open', 'beat_lure'], ['darkcoast:40,13', at('darkcoast', 'bram8'), 'darkcoast:43,31'], []],
      ],
      end: ['ch8_start', 'stair_open', 'beat_lure'],
    },
    {
      name: 'chapter 8, the stair', from: { map: 'stair1', x: 19, y: 35 }, maps: ['stair1', 'stair2'], within: ['stair1', 'stair2'],
      steps: [[['stair_open'], [at('stair2', 'lamplure')], []]], end: ['stair_open'],
    },
    {
      name: 'chapter 8, aboard', from: { map: 'moon1', x: 20, y: 34 }, maps: ['moon1', 'moon2', 'moon3'], within: ['moon1', 'moon2', 'moon3'],
      steps: [[['beat_lure', 'b_hare'], [at('moon1', 'moon'), at('moon2', 'moonhare'), at('moon3', 'darkmoon')], []], [['beat_lure', 'beat_dark', 'choir_up'], [at('moon1', 'moon')], []]], end: ['beat_lure', 'beat_dark'],
    },
    {
      name: 'chapter 9', from: { map: 'cloudroad', x: 23, y: 39 }, maps: ['cloudroad', 'loft', 'lf_shop', 'lf_inn'], within: ['cloudroad', 'loft', 'lf_shop', 'lf_inn'],
      steps: [
        [['ch9_start'], [at('loft', 'fettle'), 'cloudroad:41,18', 'cloudroad:23,41'], ['cloudroad:22,5', at('cloudroad', 'n_sky2')]],
        [['ch9_start', 'met_fettle', 'b_kite', 'b_thunder'], [at('cloudroad', 'bigkite'), at('cloudroad', 'thunderhead')], ['cloudroad:22,5']],
        [['ch9_start', 'met_fettle', 'beat_cock'], ['cloudroad:22,5', at('cloudroad', 'n_sky2')], []],
      ],
      end: ['ch9_start', 'met_fettle', 'beat_cock', 'ch9_done'],
    },
    {
      name: 'chapter 9, the gardens', from: { map: 'garden1', x: 18, y: 31 }, maps: ['garden1', 'garden2', 'garden3'], within: ['garden1', 'garden2', 'garden3'],
      steps: [[['met_fettle'], [at('garden3', 'weathercock')], []]], end: ['met_fettle'],
    },
    {
      name: 'chapter 9, the palace', from: { map: 'noon1', x: 18, y: 29 }, maps: ['noon1', 'noon2', 'noon3'], within: ['noon1', 'noon2', 'noon3'],
      steps: [[['beat_cock'], [at('noon3', 'likeness'), at('noon1', 'hal9')], []]], end: ['beat_cock'],
    },
    {
      name: 'chapter 10', from: { map: 'westway', x: 46, y: 22 }, maps: ['westway', 'dimpsey', 'dm_shop', 'dm_inn'], within: ['westway', 'dimpsey', 'dm_shop', 'dm_inn'],
      steps: [
        [['ch10_start'], [at('dimpsey', 'madder'), at('westway', 'noonA'), 'westway:12,5', 'westway:0,21'], []],
        [['ch10_start', 'met_madder', 'b_owl', 'b_dog', 'cricket_quest'], [at('westway', 'nightowl'), at('westway', 'longdog'), at('westway', 'crickA'), at('dimpsey', 'crickC'), at('dimpsey', 'twill')], []],
      ],
      end: ['ch10_start', 'met_madder', 'crickets_done'],
    },
    {
      name: 'chapter 10, the works', from: { map: 'works1', x: 18, y: 28 }, maps: ['works1', 'works2', 'works3'], within: ['works1', 'works2', 'works3'],
      steps: [[['met_madder'], [at('works3', 'fiveminutes'), at('works2', 'crickB')], []]], end: ['met_madder'],
    },
    {
      name: 'chapter 10, the end of the road', from: { map: 'edge', x: 9, y: 14 }, maps: ['edge', 'sunhouse1', 'sunhouse2', 'sunhouse3'], within: ['edge', 'sunhouse1', 'sunhouse2', 'sunhouse3'],
      steps: [
        [['stop4', 'house_open'], [at('sunhouse2', 'tidying'), at('edge', 'bramE'), at('edge', 'moonE')], [at('sunhouse3', 'longnight')]],
        [['stop4', 'house_open', 'beat_tidy'], [at('sunhouse3', 'longnight')], []],
      ],
      end: ['stop4', 'house_open', 'beat_tidy'],
    },
  ];
  it('no foe that walks about waits within three tiles of where a door, a stair or a kite sets the party down', () => {
    // and where a scene does
    const lands: Record<string, { x: number; y: number }[]> = { helping: [{ x: 10, y: 13 }] };
    const land = (map: string, x: number, y: number) => (lands[map] ??= []).push({ x, y });
    for (const m of Object.values(NOON_MAPS)) {
      for (const w of [...m.warps, ...(m.exit ? [m.exit] : [])]) land(w.to, w.tx, w.ty);
      for (const r of m.rides ?? []) for (const p of [r.on, r.off]) if (p) land(m.id, p[0], p[1]);
    }
    for (const m of Object.values(NOON_MAPS)) for (const f of m.foes ?? []) {
      if (f.still) continue;
      for (const p of lands[m.id] ?? []) expect(Math.abs(p.x - f.x) + Math.abs(p.y - f.y), `${m.id} ${f.id} from ${p.x},${p.y}`).toBeGreaterThan(3);
    }
  });
  it('every map belongs to a chapter here', () => {
    expect(CHAPTERS.flatMap((c) => c.maps).sort()).toEqual(Object.keys(NOON_MAPS).sort());
  });
  describe.each(CHAPTERS)('$name', ({ from, maps: ids, steps, end, within }) => {
    it('opens up in the order the story tells it', () => {
      for (const [flags, want, not] of steps) {
        const r = explore(flags, from, undefined, within);
        expect(missing(r, want), flags.at(-1)).toEqual([]);
        expect(not.filter((n) => r.touched.has(n)), flags.at(-1)).toEqual([]);
        expect(r.stuck, `${flags.at(-1)}: stuck`).toEqual([]);
        expect(r.crushed, `${flags.at(-1)}: standing on a shadow that moves away`).toEqual([]);
      }
    }, 30_000);
    it('has every chest, person and lever in reach by the end', () => {
      const r = explore(end, from, undefined, within);
      const f = new Set(end);
      const want = ids.map((i) => NOON_MAPS[i]).flatMap((m) => [...m.chests, ...(m.levers ?? []), ...m.npcs.filter((n) => on(n, f)), ...(m.objects ?? []).filter((o) => !o.emptyIf)].map((o) => `${m.id}:${o.x},${o.y}`));
      expect(missing(r, want)).toEqual([]);
    });
  });
  it.each([['light3', ['started', 'met_tobin', 'smudge'], { map: 'pw_home', x: 7, y: 5 }, 2], ['becalm2', [...DAY2, 'met_halfway'], { map: 'halfway', x: 16, y: 26 }, 1], ['becalm3', [...DAY2, 'met_halfway'], { map: 'halfway', x: 16, y: 26 }, 3], ['cistern2', ['ch3_start'], { map: 'cistern1', x: 17, y: 31 }, 1], ['meridian3', ['beat_aurel'], { map: 'meridian1', x: 16, y: 27 }, 1], ['ftower3', ['met_sill'], { map: 'ftower2', x: 18, y: 31 }, 3], ['trunk3', ['honey_given'], { map: 'trunk2', x: 19, y: 32 }, 2], ['nadir3', ['nadir_open'], { map: 'nadir1', x: 19, y: 31 }, 2], ['stair2', ['stair_open'], { map: 'stair1', x: 19, y: 35 }, 2]] as [string, string[], { map: string; x: number; y: number }, number][])('%s is shut until some levers are pulled', (goal, flags, from, n) => {
    const seen = [...explore(flags, from, `${goal}:-1,-1`, CHAPTERS.find((c) => c.maps.includes(goal))!.maps).seen.values()].filter((s) => s.map === goal);
    expect(seen.length).toBeGreaterThan(0);
    expect(Math.min(...seen.map((s) => s.l.length))).toBeGreaterThanOrEqual(n);
  }, 30_000);
});

describe('puzzles that take several pulls', () => {
  const pulls = (from: { map: string; x: number; y: number }, map: string, id: string) => {
    const goal = NOON_MAPS[map].foes!.find((f) => f.id === id)!;
    const way = route(['stair_open', 'beat_lure', 'b_hare', 'beat_cock'], { ...from, l: [] }, map, goal.x, goal.y);
    return way.filter((p, i) => i && p.l.join() !== way[i - 1].l.join()).length;
  };
  it('the Drowned Stair and the Moon each want some thinking', () => {
    expect(pulls({ map: 'stair1', x: 19, y: 35 }, 'stair2', 'lamplure')).toBeGreaterThanOrEqual(6);
    expect(pulls({ map: 'moon1', x: 20, y: 34 }, 'moon3', 'darkmoon')).toBeGreaterThanOrEqual(6);
  });
  it('so do the Gardens\' winds and the palace\'s gongs', () => {
    expect(pulls({ map: 'garden1', x: 18, y: 31 }, 'garden3', 'weathercock')).toBeGreaterThanOrEqual(3);
    expect(pulls({ map: 'noon1', x: 18, y: 29 }, 'noon3', 'likeness')).toBeGreaterThanOrEqual(8);
  }, 60000);
  it('so do the floors with one plan of their own', () => {
    const to = (from: { map: string; x: number; y: number }, next: string, story: string[]) => {
      const w = NOON_MAPS[from.map].warps.find((q) => q.to === next)!;
      const way = route(story, { ...from, l: [] }, from.map, w.x, w.y);
      return way.filter((p, i) => i && p.l.join() !== way[i - 1].l.join()).length;
    };
    expect(to({ map: 'dream1', x: 19, y: 31 }, 'dream2', ['dinner_done'])).toBeGreaterThanOrEqual(5);
    expect(to({ map: 'works2', x: 18, y: 28 }, 'works3', ['met_madder'])).toBeGreaterThanOrEqual(7);
    expect(to({ map: 'noon2', x: 21, y: 27 }, 'noon3', ['beat_cock'])).toBeGreaterThanOrEqual(5);
    expect(to({ map: 'sunhouse2', x: 6, y: 27 }, 'sunhouse3', ['house_open', 'beat_tidy'])).toBeGreaterThanOrEqual(6);
  }, 60000);
});

describe('the quest log', () => {
  it('always has a next step until the story so far is over', () => {
    const st = newGame();
    const order = ['started', 'met_tobin', 'light_locked', 'smudge', 'saw_lever', 'beat_wickmoth', 'ch1_done', 'ch2_start', 'storm', 'landed', 'met_halfway', 'saw_becalm', 'saw_doldrum', 'beat_doldrum', 'wind_back'];
    for (const f of order) {
      st.flags.push(f);
      expect(questLog(st)[0], f).toMatchObject({ done: false, side: false });
    }
    for (const f of ['ch2_done', 'ch3_start', 'saw_harbour', 'teo_joined', 'saw_shop', 'juno_city', 'beat_aurel', 'beat_engine']) {
      st.flags.push(f);
      expect(questLog(st)[0], f).toMatchObject({ title: 'The City of Noon', done: false });
    }
    for (const f of ['ch3_done', 'saw_flats', 'met_sill', 'saw_ftower', 'beat_glass']) {
      st.flags.push(f);
      expect(questLog(st)[0], f).toMatchObject({ title: 'The Glass Flats', done: false });
    }
    for (const f of ['ch4_done', 'saw_orchard', 'met_eventide', 'beat_queen', 'honey_given', 'beat_ever']) {
      st.flags.push(f);
      expect(questLog(st)[0], f).toMatchObject({ title: 'The Tall Orchard', done: false });
    }
    for (const f of ['ch5_done', 'saw_under', 'met_ennelos', 'nadir_open', 'beat_sunshade']) {
      st.flags.push(f);
      expect(questLog(st)[0], f).toMatchObject({ title: 'The Undershade', done: false });
    }
    for (const f of ['ch6_done', 'saw_avenue', 'met_thimble', 'maze_open', 'beat_major', 'dinner_open', 'dinner_done', 'beat_firstnight']) {
      st.flags.push(f);
      expect(questLog(st)[0], f).toMatchObject({ title: 'A Seat at the Table', done: false });
    }
    for (const f of ['ch7_done', 'saw_coast', 'met_ebba', 'saw_song', 'beat_lure', 'met_moon', 'beat_dark']) {
      st.flags.push(f);
      expect(questLog(st)[0], f).toMatchObject({ title: 'The Back of the World', done: false });
    }
    for (const f of ['ch8_done', 'saw_sky', 'saw_loft', 'met_fettle', 'beat_cock', 'saw_noon', 'met_hal9', 'beat_like']) {
      st.flags.push(f);
      expect(questLog(st)[0], f).toMatchObject({ title: 'The Top of the Sky', done: false });
    }
    for (const f of ['ch9_done', 'ch10_start', 'saw_dimpsey', 'met_madder', 'colors_on', 'stop1', 'saw_edge', 'beat_tidy', 'beat_night']) {
      st.flags.push(f);
      expect(questLog(st)[0], f).toMatchObject({ title: 'The Way Down', done: false });
    }
    st.flags.push('ch10_done');
    expect(questLog(st).filter((q) => !q.side && !q.done)).toEqual([]);
  });
  it('watches only flags that something sets', () => {
    const src = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'chair', 'ch7', 'ch8', 'ch9', 'ch10', 'invite'].map((c) => readFileSync(`src/noon/story/${c}.ts`, 'utf8')).join('\n');
    const used = [...readFileSync('src/noon/story/quests.ts', 'utf8').matchAll(/(?:until|from): '([^']+)'/g)].map((m) => m[1]);
    // set by name, by paying for repairs, or one of a bounty's three flags
    expect(used.filter((f) => !f.startsWith('chest:') && !src.includes(`'${f}')`) && !src.includes(`rebuild(c, '${f}'`) && !new RegExp(`(take|beat|paid|flag): '${f}'`).test(src))).toEqual([]);
  });
});

describe('floor plans', () => {
  // walkable ground they share, as is or turned over, at the best small shift
  const plan = (m: NoonMap) => m.rows.map((r, y) => [...r].map((_, x) => !cellAt(m, x, y, new Set()).solid));
  const alike = (a: boolean[][], b: boolean[][]) => {
    let best = 0;
    for (let dx = -2; dx <= 2; dx++)
      for (let dy = -2; dy <= 2; dy++) {
        let any = 0;
        let both = 0;
        for (let y = 0; y < Math.max(a.length, b.length); y++)
          for (let x = 0; x < Math.max(a[0].length, b[0].length); x++) {
            const p = a[y]?.[x] ?? false;
            const q = b[y + dy]?.[x + dx] ?? false;
            if (p || q) any++;
            if (p && q) both++;
          }
        best = Math.max(best, both / any);
      }
    return best;
  };
  it('no two towns or dungeon floors are the same place in other colors', () => {
    const all = Object.values(NOON_MAPS).filter((m) => m.kind !== 'interior').map((m) => ({ id: m.id, town: m.kind === 'town', g: plan(m) }));
    const same: string[] = [];
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1)) {
        if (a.town !== b.town) continue;
        const how = Math.max(...[b.g, b.g.map((r) => [...r].reverse()), [...b.g].reverse()].map((g) => alike(a.g, g)));
        if (how > 0.92) same.push(`${a.id} and ${b.id}: ${how.toFixed(2)}`);
      }
    });
    expect(same).toEqual([]);
  }, 60000);
});
