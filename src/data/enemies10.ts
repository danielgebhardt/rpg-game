/**
 * Chapter 10, Daybreak: the Wyrm's hollow under Brindle's well, the Umbral Wyrm, and the optional First Four. Four
 * heroes who arrive at level 40 and leave at about 46: the cap goes up to 50 here (tests/chapter10.test.ts). Each boss has a rule of its own (bossmech.ts): the
 * Thousand-Eyed `eyes`, the Kind Dream `feast`, the Wyrm `nightfall` and then `swallow` with the `LIGHTS` on the
 * party's side. The First Four is a fight between two parties of four.
 */
import type { EnemyDef } from './enemies';

const e = (d: EnemyDef) => d;

export const ENEMIES10: EnemyDef[] = [
  // ---------------------------------------------------------------- the Well Stair and the Ribs
  e({ id: 'wellshade', name: 'Well Shade', art: 'wraith', tint: 0x4a6ab0, hp: 1700, atk: 110, def: 46, mag: 108, spd: 28, xp: 1060, gold: 300, weak: ['holy', 'fire'], resist: ['dark', 'ice'], tide: -6, moves: [['marrowchill', 1], ['drain', 1], ['nightthread', 1]], steal: 'hiether' }),
  e({ id: 'ribcrawler', name: 'Rib Crawler', art: 'spider', tint: 0xc8bca8, hp: 2000, atk: 178, def: 56, mag: 37, spd: 30, xp: 1090, gold: 310, weak: ['fire'], resist: ['dark'], moves: [['attack', 2], ['ribcrack', 1]], drop: ['megatonic', 0.12], steal: 'megatonic' }),
  e({ id: 'marrowworm', name: 'Marrow Worm', art: 'worm', tint: 0x9a7a9a, hp: 2400, atk: 186, def: 50, mag: 49, spd: 14, xp: 1150, gold: 340, weak: ['bolt'], resist: ['ice'], moves: [['attack', 3], ['ribcrack', 1]], drop: ['megatonic', 0.15], shell: { hits: 5, every: 4, text: 'Bone grows shut over the worm.', broken: 'The bone splits! The worm staggers!' }, steal: 'elixir' }),
  e({ id: 'scaleling', name: 'Scale of Night', art: 'imp', tint: 0x3a1a5a, hp: 1500, atk: 135, def: 48, mag: 112, spd: 36, xp: 1040, gold: 290, weak: ['holy'], resist: ['dark'], tide: -6, moves: [['nightthread', 2], ['darkwave', 1]], steal: 'hiether' }),
  // ---------------------------------------------------------------- the Dreaming
  e({ id: 'baddream', name: 'Bad Dream', art: 'pixie', tint: 0xe890c0, hp: 1700, atk: 101, def: 42, mag: 124, spd: 40, xp: 1120, gold: 310, weak: ['bolt'], resist: ['holy'], moves: [['softvoice', 1], ['nightthread', 2]], stance: { kind: 'mirror', every: 3, first: true, mirror: 'The dream shows you your own face.' }, steal: 'hiether' }),
  e({ id: 'sleepwalker', name: 'Sleepwalker', art: 'knight', tint: 0xa8a0d8, hp: 2600, atk: 200, def: 64, mag: 38, spd: 18, xp: 1200, gold: 360, weak: ['ice'], resist: ['fire'], moves: [['attack', 2], ['tackle', 1]], drop: ['megatonic', 0.15], steal: 'megatonic' }),
  e({ id: 'countedsheep', name: 'The Hundredth Hare', art: 'hare', tint: 0xf0e8ff, hp: 1800, atk: 189, def: 44, mag: 76, spd: 46, xp: 1090, gold: 330, weak: ['fire'], moves: [['attack', 2], ['softvoice', 1]], steal: 'elixir' }),
  // ---------------------------------------------------------------- the Heart Road
  e({ id: 'heartguard', name: 'Heart Guard', art: 'golem', tint: 0x5a2a6a, hp: 3000, atk: 213, def: 70, mag: 51, spd: 14, xp: 1340, gold: 400, weak: ['holy'], resist: ['dark', 'fire'], moves: [['attack', 2], ['ribcrack', 1]], drop: ['elixir', 0.08], shell: { hits: 5, every: 4, text: 'The guard folds its stone arms.', broken: 'The arms crack! The guard staggers!' }, steal: 'elixir' }),
  e({ id: 'umbralwing', name: 'Umbral Wing', art: 'drake', tint: 0x4a2a8a, hp: 2500, atk: 180, def: 56, mag: 128, spd: 32, xp: 1320, gold: 390, weak: ['ice', 'holy'], resist: ['dark'], tide: -8, moves: [['oldember', 1], ['attack', 2], ['darkwave', 1]], steal: 'hiether' }),
  // ---------------------------------------------------------------- the Lungs
  e({ id: 'heldbreath', name: 'Held Breath', art: 'wraith', tint: 0x7ac8c0, hp: 2100, atk: 118, def: 44, mag: 131, spd: 38, xp: 1230, gold: 350, weak: ['fire'], resist: ['ice'], moves: [['marrowchill', 2], ['nightthread', 1]], steal: 'hiether' }),

  // ---------------------------------------------------------------- bosses
  // the Thousand-Eyed: every blow shuts an eye, and every eye left open burns someone
  e({ id: 'thousandeyed', name: 'The Thousand-Eyed', art: 'thousandeyed', tint: 0x4a3a6a, hp: 20800, atk: 259, def: 56, mag: 139, spd: 24, xp: 10920, gold: 5000, weak: ['bolt'], resist: ['dark'], moves: [['lashes', 2], ['glare', 1], ['attack', 1]], boss: true,
    mech: { eyes: { start: 6, more: 4, max: 9, burn: 0.6, stare: 'Every open eye looks at you.', shut: 'Every eye is shut!' } },
    phases: [
      { below: 0.45, text: 'New eyes open on the wall behind it!', power: 1.08, moves: [['lashes', 2], ['glare', 2], ['blacktears', 2]], mech: { eyes: { start: 6, more: 5, max: 11, burn: 0.6, stare: 'Every open eye looks at you.', shut: 'Every eye is shut!' } } },
    ], steal: 'elixir' }),
  // the Kind Dream: feeds on sleepers, then forgets to be kind
  e({ id: 'kinddream', name: 'The Kind Dream', art: 'kinddream', tint: 0xf0b8d0, hp: 9000, atk: 228, def: 50, mag: 182, spd: 30, xp: 11760, gold: 5200, weak: ['fire'], resist: ['holy', 'ice'], moves: [['softvoice', 2], ['hush', 2], ['warmhands', 2]], boss: true,
    mech: { feast: { share: 0.085, text: 'It drinks the sleepers\' dreams.' } },
    phases: [
      { below: 0.45, text: '"Why won\'t you STAY?"', tint: 0x6a2a5a, weak: ['holy'], resist: ['fire', 'dark'], power: 1.1, moves: [['warmhands', 2], ['hush', 1], ['smother', 2]], charge: { skill: 'wakingscream', every: 4, text: 'It draws one long, shaking breath...' } },
    ], steal: 'elixir' }),
  // the Umbral Wyrm, asleep no longer: it drags the Tide down until night falls
  e({ id: 'umbralwyrm', name: 'The Umbral Wyrm', art: 'umbralwyrm', tint: 0x4a2a7a, hp: 18200, atk: 279, def: 60, mag: 155, spd: 26, xp: 0, gold: 0, weak: ['holy'], resist: ['dark'], tide: -8, moves: [['nightclaw', 2], ['umbraltide', 2], ['tailfall', 1]], boss: true, giant: true,
    mech: { nightfall: { pull: 22, power: 112, reset: -10, text: 'The last light goes out.' } },
    phases: [
      { below: 0.5, text: 'Black scales close over it like doors.', moves: [['nightclaw', 2], ['umbraltide', 1], ['tailfall', 2]], shell: { hits: 7, every: 4, text: 'Black scales close over it like doors.', broken: 'The scales burst! It reels!' } },
    ] }),
  // and again, with nothing held back. The towns of Aldmere light their lamps (LIGHTS in bossmech.ts)
  e({ id: 'wyrmunbound', name: 'The Wyrm Unbound', art: 'wyrmunbound', tint: 0x2a1450, hp: 23000, atk: 283, def: 60, mag: 162, spd: 28, xp: 0, gold: 0, weak: ['holy'], resist: ['dark'], tide: -10, moves: [['nightclaw', 2], ['umbraltide', 2], ['tailfall', 2]], boss: true, giant: true,
    mech: { swallow: { first: 2, every: 4, hold: 0.09, bite: 0.16, text: '% is swallowed by the dark!', freeText: '% tears free!' } },
    phases: [
      { below: 0.55, text: 'Its heart burns white behind its ribs.', tint: 0x7a2050, weak: ['ice', 'holy'], resist: ['dark', 'fire'], moves: [['nightclaw', 2], ['tailfall', 1], ['umbraltide', 1], ['heartflare', 2]], charge: { skill: 'starless', every: 5, text: 'It breathes in. The stars lean toward it.' } },
      { below: 0.2, text: '"I WAS HERE BEFORE THE MORNING."', power: 1.1, moves: [['umbraltide', 2], ['nightclaw', 3], ['heartflare', 2]] },
    ] }),

  // ---------------------------------------------------------------- the First Four (optional superboss)
  e({ id: 'firstknight', name: 'Shade of the Knight', art: 'firstknight', tint: 0x6a7ab8, hp: 5700, atk: 268, def: 66, mag: 46, spd: 22, xp: 4760, gold: 2500, weak: ['bolt'], resist: ['dark'], moves: [['attack', 2], ['oldoath', 2], ['holdtheline', 1]], boss: true, stance: { kind: 'blades', every: 3, blades: 'The Knight lowers his blade and waits.' }, steal: 'elixir' }),
  e({ id: 'firstwitch', name: 'Shade of the Witch', art: 'firstwitch', tint: 0xb85a6a, hp: 4700, atk: 93, def: 44, mag: 184, spd: 30, xp: 4760, gold: 2500, weak: ['ice'], resist: ['fire', 'dark'], moves: [['coldspark', 3], ['nightthread', 1], ['marrowchill', 1]], boss: true, charge: { skill: 'firstfire', every: 4, text: 'The Witch gathers the first fire...', cancel: { element: 'ice', text: 'The first fire hisses out!' } }, steal: 'elixir' }),
  e({ id: 'firstsinger', name: 'Shade of the Singer', art: 'firstsinger', tint: 0x8ab89a, hp: 4500, atk: 140, def: 50, mag: 142, spd: 20, xp: 4760, gold: 2500, weak: ['fire'], resist: ['dark', 'ice'], moves: [['lasthymn', 2], ['nightthread', 2], ['softvoice', 1]], boss: true, steal: 'elixir' }),
  e({ id: 'firstrogue', name: 'Shade of the Rogue', art: 'firstrogue', tint: 0x9a7ac8, hp: 4700, atk: 251, def: 46, mag: 59, spd: 44, xp: 4760, gold: 2500, weak: ['holy'], resist: ['dark'], moves: [['fingerknives', 2], ['attack', 2], ['quickexit', 1]], boss: true, steal: 'elixir' }),

  // ---------------------------------------------------------------- Old Brindle (optional)
  // the Good Neighbour: whatever the party puts on, she borrows
  e({ id: 'goodneighbour', name: 'The Good Neighbour', art: 'goodneighbour', tint: 0xb07a5a, hp: 14600, atk: 363, def: 54, mag: 189, spd: 22, xp: 7280, gold: 6000, weak: ['ice'], resist: ['fire', 'dark'], moves: [['spoonrap', 2], ['hotcrumbs', 2], ['tuckedin', 1]], boss: true,
    mech: { borrow: { text: 'She borrows that, just for a minute.' } },
    charge: { skill: 'kettleson', every: 5, text: 'She puts the kettle on.' },
    phases: [{ below: 0.5, text: 'She puts on one more coat. It is yours.', power: 1.1, moves: [['spoonrap', 2], ['sparecoat', 2], ['tuckedin', 1], ['hotcrumbs', 1]] }], steal: 'elixir' }),

  // ---------------------------------------------------------------- bounties from the vigil board
  // the Tallyman: counts you out, and shuts his ledger on you
  e({ id: 'tallyman', name: 'The Tallyman', art: 'tallyman', tint: 0x3a4a3a, hp: 15400, atk: 353, def: 54, mag: 205, spd: 26, xp: 5040, gold: 0, weak: ['fire'], resist: ['dark'], tide: -12, moves: [['finalsum', 1], ['inkrain', 2], ['attack', 2]], boss: true,
    mech: { barrier: { first: 4, every: 4, hp: 0.13, fuse: 2, skill: 'paidinfull', text: 'The Tallyman shuts his ledger round him.', breakText: 'The ledger bursts! Pages everywhere!', lastText: 'He draws a line under your names.' } },
    phases: [{ below: 0.55, text: 'He turns to a red page and starts again.', tint: 0x6a2a2a, power: 1.4, moves: [['inkrain', 3], ['attack', 2], ['finalsum', 1]] }], steal: 'antidote' }),
  // Gulpjaw: what the Wyrm does, but with a pond's worth of manners
  e({ id: 'gulpjaw', name: 'Gulpjaw', art: 'gulpjaw', tint: 0x5a8a5a, hp: 18200, atk: 457, def: 52, mag: 145, spd: 18, xp: 5040, gold: 0, weak: ['bolt', 'fire'], resist: ['ice'], moves: [['wetchew', 2], ['belch', 1], ['attack', 2]], boss: true,
    mech: { swallow: { first: 2, every: 3, hold: 0.09, bite: 0.13, text: 'Gulpjaw swallows % whole!', freeText: '% is spat out!' } }, steal: 'megatonic' }),
  // the Unlit Rider: closes its own wounds with borrowed dark, and throws back whatever you lean on
  e({ id: 'unlitrider', name: 'The Unlit Rider', art: 'unlitrider', tint: 0x3a3a5a, hp: 19600, atk: 315, def: 58, mag: 93, spd: 34, xp: 5040, gold: 0, weak: ['holy'], resist: ['dark', 'ice'], tide: -10, moves: [['coldlance', 2], ['attack', 2], ['longshadow', 1]], boss: true,
    mech: { regrow: { share: 0.045, stop: 'holy', text: 'The dark closes over its wounds.', stopText: 'Its wounds glow, and stay open.' } },
    charge: { skill: 'snuffride', every: 5, text: 'It wheels its horse at the far wall...' }, steal: 'salve' }),
];

export const TROOPS10: Record<string, string[]> = {
  // the Well Stair and the Ribs
  wy1: ['wellshade', 'ribcrawler'],
  wy2: ['ribcrawler', 'ribcrawler'],
  wy3: ['marrowworm', 'wellshade'],
  wy4: ['scaleling', 'ribcrawler', 'scaleling'],
  // the Dreaming
  wy5: ['baddream', 'sleepwalker'],
  wy6: ['countedsheep', 'countedsheep', 'baddream'],
  wy7: ['sleepwalker', 'countedsheep'],
  // the Heart Road and the First Hall
  wy8: ['heartguard', 'scaleling'],
  wy9: ['umbralwing', 'umbralwing'],
  wy10: ['heartguard', 'umbralwing'],
  // the Lungs
  wy11: ['heldbreath', 'heldbreath'],
  wy12: ['heldbreath', 'ribcrawler', 'wellshade'],
  // Old Brindle
  wy13: ['sleepwalker', 'sleepwalker'],
  wy14: ['baddream', 'sleepwalker', 'countedsheep'],
  // a dream that was believed
  wy_nightmare: ['baddream', 'sleepwalker', 'baddream'],
  boss_thousandeyed: ['thousandeyed'],
  boss_kinddream: ['kinddream'],
  boss_umbralwyrm: ['umbralwyrm'],
  boss_wyrmunbound: ['wyrmunbound'],
  boss_firstfour: ['firstwitch', 'firstsinger', 'firstknight', 'firstrogue'],
  boss_goodneighbour: ['goodneighbour'],
  bounty_tallyman: ['tallyman'],
  bounty_gulpjaw: ['gulpjaw'],
  bounty_unlitrider: ['unlitrider'],
};
