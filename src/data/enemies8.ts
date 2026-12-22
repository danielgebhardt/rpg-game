/**
 * Chapter 8, The Keeper's Truth: the Vesper Vale, Vesperholt, the Hollow Sanctum, and the optional glasshouse
 * and Keepers' Rest. Four heroes of about level 28-32 (tests/chapter8.test.ts). Every boss has a trick of its
 * own: chapter 7's rules (summon, twin, shift, stance, a wind-up that breaks) and bossmech.ts (ward, adapt,
 * regrow, barrier).
 */
import type { EnemyDef } from './enemies';

const e = (d: EnemyDef) => d;

export const ENEMIES8: EnemyDef[] = [
  // ---------------------------------------------------------------- the Vesper Vale and the hedge garden
  e({ id: 'scarecrow', name: 'Loose Scarecrow', art: 'scarecrow', tint: 0x5a6a4a, hp: 1150, atk: 96, def: 40, mag: 10, spd: 20, xp: 380, gold: 190, weak: ['fire'], resist: ['bolt'], moves: [['attack', 2], ['scythe', 1]], drop: ['megatonic', 0.1], steal: 'megatonic' }),
  e({ id: 'valewolf', name: 'Vesper Hound', art: 'wolf', tint: 0x9a7a5a, hp: 980, atk: 100, def: 34, mag: 10, spd: 34, xp: 360, gold: 160, weak: ['bolt'], moves: [['attack', 3], ['bite', 1]], steal: 'salve' }),
  e({ id: 'duskpixie', name: 'Dusk Pixie', art: 'pixie', tint: 0xb87ad0, hp: 780, atk: 52, def: 30, mag: 60, spd: 36, xp: 350, gold: 170, weak: ['fire'], resist: ['dark'], tide: -4, moves: [['hex', 2], ['snuff', 1], ['lullaby', 1]], steal: 'hiether' }),
  e({ id: 'hedgeling', name: 'Hedgeling', art: 'mushroom', tint: 0x5a8a4a, hp: 1100, atk: 90, def: 40, mag: 30, spd: 14, xp: 370, gold: 170, weak: ['fire'], resist: ['ice'], moves: [['attack', 2], ['spores', 1]], drop: ['antidote', 0.3], steal: 'antidote' }),
  // ---------------------------------------------------------------- Vesperholt
  e({ id: 'dustmaid', name: 'Dust Maid', art: 'dustmaid', tint: 0x8a90a8, hp: 900, atk: 88, def: 32, mag: 40, spd: 26, xp: 380, gold: 180, weak: ['fire', 'holy'], resist: ['dark'], moves: [['attack', 2], ['dustcloud', 1], ['silverware', 1]], steal: 'hiether' }),
  e({ id: 'suitwalker', name: 'Hollow Suit', art: 'knight', tint: 0x7a7088, hp: 1350, atk: 102, def: 52, mag: 8, spd: 14, xp: 430, gold: 230, weak: ['bolt'], resist: ['dark'], moves: [['attack', 3], ['tackle', 1]], drop: ['megatonic', 0.15], steal: 'megatonic' }),
  e({ id: 'gazer', name: 'Portrait Eye', art: 'eye', tint: 0xb08a4a, hp: 880, atk: 50, def: 36, mag: 60, spd: 22, xp: 390, gold: 200, weak: ['fire', 'bolt'], moves: [['hex', 2], ['coldvarnish', 1], ['stare', 1]], steal: 'ether' }),
  e({ id: 'inkling', name: 'Inkling', art: 'slime', tint: 0x2a2a4a, hp: 960, atk: 80, def: 34, mag: 54, spd: 20, xp: 370, gold: 170, weak: ['holy', 'bolt'], resist: ['dark'], tide: -4, moves: [['attack', 1], ['inkcloud', 1], ['drain', 1]], steal: 'hiether' }),
  // ---------------------------------------------------------------- the Hollow Sanctum
  e({ id: 'oathbreaker', name: 'Oathbreaker', art: 'skeleton', tint: 0x9a94b0, hp: 1250, atk: 106, def: 44, mag: 20, spd: 20, xp: 440, gold: 230, weak: ['holy'], resist: ['dark'], moves: [['attack', 2], ['duskblade', 1]], drop: ['megatonic', 0.12], steal: 'salve' }),
  e({ id: 'umbraling', name: 'Umbraling', art: 'imp', tint: 0x5a2a8a, hp: 960, atk: 70, def: 34, mag: 66, spd: 30, xp: 420, gold: 200, weak: ['holy'], resist: ['dark'], tide: -6, moves: [['hex', 2], ['darkwave', 1]], steal: 'hiether' }),
  e({ id: 'sealshade', name: 'Seal Shade', art: 'wraith', tint: 0x6a5aa8, hp: 1050, atk: 60, def: 36, mag: 64, spd: 24, xp: 430, gold: 210, weak: ['holy', 'fire'], resist: ['dark', 'ice'], tide: -6, moves: [['drain', 2], ['shriek', 1], ['darkwave', 1]], steal: 'elixir' }),
  // ---------------------------------------------------------------- the glasshouse, the Keepers' Rest
  e({ id: 'thornspider', name: 'Thorn Spider', art: 'spider', tint: 0x7a9a4a, hp: 1050, atk: 100, def: 38, mag: 20, spd: 28, xp: 400, gold: 190, weak: ['fire'], moves: [['attack', 2], ['venombite', 1]], steal: 'antidote' }),
  e({ id: 'bellwraith', name: 'Bell Warden', art: 'knight', tint: 0xc8a050, hp: 1500, atk: 112, def: 54, mag: 30, spd: 16, xp: 520, gold: 280, weak: ['dark'], resist: ['holy'], moves: [['attack', 2], ['sunwheel', 1]], drop: ['megatonic', 0.2], steal: 'megatonic' }),
  e({ id: 'tombwisp', name: 'Oath Wisp', art: 'wisp', tint: 0xffe080, hp: 940, atk: 40, def: 42, mag: 68, spd: 28, xp: 480, gold: 230, weak: ['dark', 'ice'], resist: ['holy', 'fire'], moves: [['ember', 1], ['sunwheel', 1], ['dustcloud', 1]], steal: 'hiether' }),

  // ---------------------------------------------------------------- bosses
  // Madam Wray: ring, and the servants come. While one stands, hardly anything touches her.
  e({ id: 'wray', name: 'Madam Wray', art: 'wray', tint: 0x3a3450, hp: 8000, atk: 158, def: 38, mag: 115, spd: 22, xp: 3200, gold: 2800, weak: ['fire', 'holy'], resist: ['dark'], tide: -8, moves: [['silverware', 2], ['snuff', 2], ['attack', 1]], boss: true,
    mech: { ward: { cut: 0.7, text: 'Her maids step in! Deal with them first.' } },
    summon: { id: 'dustmaid', n: 2, every: 3, text: 'Madam Wray rings for the maids.' },
    phases: [
      { below: 0.4, text: '"Must I do everything myself?"', power: 1.12, summon: null, moves: [['silverware', 3], ['snuff', 1], ['attack', 1]], charge: { skill: 'lastbell', every: 3, text: 'She lifts the last bell in the house...' } },
    ], steal: 'elixir' }),
  // the Painted Duet: one frame can't hang without the other
  e({ id: 'paintedlord', name: 'The Painted Lord', art: 'paintedlord', tint: 0x2e4a6a, hp: 4600, atk: 140, def: 44, mag: 25, spd: 22, xp: 1700, gold: 1500, weak: ['bolt'], resist: ['ice'], moves: [['attack', 2], ['brushstroke', 2]], boss: true, twin: { after: 3, text: 'The Lady paints her husband back in.' }, steal: 'megatonic' }),
  e({ id: 'paintedlady', name: 'The Painted Lady', art: 'paintedlady', tint: 0x7a3050, hp: 4200, atk: 75, def: 34, mag: 88, spd: 28, xp: 1700, gold: 1500, weak: ['fire'], resist: ['bolt'], moves: [['turpentine', 2], ['coldvarnish', 2]], boss: true, twin: { after: 3, text: 'The Lord hangs his wife back up.' }, steal: 'hiether' }),
  // the Inkbound Codex: it turns a page, and with it what hurts it
  e({ id: 'inkboundcodex', name: 'The Inkbound Codex', art: 'codex', tint: 0x6a2a34, hp: 8000, atk: 143, def: 36, mag: 103, spd: 20, xp: 3400, gold: 3000, tide: -8, moves: [['pageblades', 2], ['inkcloud', 1], ['coldvarnish', 1], ['attack', 1]], boss: true,
    shift: { every: 2, cycle: [
      { weak: ['fire'], resist: ['ice', 'bolt', 'dark'], text: 'It turns to a dry, dusty page.' },
      { weak: ['bolt'], resist: ['fire', 'ice', 'dark'], text: 'It turns to a page wet with ink.' },
      { weak: ['holy'], resist: ['fire', 'bolt', 'dark'], text: 'It turns to a page of black prayers.' },
    ] },
    phases: [
      { below: 0.35, text: 'Every page tears loose at once!', power: 1.1, moves: [['pageblades', 3], ['inkcloud', 1]], charge: { skill: 'inkflood', every: 4, text: 'The ink climbs up out of the book...' } },
    ], steal: 'elixir' }),
  // Morvane's Shadow: learns what you lean on, then waits for your blade, then drags the night down
  e({ id: 'morvaneshadow', name: 'Morvane\'s Shadow', art: 'morvaneshadow', tint: 0x5a2a80, hp: 8300, atk: 146, def: 40, mag: 97, spd: 26, xp: 6000, gold: 5000, weak: ['holy'], resist: ['dark'], tide: -10, moves: [['hollowblade', 2], ['attack', 2], ['wyrmbreath', 1]], boss: true,
    mech: { adapt: { text: 'The Shadow learns to stand %.' } },
    phases: [
      { below: 0.65, text: '"You fight like Aldric."', moves: [['hollowblade', 3], ['wyrmbreath', 1]], stance: { kind: 'blades', every: 3, blades: 'It waits for your blades. Don\'t strike!' } },
      { below: 0.3, text: 'Behind him, something huge wakes.', push: -40, power: 1.12, stance: null, moves: [['wyrmbreath', 2], ['hollowblade', 2]], charge: { skill: 'daylast', every: 4, text: 'It breathes in the last of the light...' } },
    ], steal: 'elixir' }),
  // Briarheart (optional): grows back every round it isn't burned
  e({ id: 'briarheart', name: 'Briarheart', art: 'briarheart', tint: 0x3a5a34, hp: 8200, atk: 165, def: 38, mag: 75, spd: 14, xp: 3000, gold: 2400, weak: ['fire'], resist: ['ice', 'bolt'], moves: [['thornlash', 3], ['attack', 2], ['pollen', 1]], boss: true,
    mech: { regrow: { share: 0.08, stop: 'fire', text: 'The briars grow back. Fire would stop it.', stopText: 'The burnt briars can\'t grow back.' } },
    phases: [
      { below: 0.45, text: 'The heart beats faster and faster!', power: 1.1, charge: { skill: 'briarwall', every: 4, text: 'Every root in the house pulls tight...' } },
    ], steal: 'elixir' }),
  // the First Keeper (optional superboss): break the light before the bell tolls
  e({ id: 'firstkeeper', name: 'The First Keeper', art: 'firstkeeper', tint: 0x4a3a78, hp: 9000, atk: 142, def: 46, mag: 94, spd: 24, xp: 8000, gold: 6000, weak: ['dark', 'ice'], resist: ['holy'], moves: [['keeperstaff', 2], ['sunwheel', 1], ['attack', 2]], boss: true,
    mech: { barrier: { first: 2, every: 5, hp: 0.13, fuse: 2, skill: 'firsttoll', text: 'A bell of light closes round him. Break it!', breakText: 'The bell of light breaks! He staggers!', lastText: 'The bell is about to toll!' } },
    phases: [
      { below: 0.45, text: '"Three hundred years. Show me why."', power: 1.1, moves: [['keeperstaff', 2], ['sunwheel', 2], ['attack', 1]], mech: { barrier: { first: 1, every: 4, hp: 0.13, fuse: 2, skill: 'firsttoll', text: 'A bell of light closes round him. Break it!', breakText: 'The bell of light breaks! He staggers!', lastText: 'The bell is about to toll!' } } },
    ], steal: 'elixir' }),

  // ---------------------------------------------------------------- bounties from Candlemere's board
  e({ id: 'gallowscrow', name: 'The Gallows Crow', art: 'gallowscrow', tint: 0x2e2a3a, hp: 8000, atk: 218, def: 34, mag: 113, spd: 38, xp: 1600, gold: 0, weak: ['bolt'], resist: ['dark'], moves: [['attack', 2], ['gust', 3], ['shriek', 1]], boss: true,
    charge: { skill: 'gallowsdrop', every: 5, text: 'The Crow climbs. Lightning would drop it.', cancel: { element: 'bolt', text: 'Struck out of the air! It crashes down.' } },
    phases: [
      { below: 0.5, text: 'The gallows creak. More wings come!', power: 1.15, moves: [['gust', 3], ['attack', 2]], charge: { skill: 'gallowsdrop', every: 4, text: 'The Crow climbs. Lightning would drop it.', cancel: { element: 'bolt', text: 'Struck out of the air! It crashes down.' } } },
    ], steal: 'elixir' }),
  e({ id: 'weepingsuit', name: 'The Weeping Suit', art: 'weepingsuit', tint: 0x8a98b0, hp: 7400, atk: 172, def: 48, mag: 78, spd: 16, xp: 1600, gold: 0, weak: ['bolt'], resist: ['ice'], moves: [['attack', 2], ['tearblade', 1]], boss: true,
    mech: { regrow: { share: 0.07, stop: 'bolt', text: 'Its tears fill the dents. Try lightning.', stopText: 'The plates spark. The dents stay.' } }, steal: 'salve' }),
  e({ id: 'lanternthief', name: 'The Lantern Thief', art: 'lanternthief', tint: 0x9a7ab0, hp: 5400, atk: 132, def: 32, mag: 92, spd: 32, xp: 1600, gold: 0, weak: ['ice'], resist: ['fire'], moves: [['lampflare', 2], ['attack', 2], ['spores', 1]], boss: true,
    mech: { ward: { cut: 0.8, text: 'The lanterns dazzle. Put them out!' } }, steal: 'hiether' }),
  e({ id: 'stolenlamp', name: 'Stolen Lantern', art: 'wisp', tint: 0xffb040, hp: 1700, atk: 36, def: 36, mag: 60, spd: 18, xp: 200, gold: 0, weak: ['ice'], resist: ['fire'], moves: [['ember', 2], ['lampflare', 1]], steal: 'fireflask' }),
];

export const TROOPS8: Record<string, string[]> = {
  // the Vesper Vale
  vv1: ['scarecrow', 'duskpixie'],
  vv2: ['valewolf', 'valewolf'],
  vv3: ['hedgeling', 'duskpixie'],
  vv4: ['scarecrow', 'scarecrow'],
  vv5: ['valewolf', 'hedgeling', 'valewolf'],
  // the hedge garden
  mg1: ['hedgeling', 'hedgeling'],
  mg2: ['duskpixie', 'hedgeling', 'duskpixie'],
  mg3: ['valewolf', 'duskpixie'],
  mg4: ['suitwalker', 'hedgeling'],
  // Vesperholt
  vh1: ['dustmaid', 'dustmaid'],
  vh2: ['suitwalker', 'gazer'],
  vh3: ['inkling', 'gazer'],
  vh4: ['suitwalker', 'dustmaid'],
  vh5: ['inkling', 'dustmaid', 'inkling'],
  // the Hollow Sanctum
  hs1: ['oathbreaker', 'umbraling'],
  hs2: ['sealshade', 'umbraling'],
  hs3: ['oathbreaker', 'oathbreaker'],
  hs4: ['sealshade', 'oathbreaker'],
  hs5: ['suitwalker', 'sealshade'],
  // the glasshouse
  gh1: ['hedgeling', 'thornspider'],
  gh2: ['thornspider', 'thornspider'],
  gh3: ['duskpixie', 'thornspider', 'duskpixie'],
  // the Keepers' Rest
  kr1: ['bellwraith', 'tombwisp'],
  kr2: ['tombwisp', 'tombwisp'],
  kr3: ['bellwraith', 'oathbreaker'],
  kr4: ['tombwisp', 'oathbreaker', 'tombwisp'],
  boss_wray: ['wray'],
  boss_duet: ['paintedlord', 'paintedlady'],
  boss_codex: ['inkboundcodex'],
  boss_shadow: ['morvaneshadow'],
  boss_briarheart: ['briarheart'],
  boss_firstkeeper: ['firstkeeper'],
  bounty_gallowscrow: ['gallowscrow'],
  bounty_weepingsuit: ['weepingsuit'],
  bounty_lanternthief: ['lanternthief', 'stolenlamp', 'stolenlamp'],
};
