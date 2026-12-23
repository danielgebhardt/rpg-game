/**
 * Starting at a later chapter: a party of the level and gear the balance tests expect (tests/chapter*.test.ts,
 * tests/sim7.ts), every earlier story flag, the shards where the story puts them, and side quests left to do.
 */
import { PAIRS, bondFlag } from '../../../../src/data/bonds';
import { ITEMS } from '../../../../src/data/items';
import type { Dir } from '../../../../src/data/maps';
import { LASTLIGHT_AT } from '../../../../src/data/maps9';
import { SHIP_HOME } from '../../../../src/game/scripts3';
import { setGame } from '../../../../src/game/session';
import { addItem, canEquip, healAll, newGame, newHero, raiseShards, setFlag } from '../../../../src/game/state';

interface Start {
  name: string;
  place: string;
  at: { map: string; x: number; y: number; dir: Dir };
  level: number;
  party?: string[];
  gear: string[];
  bag: Record<string, number>;
  gold: number;
  /** who carries which shard, and its points */
  held: Record<string, [string, number]>;
  /** points of shards nobody is holding (in the bag or stolen) */
  loose?: Record<string, number>;
  /** a scene to open with, where the chapter has one */
  then?: string;
}

/** What each chapter leaves behind in `flags`, side quests apart. */
const DONE: Record<number, string> = {
  1: 'met_elder beat_mossback shard1 tut_tide tut_attune pass_open visited:brindle',
  2: 'met_odile bridge_fixed vex_joined beat_stormwing shard2 chapter2_done visited:wyn',
  3: 'ship_ready tut_ship cinder_met met_marra sluice_a sluice_b beat_pyreclaw keeperseal chapter3_done visited:cinder',
  4: 'mine_key mine_entered mine_lever_a mine_lever_b mine_lever_c mine_whispers beat_rockworm beat_grimmald dusk_found met_greyfen met_reeve dusk_taken duskroad_open chapter4_done ch4_woke tut_campfire tut_dawnart visited:greyfen',
  5: 'ch5_start long_night siege_seen siege_a siege_b night_maren shards_taken stolen:shard1 stolen:shard2 stolen:shard3 thornveil_seen lantern_met ysolde_met siegeworks_seen siege_winch brazier_a brazier_b gallery_a gallery_b beat_sentinel beat_sable chapter5_done visited:lanternrest',
  6: 'ch6_start split frostmarch_seen hearth_met met_thane vault_seen rime_a rime_b rime_c beat_rimehorn frost_found tidewell_met met_pell saltmere_seen archive_open archive_seen arch_a arch_b arch_c beat_murkmother tide_found reunited chapter6_done',
  7: 'ch7_start isle_shown cullet_met met_ansa slag_seen slag_a slag_b slag_c beat_slagfather flame_taken reforged forge_seen bellows_a bellows_b bellows_open beat_twins mirror_a mirror_b mirror_c lens_open beat_glasswyrm shards_tier2 chapter7_done visited:cullet',
  8: 'ch8_start vale_seen candle_met met_ansel manor_open grounds_seen garden_a garden_b hall_seen beat_wray beat_duet upper_seen candle_sun candle_moon candle_bell candle_rose nursery_open nursery_seen lyra_truth library_seen beat_codex read_journal clock_set plot_open plot_seen aldric_grave sanctum_seen sanct_a sanct_b sanct_c beat_shadow chapter8_done',
};

const FOUR = ['kael', 'lyra', 'tobin', 'vex'];
const GREYFEN = ['mithrilsword', 'sorcstaff', 'runemace', 'nightfang', 'mithrilmail', 'mysticrobe', 'nightgarb', 'huntereye', 'moonstone'];
const LANTERN = ['duskbane', 'lanternstaff', 'morningstar', 'moonfang', 'nightplate', 'lampweave', 'shadeleather', 'lanterncharm'];
const CH6 = ['frostbrand', 'wintersedge', 'glaciermace', 'rimeplate', 'snowcloak', 'tidestaff', 'coralknife', 'pearlrobe', 'sharkskin', 'tidecharm'];
const CH7 = ['cullsword', 'blowpipe', 'kilnmace', 'glassfang', 'annealplate', 'spunrobe', 'ashleather', 'lensring', 'forgegloves'];
const CH8 = ['keepersteel', 'vesperstaff', 'bellmace', 'nightneedle', 'stewardplate', 'vesperrobe', 'ridingleather', 'candlecharm'];

export const STARTS: Record<number, Start> = {
  2: {
    name: 'The Gale Shard', place: 'Port Wyn', at: { map: 'wyn', x: 1, y: 11, dir: 'right' }, level: 6, party: ['kael', 'lyra'],
    gear: ['bronzesword', 'ashstaff', 'leather', 'silkrobe', 'ring'], bag: { herb: 6, tonic: 2, antidote: 3, ether: 2 }, gold: 300, held: { kael: ['shard1', 60] },
  },
  3: {
    name: 'Across the Ember Sea', place: 'Port Wyn', at: { map: 'harbour_house', x: 4, y: 6, dir: 'up' }, level: 12,
    gear: ['steelsword', 'moonstaff', 'holymace', 'fang', 'chain', 'scale', 'silkrobe', 'charm'], bag: { herb: 5, tonic: 6, antidote: 3, ether: 3, plume: 2 }, gold: 900, held: { kael: ['shard1', 600], vex: ['shard2', 200] },
  },
  4: {
    name: 'The Dusk Shard', place: 'Cinder Hamlet', at: { map: 'cinder_hall', x: 5, y: 7, dir: 'up' }, level: 15,
    gear: ['steelsword', 'moonstaff', 'holymace', 'fang', 'runeblade', 'plate', 'sagerobe', 'shadowgarb', 'amulet'], bag: { tonic: 8, salve: 2, ether: 4, plume: 2, frostflask: 3, keeperseal: 1 }, gold: 1500, held: { kael: ['shard1', 1200], vex: ['shard2', 700] },
  },
  5: {
    name: 'The Long Night', place: 'Greyfen', at: { map: 'greyfen_inn', x: 5, y: 5, dir: 'up' }, level: 18, then: 'ch5Begin',
    gear: GREYFEN, bag: { tonic: 8, megatonic: 4, salve: 3, ether: 4, hiether: 2, plume: 3, sunflask: 4, keeperseal: 1, minekey: 1 }, gold: 2500, held: { kael: ['shard1', 1500], vex: ['shard2', 800] },
  },
  6: {
    name: 'Scattered', place: 'Lanternrest', at: { map: 'lantern_hall', x: 5, y: 6, dir: 'up' }, level: 23, then: 'ch6Begin',
    gear: LANTERN, bag: { tonic: 6, megatonic: 10, salve: 3, hiether: 4, plume: 4, sunflask: 4, fireflask: 3, sablecrest: 1, keeperseal: 1, minekey: 1 }, gold: 5000, held: {}, loose: { shard1: 1600, shard2: 900, shard3: 250 },
  },
  7: {
    name: 'The Dawnforge', place: 'Lanternrest', at: { map: 'lantern_hall', x: 5, y: 6, dir: 'up' }, level: 25, then: 'ch7Begin',
    gear: CH6, bag: { megatonic: 10, plume: 4, rimeflask: 5, antidote: 8, hiether: 4, sablecrest: 1, keeperseal: 1, minekey: 1, archivekey: 1 }, gold: 8000, held: { kael: ['shard4', 260], lyra: ['shard5', 260] }, loose: { shard1: 1600, shard2: 900, shard3: 250 },
  },
  8: {
    name: 'Vesperholt', place: 'Cullet', at: { map: 'cu_forge', x: 5, y: 5, dir: 'up' }, level: 30, then: 'ch8Begin',
    gear: CH7, bag: { megatonic: 12, elixir: 2, plume: 5, rimeflask: 5, antidote: 8, hiether: 6, sablecrest: 1, keeperseal: 1, minekey: 1, archivekey: 1 }, gold: 15000,
    held: { kael: ['shard1', 980], lyra: ['shard3', 980], tobin: ['shard5', 980], vex: ['shard2', 980] }, loose: { shard4: 980 },
  },
  9: {
    name: 'Duskhold', place: 'Lastlight', at: { ...LASTLIGHT_AT }, level: 37,
    gear: CH8, bag: { megatonic: 15, elixir: 4, plume: 6, rimeflask: 5, antidote: 8, hiether: 8, sablecrest: 1, keeperseal: 1, minekey: 1, archivekey: 1, ironkey: 1, plotkey: 1 }, gold: 40000,
    held: { kael: ['shard1', 2200], lyra: ['shard3', 2200], tobin: ['shard5', 2200], vex: ['shard2', 2200] }, loose: { shard4: 2200 },
  },
};

const worth = (id: string) => Object.values(ITEMS[id].bonus ?? {}).reduce((n, v) => n + (v ?? 0), 0);

export const chapterList = () => Object.entries(STARTS).map(([n, s]) => ({ n: Number(n), name: s.name, place: s.place, level: s.level }));

/** Sets the running game up for the chapter; returns the scene to open with, if there is one. */
export function startChapter(n: number): string | undefined {
  const s = STARTS[n];
  if (!s) throw new Error(`no chapter ${n}`);
  const st = newGame();
  st.party = (s.party ?? FOUR).map((id) => newHero(id, id === 'vex' ? s.level - 1 : s.level));
  if (n >= 8) raiseShards(st);
  for (let c = 1; c < n; c++) for (const f of DONE[c].split(' ')) setFlag(st, f);
  if (n === 2) st.flags = st.flags.filter((f) => f !== 'visited:wyn');
  // every pair has had its first campfire talk by the end of chapter 4, so the Dawn Arts can be seen
  if (n >= 5) for (const p of PAIRS) setFlag(st, bondFlag(p.pair, 1));
  for (const h of st.party)
    for (const id of s.gear) {
      if (!canEquip(h.id, id)) continue;
      const slot = ITEMS[id].kind as 'weapon' | 'armor' | 'accessory';
      const old = h.equip[slot];
      if (!old || worth(id) >= worth(old)) h.equip[slot] = id;
    }
  st.inv = {};
  for (const [id, k] of Object.entries(s.bag)) addItem(st, id, k);
  for (const h of st.party) {
    const a = s.held[h.id];
    if (a) h.attuned = { id: a[0], sp: a[1] };
  }
  st.shardSp = { ...(s.loose ?? {}) };
  for (const id of ['shard1', 'shard2', 'shard3', 'shard4', 'shard5']) {
    const mine = Object.values(s.held).some((a) => a[0] === id) || (n >= 8 && s.loose?.[id] !== undefined);
    if (mine) addItem(st, id, 1);
  }
  st.gold = s.gold;
  if (n >= 4) st.ship = { ...SHIP_HOME };
  // the party has sailed to the Ashlands, and the ship waits there
  if (n === 4) st.ship = { x: 28, y: 26 };
  Object.assign(st, s.at);
  st.playtime = (n - 1) * 5400;
  healAll(st);
  setGame(st);
  return s.then;
}
