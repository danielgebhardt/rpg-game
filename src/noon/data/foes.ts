/** Foes and the groups they come in. */
import type { Element } from './skills';

export interface FoePhase {
  /** starts when HP falls to this share */
  below: number;
  text: string;
  moves: string[];
  power?: number;
  /** turns of shade in every eight from now on */
  shadeLen?: number;
  /** every turn is dark for this many turns, and then never again: whatever hurts it brings that a turn nearer, and it can't fall before then. The phase after this one starts there. */
  dawnIn?: number;
  /** its own rules from now on */
  rule?: Partial<Foe>;
}
export interface Foe {
  id: string;
  name: string;
  hp: number;
  atk: number;
  mag: number;
  def: number;
  mdef: number;
  spd: number;
  weak?: Element[];
  resist?: Element[];
  /** skill ids, or 'attack' */
  moves: string[];
  xp: number;
  gold: number;
  /** for how it looks beside the party: far weaker foes fall without a battle */
  level: number;
  boss?: boolean;
  /** goes for whoever stands in the sun, and finds nobody if nobody does */
  moth?: boolean;
  /** whoever stands in the shade when its turn comes may fall asleep */
  drowse?: boolean;
  /** hides behind the others: takes only this share of a hit while any of them stands */
  guarded?: number;
  /** every so many turns of the whole battle it strikes, at everyone who stands in the sun */
  tolls?: { every: number; power: number; warn: string; text: string; /** strikes those in the shade instead */ shade?: boolean; skill?: string };
  /** every so many turns sun and shade change places all along the line */
  flips?: { every: number; text: string };
  /** a blow struck at it from the sun gives this share back to whoever struck it */
  glare?: number;
  /** heals by this share of its HP at the end of each turn it takes in the sun */
  basks?: number;
  /** takes the turn whenever somebody waits */
  thieves?: boolean;
  /** out of reach until it stands in the shade: takes only this share of a hit */
  lofty?: number;
  /** a blow struck from a turn in the shade does only this share */
  murky?: number;
  /** takes this much MP from everyone who stands in the shade when its turn comes, and heals a little on it */
  sips?: number;
  /** does what the party did last, with this share of its power */
  copies?: number;
  /** after each of its turns the line of everyone else's turns runs the other way */
  backward?: boolean;
  /** after each of its turns whoever was next in line goes behind everybody */
  precedence?: boolean;
  /** its single blows land on whoever acted last */
  vain?: boolean;
  /** a blow of the same kind (weapon or magic) as the last one to land on it does only this share */
  fussy?: number;
  /** each of its turns adds a turn of shade to every eight; when it is all shade it does this, and begins again. Light shortens it. */
  lengthens?: string;
  /** lives where it is always night: most turns of the battle are shade */
  night?: boolean;
  /** hangs a lure over a turn to come: whichever hero takes that turn is bitten with this skill */
  hangs?: { skill: string; text: string };
  /** a turn that falls in the sun is followed at once by another */
  rouses?: boolean;
  /** jumps in after every so many turns the party takes */
  leaps?: number;
  /** how much of it shows, turn by turn: it can only be hurt there, and only strikes with as much */
  wanes?: number[];
  /** crows whenever the line passes from a turn in the shade to one in the sun: everybody is struck with this skill */
  crows?: { skill: string; text: string };
  /** ties two heroes together: this share of a blow to one lands on the other too, until one acts straight after the other */
  ties?: { share: number; text: string };
  /** its single blows go to whoever has hurt it most since its last turn */
  grudges?: boolean;
  /** shade runs out: every turn a hero takes in it leaves less in each eight, and turns in the sun slowly bring it back */
  scarce?: boolean;
  /** nothing hurts it yet: what it is owed lands all at once at the end of a turn it takes in the shade, and one in the sun lets it off this share */
  putsoff?: { share: number; later: string; now: string };
  /** asleep until the party has struck it this many times (its own turns quiet things down); then up for two turns, in a temper */
  dozes?: { at: number; stirs: string; wakes: string; sleeps: string; snore: string };
  /** taller for every turn anybody takes in the sun and shorter for every one in the shade, up to six: this much stronger for each, and harder to hurt */
  stretches?: number;
  /** each of its turns it puts away the skill the party used last: nobody can use it until this many others have been put away after it */
  tidies?: number;
  /** can't find anybody who stands in the shade; and a blow struck from the shade does only this share to it */
  unseen?: number;
  /** each time it is hurt its next turn comes this much sooner */
  startles?: number;
  /** grows stronger by this much each of its turns */
  interest?: number;
  /** winds up one turn and lets go on the next, about every `every` turns */
  charge?: { skill: string; every: number; text: string };
  phases?: FoePhase[];
}

export const FOES: Record<string, Foe> = {
  skitter: { id: 'skitter', level: 9, name: 'Dune Skitter', hp: 120, atk: 37, mag: 20, def: 34, mdef: 14, spd: 14, weak: ['ice'], moves: ['attack', 'f_nip', 'f_sting'], xp: 24, gold: 14 },
  glasshound: { id: 'glasshound', level: 10, name: 'Glass Hound', hp: 175, atk: 44, mag: 24, def: 26, mdef: 26, spd: 17, weak: ['bolt'], resist: ['light'], moves: ['attack', 'f_pounce', 'f_nip'], xp: 34, gold: 20 },
  mirage: { id: 'mirage', level: 10, name: 'Mirage', hp: 135, atk: 24, mag: 38, def: 18, mdef: 38, spd: 13, weak: ['dark', 'ice'], resist: ['fire'], moves: ['f_glint', 'f_haze', 'attack'], xp: 32, gold: 22 },
  // chapter 1
  gull: { id: 'gull', level: 1, name: 'Squall Gull', hp: 26, atk: 13, mag: 8, def: 8, mdef: 8, spd: 13, weak: ['bolt'], moves: ['attack', 'f_nip'], xp: 10, gold: 6 },
  pincher: { id: 'pincher', level: 2, name: 'Rock Pincher', hp: 34, atk: 16, mag: 6, def: 22, mdef: 6, spd: 8, weak: ['bolt', 'ice'], moves: ['attack', 'attack', 'f_clamp'], xp: 11, gold: 9 },
  glimmer: { id: 'glimmer', level: 3, name: 'Stray Glimmer', hp: 44, atk: 10, mag: 17, def: 10, mdef: 20, spd: 14, weak: ['dark'], resist: ['light', 'fire'], moves: ['f_glint', 'f_glint', 'attack'], xp: 19, gold: 12 },
  jelly: { id: 'jelly', level: 3, name: 'Cave Jelly', hp: 56, atk: 17, mag: 12, def: 12, mdef: 12, spd: 9, weak: ['fire', 'bolt'], resist: ['ice'], moves: ['attack', 'f_sting'], xp: 20, gold: 13 },
  wickling: { id: 'wickling', level: 4, name: 'Wickling', hp: 54, atk: 20, mag: 16, def: 10, mdef: 14, spd: 16, weak: ['ice', 'dark'], resist: ['fire'], moves: ['attack', 'f_nip', 'f_wingdust'], xp: 21, gold: 13 },
  lampback: { id: 'lampback', level: 5, name: 'Lampback', hp: 135, atk: 25, mag: 18, def: 26, mdef: 14, spd: 9, weak: ['ice'], resist: ['fire'], moves: ['attack', 'f_haze', 'f_clamp'], xp: 40, gold: 26 },
  oldpinch: {
    id: 'oldpinch', level: 4, name: 'Old Pinch', hp: 620, atk: 26, mag: 10, def: 30, mdef: 12, spd: 12, weak: ['bolt'], resist: ['fire'], boss: true, xp: 100, gold: 90,
    moves: ['attack', 'f_clamp', 'f_sidle', 'f_spray'],
    charge: { skill: 'f_guillotine', every: 4, text: 'Old Pinch raises the big claw.' },
  },
  wickmoth: {
    id: 'wickmoth', level: 6, name: 'The Wickmoth', hp: 720, atk: 30, mag: 26, def: 18, mdef: 20, spd: 16, weak: ['ice', 'dark'], resist: ['fire', 'light'], boss: true, moth: true, xp: 130, gold: 150,
    moves: ['f_dive', 'attack', 'f_wingdust', 'f_glint'],
    phases: [{ below: 0.5, text: 'The Wickmoth beats at the lamp, and the lamp burns whiter.', moves: ['f_dive', 'f_flare', 'f_wingdust', 'attack'], power: 1.12, shadeLen: 2 }],
  },
  // chapter 2
  imp: { id: 'imp', level: 6, name: 'Brine Imp', hp: 78, atk: 28, mag: 28, def: 14, mdef: 18, spd: 16, weak: ['bolt'], resist: ['ice'], moves: ['attack', 'f_splash', 'f_nip'], xp: 32, gold: 18 },
  ray: { id: 'ray', level: 7, name: 'Kite Ray', hp: 96, atk: 29, mag: 18, def: 16, mdef: 14, spd: 19, weak: ['bolt', 'dark'], moves: ['attack', 'f_nip', 'f_pounce'], xp: 38, gold: 22 },
  cannon: { id: 'cannon', level: 8, name: 'Loose Cannon', hp: 190, atk: 38, mag: 10, def: 36, mdef: 12, spd: 9, weak: ['ice', 'bolt'], resist: ['fire'], moves: ['f_broadside', 'attack'], xp: 66, gold: 40 },
  owl: { id: 'owl', level: 7, name: 'Lampless Owl', hp: 90, atk: 30, mag: 32, def: 14, mdef: 20, spd: 17, weak: ['light', 'fire'], resist: ['dark'], moves: ['f_gloom', 'attack', 'f_nip'], xp: 38, gold: 22 },
  snail: { id: 'snail', level: 8, name: 'Frost Snail', hp: 130, atk: 28, mag: 32, def: 30, mdef: 20, spd: 8, weak: ['fire'], resist: ['ice'], moves: ['f_splash', 'f_frostbreath', 'attack'], xp: 48, gold: 28 },
  idler: { id: 'idler', level: 8, name: 'Idler', hp: 104, atk: 34, mag: 26, def: 16, mdef: 20, spd: 13, weak: ['fire', 'light'], moves: ['attack', 'attack', 'f_yawn', 'f_gloom'], xp: 46, gold: 26 },
  lure: { id: 'lure', level: 9, name: 'Cave Lure', hp: 150, atk: 40, mag: 34, def: 20, mdef: 18, spd: 14, weak: ['bolt', 'light'], resist: ['dark'], moves: ['attack', 'f_gloom', 'f_coil'], xp: 62, gold: 36 },
  bosun: {
    id: 'bosun', level: 9, name: 'The Bosun', hp: 820, atk: 50, mag: 20, def: 60, mdef: 16, spd: 12, weak: ['bolt', 'ice'], resist: ['fire'], boss: true, xp: 220, gold: 0,
    moves: ['attack', 'f_chain', 'f_order', 'f_sidle'],
    charge: { skill: 'f_anchor', every: 4, text: 'The Bosun swings itself up off the sand.' },
    phases: [{ below: 0.4, text: 'Every link of the chain stands up straight.', moves: ['f_chain', 'attack', 'f_order'], power: 1.12 }],
  },
  mooneel: {
    id: 'mooneel', level: 9, name: 'The Moon-Eel', hp: 720, atk: 42, mag: 38, def: 22, mdef: 26, spd: 25, weak: ['bolt'], resist: ['ice', 'dark'], boss: true, xp: 220, gold: 0,
    moves: ['f_nip', 'f_coil', 'f_ripple', 'attack'],
    phases: [{ below: 0.5, text: 'The Moon-Eel burns brighter, and moves like spilled light.', moves: ['f_nip', 'f_coil', 'f_ripple', 'f_sting'], power: 1.15 }],
  },
  longsleep: {
    id: 'longsleep', level: 10, name: 'The Long Sleep', hp: 960, atk: 54, mag: 48, def: 24, mdef: 24, spd: 14, weak: ['light', 'fire'], resist: ['dark'], boss: true, drowse: true, xp: 300, gold: 200,
    moves: ['f_tuckin', 'f_quilt', 'f_gloom', 'attack'],
    phases: [{ below: 0.5, text: 'The quilt slips. Whatever is under it is not asleep.', moves: ['f_tuckin', 'f_quilt', 'f_nightmare', 'attack'], power: 1.12, shadeLen: 4 }],
  },
  doldrum: {
    id: 'doldrum', level: 10, name: 'The Doldrum', hp: 1050, atk: 52, mag: 46, def: 26, mdef: 26, spd: 13, weak: ['bolt', 'fire'], resist: ['ice'], boss: true, xp: 380, gold: 300,
    moves: ['f_sag', 'f_damp', 'f_later', 'attack'],
    charge: { skill: 'f_deadcalm', every: 5, text: 'The last of the air goes out of the sails.' },
    phases: [{ below: 0.5, text: 'The Doldrum spreads itself out across the sun.', moves: ['f_sag', 'f_damp', 'f_later', 'f_yawn'], power: 1.12, shadeLen: 5 }],
  },
  // chapter 3
  eft: { id: 'eft', level: 11, name: 'Pale Eft', hp: 150, atk: 50, mag: 34, def: 24, mdef: 26, spd: 16, weak: ['fire', 'light'], resist: ['ice'], moves: ['attack', 'f_nip', 'f_splash'], xp: 62, gold: 34 },
  ooze: { id: 'ooze', level: 11, name: 'Tank Ooze', hp: 190, atk: 50, mag: 50, def: 50, mdef: 16, spd: 9, weak: ['ice', 'bolt'], moves: ['attack', 'f_draingulp', 'f_splash'], xp: 66, gold: 36 },
  wasp: { id: 'wasp', level: 11, name: 'Gilt Wasp', hp: 105, atk: 52, mag: 30, def: 20, mdef: 22, spd: 22, weak: ['ice', 'dark'], resist: ['light'], moves: ['attack', 'f_sting', 'f_nip'], xp: 56, gold: 38 },
  helm: { id: 'helm', level: 12, name: 'Empty Helmet', hp: 210, atk: 72, mag: 20, def: 44, mdef: 20, spd: 12, weak: ['bolt', 'dark'], resist: ['light'], moves: ['attack', 'f_salute', 'f_pounce'], xp: 78, gold: 46 },
  cog: { id: 'cog', level: 12, name: 'Loose Cog', hp: 120, atk: 54, mag: 24, def: 36, mdef: 20, spd: 20, weak: ['bolt'], moves: ['attack', 'f_nip', 'f_grind'], xp: 58, gold: 34 },
  lens: { id: 'lens', level: 12, name: 'Lens Eye', hp: 140, atk: 24, mag: 62, def: 24, mdef: 40, spd: 14, weak: ['dark', 'ice'], resist: ['light', 'fire'], moves: ['f_glint', 'f_focus', 'f_glint'], xp: 74, gold: 42 },
  jar: { id: 'jar', level: 12, name: 'Cracked Jar', hp: 125, atk: 44, mag: 58, def: 18, mdef: 34, spd: 15, weak: ['light', 'fire'], resist: ['dark'], moves: ['f_gloom', 'attack', 'f_yawn'], xp: 66, gold: 38 },
  sunguard: { id: 'sunguard', level: 12, name: 'Sun Guard', hp: 330, atk: 60, mag: 24, def: 40, mdef: 26, spd: 12, weak: ['dark', 'bolt'], resist: ['light'], moves: ['attack', 'f_salute', 'f_shield'], xp: 90, gold: 60 },
  aurel: {
    id: 'aurel', level: 13, name: 'Captain Aurel', hp: 820, atk: 69, mag: 54, def: 38, mdef: 34, spd: 15, weak: ['dark', 'ice'], resist: ['light'], boss: true, guarded: 0.25, xp: 380, gold: 300,
    moves: ['f_brightedge', 'f_dazzle', 'attack', 'f_muster'],
    phases: [{ below: 0.45, text: 'Captain Aurel throws his helmet away. His face is very red.', moves: ['f_brightedge', 'f_parade', 'attack', 'f_dazzle'], power: 1.15 }],
  },
  drain: {
    id: 'drain', level: 13, name: 'The Drain', hp: 1600, atk: 121, mag: 94, def: 30, mdef: 28, spd: 14, weak: ['fire', 'light'], resist: ['ice'], boss: true, xp: 420, gold: 0,
    moves: ['f_draingulp', 'f_suck', 'attack', 'f_ripple'],
    phases: [{ below: 0.4, text: 'The Drain opens all the way.', moves: ['f_draingulp', 'f_suck', 'f_backwash', 'attack'], power: 1.12 }],
  },
  taxman: {
    id: 'taxman', level: 14, name: 'The Collector', hp: 1800, atk: 97, mag: 48, def: 46, mdef: 26, spd: 14, weak: ['bolt', 'dark'], resist: ['fire', 'light'], boss: true, interest: 0.05, xp: 460, gold: 0,
    moves: ['f_levy', 'f_stamp', 'attack', 'f_coins'],
    phases: [{ below: 0.35, text: 'The Collector prints a long red receipt.', moves: ['f_levy', 'f_stamp', 'f_coins', 'f_grind'] }],
  },
  engine: {
    id: 'engine', level: 14, name: 'The One Clock', hp: 1950, atk: 68, mag: 59, def: 40, mdef: 34, spd: 14, weak: ['bolt', 'dark'], resist: ['light', 'fire'], boss: true, xp: 640, gold: 600,
    tolls: { every: 12, power: 2.1, warn: 'The great hand stands at three minutes to twelve.', text: 'Twelve. The light comes straight down.' },
    moves: ['f_hand', 'f_grind', 'f_glint', 'attack'],
    phases: [{ below: 0.5, text: 'The One Clock loses a spring, and starts to run fast.', moves: ['f_hand', 'f_grind', 'f_pendulum', 'attack'], power: 1.1, shadeLen: 2 }],
  },
  // chapter 4
  saltback: { id: 'saltback', level: 14, name: 'Saltback', hp: 285, atk: 88, mag: 30, def: 58, mdef: 24, spd: 11, weak: ['ice', 'bolt'], resist: ['fire'], moves: ['attack', 'f_clamp', 'f_nip'], xp: 116, gold: 64 },
  whirl: { id: 'whirl', level: 14, name: 'Salt Whirl', hp: 175, atk: 76, mag: 40, def: 28, mdef: 30, spd: 22, weak: ['ice', 'dark'], moves: ['attack', 'f_whirl', 'f_nip'], xp: 100, gold: 56 },
  puff: { id: 'puff', level: 14, name: 'Blown Puffer', hp: 200, atk: 60, mag: 74, def: 26, mdef: 36, spd: 15, weak: ['bolt', 'ice'], resist: ['fire'], moves: ['f_puff', 'attack', 'f_haze'], xp: 104, gold: 60 },
  prism: { id: 'prism', level: 15, name: 'Prism', hp: 190, atk: 40, mag: 80, def: 34, mdef: 46, spd: 16, weak: ['dark'], resist: ['light', 'fire'], moves: ['f_prism', 'f_glint', 'f_focus'], xp: 118, gold: 66 },
  sandglass: { id: 'sandglass', level: 15, name: 'Sandglass', hp: 235, atk: 88, mag: 50, def: 38, mdef: 30, spd: 13, weak: ['bolt', 'dark'], resist: ['light'], moves: ['attack', 'f_turnover', 'f_shatter'], xp: 120, gold: 66 },
  dustdevil: {
    id: 'dustdevil', level: 16, name: 'The Dust Devil', hp: 2100, atk: 146, mag: 106, def: 34, mdef: 32, spd: 11, weak: ['ice', 'dark'], boss: true, startles: 0.12, xp: 720, gold: 0,
    moves: ['f_whirl', 'f_pounce', 'attack', 'f_spray'],
    phases: [{ below: 0.4, text: 'The Dust Devil drops the spoons, and spins up tight.', moves: ['f_whirl', 'f_pounce', 'f_nip', 'attack'], power: 1.1 }],
  },
  thornglass: {
    id: 'thornglass', level: 16, name: 'Old Thornglass', hp: 2300, atk: 210, mag: 139, def: 44, mdef: 36, spd: 12, weak: ['bolt', 'dark'], resist: ['light', 'fire'], boss: true, glare: 0.16, xp: 760, gold: 0,
    moves: ['f_spines', 'f_shatter', 'attack', 'f_curl'],
    phases: [{ below: 0.45, text: 'Every spine on Old Thornglass turns to face you.', moves: ['f_spines', 'f_shatter', 'f_prism', 'attack'], power: 1.12 }],
  },
  undertow: {
    id: 'undertow', level: 16, name: 'The Undertow', hp: 2300, atk: 117, mag: 95, def: 34, mdef: 34, spd: 14, weak: ['bolt', 'fire'], resist: ['ice', 'dark'], boss: true, xp: 780, gold: 500,
    tolls: { every: 9, power: 1.75, shade: true, skill: 'f_lowwater', warn: 'The water draws back, and back, and back.', text: 'It comes in low, and fills every shady place.' },
    moves: ['f_drag', 'f_breaker', 'attack', 'f_ripple'],
    phases: [{ below: 0.5, text: 'The Undertow stands up as tall as the cave.', moves: ['f_drag', 'f_breaker', 'f_backwash', 'attack'], power: 1.1, shadeLen: 4 }],
  },
  burningglass: {
    id: 'burningglass', level: 17, name: 'The Burning Glass', hp: 2700, atk: 168, mag: 159, def: 42, mdef: 38, spd: 15, weak: ['dark', 'ice'], resist: ['light', 'fire'], boss: true, xp: 1000, gold: 900,
    flips: { every: 8, text: 'The Burning Glass turns over. Sun and shade change places.' },
    moves: ['f_prism', 'f_puff', 'f_armsweep', 'attack'],
    charge: { skill: 'f_focuspoint', every: 5, text: 'The Burning Glass holds quite still, and hums.' },
    phases: [{ below: 0.5, text: 'A brass arm snaps. The lens swings loose.', moves: ['f_prism', 'f_puff', 'f_shatter', 'f_armsweep'], power: 1.1 }],
  },
  // chapter 5
  aphid: { id: 'aphid', level: 16, name: 'Lamb Aphid', hp: 235, atk: 140, mag: 50, def: 30, mdef: 30, spd: 17, weak: ['fire', 'ice'], moves: ['attack', 'f_sap', 'f_nip'], xp: 112, gold: 60 },
  snout: { id: 'snout', level: 17, name: 'Cider Weevil', hp: 460, atk: 148, mag: 50, def: 66, mdef: 26, spd: 11, weak: ['bolt', 'ice'], moves: ['f_snout', 'attack', 'f_clamp'], xp: 156, gold: 84 },
  looper: { id: 'looper', level: 17, name: 'Long Looper', hp: 445, atk: 148, mag: 82, def: 34, mdef: 34, spd: 13, weak: ['fire', 'dark'], moves: ['attack', 'f_silk', 'f_coil'], xp: 146, gold: 78 },
  pod: { id: 'pod', level: 17, name: 'Poppy Pod', hp: 310, atk: 112, mag: 120, def: 34, mdef: 42, spd: 14, weak: ['fire'], resist: ['light'], moves: ['f_pollen', 'f_seeds', 'attack'], xp: 146, gold: 80 },
  burr: { id: 'burr', level: 18, name: 'Burr', hp: 350, atk: 152, mag: 62, def: 52, mdef: 34, spd: 16, weak: ['fire', 'bolt'], moves: ['attack', 'f_seeds', 'f_pounce'], xp: 160, gold: 86 },
  drone: { id: 'drone', level: 17, name: 'Tired Drone', hp: 305, atk: 138, mag: 50, def: 34, mdef: 30, spd: 19, weak: ['ice', 'fire'], moves: ['attack', 'f_sting', 'f_nip'], xp: 140, gold: 74 },
  queenbee: {
    id: 'queenbee', level: 18, name: 'The Sleepless Queen', hp: 2300, atk: 129, mag: 94, def: 42, mdef: 40, spd: 14, weak: ['ice', 'fire'], boss: true, xp: 900, gold: 700,
    moves: ['f_hum', 'f_bigsting', 'f_pollen', 'attack'],
    phases: [{ below: 0.45, text: 'The Queen forgets what she was doing, and gets angry instead.', moves: ['f_hum', 'f_bigsting', 'f_pollen', 'f_feathers'], power: 1.12 }],
  },
  magpie: {
    id: 'magpie', level: 19, name: 'The Magpie', hp: 2800, atk: 190, mag: 109, def: 44, mdef: 40, spd: 18, weak: ['bolt', 'light'], resist: ['dark'], boss: true, thieves: true, xp: 1050, gold: 0,
    moves: ['f_snatch', 'f_feathers', 'attack', 'f_swoop'],
    phases: [{ below: 0.4, text: 'The Magpie puts on a small crown.', moves: ['f_snatch', 'f_feathers', 'f_swoop', 'f_nip'], power: 1.12 }],
  },
  lanternfly: {
    id: 'lanternfly', level: 19, name: 'The Lantern Fly', hp: 1955, atk: 191, mag: 167, def: 34, mdef: 36, spd: 15, weak: ['ice', 'dark'], resist: ['light', 'fire'], boss: true, lofty: 0.35, xp: 1100, gold: 0,
    moves: ['f_lamplight', 'f_swoop', 'f_wingdust', 'attack'],
    phases: [{ below: 0.45, text: 'The Lantern Fly\'s lamp burns blue.', moves: ['f_lamplight', 'f_swoop', 'f_haze', 'attack'], power: 1.12 }],
  },
  everbloom: {
    id: 'everbloom', level: 20, name: 'The Everbloom', hp: 2950, atk: 266, mag: 238, def: 46, mdef: 44, spd: 13, weak: ['ice', 'dark'], resist: ['light'], boss: true, basks: 0.03, xp: 1400, gold: 1200,
    moves: ['f_thorns', 'f_root', 'f_pollen', 'attack'],
    charge: { skill: 'f_fullbloom', every: 5, text: 'Every petal on the Everbloom leans back.' },
    phases: [{ below: 0.5, text: 'The Everbloom opens wider. It didn\'t know it could.', moves: ['f_thorns', 'f_root', 'f_unfurl', 'f_pollen'], power: 1.1 }],
  },
  // chapter 6
  blot: { id: 'blot', level: 20, name: 'Blot', hp: 420, atk: 150, mag: 158, def: 40, mdef: 44, spd: 14, weak: ['light', 'fire'], resist: ['dark'], moves: ['f_drip', 'attack', 'f_drip'], xp: 206, gold: 104 },
  boot: { id: 'boot', level: 20, name: 'Odd Boot', hp: 380, atk: 176, mag: 60, def: 50, mdef: 36, spd: 21, weak: ['bolt', 'light'], moves: ['f_kick', 'attack', 'f_nip'], xp: 196, gold: 110 },
  stiltcap: { id: 'stiltcap', level: 20, name: 'Stilt Cap', hp: 560, atk: 172, mag: 130, def: 44, mdef: 46, spd: 13, weak: ['fire'], moves: ['attack', 'f_spores', 'f_clamp'], xp: 218, gold: 112 },
  emptycoat: { id: 'emptycoat', level: 21, name: 'Empty Coat', hp: 520, atk: 192, mag: 90, def: 46, mdef: 48, spd: 16, weak: ['fire', 'light'], resist: ['dark'], moves: ['f_longsleeve', 'attack', 'f_coil'], xp: 232, gold: 126 },
  coldcandle: { id: 'coldcandle', level: 21, name: 'Cold Candle', hp: 400, atk: 90, mag: 186, def: 38, mdef: 56, spd: 17, weak: ['fire', 'light'], resist: ['ice', 'dark'], moves: ['f_coldflame', 'f_flicker', 'f_coldflame'], xp: 236, gold: 128 },
  newt: { id: 'newt', level: 20, name: 'Lantern Newt', hp: 470, atk: 168, mag: 150, def: 42, mdef: 40, spd: 18, weak: ['ice', 'bolt'], resist: ['fire', 'light'], moves: ['attack', 'f_glint', 'f_nip'], xp: 210, gold: 108 },
  snuffer: {
    id: 'snuffer', level: 21, name: 'The Snuffer', hp: 2900, atk: 208, mag: 169, def: 50, mdef: 46, spd: 15, weak: ['light', 'fire'], resist: ['dark'], boss: true, murky: 0.4, xp: 1700, gold: 900,
    moves: ['f_snuff', 'f_wick', 'f_smother', 'attack'],
    phases: [{ below: 0.45, text: 'The Snuffer leans over, and the last of the light bends.', moves: ['f_snuff', 'f_wick', 'f_smother', 'f_flicker'], power: 1.12 }],
  },
  inkwell: {
    id: 'inkwell', level: 22, name: 'The Inkwell', hp: 3500, atk: 236, mag: 216, def: 48, mdef: 48, spd: 15, weak: ['fire', 'light'], resist: ['dark', 'ice'], boss: true, sips: 6, xp: 1900, gold: 0,
    moves: ['f_blotch', 'f_quill', 'f_drip', 'attack'],
    phases: [{ below: 0.4, text: 'The Inkwell tips over, and keeps on coming.', moves: ['f_blotch', 'f_quill', 'f_suck', 'f_drip'], power: 1.12 }],
  },
  understudy: {
    id: 'understudy', level: 22, name: 'The Understudy', hp: 3400, atk: 236, mag: 196, def: 50, mdef: 50, spd: 18, weak: ['light', 'bolt'], boss: true, copies: 1, xp: 1950, gold: 0,
    moves: ['f_upstage', 'f_flourish', 'attack', 'f_bow'],
    phases: [{ below: 0.45, text: 'The Understudy puts on all of its hats at once.', moves: ['f_upstage', 'f_flourish', 'f_quill', 'attack'], power: 1.12 }],
  },
  sunshade: {
    id: 'sunshade', level: 23, name: 'The Sun\'s Shadow', hp: 4600, atk: 259, mag: 240, def: 54, mdef: 54, spd: 15, weak: ['light', 'bolt'], resist: ['dark', 'fire'], boss: true, backward: true, xp: 2600, gold: 1800,
    moves: ['f_corona', 'f_blindspot', 'f_backhand', 'attack'],
    charge: { skill: 'f_totality', every: 6, text: 'The ring round the Sun\'s Shadow closes.' },
    phases: [{ below: 0.5, text: 'The Sun\'s Shadow looks up, for the first time.', moves: ['f_corona', 'f_blindspot', 'f_backhand', 'f_flicker'], power: 1.1, shadeLen: 5 }],
  },
  // chapter 7
  footman: { id: 'footman', level: 23, name: 'Empty Livery', hp: 570, atk: 206, mag: 100, def: 58, mdef: 44, spd: 16, weak: ['bolt'], resist: ['light'], moves: ['attack', 'f_tray', 'f_bowlow'], xp: 160, gold: 142 },
  hedgehound: { id: 'hedgehound', level: 23, name: 'Clipped Hound', hp: 510, atk: 196, mag: 80, def: 48, mdef: 46, spd: 22, weak: ['fire'], resist: ['bolt'], moves: ['attack', 'f_shears', 'f_pounce'], xp: 158, gold: 136 },
  candelabra: { id: 'candelabra', level: 23, name: 'Candelabra', hp: 500, atk: 110, mag: 212, def: 50, mdef: 56, spd: 17, weak: ['ice', 'dark'], resist: ['fire', 'light'], moves: ['f_threeflames', 'f_glint', 'f_wax'], xp: 164, gold: 150 },
  gloves: { id: 'gloves', level: 24, name: 'White Gloves', hp: 490, atk: 212, mag: 140, def: 46, mdef: 52, spd: 24, weak: ['fire', 'dark'], moves: ['f_tut', 'attack', 'f_nip'], xp: 168, gold: 158 },
  bump: { id: 'bump', level: 24, name: 'Bump in the Night', hp: 760, atk: 232, mag: 90, def: 56, mdef: 46, spd: 13, weak: ['light', 'bolt'], resist: ['dark'], moves: ['f_bump', 'attack', 'f_clamp'], xp: 186, gold: 150 },
  draught: { id: 'draught', level: 24, name: 'Draught', hp: 520, atk: 120, mag: 224, def: 40, mdef: 58, spd: 21, weak: ['fire', 'light'], resist: ['ice'], moves: ['f_chill', 'f_underdoor', 'f_chill'], xp: 184, gold: 146 },
  underbed: { id: 'underbed', level: 24, name: 'Something Under the Bed', hp: 640, atk: 226, mag: 180, def: 50, mdef: 50, spd: 18, weak: ['light'], resist: ['dark'], moves: ['f_ankle', 'attack', 'f_flicker'], xp: 188, gold: 152 },
  // chapter 8: things that have had the dark to themselves
  lampjelly: { id: 'lampjelly', level: 27, name: 'Lamp Jelly', hp: 640, atk: 130, mag: 262, def: 44, mdef: 62, spd: 17, weak: ['dark', 'fire'], resist: ['bolt', 'light'], night: true, moves: ['f_glowsting', 'f_trail', 'f_glowsting'], xp: 230, gold: 170 },
  barnacler: { id: 'barnacler', level: 27, name: 'Barnacled Hand', hp: 820, atk: 268, mag: 100, def: 68, mdef: 46, spd: 14, weak: ['bolt', 'light'], resist: ['ice'], night: true, moves: ['f_barnacle', 'attack', 'f_heave'], xp: 236, gold: 176 },
  drownedbell: { id: 'drownedbell', level: 27, name: 'Drowned Bell', hp: 760, atk: 240, mag: 230, def: 66, mdef: 54, spd: 15, weak: ['bolt', 'ice'], resist: ['dark'], night: true, moves: ['f_deepnote', 'f_clang', 'attack'], xp: 244, gold: 190 },
  nightgull: { id: 'nightgull', level: 27, name: 'Night Gull', hp: 580, atk: 258, mag: 120, def: 46, mdef: 48, spd: 26, weak: ['light', 'bolt'], resist: ['dark'], night: true, moves: ['f_swoop8', 'attack', 'f_swoop8'], xp: 226, gold: 160 },
  mooncalf: { id: 'mooncalf', level: 28, name: 'Mooncalf', hp: 940, atk: 280, mag: 140, def: 60, mdef: 56, spd: 14, weak: ['fire', 'dark'], resist: ['light'], moves: ['f_nuzzle', 'f_moo', 'attack'], xp: 262, gold: 200 },
  dustling: { id: 'dustling', level: 28, name: 'Dustling', hp: 640, atk: 200, mag: 270, def: 46, mdef: 60, spd: 22, weak: ['bolt', 'fire'], resist: ['ice'], moves: ['f_dust', 'f_ray8', 'attack'], xp: 256, gold: 196 },
  craterling: { id: 'craterling', level: 28, name: 'Crater Eye', hp: 760, atk: 190, mag: 282, def: 64, mdef: 52, spd: 16, weak: ['dark', 'ice'], resist: ['light'], moves: ['f_ray8', 'f_dust', 'f_ray8'], xp: 268, gold: 210 },
  lamplure: {
    id: 'lamplure', level: 28, name: 'The Little Light', hp: 4900, atk: 269, mag: 243, def: 60, mdef: 58, spd: 15, weak: ['bolt', 'light'], resist: ['ice', 'dark'], boss: true, night: true, xp: 2700, gold: 2200,
    hangs: { skill: 'f_swallow', text: 'A small warm light comes down, and hangs over a turn.' },
    moves: ['f_gulp', 'f_blackwater', 'f_heave', 'attack'],
    phases: [{ below: 0.5, text: 'It opens its mouth. All of the cave behind the light was its mouth.', moves: ['f_gulp', 'f_blackwater', 'f_falsedawn', 'f_heave'], power: 1.1 }],
  },
  wrecklight: {
    id: 'wrecklight', level: 28, name: 'The Wrecklight', hp: 6000, atk: 369, mag: 298, def: 64, mdef: 52, spd: 15, weak: ['fire', 'dark'], resist: ['light'], boss: true, night: true, rouses: true, xp: 2600, gold: 0,
    moves: ['f_sweep8', 'f_timber', 'f_ontherocks', 'attack'],
    phases: [{ below: 0.45, text: 'The Wrecklight pulls up its feet out of the sand, and turns up its wick.', moves: ['f_sweep8', 'f_timber', 'f_ontherocks', 'f_falsedawn'], power: 1.1 }],
  },
  moonhare: {
    id: 'moonhare', level: 29, name: 'The Hare', hp: 5000, atk: 270, mag: 173, def: 54, mdef: 58, spd: 15, weak: ['fire', 'bolt'], resist: ['light', 'ice'], boss: true, leaps: 3, xp: 2800, gold: 0,
    moves: ['f_boot', 'f_pestle', 'f_bounce', 'attack'],
    phases: [{ below: 0.4, text: 'The Hare puts down the pestle, and picks up the other one.', moves: ['f_boot', 'f_pestle', 'f_bounce', 'f_heave'], power: 1.1 }],
  },
  darkmoon: {
    id: 'darkmoon', level: 30, name: 'The Dark of the Moon', hp: 5900, atk: 306, mag: 295, def: 64, mdef: 64, spd: 16, weak: ['light', 'fire'], resist: ['dark', 'ice'], boss: true, wanes: [0, 0.35, 0.7, 1, 0.7, 0.35], xp: 3900, gold: 3200,
    moves: ['f_cold8', 'f_farside', 'f_pull', 'attack'],
    phases: [{ below: 0.45, text: 'It isn\'t angry. It is only that nobody has ever been round here before.', moves: ['f_cold8', 'f_farside', 'f_neverturn', 'f_pull'], power: 1.1 }],
  },
  // chapter 9: weather with nowhere to be, and a court that has only ever been seen from above
  gust: { id: 'gust', level: 31, name: 'Bad-Tempered Gust', hp: 780, atk: 200, mag: 288, def: 52, mdef: 70, spd: 24, weak: ['fire', 'bolt'], resist: ['ice'], moves: ['f_wind9', 'f_hatoff', 'f_wind9'], xp: 300, gold: 220 },
  kitelet: { id: 'kitelet', level: 31, name: 'Stray Kite', hp: 740, atk: 296, mag: 150, def: 52, mdef: 54, spd: 27, weak: ['fire', 'bolt'], moves: ['f_dive9', 'attack', 'f_tangle9'], xp: 296, gold: 214 },
  cloudsheep: { id: 'cloudsheep', level: 31, name: 'Cloud Sheep', hp: 1280, atk: 312, mag: 180, def: 66, mdef: 66, spd: 14, weak: ['bolt', 'ice'], resist: ['light'], moves: ['f_flock', 'attack', 'f_baa'], xp: 312, gold: 230 },
  brolly: { id: 'brolly', level: 31, name: 'Runaway Umbrella', hp: 960, atk: 322, mag: 280, def: 76, mdef: 50, spd: 18, weak: ['light', 'fire'], resist: ['bolt', 'ice'], moves: ['f_insideout', 'f_raindrip', 'attack'], xp: 304, gold: 224 },
  courtier: { id: 'courtier', level: 32, name: 'Courtier', hp: 1080, atk: 336, mag: 160, def: 68, mdef: 58, spd: 18, weak: ['dark', 'ice'], resist: ['light'], moves: ['f_curtsy', 'f_courtesy', 'attack'], xp: 330, gold: 250 },
  fanfare: { id: 'fanfare', level: 32, name: 'Fanfare', hp: 900, atk: 290, mag: 318, def: 72, mdef: 56, spd: 20, weak: ['bolt', 'dark'], resist: ['light'], moves: ['f_fanfare', 'f_brass', 'f_brass'], xp: 326, gold: 246 },
  sunspot: { id: 'sunspot', level: 32, name: 'Sunspot', hp: 860, atk: 180, mag: 344, def: 54, mdef: 72, spd: 21, weak: ['ice', 'dark'], resist: ['fire', 'light'], moves: ['f_flare9', 'f_dazzle9', 'f_flare9'], xp: 334, gold: 256 },
  weathercock: {
    id: 'weathercock', level: 32, name: 'The Weathercock', hp: 6600, atk: 346, mag: 290, def: 72, mdef: 66, spd: 17, weak: ['bolt', 'dark'], resist: ['light', 'ice'], boss: true, xp: 4300, gold: 3400,
    crows: { skill: 'f_cockcrow', text: 'The light comes round, and the Weathercock crows.' },
    moves: ['f_spur9', 'f_northwest', 'f_swing9', 'attack'],
    phases: [{ below: 0.5, text: 'The Weathercock spins right round, and settles on the way it was facing.', moves: ['f_spur9', 'f_northwest', 'f_uptime', 'f_swing9'], power: 1.1 }],
  },
  bigkite: {
    id: 'bigkite', level: 33, name: 'The Kite', hp: 6600, atk: 380, mag: 317, def: 66, mdef: 64, spd: 18, weak: ['fire', 'bolt'], boss: true, xp: 4100, gold: 0,
    ties: { share: 0.7, text: 'The string goes round two of you, and pulls tight.' },
    moves: ['f_yank', 'f_tail9', 'f_loop9', 'attack'],
    phases: [{ below: 0.45, text: 'The Kite climbs until it is only a corner of color, and then comes down.', moves: ['f_yank', 'f_highwind', 'f_loop9', 'f_tail9'], power: 1.1 }],
  },
  thunderhead: {
    id: 'thunderhead', level: 33, name: 'The Thunderhead', hp: 7200, atk: 326, mag: 357, def: 64, mdef: 70, spd: 16, weak: ['ice', 'light'], resist: ['bolt', 'dark'], boss: true, grudges: true, xp: 4200, gold: 0,
    moves: ['f_bolt9', 'f_rumble', 'f_hail', 'f_wind9'],
    phases: [{ below: 0.45, text: 'The Thunderhead goes a much darker gray. It has just thought of something else.', moves: ['f_bolt9', 'f_remember', 'f_rumble', 'f_hail'], power: 1.08 }],
  },
  likeness: {
    id: 'likeness', level: 34, name: 'The Likeness', hp: 8000, atk: 417, mag: 395, def: 74, mdef: 72, spd: 17, weak: ['dark', 'ice'], resist: ['light', 'fire'], boss: true, scarce: true, xp: 5600, gold: 4200,
    moves: ['f_scepter', 'f_wave9', 'f_poise', 'attack'],
    phases: [{ below: 0.6, text: 'The Likeness turns its head, to give you its good side. All of its sides are the same.', moves: ['f_scepter', 'f_wave9', 'f_noface', 'attack'], power: 1.06 }, { below: 0.28, text: 'A crack runs down the gold, from the crown to the chin. There is only light in there.', moves: ['f_scepter', 'f_portrait', 'f_noface', 'f_wave9'], power: 1.08 }],
  },
  // chapter 10: the evening shift, out of practice, and what is in a dark house when nobody is
  cricket: { id: 'cricket', level: 35, name: 'Rusty Cricket', hp: 780, atk: 300, mag: 330, def: 62, mdef: 64, spd: 24, weak: ['ice', 'dark'], resist: ['bolt'], moves: ['f_chirp', 'f_wrongnote', 'attack'], xp: 230, gold: 280 },
  midges: { id: 'midges', level: 35, name: 'Cloud of Midges', hp: 720, atk: 335, mag: 200, def: 50, mdef: 58, spd: 29, weak: ['fire', 'light'], moves: ['f_bites', 'f_headheight', 'f_bites'], xp: 230, gold: 270 },
  paintpot: { id: 'paintpot', level: 36, name: 'Spilled Scarlet', hp: 960, atk: 280, mag: 366, def: 66, mdef: 70, spd: 17, weak: ['ice', 'bolt'], resist: ['fire'], moves: ['f_splat', 'f_run10', 'f_splat'], xp: 250, gold: 310 },
  brush: { id: 'brush', level: 36, name: 'Runaway Brush', hp: 860, atk: 378, mag: 220, def: 72, mdef: 56, spd: 22, weak: ['fire', 'dark'], resist: ['light'], moves: ['f_stroke', 'f_flick', 'attack'], xp: 250, gold: 300 },
  coatdoor: { id: 'coatdoor', level: 37, name: 'Coat on the Door', hp: 1200, atk: 396, mag: 360, def: 78, mdef: 62, spd: 18, weak: ['light', 'fire'], resist: ['dark'], moves: ['f_sleeve', 'f_somebody', 'attack'], xp: 280, gold: 340 },
  creak: { id: 'creak', level: 37, name: 'Creak', hp: 880, atk: 370, mag: 335, def: 66, mdef: 72, spd: 23, weak: ['bolt', 'light'], resist: ['dark'], moves: ['f_creak', 'f_stairthree', 'f_stairthree'], xp: 270, gold: 330 },
  dustbunny: { id: 'dustbunny', level: 37, name: 'Dust Bunny', hp: 840, atk: 376, mag: 220, def: 60, mdef: 60, spd: 28, weak: ['fire', 'ice'], moves: ['f_fluff', 'attack', 'f_fluff'], xp: 260, gold: 320 },
  fiveminutes: {
    id: 'fiveminutes', level: 36, name: 'Five More Minutes', hp: 8000, atk: 399, mag: 390, def: 72, mdef: 72, spd: 19, weak: ['ice', 'dark'], resist: ['light', 'fire'], boss: true, xp: 3720, gold: 4600,
    putsoff: { share: 0.25, later: 'It says that it will feel that later.', now: 'It is later, now.' },
    moves: ['f_stall', 'f_water', 'f_kick10', 'attack'],
    phases: [{ below: 0.5, text: 'Its eyes close. They open again, very wide, one at a time.', moves: ['f_stall', 'f_water', 'f_nottired', 'f_kick10'], power: 1.08 }],
  },
  nightowl: {
    id: 'nightowl', level: 37, name: 'The Overslept Owl', hp: 8200, atk: 406, mag: 380, def: 74, mdef: 70, spd: 21, weak: ['fire', 'bolt'], resist: ['dark'], boss: true, xp: 3600, gold: 0,
    dozes: { at: 5, stirs: 'It shifts its feet.', wakes: 'Two eyes open, as big as dinner plates.', sleeps: 'The eyes close, one and then the other.', snore: 'f_snore' },
    moves: ['f_whoo', 'f_talons', 'f_wingbeat'],
    phases: [{ below: 0.45, text: 'It tucks its head under the other wing.', moves: ['f_whoo', 'f_talons', 'f_wingbeat', 'attack'], power: 1.12 }],
  },
  longdog: {
    id: 'longdog', level: 37, name: 'The Long Dog', hp: 8600, atk: 358, mag: 341, def: 70, mdef: 66, spd: 20, weak: ['light', 'ice'], resist: ['dark'], boss: true, stretches: 0.1, xp: 3660, gold: 0,
    moves: ['f_bark', 'f_longbite', 'f_tailwag', 'attack'],
    phases: [{ below: 0.45, text: 'Its ears go up. They are longer than the rest of it.', moves: ['f_bark', 'f_longbite', 'f_fetch', 'f_tailwag'], power: 1.08 }],
  },
  tidying: {
    id: 'tidying', level: 38, name: 'The Tidying', hp: 9000, atk: 436, mag: 408, def: 80, mdef: 74, spd: 20, weak: ['fire', 'bolt'], resist: ['ice'], boss: true, tidies: 3, xp: 4080, gold: 5200,
    moves: ['f_duster', 'f_fold', 'f_lid', 'f_sheets'],
    phases: [{ below: 0.5, text: 'It pulls out every drawer that it has, to make more room.', moves: ['f_duster', 'f_fold', 'f_lid', 'f_sheets'], power: 1.08, rule: { tidies: 5 } }],
  },
  longnight: {
    id: 'longnight', level: 39, name: 'The Long Night', hp: 10800, atk: 384, mag: 376, def: 78, mdef: 78, spd: 20, weak: ['light', 'fire'], resist: ['dark', 'ice'], boss: true, unseen: 0.3, xp: 5400, gold: 0,
    moves: ['f_cold10', 'f_reach', 'f_overhead'],
    phases: [
      { below: 0.55, text: 'It gets into every corner, and under the doors. You can\'t see where it stops. A very long way off there is one gray line.', moves: ['f_threeam', 'f_whatif', 'f_cold10', 'f_overhead'], power: 1.36, dawnIn: 18, rule: { unseen: 0 } },
      { below: 0, text: 'There is a bird, outside. Only one, and not very sure of itself.', moves: ['f_holdon', 'f_reach', 'f_cold10'], power: 0.75 },
    ],
  },
  majordomo: {
    id: 'majordomo', level: 24, name: 'The Majordomo', hp: 4700, atk: 284, mag: 211, def: 60, mdef: 54, spd: 16, weak: ['bolt', 'dark'], resist: ['light'], boss: true, precedence: true, xp: 1740, gold: 1500,
    moves: ['f_announce', 'f_cane', 'f_tray', 'attack'],
    phases: [{ below: 0.5, text: 'The Majordomo consults his list, and turns over the page.', moves: ['f_announce', 'f_cane', 'f_dismissed', 'f_tut'], power: 1.12 }],
  },
  peacock: {
    id: 'peacock', level: 24, name: 'The Imperial Peacock', hp: 4300, atk: 288, mag: 240, def: 50, mdef: 50, spd: 18, weak: ['ice', 'dark'], resist: ['light', 'fire'], boss: true, vain: true, xp: 1620, gold: 0,
    moves: ['f_peck', 'f_scream', 'f_spurs', 'attack'],
    phases: [{ below: 0.45, text: 'The Peacock opens its tail. All of the eyes are looking.', moves: ['f_peck', 'f_scream', 'f_hundredeyes', 'f_spurs'], power: 1.1 }],
  },
  hedgelion: {
    id: 'hedgelion', level: 25, name: 'The Hedge Lion', hp: 4300, atk: 269, mag: 158, def: 52, mdef: 52, spd: 16, weak: ['fire'], boss: true, fussy: 0.35, xp: 1740, gold: 0,
    moves: ['f_mane', 'f_maul', 'f_shears', 'attack'],
    phases: [{ below: 0.4, text: 'The Hedge Lion shakes off its shape, and is only teeth and leaves.', moves: ['f_mane', 'f_maul', 'f_thorns', 'f_shears'], power: 1.12 }],
  },
  firstnight: {
    id: 'firstnight', level: 26, name: 'The Night She Remembers', hp: 5900, atk: 278, mag: 274, def: 58, mdef: 58, spd: 15, weak: ['light', 'fire'], resist: ['dark', 'ice'], boss: true, lengthens: 'f_nodawn', xp: 2400, gold: 2400,
    moves: ['f_chill', 'f_longreach', 'f_wolfhour', 'attack'],
    phases: [{ below: 0.45, text: 'Somewhere inside it, a very long way off, somebody is calling a name.', moves: ['f_longreach', 'f_wolfhour', 'f_flicker', 'f_ankle'], power: 1.1 }],
  },
  gnomon: {
    id: 'gnomon', level: 12, name: 'The Gnomon', hp: 1700, atk: 62, mag: 58, def: 40, mdef: 34, spd: 17, weak: ['dark'], resist: ['light', 'fire'], boss: true, xp: 260, gold: 300,
    moves: ['f_slam', 'f_sweep', 'attack', 'f_wind'],
    charge: { skill: 'f_highnoon', every: 4, text: 'The Gnomon turns its face to the sun.' },
    phases: [{ below: 0.5, text: 'Stone grinds on stone. The shade draws in.', moves: ['f_slam', 'f_sweep', 'f_scour', 'attack'], power: 1.1, shadeLen: 2 }],
  },
};

export const TROOPS: Record<string, string[]> = {
  pack: ['skitter', 'glasshound', 'skitter'],
  haze: ['mirage', 'glasshound', 'mirage'],
  gnomon: ['gnomon'],
  gull1: ['gull'], gull2: ['gull', 'gull'], pinch1: ['pincher'], pinch2: ['pincher', 'gull'], gullpinch: ['gull', 'pincher'],
  jelly1: ['jelly'], jelly2: ['jelly', 'jelly'], jellypinch: ['pincher', 'jelly'], glim1: ['glimmer'], glim2: ['glimmer', 'jelly'],
  wick2: ['wickling', 'wickling'], wick3: ['wickling', 'glimmer', 'wickling'], lamp1: ['lampback'], wickglim: ['wickling', 'lampback'],
  imp2: ['imp', 'imp'], imp3: ['imp', 'imp', 'imp'], impray: ['imp', 'ray'], ray2: ['ray', 'ray'], cannon1: ['cannon'], cannon2: ['cannon', 'imp'], owl2: ['owl', 'owl'], snail2: ['snail', 'snail'], snail3: ['snail', 'owl', 'snail'],
  owlsnail: ['owl', 'snail'], idler2: ['idler', 'idler'], idler3: ['idler', 'ray', 'idler'], idlerimp: ['imp', 'idler'], idlercannon: ['idler', 'cannon'], lure1: ['lure'], lure2: ['lure', 'lure'],
  bosun: ['bosun'], mooneel: ['mooneel'], longsleep: ['longsleep'], doldrum: ['doldrum'],
  eft2: ['eft', 'eft', 'eft'], ooze2: ['ooze', 'ooze', 'ooze'], eftooze: ['eft', 'ooze', 'eft'], wasp2: ['wasp', 'wasp', 'wasp'], wasp3: ['wasp', 'ooze', 'wasp'],
  helm2: ['helm', 'helm', 'helm'], helm3: ['helm', 'lens', 'helm', 'cog'], cog3: ['cog', 'cog', 'cog', 'cog'], helmlens: ['helm', 'lens', 'helm'], lens2: ['lens', 'cog', 'lens'], jar3: ['jar', 'jar', 'jar'], helmjar: ['jar', 'helm', 'jar', 'jar'], coglens: ['cog', 'lens', 'cog'],
  aurel: ['sunguard', 'aurel', 'sunguard'], drain: ['drain'], taxman: ['taxman'], engine: ['engine'],
  salt2: ['saltback', 'saltback', 'saltback'], whirl2: ['whirl', 'whirl', 'whirl'], saltwhirl: ['whirl', 'saltback', 'whirl'], puff3: ['puff', 'puff', 'puff'], saltpuff: ['puff', 'saltback', 'puff'], saltprism: ['saltback', 'prism', 'saltback'],
  prism2: ['prism', 'puff', 'prism'], glass3: ['sandglass', 'sandglass', 'sandglass'], glassprism: ['sandglass', 'prism', 'sandglass'], prismpuff: ['puff', 'prism', 'puff', 'puff'],
  dustdevil: ['dustdevil'], thornglass: ['thornglass'], undertow: ['undertow'], burningglass: ['burningglass'],
  aphid4: ['aphid', 'aphid', 'aphid', 'aphid'], snout2: ['snout', 'snout'], aphidsnout: ['aphid', 'snout', 'aphid'], looper2: ['looper', 'looper'], looperpod: ['looper', 'pod', 'looper'], snoutpod: ['pod', 'snout', 'pod'],
  drone3: ['drone', 'drone', 'drone'], dronepod: ['drone', 'pod', 'drone'], dronesnout: ['drone', 'snout', 'drone'], burr3: ['burr', 'burr', 'burr'], burrlooper: ['burr', 'looper', 'burr'], podburr: ['pod', 'burr', 'pod'],
  queenbee: ['drone', 'queenbee', 'drone'], magpie: ['magpie'], lanternfly: ['lanternfly'], everbloom: ['everbloom'],
  blot3: ['blot', 'blot', 'blot'], boot3: ['boot', 'boot', 'boot'], stilt2: ['stiltcap', 'newt', 'stiltcap'], newt3: ['newt', 'newt', 'newt'], bootblot: ['boot', 'blot', 'boot'], stiltnewt: ['newt', 'stiltcap', 'newt'], coat2: ['emptycoat', 'boot', 'emptycoat'], candle3: ['coldcandle', 'coldcandle', 'coldcandle'], coatcandle: ['emptycoat', 'coldcandle', 'emptycoat'], candleblot: ['coldcandle', 'blot', 'coldcandle'],
  snuffer: ['snuffer'], inkwell: ['inkwell'], understudy: ['understudy'], sunshade: ['sunshade'],
  livery3: ['footman', 'footman', 'footman'], hound3: ['hedgehound', 'hedgehound', 'hedgehound'], houndlivery: ['hedgehound', 'footman', 'hedgehound'], candlelivery: ['candelabra', 'footman', 'candelabra'], glove3: ['gloves', 'gloves', 'gloves'], glovecandle: ['gloves', 'candelabra', 'gloves'],
  bump2: ['bump', 'bump'], draught3: ['draught', 'draught', 'draught'], bumpdraught: ['bump', 'draught', 'draught'], underbed2: ['underbed', 'underbed'], underdraught: ['underbed', 'draught', 'underbed'],
  jelly3: ['lampjelly', 'lampjelly', 'lampjelly'], hands2: ['barnacler', 'barnacler'], gull3: ['nightgull', 'nightgull', 'nightgull'], bellhand: ['drownedbell', 'barnacler'], jellybell: ['lampjelly', 'drownedbell', 'lampjelly'], gulljelly: ['nightgull', 'lampjelly', 'nightgull'],
  calf2: ['mooncalf', 'mooncalf'], dust3: ['dustling', 'dustling', 'dustling'], calfdust: ['mooncalf', 'dustling', 'dustling'], crater2: ['craterling', 'craterling', 'dustling'],
  lamplure: ['lamplure'], wrecklight: ['wrecklight'], moonhare: ['moonhare'], darkmoon: ['darkmoon'],
  gust3: ['gust', 'gust', 'gust'], kite3: ['kitelet', 'kitelet', 'kitelet'], sheep2: ['cloudsheep', 'cloudsheep'], brolly2: ['brolly', 'brolly'], gustkite: ['kitelet', 'gust', 'kitelet'], sheepgust: ['cloudsheep', 'gust'], brollykite: ['kitelet', 'brolly', 'kitelet'],
  court2: ['courtier', 'courtier', 'courtier'], courtband: ['courtier', 'fanfare', 'courtier'], spot2: ['sunspot', 'sunspot'], spotcourt: ['courtier', 'sunspot', 'courtier'], band2: ['fanfare', 'fanfare'],
  weathercock: ['weathercock'], bigkite: ['bigkite'], thunderhead: ['thunderhead'], likeness: ['likeness'],
  cricket3: ['cricket', 'cricket', 'cricket'], midge3: ['midges', 'midges', 'midges'], cricketmidge: ['cricket', 'midges', 'cricket'], pot3: ['paintpot', 'paintpot', 'paintpot'], brush3: ['brush', 'brush', 'brush'], potbrush: ['paintpot', 'brush', 'paintpot'], cricketbrush: ['cricket', 'brush', 'cricket'],
  coat3: ['coatdoor', 'coatdoor'], creak3: ['creak', 'creak', 'creak'], bunny3: ['dustbunny', 'dustbunny', 'dustbunny'], coatcreak: ['creak', 'coatdoor', 'creak'], bunnycoat: ['dustbunny', 'coatdoor', 'dustbunny'],
  fiveminutes: ['fiveminutes'], nightowl: ['nightowl'], longdog: ['longdog'], tidying: ['tidying'], longnight: ['longnight'],
  majordomo: ['majordomo'], peacock: ['peacock'], hedgelion: ['hedgelion'], firstnight: ['firstnight'],
  oldpinch: ['oldpinch'], wickmoth: ['wickmoth'],
};

/** How strong a group looks: its strongest member. */
export const troopLevel = (t: string) => Math.max(...TROOPS[t].map((id) => FOES[id].level));
/** A party this many levels above a group walks straight through it. */
export const OUTCLASS = 5;
