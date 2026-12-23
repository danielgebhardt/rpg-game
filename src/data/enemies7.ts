/**
 * Chapter 7, The Dawnforge: the Kiln Isle, Slagdeep, the Mirror Caverns, the Dawnforge itself, and the four
 * heroes' own quests. The whole party is together again, at about level 24-28 (tests/chapter7.test.ts).
 * No two bosses here are fought the same way: each has its own mechanic (see the fields of EnemyDef).
 */
import type { EnemyDef } from './enemies';

const e = (d: EnemyDef) => d;

export const ENEMIES7: EnemyDef[] = [
  // ---------------------------------------------------------------- the Kiln Isle
  e({ id: 'glassstag', name: 'Glass Stag', art: 'glassstag', tint: 0x7ac8b8, hp: 860, atk: 103, def: 34, mag: 27, spd: 28, xp: 260, gold: 130, weak: ['bolt'], resist: ['fire'], moves: [['attack', 2], ['glasscut', 1]], drop: ['megatonic', 0.1], stance: { kind: 'mirror', every: 3, first: true, mirror: "The stag's flanks shine like a mirror." }, steal: 'megatonic' }),
  e({ id: 'kilnling', name: 'Kilnling', art: 'kilnling', tint: 0xc86a3a, hp: 700, atk: 84, def: 32, mag: 62, spd: 20, xp: 230, gold: 120, weak: ['ice'], resist: ['fire'], moves: [['attack', 1], ['slagspit', 2]], steal: 'frostflask' }),
  e({ id: 'embermoth', name: 'Ember Moth', art: 'pixie', tint: 0xf0803a, hp: 600, atk: 68, def: 26, mag: 65, spd: 32, xp: 220, gold: 110, weak: ['ice'], resist: ['fire'], moves: [['attack', 1], ['slagspit', 1], ['spores', 1]], steal: 'hiether' }),
  e({ id: 'cindertoad', name: 'Cinder Toad', art: 'toad', tint: 0xa04a30, hp: 900, atk: 100, def: 34, mag: 40, spd: 14, xp: 250, gold: 130, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['venombite', 1], ['slagspit', 1]], drop: ['antidote', 0.3], steal: 'antidote' }),
  // ---------------------------------------------------------------- Slagdeep
  e({ id: 'slagslime', name: 'Slag Slime', art: 'slime', tint: 0xe0602a, hp: 780, atk: 86, def: 30, mag: 62, spd: 12, xp: 240, gold: 110, weak: ['ice'], resist: ['fire'], moves: [['attack', 1], ['slagspit', 2]], steal: 'frostflask' }),
  e({ id: 'slagbat', name: 'Cinder Bat', art: 'bat', tint: 0xb04030, hp: 620, atk: 94, def: 26, mag: 32, spd: 34, xp: 225, gold: 100, weak: ['ice', 'bolt'], resist: ['fire'], moves: [['attack', 2], ['shriek', 1]], steal: 'tonic' }),
  e({ id: 'slaggolem', name: 'Slag Golem', art: 'golem', tint: 0xa0502a, hp: 1300, atk: 113, def: 46, mag: 14, spd: 8, xp: 330, gold: 180, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['quake', 1]], drop: ['megatonic', 0.15], shell: { hits: 5, every: 4, text: 'Slag hardens over the golem.', broken: 'The crust breaks! It staggers!' }, steal: 'megatonic' }),
  e({ id: 'slagworm', name: 'Slag Worm', art: 'worm', tint: 0xc05030, hp: 960, atk: 108, def: 36, mag: 27, spd: 16, xp: 270, gold: 130, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['tackle', 1]], steal: 'salve' }),
  e({ id: 'slagfather', name: 'The Slagfather', art: 'slagfather', tint: 0xb84a22, hp: 8000, atk: 150, def: 36, mag: 98, spd: 16, xp: 3000, gold: 2600, weak: ['ice'], resist: ['fire'], tide: -8, moves: [['attack', 3], ['kilnblast', 2], ['slagspit', 1]], boss: true,
    // the lesson: a wind-up can be broken
    charge: { skill: 'slagflood', every: 3, text: 'Slag wells up inside it...', cancel: { element: 'ice', text: 'The slag sets hard! No flood comes.' } },
    phases: [
      { below: 0.4, text: 'Its crust splits. White heat pours out!', tint: 0xffb060, power: 1.12, weak: ['ice', 'bolt'], moves: [['kilnblast', 2], ['attack', 2], ['slagspit', 1]] },
    ], steal: 'elixir' }),
  // ---------------------------------------------------------------- the Mirror Caverns (optional)
  e({ id: 'mirrorling', name: 'Mirrorling', art: 'mirrorling', tint: 0xb8d8f0, hp: 760, atk: 100, def: 34, mag: 49, spd: 26, xp: 260, gold: 140, weak: ['dark'], resist: ['holy'], moves: [['attack', 2], ['glasscut', 1], ['dazzle', 1]], steal: 'hiether' }),
  e({ id: 'shardspider', name: 'Shard Spider', art: 'spider', tint: 0x9ac0e8, hp: 720, atk: 105, def: 32, mag: 27, spd: 28, xp: 250, gold: 130, weak: ['bolt'], moves: [['attack', 2], ['venombite', 1]], drop: ['antidote', 0.25], steal: 'antidote' }),
  e({ id: 'prismeye', name: 'Prism Eye', art: 'eye', tint: 0xb07ad8, hp: 700, atk: 59, def: 34, mag: 68, spd: 22, xp: 260, gold: 140, weak: ['dark', 'bolt'], resist: ['holy'], moves: [['prismray', 2], ['stare', 1]], steal: 'hiether' }),
  e({ id: 'glassknight', name: 'Glass Knight', art: 'knight', tint: 0x9ac8c8, hp: 1050, atk: 111, def: 44, mag: 14, spd: 16, xp: 300, gold: 170, weak: ['bolt'], resist: ['ice'], moves: [['attack', 2], ['glasscut', 1]], drop: ['megatonic', 0.12], stance: { kind: 'blades', every: 3, first: true, blades: 'The knight holds its blade quite still.' }, steal: 'salve' }),
  e({ id: 'mirrorqueen', name: 'The Mirror Queen', art: 'mirrorqueen', tint: 0xc8b8f0, hp: 6900, atk: 220, def: 34, mag: 155, spd: 26, xp: 3000, gold: 3000, weak: ['dark'], resist: ['holy', 'ice'], tide: -8, moves: [['attack', 2], ['prismray', 2], ['glassdarts', 3], ['dazzle', 1]], boss: true,
    stance: { kind: 'both', every: 3, blades: 'She lifts a hundred knives.', mirror: 'She turns to mirror.' },
    phases: [
      { below: 0.45, text: 'Cracks run through every mirror!', tint: 0x9080c8, power: 1.12, weak: ['dark', 'bolt'], moves: [['glassdarts', 2], ['prismray', 2], ['attack', 1]] },
    ], steal: 'elixir' }),
  // ---------------------------------------------------------------- the Dawnforge, inside Mount Kiln
  e({ id: 'forgeguard', name: 'Forge Guardian', art: 'knight', tint: 0xd08a3a, hp: 1150, atk: 116, def: 46, mag: 16, spd: 16, xp: 330, gold: 190, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['tackle', 1]], drop: ['megatonic', 0.12], steal: 'megatonic' }),
  e({ id: 'bellowsimp', name: 'Bellows Imp', art: 'imp', tint: 0xe0903a, hp: 740, atk: 76, def: 32, mag: 70, spd: 28, xp: 270, gold: 140, weak: ['ice'], resist: ['fire'], moves: [['attack', 1], ['kilnblast', 1], ['slagspit', 1]], steal: 'hiether' }),
  e({ id: 'anvilgolem', name: 'Anvil Golem', art: 'golem', tint: 0x7a7a8a, hp: 1450, atk: 122, def: 52, mag: 11, spd: 6, xp: 370, gold: 210, weak: ['bolt'], resist: ['fire', 'ice'], moves: [['attack', 2], ['quake', 1]], drop: ['megatonic', 0.2], shell: { hits: 5, every: 4, text: 'The anvil slides shut over it.', broken: 'The anvil rings and splits! It staggers!' }, steal: 'salve' }),
  e({ id: 'sparkwisp', name: 'Spark Wisp', art: 'wisp', tint: 0xffd060, hp: 680, atk: 40, def: 38, mag: 70, spd: 30, xp: 270, gold: 130, weak: ['ice'], resist: ['bolt'], moves: [['sparkstorm', 1], ['spark', 2]], steal: 'hiether' }),
  e({ id: 'glassshard', name: 'Living Shard', art: 'mirrorling', tint: 0x9af0e0, hp: 520, atk: 62, def: 24, mag: 30, spd: 30, xp: 60, gold: 0, weak: ['bolt'], moves: [['attack', 2], ['glasscut', 1]], steal: 'tonic' }),
  // two brothers of iron: felling one is not enough
  e({ id: 'flint', name: 'Flint', art: 'flint', tint: 0x5a6070, hp: 4200, atk: 132, def: 44, mag: 20, spd: 14, xp: 1500, gold: 1300, weak: ['bolt'], resist: ['fire'], moves: [['attack', 3], ['tackle', 1], ['quake', 1]], boss: true, twin: { after: 3, text: 'Tinder strikes Flint. He gets back up!' }, steal: 'salve' }),
  e({ id: 'tinder', name: 'Tinder', art: 'tinder', tint: 0xe07a30, hp: 3500, atk: 84, def: 30, mag: 80, spd: 28, xp: 1500, gold: 1300, weak: ['ice'], resist: ['fire'], moves: [['kilnblast', 2], ['slagspit', 2], ['attack', 1]], boss: true, twin: { after: 3, text: 'Flint strikes a spark. Tinder relights!' }, steal: 'hiether' }),
  e({ id: 'glasswyrm', name: 'The Glasswyrm', art: 'glasswyrm', tint: 0x8ae0d0, hp: 7000, atk: 164, def: 32, mag: 108, spd: 22, xp: 5000, gold: 5000, weak: ['bolt'], resist: ['fire', 'holy'], tide: -8, moves: [['attack', 2], ['glassdarts', 2], ['prismray', 1]], boss: true,
    shell: { hits: 6, every: 4, text: 'A shell of glass covers the wyrm.', broken: 'The shell shatters! The wyrm reels!' },
    phases: [
      { below: 0.6, text: 'It breathes in the light of the forge!', push: -25, shell: null, moves: [['prismray', 2], ['glassdarts', 1], ['kilnblast', 2]], summon: { id: 'glassshard', n: 2, every: 4, text: 'Splinters of the wyrm rise and move!' }, stance: { kind: 'mirror', every: 4, mirror: 'Its scales turn to mirrors.' } },
      { below: 0.28, text: 'The wyrm is cracked through and raging!', tint: 0xe08aa0, power: 1.12, weak: ['bolt', 'ice'], resist: [], stance: null, summon: null, shell: { hits: 5, every: 5, text: 'Broken glass knits into a shell.', broken: 'The shell shatters! The wyrm reels!' }, moves: [['attack', 2], ['glassdarts', 2], ['prismray', 1]], charge: { skill: 'shatterstorm', every: 4, text: 'Every pane of the wyrm starts to ring...' } },
    ], steal: 'elixir' }),
  // ---------------------------------------------------------------- the heroes' own quests
  // Kael, alone: his father's reflection. When it takes a guard, wait it out.
  e({ id: 'oathglass', name: 'The Oathglass', art: 'oathglass', tint: 0xb8c8e0, hp: 1950, atk: 98, def: 36, mag: 20, spd: 24, xp: 2200, gold: 0, weak: ['dark'], resist: ['holy'], moves: [['attack', 3], ['oathcut', 1], ['tackle', 1]], boss: true,
    stance: { kind: 'blades', every: 3, blades: 'He lowers his blade and stands still.' },
    phases: [
      { below: 0.4, text: '"Good. Now stop holding back."', power: 1.1, stance: { kind: 'blades', every: 4, blades: 'He lowers his blade and stands still.' }, charge: { skill: 'lastoath', every: 5, text: 'He raises the sword in both hands...' } },
    ], steal: 'megatonic' }),
  // Lyra: the Fallen Spark. Its weak spot turns; so must she.
  e({ id: 'fallenspark', name: 'The Fallen Spark', art: 'fallenspark', tint: 0xffe8a0, hp: 6300, atk: 80, def: 32, mag: 80, spd: 26, xp: 2400, gold: 1500, tide: -6, moves: [['prismray', 2], ['sparkstorm', 2], ['kilnblast', 1]], boss: true,
    shift: { every: 2, cycle: [
      { weak: ['ice'], resist: ['fire', 'bolt', 'holy'], text: 'The star burns red.' },
      { weak: ['fire'], resist: ['ice', 'bolt', 'holy'], text: 'The star burns blue.' },
      { weak: ['bolt'], resist: ['fire', 'ice', 'holy'], text: 'The star turns violet.' },
    ] },
    charge: { skill: 'wildspark', every: 5, text: 'The star draws itself in tight...' }, steal: 'elixir' }),
  // Tobin: the Pale Choir. Its song counts down; a cure stops the count.
  e({ id: 'palechoir', name: 'The Pale Choir', art: 'palechoir', tint: 0xd0d0e0, hp: 7000, atk: 100, def: 30, mag: 104, spd: 20, xp: 2400, gold: 1500, weak: ['holy', 'fire'], resist: ['dark', 'ice'], tide: -10, moves: [['dirge', 2], ['coldhands', 2], ['drain', 1]], boss: true,
    phases: [
      { below: 0.5, text: 'Every voice of the choir sings at once!', push: -20, moves: [['requiem', 2], ['coldhands', 3], ['drain', 1]] },
    ], steal: 'elixir' }),
  // Vex: Quartermaster Nettle, who never fights alone
  e({ id: 'nettleguard', name: 'Gull Marine', art: 'bandit', tint: 0x3a5a7a, hp: 700, atk: 97, def: 32, mag: 14, spd: 26, xp: 230, gold: 170, weak: ['bolt'], moves: [['attack', 2], ['cutlass', 1]], drop: ['smokeball', 0.2], steal: 'smokeball' }),
  e({ id: 'nettle', name: 'Quartermaster Nettle', art: 'nettle', tint: 0x5a8a4a, hp: 6300, atk: 156, def: 34, mag: 30, spd: 30, xp: 2200, gold: 3000, weak: ['bolt', 'holy'], moves: [['attack', 2], ['pistol', 2], ['cutlass', 1]], boss: true,
    summon: { id: 'nettleguard', n: 1, every: 4, text: 'Nettle whistles. "Marines! To me!"' },
    phases: [
      { below: 0.35, text: '"Fine. I\'ll do it myself."', power: 1.15, summon: null, moves: [['pistol', 2], ['cutlass', 2], ['attack', 1]], charge: { skill: 'volley', every: 3, text: 'Nettle draws four pistols at once...' } },
    ], steal: 'elixir' }),
  // the Quiet House
  e({ id: 'palenurse', name: 'Pale Sister', art: 'wraith', tint: 0xc0c0d8, hp: 760, atk: 68, def: 32, mag: 65, spd: 20, xp: 250, gold: 120, weak: ['holy', 'fire'], resist: ['dark'], tide: -4, moves: [['coldhands', 1], ['drain', 2], ['dirge', 1]], steal: 'antidote' }),
  // ---------------------------------------------------------------- bounties from Cullet's board
  e({ id: 'magpie', name: 'The Glass Magpie', art: 'magpie', tint: 0x3a4a9a, hp: 5000, atk: 175, def: 26, mag: 30, spd: 40, xp: 1200, gold: 0, weak: ['bolt'], moves: [['attack', 2], ['glassdarts', 2], ['gust', 1]], boss: true,
    flee: { after: 8, warn: 'The Magpie eyes the sky...', text: 'The Magpie flies off with a rude noise!' }, stance: { kind: 'mirror', every: 3, first: true, mirror: 'Its feathers turn to looking glass.' }, steal: 'elixir' }),
  e({ id: 'gaffersfolly', name: 'Gaffer\'s Folly', art: 'gaffersfolly', tint: 0x6ad0c0, hp: 6000, atk: 174, def: 34, mag: 99, spd: 10, xp: 1200, gold: 0, weak: ['ice'], resist: ['fire', 'bolt'], moves: [['attack', 2], ['kilnblast', 2], ['slagspit', 1]], boss: true,
    shell: { hits: 7, every: 3, text: 'Thick glass closes over the Folly.', broken: 'The glass cracks wide open!' }, steal: 'hiether' }),
  e({ id: 'oldbellows', name: 'Old Bellows', art: 'oldbellows', tint: 0x8a4a3a, hp: 6900, atk: 220, def: 36, mag: 104, spd: 18, xp: 1200, gold: 0, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['tackle', 2], ['kilnblast', 1]], boss: true,
    charge: { skill: 'slagflood', every: 3, text: 'Old Bellows swells up...', cancel: { element: 'bolt', text: 'Its skin jumps! The breath is lost.' } },
    phases: [
      { below: 0.45, text: 'Smoke pours out of Old Bellows!', power: 1.12, moves: [['attack', 2], ['kilnblast', 2], ['tackle', 1]] },
    ], steal: 'salve' }),
];

export const TROOPS7: Record<string, string[]> = {
  // the Kiln Isle and Starfall Crater
  ki1: ['glassstag', 'embermoth'],
  ki2: ['kilnling', 'kilnling'],
  ki3: ['cindertoad', 'kilnling'],
  ki4: ['glassstag', 'glassstag'],
  ki5: ['embermoth', 'cindertoad', 'embermoth'],
  // Slagdeep
  sd1: ['slagslime', 'slagslime', 'slagbat'],
  sd2: ['slaggolem', 'slagbat'],
  sd3: ['slagworm', 'slagslime'],
  sd4: ['slagbat', 'slagbat', 'slagbat'],
  sd5: ['slagworm', 'slagworm'],
  // the Mirror Caverns
  mc1: ['mirrorling', 'mirrorling'],
  mc2: ['glassknight', 'prismeye'],
  mc3: ['shardspider', 'shardspider', 'mirrorling'],
  mc4: ['prismeye', 'mirrorling'],
  mc5: ['glassknight', 'shardspider'],
  // the Dawnforge
  df1: ['forgeguard', 'bellowsimp'],
  df2: ['anvilgolem', 'sparkwisp'],
  df3: ['bellowsimp', 'sparkwisp', 'bellowsimp'],
  df4: ['forgeguard', 'forgeguard'],
  df5: ['anvilgolem', 'bellowsimp'],
  // a mirror turned the wrong way
  mirror_wake: ['mirrorling', 'prismeye', 'mirrorling'],
  // the Quiet House, and Blackwater Cove's watch
  qh1: ['palenurse', 'palenurse'],
  qh2: ['palenurse', 'sparkwisp'],
  cove_watch: ['nettleguard', 'nettleguard', 'nettleguard'],
  boss_slagfather: ['slagfather'],
  boss_twins: ['flint', 'tinder'],
  boss_glasswyrm: ['glasswyrm'],
  boss_mirrorqueen: ['mirrorqueen'],
  boss_oathglass: ['oathglass'],
  boss_fallenspark: ['fallenspark'],
  boss_palechoir: ['palechoir'],
  boss_nettle: ['nettle', 'nettleguard'],
  bounty_magpie: ['magpie'],
  bounty_gaffersfolly: ['gaffersfolly'],
  bounty_oldbellows: ['oldbellows'],
};
