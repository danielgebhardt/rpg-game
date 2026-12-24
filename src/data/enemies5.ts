/**
 * Chapter 5, The Long Night: monsters, bosses and troops. Rough stats for a party of about level 18-23
 * with no shards (Morvane takes them all at Brindle); checked by simulated fights in
 * tests/chapter5.test.ts. Tune after chapter 4 lands and its real end level is known.
 */
import type { EnemyDef } from './enemies';

const e = (d: EnemyDef) => d;

export const ENEMIES5: EnemyDef[] = [
  // Thornveil Wood and the night fields
  e({ id: 'shadewolf', name: 'Shade Wolf', art: 'wolf', tint: 0x3a3a6a, hp: 620, atk: 54, def: 22, mag: 12, spd: 26, xp: 150, gold: 80, weak: ['holy', 'fire'], resist: ['dark'], moves: [['attack', 2], ['bite', 1]], drop: ['tonic', 0.15], steal: 'tonic' }),
  e({ id: 'gloomcap', name: 'Gloomcap', art: 'mushroom', tint: 0x5a3a8a, hp: 650, atk: 46, def: 24, mag: 40, spd: 10, xp: 145, gold: 75, weak: ['fire'], resist: ['dark'], moves: [['attack', 2], ['spores', 1], ['drain', 1]], drop: ['antidote', 0.3], steal: 'antidote' }),
  e({ id: 'nightmoth', name: 'Night Moth', art: 'pixie', tint: 0x4a4a9a, hp: 460, atk: 30, def: 20, mag: 36, spd: 30, xp: 140, gold: 70, weak: ['fire', 'holy'], moves: [['attack', 2], ['lullaby', 1], ['drain', 1]], steal: 'ether' }),
  e({ id: 'nightbat', name: 'Night Bat', art: 'bat', tint: 0x2a2a4a, hp: 460, atk: 46, def: 18, mag: 26, spd: 32, xp: 130, gold: 60, weak: ['bolt', 'holy'], resist: ['dark'], moves: [['attack', 2], ['bite', 1], ['drain', 1]], steal: 'herb' }),
  e({ id: 'thorngolem', name: 'Thorn Golem', art: 'golem', tint: 0x4a5a3a, hp: 960, atk: 60, def: 34, mag: 6, spd: 6, xp: 180, gold: 110, weak: ['fire'], moves: [['attack', 2], ['quake', 1]], drop: ['tonic', 0.25], shell: { hits: 4, every: 4, text: 'Thorns knit shut over the golem.', broken: 'The thorns tear open! It staggers!' }, steal: 'tonic' }),
  // the Siegeworks: Sable's soldiers and war beasts
  e({ id: 'duskblade', name: 'Dusk Legionary', art: 'knight', tint: 0x3a2a5a, hp: 770, atk: 60, def: 34, mag: 10, spd: 14, xp: 175, gold: 120, weak: ['holy'], resist: ['dark'], tide: -4, moves: [['attack', 2], ['tackle', 1]], drop: ['tonic', 0.2], steal: 'salve' }),
  e({ id: 'shadowmage', name: 'Gloam Adept', art: 'adept', tint: 0x2a4a5a, hp: 530, atk: 28, def: 22, mag: 44, spd: 18, xp: 170, gold: 120, weak: ['holy'], resist: ['dark'], tide: -6, moves: [['darkwave', 1], ['glacier', 1], ['drain', 2]], steal: 'ether' }),
  e({ id: 'legionhound', name: 'Legion Hound', art: 'wolf', tint: 0x4a2a3a, hp: 650, atk: 54, def: 22, mag: 10, spd: 30, xp: 160, gold: 90, weak: ['holy', 'fire'], moves: [['attack', 2], ['bite', 1]], steal: 'herb' }),
  e({ id: 'siegegolem', name: 'Siege Golem', art: 'golem', tint: 0x3a3a4a, hp: 1020, atk: 60, def: 38, mag: 4, spd: 6, xp: 210, gold: 130, weak: ['bolt'], resist: ['fire', 'ice'], moves: [['attack', 2], ['quake', 1]], drop: ['salve', 0.1], shell: { hits: 3, every: 4, text: 'Iron plates lock over the golem.', broken: 'The plates fall off! It staggers!' }, steal: 'tonic' }),
  e({ id: 'nightgargoyle', name: 'Night Gargoyle', art: 'imp', tint: 0x3a3a5a, hp: 600, atk: 54, def: 34, mag: 30, spd: 22, xp: 165, gold: 110, weak: ['bolt'], resist: ['ice', 'dark'], moves: [['attack', 2], ['darkwave', 1]], steal: 'plume' }),
  e({ id: 'sable', name: 'Sable', art: 'sable', tint: 0x2a2a3a, hp: 5400, atk: 93, def: 46, mag: 55, spd: 26, xp: 3000, gold: 2500, weak: ['holy'], resist: ['dark'], tide: -10, moves: [['attack', 3], ['duskblade', 1], ['tackle', 1], ['darkwave', 1]], boss: true,
    phases: [
      { below: 0.66, text: 'Sable draws a second blade!', moves: [['cutlass', 2], ['attack', 2], ['duskblade', 1], ['darkwave', 1]], charge: { skill: 'duskcleave', every: 3, text: 'Sable raises both blades...' } },
      { below: 0.33, text: 'Sable calls on the Dusk!', push: -40, power: 1.15, moves: [['darkwave', 2], ['drain', 2], ['cutlass', 1], ['gloom', 1]] },
    ], steal: 'elixir' }),
  // the Drowned Lighthouse (optional)
  e({ id: 'drownedmate', name: 'Drowned Mate', art: 'skeleton', tint: 0x5a8a8a, hp: 700, atk: 56, def: 26, mag: 6, spd: 12, xp: 160, gold: 100, weak: ['holy', 'fire'], resist: ['ice'], moves: [['attack', 2], ['tackle', 1]], drop: ['tonic', 0.2], steal: 'plume' }),
  e({ id: 'abyssgel', name: 'Abyss Gel', art: 'slime', tint: 0x2a4a7a, hp: 740, atk: 48, def: 28, mag: 44, spd: 10, xp: 160, gold: 90, weak: ['bolt'], resist: ['ice'], moves: [['attack', 1], ['chill', 1], ['brine', 1]], steal: 'ether' }),
  e({ id: 'lampwisp', name: 'Lamp Wisp', art: 'wisp', tint: 0x6a8ac8, hp: 530, atk: 24, def: 34, mag: 50, spd: 26, xp: 150, gold: 90, weak: ['holy'], resist: ['ice'], moves: [['chill', 2], ['drain', 1]], stance: { kind: 'mirror', every: 3, first: true, mirror: 'The lamp glass turns to a mirror.' }, steal: 'ether' }),
  e({ id: 'siren', name: 'Siren', art: 'harpy', tint: 0x4ab0c0, hp: 600, atk: 48, def: 22, mag: 44, spd: 30, xp: 165, gold: 100, weak: ['bolt'], moves: [['attack', 2], ['gust', 1], ['lullaby', 1]], steal: 'plume' }),
  e({ id: 'drownedkeeper', name: 'The Drowned Keeper', art: 'wraith', tint: 0x3a7a8a, hp: 4000, atk: 54, def: 28, mag: 50, spd: 20, xp: 2200, gold: 1800, weak: ['holy', 'bolt'], resist: ['ice', 'dark'], tide: -8, moves: [['drain', 2], ['brine', 2], ['darkwave', 1], ['sleep', 1]], boss: true,
    charge: { skill: 'undertow', every: 4, text: 'The water draws back...' },
    phases: [{ below: 0.5, text: 'The sea floods in!', power: 1.1, moves: [['brine', 3], ['chill', 1], ['drain', 1]], charge: { skill: 'undertow', every: 3, text: 'The water draws back...' } }], steal: 'elixir' }),
  // the Glass Gallery (Siegeworks) mini-boss
  e({ id: 'glasssentinel', name: 'Glass Sentinel', art: 'golem', tint: 0x6a5a8a, hp: 4100, atk: 95, def: 42, mag: 48, spd: 18, xp: 1200, gold: 900, weak: ['bolt'], resist: ['dark', 'ice'], tide: -6, moves: [['attack', 2], ['quake', 1], ['crystalbeam', 1]], boss: true,
    charge: { skill: 'glassstorm', every: 3, text: 'The Sentinel glows white...' },
    phases: [{ below: 0.5, text: 'Cracks run through the glass!', tint: 0xe07a3a, weak: ['fire'], resist: ['bolt', 'dark', 'ice'], power: 1.3, moves: [['quake', 2], ['attack', 1], ['darkwave', 1]] }], steal: 'megatonic' }),
  // Moonwell Hollow (optional, opens with the night)
  e({ id: 'moonmoth', name: 'Moon Moth', art: 'pixie', tint: 0xc8d0ff, hp: 460, atk: 30, def: 22, mag: 44, spd: 32, xp: 165, gold: 90, weak: ['fire'], moves: [['attack', 2], ['lullaby', 1], ['chill', 1]], steal: 'ether' }),
  e({ id: 'hollowimp', name: 'Hollow Imp', art: 'imp', tint: 0x4a5a8a, hp: 560, atk: 50, def: 26, mag: 42, spd: 24, xp: 170, gold: 100, weak: ['holy'], resist: ['dark'], moves: [['attack', 1], ['drain', 1], ['glacier', 1]], steal: 'hiether' }),
  e({ id: 'paleghoul', name: 'Pale Ghoul', art: 'goblin', tint: 0xc0c8d0, hp: 720, atk: 60, def: 28, mag: 6, spd: 16, xp: 180, gold: 110, weak: ['holy', 'fire'], resist: ['dark', 'ice'], moves: [['attack', 2], ['bite', 1]], drop: ['megatonic', 0.15], steal: 'antidote' }),
  e({ id: 'mooncrab', name: 'Moonshell', art: 'crab', tint: 0x8a9ac0, hp: 820, atk: 58, def: 46, mag: 6, spd: 8, xp: 185, gold: 120, weak: ['bolt'], resist: ['ice', 'fire'], moves: [['attack', 2], ['tackle', 1]], shell: { hits: 4, every: 4, text: 'The Moonshell snaps shut.', broken: 'The shell cracks open!' }, steal: 'tonic' }),
  e({ id: 'hollowqueen', name: 'The Hollow Queen', art: 'pixie', tint: 0x9aa0ff, hp: 4500, atk: 56, def: 30, mag: 56, spd: 30, xp: 2600, gold: 2200, weak: ['fire', 'holy'], resist: ['ice', 'dark'], tide: -8, moves: [['attack', 1], ['lullaby', 1], ['glacier', 2], ['drain', 1]], boss: true,
    phases: [
      { below: 0.5, text: 'Her moonlight turns black!', tint: 0x4a3a68, push: -30, power: 1.15, weak: ['holy'], resist: ['ice', 'dark', 'fire'], moves: [['darkwave', 2], ['drain', 1], ['lullaby', 2]], charge: { skill: 'moonfall', every: 3, text: 'The Queen draws in the moon...' } },
    ], steal: 'elixir' }),
  // bounties posted at Lanternrest
  e({ id: 'thornmaw', name: 'Thornmaw', art: 'golem', tint: 0x2a4a2a, hp: 4800, atk: 80, def: 38, mag: 10, spd: 10, xp: 900, gold: 0, weak: ['fire'], moves: [['attack', 3], ['quake', 2], ['tackle', 1]], boss: true, charge: { skill: 'uproot', every: 4, text: 'Thornmaw digs its roots in...' }, steal: 'salve' }),
  e({ id: 'hollowfang', name: 'Old Hollowfang', art: 'wolf', tint: 0xd0d0e0, hp: 4000, atk: 76, def: 26, mag: 20, spd: 34, xp: 850, gold: 0, weak: ['fire', 'holy'], resist: ['dark', 'ice'], moves: [['attack', 2], ['bite', 2], ['shriek', 1]], boss: true, mech: { mark: { first: 1, every: 3, skill: 'pounce', text: 'Hollowfang fixes its eyes on %.' } }, steal: 'tonic' }),
  e({ id: 'bellshade', name: 'Bellshade', art: 'wraith', tint: 0x8a6ab0, hp: 3200, atk: 40, def: 26, mag: 50, spd: 22, xp: 900, gold: 0, weak: ['holy'], resist: ['dark'], tide: -8, moves: [['darkwave', 2], ['drain', 2], ['shriek', 1]], boss: true, mech: { barrier: { first: 1, every: 4, hp: 0.12, fuse: 2, skill: 'knell', text: 'The great bell closes over the shade.', breakText: 'The bell cracks! The shade reels!', lastText: 'The bell swings back...' } }, steal: 'ether' }),
];

export const TROOPS5: Record<string, string[]> = {
  n1: ['shadewolf', 'shadewolf'],
  n2: ['gloomcap', 'nightmoth'],
  n3: ['thorngolem'],
  n4: ['nightbat', 'nightbat', 'nightmoth'],
  n5: ['shadewolf', 'gloomcap'],
  n6: ['thorngolem', 'nightbat'],
  s1: ['duskblade', 'legionhound'],
  s2: ['shadowmage', 'duskblade'],
  s3: ['legionhound', 'legionhound'],
  s4: ['siegegolem'],
  s5: ['nightgargoyle', 'shadowmage'],
  s6: ['duskblade', 'duskblade'],
  s7: ['siegegolem', 'shadowmage'],
  s8: ['nightgargoyle', 'nightgargoyle'],
  l1: ['drownedmate', 'abyssgel'],
  l2: ['lampwisp', 'siren'],
  l3: ['abyssgel', 'abyssgel'],
  l4: ['drownedmate', 'siren', 'lampwisp'],
  mw1: ['moonmoth', 'moonmoth'],
  mw2: ['hollowimp', 'paleghoul'],
  mw3: ['mooncrab', 'moonmoth'],
  mw4: ['paleghoul', 'paleghoul'],
  // story fights in Brindle
  siege_a: ['duskblade', 'legionhound'],
  siege_b: ['duskblade', 'shadowmage'],
  siege_c: ['shadowmage', 'duskblade'],
  jailer: ['duskblade', 'duskblade'],
  boss_sable: ['sable'],
  boss_sentinel: ['glasssentinel'],
  boss_hollowqueen: ['hollowqueen'],
  boss_drownedkeeper: ['drownedkeeper'],
  bounty_thornmaw: ['thornmaw'],
  bounty_hollowfang: ['hollowfang'],
  bounty_bellshade: ['bellshade'],
};
