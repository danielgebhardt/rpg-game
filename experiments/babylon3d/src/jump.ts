/** Chapter select: a party, a bag and a story state that fit the start of each chapter. */
import { ITEMS } from '@game/data/items';
import { MAPS } from '@game/data/maps';
import { addItem, canEquip, healAll, newGame, newHero, raiseShards, type GameState } from '@game/game/state';

interface Start {
  at: [string, number, number, GameState['dir']];
  /** the script that opens the chapter, played on arrival */
  then?: string;
  level: number;
  party: string[];
  gear: string[];
  shards: Record<string, [string, number]>;
  bag: Record<string, number>;
  gold: number;
}
const ALL = ['kael', 'lyra', 'tobin', 'vex'];

/** Everything the story has done by the end of each chapter, in order. */
const DONE: string[] = [
  '',
  'tut_tide tut_attune met_elder beat_mossback shard1 pass_open visited:brindle',
  'met_odile bridge_fixed vex_joined beat_stormwing shard2 chapter2_done visited:wyn',
  'ship_ready tut_ship cinder_met met_marra sluice_a sluice_b beat_pyreclaw keeperseal chapter3_done tut_bounty visited:cinder',
  'mine_key hal_told mine_entered mine_whispers mine_lever_a mine_lever_b mine_lever_c beat_rockworm beat_grimmald dusk_found met_greyfen met_reeve dusk_taken chapter4_done duskroad_open tut_campfire tut_dawnart visited:greyfen',
  'ch4_woke ch5_start long_night siege_seen siege_a siege_b night_maren shards_taken stolen:shard1 stolen:shard2 stolen:shard3 thornveil_seen lantern_met ysolde_met siegeworks_seen siege_winch brazier_a brazier_b gallery_a gallery_b beat_sentinel beat_sable chapter5_done visited:lanternrest',
  'ch6_start split frostmarch_seen hearth_met met_thane vault_seen rime_a rime_b rime_c beat_rimehorn frost_found tidewell_met met_pell saltmere_seen archive_open archive_seen arch_a arch_b arch_c beat_murkmother tide_found reunited chapter6_done visited:hearthwick visited:tidewell',
  'ch7_start isle_shown cullet_met met_ansa slag_seen slag_a slag_b slag_c beat_slagfather flame_taken reforged forge_seen bellows_a bellows_b bellows_open beat_twins mirror_a mirror_b mirror_c lens_open beat_glasswyrm shards_tier2 chapter7_done visited:cullet',
  'ch8_start vale_seen candle_met met_ansel manor_open grounds_seen garden_a garden_b hall_seen beat_wray beat_duet upper_seen candle_sun candle_moon candle_bell candle_rose nursery_open nursery_seen lyra_truth library_seen beat_codex read_journal clock_set plot_open plot_seen aldric_grave sanctum_seen sanct_a sanct_b sanct_c beat_shadow chapter8_done visited:candlemere',
];

const FOUR: Start['shards'] = { kael: ['shard1', 980], lyra: ['shard3', 980], tobin: ['shard5', 980], vex: ['shard2', 980] };
const STARTS: Record<number, Start> = {
  2: { at: ['brindle', 15, 14, 'down'], level: 6, party: ['kael', 'lyra'], gear: ['bronzesword', 'ashstaff', 'leather', 'silkrobe', 'ring'], shards: { kael: ['shard1', 30] }, bag: { herb: 6, tonic: 2 }, gold: 300 },
  3: { at: ['harbour_house', 4, 4, 'up'], level: 11, party: ALL, gear: ['steelsword', 'moonstaff', 'holymace', 'fang', 'chain', 'silkrobe', 'scale', 'charm', 'bracer'], shards: { kael: ['shard1', 300], vex: ['shard2', 100] }, bag: { herb: 8, tonic: 8, ether: 4, antidote: 3, plume: 2 }, gold: 4000 },
  4: { at: ['cinder_hall', 5, 4, 'up'], level: 15, party: ALL, gear: ['steelsword', 'runeblade', 'moonstaff', 'holymace', 'fang', 'plate', 'sagerobe', 'shadowgarb', 'amulet', 'heartstone'], shards: { kael: ['shard1', 320], vex: ['shard2', 220] }, bag: { tonic: 10, ether: 5, antidote: 4, plume: 2 }, gold: 2500 },
  5: { at: ['greyfen_inn', 5, 5, 'up'], then: 'innWake', level: 20, party: ALL, gear: ['mithrilsword', 'sorcstaff', 'runemace', 'nightfang', 'mithrilmail', 'mysticrobe', 'nightgarb', 'huntereye', 'moonstone'], shards: { kael: ['shard1', 470], vex: ['shard2', 380] }, bag: { megatonic: 6, tonic: 8, ether: 6, antidote: 5, plume: 3 }, gold: 6000 },
  6: { at: ['lantern_hall', 5, 5, 'up'], then: 'ch6Begin', level: 23, party: ALL, gear: ['duskbane', 'lanternstaff', 'morningstar', 'moonfang', 'nightplate', 'lampweave', 'shadeleather', 'huntereye', 'lanterncharm'], shards: {}, bag: { megatonic: 8, tonic: 8, ether: 8, antidote: 6, plume: 4 }, gold: 9000 },
  7: { at: ['lantern_hall', 5, 5, 'up'], then: 'ch7Begin', level: 26, party: ALL, gear: ['wintersedge', 'glaciermace', 'rimeplate', 'snowcloak', 'tidestaff', 'gullsdue', 'pearlrobe', 'sharkskin', 'tidecharm', 'frostfang'], shards: { kael: ['shard4', 260], lyra: ['shard5', 260] }, bag: { megatonic: 10, hiether: 4, ether: 6, rimeflask: 4, antidote: 6, plume: 4 }, gold: 15000 },
  8: { at: ['cullet', 15, 13, 'up'], then: 'ch8Begin', level: 31, party: ALL, gear: ['cullsword', 'blowpipe', 'kilnmace', 'glassfang', 'annealplate', 'spunrobe', 'ashleather', 'lensring', 'forgegloves'], shards: FOUR, bag: { megatonic: 12, hiether: 6, rimeflask: 4, antidote: 6, plume: 5 }, gold: 30000 },
  9: { at: ['lastlight', 14, 18, 'up'], level: 36, party: ALL, gear: ['keepersteel', 'vesperstaff', 'saintsbell_mace', 'nightneedle', 'wardenplate', 'duskweave', 'valewalker', 'candlemerechime', 'firstbell', 'eliannering', 'duskwardcharm'], shards: { kael: ['shard1', 2200], lyra: ['shard3', 2200], tobin: ['shard5', 2200], vex: ['shard2', 2200] }, bag: { megatonic: 15, hiether: 8, rimeflask: 5, antidote: 8, plume: 6 }, gold: 60000 },
};
export const LAST = Math.max(...Object.keys(STARTS).map(Number));

export const GEAR = (ch: number) => [...(STARTS[ch]?.gear ?? []), ...Object.keys(STARTS[ch]?.bag ?? {})];

/** The script that opens a chapter. */
export const chapterScript = (ch: number) => STARTS[ch]?.then;

export function chapterStart(ch: number): GameState {
  const st = newGame();
  const s = STARTS[ch];
  if (!s) return st;
  st.flags = DONE.slice(1, ch).flatMap((l) => l.split(' '));
  st.party = s.party.map((id) => newHero(id, s.level));
  st.gold = s.gold;
  st.inv = {};
  for (const [id, n] of Object.entries(s.bag)) if (ITEMS[id]) addItem(st, id, n);
  if (ch > 7) {
    raiseShards(st);
    for (const h of st.party) h.heart = true;
  }
  // which shards the party has: none are left after chapter 5, two after 6, all five from the Dawnforge on
  const have = ch === 2 ? [1] : ch < 5 ? [1, 2] : ch === 5 ? [1, 2] : ch === 6 ? [] : ch === 7 ? [4, 5] : [1, 2, 3, 4, 5];
  for (const n of have) st.inv['shard' + n] = 1;
  if (ch === 6 || ch === 7) st.shardSp = { shard1: 500, shard2: 420, shard3: 120 };
  if (ch > 7) st.shardSp = { shard4: 420 };
  for (const h of st.party) {
    const [id, sp] = s.shards[h.id] ?? [];
    if (id) h.attuned = { id, sp: sp! };
    for (const g of s.gear) {
      const it = ITEMS[g];
      if (it && canEquip(h.id, g)) h.equip[it.kind as 'weapon' | 'armor' | 'accessory'] = g;
    }
  }
  if (ch > 3) st.ship = shipHome();
  [st.map, st.x, st.y, st.dir] = s.at;
  healAll(st);
  return st;
}

/** Bram's ship, moored off the Cinder shore: the first water beside land near the hamlet. */
function shipHome() {
  const m = MAPS.world;
  const c = m.warps.find((w) => w.to === 'cinder')!;
  let best = { x: c.x, y: c.y }, d = 1e9;
  for (let y = 1; y < m.rows.length - 1; y++)
    for (let x = 1; x < m.rows[0].length - 1; x++) {
      if (m.rows[y][x] !== '~' || ![m.rows[y][x - 1], m.rows[y][x + 1], m.rows[y - 1][x], m.rows[y + 1][x]].some((t) => t !== '~')) continue;
      const q = Math.hypot(x - c.x, y - c.y);
      if (q < d) [best, d] = [{ x, y }, q];
    }
  return best;
}
