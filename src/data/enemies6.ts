/**
 * Chapter 6, Scattered: monsters, bosses and troops. The party is split into two pairs (Kael and Tobin in
 * the Frostmarch, Lyra and Vex at the Saltmere and the Sunken Archive), so troops are small and bosses are
 * sized for two heroes of about level 22-26. Rough first-pass stats, checked by simulated fights in
 * tests/chapter6.test.ts; tune once chapters 4 and 5 have been played.
 */
import type { EnemyDef } from './enemies';

const e = (d: EnemyDef) => d;

export const ENEMIES6: EnemyDef[] = [
  // the Frostmarch (Kael and Tobin)
  e({ id: 'snowwolf', name: 'Snow Wolf', art: 'wolf', tint: 0xd8e0f0, hp: 560, atk: 52, def: 22, mag: 10, spd: 28, xp: 170, gold: 80, weak: ['fire'], resist: ['ice'], moves: [['attack', 2], ['frostbite', 1]], drop: ['tonic', 0.15], steal: 'tonic' }),
  e({ id: 'frostimp', name: 'Frost Imp', art: 'imp', tint: 0x6ab0e0, hp: 460, atk: 36, def: 22, mag: 42, spd: 26, xp: 160, gold: 85, weak: ['fire'], resist: ['ice'], moves: [['attack', 1], ['chill', 2], ['blizzard', 1]], steal: 'ether' }),
  e({ id: 'rimebat', name: 'Rime Bat', art: 'bat', tint: 0x8ab0d0, hp: 420, atk: 46, def: 18, mag: 24, spd: 32, xp: 150, gold: 70, weak: ['fire', 'bolt'], resist: ['ice'], moves: [['attack', 2], ['frostbite', 1], ['shriek', 1]], steal: 'herb' }),
  e({ id: 'rimegoblin', name: 'Rime Goblin', art: 'goblin', tint: 0xa0c0d8, hp: 600, atk: 56, def: 26, mag: 8, spd: 18, xp: 175, gold: 110, weak: ['fire'], moves: [['attack', 3], ['tackle', 1]], drop: ['megatonic', 0.08], steal: 'salve' }),
  e({ id: 'icegolem', name: 'Ice Golem', art: 'golem', tint: 0x8ac0e0, hp: 900, atk: 58, def: 38, mag: 6, spd: 6, xp: 210, gold: 130, weak: ['fire', 'bolt'], resist: ['ice'], moves: [['attack', 2], ['quake', 1]], drop: ['tonic', 0.25], shell: { hits: 3, every: 4, text: 'Frost hardens over the golem.', broken: 'The crust shatters! It staggers!' }, steal: 'tonic' }),
  // the Rimeglass Vault
  e({ id: 'frostwisp', name: 'Frost Wisp', art: 'wisp', tint: 0x9ad8ff, hp: 480, atk: 24, def: 34, mag: 48, spd: 26, xp: 175, gold: 90, weak: ['fire'], resist: ['ice'], moves: [['chill', 2], ['blizzard', 1]], steal: 'hiether' }),
  e({ id: 'hoarknight', name: 'Hoarfrost Knight', art: 'knight', tint: 0x8aa8c8, hp: 760, atk: 60, def: 36, mag: 10, spd: 14, xp: 200, gold: 140, weak: ['fire'], resist: ['ice'], moves: [['attack', 2], ['tackle', 1], ['frostbite', 1]], drop: ['megatonic', 0.1], shell: { hits: 3, every: 4, text: 'The knight locks its frozen shield.', broken: 'The shield shatters! It staggers!' }, steal: 'salve' }),
  e({ id: 'icespider', name: 'Glass Spider', art: 'spider', tint: 0xb0d8f0, hp: 560, atk: 54, def: 26, mag: 20, spd: 24, xp: 180, gold: 100, weak: ['fire'], resist: ['ice'], moves: [['attack', 2], ['venombite', 1]], steal: 'antidote' }),
  e({ id: 'frozeneye', name: 'Frozen Eye', art: 'eye', tint: 0x6a9ad0, hp: 520, atk: 30, def: 28, mag: 46, spd: 20, xp: 185, gold: 110, weak: ['fire', 'bolt'], moves: [['chill', 2], ['stare', 1]], steal: 'ether' }),
  e({ id: 'rimehorn', name: 'Rimehorn', art: 'yeti', tint: 0xc8d8e8, hp: 1700, atk: 128, def: 22, mag: 45, spd: 18, xp: 2600, gold: 2000, weak: ['fire'], resist: ['ice'], tide: -8, moves: [['attack', 3], ['frostbite', 2], ['blizzard', 1]], boss: true,
    charge: { skill: 'avalanche', every: 3, text: 'Rimehorn rears up on its hind legs...' },
    phases: [
      { below: 0.5, text: 'Its horns shatter! It goes wild.', tint: 0xc86a5a, power: 1.15, weak: ['fire', 'bolt'], resist: [], moves: [['attack', 2], ['quake', 2], ['frostbite', 1], ['blizzard', 1]] },
    ], steal: 'elixir' }),
  // the frozen chapel (optional, Tobin's relic)
  e({ id: 'hoarwraith', name: 'The Hoarwraith', art: 'wraith', tint: 0xa8c8e8, hp: 1500, atk: 50, def: 18, mag: 88, spd: 22, xp: 2000, gold: 1600, weak: ['fire'], resist: ['ice', 'dark', 'holy'], tide: -8, moves: [['chill', 2], ['blizzard', 2], ['drain', 1]], boss: true,
    charge: { skill: 'gravefrost', every: 4, text: 'The air goes still and white...' },
    phases: [
      { below: 0.6, text: 'Its shroud of frost cracks!', tint: 0x6a5a90, weak: ['holy', 'fire'], resist: ['ice', 'dark'], moves: [['drain', 2], ['blizzard', 1], ['shriek', 1]] },
      { below: 0.25, text: 'The Hoarwraith howls for the dark!', push: -30, power: 1.15, moves: [['darkwave', 2], ['drain', 1], ['blizzard', 1]], charge: { skill: 'gravefrost', every: 3, text: 'The air goes still and white...' } },
    ], steal: 'elixir' }),
  // the Saltmere (Lyra and Vex)
  e({ id: 'reefcrab', name: 'Reef Crab', art: 'crab', tint: 0xe07a5a, hp: 720, atk: 54, def: 42, mag: 6, spd: 8, xp: 175, gold: 100, weak: ['bolt'], resist: ['ice'], moves: [['attack', 2], ['tackle', 1]], shell: { hits: 3, every: 4, text: 'The crab pulls into its shell.', broken: 'The shell cracks! It staggers!' }, steal: 'tonic' }),
  e({ id: 'saltslime', name: 'Salt Slime', art: 'slime', tint: 0x8ad0c0, hp: 580, atk: 40, def: 24, mag: 40, spd: 12, xp: 160, gold: 80, weak: ['bolt', 'fire'], resist: ['ice'], moves: [['attack', 1], ['brine', 1], ['chill', 1]], steal: 'ether' }),
  e({ id: 'mudtoad', name: 'Mire Toad', art: 'toad', tint: 0x6a8a4a, hp: 620, atk: 50, def: 26, mag: 30, spd: 14, xp: 165, gold: 90, weak: ['fire'], moves: [['attack', 2], ['venombite', 1], ['spores', 1]], drop: ['antidote', 0.3], steal: 'antidote' }),
  e({ id: 'gullharpy', name: 'Gull Harpy', art: 'harpy', tint: 0xd8d0c0, hp: 460, atk: 44, def: 20, mag: 34, spd: 32, xp: 160, gold: 90, weak: ['bolt'], moves: [['attack', 3], ['gust', 1], ['lullaby', 1]], steal: 'plume' }),
  // the Sunken Archive
  e({ id: 'inkwisp', name: 'Ink Wisp', art: 'wisp', tint: 0x3a3a6a, hp: 480, atk: 22, def: 32, mag: 46, spd: 26, xp: 175, gold: 90, weak: ['holy', 'fire'], resist: ['dark'], tide: -4, moves: [['drain', 2], ['inkcloud', 1]], steal: 'hiether' }),
  e({ id: 'drownedscribe', name: 'Drowned Scribe', art: 'skeleton', tint: 0x6aa0a0, hp: 600, atk: 30, def: 24, mag: 40, spd: 16, xp: 185, gold: 120, weak: ['holy', 'fire'], resist: ['ice'], moves: [['brine', 1], ['hex', 2], ['drain', 1]], steal: 'ether' }),
  e({ id: 'archiveeye', name: 'Archive Eye', art: 'eye', tint: 0x4a8a7a, hp: 540, atk: 30, def: 28, mag: 44, spd: 20, xp: 180, gold: 110, weak: ['bolt'], moves: [['hex', 2], ['stare', 1]], steal: 'ether' }),
  e({ id: 'coralgolem', name: 'Coral Golem', art: 'golem', tint: 0xe08a6a, hp: 920, atk: 58, def: 40, mag: 6, spd: 6, xp: 215, gold: 130, weak: ['bolt'], resist: ['ice', 'fire'], moves: [['attack', 2], ['tidecrash', 1]], drop: ['tonic', 0.25], shell: { hits: 3, every: 4, text: 'Coral grows shut over it.', broken: 'The coral snaps! It staggers!' }, steal: 'tonic' }),
  e({ id: 'murkmother', name: 'Murkmother', art: 'kraken', tint: 0x3a6a6a, hp: 2100, atk: 72, def: 28, mag: 60, spd: 20, xp: 2600, gold: 2000, weak: ['bolt'], resist: ['ice', 'dark'], tide: -8, moves: [['attack', 2], ['tidecrash', 2], ['brine', 1]], boss: true,
    phases: [
      { below: 0.66, text: 'Murkmother sinks into a cloud of ink!', push: -25, moves: [['inkcloud', 2], ['drain', 2], ['brine', 1]], charge: { skill: 'maelstrom', every: 3, text: 'The water starts to spin...' } },
      { below: 0.33, text: 'She surfaces, thrashing every arm!', power: 1.15, moves: [['attack', 2], ['tidecrash', 2], ['drain', 1]], charge: { skill: 'maelstrom', every: 4, text: 'The water starts to spin...' } },
    ], steal: 'elixir' }),
  // the Black Gull wreck (optional, Vex's old crew)
  e({ id: 'gullcutthroat', name: 'Gull Deckhand', art: 'bandit', tint: 0x4a6a8a, hp: 640, atk: 58, def: 26, mag: 10, spd: 24, xp: 185, gold: 160, weak: ['holy'], moves: [['attack', 2], ['cutlass', 1]], drop: ['smokeball', 0.2], steal: 'smokeball' }),
  e({ id: 'gristle', name: 'Captain Gristle', art: 'bandit', tint: 0x5a8a7a, hp: 2400, atk: 58, def: 30, mag: 30, spd: 28, xp: 2000, gold: 2400, weak: ['holy', 'bolt'], resist: ['ice'], moves: [['attack', 2], ['cutlass', 2], ['tackle', 1]], boss: true,
    charge: { skill: 'broadside', every: 4, text: 'Gristle bellows: "Run out the guns!"' },
    phases: [
      { below: 0.5, text: 'Gristle swigs his grog and laughs!', power: 1.2, moves: [['cutlass', 3], ['attack', 1], ['brine', 1]] },
    ], steal: 'elixir' }),
  // bounties: one on each half's board
  e({ id: 'frostjaw', name: 'Frostjaw', art: 'wolf', tint: 0xf0f8ff, hp: 2000, atk: 106, def: 26, mag: 30, spd: 32, xp: 1000, gold: 0, weak: ['fire'], resist: ['ice'], moves: [['attack', 2], ['frostbite', 2], ['blizzard', 1], ['shriek', 1]], boss: true,
    charge: { skill: 'pounce', every: 4, text: 'Frostjaw crouches in the snow...' }, steal: 'tonic' }),
  e({ id: 'reefking', name: 'The Reef King', art: 'crab', tint: 0xff9a5a, hp: 2500, atk: 84, def: 46, mag: 30, spd: 10, xp: 1000, gold: 0, weak: ['bolt'], resist: ['ice', 'fire'], moves: [['attack', 3], ['tackle', 1], ['tidecrash', 1]], boss: true,
    charge: { skill: 'clawcrush', every: 4, text: 'The Reef King raises its great claw...' },
    phases: [{ below: 0.5, text: 'Its shell cracks open!', tint: 0xb0c8e0, weak: ['bolt', 'fire'], resist: ['ice'], power: 1.1 }], steal: 'salve' }),
];

export const TROOPS6: Record<string, string[]> = {
  // the Frostmarch
  fm1: ['snowwolf', 'snowwolf'],
  fm2: ['frostimp', 'rimebat'],
  fm3: ['icegolem'],
  fm4: ['rimegoblin', 'frostimp'],
  fm5: ['rimebat', 'rimebat'],
  // the Rimeglass Vault
  rv1: ['hoarknight'],
  rv2: ['frostwisp', 'icespider'],
  rv3: ['frozeneye', 'frostwisp'],
  rv4: ['icespider', 'icespider'],
  rv5: ['hoarknight', 'frozeneye'],
  // the Saltmere
  sm1: ['reefcrab'],
  sm2: ['saltslime', 'gullharpy'],
  sm3: ['mudtoad', 'saltslime'],
  sm4: ['gullharpy', 'gullharpy'],
  // the Sunken Archive
  sa1: ['drownedscribe', 'inkwisp'],
  sa2: ['coralgolem'],
  sa3: ['archiveeye', 'inkwisp'],
  sa4: ['drownedscribe', 'archiveeye'],
  // the Black Gull wreck
  gw1: ['gullcutthroat', 'drownedmate'],
  gw2: ['gullcutthroat', 'gullcutthroat'],
  boss_rimehorn: ['rimehorn'],
  boss_hoarwraith: ['hoarwraith'],
  boss_murkmother: ['murkmother'],
  boss_gristle: ['gristle', 'gullcutthroat'],
  bounty_frostjaw: ['frostjaw'],
  bounty_reefking: ['reefking'],
};
