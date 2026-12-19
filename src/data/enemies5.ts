/**
 * Chapter 5, The Long Night: monsters, bosses and troops. Rough stats for a party of about level 18-23
 * with no shards (Morvane takes them all at Brindle); checked by simulated fights in
 * tests/chapter5.test.ts. Tune after chapter 4 lands and its real end level is known.
 */
import type { EnemyDef } from './enemies';

const e = (d: EnemyDef) => d;

export const ENEMIES5: EnemyDef[] = [
  // Thornveil Wood and the night fields
  e({ id: 'shadewolf', name: 'Shade Wolf', art: 'wolf', tint: 0x3a3a6a, hp: 520, atk: 50, def: 22, mag: 12, spd: 26, xp: 150, gold: 80, weak: ['holy', 'fire'], resist: ['dark'], moves: [['attack', 2], ['bite', 1]], drop: ['tonic', 0.15], steal: 'tonic' }),
  e({ id: 'gloomcap', name: 'Gloomcap', art: 'mushroom', tint: 0x5a3a8a, hp: 540, atk: 42, def: 24, mag: 36, spd: 10, xp: 145, gold: 75, weak: ['fire'], resist: ['dark'], moves: [['attack', 2], ['spores', 1], ['drain', 1]], drop: ['antidote', 0.3], steal: 'antidote' }),
  e({ id: 'nightmoth', name: 'Night Moth', art: 'pixie', tint: 0x4a4a9a, hp: 380, atk: 26, def: 20, mag: 38, spd: 30, xp: 140, gold: 70, weak: ['fire', 'holy'], moves: [['attack', 1], ['lullaby', 1], ['darkwave', 1]], steal: 'ether' }),
  e({ id: 'nightbat', name: 'Night Bat', art: 'bat', tint: 0x2a2a4a, hp: 380, atk: 46, def: 18, mag: 22, spd: 32, xp: 130, gold: 60, weak: ['bolt', 'holy'], resist: ['dark'], moves: [['attack', 2], ['bite', 1], ['drain', 1]], steal: 'herb' }),
  e({ id: 'thorngolem', name: 'Thorn Golem', art: 'golem', tint: 0x4a5a3a, hp: 800, atk: 56, def: 34, mag: 6, spd: 6, xp: 180, gold: 110, weak: ['fire'], moves: [['attack', 2], ['quake', 1]], drop: ['tonic', 0.25], steal: 'tonic' }),
  // the Siegeworks: Sable's soldiers and war beasts
  e({ id: 'duskblade', name: 'Dusk Legionary', art: 'knight', tint: 0x3a2a5a, hp: 640, atk: 56, def: 34, mag: 10, spd: 14, xp: 175, gold: 120, weak: ['holy'], resist: ['dark'], tide: -4, moves: [['attack', 2], ['tackle', 1]], drop: ['tonic', 0.2], steal: 'salve' }),
  e({ id: 'shadowmage', name: 'Gloam Adept', art: 'sorcerer', tint: 0x5a3a7a, hp: 440, atk: 24, def: 22, mag: 42, spd: 18, xp: 170, gold: 120, weak: ['holy'], resist: ['dark'], tide: -6, moves: [['darkwave', 1], ['glacier', 1], ['drain', 1]], steal: 'ether' }),
  e({ id: 'duskhound', name: 'Dusk Hound', art: 'wolf', tint: 0x4a2a3a, hp: 540, atk: 54, def: 22, mag: 10, spd: 30, xp: 160, gold: 90, weak: ['holy', 'fire'], moves: [['attack', 2], ['bite', 1]], steal: 'herb' }),
  e({ id: 'siegegolem', name: 'Siege Golem', art: 'golem', tint: 0x3a3a4a, hp: 850, atk: 58, def: 38, mag: 4, spd: 6, xp: 210, gold: 130, weak: ['bolt'], resist: ['fire', 'ice'], moves: [['attack', 2], ['quake', 1]], drop: ['salve', 0.1], steal: 'tonic' }),
  e({ id: 'nightgargoyle', name: 'Night Gargoyle', art: 'imp', tint: 0x3a3a5a, hp: 500, atk: 50, def: 34, mag: 30, spd: 22, xp: 165, gold: 110, weak: ['bolt'], resist: ['ice', 'dark'], moves: [['attack', 2], ['darkwave', 1]], steal: 'plume' }),
  e({ id: 'sable', name: 'Sable', art: 'knight', tint: 0x1a1a2a, hp: 7400, atk: 72, def: 34, mag: 50, spd: 26, xp: 3000, gold: 2500, weak: ['holy'], resist: ['dark'], tide: -10, moves: [['attack', 3], ['tackle', 1], ['darkwave', 2], ['quake', 1], ['drain', 1]], boss: true, steal: 'elixir' }),
  // the Drowned Lighthouse (optional)
  e({ id: 'drownedmate', name: 'Drowned Mate', art: 'skeleton', tint: 0x5a8a8a, hp: 580, atk: 52, def: 26, mag: 6, spd: 12, xp: 160, gold: 100, weak: ['holy', 'fire'], resist: ['ice'], moves: [['attack', 2], ['tackle', 1]], drop: ['tonic', 0.2], steal: 'plume' }),
  e({ id: 'abyssgel', name: 'Abyss Gel', art: 'slime', tint: 0x2a4a7a, hp: 620, atk: 44, def: 28, mag: 40, spd: 10, xp: 160, gold: 90, weak: ['bolt'], resist: ['ice'], moves: [['attack', 1], ['chill', 1], ['brine', 1]], steal: 'ether' }),
  e({ id: 'lampwisp', name: 'Lamp Wisp', art: 'wisp', tint: 0x6a8ac8, hp: 440, atk: 20, def: 34, mag: 46, spd: 26, xp: 150, gold: 90, weak: ['holy'], resist: ['ice'], moves: [['chill', 2], ['drain', 1]], steal: 'ether' }),
  e({ id: 'siren', name: 'Siren', art: 'harpy', tint: 0x4ab0c0, hp: 500, atk: 44, def: 22, mag: 40, spd: 30, xp: 165, gold: 100, weak: ['bolt'], moves: [['attack', 2], ['gust', 1], ['lullaby', 1]], steal: 'plume' }),
  e({ id: 'drownedkeeper', name: 'The Drowned Keeper', art: 'wraith', tint: 0x3a7a8a, hp: 5200, atk: 50, def: 28, mag: 46, spd: 20, xp: 2200, gold: 1800, weak: ['holy', 'bolt'], resist: ['ice', 'dark'], tide: -8, moves: [['drain', 2], ['brine', 2], ['darkwave', 1], ['sleep', 1]], boss: true, steal: 'elixir' }),
  // bounties posted at Lanternrest
  e({ id: 'thornmaw', name: 'Thornmaw', art: 'golem', tint: 0x2a4a2a, hp: 5200, atk: 74, def: 38, mag: 10, spd: 10, xp: 900, gold: 0, weak: ['fire'], moves: [['attack', 3], ['quake', 2], ['tackle', 1]], boss: true, steal: 'salve' }),
  e({ id: 'hollowfang', name: 'Old Hollowfang', art: 'wolf', tint: 0xd0d0e0, hp: 4400, atk: 70, def: 26, mag: 20, spd: 34, xp: 850, gold: 0, weak: ['fire', 'holy'], resist: ['dark', 'ice'], moves: [['attack', 2], ['bite', 2], ['shriek', 1]], boss: true, steal: 'tonic' }),
  e({ id: 'bellshade', name: 'Bellshade', art: 'wraith', tint: 0x8a6ab0, hp: 3700, atk: 40, def: 26, mag: 46, spd: 22, xp: 900, gold: 0, weak: ['holy'], resist: ['dark'], tide: -8, moves: [['darkwave', 2], ['drain', 2], ['shriek', 1]], boss: true, steal: 'ether' }),
];

export const TROOPS5: Record<string, string[]> = {
  n1: ['shadewolf', 'shadewolf'],
  n2: ['gloomcap', 'nightmoth'],
  n3: ['thorngolem'],
  n4: ['nightbat', 'nightbat', 'nightmoth'],
  n5: ['shadewolf', 'gloomcap'],
  n6: ['thorngolem', 'nightbat'],
  s1: ['duskblade', 'duskhound'],
  s2: ['shadowmage', 'duskblade'],
  s3: ['duskhound', 'duskhound'],
  s4: ['siegegolem'],
  s5: ['nightgargoyle', 'shadowmage'],
  s6: ['duskblade', 'duskblade'],
  s7: ['siegegolem', 'shadowmage'],
  s8: ['nightgargoyle', 'nightgargoyle', 'duskhound'],
  l1: ['drownedmate', 'abyssgel'],
  l2: ['lampwisp', 'siren'],
  l3: ['abyssgel', 'abyssgel'],
  l4: ['drownedmate', 'siren', 'lampwisp'],
  // story fights in Brindle
  siege_a: ['duskblade', 'duskhound'],
  siege_b: ['duskblade', 'shadowmage'],
  siege_c: ['shadowmage', 'duskblade', 'duskhound'],
  jailer: ['duskblade', 'duskblade'],
  boss_sable: ['sable'],
  boss_drownedkeeper: ['drownedkeeper'],
  bounty_thornmaw: ['thornmaw'],
  bounty_hollowfang: ['hollowfang'],
  bounty_bellshade: ['bellshade'],
};
