/** Chapter 4 monsters (Hollow Mine, the Duskmoor, Deep Hollow, Gullsnest Cove) and their troops. */
import type { EnemyDef } from './enemies';

const e = (d: EnemyDef) => d;

export const ENEMIES4: EnemyDef[] = [
  // Hollow Mine
  e({ id: 'tunnelspider', name: 'Tunnel Spider', art: 'spider', tint: 0x7a6a52, hp: 340, atk: 44, def: 18, mag: 10, spd: 20, xp: 112, gold: 70, weak: ['fire'], moves: [['attack', 2], ['venombite', 1]], drop: ['antidote', 0.3], steal: 'antidote' }),
  e({ id: 'shademiner', name: 'Shade Miner', art: 'skeleton', tint: 0x7a8a9a, hp: 380, atk: 47, def: 22, mag: 6, spd: 11, xp: 118, gold: 80, weak: ['holy', 'fire'], resist: ['dark'], moves: [['attack', 2], ['tackle', 1]], drop: ['tonic', 0.2], steal: 'tonic' }),
  e({ id: 'irongolem', name: 'Iron Golem', art: 'golem', tint: 0x8a6a5a, hp: 560, atk: 50, def: 34, mag: 4, spd: 6, xp: 140, gold: 95, weak: ['bolt'], resist: ['ice'], moves: [['attack', 2], ['quake', 1]], drop: ['megatonic', 0.1], steal: 'tonic' }),
  e({ id: 'gloommite', name: 'Gloom Mite', art: 'slime', tint: 0x6a4a9a, hp: 300, atk: 38, def: 20, mag: 34, spd: 12, xp: 105, gold: 60, weak: ['holy'], resist: ['dark'], tide: -8, moves: [['attack', 1], ['gloom', 1], ['hex', 1]], steal: 'ether' }),
  e({ id: 'lanternwisp', name: 'Lantern Wisp', art: 'wisp', tint: 0xf0d060, hp: 280, atk: 18, def: 30, mag: 36, spd: 20, xp: 108, gold: 66, weak: ['ice'], resist: ['fire'], moves: [['ember', 2], ['spark', 1], ['blaze', 1]], steal: 'ether' }),
  e({ id: 'shaftbat', name: 'Shaft Bat', art: 'bat', tint: 0x5a5a5a, hp: 260, atk: 42, def: 14, mag: 20, spd: 28, xp: 100, gold: 55, weak: ['bolt'], moves: [['attack', 2], ['bite', 1], ['shriek', 1]], steal: 'herb' }),
  e({ id: 'rockworm', name: 'Rockworm', art: 'worm', tint: 0x9a7a5a, hp: 4000, atk: 69, def: 28, mag: 21, spd: 10, xp: 1300, gold: 900, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['tackle', 2], ['rockfall', 1], ['quake', 1]], boss: true, steal: 'megatonic' }),
  e({ id: 'grimmald', name: 'Ser Grimmald', art: 'knight', tint: 0x3a2a5a, hp: 4600, atk: 49, def: 32, mag: 33, spd: 18, xp: 2000, gold: 1500, weak: ['holy'], resist: ['dark'], tide: -8, moves: [['attack', 2], ['duskblade', 2], ['darkwave', 1], ['gloom', 1]], boss: true, steal: 'hiether' }),
  // the Duskmoor
  e({ id: 'duskhound', name: 'Dusk Hound', art: 'wolf', tint: 0x4a3a6a, hp: 340, atk: 50, def: 20, mag: 14, spd: 26, xp: 126, gold: 76, weak: ['holy'], resist: ['dark'], tide: -6, moves: [['attack', 2], ['bite', 1]], steal: 'herb' }),
  e({ id: 'bogslime', name: 'Bog Slime', art: 'slime', tint: 0x5a6a3a, hp: 420, atk: 44, def: 22, mag: 30, spd: 10, xp: 120, gold: 70, weak: ['fire'], resist: ['ice'], moves: [['attack', 1], ['spores', 1], ['venombite', 1]], drop: ['antidote', 0.3], steal: 'antidote' }),
  e({ id: 'moorwraith', name: 'Moor Wraith', art: 'wraith', tint: 0x8a8a9a, hp: 380, atk: 32, def: 22, mag: 40, spd: 18, xp: 130, gold: 84, weak: ['holy'], resist: ['dark', 'ice'], moves: [['drain', 2], ['stare', 1], ['chill', 1]], steal: 'ether' }),
  e({ id: 'carrioncrow', name: 'Carrion Crow', art: 'harpy', tint: 0x2a2a34, hp: 360, atk: 48, def: 18, mag: 26, spd: 30, xp: 122, gold: 72, weak: ['bolt'], moves: [['attack', 2], ['gust', 1], ['bite', 1]], steal: 'plume' }),
  e({ id: 'bogtoad', name: 'Bog Toad', art: 'toad', tint: 0x4a5a2a, hp: 520, atk: 52, def: 24, mag: 20, spd: 9, xp: 135, gold: 88, weak: ['fire'], moves: [['attack', 2], ['tackle', 1], ['spores', 1]], drop: ['megatonic', 0.1], steal: 'tonic' }),
  e({ id: 'watcher', name: 'Watcher', art: 'eye', tint: 0x8a5aa8, hp: 330, atk: 20, def: 24, mag: 42, spd: 20, xp: 128, gold: 80, weak: ['bolt'], resist: ['dark'], tide: -6, moves: [['stare', 1], ['hex', 2], ['gloom', 1]], steal: 'hiether' }),
  // Deep Hollow (optional)
  e({ id: 'crystalgolem', name: 'Crystal Golem', art: 'golem', tint: 0x8ad8e8, hp: 760, atk: 58, def: 40, mag: 30, spd: 8, xp: 190, gold: 130, weak: ['bolt'], resist: ['ice', 'fire'], moves: [['attack', 2], ['crystalbeam', 1], ['quake', 1]], drop: ['hiether', 0.1], steal: 'megatonic' }),
  e({ id: 'voidwisp', name: 'Void Wisp', art: 'wisp', tint: 0x4a3a7a, hp: 480, atk: 20, def: 34, mag: 48, spd: 24, xp: 180, gold: 120, weak: ['holy'], resist: ['dark'], tide: -8, moves: [['gloom', 1], ['hex', 2], ['darkwave', 1]], steal: 'hiether' }),
  e({ id: 'deepspider', name: 'Deep Widow', art: 'spider', tint: 0x3a2a4a, hp: 560, atk: 56, def: 24, mag: 14, spd: 26, xp: 182, gold: 110, weak: ['fire'], moves: [['attack', 2], ['venombite', 2]], drop: ['antidote', 0.4], steal: 'megatonic' }),
  e({ id: 'gloomeye', name: 'Gloom Eye', art: 'eye', tint: 0x5a3a7a, hp: 520, atk: 24, def: 28, mag: 50, spd: 22, xp: 185, gold: 125, weak: ['bolt'], resist: ['dark'], tide: -6, moves: [['stare', 1], ['hex', 2], ['darkwave', 1]], steal: 'hiether' }),
  e({ id: 'gloamheart', name: 'Gloamheart', art: 'eye', tint: 0xc8a0ff, hp: 5800, atk: 65, def: 36, mag: 47, spd: 24, xp: 6000, gold: 5000, weak: ['holy'], resist: ['dark', 'ice'], tide: -10, moves: [['attack', 1], ['crystalbeam', 2], ['darkwave', 2], ['stare', 1], ['gloom', 1]], boss: true, steal: 'elixir' }),
  // Gullsnest Cove (Vex's quest)
  e({ id: 'cutthroat', name: 'Gull Cutthroat', art: 'bandit', tint: 0x4a6a8a, hp: 480, atk: 60, def: 22, mag: 8, spd: 22, xp: 125, gold: 110, moves: [['attack', 2], ['cutlass', 1]], drop: ['tonic', 0.25], steal: 'smokeball' }),
  e({ id: 'hexer', name: 'Gull Hexer', art: 'bandit', tint: 0x7a3a7a, hp: 360, atk: 26, def: 20, mag: 42, spd: 18, xp: 130, gold: 120, weak: ['holy'], moves: [['hex', 2], ['lullaby', 1], ['drain', 1]], steal: 'ether' }),
  e({ id: 'covecrab', name: 'Cove Crab', art: 'crab', tint: 0x8a4a3a, hp: 480, atk: 50, def: 36, mag: 6, spd: 8, xp: 128, gold: 80, weak: ['bolt'], resist: ['fire'], moves: [['attack', 2], ['tackle', 1]], steal: 'tonic' }),
  e({ id: 'merrow', name: 'Captain Merrow', art: 'bandit', tint: 0xa83a2a, hp: 6000, atk: 85, def: 28, mag: 34, spd: 24, xp: 2200, gold: 2000, moves: [['attack', 2], ['cutlass', 2], ['hex', 1]], boss: true, steal: 'elixir' }),
  // bounties on the Greyfen board
  e({ id: 'ironjaw', name: 'Ironjaw', art: 'worm', tint: 0x6a6a7a, hp: 6400, atk: 82, def: 40, mag: 10, spd: 12, xp: 1200, gold: 0, weak: ['bolt'], resist: ['fire', 'ice'], moves: [['attack', 2], ['tackle', 2], ['rockfall', 1]], boss: true, steal: 'megatonic' }),
  e({ id: 'bogking', name: 'The Bog King', art: 'toad', tint: 0x3a4a1a, hp: 6000, atk: 78, def: 26, mag: 56, spd: 12, xp: 1300, gold: 0, weak: ['fire'], resist: ['ice'], moves: [['attack', 2], ['tackle', 1], ['spores', 1], ['brine', 1]], boss: true, steal: 'megatonic' }),
  e({ id: 'nightmare', name: 'Nightmare', art: 'wolf', tint: 0x1a1024, hp: 5600, atk: 66, def: 24, mag: 30, spd: 34, xp: 1300, gold: 0, weak: ['holy'], resist: ['dark'], tide: -10, moves: [['attack', 2], ['bite', 2], ['darkwave', 1], ['gloom', 1]], boss: true, steal: 'hiether' }),
  // Lord Morvane at the gate of Duskhold: a fight the party cannot win
  e({ id: 'morvane_gate', name: 'Lord Morvane', art: 'sorcerer', tint: 0x4a1a5a, hp: 99999, atk: 70, def: 60, mag: 95, spd: 40, xp: 0, gold: 0, weak: [], resist: ['dark', 'holy', 'fire', 'ice', 'bolt'], tide: -20, moves: [['nightfall', 3], ['drain', 1], ['darkwave', 1]], boss: true }),
];

export const TROOPS4: Record<string, string[]> = {
  h1: ['tunnelspider', 'tunnelspider'],
  h2: ['shademiner', 'shaftbat'],
  h3: ['irongolem'],
  h4: ['gloommite', 'lanternwisp'],
  h5: ['shaftbat', 'shaftbat', 'tunnelspider'],
  h6: ['shademiner', 'shademiner'],
  h7: ['irongolem', 'gloommite'],
  h8: ['lanternwisp', 'shaftbat', 'lanternwisp'],
  m1: ['duskhound', 'duskhound'],
  m2: ['bogslime', 'moorwraith'],
  m3: ['carrioncrow', 'carrioncrow', 'carrioncrow'],
  m4: ['bogtoad', 'carrioncrow'],
  m5: ['watcher', 'duskhound'],
  m6: ['moorwraith', 'carrioncrow'],
  m7: ['bogtoad', 'bogslime'],
  m8: ['watcher', 'watcher'],
  d1: ['crystalgolem'],
  d2: ['voidwisp', 'gloomeye'],
  d3: ['deepspider', 'deepspider'],
  d4: ['crystalgolem', 'voidwisp'],
  d5: ['gloomeye', 'deepspider'],
  x1: ['cutthroat', 'cutthroat'],
  x2: ['hexer', 'cutthroat'],
  x3: ['covecrab', 'covecrab'],
  x4: ['covecrab', 'hexer'],
  x5: ['cutthroat', 'hexer', 'cutthroat'],
  boss_rockworm: ['rockworm'],
  boss_grimmald: ['duskhound', 'grimmald', 'duskhound'],
  boss_merrow: ['cutthroat', 'merrow', 'cutthroat'],
  boss_gloamheart: ['gloamheart'],
  boss_morvane_gate: ['morvane_gate'],
  bounty_ironjaw: ['ironjaw'],
  bounty_bogking: ['bogking'],
  bounty_nightmare: ['nightmare'],
};
