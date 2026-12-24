/**
 * Gear with a rule of its own: what makes one accessory worth wearing over another besides a point here and there, and
 * what sets Ansa's dawn gear apart. The rules are perks (shards.ts), played out in battle.ts. Joined to the items in items.ts.
 */
import type { Perk } from './shards';

/** The small rules, about a tenth each: for gear that is sold, so that it is a choice beside what the same chapter's chests hold. */
const SMALL_TEXT = {
  finisher: 'Blows do 10% more to a hurt foe.',
  kindling: 'Spells do 10% more to a foe that isn\'t hurt.',
  mender: 'Heals restore 10% more.',
  venomous: 'Blows do 15% more to a poisoned foe.',
  harvest: 'Restores 4 MP when a foe falls.',
  together: 'Blows do 8% more while all four stand.',
  mercy: 'Heals restore 20% more to an ally below a third.',
  ambush: 'Blows do 15% more in the first two rounds.',
  lamplit: 'Blows, spells and heals are 10% stronger at Dusk.',
  steadfast: 'Takes 10% less below half HP.',
  shieldwork: 'Takes 15% less while defending.',
  absorb: 'Restores 2 MP when hit.',
  allweather: 'Takes 10% less from fire, ice and lightning.',
  duskproof: 'Takes 10% less at Dusk.',
  wary: 'Takes 10% less in the first two rounds.',
  welcome: 'Heals restore 10% more to its wearer.',
} satisfies Partial<Record<Perk, string>>;
const small = (perk: keyof typeof SMALL_TEXT) => ({ perk, text: SMALL_TEXT[perk] });
export const SMALL: ReadonlySet<Perk | undefined> = new Set(Object.keys(SMALL_TEXT) as Perk[]);

export const GIFTS: Record<string, { perk: Perk; text: string }> = {
  keeperband: { perk: 'lastStand', text: 'Once a battle, a blow that would fell its wearer leaves them at 1 HP.' },
  ironheart: { perk: 'braced', text: 'The first blow of a battle is halved.' },
  bogcharm: { perk: 'pure', text: 'Poison and doom never take hold.' },
  gloamcrown: { perk: 'thrift', text: 'One skill in four costs no MP.' },
  fangtooth: { perk: 'keenEdge', text: 'Critical hits come 10% more often.' },
  bellcharm: { perk: 'wakeful', text: 'Its wearer is never put to sleep.' },
  moonpearl: { perk: 'wellspring', text: 'Restores 3 MP every round.' },
  beaconring: { perk: 'vanguard', text: 'Its wearer acts first in the first round.' },
  saintcenser: { perk: 'raiser', text: 'Raise costs no MP.' },
  reefcrown: { perk: 'breather', text: 'Defend also restores some HP and MP.' },
  queensglass: { perk: 'spellEdge', text: 'Spells can be critical hits too.' },
  magpiefeather: { perk: 'lightfinger', text: 'Steal never fails.' },
  follystopper: { perk: 'apothecary', text: 'Items used in battle do half as much again.' },
  firstbell: { perk: 'slowTide', text: 'Foes pull the Tide to the Dusk half as far.' },
  glassheart: { perk: 'lastLight', text: 'Below half HP, ATK and DEF +30%.' },
  mothlamp: { perk: 'kindle', text: 'Battles start 30 toward the Dawn.' },
  riderspur: { perk: 'warcry', text: 'Starts every battle with ATK up.' },
  answerstone: { perk: 'quickcast', text: 'The first skill of a battle is free.' },
  fourfoldknot: { perk: 'secondWind', text: 'Once a battle, get back up from a knockout.' },
  // Ansa's dawn gear
  daybreaker: { perk: 'dawnEdge', text: 'Attacks pull the Tide to the Dawn twice as far.' },
  dawnstaff: { perk: 'frugal', text: 'Skills cost a quarter less MP.' },
  dawnmace: { perk: 'wardbell', text: 'The party starts every battle under Ward.' },
  dawnfang: { perk: 'opener', text: 'The first blow of a battle is a critical hit.' },
  dawnplate: { perk: 'bulwark', text: 'Moves that hit the whole party do 25% less.' },
  dawnrobe: { perk: 'quickcast', text: 'The first skill of a battle is free.' },
  dawnleather: { perk: 'retort', text: 'Sometimes strikes back when attacked.' },
  // after the end
  dawnsword: { perk: 'everlight', text: 'While its bearer stands, the Tide never sinks to the Dusk.' },
  starrod: { perk: 'afterglow', text: 'Attack spells land a second time, for a fifth of the damage.' },
  // sold by the smiths of chapters 8 to 10
  // Candlemere
  valeblade: small('finisher'),
  tallowstaff: small('kindling'),
  bellmace: small('mender'),
  wickknife: small('venomous'),
  stewardplate: small('shieldwork'),
  vesperrobe: small('absorb'),
  ridingleather: small('steadfast'),
  candlecharm: small('harvest'),
  // Lastlight
  allyblade: small('together'),
  watchstaff: small('harvest'),
  campmace: small('mercy'),
  scoutknife: small('ambush'),
  allyplate: small('steadfast'),
  watchrobe: small('duskproof'),
  scoutcoat: small('wary'),
  // Brindle, the last evening
  vigilblade: small('lamplit'),
  lampstaff: small('lamplit'),
  watchmace: small('lamplit'),
  thresholdknife: small('venomous'),
  vigilplate: small('duskproof'),
  vigilrobe: small('allweather'),
  vigilcoat: small('steadfast'),
  brindlecharm: small('welcome'),
};

/** Late armour takes a share off every hit, blow or spell: DEF alone hardly shows against what foes deal from chapter 7 on. */
export const CUTS: Record<string, number> = {
  annealplate: 0.05, spunrobe: 0.03, ashleather: 0.04,
  stewardplate: 0.06, vesperrobe: 0.04, ridingleather: 0.05,
  vesperplate: 0.07, moonsilver_robe: 0.05, duelist_leather: 0.06, keepersmail: 0.07,
  wardenplate: 0.08, duskweave: 0.06, valewalker: 0.07,
  allyplate: 0.08, watchrobe: 0.06, scoutcoat: 0.07,
  gatemail: 0.09, silverrobe: 0.07, sleeplesscoat: 0.08,
  dawnplate: 0.1, dawnrobe: 0.08, dawnleather: 0.09,
  vigilplate: 0.1, vigilrobe: 0.08, vigilcoat: 0.09,
  wyrmscale: 0.12, starwoven: 0.1, ribleather: 0.11,
};
