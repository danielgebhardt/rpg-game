/**
 * Chapter 9, Duskhold: the Black Causeway, the five floors of the keep, and the optional Rider's stables and the
 * Answering Well. Four heroes of about level 37-40, the cap (tests/chapter9.test.ts). Every boss has a trick of its own
 * (bossmech.ts): chains, a veil that goes by the Tide, a clock that takes blows back, a mark, an echo, and a man
 * fighting what is inside him.
 */
import type { EnemyDef } from './enemies';

const e = (d: EnemyDef) => d;

export const ENEMIES9: EnemyDef[] = [
  // ---------------------------------------------------------------- the Black Causeway
  e({ id: 'roadwarden', name: 'Road Warden', art: 'knight', tint: 0x4a4458, hp: 1700, atk: 124, def: 56, mag: 12, spd: 18, xp: 560, gold: 260, weak: ['bolt'], resist: ['dark'], moves: [['attack', 3], ['tackle', 1]], drop: ['megatonic', 0.15], stance: { kind: 'blades', every: 3, first: true, blades: 'The warden stands behind its blade.' }, steal: 'megatonic' }),
  e({ id: 'sootdrake', name: 'Soot Drake', art: 'drake', tint: 0x5a4048, hp: 1800, atk: 122, def: 42, mag: 64, spd: 24, xp: 590, gold: 270, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['sootbreath', 1]], drop: ['megatonic', 0.12], steal: 'salve' }),
  e({ id: 'glassvulture', name: 'Glass Vulture', art: 'harpy', tint: 0x7a6aa0, hp: 1250, atk: 118, def: 36, mag: 40, spd: 40, xp: 520, gold: 220, weak: ['bolt'], resist: ['dark'], moves: [['attack', 2], ['gust', 1]], steal: 'plume' }),
  // ---------------------------------------------------------------- the Iron Floor
  e({ id: 'gaoler', name: 'Iron Gaoler', art: 'golem', tint: 0x6a6a78, hp: 1950, atk: 126, def: 60, mag: 10, spd: 12, xp: 610, gold: 280, weak: ['bolt'], resist: ['fire'], moves: [['attack', 2], ['chainlash', 1]], drop: ['megatonic', 0.15], shell: { hits: 5, every: 4, text: 'Iron doors close over the gaoler.', broken: 'The doors burst! The gaoler staggers!' }, steal: 'megatonic' }),
  e({ id: 'chainghoul', name: 'Chain Ghoul', art: 'goblin', tint: 0x7a8a8a, hp: 1350, atk: 126, def: 40, mag: 12, spd: 30, xp: 540, gold: 230, weak: ['holy', 'fire'], resist: ['dark'], moves: [['attack', 2], ['bite', 1]], steal: 'antidote' }),
  // ---------------------------------------------------------------- the Lamp Floor
  e({ id: 'livingdark', name: 'Living Dark', art: 'livingdark', tint: 0x2c1c44, hp: 1350, atk: 78, def: 38, mag: 76, spd: 26, xp: 560, gold: 230, weak: ['holy', 'fire'], resist: ['dark', 'ice'], tide: -6, moves: [['gulp', 2], ['snuff', 1]], steal: 'hiether' }),
  e({ id: 'oilwisp', name: 'Oil Wisp', art: 'wisp', tint: 0xe09030, hp: 1200, atk: 48, def: 46, mag: 80, spd: 30, xp: 550, gold: 240, weak: ['ice'], resist: ['fire'], moves: [['burningoil', 2], ['sootbreath', 1]], stance: { kind: 'mirror', every: 3, first: true, mirror: 'Burning oil shines like a mirror.' }, steal: 'fireflask' }),
  // ---------------------------------------------------------------- the Silver Floor
  e({ id: 'silverguard', name: 'Silver Guard', art: 'knight', tint: 0xb8c8dc, hp: 1750, atk: 130, def: 58, mag: 30, spd: 20, xp: 610, gold: 300, weak: ['bolt'], resist: ['ice', 'holy'], moves: [['attack', 2], ['silverneedle', 1]], drop: ['megatonic', 0.15], stance: { kind: 'mirror', every: 3, first: true, mirror: 'The guard lifts a silver shield.' }, steal: 'megatonic' }),
  e({ id: 'lostface', name: 'Lost Reflection', art: 'wraith', tint: 0xa0c0dc, hp: 1300, atk: 70, def: 38, mag: 78, spd: 28, xp: 580, gold: 250, weak: ['dark', 'fire'], resist: ['ice'], moves: [['drain', 2], ['reflectlight', 1]], steal: 'elixir' }),
  // ---------------------------------------------------------------- the Sleepless Floor
  e({ id: 'nightwatch', name: 'Sleepless Guard', art: 'skeleton', tint: 0xa89ab8, hp: 1700, atk: 134, def: 48, mag: 20, spd: 24, xp: 630, gold: 290, weak: ['holy', 'fire'], resist: ['dark'], moves: [['attack', 2], ['duskblade', 1]], drop: ['megatonic', 0.15], stance: { kind: 'blades', every: 3, first: true, blades: 'The guard waits, blade up, unblinking.' }, steal: 'salve' }),
  e({ id: 'clockling', name: 'Clockling', art: 'clockling', tint: 0xc09848, hp: 1300, atk: 124, def: 50, mag: 50, spd: 42, xp: 590, gold: 260, weak: ['bolt'], resist: ['fire'], moves: [['attack', 1], ['lostminute', 2]], steal: 'hiether' }),
  e({ id: 'dreameye', name: 'Eye That Dreams', art: 'eye', tint: 0x7a5ab0, hp: 1250, atk: 60, def: 40, mag: 80, spd: 26, xp: 600, gold: 260, weak: ['bolt', 'holy'], resist: ['dark'], tide: -6, moves: [['hex', 2], ['drowse', 1], ['darkwave', 1]], steal: 'hiether' }),
  // ---------------------------------------------------------------- the Rider's stables, the Answering Well
  e({ id: 'blackhound', name: 'Night Courser', art: 'wolf', tint: 0x3a3448, hp: 1450, atk: 134, def: 40, mag: 14, spd: 42, xp: 600, gold: 240, weak: ['holy', 'bolt'], resist: ['dark'], moves: [['attack', 3], ['bite', 1]], steal: 'salve' }),
  e({ id: 'grooms', name: 'Hollow Groom', art: 'scarecrow', tint: 0x4a4050, hp: 1650, atk: 128, def: 44, mag: 16, spd: 20, xp: 590, gold: 260, weak: ['fire'], resist: ['dark'], moves: [['attack', 2], ['scythe', 1]], drop: ['megatonic', 0.12], stance: { kind: 'blades', every: 3, first: true, blades: 'The groom levels its scythe and waits.' }, steal: 'megatonic' }),
  e({ id: 'wellcrawler', name: 'Well Crawler', art: 'spider', tint: 0x4a7a80, hp: 1700, atk: 138, def: 46, mag: 30, spd: 32, xp: 680, gold: 280, weak: ['fire', 'bolt'], resist: ['ice'], moves: [['attack', 2], ['venombite', 1]], steal: 'antidote' }),
  e({ id: 'wellvoice', name: 'Voice from Below', art: 'wraith', tint: 0x3a8a90, hp: 1450, atk: 74, def: 42, mag: 84, spd: 30, xp: 690, gold: 290, weak: ['holy'], resist: ['dark', 'ice'], tide: -6, moves: [['whisperdown', 1], ['drain', 2], ['shriek', 1]], stance: { kind: 'mirror', every: 3, first: true, mirror: 'The voice turns to still water.' }, steal: 'elixir' }),

  // ---------------------------------------------------------------- bosses
  // the Chainwarden: takes one of the four out of the fight until its grip is broken
  e({ id: 'chainwarden', name: 'The Chainwarden', art: 'chainwarden', tint: 0x5a5e70, hp: 13500, atk: 306, def: 50, mag: 96, spd: 16, xp: 4600, gold: 3600, weak: ['bolt'], resist: ['fire', 'dark'], tide: -8, moves: [['attack', 3], ['chainlash', 2], ['anchordrop', 1]], boss: true,
    mech: { bind: { first: 1, every: 4, rounds: 3, hp: 0.1, squeeze: 0.1, text: 'Chains drag % off the ground!', freeText: 'The chains go slack!' } },
    phases: [
      { below: 0.45, text: 'It lifts the great door off its hinges.', power: 1.1, moves: [['chainlash', 2], ['anchordrop', 2], ['attack', 1]], charge: { skill: 'doorslam', every: 4, text: 'The Chainwarden raises the door...' } },
    ], steal: 'elixir' }),
  // the Lampeater: as strong as the dark is deep
  e({ id: 'lampeater', name: 'The Lampeater', art: 'lampeater', tint: 0x241430, hp: 13900, atk: 331, def: 40, mag: 221, spd: 22, xp: 4800, gold: 3600, weak: ['holy'], resist: ['dark'], tide: -8, moves: [['attack', 2], ['gulp', 2], ['lampspit', 1]], boss: true,
    mech: { veil: {
      dusk: { mul: 0.45, tint: 0x241430, text: 'The dark closes over it like water.' },
      twilight: { mul: 0.85, tint: 0x6a4478, text: 'Its edges show in the half-light.' },
      dawn: { mul: 1.3, tint: 0xe0a860, text: 'The light shines right through it!' },
    } },
    charge: { skill: 'swallowlight', every: 4, text: 'It opens its mouth. The lamps lean in.' },
    phases: [
      { below: 0.4, text: 'It coughs up a hundred lamps, burning.', power: 1.12, moves: [['lampspit', 3], ['gulp', 1], ['attack', 1]] },
    ], steal: 'elixir' }),
  // the four in silver: their own party, back to front. The healer keeps the others standing.
  e({ id: 'silverkael', name: 'Silver Kael', art: 'silverkael', tint: 0xb8d0e8, hp: 6100, atk: 244, def: 52, mag: 59, spd: 24, xp: 1300, gold: 900, weak: ['dark'], resist: ['holy'], moves: [['attack', 2], ['silverblade', 2], ['silvercleave', 1]], boss: true, steal: 'megatonic' }),
  e({ id: 'silverlyra', name: 'Silver Lyra', art: 'silverlyra', tint: 0xb8d0e8, hp: 4100, atk: 105, def: 34, mag: 126, spd: 27, xp: 1300, gold: 900, weak: ['dark'], resist: ['holy', 'fire', 'ice'], moves: [['silverspark', 2], ['silverfrost', 2], ['silverstar', 1]], boss: true, steal: 'hiether' }),
  e({ id: 'silvertobin', name: 'Silver Tobin', art: 'silvertobin', tint: 0xb8d0e8, hp: 4300, atk: 190, def: 44, mag: 109, spd: 18, xp: 1300, gold: 900, weak: ['dark'], resist: ['holy'], moves: [['silvermend', 3], ['attack', 1], ['silversmite', 1]], boss: true, steal: 'elixir' }),
  e({ id: 'silvervex', name: 'Silver Vex', art: 'silvervex', tint: 0xb8d0e8, hp: 4200, atk: 229, def: 38, mag: 44, spd: 44, xp: 1300, gold: 900, weak: ['dark'], resist: ['holy'], moves: [['attack', 1], ['silverfang', 2], ['silverneedle', 1]], boss: true, steal: 'smokeball' }),
  // the Stopped Hour: takes back what was done to it, unless enough is done at once
  e({ id: 'stoppedhour', name: 'The Stopped Hour', art: 'stoppedhour', tint: 0xa88840, hp: 14000, atk: 340, def: 46, mag: 201, spd: 26, xp: 5200, gold: 3800, weak: ['bolt'], resist: ['holy', 'fire'], tide: -8, moves: [['attack', 2], ['pendulum', 2], ['scatterhours', 1]], boss: true,
    mech: { rewind: { first: 2, every: 4, need: 0.12, text: 'The hands begin to turn backward.', back: 'The hour runs back. Its wounds close.', jam: 'The clockwork jams! The hands stop.' } },
    phases: [
      { below: 0.4, text: 'All its bells ring four, again and again.', power: 1.1, moves: [['pendulum', 2], ['scatterhours', 2], ['smallhours', 1]], mech: { rewind: { first: 1, every: 3, need: 0.12, text: 'The hands begin to turn backward.', back: 'The hour runs back. Its wounds close.', jam: 'The clockwork jams! The hands stop.' } } },
    ], steal: 'elixir' }),
  // Lord Morvane: the Keeper's blade, then the night he serves, then the man against the mouth
  e({ id: 'keepermorvane', name: 'Lord Morvane', art: 'keepermorvane', tint: 0x4a2460, hp: 14000, atk: 289, def: 50, mag: 188, spd: 28, xp: 9500, gold: 8000, weak: ['holy'], resist: ['dark'], tide: -8, moves: [['keeperblade', 2], ['attack', 2], ['longdark', 1]], boss: true,
    mech: { mark: { first: 2, every: 3, skill: 'nightfallblow', text: 'Morvane levels his sword at %.' } },
    phases: [
      { below: 0.68, text: '"Then see what I was holding back."', push: -40, moves: [['longdark', 2], ['keeperblade', 2], ['gulp', 1]],
        mech: { veil: {
          dusk: { mul: 0.55, tint: 0x4a2460, text: 'The night folds round him like armour.' },
          twilight: { mul: 0.9, tint: 0x8a5a90, text: 'The night round him wears thin.' },
          dawn: { mul: 1.2, tint: 0xe0b070, text: 'Daylight finds the man in the armour!' },
        } } },
      { below: 0.36, text: 'His mouth opens. It isn\'t his voice.', power: 1.1, tint: 0x8a1c3c, moves: [['longdark', 2], ['attack', 1], ['nightfallblow', 1]],
        charge: { skill: 'wyrmmouth', every: 4, text: 'The Wyrm draws breath through him...' },
        mech: { struggle: { first: 1, every: 4, text: 'Morvane\'s own hand grabs his sword!', tint: 0xd8c8b0, back: 0x8a1c3c } } },
    ], steal: 'elixir' }),

  // ---------------------------------------------------------------- optional bosses
  e({ id: 'riderblack', name: 'The Rider in Black', art: 'riderblack', tint: 0x2a2436, hp: 12300, atk: 436, def: 46, mag: 122, spd: 36, xp: 5000, gold: 3500, weak: ['holy'], resist: ['dark', 'ice'], tide: -8, moves: [['attack', 2], ['trample', 2], ['duskblade', 1]], boss: true,
    mech: { mark: { first: 1, every: 2, skill: 'riderlance', text: 'The Rider\'s lance swings toward %.' } },
    phases: [
      { below: 0.4, text: 'The horse goes down. He gets up alone.', power: 1.1, moves: [['attack', 2], ['duskblade', 1], ['blackarc', 2]], stance: { kind: 'blades', every: 4, blades: 'He plants the lance and waits.' } },
    ], steal: 'elixir' }),
  e({ id: 'answerer', name: 'The Answerer', art: 'answerer', tint: 0x2a6a70, hp: 14000, atk: 227, def: 48, mag: 164, spd: 30, xp: 12000, gold: 9000, weak: ['fire'], resist: ['ice', 'dark'], tide: -8, moves: [['wellwater', 2], ['whisperdown', 2], ['attack', 1]], boss: true,
    mech: { echo: { text: 'The well echoes: "%..."' } },
    phases: [
      { below: 0.5, text: 'More voices join in. One of them is yours.', power: 1.1, charge: { skill: 'wellrise', every: 5, text: 'Far below, the water starts to climb...' } },
    ], steal: 'elixir' }),

  // ---------------------------------------------------------------- bounties from Lastlight's board
  e({ id: 'gatebreaker', name: 'Old Gatebreaker', art: 'gatebreaker', tint: 0x7a5a48, hp: 11400, atk: 450, def: 58, mag: 70, spd: 12, xp: 2600, gold: 0, weak: ['ice'], resist: ['fire'], moves: [['attack', 3], ['quake', 1], ['slagspit', 1]], boss: true,
    shell: { hits: 7, every: 5, text: 'Slag hardens over the Gatebreaker.', broken: 'The slag shatters! It stumbles.' },
    charge: { skill: 'ramcharge', every: 4, text: 'It paws the road and lowers its head...' }, steal: 'megatonic' }),
  e({ id: 'sootmother', name: 'The Soot Mother', art: 'sootmother', tint: 0x4a4450, hp: 10800, atk: 339, def: 40, mag: 218, spd: 22, xp: 2600, gold: 0, weak: ['holy', 'fire'], resist: ['dark'], tide: -8, moves: [['sootfall', 2], ['attack', 2], ['darkwave', 1], ['gulp', 1]], boss: true,
    summon: { id: 'livingdark', n: 1, every: 4, text: 'She shakes a child out of her skirts.' },
    mech: { regrow: { share: 0.06, stop: 'holy', text: 'Soot settles into her wounds.', stopText: 'The light burns the soot away.' } }, steal: 'elixir' }),
  e({ id: 'gaunt', name: 'Sergeant Gaunt', art: 'gaunt', tint: 0x5a4a78, hp: 8500, atk: 386, def: 48, mag: 74, spd: 24, xp: 1300, gold: 0, weak: ['bolt'], resist: ['dark'], moves: [['attack', 3], ['duskblade', 1], ['polethrust', 2]], boss: true,
    mech: { mark: { first: 1, every: 3, skill: 'halberdfall', text: 'Gaunt points his halberd at %.' } },
    twin: { after: 3, text: '"On your feet, soldier. Watch isn\'t over."' }, steal: 'megatonic' }),
  e({ id: 'grim', name: 'Corporal Grim', art: 'grim', tint: 0x8a4a4a, hp: 7900, atk: 357, def: 40, mag: 211, spd: 30, xp: 1300, gold: 0, weak: ['ice'], resist: ['dark'], moves: [['burningoil', 2], ['attack', 2], ['hex', 1]], boss: true,
    twin: { after: 3, text: '"On your feet, soldier. Watch isn\'t over."' }, steal: 'hiether' }),
];

export const TROOPS9: Record<string, string[]> = {
  // the Black Causeway
  cw1: ['roadwarden', 'glassvulture'],
  cw2: ['sootdrake'],
  cw3: ['glassvulture', 'glassvulture'],
  cw4: ['roadwarden', 'roadwarden'],
  cw5: ['sootdrake', 'glassvulture'],
  // the Iron Floor
  dka1: ['gaoler', 'chainghoul'],
  dka2: ['chainghoul', 'chainghoul'],
  dka3: ['roadwarden', 'chainghoul'],
  dka4: ['gaoler', 'gaoler'],
  // the Lamp Floor
  dkb1: ['livingdark', 'livingdark'],
  dkb2: ['oilwisp', 'gaoler'],
  dkb3: ['livingdark', 'oilwisp'],
  dkb4: ['oilwisp', 'oilwisp', 'livingdark'],
  // the Silver Floor
  dkc1: ['silverguard', 'lostface'],
  dkc2: ['lostface', 'lostface'],
  dkc3: ['silverguard', 'silverguard'],
  dkc4: ['lostface', 'silverguard', 'lostface'],
  // the Sleepless Floor
  dkd1: ['nightwatch', 'clockling'],
  dkd2: ['clockling', 'clockling'],
  dkd3: ['dreameye', 'nightwatch'],
  dkd4: ['dreameye', 'clockling', 'dreameye'],
  // the Rider's stables
  rb1: ['blackhound', 'blackhound'],
  rb2: ['grooms', 'blackhound'],
  rb3: ['grooms', 'grooms'],
  // the Answering Well
  ow1: ['wellcrawler', 'wellcrawler'],
  ow2: ['wellvoice', 'wellcrawler'],
  ow3: ['wellvoice', 'wellvoice'],
  boss_chainwarden: ['chainwarden'],
  boss_lampeater: ['lampeater'],
  boss_silver: ['silverkael', 'silverlyra', 'silvertobin', 'silvervex'],
  boss_stoppedhour: ['stoppedhour'],
  boss_keepermorvane: ['keepermorvane'],
  boss_riderblack: ['riderblack'],
  boss_answerer: ['answerer'],
  bounty_gatebreaker: ['gatebreaker'],
  bounty_sootmother: ['sootmother'],
  bounty_nightshift: ['gaunt', 'grim'],
};
