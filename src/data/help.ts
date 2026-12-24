/**
 * The Help page: what the icons in battle mean, and the lessons the game gives once, to read again. Icons and lessons
 * appear once the party has met them: an icon the first time it shows in a battle (`sawIcons`), or by a flag of the story in older saves. They say what a thing does, never how to beat anyone (the owner's rule).
 */
import { hasFlag, heroSkills, setFlag, type GameState } from '../game/state';
import { SKILLS } from './skills';

export interface HelpIcon {
  icon: string;
  name: string;
  text: string;
  /** any of these flags shows it too; none: always there */
  met?: string[];
}

export const HERO_ICONS: HelpIcon[] = [
  { icon: 'poison', name: 'Poison', text: 'Loses some HP every round. It stays after the battle.' },
  { icon: 'sleep', name: 'Asleep', text: 'Loses turns until it wakes.' },
  { icon: 'atkUp', name: 'Attack up', text: 'Hits harder.' },
  { icon: 'defUp', name: 'Ward', text: 'Takes 25% less damage.' },
  { icon: 'frostUp', name: 'Frost Ward', text: 'Takes 40% less damage. Under both wards, only this one counts.', met: ['frost_found'] },
  { icon: 'doom', name: 'Doom', text: 'Falls when the count runs out.', met: ['beat_palechoir', 'chapter7_done'] },
  { icon: 'bound', name: 'Bound', text: 'Held in chains.', met: ['beat_chainwarden'] },
  { icon: 'marked', name: 'Marked', text: 'The next great blow is meant for this one.', met: ['beat_rider', 'beat_morvane'] },
  { icon: 'inside', name: 'Swallowed', text: 'Out of reach, inside a foe.', met: ['beat_wyrm'] },
];

export const FOE_ICONS: HelpIcon[] = [
  { icon: 'charge', name: 'Winding up', text: 'Something heavy is on its way.', met: ['beat_sentinel', 'beat_drownedkeeper'] },
  { icon: 'shell', name: 'Shell', text: 'Little gets through until it breaks.', met: ['beat_glasswyrm'] },
  { icon: 'blades', name: 'Raised blades', text: 'Attacks are answered.', met: ['beat_mirrorqueen', 'heart_kael', 'beat_shadow'] },
  { icon: 'mirror', name: 'Mirror', text: 'Spells come back.', met: ['beat_mirrorqueen'] },
  { icon: 'barrier', name: 'Barrier', text: 'A light that is about to burst.', met: ['beat_firstkeeper'] },
  { icon: 'rewind', name: 'Turning back', text: 'It is about to take back its wounds.', met: ['beat_stoppedhour'] },
  { icon: 'echo', name: 'Echo', text: 'It will answer with the last skill it heard.', met: ['beat_answerer'] },
  { icon: 'eyes', name: 'Eyes', text: 'How many are open.', met: ['beat_thousandeyed'] },
  { icon: 'swallow', name: 'Jaws', text: 'It is holding someone inside.', met: ['beat_wyrm'] },
];

export interface Lesson {
  title: string;
  text: string;
  met?: string[];
  /** or once someone knows this skill */
  skill?: string;
}

const travelMp = SKILLS.teleport.mp;
export const LESSONS: Lesson[] = [
  { title: 'Heroes', text: 'ATK makes blows harder, MAG makes spells and healing stronger, DEF softens what gets through. SPD lets a hero act sooner and dodge more blows from slower foes.' },
  { title: 'The Dawn Tide', text: 'The bar at the top of a battle. Attacks, fire and healing push it toward the sun; monsters drag it toward the moon. At Dawn the party hits and heals harder. At Dusk the monsters do. Out in the wild, a fight begins where the last one left the Tide.', met: ['tut_tide'] },
  { title: 'Shards', text: 'A shard grows with the hero who carries it: battles earn Shard Points, which open new strengths and skills. It keeps what it has learned when it changes hands, and each hero draws out a different skill and final gift.', met: ['tut_attune'] },
  { title: 'The ship', text: 'Walk onto the ship to board her. Sail into any beach or shore to land. She waits where you leave her.', met: ['tut_ship'] },
  { title: 'Bounties', text: 'Take a notice at a board, beat the beast where it says, then come back to be paid.', met: ['tut_bounty'] },
  { title: 'Campfires', text: 'Save and talk at any campfire. Out in the wilds you can also rest there for free.', met: ['tut_campfire'] },
  { title: 'Dawn Arts', text: 'A move two heroes make together, learned by talking at campfires. It can be used at Dawn. Both pay the MP, and the Art uses up the Tide, like a Shard Art. The first time in a battle the partner still has their own turn; after that it takes both.', met: ['tut_dawnart'] },
  { title: 'Travel', text: `Lyra can take the party to any town it has been to, for ${travelMp} MP. Open Map & travel in the menu, in a town or on the world map.`, skill: 'teleport' },
];

export const isMet = (st: GameState, met?: string[]) => !met || met.some((f) => hasFlag(st, f));

const LATER = new Set([...HERO_ICONS, ...FOE_ICONS].filter((i) => i.met).map((i) => i.icon));
/** Both looks' battles say which icons they are showing: Help explains each from the first time on. */
export function sawIcons(st: GameState, icons: string[]) {
  for (const i of icons) if (LATER.has(i)) setFlag(st, `icon:${i}`);
}
export const iconMet = (st: GameState, i: HelpIcon) => isMet(st, i.met) || hasFlag(st, `icon:${i.icon}`);

/** The lessons the party has had so far. */
export const lessons = (st: GameState) => LESSONS.filter((l) => isMet(st, l.met) && (!l.skill || st.party.some((h) => heroSkills(h).includes(l.skill!))));
