/** Ready-made starts for every chapter, so the later areas can be looked at without playing up to them. */
import { CH10_OPEN } from '../core/game/scripts10';
import { MAPS } from '../core/data/maps';
import { addItem, attune, healAll, newGame, newHero, raiseShards, setFlag, type GameState } from '../core/game/state';

interface Start {
  name: string;
  /** the main story's flags up to here, added to those of the chapters before */
  flags: string;
  party?: string[];
  level?: number;
  /** weapon and armour */
  gear?: Record<string, [string, string]>;
  /** shards at hand and the Shard Points on each */
  shards?: Record<string, number>;
  /** points of shards Morvane holds */
  taken?: Record<string, number>;
  bag?: Record<string, number>;
  gold?: number;
  at: [string, number, number, GameState['dir']];
  /** a scene to open with; otherwise the map's own arrival scene */
  then?: string;
}

const ALL = ['kael', 'lyra', 'tobin', 'vex'];

const EVERY: Start[] = [
  { name: 'Brindle', flags: '', at: ['kael_house', 4, 3, 'down'] },
  {
    name: 'Port Wyn', party: ['kael', 'lyra'], level: 5, gold: 600,
    flags: 'met_elder beat_mossback shard1 pass_open tut_tide tut_attune visited:brindle',
    gear: { kael: ['bronzesword', 'leather'], lyra: ['ashstaff', 'silkrobe'] },
    shards: { shard1: 20 }, bag: { tonic: 4, ether: 2, antidote: 2 }, at: ['wyn', 1, 11, 'right'],
  },
  {
    name: 'The Ashlands', party: ALL, level: 10, gold: 1500,
    flags: 'met_odile bridge_fixed vex_joined beat_stormwing shard2 chapter2_done visited:wyn',
    gear: { kael: ['steelsword', 'chain'], lyra: ['moonstaff', 'silkrobe'], tobin: ['holymace', 'scale'], vex: ['fang', 'scale'] },
    shards: { shard1: 110, shard2: 70 }, bag: { tonic: 6, ether: 4, antidote: 3, plume: 2, frostflask: 2 }, at: ['harbour_house', 4, 5, 'up'],
  },
  {
    name: 'The Hollow Mine', party: ALL, level: 14, gold: 3000,
    flags: 'ship_ready tut_ship cinder_met met_marra sluice_a sluice_b beat_pyreclaw keeperseal chapter3_done tut_bounty visited:cinder',
    gear: { kael: ['runeblade', 'plate'], lyra: ['moonstaff', 'sagerobe'], tobin: ['holymace', 'sagerobe'], vex: ['fang', 'shadowgarb'] },
    shards: { shard1: 220, shard2: 180 }, bag: { tonic: 8, ether: 5, antidote: 3, plume: 3, salve: 2 }, at: ['cinder_hall', 4, 3, 'right'],
  },
  {
    name: 'The Long Night', party: ALL, level: 20, gold: 6000,
    flags: 'mine_key tut_dawnart tut_campfire mine_entered mine_whispers mine_lever_a mine_lever_b mine_lever_c beat_rockworm beat_grimmald dusk_found met_greyfen met_reeve dusk_taken duskroad_open chapter4_done stolen:shard3 visited:greyfen',
    gear: { kael: ['mithrilsword', 'mithrilmail'], lyra: ['sorcstaff', 'mysticrobe'], tobin: ['runemace', 'mysticrobe'], vex: ['nightfang', 'nightgarb'] },
    shards: { shard1: 420, shard2: 380 }, taken: { shard3: 60 }, bag: { megatonic: 4, tonic: 8, hiether: 3, ether: 5, plume: 4, salve: 3 }, at: ['greyfen_inn', 5, 5, 'up'], then: 'innWake',
  },
  {
    name: 'Scattered', party: ALL, level: 22, gold: 9000,
    flags: 'ch4_woke ch5_start long_night siege_seen siege_a siege_b night_maren shards_taken stolen:shard1 stolen:shard2 thornveil_seen lantern_met ysolde_met siegeworks_seen siege_winch brazier_a brazier_b gallery_a gallery_b beat_sentinel beat_sable chapter5_done visited:lanternrest',
    gear: { kael: ['duskbane', 'nightplate'], lyra: ['lanternstaff', 'lampweave'], tobin: ['morningstar', 'lampweave'], vex: ['moonfang', 'shadeleather'] },
    shards: {}, taken: { shard1: 480, shard2: 440, shard3: 60 }, bag: { megatonic: 8, hiether: 6, plume: 5, salve: 4 }, at: ['lantern_hall', 4, 3, 'right'], then: 'ch6Begin',
  },
  {
    name: 'The Dawnforge', party: ALL, level: 25, gold: 14000,
    flags: 'ch6_start frostmarch_seen hearth_met met_thane vault_seen rime_a rime_b rime_c beat_rimehorn frost_found tidewell_met met_pell saltmere_seen archive_open archive_seen arch_a arch_b arch_c beat_murkmother tide_found reunited chapter6_done',
    gear: { kael: ['frostbrand', 'rimeplate'], lyra: ['tidestaff', 'pearlrobe'], tobin: ['glaciermace', 'snowcloak'], vex: ['coralknife', 'sharkskin'] },
    shards: { shard4: 200, shard5: 200 }, taken: { shard1: 520, shard2: 480, shard3: 60 }, bag: { megatonic: 10, hiether: 8, plume: 6, salve: 5, rimeflask: 3 }, at: ['lantern_hall', 4, 3, 'right'], then: 'ch7Begin',
  },
  {
    name: 'Vesperholt', party: ALL, level: 30, gold: 24000,
    flags: 'ch7_start isle_shown cullet_met met_ansa slag_seen slag_a slag_b slag_c beat_slagfather flame_taken reforged forge_seen bellows_a bellows_b bellows_open beat_twins mirror_a mirror_b mirror_c lens_open beat_glasswyrm shards_tier2 chapter7_done visited:cullet',
    gear: { kael: ['cullsword', 'annealplate'], lyra: ['blowpipe', 'spunrobe'], tobin: ['kilnmace', 'spunrobe'], vex: ['glassfang', 'ashleather'] },
    shards: { shard1: 700, shard2: 680, shard3: 600, shard4: 560, shard5: 620 }, bag: { megatonic: 12, hiether: 10, elixir: 2, plume: 8, salve: 5 }, at: ['cu_forge', 5, 5, 'up'], then: 'ch8Begin',
  },
  {
    name: 'Duskhold', party: ALL, level: 35, gold: 36000,
    flags: 'ch8_start vale_seen candle_met met_ansel manor_open grounds_seen garden_a garden_b beat_wray hall_seen beat_duet candle_sun candle_moon candle_bell candle_rose nursery_open upper_seen nursery_seen lyra_truth library_seen beat_codex read_journal clock_set plot_open plot_seen aldric_grave sanctum_seen sanct_a sanct_b sanct_c beat_shadow chapter8_done',
    gear: { kael: ['keepersteel', 'wardenplate'], lyra: ['vesperstaff', 'duskweave'], tobin: ['saintsbell_mace', 'duskweave'], vex: ['nightneedle', 'valewalker'] },
    shards: { shard1: 1150, shard2: 1100, shard3: 1050, shard4: 1000, shard5: 1050 }, bag: { megatonic: 15, hiether: 12, elixir: 4, plume: 9, salve: 6 }, at: ['lastlight', 14, 19, 'up'],
  },
  {
    name: 'Daybreak', party: ALL, level: 39, gold: 60000,
    flags: 'ch9_start gatehouse_key causeway_seen gatehouse_open iron_seen iron_a iron_b beat_chainwarden lamp_a lamp_b lamp_c lamp_d beat_lampeater silver_a silver_b silver_c beat_silver watch_open watch_seen beat_stoppedhour beat_morvane morvane_home chapter9_done',
    gear: { kael: ['allyblade', 'allyplate'], lyra: ['watchstaff', 'watchrobe'], tobin: ['campmace', 'watchrobe'], vex: ['scoutknife', 'scoutcoat'] },
    shards: { shard1: 1400, shard2: 1400, shard3: 1350, shard4: 1300, shard5: 1350 }, bag: { megatonic: 18, hiether: 14, elixir: 6, plume: 10, salve: 6 }, at: ['lastlight', 14, 19, 'up'], then: 'ch10Begin',
  },
];
/** The last one is listed once the main game has opened it. */
export const CHAPTERS = CH10_OPEN ? EVERY : EVERY.slice(0, 9);

/** Who carries which shard when there are enough to go round. */
const HOLDER: Record<string, string> = { shard1: 'kael', shard2: 'vex', shard3: 'tobin', shard5: 'lyra' };
const CHARMS = ['ring', 'charm', 'heartstone', 'huntereye'];

/** A game standing at the start of chapter `n` (from 1), as a player who followed the main story would have it. */
export function chapterStart(n: number): { st: GameState; then?: string } {
  const c = CHAPTERS[n - 1];
  const st = newGame();
  if (n === 1) return { st };
  for (const q of CHAPTERS.slice(0, n)) for (const f of q.flags.split(' ')) if (f) setFlag(st, f);
  st.party = c.party!.map((id) => newHero(id, c.level));
  st.party.forEach((h, i) => (h.equip = { weapon: c.gear![h.id][0], armor: c.gear![h.id][1], accessory: n > 3 ? CHARMS[i > 1 ? 3 : 2] : CHARMS[0] }));
  st.gold = c.gold!;
  st.inv = { herb: 5, ...c.bag };
  st.shardSp = { ...c.taken, ...c.shards };
  for (const id of Object.keys(c.shards!)) addItem(st, id);
  if (n > 2) st.ship = { x: 37, y: 22 };
  if (n === 3) delete st.ship;
  if (n === 4) addItem(st, 'keeperseal');
  if (st.flags.includes('shards_tier2')) raiseShards(st);
  for (const id of Object.keys(c.shards!)) {
    const who = n === 7 ? { shard4: 'kael', shard5: 'lyra' }[id] : HOLDER[id];
    if (who && st.party.some((h) => h.id === who)) attune(st, id, who);
  }
  if (n === 4) st.ship = shoreBy(28, 31);
  if (n === 8 || n === 5 || n === 6 || n === 7) st.ship = { x: 37, y: 22 };
  const [map, x, y, dir] = c.at;
  Object.assign(st, { map, x, y, dir });
  healAll(st);
  return { st, then: c.then };
}

/** The sea tile nearest to a place on the world map, for mooring the ship. */
function shoreBy(x: number, y: number) {
  const rows = MAPS.world.rows;
  let best = { x: 37, y: 22 };
  let d = 1e9;
  rows.forEach((r, j) => [...r].forEach((ch, i) => {
    const e = Math.hypot(i - x, j - y);
    if (ch === '~' && e < d) (d = e), (best = { x: i, y: j });
  }));
  return best;
}
